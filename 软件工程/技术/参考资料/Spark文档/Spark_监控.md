# Spark 监控与仪表化

**原文链接**: https://spark.apache.org/docs/latest/monitoring.html  
**文档版本**: Spark 4.3.0  
**翻译日期**: 2025-01-21

## 概述

监控 Spark 应用程序有几种方式：Web UI、指标系统、外部工具和 REST API。

## Web 界面

### Spark UI

每个 SparkContext 默认在端口 4040 上启动一个 Web UI，显示：

- **调度器阶段和任务**
- **RDD 大小和内存使用情况**
- **环境信息**
- **正在运行的 Executor 信息**

**访问地址**: `http://<driver-node>:4040`

如果同一主机上运行多个 SparkContext，它们会绑定到连续的端口（4041、4042 等）。

**配置**:
- **`spark.ui.enabled`** (默认: `true`) - 启用 Web UI
- **`spark.ui.port`** (默认: `4040`) - UI 端口

## 历史服务器

应用程序完成后查看 UI。

### 配置

**启用事件日志**:
```properties
spark.eventLog.enabled=true
spark.eventLog.dir=hdfs://namenode/shared/spark-logs
```

**启动历史服务器**:
```bash
./sbin/start-history-server.sh
```

**访问地址**: `http://<server-url>:18080`

### 关键配置

- **`spark.history.fs.logDirectory`** (默认: `file:/tmp/spark-events`) - 事件日志位置
- **`spark.history.ui.port`** (默认: `18080`) - 端口号
- **`spark.history.retainedApplications`** (默认: `50`) - 在缓存中保留的应用数量
- **`spark.history.fs.cleaner.enabled`** (默认: `false`) - 启用定期清理
- **`spark.history.fs.cleaner.maxAge`** (默认: `7d`) - 文件保留时间

### 事件日志滚动

对于长时间运行的应用：

```properties
spark.eventLog.rolling.enabled=true
spark.eventLog.rolling.maxFileSize=<size>
spark.history.fs.eventLog.rolling.maxFilesToRetain=<number>
```

## REST API

Spark 提供了用于监控的 REST API。

### 基础端点

**基础路径**: `/api/v1`

### 关键端点

| 端点 | 描述 |
|------|------|
| `/applications` | 列出所有应用程序 |
| `/applications/[app-id]/jobs` | 应用的作业 |
| `/applications/[app-id]/stages` | 应用的阶段 |
| `/applications/[app-id]/executors` | 活跃的 Executor |
| `/applications/[app-id]/allexecutors` | 所有 Executor（活跃/已终止） |
| `/applications/[app-id]/storage/rdd` | RDD 存储信息 |
| `/applications/[app-id]/sql` | SQL 查询 |

### 查询参数

- `?status=` - 按状态过滤
- `?details=true` - 获取详细信息
- `?offset=` - 分页偏移量
- `?limit=` - 限制结果数量

### 示例

```bash
# 获取所有应用程序
curl http://localhost:4040/api/v1/applications

# 获取特定应用的作业
curl http://localhost:4040/api/v1/applications/app-id/jobs

# 获取 Executor 信息
curl http://localhost:4040/api/v1/applications/app-id/executors
```

## 指标系统

Spark 有基于 Dropwizard Metrics Library 的可配置指标系统。

### 配置文件

**配置文件**: `$SPARK_HOME/conf/metrics.properties`

### 组件实例

- **`driver`** - Driver 进程
- **`executor`** - Executor 进程
- **`master`** - Standalone master
- **`worker`** - Standalone worker
- **`applicationMaster`** - YARN ApplicationMaster
- **`shuffleService`** - Shuffle 服务

### 可用的 Sink

| Sink | 描述 |
|------|------|
| `ConsoleSink` | 控制台输出 |
| `CSVSink` | CSV 文件 |
| `JmxSink` | JMX 控制台 |
| `MetricsServlet` | 通过 HTTP 输出 JSON |
| `PrometheusServlet` | Prometheus 格式 |
| `GraphiteSink` | Graphite |
| `Slf4jSink` | 日志条目 |
| `StatsdSink` | StatsD |

### Graphite 配置示例

```properties
spark.metrics.conf.*.sink.graphite.class=org.apache.spark.metrics.sink.GraphiteSink
spark.metrics.conf.*.sink.graphite.host=<hostname>
spark.metrics.conf.*.sink.graphite.port=<port>
spark.metrics.conf.*.sink.graphite.period=10
spark.metrics.conf.*.sink.graphite.unit=seconds
```

### Prometheus 配置示例

```properties
spark.metrics.conf.*.sink.prometheusServlet.class=org.apache.spark.metrics.sink.PrometheusServlet
spark.metrics.conf.*.sink.prometheusServlet.path=/metrics/prometheus
```

## 关键指标

### Driver 指标

**命名空间示例**:

- **`BlockManager.*`** - 内存和磁盘使用情况
- **`DAGScheduler.*`** - 作业/阶段统计
- **`LiveListenerBus.*`** - 事件处理
- **`ExecutorAllocationManager.*`** - 动态分配

### Executor 指标

**I/O 操作**:
- `executor.bytesRead` - 读取的字节数
- `executor.bytesWritten` - 写入的字节数

**CPU 和 GC**:
- `executor.cpuTime` - CPU 时间
- `executor.jvmGCTime` - JVM GC 时间

**Shuffle 操作**:
- `executor.shuffleBytesWritten` - Shuffle 写入字节数
- `executor.shuffleRecordsRead` - Shuffle 读取记录数

**内存使用**:
- `ExecutorMetrics.JVMHeapMemory` - JVM 堆内存
- `ExecutorMetrics.JVMOffHeapMemory` - JVM 堆外内存

### Executor 任务指标（通过 REST API）

- **`executorRunTime`** - Executor 运行时间
- **`executorCpuTime`** - Executor CPU 时间
- **`jvmGCTime`** - JVM GC 时间
- **`memoryBytesSpilled`** - 溢出到磁盘的内存字节数
- **`inputMetrics.*`** - 输入指标
- **`outputMetrics.*`** - 输出指标
- **`shuffleReadMetrics.*`** - Shuffle 读取指标
- **`shuffleWriteMetrics.*`** - Shuffle 写入指标

## Prometheus 端点

| 组件 | 端口 | 端点 |
|------|------|------|
| Master | 8080 | `/metrics/master/prometheus/` |
| Worker | 8081 | `/metrics/prometheus/` |
| Driver | 4040 | `/metrics/prometheus/` |
| Driver | 4040 | `/metrics/executors/prometheus/` |

## 高级功能

### 自定义插件

实现自定义监控插件：

```properties
spark.plugins=com.example.MyPlugin
spark.plugins.defaultList=com.example.DefaultPlugin
```

实现 `org.apache.spark.api.plugin.SparkPlugin` 接口。

### 外部分析工具

**集群级监控**:
- **Ganglia** - 集群范围监控
- **Prometheus** - 时序数据库和监控系统

**操作系统分析**:
- **dstat** - 系统资源统计
- **iostat** - CPU 和 I/O 统计
- **iotop** - I/O 监控

**JVM 实用工具**:
- **jstack** - 线程堆栈跟踪
- **jmap** - 堆内存详情
- **jstat** - JVM 统计
- **jconsole** - Java 监控控制台

## 监控最佳实践

### 1. 启用事件日志

对于生产环境，始终启用事件日志以便事后分析：

```properties
spark.eventLog.enabled=true
spark.eventLog.dir=hdfs://namenode/shared/spark-logs
```

### 2. 使用 Prometheus

对于现代监控栈，配置 Prometheus 端点：

```properties
spark.ui.prometheus.enabled=true
spark.executor.processTreeMetrics.enabled=true
```

### 3. 监控关键指标

重点关注：

- **内存使用**: 防止 OOM
- **GC 时间**: 识别 GC 压力
- **Shuffle 指标**: 检测数据倾斜
- **任务失败率**: 识别不稳定的 Executor

### 4. 设置告警

基于以下指标设置告警：

- Executor 失败率高
- 长时间的 GC 暂停
- 内存使用接近上限
- 任务执行时间异常

### 5. 定期审查历史服务器

使用历史服务器：

- 比较不同运行的性能
- 识别性能退化
- 分析失败的作业

## 故障排查

### 常见问题

**1. UI 无法访问**
- 检查防火墙规则
- 验证端口未被占用
- 确认 `spark.ui.enabled=true`

**2. 历史服务器为空**
- 验证 `spark.eventLog.enabled=true`
- 检查日志目录权限
- 确认日志目录路径正确

**3. 指标未出现**
- 检查 `metrics.properties` 配置
- 验证 sink 类路径
- 检查网络连接到 sink

**4. REST API 返回 404**
- 确认应用程序正在运行
- 验证应用 ID 正确
- 检查 API 端点路径

## 总结

有效的监控对于：

- **性能优化** - 识别瓶颈
- **容量规划** - 了解资源使用情况
- **故障排查** - 快速诊断问题
- **成本优化** - 高效利用资源

选择适合您需求的监控工具组合，并建立定期审查指标的流程。
