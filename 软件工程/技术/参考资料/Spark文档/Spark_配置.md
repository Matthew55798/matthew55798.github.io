# Spark 配置

**原文链接**: https://spark.apache.org/docs/latest/configuration.html  
**文档版本**: Spark 4.3.0  
**翻译日期**: 2025-01-21

## 概述

Spark 提供三种配置方式：

1. **Spark 属性** - 通过 SparkConf 对象或 Java 系统属性
2. **环境变量** - 通过 `conf/spark-env.sh` 配置每台机器的设置
3. **日志配置** - 通过 `log4j2.properties`

## 核心配置概念

### 单位表示

**时间单位**:
- `25ms` (毫秒)
- `5s` (秒)
- `10m` (分钟)
- `3h` (小时)
- `5d` (天)
- `1y` (年)

**字节大小单位**:
- `1b` (字节)
- `1k` 或 `1kb` (千字节)
- `1m` 或 `1mb` (兆字节)
- `1g` 或 `1gb` (吉字节)
- `1t` 或 `1tb` (太字节)
- `1p` 或 `1pb` (拍字节)

### 配置优先级（从高到低）

1. 直接在 SparkConf 上设置的属性
2. 通过 `spark-submit` 的 `--conf` 传递的参数
3. `spark-defaults.conf` 文件中的选项
4. 默认值

### 使用示例

**Scala 代码示例**:
```scala
val conf = new SparkConf()
             .setMaster("local[2]")
             .setAppName("CountingSheep")
val sc = new SparkContext(conf)
```

**命令行提交示例**:
```bash
./bin/spark-submit \
  --name "My app" \
  --master "local[4]" \
  --conf spark.eventLog.enabled=false \
  --conf "spark.executor.extraJavaOptions=-XX:+PrintGCDetails" \
  myApp.jar
```

## 主要配置类别

### 应用程序属性

- **`spark.app.name`** - 应用程序名称
- **`spark.driver.memory`** (默认: `1g`) - Driver 内存大小
- **`spark.driver.cores`** (默认: `1`) - 集群模式下 Driver 的核心数
- **`spark.executor.memory`** (默认: `1g`) - 每个 Executor 的内存大小
- **`spark.executor.cores`** (默认: YARN 中为 `1`) - 每个 Executor 的核心数
- **`spark.master`** - 集群管理器 URL

### 内存管理

- **`spark.memory.fraction`** (默认: `0.6`) - 用于执行和存储的堆内存比例
- **`spark.memory.storageFraction`** (默认: `0.5`) - 不会被驱逐的存储内存比例
- **`spark.memory.offHeap.enabled`** (默认: `false`) - 启用堆外内存
- **`spark.memory.offHeap.size`** (默认: `0`) - 堆外内存大小

### Shuffle 行为

- **`spark.shuffle.compress`** (默认: `true`) - 是否压缩 shuffle 输出
- **`spark.shuffle.file.buffer`** (默认: `32k`) - Shuffle 文件缓冲区大小
- **`spark.shuffle.service.enabled`** (默认: `false`) - 启用外部 shuffle 服务
- **`spark.shuffle.sort.bypassMergeThreshold`** (默认: `200`) - 绕过归并排序的阈值

### 执行行为

- **`spark.default.parallelism`** - 默认分区数量
- **`spark.files.maxPartitionBytes`** (默认: `128 MiB`) - 每个分区的最大字节数
- **`spark.speculation`** (默认: `false`) - 启用推测执行
- **`spark.broadcast.blockSize`** (默认: `4m`) - 广播块大小

### 网络配置

- **`spark.network.timeout`** (默认: `120s`) - 默认网络超时时间
- **`spark.rpc.message.maxSize`** (默认: `128 MiB`) - RPC 消息最大大小
- **`spark.driver.port`** - Driver 监听端口

### 调度配置

- **`spark.scheduler.mode`** (默认: `FIFO`) - 调度模式（FIFO/FAIR）
- **`spark.locality.wait`** (默认: `3s`) - 本地性等待时间
- **`spark.cores.max`** - 跨集群的最大核心数
- **`spark.excludeOnFailure.enabled`** (默认: `false`) - 排除失败的 Executor

### Spark UI

- **`spark.ui.enabled`** (默认: `true`) - 启用 Web UI
- **`spark.ui.port`** (默认: `4040`) - UI 端口
- **`spark.eventLog.enabled`** (默认: `false`) - 为历史服务器记录事件
- **`spark.eventLog.dir`** (默认: `/tmp/spark-events`) - 事件日志目录

### 压缩与序列化

- **`spark.io.compression.codec`** (默认: `lz4`) - 压缩编解码器（lz4/lzf/snappy/zstd）
- **`spark.serializer`** (默认: `JavaSerializer`) - 序列化器类
- **`spark.kryo.classesToRegister`** - 在 Kryo 中注册的类
- **`spark.rdd.compress`** (默认: `true`) - 压缩 RDD 分区

### 动态资源分配

- **`spark.dynamicAllocation.enabled`** - 启用动态分配
- **`spark.shuffle.service.enabled`** - 动态分配所需

### 任务推测

- **`spark.speculation.efficiency.enabled`** (默认: `true`) - 通过指标评估任务效率，仅推测低效任务
- **`spark.speculation.efficiency.longRunTaskFactor`** - 决定长时间运行任务何时应被推测的因子

### 任务资源

- **`spark.task.cpus`** (默认: `1`) - 每个任务的核心数，支持小数值
- **`spark.task.resource.{resourceName}.amount`** - 每个任务的资源分配，支持小数（小数 ≤0.5 时，每个资源最少 2 个任务）
- **`spark.task.maxFailures`** (默认: `4`) - 任务连续失败多少次后中止作业

### Spark SQL 运行时配置

- **`spark.sql.adaptive.enabled`** (默认: `true`) - 启用自适应查询执行（AQE）
- **`spark.sql.adaptive.coalescePartitions.enabled`** (默认: `true`) - 合并小的 shuffle 分区
- **`spark.sql.adaptive.skewJoin.enabled`** (默认: `true`) - 动态处理连接中的数据倾斜
- **`spark.sql.ansi.enabled`** (默认: `true`) - 使用 ANSI SQL 兼容方言
- **`spark.sql.autoBroadcastJoinThreshold`** (默认: `10MB`) - 广播连接的最大表大小

### 文件源配置

- **`spark.sql.files.maxPartitionBytes`** (默认: `128MB`) - 读取文件时每个分区的最大字节数
- **`spark.sql.files.ignoreCorruptFiles`** (默认: `false`) - 遇到损坏文件时继续处理
- **`spark.sql.files.ignoreMissingFiles`** (默认: `false`) - 文件缺失时继续处理

### Parquet/ORC 设置

- **`spark.sql.parquet.enableVectorizedReader`** (默认: `true`) - 向量化 Parquet 解码
- **`spark.sql.parquet.compression.codec`** (默认: `snappy`) - Parquet 文件压缩格式
- **`spark.sql.orc.compression.codec`** (默认: `zstd`) - ORC 文件压缩格式

### Python/PySpark 配置

- **`spark.sql.execution.arrow.pyspark.enabled`** - PySpark DataFrame 操作的 Arrow 优化
- **`spark.sql.execution.pyspark.udf.simplifiedTraceback.enabled`** (默认: `true`) - 简化的 Python UDF 堆栈跟踪
- **`spark.sql.experimental.optimizer.transpilePyUDFs`** (默认: `false`) - 实验性 Python UDF 转译到 Catalyst

### SQL 统计配置

- **`spark.sql.statistics.updatePartitionStatsInAnalyzeTable.enabled`** (默认: `false`) - 控制在 `ANALYZE TABLE` 命令期间是否更新分区统计信息
- **`spark.sql.storeAssignmentPolicy`** (默认: `ANSI`) - 定义类型强制规则，有三种策略：ANSI、legacy 和 strict

### 流式处理配置

Spark Structured Streaming 的广泛设置包括：

- **检查点管理** - `spark.sql.streaming.checkpointLocation`
- **状态存储设置**
- **背压和速率限制**
- **水印策略** - `spark.sql.streaming.multipleWatermarkPolicy`
- **实时模式设置**（4.1.0+）

### Thrift Server 设置

- 会话管理和目录元数据
- 查询超时和取消
- UI 保留设置

### 时间旅行

- **`spark.sql.timeTravel.atSyntax.enabled`** - 使用 `@` 语法启用表时间旅行（例如：`name@v123` 或 `name@20240101000000000`）

### 静态 SQL 配置

跨会话不可变设置，包括：

- Hive metastore 配置
- SQL 扩展
- 缓存序列化器
- 查询执行监听器

### Spark Streaming（遗留 DStreams）

旧流式 API 的配置，包括背压、Kafka 集成和 WAL 设置。

### 环境变量

`spark-env.sh` 中的关键变量：

- **`JAVA_HOME`** - Java 安装目录
- **`PYSPARK_PYTHON`** - Python 可执行文件路径
- **`SPARKR_DRIVER_R`** - R 可执行文件路径
- **`SPARK_LOCAL_IP`** - 本地 IP 地址
- **`SPARK_PUBLIC_DNS`** - 公共 DNS 名称

### 日志配置

**纯文本日志**: 使用 Log4j Pattern Layout

**结构化日志**: JSON 格式（4.0.0+），通过 `spark.log.structuredLogging.enabled` 启用

**查询结构化日志示例**:
```python
from pyspark.logger import SPARK_LOG_SCHEMA
logDf = spark.read.schema(SPARK_LOG_SCHEMA).json("path/to/logs")
```

### 自定义资源调度

GPU 和加速器分配的配置：

- **`spark.driver.resource.{resourceName}.amount`** - Driver 资源数量
- **`spark.executor.resource.{resourceName}.amount`** - Executor 资源数量
- **`spark.task.resource.{resourceName}.amount`** - 任务资源数量

### 阶段级调度

允许每个阶段有不同的资源需求 - 对混合 ETL/ML 工作负载很有用，其中只有部分阶段需要 GPU。

### 基于推送的 Shuffle

大型 shuffle 的性能优化（目前仅支持 YARN）：

**服务端配置**:
- **`spark.shuffle.push.server.mergedShuffleFileManagerImpl`** - 合并 shuffle 文件管理器实现

**客户端配置**:
- **`spark.shuffle.push.enabled`** (默认: `false`) - 启用推送式 shuffle
- 在外部 shuffle 服务处合并 shuffle 块以减少随机磁盘 I/O

**关键阈值**:
- **`spark.shuffle.push.minShuffleSizeToWait`** (默认: `500m`) - 最小 shuffle 大小
- **`spark.shuffle.push.maxBlockSizeToPush`** (默认: `1m`) - 最大推送块大小
- **`spark.shuffle.push.mergersMinThresholdRatio`** (默认: `0.05`) - 合并器最小阈值比例

## 集群特定配置

该文档还涵盖了 YARN、Kubernetes 和 Standalone 模式的集群特定配置，以及 SQL、Streaming 和其他组件特定的设置。

## 最佳实践

1. **性能优化**: 调整 `spark.memory.fraction` 和并行度设置
2. **资源管理**: 使用动态资源分配应对变化的工作负载
3. **序列化**: 对性能敏感的应用使用 Kryo
4. **监控**: 启用事件日志以便进行历史分析
5. **安全**: 在生产环境配置认证和加密
