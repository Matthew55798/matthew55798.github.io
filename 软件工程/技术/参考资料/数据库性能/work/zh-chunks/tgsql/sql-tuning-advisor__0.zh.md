# 25 使用 SQL 调优顾问（SQL Tuning Advisor）分析 SQL

使用 SQL 调优顾问获取改进高负载 SQL 语句性能的建议，并且仅执行最优计划以防止性能回退。

## 关于 SQL 调优顾问

**SQL 调优顾问（SQL Tuning Advisor）** 是 Oracle Database 调优包（Tuning Pack）中的 SQL 诊断软件。

您可以将一个或多个 SQL 语句作为输入提交给顾问，并收到关于如何调优这些语句的建议或推荐，同时还会提供理由和预期收益。

### SQL 调优顾问的用途

SQL 调优顾问是一种用于解决与性能欠佳 SQL 语句相关的问题的机制。

使用 SQL 调优顾问获取改进高负载 SQL 语句性能的建议，并且仅执行最优计划以防止性能回退。

调优建议包括：

-   收集对象统计信息

-   创建索引

-   重写 SQL 语句

-   创建 SQL 配置文件（SQL profile）

-   创建 SQL 计划基线

SQL 调优顾问生成的建议可帮助您实现以下具体目标：

-   避免劳动密集型的人工调优

    即使对专家而言，识别和调优高负载 SQL 语句也颇具挑战性。SQL 调优顾问使用优化器为您调优 SQL。

-   自动生成建议并实施 SQL 配置文件

    您可以配置自动 SQL 调优任务（Automatic SQL Tuning task），使其在维护窗口内每晚运行。以此方式调用时，顾问可以生成建议并自动实施 SQL 配置文件。

-   分析数据库生成的统计信息以获得最优计划

    数据库包含大量关于其自身操作的统计信息。SQL 调优顾问可以对内部信息进行深度挖掘和分析，以改进执行计划（execution plan）。

-   使开发人员能够在测试系统而非生产系统上调优 SQL

    当生产数据库上出现性能欠佳的 SQL 语句时，开发人员可能不希望直接在生产数据库上进行调查和调优。DBA 可以将有问题的 SQL 语句传输到测试数据库，开发人员可以在那里安全地分析和调优这些语句。

在调优多条语句时，SQL 调优顾问无法识别语句之间的相互依赖关系。相反，SQL 调优顾问提供了一种便捷的方式，为多条语句获取调优建议。

> 注意：
>
> 使用 SQL 调优顾问配合可插拔数据库时，数据可见性和权限要求可能有所不同。顾问可以调优当前可插拔数据库（PDB）中的查询，也可以调优其他已执行过该查询的 PDB 中的查询。通过这种方式，容器数据库（CDB）管理员可以在多个 PDB 中同时调优同一查询，而 PDB 管理员只能调优单个 PDB。

> 另请参阅：
>
> -   “[管理 SQL 计划基线](managing-sql-plan-baselines.zh.md)”，了解 SQL 计划管理
>
> -   [Oracle Database Administrator's Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN13885) 提供了一张汇总可管理性功能在 CDB 中工作方式的表

### SQL 调优顾问架构

**自动调优优化器（Automatic Tuning Optimizer）** 是 SQL 调优顾问使用的核心工具。顾问可以从多个来源接收 SQL 语句作为输入，使用优化器分析这些语句，然后提出建议。

对每次[硬解析](glossary.zh.md)都调用自动调优优化器会消耗大量时间和资源。调优模式适用于对数据库性能有重大影响的复杂和高负载 SQL 语句。

SQL 调优顾问等可管理性顾问使用称为顾问框架（advisor framework）的公共基础设施。该框架为存储任务对象提供了公共模式（schema）和接口。顾问模式（advisor schema）是一组用于存储顾问数据的表。SQL 调优顾问接收调优输入，然后通过顾问框架写入顾问模式。SQL 调优顾问在生成报告时从顾问模式读取数据。

下图显示了 SQL 调优顾问的基本架构。

图 25-1 SQL 调优顾问架构

![alt=图 25-1 的说明如下](.img/tgsql_tgsql_vm_050.png)  
[“图 25-1 SQL 调优顾问架构”的说明](img_text/tgsql_vm_050.zh.md)

> 另请参阅：
>
> “[SQL 解析](sql-processing.zh.md)”

#### SQL 调优顾问的输入

SQL 调优顾问的输入可以来自多个来源，包括 ADDM（自动数据库诊断监视器）、AWR（自动工作负载仓库）、共享 SQL 区（shared SQL area）和 SQL 调优集（SQL tuning set）。

SQL 调优顾问对其输入来源的使用方式如下：

-   自动数据库诊断监视器（ADDM）

    SQL 调优顾问的主要输入来源是 ADDM（发音为 Adam）。默认情况下，ADDM 每小时主动运行一次。为了识别涉及高负载 SQL 语句的性能问题，ADDM 会分析[自动工作负载仓库（AWR）](glossary.zh.md)在过去一个小时内收集的关键统计信息。如果识别出高负载 SQL 语句，则 ADDM 会建议对该 SQL 运行 SQL 调优顾问。

-   AWR

    AWR 定期对系统活动进行快照，包括按相关统计信息（如 CPU 消耗和等待时间）排序的高负载 SQL 语句。

    您可以查看 AWR 并手动识别高负载 SQL 语句。您可以对这些语句运行 SQL 调优顾问，尽管 Oracle Database 会作为自动 SQL 调优的一部分自动执行这项工作。默认情况下，AWR 保留最近八天的数据。利用此技术，您可以定位并调优在 AWR 保留期内运行过的任何高负载 SQL。

-   共享 SQL 区

    数据库使用共享 SQL 区来调优尚未被 AWR 捕获的最新 SQL 语句。共享 SQL 区和 AWR 提供了识别和调优高负载 SQL 语句的能力，时间范围从当前时刻回溯到 AWR 保留期允许的限度，默认至少为 8 天。

-   SQL 调优集

    [SQL 调优集（STS）](glossary.zh.md)是一种数据库对象，用于存储 SQL 语句及其执行上下文。STS 可以包含尚未部署的 SQL 语句，目的是衡量它们各自的性能，或识别性能未达到预期的语句。当一组 SQL 语句作为输入时，数据库必须首先构造并使用 STS。

> 另请参阅：
>
> -   [关于 SQL 调优集](managing-sql-tuning-sets.zh.md)
>
> -   有关 ADDM 的详细信息，参阅 [Oracle Database Performance Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TGDBA026)
>
> -   有关 AWR 的详细信息，参阅 [Oracle Database Performance Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TGDBA169)
>
> -   有关共享 SQL 区的详细信息，参阅 [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT1228)

#### SQL 调优顾问的输出

分析 SQL 语句后，SQL 调优顾问会发布建议。

具体而言，SQL 调优顾问会生成以下类型的输出：

-   关于优化执行计划的建议

-   所提议优化的理由

-   预估的性能收益

-   用于实施建议的 SQL 语句

每条建议所显示的收益百分比使用以下公式计算：

```
abnf% = (time_old - time_new)/(time_old)
```

例如，假设调优前执行时间为 100 秒，实施建议后新的执行时间预计为 33 秒。此性能改进的收益计算如下：

```
67% = (100 - 33)/(100)
```

您可以选择是否接受优化 SQL 语句的建议。根据配置方式，自动 SQL 调优顾问（Automatic SQL Tuning Advisor）可以无需用户干预地实施 SQL 配置文件建议以调优语句。按需调用时，SQL 调优顾问可以建议用户实施 SQL 配置文件，但绝不会自动实施。

#### 自动调优优化器分析

在调优模式下，优化器有更多时间考虑选项和收集统计信息。例如，自动调优优化器可以使用动态统计信息和部分语句执行。

下图描述了自动调优优化器执行的不同类型的分析。

图 25-2 自动调优优化器

![alt=图 25-2 的说明如下](.img/tgsql_tgsql_vm_057.png)  
[“图 25-2 自动调优优化器”的说明](img_text/tgsql_vm_057.zh.md)

> 另请参阅：
>
> “[查询优化器概念](query-optimizer-concepts.zh.md)”

##### 统计分析

优化器依赖统计信息来生成执行计划。

如果这些统计信息过期或缺失，则优化器可能会生成次优（suboptimal）计划。自动调优优化器会检查缺失或过期的统计信息，并在需要时建议收集新的统计信息。

-   对象统计信息

    优化器会检查查询中引用的每个对象的统计信息。

-   系统统计信息

    在 Oracle Exadata 数据库机器上，智能扫描（smart scan）的成本取决于系统统计信息：I/O 寻道时间、多块读计数和 I/O 传输速度。这些系统统计信息的值在 Oracle Exadata 数据库机器上通常不同，因此需要进行一项分析，以确定这些系统统计信息是否不是最新的。如果收集这些统计信息能够改进计划，则 SQL 调优顾问会建议接受 SQL 配置文件。

下图描述了对象级统计信息的分析。

图 25-3 自动调优优化器的统计分析

![alt=图 25-3 的说明如下](.img/tgsql_tgsql_vm_059.png)  
[“图 25-3 自动调优优化器的统计分析”的说明](img_text/tgsql_vm_059.zh.md)

> 另请参阅：
>
> [Oracle Exadata Database Machine System Overview](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DBMSO-GUID-B978FAD1-5E8D-4518-8BAA-2A06DB3F0883)

##### SQL 分析（SQL Profiling）

**SQL 分析**是自动调优优化器对其自身估计值进行的验证。

通过查看执行历史并测试 SQL，优化器可以确保自身拥有生成执行计划的最准确可用信息。SQL 分析与生成 SQL 调优顾问建议以及实施这些建议的步骤相关，但又与之不同。

下图显示 SQL 调优顾问建议一个 SQL 配置文件并自动实施它。创建配置文件后，优化器可以在生成执行计划时将其用作附加输入。

图 25-4 SQL 配置文件

![alt=图 25-4 的说明如下](.img/tgsql_tgsql_vm_058.png)  
[“图 25-4 SQL 配置文件”的说明](img_text/tgsql_vm_058.zh.md)

> 另请参阅：
>
> “[关于 SQL 配置文件](managing-sql-profiles.zh.md)”

##### SQL 分析的工作原理

数据库可以对某些 DML 和 DDL 语句进行分析。

具体而言，SQL 调优顾问可以对以下类型的语句进行分析：

-   DML 语句（`SELECT`、带 `SELECT` 子句的 `INSERT`、`UPDATE`、`DELETE`，以及 `MERGE` 的更新或插入操作）

-   `CREATE TABLE` 语句（仅带 `AS SELECT` 子句的语句）

完成分析后，SQL 调优顾问会建议或不建议实施 SQL 配置文件。

下图显示了 SQL 分析过程。

图 25-5 SQL 分析

![alt=图 25-5 的说明如下](.img/tgsql_tgsql_vm_062.png)  
[“图 25-5 SQL 分析”的说明](img_text/tgsql_vm_062.zh.md)

在 SQL 分析期间，优化器会验证语句的成本、[选择率（selectivity）](glossary.zh.md)和[基数（cardinality）](glossary.zh.md)。优化器使用以下任一方法：

-   对数据进行采样，并将适当的谓词应用于样本

    优化器将新的估计值与常规估计值进行比较，如果差异足够大，则应用修正因子（correction factor）。

-   执行 SQL 语句的一个片段

    当谓词提供高效的访问路径时，此方法比采样方法更高效。

优化器使用过去的语句执行历史来确定正确的设置。例如，如果历史表明某个 SQL 语句通常仅部分执行，则优化器使用 `FIRST_ROWS` 而不是 `ALL_ROWS` 优化。

> 另请参阅：
>
> “[选择优化器目标](influencing-the-optimizer.zh.md)”

##### SQL 配置文件的实施

如果优化器在统计分析或 SQL 分析期间生成了辅助信息，则优化器会建议实施 SQL 配置文件。

如[图 25-6](sql-tuning-advisor.zh.md)所示，可能存在以下选项：

-   按需运行 SQL 调优顾问时，用户必须选择是否实施 SQL 配置文件。

-   当自动 SQL 调优任务配置为自动实施 SQL 配置文件时，顾问行为取决于 `ACCEPT_SQL_PROFILE` 调优任务参数的设置：

    -   如果设置为 `true`，则顾问自动实施 SQL 配置文件。

    -   如果设置为 `false`，则需要用户干预。

    -   如果设置为 `AUTO`（默认值），则当至少存在一条带有 SQL 配置文件的 SQL 语句时，该设置为 `true`；当此条件不满足时，该设置为 `false`。

    > 注意：
    >
    > 自动 SQL 调优任务不能自动创建 SQL 计划基线或向其中添加计划。

图 25-6 实施 SQL 配置文件

![alt=图 25-6 的说明如下](.img/tgsql_tgsql_vm_060.png)  
[“图 25-6 实施 SQL 配置文件”的说明](img_text/tgsql_vm_060.zh.md)

在自动 SQL 调优期间或之后的任何时间，您都可以查看报告。该报告详细描述了已分析的 SQL 语句、生成的建议以及自动实施的任何 SQL 配置文件。

> 另请参阅：
>
> -   [使用命令行配置自动 SQL 调优任务](sql-tuning-advisor.zh.md)
>
> -   [计划演进（Plan Evolution）](overview-of-sql-plan-management.zh.md)
>
> -   [关于 SQL 配置文件](managing-sql-profiles.zh.md)
>
> -   有关 `ACCEPT_SQL_PROFILE` 的更多信息，参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-E2292BE7-E680-45A8-BFDD-030C3816A192)

##### 访问路径分析（Access Path Analysis）

访问路径（access path）是数据库检索数据的方式。

例如，使用索引的查询和使用全表扫描的查询使用不同的访问路径。在某些情况下，索引可以通过消除全表扫描来大幅提高 SQL 语句的性能。下图说明了访问路径分析。

图 25-7 访问路径分析

![alt=图 25-7 的说明如下](.img/tgsql_tgsql_vm_063.png)  
[“图 25-7 访问路径分析”的说明](img_text/tgsql_vm_063.zh.md)

自动调优优化器会探究新索引是否能显著提高查询性能，并建议以下任一操作：

-   创建索引

    索引建议针对的是 SQL 调优顾问所处理的特定 SQL 语句。有时，新索引可以为与单个 SQL 语句相关的性能问题提供快速解决方案。

-   运行 SQL 访问顾问（SQL Access Advisor）

    由于自动调优优化器不会分析其索引建议如何影响整个 SQL 工作负载，因此它还建议对 SQL 语句连同有代表性的 SQL 工作负载一起运行 SQL 访问顾问。SQL 访问顾问在提出建议之前会检查创建索引对 SQL 工作负载的影响。

##### SQL 结构分析

在结构分析期间，自动调优优化器会尝试识别可能导致次优性能的语法、语义或设计问题。其目标是识别编写不佳的 SQL 语句，并建议您如何重构这些语句。

下图说明了结构分析。

图 25-8 结构分析

![alt=图 25-8 的说明如下](.img/tgsql_tgsql_vm_061.png)  
[“图 25-8 结构分析”的说明](img_text/tgsql_vm_061.zh.md)

某些语法变体会对性能产生负面影响。在结构分析中，自动调优优化器根据一组规则评估语句，识别低效的编码技术，并在可能的情况下推荐备选语句。

如[图 25-8](sql-tuning-advisor.zh.md)所示，自动调优优化器可识别以下类别的结构问题：

-   SQL 构造符的低效使用

    性能欠佳的语句可能使用了 `NOT IN` 而不是 `NOT EXISTS`，或者使用了 `UNION` 而不是 `UNION ALL`。与 `UNION ALL` 运算符不同，`UNION` 运算符使用唯一排序来确保结果集中没有重复行。如果您知道两个查询不会返回重复行，则应使用 `UNION ALL`。

-   数据类型不匹配

    如果索引列和比较值存在数据类型不匹配，则由于隐式数据类型转换，数据库不会使用索引。此外，数据库必须耗费额外资源进行数据类型转换，而且某些 SQL 语句可能因数据值无法正确转换而失败。常见的错误包括包含数值数据但从不用于算术运算的列：电话号码、信用卡号码和支票号码。为了避免糟糕的基数估计值、次优计划和 `ORA-01722` 错误，开发人员必须确保绑定变量是 `VARCHAR2` 类型而不是数字。

-   设计错误

    设计错误的一个典型示例是缺少连接条件。如果 n 是查询块中的表数，则必须存在 n\-1 个连接条件才能避免笛卡尔积。

在每种情况下，自动调优优化器都会提出重构语句的相关建议。建议的备选语句与原始语句相似，但并不等同。例如，建议的语句可能使用 `UNION ALL` 而不是 `UNION`。然后您可以判断该建议是否合理。

##### 备选计划分析

在调优 SQL 语句时，SQL 调优顾问会在实时和历史性能数据中搜索该语句的**备选执行计划**。

如果存在原始计划之外的其他计划，则 SQL 调优顾问会报告一个备选计划发现（alternative plan finding）。下图显示 SQL 调优顾问找到两个备选计划并生成备选计划发现。

图 25-9 备选计划分析

![alt=图 25-9 的说明如下](.img/tgsql_tgsql_vm_064.png)  
[“图 25-9 备选计划分析”的说明](img_text/tgsql_vm_064.zh.md)

SQL 调优顾问会验证备选执行计划，并记录任何不可重现的计划。当找到可重现的备选计划时，您可以创建 SQL 计划基线，以指示优化器将来选择这些计划。

示例 25-1 备选计划发现

以下示例显示了针对 `SELECT` 语句的备选计划发现：

```
2- Alternative Plan Finding
---------------------------
  Some alternative execution plans for this statement were found by searching
  the system's real-time and historical performance data.
 
  The following table lists these plans ranked by their average elapsed time.
  See section "ALTERNATIVE PLANS SECTION" for detailed information on each
  plan.
 
  id plan hash  last seen            elapsed (s)  origin          note
  -- ---------- -------------------- ------------ --------------- ----------------
   1 1378942017  2009-02-05/23:12:08        0.000 Cursor Cache    original plan
   2 2842999589  2009-02-05/23:12:08        0.002 STS
 
  Information
  -----------
  - The Original Plan appears to have the best performance, based on the
    elapsed time per execution.  However, if you know that one alternative
    plan is better than the Original Plan, you can create a SQL plan baseline
    for it. This will instruct the Oracle optimizer to pick it over any other
    choices in the future.
    execute dbms_sqltune.create_sql_plan_baseline(task_name => 'TASK_XXXXX',
            object_id => 2, task_owner => 'SYS', plan_hash => xxxxxxxx);
```

前面的示例显示 SQL 调优顾问找到了两个计划，一个在共享 SQL 区中，一个在 SQL 调优集中。共享 SQL 区中的计划与原始计划相同。

只有当原始计划的经过时间比备选计划差时，SQL 调优顾问才会推荐备选计划。在这种情况下，SQL 调优顾问会建议用户为性能最佳的计划创建 SQL 计划基线。在[示例 25-1](sql-tuning-advisor.zh.md)中，备选计划的表现不如原始计划，因此 SQL 调优顾问没有推荐使用备选计划。

示例 25-2 备选计划部分

在此示例中，SQL 调优顾问输出的备选计划部分同时包含原始计划和备选计划，并总结了它们的性能。最重要的统计信息是经过时间。原始计划使用了索引，而备选计划使用了全表扫描，使经过时间增加了 0.002 秒。

```
Plan 1
------
 
  Plan Origin                 :Cursor Cache
  Plan Hash Value             :1378942017
  Executions                  :50
  Elapsed Time                :0.000 sec
  CPU Time                    :0.000 sec
  Buffer Gets                 :0
  Disk Reads                  :0
  Disk Writes                 :0
 
Notes:
  1. Statistics shown are averaged over multiple executions.
  2. The plan matches the original plan.
 
--------------------------------------------
| Id  | Operation            | Name        |
--------------------------------------------
|   0 | SELECT STATEMENT     |             |
|   1 |  SORT AGGREGATE      |             |
|   2 |   MERGE JOIN         |             |
|   3 |    INDEX FULL SCAN   | TEST1_INDEX |
|   4 |    SORT JOIN         |             |
|   5 |     TABLE ACCESS FULL| TEST        |
--------------------------------------------
 
Plan 2
------
 
  Plan Origin                 :STS
  Plan Hash Value             :2842999589
  Executions                  :10
  Elapsed Time                :0.002 sec
  CPU Time                    :0.002 sec
  Buffer Gets                 :3
  Disk Reads                  :0
  Disk Writes                 :0
 
Notes:
  1. Statistics shown are averaged over multiple executions.
 
-------------------------------------
| Id  | Operation           | Name  | 
-------------------------------------
|   0 | SELECT STATEMENT    |       |
|   1 |  SORT AGGREGATE     |       |
|   2 |   HASH JOIN         |       |
|   3 |    TABLE ACCESS FULL| TEST  |
|   4 |    TABLE ACCESS FULL| TEST1 |
-------------------------------------
```

若要采用备选计划（无论 SQL 调优顾问是否推荐），请调用 `DBMS_SQLTUNE.CREATE_SQL_PLAN_BASELINE`。您可以使用此过程在任何现有的可重现计划上创建 SQL 计划基线。

> 另请参阅：
>
> “[SQL 计划基线与 SQL 配置文件之间的差异](overview-of-sql-plan-management.zh.md)”