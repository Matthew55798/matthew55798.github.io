# Spark Connect 概述

**原文链接**: https://spark.apache.org/docs/latest/spark-connect-overview.html  
**文档版本**: 4.3.0  
**翻译日期**: 2025-01-20

Spark Connect 是 Apache Spark 3.4 中引入的解耦客户端-服务器架构，使用 DataFrame API 和未解析的逻辑计划作为协议，实现与 Spark 集群的远程连接。

## 关键架构要点

**工作原理：**
- 客户端库将 DataFrame 操作转换为未解析的逻辑查询计划
- 计划使用 protocol buffers 编码并通过 gRPC 发送
- 服务器将计划转换为 Spark 的逻辑计划操作符
- 结果以 Apache Arrow 编码的行批次流式返回

**与经典 Spark 的主要区别：**
1. 客户端不在 driver 进程中运行（无直接 JVM 访问，PySpark 中无 Py4J）
2. 使用逻辑计划作为抽象（不支持 RDD）
3. 基于会话的客户端（无法访问静态 SparkContext 或集群范围配置）

## 快速入门

**启动服务器：**
```bash
# 下载并解压 Spark 4.3.0
tar -xvf spark-4.3.0-bin-hadoop3.tgz
cd spark-4.3.0-bin-hadoop3

# 启动 Spark Connect 服务器
./sbin/start-connect-server.sh
```

**通过环境变量连接：**
```bash
export SPARK_REMOTE="sc://localhost"
./bin/pyspark
```

**编程方式连接：**

*PySpark:*
```python
from pyspark.sql import SparkSession
spark = SparkSession.builder.remote("sc://localhost").getOrCreate()
```

*Scala:*
```scala
import org.apache.spark.sql.SparkSession
val spark = SparkSession.builder().remote("sc://localhost").getOrCreate()
```

## 独立应用程序

**PySpark 设置：**
```bash
pip install pyspark-client==4.3.0
```

**示例应用程序：**
```python
from pyspark.sql import SparkSession

spark = SparkSession.builder.remote("sc://localhost").appName("SimpleApp").getOrCreate()
logData = spark.read.text("README.md").cache()

numAs = logData.filter(logData.value.contains('a')).count()
numBs = logData.filter(logData.value.contains('b')).count()

print(f"Lines with a: {numAs}, lines with b: {numBs}")
spark.stop()
```

**Scala 设置 (build.sbt)：**
```scala
libraryDependencies += "org.apache.spark" %% "spark-connect-client-jvm" % "4.3.0"
```

对于 Scala UDF 和自定义代码，需要注册 ClassFinder：
```scala
import org.apache.spark.sql.connect.client.REPLClassDirMonitor
val classFinder = new REPLClassDirMonitor(<构建输出目录的绝对路径>)
spark.registerClassFinder(classFinder)
spark.addArtifact(<JAR 依赖的绝对路径>)
```

## 本地开发优化

为了更快的迭代，可以使用持久化的本地 Connect 服务器：

```bash
# 手动方式
$SPARK_HOME/sbin/start-connect-server.sh --master "local[*]"
python your_script.py
$SPARK_HOME/sbin/stop-connect-server.sh
```

或使用托管服务器（实验性功能）：
```bash
export SPARK_LOCAL_CONNECT_REUSE=1
python your_script.py  # 自动启动/重用服务器

# 完成后停止
python -m pyspark.sql.connect.local_server --stop
```

## 运维优势

- **稳定性**：客户端应用运行在独立进程中
- **可升级性**：服务器升级独立于应用程序
- **可调试性**：可从 IDE 进行交互式调试

## 支持的功能

**PySpark**（自 3.4 起）：大多数 DataFrame、Functions、Column API
- **不支持**：SparkContext、RDD

**Scala**（自 3.5 起）：Dataset、functions、Column、Catalog、KeyValueGroupedDataset、大多数 Streaming API
- **不支持**：SparkContext、RDD

查看 API 文档中的"Supports Spark Connect"标签来验证兼容性。

## 身份验证

Spark Connect 依赖于外部身份验证基础设施，通过在其 gRPC HTTP/2 接口上使用身份验证代理实现。
