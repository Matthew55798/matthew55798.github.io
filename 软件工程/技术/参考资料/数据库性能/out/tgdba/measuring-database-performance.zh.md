本章介绍如何使用数据库统计信息来衡量 Oracle Database 的性能。

本章包含以下主题：

-   [数据库统计信息简介](measuring-database-performance.zh.md)
    
-   [解读数据库统计信息](measuring-database-performance.zh.md)
    

# 数据库统计信息简介

数据库统计信息提供有关数据库负载类型以及数据库所用资源的信息。要有效衡量数据库性能，必须可获得统计信息。

Oracle Database 会为系统、会话、段、服务以及各条 SQL 语句生成多种累积统计信息。通常可以使用动态性能视图（dynamic performance view），即 `V$` 视图，来访问统计信息的累积值。在任一上述范围内分析数据库性能时，都应查看所关注时间段内统计信息的变化（增量值，delta value）。具体而言，应重点关注统计信息在时间段开始与结束时的累积值之差。

本节介绍用于衡量 Oracle Database 性能的部分较为重要的数据库统计信息：

-   [时间模型统计信息](measuring-database-performance.zh.md)
    
-   [活动会话历史统计信息](measuring-database-performance.zh.md)
    
-   [等待事件统计信息](measuring-database-performance.zh.md)
    
-   [会话与系统统计信息](measuring-database-performance.zh.md)
    

> 另请参阅：
> 
> 有关优化器统计信息（optimizer statistics）的信息，请参阅 [Oracle Database SQL 调优指南](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TGSQL337)

## 时间模型统计信息

时间模型统计信息使用时间来量化数据库上执行的特定操作（如登录操作和解析）的效果。最重要的时间模型统计信息是数据库时间（DB time）。该统计信息表示前台会话（foreground session）在数据库调用中花费的总时间，是实例总工作负载的指示器。DB time 从实例启动时起累积计量，通过对所有未等待空闲等待事件（非空闲用户会话）的前台会话的 CPU 时间和等待时间进行聚合计算得出。

> 注意：
> 
> 由于 DB time 是由所有非空闲用户前台会话的时间汇总计算得出的，因此 DB time 可能超过实例启动后实际经过的时间。例如，一个已运行 30 分钟的实例可能有四个活动用户会话，其累积 DB time 约为 120 分钟。

在调优 Oracle 数据库时，每个组件都有自己的统计信息集。要从整体上查看系统，必须有一个统一的比较尺度。因此，许多 Oracle Database 顾问程序和报告都以时间为单位来描述统计信息。

归根结底，调优 Oracle 数据库的目标是减少用户在数据库上执行操作所花费的时间，或者简单地说就是减少 `DB` `time`。时间模型统计信息可通过 `V$SESS_TIME_MODEL` 和 `V$SYS_TIME_MODEL` 视图访问。

> 另请参阅：
> 
> 有关 `V$SESS_TIME_MODEL` 和 `V$SYS_TIME_MODEL` 视图的信息，请参阅 [Oracle Database 参考](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN30340)

## 活动会话历史统计信息

任何连接到数据库且正在等待不属于空闲（Idle）等待类事件的会话都被视为活动会话。Oracle Database 每秒对活动会话进行采样，并将采样数据存储在系统全局区（SGA）的环形缓冲区（circular buffer）中。

采样的会话活动可通过 `V$ACTIVE_SESSION_HISTORY` 视图访问。每次会话采样都包含一组行，`V$ACTIVE_SESSION_HISTORY` 视图为每次采样中的每个活动会话返回一行，从最新的会话采样行开始。由于活动会话采样存储在 SGA 中的环形缓冲区中，系统活动越频繁，可存储的会话活动秒数就越少。这意味着会话采样在 `V$` 视图中显示的时间长度完全取决于数据库活动水平。由于系统活动频繁时 `V$` 视图的内容可能变得相当大，因此只有部分会话采样会写入磁盘。

通过仅捕获活动会话，可以捕获一组规模可控的数据，其大小与所执行的工作直接相关，而不是与系统上允许的会话数相关。活动会话历史（Active Session History，ASH）使您可以检查 `V$ACTIVE_SESSION_HISTORY` 视图中的当前数据和 `DBA_HIST_ACTIVE_SESS_HISTORY` 视图中的历史数据，并进行详细分析，通常无需重放工作负载即可跟踪更多的性能信息。ASH 还包含每条捕获的 SQL 语句的执行计划信息。您可以使用此信息来确定 SQL 执行的哪一部分对 SQL 经过时间（elapsed time）的贡献最大。ASH 中的数据可以按其所捕获的各个维度进行汇总，包括：

-   SQL 语句的 SQL 标识符
    
-   用于执行 SQL 语句的 SQL 计划的 SQL 计划标识符和哈希值
    
-   SQL 执行计划信息
    
-   对象号、文件号和块号
    
-   等待事件标识符和参数
    
-   会话标识符和会话序列号
    
-   模块和操作名称
    
-   会话的客户端标识符
    
-   服务哈希标识符
    
-   消费者组标识符
    

您可以将此信息按指定时间段汇总为 ASH 报告。

活动会话历史采样也可用于 Active Data Guard（活动数据卫士）物理备库实例和 Oracle 自动存储管理（Oracle ASM）实例。在这些实例上，当前会话活动会被收集并显示在 `V$ACTIVE_SESSION_HISTORY` 视图中，但不会写入磁盘。

> 另请参阅：
> 
> -   “[分析采样数据](analyzing-sampled-data.zh.md)” 中提供了有关 ASH 报告的信息
>     
> -   [Oracle Data Guard 概念与管理](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=SBYDB00101) 中提供了有关 Active Data Guard（活动数据卫士）物理备库的信息
>     
> -   [Oracle 自动存储管理管理员指南](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=OSTMG94053) 中提供了有关 Oracle ASM 实例的信息

## 等待事件统计信息

等待事件是服务器进程或线程递增的统计信息，用于表示在继续处理之前必须等待某个事件完成。等待事件数据揭示了可能影响性能的各种问题症状，例如闩锁争用、缓冲区争用和 I/O 争用。

为了便于对等待事件进行更简单的高级分析，Oracle Database 将事件分为以下几类：

-   管理（Administrative）
    
-   应用程序（Application）
    
-   集群（Cluster）
    
-   提交（Commit）
    
-   并发（Concurrency）
    
-   配置（Configuration）
    
-   空闲（Idle）
    
-   网络（Network）
    
-   其他（Other）
    
-   调度程序（Scheduler）
    
-   系统 I/O（System I/O）
    
-   用户 I/O（User I/O）
    

等待类基于通常适用于解决特定等待事件问题的通用解决方案。例如，排他 TX 锁通常是应用程序级别的问题，而 HW 锁通常是配置问题。以下列表包括某些等待类中等待事件的常见示例：

-   应用程序类：由行级锁定或显式锁定命令引起的锁等待
    
-   提交类：提交后等待重做日志写入确认
    
-   空闲类：表示会话处于非活动状态的等待事件，如 `SQL*Net` `message` `from` `client`
    
-   网络类：等待通过网络发送数据
    
-   用户 I/O 类：等待从磁盘读取块
    

数据库实例的等待事件统计信息包括后台进程和前台进程的统计信息。由于调优通常侧重于前台活动，因此相关 `V$` 视图将数据库实例的总体活动划分为前台统计信息和后台统计信息，以便于调优。

`V$SYSTEM_EVENT` 视图显示数据库实例前台活动的等待事件统计信息以及数据库实例的等待事件统计信息。`V$SYSTEM_WAIT_CLASS` 视图在聚合到等待类后，在实例级别显示这些前台和等待事件统计信息。`V$SESSION_EVENT` 和 `V$SESSION_WAIT_CLASS` 在会话级别显示等待事件和等待类统计信息。

> 另请参阅：
> 
> 有关等待事件的信息，请参阅 [Oracle Database 参考](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN101)

## 会话与系统统计信息

可以使用 `V$SYSSTAT` 和 `V$SESSTAT` 视图访问大量系统和会话级别的累积数据库统计信息。

> 另请参阅：
> 
> 有关 `V$SYSSTAT` 和 `V$SESSTAT` 视图的信息，请参阅 [Oracle Database 参考](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN003)

# 解读数据库统计信息

在初步检查性能数据时，可以通过检查数据库统计信息来对数据形成可能的解读。为确保解读准确，请与其他数据进行交叉核对，以确定某个统计信息或事件是否确实相关。由于前台活动是可调优的，因此建议先分析前台活动的统计信息，然后再分析后台活动的统计信息。

以下各节提供了解读用于衡量数据库性能的各种类型数据库统计信息的技巧：

-   [使用命中率](measuring-database-performance.zh.md)
    
-   [使用带计时统计信息的等待事件](measuring-database-performance.zh.md)
    
-   [使用不带计时统计信息的等待事件](measuring-database-performance.zh.md)
    
-   [使用空闲等待事件](measuring-database-performance.zh.md)
    
-   [将数据库统计信息与其他因素进行比较](measuring-database-performance.zh.md)
    
-   [使用计算统计信息](measuring-database-performance.zh.md)
    

## 使用命中率

调优时，通常会计算一个比率来帮助确定是否存在问题。此类比率可能包括缓冲区缓存命中率（buffer cache hit ratio）、软解析比率（soft-parse ratio）和闩锁命中率（latch hit ratio）。不要将这些比率用作确定是否存在性能瓶颈的最终标识，而应将其用作指示器。要确定是否存在性能瓶颈，请检查其他相关的性能数据。有关如何计算缓冲区缓存命中率的信息，请参阅“[计算缓冲区缓存命中率](tuning-database-buffer-cache.zh.md)”。

## 使用带计时统计信息的等待事件

在实例级别将 `TIMED_STATISTICS` 设置为 `TRUE` 会指示数据库在可用的等待计数之外，还为事件收集等待时间。此数据可用于将某个事件的总等待时间与两次数据收集之间的总经过时间进行比较。例如，如果等待事件在 2 小时的时间段内仅占 30 秒，那么即使按等待时间排序时它是排名最高的等待事件，调查此事件所能获得的性能改进也非常有限。但是，如果该事件在 45 分钟的时间段内占 30 分钟，则该事件值得调查。有关等待事件的信息，请参阅“[等待事件统计信息](measuring-database-performance.zh.md)”。

> 注意：
> 
> 如果初始化参数 `STATISTICS_LEVEL` 设置为 `TYPICAL` 或 `ALL`，则数据库会自动收集计时统计信息。如果 `STATISTICS_LEVEL` 设置为 `BASIC`，则必须将 `TIMED_STATISTICS` 设置为 `TRUE` 才能启用计时统计信息的收集。请注意，将 `STATISTICS_LEVEL` 设置为 `BASIC` 会禁用许多自动功能，因此不建议这样做。
> 
> 如果您在初始化参数文件中显式设置 `DB_CACHE_ADVICE`、`TIMED_STATISTICS` 或 `TIMED_OS_STATISTICS`，或使用 `ALTER_SYSTEM` 或 `ALTER` `SESSION` 显式设置，则显式设置的值将覆盖从 `STATISTICS_LEVEL` 派生出的值。

> 另请参阅：
> 
> 有关 `STATISTICS_LEVEL` 初始化参数的信息，请参阅 [Oracle Database 参考](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN10214)

## 使用不带计时统计信息的等待事件

如果将 `TIMED_STATISTICS` 设置为 `FALSE`，则无法获得等待某个事件所花费的时间量。因此，只能按每个事件被等待的次数对等待事件进行排序。虽然等待次数最多的事件可能表明存在潜在瓶颈，但它们可能不是主要瓶颈。当某个事件被等待的次数很多，但该事件的总等待时间很短时，就可能出现这种情况。相反，如果某个事件的等待时间占总等待时间的比例很大，那么等待次数较少的事件可能是更大的瓶颈。如果没有可用于比较的等待时间，就很难确定某个等待事件是否值得调查。

## 使用空闲等待事件

Oracle Database 使用某些等待事件来指示 Oracle 服务器进程是否空闲。通常，这些事件在调查性能问题时没有价值，在检查等待事件时应予以忽略。

## 将数据库统计信息与其他因素进行比较

评估统计信息时，考虑可能影响该统计信息价值的其他因素非常重要。此类因素可能包括用户负载和硬件能力。即使某个事件在 45 分钟的时间段内等待了 30 分钟，如果发现系统上有 2000 个用户，并且主机硬件是 64 节点计算机，该事件也可能并不表示存在性能问题。

## 使用计算统计信息

在解读计算统计信息（如速率、按事务归一化的统计信息或比率）时，请用实际的统计信息计数来验证计算统计信息。此比较可以确认派生的比率是否确实值得关注，因为较小的统计信息计数通常可以否定不寻常的比率。例如，在初步检查时，50% 的软解析比率通常表明存在潜在的调优区域。但是，如果在数据收集间隔期间只有一次硬解析和一次软解析，那么软解析比率将为 50%，即使统计信息计数表明这并不影响性能。在这种情况下，由于原始统计信息计数较低，该比率并不重要。
