# Spark MLlib 机器学习指南

**原文链接**: https://spark.apache.org/docs/latest/ml-guide.html  
**文档版本**: Spark Latest (3.x)  
**翻译日期**: 2025-01-16

## 概述

MLlib 是 Apache Spark 的机器学习库。它的目标是让实用的机器学习变得可扩展且易于使用。在高层次上，它提供了以下工具：

- **ML 算法**: 常见的学习算法，如分类、回归、聚类和协同过滤
- **特征化**: 特征提取、转换、降维和选择
- **管道**: 用于构建、评估和调优 ML 管道的工具
- **持久化**: 保存和加载算法、模型和管道
- **实用工具**: 线性代数、统计、数据处理等

## 重要公告

**基于 DataFrame 的 API (`spark.ml`) 现在是主要的 API**。基于 RDD 的 API (`spark.mllib`) 自 Spark 2.0 起进入维护模式：

- 基于 RDD 的 API 只接收 bug 修复，不再添加新功能
- 基于 DataFrame 的 API 已达到功能对等并继续开发
- DataFrame 提供了更好的用户体验，包括：
  - Spark Datasources 支持
  - SQL 查询能力
  - Tungsten 和 Catalyst 优化
  - 跨语言的统一性（Python、Java、Scala、R）

## 依赖项

MLlib 使用线性代数包 Breeze，它依赖于 `dev.ludovic.netlib` 进行优化的数值处理。

### Scala 和 Java

MLlib 会自动使用这些库。如果本地库不可用，你会看到警告信息。

为了获得最佳性能，建议安装以下本地库：

- **Intel MKL** (推荐用于 Intel 处理器)
- **OpenBLAS** (推荐用于其他处理器)

### Python

要在 Python 中使用 MLlib，需要安装 NumPy 1.23.2 或更高版本。

```bash
pip install numpy>=1.23.2
```

## 文档结构

本指南分为以下几个主要部分：

### 主要指南 (基于 DataFrame 的 API)

1. **基础统计**
   - 汇总统计
   - 相关性
   - 假设检验

2. **数据源**
   - 读取和写入 ML 数据

3. **管道**
   - ML 管道的概念
   - 管道组件：转换器、估计器
   - 管道的构建和使用

4. **特征提取、转换和选择**
   - 特征提取器
   - 特征转换器
   - 特征选择器

5. **分类和回归**
   - 线性模型（线性回归、逻辑回归、线性 SVM）
   - 决策树
   - 随机森林
   - 梯度提升树
   - 朴素贝叶斯
   - 多层感知器分类器

6. **聚类**
   - K-means
   - 层次聚类
   - 高斯混合模型
   - 潜在狄利克雷分布 (LDA)

7. **协同过滤**
   - 交替最小二乘法 (ALS)

8. **频繁模式挖掘**
   - FP-growth
   - PrefixSpan

9. **模型选择和调优**
   - 交叉验证
   - 训练-验证划分
   - 超参数调优

10. **高级主题**
    - 优化
    - 分布式计算的考虑因素

### RDD 基础 API 指南 (维护模式)

RDD 基础 API 现在处于维护模式。虽然我们仍然支持这个 API，但不会添加新功能。建议用户迁移到基于 DataFrame 的 API。

RDD API 包括以下主题：

- **数据类型**: 本地向量、标记点、本地矩阵、分布式矩阵
- **基础统计**: 汇总统计、相关性、分层抽样、假设检验
- **分类和回归**: 线性模型、决策树、朴素贝叶斯、保序回归
- **协同过滤**: 交替最小二乘法
- **聚类**: K-means、高斯混合、幂迭代聚类、LDA、流式 K-means
- **降维**: 奇异值分解 (SVD)、主成分分析 (PCA)
- **特征提取和转换**: TF-IDF、Word2Vec、StandardScaler
- **频繁模式挖掘**: FP-growth、关联规则、PrefixSpan
- **评估指标**: 分类、回归、排序、聚类指标
- **PMML 模型导出**: 将模型导出为 PMML 格式
- **优化**: 随机梯度下降、L-BFGS

## 迁移指南

如果你正在从 RDD 基础 API 迁移到 DataFrame 基础 API，请注意以下几点：

1. **数据表示**: 使用 DataFrame 替代 RDD
2. **API 包**: 使用 `org.apache.spark.ml` 替代 `org.apache.spark.mllib`
3. **管道支持**: 利用管道 API 构建复杂的 ML 工作流
4. **更好的性能**: 受益于 Catalyst 优化器和 Tungsten 执行引擎

## 示例代码

以下是一个使用 DataFrame API 的简单示例：

```scala
import org.apache.spark.ml.Pipeline
import org.apache.spark.ml.classification.LogisticRegression
import org.apache.spark.ml.feature.{HashingTF, Tokenizer}

// 准备训练数据
val training = spark.createDataFrame(Seq(
  (0L, "a b c d e spark", 1.0),
  (1L, "b d", 0.0),
  (2L, "spark f g h", 1.0),
  (3L, "hadoop mapreduce", 0.0)
)).toDF("id", "text", "label")

// 配置 ML 管道
val tokenizer = new Tokenizer()
  .setInputCol("text")
  .setOutputCol("words")
val hashingTF = new HashingTF()
  .setNumFeatures(1000)
  .setInputCol(tokenizer.getOutputCol)
  .setOutputCol("features")
val lr = new LogisticRegression()
  .setMaxIter(10)
  .setRegParam(0.001)
val pipeline = new Pipeline()
  .setStages(Array(tokenizer, hashingTF, lr))

// 训练模型
val model = pipeline.fit(training)

// 进行预测
val test = spark.createDataFrame(Seq(
  (4L, "spark i j k"),
  (5L, "l m n"),
  (6L, "spark hadoop spark"),
  (7L, "apache hadoop")
)).toDF("id", "text")

model.transform(test)
  .select("id", "text", "probability", "prediction")
  .show()
```

## 性能提示

1. **缓存数据**: 对于迭代算法，缓存训练数据可以显著提高性能
2. **使用本地库**: 安装优化的线性代数库（MKL 或 OpenBLAS）
3. **调整分区数**: 根据集群大小调整数据分区
4. **使用 DataFrame API**: 相比 RDD API 有更好的性能
5. **特征工程**: 适当的特征缩放和选择可以提高模型质量和训练速度

## 更多资源

- [Spark MLlib 官方文档](https://spark.apache.org/docs/latest/ml-guide.html)
- [MLlib API 文档](https://spark.apache.org/docs/latest/api/scala/org/apache/spark/ml/index.html)
- [Spark 编程指南](https://spark.apache.org/docs/latest/programming-guide.html)
