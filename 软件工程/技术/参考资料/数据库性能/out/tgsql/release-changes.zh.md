# 本版本中 Oracle Database SQL 调优指南的变更

本前言介绍 Oracle Database SQL 调优指南中最重要的变更。

## Oracle Database 19c 版本 19.10 中的变更

本节列出了 Oracle Database 19c 版本 19.10 中 Oracle Database 调优指南的变更。

以下初始化参数是 Oracle Database 19c 版本 19.6 中新增的：

-   `OPTIMIZER_REAL_TIME_STATISTICS`
    
    请参阅[关于优化器初始化参数](influencing-the-optimizer.zh.md)
    

## Oracle Database 19c 版本 19.6 中的变更

本节列出了 Oracle Database 19c 版本 19.6 中 Oracle Database 调优指南的变更。

以下初始化参数是 Oracle Database 19c 版本 19.6 中新增的：

-   `OPTIMIZER_SESSION _TYPE`
    
    请参阅[关于优化器初始化参数](influencing-the-optimizer.zh.md)
    

## Oracle Database 19c 版本 19.1 中的变更

Oracle Database 19c 版本 19.1 的 Oracle Database SQL 调优指南具有以下变更。

### 新增功能

此版本新增了以下功能：

-   SQL 计划回归的自动解决
    
    SQL 计划管理（SPM）会在自动工作负载仓库（AWR）中搜索 SQL 语句。SPM 演进顾问（SPM Evolve Advisor）按负载从高到低进行排序，在所有可用来源中寻找替代计划，自动将性能更优的计划添加到 SQL 计划基线中。该自动任务在维护窗口内运行。
    
    请参阅"[自动 SQL 计划管理](managing-sql-plan-baselines.zh.md)"。
    
-   高频 SPM 演进顾问任务
    
    您可以配置自动 SPM 演进顾问任务，使其在维护窗口之外每小时运行一次。这样，优化器（optimizer）就有更多机会发现并演进性能更优的计划。
    
    请参阅[配置高频自动 SPM 演进顾问任务](managing-sql-plan-baselines.zh.md)。
    
-   提示使用情况报告
    
    Oracle Database 包含一种提示（hint）使用情况报告机制，用于报告在生成计划期间是否使用了提示。在某些情况下，该报告会说明某个提示未被使用的原因，例如存在语法错误或提示之间相互冲突。您可以使用标准的 `DBMS_XPLAN` 显示函数生成提示使用情况报告。
    
    请参阅"[提示报告](influencing-the-optimizer.zh.md)"。
    
-   计划比较函数
    
    `DBMS_XPLAN.COMPARE_PLANS` 函数接收一个参考计划和一组测试计划，并突出显示它们之间的差异。用户可以通过识别差异的来源，对计划可重现性问题进行分类处理。
    
    请参阅"[比较执行计划](generating-and-displaying-execution-plans.zh.md)"。
    
-   实时统计信息
    
    Oracle Database 可以在常规 DML 操作期间自动收集实时统计信息。这些统计信息对 `DBMS_STATS` 作业收集的标准统计信息进行补充。
    
    请参阅"[实时统计信息](optimizer-statistics-concepts.zh.md)"。
    
-   高频自动优化器统计信息收集
    
    此轻量级任务会定期为过期对象收集统计信息。默认时间间隔为 15 分钟。与自动统计信息收集作业相比，高频任务不会执行诸如清除不存在对象的统计信息或调用优化器统计信息顾问（Optimizer Statistics Advisor）之类的操作。
    
    请参阅"[配置高频自动优化器统计信息收集](gathering-optimizer-statistics.zh.md)"。
    
-   统计信息维护增强
    
    分区移动（move）、合并（merge）和聚合（coalesce）操作会同时维护全局统计信息和分区级统计信息。
    
    请参阅"[联机统计信息收集](optimizer-statistics-concepts.zh.md)"。
    
-   面向开发人员的实时 SQL 监控
    
    不具有 `SELECT_CATALOG_ROLE` 角色的数据库用户可以为自己执行的 SQL 语句生成并查看 SQL Monitor 报告，包括执行计划和性能指标。
    
    请参阅"[生成和访问 SQL Monitor 报告](monitoring-database-operations.zh.md)"。
    
-   隔离失控的 SQL 语句
    
    Oracle Database 会自动隔离（quarantine）因突破资源限制而被 Oracle Database 资源管理器（Resource Manager）终止的 SQL 语句。通过将计划列入"黑名单"，数据库可以防止大量消耗资源的语句再次执行。
    
    请参阅"[关于被隔离的 SQL 计划](query-optimizer-concepts.zh.md)"。
    
-   自动索引
    
    自动后台任务会监视系统工作负载，然后创建并维护适合工作负载中语句的索引。数据库会验证索引的性能影响，并不断保持或调整其决策，以最大限度地提高性能。例如，当索引能够显著改善查询性能时，数据库可能会在语句谓词中使用的列上创建索引。
    
    请参阅"[自动索引](introduction-to-sql-tuning.zh.md)"。
    

> 另请参阅：
> 
> [Oracle Database 许可信息用户手册](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DBLIC-GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87)，了解不同版本和服务支持哪些功能的详细信息

### 其他变更

本主题介绍此版本中的其他变更。

有关 SQL 测试用例生成器（SQL Test Case Builder）的章节现已并入 [Oracle Database 管理员指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-8DEB1BE0-8FB9-4FB2-A19A-17CF6F5791C3) 中的可诊断性内容。

## Oracle Database 18c 版本 18.1 中的变更

Oracle Database 18c 版本 18.1 的 Oracle Database SQL 调优指南具有以下变更。

### 新增功能

此版本新增了以下功能：

-   私有临时表
    
    私有临时表（private temporary table）是在事务或会话结束时自动删除的临时数据库对象。私有临时表存储在内存中，并且仅对创建它的会话可见。私有临时表将临时表的作用域限定在会话或事务内，从而为应用程序编码提供了更大的灵活性，使代码更易于维护，并提供更好的即用（ready-to-use）功能。
    
    请参阅"[全局临时表的统计信息](optimizer-statistics-concepts.zh.md)"。
    
-   近似 Top-N 查询处理
    
    要以比传统查询快得多的速度获得"前 n 个"（top n）查询结果，请将 `APPROX_SUM` 和 `APPROX_COUNT` SQL 函数与 `APPROX_RANK` 一起使用。
    
    请参阅"[关于近似查询处理](query-optimizer-concepts.zh.md)"。
    
-   SQL 调优顾问（SQL Tuning Advisor）针对 Oracle Exadata 数据库机（Oracle Exadata Database Machine）的增强功能
    
    SQL 调优顾问可以推荐感知 Exadata 的 SQL 配置文件（SQL profile）。在 Oracle Exadata 数据库机上，智能扫描（smart scan）的成本取决于系统统计信息 I/O 寻道时间（`ioseektim`）、多块读取计数（`mbrc`）和 I/O 传输速度（`iotfrspeed`）。这些统计信息的值在 Exadata 上通常有所不同，因此可能影响计划的选择。如果系统统计信息已过期，并且收集这些统计信息能够改善性能，则 SQL 调优顾问会建议接受感知 Exadata 的 SQL 配置文件。
    
    请参阅"[统计分析](sql-tuning-advisor.zh.md)"和"[SQL 配置文件中的统计信息](managing-sql-profiles.zh.md)"。
    
-   用于管理 SQL 调优集的新程序包
    
    您可以使用 `DBMS_SQLSET` 代替 `DBMS_SQLTUNE` 来创建、修改、删除 SQL 调优集并执行所有其他 SQL 调优集操作。
    
    请参阅"[SQL 调优集的命令行界面](managing-sql-tuning-sets.zh.md)"。
    
-   可扩展序列
    
    在将数据加载到使用序列值作为键的表中时，可扩展序列（scalable sequence）可减轻索引叶块争用。
    
-   将 `OPTIMIZER_ADAPTIVE_STATISTICS` 与性能反馈解耦
    
    与以前的版本不同，现在将 `OPTIMIZER_ADAPTIVE_STATISTICS` 初始化参数设置为 `TRUE` 或 `FALSE` 对性能反馈没有影响。
