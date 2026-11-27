# 26 Optimizing Access Paths with SQL Access Advisor

**SQL Access Advisor** is diagnostic software that identifies and helps resolve SQL performance problems by recommending indexes, materialized views, materialized view logs, or partitions to create, drop, or retain.

## About SQL Access Advisor

SQL Access Advisor accepts input from several sources, including SQL tuning sets, and then issues recommendations.

> Note:
> 
> Data visibility and privilege requirements may differ when using SQL Access Advisor with pluggable databases.

> See Also:
> 
> [Oracle Database Administrator’s Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN13885) for a table that summarizes how manageability features work in a container database (CDB)

### Purpose of SQL Access Advisor

SQL Access Advisor recommends the proper set of materialized views, materialized view logs, partitions, and indexes for a specified workload.

Materialized views, partitions, and indexes are essential when tuning a database to achieve optimum performance for complex, data-intensive queries. SQL Access Advisor takes an actual workload as input, or derives a hypothetical workload from a schema. The advisor then recommends access structures for faster execution path. The advisor provides the following advantages:

-   Does not require you to have expert knowledge
    
-   Makes decisions based on rules that reside in the optimizer
    
-   Covers all aspects of SQL access in a single advisor
    
-   Provides simple, user-friendly GUI wizards in Cloud Control
    
-   Generates scripts for implementation of recommendations
    

> See Also:
> 
> -   [Oracle Database 2 Day + Performance Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TDPPT170) to learn how to use SQL Access Advisor with Cloud Control
>     
> -   [Oracle Database Administrator’s Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-E4149397-FF37-4367-A12F-675433715904) to learn more about automated indexing
>     
> -   [Oracle Database Licensing Information User Manual](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DBLIC-GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87) for details on whether automated indexing is supported for different editions and services

### SQL Access Advisor Architecture

Automatic Tuning Optimizer is the central tool used by SQL Access Advisor.

The advisor can receive SQL statements as input from the sources shown in [Figure 26-1](sql-access-advisor.md), analyze these statements using the optimizer, and then make recommendations.

[Figure 26-1](sql-access-advisor.md) shows the basic architecture of SQL Access Advisor.

Figure 26-1 SQL Access Advisor Architecture

![alt=Description of Figure 26-1 follows](.img/tgsql_tgsql_vm_067.png)  
[Description of "Figure 26-1 SQL Access Advisor Architecture"](img_text/tgsql_vm_067.md)

> See Also:
> 
> "[About Automatic Tuning Optimizer](query-optimizer-concepts.md)"

#### Input to SQL Access Advisor

SQL Access Advisor requires a workload, which consists of one or more SQL statements, plus statistics and attributes that fully describe each statement.

A full workload contains all SQL statements from a target business application. A partial workload contains a subset of SQL statements.

As shown in [Figure 26-1](sql-access-advisor.md), SQL Access Advisor input can come from the following sources:

-   Shared SQL area
    
    The database uses the [shared SQL area](glossary.md) to analyze recent SQL statements that are currently in `V$SQL`.
    
-   SQL tuning set
    
    A [SQL tuning set (STS)](glossary.md) is a database object that stores SQL statements along with their execution context. When a set of SQL statements serve as input, the database must first construct and use an STS.
    
    > Note:
    > 
    > For best results, provide a workload as a SQL tuning set. The `DBMS_SQLTUNE` package provides helper functions that can create SQL tuning sets from common workload sources, such as the SQL cache, a user-defined workload stored in a table, and a hypothetical workload.
    
-   Hypothetical workload
    
    You can create a hypothetical workload from a schema by analyzing dimensions and constraints. This option is useful when you are initially designing your application.
    

> See Also:
> 
> -   "[About SQL Tuning Sets](managing-sql-tuning-sets.md)"
>     
> -   [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT1228) to learn about the shared SQL area

#### Filter Options for SQL Access Advisor

You can apply a filter to a workload to restrict what is analyzed.

For example, specify that the advisor look at only the 30 most resource-intensive statements in the workload, based on optimizer cost. This restriction can generate different sets of recommendations based on different workload scenarios.

SQL Access Advisor parameters control the recommendation process and customization of the workload. These parameters control various aspects of the process, such as the type of recommendation required and the naming conventions for what it recommends.

To set these parameters, use the `DBMS_ADVISOR.SET_TASK_PARAMETER` procedure. Parameters are persistent in that they remain set for the life span of the task. When a parameter value is set using `DBMS_ADVISOR.SET_TASK_PARAMETER`, the value does not change until you make another call to this procedure.

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65151) to learn about the `DBMS_ADVISOR.SET_TASK_PARAMETER` procedure

#### SQL Access Advisor Recommendations

A task recommendation can range from a simple to a complex solution.

The advisor can recommend that you create database objects such as the following:

-   Indexes
    
    SQL Access Advisor index recommendations include bitmap, function-based, and B-tree indexes. A bitmap index offers a reduced response time for many types of ad hoc queries and reduced storage requirements compared to other indexing techniques. B-tree indexes are most commonly used in a data warehouse to index unique or near-unique keys. SQL Access Advisor materialized view recommendations include fast refreshable and full refreshable materialized views, for either general rewrite or exact text match rewrite.
    
-   Materialized views
    
    SQL Access Advisor, using the `TUNE_MVIEW` procedure, also recommends how to optimize materialized views so that they can be fast refreshable and take advantage of general query rewrite.
    
-   Materialized view logs
    
    A materialized view log is a table at the materialized view's master site or master materialized view site that records all DML changes to the master table or master materialized view. A fast refresh of a materialized view is possible only if the materialized view's master has a materialized view log.
    
-   Partitions
    
    SQL Access Advisor can recommend partitioning on an existing unpartitioned base table to improve performance. Furthermore, it may recommend new indexes and materialized views that are themselves partitioned.
    
    While creating new partitioned indexes and materialized view is no different from the unpartitioned case, partition existing base tables with care. This is especially true when indexes, views, constraints, or triggers are defined on the table.
    

To make recommendations, SQL Access Advisor relies on structural statistics about table and index cardinalities of dimension level columns, `JOIN KEY` columns, and fact table key columns. You can gather exact or estimated statistics with the `DBMS_STATS` package.

Because gathering statistics is time-consuming and full statistical accuracy is not required, it is usually preferable to estimate statistics. Without gathering statistics on a specified table, queries referencing this table are marked as invalid in the workload, resulting in no recommendations for these queries. It is also recommended that all existing indexes and materialized views have been analyzed.

> See Also:
> 
> -   "[About Manual Statistics Collection with DBMS\_STATS](gathering-optimizer-statistics.md)"
>     
> -   [Oracle Database Data Warehousing Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DWHSG0081) to learn more about materialized views
>     
> -   [Oracle Database VLDB and Partitioning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=VLDBG00101) to learn more about partitions

#### SQL Access Advisor Actions

In general, each recommendation provides a benefit for a set of queries.

All individual actions in a recommendation must be implemented together to achieve the full benefit. Recommendations can share actions.

For example, a `CREATE INDEX` statement could provide a benefit for several queries, but some queries might benefit from an additional `CREATE MATERIALIZED VIEW` statement. In that case, the advisor would generate two recommendations: one for the set of queries that require only the index, and another one for the set of queries that require both the index and the materialized view.

##### Types of Actions

SQL Access Advisor makes several different types of recommendations.

Recommendations include the following types of actions:

-   `PARTITION BASE TABLE`
    
    This action partitions an existing unpartitioned base table.
    
-   `CREATE|DROP|RETAIN {MATERIALIZED VIEW|MATERIALIZED VIEW LOG|INDEX}`
    
    The `CREATE` actions corresponds to new access structures. `RETAIN` recommends keeping existing access structures. SQL Access Advisor only recommends `DROP` when the `WORKLOAD_SCOPE` parameter is set to `FULL`.
    
-   `GATHER STATS`
    
    This action generates a call to a `DBMS_STATS` procedure to gather statistics on a newly generated access structure.
    

Multiple recommendations may refer to the same action. However, when generating a script for the recommendation, you only see each action once.

> See Also:
> 
> -   "[About Manual Statistics Collection with DBMS\_STATS](gathering-optimizer-statistics.md)"
>     
> -   "[Viewing SQL Access Advisor Task Results](sql-access-advisor.md)" to learn how to view actions and recommendations

##### Guidelines for Interpreting Partitioning Recommendations

When SQL Access Advisor determines that partitioning a base table would improve performance, the advisor adds a partition action to every recommendation containing a query referencing the table. In this way, index and materialized view recommendations are implemented on the correctly partitioned tables.

SQL Access Advisor may recommend partitioning an existing nonpartitioned base table. When the advisor implementation script contains partition recommendations, note the following issues:

-   Partitioning an existing table is a complex and extensive operation, which may take considerably longer than implementing a new index or materialized view. Sufficient time should be reserved for implementing this recommendation.
    
-   While index and materialized view recommendations are easy to reverse by deleting the index or view, a table, after being partitioned, cannot easily be restored to its original state. Therefore, ensure that you back up the database before executing a script containing partition recommendations.
    
-   While repartitioning a base table, SQL Access Advisor scripts make a temporary copy of the original table, which occupies the same amount of space as the original table. Therefore, the repartitioning process requires sufficient free disk space for another copy of the largest table to be repartitioned. Ensure that such space is available before running the implementation script.
    
    The partition implementation script attempts to migrate dependent objects such as indexes, materialized views, and constraints. However, some object cannot be automatically migrated. For example, PL/SQL stored procedures defined against a repartitioned base table typically become invalid and must be recompiled.
    
-   If you decide not to implement a partition recommendation, then all other recommendations on the same table in the same script (such as `CREATE INDEX` and `CREATE MATERIALIZED VIEW` recommendations) depend on the partitioning recommendation. To obtain accurate recommendations, do not simply remove the partition recommendation from the script. Rather, rerun the advisor with partitioning disabled, for example, by setting parameter `ANALYSIS_SCOPE` to a value that does not include the keyword `TABLE`.
    

> See Also:
> 
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF01207) for `CREATE DIRECTORY` syntax
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65121) for detailed information about the `DBMS_ADVISOR.GET_TASK_SCRIPT` function

#### SQL Access Advisor Repository

Information required and generated by SQL Access Advisor resides in the Advisor repository, which is in the data dictionary.

The SQL Access Advisor repository has the following benefits:

-   Collects a complete workload for SQL Access Advisor
    
-   Supports historical data
    
-   Is managed by the database
    

### User Interfaces for SQL Access Advisor

Oracle recommends that you use SQL Access Advisor through its GUI wizard, which is available in Cloud Control.

You can also invoke SQL Access Advisor through the `DBMS_ADVISOR` package. This chapter explains how to use the API.

> See Also:
> 
> -   [Oracle Database 2 Day + Performance Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TDPPT170) explains how to use the SQL Access Advisor wizard.
>     
> -   See [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS350) for complete semantics and syntax.

#### Accessing the SQL Access Advisor: Initial Options Page Using Cloud Control

The SQL Access Advisor: Initial Options page in Cloud Control is the starting page for a wizard that guides you through the process of obtaining recommendations.

To access the SQL Access Advisor: Initial Options page:

1.  Log in to Cloud Control with the appropriate credentials.
    
2.  Under the Targets menu, select Databases.
    
3.  In the list of database targets, select the target for the Oracle Database instance that you want to administer.
    
4.  If prompted for database credentials, then enter the minimum credentials necessary for the tasks you intend to perform.
    
5.  From the Performance menu, select SQL, then SQL Access Advisor.
    
    The SQL Access Advisor: Initial Options page appears., shown in [Figure 26-2](sql-access-advisor.md).
    
    Figure 26-2 SQL Access Advisor: Initial Options
    
    ![alt=Description of Figure 26-2 follows](.img/tgsql_sql_access_advisor_wiz.gif)  
    [Description of "Figure 26-2 SQL Access Advisor: Initial Options"](img_text/sql_access_advisor_wiz.md)
    
    You can perform most SQL plan management tasks in this page or in pages accessed through this page.
    

> See Also:
> 
> -   Cloud Control context-sensitive online help to learn about the options on the SQL Access Advisor: Initial Options page
>     
> -   [Oracle Database 2 Day + Performance Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-4DF1C69C-0363-44AE-A760-7C6B66EA2746) to learn how to configure and run SQL Tuning Advisor using Cloud Control

#### Command-Line Interface to SQL Tuning Sets

On the command line, you can use the `DBMS_ADVISOR` package to manage SQL Tuning Advisor.

The `DBMS_ADVISOR` package consists of a collection of analysis and advisory functions and procedures callable from any PL/SQL program. You must have the `ADVISOR` privilege to use `DBMS_ADVISOR`.

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS350) to learn about `DBMS_ADVISOR`

## Using SQL Access Advisor: Basic Tasks

Basic tasks include creating an STS, loading it, creating a SQL Access Advisor task, and then executing the task.

The following graphic shows the basic workflow for SQL Access Advisor.

Figure 26-3 Using SQL Access Advisor

![alt=Description of Figure 26-3 follows](.img/tgsql_mm-3198_tgsql_pb_001b.png)  
[Description of "Figure 26-3 Using SQL Access Advisor"](img_text/mm-3198_tgsql_pb_001b.md)

Typically, you use SQL Access Advisor by performing the following steps:

1.  Create a SQL tuning set
    
    The input workload source for SQL Access Advisor is a SQL tuning set (STS). Use `DBMS_SQLTUNE.CREATE_SQLSET` or `DBMS_SQLSET.CREATE_SQLSET` to create a SQL tuning set.
    
    "[Creating a SQL Tuning Set as Input for SQL Access Advisor](sql-access-advisor.md)" describes this task.
    
2.  Load the SQL tuning set
    
    SQL Access Advisor performs best when a workload based on actual usage is available. Use `DBMS_SQLTUNE.LOAD_SQLSET` or `DBMS_SQLSET.LOAD_SQLSET` to populate the SQL tuning set with your workload.
    
    "[Populating a SQL Tuning Set with a User-Defined Workload](sql-access-advisor.md)" describes this task.
    
3.  Create and configure a task
    
    In the task, you define what SQL Access Advisor must analyze and the location of the analysis results. Create a task using the `DBMS_ADVISOR.CREATE_TASK` procedure. You can then define parameters for the task using the `SET_TASK_PARAMETER` procedure, and then link the task to an STS by using the `DBMS_ADVISOR.ADD_STS_REF` procedure.
    
    "[Creating and Configuring a SQL Access Advisor Task](sql-access-advisor.md)" describes this task.
    
4.  Execute the task
    
    Run the `DBMS_ADVISOR.EXECUTE_TASK` procedure to generate recommendations. Each recommendation specifies one or more actions. For example, a recommendation could be to create several materialized view logs, create a materialized view, and then analyze it to gather statistics.
    
    "[Executing a SQL Access Advisor Task](sql-access-advisor.md)" describes this task.
    
5.  View the recommendations
    
    You can view the recommendations by querying data dictionary views.
    
    "[Viewing SQL Access Advisor Task Results](sql-access-advisor.md)" describes this task.
    
6.  Optionally, generate and execute a SQL script that implements the recommendations.
    
    "[Generating and Executing a Task Script](sql-access-advisor.md)" that describes this task.
    

### Creating a SQL Tuning Set as Input for SQL Access Advisor

The input workload source for SQL Access Advisor is an STS.

Because an STS is stored as a separate entity, multiple advisor tasks can share it. Create an STS with the `DBMS_SQLTUNE.CREATE_SQLSET` or `DBMS_SQLSET.CREATE_SQLSET` procedure.

After an advisor task has referenced an STS, you cannot delete or modify the STS until all advisor tasks have removed their dependency on it. A workload reference is removed when a parent advisor task is deleted, or when you manually remove the workload reference from the advisor task.

Prerequisites

The user creating the STS must have been granted the `ADMINISTER SQL TUNING SET` privilege. To run SQL Access Advisor on SQL tuning sets owned by other users, the user must have the `ADMINISTER ANY SQL TUNING SET` privilege.

Assumptions

This tutorial assumes the following:

-   You want to create an STS named `MY_STS_WORKLOAD`.
    
-   You want to use this STS as input for a workload derived from the `sh` schema.
    
-   You use `DBMS_SQLTUNE` rather than `DBMS_SQLSET`.
    

To create an STS :

1.  In SQL\*Plus, log in to the database as user `sh`.
    
2.  Set SQL\*Plus variables.
    
    For example, enter the following commands:
    
    ```
    SET SERVEROUTPUT ON;
    VARIABLE task_id NUMBER;
    VARIABLE task_name VARCHAR2(255);
    VARIABLE workload_name VARCHAR2(255);
    ```
    
3.  Create the SQL tuning set.
    
    For example, assign a value to the `workload_name` variable and create the STS as follows:
    
    ```
    EXECUTE :workload_name := 'MY_STS_WORKLOAD';
    EXECUTE DBMS_SQLTUNE.CREATE_SQLSET(:workload_name, 'test purpose');
    ```
    

> See Also:
> 
> -   "[About SQL Tuning Sets](managing-sql-tuning-sets.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68408) to learn about `CREATE_SQLSET`

### Populating a SQL Tuning Set with a User-Defined Workload

A workload consists of one or more SQL statements, plus statistics and attributes that fully describe each statement.

A full workload contains all SQL statements from a target business application. A partial workload contains a subset of SQL statements. The difference is that for full workloads SQL Access Advisor may recommend dropping unused materialized views and indexes.

You cannot use SQL Access Advisor without a workload. SQL Access Advisor ranks the entries according to a specific statistic, business importance, or combination of the two, which enables the advisor to process the most important SQL statements first.

SQL Access Advisor performs best with a workload based on actual usage. You can store multiple workloads in the form of SQL tuning sets, so that you can view the different uses of a real-world data warehousing or OLTP environment over a long period and across the life cycle of database instance startup and shutdown.

The following table describes procedures that you can use to populate an STS with a user-defined workload.

Table 26-1 Procedures for Loading an STS

| Procedure                                               | Description                                                                                                                                                                | To Learn More                                                                                                                          |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `DBMS_SQLTUNE.LOAD_SQLSET` or `DBMS_SQLSET.LOAD_SQLSET` | Populates the SQL tuning set with a set of selected SQL. You can call the procedure multiple times to add new SQL statements or replace attributes of existing statements. | [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68430) |
| `DBMS_ADVISOR.COPY_SQLWKLD_TO_STS`                      | Copies SQL workload data to a user-designated SQL tuning set. The user must have the required SQL tuning set privileges and the required `ADVISOR` privilege.              | [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65095) |

Assumptions

This tutorial assumes that you want to do the following:

-   Create a table named `sh.user_workload` to store information about SQL statements
    
-   Load the `sh.user_workload` table with information about three queries of tables in the `sh` schema
    
-   Populate the STS created in "[Creating a SQL Tuning Set as Input for SQL Access Advisor](sql-access-advisor.md)" with the workload contained in `sh.user_workload`
    
-   Use `DBMS_SQLTUNE.LOAD_SQLSET` instead of `DBMS_SQLSET.LOAD_SQLSET`
    

To populate an STS with a user-defined workload:

1.  In SQL\*Plus, log in to the database as user `sh`.
    
2.  Create the `user_workload` table.
    
    For example, enter the following commands:
    
    ```
    DROP TABLE user_workload;
    CREATE TABLE user_workload
    (
      username             varchar2(128),  /* User who executes statement */
      module               varchar2(64),       /* Application module name */
      action               varchar2(64),       /* Application action name */
      elapsed_time         number,              /* Elapsed time for query */
      cpu_time             number,                  /* CPU time for query */
      buffer_gets          number,       /* Buffer gets consumed by query */
      disk_reads           number,        /* Disk reads consumed by query */
      rows_processed       number,        /* # of rows processed by query */
      executions           number,           /* # of times query executed */
      optimizer_cost       number,            /* Optimizer cost for query */
      priority             number,            /* User-priority (1,2 or 3) */
      last_execution_date  date,              /* Last time query executed */
      stat_period          number,         /* Window exec time in seconds */
      sql_text             clob                          /* Full SQL Text */
    );
    ```
    
3.  Load the `user_workload` table with information about queries.
    
    For example, execute the following statements:
    
    ```
    -- aggregation with selection
    INSERT INTO user_workload (username, module, action, priority, sql_text)
    VALUES ('SH', 'Example1', 'Action', 2,
    'SELECT   t.week_ending_day, p.prod_subcategory, 
              SUM(s.amount_sold) AS dollars, s.channel_id, s.promo_id
     FROM     sales s, times t, products p 
     WHERE    s.time_id = t.time_id
     AND      s.prod_id = p.prod_id 
     AND      s.prod_id > 10 
     AND      s.prod_id < 50
     GROUP BY t.week_ending_day, p.prod_subcategory, s.channel_id, s.promo_id')
    /
     
    -- aggregation with selection
    INSERT INTO user_workload (username, module, action, priority, sql_text)
    VALUES ('SH', 'Example1', 'Action', 2,
     'SELECT   t.calendar_month_desc, SUM(s.amount_sold) AS dollars
      FROM     sales s , times t
      WHERE    s.time_id = t.time_id
      AND      s.time_id BETWEEN TO_DATE(''01-JAN-2000'', ''DD-MON-YYYY'')
      AND      TO_DATE(''01-JUL-2000'', ''DD-MON-YYYY'')
      GROUP BY t.calendar_month_desc')
    /
     
    -- order by
    INSERT INTO user_workload (username, module, action, priority, sql_text)
    VALUES ('SH', 'Example1', 'Action', 2,
     'SELECT   c.country_id, c.cust_city, c.cust_last_name
      FROM     customers c
      WHERE    c.country_id IN (52790, 52789)
      ORDER BY c.country_id, c.cust_city, c.cust_last_name')
    /
    COMMIT;
    ```
    
4.  Execute a PL/SQL program that fills a cursor with rows from the `user_workload` table, and then loads the contents of this cursor into the STS named `MY_STS_WORKLOAD`.
    
    For example, execute the following PL/SQL program:
    
    ```
    DECLARE
      sqlset_cur DBMS_SQLTUNE.SQLSET_CURSOR;
    BEGIN
      OPEN sqlset_cur FOR
        SELECT SQLSET_ROW(null,null, SQL_TEXT, null, null, 'SH', module,
                         'Action', 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, null, 2, 3,
                         sysdate, 0, 0, null, 0, null, null)
        FROM USER_WORKLOAD;
      DBMS_SQLTUNE.LOAD_SQLSET('MY_STS_WORKLOAD', sqlset_cur);
    END;
    /
    ```
    
