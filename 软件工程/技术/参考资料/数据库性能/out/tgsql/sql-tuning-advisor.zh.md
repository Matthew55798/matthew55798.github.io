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

![alt=图 25-1 的说明如下](../.img/tgsql_tgsql_vm_050.png)  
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

![alt=图 25-2 的说明如下](../.img/tgsql_tgsql_vm_057.png)  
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

![alt=图 25-3 的说明如下](../.img/tgsql_tgsql_vm_059.png)  
[“图 25-3 自动调优优化器的统计分析”的说明](img_text/tgsql_vm_059.zh.md)

> 另请参阅：
>
> [Oracle Exadata Database Machine System Overview](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DBMSO-GUID-B978FAD1-5E8D-4518-8BAA-2A06DB3F0883)

##### SQL 分析（SQL Profiling）

**SQL 分析**是自动调优优化器对其自身估计值进行的验证。

通过查看执行历史并测试 SQL，优化器可以确保自身拥有生成执行计划的最准确可用信息。SQL 分析与生成 SQL 调优顾问建议以及实施这些建议的步骤相关，但又与之不同。

下图显示 SQL 调优顾问建议一个 SQL 配置文件并自动实施它。创建配置文件后，优化器可以在生成执行计划时将其用作附加输入。

图 25-4 SQL 配置文件

![alt=图 25-4 的说明如下](../.img/tgsql_tgsql_vm_058.png)  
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

![alt=图 25-5 的说明如下](../.img/tgsql_tgsql_vm_062.png)  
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

![alt=图 25-6 的说明如下](../.img/tgsql_tgsql_vm_060.png)  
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

![alt=图 25-7 的说明如下](../.img/tgsql_tgsql_vm_063.png)  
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

![alt=图 25-8 的说明如下](../.img/tgsql_tgsql_vm_061.png)  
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

![alt=图 25-9 的说明如下](../.img/tgsql_tgsql_vm_064.png)  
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

### SQL Tuning Advisor 操作

您可以自动或按需运行 SQL 调优顾问（SQL Tuning Advisor）。您也可以在本地或远程数据库上运行该顾问。

#### 自动与按需 SQL 调优

使用 `DBMS_AUTO_SQLTUNE` 将 SQL 调优顾问配置为自动运行，或使用 `DBMS_SQLTUNE` 按需运行。

调用方法的不同之处如下：

-   自动
    
    您可以配置 SQL 调优顾问在夜间系统维护窗口期间运行。当由 `AUTOTASK` 运行时，该顾问称为[自动 SQL 调优顾问](glossary.zh.md)，并执行[自动 SQL 调优](glossary.zh.md)。
    
-   按需
    
    在[按需 SQL 调优](glossary.zh.md)中，您在发现与 SQL 相关的性能问题后手动调用 SQL 调优顾问来诊断和修复这些问题。Oracle Enterprise Manager Cloud Control（Cloud Control）是按需调优 SQL 的首选界面，但您也可以使用 `DBMS_SQLTUNE` PL/SQL 包。
    

SQL 调优顾问使用自动调优优化器（Automatic Tuning Optimizer）执行其分析。这种优化之所以是"自动"的，是因为由优化器（optimizer）而非用户来分析 SQL。请勿将自动调优优化器与自动 SQL 调优混淆，在本文档中，自动 SQL 调优仅指由自动 SQL 调优任务所执行的工作。

> 另请参阅：
> 
> -   "[按需运行 SQL 调优顾问](sql-tuning-advisor.zh.md)"
>     
> -   "[管理自动 SQL 调优任务](sql-tuning-advisor.zh.md)"
>     
> -   有关 `DBMS_SQLTUNE` 的信息，请参阅 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS220)

#### 在 Active Data Guard 数据库上进行 SQL 调优

您既可以在主数据库中运行 SQL 调优顾问，也可以在 Data Guard 活动备用数据库（Data Guard Active Standby Database）中运行。在备用数据库中，被调优的 SQL 语句必须是在备用数据库中创建的，并且您需要使用数据库链接（database link）将调优详细信息和结果写入主数据库。

在最简单的情况下，SQL 调优顾问在单个数据库内接受输入、执行并存储结果。本地模式适用于可以接受 SQL 调优顾问执行所带来的性能开销的数据库。

在远程调优中，您在备用数据库上发出 SQL 调优顾问任务，以调优单个 SQL 语句。被调优的 SQL 语句必须是在主数据库上创建的。使用专用、安全的从备用数据库到主数据库的数据库链接来向主数据库写入数据和从主数据库读取数据。该链接是必需的，因为只读的备用数据库无法在本地写入 SQL 调优数据。

您可以通过在命令行上手动运行 `DBMS_SQLTUNE` 语句在备用数据库上进行远程调优。从 Oracle Database 19c 开始，您还可以在备用数据库上使用 Oracle Enterprise Manager Cloud Control 来创建和执行调优任务，并实施 SQL 配置文件（SQL profile）建议。

以下内容概述了在主数据库上调优备用数据库工作负载的一般设置。该技术需要从备用数据库到主数据库的数据库链接。

图 25-10 在主数据库上调优备用工作负载

![alt=图 25-10 的说明如下](../.img/tgsql_tgsql_vm_098.png)  
["图 25-10 在主数据库上调优备用工作负载"的说明](img_text/tgsql_vm_098.md)

> 另请参阅：
> 
> -   "[配置 SQL 调优任务](sql-tuning-advisor.zh.md)"
>     
> -   有关如何在 Data Guard 环境中执行远程调优，请参阅 [Oracle Data Guard 概念和管理](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SBYDB-GUID-07CB190C-C248-4FF5-AB64-EAA9C6D42677)
>     
> -   有关 `DBMS_SQLTUNE` 的详细信息，请参阅 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-02C23DDE-6304-49E4-9DFC-EA39D44F943C)。

##### 使用 DBMS\_SQLTUNE 远程调优主数据库

如果您想在备用数据库上调优写在主数据库上的 SQL 语句，那么在备用数据库上，请在 `DBMS_SQLTUNE` 过程中指定 `database_link_to` 参数。默认情况下，`database_link_to` 参数为 null，这意味着调优是本地进行的。

`database_link_to` 参数必须指定专用数据库链接。该链接必须由 `SYS` 拥有，并由默认特权用户 `SYS$UMF` 访问。以下示例语句创建名为 `lnk_to_pri` 的链接：

```
CREATE DATABASE LINK lnk_to_pri CONNECT TO SYS$UMF IDENTIFIED BY password USING 'inst1';
```

下表说明了一次典型的远程调优会话。您在备用数据库上发出 SQL 调优语句。`DBMS_SQLTUNE` 使用数据库链接从主数据库获取数据，并将数据存储在主数据库中。

表 25-1 在备用数据库上使用 DBMS\_SQLTUNE 远程调优主数据库

| 步骤 | 在备用数据库上发出的语句 | 结果                                                                                                                                                                                                                                       |
| ---- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1    | `CREATE_TUNING_TASK`     | `DBMS_SQLTUNE` 使用从备用数据库到主数据库的数据库链接在主数据库中创建任务数据。                                                                                                                                                           |
| 2    | `EXECUTE_TUNING_TASK`    | `DBMS_SQLTUNE` 使用数据库链接读取存储在主数据库中的 SQL 调优顾问任务数据。调优分析在备用数据库上进行，但 `DBMS_SQLTUNE` 将结果远程写入主数据库。                                                                                            |
| 3    | `REPORT_TUNING_TASK`     | `DBMS_SQLTUNE` 使用数据库链接从主数据库读取 SQL 调优顾问报告数据，然后在备用数据库本地生成报告。                                                                                                                                          |
| 4    | `ACCEPT_SQL_PROFILE`     | `DBMS_SQLTUNE` 使用数据库链接将 SQL 配置文件数据远程写入主数据库。                                                                                                                                                                        |

##### 使用 Enterprise Manager Cloud Control 调优活动备用查询工作负载

先决条件

-   Enterprise Manager 必须被发现，并且必须连接到 Active Data Guard 备用数据库。
-   所使用的 SQL 调优语句必须是在主数据库上创建的。
-   必须在主数据库上为用户 `SYS$UMF` 创建指向主数据库的非公共数据库链接。在各种情况下，为了从 PDB 中的 Active Data Guard 备用数据库执行调优任务，必须为该 PDB 创建单独的数据库链接。例如：
    
    ```
    CREATE DATABASE LINK lnk_to_pri CONNECT TO SYS$UMF IDENTIFIED BY <password> USING \
    '(DESCRIPTION=(ADDRESS=(PROTOCOL=TCP)(HOST=<fully_qualified_hostname>)(PORT=<port_number>)) \
    (CONNECT_DATA=(SERVICE_NAME=<fully_qualified_service_name>)))';
    ```
    
    您在备用数据库上的 SQL 调优顾问中选择此数据库链接。
    
-   `SYS$UMF` 帐户必须解锁，且其密码必须设置为与数据库链接相同的密码。

> 注意：
> 
> 在本节的所有情况下，"备用"（standby）指的是 Active Data Guard 备用数据库。

> 另请参阅：
> 
> [Oracle Data Guard 概念和管理](https://docs.oracle.com/en/database/oracle/oracle-database/19/sbydb/introduction-to-oracle-data-guard-concepts.html)。

步骤

1.  以具有执行 `DBMS_SQLTUNE` 过程权限的用户（例如 `SYS` 用户）身份登录备用数据库。
2.  有多种不同的方式可以选择要调优的查询。从 Performance（性能）菜单中，其中一种方式是单击 Performance Hub（性能中心），然后选择 ASH Analytics（ASH 分析）。找到并选择该查询，然后单击 Tune SQL（调优 SQL）将该查询带入 SQL 调优顾问。![alt=sql_advisor_from_standbyem.png 的说明如下](../.img/tgsql_sql_advisor_from_standbyem.png)  
    [插图 sql\_advisor\_from\_standbyem.png 的说明](img_text/sql_advisor_from_standbyem.md)
    
    > 注意：
    > 
    > 上面显示的 Database Link（数据库链接）字段仅出现在备用数据库上的 SQL 调优顾问中。在主数据库上看不到该字段。
    
3.  您可以接受默认的调优任务名称，也可以更改它。默认名称中包含一个 " `_STDBY_`" 片段，以便您区分在备用数据库上创建的任务与在主数据库上创建的任务。如果更改名称，请务必为其指定一个能表明该任务是从备用数据库创建的名称。
4.  在 Database Link（数据库链接）字段中，选择指向主数据库的数据库链接。该链接必须是 `SYS$UMF` 链接。
5.  单击 Submit（提交）。
6.  任务完成后，将显示 SQL Tuning Result Summary（SQL 调优结果摘要）页面。查看结果后，单击 SQL Profile（SQL 配置文件）。（请参阅本主题末尾的"查看 SQL 调优任务的结果"，其中显示了一个结果摘要示例。）
7.  在 SQL Result Details（SQL 结果详细信息）页面上，单击 View Recommendations（查看建议）。
8.  在 Recommendation for SQL <ID name\>（针对 SQL <ID name\> 的建议）页面上，单击 Implement（实施）。
9.  在 Confirmation（确认）页面上，单击 Yes（是）。（如果您希望这影响到具有不同值的相同 SQL，则可以选择使用强制匹配（forced matching）来实施新的配置文件）。

> 注意：
> 
> 您可以通过导航到 Advisors Home（顾问主页）访问之前创建的 SQL 调优任务。在那里，您可以查看在主数据库和备用数据库上创建的所有任务。您可以为从备用数据库创建的调优任务选择并实施 SQL Profile（SQL 配置文件）建议。

从 Active Data Guard 备用数据库使用 SQL 调优顾问的限制

-   您只能为在备用数据库上创建的任务实施 SQL Profile（SQL 配置文件）建议。（这就是为什么任务名称中包含某种表明其是在备用数据库上创建的标识非常重要。）
-   您不能为 `SYS_AUTO_SQL_TUNING_TASK` 或任何其他从主数据库创建的任务实施建议。
-   您不能收集优化器统计信息（optimizer statistics）。
-   您不能实施索引建议。
-   一个调优任务只能调优单个 SQL 语句（不能调优 SQL 调优集（SQL tuning set））。

下图显示了 Advisors Home（顾问主页）的 Advisor Tasks（顾问任务）部分。默认情况下，用户创建的任务名称中包含"\_STDBY\_"，如该列表所示。名称中不包含该片段的任务被假定为从主数据库创建的任务。不能从备用数据库实施这些任务的 SQL Profile（SQL 配置文件）建议。SYS\_AUTO\_SQL\_TUNING\_TASK 也不能从备用数据库实施。

![alt=sql_advisor_home2.png 的说明如下](../.img/tgsql_sql_advisor_home2.png)  
[插图 sql\_advisor\_home2.png 的说明](img_text/sql_advisor_home2.md)

查看 SQL 调优任务的结果

SQL 调优任务完成后，以及当您从 Advisor Central（顾问中心）页面选择调优任务时，都会显示 SQL Tuning Task Result Summary（SQL 调优任务结果摘要）。

在 Active Data Guard 备用数据库上，您可以查看在同一备用数据库上执行的已完成 SQL 调优任务的结果摘要。您可以单击 SQL Profiles（SQL 配置文件）视图并实施推荐的 SQL 配置文件。Index（索引）和 Statistics（统计信息）链接只能查看。

## 管理自动 SQL 调优任务

当您的目标是主动识别 SQL 性能问题时，将 SQL 调优顾问配置为自动化任务是一种简单的解决方案。该任务处理来自 AWR 的符合调优候选条件的选定高负载 SQL 语句。

> 另请参阅：
> 
> 有关自动化维护任务的更多信息，请参阅 [Oracle Database 管理员指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN12331)

### 关于自动 SQL 调优任务

默认情况下，自动 SQL 调优任务在夜间维护窗口中运行。

> 另请参阅：
> 
> 有关自动维护任务的更多信息，请参阅 [Oracle Database 管理员指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-7F7C805E-BA64-43A5-9A09-FC259FFA9AA8)

#### 自动 SQL 调优的目的

配置自动 SQL 调优而不是手动调优可以降低成本并提高可管理性。

许多 DBA 没有时间进行 SQL 调优所需的密集分析。即使有时间，SQL 调优也涉及多个手动步骤。由于在任意一天都可能有多个不同的 SQL 语句处于高负载状态，DBA 可能需要花费大量精力来监控和调优它们。

自动 SQL 调优任务不处理以下类型的 SQL：

-   临时（ad hoc）SQL 语句或一周内不重复的 SQL 语句
    
-   并行查询
    
-   应用 SQL 配置文件后运行时间过长的查询，以至于 SQL 调优顾问无法实际测试其执行
    
-   递归 SQL
    

您可以按需运行 SQL 调优顾问来调优上述类型的 SQL 语句。

#### 自动 SQL 调优概念

Oracle 调度程序（Oracle Scheduler）使用自动化维护任务基础设施（称为 AutoTask）来调度任务自动运行。

默认情况下，自动 SQL 调优任务在夜间维护窗口中最多运行一小时。您可以自定义维护窗口的属性，包括开始和结束时间、频率以及一周中的某些天。

> 另请参阅：
> 
> -   有关 Oracle 调度程序的信息，请参阅 [Oracle Database 管理员指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN033)
>     
> -   有关 `DBMS_AUTO_TASK_ADMIN` 的信息，请参阅 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS032)

#### SQL 调优顾问的命令行界面

在命令行上，您可以使用 PL/SQL 包来执行 SQL 调优任务。

下表描述了最相关的包。

表 25-2 SQL 调优顾问包

| 包                      | 说明                                                                                                                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `DBMS_AUTO_SQLTUNE`    | 使您能够运行 SQL 调优顾问、管理 SQL 配置文件、管理 SQL 调优集（SQL tuning set），并执行实时 SQL 性能监控。要使用此 API，您必须具有 `ADVISOR` 权限。                                      |
| `DBMS_AUTO_TASK_ADMIN` | 提供 `AUTOTASK` 的接口。您可以使用此接口启用和禁用自动 SQL 调优任务。                                                                                                                     |

> 另请参阅：
> 
> 有关 `DBMS_SQLTUNE` 和 `DBMS_AUTO_TASK_ADMIN` 的信息，请参阅 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS150)

#### 自动 SQL 调优的基本任务

本节介绍将 SQL 调优顾问作为自动任务运行的基本任务。

下图显示了基本工作流程。

图 25-11 自动 SQL 调优 API

![alt=图 25-11 的说明如下](../.img/tgsql_tgsql_vm_026.png)  
["图 25-11 自动 SQL 调优 API"的说明](img_text/tgsql_vm_026.md)

如[图 25-12](sql-tuning-advisor.zh.md)所示，基本过程如下：

1.  启用自动 SQL 调优任务。
    
    请参阅"[启用和禁用自动 SQL 调优任务](sql-tuning-advisor.zh.md)"。
    
2.  可选地，配置自动 SQL 调优任务。
    
    请参阅"[配置自动 SQL 调优任务](sql-tuning-advisor.zh.md)"。
    
3.  显示自动 SQL 调优任务的结果。
    
    请参阅"[查看自动 SQL 调优报告](sql-tuning-advisor.zh.md)"。
    
4.  禁用自动 SQL 调优任务。
    
    请参阅"[启用和禁用自动 SQL 调优任务](sql-tuning-advisor.zh.md)"。
    

### 启用和禁用自动 SQL 调优任务

您可以使用 Cloud Control（首选）或命令行界面启用或禁用自动 SQL 调优任务。

#### 使用 Cloud Control 启用和禁用自动 SQL 调优任务

您可以使用 Cloud Control 启用和禁用所有自动维护任务，包括自动 SQL 调优任务。

要使用 Cloud Control 启用或禁用自动 SQL 调优任务：

1.  使用相应的凭据登录 Cloud Control。
    
2.  在 Targets（目标）菜单下，选择 Databases（数据库）。
    
3.  在数据库目标列表中，选择要管理的 Oracle Database 实例的目标。
    
4.  如果提示输入数据库凭据，请输入执行您要执行的任务所需的最少凭据。
    
5.  从 Administration（管理）菜单中选择 Oracle Scheduler（Oracle 调度程序），然后选择 Automated Maintenance Tasks（自动维护任务）。
    
    将显示 Automated Maintenance Tasks（自动维护任务）页面。
    
    此页面显示预定义的任务。您可以通过单击相应的链接访问每个任务，以获取有关该任务的更多信息。
    
6.  单击 Automatic SQL Tuning（自动 SQL 调优）。
    
    将显示 Automatic SQL Tuning Result Summary（自动 SQL 调优结果摘要）页面。
    
    Task Status（任务状态）部分显示自动 SQL 调优任务是已启用还是已禁用。在下图中，该任务处于禁用状态：
    
    ![alt=sta_task_status_disabled.gif 的说明如下](../.img/tgsql_sta_task_status_disabled.gif)  
    [插图 sta\_task\_status\_disabled.gif 的说明](img_text/sta_task_status_disabled.md)
    
7.  在 Automatic SQL Tuning（自动 SQL 调优）中，单击 Configure（配置）。
    
    将显示 Automated Maintenance Tasks Configuration（自动维护任务配置）页面。
    
    ![alt=sta_maint_task_config.gif 的说明如下](../.img/tgsql_sta_maint_task_config.gif)  
    [插图 sta\_maint\_task\_config.gif 的说明](img_text/sta_maint_task_config.md)
    
    默认情况下，自动 SQL 调优在 `MAINTENANCE_WINDOW_GROUP` 中的所有预定义维护窗口中执行。
    
8.  执行以下步骤：
    
    1.  在 Automatic SQL Tuning（自动 SQL 调优）的 Task Settings（任务设置）中，选择 Enabled（已启用）或 Disabled（已禁用）来启用或禁用自动任务。
        
    2.  要在一周中的特定天数禁用自动 SQL 调优，请选中窗口名称旁边相应的复选框。
        
    3.  要更改窗口的特征，请单击 Edit Window Group（编辑窗口组）。
        
    4.  单击 Apply（应用）。
        

#### 从命令行启用和禁用自动 SQL 调优任务

如果您不使用 Cloud Control 来启用和禁用自动 SQL 调优任务，则必须使用命令行。

您有以下选项：

-   在 `DBMS_AUTO_TASK_ADMIN` PL/SQL 包中运行 `ENABLE` 或 `DISABLE` 过程。
    
    该包是推荐使用的命令行技术。对于 `ENABLE` 和 `DISABLE` 过程，您都可以使用 `window_name` 参数指定特定的维护窗口。
    
-   将 `STATISTICS_LEVEL` 初始化参数设置为 `BASIC`，以禁用所有顾问（advisor）和统计信息的收集，包括自动 SQL 调优顾问。
    
    由于监控和许多自动功能将被禁用，Oracle 强烈建议您不要将 `STATISTICS_LEVEL` 设置为 `BASIC`。
    

要使用 DBMS\_AUTO\_TASK\_ADMIN 启用或禁用自动 SQL 调优：

1.  使用管理员权限将 SQL\*Plus 连接到数据库，然后执行以下操作之一：
    
    -   要启用自动任务，请执行以下 PL/SQL 块：
        
        ```
        BEGIN
          DBMS_AUTO_TASK_ADMIN.ENABLE (
            client_name => 'sql tuning advisor'
        ,   operation   => NULL
        ,   window_name => NULL
        );
        END;
        /
        ```
        
    -   要禁用自动任务，请执行以下 PL/SQL 块：
        
        ```
        BEGIN
          DBMS_AUTO_TASK_ADMIN.DISABLE (
            client_name => 'sql tuning advisor'
        ,   operation   => NULL
        ,   window_name => NULL
        );
        END;
        /
        ```
        
2.  查询数据字典以确认更改。
    
    例如，如下所示查询 `DBA_AUTOTASK_CLIENT`（包含示例输出）：
    
    ```
    COL CLIENT_NAME FORMAT a20
    
    SELECT CLIENT_NAME, STATUS
    FROM   DBA_AUTOTASK_CLIENT
    WHERE  CLIENT_NAME = 'sql tuning advisor';
     
    CLIENT_NAME          STATUS
    -------------------- --------
    sql tuning advisor   ENABLED
    ```
    

要禁用所有顾问和统计信息的收集：

1.  使用管理员权限将 SQL\*Plus 连接到数据库，然后查询当前的统计信息级别设置。
    
    以下 SQL\*Plus 命令显示 `STATISTICS_LEVEL` 设置为 `ALL`：
    
    ```
    sys@PROD> SHOW PARAMETER statistics_level
     
    NAME                                 TYPE        VALUE
    ------------------------------------ ----------- -----
    statistics_level                     string      ALL
    ```
    
2.  如下所示将 `STATISTICS_LEVEL` 设置为 `BASIC`：
    
    ```
    sys@PROD> ALTER SYSTEM SET STATISTICS_LEVEL ='BASIC';
     
    System altered.
    ```
    

> 另请参阅：
> 
> 有关完整的参考信息，请参阅 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS032)

### 配置自动 SQL 调优任务

您可以使用 Cloud Control 或命令行配置自动 SQL 调优任务。

#### 使用 Cloud Control 配置自动 SQL 调优任务

您可以使用 Cloud Control 启用和禁用所有自动维护任务，包括自动 SQL 调优任务。您必须以 `SYS` 身份执行该操作，或对 PL/SQL 包 `DBMS_AUTO_SQLTUNE` 具有 `EXECUTE` 权限。

要使用 Cloud Control 配置自动 SQL 调优任务：

1.  使用相应的凭据登录 Cloud Control。
    
2.  在 Targets（目标）菜单下，选择 Databases（数据库）。
    
3.  在数据库目标列表中，选择要管理的 Oracle Database 实例的目标。
    
4.  如果提示输入数据库凭据，请输入执行您要执行的任务所需的最少凭据。
    
5.  从 Administration（管理）菜单中，单击 Oracle Scheduler（Oracle 调度程序），然后选择 Automated Maintenance Tasks（自动维护任务）。
    
    将显示 Automated Maintenance Tasks（自动维护任务）页面。
    
    此页面显示预定义的任务。您可以通过单击相应的链接访问每个任务，以获取有关任务本身的更多信息。
    
6.  单击 Automatic SQL Tuning（自动 SQL 调优）。
    
    将显示 Automatic SQL Tuning Result Summary（自动 SQL 调优结果摘要）页面。
    
7.  在 Task Settings（任务设置）下，单击 Automatic SQL Tuning（自动 SQL 调优）（`SYS_AUTO_SQL_TUNING_TASK`）旁边的 Configure（配置）。
    
    将显示 Automated Maintenance Tasks Configuration（自动维护任务配置）页面。
    
8.  在 Task Settings（任务设置）下，单击 Automatic SQL Tuning（自动 SQL 调优）旁边的 Configure（配置）。
    
    将显示 Automatic SQL Tuning Settings（自动 SQL 调优设置）页面。
    
    ![alt=auto_sql_tuning_settings.gif 的说明如下](../.img/tgsql_auto_sql_tuning_settings.gif)  
    [插图 auto\_sql\_tuning\_settings.gif 的说明](img_text/auto_sql_tuning_settings.md)
    
9.  进行所需的更改，然后单击 Apply（应用）。
    

#### 使用命令行配置自动 SQL 调优任务

`DBMS_AUTO_SQLTUNE` 包使您能够通过使用 `SET_AUTO_TUNING_TASK_PARAMETER` 过程指定任务参数来配置自动 SQL 调优。

由于该任务归 `SYS` 所有，因此只有 `SYS` 可以设置任务参数。

`ACCEPT_SQL_PROFILE` 调优任务参数指定是自动实施 SQL 配置文件（`true`）还是需要用户干预（`false`）。默认值为 `AUTO`，表示如果至少存在一个带 SQL 配置文件的 SQL 语句，则为 `true`；如果不满足此条件，则为 `false`。

> 注意：
> 
> 当启用自动实施时，顾问仅实施创建 SQL 配置文件的建议。诸如创建新索引、收集优化器统计信息和创建 SQL 计划基线（SQL plan baseline）之类的建议不会自动实施。

假设

本教程假设如下：

-   您希望数据库自动实施 SQL 配置文件，但每次执行实施不超过 50 个 SQL 配置文件，且数据库中总共不超过 50 个配置文件。
    
-   您希望任务在每次执行 1200 秒后超时。
    

要设置自动 SQL 调优任务参数：

1.  使用相应的权限将 SQL\*Plus 连接到数据库，然后可选地查询当前的任务设置。
    
    例如，使用管理员权限将 SQL\*Plus 连接到数据库并执行以下查询：
    
    ```
    COL PARAMETER_NAME FORMAT a25 
    COL VALUE FORMAT a10   
    
    SELECT PARAMETER_NAME, PARAMETER_VALUE AS "VALUE"
    FROM   DBA_ADVISOR_PARAMETERS
    WHERE  ( (TASK_NAME = 'SYS_AUTO_SQL_TUNING_TASK') AND
             ( (PARAMETER_NAME LIKE '%PROFILE%') OR 
               (PARAMETER_NAME = 'LOCAL_TIME_LIMIT') OR
               (PARAMETER_NAME = 'EXECUTION_DAYS_TO_EXPIRE') ) );
    ```
    
    示例输出如下所示：
    
    ```
    PARAMETER_NAME            VALUE
    ------------------------- ----------
    EXECUTION_DAYS_TO_EXPIRE  30
    LOCAL_TIME_LIMIT          1000
    ACCEPT_SQL_PROFILES       FALSE
    MAX_SQL_PROFILES_PER_EXEC 20
    MAX_AUTO_SQL_PROFILES     10000
    ```
    
2.  使用以下形式的 PL/SQL 代码设置参数：
    
    ```
    BEGIN
      DBMS_SQLTUNE.SET_TUNING_TASK_PARAMETER (
        task_name => 'SYS_AUTO_SQL_TUNING_TASK'
    ,   parameter => parameter_name
    ,   value     => value
    );
    END;
    /
    ```
    

示例 25-3 设置 SQL 调优任务参数

以下 PL/SQL 块将时间限制设置为 20 分钟，同时自动实施 SQL 配置文件并为这些配置文件设置限制：

```
BEGIN
  DBMS_SQLTUNE.SET_TUNING_TASK_PARAMETER('SYS_AUTO_SQL_TUNING_TASK',
    'LOCAL_TIME_LIMIT', 1200);
  DBMS_SQLTUNE.SET_TUNING_TASK_PARAMETER('SYS_AUTO_SQL_TUNING_TASK',
    'ACCEPT_SQL_PROFILES', 'true');
  DBMS_SQLTUNE.SET_TUNING_TASK_PARAMETER('SYS_AUTO_SQL_TUNING_TASK',
    'MAX_SQL_PROFILES_PER_EXEC', 50);
  DBMS_SQLTUNE.SET_TUNING_TASK_PARAMETER('SYS_AUTO_SQL_TUNING_TASK',
    'MAX_AUTO_SQL_PROFILES', 10002);
END;
/
```

> 另请参阅：
> 
> 有关 `DBMS_AUTO_SQLTUNE` 的完整参考信息，请参阅 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68398)

### 查看自动 SQL 调优报告

在自动 SQL 调优任务运行期间或运行之后的任何时间，您都可以查看调优报告。

调优报告包含自动 SQL 调优任务所有执行的信息。根据报告中包含的部分，您可以在以下部分中查看信息：

-   常规信息（General information）
    
    本部分对自动 SQL 调优任务进行高级别描述，包括生成报告所提供的输入信息、维护期间调优的 SQL 语句数量以及创建的 SQL 配置文件（SQL profile）数量。
    
-   摘要（Summary）
    
    本部分列出在维护窗口期间调优的 SQL 语句（按 SQL 标识符标识），以及每个 SQL 配置文件的估计收益，或使用 SQL 配置文件对 SQL 语句执行测试执行（test execution）后的执行统计信息。
    
-   调优发现（Tuning findings）
    
    本部分包含 SQL 调优顾问（SQL Tuning Advisor）分析的每条 SQL 语句的以下信息：
    
    -   与每条 SQL 语句关联的所有发现
        
    -   配置文件是否已在数据库上实施，以及原因
        
    -   SQL 配置文件当前是否已在数据库上启用
        
    -   测试 SQL 配置文件时捕获的详细执行统计信息
        
-   解释计划（Explain plans）
    
    本部分显示 SQL 调优顾问分析的每条 SQL 语句使用的旧解释计划和新解释计划。
    
-   错误（Errors）
    
    本部分列出自动 SQL 调优任务遇到的所有错误。
    

#### 使用命令行查看自动 SQL 调优报告

要以 `CLOB` 形式生成 SQL 调优报告，请执行 `DBMS_SQLTUNE.REPORT_AUTO_TUNING_TASK` 函数。

您可以将 `CLOB` 存储在变量中，然后输出（print）该变量以查看报告。

假设

本部分假设您希望显示最近一次执行中分析的所有 SQL 语句，包括未实施的建议。

要创建并访问自动 SQL 调优顾问报告：

1.  使用管理员权限将 SQL\*Plus 连接到数据库，然后执行 `DBMS_SQLTUNE.REPORT_AUTO_TUNING_TASK` 函数。
    
    以下示例生成一个文本报告，用于显示最近一次执行中分析的所有 SQL 语句，包括未实施的建议：
    
    ```
    VARIABLE my_rept CLOB;
    BEGIN
      :my_rept :=DBMS_SQLTUNE.REPORT_AUTO_TUNING_TASK (
        begin_exec   => NULL
    ,   end_exec     => NULL
    ,   type         => 'TEXT'
    ,   level        => 'TYPICAL'
    ,   section      => 'ALL'
    ,   object_id    => NULL
    ,   result_limit => NULL
    );
    END;
    /
    
    PRINT :my_rept
    ```
    
2.  阅读常规信息部分，了解调优执行的概况。
    
    以下示例显示自动 SQL 调优任务在 7 分多钟内分析了 17 条 SQL 语句：
    
    ```
    MY_REPT
    ------------------------------------------------------------------------
    GENERAL INFORMATION SECTION
    ------------------------------------------------------------------------
    Tuning Task Name                     : SYS_AUTO_SQL_TUNING_TASK
    Tuning Task Owner                    : SYS
    Workload Type                        : Automatic High-Load SQL Workload
    Execution Count                      : 6
    Current Execution                    : EXEC_170
    Execution Type                       : TUNE SQL
    Scope                                : COMPREHENSIVE
    Global Time Limit(seconds)           : 3600
    Per-SQL Time Limit(seconds)          : 1200
    Completion Status                    : COMPLETED
    Started at                           : 04/16/2012 10:00:00
    Completed at                         : 04/16/2012 10:07:11
    Number of Candidate SQLs             : 17
    Cumulative Elapsed Time of SQL (s)   : 8
    ```
    
3.  查找发现和建议。
    
    如果 SQL 调优顾问给出建议，请权衡接受该建议的利弊。
    
    以下示例显示 SQL 调优顾问为一条语句找到了可能优于现有计划的计划。该顾问建议实施 SQL 配置文件。
    
    ```
    ------------------------------------------------------------------------
    SQLs with Findings Ordered by Maximum (Profile/Index) Benefit, Object ID
    ------------------------------------------------------------------------
    ob ID  SQL ID        stats profile(benefit) index(benefit) restructure
    ------ ------------- ----- ---------------- -------------- -----------
        82 dqjcc345dd4ak                 58.03%
        72 51bbkcd9zwsjw                                                 2
        81 03rxjf8gb18jg
    
    ------------------------------------------------------------------------
    DETAILS SECTION
    ------------------------------------------------------------------------
     Statements with Results Ordered by Max (Profile/Index) Benefit, Obj ID
    ------------------------------------------------------------------------
    Object ID  : 82
    Schema Name: DBA1
    SQL ID     : dqjcc345dd4ak
    SQL Text   : SELECT status FROM dba_autotask_client WHERE client_name=:1
     
    ------------------------------------------------------------------------
    FINDINGS SECTION (1 finding)
    ------------------------------------------------------------------------
     
    1- SQL Profile Finding (see explain plans section below)
    --------------------------------------------------------
      A potentially better execution plan was found for this statement.
      The SQL profile was not automatically created because the verified
      benefit was too low.
     
      Recommendation (estimated benefit: 58.03%)
      ------------------------------------------
      - Consider accepting the recommended SQL profile.
        execute dbms_sqltune.accept_sql_profile(task_name =>
             'SYS_AUTO_SQL_TUNING_TASK', object_id => 82, replace => TRUE);
     
      Validation results
      ------------------
      The SQL profile was tested by executing its plan and the original 
      plan and measuring their respective execution statistics. A plan 
      may have been only partially executed if the other could be run 
      to completion in less time.
     
                               Original Plan  With SQL Profile  % Improved
                               -------------  ----------------  ----------
      Completion Status:            COMPLETE          COMPLETE
      Elapsed Time(us):               26963              8829      67.25 %
      CPU Time(us):                   27000              9000      66.66 %
      User I/O Time(us):                 25                14         44 %
      Buffer Gets:                      905               380      58.01 %
      Physical Read Requests:             0                 0
      Physical Write Requests:            0                 0
      Physical Read Bytes:                0                 0
      Physical Write Bytes:            7372              7372          0 %
      Rows Processed:                     1                 1
      Fetches:                            1                 1
      Executions:                         1                 1
     
      Notes
      -----
      1. The original plan was first executed to warm the buffer cache.
      2. Statistics for original plan were averaged over next 9 executions.
      3. The SQL profile plan was first executed to warm the buffer cache.
      4. Statistics for the SQL profile plan were averaged over 
         next 9 executions.
    ```
    


> 另请参阅：
> 
> 有关完整的参考信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS73163)。

## 自动 SQL 调优集

自动 SQL 调优集（ASTS）是系统维护的记录，其中包含数据库所见的 SQL 执行计划和 SQL 语句性能指标。

自动索引（automatic indexing）和自动 SQL 计划管理等自动功能需要 ASTS。随着时间的推移，它会积累系统上执行的所有 SQL 语句的信息（包括所有执行计划的详细信息）。

ASTS 与 AWR

ASTS 与 AWR 互为补充。二者都是 Oracle Database 的核心可管理性基础结构组件。

与 AWR 一样，ASTS 也是 SQL 执行计划和 SQL 语句性能指标的历史记录。它与自动工作负载仓库（AWR）不同，因为它不限于消耗大量系统资源的语句。随着时间的推移，ASTS 将包含系统上所见的所有查询的实例。但是，它确实对不可重用语句（如即席查询（ad-hoc query）或使用字面量（literal）而非绑定变量的语句）的收集施加了限制。

ASTS 特别有助于诊断并潜在修正由计划更改引起的 SQL 性能回退（regression）。在这种情况下，更好的计划可能不存在于 AWR 中，但很可能存在于 ASTS 中。这一点很重要，因为例如可以使用 SQL 计划管理（SPM）来定位、测试并强制实施 ASTS 中包含的更好的 SQL 执行计划。自动 SQL 计划管理无需人工干预即可实现整个工作流。

示例 25-4 如何查看 ASTS 中捕获的 SQL 语句

```
CopySelect  sql_text
From  dba_sqlset_Statements
Where  sqlset_name = 'SYS_AUTO_STS';
```

示例 25-5 启用 ASTS 任务

```
CopyBegin
   DBMS_Auto_Task_Admin.Enable(
       Client_Name => 'Auto STS Capture Task',
       Operation => NULL,
       Window_name => NULL);
End;
/
```

示例 25-6 禁用 ASTS 任务

```
CopyBegin
   DBMS_Auto_Task_Admin.Disable(
       Client_Name => 'Auto STS Capture Task',
       Operation => NULL,
       Window_name => NULL);
End;
/
```

示例 25-7 查看任务状态

```
CopySelect Task_Name, Enabled
From   DBA_AutoTask_Schedule_Control
Where  Task_Name = 'Auto STS Capture Task';
```

> 另请参阅：
> 
> 有关以下视图，请参阅 Oracle Database Reference。
> 
> -   [DBA\_AUTOTASK\_SCHEDULE\_CONTROL](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-5DBD6FC0-FBCE-4903-9A96-922C5F269CB6)
> -   [DBA\_AUTOTASK\_SETTINGS](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-EBF23F07-BEC2-4152-8CF6-5A5664FBE0C5)

## 按需运行 SQL 调优顾问

您可以按需运行 SQL 调优顾问。

### 关于按需 SQL 调优

按需 SQL 调优定义为对 SQL 调优顾问的任何调用，只要该调用并非源于自动 SQL 调优任务。

#### 按需 SQL 调优的目的

通常，您调用 SQL 调优顾问来主动运行 ADDM，或者在用户抱怨性能欠佳时被动地调优 SQL 语句。

在主动和被动两种场景下，运行 SQL 调优顾问通常是解决意外 SQL 性能问题的最快方法。

#### 按需 SQL 调优的用户界面

手动运行 SQL 调优顾问的推荐用户界面是 Cloud Control。

##### 使用 Cloud Control 访问 SQL 调优顾问

自动数据库诊断监视器（ADDM）会自动识别高负载 SQL 语句。如果 ADDM 识别出此类语句，则在“建议详细信息”（Recommendation Detail）页面上单击 Schedule/Run SQL Tuning Advisor，以运行 SQL Tuning Advisor。

要使用 SQL 调优顾问手动调优 SQL 语句：

1.  使用适当的凭据登录 Cloud Control。
    
2.  在“目标”（Targets）菜单下，选择“数据库”（Databases）。
    
3.  在数据库目标列表中，选择要管理的 Oracle Database 实例对应的目标。
    
4.  如果提示输入数据库凭据，请输入执行您打算执行的任务所需的最少凭据。
    
5.  在“性能”（Performance）菜单中，单击 SQL，然后选择 SQL Tuning Advisor。
    
    将显示“计划 SQL Tuning Advisor”（Schedule SQL Tuning Advisor）页面。
    
    ![alt=随后是 sql_tuning_advisor_empty.gif 的说明](../.img/tgsql_sql_tuning_advisor_empty.gif)  
    [插图 sql\_tuning\_advisor\_empty.gif 的说明](img_text/sql_tuning_advisor_empty.zh.md)
    


> 另请参阅：
> 
> 要了解如何使用 Cloud Control 配置和运行 SQL 调优顾问，请参阅 [Oracle Database 2 Day + Performance Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TDPPT161)。

##### 按需 SQL 调优的命令行界面

如果 Cloud Control 不可用，则可以使用 `DBMS_SQLTUNE` 包中的过程运行 SQL 调优顾问。

要使用这些 API，用户必须具有 `ADVISOR` 权限。

> 另请参阅：
> 
> 有关完整的参考信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS220)。

#### 按需 SQL 调优的基本任务

本部分介绍使用 `DBMS_SQLTUNE` 包运行 SQL 调优顾问的基本任务。

下图显示使用 PL/SQL API 时的基本工作流。

图 25-12 SQL Tuning Advisor API

![alt=随后是图 25-12 的说明](../.img/tgsql_tgsql_vm_029.png)  
["图 25-12 SQL Tuning Advisor API" 的说明](img_text/tgsql_vm_029.zh.md)

如[图 25-12](sql-tuning-advisor.zh.md)所示，基本过程如下：

1.  准备或创建 SQL 调优顾问的输入。输入可以是以下任一形式：
    
    -   单条 SQL 语句的文本
        
    -   包含一条或多条语句的 SQL 调优集
        
2.  创建 SQL 调优任务。
    
    请参阅“[创建 SQL 调优任务](sql-tuning-advisor.zh.md)”。
    
3.  可选：配置您创建的 SQL 调优任务。
    
    请参阅“[配置 SQL 调优任务](sql-tuning-advisor.zh.md)”。
    
4.  执行 SQL 调优任务。
    
    请参阅“[执行 SQL 调优任务](sql-tuning-advisor.zh.md)”。
    
5.  可选：检查 SQL 调优任务的状态或进度。
    
    “[监视 SQL 调优任务](sql-tuning-advisor.zh.md)”。
    
6.  显示 SQL 调优任务的结果。
    
    “[显示 SQL 调优任务的结果](sql-tuning-advisor.zh.md)”。
    
7.  酌情实施建议。
    


> 另请参阅：
> 
> 要了解如何使用 Cloud Control 调优 SQL，请参阅 [Oracle Database 2 Day + Performance Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TDPPT161)。

### 创建 SQL 调优任务

要创建 SQL 调优任务，请执行 `DBMS_SQLTUNE.CREATE_TUNING_TASK` 函数。

您可以从以下任一来源创建调优任务：

-   单条 SQL 语句的文本
    
-   包含多条语句的 SQL 调优集
    
-   通过 SQL 标识符从共享 SQL 区（shared SQL area）中选择的 SQL 语句
    
-   通过 SQL 标识符从 AWR 中选择的 SQL 语句
    

`scope` 参数是该函数最重要的参数之一。您可以将此参数设置为以下值：

-   `LIMITED`
    
    SQL 调优顾问基于统计检查、访问路径分析和 SQL 结构分析生成建议。不生成 SQL 配置文件建议。
    
-   `COMPREHENSIVE`
    
    SQL 调优顾问执行其在 limited 范围内执行的所有分析，外加 SQL 配置文件分析（SQL profiling）。
    

假设

本教程假设以下条件：

-   您希望以用户 `hr` 的身份进行调优，该用户具有 `ADVISOR` 权限。
    
-   您希望调优以下查询：
    
    ```
    SELECT /*+ ORDERED */ * 
    FROM   employees e, locations l, departments d
    WHERE  e.department_id = d.department_id 
    AND    l.location_id = d.location_id 
    AND    e.employee_id < :bnd;
    ```
    
-   您希望将绑定变量 `100` 传递给上述查询。
    
-   您希望 SQL 调优顾问执行 SQL 配置文件分析。
    
-   您希望任务运行时间不超过 60 秒。
    

要创建 SQL 调优任务：

1.  使用适当的权限将 SQL\*Plus 连接到数据库，然后运行 `DBMS_SQLTUNE.CREATE_TUNING_TASK` 函数。
    
    例如，执行以下 PL/SQL 程序：
    
    ```
    DECLARE
      my_task_name VARCHAR2(30);
      my_sqltext   CLOB;
    BEGIN
      my_sqltext := 'SELECT /*+ ORDERED */ * '                      ||
                    'FROM employees e, locations l, departments d ' ||
                    'WHERE e.department_id = d.department_id AND '  ||
                          'l.location_id = d.location_id AND '      ||
                          'e.employee_id < :bnd';
    
      my_task_name := DBMS_SQLTUNE.CREATE_TUNING_TASK (
              sql_text    => my_sqltext
    ,         bind_list   => sql_binds(anydata.ConvertNumber(100))
    ,         user_name   => 'HR'
    ,         scope       => 'COMPREHENSIVE'
    ,         time_limit  => 60
    ,         task_name   => 'STA_SPECIFIC_EMP_TASK'
    ,         description => 'Task to tune a query on a specified employee'
    );
    END;
    /
    ```
    
2.  可选：查询任务的状态。
    
    以下示例查询当前用户（在此示例中为 `hr`）拥有的所有任务的状态：
    
    ```
    COL TASK_ID FORMAT 999999
    COL TASK_NAME FORMAT a25
    COL STATUS_MESSAGE FORMAT a33
    
    SELECT TASK_ID, TASK_NAME, STATUS, STATUS_MESSAGE
    FROM   USER_ADVISOR_LOG;
    ```
    
    示例输出如下：
    
    ```
    TASK_ID TASK_NAME                 STATUS      STATUS_MESSAGE
    ------- ------------------------- ----------- --------------
        884 STA_SPECIFIC_EMP_TASK     INITIAL
    ```
    
    在上述输出中，`INITIAL` 状态表示任务尚未开始执行。
    


> 另请参阅：
> 
> 要了解 `DBMS_SQLTUNE.CREATE_TUNING_TASK` 函数，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68414)。

### 配置 SQL 调优任务

要在创建调优任务后更改其参数，请执行 `DBMS_SQLTUNE.SET_TUNING_TASK_PARAMETER` 函数。

本教程假设以下条件：

-   您希望使用已授予 `ADVISOR` 权限的用户帐户 `hr` 进行调优。
    
-   您希望调优在“[创建 SQL 调优任务](sql-tuning-advisor.zh.md)”中创建的 `STA_SPECIFIC_EMP_TASK`。
    
-   您希望将 SQL 调优任务可运行的最长时间更改为 300 秒。
    

要配置 SQL 调优任务：

1.  使用适当的权限将 SQL\*Plus 连接到数据库，然后运行 `DBMS_SQLTUNE.SET_TUNING_TASK_PARAMETER` 函数。
    
    例如，执行以下 PL/SQL 程序，将调优任务的时间限制更改为 300 秒：
    
    ```
    BEGIN
      DBMS_SQLTUNE.SET_TUNING_TASK_PARAMETER (
        task_name => 'STA_SPECIFIC_EMP_TASK'
    ,   parameter => 'TIME_LIMIT'
    ,   value     => 300
    );
    END;
    /
    ```
    
2.  可选：验证任务参数是否已更改。
    
    以下示例查询任务 `STA_SPECIFIC_EMP_TASK` 中所有已使用参数的值：
    
    ```
    COL PARAMETER_NAME FORMAT a25 
    COL VALUE FORMAT a15   
    
    SELECT PARAMETER_NAME, PARAMETER_VALUE AS "VALUE"
    FROM   USER_ADVISOR_PARAMETERS
    WHERE  TASK_NAME = 'STA_SPECIFIC_EMP_TASK'
    AND    PARAMETER_VALUE != 'UNUSED'
    ORDER BY PARAMETER_NAME;
    ```
    
    示例输出如下：
    
    ```
    PARAMETER_NAME            VALUE
    ------------------------- ---------------
    DAYS_TO_EXPIRE            30
    DEFAULT_EXECUTION_TYPE    TUNE SQL
    EXECUTION_DAYS_TO_EXPIRE  UNLIMITED
    JOURNALING                INFORMATION
    MODE                      COMPREHENSIVE
    SQL_LIMIT                 -1
    SQL_PERCENTAGE            1
    TARGET_OBJECTS            1
    TEST_EXECUTE              AUTO
    TIME_LIMIT                300
    ```
    

示例 25-8 使用数据库链接调优备用数据库工作负载

从 Oracle Database 12c 第 2 版（12.2）开始，您可以通过在 `database_link_to` 参数中指定数据库链接来调优备用数据库（standby database）工作负载。出于安全原因，Oracle 建议使用私有数据库链接。该链接必须由 `SYS` 拥有，并由特权用户访问。Oracle Database 包含一个名为 `SYS$UMF` 的默认特权用户。

以下程序在备用数据库上发出，演示了针对 `table1` 查询的示例 SQL 调优会话。`database_link_to` 参数指定从备用数据库到主数据库的数据库链接名称。

```
VARIABLE tname VARCHAR2(30);
VARIABLE query VARCHAR2(500);

EXEC :tname := 'my_task';
EXEC :query := 'SELECT /*+ FULL(t)*/ col1 FROM table1 t WHERE col1=9000';

BEGIN 
:tname := DBMS_SQLTUNE.CREATE_TUNING_TASK(
            sql_text         => :query
          , task_name        => :tname
          , database_link_to => 'lnk_to_pri' );
END;
/

EXEC DBMS_SQLTUNE.EXECUTE_TUNING_TASK(:tname);

SELECT DBMS_SQLTUNE.REPORT_TUNING_TASK(:tname) FROM DUAL;

BEGIN
  DBMS_SQLTUNE.ACCEPT_SQL_PROFILE(
    task_name        => :tname
,   name             => 'prof'
,   task_owner       => 'SYS'
,   replace          => TRUE
,   database_link_to => 'lnk_to_pri' );
END;
/
```

请注意，备用数据库不支持 `CREATE_TUNING_TASK` 的 `bind_list` 参数。

> 另请参阅：
> 
> -   “[Active Data Guard 数据库上的 SQL 调优](sql-tuning-advisor.zh.md)”
>     
> -   要了解如何在 Data Guard（数据卫士）环境中执行远程调优，请参阅 [Oracle Data Guard Concepts and Administration](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SBYDB-GUID-07CB190C-C248-4FF5-AB64-EAA9C6D42677)。
>     
> -   有关 `DBMS_SQLTUNE.SET_TUNING_TASK_PARAMETER` 的语法和语义，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68462)。

### 执行 SQL 调优任务

要执行 SQL 调优任务，请使用 `DBMS_SQLTUNE.EXECUTE_TUNING_TASK` 函数。最重要的参数是 `task_name`。

> 注意：
> 
> 您还可以使用 `EXECUTE_TUNING_TASK` API 执行自动调优任务 `SYS_AUTO_SQL_TUNING_TASK`。SQL 调优顾问会执行与自动运行时相同的分析和操作。

假设

本教程假设以下条件：

-   您希望以用户 `hr` 的身份进行调优，该用户具有 `ADVISOR` 权限。
    
-   您希望执行在“[创建 SQL 调优任务](sql-tuning-advisor.zh.md)”中创建的 `STA_SPECIFIC_EMP_TASK`。
    

要执行 SQL 调优任务：

1.  使用适当的权限将 SQL\*Plus 连接到数据库，然后运行 `DBMS_SQLTUNE.EXECUTE_TUNING_TASK` 函数。
    
    例如，执行以下 PL/SQL 程序：
    
    ```
    BEGIN
      DBMS_SQLTUNE.EXECUTE_TUNING_TASK(task_name=>'STA_SPECIFIC_EMP_TASK');
    END;
    /
    ```
    
2.  可选：查询任务的状态。
    
    以下示例查询当前用户（在此示例中为 `hr`）拥有的所有任务的状态：
    
    ```
    COL TASK_ID FORMAT 999999
    COL TASK_NAME FORMAT a25
    COL STATUS_MESSAGE FORMAT a33
    
    SELECT TASK_ID, TASK_NAME, STATUS, STATUS_MESSAGE
    FROM   USER_ADVISOR_LOG;
    ```
    
    示例输出如下：
    
    ```
    TASK_ID TASK_NAME                 STATUS      STATUS_MESSAGE
    ------- ------------------------- ----------- --------------
        884 STA_SPECIFIC_EMP_TASK     COMPLETED
    ```
    


> 另请参阅：
> 
> 有关 `DBMS_SQLTUNE.EXECUTE_TUNING_TASK` 函数的完整参考信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68424)。

### 监视 SQL 调优任务

当您在 Cloud Control 中创建 SQL 调优任务时，无需单独的监视步骤。Cloud Control 会自动显示状态页面。

如果您不使用 Cloud Control，则可以通过查询数据字典和动态性能视图来监视当前正在执行的 SQL 调优任务。下表说明了相关的视图。

表 25-3 DBMS\_SQLTUNE.EXECUTE\_TUNING\_TASK 参数

| 视图                    | 说明                                                                                                                                                                                                                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `USER_ADVISOR_TASKS`    | 显示关于当前用户拥有的任务的信息。该视图为每个任务包含一行。每个任务都有一个对所有者唯一的名称。任务名称仅用于信息目的，且不在任何其他命名空间内强制唯一性。                                                                                                                                   |
| `V$ADVISOR_PROGRESS`    | 显示关于顾问执行进度的信息。                                                                                                                                                                                                                                                                     |

假设

本教程假定以下条件：

-   您以用户 `hr` 的身份进行调优，该用户具有 `ADVISOR` 权限。
    
-   您监视在"[执行 SQL 调优任务](sql-tuning-advisor.zh.md)"中执行的 `STA_SPECIFIC_EMP_TASK`。
    

要监视 SQL 调优任务：

1.  使用适当的权限将 SQL\*Plus 连接到数据库，然后确定任务是正在执行还是已完成。
    
    例如，按如下方式查询 `STA_SPECIFIC_EMP_TASK` 的状态：
    
    ```
    SELECT STATUS 
    FROM   USER_ADVISOR_TASKS
    WHERE  TASK_NAME = 'STA_SPECIFIC_EMP_TASK';
    ```
    
    以下输出显示任务已完成：
    
    ```
    STATUS
    -----------
    EXECUTING
    ```
    
2.  确定正在执行的任务的进度。
    
    以下示例查询任务 ID 为 `884` 的任务的状态：
    
    ```
    VARIABLE my_tid NUMBER;  
    EXEC :my_tid := 884
    COL ADVISOR_NAME FORMAT a20
    COL SOFAR FORMAT 999
    COL TOTALWORK FORMAT 999
    
    SELECT TASK_ID, ADVISOR_NAME, SOFAR, TOTALWORK, 
           ROUND(SOFAR/TOTALWORK*100,2) "%_COMPLETE"
    FROM   V$ADVISOR_PROGRESS
    WHERE  TASK_ID = :my_tid;
    ```
    
    示例输出如下所示：
    
    ```
    TASK_ID ADVISOR_NAME         SOFAR TOTALWORK %_COMPLETE
    ---------- -------------------- ----- --------- ----------
           884 SQL Tuning Advisor       1         2         50
    ```
    


> 另请参阅：
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN30327) 以了解 `V$ADVISOR_PROGRESS` 视图

### 显示 SQL 调优任务的结果

要报告调优任务的结果，请使用 `DBMS_SQLTUNE.REPORT_TUNING_TASK` 函数。

该报告包含 SQL 调优顾问（SQL Tuning Advisor）的所有发现和建议。对于每条建议，报告均提供原理说明和收益，以及实施该建议所需的 SQL 语句。

假设

本教程假定以下条件：

-   您希望以用户 `hr` 的身份进行调优，该用户具有 `ADVISOR` 权限。
    
-   您希望访问在"[执行 SQL 调优任务](sql-tuning-advisor.zh.md)"中执行的 `STA_SPECIFIC_EMP_TASK` 的报告。
    

要查看 SQL 调优任务的报告：

1.  使用适当的权限将 SQL\*Plus 连接到数据库，然后运行 `DBMS_SQLTUNE.REPORT_TUNING_TASK` 函数。
    
    例如，您运行以下语句：
    
    ```
    SET LONG 1000
    SET LONGCHUNKSIZE 1000
    SET LINESIZE 100
    SELECT DBMS_SQLTUNE.REPORT_TUNING_TASK( 'STA_SPECIFIC_EMP_TASK' )
    FROM   DUAL;
    ```
    
    截断后的示例输出如下所示：
    
    ```
    DBMS_SQLTUNE.REPORT_TUNING_TASK('STA_SPECIFIC_EMP_TASK')
    ------------------------------------------------------------------------
    GENERAL INFORMATION SECTION
    ------------------------------------------------------------------------
    Tuning Task Name   : STA_SPECIFIC_EMP_TASK
    Tuning Task Owner  : HR
    Workload Type      : Single SQL Statement
    Execution Count    : 11
    Current Execution  : EXEC_1057
    Execution Type     : TUNE SQL
    Scope              : COMPREHENSIVE
    Time Limit(seconds): 300
    Completion Status  : COMPLETED
    Started at         : 04/22/2012 07:35:49
    Completed at       : 04/22/2012 07:35:50
     
    ------------------------------------------------------------------------
    Schema Name: HR
    SQL ID     : dg7nfaj0bdcvk
    SQL Text   : SELECT /*+ ORDERED */ * FROM employees e, locations l,
                 departments d WHERE e.department_id = d.department_id AND
                 l.location_id = d.location_id AND e.employee_id < :bnd
    Bind Variables :
     1 -  (NUMBER):100
     
    ------------------------------------------------------------------------
    FINDINGS SECTION (4 findings)
    -----------------------------------------------
    ```
    
2.  解释结果。
    

> 另请参阅：
> 
> -   "[使用命令行查看自动 SQL 调优报告](sql-tuning-advisor.zh.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68446) 以获取完整的参考信息
