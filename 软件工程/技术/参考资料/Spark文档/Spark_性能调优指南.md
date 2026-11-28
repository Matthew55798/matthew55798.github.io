# Spark 性能调优指南

**原文链接**: https://spark.apache.org/docs/latest/tuning.html  
**文档版本**: Spark 4.3.0  
**翻译日期**: 2025-01-21

## 概述

Spark 程序通常受限于 CPU、网络带宽或内存。当数据能够放入内存时，网络带宽通常是瓶颈。本指南涵盖数据序列化和内存调优这两个主要优化领域。

## 数据序列化

序列化在分布式应用的性能中起着重要作用。对象序列化速度慢或占用大量字节的格式会大大降低计算速度。

### 两种序列化选项

**1. Java 序列化（默认）**

- 使用 `ObjectOutputStream` 框架
- 适用于任何实现了 `java.io.Serializable` 的类
- 灵活但速度慢，产生的序列化格式较大

**2. Kryo 序列化（推荐）**

- 明显更快更紧凑（通常有 10 倍的性能提升）
- 需要注册类以获得最佳性能
- 启用方式：

```scala
val conf = new SparkConf().setMaster(...).setAppName(...)
conf.set("spark.serializer", "org.apache.spark.serializer.KryoSerializer")
```

**注册自定义类**:
```scala
conf.registerKryoClasses(Array(classOf[MyClass1], classOf[MyClass2]))
val sc = new SparkContext(conf)
```

**配置注意事项**:

- 对于大对象，增加 `spark.kryoserializer.buffer`
- 从 Spark 2.0.0 开始，Kryo 在内部用于对简单类型进行 shuffle
- 自动包含来自 Twitter chill 库的序列化器

## 内存调优

内存调优有三个考虑因素：

1. **对象使用的内存量**（希望整个数据集能放入内���）
2. **访问这些对象的成本**
3. **垃圾收集的开销**（如果对象周转率高）

### Java 对象开销问题

默认情况下，Java 对象访问快速，但相对于其包含的"原始"数据，很容易消耗 2-5 倍的空间：

- **对象头**: 每个对象约 16 字节
- **字符串**: 40 字节开销 + 每个字符 2 字节（UTF-16）
- **集合**: 包装对象带有头和指针（每个 8 字节）
- **基本类型**: 存储为装箱对象

### 内存管理架构

**统一内存模型**:

Spark 中的执行和存储共享统一区域（M）。当没有执行内存在使用时，存储可以获取所有可用内存，反之亦然。

- **执行内存**: shuffle、join、排序、聚合
- **存储内存**: 缓存和传播数据
- 两者共享统一区域（M）
- 存储有受保护的子区域（R），其中的块永远不会被驱逐

**关键配置**:

- **`spark.memory.fraction`**: M 占（JVM 堆 - 300MB）的比例，默认 0.6
- **`spark.memory.storageFraction`**: R 占 M 的比例，默认 0.5

### 确定内存消耗

要估计特定数据集所需的内存：

1. 创建 RDD，将其放入缓存，然后在 Web UI 的"Storage"页面查看
2. 使用 `SizeEstimator.estimate()` 方法估算对象大小
3. 估算广播变量每个 Executor 的内存使用量

### 调优数据结构

减少内存消耗的方法：

1. **使用数组和基本类型**而不是集合（例如 `HashMap`）
2. **使用 fastutil 库**（http://fastutil.di.unimi.it）提供的基本类型集合
3. **避免嵌套结构**，其中有许多小对象
4. **使用数字 ID 而不是字符串**作为键
5. 对于 **< 32 GiB RAM**，使用 `-XX:+UseCompressedOops` 使指针为 4 字节而不是 8 字节

### 序列化 RDD 存储

当对象仍然太大而无法有效存储时，减少内存使用的更简单方法是以**序列化形式**存储它们。

- 使用 `MEMORY_ONLY_SER` 存储级别
- 权衡：访问时间较慢 vs. 内存使用减少
- **强烈推荐使用 Kryo** 进行序列化缓存

### 垃圾收集调优

当程序存储大量 RDD 时，JVM 垃圾收集可能成为问题。

**测量 GC 影响**:

在 Java 选项中添加：`-verbose:gc -XX:+PrintGCDetails -XX:+PrintGCTimeStamps`

**JVM 内存区域**:

- **年轻代**: Eden、Survivor1、Survivor2（短生命周期对象）
- **老年代**: 长生命周期对象

**调优策略**:

1. **只将长期存在的 RDD 保留在老年代**
2. **调整年轻代大小**以容纳短生命周期的任务对象
3. 如果发生太多次 minor GC：使用 `-Xmn=4/3*E` 增加 Eden 大小
4. 如果老年代接近满：减少 `spark.memory.fraction`
5. 调整 `NewRatio` 参数（默认 2 = 老年代占用堆的 2/3）
6. 从 Spark 4.0.0 开始：JDK 17 与 G1GC 是默认配置；对于大堆增加 `-XX:G1HeapRegionSize`

**配置方式**:

通过 `spark.executor.defaultJavaOptions` 或 `spark.executor.extraJavaOptions` 设置 GC 标志。

## 其他考虑因素

### 并行度级别

集群不会被充分利用，除非为每个操作设置足够高的并行度。

**建议**:

- **每个 CPU 核心 2-3 个任务**
- 通过操作的第二个参数或 `spark.default.parallelism` 配置
- 增加并行度以减少每个任务的内存使用量

### 输入路径的并行列表

对于大型目录（特别是 S3）：

**使用 Hadoop 格式的 RDD**:
- 调整 `spark.hadoop.mapreduce.input.fileinputformat.list-status.num-threads`（默认 1）

**Spark SQL**:
- 调整 `spark.sql.sources.parallelPartitionDiscovery.threshold`
- 调整 `spark.sql.sources.parallelPartitionDiscovery.parallelism`

### Reduce 任务的内存使用

像 `groupByKey` 这样的操作会构建可能很大的哈希表。

**修复方法**:

- 增加并行度以减少每个任务的输入大小
- Spark 高效支持短至 200ms 的任务
- 将并行度设置为 > 核心数是安全的

### 广播大变量

**使用场景**:

- 使用 `SparkContext` 的广播功能
- 减少序列化任务大小和作业启动成本
- 对于任务 > 20 KiB 值得使用
- 在 master 上检查序列化任务大小

### 数据本地性

数据本地性对 Spark 作业的性能有重大影响。如果数据和处理它的代码在一起，计算往往会很快。

**本地性级别（从最好到最差）**:

1. **`PROCESS_LOCAL`**: 数据在同一 JVM 中
2. **`NODE_LOCAL`**: 数据在同一节点上（不同进程）
3. **`NO_PREF`**: 无本地性偏好
4. **`RACK_LOCAL`**: 同一机架，不同服务器
5. **`ANY`**: 不同机架

**调度**:

- Spark 在降级到更差的本地性级别之前会等待更好的本地性
- 通过 `spark.locality` 参数配置等待超时
- 如果任务较长且本地性较差，增加设置

## 总结

**关键优化**:

1. **切换到 Kryo 序列化**
2. **以序列化形式持久化数据**
3. **调整数据结构以减少对象开销**
4. **针对工作负载优化 GC**
5. **设置适当的并行度级别**
6. **对大型共享数据使用广播变量**
7. **监控和调整数据本地性**

通过仔细应用这些技术，可以显著提高 Spark 应用程序的性能。
