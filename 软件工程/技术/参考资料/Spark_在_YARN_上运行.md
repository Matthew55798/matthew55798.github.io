# Spark 在 YARN 上运行

> **原文链接**: https://spark.apache.org/docs/latest/running-on-yarn.html
> 
> **文档版本**: Apache Spark Latest
> 
> **翻译日期**: 2025-01-20

---

## 安全性

默认情况下不启用身份验证等安全功能。在部署对互联网或不可信网络开放的集群时，保护集群访问以防止未经授权的应用程序在集群上运行非常重要。在运行 Spark 之前，请参阅 [Spark 安全文档](https://spark.apache.org/docs/latest/security.html) 以及本文档中的具体安全章节。

## 在 YARN 上启动 Spark

Apache Hadoop 从 3.5.0 版本开始支持 Java 17，而 Apache Spark 从 4.0.0 版本开始要求至少 Java 17。在 Hadoop 版本低于 3.5.0 的 YARN 集群上运行时，应为 Spark 应用程序配置不同的 JDK。详情请参阅 [为 Spark 应用程序配置不同的 JDK](#为-spark-应用程序配置不同的-jdk) 章节。

确保 `HADOOP_CONF_DIR` 或 `YARN_CONF_DIR` 指向包含 Hadoop 集群（客户端）配置文件的目录。这些配置用于写入 HDFS 并连接到 YARN ResourceManager。此目录中的配置将分发到 YARN 集群，以便应用程序使用的所有容器都使用相同的配置。如果配置引用了非 YARN 管理的 Java 系统属性或环境变量，这些属性或变量也应在 Spark 应用程序的配置中设置（driver、executors 以及在 client 模式下运行的 AM）。

有两种部署模式可用于在 YARN 上启动 Spark 应用程序：

- **cluster 模式**：Spark driver 在由 YARN 管理的 Application Master 进程内运行，客户端在启动应用程序后可以离开
- **client 模式**：driver 在客户端进程中运行，Application Master 仅用于向 YARN 请求资源

与 Spark 支持的其他集群管理器不同（其中 master 的地址在 `--master` 参数中指定），在 YARN 模式下，ResourceManager 的地址从 Hadoop 配置中获取。因此，`--master` 参数为 `yarn`。

### 以 cluster 模式启动 Spark 应用程序

```bash
$ ./bin/spark-submit --class path.to.your.Class --master yarn --deploy-mode cluster [options] <app jar> [app options]
```

**示例：**

```bash
$ ./bin/spark-submit --class org.apache.spark.examples.SparkPi \
    --master yarn \
    --deploy-mode cluster \
    --driver-memory 4g \
    --executor-memory 2g \
    --executor-cores 1 \
    --queue thequeue \
    examples/jars/spark-examples*.jar \
    10
```

上述命令启动一个 YARN 客户端程序，该程序启动默认的 Application Master。然后 SparkPi 将作为 Application Master 的子线程运行。客户端将定期轮询 Application Master 以获取状态更新并将其显示在控制台中。应用程序运行完成后，客户端将退出。有关如何查看 driver 和 executor 日志，请参阅下面的 [调试应用程序](#调试应用程序) 章节。

### 以 client 模式启动 Spark 应用程序

执行相同操作，但将 `cluster` 替换为 `client`。以下示例展示如何在 `client` 模式下运行 `spark-shell`：

```bash
$ ./bin/spark-shell --master yarn --deploy-mode client
```

### 添加其他 JAR 文件

在 `cluster` 模式下，driver 在与客户端不同的机器上运行，因此 `SparkContext.addJar` 对客户端本地的文件不会开箱即用。要使客户端上的文件可供 `SparkContext.addJar` 使用，请在启动命令中使用 `--jars` 选项包含它们。

```bash
$ ./bin/spark-submit --class my.main.Class \
    --master yarn \
    --deploy-mode cluster \
    --jars my-other-jar.jar,my-other-other-jar.jar \
    my-main-jar.jar \
    app_arg1 app_arg2
```

## 准备工作

在 YARN 上运行 Spark 需要使用支持 YARN 的 Spark 二进制发行版。可以从项目网站的 [下载页面](https://spark.apache.org/downloads.html) 下载二进制发行版。

Spark 二进制发行版有两种变体可供下载：

1. **with-hadoop 发行版**：预构建了特定版本的 Apache Hadoop，包含内置 Hadoop 运行时
2. **no-hadoop 发行版**：预构建了用户提供的 Hadoop，不包含内置 Hadoop 运行时（体积更小），但用户必须单独提供 Hadoop 安装

对于 **with-hadoop** 发行版：
- 由于已包含内置 Hadoop 运行时，默认情况下，当作业提交到 Hadoop YARN 集群时，为防止 jar 冲突，它不会将 YARN 的类路径填充到 Spark 中
- 要覆盖此行为，可以设置 `spark.yarn.populateHadoopClasspath=true`
- 如果应用程序依赖于仅在集群中可用的某个库，可以尝试通过设置上述属性来填充 YARN 类路径
- 如果这样做遇到 jar 冲突问题，则需要将其关闭并将此库包含在应用程序 jar 中

对于 **no-hadoop** 发行版：
- Spark 默认会填充 YARN 的类路径以获取 Hadoop 运行时

要自己构建 Spark，请参阅 [构建 Spark](https://spark.apache.org/docs/latest/building-spark.html)。

要使 Spark 运行时 jar 可从 YARN 端访问，可以指定 `spark.yarn.archive` 或 `spark.yarn.jars`。详情请参阅 [Spark 属性](#spark-属性) 章节。如果既未指定 `spark.yarn.archive` 也未指定 `spark.yarn.jars`，Spark 将创建一个包含 `$SPARK_HOME/jars` 下所有 jar 的 zip 文件并将其上传到分布式缓存。

## 配置

Spark 在 YARN 上的大多数配置与其他部署模式相同。有关这些配置的更多信息，请参阅 [配置页面](https://spark.apache.org/docs/latest/configuration.html)。以下是特定于 Spark on YARN 的配置。

### Spark 属性

#### 资源分配

| 属性名称 | 默认值 | 含义 |
|---------|--------|------|
| `spark.yarn.am.memory` | 512m | client 模式下 Application Master 使用的内存量，格式与 JVM 内存字符串相同（如 `512m`、`2g`）。在 cluster 模式下，使用 `spark.driver.memory` 代替 |
| `spark.yarn.am.cores` | 1 | client 模式下 Application Master 使用的核心数。在 cluster 模式下，使用 `spark.driver.cores` 代替 |
| `spark.yarn.am.memoryOverhead` | AM 内存 * 0.10，最小 384m | 分配给 client 模式下 Application Master 的堆外内存量（以 MiB 为单位）。这是用于 VM 开销、内部字符串、其他本机开销等的内存。这往往会随着容器大小的增加而增长（通常为 6-10%）|
| `spark.yarn.executor.memoryOverhead` | executor 内存 * 0.10，最小 384m | 分配给每个 executor 的堆外内存量（以 MiB 为单位）。这是用于 VM 开销、内部字符串、其他本机开销等的内存 |
| `spark.executor.instances` | 2 | 静态分配的 executor 数量。使用 `spark.dynamicAllocation.enabled` 时，初始 executor 数量至少为这么多 |
| `spark.executor.cores` | YARN 容器中 1 个 | 每个 executor 使用的核心数 |
| `spark.executor.memory` | 1g | 每个 executor 使用的内存量 |

#### YARN 队列和标签

| 属性名称 | 默认值 | 含义 |
|---------|--------|------|
| `spark.yarn.queue` | default | 应用程序提交到的 YARN 队列的名称 |
| `spark.yarn.am.nodeLabelExpression` | (none) | 一个 YARN 节点标签表达式，用于限制 Application Master 可以调度到的节点集。只有大于或等于 2.6 的 YARN 版本支持节点标签表达式，因此在针对早期版本运行时，此属性将被忽略 |
| `spark.yarn.executor.nodeLabelExpression` | (none) | 一个 YARN 节点标签表达式，用于限制 executor 可以调度到的节点集。只有大于或等于 2.6 的 YARN 版本支持节点标签表达式，因此在针对早期版本运行时，此属性将被忽略 |

#### JAR 和文件分发

| 属性名称 | 默认值 | 含义 |
|---------|--------|------|
| `spark.yarn.jars` | (none) | 包含要分发到 YARN 容器的 Spark 代码的 jar 位置列表。如果未提供，Spark 将创建一个包含 `$SPARK_HOME/jars` 下所有 jar 的 zip 文件并将其上传到分布式缓存。建议将 Spark jar 安装在 HDFS 中的某个位置，并使用此配置指向它们 |
| `spark.yarn.archive` | (none) | 包含所需 Spark jar 的归档，用于分发到 YARN 缓存。如果设置，此配置将替代 `spark.yarn.jars`，该归档将在所有应用程序的容器中使用。归档应在其根目录中包含 jar 文件。与以前的选项一样，归档也可以托管在 HDFS 上以加快文件分发速度 |
| `spark.yarn.dist.jars` | (none) | 添加到 driver 和 executor 的类路径的其他 jar 的逗号分隔列表。支持 glob 通配符 |
| `spark.yarn.dist.files` | (none) | 要放置在每个 executor 工作目录中的文件的逗号分隔列表。支持 glob 通配符 |
| `spark.yarn.dist.archives` | (none) | 要提取到每个 executor 工作目录中的归档的逗号分隔列表。支持 glob 通配符 |
| `spark.yarn.dist.forceDownloadSchemes` | (none) | 以逗号分隔的方案列表，对于这些方案，即使文件不存在于本地（即不以 file:/ 开头），也会强制将文件下载到 AM 的本地文件系统 |

#### 安全和身份验证

| 属性名称 | 默认值 | 含义 |
|---------|--------|------|
| `spark.yarn.principal` | (none) | 运行 Spark 应用程序的主体（Principal） |
| `spark.yarn.keytab` | (none) | 包含上述主体的 keytab 文件的完整路径。此 keytab 将通过安全分布式缓存复制到运行 Application Master 的节点，以便定期更新登录票据和委托令牌 |
| `spark.yarn.credentials.file` | (none) | 包含要分发到集群的凭据的文件路径。格式和位置与 `spark.yarn.credentials.{service}.enabled` 委托令牌收集器为其创建凭据的文件相同 |
| `spark.yarn.credentials.{service}.enabled` | true | 控制是否应为特定服务收集凭据。默认情况下，收集所有受支持服务的凭据，但如果与应用程序交互的服务不需要，可以禁用 |

#### 其他属性

| 属性名称 | 默认值 | 含义 |
|---------|--------|------|
| `spark.yarn.submit.file.replication` | HDFS 默认副本数（通常为 3）| 应用程序上传到 HDFS 的文件的 HDFS 副本级别。这些文件包括 Spark jar、应用程序 jar 和任何分布式缓存文件/归档 |
| `spark.yarn.stagingDir` | 当前用户的主目录 | Spark 应用程序运行时使用的暂存目录 |
| `spark.yarn.preserve.staging.files` | false | 设置为 true 以在作业结束时保留暂存文件（Spark jar、应用程序 jar、分布式缓存文件）而不是删除它们 |
| `spark.yarn.scheduler.reporterThread.maxFailures` | 5 | Spark 应用程序与 YARN 通信的报告器线程在失败此次数后将导致应用程序失败 |
| `spark.yarn.max.executor.failures` | executor 数量 * 2，最小值为 3 | 应用程序失败前的最大 executor 失败次数 |
| `spark.yarn.historyServer.address` | (none) | Spark 历史服务器的地址，例如 `host.com:18080`。该地址不应包含方案（`http://`）。默认为不设置，因为历史服务器是可选服务。当 Spark 应用程序完成从 ResourceManager UI 链接到 Spark 历史服务器 UI 时使用此地址。对于此属性，可以通过在历史服务器的配置中设置 `spark.yarn.historyServer.address` 来动态识别 YARN 属性 |
| `spark.yarn.access.hadoopFileSystems` | (none) | Spark 应用程序将访问的安全 Hadoop 文件系统的逗号分隔列表。例如，`spark.yarn.access.hadoopFileSystems=hdfs://nn1.com:8032,hdfs://nn2.com:8032`。Spark 应用程序必须有权访问列出的文件系统，并且必须正确配置 Kerberos 才能访问它们（在同一领域或受信任的领域中）。Spark 为每个文件系统获取安全令牌，以便 Spark 应用程序可以访问这些远程 Hadoop 文件系统。每当应用程序需要访问 Hadoop 文件系统时都会使用 `spark.yarn.access.hadoopFileSystems`，该文件系统不是运行 Spark 应用程序的 YARN 集群的默认 Hadoop 文件系统 |
| `spark.yarn.access.namenodes` | (none) | 已弃用。使用 `spark.yarn.access.hadoopFileSystems` 代替 |
| `spark.yarn.appMasterEnv.[EnvironmentVariableName]` | (none) | 添加通过 `EnvironmentVariableName` 指定的环境变量到 Application Master 进程启动。用户可以指定多个，以设置多个环境变量。在 cluster 模式下，这控制 Spark driver 的环境；在 client 模式下，它仅控制 executor 启动器的环境 |
| `spark.yarn.containerLauncherMaxThreads` | 25 | 用于启动 executor 容器的 Application Master 中的最大线程数 |
| `spark.yarn.am.extraJavaOptions` | (none) | client 模式下传递给 Application Master 的一串额外 JVM 选项。在 cluster 模式下，使用 `spark.driver.extraJavaOptions` 代替。注意，使用此选项设置最大堆大小（-Xmx）设置是非法的。可以使用 `spark.yarn.am.memory` 设置最大堆大小设置 |
| `spark.yarn.am.extraLibraryPath` | (none) | client 模式下启动 Application Master 时使用的额外库路径 |
| `spark.yarn.maxAppAttempts` | YARN 中的 `yarn.resourcemanager.am.max-attempts` | 提交应用程序的最大尝试次数。它不应大于 YARN 配置中的全局最大尝试次数 |
| `spark.yarn.am.attemptFailuresValidityInterval` | (none) | 定义 Application Master 失败跟踪的有效性间隔。如果 AM 已运行至少定义的间隔，则 AM 失败计数将重置。如果未配置，则不启用此功能 |
| `spark.yarn.executor.failuresValidityInterval` | (none) | 定义 executor 失败跟踪的有效性间隔。超过有效性间隔的 executor 失败将被忽略 |
| `spark.yarn.submit.waitAppCompletion` | true | 在 YARN cluster 模式下，控制客户端是否等待应用程序完成后退出。如果设置为 true，客户端进程将保持活动状态报告应用程序的状态。否则，客户端进程将在提交后退出 |
| `spark.yarn.am.waitTime` | 100s | 在 YARN cluster 模式下，YARN Application Master 等待 SparkContext 初始化的时间。在 YARN client 模式下，YARN Application Master 等待 driver 连接到它的时间 |
| `spark.yarn.queue` | default | 应用程序提交到的 YARN 队列的名称 |
| `spark.yarn.jars` | (none) | 包含要分发到 YARN 容器的 Spark 代码的 jar 位置列表 |
| `spark.yarn.user.classpath.first` | false | 是否将用户类路径条目放在系统类路径之前 |
| `spark.yarn.priority` | (none) | 应用程序优先级。0 是最高优先级，整数值越大，优先级越低 |

### YARN 特定的 Kerberos 配置

| 属性名称 | 默认值 | 含义 |
|---------|--------|------|
| `spark.kerberos.keytab` | (none) | Kerberos keytab 文件的完整路径 |
| `spark.kerberos.principal` | (none) | 用于 Kerberos 身份验证的主体名称 |
| `spark.yarn.kerberos.relogin.period` | 1m | 检查是否应从 keytab 重新登录的频率 |

### 历史服务器自定义 Executor 日志 URL 的可用模式

| 模式 | 含义 |
|------|------|
| `{{HTTP_SCHEME}}` | 用于访问节点管理器的 HTTP 方案，HTTP 或 HTTPS |
| `{{NM_HOST}}` | 运行容器的节点管理器主机 |
| `{{NM_PORT}}` | 节点管理器的 HTTP 端口 |
| `{{NM_HTTP_PORT}}` | 节点管理器的 HTTP 端口 |
| `{{NM_HTTPS_PORT}}` | 节点管理器的 HTTPS 端口 |
| `{{CLUSTER_ID}}` | YARN 集群标识符 |
| `{{CONTAINER_ID}}` | 容器标识符 |
| `{{USER}}` | 启动应用程序的用户 |
| `{{FILE_NAME}}` | 日志文件的名称 |

**配置示例：**

假设您希望将日志 URL 链接直接指向 Job History Server 而不是让 NodeManager HTTP 服务器重定向它，您可以这样配置 `spark.history.custom.executor.log.url`：

```
{{HTTP_SCHEME}}<JHS_HOST>:<JHS_PORT>/jobhistory/logs/{{NM_HOST}}:{{NM_PORT}}/{{CONTAINER_ID}}/{{CONTAINER_ID}}/{{USER}}/{{FILE_NAME}}?start=-4096
```

**注意**：您需要将 `<JHS_HOST>` 和 `<JHS_PORT>` 替换为实际值。

## 调试应用程序

在 YARN 术语中，executors 和 application masters 在"容器"内运行。YARN 有两种模式在应用程序完成后处理容器日志。

### 日志聚合已启用

如果启用了日志聚合（使用 `yarn.log-aggregation-enable` 配置），容器日志将被复制到 HDFS 并在本地机器上删除。可以使用 `yarn logs` 命令从集群上的任何位置查看这些日志。

```bash
yarn logs -applicationId <app ID>
```

此命令将打印给定应用程序所有容器中所有日志文件的内容。您还可以使用 HDFS shell 或 API 直接在 HDFS 中查看容器日志文件。可以通过查看 YARN 配置（`yarn.nodemanager.remote-app-log-dir` 和 `yarn.nodemanager.remote-app-log-dir-suffix`）找到它们所在的目录。

这些日志也可在 Spark Web UI 的 Executors 选项卡下查看。您需要同时运行 Spark history server 和 MapReduce history server，并在 `yarn-site.xml` 中正确配置 `yarn.log.server.url`。Spark history server UI 上的日志 URL 将重定向您到 MapReduce history server 以显示聚合的日志。

### 日志聚合未启用

当日志聚合未启用时，日志将在每台机器上本地保留在 `YARN_APP_LOGS_DIR` 下，通常配置为 `/tmp/logs` 或 `$HADOOP_HOME/logs/userlogs`（取决于 Hadoop 版本和安装）。查看容器的日志需要转到包含它们的主机并在此目录中查找。子目录按应用程序 ID 和容器 ID 组织日志文件。

这些日志也可在 Spark Web UI 的 Executors 选项卡下查看，不需要运行 MapReduce history server。

### 调试容器启动环境

要查看每个容器的启动环境，请将 `yarn.nodemanager.delete.debug-delay-sec` 增加到一个较大的值（例如 `36000`），然后通过启动容器的节点上的 `yarn.nodemanager.local-dirs` 访问应用程序缓存。此目录包含启动脚本、JAR 和用于启动每个容器的所有环境变量。此过程对于调试类路径问题特别有用。（注意，启用此功能需要对集群设置的管理员权限和所有节点管理器的重启。因此，这不适用于托管集群。）

### 自定义日志配置

要为 Application Master 或 executors 使用自定义 log4j2 配置，有以下选项：

1. 使用 `spark-submit` 上传自定义 `log4j2.properties`，将其添加到要与应用程序一起上传的文件的 `--files` 列表中
2. 将 `-Dlog4j.configurationFile=<配置文件位置>` 添加到 `spark.driver.extraJavaOptions`（对于 driver）或 `spark.executor.extraJavaOptions`（对于 executors）。注意，如果使用文件，应明确提供 `file:` 协议，并且文件需要在所有节点上本地存在
3. 更新 `$SPARK_CONF_DIR/log4j2.properties` 文件，它将与其他配置一起自动上传。注意，如果指定了多个选项，其他 2 个选项的优先级高于此选项

**注意**：对于第一个选项，executors 和 Application Master 将共享相同的 log4j 配置，当它们在同一节点上运行时可能会导致问题（例如，尝试写入同一日志文件）。

如果需要引用 YARN 中放置日志文件的正确位置以便 YARN 可以正确显示和聚合它们，请在 `log4j2.properties` 中使用 `spark.yarn.app.container.log.dir`。例如：

```properties
appender.file_appender.fileName=${sys:spark.yarn.app.container.log.dir}/spark.log
```

对于流式应用程序，配置 `RollingFileAppender` 并将文件位置设置为 YARN 的日志目录将避免大型日志文件造成的磁盘溢出，并且可以使用 YARN 的日志实用程序访问日志。

### 自定义 metrics.properties

要为 Application Master 和 executors 使用自定义 `metrics.properties`，请更新 `$SPARK_CONF_DIR/metrics.properties` 文件。它将自动与其他配置一起上传，因此您无需使用 `--files` 手动指定它。

## 资源分配和配置概述

请务必阅读 [配置页面](https://spark.apache.org/docs/latest/configuration.html) 上的"自定义资源调度和配置概述"部分。本节仅讨论资源调度的 YARN 特定方面。

YARN 需要配置以支持用户希望与 Spark 一起使用的任何资源。YARN 上的资源调度是在 YARN 3.1.0 中添加的。有关配置资源和正确设置隔离的更多信息，请参阅 YARN 文档。理想情况下，资源应设置为隔离的，以便 executor 只能看到分配给它的资源。如果未启用隔离，用户负责创建一个发现脚本，确保资源不会在 executors 之间共享。

YARN 支持用户定义的资源类型，但具有 GPU（`yarn.io/gpu`）和 FPGA（`yarn.io/fpga`）的内置类型。因此，如果您使用这些资源中的任何一个，Spark 可以将您对 Spark 资源的请求转换为 YARN 资源，您只需指定 `spark.{driver/executor}.resource.` 配置。注意，如果您对 YARN 的 GPU 或 FPGA 使用自定义资源类型，可以使用 `spark.yarn.resourceGpuDeviceName` 和 `spark.yarn.resourceFpgaDeviceName` 更改 Spark 映射。如果您使用 FPGA 或 GPU 以外的资源，用户负责为 YARN（`spark.yarn.{driver/executor}.resource.`）和 Spark（`spark.{driver/executor}.resource.`）指定配置。

**示例 1：请求 GPU**

用户希望为每个 executor 请求 2 个 GPU。用户只需指定 `spark.executor.resource.gpu.amount=2`，Spark 将处理从 YARN 请求 `yarn.io/gpu` 资源类型。

**示例 2：自定义资源**

如果用户有一个用户定义的 YARN 资源，比如叫 `acceleratorX`，那么用户必须指定：
- `spark.yarn.executor.resource.acceleratorX.amount=2`
- `spark.executor.resource.acceleratorX.amount=2`

### 资源发现脚本

YARN 不会告诉 Spark 分配给每个容器的资源地址。因此，用户必须指定一个发现脚本，该脚本在启动时由 executor 运行以发现该 executor 可用的资源。您可以在 `examples/src/main/scripts/getGpusResources.sh` 中找到示例脚本。

脚本必须设置执行权限，用户应设置权限以不允许恶意用户修改它。脚本应以 ResourceInformation 类格式将 JSON 字符串写入 STDOUT。这包含资源名称和仅对该 executor 可用的资源地址数组。

## 阶段级调度概述

YARN 上支持阶段级调度：

- **禁用动态分配时**：允许用户在阶段级别指定不同的任务资源要求，并将使用启动时请求的相同 executors
- **启用动态分配时**：允许用户在阶段级别指定任务和 executor 资源要求，并将请求额外的 executors

需要注意的是，YARN 特定的一点是，每个 ResourceProfile 在 YARN 上需要不同的容器优先级。映射很简单，ResourceProfile id 成为优先级，在 YARN 上较低的数字是较高的优先级。这意味着较早创建的配置文件将在 YARN 中具有更高的优先级。通常这不会有问题，因为 Spark 在开始另一个阶段之前完成一个阶段，唯一可能受到影响的情况是在作业服务器类型的场景中，所以这是需要记住的事情。

**注意**：在基本默认配置文件和自定义 ResourceProfiles 之间处理自定义资源的方式有所不同：

- **基本默认配置文件**：要允许用户请求具有额外资源的 YARN 容器而不让 Spark 对其进行调度，用户可以通过 `spark.yarn.executor.resource.` 配置指定资源。这些配置仅在基本默认配置文件中使用，不会传播到任何其他自定义 ResourceProfiles。这是因为如果您希望某个阶段没有这些资源，将无法删除它们。这导致您的默认配置文件获得在 `spark.yarn.executor.resource.` 中定义的自定义资源加上 GPU 或 FPGA 的 Spark 定义资源。Spark 将 GPU 和 FPGA 资源转换为 YARN 内置类型 `yarn.io/gpu` 和 `yarn.io/fpga`，但不知道任何其他资源的映射。任何其他 Spark 自定义资源都不会传播到 YARN 以用于默认配置文件。因此，如果您希望 Spark 基于自定义资源进行调度并让 YARN 请求它，您必须在 YARN（`spark.yarn.{driver/executor}.resource.`）和 Spark（`spark.{driver/executor}.resource.`）配置中都指定它。如果您只想要具有额外资源的 YARN 容器但不想让 Spark 使用它们进行调度，请省略 Spark 配置

- **自定义 ResourceProfiles**：目前没有办法仅指定 YARN 资源而不让 Spark 对其进行调度。这意味着对于自定义 ResourceProfiles，我们将 ResourceProfile 中定义的所有资源传播到 YARN。我们仍然将 GPU 和 FPGA 转换为 YARN 内置类型。这要求您指定的任何自定义资源的名称与它们在 YARN 中定义的名称相匹配

## 重要注意事项

- 是否在调度决策中满足核心请求取决于使用的调度器以及它的配置方式
- 在 `cluster` 模式下，Spark executors 和 Spark driver 使用的本地目录将是为 YARN 配置的本地目录（Hadoop YARN 配置 `yarn.nodemanager.local-dirs`）。如果用户指定 `spark.local.dir`，它将被忽略。在 `client` 模式下，Spark executors 将使用为 YARN 配置的本地目录，而 Spark driver 将使用 `spark.local.dir` 中定义的那些。这是因为 Spark driver 在 `client` 模式下不在 YARN 集群上运行，只有 Spark executors 在
- `--files` 和 `--archives` 选项支持使用 `#` 指定文件名，类似于 Hadoop。例如，您可以指定：`--files localtest.txt#appSees.txt`，这会将您本地命名为 `localtest.txt` 的文件上传到 HDFS 中，但链接名称为 `appSees.txt`，您的应用程序在 YARN 上运行时应使用名称 `appSees.txt` 引用它
- 如果在 `cluster` 模式下使用本地文件，`--jars` 选项允许 `SparkContext.addJar` 函数工作。如果使用 HDFS、HTTP、HTTPS 或 FTP 文件，则不需要使用它

## Kerberos

Spark 中的标准 Kerberos 支持在 [安全页面](https://spark.apache.org/docs/latest/security.html#kerberos) 中介绍。

在 YARN 模式下，当访问 Hadoop 文件系统时，除了 Hadoop 配置中的默认文件系统外，Spark 还将自动为托管 Spark 应用程序暂存目录的服务获取委托令牌。

### Kerberos 故障排除

调试 Hadoop/Kerberos 问题可能"困难"。一个有用的技术是通过设置 `HADOOP_JAAS_DEBUG` 环境变量在 Hadoop 中启用 Kerberos 操作的额外日志记录。

```bash
export HADOOP_JAAS_DEBUG=true
```

JDK 类可以配置为通过系统属性 `sun.security.krb5.debug` 和 `sun.security.spnego.debug=true` 启用其 Kerberos 和 SPNEGO/REST 身份验证的额外日志记录：

```
-Dsun.security.krb5.debug=true -Dsun.security.spnego.debug=true
```

所有这些选项都可以在 Application Master 中启用：

```
spark.yarn.appMasterEnv.HADOOP_JAAS_DEBUG true
spark.yarn.am.extraJavaOptions -Dsun.security.krb5.debug=true -Dsun.security.spnego.debug=true
```

最后，如果 `org.apache.spark.deploy.yarn.Client` 的日志级别设置为 `DEBUG`，日志将包含获得的所有令牌的列表及其到期详细信息。

## 配置外部 Shuffle Service

要在 YARN 集群中的每个 NodeManager 上启动 Spark Shuffle Service，请按照以下说明操作：

1. 使用 YARN 配置文件构建 Spark。如果您使用的是预打包的发行版，请跳过此步骤

2. 找到 `spark-<version>-yarn-shuffle.jar`。如果您自己构建 Spark，它应该在 `$SPARK_HOME/common/network-yarn/target/scala-<version>` 下；如果您使用的是发行版，它应该在 `yarn` 下

3. 将此 jar 添加到集群中所有 NodeManagers 的类路径

4. 在每个节点的 `yarn-site.xml` 中，将 `spark_shuffle` 添加到 `yarn.nodemanager.aux-services`，然后将 `yarn.nodemanager.aux-services.spark_shuffle.class` 设置为 `org.apache.spark.network.yarn.YarnShuffleService`

5. 通过在 `etc/hadoop/yarn-site.xml` 中设置一些选项来增加 NodeManager 的堆大小。默认值（1GB 或更少）通常不够：

```xml
<property>
  <name>yarn.nodemanager.resource.memory-mb</name>
  <value>4096</value>
</property>
```

6. 重启集群上的所有 NodeManagers

以下额外配置选项在 Spark shuffle service 中可用：

| 属性名称 | 默认值 | 含义 |
|---------|--------|------|
| `spark.yarn.shuffle.stopOnFailure` | false | 是否在 Spark Shuffle Service 初始化失败时停止 NodeManager。这可以防止由于 Spark Shuffle Service 未运行而导致应用程序失败 |

## 使用 Apache Oozie 启动应用程序

Apache Oozie 可以作为工作流的一部分启动 Spark 应用程序。在安全集群中，启动的应用程序将需要相关的令牌来访问集群的服务。如果使用 keytab 启动 Spark，这是自动的。但是，如果 Spark 要在没有 keytab 的情况下启动，则必须安排设置安全性。有关详细信息，请参阅 [Oozie web site](https://oozie.apache.org/) 中的特定版本文档。

## 使用 Spark History Server 替换 Spark Web UI

可以使用应用程序历史服务器作为应用程序的跟踪 URL，方法是在 Spark 的配置中设置 `spark.yarn.historyServer.allowTracking=true`。这将导致 Spark 生成一个链接到应用程序历史服务器的跟踪 URL。用户可能更喜欢使用历史服务器来跟踪应用程序，因为历史服务器将在应用程序完成后持续存在。

要使用 Spark 历史服务器用于跟踪，应用程序需要设置以下内容：

```properties
spark.yarn.historyServer.allowTracking=true
```

Spark history server 的 URL 应该在 Spark 配置中设置：

```properties
spark.yarn.historyServer.address=<Spark history server 的 URL>
```

## 运行多个版本的 Spark Shuffle Service

在 Spark 应用程序中使用 `spark.shuffle.service.enabled=true` 时，可以在同一 YARN 集群上运行多个版本的 Spark。这对于在升级 Spark 版本时保持向后兼容性很有用。

从 YARN 2.9.0 开始，可以通过为不同版本的 Shuffle Service 使用隔离的类加载器来实现这一点。要使用此功能：

1. 将 Spark shuffle service jar 放置在不同的目录中，每个版本一个目录
2. 在 `yarn-site.xml` 中配置 `yarn.nodemanager.aux-services.spark_shuffle.classpath` 指向包含 jar 的目录
3. 重启 NodeManagers

这允许不同版本的 Spark 应用程序与同一 YARN 集群上的相应 Shuffle Service 版本进行通信。

## 为 Spark 应用程序配置不同的 JDK

在某些情况下，可能需要使用与 YARN 节点管理器不同的 JDK 来运行 Spark 应用程序，这可以通过为 YARN 容器和 `spark-submit` 进程设置 `JAVA_HOME` 环境变量来实现。

**注意**：Spark 假设在一个应用程序中运行的所有 JVM 进程使用相同版本的 JDK，否则您可能会遇到 JDK 序列化问题。

### 使用预安装的 JDK

要配置 Spark 应用程序使用已在所有节点上预安装在 `/opt/openjdk-17` 的 JDK：

```bash
$ export JAVA_HOME=/opt/openjdk-17
$ ./bin/spark-submit --class path.to.your.Class \
    --master yarn \
    --conf spark.yarn.appMasterEnv.JAVA_HOME=/opt/openjdk-17 \
    --conf spark.executorEnv.JAVA_HOME=/opt/openjdk-17 \
    <app jar> [app options]
```

### 使用分布式缓存分发 JDK

用户可能希望避免在 YARN 集群节点上安装不同的 JDK，在这种情况下，也可以使用 YARN 的分布式缓存来分发 JDK。例如，要使用 Java 21 运行 Spark 应用程序，准备一个 JDK 21 tarball `openjdk-21.tar.gz` 并将其解压到本地节点的 `/opt`，然后提交 Spark 应用程序：

```bash
$ export JAVA_HOME=/opt/openjdk-21
$ ./bin/spark-submit --class path.to.your.Class \
    --master yarn \
    --archives path/to/openjdk-21.tar.gz \
    --conf spark.yarn.appMasterEnv.JAVA_HOME=./openjdk-21.tar.gz/openjdk-21 \
    --conf spark.executorEnv.JAVA_HOME=./openjdk-21.tar.gz/openjdk-21 \
    <app jar> [app options]
```

---

## 相关资源

- [Apache Spark 官方文档](https://spark.apache.org/docs/latest/)
- [Spark 配置指南](https://spark.apache.org/docs/latest/configuration.html)
- [Spark 安全文档](https://spark.apache.org/docs/latest/security.html)
- [YARN 官方文档](https://hadoop.apache.org/docs/current/hadoop-yarn/hadoop-yarn-site/YARN.html)

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>