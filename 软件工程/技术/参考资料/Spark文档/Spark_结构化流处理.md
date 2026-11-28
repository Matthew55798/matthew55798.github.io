# Spark 结构化流处理编程指南

**原文链接：** https://spark.apache.org/docs/latest/structured-streaming-programming-guide.html  
**文档版本：** Apache Spark 4.3.0  
**翻译日期：** 2025-01-10

## 概述

结构化流处理（Structured Streaming）是基于 Spark SQL 引擎构建的可扩展且容错的流处理引擎。它允许你像表达批处理计算一样表达流式计算。Spark SQL 引擎将负责增量式、持续地运行它，并在流数据不断到达时更新最终结果。

## 核心特性

- **统一 API**：使用与静态数据批处理相同的方式表达流式计算
- **多语言支持**：通过 Dataset/DataFrame API 在 Scala、Java、Python 和 R 中可用
- **丰富功能**：流式聚合、事件时间窗口、流到批的连接
- **容错性**：通过检查点（checkpointing）和预写日志（Write-Ahead Logs）实现端到端的恰好一次（exactly-once）保证
- **优化**：运行在优化的 Spark SQL 引擎上

## 处理模式

### 微批处理（Micro-batch Processing）默认模式

- 将数据流作为一系列小批量作业处理
- 端到端延迟低至 100 毫秒
- 恰好一次（exactly-once）容错保证

### 连续处理（Continuous Processing）自 Spark 2.3 起

- 低延迟模式
- 端到端延迟低至 1 毫秒
- 至少一次（at-least-once）保证
- 可以在不更改 Dataset/DataFrame 操作的情况下切换模式

## 编程模型

结构化流处理的关键思想是将实时数据流视为一个不断追加的表。这导致了一个新的流处理模型，与批处理模型非常相似。你将流式计算表达为对静态表的批处理式查询，Spark 将其作为对无界输入表的增量查询运行。

## 快速入门示例

### 流式词频统计

```python
from pyspark.sql import SparkSession
from pyspark.sql.functions import explode, split

# 创建 SparkSession
spark = SparkSession.builder \
    .appName("StructuredNetworkWordCount") \
    .getOrCreate()

# 从 socket 创建 DataFrame
lines = spark.readStream \
    .format("socket") \
    .option("host", "localhost") \
    .option("port", 9999) \
    .load()

# 分词
words = lines.select(
    explode(split(lines.value, " ")).alias("word")
)

# 词频统计
wordCounts = words.groupBy("word").count()

# 启动流式查询
query = wordCounts.writeStream \
    .outputMode("complete") \
    .format("console") \
    .start()

query.awaitTermination()
```

## 主要概念

### 输入源（Input Sources）

结构化流处理支持以下内置源：

- **File source**：从目录中读取文件作为数据流（支持 text、csv、json、parquet、orc）
- **Kafka source**：从 Kafka 读取数据
- **Socket source**：从 socket 连接读取 UTF8 文本数据（用于测试）
- **Rate source**：以指定的每秒行数生成数据（用于测试）

### 输出模式（Output Modes）

- **Append mode**（追加模式）：只有自上次触发后添加到结果表的新行会被输出
- **Complete mode**（完整模式）：每次触发后，整个结果表都会被输出
- **Update mode**（更新模式）：只有自上次触发后结果表中更新的行会被输出

### 输出接收器（Output Sinks）

- **File sink**：将输出存储到目录
- **Kafka sink**：将输出写入 Kafka
- **Foreach sink**：对输出中的记录运行自定义计算
- **ForeachBatch sink**：对每个微批次的输出 DataFrame/Dataset 运行自定义计算
- **Console sink**：将输出打印到控制台（用于调试）
- **Memory sink**：将输出存储在内存表中（用于调试）

## 操作类型

### 基本操作

支持大多数 DataFrame/Dataset 操作：

- **Selection**：`select`、`selectExpr`、`filter`、`where`
- **Projection**：投影列
- **Aggregation**：聚合操作

### 窗口操作

#### 基于时间的窗口

```python
from pyspark.sql.functions import window

windowedCounts = words \
    .groupBy(
        window(words.timestamp, "10 minutes", "5 minutes"),
        words.word
    ).count()
```

#### 水印（Watermarking）

```python
windowedCounts = words \
    .withWatermark("timestamp", "10 minutes") \
    .groupBy(
        window(words.timestamp, "10 minutes", "5 minutes"),
        words.word
    ).count()
```

### 连接操作

- **Stream-static joins**：流与静态数据的连接
- **Stream-stream joins**：流与流的连接

## 容错语义

结构化流处理提供端到端的恰好一次语义保证，通过：

1. **可重放源**：源必须能够重放数据
2. **幂等接收器**：接收器必须支持幂等写入
3. **检查点和预写日志**：Spark 记录偏移范围并跟踪处理进度

## 性能调优提示

### 1. 集群资源配置

- 为流式应用分配足够的核心
- 确保每个批次的处理时间小于批次间隔
- 监控流式查询的进度

### 2. 触发器配置

```python
# 默认微批处理（尽快处理）
query = df.writeStream.start()

# 固定间隔微批处理
query = df.writeStream.trigger(processingTime='10 seconds').start()

# 一次性批处理
query = df.writeStream.trigger(once=True).start()

# 连续处理（实验性）
query = df.writeStream.trigger(continuous='1 second').start()
```

### 3. 监控

使用 Spark UI 中的 Structured Streaming 标签页监控：

- 输入速率
- 处理速率  
- 批次处理时间
- 触发延迟

## 重要配置参数

| 参数 | 说明 | 默认值 |
|------|------|--------|
| `spark.sql.streaming.schemaInference` | 是否自动推断流式源的 schema | false |
| `spark.sql.streaming.checkpointLocation` | 检查点目录位置 | 无 |
| `spark.sql.streaming.stateStore.providerClass` | 状态存储提供程序类 | HDFSBackedStateStoreProvider |

## 文档结构

完整文档包括以下部分：

- 概述
- 快速入门
- DataFrame 和 Dataset API
- 实时模式
- 性能提示
- 附加信息

## 注意事项

- 从 Spark 4.0.0 开始，结构化流处理指南被重新组织为多个较小的页面以提高可读性
- 完整文档可在 `./streaming/` 目录下找到
- 建议新的流式应用使用结构化流处理，而不是旧的 Spark Streaming (DStreams)

## 进一步学习

- API 文档：Scala、Java、Python、R
- 集成指南：Kafka、Kinesis、自定义源
- 示例代码仓库
- 研究论文和视频资源
