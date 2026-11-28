# Spark SQL 编程指南

**原文链接：** https://spark.apache.org/docs/latest/sql-programming-guide.html  
**文档版本：** Apache Spark 4.3.0  
**翻译日期：** 2025-01-10

## 概述

**Spark SQL** 是用于结构化数据处理的 Spark 模块。与基本的 RDD API 相比，Spark SQL 提供了更多关于数据结构和正在执行的计算的信息，使 Spark 能够进行内部优化。

Spark SQL 提供了多种交互方式，包括 SQL 查询和 Dataset API。无论使用何种 API 或语言，它们都使用相同的执行引擎。这种统一意味着开发人员可以轻松地在不同 API 之间切换，选择最自然的方式来表达给定的转换。

## 核心组件

### 1. SQL

- 执行 SQL 查询
- 可以从现有的 Hive 安装读取数据
- 结果以 Dataset/DataFrame 形式返回
- 可通过命令行或 JDBC/ODBC 访问

### 2. Datasets

- **定义**：分布式数据集合（在 Spark 1.6 中引入）
- **优势**：结合了 RDD 的优点（强类型、lambda 函数）与 Spark SQL 优化执行引擎的优势
- **构建**：从 JVM 对象构建，可使用函数式转换操作（`map`、`flatMap`、`filter` 等）
- **可用性**：仅在 Scala 和 Java 中可用
- **Python/R**：没有 Dataset API 支持，但由于动态特性提供了类似的好处（例如，可以使用 `row.columnName` 访问）

### 3. DataFrames

- **定义**：组织成命名列的 Dataset
- **概念**：等同于关系数据库中的表或 R/Python 中的 data frame，但具有更丰富的优化
- **数据源**：结构化文件、Hive 表、外部数据库、现有 RDD
- **可用性**：Python、Scala、Java 和 R
- **实现**：
  - **Scala**：`Dataset[Row]` 的类型别名
  - **Java**：表示为 `Dataset<Row>`
  - **Python**：通过 `pyspark.sql.DataFrame` 可用

## 关键特性

1. **SQL 执行**：直接执行 SQL 查询
2. **Hive 集成**：从现有 Hive 安装读取数据
3. **多种接口**：支持命令行、JDBC/ODBC
4. **统一引擎**：无论使用何种 API/语言，都使用相同的执行引擎
5. **性能优化**：基于数据结构知识自动进行优化

## 文档结构

本指南包含以下部分：

- 入门指南（含示例）
- 数据源集成
- Data Source V2
- 性能调优
- 分布式 SQL 引擎
- PySpark 与 Pandas/Arrow
- 迁移指南
- SQL 参考
- 错误条件

## 使用说明

所有示例都使用 Spark 发行版中包含的样本数据，可以在 `spark-shell`、`pyspark` 或 `sparkR` shell 中运行。

## 进一步学习

- 完整的 API 文档请参考 Spark SQL API 文档
- 详细的 SQL 语法和内置函数请参考 SQL 参考
- 性能优化技巧请参考性能调优部分
