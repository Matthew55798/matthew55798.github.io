在完成数据库的初始配置后，定期监控和调优实例对于消除任何潜在的性能瓶颈非常重要。本章讨论如何使用 Oracle `V$` 性能视图进行调优。

本章包含以下小节：

-   [实例调优步骤](instance-tuning-using-performance-views.zh.md)

-   [解读 Oracle 数据库统计信息](instance-tuning-using-performance-views.zh.md)

-   [等待事件统计信息](instance-tuning-using-performance-views.zh.md)

-   [调优实例恢复性能：快速启动故障恢复（Fast-Start Fault Recovery）](instance-tuning-using-performance-views.zh.md)


# 实例调优步骤

以下是 Oracle 性能方法中实例调优的主要步骤：

1.  [定义问题](instance-tuning-using-performance-views.zh.md)

    从用户那里获得关于性能问题范围的坦诚反馈。

2.  [检查主机系统](instance-tuning-using-performance-views.zh.md)并[检查 Oracle 数据库统计信息](instance-tuning-using-performance-views.zh.md)

    -   在获取完整的操作系统、数据库和应用程序统计信息后，检查这些数据中是否存在性能问题的任何迹象。

    -   考虑常见性能错误列表，以判断收集到的数据是否表明这些错误正在导致问题。

    -   利用收集到的性能数据，构建系统当前状况的概念模型。


3.  [实施并衡量变更](instance-tuning-using-performance-views.zh.md)

    提出要实施的变更以及实施这些变更的预期结果。然后，实施这些变更并衡量应用程序性能。

4.  确定第 1 步中定义的性能目标是否已达成。如果尚未达成，则重复第 2 步和第 3 步，直到达到性能目标为止。

本章其余部分讨论如何使用 Oracle 数据库动态性能视图进行实例调优。不过，由于功能列表更丰富，Oracle 建议使用自动工作负载仓库（AWR）和自动数据库诊断监视器（ADDM）来进行统计信息收集、监控和调优。

> 注意：
>
> 如果您的站点不具备 AWR 和 ADDM 功能，则可以使用 Statspack 收集 Oracle 数据库实例统计信息。

## 定义问题

在尝试实施解决方案之前，深入了解调优工作的目的和问题的性质至关重要。如果缺乏这种了解，几乎不可能实施有效的变更。在此阶段收集的数据有助于确定下一步应采取的措施以及应检查哪些证据。

收集以下数据：

1.  确定性能目标。

    可接受性能的衡量标准是什么？每小时处理多少事务，或多少秒的响应时间，才能满足所需的性能水平？

2.  确定问题的范围。

    性能下降影响了什么？例如，是整个实例变慢了吗？是某个特定的应用程序、程序、具体操作，还是单个用户？

3.  确定问题发生的时间范围。

    问题是否只在高峰时段出现？性能是否在一天中逐渐恶化？性能下降是渐进的（在数月或数周的时间内）还是突发的？

4.  量化性能下降的程度。

    这有助于确定问题的严重程度，同时在判断为解决问题而实施的变更是否真正带来了改进时，也可作为比较的衡量标准。找到一种可以稳定复现的响应时间或作业运行时间的衡量方式。与程序运行良好时相比，这些时间要差多少？

5.  识别发生的任何变更。

    识别自性能可接受以来发生了哪些变化。这可以快速缩小可能的成因范围。例如，操作系统软件、硬件、应用软件或 Oracle Database 版本是否已升级？系统中是否加载了更多数据，或者数据量或用户规模是否有所增长？


在此阶段结束时，您应该对症状有充分的了解。如果症状可以确定为某个程序或一组程序所特有，则处理方式将与实例范围内的性能问题有所不同。

## 检查主机系统

查看数据库服务器和数据库实例上的负载。考虑操作系统、I/O 子系统和网络统计信息，因为检查这些领域有助于确定哪些方面值得进一步调查。在多级（multitier）系统中，还应检查应用服务器中间层主机。

检查主机硬件通常能有力地提示系统中的瓶颈所在。这决定了哪些 Oracle 数据库性能数据可用于交叉参照和进一步诊断。

需要检查的数据包括以下内容：

-   [CPU 使用率](instance-tuning-using-performance-views.zh.md)

-   [识别 I/O 问题](instance-tuning-using-performance-views.zh.md)

-   [识别网络问题](instance-tuning-using-performance-views.zh.md)


### CPU 使用率

如果存在大量空闲 CPU，则可能存在 I/O、应用程序或数据库瓶颈。请注意，等待 I/O 应视为空闲 CPU。

如果 CPU 使用率很高，则应确定 CPU 是否被有效使用。大部分 CPU 使用率是否归因于少数高 CPU 消耗的程序，还是 CPU 被均匀分布的工作负载所消耗？

如果少数高使用率程序占用 CPU，则检查这些程序以确定原因。检查某些进程是否单独消耗了一个 CPU 的全部能力。根据进程的不同，这可能表明存在 CPU 密集或进程密集的工作负载，可以通过拆分或并行化进程活动来解决。

#### 非 Oracle 进程

如果这些程序不是 Oracle 程序，则确定它们是否确实需要那么多的 CPU。如果是，则确定是否可以将它们的执行推迟到非高峰时段。识别这些 CPU 密集型进程还有助于缩小是哪种具体活动（如 I/O、网络和分页）在消耗资源，以及这些活动如何与数据库工作负载相关联。

#### Oracle 进程

如果少数 Oracle 进程消耗了大部分 CPU 资源，则使用 `SQL_TRACE` 和 `TKPROF` 来确定 SQL 或 PL/SQL 语句，看看某个特定的查询或 PL/SQL 程序单元是否可以调优。例如，如果某个 SELECT 语句的执行涉及大量对缓存中数据的读取（逻辑读取），而通过更好的 SQL 优化可以避免这些读取，那么该语句可能就是 CPU 密集型的。

#### Oracle 数据库 CPU 统计信息

Oracle 数据库 CPU 统计信息可在多个 `V$` 视图中获得：

-   `V$SYSSTAT` 显示所有会话的 Oracle 数据库 CPU 使用情况。`CPU` `used` `by` `this` `session` 统计信息显示所有会话使用的 CPU 总量。`parse` `time` `cpu` 统计信息显示用于解析（parse）的 CPU 总时间。

-   `V$SESSTAT` 显示每个会话的 Oracle 数据库 CPU 使用情况。使用此视图可以确定哪个特定会话使用的 CPU 最多。

-   当 Oracle 数据库资源管理器（Resource Manager）运行时，`V$RSRC_CONSUMER_GROUP` 显示每个消费者组（consumer group）的 CPU 利用率统计信息。


#### 解读 CPU 统计信息

重要的是要认识到 CPU 时间与实际时间是不同的。对于八个 CPU，在实际时间的任意一分钟内，可用的 CPU 时间为八分钟。在 Windows 和 UNIX 上，这可以是用户时间或系统时间（Windows 上的特权模式）。因此，在实际时间的每一分钟间隔内，系统上所有进程（线程）利用的平均 CPU 时间可能大于一分钟。

在任何给定时刻，您都可以知道 Oracle 数据库在系统上使用了多少时间。因此，如果有八分钟可用，而 Oracle 数据库使用了其中四分钟，那么您就知道所有 CPU 时间的 50% 由 Oracle 使用。如果您的进程没有消耗这些时间，那么一定是其他进程在消耗。识别正在使用 CPU 时间的进程，弄清楚原因，然后尝试对它们进行调优。

如果 CPU 使用率均匀分布在许多 Oracle 服务器进程上，请检查 `V$SYS_TIME_MODEL` 视图，以精确了解大部分时间花费在何处。

> 另请参阅：
>
> 有关各种等待事件及其可能原因的更多信息，请参见“[表 10-1](instance-tuning-using-performance-views.zh.md)”

### 识别 I/O 问题

I/O 系统过度活跃可以通过磁盘队列长度大于 2 或磁盘服务时间超过 20-30 毫秒来体现。如果 I/O 系统过度活跃，则检查是否存在可能通过将 I/O 分散到更多磁盘上而受益的潜在热点。同时还要确定是否可以通过降低使用这些资源的程序的资源需求来减轻负载。如果 I/O 问题是由 Oracle 数据库引起的，则可以开始进行 I/O 调优。如果 Oracle 数据库没有消耗可用的 I/O 资源，则找出正在耗尽 I/O 的进程，确定该进程为何会耗尽 I/O，然后对此进程进行调优。

可以使用 Oracle 数据库中的 `V$` 视图和操作系统中的监控工具来识别 I/O 问题，如下列小节所述：

-   [使用 V$ 视图识别 I/O 问题](instance-tuning-using-performance-views.zh.md)

-   [使用操作系统监控工具识别 I/O 问题](instance-tuning-using-performance-views.zh.md)


#### 使用 V$ 视图识别 I/O 问题

检查 `V$SYSTEM_EVENT` 中的 Oracle 等待事件数据，以了解排名靠前的等待事件是否与 I/O 相关。与 I/O 相关的事件包括 `db` `file` `sequential` `read`、`db` `file` `scattered` `read`、`db` `file` `single` `write`、`db` `file` `parallel` `write` 和 `log` `file` `parallel` `write`。这些事件都与针对数据文件和日志文件执行的 I/O 相对应。如果其中任何等待事件对应较高的平均时间，则应调查 I/O 争用。

将主机 I/O 系统数据与自动仓库（Automatic Repository）报告中的 I/O 部分进行交叉参照，以识别热点数据文件和表空间。还可以将操作系统报告的 I/O 时间与 Oracle 数据库报告的时间进行比较，以查看它们是否一致。

I/O 问题也可以通过非 I/O 相关的等待事件表现出来。例如，在缓冲区缓存（buffer cache）中难以找到空闲缓冲区，或者日志刷新到磁盘的等待时间较长，也可能是 I/O 问题的症状。在调查是否应重新配置 I/O 系统之前，先确定是否可以减轻 I/O 系统上的负载。

为了减轻 Oracle 数据库引起的 I/O 负载，请使用以下视图检查为数据库发出的所有 I/O 调用所收集的 I/O 统计信息：

-   `V$IOSTAT_CONSUMER_GROUP`

    `V$IOSTAT_CONSUMER_GROUP` 视图捕获消费者组的 I/O 统计信息。如果启用了 Oracle 数据库资源管理器，则会捕获当前启用的资源计划（resource plan）中所有消费者组的 I/O 统计信息。

-   `V$IOSTAT_FILE`

    `V$IOSTAT_FILE` 视图捕获正在访问或已经访问过的数据库文件的 I/O 统计信息。`SMALL_SYNC_READ_LATENCY` 列显示单块同步读取的延迟（以毫秒为单位），该延迟直接对应客户端在进行下一个操作之前需要等待的时间。这定义了存储子系统在当前负载下的响应能力。如果关键数据文件的延迟较高，您可能需要考虑重新定位这些文件以改善其服务时间。要计算延迟统计信息，必须将 `timed_statistics` 设置为 `TRUE`。

-   `V$IOSTAT_FUNCTION`

    `V$IOSTAT_FUNCTION` 视图捕获数据库功能（如 LGWR 和 DBWR）的 I/O 统计信息。

    I/O 可以由具有不同功能的各种 Oracle 进程发出。排名靠前的数据库功能在 `V$IOSTAT_FUNCTION` 视图中进行分类。当 I/O 功能发生冲突时，I/O 会被放入具有较低 `FUNCTION_ID` 的存储桶（bucket）中。例如，如果 XDB 从缓冲区缓存发出 I/O，则该 I/O 将被归类为 XDB I/O，因为它的 `FUNCTION_ID` 值较低。任何未分类的功能都会放入 Others 存储桶中。您可以通过查询 `V$IOSTAT_FUNCTION` 视图来显示 `FUNCTION_ID` 层次结构：

    ```
    select FUNCTION_ID, FUNCTION_NAME
    from v$iostat_function
    order by FUNCTION_ID;

    FUNCTION_ID FUNCTION_NAME
    ----------- ------------------
               0 RMAN
               1 DBWR
               2 LGWR
               3 ARCH
               4 XDB
               5 Streams AQ
               6 Data Pump
               7 Recovery
               8 Buffer Cache Reads
               9 Direct Reads
              10 Direct Writes
              11 Others
    ```


这些 `V$IOSTAT` 视图包含单块和多块读写操作的 I/O 统计信息。单块操作是小于或等于 128 千字节的小型 I/O。多块操作是大于 128 千字节的大型 I/O。对于这些操作中的每一种，都会收集以下统计信息：

-   标识符

-   总等待时间（以毫秒为单位）

-   执行的等待次数（针对消费者组和功能）

-   每种操作的请求数

-   单块和多块读取的字节数

-   单块和多块写入的字节数


您还应该通过查询 `V$SQLAREA` 视图，或查看自动工作负载仓库（AWR）报告中的“按读取次数排序的 SQL（SQL ordered by Reads）”部分，来检查执行大量物理读取的 SQL 语句。检查这些语句，了解如何通过调优来减少 I/O 次数。

> 另请参阅：
>
> [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN) 以了解有关视图 `V$IOSTAT_CONSUMER_GROUP`、`V$IOSTAT_FUNCTION`、`V$IOSTAT_FILE` 和 `V$SQLAREA` 的更多信息

#### 使用操作系统监控工具识别 I/O 问题

使用操作系统监控工具来确定系统整体上正在运行哪些进程，并监控对所有文件的磁盘访问。请记住，保存数据文件和重做日志文件的磁盘也可能保存与 Oracle 数据库无关的文件。减少对包含数据库文件的磁盘的重度访问。您只能通过操作系统工具（而非 `V$` 视图）来监控对非数据库文件的访问。

许多 UNIX 系统上的 `sar` `-d`（或 `iostat`）等工具以及 Windows 系统上的管理性能监控工具，会检查整个系统的 I/O 统计信息。

> 另请参阅：
>
> 有关您平台上可用工具的信息，请参阅操作系统的文档

### 识别网络问题

使用操作系统工具，查看网络 ping 往返时间和冲突次数。如果网络导致响应时间出现较大延迟，则应调查可能的原因。

要识别由远程访问数据库文件引起的网络 I/O，请检查 `V$IOSTAT_NETWORK` 视图。此视图包含因访问远程数据库实例上的文件而产生的网络 I/O 统计信息，包括：

-   发起网络 I/O 的数据库客户端（如 RMAN 和 PLSQL）

-   发出的读写操作次数

-   读取和写入的千字节数

-   读操作的总等待时间（以毫秒为单位）

-   写操作的总等待时间（以毫秒为单位）


在确定网络问题的原因后，可以通过将大型数据传输安排在非高峰时段，或通过编写应用程序将对远程主机的请求进行批量处理（而不是为单个请求访问远程主机一次或多次）来减轻网络负载。

## 检查 Oracle 数据库统计信息

检查 Oracle 数据库统计信息，并将其与操作系统统计信息进行交叉参照，以确保对问题做出一致的诊断。操作系统统计信息可以指示开始调优的好位置。但是，如果目标是调优 Oracle 数据库实例，则在实施纠正措施之前，应先查看 Oracle 数据库统计信息，从数据库的角度识别资源瓶颈。

本节包含以下主题。

-   [设置统计信息收集级别](instance-tuning-using-performance-views.zh.md)

-   [等待事件](instance-tuning-using-performance-views.zh.md)

-   [包含等待事件统计信息的动态性能视图](instance-tuning-using-performance-views.zh.md)

-   [系统统计信息](instance-tuning-using-performance-views.zh.md)

-   [段级统计信息](instance-tuning-using-performance-views.zh.md)


> 另请参阅：
>
> “[解读 Oracle 数据库统计信息](instance-tuning-using-performance-views.zh.md)”

### 设置统计信息收集级别

Oracle 数据库提供了初始化参数 `STATISTICS_LEVEL`，该参数控制数据库中所有主要的统计信息收集或顾问程序（advisory）。此参数用于设置数据库的统计信息收集级别。

根据 `STATISTICS_LEVEL` 的设置，会收集相应的顾问程序或统计信息，如下所示：

-   `BASIC`：不收集任何顾问程序或统计信息。监控和许多自动功能被禁用。Oracle 不建议使用此设置，因为它会禁用重要的 Oracle 数据库功能。

-   `TYPICAL`：这是默认值，可确保收集所有主要统计信息，同时提供最佳的整体数据库性能。此设置对于大多数环境来说应该足够。

-   `ALL`：包含使用 `TYPICAL` 设置收集的所有顾问程序或统计信息，外加带计时的操作系统统计信息和行源执行统计信息。


> 另请参阅：
>
> -   [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN10214) 以了解有关初始化参数 `STATISTICS_LEVEL` 的更多信息。
> -   [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN30264) 以了解有关 `V$STATISTICS_LEVEL` 视图的信息。此视图列出了由初始化参数 `STATISTICS_LEVEL` 控制的统计信息或顾问程序的状态。

### 等待事件

等待事件（wait event）是由服务器进程或线程递增的统计信息，用于表明它必须等待某个事件完成之后才能继续处理。等待事件数据揭示了可能影响性能的各种问题症状，例如闩锁（latch）争用、缓冲区争用和 I/O 争用。请记住，这些只是问题的症状，而不是实际原因。

等待事件被分组为多个类别（class）。等待事件类别包括：Administrative（管理）、Application（应用程序）、Cluster（集群）、Commit（提交）、Concurrency（并发）、Configuration（配置）、Idle（空闲）、Network（网络）、Other（其他）、Scheduler（调度程序）、System I/O（系统 I/O）和 User I/O（用户 I/O）。

服务器进程可能等待以下内容：

-   某个资源变为可用，例如缓冲区或闩锁。

-   某个操作完成，例如 I/O。

-   更多需要执行的工作，例如等待客户端提供下一条要执行的 SQL 语句。用于标识服务器进程正在等待更多工作的事件称为空闲事件（idle event）。


等待事件统计信息包括事件被等待的次数以及等待事件完成所花费的时间。如果将初始化参数 `TIMED_STATISTICS` 设置为 `true`，则还可以看到每个资源被等待了多长时间。

为了将用户响应时间降至最低，应减少服务器进程等待事件完成所花费的时间。并非所有等待事件的等待时间都相同。因此，检查总等待时间最多的事件比检查发生次数较多的等待事件更为重要。通常，至少在监控性能期间，最好将动态参数 `TIMED_STATISTICS` 设置为 `true`。

> 另请参阅：
>
> -   “[等待事件统计信息](instance-tuning-using-performance-views.zh.md)”
>
> -   “[将等待事件与计时统计信息结合使用](measuring-database-performance.zh.md)”
>
> -   [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN101) 以了解有关 Oracle 数据库等待事件的更多信息

### 包含等待事件统计信息的动态性能视图

可以查询以下动态性能视图以获取等待事件统计信息：

-   `V$ACTIVE_SESSION_HISTORY`

    `V$ACTIVE_SESSION_HISTORY` 视图显示活动的数据库会话活动，每秒采样一次。

-   `V$SESS_TIME_MODEL` 和 `V$SYS_TIME_MODEL`

    `V$SESS_TIME_MODEL` 和 `V$SYS_TIME_MODEL` 视图包含时间模型（time model）统计信息，其中包括 `DB` `time`，即数据库调用中花费的总时间。

-   `V$SESSION_WAIT`

    `V$SESSION_WAIT` 视图显示每个会话的当前或最近一次等待的相关信息（例如等待 ID、类别和时间）。

-   `V$SESSION`

    `V$SESSION` 视图显示有关每个当前会话的信息，并包含与 `V$SESSION_WAIT` 视图中相同的等待统计信息。如果适用，此视图还包含有关会话当前正在等待的对象的详细信息（例如对象号、块号、文件号和行号）、导致当前等待的阻塞会话（blocking session）（例如阻塞会话 ID、状态和类型）以及已等待的时间。

-   `V$SESSION_EVENT`

    `V$SESSION_EVENT` 视图提供会话自启动以来等待过的所有事件的摘要。

-   `V$SESSION_WAIT_CLASS`

    `V$SESSION_WAIT_CLASS` 视图提供每个会话的等待次数以及花费在各类等待事件上的时间。

-   `V$SESSION_WAIT_HISTORY`

    `V$SESSION_WAIT_HISTORY` 视图显示每个活动会话最近十个等待事件的相关信息（例如事件类型和等待时间）。

-   `V$SYSTEM_EVENT`

    `V$SYSTEM_EVENT` 视图提供实例自启动以来所有事件等待的摘要。

-   `V$EVENT_HISTOGRAM`

    `V$EVENT_HISTOGRAM` 视图按事件显示等待次数、最大等待时间和总等待时间的直方图（histogram）。

-   `V$FILE_HISTOGRAM`

    `V$FILE_HISTOGRAM` 视图显示每个文件在单块读取期间等待时间的直方图。

-   `V$SYSTEM_WAIT_CLASS`

    `V$SYSTEM_WAIT_CLASS` 视图提供实例范围内等待次数以及花费在各类等待事件上的时间的总计。

-   `V$TEMP_HISTOGRAM`

    `V$TEMP_HISTOGRAM` 视图显示每个临时文件在单块读取期间等待时间的直方图。


在执行被动式（reactive）性能调优时，应调查等待事件及相关的时间数据。列出时间最多的事件往往是性能瓶颈的有力指示。例如，通过查看 `V$SYSTEM_EVENT`，您可能会注意到大量 `buffer` `busy` `waits`。这可能是许多进程正在向同一个块中插入数据，并且在插入前必须相互等待。解决方案可能是对所涉及的对象使用自动段空间管理（automatic segment space management）或分区（partitioning）。

> 另请参阅：
>
> -   “[等待事件统计信息](instance-tuning-using-performance-views.zh.md)”，了解视图 `V$SESSION_WAIT`、`V$SESSION_EVENT` 和 `V$SYSTEM_EVENT` 之间的差异
>
> -   [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN003) 以了解有关动态性能视图的信息

### 系统统计信息（System Statistics）

系统统计信息通常与等待事件（wait event）数据结合使用，以进一步查找性能问题成因的证据。

例如，如果 `V$SYSTEM_EVENT` 表明最大的等待事件（按等待时间计）是 `buffer` `busy` `waits` 事件，则查看视图 `V$WAITSTAT` 中可用的特定缓冲区等待统计信息，以确定哪个块类型具有最高的等待计数和最高的等待时间。

确定块类型后，还应在问题发生时实时查看 `V$SESSION`，或在问题发生之后查看 `V$ACTIVE_SESSION_HISTORY` 和 `DBA_HIST_ACTIVE_SESS_HISTORY` 视图，使用所指示的对象编号来识别被争用的对象。这些数据的组合可表明适当的纠正措施。

许多 `V$` 视图中都有可用的统计信息。以下是包含系统统计信息的部分 `V$` 视图。

V$ACTIVE\_SESSION\_HISTORY

该视图显示活动数据库会话的活动，每秒采样一次。

V$SYSSTAT

该视图包含 Oracle Database 许多不同部分的总体统计信息，包括回滚、逻辑和物理 I/O（输入/输出）以及解析（parse）数据。来自 `V$SYSSTAT` 的数据用于计算比率，例如缓冲区缓存（buffer cache）命中率。

V$FILESTAT

该视图包含每个文件的详细文件 I/O 统计信息，包括每个文件的 I/O 次数和平均读取时间。

V$ROLLSTAT

该视图包含每个段的详细回滚和撤销段（undo segment）统计信息。

V$ENQUEUE\_STAT

该视图包含每个排队（enqueue）的详细排队统计信息，包括排队被请求的次数、排队被等待的次数以及等待时间。

V$LATCH

该视图包含每个闩锁（latch）的详细闩锁使用统计信息，包括每个闩锁被请求的次数以及等待该闩锁的次数。

> 另请参阅：
> 
> [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN003) 了解有关动态性能视图的信息

### 段级统计信息（Segment-Level Statistics）

您可以收集段级统计信息，以帮助发现与各个段关联的性能问题。收集和查看段级统计信息是有效识别实例中热点表或热点索引的好方法。

在查看等待事件和系统统计信息以识别性能问题之后，您可以使用段级统计信息来查找导致问题的特定表或索引。例如，考虑 `V$SYSTEM_EVENT` 表明缓冲区忙等待（buffer busy waits）造成相当多等待时间的情况。您可以从 `V$SEGMENT_STATISTICS` 中选择导致缓冲区忙等待的最靠前的段。然后，您可以集中精力消除这些段中的问题。

您可以通过以下动态性能视图查询段级统计信息：

-   `V$SEGSTAT_NAME:` 该视图列出正在收集的段统计信息以及每个统计信息的属性（例如，是否为采样统计信息）。
    
-   `V$SEGSTAT:` 这是一个非常高效的实时监控视图，显示统计值、统计名称和其他基本信息。
    
-   `V$SEGMENT_STATISTICS:` 这是一个用户友好的统计信息值视图。除了 `V$SEGSTAT` 的所有列之外，它还包含诸如段所有者（segment owner）和表空间名称等信息。它使统计信息易于理解，但成本更高。
    
    > 另请参阅：
    > 
    > [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN003) 了解有关动态性能视图的信息
    

## 实施并衡量更改

通常在调优工作结束时，可以确定两到三项可能缓解问题的更改。为确定哪项更改带来的益处最大，建议一次只实施一项更改。应将更改的效果与问题定义阶段获得的基线数据测量结果进行比较。

通常，大多数存在严重性能问题的站点会同时实施多项相互重叠的更改，因而无法确定哪些更改带来了益处。虽然这不会立即成为问题，但如果随后出现类似的问题，就会成为重大障碍，因为无法知道哪些更改带来了最大益处，以及应优先开展哪些工作。

如果无法分别实施更改，则尝试衡量不同更改的效果。例如，将优化重做生成的初始化更改的效果与创建新索引以改善修改后查询性能的效果分开衡量。如果同时进行 SQL 调优、更改操作系统磁盘布局和更改初始化参数，就无法衡量执行操作系统升级的益处。

性能调优是一个迭代过程。不太可能找到能够解决实例级性能问题的"银弹"。在大多数情况下，出色的性能需要在性能调优各阶段之间反复迭代，因为解决一个瓶颈往往会暴露出另一个（有时更严重的）问题。

知道何时停止调优也很重要。性能的最佳衡量标准是用户感知，而不是统计信息与理想值的接近程度。

# 解读 Oracle Database 统计信息

收集实例出现性能问题的那段时间的统计信息。如果您之前为比较而捕获了基线数据，则可以将当前数据与最能代表问题工作负载的基线中的数据进行比较。

在比较两份报告时，请确保这两份报告来自系统运行可比工作负载的时间段。

## 检查负载

通常，等待事件是首先检查的数据。但是，如果您有基线报告，则检查负载是否发生了变化。无论您是否有基线，查看资源使用率是否很高都很有用。

与负载相关的待检查统计信息包括 `redo` `size`、`session` `logical` `reads`、`db` `block` `changes`、`physical` `reads`、`physical read total bytes, physical` `writes`、`physical write total bytes, parse` `count` (`total`)、`parse` `count` (`hard`) 和 `user` `calls`。此数据从 `V$SYSSTAT` 中查询。最好按秒和按事务对此数据进行归一化。使用 physical read total bytes 和 physical write total bytes 之和来检查每秒的 I/O 总负载（以 MB 为单位）也很有用。合并值包括用于缓冲区缓存、重做日志、归档日志、Recovery Manager（RMAN）备份和恢复以及任何 Oracle Database 后台进程的 I/O。

在自动工作负载仓库（AWR）报告中，查看负载配置文件（Load Profile）部分。数据已按事务和秒进行了归一化。

负载变化

按秒计的负载配置文件统计信息显示吞吐量（throughput）的变化（即实例是否每秒执行更多工作）。按事务计的统计信息通过将这些统计信息与基线报告中的相应统计信息进行比较，来识别应用程序特征的变化。

高活动率

检查按秒归一化的统计信息，以确定活动率是否非常高。很难对高值给出笼统的建议，因为每个站点的阈值都不同，并且取决于应用程序特征、CPU 的数量和速度、操作系统、I/O 系统以及 Oracle Database 版本。

以下是一些概括性示例（可接受的值因站点而异）：

-   每秒超过 100 次的硬解析（hard parse）率表明系统上存在非常高的硬解析量。高硬解析率会导致严重的性能问题，必须进行调查。通常，高硬解析率伴随着共享池（shared pool）和库缓存（library cache）闩锁上的闩锁争用（latch contention）。
    
-   检查库缓存和共享池闩锁事件（latch: library cache、latch: library cache pin、latch: library cache lock 和 latch: shared pool）的等待时间之和与 `V$SYSSTAT` 中的 `DB` `time` 统计信息相比是否显著。如果是，请检查 AWR 报告的 `SQL` `ordered` `by` `Parse` `Calls` 部分。
    
-   高软解析率可能达到每秒 300 次或更多。不必要的软解析也会限制应用程序的可扩展性（scalability）。理想情况下，SQL 语句应在每个会话中软解析一次，然后执行多次。
    

## 使用等待事件统计信息深入定位瓶颈

每当 Oracle 进程等待某事时，它都会使用一组预定义的等待事件之一记录该等待。这些等待事件按等待类（wait class）分组。空闲（Idle）等待类对进程在没有工作可做、等待更多工作执行时所等待的所有事件进行分组。非空闲事件表示等待资源或操作完成所花费的非生产性时间。

> 注意：
> 
> 并非所有症状都能通过等待事件得到证明。请参阅"[其他统计信息](instance-tuning-using-performance-views.zh.md)"了解可以检查的统计信息。

使用等待事件数据最有效的方式是按等待时间对事件进行排序。这只有在 `TIMED_STATISTICS` 设置为 `true` 时才可能实现。否则，等待事件只能按等待次数排名，而这往往不是最能代表问题的排序方式。

要了解时间花费在哪里，请执行以下步骤：

1.  检查 `V$SYSTEM_EVENT` 的数据收集。感兴趣的事件应按等待时间排名。
    
    确定等待时间百分比最显著的等待事件。要确定等待时间百分比，请将所有等待事件的总等待时间相加，不包括空闲事件，例如 `Null event`、`SQL*Net message from client`、`SQL*Net message to client` 和 `SQL*Net more data to client`。通过将每个事件的等待时间除以所有事件的总等待时间，计算五个最突出事件的相对百分比。
    
    或者，查看自动工作负载仓库（AWR）报告开头的 Top 5 Timed Events 部分。该部分自动对等待事件进行排序（省略空闲事件），并计算相对百分比：
    
    ```
    Top 5 Timed Events
    ~~~~~~~~~~~~~~~~~~                                                % Total
    Event                                         Waits    Time (s) Call Time
    -------------------------------------- ------------ ----------- ---------
    CPU time                                                    559     88.80
    log file parallel write                       2,181          28      4.42
    SQL*Net more data from client               516,611          27      4.24
    db file parallel write                       13,383          13      2.04
    db file sequential read                         563           2       .27
    ```
    
    在某些情况下，可能会有几个百分比相似的事件。如果所有事件都与同一种资源请求类型相关（例如，所有与 I/O 相关的事件），这可以提供额外证据。
    
2.  查看这些事件的等待次数和平均等待时间。例如，对于与 I/O 相关的事件，平均时间可能有助于识别 I/O 系统是否缓慢。以下此数据的示例取自 AWR 报告的 Wait Event 部分：
    
    ```
    Avg
                                                    Total Wait   wait     Waits
    Event                           Waits  Timeouts   Time (s)   (ms)      /txn
    --------------------------- --------- --------- ---------- ------ ---------
    log file parallel write         2,181         0         28     13      41.2
    SQL*Net more data from clie   516,611         0         27      0   9,747.4
    db file parallel write         13,383         0         13      1     252.5
    ```
    
3.  最靠前的等待事件可确定接下来要调查的位置。[表 10-1](instance-tuning-using-performance-views.zh.md) 中列出了常见等待事件表。通常还应快速查看高负载 SQL。
    
4.  检查等待事件指示的相关数据，看看这些数据还提供哪些其他信息。确定此信息是否与等待事件数据一致。在大多数情况下，有足够的数据开始针对性能瓶颈的潜在原因形成理论。
    
5.  为确定该理论是否有效，请将您已检查的数据与其他可用的统计信息进行交叉核对，以检查一致性。适当的统计信息因问题而异，但通常包括 `V$SYSSTAT` 中与负载配置文件相关的数据、操作系统统计信息等。与其他数据执行交叉核对，以确认或驳斥正在形成的理论。
    

> 另请参阅：
> 
> -   "[空闲等待事件](instance-tuning-using-performance-views.zh.md)"了解空闲等待事件列表
>     
> -   [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN101) 了解有关等待事件的更多信息

## 等待事件与潜在成因表

[表 10-1](instance-tuning-using-performance-views.zh.md) 将等待事件与可能的成因联系起来，并概述了接下来最值得审查的 Oracle 数据。

表 10-1 等待事件与潜在成因

| 等待事件 | 一般领域 | 可能成因 | 查找 / 检查 |
| --- | --- | --- | --- |
| `buffer busy waits` | 缓冲区缓存、DBWR | 取决于缓冲区类型。例如，对索引块的等待可能是由基于升序序列（ascending sequence）的主键引起的。 | 在问题发生时检查 `V$SESSION`，以确定发生争用的块类型。 |
| `free buffer waits` | 缓冲区缓存、DBWR、I/O | DBWR 缓慢（可能由于 I/O？）；缓存太小 | 使用操作系统统计信息检查写入时间。检查缓冲区缓存统计信息，查找缓存过小的证据。 |
| `db file scattered read` | I/O、SQL 语句调优 | 调优不佳的 SQL；缓慢的 I/O 系统 | 调查 `V$SQLAREA`，查看是否存在执行大量磁盘读取的 SQL 语句。交叉核对 I/O 系统和 `V$FILESTAT` 是否有较差的读取时间。 |
| `db file sequential read` | I/O、SQL 语句调优 | 调优不佳的 SQL；缓慢的 I/O 系统 | 调查 `V$SQLAREA`，查看是否存在执行大量磁盘读取的 SQL 语句。交叉核对 I/O 系统和 `V$FILESTAT` 是否有较差的读取时间。 |
| `enqueue` 等待（以 `enq:` 开头的等待） | 锁 | 取决于队列类型 | 查看 `V$ENQUEUE_STAT`。 |
| 库缓存闩锁等待：`library` `cache`、`library` `cache` `pin` 和 `library` `cache` `lock` | 闩锁争用 | SQL 解析或共享 | 检查 `V$SQLAREA`，查看是否存在解析调用次数相对较高或子游标（child cursor）数量较多（列 `VERSION_COUNT`）的 SQL 语句。检查 `V$SYSSTAT` 中的解析统计信息及其每秒对应的比率。 |
| `log buffer space` | 日志缓冲区、I/O | 日志缓冲区较小；缓慢的 I/O 系统 | 检查 `V$SYSSTAT` 中的 `redo` `buffer` `allocation` `retries` 统计信息。检查配置内存一章中的配置日志缓冲区部分。检查存放联机重做日志的磁盘是否存在资源争用。 |
| `log file sync` | I/O、过度提交（over-committing） | 存储联机日志的磁盘缓慢；未批处理的提交 | 检查存放联机重做日志的磁盘是否存在资源争用。从 `V$SYSSTAT` 检查每秒的事务数（`commits` + `rollbacks`）。 |

> 另请参阅：
> 
> -   "[等待事件统计信息](instance-tuning-using-performance-views.zh.md)"了解"[表 10-1](instance-tuning-using-performance-views.zh.md)"中列出的每个事件的详细信息以及其他需要交叉核对的信息
>     
> -   [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN003) 了解有关动态性能视图的信息
>     
> -   My Oracle Support 上关于 `buffer busy waits`（34405.1）和 `free buffer waits`（62172.1）的通知。您还可以通过在 My Oracle Support 网站上搜索 "busy buffer waits" 和 "free buffer waits" 来访问这些通知及相关通知。

## 其他统计信息

有几项统计信息可以指出没有相应等待事件的性能问题。

重做日志空间请求统计信息（Redo Log Space Requests Statistic）

`V$SYSSTAT` 统计信息 `redo` `log` `space` `requests` 指示服务器进程不得不等待联机重做日志中的空间（而非重做日志缓冲区中的空间）的次数。将此统计信息与等待事件一起用作必须调优检查点（checkpoint）、DBWR 或归档器（archiver）活动（而非 LGWR）的指示。增大日志缓冲区的大小没有帮助。

读一致性（Read Consistency）

您的系统可能会花费过多时间回滚对块的更改，以维护一致的视图。请考虑以下场景：

-   如果存在许多小事务，并且有一个活动的长时间运行的查询在发生更改的同一张表上后台运行，则查询可能需要经常回滚这些更改，以获得该表的读一致性映像。比较以下 `V$SYSSTAT` 统计信息以确定是否发生这种情况：
    
    -   `consistent`: `changes` 统计信息指示数据库块应用回滚条目以对该块执行一致性读取的次数。产生大量 `consistent` `changes` 的工作负载会消耗大量资源。
        
    -   `consistent gets`: 统计信息统计一致模式下逻辑读取的次数。
        
-   如果回滚段很少但很大，则您的系统可能会在延迟块清除（delayed block cleanout）期间花费大量时间回滚事务表，以确切找出事务在哪个系统更改号（SCN）提交。当 Oracle Database 提交事务时，并非所有修改的块都会立即更新提交 SCN。在这种情况下，会在稍后按需完成——当块被读取或更新时。这称为延迟块清除。
    
    以下 `V$SYSSTAT` 统计信息的比率应接近 1：
    
    ```
    ratio = transaction tables consistent reads - undo records applied /
            transaction tables consistent read rollbacks
    ```
    
    推荐的解决方案是使用自动撤销管理（automatic undo management）。
    
-   如果回滚段不足，则存在回滚段（头或块）争用。此问题的证据可通过以下方式获得：
    
    -   比较 `V$ROLLSTAT` 中 `WAITS` 的数量与 `GETS` 的数量；`WAITS` 与 `GETS` 的比例应较小。
        
    -   检查 `V$WAITSTAT`，查看 `CLASS` 为 '`undo` `header`' 的缓冲区是否有很多 `WAITS`。
        
    
    推荐的解决方案是使用自动撤销管理。
    

按连续行取表（Table Fetch by Continued Row）

您可以通过检查 `V$SYSSTAT` 中的 `table` `fetch` `continued` `row` 统计信息的数量来检测迁移行（migrated row）或链接行（chained row）。少量链接行（小于 1%）不太可能影响系统性能。但是，较大百分比的链接行会影响性能。

大于块大小的行的链接是不可避免的。考虑为此类数据使用具有更大块大小的表空间。

但是，对于较小的行，可以通过使用合理的空间参数和良好的应用程序设计来避免链接。例如，不要插入一行键值已填写而大多数其他列为空值的行，然后再用真实数据更新该行，导致行变大。相反，应从一开始就用数据填充行进行插入。

如果 `UPDATE` 语句增加了行中的数据量，使行不再适合其数据块，则 Oracle Database 会尝试查找另一个具有足够可用空间来容纳整行的块。如果存在这样的块，则 Oracle Database 会将整行移动到新块。此操作称为行迁移（row migration）。如果行太大而无法适合任何可用块，则数据库会将行拆分为多个片段，并将每个片段存储在单独的块中。此操作称为行链接（row chaining）。数据库也可以在插入行时对行进行链接。

迁移和链接在以下情况下尤其损害性能：

-   `UPDATE` 语句导致迁移和链接，从而执行不佳
    
-   选择迁移行或链接行的查询，因为这些查询必须执行额外的输入和输出
    

名为 `CHAINED_ROWS` 的示例输出表的定义出现在您的分发介质上提供的 SQL 脚本中。此脚本的常见名称是 `UTLCHN1`.`SQL`，尽管其确切名称和位置因平台而异。您的输出表必须具有与 `CHAINED_ROWS` 表相同的列名、数据类型和大小。

增大 `PCTFREE` 有助于避免迁移行。如果您在块中保留更多可用空间，则行就有增长的空间。您还可以重组或重新创建具有高删除率的表和索引。如果表经常删除行，则数据块中可能具有部分可用空间。如果插入的行随后扩展，则插入的行可能落在具有已删除行的块中，但仍然没有足够的空间进行扩展。重组表可确保主要可用空间是完全空的块。

> 注意：
> 
> `PCTUSED` 不是 `PCTFREE` 的反义词。

> 另请参阅：
> 
> -   [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT-GUID-71C6DECB-E7D0-4511-9BA1-127AAE8851EF) 了解有关 `PCTUSED` 的更多信息
>     
> -   [Oracle Database Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN-GUID-92361F74-4796-407D-A3B9-569C6E544E34) 了解如何重组表

解析相关统计信息（Parse-Related Statistics）

应用程序解析的次数越多，存在争用的可能性就越大，系统花费在等待上的时间就越多。如果 `parse` `time` `CPU` 占 CPU 时间的很大百分比，则时间被花费在解析上而不是执行语句上。如果是这种情况，则应用程序很可能在使用字面量 SQL（literal SQL），因此 SQL 无法共享，或者共享池配置不佳。

有几项统计信息可用于识别 Oracle 花费在解析上的时间量。从 `V$SYSSTAT` 查询解析相关统计信息。例如：

```
SELECT NAME, VALUE
  FROM V$SYSSTAT
 WHERE NAME IN (  'parse time cpu', 'parse time elapsed',
                  'parse count (hard)', 'CPU used by this session' );
```

可以计算各种比率来帮助确定解析是否可能是问题：

-   parse time CPU / parse time elapsed
    
    此比率指示花费在解析上的时间中有多少是由于解析操作本身，而不是等待资源（例如闩锁）。比率为 1 很好，表明经过时间没有花费在等待高争用资源上。
    
-   parse time CPU / CPU used by this session
    
    此比率指示 Oracle 服务器进程使用的总 CPU 中有多少花费在与解析相关的操作上。比率越接近零越好，表明大部分 CPU 没有花费在解析上。

# 等待事件统计信息

`V$SESSION`、`V$SESSION_WAIT`、`V$SESSION_HISTORY`、`V$SESSION_EVENT` 和 `V$SYSTEM_EVENT` 视图提供了有关等待了哪些资源的信息，并且，如果配置参数 `TIMED_STATISTICS` 设置为 `true`，还提供每个资源被等待了多长时间的信息。

> 另请参阅：
> 
> -   有关 `STATISTICS_LEVEL` 设置的信息，请参见“[设置统计信息收集级别](instance-tuning-using-performance-views.zh.md)”
>     
> -   有关包含等待事件统计信息的 `V$` 视图的信息，请参见 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-03BFEEFB-1020-4F3F-8CF8-A23E7026684B)

在执行反应式性能调优（reactive performance tuning）时，请调查等待事件及相关的计时数据。列出的耗时最多的事件通常是性能瓶颈的强烈迹象。

以下视图包含同一数据的相关但不同的视图：

-   `V$SESSION` 列出每个当前会话的会话信息。它列出每个会话当前正在等待的事件，或上次等待的事件。此视图还包含有关阻塞会话、等待状态和等待时间的信息。
    
-   `V$SESSION_WAIT` 是一个当前状态视图。它列出每个会话当前正在等待的事件或上次等待的事件、等待状态和等待时间。
    
-   `V$SESSION_WAIT_HISTORY` 列出每个当前会话的最后 10 个等待事件及相关的等待时间。
    
-   `V$SESSION_EVENT` 列出每个会话等待事件的累计历史。会话退出后，该会话的等待事件统计信息将从此视图中删除。
    
-   `V$SYSTEM_EVENT` 列出自实例启动以来整个实例（即所有会话等待事件数据的汇总）等待的事件和时间。
    

由于 `V$SESSION_WAIT` 是一个当前状态视图，它包含的信息粒度也比 `V$SESSION_EVENT` 或 `V$SYSTEM_EVENT` 更细。它在三个参数列 `P1`、`P2` 和 `P3` 中包含当前事件的附加标识数据。

例如，`V$SESSION_EVENT` 可以显示会话 124（SID=124）在 `db` `file` `scattered` `read` 上有很多等待，但不显示是哪个文件和块号。然而，`V$SESSION_WAIT` 在 `P1` 中显示文件号，在 `P2` 中显示读取的块号，在 `P3` 中显示读取的块数（通过 `P1` 和 `P2` 可以确定等待事件发生在哪些段上）。

本节重点介绍使用 `V$SESSION_WAIT` 的示例。但是，Oracle 建议在一段时间间隔内捕获性能数据，并保留这些数据以进行性能和容量分析。这种形式的汇总数据由 AWR 从 `V$SYSTEM_EVENT` 视图中查询。

本章介绍最常见的等待事件，按区分大小写的字母顺序列出。还包括其他需要检查的事件相关数据。每个事件名称使用的大小写与 `V$SYSTEM_EVENT` 视图中出现的相同。

## 与以往版本相比等待事件统计信息的变更

从 Oracle Database 11g 开始，Oracle Database 累积等待事件的等待次数和超时次数的方式（例如在 `V$SYSTEM_EVENT` 视图中）与以往版本不同。对某些类型的资源（如队列（enqueue））的持续等待在内部被划分为一组较短的等待调用。在 Oracle Database 11g 之前的版本中，每次单独的内部等待调用都被计为一次单独的等待。从 Oracle Database 11g 开始，无论会话在等待期间经历了多少次内部超时，一次资源等待都记录为一次等待。

此项变更使 Oracle Database 能够显示更具代表性的等待次数，以及等待该资源所花费的准确总时间。超时现在指的是资源等待，而不是单独的内部等待调用。此项变更还影响平均等待时间和最大等待时间。例如，如果用户会话必须等待一个队列（enqueue），以便事务行锁更新表中的单一行，并且获取该队列需要 10 秒，则 Oracle Database 会将队列等待分解为 3 秒的等待调用。在此示例中，将有三次 3 秒的等待调用，随后是一次 1 秒的等待调用。然而，从会话的角度来看，对队列只有一次等待。

在 Oracle Database 11g 之前的版本中，`V$SYSTEM_EVENT` 视图将如下表示此等待场景：

-   `TOTAL_WAITS`：4 次等待（三次 3 秒等待，一次 1 秒等待）
    
-   `TOTAL_TIMEOUTS`：3 次超时（前三次等待超时，在最后一次等待期间获取队列）
    
-   `TIME_WAITED`：10 秒（4 次等待的时间总和）
    
-   `AVERAGE_WAIT`：2.5 秒
    
-   `MAX_WAIT`：3 秒
    

从 Oracle Database 11g 开始，此等待场景表示为：

-   `TOTAL_WAITS`：1 次等待（一次 10 秒等待）
    
-   `TOTAL_TIMEOUTS`：0 次超时（在资源等待期间获取队列）
    
-   TIME\_WAITED：10 秒（资源等待的时间）
    
-   `AVERAGE_WAIT`：10 秒
    
-   `MAX_WAIT`：10 秒
    

以下常见等待事件受此项变更影响：

-   队列等待（如 `enq: name - reason` 等待）
    
-   库缓存锁（library cache lock）等待
    
-   库缓存固定（library cache pin）等待
    
-   行缓存锁（row cache lock）等待
    

以下统计信息受此项变更影响：

-   等待次数
    
-   等待超时次数
    
-   平均等待时间
    
-   最大等待时间
    

以下视图受此项变更影响：

-   `V$EVENT_HISTOGRAM`
    
-   `V$EVENTMETRIC`
    
-   `V$SERVICE_EVENT`
    
-   `V$SERVICE_WAIT_CLASS`
    
-   `V$SESSION_EVENT`
    
-   `V$SESSION_WAIT`
    
-   `V$SESSION_WAIT_CLASS`
    
-   `V$SESSION_WAIT_HISTORY`
    
-   `V$SYSTEM_EVENT`
    
-   `V$SYSTEM_WAIT_CLASS`
    
-   `V$WAITCLASSMETRIC`
    
-   `V$WAITCLASSMETRIC_HISTORY`
    

> 另请参阅：
> 
> 有关 `V$SYSTEM_EVENT` 视图的说明，请参见 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-65909323-09BD-48D1-B573-FF64BFA82C9A)

## buffer busy waits

此等待表示缓冲区缓存（buffer cache）中有一些缓冲区被多个进程并发尝试访问。查询 `V$WAITSTAT` 以获取每类缓冲区的等待统计信息。存在 buffer busy waits 的常见缓冲区类别包括 `data` `block`、`segment` `header`、`undo` `header` 和 `undo` `block`。

请检查以下 `V$SESSION_WAIT` 参数列：

-   `P1`：文件 ID
    
-   `P2`：块 ID
    
-   `P3`：类 ID
    

原因

要确定可能的原因，首先查询 `V$SESSION` 以识别会话等待 `buffer` `busy` `waits` 时 `ROW_WAIT_OBJ#` 的值。例如：

```
SELECT row_wait_obj# 
  FROM V$SESSION 
 WHERE EVENT = 'buffer busy waits';
```

要识别被争用的对象和对象类型，请使用从 `V$SESSION` 返回的 `ROW_WAIT_OBJ#` 值查询 `DBA_OBJECTS`。例如：

```
SELECT owner, object_name, subobject_name, object_type
  FROM DBA_OBJECTS
 WHERE data_object_id = &row_wait_obj;
```

措施

所需采取的措施取决于被争用的块类别和实际的段。

段头

如果争用发生在段头上，那么这很可能是空闲列表（free list）争用。

本地管理表空间（locally managed tablespace）中的自动段空间管理（automatic segment-space management，ASSM）消除了指定 `PCTUSED`、`FREELISTS` 和 `FREELIST` `GROUPS` 参数的需要。如果可能，请从手动空间管理切换到自动段空间管理（ASSM）。

如果您无法使用 ASSM（例如，因为表空间使用数据字典空间管理（dictionary space management）），则以下信息是相关的。

空闲列表（free list）是空闲数据块的列表，通常包含段内几个不同区（extent）中的块。空闲列表由空闲空间尚未达到 PCTFREE 或已用空间已缩减到 PCTUSED 以下的块组成。使用 `FREELISTS` 参数指定进程空闲列表的数量。`FREELISTS` 的默认值为 1。最大值取决于数据块大小。

要查找该段的空闲列表当前设置，请运行以下命令：

```
SELECT SEGMENT_NAME, FREELISTS
  FROM DBA_SEGMENTS
 WHERE SEGMENT_NAME = segment name
   AND SEGMENT_TYPE = segment type;
```

设置空闲列表，或增加空闲列表的数量。如果增加更多空闲列表不能缓解问题，则使用空闲列表组（即使在单实例中也能产生效果）。如果使用 Oracle RAC，请确保每个实例都有自己的空闲列表组。

> 另请参阅：
> 
> 有关自动段空间管理、空闲列表、`PCTFREE` 和 `PCTUSED` 的信息，请参见 [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT-GUID-13CE5EDA-8C66-4CA0-87B5-4069215A368D)

数据块

如果争用发生在表或索引上（而不是段头）：

-   检查右侧索引（right-hand index）。这些索引会被许多进程在同一位置插入。例如，那些使用序列号生成器生成键值的索引。
    
-   考虑使用 ASSM、全局哈希分区索引（global hash partitioned index），或增加空闲列表，以避免多个进程尝试插入到同一块。
    

撤销头

对于回滚段（rollback segment）头的争用：

-   如果您未使用自动撤销管理（automatic undo management），则添加更多回滚段。
    

撤销块

对于回滚段块的争用：

-   如果您未使用自动撤销管理，则考虑增大回滚段的大小。
    

## db file scattered read

此事件表示用户进程正在将缓冲区读入 SGA 缓冲区缓存，并等待物理 I/O 调用返回。`db file scattered read` 发出分散读（scattered read）以将数据读入多个不连续的内存位置。分散读通常是多块读（multiblock read）。除了全表扫描之外，它也可能发生在（索引的）快速全扫描（fast full scan）期间。

`db` `file` `scattered` `read` 等待事件标识正在发生全扫描。当对缓冲区缓存执行全扫描时，读取的块被读入彼此物理上不相邻的内存位置。此类读取称为分散读调用（scattered read call），因为块分散在整个内存中。这就是相应的等待事件被称为“db file scattered read”的原因。由于对缓冲区缓存进行全扫描而产生的多块（最多 `DB_FILE_MULTIBLOCK_READ_COUNT` 个块）读取会显示为对“db file scattered read”的等待。

请检查以下 `V$SESSION_WAIT` 参数列：

-   `P1`：绝对文件号
    
-   `P2`：正在读取的块
    
-   `P3`：块数（应大于 1）
    

措施

在健康的系统上，物理读等待应该是除空闲等待之外最大的等待。但是，还要考虑在应执行小型索引访问的操作型（OLTP）系统上是否存在直接读等待（表示带并行查询的全表扫描）或 `db` `file` `scattered` `read` 等待。

可能表明系统 I/O 负载过高的其他情况包括：

-   缓冲区缓存命中率不佳
    
-   对于响应时间不佳的用户，这些等待事件累积了大部分等待时间
    

管理过多的 I/O

有几种方法可以处理过多的 I/O 等待。按有效性排序，如下所示：

-   通过 SQL 调优减少 I/O 活动。
    
-   通过管理工作负载来减少执行 I/O 的需求。
    
-   使用 `DBMS_STATS` 包收集系统统计信息，使查询优化器能够准确地为使用全扫描的可能访问路径估算成本。
    
-   使用自动存储管理（Automatic Storage Management）。
    
-   添加更多磁盘以减少每个磁盘的 I/O 数量。
    
-   通过在现有磁盘之间重新分配 I/O 来缓解 I/O 热点。
    

首先应采取的措施是寻找减少 I/O 的机会。检查正在等待这些事件的会话所运行的 SQL 语句，以及从 `V$SQLAREA` 中导致高物理 I/O 的语句。可能对导致过多 I/O 的执行计划产生不利影响的因素包括：

-   优化不当的 SQL
    
-   缺少索引
    
-   表的高并行度（使优化器偏向于扫描）
    
-   缺乏供优化器使用的准确统计信息
    
-   将 `DB_FILE_MULTIBLOCK_READ_COUNT` 初始化参数的值设置得过高，这会偏向于全扫描
    

I/O 分布不足

除了减少 I/O 之外，还要检查文件在磁盘上的 I/O 分布。I/O 是否均匀分布在磁盘上，还是某些磁盘上存在热点？磁盘数量是否足以满足数据库的 I/O 需求？

查看数据库的总 I/O 操作（读和写），并将这些操作与使用的磁盘数量进行比较。请记住要包括 LGWR 和 ARCH 进程的 I/O 活动。

查找等待 I/O 的会话所执行的 SQL 语句

使用以下查询确定在某个时间点哪些会话正在等待 I/O：

```
SELECT SQL_ADDRESS, SQL_HASH_VALUE
  FROM V$SESSION 
 WHERE EVENT LIKE 'db file%read';
```

查找需要 I/O 的对象

要确定可能的原因，首先查询 `V$SESSION` 以识别会话等待 `db` `file` `scattered` `read` 时 `ROW_WAIT_OBJ#` 的值。例如：

```
SELECT row_wait_obj# 
  FROM V$SESSION 
 WHERE EVENT = 'db file scattered read';
```

要识别被争用的对象和对象类型，请使用从 `V$SESSION` 返回的 `ROW_WAIT_OBJ#` 值查询 `DBA_OBJECTS`。例如：

```
SELECT owner, object_name, subobject_name, object_type
  FROM DBA_OBJECTS
 WHERE data_object_id = &row_wait_obj;
```

## db file sequential read

此事件表示用户进程正在将缓冲区读入 SGA 缓冲区缓存，并等待物理 I/O 调用返回。顺序读（sequential read）是单块读（single-block read）。

单块 I/O 通常是使用索引的结果。极少数情况下，全表扫描调用可能会因区边界或缓冲区缓存中已存在的缓冲区而被截断为单块调用。这些等待也会显示为 `db file sequential read`。

请检查以下 `V$SESSION_WAIT` 参数列：

-   `P1`：绝对文件号
    
-   `P2`：正在读取的块
    
-   `P3`：块数（应为 1）
    
    > 另请参阅：
    > 
    > 有关管理过多的 I/O、I/O 分布不足以及查找导致 I/O 的 SQL 和执行 I/O 的段的信息，请参见“[db file scattered read](instance-tuning-using-performance-views.zh.md)”。
    

措施

在健康的系统上，物理读等待应该是除空闲等待之外最大的等待。但是，还要考虑在大型数据仓库上是否存在 `db` `file` `sequential` `reads`，这种系统通常应主要看到带并行查询的全表扫描。

下图显示了这些等待事件之间的差异：

-   `db` `file` `sequential` `read`（单块读入一个 SGA 缓冲区）
    
-   `db` `file` `scattered` `read`（多块读入多个不连续的 SGA 缓冲区）
    
-   `direct` `read`（单块或多块读入 PGA，绕过 SGA）
    

图 10-1 分散读、顺序读和直接路径读

![alt=图 10-1 的说明如下](../.img/tgdba_figure_101_scattered_read_sequential_read_and_direct_path_read.png)  
[“图 10-1 分散读、顺序读和直接路径读”的说明](img_text/figure_101_scattered_read_sequential_read_and_direct_path_read.zh.md)

## direct path read and direct path read temp

当会话直接从磁盘将缓冲区读入 PGA（而不是 SGA 中的缓冲区缓存）时，它会等待此事件。如果 I/O 子系统不支持异步 I/O，则每次等待都对应一个物理读请求。

如果 I/O 子系统支持异步 I/O，则进程可以将发出读请求与处理 PGA 中已有的块重叠进行。当进程尝试访问 PGA 中尚未从磁盘读取的块时，它会发出等待调用并更新此事件的统计信息。因此，等待次数不一定与读请求数相同（不同于 `db` `file` `scattered` `read` 和 `db` `file` `sequential` `read`）。

请检查以下 `V$SESSION_WAIT` 参数列：

-   `P1`：读调用的 File\_id
    
-   `P2`：读调用的起始 block\_id
    
-   `P3`：读调用中的块数
    

原因

此情况发生在以下情形中：

-   排序太大而无法放入内存，部分排序数据被直接写出到磁盘。这些数据稍后使用直接读读回。
    
-   使用并行执行服务器（parallel execution server）扫描数据。
    
-   服务器进程处理缓冲区的速度快于 I/O 系统返回缓冲区的速度。这可能表明 I/O 系统过载。
    

措施

`file_id` 显示读取是针对 `TEMP` 表空间中的对象（排序到磁盘）还是由并行执行服务器进行的全表扫描。此等待是大型数据仓库站点最大的等待。但是，如果工作负载不是决策支持系统（Decision Support System，DSS）工作负载，则请检查为什么会发生此情况。

排序到磁盘

检查正在经历等待的会话当前运行的 SQL 语句，以了解导致排序的原因。查询 `V$TEMPSEG_USAGE` 以查找生成排序的 SQL 语句。还要查询该会话的 `V$SESSTAT` 统计信息以确定排序的大小。看看是否可以通过调优 SQL 语句来减少排序。如果 `WORKAREA_SIZE_POLICY` 为 `MANUAL`，则考虑为系统（如果排序不太大）或为单个进程增大 `SORT_AREA_SIZE`。如果 `WORKAREA_SIZE_POLICY` 为 `AUTO`，则调查是否要增大 `PGA_AGGREGATE_TARGET`。

全表扫描

如果表定义了较高的并行度，则此设置可能会使优化器偏向于使用带并行执行服务器的全表扫描。检查使用直接路径读（direct path read）读取的对象。如果全表扫描是工作负载的合理组成部分，则确保 I/O 子系统足以满足该并行度。如果您尚未使用磁盘条带化（disk striping）或 Oracle 自动存储管理（Oracle Automatic Storage Management，Oracle ASM），请考虑使用。

哈希区大小

对于需要哈希连接（hash join）的查询计划，`HASH_AREA_SIZE` 过小可能导致过多的 I/O。如果 `WORKAREA_SIZE_POLICY` 为 `MANUAL`，则考虑为系统或为单个进程增大 `HASH_AREA_SIZE`。如果 `WORKAREA_SIZE_POLICY` 为 `AUTO`，则调查是否要增大 `PGA_AGGREGATE_TARGET`。

> 另请参阅：
> 
> -   在“[db file scattered read](instance-tuning-using-performance-views.zh.md)”一节中“管理过多的 I/O”

## direct path write and direct path write temp

当进程直接从 PGA 写出缓冲区（而不是由 DBWR 从缓冲区缓存写出）时，进程会等待此事件以等待写调用完成。可以执行直接路径写（direct path write）的操作包括磁盘上的排序、并行 DML 操作、直接路径 `INSERT`、并行 create table as select 以及某些 LOB 操作。

与直接路径读一样，如果 I/O 子系统支持异步写，则等待次数与发出的写调用数不同。如果会话已处理完 PGA 中的所有缓冲区，并且在 I/O 请求完成之前无法继续工作，则会话会等待。

> 另请参阅：
> 
> 有关直接路径插入（direct-path insert）的信息，请参见 [Oracle Database Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN01509)

请检查以下 `V$SESSION_WAIT` 参数列：

-   `P1`：写调用的 File\_id
    
-   `P2`：写调用的起始 block\_id
    
-   `P3`：写调用中的块数
    

原因

这发生在以下情形中：

-   排序太大而无法放入内存并被写入磁盘
    
-   发出并行 DML 以创建/填充对象
    
-   直接路径加载
    

措施

对于大型排序，请参见“排序到磁盘”。

对于并行 DML，请检查磁盘间的 I/O 分布，并确保 I/O 子系统的配置足以满足并行度。

## enqueue（入队）等待

enqueue（入队）是协调对数据库资源访问的锁。此事件表示会话正在等待由另一个会话持有的锁。

enqueue 的名称作为等待事件名称的一部分，格式为 `enq:` `enqueue`\_`type` `-` `related`\_`details`。在某些情况下，同一 enqueue 类型可能因不同目的而被持有，例如以下相关的 `TX` 类型：

-   `enq:` `TX` `-` `allocate` `ITL` `entry`
    
-   `enq:` `TX` `-` `contention`
    
-   `enq:` `TX` `-` `index` `contention`
    
-   `enq:` `TX` `-` `row` `lock` `contention`
    

`V$EVENT_NAME` 视图提供了所有 `enq:` 等待事件的完整列表。

您可以检查以下 `V$SESSION_WAIT` 参数列以获取附加信息：

-   `P1`：锁 `TYPE`（或名称）和 `MODE`
    
-   `P2`：锁的资源标识符 ID1
    
-   `P3`：锁的资源标识符 ID2
    

> 另请参阅：
> 
> 有关 Oracle Database enqueue 的更多信息，请参阅 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN102)

查找锁和锁持有者

查询 `V$LOCK` 以查找持有锁的会话。对于每个等待 enqueue 事件的会话，`V$LOCK` 中都有一行 `REQUEST` <> `0` 的记录。使用以下两个查询之一来查找持有锁和等待锁的会话。

如果存在 enqueue 等待，您可以使用以下语句查看：

```
SELECT * FROM V$LOCK WHERE request > 0;
```

要仅显示正在被等待的锁的持有者和等待者，请使用以下语句：

```
SELECT DECODE(request,0,'Holder: ','Waiter: ') || 
          sid sess, id1, id2, lmode, request, type
   FROM V$LOCK
 WHERE (id1, id2, type) IN (SELECT id1, id2, type FROM V$LOCK WHERE request > 0)
   ORDER BY id1, request;
```

操作

适当的操作取决于 enqueue 的类型。

如果被争用的 enqueue 是 ST enqueue，那么问题很可能出在动态空间分配上。当段中没有更多可用空闲空间时，Oracle Database 会动态地为段分配一个区（extent）。此 enqueue 仅用于字典管理表空间（dictionary managed tablespace）。

要解决此资源上的争用：

-   检查临时（即排序）表空间是否使用 `TEMPFILES`。如果没有，则改用 `TEMPFILES`。
    
-   如果包含动态增长段的表空间是字典管理的，则改用本地管理表空间（locally managed tablespace）。
    
-   如果无法切换到本地管理表空间，则可以通过将增长对象的下一个区（next extent）大小改为足够大，以避免持续的空间分配，从而减少 ST enqueue 资源的使用。要确定哪些段在持续增长，请监视 `DBA_SEGMENTS` 视图中所有 `SEGMENT_NAMEs` 的 `EXTENTS` 列。
    
-   在段中预分配空间，例如，使用 `ALTER` `TABLE` `ALLOCATE` `EXTENT` SQL 语句分配区。
    

> 另请参阅：
> 
> -   有关 `TEMPFILES` 和本地管理表空间的详细信息，请参阅 [Oracle Database Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN-GUID-1C162C60-6698-44F2-B2A9-F3E2D2958D88)
>     
> -   有关获取空间使用情况详细信息的更多信息，请参阅 [Oracle Database Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN014)

HW enqueue 用于串行化段的高水位线（high water mark）以上空间的分配。

-   `V$SESSION_WAIT.P2` / `V$LOCK.ID1` 是表空间编号。
    
-   `V$SESSION_WAIT.P3` / `V$LOCK.ID2` 是正在为其分配空间的对象的段头（segment header）的相对数据块地址（dba）。
    

如果这是某个对象的争用点，那么手动分配区即可解决问题。

TM 锁等待最常见的原因通常涉及外键约束，其中被约束的列没有建立索引。为外键列建立索引可避免此问题。

当事务发起第一个更改时，会以独占方式获取这些锁，并一直持有到事务执行 `COMMIT` 或 `ROLLBACK` 为止。

-   对模式 6 的 TX 等待：当会话正在等待由另一个会话持有的行级锁时发生。当一个用户正在更新或删除某一行，而另一个会话也想更新或删除该行时，就会出现这种情况。此类 TX enqueue 等待对应于等待事件 `enq:` `TX` `-` `row` `lock` `contention`。
    
    解决方案是让持有锁的第一个会话执行 `COMMIT` 或 `ROLLBACK`。
    
-   如果会话正在等待块中的 ITL（感兴趣事务列表，interested transaction list）槽位，则可能发生对模式 4 的 TX 等待。当会话想要锁定块中的一行，但一个或多个其他会话已在同一块中锁定了行，且块中没有空闲的 ITL 槽位时，就会发生这种情况。通常，Oracle Database 会动态地添加另一个 ITL 槽位。如果块中没有足够的空闲空间来添加 ITL，则可能无法做到这一点。如果是这样，会话会等待以模式 4 获取 TX enqueue 槽位。此类 TX enqueue 等待对应于等待事件 `enq:` `TX` `-` `allocate` `ITL` `entry`。
    
    解决方案是增加可用的 ITL 数量，可以通过更改表的 `INITRANS` 或 `MAXTRANS` 来实现（可以使用 `ALTER` 语句，也可以使用更高的值重新创建表）。
    
-   如果会话因 `UNIQUE` 索引中的潜在重复而等待，也可能发生对模式 4 的 TX 等待。如果两个会话尝试插入相同的键值，第二个会话必须等待，以确定是否应引发 `ORA-0001` 错误。此类 TX enqueue 等待对应于等待事件 `enq:` `TX` `-` `row` `lock` `contention`。
    
    解决方案是让持有锁的第一个会话执行 `COMMIT` 或 `ROLLBACK`。
    
-   如果会话因共享位图索引片段而等待，也可能发生对模式 4 的 TX 等待。位图索引（bitmap index）对键值和一段 rowid 范围建立索引。位图索引中的每个条目可以覆盖实际表中的许多行。如果两个会话想要更新由同一位图索引片段覆盖的行，那么第二个会话会通过等待模式 4 的 TX 锁，等待第一个事务执行 `COMMIT` 或 `ROLLBACK`。此类 TX enqueue 等待对应于等待事件 `enq:` `TX` `-` `row` `lock` `contention`。
    
-   对模式 4 的 TX 等待也可能发生在等待 `PREPARED`（已准备）事务时。
    
-   当在索引中插入行的事务必须等待另一个事务完成的索引块拆分结束时，也会发生对模式 4 的 TX 等待。此类 TX enqueue 等待对应于等待事件 `enq:` `TX` `-` `index` `contention`。
    

> 另请参阅：
> 
> 有关参照完整性（referential integrity）和显式锁定数据的更多信息，请参阅 [Oracle Database Development Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADFNS007)

## 其他等待类（Other wait class）中的事件

此事件属于 Other（其他）等待类，通常不应在系统上发生。此事件是 Other 等待类中所有其他事件（如 `latch free`）的聚合，仅在 `V$SESSION_EVENT` 和 `V$SERVICE_EVENT` 视图中使用。在这些视图中，Other 等待类中的事件不会在每个会话中单独维护。相反，这些事件将汇总到这一个事件中，以减少用于维护 Other 等待类事件统计信息的内存。

## free buffer waits（空闲缓冲区等待）

此等待事件表示服务器进程无法找到空闲缓冲区，并已通知数据库写入器（database writer）通过写出脏缓冲区（dirty buffer）来腾出空闲缓冲区。脏缓冲区是其内容已被修改的缓冲区。当 DBWR 将块写入磁盘后，脏缓冲区才会被释放以供重用。

原因

在以下情况下，DBWR 可能无法及时写出脏缓冲区：

-   I/O 系统速度慢。
    
-   存在它正在等待的资源，例如闩锁（latch）。
    
-   缓冲区缓存（buffer cache）太小，导致 DBWR 大部分时间都在为服务器进程清理缓冲区。
    
-   缓冲区缓存太大，一个 DBWR 进程不足以释放缓存中足够的缓冲区来满足请求。
    

操作

如果此事件频繁发生，请检查会话对 DBWR 的等待，以确定是否有任何因素导致 DBWR 延迟。

如果 DBWR 正在等待写入，请确定是什么导致了写入延迟并予以修复。请检查以下各项：

-   检查 `V$FILESTAT`，以确定大多数写入发生在何处。
    
-   检查主机操作系统针对 I/O 系统的统计信息。写入时间是否可以接受？
    

如果 I/O 速度慢：

-   考虑使用更快的 I/O 替代方案来加快写入时间。
    
-   将 I/O 活动分散到大量的主轴（磁盘）和控制器上。
    

DBWR 非常活跃可能是因为缓存太小。通过查看缓冲区缓存命中率（buffer cache hit ratio）是否偏低，来调查这是否是可能的原因。还可以使用 `V$DB_CACHE_ADVICE` 视图来确定更大的缓存大小是否有益。

如果缓存大小充足且 I/O 分布均匀，那么您可以通过使用异步 I/O（asynchronous I/O）或多个数据库写入器来修改 DBWR 的行为。

考虑多个数据库写入器（DBWR）进程或 I/O 从属进程（I/O slave）

当事务速率较高，或缓冲区缓存大小过大以致单个 DBWn 进程无法跟上负载时，配置多个数据库写入器进程或使用 I/O 从属进程非常有用。

`DB_WRITER_PROCESSES` 初始化参数允许您配置多个数据库写入器进程（从 DBW0 到 DBW9 以及从 DBWa 到 DBWj）。配置多个 DBWR 进程可以分担识别待写入缓冲区所需的工作，还可以将 I/O 负载分布到这些进程上。对于具有多个 CPU（每 8 个 CPU 至少一个数据库写入器）或多个处理器组（数据库写入器至少与处理器组数量相同）的系统，强烈建议使用多个数据库写入器进程。

根据 CPU 数量和处理器组数量，Oracle Database 要么为 `DB_WRITER_PROCESSES` 选择合适的默认设置，要么调整用户指定的设置。

如果使用多个 DBWR 进程不切实际，那么 Oracle Database 提供了一种机制，可以将 I/O 负载分布到多个从属进程上。DBWR 进程是唯一扫描缓冲区缓存 LRU 列表以查找待写出块的进程。但是，这些块的 I/O 由 I/O 从属进程执行。I/O 从属进程的数量由参数 `DBWR_IO_SLAVES` 决定。

`DBWR_IO_SLAVES` 适用于无法使用多个 `DB_WRITER_PROCESSES` 的场景（例如，只有单个 CPU 的情况）。当异步 I/O 不可用时，I/O 从属进程也很有用，因为多个 I/O 从属进程通过释放 DBWR 使其继续识别缓存中待写入的块，来模拟非阻塞的异步请求。如果您拥有操作系统级别的异步 I/O，通常更可取。

在数据库打开后发出第一个 I/O 请求时，会立即分配 DBWR I/O 从属进程。除执行 I/O 外，DBWR 继续执行所有与 DBWR 相关的工作。I/O 从属进程只是代表 DBWR 执行 I/O。批次的写入在 I/O 从属进程之间并行化。

> 注：
> 
> 实现 `DBWR_IO_SLAVES` 需要为 I/O 缓冲区和请求队列分配额外的共享内存。多个 DBWR 进程不能与 I/O 从属进程一起使用。配置 I/O 从属进程将强制只启动一个 DBWR 进程。

当单个 DBWR 进程无法跟上所需工作负载时，配置多个 DBWR 进程有利于提高性能。但是，在配置多个 DBWR 进程之前，请检查系统上是否可用并已配置异步 I/O。如果系统支持异步 I/O 但目前未使用，请启用异步 I/O，看看这是否能缓解问题。如果系统不支持异步 I/O，或者已配置异步 I/O 但仍存在 DBWR 瓶颈，则配置多个 DBWR 进程。

> 注：
> 
> 如果您的平台不支持异步 I/O，则可以通过将 `DISK_ASYNCH_IO` 初始化参数设置为 `FALSE` 来禁用异步 I/O。

使用多个 DBWR 可并行化缓冲区的收集和写入。因此，与具有相同数量 I/O 从属进程的单个 DBWR 进程相比，多个 DBWn 进程应能提供更高的吞吐量（throughput）。出于这个原因，I/O 从属进程的使用已被弃用，取而代之的是多个 DBWR 进程。只有在无法配置多个 DBWR 进程的情况下，才应使用 I/O 从属进程。

## 空闲等待事件（Idle Wait Events）

这些事件属于 Idle（空闲）等待类，表示服务器进程因没有工作而在等待。这通常意味着，如果存在瓶颈，那么瓶颈不在于数据库资源。调优时，应忽略大多数空闲事件，因为它们不能表明性能瓶颈的性质。某些空闲事件有助于表明瓶颈不在哪里。此类事件的一个示例是最常遇到的空闲等待事件 `SQL Net message from client`。该事件和其他空闲事件（及其类别）列于[表 10-2](instance-tuning-using-performance-views.zh.md)中。

表 10-2 空闲等待事件

| 等待名称                     | 后台进程空闲事件 | 用户进程空闲事件 | 并行查询空闲事件 | 共享服务器空闲事件 | Oracle 真实应用集群空闲事件 |
| ----------------------------- | ----------------------------- | ----------------------- | ------------------------- | ------------------------ | ------------------------------------------- |
| `dispatcher timer`            | .                             | .                       | .                         | X                        | .                                           |
| `pipe get`                    | .                             | X                       | .                         | .                        | .                                           |
| `pmon timer`                  | X                             | .                       | .                         | .                        | .                                           |
| `PX Idle Wait`                | .                             | .                       | X                         | .                        | .                                           |
| `PX Deq Credit: need buffer`  | .                             | .                       | X                         | .                        | .                                           |
| `rdbms ipc message`           | X                             | .                       | .                         | .                        | .                                           |
| `shared server idle wait`     | .                             | .                       | .                         | X                        | .                                           |
| `smon timer`                  | X                             | .                       | .                         | .                        | .                                           |
| `SQL*Net message from client` | .                             | X                       | .                         | .                        | .                                           |

> 另请参阅：
> 
> 有关每个空闲等待事件的说明，请参阅 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-2FDDFAA4-24D0-4B80-A157-A907AF5C68E2)

## 闩锁（latch）事件

闩锁（latch）是 Oracle Database 用于保护内存结构的低级内部锁。当服务器进程尝试获取闩锁，而该闩锁在第一次尝试时不可用时，latch free 事件就会被更新。

对于经常产生显著争用的较流行闩锁，有专门的闩锁相关等待事件。对于这些事件，闩锁的名称会出现在等待事件名称中，例如 `latch:` `library` `cache` 或 `latch:` `cache` `buffers` `chains`。这使您能够快速确定特定类型的闩锁是否导致了大部分闩锁相关争用。所有其他闩锁的等待都归入通用 `latch` `free` 等待事件。

> 另请参阅：
> 
> 有关闩锁和内部锁的更多信息，请参阅 [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT-GUID-E926E638-0161-4389-887B-4A31A529478A)

操作

只有当闩锁等待占整个系统等待时间的很大一部分，或对遇到问题的单个用户而言，此事件才应引起关注。

-   检查相关资源的资源使用情况。例如，如果库缓存（library cache）闩锁争用严重，请检查硬解析（hard parse）和软解析（soft parse）的速率。
    
-   检查遇到闩锁争用的会话的 SQL 语句，看是否存在任何共性。
    

检查以下 `V$SESSION_WAIT` 参数列：

-   `P1`：闩锁的地址
    
-   `P2`：闩锁编号
    
-   `P3`：进程等待闩锁时休眠的次数
    

示例：查找当前正在等待的闩锁

```
SELECT EVENT, SUM(P3) SLEEPS, SUM(SECONDS_IN_WAIT) SECONDS_IN_WAIT
  FROM V$SESSION_WAIT
 WHERE EVENT LIKE 'latch%'
  GROUP BY EVENT;
```

上一个查询的问题在于，它更多地反映的是会话调优或瞬时实例调优，而非实例或长期实例调优。

以下查询提供更多关于长期实例调优的信息，显示闩锁等待在整个数据库时间（database time）中是否显著。

```
SELECT EVENT, TIME_WAITED_MICRO, 
       ROUND(TIME_WAITED_MICRO*100/S.DBTIME,1) PCT_DB_TIME 
  FROM V$SYSTEM_EVENT, 
   (SELECT VALUE DBTIME FROM V$SYS_TIME_MODEL WHERE STAT_NAME = 'DB time') S
 WHERE EVENT LIKE 'latch%'
 ORDER BY PCT_DB_TIME ASC;
```

以下是一个不专门针对闩锁等待的更通用的查询：

```
SELECT EVENT, WAIT_CLASS, 
      TIME_WAITED_MICRO,ROUND(TIME_WAITED_MICRO*100/S.DBTIME,1) PCT_DB_TIME
  FROM V$SYSTEM_EVENT E, V$EVENT_NAME N,
    (SELECT VALUE DBTIME FROM V$SYS_TIME_MODEL WHERE STAT_NAME = 'DB time') S
   WHERE E.EVENT_ID = N.EVENT_ID
    AND N.WAIT_CLASS NOT IN ('Idle', 'System I/O')
  ORDER BY PCT_DB_TIME ASC;
```

表 10-3 闩锁等待事件

| 闩锁                      | SGA 区域               | 可能的原因                                                                                                                                                                                                                                                                                                        | 查找内容：                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| -------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 共享池、库缓存 | 共享池            | 缺乏语句重用；语句未使用绑定变量（bind variable）；应用程序游标缓存（application cursor cache）大小不足；每次执行后显式关闭游标；频繁登录和注销；修改底层对象结构（例如截断 truncate）；共享池太小                                           | `V$SESSTAT` 中以下数值较高的会话： -   `parse time CPU` -   `parse` `time` `elapse`d -   `parse count (hard)` / `execute` `coun`t 的比率 -   `parse count (total)` / `execute` `count` 的比率 `V$SQLAREA`/`V$SQLSTATS` 中满足以下条件的游标： -   `PARSE_CALLS` / `EXECUTIONS` 比率较高 -   `EXECUTIONS` \= 1，且仅 `WHERE` 子句中的字面量（literal）不同（即未使用绑定变量） -   `RELOADS` 较高 -   `INVALIDATIONS` 较高 -   `SHARABLE_MEM` 较大（> 1mb） |
| cache buffers lru chain    | 缓冲区缓存 LRU 列表 | 缓冲区缓存吞吐量过高。例如，低效 SQL 迭代访问不正确的索引（大型索引范围扫描）或大量全表扫描；DBWR 跟不上脏缓冲区工作负载，因此前台进程持有闩锁查找空闲缓冲区的时间更长；缓存可能太小 | 逻辑 I/O 或物理 I/O 非常高、使用选择性差（unselective）的索引的语句                                                                                                                                                                                                                                                                                                                                                                                                     |
| cache buffers chains       | 缓冲区缓存缓冲区   | 重复访问某个块（或少量块），称为热块（hot block）                                                                                                                                                                                                                                           | 通过更新表中的行来生成序号而非使用序列号生成器的序号生成代码；大量进程扫描具有非常相似谓词的同一非选择性索引，导致索引叶块追踪（index leaf chasing）；确定热块所属的段                                                                                                                                                                                        |
| row cache objects          |                        |                                                                                                                                                                                                                                                                                                                        |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

共享池和库缓存闩锁争用

共享池或库缓存闩锁争用的一个主要原因是解析（parse）。有几种技术可用于识别不必要的解析，以及几种类型的不必要解析：

此方法可识别如果将字面量替换为绑定变量就可以共享的相似 SQL 语句。其思路是：

-   手动检查仅执行过一次的 SQL 语句，看它们是否相似：
    
    ```
    SELECT SQL_TEXT
      FROM V$SQLSTATS
     WHERE EXECUTIONS < 4
     ORDER BY SQL_TEXT;
    ```
    
-   或者，通过将可能相似的语句分组来自动化此过程。估计 SQL 语句中可能相同的字节数，并按此字节数对 SQL 语句进行分组。例如，以下示例将仅在最初 60 个字节之后才不同的语句分组。
    
    ```
    SELECT SUBSTR(SQL_TEXT, 1, 60), COUNT(*)
      FROM V$SQLSTATS
     WHERE EXECUTIONS < 4 
     GROUP BY SUBSTR(SQL_TEXT, 1, 60)
     HAVING COUNT(*) > 1;
    ```
    
-   或者报告具有相同执行计划（execution plan）的不同 SQL 语句。以下查询选择至少四次共享同一执行计划的不同 SQL 语句。这些 SQL 语句很可能使用的是字面量而不是绑定变量。
    
    ```
    SELECT SQL_TEXT FROM V$SQLSTATS WHERE PLAN_HASH_VALUE IN
      (SELECT PLAN_HASH_VALUE 
         FROM V$SQLSTATS 
        GROUP BY PLAN_HASH_VALUE HAVING COUNT(*) > 4)
      ORDER BY PLAN_HASH_VALUE;
    ```
    

检查 `V$SQLSTATS` 视图。输入以下查询：

```
SELECT SQL_TEXT, PARSE_CALLS, EXECUTIONS 
  FROM V$SQLSTATS
ORDER BY PARSE_CALLS;
```

当给定语句的 `PARSE_CALLS` 值接近 `EXECUTIONS` 值时，您可能正在持续重新解析该语句。请调优解析调用次数较多的语句。

通过确定解析调用发生的会话，来识别不必要的解析调用。可能是特定的批处理程序或某些类型的应用程序进行了大部分重新解析。为实现此目标，请运行以下查询：

```
SELECT pa.SID, pa.VALUE "Hard Parses", ex.VALUE "Execute Count" 
  FROM V$SESSTAT pa, V$SESSTAT ex 
 WHERE pa.SID = ex.SID 
   AND pa.STATISTIC#=(SELECT STATISTIC# 
       FROM V$STATNAME WHERE NAME = 'parse count (hard)') 
   AND ex.STATISTIC#=(SELECT STATISTIC# 
       FROM V$STATNAME WHERE NAME = 'execute count') 
   AND pa.VALUE > 0;
```

结果是一个列表，包含所有会话及其执行的重新解析量。对于每个会话标识符（SID），请转到 `V$SESSION` 查找导致重新解析的程序名称。

> 注：
> 
> 由于此查询统计的是自实例启动以来的所有解析调用，因此最好查找解析速率较高的会话。例如，一个已连接 50 天的连接可能显示较高的解析数值，但另一个连接可能只连接了 10 分钟，而其解析速率要高得多。

输出类似于以下内容：

```
SID  Hard Parses  Execute Count
------  -----------  -------------
     7            1             20
     8            3          12690
     6           26            325
    11           84           1619
```

`cache` `buffers` `lru` `chain` 闩锁保护缓存中的缓冲区列表。在向列表添加、移动或从列表移除缓冲区时，必须获取闩锁。

对于对称多处理器（SMP）系统，Oracle Database 会自动将 LRU 闩锁的数量设置为系统 CPU 数量的一半。对于非 SMP 系统，一个 LRU 闩锁就足够了。

LRU 闩锁争用会妨碍具有大量 CPU 的 SMP 计算机的性能。可通过查询 `V$LATCH`、`V$SESSION_EVENT` 和 `V$SYSTEM_EVENT` 来检测 LRU 闩锁争用。为避免争用，请考虑调优应用程序、对 DSS 作业绕过缓冲区缓存，或重新设计应用程序。

`cache` `buffers` `chains` 闩锁用于保护缓冲区缓存中的缓冲区列表。在缓冲区缓存中搜索、添加或移除缓冲区时会使用这些闩锁。此闩锁上的争用通常意味着存在一个被激烈争用的块（称为热块）。

要识别访问频繁的缓冲区链，进而确定被争用的块，请使用 `V$LATCH_CHILDREN` 视图查看 `cache` `buffers` `chains` 闩锁的闩锁统计信息。如果某个特定的 `cache` `buffers` `chains` 子闩锁的 `GETS`、`MISSES` 和 `SLEEPS` 明显多于其他子闩锁，那么这就是被争用的子闩锁。

此闩锁有一个内存地址，由 `ADDR` 列标识。使用 `ADDR` 列中的值与 `X$BH` 表连接，以识别由此闩锁保护的块。例如，给定争用激烈的闩锁的地址（`V$LATCH_CHILDREN.ADDR`），可以查询文件和块编号：

```
SELECT OBJ data_object_id, FILE#, DBABLK,CLASS, STATE, TCH
  FROM X$BH
 WHERE HLADDR = 'address of latch'
  ORDER BY TCH;
```

`X$BH.TCH` 是缓冲区的触摸计数（touch count）。`X$BH.TCH` 的值较高表明存在热块。

每个闩锁保护许多块。这些缓冲区中可能有一个是热块。任何 `TCH` 值较高的块都可能是热块。多次执行此查询，并确定始终出现在输出中的块。确定热块后，使用文件编号和块编号查询 `DBA_EXTENTS`，以确定所属段。

确定热块后，您可以使用以下查询确定它所属的段：

```
SELECT OBJECT_NAME, SUBOBJECT_NAME
  FROM DBA_OBJECTS
 WHERE DATA_OBJECT_ID = &obj;
```

在查询中，`&obj` 是上一个对 `X$BH` 的查询中 `OBJ` 列的值。

`row` `cache` `objects` 闩锁保护数据字典（data dictionary）。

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

### 确定 FAST_START_MTTR_TARGET 的实际范围

校准之后，您可以执行测试来确定数据库的 `FAST_START_MTTR_TARGET` 的实际范围。

#### 确定 FAST_START_MTTR_TARGET 的下限：场景

要确定实际范围的下限，请将 `FAST_START_MTTR_TARGET` 设置为 1，然后启动数据库。接着检查 `V$INSTANCE_RECOVERY.TARGET_MTTR` 的值，并将此值用作 `FAST_START_MTTR_TARGET` 的良好下限。决定该下限的主要因素通常是数据库启动时间，而不是缓存恢复时间。

例如，将 `FAST_START_MTTR_TARGET` 设置为 1：

```
SQL> ALTER SYSTEM SET FAST_START_MTTR_TARGET=1;
```

然后，在打开数据库后立即执行以下查询：

```
SQL> SELECT TARGET_MTTR, ESTIMATED_MTTR 
    FROM V$INSTANCE_RECOVERY;
```

Oracle Database 将作出如下响应：

```
TARGET_MTTR ESTIMATED_MTTR 
18          15
```

`TARGET_MTTR` 值 18 秒是系统能够实现的最小 MTTR 目标，即 `FAST_START_MTTR_TARGET` 的最低实际值。该最小值是根据平均数据库启动时间计算得出的。

`ESTIMATED_MTTR` 字段包含基于正在运行的数据库当前状态估计的平均恢复时间（mean time to recovery）。由于数据库刚刚打开，系统中包含较少的脏缓冲区（dirty buffer），因此如果此时实例发生故障，所需的缓存恢复工作量不大。这就是为什么 `ESTIMATED_MTTR` 暂时可能低于可能的最小 `TARGET_MTTR`。

短期内，`ESTIMATED_MTTR` 可能会受到近期数据库活动的影响。假设您在数据库中经历了一段频繁的更新活动后立即查询 `V$INSTANCE_RECOVERY`，Oracle Database 将作出如下响应：

```
TARGET_MTTR ESTIMATED_MTTR 
18          30
```

此时有效的 MTTR 目标仍然是 18 秒，而估计的 MTTR（如果当时发生崩溃）为 30 秒。这是一个可接受的结果。这意味着某些检查点（checkpoint）写入可能尚未完成，因此缓冲区缓存（buffer cache）中包含的脏缓冲区多于目标数量。

现在等待六十秒，然后重新对 `V$INSTANCE_RECOVERY` 发出查询。Oracle Database 将作出如下响应：

```
TARGET_MTTR ESTIMATED_MTTR 
18          25
```

此时估计的 MTTR 已降至 25 秒，因为在此期间部分脏缓冲区已被写出。

#### 确定 FAST_START_MTTR_TARGET 的上限

要确定实际范围的上限，请将 `FAST_START_MTTR_TARGET` 设置为 3600，并在典型工作负载下运行数据库一段时间。然后检查 `V$INSTANCE_RECOVERY.TARGET_MTTR` 的值。该值是 `FAST_START_MTTR_TARGET` 的良好上限。

该过程与“[确定 FAST_START_MTTR_TARGET 的下限：场景](instance-tuning-using-performance-views.zh.md)”中的过程基本类似。

#### 为 FAST_START_MTTR_TARGET 选择初步值

在确定了 `FAST_START_MTTR_TARGET` 参数的实际边界之后，请为该参数选择一个初步值。如果您关注的是数据库性能，请在实际范围内选择较高的值；如果您的优先考虑是更短的恢复时间，则在实际范围内选择较低的值。当然，实际范围越窄，选择就越容易。

例如，如果您发现实际范围在 17 到 19 秒之间，那么选择 19 将非常简单，因为它在恢复时间上的差异相对较小，同时可以最大限度地减少检查点操作（checkpointing）对系统性能的影响。但是，如果您发现实际范围在 18 到 40 秒之间，则可以选择折中值 30，并相应地设置该参数：

```
SQL> ALTER SYSTEM SET FAST_START_MTTR_TARGET=30;
```

然后，您可以继续使用 MTTR 顾问（MTTR Advisor）来确定最佳值。

### 使用 MTTR 顾问评估不同的目标值

为 `FAST_START_MTTR_TARGET` 选择了初步值之后，您可以使用 MTTR 顾问评估不同的 `FAST_START_MTTR_TARGET` 设置对系统性能的影响，并与您选择的设置进行比较。

#### 启用 MTTR 顾问

要启用 MTTR 顾问，请设置 `STATISTICS_LEVEL` 和 `FAST_START_MTTR_TARGET` 这两个初始化参数。

`STATISTICS_LEVEL` 控制是否启用所有顾问，并非 MTTR 顾问所特有。请确保将其设置为 `TYPICAL` 或 `ALL`。然后，当 `FAST_START_MTTR_TARGET` 设置为非零值时，MTTR 顾问即被启用。

#### 使用 MTTR 顾问

启用 MTTR 顾问后，请运行一段时间的典型数据库工作负载。当 MTTR 顾问处于 ON 状态时，数据库会在当前 `FAST_START_MTTR_TARGET` 值下模拟检查点队列（checkpoint queue）行为，并在有效的 `FAST_START_MTTR_TARGET` 值范围内模拟最多四个其他不同的 MTTR 设置。（在这种情况下，数据库会在测试范围内的不同值之前自行确定 `FAST_START_MTTR_TARGET` 的有效范围。）

#### 查看 MTTR 顾问结果：V$MTTR_TARGET_ADVICE

动态性能视图 `V$MTTR_TARGET_ADVICE` 使您可以查看 MTTR 顾问收集的统计信息或建议。

数据库会在 `V$MTTR_TARGET_ADVICE` 中填充有关每个 `FAST_START_MTTR_TARGET` 设置对您的数据库所产生影响的建议。对于 `FAST_START_MTTR_TARGET` 的每个可能值，每一行都包含在针对该 FAST\_START\_MTTR\_TARGET 值测试的工作负载下将执行多少次缓存写入的详细信息。

具体来说，每一行都包含针对该 `FAST_START_MTTR_TARGET` 值的缓存写入、物理写入总数（包括直接写入）以及 I/O 总数（包括读取）的信息，这些信息既表示为操作总数，也表示为与您选择的 `FAST_START_MTTR_TARGET` 值下的操作相比的比率。例如，比率为 1.2 表示缓存写入量多出 20%。

了解不同的 `FAST_START_MTTR_TARGET` 设置对缓存写入活动和其他 I/O 的影响，可以使您更好地决定哪个 `FAST_START_MTTR_TARGET` 值最符合您的恢复和性能需求。

如果 MTTR 顾问当前处于打开状态，则 `V$MTTR_TARGET_ADVICE` 将显示所收集的顾问信息。如果 MTTR 顾问当前处于 `OFF` 状态，则该视图将显示自数据库启动以来 MTTR 顾问上次处于 `ON` 状态时所收集的信息（如果有）。如果自上次使用 MTTR 顾问以来数据库已重新启动，或者从未使用过 MTTR 顾问，则该视图将不显示任何行。

> 另请参阅：
> 
> [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-9B817E47-F636-4626-9486-67EB97987C28) 了解 `V$MTTR_TARGET_ADVICE` 视图的列详细信息

### 确定重做日志的最佳大小

您可以使用 `V$INSTANCE_RECOVERY` 视图的 `OPTIMAL_LOGFILE_SIZE` 列来确定联机重做日志（online redo log）的大小。该字段以兆字节为单位显示基于 `FAST_START_MTTR_TARGET` 当前设置被认为最佳的联机重做日志文件大小。如果该字段始终显示的值大于您最小的联机日志的大小，则应将所有联机日志配置为至少达到该大小。

但是请注意，重做日志文件大小会影响 MTTR。在某些情况下，您可以使用建议的最佳日志文件大小重新运行 MTTR 顾问，从而进一步完善最佳 `FAST_START_MTTR_TARGET` 值的选择。
