## 手动演进 SQL 计划基线

您可以使用 PL/SQL 或 Cloud Control 手动演进未接受的计划，以确定它是否比计划基线中当前的任何计划执行得更好。

> 另请参阅：
> 
> "[管理 SPM 演进顾问任务](managing-sql-plan-baselines.zh.md)"

### 关于 DBMS\_SPM 演进函数

本主题介绍用于管理计划演进的最相关的 `DBMS_SPM` 函数。您可以手动执行演进任务，也可以安排它们自动运行。

表 29-9 用于管理计划演进任务的 DBMS\_SPM 函数和过程

| 过程或函数                | 说明                                                                                                                                                                                                                                                                          |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ACCEPT_SQL_PLAN_BASELINE` | 此函数接受一条建议，将单个计划演进为 SQL 计划基线。                                                                                                                                                                                                                           |
| `CREATE_EVOLVE_TASK`      | 此函数创建一个顾问任务，为指定的 SQL 语句准备一个或多个计划的[计划演进](glossary.zh.md)。输入参数可以是 [SQL 句柄](glossary.zh.md)、计划名称或计划名称列表、时间限制、任务名称和说明。                                                                                          |
| `EXECUTE_EVOLVE_TASK`     | 此函数执行演进任务。输入参数可以是任务名称、执行名称和执行说明。如果未指定，顾问将生成名称，并由函数返回该名称。                                                                                                                                                              |
| `IMPLEMENT_EVOLVE_TASK`   | 此函数实现演进任务的所有建议。本质上，此函数等同于对所有建议的计划使用 `ACCEPT_SQL_PLAN_BASELINE`。输入参数包括任务名称、计划名称、所有者名称和执行名称。                                                                                                                    |
| `REPORT_EVOLVE_TASK`      | 此函数以 `CLOB` 形式显示演进任务的结果。输入参数包括任务名称和要包含在报告中的部分。                                                                                                                                                                                        |
| `SET_EVOLVE_TASK_PARAMETER` | 此函数更新演进任务参数的值。                                                                                                                                                                                                                                                  |

Oracle 建议您将 SPM 演进顾问（SPM Evolve Advisor）配置为自动运行。您也可以手动演进 SQL 计划基线。下图显示了管理 SQL 计划管理任务的基本工作流。

图 29-4 演进 SQL 计划基线

![alt=图 29-4 的说明如下](.img/tgsql_tgsql_vm_022.png)  
[“图 29-4 演进 SQL 计划基线”的说明](img_text/tgsql_vm_022.md)

通常，您按以下顺序管理 SQL 计划演进任务：

1.  创建演进任务
    
2.  可选地设置演进任务参数
    
3.  执行演进任务
    
4.  实现任务中的建议
    
5.  报告任务结果
    

> 另请参阅：
> 
> -   "[配置自动 SPM 演进顾问任务](managing-sql-plan-baselines.zh.md)"，了解 `SET_EVOLVE_TASK_PARAMETER`
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS150)，了解有关 `DBMS_SPM` 包的更多信息

### 管理演进任务

本主题介绍一个典型的用例，在此用例中，您创建并执行任务，然后实现其建议。

下表说明了 `CREATE_EVOLVE_TASK` 函数的一些参数。

表 29-10 DBMS\_SPM.CREATE\_EVOLVE\_TASK 参数

| 函数参数        | 说明                                                                                                                                                                                                                                                                                                                                                                  |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sql_handle`    | 语句的 SQL 句柄。默认值 `NULL` 会考虑所有具有未接受计划的 SQL 语句。                                                                                                                                                                                                                                                                                                  |
| `plan_name`     | 计划标识符。默认值 `NULL` 表示考虑指定 SQL 句柄的所有未接受计划；如果 SQL 句柄为 `NULL`，则考虑所有 SQL 语句的未接受计划。                                                                                                                                                                                                                                            |
| `time_limit`    | 以分钟为单位的时间限制。第一个未接受计划的时间限制等于输入值。第二个未接受计划的时间限制等于输入值减去第一个计划验证所花费的时间，以此类推。默认值 `DBMS_SPM.AUTO_LIMIT` 表示让系统根据需要执行的计划验证次数选择适当的时间限制。                                                                                                                                |
| `task_name`     | 用户指定的演进任务名称。                                                                                                                                                                                                                                                                                                                                              |

本节说明如何从命令行演进计划基线。在 Cloud Control 中，从“SQL 计划基线”子页面选择一个计划，然后单击“演进”。

本教程假设以下情况：

-   您未启用自动演进任务。
    
-   您想为以下查询创建 SQL 计划基线：
    
    ```
    SELECT /* q1_group_by */ prod_name, sum(quantity_sold)
    FROM   products p, sales s
    WHERE  p.prod_id = s.prod_id
    AND    p.prod_category_id =203
    GROUP BY prod_name;
    ```
    
-   您想创建两个索引来提高查询性能，然后，如果使用这些索引的计划比计划基线中当前的计划执行得更好，则演进该计划。
    

要演进指定的计划：

1.  执行如下初始设置：
    
    1.  使用管理员权限将 SQL\*Plus 连接到数据库，然后通过刷新共享池（shared pool）和缓冲区缓存（buffer cache）来为教程做准备：
        
        ```
        ALTER SYSTEM FLUSH SHARED_POOL;
        ALTER SYSTEM FLUSH BUFFER_CACHE;
        ```
        
    2.  启用 SQL 计划基线的自动捕获。
        
        例如，输入以下语句：
        
        ```
        ALTER SYSTEM SET OPTIMIZER_CAPTURE_SQL_PLAN_BASELINES=true;
        ```
        
    3.  以用户 `sh` 身份连接到数据库，然后设置 SQL\*Plus 显示参数：
        
        ```
        CONNECT sh
        -- enter password
        SET PAGES 10000 LINES 140
        SET SERVEROUTPUT ON
        COL SQL_TEXT FORMAT A20
        COL SQL_HANDLE FORMAT A20
        COL PLAN_NAME FORMAT A30
        COL ORIGIN FORMAT A12
        SET LONGC 60535
        SET LONG 60535
        SET ECHO ON
        ```
        
2.  执行 `SELECT` 语句，以便 SQL 计划管理捕获它们：
    
    1.  第一次执行 `SELECT /* q1_group_by */` 语句。
        
        由于数据库只捕获可重复语句的计划，因此该语句的计划基线为空。
        
    2.  查询数据字典（data dictionary），以确认计划基线中不存在任何计划。
        
        例如，执行以下查询（包含示例输出）：
        
        ```
        SELECT SQL_HANDLE, SQL_TEXT, PLAN_NAME, ORIGIN, ENABLED, 
               ACCEPTED, FIXED, AUTOPURGE
        FROM   DBA_SQL_PLAN_BASELINES
        WHERE  SQL_TEXT LIKE '%q1_group%';
        
        no rows selected
        ```
        
        SQL 计划管理只捕获可重复语句，因此这一结果符合预期。
        
    3.  第二次执行 `SELECT /* q1_group_by */` 语句。
        
3.  查询数据字典，以确保这些计划已载入该语句的计划基线。
    
    以下语句查询 `DBA_SQL_PLAN_BASELINES`（包含示例输出）：
    
    ```
    SELECT SQL_HANDLE, SQL_TEXT, PLAN_NAME,
           ORIGIN, ENABLED, ACCEPTED, FIXED 
    FROM   DBA_SQL_PLAN_BASELINES
    WHERE  SQL_TEXT LIKE '%q1_group%';
    
    SQL_HANDLE           SQL_TEXT         PLAN_NAME              ORIGIN       ENA ACC FIX
    -------------------- ---------------- ---------------------- ------------ --- --- ---
    SQL_07f16c76ff893342 SELECT /* q1_gro SQL_PLAN_0gwbcfvzskcu2 AUTO-CAPTURE YES YES NO
                         up_by */ prod_na 42949306
                         me, sum(quantity
                         _sold) FROM 
                         products p, 
                         sales s WHERE 
                         p.prod_id = 
                         s.prod_id AND
                         p.prod_category
                         _id =203 GROUP
                         BY prod_name
    ```
    
    输出显示该计划是已接受的，这意味着它位于该语句的计划基线中。此外，来源为 `AUTO-CAPTURE`，这意味着该语句是自动捕获的，而不是手动载入的。
    
4.  解释该语句的计划，并验证优化器（optimizer）正在使用此计划。
    
    例如，按如下方式解释计划，然后显示它：
    
    ```
    EXPLAIN PLAN FOR  
      SELECT /* q1_group_by */ prod_name, sum(quantity_sold)
      FROM   products p, sales s
      WHERE  p.prod_id = s.prod_id
      AND    p.prod_category_id =203
      GROUP BY prod_name;
    
    SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(null, null, 'basic +note'));
    ```
    
    示例输出如下所示：
    
    ```
    Plan hash value: 1117033222
     
    ------------------------------------------
    | Id  | Operation             | Name     |
    ------------------------------------------
    |   0 | SELECT STATEMENT      |          |
    |   1 |  HASH GROUP BY        |          |
    |   2 |   HASH JOIN           |          |
    |   3 |    TABLE ACCESS FULL  | PRODUCTS |
    |   4 |    PARTITION RANGE ALL|          |
    |   5 |     TABLE ACCESS FULL | SALES    |
    ------------------------------------------
     
    Note
    -----
       - SQL plan baseline "SQL_PLAN_0gwbcfvzskcu242949306" used for this statement
    ```
    
    该注释表明优化器正在使用上一步骤中列出的计划名称所对应的计划。
    
5.  创建两个索引，以提高 `SELECT /* q1_group_by */` 语句的性能。
    
    例如，使用以下语句：
    
    ```
    CREATE INDEX ind_prod_cat_name 
      ON products(prod_category_id, prod_name, prod_id);
    CREATE INDEX ind_sales_prod_qty_sold 
      ON sales(prod_id, quantity_sold);
    ```
    
6.  再次执行 `select /* q1_group_by */` 语句。
    
    由于已启用自动捕获，该语句的计划基线将填充新计划。
    
7.  查询数据字典，以确保该计划已载入该语句的 SQL 计划基线。
    
    以下语句查询 `DBA_SQL_PLAN_BASELINES`（包含示例输出）。
    
    ```
    SELECT SQL_HANDLE, SQL_TEXT, PLAN_NAME, ORIGIN, ENABLED, ACCEPTED
    FROM   DBA_SQL_PLAN_BASELINES
    WHERE  SQL_HANDLE IN ('SQL_07f16c76ff893342')
    ORDER BY SQL_HANDLE, ACCEPTED;
    
    SQL_HANDLE           SQL_TEXT             PLAN_NAME              ORIGIN       ENA ACC
    -------------------- -------------------- ---------------------- ------------ --- ---
    SQL_07f16c76ff893342 SELECT /* q1_group_b SQL_PLAN_0gwbcfvzskcu2 AUTO-CAPTURE YES NO
                         y */ prod_name, sum( 0135fd6c
                         quantity_sold)
                         FROM   products p, s
                         ales s
                         WHERE  p.prod_id = s
                         .prod_id
                         AND    p.prod_catego
                         ry_id =203
                         GROUP BY prod_name
     
    SQL_07f16c76ff893342 SELECT /* q1_group_b SQL_PLAN_0gwbcfvzskcu2 AUTO-CAPTURE YES YES
                         y */ prod_name, sum( 42949306
                         quantity_sold)
                         FROM   products p, s
                         ales s
                         WHERE  p.prod_id = s
                         .prod_id
                         AND    p.prod_catego
                         ry_id =203
                         GROUP BY prod_name
    ```
    
    输出显示新计划是未接受的，这意味着它位于语句历史中，但不在 SQL 计划基线中。
    
8.  解释该语句的计划，并验证优化器正在使用原始的未建索引计划。
    
    例如，按如下方式解释计划，然后显示它：
    
    ```
    EXPLAIN PLAN FOR
      SELECT /* q1_group_by */ prod_name, sum(quantity_sold)
      FROM   products p, sales s
      WHERE  p.prod_id = s.prod_id
      AND    p.prod_category_id =203
      GROUP BY prod_name;
    SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(null, null, 'basic +note'));
    ```
    
    示例输出如下所示：
    
    ```
    Plan hash value: 1117033222
     
    ------------------------------------------
    | Id  | Operation             | Name     |
    ------------------------------------------
    |   0 | SELECT STATEMENT      |          |
    |   1 |  HASH GROUP BY        |          |
    |   2 |   HASH JOIN           |          |
    |   3 |    TABLE ACCESS FULL  | PRODUCTS |
    |   4 |    PARTITION RANGE ALL|          |
    |   5 |     TABLE ACCESS FULL | SALES    |
    ------------------------------------------
     
    Note
    -----
       - SQL plan baseline "SQL_PLAN_0gwbcfvzskcu242949306" used for this statement
    ```
    
    该注释表明优化器正在使用第 3 步中列出的计划名称所对应的计划。
    
9.  以管理员身份连接，然后创建一个演进任务，该任务考虑所有具有未接受计划的 SQL 语句。
    
    例如，执行 `DBMS_SPM.CREATE_EVOLVE_TASK` 函数，然后获取任务名称：
    
    ```
    CONNECT / AS SYSDBA
    VARIABLE cnt NUMBER
    VARIABLE tk_name VARCHAR2(50)
    VARIABLE exe_name VARCHAR2(50)
    VARIABLE evol_out CLOB
     
    EXECUTE :tk_name := DBMS_SPM.CREATE_EVOLVE_TASK( 
      sql_handle => 'SQL_07f16c76ff893342', 
      plan_name  => 'SQL_PLAN_0gwbcfvzskcu20135fd6c');
     
    SELECT :tk_name FROM DUAL;
    ```
    
    以下示例输出显示了任务名称：
    
    ```
    :EVOL_OUT
    ------------------------------------------------------------------------
    TASK_11
    ```
    
    现在任务已创建并具有唯一名称，接下来执行该任务。
    
10.  执行该任务。
     
     例如，执行 `DBMS_SPM.EXECUTE_EVOLVE_TASK` 函数（包含示例输出）：
     
     ```
     EXECUTE :exe_name :=DBMS_SPM.EXECUTE_EVOLVE_TASK(task_name=>:tk_name); 
     SELECT :exe_name FROM DUAL;
     
     :EXE_NAME
     ------------------------------------------------------------------------
     EXEC_1
     ```
     
11.  查看报告。
     
     例如，执行 `DBMS_SPM.REPORT_EVOLVE_TASK` 函数（包含示例输出）：
     
     ```
     EXECUTE :evol_out := DBMS_SPM.REPORT_EVOLVE_TASK( task_name=>:tk_name, execution_name=>:exe_name );
     SELECT :evol_out FROM DUAL;
     
     GENERAL INFORMATION SECTION
     ------------------------------------------------------------------------
      
      Task Information:
      ---------------------------------------------
      Task Name            : TASK_11
      Task Owner           : SYS
      Execution Name       : EXEC_1
      Execution Type       : SPM EVOLVE
      Scope                : COMPREHENSIVE
      Status               : COMPLETED
      Started              : 01/09/2012 12:21:27
      Finished             : 01/09/2012 12:21:29
      Last Updated         : 01/09/2012 12:21:29
      Global Time Limit    : 2147483646
      Per-Plan Time Limit  : UNUSED
      Number of Errors     : 0
     ------------------------------------------------------------------------
      
     SUMMARY SECTION
     ------------------------------------------------------------------------
       Number of plans processed  : 1
       Number of findings         : 1
       Number of recommendations  : 1
       Number of errors           : 0
     ------------------------------------------------------------------------
      
     DETAILS SECTION
     ------------------------------------------------------------------------
      Object ID         : 2
      Test Plan Name    : SQL_PLAN_0gwbcfvzskcu20135fd6c
      Base Plan Name    : SQL_PLAN_0gwbcfvzskcu242949306
      SQL Handle        : SQL_07f16c76ff893342
      Parsing Schema    : SH
      Test Plan Creator : SH
      SQL Text          : SELECT /*q1_group_by*/ prod_name, 
                          sum(quantity_sold) 
                          FROM products p, sales s 
                          WHERE p.prod_id=s.prod_id AND p.prod_category_id=203 
                          GROUP BY prod_name
     
     Execution Statistics:
     -----------------------------
                         Base Plan                     Test Plan
                         ----------------------------  ---------
      Elapsed Time (s):  .044336                       .012649
      CPU Time (s):      .044003                       .012445
      Buffer Gets:       360                           99
      Optimizer Cost:    924                           891
      Disk Reads:        341                           82
      Direct Writes:     0                             0
      Rows Processed:    4                             2
      Executions:        5                             9
     
     
     FINDINGS SECTION
     ------------------------------------------------------------------------
     
     Findings (1):
     -----------------------------
      1. The plan was verified in 2.18 seconds. It passed the benefit 
         criterion because its verified performance was 2.01 times 
         better than that of the baseline plan.
     
      Recommendation:
     -----------------------------
      Consider accepting the plan. Execute
      dbms_spm.accept_sql_plan_baseline(task_name => 'TASK_11', 
      object_id => 2, task_owner => 'SYS');
     
     EXPLAIN PLANS SECTION
     ------------------------------------------------------------------------
     
     Baseline Plan
     -----------------------------
      Plan Id          : 1
      Plan Hash Value  : 1117033222
     
     -----------------------------------------------------------------------
     | Id| Operation               | Name   | Rows | Bytes   |Cost | Time  |
     -----------------------------------------------------------------------
     | 0 | SELECT STATEMENT        |        |   21 |     861 |924| 00:00:12|
     | 1 |   HASH GROUP BY         |        |   21 |     861 |924| 00:00:12|
     | *2|    HASH JOIN            |        |267996|10987836 |742| 00:00:09|
     | *3|     TABLE ACCESS FULL   |PRODUCTS|   21 |     714 |  2| 00:00:01|
     | 4 |     PARTITION RANGE ALL |        |918843| 6431901 |662| 00:00:08|
     | 5 |      TABLE ACCESS FULL  |SALES   |918843| 6431901 |662| 00:00:08|
     -----------------------------------------------------------------------
     
     Predicate Information (identified by operation id):
     ------------------------------------------
     * 2 - access("P"."PROD_ID"="S"."PROD_ID")
     * 3 - filter("P"."PROD_CATEGORY_ID"=203)
       
     Test Plan
     -----------------------------
      Plan Id          : 2
      Plan Hash Value  : 20315500
     
     ------------------------------------------------------------------------
     |Id| Operation            | Name             | Rows |Bytes |Cost| Time |
     ------------------------------------------------------------------------
     | 0|SELECT STATEMENT      |                  |   21|   861|891|00:00:11|
     | 1|  SORT GROUP BY NOSORT|                  |   21|   861|891|00:00:11|
     | 2|   NESTED LOOPS       |                  |267K |10987K|891|00:00:11|
     |*3|    INDEX RANGE SCAN  |IND_PROD_CAT_NAME |   21|   714|  1|00:00:01|
     |*4|    INDEX RANGE SCAN  |IND_SALES_PROD_QTY|12762|  9334| 42|00:00:01|
     ------------------------------------------------------------------------
     
     Predicate Information (identified by operation id):
     ------------------------------------------
     * 3 - access("P"."PROD_CATEGORY_ID"=203)
     * 4 - access("P"."PROD_ID"="S"."PROD_ID")
     ```
     
     该报告表明，使用这两个新索引的新执行计划比原始计划执行得更好。
     
12.  实现演进任务的建议。
     
     例如，执行 `IMPLEMENT_EVOLVE_TASK` 函数：
     
     ```
     BEGIN 
       :cnt := DBMS_SPM.IMPLEMENT_EVOLVE_TASK( 
         task_name=>:tk_name, execution_name=>:exe_name );
     END;
     ```
     
13.  查询数据字典，以确保新计划是已接受的。
     
     该查询提供以下示例输出：
     
     ```
     SELECT SQL_HANDLE, SQL_TEXT, PLAN_NAME, ORIGIN, ENABLED, ACCEPTED
     FROM   DBA_SQL_PLAN_BASELINES
     WHERE  SQL_HANDLE IN ('SQL_07f16c76ff893342')
     ORDER BY SQL_HANDLE, ACCEPTED;
     
     SQL_HANDLE           SQL_TEXT             PLAN_NAME              ORIGIN       ENA ACC
     -------------------- -------------------- ---------------------- ------------ --- ---
     SQL_07f16c76ff893342 SELECT /* q1_group_b SQL_PLAN_0gwbcfvzskcu2 AUTO-CAPTURE YES YES
                          y */ prod_name, sum( 0135fd6c
                          quantity_sold)
                          FROM   products p, s
                          ales s
                          WHERE  p.prod_id = s
                          .prod_id
                          AND    p.prod_catego
                          ry_id =203
                          GROUP BY prod_name
     
     SQL_07f16c76ff893342 SELECT /* q1_group_b SQL_PLAN_0gwbcfvzskcu2 AUTO-CAPTURE YES YES
                          y */ prod_name, sum( 42949306
                          quantity_sold)
                          FROM   products p, s
                          ales s
                          WHERE  p.prod_id = s
                          .prod_id
                          AND    p.prod_catego
                          ry_id =203
                          GROUP BY prod_name
     ```
     
     输出显示新计划是已接受的。
     
14.  在示例之后进行清理。
     
     例如，输入以下语句：
     
     ```
     EXEC :cnt := DBMS_SPM.DROP_SQL_PLAN_BASELINE('SQL_07f16c76ff893342');
     EXEC :cnt := DBMS_SPM.DROP_SQL_PLAN_BASELINE('SQL_9049245213a986b3');
     EXEC :cnt := DBMS_SPM.DROP_SQL_PLAN_BASELINE('SQL_bb77077f5f90a36b');
     EXEC :cnt := DBMS_SPM.DROP_SQL_PLAN_BASELINE('SQL_02a86218930bbb20');
     DELETE FROM SQLLOG$;
     CONNECT sh
     -- enter password
     DROP INDEX IND_SALES_PROD_QTY_SOLD;
     DROP INDEX IND_PROD_CAT_NAME;
     ```
     

> 另请参阅：
> 
> -   "[管理 SPM 演进顾问任务](managing-sql-plan-baselines.zh.md)"
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS150)，了解有关 `DBMS_SPM` 演进函数的更多信息

## 删除 SQL 计划基线

您可以从 SQL 计划基线中删除部分或全部计划。在测试 SQL 计划管理时，此技术有时很有用。

使用 `DBMS_SPM.DROP_SQL_PLAN_BASELINE` 函数删除计划。此函数返回已删除计划的数量。下表说明了输入参数。

表 29-11 DROP\_SQL\_PLAN\_BASELINE 参数

| 函数参数     | 说明                                                                                                              |
| ------------ | ----------------------------------------------------------------------------------------------------------------- |
| `sql_handle` | SQL 语句标识符。                                                                                                  |
| `plan_name`  | 特定计划的名称。默认值 `NULL` 将删除与 `sql_handle` 标识的 SQL 语句关联的所有计划。                              |

本节说明如何从命令行删除基线。在 Cloud Control 中，从“SQL 计划基线”子页面选择一个计划，然后单击“删除”。

本教程假设您要删除以下 SQL 语句的所有计划，从而有效地删除 SQL 计划基线：

```
SELECT /* repeatable_sql */ COUNT(*) FROM hr.jobs;
```

要删除 SQL 计划基线：

1.  使用适当的权限将 SQL\*Plus 连接到数据库，然后查询数据字典以获取计划基线。
    
    以下语句查询 `DBA_SQL_PLAN_BASELINES`（包含示例输出）：
    
    ```
    SQL> SELECT SQL_HANDLE, SQL_TEXT, PLAN_NAME, ORIGIN,
      2         ENABLED, ACCEPTED
      3  FROM   DBA_SQL_PLAN_BASELINES
      4  WHERE  SQL_TEXT LIKE 'SELECT /* repeatable_sql%';
    
    SQL_HANDLE           SQL_TEXT             PLAN_NAME              ORIGIN       ENA ACC
    -------------------- -------------------- ---------------------- ------------ --- ---
    SQL_b6b0d1c71cd1807b SELECT /* repeatable SQL_PLAN_bdc6jswfd303v AUTO-CAPTURE YES YES
                         _sql */ count(*)     2f1e9c20
                         from hr.jobs
    ```
    
2.  删除该语句的 SQL 计划基线。
    
    以下示例删除 SQL 句柄为 `SQL_b6b0d1c71cd1807b` 的计划基线，并返回已删除计划的数量。使用计划名称（`plan_name`）、SQL 句柄（`sql_handle`）或任何其他计划条件来指定计划基线。`table_name` 参数是必填的。
    
    ```
    DECLARE
      v_dropped_plans number;
    BEGIN
      v_dropped_plans := DBMS_SPM.DROP_SQL_PLAN_BASELINE (
         sql_handle => 'SQL_b6b0d1c71cd1807b'
    );
      DBMS_OUTPUT.PUT_LINE('dropped ' || v_dropped_plans || ' plans');
    END;
    /
    ```
    
3.  确认这些计划已被删除。
    
    例如，执行以下查询：
    
    ```
    SELECT SQL_HANDLE, SQL_TEXT, PLAN_NAME, ORIGIN,
           ENABLED, ACCEPTED
    FROM   DBA_SQL_PLAN_BASELINES
    WHERE  SQL_TEXT LIKE 'SELECT /* repeatable_sql%';
     
    no rows selected
    ```
    

> 另请参阅：
> 
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68164)，了解 `DROP_SQL_PLAN_BASELINE` 函数
