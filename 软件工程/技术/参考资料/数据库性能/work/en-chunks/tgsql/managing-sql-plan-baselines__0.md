# 29 Managing SQL Plan Baselines

This chapter explains the concepts and tasks relating to SQL plan management using the `DBMS_SPM` package.

> See Also:
> 
> -   "[Migrating Stored Outlines to SQL Plan Baselines](migrating-stored-outlines.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-D6EC284C-053D-417D-B887-94422BCB4E3A) to learn more about `DBMS_SPM`

## About Managing SQL Plan Baselines

This topic describes the available interfaces and basic tasks for SQL plan management.

### User Interfaces for SQL Plan Management

You can access the `DBMS_SPM` package through Cloud Control or through the command line.

#### Accessing the SQL Plan Baseline Page in Cloud Control

The SQL Plan Control page in Cloud Control is a GUI that shows information about SQL profiles, SQL patches, and SQL plan baselines.

To access the SQL Plan Baseline page:

1.  Log in to Cloud Control with the appropriate credentials.
    
2.  Under the Targets menu, select Databases.
    
3.  In the list of database targets, select the target for the Oracle Database instance that you want to administer.
    
4.  If prompted for database credentials, then enter the minimum credentials necessary for the tasks you intend to perform.
    
5.  From the Performance menu, select SQL, then SQL Plan Control.
    
    The SQL Plan Control page appears.
    
6.  Click Files to view the SQL Plan Baseline subpage, shown in [Figure 29-1](managing-sql-plan-baselines.md).
    
    Figure 29-1 SQL Plan Baseline Subpage
    
    ![alt=Description of Figure 29-1 follows](.img/tgsql_sql_plan_control.gif)  
    [Description of "Figure 29-1 SQL Plan Baseline Subpage"](img_text/sql_plan_control.md)
    
    You can perform most SQL plan management tasks in this page or in pages accessed through this page.
    

> See Also:
> 
> -   Cloud Control context-sensitive online help to learn about the options on the SQL Plan Baseline subpage
>     
> -   "[Managing the SPM Evolve Advisor Task](managing-sql-plan-baselines.md)"

#### DBMS\_SPM Package

On the command line, use the `DBMS_SPM` and `DBMS_XPLAN` PL/SQL packages to perform most SQL plan management tasks.

The following table describes the most relevant `DBMS_SPM` procedures and functions for creating, dropping, and loading SQL plan baselines.

Table 29-1 DBMS\_SPM Procedures and Functions

| Procedure or Function          | Description                                                                                                                |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `CONFIGURE`                    | This procedure changes configuration options for the SMB in name/value format.                                             |
| `CREATE_STGTAB_BASELINE`       | This procedure creates a staging table that enables you to transport SQL plan baselines from one database to another.      |
| `DROP_SQL_PLAN_BASELINE`       | This function drops some or all plans in a plan baseline.                                                                  |
| `LOAD_PLANS_FROM_CURSOR_CACHE` | This function loads plans in the shared SQL area (also called the cursor cache) into SQL plan baselines.                   |
| `LOAD_PLANS_FROM_SQLSET`       | This function loads plans in an STS into SQL plan baselines.                                                               |
| `LOAD_PLANS_FROM_AWR`          | This function loads plans from AWR into SQL plan baselines.                                                                |
| `PACK_STGTAB_BASELINE`         | This function packs SQL plan baselines, which means that it copies them from the SMB into a staging table.                 |
| `UNPACK_STGTAB_BASELINE`       | This function unpacks SQL plan baselines, which means that it copies SQL plan baselines from a staging table into the SMB. |

Also, you can use `DBMS_XPLAN.DISPLAY_SQL_PLAN_BASELINE` to show one or more execution plans for the SQL statement identified by SQL handle.

> See Also:
> 
> -   "[About the DBMS\_SPM Evolve Functions](managing-sql-plan-baselines.md)" describes the functions related to SQL plan evolution.
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS150) to learn about the `DBMS_SPM` and `DBMS_XPLAN` packages

### Basic Tasks in SQL Plan Management

This topic explains the basic tasks in using SQL plan management to prevent performance regressions and enable the optimizer to consider new execution plans.

The tasks are as follows:

-   Set initialization parameters to control whether the database captures and uses SQL plan baselines, and whether it evolves new plans.
    
    See "[Configuring SQL Plan Management](managing-sql-plan-baselines.md)".
    
-   Display plans in a SQL plan baseline.
    
    See "[Displaying Plans in a SQL Plan Baseline](managing-sql-plan-baselines.md)".
    
-   Manually load plans into SQL plan baselines.
    
    Load plans from AWR, SQL tuning sets, the shared SQL area, a staging table, or stored outlines.
    
    See "[Loading SQL Plan Baselines](managing-sql-plan-baselines.md)".
    
-   Manually evolve plans into SQL plan baselines.
    
    Use PL/SQL to verify the performance of specified plans and add them to plan baselines.
    
    See "[Evolving SQL Plan Baselines Manually](managing-sql-plan-baselines.md)".
    
-   Drop all or some plans in SQL plan baselines.
    
    See "[Dropping SQL Plan Baselines](managing-sql-plan-baselines.md)".
    
-   Manage the SMB.
    
    Alter disk space limits and change the length of the plan retention policy.
    
    See "[Managing the SQL Management Base](managing-sql-plan-baselines.md)".
    
-   Migrate stored outlines to SQL plan baselines.
    
    See "[Migrating Stored Outlines to SQL Plan Baselines](migrating-stored-outlines.md)".
    

## Configuring SQL Plan Management

You can configure the capture and use of SQL plan baselines, and the SPM Evolve Advisor task.

### Configuring the Capture and Use of SQL Plan Baselines

You control SQL plan management with the initialization parameters `OPTIMIZER_CAPTURE_SQL_PLAN_BASELINES` and `OPTIMIZER_USE_SQL_PLAN_BASELINES`.

The default values are as follows:

-   `OPTIMIZER_CAPTURE_SQL_PLAN_BASELINES=false`
    
    For any repeatable SQL statement that does not already exist in the plan history, the database does not automatically create an initial SQL plan baseline for the statement.
    
    If `OPTIMIZER_CAPTURE_SQL_PLAN_BASELINES=true`, then you can use the `DBMS_SPM.CONFIGURE` procedure to configure filters that determine which statements are eligible for plan capture. By default, no filters are configured, which means that all repeatable statements are eligible for plan capture.
    
-   `OPTIMIZER_USE_SQL_PLAN_BASELINES=true`
    
    For any SQL statement that has an existing SQL plan baseline, the database automatically adds new plans to the SQL plan baseline as unaccepted plans.
    

> Note:
> 
> The settings of the preceding parameters are independent of each other. For example, if `OPTIMIZER_CAPTURE_SQL_PLAN_BASELINES` is `true`, then the database creates initial plan baselines for new statements even if `OPTIMIZER_USE_SQL_PLAN_BASELINES` is `false`.

If the default behavior is what you intend, then skip this section.

The following sections explain how to change the default parameter settings from the command line. If you use Cloud Control, then set these parameters in the SQL Plan Baseline subpage.

> See Also:
> 
> -   "[Figure 29-1](managing-sql-plan-baselines.md)"
>     
> -   "[Automatic Initial Plan Capture](overview-of-sql-plan-management.md)"
>     
> -   "[Plan Selection](overview-of-sql-plan-management.md)"

#### Enabling Automatic Initial Plan Capture for SQL Plan Management

Setting the `OPTIMIZER_CAPTURE_SQL_PLAN_BASELINES` initialization parameter to `true` is all that is necessary for the database to automatically create an initial SQL plan baseline for any eligible SQL statement not already in the plan history.

By default, the database considers all repeatable SQL statements as eligible for capture, with the following exceptions:

-   `CREATE TABLE` when the `AS SELECT` clause is not specified
    
-   `DROP TABLE`
    
-   `INSERT INTO ... VALUES`
    

> Caution:
> 
> By default, when automatic baseline capture is enabled, the database creates a SQL plan baseline for every eligible repeatable statement, including all recursive SQL and monitoring SQL. Thus, automatic capture may result in the creation of an extremely large number of plan baselines. To limit the statements that are eligible for plan baselines, configure filters using the `DBMS_SPM.CONFIGURE` procedure.

The `OPTIMIZER_CAPTURE_SQL_PLAN_BASELINES` parameter does not control the automatic addition of newly discovered plans to a previously created SQL plan baseline.

To enable automatic initial plan capture for SQL plan management:

1.  In SQL\*Plus, log in to the database with the necessary privileges.
    
2.  Show the current settings for SQL plan management.
    
    For example, connect SQL\*Plus to the database with administrator privileges and execute the following command (sample output included):
    
    ```
    SHOW PARAMETER SQL_PLAN
    ```
    
    The following sample output shows that automatic initial plan capture is disabled:
    
    ```
    NAME                                 TYPE        VALUE
    ------------------------------------ ----------- -----
    optimizer_capture_sql_plan_baselines boolean     FALSE
    optimizer_use_sql_plan_baselines     boolean     TRUE
    ```
    
    If the parameters are set as you intend, then skip the remaining steps.
    
3.  To enable the automatic recognition of repeatable SQL statements and the generation of SQL plan baselines for these statements, enter the following statement:
    
    ```
    ALTER SYSTEM SET OPTIMIZER_CAPTURE_SQL_PLAN_BASELINES=true;
    ```
    

> See Also:
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-A562069E-BD44-4ABB-A987-0A13078F4E90) to learn more about `OPTIMIZER_CAPTURE_SQL_PLAN_BASELINES`

#### Configuring Filters for Automatic Plan Capture

If `OPTIMIZER_CAPTURE_SQL_PLAN_BASELINES=true`, then you can use the `DBMS_SPM.CONFIGURE` procedure to create an **automatic capture filter** for repeatable statements.

An automatic filter enables you to capture only statements that you want, and exclude noncritical statements. This technique saves space in the `SYSAUX` tablespace.

The following table describes the relevant parameters of the `DBMS_SPM.CONFIGURE` procedure.

Table 29-2 DBMS\_SPM.CONFIGURE Parameters

| Parameter         | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `parameter_name`  | The type of filter for automatic capture. Possible values are `AUTO_CAPTURE_SQL_TEXT`, `AUTO_CAPTURE_PARSING_SCHEMA_NAME`, `AUTO_CAPTURE_MODULE`, and `AUTO_CAPTURE_ACTION`.                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `parameter_value` | The search criteria for the automatic capture filter. When `parameter_name` is set to `AUTO_CAPTURE_SQL_TEXT`, the search pattern depends on the `allow` setting: -   `LIKE` The parameter uses this pattern when `allow=>true`. -   `NOT LIKE` The parameter uses this pattern when `allow=>false`. For all other non-null `parameter_name` values, the search pattern depends on the `allow` setting: -   `=` The parameter uses this pattern when `allow=>true`. -   `<>` The parameter uses this pattern when `allow=>false`. A null value removes the filter for `parameter_name` entirely. |
| `allow`           | Whether to include (`true`) or exclude (`false`) matching SQL statements and plans. If null, then the procedure ignores the specified parameter.                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

You can configure multiple parameters of different types. Also, you can specify multiple values for the same parameter in separate statements, which the database combines. The settings are additive: one parameter setting does not override a previous setting. For example, the following filter captures SQL in the parsing schema `SYS` or `SYSTEM`:

```
EXEC DBMS_SPM.CONFIGURE('AUTO_CAPTURE_PARSING_SCHEMA_NAME','SYS',true);
EXEC DBMS_SPM.CONFIGURE('AUTO_CAPTURE_PARSING_SCHEMA_NAME','SYSTEM',true);
```

However, you cannot configure multiple values for the same parameter in the same procedure. For example, you cannot specify multiple SQL text strings for `AUTO_CAPTURE_SQL_TEXT`.

The `DBA_SQL_MANAGEMENT_CONFIG` view shows the current parameter values.

This tutorial assumes the following:

-   The `OPTIMIZER_CAPTURE_SQL_PLAN_BASELINES` initialization parameter is set to `true`.
    
-   You want to include only statements parsed in the `sh` schema to be eligible for baselines.
    
-   You want to exclude statements that contain the text `TEST_ONLY`.
    

To filter out all statements except those parsed in the sh schema:

1.  Connect SQL\*Plus to the database with the appropriate privileges.
    
2.  To remove any existing filters for parsing schema and SQL text, execute the following PL/SQL programs:
    
    ```
    EXEC DBMS_SPM.CONFIGURE('AUTO_CAPTURE_PARSING_SCHEMA_NAME',null,true);
    EXEC DBMS_SPM.CONFIGURE('AUTO_CAPTURE_SQL_TEXT',null,true);
    ```
    
3.  Include only statements parsed in the `sh` schema for consideration for automatic capture:
    
    ```
    EXEC DBMS_SPM.CONFIGURE('AUTO_CAPTURE_PARSING_SCHEMA_NAME','sh',true);
    ```
    
4.  Exclude any statement that contains the text `TEST_ONLY` from consideration for automatic capture:
    
    ```
    EXEC DBMS_SPM.CONFIGURE('AUTO_CAPTURE_SQL_TEXT','%TEST_ONLY%',false);
    ```
    
5.  Optionally, to confirm the filters, query `DBA_SQL_MANAGEMENT_CONFIG`.
    
    For example, use the following query (sample output included):
    
    ```
    COL PARAMETER_NAME FORMAT a32
    COL PARAMETER_VALUE FORMAT a32
    
    SELECT PARAMETER_NAME, PARAMETER_VALUE 
    FROM   DBA_SQL_MANAGEMENT_CONFIG 
    WHERE  PARAMETER_NAME LIKE '%AUTO%';
    
    PARAMETER_NAME                   PARAMETER_VALUE
    -------------------------------- --------------------------------
    AUTO_CAPTURE_PARSING_SCHEMA_NAME parsing_schema IN (SH)
    AUTO_CAPTURE_MODULE
    AUTO_CAPTURE_ACTION
    AUTO_CAPTURE_SQL_TEXT            (sql_text NOT LIKE %TEST_ONLY%)
    ```
    

> See Also:
> 
> -   "[Automatic Initial Plan Capture](overview-of-sql-plan-management.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-D855D4B9-D071-4BB2-A554-38479867DE76) to learn more about the `DBMS_SPM.CONFIGURE` procedure
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-4E9C3D2A-93B8-49C5-9169-C54A9EB7431C) to learn more about the `DBA_SQL_MANAGEMENT_CONFIG` view

#### Disabling All SQL Plan Baselines

When you set the `OPTIMIZER_USE_SQL_PLAN_BASELINES` initialization parameter to `false`, the database does not use any plan baselines in the database.

Typically, you might want to disable one or two plan baselines, but not all of them. A possible use case might be testing the benefits of SQL plan management.

To disable all SQL plan baselines in the database:

1.  Connect SQL\*Plus to the database with the appropriate privileges, and then show the current settings for SQL plan management.
    
    For example, connect SQL\*Plus to the database with administrator privileges and execute the following command (sample output included):
    
    ```
    SQL> SHOW PARAMETER SQL_PLAN
     
    NAME                                 TYPE        VALUE
    ------------------------------------ ----------- -----
    optimizer_capture_sql_plan_baselines boolean     FALSE
    optimizer_use_sql_plan_baselines     boolean     TRUE
    ```
    
    If the parameters are set as you intend, then skip the remaining steps.
    
2.  To ignore all existing plan baselines enter the following statement:
    
    ```
    SQL> ALTER SYSTEM SET OPTIMIZER_USE_SQL_PLAN_BASELINES=false
    ```
    

> See Also:
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10292) to learn about the SQL plan baseline initialization parameters

### Managing the SPM Evolve Advisor Task

SPM Evolve Advisor is a SQL advisor that evolves plans that have recently been added to the SQL plan baseline. The advisor simplifies plan evolution by eliminating the requirement to do it manually.

#### Automatic SQL Plan Management

A SQL plan baseline prevents performance regressions caused by suboptimal plans.

The High Frequency SPM Evolve Advisor Task can be configured to identify execution plan changes and compare the performance of the new plan with plans previously captured in the automatic SQL tuning set

If an SQL statement does not have a SQL plan baseline, then the High Frequency SPM Evolve Advisor Task can sometimes resolve such performance regressions automatically. The advisor compares all available plans and chooses the best-performing plan as the baseline.

The SPM configuration parameter `AUTO_SPM_EVOLVE_TASK` controls Automatic SQL Plan Management. The setting `ON` enables this task in the background. It can also be set to `OFF`.

The following figure shows the workflow for the High Frequency SPM Evolve Advisor Task:

Figure 29-2 High Frequency SPM Evolve Advisor Task

![alt=Description of Figure 29-2 follows](.img/tgsql_auto_spm.png)  
[Description of "Figure 29-2 High Frequency SPM Evolve Advisor Task"](img_text/auto_spm.md)

Whenever it runs, the High Frequency SPM Evolve Advisor Task performs the following tasks:

1.  Searches AWR and ASTS for resource-intensive SQL statements.
    
2.  Looks for alternative plans in the automatic SQL tuning set.
    
3.  If multiple plans are identified, they are added to the SQL plan history.
    
4.  Test executes and measures the performance of the plans alternatives.
    
    The database test executes the statement and records the performance statistics.
    
5.  Performs either of the following actions, depending on whether the alternative plan performs better than the current plan:
    
    -   If performance is better, then High Frequency SPM Evolve Advisor accepts the plan. The alternative plan is now in the baseline.
        
    -   If performance is worse, then the plan remains in the statement history, but not the baseline.
        

> See Also:
> 
> -   [The Automatic SQL Tuning Set](sql-tuning-advisor.md), the system-maintained record of SQL execution plans and SQL statement performance metrics seen by the database. The High Frequency SPM Evolve Advisor Task compares the performance of a new plan with plans previously captured in the automatic SQL tuning set.
> -   [Oracle Database Licensing Information User Manual](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DBLIC-GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87) for details on which features are supported for different editions and services
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-E95C833E-9352-457A-A360-8D7E567EF2F5) to learn more about the `DBMS_SPM.SET_EVOLVE_TASK_PARAMETER` procedure

#### Enabling and Disabling the Automatic SPM Evolve Advisor Task

No separate scheduler client exists for the Automatic SPM Evolve Advisor task.

One client controls both Automatic SQL Tuning Advisor and Automatic SPM Evolve Advisor. Thus, the same task enables or disables both. You can also disable it using `DBMS_SPM.SET_EVOLVE_TASK_PARAMETER`.

To disable the Automatic SPM Evolve Advisor task:

1.  Log in to the database with the appropriate privileges.
    
2.  Set the `ALTERNATE_PLAN_BASELINE` parameter to null:
    
    ```
    BEGIN
       DBMS_SPM.SET_EVOLVE_TASK_PARAMETER(
          task_name => 'SYS_AUTO_SPM_EVOLVE_TASK',
          parameter => 'ALTERNATE_PLAN_BASELINE',
          value => '');
    END;
    /
    ```
    
3.  Set the `ALTERNATE_PLAN_SOURCE` parameter to an empty string:
    
    ```
    BEGIN
       DBMS_SPM.SET_EVOLVE_TASK_PARAMETER(
          task_name => 'SYS_AUTO_SPM_EVOLVE_TASK',
          parameter => 'ALTERNATE_PLAN_SOURCE',
          value => '');
    END;
    /
    ```
    

> See Also:
> 
> "[Enabling and Disabling the Automatic SQL Tuning Task](sql-tuning-advisor.md)" to learn how to enable and disable Automatic SPM Evolve Advisor

#### Configuring the Automatic SPM Evolve Advisor Task

Configure automatic plan evolution by using the `DBMS_SPM` package.

Overview of the Automatic SPM Evolve Advisor Task

Specify the automatic task parameters using the `SET_EVOLVE_TASK_PARAMETER` procedure. The following table describes some procedure parameters.

Table 29-3 DBMS\_SPM.SET\_EVOLVE\_TASK\_PARAMETER Parameters

| Parameter                 | Description                                                                                                                                                                                                                                                                                                                                                                                                                                     | Default                                                                                                                                                                                                 |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `alternate_plan_source`   | Determines which sources to search for additional plans: -   `AUTO` (the database selects the source automatically) -   `AUTOMATIC_WORKLOAD_REPOSITORY` -   `CURSOR_CACHE` -   `SQL_TUNING_SET` You can combine multiple values with the plus sign (`+`).                                                                                                                                                                                       | The default depends on whether the SPM Evolve Advisor task is automated or manual: -   If automated, the default is `AUTO`. -   If manual, the default is `CURSOR_CACHE+AUTOMATIC_WORKLOAD_REPOSITORY`. |
| `alternate_plan_baseline` | Determines which alternative plans should be loaded: -   `AUTO` lets Autonomous Database choose whether to load plans for statements with or without baselines. -   `EXISTING` loads alternate plans with for statements with existing baselines. -   `NEW` loads alternative plans for statements without a baseline, in which case a new baseline is created. You can combine multiple values with the plus sign (`+`), as in `EXISTING+NEW`. | `EXISTING`                                                                                                                                                                                              |
| `alternate_plan_limit`    | Specifies the maximum number of plans to load in total (that is, not the limit for each SQL statement).                                                                                                                                                                                                                                                                                                                                         | The default depends on whether the SPM Evolve Advisor task is automated or manual: -   If automated, the default is `UNLIMITED`. -   If manual, the default is `10`.                                    |
| `accept_plans`            | Specifies whether to accept recommended plans automatically. When `ACCEPT_PLANS` is `true`, SQL plan management automatically accepts all plans recommended by the task. When `ACCEPT_PLANS` is `false`, the task verifies the plans and generates a report of its findings, but does not evolve the plans automatically. You can use a report to identify new SQL plan baselines and accept them manually.                                     | `true` (regardless of whether the advisor is run automatically or manually)                                                                                                                             |
| `time_limit`              | Global time limit in seconds. This is the total time allowed for the task.                                                                                                                                                                                                                                                                                                                                                                      | The default depends on whether the SPM Evolve Advisor task is automated or manual: -   If automated, the default is `3600`. -   If manual, the default is `2147483646`.                                 |

Assumptions

The tutorial in this section assumes the following:

-   You can log in to the database as `SYS`. Because the `SYS_AUTO_SPM_EVOLVE_TASK` task is owned by `SYS`, only `SYS` can set task parameters.
    
-   You want the database to accept plans automatically.
    
-   You want the task to time out after 1200 seconds per execution.
    
-   You want the evolve task to look for up to a maximum of 500 plans in the shared SQL area and AWR repository
    

To set automatic evolution task parameters:

1.  Start SQL\*Plus, and then log in to the database as `SYS`.
    
2.  Query the current parameter settings for `SYS_AUTO_SPM_EVOLVE_TASK`.
    
    For example, connect SQL\*Plus to the database with administrator privileges and execute the following query:
    
    ```
    COL PARAMETER_NAME FORMAT a25
    COL VALUE FORMAT a42
    SELECT PARAMETER_NAME, PARAMETER_VALUE AS "VALUE"
    FROM   DBA_ADVISOR_PARAMETERS
    WHERE  ( (TASK_NAME = 'SYS_AUTO_SPM_EVOLVE_TASK') AND
             ( (PARAMETER_NAME = 'ACCEPT_PLANS') OR
               (PARAMETER_NAME LIKE '%ALT%') OR
               (PARAMETER_NAME = 'TIME_LIMIT') ) );
    ```
    
    Sample output appears as follows:
    
    ```
    PARAMETER_NAME            VALUE
    ------------------------- ------------------------------------------
    ALTERNATE_PLAN_LIMIT      0
    ALTERNATE_PLAN_SOURCE     CURSOR_CACHE+AUTOMATIC_WORKLOAD_REPOSITORY
    ALTERNATE_PLAN_BASELINE   EXISTING
    ACCEPT_PLANS              true
    TIME_LIMIT                3600
    ```
    
3.  Set parameters using PL/SQL code of the following form:
    
    ```
    BEGIN
      DBMS_SPM.SET_EVOLVE_TASK_PARAMETER(
        task_name => 'SYS_AUTO_SPM_EVOLVE_TASK'
    ,   parameter => parameter_name
    ,   value     => value
    );
    END;
    /
    ```
    
    For example, the following PL/SQL block configures the `SYS_AUTO_SPM_EVOLVE_TASK` task to automatically accept plans, seek up a maximum of 500 plans in the shared SQL area and AWR repository, and time out after 20 minutes:
    
    ```
    BEGIN
      DBMS_SPM.SET_EVOLVE_TASK_PARAMETER(
        task_name => 'SYS_AUTO_SPM_EVOLVE_TASK'
    ,   parameter => 'TIME_LIMIT'
    ,   value     => '1200'
    );
      DBMS_SPM.SET_EVOLVE_TASK_PARAMETER(
        task_name => 'SYS_AUTO_SPM_EVOLVE_TASK'
    ,   parameter => 'ACCEPT_PLANS'
    ,   value     => 'true'
    );
      DBMS_SPM.SET_EVOLVE_TASK_PARAMETER(
        task_name => 'SYS_AUTO_SPM_EVOLVE_TASK'
    ,   parameter => 'ALTERNATE_PLAN_LIMIT'
    ,   value     => '500'
    );
    END;
    /
    ```
    
4.  Optionally, confirm your changes by querying the current parameter settings for `SYS_AUTO_SPM_EVOLVE_TASK`.
    
    For example, execute the following query:
    
    ```
    SELECT PARAMETER_NAME, PARAMETER_VALUE AS "VALUE"
    FROM   DBA_ADVISOR_PARAMETERS
    WHERE  ( (TASK_NAME = 'SYS_AUTO_SPM_EVOLVE_TASK') AND
             ( (PARAMETER_NAME = 'ACCEPT_PLANS') OR
               (PARAMETER_NAME LIKE '%ALT%') OR
               (PARAMETER_NAME = 'TIME_LIMIT') ) );
    ```
    
    Sample output appears as follows:
    
    ```
    PARAMETER_NAME            VALUE
    ------------------------- ------------------------------------------
    ALTERNATE_PLAN_LIMIT      500
    ALTERNATE_PLAN_SOURCE     CURSOR_CACHE+AUTOMATIC_WORKLOAD_REPOSITORY
    ALTERNATE_PLAN_BASELINE   EXISTING
    ACCEPT_PLANS              true
    TIME_LIMIT                1200
    ```
    

> See Also:
> 
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68398) for complete reference information for `DBMS_SPM.SET_EVOLVE_TASK_PARAMETER`
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-B1D969D7-E8B6-4DEE-9B6D-0B9E9E66D764) to learn more about the `DBA_ADVISOR_PARAMETERS` view

#### Configuring the High-Frequency Automatic SPM Evolve Advisor Task

You can configure automatic plan evolution to occur more frequently.

##### About the High-Frequency Automatic SPM Evolve Advisor Task

The high-frequency SPM Evolve Advisor task complements the standard Automatic SPM Evolve Advisor task.

By default, `SYS_AUTO_SPM_EVOLVE_TASK` runs daily in the scheduled AutoTask maintenance window. If data changes frequently between two consecutive task executions, then the optimizer may choose suboptimal plans. For example, if product list prices change more frequently than executions of `SYS_AUTO_SPM_EVOLVE_TASK`, then more out-of-range queries may occur, possibly leading to suboptimal plans.

When you enable the high-frequency Automatic SPM Evolve Advisor task, `SYS_AUTO_SPM_EVOLVE_TASK` runs more frequently, performing the same operations during every execution. The high-frequency task runs every hour and runs for no longer than 30 minutes. These settings are not configurable. The frequent executions mean that the optimizer has more opportunities to find and evolve better performing plans.

Both the standard Automatic SPM Evolve Advisor task and high-frequency task have the same name: `SYS_AUTO_SPM_EVOLVE_TASK`. In `DBA_ADVISOR_EXECUTIONS`, the two tasks are distinguished by execution name. The name of the standard task execution has the form `EXEC_number`, whereas the name of the high-frequency execution has the form `SYS_SPM_timestamp`.

`DBMS_SPM.CONFIGURE` enables the high-frequency task, but has no dependency on the SPM Evolve Advisor. The standard task and high-frequency task are independent and are scheduled through two different frameworks.

> See Also:
> 
> -   [Oracle Database Licensing Information User Manual](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DBLIC-GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87) for details on which features are supported for different editions and services
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-D855D4B9-D071-4BB2-A554-38479867DE76) to learn more about the `DBMS_SPM.CONFIGURE` procedure

##### Enabling the High-Frequency Automatic SPM Evolve Advisor Task: Tutorial

To enable and disable the high-frequency Automatic SPM Evolve Advisor task, use the `DBMS_SPM.CONFIGURE` procedure.

You can set `auto_spm_evolve_task` to any of the following values:

-   `ON` — Enables the high-frequency SPM Evolve Advisor task.
    
-   `OFF` — Disables the high-frequency SPM Evolve Advisor task. This is the default.
    
-   `AUTO` — Allows the database to determine when to execute the high-frequency SPM Evolve Advisor task. In this release, `AUTO` is equivalent to `OFF`.
    

Note that the task interval and runtime are fixed and cannot be adjusted by the user.

To enable the high-frequency SPM Evolve Advisor task:

1.  Log in to the database as `SYS`.
    
2.  Query the current setting for `DBMS_SPM.CONFIGURE` (sample output included):
    
    ```
    COL PARAMETER_NAME FORMAT a32 
    COL PARAMETER_VALUE FORMAT a32 
    SELECT PARAMETER_NAME, PARAMETER_VALUE 
    FROM   DBA_SQL_MANAGEMENT_CONFIG 
    WHERE  PARAMETER_NAME LIKE '%SPM%';
    
    PARAMETER_NAME                   PARAMETER_VALUE
    -------------------------------- --------------------------------
    AUTO_SPM_EVOLVE_TASK             OFF
    AUTO_SPM_EVOLVE_TASK_INTERVAL    3600
    AUTO_SPM_EVOLVE_TASK_MAX_RUNTIME 1800
    ```
    
3.  Enable the task.
    
    Execute the following PL/SQL code:
    
    ```
    EXEC DBMS_SPM.CONFIGURE('AUTO_SPM_EVOLVE_TASK', 'ON');
    ```
    
4.  To confirm that the task is enabled, query the current setting for `AUTO_SPM_EVOLVE_TASK` (sample output included):
    
    ```
    COL PARAMETER_NAME FORMAT a32 
    COL PARAMETER_VALUE FORMAT a32 
    SELECT PARAMETER_NAME, PARAMETER_VALUE 
    FROM   DBA_SQL_MANAGEMENT_CONFIG 
    WHERE  PARAMETER_NAME = 'AUTO_SPM_EVOLVE_TASK';
    
    PARAMETER_NAME                   PARAMETER_VALUE
    -------------------------------- --------------------------------
    AUTO_SPM_EVOLVE_TASK             ON
    ```
    
5.  Optionally, wait a few hours, and then query the status of the task executions:
    
    ```
    SET LINESIZE 150
    COL TASK_NAME FORMAT a30
    COL EXECUTION_NAME FORMAT a30
    
    SELECT TASK_NAME, EXECUTION_NAME, STATUS 
    FROM   DBA_ADVISOR_EXECUTIONS 
    WHERE  TASK_NAME LIKE '%SPM%' 
    AND    (EXECUTION_NAME LIKE 'SYS_SPM%' OR EXECUTION_NAME LIKE 'EXEC_%') 
    ORDER BY EXECUTION_END;
    
    TASK_NAME                      EXECUTION_NAME                 STATUS
    ------------------------------ ------------------------------ ---------
    SYS_AUTO_SPM_EVOLVE_TASK       SYS_SPM_2019-06-03/13:15:26    COMPLETED
    SYS_AUTO_SPM_EVOLVE_TASK       SYS_SPM_2019-06-03/14:16:04    COMPLETED
    SYS_AUTO_SPM_EVOLVE_TASK       EXEC_6                         COMPLETED
    SYS_AUTO_SPM_EVOLVE_TASK       SYS_SPM_2019-06-03/15:16:32    COMPLETED
    SYS_AUTO_SPM_EVOLVE_TASK       SYS_SPM_2019-06-03/16:17:00    COMPLETED
    ...
    ```
    
    In the preceding output, `EXEC_6` is the execution name of the standard SPM Automatic Advisor task. The other executions are of the high-frequency task.
    
