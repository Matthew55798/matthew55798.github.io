# Spark Streaming (DStreams) 编程指南

**原文链接：** https://spark.apache.org/docs/latest/streaming-programming-guide.html  
**文档版本：** Apache Spark 4.3.0  
**翻译日期：** 2025-01-10

## 重要说明

**Spark Streaming 是一个遗留项目，不再有进一步更新。对于新的流式应用，请使用结构化流处理（Structured Streaming）。**

## 概述

### 什么是 Spark Streaming？

Spark Streaming 是核心 Spark API 的扩展，支持可扩展、高吞吐量、容错的实时数据流处理。数据可以从多种源（如 Kafka、Kinesis、TCP socket）摄取，并可使用高级函数（如 `map`、`reduce`、`join`、`window`）进行处理。最终，处理后的数据可以推送到文件系统、数据库和实时仪表板。

Spark Streaming 的工作原理是将实时输入数据流划分为批次，然后由 Spark 引擎处理以生成最终的批次结果流。

### DStreams（离散流）

Spark Streaming 的主要抽象是 **DStream**（Discretized Stream，离散流），表示连续的数据流。DStream 可以从源（如 Kafka、Kinesis）的输入数据流创建，也可以通过对其他 DStream 应用高级操作创建。

在内部，DStream 被表示为一系列 RDD。每个 RDD 包含来自特定时间间隔的数据。

## 快速示例 - 网络词频统计

### Python 示例

```python
from pyspark import SparkContext
from pyspark.streaming import StreamingContext

# 创建 StreamingContext，批次间隔为 1 秒
sc = SparkContext("local[2]", "NetworkWordCount")
ssc = StreamingContext(sc, 1)

# 从 TCP socket 创建 DStream
lines = ssc.socketTextStream("localhost", 9999)

# 将行分割为单词
words = lines.flatMap(lambda line: line.split(" "))

# 统计每个单词
pairs = words.map(lambda word: (word, 1))
wordCounts = pairs.reduceByKey(lambda x, y: x + y)

# 打印结果
wordCounts.pprint()

# 启动流式计算
ssc.start()
# 等待计算终止
ssc.awaitTermination()
```

### Scala 示例

```scala
import org.apache.spark._
import org.apache.spark.streaming._

// 创建 StreamingContext，批次间隔为 1 秒
val conf = new SparkConf().setMaster("local[2]").setAppName("NetworkWordCount")
val ssc = new StreamingContext(conf, Seconds(1))

// 从 TCP socket 创建 DStream
val lines = ssc.socketTextStream("localhost", 9999)

// 分词和统计
val words = lines.flatMap(_.split(" "))
val pairs = words.map(word => (word, 1))
val wordCounts = pairs.reduceByKey(_ + _)

// 打印结果
wordCounts.print()

ssc.start()
ssc.awaitTermination()
```

### Java 示例

```java
import org.apache.spark.*;
import org.apache.spark.api.java.function.*;
import org.apache.spark.streaming.*;
import org.apache.spark.streaming.api.java.*;
import scala.Tuple2;

SparkConf conf = new SparkConf().setMaster("local[2]").setAppName("NetworkWordCount");
JavaStreamingContext jssc = new JavaStreamingContext(conf, Durations.seconds(1));

JavaReceiverInputDStream<String> lines = jssc.socketTextStream("localhost", 9999);

JavaDStream<String> words = lines.flatMap(x -> Arrays.asList(x.split(" ")).iterator());
JavaPairDStream<String, Integer> pairs = words.mapToPair(s -> new Tuple2<>(s, 1));
JavaPairDStream<String, Integer> wordCounts = pairs.reduceByKey((i1, i2) -> i1 + i2);

wordCounts.print();

jssc.start();
jssc.awaitTermination();
```

## 依赖项

### Maven 坐标

```xml
<dependency>
    <groupId>org.apache.spark</groupId>
    <artifactId>spark-streaming_2.13</artifactId>
    <version>4.3.0</version>
</dependency>
```

### 额外的数据源

- **Kafka**: `spark-streaming-kafka-0-10_2.13`
- **Kinesis**: `spark-streaming-kinesis-asl_2.13`

## 输入源

### 基本源

内置在 StreamingContext API 中：

- **文件流**：监控目录中的新文件
- **Socket 流**：TCP socket 连接
- **队列流**：用于测试，使用 RDD 队列

### 高级源

需要外部依赖：

- **Kafka**：与 0.10 及更高版本的 broker 兼容
- **Kinesis**：与 Client Library 1.2.1 兼容
- **自定义源**：可以实现自己的接收器

## 核心转换

### 基本转换

| 转换 | 说明 |
|------|------|
| `map(func)` | 对 DStream 中的每个元素应用函数 |
| `flatMap(func)` | 将每个输入项映射到 0 个或多个输出项 |
| `filter(func)` | 选择函数返回 true 的元素 |
| `repartition(numPartitions)` | 重新分区以改变并行度 |
| `union(otherStream)` | 合并两个流 |
| `count()` | 计算每个 RDD 的元素数量 |
| `reduce(func)` | 聚合元素 |
| `countByValue()` | 计算每个值的频率 |
| `reduceByKey(func, [numTasks])` | 按键聚合值 |
| `join(otherStream, [numTasks])` | 连接两个 (K, V) 和 (K, W) 流 |
| `cogroup(otherStream, [numTasks])` | 分组两个流 |
| `transform(func)` | 应用任意 RDD 操作 |
| `updateStateByKey(func)` | 跨批次维护状态 |

### 窗口操作

窗口操作在滑动窗口上计算转换。

#### 参数

- **窗口长度**：窗口的持续时间
- **滑动间隔**：执行窗口操作的频率
- 两者都必须是批次间隔的倍数

#### 示例

```python
# 30 秒窗口，每 10 秒滑动一次
windowedWordCounts = pairs.reduceByKeyAndWindow(
    lambda x, y: x + y,      # 加法函数
    lambda x, y: x - y,      # 逆向函数（减法）
    30,                      # 窗口长度
    10                       # 滑动间隔
)
```

#### 常用窗口操作

| 操作 | 说明 |
|------|------|
| `window(windowLength, slideInterval)` | 返回基于窗口的 DStream |
| `countByWindow(windowLength, slideInterval)` | 窗口元素计数 |
| `reduceByWindow(func, windowLength, slideInterval)` | 窗口聚合 |
| `reduceByKeyAndWindow(func, windowLength, slideInterval, [numTasks])` | 按键的窗口聚合 |
| `reduceByKeyAndWindow(func, invFunc, windowLength, slideInterval, [numTasks])` | 更高效的窗口聚合（使用逆向函数）|
| `countByValueAndWindow(windowLength, slideInterval, [numTasks])` | 窗口值频率统计 |

## 有状态操作

### UpdateStateByKey

`updateStateByKey` 操作允许你维护任意状态，同时不断用新信息更新它。

#### 步骤

1. 定义状态 - 状态可以是任意数据类型
2. 定义状态更新函数 - 指定如何使用先前状态和输入流的新值更新状态

#### 示例

```python
def updateFunction(newValues, runningCount):
    if runningCount is None:
        runningCount = 0
    return sum(newValues, runningCount)

runningCounts = pairs.updateStateByKey(updateFunction)
```

```scala
def updateFunction(newValues: Seq[Int], runningCount: Option[Int]): Option[Int] = {
    val newCount = ...  // 将 newValues 加到之前的 runningCount 得到新计数
    Some(newCount)
}

val runningCounts = pairs.updateStateByKey[Int](updateFunction _)
```

**要求**：必须启用检查点

## 输出操作

输出操作允许将 DStream 的数据推送到外部系统。

### 常用输出操作

| 操作 | 目的 |
|------|------|
| `print()` / `pprint()` | 打印每个批次的前 10 个元素 |
| `saveAsTextFiles(prefix, [suffix])` | 保存为文本文件 |
| `saveAsObjectFiles(prefix, [suffix])` | 保存为序列化对象文件 |
| `saveAsHadoopFiles(prefix, [suffix])` | 保存为 Hadoop 文件 |
| `foreachRDD(func)` | 对每个 RDD 应用自定义函数 |

### ForeachRDD 设计模式

#### 错误做法 - 在驱动器上创建连接

```python
def sendRecord(rdd):
    connection = createNewConnection()  # 在驱动器上执行
    rdd.foreach(lambda record: connection.send(record))
    connection.close()

dstream.foreachRDD(sendRecord)
```

**问题**：连接对象无法序列化并发送到工作节点

#### 正确做法 - 在工作节点上创建连接

```python
def sendPartition(iter):
    connection = createNewConnection()
    for record in iter:
        connection.send(record)
    connection.close()

dstream.foreachRDD(lambda rdd: rdd.foreachPartition(sendPartition))
```

#### 最佳做法 - 使用连接池

```python
def sendPartition(iter):
    # ConnectionPool 是静态的，延迟初始化
    connection = ConnectionPool.getConnection()
    for record in iter:
        connection.send(record)
    # 归还连接到池中以供重用
    ConnectionPool.returnConnection(connection)

dstream.foreachRDD(lambda rdd: rdd.foreachPartition(sendPartition))
```

## 检查点

检查点对于从驱动器故障中恢复至关重要。

### 检查点类型

1. **元数据检查点**：保存流式计算的定义
2. **数据检查点**：保存生成的 RDD

### 何时需要检查点

- **有状态转换**：使用 `updateStateByKey` 或 `reduceByKeyAndWindow`（带逆向函数）
- **驱动器故障恢复**：从驱动器故障中恢复

### 配置检查点

```python
def functionToCreateContext():
    ssc = StreamingContext(sc, 1)
    # ... 设置 DStream ...
    ssc.checkpoint(checkpointDirectory)  # 设置检查点目录
    return ssc

# 获取或创建 StreamingContext
context = StreamingContext.getOrCreate(
    checkpointDirectory,
    functionToCreateContext
)

context.start()
context.awaitTermination()
```

```scala
def functionToCreateContext(): StreamingContext = {
    val ssc = new StreamingContext(...)
    val lines = ssc.socketTextStream(...)
    ...
    ssc.checkpoint(checkpointDirectory)
    ssc
}

val context = StreamingContext.getOrCreate(
    checkpointDirectory,
    functionToCreateContext _
)

context.start()
context.awaitTermination()
```

**检查点目录**：必须是容错文件系统（如 HDFS、S3）

## 关键配置参数

| 参数 | 目的 | 默认值 |
|------|------|--------|
| `spark.streaming.blockInterval` | 接收器的块间隔 | 200ms |
| `spark.streaming.receiver.writeAheadLog.enable` | 启用 WAL 以实现容错 | false |
| `spark.streaming.backpressure.enabled` | 自动速率限制 | false |
| `spark.streaming.receiver.maxRate` | 每个接收器的最大记录数/秒 | 无限制 |
| `spark.streaming.kafka.maxRatePerPartition` | 每个 Kafka 分区的最大记录数/秒 | 无限制 |
| `spark.streaming.unpersist.enabled` | 自动取消持久化 | true |

## 性能调优指南

### 1. 数据接收中的并行度

- 创建多个输入 DStream 以实现并行接收
- 每个 DStream 创建一个接收器（在工作节点上运行）
- 合并多个流：`streamingContext.union(streams)`

```python
numStreams = 5
kafkaStreams = [KafkaUtils.createStream(...) for _ in range(numStreams)]
unifiedStream = streamingContext.union(*kafkaStreams)
```

### 2. 数据处理中的并行度

- 通过 `spark.default.parallelism` 控制
- 对于 `reduceByKey` 等操作，传递并行度参数

```python
data = pairs.reduceByKey(lambda x, y: x + y, numPartitions=10)
```

### 3. 批次间隔选择

- 批次处理速度必须快于批次到达速度
- 监控日志中的"总延迟"（Total delay）
- 保守的起点：5-10 秒
- 建立稳定性后再减少

### 4. 内存调优

- 默认持久化级别：`MEMORY_AND_DISK_SER_2`
- 使用 Kryo 序列化提高效率
- 窗口操作需要足够内存容纳整个窗口持续时间

```python
conf = SparkConf()
conf.set("spark.serializer", "org.apache.spark.serializer.KryoSerializer")
```

### 5. 重要性能要点

#### 接收器数量
- 接收器占用一个核心
- 需要足够的核心用于处理（核心数 > 接收器数）

#### 块间隔
- 确定每个批次的任务数量
- 任务数 = 批次间隔 / 块间隔
- 建议每个批次至少 50 个任务

#### 内存使用
- 监控 Spark UI 中的内存使用
- 调整批次间隔和窗口持续时间

## 重要要求

### 本地模式

- 使用 `local[n]`，其中 n > 接收器数量
- **永远不要**使用 `local` 或 `local[1]`（接收器会占用唯一的线程）

### 集群部署

- 分配的核心数必须大于接收器数量
- 在容错存储（HDFS、S3）上配置检查点目录
- 在部署基础设施中设置驱动器自动重启

## 监控

访问 Spark Web UI 中的 **Streaming** 标签页查看：

- 接收器统计（活跃、接收的记录、错误）
- 批次处理时间
- 调度延迟（队列等待时间）

### 警告信号

- 处理时间 > 批次间隔
- 调度延迟不断增加

## 容错语义

### 语义类型

- **至多一次**（at-most-once）：每条记录可能处理 0 次或 1 次
- **至少一次**（at-least-once）：每条记录处理 1 次或多次
- **恰好一次**（exactly-once）：每条记录恰好处理 1 次

### 接收数据的语义

#### 基于文件的源
- **恰好一次**：假设所有数据都在容错文件系统中

#### 基于接收器的源
- **至少一次**：默认
- **恰好一次**：启用预写日志（WAL）后

### 转换的语义

- **恰好一次**：所有 RDD 转换保证恰好一次语义

### 输出操作的语义

- **至少一次**：默认
- **恰好一次**：需要实现：
  - **幂等更新**：多次写入产生相同结果
  - **事务更新**：所有更新原子性地完成

#### 幂等更新示例

```python
def func(rdd):
    rdd.foreachPartition(lambda records: saveToDatabase(records))

dstream.foreachRDD(func)
```

#### 事务更新示例

```python
def func(rdd):
    # 获取批次唯一标识符
    batchId = rdd.id()
    rdd.foreachPartition(lambda records: saveWithTransactionId(records, batchId))

dstream.foreachRDD(func)
```

### Kafka Direct API

- 提供**恰好一次**语义
- 不使用接收器
- 直接从 Kafka 读取数据
- 更高效和更好的容错性

### 预写日志（WAL）

在 Spark 1.2 中引入：

- 启用：`spark.streaming.receiver.writeAheadLog.enable = true`
- 将接收的数据记录到容错存储
- 在驱动器故障后恢复数据
- 性能影响：接收吞吐量降低

## 内存调优和 GC

### 持久化级别优化

```python
# 使用序列化存储
rdd.persist(StorageLevel.MEMORY_AND_DISK_SER)
```

### 清理旧数据

```python
# 自动清理旧数据
streamingContext.remember(Minutes(10))  # 记住最近 10 分钟的数据
```

### OFF_HEAP 存储

- 减少 GC 压力
- 使用 Tachyon 等外部存储

```python
conf.set("spark.memory.offHeap.enabled", "true")
conf.set("spark.memory.offHeap.size", "10g")
```

## 迁移说明

**对于新应用，请迁移到结构化流处理**，它提供：

- 更简单的 API
- 更好的容错性
- 事件时间处理
- 活跃的开发和支持

## 进一步学习

### 集成指南
- Kafka 集成
- Kinesis 集成
- 自定义接收器

### API 文档
- Python API
- Scala API
- Java API

### 示例代码
- GitHub 示例仓库

### 研究资料
- 原始论文
- 视频演示

## 总结

Spark Streaming (DStreams) 是一个成熟但遗留的流处理框架。虽然它仍然受支持，但不再有新功能开发。对于新项目，强烈建议使用结构化流处理，它提供了更现代的 API、更好的性能和更强的容错保证。
