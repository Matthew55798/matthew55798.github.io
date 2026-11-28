# Spark 提交应用程序

**原文链接**: https://spark.apache.org/docs/latest/submitting-applications.html  
**文档版本**: Apache Spark 4.3.0  
**翻译日期**: 2025-01-20

---

## 概述

`spark-submit` 是 Spark 的统一脚本，用于在任何集群管理器（Standalone、YARN、Kubernetes）上启动应用程序，无需特定于集群的配置。

---

## 打包依赖

**JVM 语言（Scala/Java）：**
- 创建包含代码和依赖的 assembly/uber jar
- 将 Spark 和 Hadoop 标记为 `provided` 依赖（由集群提供）
- 使用 sbt-assembly 或 maven-shade-plugin

**Python：**
- 使用 `--py-files` 分发 `.py`、`.zip` 或 `.egg` 文件
- 将多个文件打包到 `.zip` 或 `.egg` 中
- 有关第三方依赖，请参阅 Python 包管理文档

---

## 基本用法

```bash
./bin/spark-submit \
  --class <main-class> \
  --master <master-url> \
  --deploy-mode <deploy-mode> \
  --conf <key>=<value> \
  ... # 其他选项
  <application-jar> \
  [application-arguments]
```

**关键选项：**
- `--class`：入口点（例如 `org.apache.spark.examples.SparkPi`）
- `--master`：集群 master URL
- `--deploy-mode`：`cluster`（驱动程序在工作节点上）或 `client`（驱动程序在本地，默认）
- `--conf`：Spark 配置，格式为 `key=value`（如有空格需加引号）
- `application-jar`：打包的 jar 路径（必须全局可见：`hdfs://` 或所有节点上的 `file://`）
- `application-arguments`：传递给 main 方法的参数

**部署模式：**
- **client**：驱动程序在 `spark-submit` 进程中运行，I/O 连接到控制台。适合与集群共置的网关机器或 REPL 应用程序
- **cluster**：驱动程序在工作节点上运行。适合远程提交（最小化网络延迟）。注意：Standalone 模式不支持 Python 的 cluster 模式

---

## 示例

```bash
# 本地模式（8 核）
./bin/spark-submit \
  --class org.apache.spark.examples.SparkPi \
  --master "local[8]" \
  /path/to/examples.jar \
  100

# Standalone 集群（client 模式）
./bin/spark-submit \
  --class org.apache.spark.examples.SparkPi \
  --master spark://207.184.161.138:7077 \
  --executor-memory 20G \
  --total-executor-cores 100 \
  /path/to/examples.jar \
  1000

# Standalone 集群（cluster 模式，带监督）
./bin/spark-submit \
  --class org.apache.spark.examples.SparkPi \
  --master spark://207.184.161.138:7077 \
  --deploy-mode cluster \
  --supervise \
  --executor-memory 20G \
  --total-executor-cores 100 \
  /path/to/examples.jar \
  1000

# YARN 集群
export HADOOP_CONF_DIR=XXX
./bin/spark-submit \
  --class org.apache.spark.examples.SparkPi \
  --master yarn \
  --deploy-mode cluster \
  --executor-memory 20G \
  --num-executors 50 \
  /path/to/examples.jar \
  1000

# Python 在 Standalone 上
./bin/spark-submit \
  --master spark://207.184.161.138:7077 \
  examples/src/main/python/pi.py \
  1000

# Kubernetes
./bin/spark-submit \
  --class org.apache.spark.examples.SparkPi \
  --master k8s://xx.yy.zz.ww:443 \
  --deploy-mode cluster \
  --executor-memory 20G \
  --num-executors 50 \
  http://path/to/examples.jar \
  1000
```

---

## Master URL

| Master URL | 含义 |
|------------|------|
| `local` | 1 个工作线程（无并行） |
| `local[K]` | K 个工作线程 |
| `local[K,F]` | K 个线程，F 次最大失败 |
| `local[*]` | 线程数 = 逻辑核心数 |
| `local[*,F]` | 线程数 = 逻辑核心数，F 次最大失败 |
| `local-cluster[N,C,M]` | 单元测试模式：N 个工作节点，每个 C 核，M MiB 内存 |
| `spark://HOST:PORT` | Standalone 集群（默认端口 7077） |
| `spark://HOST1:PORT1,HOST2:PORT2` | 带 Zookeeper HA 的 Standalone |
| `yarn` | YARN 集群（使用 `HADOOP_CONF_DIR` 或 `YARN_CONF_DIR`） |
| `k8s://HOST:PORT` | Kubernetes（默认 TLS，非安全用 `k8s://http://HOST:PORT`） |

---

## 配置文件

**默认行为：**
- 默认从 `SPARK_HOME` 中的 `conf/spark-defaults.conf` 加载
- 使用 `--properties-file` 指定自定义文件
- 使用 `--load-spark-defaults` 在提供自定义文件时仍加载默认值

**优先级（从高到低）：**
1. 在 `SparkConf` 中设置的值
2. 传递给 `spark-submit` 的标志
3. 默认文件中的值

**调试：**使用 `--verbose` 查看配置来源

---

## 高级依赖管理

**JAR 分发：**
- `--jars`：逗号分隔的 URL（自动传输到集群）
- 包含在驱动程序和执行器的类路径中
- 不展开目录

**URL 方案：**
- `file:` - 由驱动程序的 HTTP 服务器提供，执行器从驱动程序拉取
- `hdfs:`、`http:`、`https:`、`ftp:` - 从 URI 下载
- `local:` - 必须在每个工作节点上本地存在（无网络 I/O，适合 NFS/GlusterFS）

**Maven 依赖：**
- `--packages`：逗号分隔的 Maven 坐标（处理传递依赖）
- `--repositories`：附加仓库（逗号分隔）
- 凭证：可以嵌入 URI（`https://user:password@host/...`），但需谨慎

**Python：**
- `--py-files`：将 `.egg`、`.zip`、`.py` 分发到执行器

**清理：**
- 文件复制到每个执行器的工作目录
- YARN：自动清理
- Standalone：使用 `spark.worker.cleanup.appDataTtl` 配置

---

## 其他资源

- 集群模式概述，用于监控和调试
- 使用 `spark-submit --help` 查看所有特定于集群管理器的选项
