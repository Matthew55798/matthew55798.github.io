# Spark RDD 编程指南

**原文链接**: https://spark.apache.org/docs/latest/rdd-programming-guide.html  
**文档版本**: Apache Spark 4.3.0  
**翻译日期**: 2025-01-20

---

## 核心概念

**RDD (弹性分布式数据集)**：一个容错的、可以跨集群节点分区并行操作的元素集合。

**驱动程序（Driver Program）**：运行 main 函数并在集群上执行并行操作。

**两种操作类型**：
- **转换（Transformations）**：从现有数据集创建新数据集（惰性求值）
- **动作（Actions）**：在计算后向驱动程序返回值

---

## 入门

### Python 配置
```python
from pyspark import SparkContext, SparkConf

conf = SparkConf().setAppName(appName).setMaster(master)
sc = SparkContext(conf=conf)
```

### Scala 配置
```scala
import org.apache.spark.SparkContext
import org.apache.spark.SparkConf

val conf = new SparkConf().setAppName(appName).setMaster(master)
val sc = new SparkContext(conf)
```

### Java 配置
```java
import org.apache.spark.api.java.JavaSparkContext;
import org.apache.spark.SparkConf;

SparkConf conf = new SparkConf().setAppName(appName).setMaster(master);
JavaSparkContext sc = new JavaSparkContext(conf);
```

---

## 创建 RDD

### 并行化集合
```python
data = [1, 2, 3, 4, 5]
distData = sc.parallelize(data)
```

### 外部数据集
```python
distFile = sc.textFile("data.txt")
```

---

## 关键操作

### 基本转换示例
```python
lines = sc.textFile("data.txt")
lineLengths = lines.map(lambda s: len(s))
totalLength = lineLengths.reduce(lambda a, b: a + b)
```

### 键值对操作
```python
lines = sc.textFile("data.txt")
pairs = lines.map(lambda s: (s, 1))
counts = pairs.reduceByKey(lambda a, b: a + b)
```

---

## 常用转换操作

- **map**(func)：对每个元素应用函数
- **filter**(func)：选择函数返回 true 的元素
- **flatMap**(func)：将每个输入映射为 0 个或多个输出
- **reduceByKey**(func)：按键聚合值
- **groupByKey**()：按键分组值
- **sortByKey**()：按键排序
- **join**(otherDataset)：连接两个数据集

---

## 常用动作操作

- **reduce**(func)：聚合元素
- **collect**()：将所有元素返回到驱动程序
- **count**()：返回元素数量
- **first**()：返回第一个元素
- **take**(n)：返回前 n 个元素
- **saveAsTextFile**(path)：写入文本文件

---

## 重要概念

### 闭包

分布式操作中使用的变量会被复制到每个执行器。在执行器上的修改不会影响驱动程序的副本。使用累加器（Accumulators）可以安全地跨工作节点更新。

### 持久化
```python
lineLengths.persist()  # 缓存在内存中
```

**存储级别**：
- MEMORY_ONLY（默认）
- MEMORY_AND_DISK
- MEMORY_ONLY_SER（Java/Scala）
- DISK_ONLY
- OFF_HEAP（实验性）

### Shuffle 操作

跨分区重新分配数据的昂贵操作（例如 reduceByKey、groupByKey、join）。涉及磁盘 I/O、序列化和网络传输。

---

## 共享变量

### 广播变量
```python
broadcastVar = sc.broadcast([1, 2, 3])
value = broadcastVar.value
```
在每台机器上缓存的只读变量。

### 累加器
```python
accum = sc.accumulator(0)
sc.parallelize([1, 2, 3, 4]).foreach(lambda x: accum.add(x))
print(accum.value)  # 10
```
只能通过关联操作"添加"的变量，适用于计数器。

---

## 配置说明

- **分区数**：通常每个 CPU 2-4 个分区
- **Master URL**："local" 用于测试，集群 URL 用于部署
- **Python**：需要 Python 3.11+
- **Scala**：使用 Scala 2.13 构建
- **Java**：支持 Lambda 表达式（Java 8+）

---

## 最佳实践

1. 对多次使用的 RDD 使用 `persist()`
2. 为了更好的性能，优先使用 `reduceByKey` 而不是 `groupByKey`
3. 为并行度设置适当的分区数
4. 对大型只读数据使用广播变量
5. 避免将大型数据集收集到驱动程序

本指南包含 Python、Scala、Java 和 R 实现的完整 API 文档链接。
