# Spark Standalone 模式

**原文链接**: https://spark.apache.org/docs/latest/spark-standalone.html  
**文档版本**: 4.3.0  
**翻译日期**: 2025-01-20

## 概述

Spark Standalone 是 Spark 自带的简单集群管理器，允许你在不需要外部集群管理器（如 YARN 或 Kubernetes）的情况下部署 Spark 集群。

## 关键组件

### 安装与设置

**基本安装：**
- 在每个集群节点上放置编译好的 Spark 版本
- 可以获取预构建版本或从源代码构建

**手动启动：**

```bash
# 启动 master
./sbin/start-master.sh

# 启动 worker（连接到 master）
./sbin/start-worker.sh <master-spark-URL>
```

master URL 格式为 `spark://HOST:PORT`，Web UI 默认为 `http://localhost:8080`。

### 集群启动脚本

**配置文件：** 创建 `conf/workers` 文件，每行一个主机名，对应每个 worker 机器。

**可用脚本：**
- `sbin/start-master.sh` - 在当前机器上启动 master
- `sbin/start-workers.sh` - 在 conf/workers 中的所有机器上启动 worker
- `sbin/start-all.sh` - 同时启动 master 和 worker
- `sbin/stop-master.sh` / `sbin/stop-workers.sh` / `sbin/stop-all.sh` - 停止服务

### 环境配置

通过 `conf/spark-env.sh` 配置（从 `conf/spark-env.sh.template` 复制）：

**关键环境变量：**
- `SPARK_MASTER_HOST` - 将 master 绑定到特定主机名/IP
- `SPARK_MASTER_PORT` - Master 端口（默认：7077）
- `SPARK_WORKER_CORES` - 可用核心总数（默认：所有核心）
- `SPARK_WORKER_MEMORY` - 总内存，例如 `1000m`、`2g`（默认：总 RAM - 1 GiB）
- `SPARK_WORKER_PORT` - Worker 端口（默认：随机）
- `SPARK_LOCAL_DIRS` - 临时空间目录
- `SPARK_LOG_DIR` - 日志文件位置（默认：SPARK_HOME/logs）

## 连接应用程序

```bash
# 交互式 shell
./bin/spark-shell --master spark://IP:PORT

# 限制核心数
./bin/spark-shell --master spark://IP:PORT --total-executor-cores <numCores>
```

**代码中使用：**
```scala
val conf = new SparkConf()
  .setMaster("spark://IP:PORT")
  .setAppName("MyApp")
  .set("spark.cores.max", "10")
val sc = new SparkContext(conf)
```

## 应用程序提交

### Spark 协议 (spark-submit)

**Client 模式：** Driver 在客户端机器上运行  
**Cluster 模式：** Driver 在 worker 节点上运行

```bash
# 基本提交
spark-submit --master spark://IP:PORT --deploy-mode cluster \
  --class MainClass \
  --jars jar1,jar2 \
  myapp.jar

# 失败时自动重启
spark-submit --master spark://IP:PORT --deploy-mode cluster \
  --supervise \
  myapp.jar
```

### REST API

**端点：** `http://[host:port]/v1/submissions/[action]`  
默认端口：6066

**示例 - 提交应用程序：**
```bash
curl -XPOST http://IP:PORT/v1/submissions/create \
  --header "Content-Type:application/json;charset=UTF-8" \
  --data '{
    "appResource": "",
    "sparkProperties": {
      "spark.master": "spark://master:7077",
      "spark.app.name": "Spark Pi",
      "spark.driver.memory": "1g",
      "spark.driver.cores": "1"
    },
    "mainClass": "org.apache.spark.deploy.SparkSubmit",
    "environmentVariables": {},
    "action": "CreateSubmissionRequest",
    "appArgs": ["/opt/spark/examples/src/main/python/pi.py", "10"]
  }'
```

**支持的操作：**
- `create` (POST) - 以 cluster 模式提交 driver
- `kill` (POST) - 终止单个 driver
- `killall` (POST) - 终止所有运行中的 driver
- `status` (GET) - 检查作业状态
- `clear` (POST) - 清除已完成的 driver/应用

## 资源调度

### 应用程序级别
控制每个应用程序的最大核心数：
```scala
// 在 SparkConf 中
.set("spark.cores.max", "10")
```

或在 `conf/spark-env.sh` 中设置集群范围默认值：
```bash
export SPARK_MASTER_OPTS="-Dspark.deploy.defaultCores=<value>"
```

### 关键 Master 配置属性

| 属性 | 默认值 | 描述 |
|------|--------|------|
| `spark.deploy.defaultCores` | Int.MaxValue | 如果应用未设置 spark.cores.max，则使用的默认核心数 |
| `spark.deploy.spreadOutApps` | true | 是否将应用分散到节点上还是合并 |
| `spark.deploy.maxExecutorRetries` | 10 | 移除应用前的最大 executor 失败次数 |
| `spark.worker.timeout` | 60 | 认为 worker 丢失前的秒数 |

## 高可用性

### ZooKeeper 模式（生产环境）

**在 spark-env.sh 中配置：**
```bash
export SPARK_DAEMON_JAVA_OPTS="-Dspark.deploy.recoveryMode=ZOOKEEPER \
  -Dspark.deploy.zookeeper.url=<zk-url> \
  -Dspark.deploy.zookeeper.dir=/spark"
```

- 启动多个连接到同一 ZooKeeper 的 master
- 一个被选举为 leader，其他处于 standby
- 故障转移时恢复需要 1-2 分钟
- 应用程序连接到多个 master：`spark://host1:port1,host2:port2`

### 文件系统模式（开发环境）

**配置：**
```bash
export SPARK_DAEMON_JAVA_OPTS="-Dspark.deploy.recoveryMode=FILESYSTEM \
  -Dspark.deploy.recoveryDirectory=/path/to/recovery/dir"
```

- 从本地文件系统进行单节点恢复
- 可以使用 NFS 进行多节点设置（非官方支持）

## 安全考虑

⚠️ **重要安全说明：**
- 安全功能（身份验证）**默认未启用**
- 对于面向互联网或不可信网络的部署，**必须**保护集群访问
- 参见 [Spark Security](security.html) 文档
- Standalone 模式**不支持细粒度访问控制**（与其他资源管理器不同）
- 使用网络安全限制对主机和端口的访问

**默认端口：**
- Master：7077（服务）、8080（Web UI）
- Worker：随机（服务）、8081（Web UI）
- REST API：6066

## 监控

- **Master Web UI：** http://master:8080（默认）
- **Worker Web UI：** http://worker:8081（默认）
- **日志：** 默认写入 `SPARK_HOME/work`
- 每个作业生成 `stdout` 和 `stderr` 文件

## 注意事项与限制

- 启动脚本**不支持 Windows** - 必须手动启动 master/worker
- 使用动态分配与阶段级调度时，显式设置 executor 核心数以避免获取过多 executor
- Master 故障转移期间已运行的应用程序不受影响
