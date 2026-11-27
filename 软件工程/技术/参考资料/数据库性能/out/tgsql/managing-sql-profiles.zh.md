# 27 管理 SQL 配置文件

在适当时，SQL 调优顾问（SQL Tuning Advisor）会推荐 SQL 配置文件（SQL profile）。您可以使用 `DBMS_SQLTUNE` 实现、修改、删除和传输 SQL 配置文件。

## 关于 SQL 配置文件

**SQL 配置文件（SQL profile）** 是一种数据库对象，包含特定于某个 SQL 语句的辅助统计信息。

从概念上讲，SQL 配置文件之于 SQL 语句，就如同对象级统计信息之于表或索引。当 DBA 调用 SQL 调优顾问（SQL Tuning Advisor）时，便会创建 SQL 配置文件。

> 另请参阅：
> 
> “[关于 SQL 调优顾问](sql-tuning-advisor.zh.md)”

### SQL 配置文件的目的

在对 SQL 语句进行概要分析（profiling）时，SQL 调优顾问使用一组特定的绑定变量（bind variable）值作为输入。

该顾问将优化器（optimizer）的估计值与在数据样本上执行语句片段所获得的值进行比较。当发现显著差异时，SQL 调优顾问将纠正措施捆绑到 SQL 配置文件中，然后建议接受该配置文件。

SQL 配置文件中的纠正统计信息可以改进优化器对[基数（cardinality）](glossary.zh.md)的估计，进而引导优化器选择更佳的执行计划。与改进计划的其他技术相比，SQL 配置文件具有以下优点：

-   与提示（hint）和存储大纲（stored outline）不同，SQL 配置文件不会将优化器绑定到特定的计划或子计划。SQL 配置文件纠正错误的估计，同时让优化器能够灵活地在不同情况下选择最佳计划。
    
-   与提示不同，使用 SQL 配置文件时无需修改应用程序源代码。数据库使用 SQL 配置文件对用户是透明的。
    

> 另请参阅：
> 
> -   “[使用提示影响优化器](influencing-the-optimizer.zh.md)”
>     
> -   “[使用 SQL 调优顾问分析 SQL](sql-tuning-advisor.zh.md)”

### SQL 配置文件的概念

SQL 配置文件是针对查询的辅助统计信息的集合，包括查询中引用的所有表和列。

该配置文件以内部格式存储在数据字典（data dictionary）中。用户界面是 `DBA_SQL_PROFILES` 字典视图。优化器在优化期间使用这些信息来确定最佳计划。

> 另请参阅：
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-1F27F94F-B567-42E1-8AC4-C015F8327610)，了解有关 `DBA_SQL_PROFILES` 的更多信息

#### SQL 配置文件中的统计信息

SQL 配置文件包含一组基数（cardinality）调整，以及其他统计信息。

基数度量基于对 `WHERE` 子句进行抽样，而不是基于统计投影。配置文件使用查询的部分内容来确定估计的基数是否接近实际基数；如果存在不匹配，则使用纠正后的基数。例如，如果存在针对 `SELECT * FROM t WHERE x=5 AND y=10` 的 SQL 配置文件，则该配置文件会存储实际返回的行数。

从 Oracle Database 18c 开始，SQL 调优顾问可以推荐感知 Exadata 的 SQL 配置文件（Exadata-aware SQL profile）。在 Oracle Exadata 数据库机器上，智能扫描（smart scan）的成本取决于系统统计信息 I/O 寻道时间（`ioseektim`）、多块读取计数（`mbrc`）和 I/O 传输速度（`iotfrspeed`）。这些统计信息的值在 Exadata 上通常有所不同，因此会影响计划的选择。如果系统统计信息已过时，并且收集它们可以提高性能，则 SQL 调优顾问会建议接受感知 Exadata 的 SQL 配置文件。

> 另请参阅：
> 
> -   “[永久表统计信息](optimizer-statistics-concepts.zh.md)”
>     
> -   [Oracle Database Performance Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TGSQL-GUID-AC23D691-5C54-4EF9-BF9F-65121F2AFC31)，了解系统统计信息
>     
> -   [Oracle Exadata Database Machine System Overview](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DBMSO-GUID-B978FAD1-5E8D-4518-8BAA-2A06DB3F0883)

#### SQL 配置文件与执行计划

SQL 配置文件包含针对整个语句（而非单个计划）的补充统计信息。配置文件本身并不决定特定计划。

在内部，SQL 配置文件通过使用解决不同类型问题的提示（hint）来实现。这些提示不指定任何特定计划，而是纠正优化器估计算法中导致次优计划的错误。例如，当表的统计信息缺失或过时时，配置文件可以使用 `TABLE_STATS` 提示为表设置对象统计信息。

在选择计划时，优化器有以下信息来源：

-   环境，包含数据库配置、系统统计信息、[绑定变量（bind variable）](glossary.zh.md)值、[优化器统计信息（optimizer statistics）](glossary.zh.md)、数据集等
    
-   SQL 配置文件中的补充统计信息
    

下图显示了 SQL 语句与该语句的 SQL 配置文件之间的关系。优化器使用 SQL 配置文件和环境来生成执行计划。在此示例中，该计划位于该语句的 [SQL 计划基线（SQL plan baseline）](glossary.zh.md)中。

图 27-1 SQL 配置文件

![alt=下面是图 27-1 的说明](../.img/tgsql_pfgrf234.gif)  
[“图 27-1 SQL 配置文件”的说明](img_text/pfgrf234.zh.md)

如果优化器环境或 SQL 配置文件发生变化，则优化器可以创建新的计划。随着表的增长，或索引的创建或删除，SQL 配置文件的计划可能会发生变化。即使相应语句的数据分布或访问路径发生变化，配置文件仍然有效。

通常，您不需要刷新 SQL 配置文件。但是，随着时间的推移，配置文件内容可能会过时。在这种情况下，SQL 语句的性能可能会下降，该语句可能显示为高负载（high-load）SQL 或顶级（top）SQL。此时，自动 SQL 调优（Automatic SQL Tuning）任务会再次将该语句捕获为高负载 SQL。您可以为该语句实施新的 SQL 配置文件。

> 另请参阅：
> 
> -   “[SQL 计划基线与 SQL 配置文件之间的区别](overview-of-sql-plan-management.zh.md)”
>     
> -   “[优化器统计信息简介](optimizer-statistics-concepts.zh.md)”
>     
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF-GUID-D316D545-89E2-4D54-977F-FC97815CD62E)，了解 SQL 提示

#### SQL 配置文件建议

SQL 调优顾问调用自动调优优化器（Automatic Tuning Optimizer）来生成 SQL 配置文件建议。

实施 SQL 配置文件的建议出现在发现（finding）中，该发现显示在 SQL 调优顾问报告的单独部分中。当您实施（或接受）SQL 配置文件时，数据库会创建该配置文件并将其持久存储在数据字典中。但是，SQL 配置文件信息不会通过常规字典视图公开。

示例 27-1 SQL 配置文件建议

在此示例中，数据库为使用多个开销较大的连接的 `SELECT` 语句找到了更好的计划。数据库建议运行 `DBMS_SQLTUNE.ACCEPT_SQL_PROFILE` 来实施该配置文件，这使该语句的运行速度提高了 98.53%。

```
---------------------------------------------------------------------------
FINDINGS SECTION (2 findings)
---------------------------------------------------------------------------
 
1- SQL Profile Finding (see explain plans section below)
--------------------------------------------------------
  A potentially better execution plan was found for this statement. Choose
  one of the following SQL profiles to implement.
 
  Recommendation (estimated benefit: 99.45%)
  ------------------------------------------
  - Consider accepting the recommended SQL profile.
    execute dbms_sqltune.accept_sql_profile(task_name => 'my_task',
            object_id => 3, task_owner => 'SH', replace => TRUE);
 
  Validation results
  ------------------
  The SQL profile was tested by executing both its plan and the original 
  plan and measuring their respective execution statistics. A plan may 
  have been only partially executed if the other could be run to 
  completion in less time.
 
                           Original Plan  With SQL Profile  % Improved
                           -------------  ----------------  ----------
  Completion Status:             PARTIAL          COMPLETE
  Elapsed Time(us):            15467783            226902      98.53 %
  CPU Time(us):                15336668            226965      98.52 %
  User I/O Time(us):                  0                 0
  Buffer Gets:                  3375243             18227      99.45 %
  Disk Reads:                         0                 0
  Direct Writes:                      0                 0
  Rows Processed:                     0               109
  Fetches:                            0               109
  Executions:                         0                 1
 
  Notes
  -----
  1. The SQL profile plan was first executed to warm the buffer cache.
  2. Statistics for the SQL profile plan were averaged over next 3 executions.
```

有时，SQL 调优顾问可能会建议实施使用自动并行度（Automatic Degree of Parallelism，Auto DOP）功能的配置文件。仅当原始计划为串行执行且并行执行可以显著减少长时间运行查询的经过时间（elapsed time）时，才会推荐并行查询配置文件。

当建议使用 Auto DOP 的配置文件时，SQL 调优顾问会在报告中给出对该 SQL 语句使用并行执行的性能开销的详细信息。对于并行执行建议，SQL 调优顾问可能会提供两个 SQL 配置文件建议，一个使用串行执行，一个使用并行执行。

以下示例显示并行查询建议。在此示例中，并行度（degree of parallelism）为 7 时，响应时间显著改善，但代价是资源消耗增加近 25%。您必须判断数据库吞吐量的降低是否值得换取响应时间的改善。

```
Recommendation (estimated benefit: 99.99%)
  ------------------------------------------
  - Consider accepting the recommended SQL profile to use parallel 
    execution for this statement.
    execute dbms_sqltune.accept_sql_profile(task_name => 'gfk_task',
            object_id => 3, task_owner => 'SH', replace => TRUE,
            profile_type => DBMS_SQLTUNE.PX_PROFILE);
 
  Executing this query parallel with DOP 7 will improve its response time
  82.22% over the SQL profile plan. However, there is some cost in enabling
  parallel execution. It will increase the statement's resource 
  consumption by an estimated 24.43% which may result in a reduction of 
  system throughput. Also, because these resources are consumed over a
  much   smaller duration, the response time of concurrent statements 
  might be negatively impacted if sufficient hardware capacity is not 
  available.
 
  The following data shows some sampled statistics for this SQL from the
  past week and projected weekly values when parallel execution is enabled.
 
                                 Past week sampled statistics for this SQL
                                 -----------------------------------------
  Number of executions                                                   0
  Percent of total activity                                            .29
  Percent of samples with #Active Sessions > 2*CPU                       0
  Weekly DB time (in sec)                                            76.51
 
                              Projected statistics with Parallel Execution
                              --------------------------------------------
  Weekly DB time (in sec)                                            95.21
```

> 另请参阅：
> 
> -   “[SQL 概要分析](sql-tuning-advisor.zh.md)”
>     
> -   [Oracle Database VLDB and Partitioning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=VLDBG0103)，了解有关 Auto DOP 的更多信息
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68398)，了解 `DBMS_SQLTUNE.ACCEPT_SQL_PROFILE` 过程

#### SQL 配置文件与 SQL 计划基线

您可以在使用或不使用 SQL 计划管理（SPM）的情况下使用 SQL 配置文件。

SQL 配置文件与 SQL 计划基线之间不存在严格的关系。如果语句在 SQL 计划基线中有多个计划，则 SQL 配置文件很有用，因为它使优化器能够选择基线中成本最低的计划。

> 另请参阅：
> 
> “[SQL 计划管理概述](overview-of-sql-plan-management.zh.md)”

### SQL 配置文件的用户界面

Oracle Enterprise Manager Cloud Control（Cloud Control）通常将 SQL 配置文件作为自动 SQL 调优的一部分来处理。

在命令行中，您可以使用 `DBMS_SQLTUNE` 包管理 SQL 配置文件。要使用这些 API，您必须具有 `ADMINISTER SQL MANAGEMENT OBJECT` 权限。

> 另请参阅：
> 
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS220)，了解有关 `DBMS_SQLTUNE` 包的信息
>     
> -   [Oracle Database 2 Day + Performance Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TDPPT163)，了解如何使用 Cloud Control 管理 SQL 配置文件

### SQL 配置文件的基本任务

基本任务包括接受（实施）SQL 配置文件、修改它、列出它以及删除它。

下图显示了基本工作流程。

图 27-2 管理 SQL 配置文件

![alt=下面是图 27-2 的说明](../.img/tgsql_tgsql_vm_027.png)  
[“图 27-2 管理 SQL 配置文件”的说明](img_text/tgsql_vm_027.zh.md)

通常，您按以下顺序管理 SQL 配置文件：

1.  实施推荐的 SQL 配置文件。
    
    “[实施 SQL 配置文件](managing-sql-profiles.zh.md)”介绍了此任务。
    
2.  获取有关数据库中存储的 SQL 配置文件的信息。
    
    “[列出 SQL 配置文件](managing-sql-profiles.zh.md)”介绍了此任务。
    
3.  可选地，修改已实施的 SQL 配置文件。
    
    “[修改 SQL 配置文件](managing-sql-profiles.zh.md)”介绍了此任务。
    
4.  当不再需要时，删除已实施的 SQL 配置文件。
    
    “[删除 SQL 配置文件](managing-sql-profiles.zh.md)”介绍了此任务。
    

要在另一个数据库上调整 SQL 语句，您可以将 SQL 调优集（SQL tuning set）和 SQL 配置文件一起传输到单独的数据库。“[传输 SQL 配置文件](managing-sql-profiles.zh.md)”介绍了此任务。

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS220)，了解有关 `DBMS_SQLTUNE` 包的信息

## 实施 SQL 配置文件

实施 SQL 配置文件意味着将其持久存储在数据库中。

实施配置文件与接受它相同。必须先接受配置文件，优化器才能在生成计划时将其用作输入。

### 关于 SQL 配置文件实施

根据经验法则，请实施 SQL 调优顾问推荐的 SQL 配置文件。

如果数据库同时推荐索引和 SQL 配置文件，则要么同时使用两者，要么只使用 SQL 配置文件。如果创建索引，则优化器可能需要该配置文件来选择新索引。

在某些情况下，SQL 调优顾问可能会找到改进的串行计划，同时还有一个更好的并行计划。在这种情况下，顾问会同时推荐标准 SQL 配置文件和并行 SQL 配置文件，使您能够为该语句在最佳串行计划和最佳并行计划之间进行选择。仅当响应时间的改善值得吞吐量的降低时，才实施并行计划。

要实施 SQL 配置文件，请执行 `DBMS_SQLTUNE.ACCEPT_SQL_PROFILE` 过程。一些重要的参数如下：

-   `profile_type`
    
    对于不更改并行执行的 SQL 配置文件，请将此参数设置为 `REGULAR_PROFILE`；对于更改并行执行的 SQL 配置文件，请设置为 `PX_PROFLE`。
    
-   `force_match`
    
    此参数控制语句匹配。通常，已接受的 SQL 配置文件通过使用哈希函数生成的 [SQL 签名（SQL signature）](glossary.zh.md)与 SQL 语句相关联。此哈希函数在生成签名之前会将 SQL 语句转换为大写并删除所有多余的空格。因此，同一个 SQL 配置文件适用于所有仅大小写和空格不同的 SQL 语句。
    
    通过将 `force_match` 设置为 `true`，SQL 配置文件还会针对在 `WHERE` 子句中的字面值被绑定变量替换后文本相同的所有 SQL 语句。此设置对于仅使用字面值的应用程序可能很有用，因为它使文本仅在其字面值上有所不同的 SQL 能够共享一个 SQL 配置文件。如果 SQL 文本中同时包含字面值和绑定变量，或者 `force_match` 设置为 `false`（默认值），则 `WHERE` 子句中的字面值不会被绑定变量替换。
    

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS220)，了解有关 `ACCEPT_SQL_PROFILE` 过程的信息

### 实施 SQL 配置文件

要实施 SQL 配置文件，请使用 `DBMS_SQLTUNE.ACCEPT_SQL_PROFILE` 过程。

假设

本教程假设以下情况：

-   SQL 调优顾问任务 `STA_SPECIFIC_EMP_TASK` 包含创建 SQL 配置文件的建议。
    
-   SQL 配置文件的名称是 `my_sql_profile`。
    
-   PL/SQL 块接受使用并行执行的配置文件（`profile_type`）。
    
-   该配置文件使用强制匹配（force matching）。
    

要实施 SQL 配置文件：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  执行 `ACCEPT_SQL_PROFILE` 函数。
    
    例如，执行以下 PL/SQL：
    
    ```
    DECLARE
      my_sqlprofile_name VARCHAR2(30);
    BEGIN
      my_sqlprofile_name := DBMS_SQLTUNE.ACCEPT_SQL_PROFILE ( 
        task_name    => 'STA_SPECIFIC_EMP_TASK'
    ,   name         => 'my_sql_profile'
    ,   profile_type => DBMS_SQLTUNE.PX_PROFILE
    ,   force_match  => true 
    );
    END;
    /
    ```
    

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68398)，了解 `DBMS_SQLTUNE.ACCEPT_SQL_PROFILE` 过程

## 列出 SQL 配置文件

数据字典视图 `DBA_SQL_PROFILES` 将 SQL 配置文件持久存储在数据库中。

配置文件统计信息采用 Oracle Database 内部格式，因此您无法直接查询配置文件。但是，您可以列出配置文件。

要列出 SQL 配置文件：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  查询 `DBA_SQL_PROFILES` 视图。
    
    例如，执行以下查询：
    
    ```
    COLUMN category FORMAT a10
    COLUMN sql_text FORMAT a20
    
    SELECT NAME, SQL_TEXT, CATEGORY, STATUS
    FROM   DBA_SQL_PROFILES;
    ```
    
    示例输出如下所示：
    
    ```
    NAME                           SQL_TEXT             CATEGORY   STATUS
    ------------------------------ -------------------- ---------- --------
    SYS_SQLPROF_01285f6d18eb0000   select promo_name, c DEFAULT    ENABLED
                                   ount(*) c from promo
                                   tions p, sales s whe
                                   re s.promo_id = p.pr
                                   omo_id and p.promo_c
                                   ategory = 'internet'
                                    group by p.promo_na
                                   me order by c desc
    ```
    

> 另请参阅：
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23477)，了解 `DBA_SQL_PROFILES` 视图

## 修改 SQL 配置文件

您可以使用 `ALTER_SQL_PROFILE` 过程的 `attribute_name` 参数修改现有 SQL 配置文件的属性。

`CATEGORY` 属性决定哪些会话可以应用配置文件。通过查询 `DBA_SQL_PROFILES.CATEGORY` 来查看 `CATEGORY` 属性。默认情况下，所有配置文件都位于 `DEFAULT` 类别中，这意味着所有将 `SQLTUNE_CATEGORY` 初始化参数设置为 `DEFAULT` 的会话都可以使用该配置文件。

通过修改 SQL 配置文件的类别，您可以确定哪些会话会受到配置文件创建的影响。例如，通过将类别设置为 `DEV`，只有将 `SQLTUNE_CATEGORY` 初始化参数设置为 `DEV` 的会话才能使用该配置文件。其他会话无法访问该 SQL 配置文件，SQL 语句的执行计划也不会受到该 SQL 配置文件的影响。此技术使您能够在受限环境中测试配置文件，然后再将其提供给其他会话。

本节中的示例假设您希望更改 SQL 配置文件的类别，使其仅由 SQL 配置文件类别设置为 `TEST` 的会话使用，运行该 SQL 语句，然后将配置文件类别更改回 `DEFAULT`。

要修改 SQL 配置文件：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  使用 `ALTER_SQL_PROFILE` 过程设置 `attribute_name`。
    
    例如，执行以下代码将属性 `CATEGORY` 设置为 `TEST`：
    
    ```
    VARIABLE pname my_sql_profile
    BEGIN DBMS_SQLTUNE.ALTER_SQL_PROFILE ( 
       name            =>  :pname
    ,  attribute_name  =>  'CATEGORY'
    ,  value           =>  'TEST'      
    );
    END;
    ```
    
3.  更改当前数据库会话中的初始化参数设置。
    
    例如，执行以下 SQL：
    
    ```
    ALTER SESSION SET SQLTUNE_CATEGORY = 'TEST';
    ```
    
4.  测试已配置（profiled）的 SQL 语句。
    
5.  使用 `ALTER_SQL_PROFILE` 过程设置 `attribute_name`。
    
    例如，执行以下代码将属性 `CATEGORY` 设置为 `DEFAULT`：
    
    ```
    VARIABLE pname my_sql_profile
    BEGIN 
      DBMS_SQLTUNE.ALTER_SQL_PROFILE ( 
         name            =>  :pname
    ,    attribute_name  =>  'CATEGORY'
    ,    value           =>  'DEFAULT'   
    );
    END;
    ```
    

> 另请参阅：
> 
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10257)，了解 `SQLTUNE_CATEGORY` 初始化参数
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68402)，了解 `ALTER_SQL_PROFILE` 过程

## 删除 SQL 配置文件

您可以使用 `DROP_SQL_PROFILE` 过程删除 SQL 配置文件（SQL profile）。

假设

本节假定以下条件：

-   您要删除 `my_sql_profile`。
    
-   如果该名称不存在，您希望忽略所引发的错误。
    

要删除 SQL 配置文件：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  使用 `DBMS_SQLTUNE.DROP_SQL_PROFILE` 过程。
    
    以下示例删除名为 `my_sql_profile` 的配置文件：
    
    ```
    BEGIN
      DBMS_SQLTUNE.DROP_SQL_PROFILE ( 
        name => 'my_sql_profile' 
    );
    END;
    /
    ```
    

> 另请参阅：
> 
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68418)，了解 `DROP_SQL_PROFILE` 过程
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10257)，了解 `SQLTUNE_CATEGORY` 初始化参数

## 传输 SQL 配置文件

您可以将 SQL 配置文件从某个数据库的 `SYS` 模式导出到暂存表（staging table），然后从暂存表将其导入另一个数据库。您可以将 SQL 配置文件传输到同一版本或更高版本中创建的任何 Oracle 数据库。

[表 27-1](managing-sql-profiles.zh.md) 列出了用于管理 SQL 配置文件的主要过程和函数。

表 27-1 用于传输 SQL 配置文件的 API

| 过程或函数            | 说明                                                                 |
| --------------------- | -------------------------------------------------------------------- |
| `CREATE_STGTAB_SQLPROF` | 创建用于将 SQL 配置文件从一个系统复制到另一个系统的暂存表。          |
| `PACK_STGTAB_SQLPROF`   | 将配置文件数据从 `SYS` 模式移入暂存表。                               |
| `UNPACK_STGTAB_SQLPROF` | 使用存储在暂存表中的配置文件数据在本系统上创建配置文件。             |

下图展示了传输 SQL 配置文件的基本工作流程。

图 27-3 传输 SQL 配置文件

![alt=图 27-3 的说明如下](../.img/tgsql_tgsql_vm_066.png)  
[“图 27-3 传输 SQL 配置文件”的说明](img_text/tgsql_vm_066.md)

假设

本教程假定以下条件：

-   您要将 `my_profile` 从生产数据库传输到测试数据库。
    
-   您要在 `dba1` 模式中创建暂存表。
    

要传输 SQL 配置文件：

1.  使用适当的权限将 SQL\*Plus 连接到数据库，然后使用 `CREATE_STGTAB_SQLPROF` 过程创建用于存放 SQL 配置文件的暂存表。
    
    以下示例在 `dba1` 模式中创建 `my_staging_table`：
    
    ```
    BEGIN
      DBMS_SQLTUNE.CREATE_STGTAB_SQLPROF ( 
        table_name  => 'my_staging_table'
    ,   schema_name => 'dba1' 
    );
    END;
    /
    ```
    
2.  使用 `PACK_STGTAB_SQLPROF` 过程将 SQL 配置文件导出到暂存表。
    
    以下示例使用 SQL 配置文件 `my_profile` 填充 `dba1.my_staging_table`：
    
    ```
    BEGIN
      DBMS_SQLTUNE.PACK_STGTAB_SQLPROF (  
        profile_name         => 'my_profile'
    ,   staging_table_name   => 'my_staging_table'
    ,   staging_schema_owner => 'dba1' 
    );
    END;
    /
    ```
    
3.  将暂存表移动到您计划解包 SQL 配置文件的数据库。
    
    使用您选择的实用程序移动该表。例如，使用 Oracle 数据泵（Data Pump）或数据库链接。
    
4.  在您计划导入 SQL 配置文件的数据库上，使用 `UNPACK_STGTAB_SQLPROF` 从暂存表解包 SQL 配置文件。
    
    以下示例说明如何解包暂存表中的 SQL 配置文件：
    
    ```
    BEGIN
      DBMS_SQLTUNE.UNPACK_STGTAB_SQLPROF(
         replace            => true
    ,    staging_table_name => 'my_staging_table'
    );
    END;
    /
    ```
    

> 另请参阅：
> 
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS220)，了解有关 `DBMS_SQLTUNE` 的完整参考信息
>     
> -   [Oracle Database 工具](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SUTIL100)，了解如何使用 Oracle 数据泵（Data Pump）
