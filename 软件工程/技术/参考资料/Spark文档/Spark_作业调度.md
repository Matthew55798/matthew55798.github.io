# Spark 作业调度

**原文链接**: https://spark.apache.org/docs/latest/job-scheduling.html  
**文档版本**: Spark 4.3.0  
**翻译日期**: 2025-01-21

## 概述

Spark 提供两个级别的调度：

1. **跨应用程序调度** - 由集群管理器管理
2. **应用程序内调度** - SparkContext 中多个并发作业的调度

## 跨应用程序调度

当多个用户需要共享集群时，集群管理器根据其调度策略分配资源。

### 静态分区

每个应用程序在其整个生命周期内获得最大资源量。

**Standalone 模式**:

默认使用 FIFO（先进先出）调度：

```properties
# 配置最大核心数
spark.cores.max=20

# 配置每个 Executor 的内存
spark.executor.memory=2g
```

**YARN 模式**:

```bash
spark-submit \
  --num-executors 10 \
  --executor-memory 4g \
  --executor-cores 2 \
  ...
```

**Kubernetes 模式**:

```bash
spark-submit \
  --conf spark.executor.instances=10 \
  --conf spark.executor.memory=4g \
  --conf spark.executor.cores=2 \
  --conf spark.kubernetes.executor.limit.cores=2 \
  ...
```

### 动态资源分配

根据工作负载动态调整资源。

**启用动态分配**:

```properties
spark.dynamicAllocation.enabled=true
```

**必需的配置之一**:

**选项 1: 外部 Shuffle 服务**
```properties
spark.shuffle.service.enabled=true
```

**选项 2: Shuffle 跟踪**
```properties
spark.dynamicAllocation.shuffleTracking.enabled=true
```

**选项 3: 退役**
```properties
spark.decommission.enabled=true
spark.storage.decommission.shuffleBlocks.enabled=true
```

### 动态分配策略

**请求策略**:

当有待处理任务等待 `spark.dynamicAllocation.schedulerBacklogTimeout` 秒时，以指数方式请求 Executor：

- 第 1 轮：请求 1 个 Executor
- 第 2 轮：请求 2 个 Executor
- 第 3 轮：请求 4 个 Executor
- 第 4 轮：请求 8 个 Executor
- ...

**移除策略**:

Executor 空闲超过 `spark.dynamicAllocation.executorIdleTimeout` 秒后移除。

**关键配置**:

```properties
# 最小 Executor 数
spark.dynamicAllocation.minExecutors=0

# 最大 Executor 数
spark.dynamicAllocation.maxExecutors=100

# 初始 Executor 数
spark.dynamicAllocation.initialExecutors=1

# 调度器积压超时
spark.dynamicAllocation.schedulerBacklogTimeout=1s

# Executor 空闲超时
spark.dynamicAllocation.executorIdleTimeout=60s

# 缓存数据的 Executor 空闲超时
spark.dynamicAllocation.cachedExecutorIdleTimeout=infinity
```

## 应用程序内调度

在同一个 SparkContext 中，可以并发运行多个作业（例如，多个线程提交的操作）。

### 调度模式

**FIFO（先进先出）- 默认**:

- 作业按顺序运行
- 第一个作业获得所有可用资源
- 后续作业在前一个作业完成后启动

**FAIR（公平调度）**:

- 在作业之间轮询任务
- 所有作业获得大致相等的资源份额
- 短作业可以在长作业运行时启动

### 启用公平调度

**配置调度模式**:

```scala
val conf = new SparkConf()
  .setMaster("local[*]")
  .setAppName("FairSchedulerApp")
  
conf.set("spark.scheduler.mode", "FAIR")

val sc = new SparkContext(conf)
```

**通过配置文件**:

```properties
spark.scheduler.mode=FAIR
```

### 公平调度池

将作业分组到具有不同优先级和资源分配的池中。

**设置线程的调度池**:

```scala
// 设置池
sc.setLocalProperty("spark.scheduler.pool", "pool1")

// 执行操作
val result = sc.textFile("data.txt").count()

// 重置为默认池
sc.setLocalProperty("spark.scheduler.pool", null)
```

**Python 示例**:

```python
# 设置池
sc.setLocalProperty("spark.scheduler.pool", "pool1")

# 执行操作
result = sc.textFile("data.txt").count()

# 重置
sc.setLocalProperty("spark.scheduler.pool", None)
```

### 配置调度池

创建 `fairscheduler.xml` 文件：

```xml
<?xml version="1.0"?>
<allocations>
  <pool name="production">
    <schedulingMode>FAIR</schedulingMode>
    <weight>1</weight>
    <minShare>2</minShare>
  </pool>
  
  <pool name="test">
    <schedulingMode>FIFO</schedulingMode>
    <weight>2</weight>
    <minShare>3</minShare>
  </pool>
  
  <pool name="default">
    <schedulingMode>FAIR</schedulingMode>
    <weight>1</weight>
    <minShare>0</minShare>
  </pool>
</allocations>
```

**配置文件路径**:

```properties
spark.scheduler.allocation.file=/path/to/fairscheduler.xml
```

**从类路径加载**:

```properties
spark.scheduler.allocation.file=fairscheduler.xml
```

### 池属性

| 属性 | 描述 | 默认值 |
|------|------|--------|
| `schedulingMode` | 池内调度模式（FIFO 或 FAIR） | FIFO |
| `weight` | 相对份额权重 | 1 |
| `minShare` | 保证的最小 CPU 核心数 | 0 |

**权重说明**:

- 权重控制池相对于其他池获得的资源份额
- 权重为 2 的池将获得权重为 1 的池的两倍资源
- 权重仅在资源有限时生效

**最小份额说明**:

- 保证池至少获得指定数量的核心
- 在满足所有池的 minShare 后，剩余资源按权重分配

## 实际使用场景

### 场景 1: Web 服务器

多个用户同时提交查询：

```scala
// 为每个用户设置池
def runUserQuery(user: String, query: String): Unit = {
  sc.setLocalProperty("spark.scheduler.pool", user)
  
  // 执行查询
  val result = sqlContext.sql(query).collect()
  
  // 返回结果
}

// 在不同线程中并发运行
Future { runUserQuery("user1", "SELECT * FROM table1") }
Future { runUserQuery("user2", "SELECT * FROM table2") }
```

### 场景 2: JDBC/Thrift 服务器

**设置会话池**:

```sql
SET spark.sql.thriftserver.scheduler.pool=accounting;
```

**配置池**:

```xml
<pool name="accounting">
  <schedulingMode>FAIR</schedulingMode>
  <weight>3</weight>
  <minShare>5</minShare>
</pool>

<pool name="reporting">
  <schedulingMode>FAIR</schedulingMode>
  <weight>1</weight>
  <minShare>2</minShare>
</pool>
```

### 场景 3: 交互式 vs 批处理

```xml
<pool name="interactive">
  <schedulingMode>FAIR</schedulingMode>
  <weight>3</weight>
  <minShare>10</minShare>
</pool>

<pool name="batch">
  <schedulingMode>FIFO</schedulingMode>
  <weight>1</weight>
  <minShare>0</minShare>
</pool>
```

**使用**:

```scala
// 交互式查询
sc.setLocalProperty("spark.scheduler.pool", "interactive")
val interactiveResult = df.filter($"status" === "active").count()

// 批处理作业
sc.setLocalProperty("spark.scheduler.pool", "batch")
val batchResult = df.groupBy("category").agg(sum("amount"))
```

## PySpark 并发

**使用 InheritableThread**:

```python
from pyspark import InheritableThread
import threading

def run_query(pool_name, query):
    # 设置池
    sc.setLocalProperty("spark.scheduler.pool", pool_name)
    
    # 执行查询
    result = spark.sql(query).count()
    print(f"Pool {pool_name}: {result}")

# 创建线程
thread1 = InheritableThread(target=run_query, args=("pool1", "SELECT * FROM table1"))
thread2 = InheritableThread(target=run_query, args=("pool2", "SELECT * FROM table2"))

# 启动线程
thread1.start()
thread2.start()

# 等待完成
thread1.join()
thread2.join()
```

**重要**: 使用 `InheritableThread` 而不是标准 `threading.Thread` 以正确继承本地属性。

## 监控调度

### Web UI

查看调度信息：

1. 访问 Spark UI：`http://driver:4040`
2. 进入"Stages"选项卡
3. 查看"Pool Name"列

### 调度指标

**监控指标**:

- 每个池的活跃任务数
- 每个池的等待任务数
- 池之间的资源分配
- 任务延迟

### REST API

```bash
# 获取调度池信息
curl http://localhost:4040/api/v1/applications/[app-id]/stages

# 查看特定阶段的池
curl http://localhost:4040/api/v1/applications/[app-id]/stages/[stage-id]
```

## 调度最佳实践

### 1. 选择正确的模式

**使用 FIFO 当**:
- 运行批处理作业
- 作业按优先级顺序提交
- 希望第一个作业尽快完成

**使用 FAIR 当**:
- 运行交互式查询
- 多个用户共享集群
- 需要并发执行短查询

### 2. 合理设置权重

```xml
<!-- 高优先级 -->
<pool name="critical">
  <weight>5</weight>
  <minShare>10</minShare>
</pool>

<!-- 中优先级 -->
<pool name="normal">
  <weight>2</weight>
  <minShare>5</minShare>
</pool>

<!-- 低优先级 -->
<pool name="background">
  <weight>1</weight>
  <minShare>0</minShare>
</pool>
```

### 3. 保留资源

为重要池设置 minShare：

```xml
<pool name="production">
  <minShare>20</minShare>  <!-- 保证 20 个核心 -->
  <weight>3</weight>
</pool>
```

### 4. 动态调整

结合动态分配和公平调度：

```properties
spark.dynamicAllocation.enabled=true
spark.scheduler.mode=FAIR
spark.dynamicAllocation.minExecutors=5
spark.dynamicAllocation.maxExecutors=100
```

### 5. 监控和调整

- 定期审查池使用情况
- 根据实际工作负载调整权重
- 监控任务延迟
- 调整 minShare 以满足 SLA

## 常见问题

### 1. 池未生效

**问题**: 所有作业仍然在默认池中运行

**解决方案**:
- 检查 `fairscheduler.xml` 路径
- 确认 `spark.scheduler.mode=FAIR`
- 验证 `setLocalProperty` 在正确的线程中调用

### 2. 资源分配不均

**问题**: 某个池获得所有资源

**解决方案**:
- 检查权重配置
- 验证 minShare 设置
- 确保有足够的可用资源

### 3. 作业饥饿

**问题**: 低优先级作业永远不运行

**解决方案**:
- 为所有池设置合理的 minShare
- 调整权重比例
- 考虑使用混合 FIFO/FAIR 策略

### 4. PySpark 池不工作

**问题**: Python 线程不继承池设置

**解决方案**:
- 使用 `InheritableThread` 而不是 `threading.Thread`
- 在每个线程中显式设置池

## 性能调优

### 调整并行度

```properties
# 增加默认并行度
spark.default.parallelism=200

# SQL 分区数
spark.sql.shuffle.partitions=200
```

### 本地性等待

```properties
# 本地性等待时间
spark.locality.wait=3s
spark.locality.wait.node=5s
spark.locality.wait.process=10s
```

### 推测执行

```properties
# 启用推测执行
spark.speculation=true
spark.speculation.interval=100ms
spark.speculation.multiplier=1.5
spark.speculation.quantile=0.75
```

## 总结

Spark 调度提供了灵活的资源管理：

**跨应用程序**:
- 静态分区适用于专用工作负载
- 动态分配适用于变化的需求

**应用程序内**:
- FIFO 适用于批处理
- FAIR 适用于多租户和交互式工作负载

选择适合您使用场景的调度策略，并根据实际工作负载监控和调整配置。
