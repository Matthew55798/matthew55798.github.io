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
