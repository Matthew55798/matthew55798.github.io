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
