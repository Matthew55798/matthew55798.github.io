# 1 SQL 调优简介

SQL 调优是指诊断并修复未能达到性能标准的 SQL 语句。

## 关于 SQL 调优

SQL 调优是改进 SQL 语句性能以满足具体、可衡量且可实现目标的迭代过程。

SQL 调优意味着修复已部署应用程序中的问题。相比之下，应用程序设计在部署应用程序之前就设定了安全性和性能目标。

> 另请参阅：
> 
> -   [SQL 性能方法论](sql-performance-methodology.zh.md)
>     
> -   "[应用程序设计指南](sql-performance-methodology.zh.md)"以了解如何针对 SQL 性能进行设计

## SQL 调优的目的

当 SQL 语句未按预定且可衡量的标准执行时，该语句就会成为问题。

确定问题之后，典型的调优会话具有以下目标之一：

-   缩短[用户响应时间（user response time）](glossary.zh.md)，即缩短用户发出语句与收到响应之间的时间
    
-   提高[吞吐量（throughput）](glossary.zh.md)，即使用处理语句访问的所有行所需的最少资源
    

对于响应时间问题，请考虑以下情形：在线图书销售应用程序在客户更新购物车后挂起三分钟。与之形成对比的是，数据仓库中一个耗时三分钟的[并行查询（parallel query）](glossary.zh.md)占用了数据库主机的全部 CPU，导致其他查询无法运行。在这两种情形中，用户响应时间都是三分钟，但问题的原因不同，调优目标也不同。

## SQL 调优的先决条件

SQL 性能调优需要具备数据库知识基础。

如果您正在进行 SQL 性能调优，则本手册假定您具备下表中所示的知识和技能。

表 1-1 必备知识

| 必备知识 | 说明 | 进一步了解 |
| --- | --- | --- |
| 数据库体系结构 | 数据库体系结构并非仅属于管理员领域。作为开发人员，您希望在最短时间内针对 Oracle 数据库开发应用程序，这需要充分利用数据库体系结构和功能。例如，如果不了解 Oracle Database 的并发控制机制和多版本读一致性（multiversioning read consistency），应用程序可能会破坏数据的完整性、运行缓慢并降低可扩展性。 | [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT015) 介绍了 Oracle Database 的基本关系数据结构、事务管理、存储结构和实例体系结构。 |
| SQL 和 PL/SQL | 由于存在基于 GUI 的工具，即使不懂 SQL，也可以创建应用程序和管理数据库。但是，如果不懂 SQL，就无法调优应用程序或数据库。 | [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT015) 包含 Oracle SQL 和 PL/SQL 的简介。您还必须熟练掌握 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF001)、[Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=LNPLS001) 和 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS001)。 |
| SQL 调优工具 | 数据库生成性能统计信息，并提供解释这些统计信息的 SQL 调优工具。 | [Oracle Database 2 Day + Performance Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-30B13942-F6D7-4958-8D07-762EBD0C61F2) 介绍了主要的 SQL 调优工具。 |

## SQL 调优的任务与工具

确定调优会话的目标之后（例如，将用户响应时间从三分钟缩短到不到一秒），问题就变成了如何实现这一目标。

### SQL 调优任务

调优会话的具体内容取决于许多因素，包括您是主动调优还是被动调优。

在主动式 SQL 调优中，您定期使用 SQL 调优顾问（SQL Tuning Advisor）来确定是否可以让 SQL 语句发挥更好的性能。在被动式 SQL 调优中，您要修复用户遇到的与 SQL 相关的问题。

无论您是主动调优还是被动调优，典型的 SQL 调优会话都涉及以下全部或大部分任务：

1.  识别高负载 SQL 语句
    
    查看过去的执行历史，找出占用应用程序工作负载和系统资源较大份额的语句。
    
2.  收集与性能相关的数据
    
    [优化器统计信息（optimizer statistics）](glossary.zh.md)对 SQL 调优至关重要。如果这些统计信息不存在或不再准确，则优化器（optimizer）无法生成最佳计划。与 SQL 性能相关的其他数据包括语句访问的表和视图的结构，以及可用于该语句的任何索引的定义。
    
3.  确定问题的原因
    
    通常，SQL 性能问题的原因包括：
    
    -   设计效率低下的 SQL 语句
        
        如果编写的 SQL 语句执行了不必要的工作，那么优化器在改进其性能方面就无能为力。设计低效的示例包括：
        
        -   忽略添加[连接条件（join condition）](glossary.zh.md)，从而导致[笛卡尔连接（Cartesian join）](glossary.zh.md)
            
        -   使用提示（hint）指定大表作为连接中的[驱动表（driving table）](glossary.zh.md)
            
        -   指定 `UNION` 而不是 `UNION ALL`
            
        -   使[子查询（subquery）](glossary.zh.md)针对外部查询中的每一行执行
            
    -   次优执行计划
        
        [查询优化器（query optimizer）](glossary.zh.md)（也称为[优化器](glossary.zh.md)）是确定哪种[执行计划（execution plan）](glossary.zh.md)最有效的内部软件。有时优化器会选择[访问路径（access path）](glossary.zh.md)次优的计划，访问路径是数据库从数据库中检索数据的方式。例如，对于[选择率（selectivity）](glossary.zh.md)较低的查询谓词，其计划可能会对大表使用[全表扫描（full table scan）](glossary.zh.md)而不是索引。
        
        您可以将性能最佳的 SQL 语句的执行计划与该语句性能欠佳时的计划进行比较。这种比较连同数据量变化等信息，可以帮助确定性能下降的原因。
        
    -   缺少 SQL 访问结构
        
        缺少 SQL 访问结构（如索引和物化视图（materialized view））是 SQL 性能欠佳的典型原因。最佳的访问结构集可以将 SQL 性能提高几个数量级。
        
    -   过时的优化器统计信息
        
        当统计信息维护操作（无论是自动还是手动）无法跟上 DML 引起的表数据变化时，由 `DBMS_STATS` 收集的统计信息可能会变得过时。由于表的过时统计信息不能准确反映表数据，优化器可能会基于错误信息做出决策并生成次优执行计划。
        
    -   硬件问题
        
        性能欠佳可能与内存、I/O（输入/输出）和 CPU 问题有关。
        
4.  界定问题的范围
    
    解决方案的范围必须与问题的范围相匹配。请考虑数据库级别的问题和语句级别的问题。例如，共享池（shared pool）太小，导致游标很快老化退出，进而导致大量硬解析（hard parse）。使用初始化参数增大共享池大小可以从数据库级别解决问题，并改善所有会话的性能。但是，如果单个 SQL 语句没有使用有用的索引，那么更改整个数据库的优化器初始化参数可能会损害整体性能。如果单个 SQL 语句存在问题，那么范围恰当的解决方案只需针对该语句解决此问题。
    
5.  对性能欠佳的 SQL 语句实施纠正措施
    
    这些措施因情况而异。例如，您可以将 SQL 语句重写得更高效，通过重写语句以使用绑定变量（bind variable）来避免不必要的硬解析。您还可以使用等值连接（equijoin），从 `WHERE` 子句中删除函数，并将复杂的 SQL 语句拆分为多个简单语句。
    
    在某些情况下，改进 SQL 性能不是通过重写语句，而是通过重组模式对象。例如，您可以为新的[访问路径](glossary.zh.md)建立索引，或重新排序列连接索引中的列。您还可以对表进行分区，引入派生值，甚至更改数据库设计。
    
6.  防止 SQL 性能回退
    
    为确保 SQL 性能达到最佳，请验证执行计划是否持续提供最佳性能，并在出现更好的计划时选择它们。您可以使用优化器统计信息、SQL 配置文件（SQL profile）和 SQL 计划基线（SQL plan baseline）来实现这些目标。
    

> 另请参阅：
> 
> -   "[共享池检查](sql-processing.zh.md)"
>     
> -   [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT-GUID-1CB2BA23-4386-46DA-9146-5FE0E4599AC6) 以了解有关共享池的更多信息

### SQL 调优工具

SQL 调优工具分为自动化工具和手动工具。

在此上下文中，如果数据库本身能够提供诊断、建议或纠正措施，则该工具就是自动化工具。手动工具则需要您执行所有这些操作。

所有调优工具都依赖于数据库实例（instance）收集的动态性能视图、统计信息和指标等基本工具。数据库本身包含调优 SQL 语句所需的数据和元数据。

#### 自动化 SQL 调优工具

Oracle Database 提供了多个与 SQL 调优相关的顾问。

此外，[SQL 计划管理（SPM）](glossary.zh.md)是一种可以防止性能回退并帮助您改进 SQL 性能的机制。

所有自动化 SQL 调优工具都可以使用 SQL 调优集作为输入。[SQL 调优集（STS）](glossary.zh.md)是一种数据库对象，包含一个或多个 SQL 语句及其执行统计信息和执行上下文。

> 另请参阅：
> 
> -   "[关于 SQL 调优集](managing-sql-tuning-sets.zh.md)"
>     
> -   [Oracle Database 2 Day + Performance Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TDPPT-GUID-13081B28-AB2A-485F-B836-74DAA9961BAA) 以了解有关管理 SQL 调优集的更多信息

##### 自动数据库诊断监视器（ADDM）

ADDM 是内置于 Oracle Database 的自诊断软件。

ADDM 可以自动定位性能问题的根本原因，提供纠正建议，并量化预期收益。ADDM 还会识别无需采取任何措施的领域。

ADDM 和其他顾问使用[自动工作负载仓库（AWR）](glossary.zh.md)，该基础设施为数据库组件提供服务，用于收集、维护和使用统计信息。ADDM 检查并分析 AWR 中的统计信息，以确定可能存在的性能问题，包括高负载 SQL。

例如，您可以配置 ADDM 在夜间运行。早晨，您可以查看最新的 ADDM 报告，了解可能导致问题的原因以及是否有推荐的修复方法。报告可能会显示某个特定的 `SELECT` 语句消耗了大量 CPU，并建议您运行 SQL 调优顾问。

> 另请参阅：
> 
> -   [Oracle Database 2 Day + Performance Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TDPPT020)
>     
> -   [Oracle Database Performance Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-F1FBA929-4FCF-4872-AEE6-2DF716B5BD43)

##### SQL 调优顾问

SQL 调优顾问是一种内部诊断软件，可识别有问题的 SQL 语句并建议如何改进语句性能。

当 SQL 调优顾问作为自动维护任务在数据库维护窗口期间运行时，它被称为[自动 SQL 调优顾问（Automatic SQL Tuning Advisor）](glossary.zh.md)。

SQL 调优顾问以一个或多个 SQL 语句作为输入，并调用[自动调优优化器（Automatic Tuning Optimizer）](glossary.zh.md)对这些语句执行 SQL 调优。该顾问执行以下类型的分析：

-   检查缺失或过时的统计信息
    
-   构建 SQL 配置文件
    
    [SQL 配置文件](glossary.zh.md)是与特定 SQL 语句相关的一组辅助信息。SQL 配置文件包含在自动 SQL 调优期间发现的次优优化器估算的修正。此信息可以改进优化器对[基数（cardinality）](glossary.zh.md)（即执行计划中某个操作预计返回或实际返回的行数）和选择率的估算。这些改进的估算会引导优化器选择更好的计划。
    
-   探索不同的访问路径是否可以显著改进性能
    
-   识别容易导致次优计划的 SQL 语句
    

输出采用建议或推荐的形式，并附有每项推荐的理由及其预期收益。推荐涉及对象统计信息的收集、新索引的创建、SQL 语句的重构或 SQL 配置文件的创建。您可以选择接受这些推荐以完成 SQL 语句的调优。

> 另请参阅：
> 
> -   "[使用 SQL 调优顾问分析 SQL](sql-tuning-advisor.zh.md)"
>     
> -   [Oracle Database 2 Day + Performance Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TDPPT020)

##### SQL 访问顾问（SQL Access Advisor）

**SQL 访问顾问**是内部诊断软件，它建议应创建、删除或保留哪些物化视图、索引和物化视图日志。

SQL 访问顾问以实际工作负载作为输入，也可以从模式中推导出假设的工作负载。SQL 访问顾问会权衡空间使用与查询性能，并推荐新建和现有物化视图与索引的最具成本效益的配置。该顾问还会就分区（partitioning）提出建议。

> 另请参阅：
> 
> -   "[关于 SQL 访问顾问](sql-access-advisor.zh.md)"
>     
> -   [Oracle Database 2 Day + Performance Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TDPPT170)
>     
> -   [Oracle Database Administrator's Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-E4149397-FF37-4367-A12F-675433715904) 以了解有关自动索引的更多信息
>     
> -   [Oracle Database Licensing Information User Manual](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DBLIC-GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87) 以了解不同版本和服务是否支持自动索引的详细信息

##### 自动索引（Automatic Indexing）

Oracle Database 可以持续监视应用程序工作负载，自动创建和管理索引。

> 注：
> 
> 有关不同版本和服务支持哪些功能的详细信息，请参阅 [Oracle Database Licensing Information User Manual](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DBLIC-GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87)。

手动创建索引需要深入了解数据模型、应用程序和数据分布。DBA 通常在选择创建哪些索引后，就再也不会修改这些选择。结果，改进的机会被错过，不必要的索引可能成为性能负担。自动索引管理解决了这一问题。

##### 自动索引的工作原理

自动索引进程每 15 分钟在后台运行一次，并执行以下操作：

1.  根据表列在 SQL 语句中的使用情况识别自动索引候选。确保表统计信息是最新的。没有统计信息的表不考虑用于自动索引。统计信息过时的表也不考虑用于自动索引。
    
2.  索引候选最初以不可见（invisible）且不可用的状态创建。它们对应用程序工作负载不可见。应用程序工作负载中的 SQL 语句无法使用不可见的自动索引。
    
    自动索引可以是单列或多列。它们适用于以下情况：
    
    -   表列（包括虚拟列）
    -   分区表和非分区表
    -   选定的表达式（例如，JSON 表达式）
3.  使用工作负载 SQL 语句的样本针对候选索引进行测试。在此验证阶段，将构建部分或全部候选索引并使其有效，以便可以衡量对 SQL 语句的性能影响。在验证步骤期间，所有候选索引保持不可见。
    
    如果使用候选索引未能改进 SQL 语句的性能，则它们保持不可见。
    
4.  经确认可改进 SQL 性能的有效候选索引将变为可见，并对应用程序工作负载可用。未能改进 SQL 性能的候选索引将在短暂延迟后恢复为不可见且不可用。
    
    在验证阶段，如果发现某个索引有益，但某个单独的 SQL 语句出现性能回退，则会创建 SQL 计划基线，以便在索引变为可见时防止回退。
    
5.  不可用且未使用的有效索引由自动索引进程删除。
    
    自动索引进程每 15 分钟在后台运行一次，并执行以下操作：
    
    1.  根据表列在 SQL 语句中的使用情况识别自动索引候选。确保表统计信息是最新的。没有统计信息的表不考虑用于自动索引。统计信息过时的表也不考虑用于自动索引。
        
    2.  索引候选最初以不可见且不可用的状态创建。它们对应用程序工作负载不可见。应用程序工作负载中的 SQL 语句无法使用不可见的自动索引。
        
        自动索引可以是单列或多列。它们适用于以下情况：
        
        -   表列（包括虚拟列）
        -   分区表和非分区表
        -   选定的表达式（例如，JSON 表达式）
    3.  使用工作负载 SQL 语句的样本针对候选索引进行测试。在此验证阶段，将构建部分或全部候选索引并使其有效，以便可以衡量对 SQL 语句的性能影响。在验证步骤期间，所有候选索引保持不可见。
        
        如果使用候选索引未能改进 SQL 语句的性能，则它们保持不可见。
        
    4.  经确认可改进 SQL 性能的有效候选索引将变为可见，并对应用程序工作负载可用。未能改进 SQL 性能的候选索引将在短暂延迟后恢复为不可见且不可用。
        
        在验证阶段，如果发现某个索引有益，但某个单独的 SQL 语句出现性能回退，则会创建 SQL 计划基线，以便在索引变为可见时防止回退。
        
    5.  不可用且未使用的有效索引由自动索引进程删除。
        
        > 注：
        > 
        > 默认情况下，未使用的自动索引在 373 天后被删除。可以使用 `DBMS_AUTO_INDEX.CONFIGURE` 过程配置数据库中未使用自动索引的保留期限。
        

> 另请参阅：
> 
> [在 Oracle Database 中配置自动索引](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN-GUID-A8B4BB05-2711-497A-8276-127076DAA518)

##### 启用和管理自动索引

DBMS\_AUTO\_INDEX 包提供了用于配置、删除、监视和报告自动索引的选项。

您可以使用 DBMS\_AUTO\_INDEX 包执行以下操作：

-   启用自动索引。
    
    `EXEC DBMS_AUTO_INDEX.CONFIGURE('AUTO_INDEX_MODE','IMPLEMENT')`
    
-   配置其他设置，例如未使用自动索引的保留时长
    
    `EXEC DBMS_AUTO_INDEX.CONFIGURE('AUTO_INDEX_RETENTION_FOR_AUTO','180')`
    
-   删除自动索引。请仔细注意第一个示例中单引号和双引号的使用。
    
    删除某个模式拥有的单个索引并允许重新创建。
    
    ```
    EXEC DBMS_AUTO_INDEX.DROP_AUTO_INDEXES('SH','"SYS_AI_612UD3J5NGF0C"',TRUE)
    ```
    
    删除某个模式拥有的所有索引并允许重新创建。
    
    ```
    EXEC DBMS_AUTO_INDEX.DROP_AUTO_INDEXES('SH',NULL,TRUE)
    ```
    
    删除某个模式拥有的所有索引并禁止重新创建。然后，将重新创建状态改回 `allow`。
    
    ```
    EXEC DBMS_AUTO_INDEX.DROP_AUTO_INDEXES('HR',NULL)
    EXEC DBMS_AUTO_INDEX.DROP_AUTO_INDEXES('HR',NULL,TRUE)
    ```
    
-   报告自动索引任务和配置设置。

其他控制

通过将会话中的 `OPTIMIZER_SESSION_TYPE` 初始化参数设置为 `ADHOC`，您可以暂停此会话中查询的自动索引。自动索引进程不会识别索引候选，也不会创建和验证索引。此控制对于临时查询或测试新功能可能很有用。

您可以使用 SQL 查看此参数的当前设置，该参数默认为 ON：

```
select parameter_name,parameter_value 
from DBA_AUTO_INDEX_CONFIG 
where parameter_name = 'AUTO_INDEX_INCLUDE_DML_COST';
```

> 另请参阅：
> 
> -   [Oracle Database Administrator's Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-E4149397-FF37-4367-A12F-675433715904) 以了解有关自动索引的更多信息
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-78C59A20-2F92-448F-96F7-6C4FBB355E42) 以了解 `DBMS_AUTO_INDEX` 包中可用的过程和函数
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-5D392CB8-B483-45F5-8230-210CE845BC42) 以了解有关 `OPTIMIZER_SESSION_TYPE` 的更多信息

##### SQL 计划管理

SQL 计划管理是一种预防性机制，使优化器能够自动管理执行计划，确保数据库仅使用已知或经过验证的计划。

该机制可以构建[SQL 计划基线](glossary.zh.md)，其中包含每条 SQL 语句的一个或多个已接受的计划。通过使用基线，SQL 计划管理可以防止因环境变化导致的计划回退，同时允许优化器发现并使用更好的计划。

> 另请参阅：
> 
> -   "[SQL 计划管理概述](overview-of-sql-plan-management.zh.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-D6EC284C-053D-417D-B887-94422BCB4E3A)
>     
>     以了解有关 `DBMS_SPM` 包的信息

##### SQL 性能分析器（SQL Performance Analyzer）

SQL 性能分析器通过识别每条 SQL 语句的性能差异来确定变更对 SQL 工作负载的影响。

系统变更（例如升级数据库或添加索引）可能导致执行计划发生变化，从而影响 SQL 性能。通过使用 SQL 性能分析器，您可以准确预测系统变更对 SQL 性能的影响。利用这些信息，您可以在 SQL 性能回退时调优数据库，或者在 SQL 性能改进时验证并衡量收益。

> 另请参阅：
> 
> [Oracle Database Testing Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=RATUG101)

#### 手动 SQL 调优工具

在某些情况下，除了自动化工具之外，您可能还想运行手动工具。或者，您可能无法使用自动化工具。

##### 执行计划

执行计划是手动 SQL 调优中的主要诊断工具。例如，您可以查看计划，以确定优化器是否选择了您预期的计划，或识别在表上创建索引的效果。

您可以通过多种方式显示执行计划。以下工具是最常用的：

-   `DBMS_XPLAN`
    
    您可以使用 `DBMS_XPLAN` 包的方法来显示由 `EXPLAIN PLAN` 命令生成的执行计划以及 `V$SQL_PLAN` 的查询结果。
    
-   `EXPLAIN PLAN`
    
    此 SQL 语句使您无需实际执行语句即可查看优化器执行该 SQL 语句时将使用的执行计划。请参阅 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF01601)。
    
-   `V$SQL_PLAN` 及相关视图
    
    这些视图包含仍在共享池中的已执行 SQL 语句及其执行计划的相关信息。请参阅 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN30250)。
    
-   `AUTOTRACE`
    
    SQL\*Plus 中的 `AUTOTRACE` 命令会生成执行计划以及有关查询性能的统计信息。此命令提供诸如磁盘读取和内存读取之类的统计信息。请参阅 [SQL\*Plus User's Guide and Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQPUG018)。
    

##### 实时 SQL 监视（Real-Time SQL Monitoring）和实时数据库操作（Real-Time Database Operations）

Oracle Database 的实时 SQL 监视功能使您可以在 SQL 语句执行期间监视其性能。默认情况下，当语句并行运行时，或当语句在单次执行中消耗了至少 5 秒的 CPU 或 I/O 时间时，SQL 监视会自动启动。

[数据库操作](glossary.zh.md)是由最终用户或应用程序代码定义的一组数据库任务，例如批处理作业或提取、转换和加载（ETL）处理。您可以定义、监视和报告数据库操作。实时数据库操作提供了自动监视复合操作的能力。数据库会在执行一开始时自动监视并行查询、DML 和 DDL 语句。

Oracle Enterprise Manager Cloud Control（Cloud Control）提供了易于使用的 SQL 监视页面。或者，您可以使用 `V$SQL_MONITOR` 和 `V$SQL_PLAN_MONITOR` 视图监视与 SQL 相关的统计信息。您可以将这些视图与以下视图结合使用，以获取有关所监视执行的更多信息：

-   `V$ACTIVE_SESSION_HISTORY`
    
-   `V$SESSION`
    
-   `V$SESSION_LONGOPS`
    
-   `V$SQL`
    
-   `V$SQL_PLAN`
    

> 另请参阅：
> 
> -   "[关于监视数据库操作](monitoring-database-operations.zh.md)"
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-8C5690B0-DE10-4460-86DF-80111869CF4C) 以了解有关 `V$` 视图的信息

##### 应用程序跟踪（Application Tracing）

**SQL 跟踪文件（SQL trace file）**提供有关单个 SQL 语句的性能信息：解析计数、物理读取和逻辑读取、库缓存（library cache）未命中等等。

跟踪文件有时可用于诊断 SQL 性能问题。您可以使用 `DBMS_MONITOR` 或 `DBMS_SESSION` 包为特定会话启用和禁用 SQL 跟踪。当您启用跟踪机制时，Oracle Database 会为每个服务器进程生成一个跟踪文件来实现跟踪。

Oracle Database 提供以下用于分析跟踪文件的命令行工具：

-   `TKPROF`
    
    此实用程序接受 SQL 跟踪工具生成的跟踪文件作为输入，然后生成格式化的输出文件。
    
-   `trcsess`
    
    此实用程序根据会话 ID、客户端 ID 和服务 ID 等条件，合并多个跟踪文件中的跟踪输出。在 `trcsess` 将跟踪信息合并到单个输出文件之后，您可以使用 `TKPROF` 格式化该输出文件。`trcsess` 对于合并特定会话的跟踪信息以进行性能分析或调试非常有用。
    

端到端应用程序跟踪（End-to-End Application Tracing）简化了在多层环境中诊断性能问题的过程。在这些环境中，中间层将来自最终客户端的请求路由到不同的数据库会话，这使得跨数据库会话跟踪客户端变得困难。端到端应用程序跟踪使用客户端 ID 在从所有层到数据库的过程中唯一地跟踪特定的最终客户端。

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS091) 以了解有关 `DBMS_MONITOR` 和 `DBMS_SESSION` 的更多信息

##### 优化器提示（hint）

**提示（hint）**是通过 SQL 语句中的注释传递给优化器的一条指令。

提示使您能够做出通常由优化器自动做出的决策。在测试或开发环境中，提示对于测试特定访问路径的性能非常有用。例如，您可能知道某个特定索引对某些查询更具选择性。在这种情况下，您可以使用提示来指示优化器使用更好的执行计划，如下例所示：

```
SELECT /*+ INDEX (employees emp_department_ix) */ 
       employee_id, department_id 
FROM   employees
WHERE  department_id > 50;
```

有时，由于拼写错误、无效参数、冲突的提示以及因转换而失效的提示，数据库可能不会使用某个提示。从 Oracle Database 19c 开始，您可以生成一份关于计划生成期间使用了哪些提示或未使用哪些提示的报告。

> 另请参阅：
> 
> -   "[使用提示影响优化器](influencing-the-optimizer.zh.md)"
>     
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF-GUID-D316D545-89E2-4D54-977F-FC97815CD62E) 以了解有关提示的更多信息

### SQL 调优工具的用户界面

Cloud Control 是一种系统管理工具，可对数据库环境进行集中管理。Cloud Control 可访问大多数调优工具。

通过将图形控制台、Oracle Management Servers（Oracle 管理服务器）、Oracle Intelligent Agents（Oracle 智能代理）、公共服务和管理工具相结合，Cloud Control 提供了一个全面的系统管理平台。

您可以使用命令行界面访问所有 SQL 调优工具。例如，`DBMS_SQLTUNE` 包就是 SQL 调优顾问（SQL Tuning Advisor）的命令行界面。

Oracle 建议将 Cloud Control 作为数据库管理和调优的最佳界面。在命令行界面能更好地说明特定概念或任务的情况下，本手册使用命令行示例。但在这些情况下，调优任务会包含与该任务相关的主要 Cloud Control 页面的引用。
