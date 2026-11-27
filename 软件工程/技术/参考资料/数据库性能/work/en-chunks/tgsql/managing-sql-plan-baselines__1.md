## Displaying Plans in a SQL Plan Baseline

To view the plans stored in the SQL plan baseline for a specific statement, use the `DBMS_XPLAN.DISPLAY_SQL_PLAN_BASELINE` function.

This function uses plan information stored in the plan history to display the plans. The following table describes the relevant parameters for `DBMS_XPLAN.DISPLAY_SQL_PLAN_BASELINE`.

Table 29-4 DBMS\_XPLAN.DISPLAY\_SQL\_PLAN\_BASELINE Parameters

| Function Parameter | Description                                                                                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `sql_handle`       | SQL handle of the statement. Retrieve the SQL handle by joining the `V$SQL.SQL_PLAN_BASELINE` and `DBA_SQL_PLAN_BASELINES` views on the `PLAN_NAME` columns. |
| `plan_name`        | Name of the plan for the statement.                                                                                                                          |

This section explains how to show plans in a baseline from the command line. If you use Cloud Control, then display plan baselines from the SQL Plan Baseline subpage shown in [Figure 29-1](managing-sql-plan-baselines.md).

To display plans in a SQL plan baselines:

1.  Connect SQL\*Plus to the database with the appropriate privileges, and then obtain the SQL ID of the query whose plan you want to display.
    
    For example, assume that a SQL plan baseline exists for a `SELECT` statement with the SQL ID `31d96zzzpcys9`.
    
2.  Query the plan by SQL ID.
    
    The following query displays execution plans for the statement with the SQL ID `31d96zzzpcys9`:
    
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
    
    The sample query results are as follows:
    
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
    
    The results show that the plan for SQL ID `31d96zzzpcys` is named `SQL_PLAN_52gvzja8jfysuc0e983c6` and was captured automatically.
    

> See Also:
> 
> -   "[SQL Management Base](overview-of-sql-plan-management.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS378) to learn about additional parameters used by the `DISPLAY_SQL_PLAN_BASELINE` function

## Loading SQL Plan Baselines

Using `DBMS_SPM`, you can initiate the bulk load of a set of existing plans into a SQL plan baseline.

### About Loading SQL Plan Baselines

The `DBMS_SPM` package enables you to load plans from multiple sources.

The goal of this task is to load plans from the following sources:

-   AWR
    
    Load plans from Automatic Workload Repository (AWR) snapshots. You must specify the beginning and ending of the snapshot range. Optionally, you can apply a filter to load only plan that meet specified criteria. By default, the optimizer uses the loaded plans the next time that the database executes the SQL statements.
    
-   Shared SQL area
    
    Load plans for statements directly from the shared SQL area, which is in the shared pool of the SGA. By applying a filter on the module name, the schema, or the SQL ID you identify the SQL statement or set of SQL statements to capture. The optimizer uses the plans the next time that the database executes the SQL statements.
    
    Loading plans directly from the shared SQL area is useful when application SQL has been hand-tuned using hints. Because you probably cannot change the SQL to include the hint, populating the SQL plan baseline ensures that the application SQL uses optimal plans.
    
-   SQL tuning set (STS)
    
    Capture the plans for a SQL workload into an STS, and then load the plans into the SQL plan baselines. The optimizer uses the plans the next time that the database executes the SQL statements. Bulk loading execution plans from an STS is an effective way to prevent plan regressions after a database upgrade.
    
-   Staging table
    
    Use the `DBMS_SPM` package to define a staging table, `DBMS_SPM.PACK_STGTAB_BASELINE` to copy the baselines into a staging table, and Oracle Data Pump to transfer the table to another database. On the destination database, use `DBMS_SPM.UNPACK_STGTAB_BASELINE` to unpack the plans from the staging table and put the baselines into the SMB.
    
    A use case is the introduction of new SQL statements into the database from a new application module. A vendor can ship application software with SQL plan baselines for the new SQL. In this way, the new SQL uses plans that are known to give optimal performance under a standard test configuration. Alternatively, if you develop or test an application in-house, export the correct plans from the test database and import them into the production database.
    
-   Stored outline
    
    Migrate stored outlines to SQL plan baselines. After the migration, you maintain the same plan stability that you had using stored outlines while being able to use the more advanced features provided by SQL Plan Management, such as plan evolution. See .
    

> See Also:
> 
> -   "[Migrating Stored Outlines to SQL Plan Baselines](migrating-stored-outlines.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68172) to learn about the `DBMS_SPM.PACK_STGTAB_BASELINE` Function

### Loading Plans from AWR

This topic explains how to load plans from AWR using PL/SQL.

Load plans with the `LOAD_PLANS_FROM_AWR` function of the `DBMS_SPM` package. The following table describes some function parameters.

Table 29-5 LOAD\_PLANS\_FROM\_AWR Parameters

| Function Parameter | Description                                                                                                                                                                                                                                                                                                                                   |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `begin_snap`       | Number of the beginning snapshot in the range. Required.                                                                                                                                                                                                                                                                                      |
| `end_snap`         | Number of the ending snapshot in the range. Required.                                                                                                                                                                                                                                                                                         |
| `basic_filter`     | A filter applied to AWR to select only qualifying plans to be loaded. The default null means that all plans in AWR are selected. The filter can take the form of any `WHERE` clause predicate that can be specified against the column `DBA_HIST_SQLTEXT.SQL_TEXT`. An example is `basic_filter => 'sql_text like ''SELECT /*LOAD_STS*/%'''`. |
| `fixed`            | Default `NO` means the loaded plans are used as nonfixed plans. `YES` means the loaded plans are fixed plans. "[Plan Selection](overview-of-sql-plan-management.md)" explains that the optimizer chooses a fixed plan in the plan baseline over a nonfixed plan.                                                                              |

This section explains how to load plans using the command line. In Cloud Control, go to the SQL Plan Baseline subpage (shown in [Figure 29-1](managing-sql-plan-baselines.md)) and click Load to load plan baselines from AWR.

This tutorial assumes the following:

-   You want to load plans for the following query into the SMB:
    
    ```
    SELECT /*LOAD_AWR*/ *
    FROM   sh.sales
    WHERE  quantity_sold > 40
    ORDER BY prod_id;
    ```
    
-   You want the loaded plans to be nonfixed.
    
-   The user `sh` has privileges to query `DBA_HIST_SNAPSHOT` and `DBA_SQL_PLAN_BASELINES`, execute `DBMS_WORKLOAD_REPOSITORY.CREATE_SNAPSHOT`, and execute `DBMS_SPM.LOAD_PLANS_FROM_AWR`.
    

To load plans from the shared SQL area:

1.  Log in to the database with the appropriate privileges, and then query the most recent 3 AWR snapshots.
    
    For example, query `DBA_HIST_SNAPSHOT` as follows:
    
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
    
2.  Query `sh.sales`, using the `LOAD_AWR` tag to identify the SQL statement.
    
    For example, use the following query:
    
    ```
    SELECT /*LOAD_AWR*/ *
    FROM   sh.sales
    WHERE  quantity_sold > 40
    ORDER BY prod_id;
    ```
    
3.  Take a new AWR snapshot.
    
    For example, use the following program:
    
    ```
    EXEC DBMS_WORKLOAD_REPOSITORY.CREATE_SNAPSHOT;
    ```
    
4.  Query the most recent 3 AWR snapshots to confirm that a new snapshot was taken.
    
    For example, query `DBA_HIST_SNAPSHOT` as follows:
    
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
    
5.  Load the plans for the most recent 2 snapshots from AWR.
    
    For example, execute the `LOAD_PLANS_FROM_AWR` function in SQL\*Plus to load the plans from snapshot `212` to `213`:
    
    ```
    VARIABLE v_plan_cnt NUMBER
    EXEC :v_plan_cnt := DBMS_SPM.LOAD_PLANS_FROM_AWR(begin_snap => 212, end_snap => 213);
    ```
    
    In the preceding example, the variable `v_plan_cnt` contains the number of plans that were loaded.
    
6.  Query the data dictionary to ensure that the plans were loaded into the baseline for the `LOAD_AWR` statement.
    
    The following statement queries `DBA_SQL_PLAN_BASELINES` (sample output included):
    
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
    
    The output shows that the plan is accepted, which means that it is in the plan baseline for the statement. Also, the origin is `MANUAL-LOAD-FROM-AWR`, which means that the statement was loaded manually from AWR rather than automatically captured.
    

> See Also:
> 
> -   "[Fixed Plans](overview-of-sql-plan-management.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS150) to learn how to use the `DBMS_SPM.LOAD_PLANS_FROM_AWR` function
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23714) to learn more about the `DBA_SQL_PLAN_BASELINES` view

### Loading Plans from the Shared SQL Area

This topic explains how to load plans from the shared SQL area, also called the cursor cache, using PL/SQL.

Load plans with the `LOAD_PLANS_FROM_CURSOR_CACHE` function of the `DBMS_SPM` package. The following table describes some function parameters.

Table 29-6 LOAD\_PLANS\_FROM\_CURSOR\_CACHE Parameters

| Function Parameter | Description                                                                                                                                                                                                                                                      |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sql_id`           | SQL statement identifier. Identifies a SQL statement in the shared SQL area.                                                                                                                                                                                     |
| `fixed`            | Default `NO` means the loaded plans are used as nonfixed plans. `YES` means the loaded plans are fixed plans. "[Plan Selection](overview-of-sql-plan-management.md)" explains that the optimizer chooses a fixed plan in the plan baseline over a nonfixed plan. |

This section explains how to load plans using the command line. In Cloud Control, go to the SQL Plan Baseline subpage (shown in [Figure 29-1](managing-sql-plan-baselines.md)) and click Load to load plan baselines from the shared SQL area.

This tutorial assumes the following:

-   You have executed the following query:
    
    ```
    SELECT /*LOAD_CC*/ *
    FROM   sh.sales
    WHERE  quantity_sold > 40
    ORDER BY prod_id;
    ```
    
-   You want the loaded plans to be nonfixed.
    

To load plans from the shared SQL area:

1.  Connect SQL\*Plus to the database with the appropriate privileges, and then determine the SQL IDs of the relevant statements in the shared SQL area.
    
    For example, query `V$SQL` for the SQL ID of the `sh.sales` query (sample output included):
    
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
    
    The preceding output shows that the SQL ID of the statement is `27m0sdw9snw59`.
    
2.  Load the plans for the specified statements into the SQL plan baseline.
    
    For example, execute the `LOAD_PLANS_FROM_CURSOR_CACHE` function in SQL\*Plus to load the plan for the statement with the SQL ID `27m0sdw9snw59`:
    
    ```
    VARIABLE v_plan_cnt NUMBER
    BEGIN
      :v_plan_cnt:=DBMS_SPM.LOAD_PLANS_FROM_CURSOR_CACHE( 
        sql_id => '27m0sdw9snw59');
    END;
    ```
    
    In the preceding example, the variable `v_plan_cnt` contains the number of plans that were loaded.
    
3.  Query the data dictionary to ensure that the plans were loaded into the baseline for the statement.
    
    The following statement queries `DBA_SQL_PLAN_BASELINES` (sample output included):
    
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
    
    The output shows that the plan is accepted, which means that it is in the plan baseline for the statement. Also, the origin is `MANUAL-LOAD-FROM-CC`, which means that the statement was loaded manually from the shared SQL area rather than automatically captured.
    

> See Also:
> 
> -   "[Fixed Plans](overview-of-sql-plan-management.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS150) to learn how to use the `DBMS_SPM.LOAD_PLANS_FROM_CURSOR_CACHE` function
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23714) to learn more about the `DBA_SQL_PLAN_BASELINES` view

### Loading Plans from a SQL Tuning Set

A **SQL tuning set** (STS) is a database object that includes one or more SQL statements, execution statistics, and execution context. This topic explains how to load plans from an STS.

Load plans with the `DBMS_SPM.LOAD_PLANS_FROM_SQLSET` function or using Cloud Control. The following table describes some function parameters.

Table 29-7 LOAD\_PLANS\_FROM\_SQLSET Parameters

| Function Parameter | Description                                                                                                                                                                                                                                                                      |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sqlset_name`      | Name of the STS from which the plans are loaded into SQL plan baselines.                                                                                                                                                                                                         |
| `basic_filter`     | A filter applied to the STS to select only qualifying plans to be loaded. The filter can take the form of any `WHERE` clause predicate that can be specified against the view `DBA_SQLSET_STATEMENTS`. An example is `basic_filter => 'sql_text like ''SELECT /*LOAD_STS*/%'''`. |
| `fixed`            | Default `NO` means the loaded plans are used as nonfixed plans. `YES` means the loaded plans are fixed plans. "[Plan Selection](overview-of-sql-plan-management.md)" explains that the optimizer chooses a fixed plan in the plan baseline over a nonfixed plan.                 |

This section explains how to load plans from the command line. In Cloud Control, go to the SQL Plan Baseline subpage (shown in [Figure 29-1](managing-sql-plan-baselines.md)) and click Load to load plan baselines from SQL tuning sets.

Assumptions

This tutorial assumes the following:

-   You want the loaded plans to be nonfixed.
    
-   You have executed the following query:
    
    ```
    SELECT /*LOAD_STS*/ *
    FROM   sh.sales
    WHERE  quantity_sold > 40
    ORDER BY prod_id;
    ```
    
-   You have loaded the plan from the shared SQL area into the SQL tuning set named `SPM_STS`, which is owned by user `SPM`.
    
-   After the operation, you want to drop the STS using `DBMS_SQLTUNE.DROP_SQLSET` rather than the equivalent D`BMS_SQLSET.DROP_SQLSET`.
    

To load plans from a SQL tuning set:

1.  Connect SQL\*Plus to the database with the appropriate privileges, and then verify which plans are in the SQL tuning set.
    
    For example, query `DBA_SQLSET_STATEMENTS` for the STS name (sample output included):
    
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
    
    The output shows that the plan for the `select /*LOAD_STS*/` statement is in the STS.
    
2.  Load the plan from the STS into the SQL plan baseline.
    
    For example, in SQL\*Plus execute the function as follows:
    
    ```
    VARIABLE v_plan_cnt NUMBER
    EXECUTE :v_plan_cnt := DBMS_SPM.LOAD_PLANS_FROM_SQLSET( -
               sqlset_name  => 'SPM_STS', -
               basic_filter => 'sql_text like ''SELECT /*LOAD_STS*/%''' );
    ```
    
    The `basic_filter` parameter specifies a `WHERE` clause that loads only the plans for the queries of interest. The variable `v_plan_cnt` stores the number of plans loaded from the STS.
    
3.  Query the data dictionary to ensure that the plan was loaded into the baseline for the statement.
    
    The following statement queries the `DBA_SQL_PLAN_BASELINES` view (sample output included).
    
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
    
    The output shows that the plan is accepted, which means that it is in the plan baseline. Also, the origin is `MANUAL-LOAD-FROM-STS`, which means that the plan was loaded manually from a SQL tuning set rather than automatically captured.
    
4.  Optionally, drop the STS.
    
    For example, execute `DBMS_SQLTUNE.DROP_SQLSET` to drop the `SPM_STS` tuning set as follows:
    
    ```
    EXEC SYS.DBMS_SQLTUNE.DROP_SQLSET( sqlset_name  => 'SPM_STS', -
                                       sqlset_owner => 'SPM' );
    ```
    

> See Also:
> 
> -   "[Command-Line Interface to SQL Tuning Sets](managing-sql-tuning-sets.md)"
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23470) to learn about the `DBA_SQL_PLAN_BASELINES` view
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68170) to learn about the `DBMS_SPM.LOAD_PLANS_FROM_SQLSET` function

### Loading Plans from a Staging Table

You may want to transfer optimal plans from a source database to a different destination database.

For example, you may have investigated a set of plans on a test database and confirmed that they have performed well. You may then want to load these plans into a production database.

A staging table is a table that, for the duration of its existence, stores plans so that the plans do not disappear from the table while you are unpacking them. Use the `DBMS_SPM.CREATE_STGTAB_BASELINE` procedure to create a staging table. To pack (insert row into) and unpack (extract rows from) the staging table, use the `PACK_STGTAB_BASELINE` and `UNPACK_STGTAB_BASELINE` functions of the `DBMS_SPM` package. Oracle Data Pump Import and Export enable you to copy the staging table to a different database.

Figure 29-3 Loading Plans from a Staging Table

![alt=Description of Figure 29-3 follows](.img/tgsql_tgsql_vm_006.png)  
[Description of "Figure 29-3 Loading Plans from a Staging Table"](img_text/tgsql_vm_006.md)

Export plans with the `PACK_STGTAB_BASELINE` function of the `DBMS_SPM` package, and then import them with `UNPACK_STGTAB_BASELINE`. The following table describes some function parameters.

Table 29-8 PACK\_STGTAB\_BASELINE and UNPACK\_STGTAB\_BASELINE Parameters

| Function Parameter | Description                                                                                                                                                                                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `table_name`       | Specifies the table to be imported or exported.                                                                                                                                                                                                              |
| `origin`           | Origin of SQL plan baseline. These procedures accept all possible values of `DBA_SQL_PLAN_BASELINES.ORIGIN` as the `origin` argument. For example, the `origin` parameter permits `MANUAL-LOAD-FROM-STS`, `MANUAL-LOAD-FROM-AWR`, and `MANUAL-LOAD-FROM-CC`. |

This tutorial assumes the following:

-   You want to create a staging table named `stage1` in the source database.
    
-   You want to load all plans owned by user `spm` into the staging table.
    
-   You want to transfer the staging table to a destination database.
    
-   You want to load the plans in `stage1` as fixed plans.
    

To transfer a set of SQL plan baselines from one database to another:

1.  Connect SQL\*Plus to the source database with the appropriate privileges, and then create a staging table using the `CREATE_STGTAB_BASELINE` procedure.
    
    The following example creates a staging table named `stage1`:
    
    ```
    BEGIN
      DBMS_SPM.CREATE_STGTAB_BASELINE (
        table_name => 'stage1');
    END;
    /
    ```
    
2.  On the source database, pack the SQL plan baselines you want to export from the SQL management base into the staging table.
    
    The following example packs enabled plan baselines created by user `spm` into staging table `stage1`. Select SQL plan baselines using the plan name (`plan_name`), SQL handle (`sql_handle`), or any other plan criteria. The `table_name` parameter is mandatory.
    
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
    
3.  Export the staging table `stage1` into a dump file using Oracle Data Pump Export.
    
4.  Transfer the dump file to the host of the destination database.
    
5.  On the destination database, import the staging table `stage1` from the dump file using the Oracle Data Pump Import utility.
    
6.  On the destination database, unpack the SQL plan baselines from the staging table into the SQL management base.
    
    The following example unpacks all fixed plan baselines stored in the staging table `stage1`:
    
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
    

> See Also:
> 
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS150) for more information about using the `DBMS_SPM` package
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23714) to learn more about the `DBA_SQL_PLAN_BASELINES` view
>     
> -   [Oracle Database Utilities](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SUTIL100) for detailed information about using the Data Pump Export and Import utilities
