# 28 SQL 计划管理概述

**SQL 计划管理（SQL plan management）**是一种预防性机制，使优化器（optimizer）能够自动管理执行计划（execution plan），确保数据库仅使用已知或已验证的计划。

## 关于 SQL 计划基线

SQL 计划管理使用一种称为 **SQL 计划基线（SQL plan baseline）** 的机制，它是优化器允许用于某个 SQL 语句的一组已接受计划。

在此上下文中，计划包括优化器重现执行计划所需的全部计划相关信息（例如，SQL 计划标识符、提示（hint）集、绑定值和优化器环境）。基线以一组计划行以及重现计划所需的大纲（outline）来实现。大纲是用于强制采用特定计划的一组优化器提示。

SQL 计划管理的主要组件如下：

-   计划捕获（plan capture）
    
    此组件存储一组 SQL 语句的计划相关信息。
    
-   计划选择（plan selection）
    
    此组件是优化器基于存储的计划历史检测计划变更，并使用 SQL 计划基线选择适当的计划以避免潜在性能回退（performance regression）的能力。
    
-   计划演进（plan evolution）
    
    此组件是将新计划添加到现有 SQL 计划基线（手动或自动）的过程。在典型用例中，数据库只有在验证计划性能良好之后，才会将该计划接受到计划基线中。
    

## SQL 计划管理的用途

SQL 计划管理可防止由计划变更引起的性能回退。

次要目标是优雅地适应诸如新的优化器统计信息（optimizer statistics）或索引之类的变更，只验证并接受可改善性能的计划变更。

> 注：
> 
> 当某个事件已导致不可逆的执行计划变更（例如删除索引）时，SQL 计划基线将无济于事。

### SQL 计划管理的优点

在数据库升级以及系统和数据变更的情况下，SQL 计划管理可以改善或保持 SQL 性能。

具体而言，优点包括：

-   安装新优化器版本的数据库升级通常会导致一小部分 SQL 语句发生计划变更。
    
    大多数计划变更要么带来性能改善，要么不改变性能。但是，某些计划变更可能导致性能回退。SQL 计划基线可显著减少升级可能带来的回退。
    
    升级时，数据库仅使用来自计划基线的计划。数据库会将不在当前基线中的新计划放入保留区（holding area），随后对它们进行评估，以确定它们是否比基线中的当前计划使用更少的资源。如果新计划性能更佳，则数据库会将它们提升（promote）到基线中；否则，数据库不会提升它们。
    
-   持续进行的系统和数据变更可能会影响某些 SQL 语句的计划，从而可能导致性能回退。
    
    SQL 计划基线有助于最大限度地减少性能回退并稳定 SQL 性能。
    
-   部署新的应用程序模块会将新的 SQL 语句引入数据库。
    
    应用程序软件可能会针对新语句使用在标准测试配置中开发的适当 SQL 执行计划。如果系统配置与测试配置差异显著，则数据库可以随着时间的推移演进 SQL 计划基线，以产生更好的性能。
    

> 另请参阅：
> 
> [Oracle Database 升级指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=UPGRD001)，了解如何升级 Oracle 数据库

### SQL 计划基线与 SQL 配置文件之间的差异

SQL 配置文件（SQL profile）和 SQL 计划基线都有助于确保优化器仅使用最优计划，从而改善 SQL 语句的性能。

配置文件和基线在内部都使用提示（hint）实现。但是，这两种机制存在显著差异，包括以下内容：

-   一般而言，SQL 计划基线是主动式的（proactive），而 SQL 配置文件是反应式的（reactive）。
    
    通常，您会在出现重大性能问题之前创建 SQL 计划基线。SQL 计划基线可防止优化器将来使用次优计划。
    
    当您调用 SQL 调优顾问（SQL Tuning Advisor）时，数据库会创建 SQL 配置文件，而您通常只有在 SQL 语句表现出高负载症状之后才会调用该顾问。SQL 配置文件的主要作用在于持续解决导致次优计划的优化器错误。由于 SQL 配置文件机制是反应式的，因此当数据库发生剧烈变更时，它无法保证稳定的性能。
    
    图 28-1 SQL 计划基线与 SQL 配置文件
    
    ![alt=图 28-1 的说明如下](../.img/tgsql_tgsql_vm_028.png)  
    [“图 28-1 SQL 计划基线与 SQL 配置文件”的说明](img_text/tgsql_vm_028.zh.md)
    
-   SQL 计划基线重现特定计划，而 SQL 配置文件则纠正优化器的成本估算。
    
    SQL 计划基线是一组已接受的计划。每个计划都使用一组完全指定特定计划的大纲提示（outline hint）来实现。SQL 配置文件也使用提示来实现，但这些提示并不指定任何特定计划，而是纠正导致次优计划的优化器估算错误。例如，某个提示可以纠正表的基数（cardinality）估算。
    
    由于配置文件不会将优化器约束到任何一个计划，因此 SQL 配置文件比 SQL 计划基线更灵活。例如，初始化参数和优化器统计信息的变更使优化器能够选择更好的计划。
    

Oracle 建议您使用 SQL 调优顾问。这样，您可以遵循该顾问针对 SQL 配置文件和计划基线提出的建议，而不必尝试确定哪种机制最适合每条 SQL 语句。

> 另请参阅：
> 
> -   "[关于优化器提示（Optimizer Hints）](influencing-the-optimizer.zh.md)"
>     
> -   "[管理 SQL 配置文件（SQL Profiles）](managing-sql-profiles.zh.md)"
>     
> -   "[使用 SQL 调优顾问（SQL Tuning Advisor）分析 SQL](sql-tuning-advisor.zh.md)"

## 计划捕获

**SQL 计划捕获（SQL plan capture）**是指在一组 SQL 语句的 SQL 管理基座（SQL Management Base，SMB）中捕获并存储计划相关信息技术。

捕获计划意味着让 SQL 计划管理了解该计划。您可以通过设置初始化参数来配置自动执行初始计划捕获，也可以使用 `DBMS_SPM` 包手动捕获计划。

### 自动初始计划捕获

启用后，数据库会检查已执行的 SQL 语句是否符合自动捕获的条件。

您可以通过将 `OPTIMIZER_CAPTURE_SQL_PLAN_BASELINES` 设置为 `true`（默认值为 `false`）来启用**自动初始计划捕获**。请注意，初始化参数 `OPTIMIZER_USE_SQL_PLAN_BASELINES` 是独立的。例如，如果 `OPTIMIZER_CAPTURE_SQL_PLAN_BASELINES` 为 `true`，则无论 `OPTIMIZER_USE_SQL_PLAN_BASELINES` 为 `true` 还是 `false`，数据库都会创建初始计划基线。

> 另请参阅：
> 
> -   "[计划选择（Plan Selection）](overview-of-sql-plan-management.zh.md)"
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10293)，了解 `OPTIMIZER_USE_SQL_PLAN_BASELINES` 初始化参数

#### 自动初始计划捕获的资格条件

要符合自动计划捕获的条件，已执行的语句必须是可重复的（repeatable），并且不得被任何捕获过滤器排除。

默认情况下，数据库认为所有可重复的 SQL 语句都符合捕获条件，但以下情况除外：

-   未指定 `AS SELECT` 子句的 `CREATE TABLE`
    
-   `DROP TABLE`
    
-   `INSERT INTO ... VALUES`
    

资格条件的第一个检查项是重复执行。如果一条语句的执行次数少于两次，则数据库不会认为其符合 SQL 计划基线的条件。如果一条语句至少执行了两次，那么按定义它就是可重复的，因此数据库会认为它符合进一步检查的条件。

> 注：
> 
> SQL 计划管理不保护那些已使用 `EXPLAIN PLAN` 进行解释但尚未执行的语句。

对于可重复的语句，`DBMS_SPM.CONFIGURE` 过程使您能够创建[自动捕获过滤器（automatic capture filter）](glossary.zh.md)。这样，您可以只捕获所需语句，并排除非关键语句，从而节省 `SYSAUX` 表空间中的空间。非关键查询通常具有以下特征：

-   执行频率不足以达到重要程度
    
-   资源密集程度不高
    
-   复杂程度不足以从 SQL 计划管理中受益
    

对于指定的参数，过滤器要么包括（`allow=>TRUE`）具有指定值的语句的计划，要么排除（`allow=>FALSE`）这些计划。要符合捕获条件，可重复语句不得被任何过滤器排除。`DBMS_SPM.CONFIGURE` 过程支持针对 SQL 文本、解析模式名、模块和操作（action）的过滤器。

任何参数的空值都会移除该过滤器。通过将 `parameter_value=>'%'` 与 `allow=FALSE` 结合使用，您可以过滤掉某个参数的所有值，然后创建单独的过滤器以仅包含指定的值。`DBA_SQL_MANAGEMENT_CONFIG` 视图显示当前过滤器。

> 另请参阅：
> 
> -   "[为自动计划捕获配置过滤器（Configuring Filters for Automatic Plan Capture）](managing-sql-plan-baselines.zh.md)"
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-D855D4B9-D071-4BB2-A554-38479867DE76)，了解有关 `DBMS_SPM.CONFIGURE` 过程的更多信息
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-4E9C3D2A-93B8-49C5-9169-C54A9EB7431C)，了解有关 `DBA_SQL_MANAGEMENT_CONFIG` 视图的更多信息

#### 自动初始计划捕获的计划匹配

如果数据库执行了可重复的 SQL 语句，并且该语句通过了 `DBMS_SPM.CONFIGURE` 过滤器，则数据库会尝试匹配 SQL 计划基线中的计划。

对于自动初始计划捕获，计划匹配算法如下：

-   如果 SQL 计划基线不存在，则优化器会为该语句创建计划历史和 SQL 计划基线，将该语句的初始计划标记为已接受，并将其添加到 SQL 计划基线中。
    
-   如果 SQL 计划基线已存在，则优化器的行为取决于解析（parse）时得出的基于成本的计划：
    
    -   如果此计划与 SQL 计划基线中的计划不匹配，则优化器会将新计划标记为未接受，并将其添加到 SQL 计划基线中。
        
    -   如果此计划与 SQL 计划基线中的计划匹配，则不会向 SQL 计划基线添加任何内容。
        

### 手动计划捕获

在 SQL 计划管理中，**手动计划捕获（manual plan capture）**是指用户发起的将现有计划批量加载（bulk load）到 SQL 计划基线中的操作。

使用 Cloud Control 或 PL/SQL，从[自动工作负载仓库（AWR）](glossary.zh.md)、[SQL 调优集（STS）](glossary.zh.md)、[共享 SQL 区（shared SQL area）](glossary.zh.md)、临时表（staging table）或[存储大纲（stored outline）](glossary.zh.md)加载 SQL 语句的执行计划。

图 28-2 将计划加载到 SQL 计划基线中

![alt=图 28-2 的说明如下](../.img/tgsql_tgsql_vm_007.png)  
[“图 28-2 将计划加载到 SQL 计划基线中”的说明](img_text/tgsql_vm_007.zh.md)

加载行为因批量加载中所表示的每条语句是否已存在 SQL 计划基线而异：

-   如果该语句的基线不存在，则数据库执行以下操作：
    
    1.  为该语句创建计划历史和计划基线
        
    2.  将该语句的初始计划标记为已接受
        
    3.  将该计划添加到新基线中
        
-   如果该语句的基线已存在，则数据库执行以下操作：
    
    1.  将加载的计划标记为已接受
        
    2.  在未验证计划性能的情况下，将该计划添加到该语句的计划基线中
        

手动加载的计划始终被标记为已接受，因为优化器假定管理员手动加载的任何计划都具有可接受的性能。您可以在 `DBMS_SPM.LOAD_PLANS_FROM_%` 函数中将 `enabled` 参数设置为 `NO`，从而在不启用计划的情况下加载计划。

> 另请参阅：
> 
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-74594B3C-6D36-4008-8E2E-20EEB278D0BB)，了解有关 `DBMS_SPM.LOAD_PLANS_FROM_%` 函数的更多信息

## 计划选择

SQL 计划选择是优化器基于存储的计划历史检测计划变更，并使用 SQL 计划基线选择计划以避免潜在性能回退的能力。

当数据库对 SQL 语句执行[硬解析（hard parse）](glossary.zh.md)时，优化器会生成成本最低的计划（best-cost plan）。默认情况下，优化器随后会尝试在该语句的 SQL 计划基线中找到匹配的计划。如果不存在计划基线，则数据库将使用成本最低的计划运行该语句。

如果计划基线已存在，则优化器的行为取决于新生成的计划是否在计划基线中：

-   如果新计划在基线中，则数据库使用找到的计划执行该语句。
    
-   如果新计划不在基线中，则优化器会将新生成的计划标记为未接受，并将其添加到计划历史中。优化器的行为取决于计划基线的内容：
    
    -   如果计划基线中存在固定计划（fixed plan），则优化器使用成本最低的固定计划。
        
    -   如果计划基线中不存在固定计划，则优化器使用成本最低的基线计划。
        
    -   如果计划基线中不存在可重现的计划（例如基线中的每个计划都引用了已删除的索引时可能发生这种情况），则优化器使用新生成的基于成本的计划。
        

图 28-3 SQL 计划选择的决策树

![alt=图 28-3 的说明如下](../.img/tgsql_tgsql_vm_003.png)  
[“图 28-3 SQL 计划选择的决策树”的说明](img_text/tgsql_vm_003.zh.md)

> 另请参阅：
> 
> "[固定计划（Fixed Plans）](overview-of-sql-plan-management.zh.md)"

## 计划演进

一般而言，SQL **计划演进（plan evolution）**是优化器验证新计划并将其添加到现有 SQL 计划基线的过程。

### 计划演进的用途

通常，语句的 SQL 计划基线以一个已接受的计划开始。

但是，某些 SQL 语句在不同条件下使用不同计划执行时性能良好。例如，具有绑定变量（bind variable）且变量值导致不同选择率（selectivity）的 SQL 语句可能有多个最优计划。创建物化视图（materialized view）或索引，或者对表重新分区，可能会使当前计划比其他计划成本更高。

如果新计划从未添加到 SQL 计划基线中，则某些 SQL 语句的性能可能会下降。因此，有时需要将新接受的计划演进到 SQL 计划基线中。计划演进通过在将新计划纳入 SQL 计划基线之前验证其性能来防止性能回退。

### 计划演进的工作原理

计划演进包括验证计划和添加计划两个步骤。

具体而言，计划演进由以下不同的步骤组成：

1.  验证
    
    优化器确保未接受的计划在 SQL 计划基线中的性能至少与已接受的计划相当（称为[计划验证（plan verification）](glossary.zh.md)）。
    
2.  添加
    
    在数据库证明未接受的计划与已接受的计划性能相当之后，数据库会将这些计划添加到基线中。
    

在标准计划演进情形下，优化器按顺序执行上述步骤，因此在优化器验证计划相对于 SQL 计划基线的性能之前，新计划无法被 SQL 计划管理使用。但是，您可以将 SQL 计划管理配置为只执行其中一个步骤而不执行另一个步骤。下图显示了计划演进的可能路径。

图 28-4 计划演进

![alt=图 28-4 的说明如下](../.img/tgsql_tgsql_vm_023.png)  
[“图 28-4 计划演进”的说明](img_text/tgsql_vm_023.zh.md)

### 用于计划演进的 PL/SQL 子程序

`DBMS_SPM` 包提供了用于计划演进的过程和函数。

这些子程序使用任务基础结构。例如，`CREATE_EVOLVE_TASK` 创建演进任务，而 `EXECUTE_EVOLVE_TASK` 执行该任务。所有任务演进子程序的名称中都包含字符串 `EVOLVE_TASK`。

可以按需使用演进过程，也可以配置这些子程序自动运行。自动维护任务 `SYS_AUTO_SPM_EVOLVE_TASK` 在计划的维护窗口（maintenance window）中每天执行。该任务自动执行以下操作：

1.  选择未接受的计划并进行排序以进行验证
    
2.  如果每个计划都满足性能阈值，则接受该计划
    

> 另请参阅：
> 
> -   "[管理 SPM 演进顾问任务（Managing the SPM Evolve Advisor Task）](managing-sql-plan-baselines.zh.md)"
>     
> -   "[手动演进 SQL 计划基线（Evolving SQL Plan Baselines Manually）](managing-sql-plan-baselines.zh.md)"
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS150)，了解 `DBMS_SPM` 包

## SQL 计划管理的存储体系结构

SQL 计划管理基础结构记录已解析语句的签名（signature）以及已接受和未接受的计划。

### SQL 管理基座

SQL 管理基座（SQL Management Base，SMB）是数据字典（data dictionary）中的逻辑资料库。

SMB 包含以下内容：

-   SQL 语句日志，仅包含 SQL ID
    
-   SQL 计划历史，包括 SQL 计划基线
    
-   SQL 配置文件
    
-   SQL 补丁（SQL patch）
    

SMB 存储优化器可用于保持或改善 SQL 性能的信息。

SMB 位于 `SYSAUX` 表空间中，并使用自动段空间管理（automatic segment-space management）。由于 SMB 完全位于 `SYSAUX` 表空间内，因此当该表空间不可用时，数据库不会使用 SQL 计划管理和 SQL 调优功能。

图 28-5 SMB 体系结构

![alt=图 28-5 的说明如下](../.img/tgsql_tgsql_vm_002.png)  
[“图 28-5 SMB 体系结构”的说明](img_text/tgsql_vm_002.zh.md)

> 注：
> 
> 在可插拔数据库（pluggable database，PDB）中使用 SMB 时，数据可见性和特权要求可能有所不同。有关汇总可管理性功能在容器数据库（container database，CDB）中如何工作的表，请参阅 [Oracle Database 管理员指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN13885)。

> 另请参阅：
> 
> [Oracle Database 管理员指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN00203)，了解 `SYSAUX` 表空间

### SQL 语句日志

启用自动 SQL 计划捕获后，**SQL 语句日志（SQL statement log）**包含优化器随着时间的推移所评估语句的签名。

[SQL 签名（SQL signature）](glossary.zh.md)是使用经过规范化（不区分大小写并忽略空白）的 SQL 语句文本计算得出的数值哈希值。优化器解析语句时，会创建签名。

在自动捕获期间，数据库将此签名与 SQL 语句日志（`SQLLOG$`）进行匹配，以确定以前是否见过该签名。如果以前没有见过，则数据库会将该签名添加到日志中。如果签名已在日志中，则数据库确认该语句是[可重复的 SQL 语句（repeatable SQL statement）](glossary.zh.md)。

> 注：
> 
> 如果过滤器排除了某条语句，则其签名也会从日志中排除。

示例 28-1 记录 SQL 语句

此示例说明了数据库如何在语句日志中跟踪语句，并自动为可重复的语句创建基线。对语句日志的初始查询显示没有跟踪到 SQL 语句。查询 `hr.jobs` 中的 `AD_PRES` 之后，日志显示有一条被跟踪的语句。

```
SQL> ALTER SYSTEM SET OPTIMIZER_CAPTURE_SQL_PLAN_BASELINES=true;

System altered.

SQL> SELECT * FROM SQLLOG$;
 
no rows selected
 
SQL> SELECT job_title FROM hr.jobs WHERE job_id = 'AD_PRES';
 
JOB_TITLE
-----------------------------------
President
 
SQL> SELECT * FROM SQLLOG$;
 
 SIGNATURE     BATCH#
---------- ----------
1.8096E+19          1
```

现在，会话执行了另一个 `jobs` 查询。日志显示有两条被跟踪的语句：

```
SQL> SELECT job_title FROM hr.jobs WHERE job_id='PR_REP';
 
JOB_TITLE
-----------------------------------
Public Relations Representative
 
SQL> SELECT * FROM SQLLOG$;
 
 SIGNATURE     BATCH#
---------- ----------
1.7971E+19          1
1.8096E+19          1
```

查询 `DBA_SQL_PLAN_BASELINES` 显示两条语句均不存在基线，因为两条语句都不是可重复的：

```
SQL> SELECT SQL_HANDLE, SQL_TEXT 
  2  FROM DBA_SQL_PLAN_BASELINES 
  3  WHERE SQL_TEXT LIKE 'SELECT job_title%';
 
no rows selected
```

会话第二次执行 `job_id='PR_REP'` 的查询。由于该语句现在可重复，并且启用了自动 SQL 计划捕获，因此数据库为该语句创建了计划基线。`job_id='AD_PRES'` 的查询仅执行过一次，因此它不存在计划基线。

```
SQL> SELECT job_title FROM hr.jobs WHERE job_id='PR_REP';
 
JOB_TITLE
-----------------------------------
Public Relations Representative
 
SQL> SELECT SQL_HANDLE, SQL_TEXT 
  2  FROM DBA_SQL_PLAN_BASELINES 
  3  WHERE SQL_TEXT LIKE 'SELECT job_title%';
 
SQL_HANDLE           SQL_TEXT
-------------------- --------------------
SQL_f9676a330f972dd5 SELECT job_title FRO
                     M hr.jobs WHERE job_
                     id='PR_REP'
```

> 另请参阅：
> 
> -   "[自动初始计划捕获（Automatic Initial Plan Capture）](overview-of-sql-plan-management.zh.md)"
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23714)，了解 `DBA_SQL_PLAN_BASELINES`

### SQL 计划历史

**SQL 计划历史（SQL plan history）** 是所捕获的 SQL 执行计划（execution plan）的集合。历史中既包含 SQL 计划基线（SQL plan baseline），也包含未接受的计划（unaccepted plan）。

在 SQL 计划管理（SQL plan management）中，数据库会为现有的 SQL 计划基线检测新的 SQL 执行计划，并将新计划记录到历史中，以便对其进行演进（验证）。演进由数据库自动发起，或由 DBA 手动发起。

从 Oracle Database 12c 开始，SQL 管理库（SMB）会在 SQL 计划历史中存储所有 SQL 语句的执行计划。`DBMS_XPLAN.DISPLAY_SQL_PLAN_BASELINE` 函数从 SMB 中获取并显示计划。对于 Oracle Database 12c 之前创建的计划，由于 SMB 未存储该计划，该函数必须编译 SQL 语句并生成计划。

> 另请参阅：
>
> -   "[在 SQL 计划基线中显示计划](managing-sql-plan-baselines.zh.md)"
>
> -   参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS70138)，了解 `DBMS_XPLAN.DISPLAY_SQL_PLAN_BASELINE` 函数

#### 已启用计划

已启用计划（enabled plan）是指优化器（optimizer）可以使用（eligible）的计划。

当计划以 `enabled` 参数设置为 `YES`（默认值）载入时，数据库会自动将所产生的 SQL 计划基线标记为已启用，即使这些计划是未接受的。您可以手动将已启用计划更改为[已禁用计划](glossary.zh.md)，这意味着即使该计划已被接受，优化器也无法再使用它。

#### 已接受计划

已接受计划（accepted plan）是指位于某条 SQL 语句的 SQL 计划基线中、因而可供优化器使用的计划。已接受计划包含一组提示（hint）、计划哈希值（plan hash value）以及其他与计划相关的信息。

某条语句的 SQL 计划历史包含所有计划，包括已接受和未接受的计划。在优化器生成计划基线中的第一个已接受计划之后，每一个后续的[未接受计划](glossary.zh.md)都会被添加到计划历史中，等待验证，但不会进入 SQL 计划基线。

#### 固定计划

固定计划（fixed plan）是指被标记为首选（preferred）的已接受计划，因此优化器只考虑基线中的固定计划。固定计划会影响优化器的计划选择过程。

假设某条语句的 SQL 计划基线中存在三个计划。您希望优化器只对其中两个计划给予优先处理。如下图所示，您将这两个计划标记为固定，这样优化器就只会从这两个计划中选择最佳计划，而忽略其他计划。

图 28-6 固定计划

![alt=图 28-6 的说明如下](../.img/tgsql_tgsql_vm_008.png)  
[“图 28-6 固定计划”的说明](img_text/tgsql_vm_008.md)

如果向包含至少一个已启用固定计划的基线添加新计划，那么在您手动将这些新计划声明为固定之前，优化器无法使用它们。
