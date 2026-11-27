## Evolving SQL Plan Baselines Manually

You can use PL/SQL or Cloud Control to manually evolve an unaccepted plan to determine whether it performs better than any plan currently in the plan baseline.

> See Also:
> 
> "[Managing the SPM Evolve Advisor Task](managing-sql-plan-baselines.md)"

### About the DBMS\_SPM Evolve Functions

This topic describes the most relevant `DBMS_SPM` functions for managing plan evolution. Execute evolution tasks manually or schedule them to run automatically.

Table 29-9 DBMS\_SPM Functions and Procedures for Managing Plan Evolution Tasks

| Procedure or Function       | Description                                                                                                                                                                                                                                                                |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ACCEPT_SQL_PLAN_BASELINE`  | This function accepts one recommendation to evolve a single plan into a SQL plan baseline.                                                                                                                                                                                 |
| `CREATE_EVOLVE_TASK`        | This function creates an advisor task to prepare the [plan evolution](glossary.md) of one or more plans for a specified SQL statement. The input parameters can be a [SQL handle](glossary.md), plan name or a list of plan names, time limit, task name, and description. |
| `EXECUTE_EVOLVE_TASK`       | This function executes an evolution task. The input parameters can be the task name, execution name, and execution description. If not specified, the advisor generates the name, which is returned by the function.                                                       |
| `IMPLEMENT_EVOLVE_TASK`     | This function implements all recommendations for an evolve task. Essentially, this function is equivalent to using `ACCEPT_SQL_PLAN_BASELINE` for all recommended plans. Input parameters include task name, plan name, owner name, and execution name.                    |
| `REPORT_EVOLVE_TASK`        | This function displays the results of an evolve task as a `CLOB`. Input parameters include the task name and section of the report to include.                                                                                                                             |
| `SET_EVOLVE_TASK_PARAMETER` | This function updates the value of an evolve task parameter.                                                                                                                                                                                                               |

Oracle recommends that you configure SPM Evolve Advisor to run automatically. You can also evolve SQL plan baselines manually. The following graphic shows the basic workflow for managing SQL plan management tasks.

Figure 29-4 Evolving SQL Plan Baselines

![alt=Description of Figure 29-4 follows](.img/tgsql_tgsql_vm_022.png)  
[Description of "Figure 29-4 Evolving SQL Plan Baselines"](img_text/tgsql_vm_022.md)

Typically, you manage SQL plan evolution tasks in the following sequence:

1.  Create an evolve task
    
2.  Optionally, set evolve task parameters
    
3.  Execute the evolve task
    
4.  Implement the recommendations in the task
    
5.  Report on the task outcome
    

> See Also:
> 
> -   "[Configuring the Automatic SPM Evolve Advisor Task](managing-sql-plan-baselines.md)" to learn about `SET_EVOLVE_TASK_PARAMETER`
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS150) for more information about the `DBMS_SPM` package

### Managing an Evolve Task

This topic describes a typical use case in which you create and execute a task, and then implement its recommendations.

The following table describes some parameters of the `CREATE_EVOLVE_TASK` function.

Table 29-10 DBMS\_SPM.CREATE\_EVOLVE\_TASK Parameters

| Function Parameter | Description                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sql_handle`       | SQL handle of the statement. The default `NULL` considers all SQL statements with unaccepted plans.                                                                                                                                                                                                                                                                                       |
| `plan_name`        | Plan identifier. The default `NULL` means consider all unaccepted plans of the specified SQL handle or all SQL statements if the SQL handle is `NULL`.                                                                                                                                                                                                                                    |
| `time_limit`       | Time limit in number of minutes. The time limit for first unaccepted plan equals the input value. The time limit for the second unaccepted plan equals the input value minus the time spent in first plan verification, and so on. The default `DBMS_SPM.AUTO_LIMIT` means let the system choose an appropriate time limit based on the number of plan verifications required to be done. |
| `task_name`        | User-specified name of the evolution task.                                                                                                                                                                                                                                                                                                                                                |

This section explains how to evolve plan baselines from the command line. In Cloud Control, from the SQL Plan Baseline subpage, select a plan, and then click Evolve.

This tutorial assumes the following:

-   You do not have the automatic evolve task enabled.
    
-   You want to create a SQL plan baseline for the following query:
    
    ```
    SELECT /* q1_group_by */ prod_name, sum(quantity_sold)
    FROM   products p, sales s
    WHERE  p.prod_id = s.prod_id
    AND    p.prod_category_id =203
    GROUP BY prod_name;
    ```
    
-   You want to create two indexes to improve the query performance, and then evolve the plan that uses these indexes if it performs better than the plan currently in the plan baseline.
    

To evolve a specified plan:

1.  Perform the initial setup as follows:
    
    1.  Connect SQL\*Plus to the database with administrator privileges, and then prepare for the tutorial by flushing the shared pool and the buffer cache:
        
        ```
        ALTER SYSTEM FLUSH SHARED_POOL;
        ALTER SYSTEM FLUSH BUFFER_CACHE;
        ```
        
    2.  Enable the automatic capture of SQL plan baselines.
        
        For example, enter the following statement:
        
        ```
        ALTER SYSTEM SET OPTIMIZER_CAPTURE_SQL_PLAN_BASELINES=true;
        ```
        
    3.  Connect to the database as user `sh`, and then set SQL\*Plus display parameters:
        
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
        
2.  Execute the `SELECT` statements so that SQL plan management captures them:
    
    1.  Execute the `SELECT /* q1_group_by */` statement for the first time.
        
        Because the database only captures plans for repeatable statements, the plan baseline for this statement is empty.
        
    2.  Query the data dictionary to confirm that no plans exist in the plan baseline.
        
        For example, execute the following query (sample output included):
        
        ```
        SELECT SQL_HANDLE, SQL_TEXT, PLAN_NAME, ORIGIN, ENABLED, 
               ACCEPTED, FIXED, AUTOPURGE
        FROM   DBA_SQL_PLAN_BASELINES
        WHERE  SQL_TEXT LIKE '%q1_group%';
        
        no rows selected
        ```
        
        SQL plan management only captures repeatable statements, so this result is expected.
        
    3.  Execute the `SELECT /* q1_group_by */` statement for the second time.
        
3.  Query the data dictionary to ensure that the plans were loaded into the plan baseline for the statement.
    
    The following statement queries `DBA_SQL_PLAN_BASELINES` (sample output included):
    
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
    
    The output shows that the plan is accepted, which means that it is in the plan baseline for the statement. Also, the origin is `AUTO-CAPTURE`, which means that the statement was automatically captured and not manually loaded.
    
4.  Explain the plan for the statement and verify that the optimizer is using this plan.
    
    For example, explain the plan as follows, and then display it:
    
    ```
    EXPLAIN PLAN FOR  
      SELECT /* q1_group_by */ prod_name, sum(quantity_sold)
      FROM   products p, sales s
      WHERE  p.prod_id = s.prod_id
      AND    p.prod_category_id =203
      GROUP BY prod_name;
    
    SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(null, null, 'basic +note'));
    ```
    
    Sample output appears below:
    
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
    
    The note indicates that the optimizer is using the plan shown with the plan name listed in the previous step.
    
5.  Create two indexes to improve the performance of the `SELECT /* q1_group_by */` statement.
    
    For example, use the following statements:
    
    ```
    CREATE INDEX ind_prod_cat_name 
      ON products(prod_category_id, prod_name, prod_id);
    CREATE INDEX ind_sales_prod_qty_sold 
      ON sales(prod_id, quantity_sold);
    ```
    
6.  Execute the `select /* q1_group_by */` statement again.
    
    Because automatic capture is enabled, the plan baseline is populated with the new plan for this statement.
    
7.  Query the data dictionary to ensure that the plan was loaded into the SQL plan baseline for the statement.
    
    The following statement queries `DBA_SQL_PLAN_BASELINES` (sample output included).
    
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
    
    The output shows that the new plan is unaccepted, which means that it is in the statement history but not the SQL plan baseline.
    
8.  Explain the plan for the statement and verify that the optimizer is using the original unindexed plan.
    
    For example, explain the plan as follows, and then display it:
    
    ```
    EXPLAIN PLAN FOR
      SELECT /* q1_group_by */ prod_name, sum(quantity_sold)
      FROM   products p, sales s
      WHERE  p.prod_id = s.prod_id
      AND    p.prod_category_id =203
      GROUP BY prod_name;
    SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(null, null, 'basic +note'));
    ```
    
    Sample output appears below:
    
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
    
    The note indicates that the optimizer is using the plan shown with the plan name listed in Step 3.
    
9.  Connect as an administrator, and then create an evolve task that considers all SQL statements with unaccepted plans.
    
    For example, execute the `DBMS_SPM.CREATE_EVOLVE_TASK` function and then obtain the name of the task:
    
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
    
    The following sample output shows the name of the task:
    
    ```
    :EVOL_OUT
    ------------------------------------------------------------------------
    TASK_11
    ```
    
    Now that the task has been created and has a unique name, execute the task.
    
10.  Execute the task.
     
     For example, execute the `DBMS_SPM.EXECUTE_EVOLVE_TASK` function (sample output included):
     
     ```
     EXECUTE :exe_name :=DBMS_SPM.EXECUTE_EVOLVE_TASK(task_name=>:tk_name); 
     SELECT :exe_name FROM DUAL;
     
     :EXE_NAME
     ------------------------------------------------------------------------
     EXEC_1
     ```
     
11.  View the report.
     
     For example, execute the `DBMS_SPM.REPORT_EVOLVE_TASK` function (sample output included):
     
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
     
     This report indicates that the new execution plan, which uses the two new indexes, performs better than the original plan.
     
12.  Implement the recommendations of the evolve task.
     
     For example, execute the `IMPLEMENT_EVOLVE_TASK` function:
     
     ```
     BEGIN 
       :cnt := DBMS_SPM.IMPLEMENT_EVOLVE_TASK( 
         task_name=>:tk_name, execution_name=>:exe_name );
     END;
     ```
     
13.  Query the data dictionary to ensure that the new plan is accepted.
     
     The query provides the following sample output:
     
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
     
     The output shows that the new plan is accepted.
     
14.  Clean up after the example.
     
     For example, enter the following statements:
     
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
     

> See Also:
> 
> -   "[Managing the SPM Evolve Advisor Task](managing-sql-plan-baselines.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS150) to learn more about the `DBMS_SPM` evolve functions

## Dropping SQL Plan Baselines

You can remove some or all plans from a SQL plan baseline. This technique is sometimes useful when testing SQL plan management.

Drop plans with the `DBMS_SPM.DROP_SQL_PLAN_BASELINE` function. This function returns the number of dropped plans. The following table describes input parameters.

Table 29-11 DROP\_SQL\_PLAN\_BASELINE Parameters

| Function Parameter | Description                                                                                                           |
| ------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `sql_handle`       | SQL statement identifier.                                                                                             |
| `plan_name`        | Name of a specific plan. Default `NULL` drops all plans associated with the SQL statement identified by `sql_handle`. |

This section explains how to drop baselines from the command line. In Cloud Control, from the SQL Plan Baseline subpage, select a plan, and then click Drop.

This tutorial assumes that you want to drop all plans for the following SQL statement, effectively dropping the SQL plan baseline:

```
SELECT /* repeatable_sql */ COUNT(*) FROM hr.jobs;
```

To drop a SQL plan baseline:

1.  Connect SQL\*Plus to the database with the appropriate privileges, and then query the data dictionary for the plan baseline.
    
    The following statement queries `DBA_SQL_PLAN_BASELINES` (sample output included):
    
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
    
2.  Drop the SQL plan baseline for the statement.
    
    The following example drops the plan baseline with the SQL handle `SQL_b6b0d1c71cd1807b`, and returns the number of dropped plans. Specify plan baselines using the plan name (`plan_name`), SQL handle (`sql_handle`), or any other plan criteria. The `table_name` parameter is mandatory.
    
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
    
3.  Confirm that the plans were dropped.
    
    For example, execute the following query:
    
    ```
    SELECT SQL_HANDLE, SQL_TEXT, PLAN_NAME, ORIGIN,
           ENABLED, ACCEPTED
    FROM   DBA_SQL_PLAN_BASELINES
    WHERE  SQL_TEXT LIKE 'SELECT /* repeatable_sql%';
     
    no rows selected
    ```
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68164) to learn about the `DROP_SQL_PLAN_BASELINE` function
