# Spark 快速入门

**原文链接**: https://spark.apache.org/docs/latest/quick-start.html  
**文档版本**: Apache Spark 4.3.0  
**翻译日期**: 2025-01-20

---

## 概述

本教程通过交互式 shell（Python/Scala）和独立应用程序（Java、Scala 和 Python）介绍 Spark。

**核心概念**：从 Spark 2.0 开始，主要抽象是 **Dataset**（取代 RDD），通过更丰富的优化提供更好的性能。

---

## 使用 Spark Shell 进行交互式分析

### 启动 Shell

**Python:**
```bash
./bin/pyspark
# 或者如果通过 pip 安装：
pyspark
```

**Scala:**
```bash
./bin/spark-shell
```

### 基础操作

**从文件创建 DataFrame：**

Python:
```python
>>> textFile = spark.read.text("README.md")
>>> textFile.count()  # 行数
126
>>> textFile.first()  # 第一行
Row(value=u'# Apache Spark')
```

Scala:
```scala
scala> val textFile = spark.read.textFile("README.md")
scala> textFile.count()
res0: Long = 126
scala> textFile.first()
res1: String = # Apache Spark
```

**过滤转换：**

Python:
```python
>>> linesWithSpark = textFile.filter(textFile.value.contains("Spark"))
>>> textFile.filter(textFile.value.contains("Spark")).count()
15
```

Scala:
```scala
scala> val linesWithSpark = textFile.filter(line => line.contains("Spark"))
scala> textFile.filter(line => line.contains("Spark")).count()
res3: Long = 15
```

### Dataset 操作进阶

**查找单词数最多的行：**

Python:
```python
>>> from pyspark.sql import functions as sf
>>> textFile.select(sf.size(sf.split(textFile.value, "\s+")).name("numWords")).agg(sf.max(sf.col("numWords"))).collect()
[Row(max(numWords)=15)]
```

Scala:
```scala
scala> textFile.map(line => line.split(" ").size).reduce((a, b) => if (a > b) a else b)
res4: Int = 15
```

**单词计数（MapReduce 模式）：**

Python:
```python
>>> wordCounts = textFile.select(sf.explode(sf.split(textFile.value, "\s+")).alias("word")).groupBy("word").count()
>>> wordCounts.collect()
[Row(word=u'online', count=1), Row(word=u'graphs', count=1), ...]
```

Scala:
```scala
scala> val wordCounts = textFile.flatMap(line => line.split(" ")).groupByKey(identity).count()
scala> wordCounts.collect()
res6: Array[(String, Int)] = Array((means,1), (under,2), ...)
```

### 缓存

```python
>>> linesWithSpark.cache()
>>> linesWithSpark.count()
15
>>> linesWithSpark.count()  # 第二次运行更快
15
```

---

## 独立应用程序

### Python 应用程序

**SimpleApp.py:**
```python
"""SimpleApp.py"""
from pyspark.sql import SparkSession

logFile = "YOUR_SPARK_HOME/README.md"
spark = SparkSession.builder.appName("SimpleApp").getOrCreate()
logData = spark.read.text(logFile).cache()

numAs = logData.filter(logData.value.contains('a')).count()
numBs = logData.filter(logData.value.contains('b')).count()

print("Lines with a: %i, lines with b: %i" % (numAs, numBs))

spark.stop()
```

**运行命令：**
```bash
$ YOUR_SPARK_HOME/bin/spark-submit --master "local[4]" SimpleApp.py
# 或者使用 pip 安装的 PySpark：
$ python SimpleApp.py
```

**依赖配置 (setup.py)：**
```python
install_requires=['pyspark==4.3.0']
```

### Scala 应用程序

**SimpleApp.scala:**
```scala
/* SimpleApp.scala */
import org.apache.spark.sql.SparkSession

object SimpleApp {
  def main(args: Array[String]): Unit = {
    val logFile = "YOUR_SPARK_HOME/README.md"
    val spark = SparkSession.builder.appName("Simple Application").getOrCreate()
    val logData = spark.read.textFile(logFile).cache()
    val numAs = logData.filter(line => line.contains("a")).count()
    val numBs = logData.filter(line => line.contains("b")).count()
    println(s"Lines with a: $numAs, Lines with b: $numBs")
    spark.stop()
  }
}
```

**build.sbt:**
```scala
name := "Simple Project"
version := "1.0"
scalaVersion := "2.13.18"
libraryDependencies += "org.apache.spark" %% "spark-sql" % "4.3.0"
```

**目录结构与构建：**
```bash
$ find .
./build.sbt
./src/main/scala/SimpleApp.scala

$ sbt package
$ YOUR_SPARK_HOME/bin/spark-submit --class "SimpleApp" --master "local[4]" target/scala-2.13/simple-project_2.13-1.0.jar
```

### Java 应用程序

**SimpleApp.java:**
```java
/* SimpleApp.java */
import org.apache.spark.sql.SparkSession;
import org.apache.spark.sql.Dataset;

public class SimpleApp {
  public static void main(String[] args) {
    String logFile = "YOUR_SPARK_HOME/README.md";
    SparkSession spark = SparkSession.builder().appName("Simple Application").getOrCreate();
    Dataset<String> logData = spark.read().textFile(logFile).cache();

    long numAs = logData.filter(s -> s.contains("a")).count();
    long numBs = logData.filter(s -> s.contains("b")).count();

    System.out.println("Lines with a: " + numAs + ", lines with b: " + numBs);

    spark.stop();
  }
}
```

**pom.xml:**
```xml
<project>
  <groupId>edu.berkeley</groupId>
  <artifactId>simple-project</artifactId>
  <modelVersion>4.0.0</modelVersion>
  <version>1.0</version>
  <dependencies>
    <dependency>
      <groupId>org.apache.spark</groupId>
      <artifactId>spark-sql_2.13</artifactId>
      <version>4.3.0</version>
      <scope>provided</scope>
    </dependency>
  </dependencies>
</project>
```

**构建与运行：**
```bash
$ mvn package
$ YOUR_SPARK_HOME/bin/spark-submit --class "SimpleApp" --master "local[4]" target/simple-project-1.0.jar
```

---

## 下一步学习方向

- **深入指南**：RDD 编程指南、SQL 编程指南
- **部署**：集群部署概述
- **示例**：在 `examples/` 目录中提供（Python、Scala、Java、R）

```bash
# 运行示例：
./bin/spark-submit examples/src/main/python/pi.py
./bin/run-example SparkPi
./bin/spark-submit examples/src/main/r/dataframe.R
```
