本章介绍 Oracle Database 用于性能诊断和调优的自动功能。

本章包含以下主题：

-   [自动数据库诊断监视器概述](automatic-performance-diagnostics.zh.md)
    
-   [设置 ADDM](automatic-performance-diagnostics.zh.md)
    
-   [使用 ADDM 诊断数据库性能问题](automatic-performance-diagnostics.zh.md)
    
-   [ADDM 视图](automatic-performance-diagnostics.zh.md)
    

> 另请参阅：
> 
> 有关使用 Oracle Enterprise Manager Cloud Control（Cloud Control）借助自动数据库诊断监视器（ADDM）诊断和调优数据库的信息，请参见 [Oracle Database 2 Day + Performance Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT020)

# 自动数据库诊断监视器概述

自动工作负载仓库（AWR）存储 Oracle 数据库的性能相关统计信息。自动数据库诊断监视器（ADDM）是一种诊断工具，它定期分析 AWR 数据，定位任何性能问题的根本原因，提供用于纠正问题的建议，并识别系统的非问题区域。由于 AWR 是历史性能数据的仓库，ADDM 可以在事后分析性能问题，通常能节省重现问题所需的时间和资源。

在大多数情况下，当收到性能问题通知时，数据库管理员（DBA）应首先查看 ADDM 输出。ADDM 提供以下优点：

-   默认每小时自动生成性能诊断报告
    
-   基于数十年调优经验的问题诊断
    
-   基于时间的问题影响与建议收益量化
    
-   识别根本原因而非症状
    
-   针对问题根本原因的处理建议
    
-   识别系统的非问题区域
    
-   诊断过程中对系统开销极小
    

调优是一个迭代过程，修复一个问题可能会导致瓶颈转移到系统的另一部分。即使借助 ADDM 分析，也可能需要多个调优周期才能达到可接受的系统性能。ADDM 的益处不仅适用于生产系统；在开发和测试系统上，ADDM 可以提供性能问题的早期预警。

本节包含以下主题：

-   [ADDM 分析](automatic-performance-diagnostics.zh.md)
    
-   [将 ADDM 与 Oracle 真实应用集群一起使用](automatic-performance-diagnostics.zh.md)
    
-   [在多租户环境中使用 ADDM](automatic-performance-diagnostics.zh.md)
    
-   [实时 ADDM 分析](automatic-performance-diagnostics.zh.md)
    
-   [ADDM 分析结果](automatic-performance-diagnostics.zh.md)
    
-   [查看 ADDM 分析结果：示例](automatic-performance-diagnostics.zh.md)
    

> 注意：
> 
> 将 ADDM 功能与可插拔数据库（PDB）一起使用时，数据可见性和权限要求可能有所不同。有关可管理性功能（包括 ADDM 功能）在多租户容器数据库（CDB）中如何工作的信息，请参见 [Oracle Multitenant Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=MULTI-GUID-DF42C0D3-8968-4810-9327-9D176337D356)。

## ADDM 分析

可以针对同一数据库的一对 AWR 快照和一组实例执行 ADDM 分析。这对 AWR 快照定义了分析的时间段，而这组实例定义了分析的目标。

如果您使用的是 Oracle 真实应用集群（Oracle RAC），则 ADDM 有三种分析模式：

-   数据库
    
    在数据库模式下，ADDM 分析数据库的所有实例。
    
-   实例
    
    在实例模式下，ADDM 分析数据库的特定实例。
    
-   部分
    
    在部分模式下，ADDM 分析所有数据库实例中的一部分（子集）。
    

如果您未使用 Oracle RAC，则 ADDM 只能以实例模式运行，因为数据库只有一个实例。

每次获取 AWR 快照时都会执行一次 ADDM 分析，并将结果保存在数据库中。ADDM 分析的时间段由最近两次快照定义（默认最近一小时）。在实例模式下，ADDM 始终分析指定的实例。对于非 Oracle RAC 或单实例环境，在实例模式下执行的分析与数据库范围内的分析相同。如果您使用的是 Oracle RAC，则 ADDM 还会以数据库模式分析整个数据库，如"[将 ADDM 与 Oracle 真实应用集群一起使用](automatic-performance-diagnostics.zh.md)"中所述。

ADDM 完成分析后，您可以使用 Cloud Control、`DBMS_ADDM` 包子程序或 `DBA_ADDM_*` 和 `DBA_ADVISOR_*` 视图查看 ADDM 结果。

ADDM 分析采用自顶向下（top down）的方式进行，首先识别症状，然后逐步细化以找到性能问题的根本原因。分析的目标是降低一个称为 `DB` `time`（数据库时间）的吞吐量指标。`DB` `time` 是数据库性能的基本度量，是数据库处理用户请求所花费的累计时间。它包括所有非空闲用户前台会话的等待时间和 CPU 时间。`DB` `time` 显示在 `V$SESS_TIME_MODEL` 和 `V$SYS_TIME_MODEL` 视图中。

通过降低 `DB` `time`，数据库可以使用相同的资源支持更多的用户请求，从而提高吞吐量。ADDM 报告的问题按其导致的 `DB` `time` 量进行排序。对 `DB` `time` 没有显著贡献的系统区域将被报告为非问题区域。

ADDM 考虑的问题类型包括以下各项：

-   CPU 瓶颈：系统是否因 Oracle Database 或其他应用程序而受 CPU 限制？
    
-   内存结构过小：Oracle Database 内存结构（如系统全局区（SGA）、程序全局区（PGA）和缓冲区缓存（buffer cache））的大小是否足够？
    
-   I/O 容量问题：I/O 子系统是否按预期运行？
    
-   高负载 SQL 语句：是否存在消耗过多系统资源的 SQL 语句？
    
-   高负载 PL/SQL 执行和编译，以及高负载 Java 使用
    
-   Oracle RAC 特定问题：全局缓存热块和热对象有哪些；是否存在互连延迟问题？
    
-   应用程序对 Oracle Database 的欠佳使用：是否存在连接管理不善、过度解析或应用程序级锁争用的问题？
    
-   数据库配置问题：是否存在日志文件大小设置不正确、归档问题、检查点过多或参数设置欠佳的证据？
    
-   并发问题：是否存在缓冲区忙问题？
    
-   各问题区域的热对象和 top SQL
    

> 注意：
> 
> 这并非 ADDM 在分析中考虑的所有问题类型的完整列表。

ADDM 还会记录系统的非问题区域。例如，对系统性能没有显著影响的等待事件类别会在早期阶段被识别并从调优考虑中剔除，从而节省了本会花费在对整体系统性能没有影响的项目上的时间和精力。

> 另请参阅：
> 
> -   有关 `V$SESS_TIME_MODEL` 和 `V$SYS_TIME_MODEL` 视图的信息，请参见 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN30340)
>     
> -   有关时间模型统计信息和 `DB` `time` 的讨论，请参见"[时间模型统计信息](measuring-database-performance.zh.md)"
>     
> -   有关服务器进程的信息，请参见 [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT008)

## 将 ADDM 与 Oracle 真实应用集群一起使用

如果您使用的是 Oracle RAC，则以数据库分析模式运行 ADDM，以分析数据库所有实例的吞吐量性能。在数据库模式下，ADDM 将 DB time 视为所有数据库实例的数据库时间之和。使用数据库分析模式，您可以在单个报告中查看对整个数据库具有重要意义的所有发现，而无需为每个实例分别查看单独的报告。

数据库模式报告包含有关数据库资源（如 I/O 和互连）的发现。如果来自各个实例的发现对整个数据库具有重要意义，该报告还会聚合这些发现。例如，如果单个实例上的 CPU 负载高到足以影响整个数据库，则该发现会出现在数据库模式分析中，并指向导致该问题的特定实例。

> 另请参阅：
> 
> 有关将 ADDM 与 Oracle RAC 一起使用的信息，请参见 [Oracle Real Application Clusters Administration and Deployment Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=RACAD-GUID-42E1B55A-4685-4CED-98CA-1BB576650D1A)

## 在多租户环境中使用 ADDM

从 Oracle Database 12c 开始，ADDM 在多租户容器数据库（CDB）的根容器中默认启用。从 Oracle Database 19c 开始，您还可以在可插拔数据库（PDB）中使用 ADDM。

在 CDB 中，ADDM 的工作方式与在非 CDB 中相同，即在 CDB 根容器或 PDB 上每次获取 AWR 快照时都会执行 ADDM 分析，并且 ADDM 结果存储在获取快照的同一数据库系统中。ADDM 分析的时间段由最近两次快照定义（默认最近一小时）。

ADDM 完成分析后，您可以使用以下任一方法查看 ADDM 结果：

-   使用 Enterprise Manager Cloud Control（Cloud Control）
    
-   使用 `DBA_ADDM_*` 和 `DBA_ADVISOR_*` 视图
    

> 注意：
> 
> -   ADDM 在 CDB 根容器中默认启用。
> -   ADDM 默认不在 PDB 中工作，因为 PDB 中默认禁用自动 AWR 快照。要在 PDB 中使用 ADDM，必须在 PDB 中启用自动 AWR 快照。
> -   当前容器为 CDB 根容器的用户可以查看整个 CDB 的 ADDM 结果。ADDM 结果可以包含有关多个 PDB 的信息。如果 PDB 已拔出（unplugged），则不包括与该 PDB 相关的 ADDM 结果。当当前容器为 PDB 时，无法查看存储在 CDB 根容器上的 ADDM 结果。
> -   PDB 上的 ADDM 结果仅提供特定于 PDB 的发现和建议。当前容器为 PDB 的用户只能查看当前 PDB 的 ADDM 结果。ADDM 结果不包括适用于整个 CDB 的发现，例如与缓冲区缓存大小相关的 I/O 问题。
> -   在 PDB 上启用 AWR 快照不会更改 CDB 根容器上的 ADDM 报告。
> -   无法从 CDB 根容器访问 PDB 上的 AWR 数据。

PDB 级 ADDM 限制

与非 CDB 不同，ADDM 不在 PDB 中报告以下问题，因为这些问题适用于整个 CDB，而不适用于单个 PDB：

-   由以下原因导致的 I/O 问题：
    
    -   缓冲区缓存过小
    -   流池（streams pool）过小
    -   过多临时写入
    -   过多检查点写入
    -   过多的撤销（undo）写入
    -   过多 PQ 检查点写入
    -   过多 TRUNCATE 写入
    -   过多表空间 DDL 检查点
    -   I/O 容量限制
-   由以下原因导致的 SQL 硬解析问题：
    
    -   游标老化
    -   内存不足导致解析失败
-   SGA 大小设置问题
    

ADDM 也不会在 PDB 中报告以下问题，因为这些问题无法在 PDB 级别解决：

-   与集群消息传递相关的问题，如网络延迟、拥塞、争用和丢失的块
    
-   因归档和检查点未完成而导致的日志文件切换等待
    
-   空闲缓冲区等待过多
    
-   日志缓冲区等待争用
    
-   由 CPU 瓶颈导致的等待
    
-   操作系统 VM 分页
    
-   会话槽位等待事件
    
-   CPU 时间片等待事件
    
-   与恢复管理器（RMAN）相关的等待事件，如 PQ 排队等待事件、PGA 限制等待事件和 I/O 队列等待事件
    

> 另请参阅：
> 
> -   有关如何在 PDB 中启用 ADDM 的信息，请参见"[在可插拔数据库中启用 ADDM](automatic-performance-diagnostics.zh.md)"
>     
> -   有关 ADDM 视图 `DBA_ADDM_*` 和 `DBA_ADVISOR_*` 的更多信息，请参见"[ADDM 视图](automatic-performance-diagnostics.zh.md)"
>     
> -   有关如何使用 `DBMS_ADDM` 包子程序在 Oracle 数据库中运行 ADDM 的信息，请参见"[使用 ADDM 诊断数据库性能问题](automatic-performance-diagnostics.zh.md)"
>     
> -   有关如何使用 Cloud Control 在 Oracle 数据库中运行 ADDM 的信息，请参见 [Oracle Database 2 Day + Performance Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT020)

### 在可插拔数据库中启用 ADDM

ADDM 默认不在可插拔数据库（PDB）中工作，因为 PDB 中默认禁用自动 AWR 快照。要在 PDB 中使用 ADDM，必须在 PDB 中启用自动 AWR 快照，方法是将 `AWR_PDB_AUTOFLUSH_ENABLED` 初始化参数设置为 `TRUE`，并将 AWR 快照间隔设置为大于 0。

要在 PDB 中启用 ADDM：

1.  使用以下命令在 PDB 中将 `AWR_PDB_AUTOFLUSH_ENABLED` 初始化参数设置为 `TRUE`：
    
    ```
    SQL> ALTER SYSTEM SET AWR_PDB_AUTOFLUSH_ENABLED=TRUE;
    ```
    
2.  使用如下示例所示的命令在 PDB 中将 AWR 快照间隔设置为大于 0：
    
    ```
    SQL> EXEC dbms_workload_repository.modify_snapshot_settings(interval=>60);
    ```
    

> 另请参阅：
> 
> -   有关 `AWR_PDB_AUTOFLUSH_ENABLED` 初始化参数的更多信息，请参见 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-08FA21BC-8FB1-4C51-BEEA-139C734D17A7)
>     
> -   有关 `DBMS_WORKLOAD_REPOSITORY.MODIFY_SNAPSHOT_SETTINGS` 过程的更多信息，请参见 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS-GUID-E2B46878-1BDB-4789-8A21-016A625530F1)

## 实时 ADDM 分析

实时 ADDM（Real-Time ADDM）在 Oracle Enterprise Manager Cloud Control（Cloud Control）12c 中引入，可帮助您分析和解决无响应或挂起的数据库中的问题，而传统上这些问题需要您重新启动数据库。实时 ADDM 通过一组预定义的条件来分析数据库的当前性能。分析问题后，实时 ADDM 可帮助您解决已识别的问题（如死锁、挂起、共享池争用和其他异常情况），而无需重新启动数据库。

本节介绍实时 ADDM，并包含以下主题：

-   [实时 ADDM 连接模式](automatic-performance-diagnostics.zh.md)
    
-   [实时 ADDM 触发器](automatic-performance-diagnostics.zh.md)
    
-   [实时 ADDM 触发器控制](automatic-performance-diagnostics.zh.md)
    

> 另请参阅：
> 
> 有关将实时 ADDM 与 Cloud Control 一起使用的信息，请参见 [Oracle Database 2 Day + Performance Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT523)

### 实时 ADDM 连接模式

根据数据库状态的不同，实时 ADDM 在使用 Cloud Control 连接数据库时使用两种不同类型的连接模式：

-   正常连接
    
    在此模式下，实时 ADDM 对数据库执行正常的 JDBC 连接。此模式旨在当存在某种连接可用性时对数据库执行全面的性能分析。
    
-   诊断连接
    
    在此模式下，实时 ADDM 对数据库执行无闩锁（latch-less）连接。此模式适用于无法进行正常 JDBC 连接的极端挂起情况。
    

### 实时 ADDM 触发器

从 Oracle Database 12c 开始，实时 ADDM 会主动检测瞬态数据库性能问题。为此，实时 ADDM 每 3 秒自动运行一次，并使用内存中的数据来诊断数据库中的任何性能尖峰。

当检测到性能问题时，实时 ADDM 会自动触发分析，如下列步骤所述：

1.  每 3 秒，可管理性监视器进程（MMON）执行一个操作以获取性能统计信息，而不获取锁或闩锁。
    
2.  MMON 进程检查这些统计信息，如果检测到[表 7-1](automatic-performance-diagnostics.zh.md)中列出的任何问题，则触发实时 ADDM 分析。
    
3.  MMON 从属进程创建报告并将其存储在 AWR 中。
    
    要查看报告的元数据，请使用 `DBA_HIST_REPORTS` 视图。
    

[表 7-1](automatic-performance-diagnostics.zh.md)列出了触发实时 ADDM 分析的问题和条件。

表 7-1 触发实时 ADDM 分析的问题和条件

| 问题         | 条件                                                              |
| ------------ | ----------------------------------------------------------------- |
| 高负载       | 平均活动会话数大于 CPU 内核数的 3 倍                              |
| I/O 受限     | 基于单块读取性能对活动会话产生的 I/O 影响                         |
| CPU 受限     | 活动会话数大于总负载的 10%，且 CPU 利用率大于 50%                 |
| 内存过度分配 | 内存分配超过物理内存的 95%                                        |
| 互连受限     | 基于单块互连传输时间                                              |
| 会话数限制   | 会话数限制接近 100%                                               |
| 进程数限制   | 进程数限制接近 100%                                               |
| 挂起会话     | 挂起会话数大于总会话数的 10%                                      |
| 检测到死锁   | 检测到任何死锁                                                    |

> 另请参阅：
> 
> 有关 `DBA_HIST_REPORTS` 视图的信息，请参见 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN23881)

### 实时 ADDM 触发器控制

为确保自动触发器不会消耗过多系统资源并使系统不堪重负，实时 ADDM 采用以下控制措施：

-   报告之间的时间间隔
    
    如果自动触发器在过去 5 分钟内创建了实时 ADDM 报告，则不再生成新报告。
    
-   Oracle RAC 控制
    
    自动触发器局限于数据库实例。对于 Oracle RAC，在给定时间内只有一个数据库实例可以创建实时 ADDM 报告，因为在实际生成报告之前需要获取一个锁并由 MMON 从属进程执行查询。
    
-   重复触发
    
    对于任何问题的自动触发，其影响必须比过去 45 分钟内具有相同触发问题的先前报告高出 100% 或以上。例如，如果某个报告因活动会话而触发，影响为 8 个会话，则要在接下来的 45 分钟内再次触发另一个报告，至少需要有 16 个活动会话。在这种情况下，所报告的数据库问题正在随时间推移变得更加严重。另一方面，如果每隔 45 分钟生成一次相同的报告，则数据库正在经历一个影响持续一致的问题。
    
-   新识别的问题
    
    如果检测到新问题（在过去 45 分钟内未检测到的问题），则会生成新报告。例如，如果某个报告因 8 个活动会话而触发，并且检测到新的死锁问题，则无论新的活动会话负载如何，都会生成新报告。
    

## ADDM 分析结果

除了问题诊断之外，ADDM 还会建议可能的解决方案。ADDM 分析结果以一组发现（findings）的形式表示。有关 ADDM 分析结果的示例，请参见[示例 7-1](automatic-performance-diagnostics.zh.md)。每个 ADDM 发现都可以属于以下类型之一：

-   问题发现描述数据库性能问题的根本原因。
    
-   症状发现包含通常会导致一个或多个问题发现的信息。
    
-   信息发现用于报告与理解数据库性能相关但不构成性能问题的信息（如数据库的非问题区域和自动数据库维护活动）。
    
-   警告发现包含有关可能影响 ADDM 分析完整性或准确性的问题的信息（如 AWR 中缺失的数据）。
    

每个问题发现都通过影响（impact）进行量化，该影响是对由该发现的性能问题所导致的 `DB` `time` 部分的估计。问题发现可以关联一系列用于降低性能问题影响的建议。建议的类型包括：

-   硬件更改：添加 CPU 或更改 I/O 子系统配置
    
-   数据库配置：更改初始化参数设置
    
-   模式（schema）更改：对表或索引进行哈希分区，或使用自动段空间管理（ASSM）
    
-   应用程序更改：对序列使用缓存（cache）选项或使用绑定变量
    
-   使用其他顾问：对高负载 SQL 运行 SQL 调优顾问（SQL Tuning Advisor），或对热对象运行段顾问（Segment Advisor）
    

建议列表可以包含解决同一问题的各种替代方案；您不必应用所有建议来解决特定问题。每条建议都有一个收益（benefit），该收益是对实施建议后可以节省的 `DB` `time` 部分的估计。建议由操作（action）和理由（rationale）组成。您必须应用建议中的所有操作才能获得估计的收益。理由用于解释为什么推荐这组操作，并提供实施所建议的建议所需的附加信息。

## 查看 ADDM 分析结果：示例

请考虑 [示例 7-1](automatic-performance-diagnostics.zh.md) 中 ADDM 报告的一个部分。

示例 7-1 ADDM 报告示例

```
FINDING 1: 31% impact (7798 seconds) 
------------------------------------ 
SQL statements were not shared due to the usage of literals. This resulted in 
additional hard parses which were consuming significant database time.

RECOMMENDATION 1: Application Analysis, 31% benefit (7798 seconds)
  ACTION: Investigate application logic for possible use of bind variables
    instead of literals. Alternatively, you may set the parameter 
    "cursor_sharing" to "force".
  RATIONALE: SQL statements with PLAN_HASH_VALUE 3106087033 were found to be
    using literals. Look in V$SQL for examples of such SQL statements.
```

在 [示例 7-1](automatic-performance-diagnostics.zh.md) 中，该发现指向一个特定的根因，即在 SQL 语句中使用字面量（literal），据估计在分析期间其影响约占全部 `DB` `time` 的 31%。

该发现关联一条建议，由一项操作（action）和一条理由（rationale）组成。操作针对发现的问题给出了解决方案，据估计在分析期间可获得最高达 `DB` `time` 的 31% 的最大收益。请注意，收益按占全部 `DB` `time` 的比例给出，而不是按占该发现影响的百分比给出。理由提供了关于跟踪可能使用了字面量并导致此性能问题的潜在 SQL 语句的附加信息。DBA 可以使用指定的可能有问题的 SQL 语句的计划哈希值（plan hash value），快速检查若干示例语句。

当某个特定问题有多个成因时，ADDM 可能会报告多个问题发现和症状发现。在这种情况下，这些多个发现的影响可能包含相同的 `DB` `time` 部分。由于各发现的性能问题可能重叠，所有发现的影响之和可能超过 `DB` `time` 的 100%。例如，如果系统执行大量读取，则 ADDM 可能会将因 I/O 活动而占用 50% `DB` `time` 的某个 SQL 语句报告为一个发现，而将占 `DB` `time` 的 75% 的容量不足的缓冲区缓存（buffer cache）报告为另一个发现。

当一个问题发现关联多条建议时，这些建议可能包含解决问题的备选方案。在这种情况下，各建议的收益之和可能高于该发现的影响。

在适当情况下，一项 ADDM 操作可能提供多个解决方案供您选择。在本示例中，最有效的解决方案是使用绑定变量（bind variable）。但是，修改应用程序通常比较困难。更改 `CURSOR_SHARING` 初始化参数的值实现起来要容易得多，而且可以带来显著的改进。

# 设置 ADDM

自动数据库诊断监视（automatic database diagnostic monitoring）在默认情况下处于启用状态，并由 `CONTROL_MANAGEMENT_PACK_ACCESS` 和 `STATISTICS_LEVEL` 初始化参数控制。

应将 `CONTROL_MANAGEMENT_PACK_ACCESS` 参数设置为 `DIAGNOSTIC` 或 `DIAGNOSTIC+TUNING`，以启用自动数据库诊断监视。默认设置为 `DIAGNOSTIC+TUNING`。将 `CONTROL_MANAGEMENT_PACK_ACCESS` 设置为 `NONE` 将禁用 ADDM。

应将 `STATISTICS_LEVEL` 参数设置为 `TYPICAL` 或 `ALL`，以启用自动数据库诊断监视。默认设置为 `TYPICAL`。将 `STATISTICS_LEVEL` 设置为 `BASIC` 会禁用许多 Oracle Database 功能（包括 ADDM），因此强烈不建议这样做。

> 另请参阅：
> 
> 有关 [`CONTROL_MANAGEMENT_PACK_ACCESS`](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-A5CA11BA-AE1F-4A2E-9C59-A98BA1F4E5C2) 和 [`STATISTICS_LEVEL`](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-16B23F95-8644-407A-A6C8-E85CADFA61FF) 初始化参数的信息，请参见 Oracle Database Reference

ADDM 对 I/O 性能的分析部分地依赖于一个参数 `DBIO_EXPECTED`，该参数描述了 I/O 子系统的预期性能。`DBIO_EXPECTED` 的值是以微秒为单位的读取单个数据库块所需的平均时间。Oracle Database 使用默认值 10 毫秒，该值对大多数现代硬盘驱动器都是合适的。如果您的硬件差异很大——例如非常旧的硬件或速度非常快的 RAM 磁盘——则应考虑使用不同的值。

要确定 DBIO\_EXPECTED 参数的正确设置：

1.  测量您的硬件读取单个数据库块的平均读取时间。
    
    请注意，此测量针对的是随机 I/O，如果您使用标准硬盘驱动器，则其中包含寻道时间。硬盘驱动器的典型值在 5000 到 20000 微秒之间。
    
2.  为所有后续 ADDM 执行设置一次该值。
    
    例如，如果测量值为 8000 微秒，您应以 SYS 用户身份执行以下命令：
    
    ```
    EXECUTE DBMS_ADVISOR.SET_DEFAULT_TASK_PARAMETER(
                         'ADDM', 'DBIO_EXPECTED', 8000);
    ```
    

# 使用 ADDM 诊断数据库性能问题

要诊断数据库性能问题，首先应查看每次拍摄 AWR 快照时自动创建的 ADDM 分析结果。如果需要进行不同的分析（例如更长的分析时段、使用不同的 `DBIO_EXPECTED` 设置或更改分析模式），您可以按照本节所述手动运行 ADDM。

ADDM 可以分析（同一数据库上的）任意两个 AWR 快照，只要这两个快照仍存储在 AWR 中（尚未被清除）。ADDM 只能分析在开始快照之前启动并一直运行到结束快照的实例。此外，ADDM 不会分析在生成 AWR 快照时遇到重大错误的实例。在这种情况下，ADDM 将分析未遇到这些问题的最大实例子集。

诊断监视的主要界面是 Cloud Control。只要有可能，请按照 [Oracle Database 2 Day + Performance Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT020) 中的说明使用 Cloud Control 运行 ADDM。如果无法使用 Cloud Control，则使用 `DBMS_ADDM` 包运行 ADDM。要运行 `DBMS_ADDM` API，必须向用户授予 `ADVISOR` 权限。

本节包含以下主题：

-   [在数据库模式下运行 ADDM](automatic-performance-diagnostics.zh.md)
    
-   [在实例模式下运行 ADDM](automatic-performance-diagnostics.zh.md)
    
-   [在部分模式下运行 ADDM](automatic-performance-diagnostics.zh.md)
    
-   [显示 ADDM 报告](automatic-performance-diagnostics.zh.md)
    

> 另请参阅：
> 
> 有关 `DBMS_ADDM` 包的信息，请参见 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS232)

## 在数据库模式下运行 ADDM

对于 Oracle RAC（真实应用集群）配置，您可以在数据库模式下运行 ADDM，以分析数据库的所有实例。对于单实例配置，您仍然可以在数据库模式下运行 ADDM；此时 ADDM 的行为与在实例模式下运行时相同。

要在数据库模式下运行 ADDM，请使用 `DBMS_ADDM`.`ANALYZE_DB` 过程：

```
BEGIN
DBMS_ADDM.ANALYZE_DB (
   task_name           IN OUT VARCHAR2,
   begin_snapshot      IN     NUMBER,
   end_snapshot        IN     NUMBER,
   db_id               IN     NUMBER := NULL);
END;
/
```

`task_name` 参数指定将要创建的分析任务的名称。`begin_snapshot` 参数指定分析时段内开始快照的快照编号。`end_snapshot` 参数指定分析时段内结束快照的快照编号。`db_id` 参数指定将要分析的数据库的数据库标识符。如果未指定，此参数默认为您当前所连接数据库的数据库标识符。

以下示例以数据库分析模式创建一个 ADDM 任务，并执行该任务以诊断快照 137 和 145 所定义时间段内整个数据库的性能：

```
VAR tname VARCHAR2(30);
BEGIN
  :tname := 'ADDM for 7PM to 9PM';
  DBMS_ADDM.ANALYZE_DB(:tname, 137, 145);
END;
/
```

## 在实例模式下运行 ADDM

要分析数据库的特定实例，您可以在实例模式下运行 ADDM。要在实例模式下运行 ADDM，请使用 `DBMS_ADDM`.`ANALYZE_INST` 过程：

```
BEGIN
DBMS_ADDM.ANALYZE_INST (
   task_name           IN OUT VARCHAR2,
   begin_snapshot      IN     NUMBER,
   end_snapshot        IN     NUMBER,
   instance_number     IN     NUMBER := NULL,
   db_id               IN     NUMBER := NULL);
END;
/
```

`task_name` 参数指定将要创建的分析任务的名称。`begin_snapshot` 参数指定分析时段内开始快照的快照编号。`end_snapshot` 参数指定分析时段内结束快照的快照编号。`instance_number` 参数指定将要分析的实例的实例编号。如果未指定，此参数默认为您当前所连接实例的实例编号。`db_id` 参数指定将要分析的数据库的数据库标识符。如果未指定，此参数默认为您当前所连接数据库的数据库标识符。

以下示例以实例分析模式创建一个 ADDM 任务，并执行该任务以诊断快照 137 和 145 所定义时间段内实例编号 1 的性能：

```
VAR tname VARCHAR2(30);
BEGIN
  :tname := 'my ADDM for 7PM to 9PM';
  DBMS_ADDM.ANALYZE_INST(:tname, 137, 145, 1);
END;
/
```

## 在部分模式下运行 ADDM

要分析所有数据库实例中的一部分，您可以在部分模式下运行 ADDM。要在部分模式下运行 ADDM，请使用 `DBMS_ADDM`.`ANALYZE_PARTIAL` 过程：

```
BEGIN
DBMS_ADDM.ANALYZE_PARTIAL (
   task_name           IN OUT VARCHAR2,
   instance_numbers    IN     VARCHAR2,
   begin_snapshot      IN     NUMBER,
   end_snapshot        IN     NUMBER,
   db_id               IN     NUMBER := NULL);
END;
/
```

`task_name` 参数指定将要创建的分析任务的名称。`instance_numbers` 参数指定将要分析的实例编号的逗号分隔列表。`begin_snapshot` 参数指定分析时段内开始快照的快照编号。`end_snapshot` 参数指定分析时段内结束快照的快照编号。`db_id` 参数指定将要分析的数据库的数据库标识符。如果未指定，此参数默认为您当前所连接数据库的数据库标识符。

以下示例以部分分析模式创建一个 ADDM 任务，并执行该任务以诊断快照 137 和 145 所定义时间段内实例编号 1、2 和 4 的性能：

```
VAR tname VARCHAR2(30);
BEGIN
  :tname := 'my ADDM for 7PM to 9PM';
  DBMS_ADDM.ANALYZE_PARTIAL(:tname, '1,2,4', 137, 145);
END;
/
```

## 显示 ADDM 报告

要显示已执行 ADDM 任务的文本报告，请使用 `DBMS_ADDM`.`GET_REPORT` 函数：

```
DBMS_ADDM.GET_REPORT (
   task_name           IN VARCHAR2
  RETURN CLOB);
```

以下示例使用 `tname` 变量显示由其任务名称指定的 ADDM 任务的文本报告：

```
SET LONG 1000000 PAGESIZE 0;
SELECT DBMS_ADDM.GET_REPORT(:tname) FROM DUAL;
```

请注意，报告的返回类型为 `CLOB`，其格式被设置为适合 80 的行宽。有关查看 ADDM 报告中 ADDM 分析结果的信息，请参见“[ADDM 分析结果](automatic-performance-diagnostics.zh.md)”。

# ADDM 视图

通常，您应使用 Cloud Control 或 `DBMS_ADDM` 包子程序查看 ADDM 分析。

但是，您也可以使用 `DBA_ADDM_*` 和 `DBA_ADVISOR_*` 视图获取 ADDM 信息。这组视图包括：

-   `DBA_ADVISOR_FINDINGS`
    
    此视图显示所有顾问发现的所有发现。每个发现都带有相关的发现 ID、名称和类型。对于具有多次执行的任务，还会列出与每个发现关联的每次任务执行的名称。
    
-   `DBA_ADDM_FINDINGS`
    
    此视图包含相关的 `DBA_ADVISOR_FINDINGS` 视图中显示的发现的子集。此视图仅显示所有顾问发现的 ADDM 发现。每个 ADDM 发现都带有相关的发现 ID、名称和类型。
    
-   `DBA_ADVISOR_FINDING_NAMES`
    
    此视图列出在顾问框架中注册的所有发现名称。
    
-   `DBA_ADVISOR_RECOMMENDATIONS`
    
    此视图显示已完成的诊断任务的结果，其中包含针对每次执行中识别出的问题的建议。应按照 `RANK` 列的顺序查看建议，因为该列传达了建议所对应问题的严重程度。`BENEFIT` 列显示执行建议后您可以预期的系统收益。对于具有多次执行的任务，还会列出与每个顾问任务关联的每次任务执行的名称。
    
-   `DBA_ADVISOR_TASKS`
    
    此视图提供有关现有任务的基本信息，例如任务 ID、任务名称以及任务的创建时间。对于具有多次执行的任务，还会列出与每个顾问任务关联的最后一次或当前执行的名称和类型。
    

> 另请参阅：
> 
> -   有关 `DBA_ADDM_*` 和 `DBA_ADVISOR_*` 视图的更多信息，请参见 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN002)
>     
> -   “[显示 ADDM 报告](automatic-performance-diagnostics.zh.md)”
