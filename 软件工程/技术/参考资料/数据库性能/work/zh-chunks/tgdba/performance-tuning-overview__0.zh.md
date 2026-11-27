本章介绍性能调优（performance tuning）方面的入门知识，包含以下各节：

-   [性能调优简介](performance-tuning-overview.zh.md)
-   [性能调优功能与工具简介](performance-tuning-overview.zh.md)

# 性能调优简介

本指南提供有关调优 Oracle Database 性能的信息。本指南中讨论的主题包括：

-   [性能规划](performance-tuning-overview.zh.md)
-   [实例调优](performance-tuning-overview.zh.md)
-   [SQL 调优](performance-tuning-overview.zh.md)

> 另请参阅：
>
> [《Oracle Database 2 Day + Performance Tuning Guide》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT-GUID-CEF73784-0C70-415A-ACB6-72504CC10B70)，了解如何使用 Oracle Enterprise Manager Cloud Control（Cloud Control）调优数据库性能

## 性能规划

在阅读本文档的其他部分之前，请先参阅主题[数据库性能基础知识](part-I-database-performance-fundamentals.zh.md)。基于多年的设计和性能经验，Oracle 设计了一套性能方法论。该主题介绍了可以显著改善系统性能的活动，例如：

-   [了解投资选项](designing-and-developing-for-performance.zh.md)
-   [了解可扩展性](designing-and-developing-for-performance.zh.md)
-   [系统架构](designing-and-developing-for-performance.zh.md)
-   [应用程序设计原则](designing-and-developing-for-performance.zh.md)
-   [工作负载测试、建模和实现](designing-and-developing-for-performance.zh.md)
-   [部署新应用程序](designing-and-developing-for-performance.zh.md)

## 实例调优

[诊断和调优数据库性能](part-II-diagnosing-and-tuning-database-performance.zh.md)讨论了调优和优化 Oracle 数据库实例所涉及的因素。

在考虑实例调优时，应在数据库的初始设计中多加注意，以避免可能导致性能问题的瓶颈。此外，您还必须考虑：

-   为数据库结构分配内存
-   确定数据库不同部分的 I/O（输入/输出）需求
-   调优操作系统，使数据库获得最佳性能

数据库实例安装和配置完成后，您必须监控正在运行的数据库，以检查与性能相关的问题。

### 性能原则

性能调优需要采用与系统初始配置不同的方法（尽管两者相关）。配置系统涉及以有序的方式分配资源，以便初始系统配置能够正常运行。

调优的驱动因素是识别最显著的瓶颈，并进行适当的更改以减少或消除该瓶颈的影响。通常，调优是响应式（reactive）进行的，要么在系统处于投产前（preproduction）阶段，要么在系统上线之后。

### 基线

最有效的调优方式是建立一条性能基线（performance baseline），以便在出现性能问题时用来进行比较。大多数数据库管理员（DBA）都非常了解自己的系统，可以轻松识别高峰使用时段。例如，高峰时段可能是在上午 10:00 至中午 12:00 之间，以及下午 1:30 至下午 3:00 之间。其中还可能包含一个从午夜 12:00 至凌晨 6:00 的批处理窗口（batch window）。

重要的是要在现场识别这些高峰时段，并安装监控工具来收集这些高负载时段的性能数据。理想情况下，数据收集应在应用程序处于质量保证（QA）周期的初始试用阶段时进行配置。否则，应在系统首次投入生产时进行配置。

理想情况下，收集的基线数据应包括以下内容：

-   应用程序统计信息（事务量、响应时间）
-   数据库统计信息
-   操作系统统计信息
-   磁盘 I/O 统计信息
-   网络统计信息

在自动工作负载仓库（Automatic Workload Repository，AWR）中，基线通过一系列保留用于将来比较的快照（snapshot）来标识。请参阅"[自动工作负载仓库（AWR）](gathering-database-statistics.zh.md)"。

### 症状与问题

性能调优中的一个常见陷阱是将问题的症状误认为问题本身。重要的是要认识到，许多性能统计信息反映的是症状，而识别出症状并不足以据此实施补救措施。例如：

-   物理 I/O 缓慢

    通常，这是由磁盘配置不当引起的。但是，它也可能是由调优不佳的 SQL 在这些磁盘上产生的大量不必要的物理 I/O 所导致的。

-   闩锁争用（latch contention）

    闩锁争用很少能通过重新配置实例来调优。相反，闩锁争用通常通过应用程序更改来解决。

-   CPU 使用率过高

    CPU 使用率过高通常意味着系统上的空闲 CPU 很少。这可能是由系统规模不足、未调优的 SQL 语句或低效的应用程序引起的。

### 何时进行调优

调优有两种不同的类型：

-   [主动监控](performance-tuning-overview.zh.md)
-   [瓶颈消除](performance-tuning-overview.zh.md)

#### 主动监控

主动监控通常在定期安排的时间间隔内进行，检查若干性能统计信息，以确定系统行为和资源使用情况是否发生变化。主动监控也可以视为主动调优。

通常，监控不会导致系统配置更改，除非监控暴露出正在发展的严重问题。在某些情况下，经验丰富的性能工程师可以仅通过统计信息识别潜在问题，尽管通常会伴随性能下降。

在没有明显性能下降的情况下，主动地对系统进行试验或调整可能是一种危险的行为，会导致不必要的性能下降。调整系统应被视为响应式调优（reactive tuning），并应遵循响应式调优的步骤。

监控通常是更大规模容量规划（capacity planning）工作的一部分，其中会检查资源消耗情况，以了解应用程序使用方式的变化，以及应用程序使用数据库和主机资源的方式。

#### 瓶颈消除

调优通常意味着修复性能问题。但是，调优应该是应用程序生命周期的一部分——贯穿分析、设计、编码、生产和维护各个阶段。通常，调优阶段会一直拖到数据库投入生产后才进行。此时，调优成为一个响应式过程，即识别并修复最重要的瓶颈。

通常，调优的目的是减少资源消耗或缩短操作的完成耗时。无论哪种方式，目标都是提高特定资源的有效利用率。一般而言，性能问题是由过度使用特定资源引起的。被过度使用的资源就是系统中的瓶颈。识别瓶颈和潜在修复方案有若干不同的阶段。这些将在以下各节中讨论。

请记住，不同形式的争用都是症状，可以通过在以下位置进行更改来修复：

-   更改应用程序，或更改应用程序的使用方式
-   更改 Oracle
-   更改主机硬件配置

通常，解决瓶颈最有效的方法是更改应用程序。

## SQL 调优

许多应用程序程序员将 SQL 视为一种消息传递语言，因为发出查询后即可返回数据。然而，客户端工具常常会生成效率低下的 SQL 语句。因此，要充分理解数据库的 SQL 处理引擎，才能编写出最优的 SQL。对于高事务处理（transaction processing）系统而言尤其如此。

通常，联机事务处理（online transaction processing，OLTP）应用程序发出的 SQL 语句每次只操作相对较少的行。如果索引能够指向所需的确切行，那么 Oracle Database 就可以构建准确的计划，通过尽可能短的路径高效地访问这些行。在决策支持系统（decision support system，DSS）环境中，选择率（selectivity）不那么重要，因为这些系统通常要访问表的大部分行。在这种情况下，全表扫描（full table scan）很常见，甚至不会使用索引。本书主要侧重于 OLTP 应用程序。

> 另请参阅：
>
> -   [《Oracle Database SQL Tuning Guide》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TGSQL)，了解有关调优和优化 SQL 语句过程的详细信息
> -   [《Oracle Database Data Warehousing Guide》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=DWHSG)，了解有关决策支持系统（DSS）和混合环境的详细信息

### 查询优化器与执行计划

当 SQL 语句在 Oracle 数据库上执行时，查询优化器（query optimizer）会在考虑与所引用对象以及查询中指定条件相关的众多因素后，确定最高效的执行计划（execution plan）。这一确定过程是任何 SQL 语句处理中的重要步骤，并且会极大地影响执行时间。

在评估过程中，查询优化器会检查系统上收集的统计信息，以确定最佳数据访问路径和其他考虑因素。您可以通过在 SQL 语句中插入提示（hint）来覆盖查询优化器的执行计划。

# 性能调优功能与工具简介

有效的数据收集和分析对于识别和纠正性能问题至关重要。Oracle Database 提供了多种工具，使性能工程师能够收集有关数据库性能的信息。除了收集数据之外，Oracle Database 还提供用于监控性能、诊断问题和调优应用程序的工具。

Oracle Database 的收集和监控功能主要是自动的，由 Oracle 后台进程管理。要启用自动统计信息收集和自动性能功能，必须将 `STATISTICS_LEVEL` 初始化参数设置为 `TYPICAL` 或 `ALL`。您可以使用 Oracle Enterprise Manager Cloud Control（Cloud Control）或 API 和视图来管理和显示收集与调优工具的输出。为便于使用并利用其众多自动化监控和诊断工具，建议使用 Cloud Control。

> 另请参阅：
>
> -   [《Oracle Database 2 Day DBA》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMQS010)，了解如何使用 Cloud Control 管理 Oracle Database
> -   [《Oracle Database 2 Day + Performance Tuning Guide》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT-GUID-CEF73784-0C70-415A-ACB6-72504CC10B70)，了解如何使用 Cloud Control 调优数据库性能
> -   [《Oracle Database PL/SQL Packages and Types Reference》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS-GUID-7E64A71A-8D9A-4107-8FA6-F6F3664B65AC)，了解有关 `DBMS_ADVISOR`、`DBMS_SQLTUNE`、`DBMS_AUTO_SQLTUNE` 和 `DBMS_WORKLOAD_REPOSITORY` 包的详细信息
> -   [《Oracle Database Reference》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN10214)，了解有关 `STATISTICS_LEVEL` 初始化参数的信息

## 自动性能调优功能

Oracle Database 的自动性能调优功能包括：

-   自动工作负载仓库（AWR）收集、处理和维护性能统计信息，用于问题检测和自我调优。请参阅"[自动工作负载仓库（AWR）](gathering-database-statistics.zh.md)"。
-   自动数据库诊断监视器（Automatic Database Diagnostic Monitor，ADDM）分析 AWR 收集的信息，查找 Oracle 数据库可能存在的性能问题。请参阅"[自动数据库诊断监视器（ADDM）概述](automatic-performance-diagnostics.zh.md)"。
-   SQL 调优顾问（SQL Tuning Advisor）提供了一种快速高效的技术，无需修改任何语句即可优化 SQL 语句。请参阅 [Oracle Database SQL Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TGSQL-GUID-EF47CEF3-E31A-4A2A-8BCE-19DC5F06F458)。
-   SQL 访问顾问（SQL Access Advisor）就物化视图（materialized view）、索引和物化视图日志提供建议。请参阅 [Oracle Database SQL Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TGSQL-GUID-10DCBE78-9330-4713-AD79-5C7E73EACD33)。
-   端到端应用程序跟踪（End to End Application tracing）可按特定用户、服务或应用程序组件识别系统上的过量工作负载。请参阅 [Oracle Database SQL Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TGSQL-GUID-246A5A52-E666-4DBC-BDF6-98B83260A7AD)。
-   服务器生成的警报（server-generated alerts）在检测到即将出现的问题时自动提供通知。请参阅 [《Oracle Database Administrator's Guide》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN005)，了解如何使用服务器生成的警报监控数据库的运行情况。
-   可以从 Oracle Enterprise Manager Cloud Control（Cloud Control）启动的其他顾问，例如用于优化实例内存的内存顾问（memory advisor）。当数据库未设置自动内存管理时，通常会使用内存顾问。其他顾问用于优化平均恢复时间（mean time to recovery，MTTR）、段收缩（segment shrinking）和撤销表空间（undo tablespace）设置。要了解 Cloud Control 提供的顾问，请参阅 [Oracle Database 2 Day + Performance Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT-GUID-30B13942-F6D7-4958-8D07-762EBD0C61F2)。
-   Cloud Control 中的"数据库性能"（Database Performance）页面显示主机、实例服务时间和吞吐量信息，用于实时监控和诊断。可以将该页面设置为按选定的时间间隔自动刷新，也可以手动刷新。要了解"数据库性能"页面，请参阅 [Oracle Database 2 Day + Performance Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT-GUID-EB19F9B4-A912-4354-8D8D-F89EEFD56704)。

## 其他 Oracle Database 工具

本节介绍可用于确定性能问题的其他 Oracle Database 工具。

### V$ 性能视图

`V$` 视图是所有 Oracle Database 性能调优工具使用的性能信息来源。`V$` 视图基于实例启动时初始化的内存结构。这些内存结构以及表示这些结构的视图由 Oracle Database 在实例的整个生命周期内自动维护。

> 注意：
>
> Oracle 建议使用自动工作负载仓库（AWR）收集性能数据。这些工具的设计目的是捕获性能分析所需的全部数据。

> 另请参阅：
>
> -   "[使用性能视图进行实例调优](instance-tuning-using-performance-views.zh.md)"，了解有关使用 `V$` 性能视图诊断数据库性能问题的更多信息
> -   [《Oracle Database Reference》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN003)，了解有关动态性能视图的更多信息
