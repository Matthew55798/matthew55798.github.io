## 显示 SQL 计划基线中的计划

要查看特定语句的 SQL 计划基线中存储的计划，请使用 `DBMS_XPLAN.DISPLAY_SQL_PLAN_BASELINE` 函数。

该函数使用存储在计划历史（plan history）中的计划信息来显示计划。下表说明了 `DBMS_XPLAN.DISPLAY_SQL_PLAN_BASELINE` 的相关参数。

表 29-4 DBMS\_XPLAN.DISPLAY\_SQL\_PLAN\_BASELINE 参数

| 函数参数 | 说明 |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `sql_handle`       | 语句的 SQL 句柄。通过在 `PLAN_NAME` 列上连接 `V$SQL.SQL_PLAN_BASELINE` 和 `DBA_SQL_PLAN_BASELINES` 视图来检索 SQL 句柄。 |
| `plan_name`        | 语句的计划名称。 |

本节说明如何从命令行显示基线中的计划。如果使用 Cloud Control，则从 [图 29-1](managing-sql-plan-baselines.zh.md) 所示的 SQL 计划基线子页面显示计划基线。

要显示 SQL 计划基线中的计划：

1.  使用适当的权限将 SQL\*Plus 连接到数据库，然后获取要显示其计划的查询的 SQL ID。
    
    例如，假设存在一个针对 SQL ID 为 `31d96zzzpcys9` 的 `SELECT` 语句的 SQL 计划基线。
    
2.  按 SQL ID 查询计划。
    
    以下查询显示 SQL ID 为 `31d96zzzpcys9` 的语句的执行计划：
    
    ```
    SELECT PLAN_TABLE_OUTPUT
    FROM   V$SQL s, DBA_SQL_PLAN_BASELINES b, 
           TABLE(
           DBMS_XPLAN.DISPLAY_SQL_PLAN_BASELINE(b.sql_handle,b.plan_name,'basic') 
           ) t
    WHERE  s.EXACT_MATCHING_SIGNATURE=b.SIGNATURE
    AND    b.PLAN_NAME=s.SQL_PLAN_BASELINE
    AND    s.SQL_ID='31d96zzzpcys9';
    ```
    
    示例查询结果如下：
    
    ```
    PLAN_TABLE_OUTPUT
    ------------------------------------------------------------------------
     
    ------------------------------------------------------------------------
    SQL handle: SQL_513f7f8a91177b1a
    SQL text: select * from hr.employees where employee_id=100
    ------------------------------------------------------------------------

    ------------------------------------------------------------------------
    Plan name: SQL_PLAN_52gvzja8jfysuc0e983c6         Plan id: 3236529094
    Enabled: YES     Fixed: NO      Accepted: YES     Origin: AUTO-CAPTURE
    ------------------------------------------------------------------------
     
    Plan hash value: 3236529094
     
    -----------------------------------------------------
    | Id  | Operation                   | Name          |
    -----------------------------------------------------
    |   0 | SELECT STATEMENT            |               |
    |   1 |  TABLE ACCESS BY INDEX ROWID| EMPLOYEES     |
    |   2 |   INDEX UNIQUE SCAN         | EMP_EMP_ID_PK |
    -----------------------------------------------------
    ```
    
    结果显示，SQL ID 为 `31d96zzzpcys` 的计划名为 `SQL_PLAN_52gvzja8jfysuc0e983c6`，并且是自动捕获的。
    

> 另请参阅：
> 
> -   "[SQL 管理库（SMB）](overview-of-sql-plan-management.zh.md)"
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS378)，了解 `DISPLAY_SQL_PLAN_BASELINE` 函数使用的其他参数

## 加载 SQL 计划基线

使用 `DBMS_SPM`，您可以启动将一组现有计划批量加载到 SQL 计划基线中的操作。

### 关于加载 SQL 计划基线

`DBMS_SPM` 包使您能够从多个来源加载计划。

本任务的目标是从以下来源加载计划：

-   AWR
    
    从自动工作负载仓库（AWR）快照中加载计划。您必须指定快照范围的开始和结束。可选地，您可以应用过滤器，仅加载满足指定条件的计划。默认情况下，优化器会在数据库下次执行 SQL 语句时使用加载的计划。
    
-   共享 SQL 区
    
    直接从共享 SQL 区（shared SQL area）加载语句的计划，共享 SQL 区位于 SGA 的系统全局区（SGA）共享池（shared pool）中。通过对模块名称、模式（schema）或 SQL ID 应用过滤器，您可以确定要捕获的 SQL 语句或一组 SQL 语句。优化器会在数据库下次执行 SQL 语句时使用这些计划。
    
    当应用程序 SQL 已使用提示（hint）手工调优时，直接从共享 SQL 区加载计划非常有用。由于您可能无法修改 SQL 以加入提示，填充 SQL 计划基线可确保应用程序 SQL 使用最佳计划。
    
-   SQL 调优集（STS）
    
    将 SQL 工作负载的计划捕获到 STS 中，然后将计划加载到 SQL 计划基线中。优化器会在数据库下次执行 SQL 语句时使用这些计划。从 STS 批量加载执行计划是防止数据库升级后出现计划回归（plan regression）的有效方法。
    
-   暂存表
    
    使用 `DBMS_SPM` 包定义暂存表（staging table），使用 `DBMS_SPM.PACK_STGTAB_BASELINE` 将基线复制到暂存表中，并使用 Oracle 数据泵（Data Pump）将该表传输到另一数据库。在目标数据库上，使用 `DBMS_SPM.UNPACK_STGTAB_BASELINE` 从暂存表解包计划，并将基线放入 SMB 中。
    
    一个用例是：新应用程序模块将新的 SQL 语句引入数据库。供应商可以随应用程序软件附带针对新 SQL 的 SQL 计划基线。这样，新 SQL 将使用在标准测试配置下已知可提供最佳性能的计划。或者，如果您在内部开发或测试应用程序，则可以从测试数据库导出正确的计划，并将其导入生产数据库。
    
-   存储概要
    
    将存储概要（stored outline）迁移到 SQL 计划基线。迁移后，您可以在保持与使用存储概要时相同的计划稳定性（plan stability）的同时，使用 SQL 计划管理（SPM）提供的更高级功能，例如计划演进（plan evolution）。参见。
    

> 另请参阅：
> 
> -   "[将存储概要迁移到 SQL 计划基线](migrating-stored-outlines.zh.md)"
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68172)，了解 `DBMS_SPM.PACK_STGTAB_BASELINE` 函数

### 从 AWR 加载计划

本主题说明如何使用 PL/SQL 从 AWR 加载计划。

使用 `DBMS_SPM` 包的 `LOAD_PLANS_FROM_AWR` 函数加载计划。下表说明了该函数的部分参数。

表 29-5 LOAD\_PLANS\_FROM\_AWR 参数

| 函数参数 | 说明 |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `begin_snap`       | 范围内开始快照的编号。必填。 |
| `end_snap`         | 范围内结束快照的编号。必填。 |
| `basic_filter`     | 应用于 AWR 的过滤器，仅选择符合条件的计划进行加载。默认值为 null，表示选择 AWR 中的所有计划。该过滤器可以采用任何可针对 `DBA_HIST_SQLTEXT.SQL_TEXT` 列指定的 `WHERE` 子句谓词形式。示例为 `basic_filter => 'sql_text like ''SELECT /*LOAD_STS*/%'''`。 |
| `fixed`            | 默认值 `NO` 表示加载的计划用作非固定计划（nonfixed plan）。`YES` 表示加载的计划为固定计划（fixed plan）。[“计划选择”](overview-of-sql-plan-management.zh.md)说明，优化器会选择计划基线中的固定计划，而不是非固定计划。 |

本节说明如何使用命令行加载计划。在 Cloud Control 中，转到 SQL 计划基线子页面（如 [图 29-1](managing-sql-plan-baselines.zh.md) 所示），并单击 Load 以从 AWR 加载计划基线。

本教程假定以下条件：

-   您希望将以下查询的计划加载到 SMB 中：
    
    ```
    SELECT /*LOAD_AWR*/ *
    FROM   sh.sales
    WHERE  quantity_sold > 40
    ORDER BY prod_id;
    ```
    
-   您希望加载的计划为非固定计划。
    
-   用户 `sh` 具有查询 `DBA_HIST_SNAPSHOT` 和 `DBA_SQL_PLAN_BASELINES`、执行 `DBMS_WORKLOAD_REPOSITORY.CREATE_SNAPSHOT` 以及执行 `DBMS_SPM.LOAD_PLANS_FROM_AWR` 的权限。
    

要从共享 SQL 区加载计划：

1.  使用适当的权限登录数据库，然后查询最近的 3 个 AWR 快照。
    
    例如，按如下方式查询 `DBA_HIST_SNAPSHOT`：
    
    ```
    SELECT *
    FROM   (SELECT SNAP_ID, SNAP_LEVEL, 
                   TO_CHAR(BEGIN_INTERVAL_TIME, 'DD/MM/YY HH24:MI:SS') BEGIN
            FROM   DBA_HIST_SNAPSHOT
            ORDER BY SNAP_ID DESC)
    WHERE   ROWNUM <= 3;
    
       SNAP_ID SNAP_LEVEL BEGIN
    ---------- ---------- -----------------
           212	    1 10/12/15 06:00:02
           211	    1 10/12/15 05:00:11
           210	    1 10/12/15 04:00:59
    ```
    
2.  查询 `sh.sales`，使用 `LOAD_AWR` 标记来标识 SQL 语句。
    
    例如，使用以下查询：
    
    ```
    SELECT /*LOAD_AWR*/ *
    FROM   sh.sales
    WHERE  quantity_sold > 40
    ORDER BY prod_id;
    ```
    
3.  生成一个新的 AWR 快照。
    
    例如，使用以下程序：
    
    ```
    EXEC DBMS_WORKLOAD_REPOSITORY.CREATE_SNAPSHOT;
    ```
    
4.  查询最近的 3 个 AWR 快照，以确认已生成新的快照。
    
    例如，按如下方式查询 `DBA_HIST_SNAPSHOT`：
    
    ```
    SELECT *
    FROM   (SELECT SNAP_ID, SNAP_LEVEL, 
                   TO_CHAR(BEGIN_INTERVAL_TIME, 'DD/MM/YY HH24:MI:SS') BEGIN
            FROM   DBA_HIST_SNAPSHOT
            ORDER BY SNAP_ID DESC)
    WHERE   ROWNUM <= 3;
    
       SNAP_ID SNAP_LEVEL BEGIN
    ---------- ---------- -----------------
           213	    1 10/12/15 06:24:53
           212	    1 10/12/15 06:00:02
           211	    1 10/12/15 05:00:11
    ```
    
5.  从 AWR 加载最近 2 个快照的计划。
    
    例如，在 SQL\*Plus 中执行 `LOAD_PLANS_FROM_AWR` 函数，以加载从快照 `212` 到 `213` 的计划：
    
    ```
    VARIABLE v_plan_cnt NUMBER
    EXEC :v_plan_cnt := DBMS_SPM.LOAD_PLANS_FROM_AWR(begin_snap => 212, end_snap => 213);
    ```
    
    在前面的示例中，变量 `v_plan_cnt` 包含已加载的计划数。
    
6.  查询数据字典，以确保计划已加载到 `LOAD_AWR` 语句的基线中。
    
    以下语句查询 `DBA_SQL_PLAN_BASELINES`（包含示例输出）：
    
    ```
    COL SQL_HANDLE FORMAT a20
    COL SQL_TEXT FORMAT a20
    COL PLAN_NAME FORMAT a30
    COL ORIGIN FORMAT a20
    
    SELECT SQL_HANDLE, SQL_TEXT, PLAN_NAME,
           ORIGIN, ENABLED, ACCEPTED
    FROM   DBA_SQL_PLAN_BASELINES
    WHERE SQL_TEXT LIKE '%LOAD_AWR%';
    
    SQL_HANDLE           SQL_TEXT          PLAN_NAME                  ORIGIN       ENA ACC
    -------------------- ----------------- -------------------------- -----------  --- ---
    SQL_495d29c5f4612cda SELECT /*LOAD_AWR SQL_PLAN_4kr99sru62b6u54bc MANUAL-LOAD- YES YES
                         */ * FROM         8843                       FROM-AWR 
                         sh.sales WHERE  
                         quantity_sold 
                         > 40
                         ORDER BY prod_id
    ```
    
    输出显示该计划已被接受，这意味着它位于该语句的计划基线中。此外，来源（origin）为 `MANUAL-LOAD-FROM-AWR`，这意味着该语句是从 AWR 手动加载的，而不是自动捕获的。
    

> 另请参阅：
> 
> -   "[固定计划](overview-of-sql-plan-management.zh.md)"
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS150)，了解如何使用 `DBMS_SPM.LOAD_PLANS_FROM_AWR` 函数
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23714)，详细了解 `DBA_SQL_PLAN_BASELINES` 视图

### 从共享 SQL 区加载计划

本主题说明如何使用 PL/SQL 从共享 SQL 区（也称为游标缓存（cursor cache））加载计划。

使用 `DBMS_SPM` 包的 `LOAD_PLANS_FROM_CURSOR_CACHE` 函数加载计划。下表说明了该函数的部分参数。

表 29-6 LOAD\_PLANS\_FROM\_CURSOR\_CACHE 参数

| 函数参数 | 说明 |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sql_id`           | SQL 语句标识符。标识共享 SQL 区中的一条 SQL 语句。 |
| `fixed`            | 默认值 `NO` 表示加载的计划用作非固定计划。`YES` 表示加载的计划为固定计划。[“计划选择”](overview-of-sql-plan-management.zh.md)说明，优化器会选择计划基线中的固定计划，而不是非固定计划。 |

本节说明如何使用命令行加载计划。在 Cloud Control 中，转到 SQL 计划基线子页面（如 [图 29-1](managing-sql-plan-baselines.zh.md) 所示），并单击 Load 以从共享 SQL 区加载计划基线。

本教程假定以下条件：

-   您已执行以下查询：
    
    ```
    SELECT /*LOAD_CC*/ *
    FROM   sh.sales
    WHERE  quantity_sold > 40
    ORDER BY prod_id;
    ```
    
-   您希望加载的计划为非固定计划。
    

要从共享 SQL 区加载计划：

1.  使用适当的权限将 SQL\*Plus 连接到数据库，然后确定共享 SQL 区中相关语句的 SQL ID。
    
    例如，查询 `V$SQL` 以获取 `sh.sales` 查询的 SQL ID（包含示例输出）：
    
    ```
    SELECT   SQL_ID, CHILD_NUMBER AS "Child Num",
             PLAN_HASH_VALUE AS "Plan Hash",
             OPTIMIZER_ENV_HASH_VALUE AS "Opt Env Hash"
    FROM     V$SQL
    WHERE    SQL_TEXT LIKE 'SELECT /*LOAD_CC*/%';
     
    SQL_ID         Child Num  Plan Hash Opt Env Hash
    ------------- ---------- ---------- ------------
    27m0sdw9snw59          0 1421641795   3160571937
    ```
    
    前面的输出显示该语句的 SQL ID 为 `27m0sdw9snw59`。
    
2.  将指定语句的计划加载到 SQL 计划基线中。
    
    例如，在 SQL\*Plus 中执行 `LOAD_PLANS_FROM_CURSOR_CACHE` 函数，以加载 SQL ID 为 `27m0sdw9snw59` 的语句的计划：
    
    ```
    VARIABLE v_plan_cnt NUMBER
    BEGIN
      :v_plan_cnt:=DBMS_SPM.LOAD_PLANS_FROM_CURSOR_CACHE( 
        sql_id => '27m0sdw9snw59');
    END;
    ```
    
    在前面的示例中，变量 `v_plan_cnt` 包含已加载的计划数。
    
3.  查询数据字典，以确保计划已加载到该语句的基线中。
    
    以下语句查询 `DBA_SQL_PLAN_BASELINES`（包含示例输出）：
    
    ```
    SELECT SQL_HANDLE, SQL_TEXT, PLAN_NAME,
           ORIGIN, ENABLED, ACCEPTED
    FROM   DBA_SQL_PLAN_BASELINES;
     
    SQL_HANDLE            SQL_TEXT             PLAN_NAME      ORIGIN              ENA ACC
    --------------------- -------------------- -------------- ------------------- --- ---
    SQL_a8632bd857a4a25e  SELECT /*LOAD_CC*/   SQL_PLAN_gdkvz MANUAL-LOAD-FROM-CC YES YES
                          *                    fhrgkda71694fc
                          FROM sh.sales        6b
                          WHERE quantity_sold
                          > 40                           
                          ORDER BY prod_id
    ```
    
    输出显示该计划已被接受，这意味着它位于该语句的计划基线中。此外，来源为 `MANUAL-LOAD-FROM-CC`，这意味着该语句是从共享 SQL 区手动加载的，而不是自动捕获的。
    

> 另请参阅：
> 
> -   "[固定计划](overview-of-sql-plan-management.zh.md)"
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS150)，了解如何使用 `DBMS_SPM.LOAD_PLANS_FROM_CURSOR_CACHE` 函数
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23714)，详细了解 `DBA_SQL_PLAN_BASELINES` 视图

### 从 SQL 调优集加载计划

**SQL 调优集**（STS）是一种数据库对象，包含一条或多条 SQL 语句、执行统计信息和执行上下文。本主题说明如何从 STS 加载计划。

使用 `DBMS_SPM.LOAD_PLANS_FROM_SQLSET` 函数或 Cloud Control 加载计划。下表说明了该函数的部分参数。

表 29-7 LOAD\_PLANS\_FROM\_SQLSET 参数

| 函数参数 | 说明 |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sqlset_name`      | 将其中的计划加载到 SQL 计划基线的 STS 的名称。 |
| `basic_filter`     | 应用于 STS 的过滤器，仅选择符合条件的计划进行加载。该过滤器可以采用任何可针对视图 `DBA_SQLSET_STATEMENTS` 指定的 `WHERE` 子句谓词形式。示例为 `basic_filter => 'sql_text like ''SELECT /*LOAD_STS*/%'''`。 |
| `fixed`            | 默认值 `NO` 表示加载的计划用作非固定计划。`YES` 表示加载的计划为固定计划。[“计划选择”](overview-of-sql-plan-management.zh.md)说明，优化器会选择计划基线中的固定计划，而不是非固定计划。 |

本节说明如何从命令行加载计划。在 Cloud Control 中，转到 SQL 计划基线子页面（如 [图 29-1](managing-sql-plan-baselines.zh.md) 所示），并单击 Load 以从 SQL 调优集加载计划基线。

假设条件

本教程假定以下条件：

-   您希望加载的计划为非固定计划。
    
-   您已执行以下查询：
    
    ```
    SELECT /*LOAD_STS*/ *
    FROM   sh.sales
    WHERE  quantity_sold > 40
    ORDER BY prod_id;
    ```
    
-   您已将计划从共享 SQL 区加载到名为 `SPM_STS` 的 SQL 调优集中，该调优集由用户 `SPM` 所有。
    
-   操作完成后，您希望使用 `DBMS_SQLTUNE.DROP_SQLSET`（而不是等效的 D`BMS_SQLSET.DROP_SQLSET`）删除该 STS。
    

要从 SQL 调优集加载计划：

1.  使用适当的权限将 SQL\*Plus 连接到数据库，然后验证 SQL 调优集中有哪些计划。
    
    例如，按 STS 名称查询 `DBA_SQLSET_STATEMENTS`（包含示例输出）：
    
    ```
    SELECT SQL_TEXT
    FROM   DBA_SQLSET_STATEMENTS
    WHERE  SQLSET_NAME = 'SPM_STS';
     
    SQL_TEXT
    --------------------
    SELECT /*LOAD_STS*/
    *
    FROM sh.sales
    WHERE quantity_sold
    > 40
    ORDER BY prod_id
    ```
    
    输出显示 `select /*LOAD_STS*/` 语句的计划位于 STS 中。
    
2.  将计划从 STS 加载到 SQL 计划基线中。
    
    例如，在 SQL\*Plus 中按如下方式执行该函数：
    
    ```
    VARIABLE v_plan_cnt NUMBER
    EXECUTE :v_plan_cnt := DBMS_SPM.LOAD_PLANS_FROM_SQLSET( -
               sqlset_name  => 'SPM_STS', -
               basic_filter => 'sql_text like ''SELECT /*LOAD_STS*/%''' );
    ```
    
    `basic_filter` 参数指定一个 `WHERE` 子句，仅加载所关注查询的计划。变量 `v_plan_cnt` 存储从 STS 加载的计划数。
    
3.  查询数据字典，以确保计划已加载到该语句的基线中。
    
    以下语句查询 `DBA_SQL_PLAN_BASELINES` 视图（包含示例输出）。
    
    ```
    SQL> SELECT SQL_HANDLE, SQL_TEXT, PLAN_NAME,
      2         ORIGIN, ENABLED, ACCEPTED
      3  FROM   DBA_SQL_PLAN_BASELINES;
    
    SQL_HANDLE            SQL_TEXT        PLAN_NAME        ORIGIN               ENA ACC
    --------------------- --------------- ---------------- -------------------- --- ---
    SQL_a8632bd857a4a25e  SELECT          SQL_PLAN_ahstb   MANUAL-LOAD-FROM-STS YES YES
                          /*LOAD_STS*/*   v1bu98ky1694fc6b
                          FROM sh.sales
                          WHERE 
                          quantity_sold 
                          > 40 ORDER BY                    
                          prod_id
    ```
    
    输出显示该计划已被接受，这意味着它位于计划基线中。此外，来源为 `MANUAL-LOAD-FROM-STS`，这意味着该计划是从 SQL 调优集手动加载的，而不是自动捕获的。
    
4.  可选：删除 STS。
    
    例如，按如下方式执行 `DBMS_SQLTUNE.DROP_SQLSET` 以删除 `SPM_STS` 调优集：
    
    ```
    EXEC SYS.DBMS_SQLTUNE.DROP_SQLSET( sqlset_name  => 'SPM_STS', -
                                       sqlset_owner => 'SPM' );
    ```
    

> 另请参阅：
> 
> -   "[SQL 调优集的命令行界面](managing-sql-tuning-sets.zh.md)"
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23470)，了解 `DBA_SQL_PLAN_BASELINES` 视图
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68170)，了解 `DBMS_SPM.LOAD_PLANS_FROM_SQLSET` 函数

### 从暂存表加载计划

您可能希望将最佳计划从源数据库传输到另一目标数据库。

例如，您可能已在测试数据库上研究了一组计划，并确认它们运行良好。然后，您可能希望将这些计划加载到生产数据库中。

暂存表是一种表，在其存在期间存储计划，以便在您解包计划时计划不会从表中消失。使用 `DBMS_SPM.CREATE_STGTAB_BASELINE` 过程创建暂存表。要打包（pack，向其中插入行）和解包（unpack，从中提取行）暂存表，请使用 `DBMS_SPM` 包的 `PACK_STGTAB_BASELINE` 和 `UNPACK_STGTAB_BASELINE` 函数。Oracle 数据泵（Data Pump）导入和导出使您能够将暂存表复制到另一数据库。

图 29-3 从暂存表加载计划

![alt=下面是图 29-3 的说明](.img/tgsql_tgsql_vm_006.png)  
[“图 29-3 从暂存表加载计划”的说明](img_text/tgsql_vm_006.zh.md)

使用 `DBMS_SPM` 包的 `PACK_STGTAB_BASELINE` 函数导出计划，然后使用 `UNPACK_STGTAB_BASELINE` 导入这些计划。下表说明了部分函数参数。

表 29-8 PACK\_STGTAB\_BASELINE 和 UNPACK\_STGTAB\_BASELINE 参数

| 函数参数 | 说明 |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `table_name`       | 指定要导入或导出的表。 |
| `origin`           | SQL 计划基线的来源。这些过程接受 `DBA_SQL_PLAN_BASELINES.ORIGIN` 的所有可能值作为 `origin` 参数。例如，`origin` 参数允许使用 `MANUAL-LOAD-FROM-STS`、`MANUAL-LOAD-FROM-AWR` 和 `MANUAL-LOAD-FROM-CC`。 |

本教程假定以下条件：

-   您希望在源数据库中创建名为 `stage1` 的暂存表。
    
-   您希望将用户 `spm` 拥有的所有计划加载到暂存表中。
    
-   您希望将暂存表传输到目标数据库。
    
-   您希望将 `stage1` 中的计划加载为固定计划。
    

要将一组 SQL 计划基线从一个数据库传输到另一个数据库：

1.  使用适当的权限将 SQL\*Plus 连接到源数据库，然后使用 `CREATE_STGTAB_BASELINE` 过程创建暂存表。
    
    以下示例创建名为 `stage1` 的暂存表：
    
    ```
    BEGIN
      DBMS_SPM.CREATE_STGTAB_BASELINE (
        table_name => 'stage1');
    END;
    /
    ```
    
2.  在源数据库上，将您要从 SQL 管理库导出的 SQL 计划基线打包到暂存表中。
    
    以下示例将用户 `spm` 创建的已启用计划基线打包到暂存表 `stage1` 中。使用计划名称（`plan_name`）、SQL 句柄（`sql_handle`）或任何其他计划条件选择 SQL 计划基线。`table_name` 参数是必填的。
    
    ```
    DECLARE
      v_plan_cnt NUMBER;
    BEGIN
      v_plan_cnt := DBMS_SPM.PACK_STGTAB_BASELINE (
        table_name => 'stage1'
    ,   enabled    => 'yes'
    ,   creator    => 'spm'
    );
    END;
    /
    ```
    
3.  使用 Oracle 数据泵（Data Pump）导出将暂存表 `stage1` 导出到转储文件中。
    
4.  将转储文件传输到目标数据库的主机。
    
5.  在目标数据库上，使用 Oracle 数据泵（Data Pump）导入实用程序从转储文件导入暂存表 `stage1`。
    
6.  在目标数据库上，将 SQL 计划基线从暂存表解包到 SQL 管理库中。
    
    以下示例解包存储在暂存表 `stage1` 中的所有固定计划基线：
    
    ```
    DECLARE
      v_plan_cnt NUMBER;
    BEGIN
      v_plan_cnt := DBMS_SPM.UNPACK_STGTAB_BASELINE (
        table_name => 'stage1'
    ,   fixed      => 'yes'
    );
    END;
    /
    ```
    

> 另请参阅：
> 
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS150)，获取有关使用 `DBMS_SPM` 包的详细信息
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23714)，详细了解 `DBA_SQL_PLAN_BASELINES` 视图
>     
> -   [Oracle Database 工具](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SUTIL100)，获取有关使用数据泵（Data Pump）导出和导入实用程序的详细信息
