## log file parallel write（日志文件并行写入）

该事件涉及将重做记录（redo records）从日志缓冲区（log buffer）写入重做日志文件（redo log files）。

## library cache pin（库缓存固定）

该事件管理库缓存（library cache）的并发性。固定（pin）某个对象会导致其堆（heaps）被加载到内存中。如果某个客户端想要修改或检查该对象，则客户端必须在获取锁之后获取固定（pin）。

## library cache lock（库缓存锁）

该事件控制库缓存客户端之间的并发性。它在对象句柄上获取锁，以便实现以下任一目的：

-   某个客户端可以阻止其他客户端访问同一对象

-   该客户端可以长时间保持依赖关系，不允许其他客户端更改该对象

获取此锁还可用于在库缓存中定位对象。

## log buffer space（日志缓冲区空间）

当服务器进程（server processes）等待日志缓冲区中的可用空间时，会发生此事件，因为生成重做（redo）的速度比 LGWR（日志写入进程）能写出的速度更快。

操作

修改重做日志缓冲区的大小。如果日志缓冲区的大小合理，则确保联机重做日志（online redo logs）所在的磁盘不存在 I/O（输入/输出）争用。`log` `buffer` `space` 等待事件可能表明重做日志所在磁盘上的磁盘 I/O 争用，或日志缓冲区太小。检查包含重做日志的磁盘的 I/O 概况，以调查 I/O 系统是否为瓶颈。如果 I/O 系统没有问题，则重做日志缓冲区可能太小。增大重做日志缓冲区的大小，直到此事件不再显著。

## log file switch（日志文件切换）

通常会遇到两个等待事件：

-   log file switch (archiving needed)（日志文件切换（需要归档））

-   log file switch (checkpoint incomplete)（日志文件切换（检查点未完成））

在这两个事件中，LGWR 都无法切换到下一个联机重做日志文件。所有提交请求都会等待此事件。

操作

对于 `log` `file` `switch` (`archiving` `needed`)（日志文件切换（需要归档））事件，请检查归档进程为何无法及时归档日志。可能的原因如下：

-   归档目标（archive destination）的可用空间即将耗尽。

-   归档进程无法足够快地读取重做日志（与 LGWR 争用）。

-   归档进程无法足够快地写入（归档目标上的争用，或 ARCH 进程不足）。如果您已排除其他可能性（例如磁盘缓慢或归档目标已满），请考虑增加 ARCn 进程的数量。默认值为 2。

-   如果必须远程传送归档日志，请检查该进程是否因网络延迟而变慢，或因错误而导致写入无法完成。

根据瓶颈的性质，您可能需要重新分布 I/O 或为归档目标增加更多空间以缓解问题。对于 `log` `file` `switch` (`checkpoint` `incomplete`)（日志文件切换（检查点未完成））事件：

-   检查 DBWR（数据库写入进程）是否缓慢，可能原因是 I/O 系统过载或缓慢。检查 DBWR 的写入时间，检查 I/O 系统，如有必要，请重新分布 I/O。

-   检查重做日志的数量是否太少或大小是否太小。如果您拥有的重做日志很少或重做日志较小（例如 2 个 100K 的日志），并且您的系统生成的重做足以在 DBWR 完成检查点之前循环使用所有日志，则增大重做日志的大小或增加其数量。

## log file sync（日志文件同步）

当用户会话提交（commit）或回滚（rollback）时，会话的重做信息必须由 LGWR 刷新到重做日志文件中。执行 `COMMIT` 或 `ROLLBACK` 的服务器进程在此事件下等待重做日志的写入完成。

操作

如果此事件的等待在系统上构成显著的等待，或对遇到响应时间问题的用户或在系统上构成显著的等待时间量，则检查平均等待时间。

如果平均等待时间较低，但等待次数较多，则应用程序可能是在每次 `INSERT` 之后提交，而不是批量提交 `COMMIT`。应用程序可以通过每插入 50 行提交一次而不是每行提交来减少等待。

如果平均等待时间较高，则检查会话对日志写入进程的等待，看看它大部分时间在做什么以及等待什么。如果等待是由缓慢的 I/O 引起的，请尝试以下方法：

-   减少重做日志所在磁盘上的其他 I/O 活动，或使用专用磁盘。

-   将重做日志交替放置在不同的磁盘上，以最大限度减少归档进程对日志写入进程的影响。

-   将重做日志移动到更快的磁盘或更快的 I/O 子系统（例如，从 RAID 5 切换到 RAID 1）。

-   考虑使用裸设备（raw devices）（或磁盘供应商提供的模拟裸设备）来加快写入速度。

-   根据应用程序的类型，可以通过每 N 行提交一次而不是每行提交来批量执行 `COMMIT`，从而减少所需的日志文件同步次数。

## rdbms ipc reply（RDBMS IPC 回复）

该事件用于等待某个后台进程的回复。

## SQL\*Net 事件

以下事件表示数据库进程正在等待数据库链接或客户端进程的确认：

-   `SQL*Net break/reset to client`

-   `SQL*Net break/reset to dblink`

-   `SQL*Net message from client`

-   `SQL*Net message from dblink`

-   `SQL*Net message to client`

-   `SQL*Net message to dblink`

-   `SQL*Net more data from client`

-   `SQL*Net more data from dblink`

-   `SQL*Net more data to client`

-   `SQL*Net more data to dblink`

如果这些等待构成系统上或遇到响应时间问题的用户的等待时间的很大一部分，则网络或中间层可能是瓶颈。

与客户端相关的事件应按照 `SQL*Net` `message` `from` `client`（SQL\*Net 来自客户端的消息）事件所述的方式进行诊断。与数据库链接相关的事件应按照 `SQL*Net` `message` `from` `dblink`（SQL\*Net 来自数据库链接的消息）事件所述的方式进行诊断。

SQL\*Net message from client（SQL\*Net 来自客户端的消息）

尽管这是一个空闲事件，但解释此事件何时可用于诊断"哪些不是问题"非常重要。此事件表示服务器进程正在等待客户端进程分配工作。但是，在几种情况下，对于遇到较差响应时间的用户，此事件可能会累积大部分等待时间。原因可能是网络瓶颈，也可能是客户端进程上的资源瓶颈。

如果应用程序导致服务器与客户端之间产生大量流量，且网络延迟（一次往返的时间）较高，则可能发生网络瓶颈。症状包括以下各项：

-   此事件的大量等待

-   数据库和客户端进程大部分时间都处于空闲状态（等待网络流量）

要缓解网络瓶颈，请尝试以下方法：

-   调整应用程序以减少往返次数。

-   探索减少延迟的选项（例如，使用地面线路而非 `VSAT` 链路）。

-   更改系统配置，将流量较高的组件移至延迟较低的链路上。

如果客户端进程使用了大部分资源，则数据库端无能为力。症状包括以下各项：

-   等待次数可能不多，但等待的时间可能很显著

-   客户端进程的资源使用率很高

在某些情况下，您可以看到等待用户的等待时间与客户端进程使用的 CPU 量密切相关。此处的术语"客户端"是指 n 层架构中除数据库进程之外的任何进程（中间层、桌面客户端）。

SQL\*Net message from dblink（SQL\*Net 来自数据库链接的消息）

此事件表示会话已向远程节点发送消息，正在等待来自数据库链接的响应。由于以下原因，此时间可能会增加：

-   网络瓶颈

    相关信息，请参见"[SQL\*Net message from client（SQL\*Net 来自客户端的消息）](instance-tuning-using-performance-views.zh.md)"。

-   在远程节点上执行 SQL 所花费的时间

    查看远程节点上正在运行的 SQL 会很有用。登录远程数据库，找到由数据库链接创建的会话，并检查该会话正在运行的 SQL 语句。

-   往返消息的数量

    会话与远程节点之间的每条消息都会增加延迟时间和处理开销。为减少交换的消息数量，请使用数组提取（array fetch）和数组插入（array insert）。

SQL\*Net more data to client（SQL\*Net 向客户端发送更多数据）

服务器进程正在向客户端发送更多数据或消息。对客户端的上一个操作也是发送。

> 另请参阅：
>
> 有关网络优化的详细讨论，请参见 [Oracle Database Net Services Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=NETAG-GUID-FC114CA9-4166-4195-8EFD-DB4FE8733D3F)。

# 调优实例恢复性能：快速启动故障恢复（Fast-Start Fault Recovery）

本节介绍实例恢复（instance recovery），以及 Oracle 的快速启动故障恢复（Fast-Start Fault Recovery）如何在发生崩溃或实例故障时提高可用性。本节还提供了调优执行崩溃恢复和实例恢复所需时间的指导原则。

本节包含以下主题：

-   [关于实例恢复](instance-tuning-using-performance-views.zh.md)

-   [配置缓存恢复的持续时间：FAST\_START\_MTTR\_TARGET](instance-tuning-using-performance-views.zh.md)

-   [调优 FAST\_START\_MTTR\_TARGET 并使用 MTTR 顾问](instance-tuning-using-performance-views.zh.md)

## 关于实例恢复

实例恢复和崩溃恢复是在崩溃或系统故障后自动将重做日志记录应用到 Oracle 数据块的过程。在正常运行期间，如果实例是干净关闭的（例如使用 `SHUTDOWN IMMEDIATE` 语句），而不是异常终止，则尚未写入磁盘上数据文件的内存中更改将作为关闭期间执行的检查点（checkpoint）的一部分写入磁盘。

但是，如果单实例数据库崩溃，或者 Oracle RAC（真实应用集群）配置的所有实例都崩溃，则 Oracle 数据库将在下次启动时执行崩溃恢复。如果 Oracle RAC 配置的一个或多个实例崩溃，则幸存的实例会自动执行实例恢复。实例恢复和崩溃恢复分两步进行：先进行缓存恢复（cache recovery），然后进行事务恢复（transaction recovery）。

缓存恢复一完成，数据库即可打开，因此提高缓存恢复的性能对于提高可用性非常重要。

### 缓存恢复（前滚）

在缓存恢复步骤中，Oracle 数据库将重做日志文件中的所有已提交和未提交更改应用到受影响的数据库块。缓存恢复处理所需的工作量与数据库的变化速率（每秒的更新事务数）以及检查点之间的时间成正比。

### 事务恢复（回滚）

为使数据库保持一致，必须撤销崩溃时尚未提交的更改（即回滚）。在事务恢复步骤中，Oracle 数据库应用回滚段来撤销未提交的更改。

### 检查点与缓存恢复

Oracle 数据库会定期记录检查点。检查点是最高的系统更改号（system change number，SCN），已知所有小于或等于该 SCN 的数据块都已写出到数据文件。如果发生故障，则恢复期间只需应用包含高于检查点 SCN 的更改的重做记录。缓存恢复处理的持续时间由两个因素决定：在高于检查点 SCN 的 SCN 处有更改的数据块数量，以及查找这些更改需要读取的日志块数量。

检查点如何影响性能

频繁的检查点会比不频繁时更频繁地将脏缓冲区（dirty buffers）写入数据文件，从而在实例故障时缩短缓存恢复时间。如果检查点频繁，则应用当前检查点位置与日志末尾之间重做日志中的重做记录只涉及处理相对较少的数据块。这意味着恢复的缓存恢复阶段相当短。

但是，在高更新系统中，频繁的检查点会降低运行时性能，因为检查点会导致 DBWn 进程执行写入。

快速缓存恢复的权衡

要将缓存恢复的持续时间降至最低，必须强制 Oracle 数据库频繁执行检查点，从而将恢复期间需要应用的重做日志记录数量保持在最低限度。但是，在高更新系统中，频繁的检查点会增加正常数据库操作的额外开销。

如果日常运营效率比缩短恢复时间更重要，则降低因检查点而写入数据文件的频率。这应能提高运营效率，但也会增加缓存恢复时间。

## 配置缓存恢复的持续时间：FAST\_START\_MTTR\_TARGET

快速启动故障恢复功能缩短了缓存恢复所需的时间，并通过限制最近的重做记录与最后一次检查点之间生成的脏缓冲区数量和重做记录数量，使恢复有界且可预测。

快速启动故障恢复的基础是快速启动检查点（Fast-Start checkpointing）体系结构。与执行批量写入的传统事件驱动（即日志切换）检查点不同，快速启动检查点是增量执行的。每个 DBWn 进程都会定期将缓冲区写入磁盘以推进检查点位置。最旧的已修改块最先写入，以确保每次写入都能让检查点推进。快速启动检查点消除了传统检查点中出现的批量写入以及由此产生的 I/O 尖峰。

借助快速启动故障恢复功能，`FAST_START_MTTR_TARGET` 初始化参数简化了实例或系统故障恢复时间的配置。`FAST_START_MTTR_TARGET` 指定预期平均恢复时间（mean time to recover，MTTR）的目标值，即启动实例并执行缓存恢复所需的时间（以秒为单位）。设置 `FAST_START_MTTR_TARGET` 后，数据库会管理增量检查点写入以尝试达到该目标。如果您为 `FAST_START_MTTR_TARGET` 选择了实际可行的值，则可以预期数据库平均会在您所选择的大约秒数内完成恢复。

> 注意：
>
> 使用 `FAST_START_MTTR_TARGET` 时，必须禁用或删除 `FAST_START_IO_TARGET`、`LOG_CHECKPOINT_INTERVAL` 和 `LOG_CHECKPOINT_TIMEOUT` 初始化参数。设置这些参数会干扰用于管理缓存恢复时间以满足 `FAST_START_MTTR_TARGET` 的机制。

### FAST\_START\_MTTR\_TARGET 的实际值

`FAST_START_MTTR_TARGET` 的最大值为 3600 秒（一小时）。如果设置的值大于 3600，则 Oracle 数据库会将其舍入为 3600。

以下示例演示如何设置 `FAST_START_MTTR_TARGET` 的值：

```
SQL> ALTER SYSTEM SET FAST_START_MTTR_TARGET=30;
```

原则上，`FAST_START_MTTR_TARGET` 的最小值为一秒。但是，可以将 `FAST_START_MTTR_TARGET` 设置得如此低，并不意味着可以达到此目标。由于数据库启动时间等因素，可达到的最小 MTTR 目标存在实际限制。

在当前 `FAST_START_MTTR_TARGET` 值下数据库能够达到的 MTTR 目标称为有效 MTTR 目标（effective MTTR target）。您可以通过查看 `V$INSTANCE_RECOVERY` 视图的 `TARGET_MTTR` 列来查看当前的有效 MTTR。

数据库的 MTTR 目标值的实际范围定义为：从数据库可达到的最低有效 MTTR 目标，到最坏情况下（即整个缓冲区缓存都是脏的时）启动和缓存恢复所需的最长时间之间的范围。"[确定 FAST\_START\_MTTR\_TARGET 的实际范围](instance-tuning-using-performance-views.zh.md)" 描述了确定可达到的 MTTR 目标值范围的过程，这是调优 `FAST_START_MTTR_TARGET` 值过程中的一个步骤。

> 注意：
>
> 通常，将 `FAST_START_MTTR_TARGET` 设置为实际范围之外的值没有用处。如果您的 `FAST_START_MTTR_TARGET` 值短于实际范围的下限，则效果与将其设置为实际范围的下限相同。在这种情况下，有效 MTTR 目标将是系统能够达到的最佳 MTTR 目标，但检查点将处于最大程度，这可能会影响正常的数据库性能。如果将 `FAST_START_MTTR_TARGET` 设置为比实际范围更长的时间，则 MTTR 目标不会比最坏情况更好。

### 降低检查点频率以优化运行时性能

为降低检查点频率并优化运行时性能，您可以执行以下操作：

-   将 `FAST_START_MTTR_TARGET` 的值设置为 3600。这将启用快速启动检查点和快速启动故障恢复功能，但会将其对运行时性能的影响降至最低，同时避免对 `FAST_START_MTTR_TARGET` 进行性能调优的需要。

-   根据系统生成的重做量来确定联机重做日志文件的大小。尽量最多每二十分钟切换一次日志。日志文件过小会增加检查点活动并降低性能。另请注意，所有重做日志文件的大小应相同。

    > 另请参阅：
    >
    > 有关检查点的详细信息，请参见 [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT-GUID-A6959126-0ECF-40A2-880D-D74A1BFB5BC4)。

### 使用 V$INSTANCE\_RECOVERY 监视缓存恢复

`V$INSTANCE_RECOVERY` 视图显示当前的恢复参数设置。您还可以使用此视图中的统计信息来确定哪个因素对检查点的影响最大。

下表列出了在监视预期缓存恢复性能方面最有用的列：

表 10-4 V$INSTANCE\_RECOVERY 列

| 列 | 说明 |
| --- | --- |
| `TARGET_MTTR` | 有效 MTTR 目标（以秒为单位）。如果未指定 `FAST_START_MTTR_TARGET`，则此字段为 0。 |
| `ESTIMATED_MTTR` | 基于当前脏缓冲区和日志块数量的当前估计 MTTR（以秒为单位）。无论是否指定 `FAST_START_MTTR_TARGET`，始终会计算此字段。 |

作为数据库持续监视的一部分，您可以定期将 `V$INSTANCE_RECOVERY.TARGET_MTTR` 与您的 `FAST_START_MTTR_TARGET` 进行比较。如果 `FAST_START_MTTR_TARGET` 值在实际范围内，则这两个值通常应相同。如果 `TARGET_MTTR` 始终比 `FAST_START_MTTR_TARGET` 长，则将 `FAST_START_MTTR_TARGET` 设置为不小于 `TARGET_MTTR` 的值。如果 `TARGET_MTTR` 始终更短，则将 `FAST_START_MTTR_TARGET` 设置为不大于 `TARGET_MTTR` 的值。

> 另请参阅：
>
> 有关 `V$INSTANCE_RECOVERY` 视图的更多信息，请参见 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN30106)。

## 调优 FAST\_START\_MTTR\_TARGET 并使用 MTTR 顾问

要为您的数据库确定 `FAST_START_MTTR_TARGET` 的适当值，请使用以下四步过程：

-   [校准 FAST\_START\_MTTR\_TARGET](instance-tuning-using-performance-views.zh.md)

-   [确定 FAST\_START\_MTTR\_TARGET 的实际范围](instance-tuning-using-performance-views.zh.md)

-   [使用 MTTR 顾问评估不同的目标值](instance-tuning-using-performance-views.zh.md)

-   [确定重做日志的最佳大小](instance-tuning-using-performance-views.zh.md)

### 校准 FAST\_START\_MTTR\_TARGET

`FAST_START_MTTR_TARGET` 初始化参数使数据库计算内部系统触发值，以限制重做日志的长度和数据缓存中的脏数据缓冲区数量。此计算使用读取重做块的估计时间、读取和写入数据块的估计时间，以及系统典型工作负载的特征（例如多少脏缓冲区对应多少个更改向量（change vectors）等）。

最初，计算中使用内部默认值。随着时间的推移，这些默认值会被系统运行期间收集的 I/O 性能数据以及实际缓存恢复数据所取代。

您必须执行若干次实例恢复，才能正确校准 `FAST_START_MTTR_TARGET` 值。开始校准之前，您必须确定 `FAST_START_MTTR_TARGET` 是针对数据库崩溃还是硬件崩溃进行校准。如果数据库文件存储在文件系统中，或者 I/O 子系统具有内存缓存，则需要考虑这一点，因为根据文件是否被缓存，磁盘读写时间存在相当大的差异。`FAST_START_MTTR_TARGET` 的适当值将取决于哪种类型的崩溃需要更快恢复更为重要。

为有效校准 `FAST_START_MTTR_TARGET`，请确保运行系统的典型工作负载足够长的时间，并执行若干次实例恢复，以确保恢复期间读取重做块的时间以及读取或写入数据块的时间被准确记录。
