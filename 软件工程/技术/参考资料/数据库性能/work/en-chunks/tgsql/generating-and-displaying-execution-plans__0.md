# 6 Explaining and Displaying Execution Plans

Knowledge of how to explain a statement and display its plan is essential to SQL tuning.

## Introduction to Execution Plans

An **execution plan** is the sequence of operations that the database performs to run a SQL statement.

### Contents of an Execution Plan

The execution plan operation alone cannot differentiate between well-tuned statements and those that perform suboptimally.

The plan consists of a series of steps. Every step either retrieves rows of data physically from the database or prepares them for the user issuing the statement. The following plan shows a join of the `employees` and `departments` tables:

```
SQL_ID  g9xaqjktdhbcd, child number 0
-------------------------------------
SELECT employee_id, last_name, first_name, department_name from
employees e, departments d WHERE e.department_id = d.department_id and
last_name like 'T%' ORDER BY last_name

Plan hash value: 1219589317

----------------------------------------------------------------------------------------
| Id | Operation                    | Name        |Rows | Bytes |Cost (%CPU)| Time     |
----------------------------------------------------------------------------------------
|  0 | SELECT STATEMENT             |             |     |       |    5 (100)|          |
|  1 |  NESTED LOOPS                |             |   5 |   190 |    5   (0)| 00:00:01 |
|  2 |   TABLE ACCESS BY INDEX ROWID| EMPLOYEES   |   5 |   110 |    2   (0)| 00:00:01 |
|* 3 |    INDEX RANGE SCAN          | EMP_NAME_IX |   5 |       |    1   (0)| 00:00:01 |
|* 4 |   TABLE ACCESS FULL          | DEPARTMENTS |   1 |    16 |    1   (0)| 00:00:01 |
----------------------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------

   3 - access("LAST_NAME" LIKE 'T%')
       filter("LAST_NAME" LIKE 'T%')
   4 - filter("E"."DEPARTMENT_ID"="D"."DEPARTMENT_ID")
```

The [row source tree](glossary.md) is the core of the execution plan. The tree shows the following information:

-   The [join order](glossary.md) of the tables referenced by the statement
    
    In the preceding plan, `employees` is the outer row source and `departments` is the inner row source.
    
-   An [access path](glossary.md) for each table mentioned in the statement
    
    In the preceding plan, the optimizer chooses to access `employees` using an index scan and `departments` using a full scan.
    
-   A [join method](glossary.md) for tables affected by join operations in the statement
    
    In the preceding plan, the optimizer chooses a nested loops join.
    
-   Data operations like filter, sort, or aggregation
    
    In the preceding plan, the optimizer filters on last names that begin with `T` and matches on `department_id`.
    

In addition to the row source tree, the plan table contains information about the following:

-   Optimization, such as the cost and cardinality of each operation
    
-   Partitioning, such as the set of accessed partitions
    
-   Parallel execution, such as the distribution method of join inputs
    

### Why Execution Plans Change

Execution plans can and do change as the underlying optimizer inputs change.

> Note:
> 
> To avoid possible SQL performance regression that may result from execution plan changes, consider using SQL plan management.

> See Also:
> 
> -   "[Overview of SQL Plan Management](overview-of-sql-plan-management.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS150) to learn about the `DBMS_SPM` package

#### Different Schemas

Schemas can differ for various reasons.

Principal reasons include the following:

-   The execution and explain plan occur on different databases.
    
-   The user explaining the statement is different from the user running the statement. Two users might be pointing to different objects in the same database, resulting in different execution plans.
    
-   Schema changes (often changes in indexes) between the two operations.
    

#### Different Costs

Even if the schemas are the same, the optimizer can choose different execution plans when the costs are different.

Some factors that affect the costs include the following:

-   Data volume and statistics
    
-   Bind variable types and values
    
-   Initialization parameters set globally or at session level
    

## Generating Plan Output Using the EXPLAIN PLAN Statement

The `EXPLAIN PLAN` statement enables you to examine the execution plan that the optimizer chose for a SQL statement.

### About the EXPLAIN PLAN Statement

The `EXPLAIN PLAN` statement displays execution plans that the optimizer chooses for `SELECT`, `UPDATE`, `INSERT`, and `DELETE` statements.

`EXPLAIN PLAN` output shows how the database would have run the SQL statement when the statement was explained. Because of differences in the execution environment and explain plan environment, the explained plan can differ from the actual plan used during statement execution.

When the `EXPLAIN PLAN` statement is issued, the optimizer chooses an execution plan and then inserts a row describing each step of the execution plan into a specified plan table. You can also issue the `EXPLAIN PLAN` statement as part of the SQL trace facility.

The `EXPLAIN PLAN` statement is a DML statement rather than a DDL statement. Therefore, Oracle Database does not implicitly commit the changes made by an `EXPLAIN PLAN` statement.

> See Also:
> 
> -   "[SQL Row Source Generation](sql-processing.md)"
>     
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF01601) to learn about the `EXPLAIN PLAN` statement

#### About PLAN\_TABLE

`PLAN_TABLE` is the default sample output table into which the `EXPLAIN PLAN` statement inserts rows describing execution plans.

Oracle Database automatically creates a global temporary table `PLAN_TABLE$` in the `SYS` schema, and creates `PLAN_TABLE` as a synonym. All necessary privileges to `PLAN_TABLE` are granted to `PUBLIC`. Consequently, every session gets its own private copy of `PLAN_TABLE` in its temporary tablespace.

You can use the SQL script `catplan.sql` to manually create the global temporary table and the `PLAN_TABLE` synonym. The name and location of this script depends on your operating system. On UNIX and Linux, the script is located in the `$ORACLE_HOME/rdbms/admin` directory. For example, start a SQL\*Plus session, connect with `SYSDBA` privileges, and run the script as follows:

```
@$ORACLE_HOME/rdbms/admin/catplan.sql
```

The definition of a sample output table `PLAN_TABLE` is available in a SQL script on your distribution media. Your output table must have the same column names and data types as this table. The common name of this script is `utlxplan.sql`. The exact name and location depend on your operating system.

> See Also:
> 
> [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF01601) for a complete description of `EXPLAIN PLAN` syntax.

#### EXPLAIN PLAN Restrictions

Oracle Database does not support `EXPLAIN PLAN` for statements performing implicit type conversion of date bind variables.

With bind variables in general, the `EXPLAIN PLAN` output might not represent the real execution plan.

From the text of a SQL statement, `TKPROF` cannot determine the types of the bind variables. It assumes that the type is `VARCHAR`, and gives an error message otherwise. You can avoid this limitation by putting appropriate type conversions in the SQL statement.

> See Also:
> 
> -   "[Performing Application Tracing](performing-application-tracing.md)"
>     
> -   "[Guideline for Avoiding the Argument Trap](performing-application-tracing.md)"
>     
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF-GUID-A3C0D836-BADB-44E5-A5D4-265BA5968483) to learn more about SQL data types

### Explaining a SQL Statement: Basic Steps

Use `EXPLAIN PLAN` to store the plan for a SQL statement in `PLAN_TABLE`.

Prerequisites

This task assumes that a sample output table named `PLAN_TABLE` exists in your schema. If this table does not exist, then run the SQL script `catplan.sql`.

To execute `EXPLAIN PLAN`, you must have the following privileges:

-   You must have the privileges necessary to insert rows into an existing output table that you specify to hold the execution plan
    
-   You must also have the privileges necessary to execute the SQL statement for which you are determining the execution plan. If the SQL statement accesses a view, then you must have privileges to access any tables and views on which the view is based. If the view is based on another view that is based on a table, then you must have privileges to access both the other view and its underlying table.
    

To examine the execution plan produced by an `EXPLAIN PLAN` statement, you must have the privileges necessary to query the output table.

To explain a statement:

1.  Start SQL\*Plus or SQL Developer, and log in to the database as a user with the requisite permissions.
    
2.  Include the `EXPLAIN PLAN FOR` clause immediately before the SQL statement.
    
    The following example explains the plan for a query of the `employees` table:
    
    ```
    EXPLAIN PLAN FOR
      SELECT e.last_name, d.department_name, e.salary
      FROM   employees e, departments d
      WHERE  salary < 3000
      AND    e.department_id = d.department_id
      ORDER BY salary DESC;
    ```
    
3.  After issuing the `EXPLAIN PLAN` statement, use a script or package provided by Oracle Database to display the most recent plan table output.
    
    The following example uses the `DBMS_XPLAN.DISPLAY` function:
    
    ```
    SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(format => 'ALL'));
    ```
    
4.  Review the plan output.
    
    For example, the following plan shows a hash join:
    
    ```
    SQL> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(format => 'ALL'));
    Plan hash value: 3556827125
    
    ------------------------------------------------------------------------------
    | Id | Operation           | Name        |Rows | Bytes |Cost (%CPU)| Time    |
    ------------------------------------------------------------------------------
    |  0 | SELECT STATEMENT    |             |   4 |   124 |   5  (20)| 00:00:01 |
    |  1 |  SORT ORDER BY      |             |   4 |   124 |   5  (20)| 00:00:01 |
    |* 2 |   HASH JOIN         |             |   4 |   124 |   4   (0)| 00:00:01 |
    |* 3 |    TABLE ACCESS FULL| EMPLOYEES   |   4 |    60 |   2   (0)| 00:00:01 |
    |  4 |    TABLE ACCESS FULL| DEPARTMENTS |  27 |   432 |   2   (0)| 00:00:01 |
    ------------------------------------------------------------------------------
    
    Query Block Name / Object Alias (identified by operation id):
    -------------------------------------------------------------
    
       1 - SEL$1
       3 - SEL$1 / E@SEL$1
       4 - SEL$1 / D@SEL$1
    
    Predicate Information (identified by operation id):
    ---------------------------------------------------
    
       2 - access("E"."DEPARTMENT_ID"="D"."DEPARTMENT_ID")
       3 - filter("SALARY"<3000)
    
    Column Projection Information (identified by operation id):
    -----------------------------------------------------------
    
       1 - (#keys=1) INTERNAL_FUNCTION("E"."SALARY")[22],
           "E"."LAST_NAME"[VARCHAR2,25], "D"."DEPARTMENT_NAME"[VARCHAR2,30]
       2 - (#keys=1) "E"."LAST_NAME"[VARCHAR2,25], "SALARY"[NUMBER,22],
           "D"."DEPARTMENT_NAME"[VARCHAR2,30], "D"."DEPARTMENT_NAME"[VARCHAR2,30]
       3 - "E"."LAST_NAME"[VARCHAR2,25], "SALARY"[NUMBER,22],
           "E"."DEPARTMENT_ID"[NUMBER,22]
       4 - "D"."DEPARTMENT_ID"[NUMBER,22], "D"."DEPARTMENT_NAME"[VARCHAR2,30]
    
    Note
    -----
       - this is an adaptive plan
    ```
    

Plan operations request data from their children. The execution order in EXPLAIN PLAN output is as follows:

1.  Execution starts at the first operation with no children, which in the example above is the full scan of `EMPLOYEES` (Id 3).
2.  `EMPLOYEES` returns its data to the parent (Id 2).
3.  Execution then proceeds to next child of the hash join and does a full scan of `DEPARTMENTS` (Id 4).
4.  `DEPARTMENTS` has no children and so returns data to the parent (Id 2).
5.  The hash join combines the rows from the two tables and passes them up to the `SORT ORDER BY` (Id 1)
6.  Finally the `SELECT` returns the data to the client.

> Note:
> 
> If this example included more operations such as additional joins, execution would continue from Step 5 following the same pattern for each operation down to the end of the plan, the final step where the `SELECT` returns data to the client.
> 
> The steps in the EXPLAIN PLAN output as described here may be different on some of your databases. This is because the optimizer may choose a different EXECUTION PLAN, depending on the database configuration.

> See Also:
> 
> -   "[About PLAN\_TABLE](generating-and-displaying-execution-plans.md)"
>     
> -   "[About the Display of PLAN\_TABLE Output](generating-and-displaying-execution-plans.md)"
>     
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF-GUID-FD540872-4ED3-4936-96A2-362539931BA0) for the syntax and semantics of `EXPLAIN PLAN`
>     
> -   [How to Read an Execution Plan](https://blogs.oracle.com/connect/post/how-to-read-an-execution-plan). This Oracle blog post describes how to read an EXECUTION PLAN, but the same order of execution applies to an EXPLAIN PLAN, so it may give you a better understanding of the process in both types of plan.

### Specifying a Statement ID in EXPLAIN PLAN: Example

With multiple statements, you can specify a statement identifier and use that to identify your specific execution plan.

Before using `SET STATEMENT ID`, remove any existing rows for that statement ID. In the following example, `st1` is specified as the statement identifier.

Example 6-1 Using EXPLAIN PLAN with the STATEMENT ID Clause

```
EXPLAIN PLAN
  SET STATEMENT_ID = 'st1' FOR
  SELECT last_name FROM employees;
```

### Specifying a Different Location for EXPLAIN PLAN Output: Example

The `INTO` clause of `EXPLAIN PLAN` specifies a different table in which to store the output.

If you do not want to use the name `PLAN_TABLE`, create a new synonym after running the `catplan.sql` script. For example:

```
CREATE OR REPLACE PUBLIC SYNONYM my_plan_table for plan_table$
```

The following statement directs output to `my_plan_table`:

```
EXPLAIN PLAN
  INTO my_plan_table FOR
  SELECT last_name FROM employees;
```

You can specify a statement ID when using the `INTO` clause, as in the following statement:

```
EXPLAIN PLAN
   SET STATEMENT_ID = 'st1'
   INTO my_plan_table FOR
   SELECT last_name FROM employees;
```

> See Also:
> 
> -   "[PLAN\_TABLE Columns](optimizer-ref.md)" for a description of the columns in `PLAN_TABLE`
>     
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF-GUID-A806C82F-1171-478E-A910-F9C6C42739B2) to learn about `CREATE SYNONYM`

### EXPLAIN PLAN Output for a CONTAINERS Query: Example

The `CONTAINERS` clause can be used to query both user-created and Oracle-supplied tables and views. It enables you to query these tables and views across all containers.

The following example illustrates the output of an `EXPLAIN PLAN` for a query using the `CONTAINERS` clause.

```
SQL> explain plan for select con_id, count(*) from containers(sys.dba_tables) where con_id < 10 group by con_id order by con_id;

Explained.

SQL> @?/rdbms/admin/utlxpls

PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------------------------------------------
Plan hash value: 891225627

---------------------------------------------------------------------------------------------------------------
| Id  | Operation                        | Name       | Rows  | Bytes | Cost (%CPU)| Time     | Pstart| Pstop |
---------------------------------------------------------------------------------------------------------------
|   0 | SELECT STATEMENT                 |            |   234K|  2970K|   145 (100)| 00:00:01 |       |       |
|   1 |  PX COORDINATOR                  |            |       |       |            |          |       |       |
|   2 |   PX SEND QC (ORDER)             | :TQ10001   |   234K|  2970K|   145 (100)| 00:00:01 |       |       |
|   3 |    SORT GROUP BY                 |            |   234K|  2970K|   145 (100)| 00:00:01 |       |       |
|   4 |     PX RECEIVE                   |            |   234K|  2970K|   145 (100)| 00:00:01 |       |       |
|   5 |      PX SEND RANGE               | :TQ10000   |   234K|  2970K|   145 (100)| 00:00:01 |       |       |
|   6 |       HASH GROUP BY              |            |   234K|  2970K|   145 (100)| 00:00:01 |       |       |
|   7 |        PX PARTITION LIST ITERATOR|            |   234K|  2970K|   139 (100)| 00:00:01 |     1 |     9 |
|   8 |         CONTAINERS FULL          | DBA_TABLES |   234K|  2970K|   139 (100)| 00:00:01 |       |       |
---------------------------------------------------------------------------------------------------------------

15 rows selected.
```

At Row 8 of this plan, `CONTAINERS` is shown in the `Operation` column as the value `CONTAINERS FULL`. The Name column in the same row shows the argument to `CONTAINERS`.

Default Partitioning

A query using the `CONTAINERS` clause is partitioned by default. At Row 7 in the plan, the `PX PARTITION LIST ITERATOR` in the `Operation` column indicates that the query is partitioned. Iteration over containers is implemented in this partition iterator. On the same row, the `Pstart` and `Pstop` values 1 and 9 are derived from the `con_id < 10` predicate in the query.

Default Parallelism

A query using the `CONTAINERS` clause uses parallel execution servers by default. In Row 1 of the plan above, `PX COORDINATOR` in the `Operation` column indicates that parallel execution servers will be used. Each container is assigned to a parallel execution process (`P00*`). When the parallel execution process executes the part of the query `EXECUTION PLAN` that corresponds to `CONTAINERS FULL`, then the process switches into the container it has been assigned to work on. It retrieves rows from the base object by executing a recursive SQL statement.

## Displaying Execution Plans

The easiest way to display execution plans is to use `DBMS_XPLAN` display functions or `V$` views.

### About the Display of PLAN\_TABLE Output

To display the plan table output, you can use either SQL scripts or the `DBMS_XPLAN` package.

After you have explained the plan, use the following SQL scripts or PL/SQL package provided by Oracle Database to display the most recent plan table output:

-   `DBMS_XPLAN.DISPLAY` table function
    
    This function accepts options for displaying the plan table output. You can specify:
    
    -   A plan table name if you are using a table different than `PLAN_TABLE`
        
    -   A statement ID if you have set a statement ID with the `EXPLAIN PLAN`
        
    -   A format option that determines the level of detail: `BASIC`, `SERIAL`, `TYPICAL`, and `ALL`
        
    
    Examples of using `DBMS_XPLAN` to display `PLAN_TABLE` output are:
    
    ```
    SELECT PLAN_TABLE_OUTPUT FROM TABLE(DBMS_XPLAN.DISPLAY());
    
    SELECT PLAN_TABLE_OUTPUT 
      FROM TABLE(DBMS_XPLAN.DISPLAY('MY_PLAN_TABLE', 'st1','TYPICAL'));
    ```
    
-   `utlxpls.sql`
    
    This script displays the plan table output for serial processing
    
-   `utlxplp.sql`
    
    This script displays the plan table output including parallel execution columns.
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS378) for more information about the `DBMS_XPLAN` package

#### DBMS\_XPLAN Display Functions

You can use the `DBMS_XPLAN` display functions to show plans.

The display functions accept options for displaying the plan table output. You can specify:

-   A plan table name if you are using a table different from `PLAN_TABLE`
    
-   A statement ID if you have set a statement ID with the `EXPLAIN PLAN`
    
-   A format option that determines the level of detail: `BASIC`, `SERIAL`, `TYPICAL`, `ALL`, and in some cases `ADAPTIVE`
    

Table 6-1 DBMS\_XPLAN Display Functions

| Display Functions           | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DISPLAY`                   | This table function displays the contents of the plan table. In addition, you can use this table function to display any plan (with or without statistics) stored in a table as long as the columns of this table are named the same as columns of the plan table (or `V$SQL_PLAN_STATISTICS_ALL` if statistics are included). You can apply a predicate on the specified table to select rows of the plan to display. The `format` parameter controls the level of the plan. It accepts the values `BASIC`, `TYPICAL`, `SERIAL`, and `ALL`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `DISPLAY_AWR`               | This table function displays the contents of an execution plan stored in AWR. The `format` parameter controls the level of the plan. It accepts the values `BASIC`, `TYPICAL`, `SERIAL`, and `ALL`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `DISPLAY_CURSOR`            | This table function displays the explain plan of any cursor loaded in the cursor cache. In addition to the explain plan, various plan statistics (such as. I/O, memory and timing) can be reported (based on the `V$SQL_PLAN_STATISTICS_ALL VIEWS`). The `format` parameter controls the level of the plan. It accepts the values `BASIC`, `TYPICAL`, `SERIAL`, `ALL`, and `ADAPTIVE`. When you specify `ADAPTIVE`, the output includes: -   The final plan. If the execution has not completed, then the output shows the current plan. This section also includes notes about run-time optimizations that affect the plan. -   Recommended plan. In reporting mode, the output includes the plan that would be chosen based on execution statistics. -   Dynamic plan. The output summarizes the portions of the plan that differ from the default plan chosen by the optimizer. -   Reoptimization. The output displays the plan that would be chosen on a subsequent execution because of reoptimization. |
| `DISPLAY_PLAN`              | This table function displays the contents of the plan table in a variety of formats with `CLOB` output type. The `format` parameter controls the level of the plan. It accepts the values `BASIC`, `TYPICAL`, `SERIAL`, `ALL`, and `ADAPTIVE`. When you specify `ADAPTIVE`, the output includes the default plan. For each dynamic subplan, the plan shows a list of the row sources from the original that may be replaced, and the row sources that would replace them. If the `format` argument specifies the outline display, then the function displays the hints for each option in the dynamic subplan. If the plan is not an adaptive query plan, then the function displays the default plan. When you do not specify `ADAPTIVE`, the plan is shown as-is, but with additional comments in the Note section that show any row sources that are dynamic.                                                                                                                                              |
| `DISPLAY_SQL_PLAN_BASELINE` | This table function displays one or more execution plans for the specified SQL handle of a SQL plan baseline. This function uses plan information stored in the plan baseline to explain and display the plans. The `plan_id` stored in the SQL management base may not match the `plan_id` of the generated plan. A mismatch between the stored `plan_id` and generated `plan_id` means that it is a non-reproducible plan. Such a plan is deemed invalid and is bypassed by the optimizer during SQL compilation.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `DISPLAY_SQLSET`            | This table function displays the execution plan of a given statement stored in a SQL tuning set. The `format` parameter controls the level of the plan. It accepts the values `BASIC`, `TYPICAL`, `SERIAL`, and `ALL`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68408) to learn more about `DBMS_XPLAN` display functions

#### Plan-Related Views

You can obtain information about execution plans by querying dynamic performance and data dictionary views.

Table 6-2 Execution Plan Views

| View                        | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `V$SQL`                     | Lists statistics for cursors and contains one row for each child of the original SQL text entered. Starting in Oracle Database 19c, `V$SQL.QUARANTINED` indicates whether a statement has been terminated by the Resource Manager because the statement consumed too many resources. Oracle Database records and marks the quarantined plans and prevents the execution of statements using these plans from executing. The `AVOIDED_EXECUTIONS` column indicates the number of executions attempted but prevented because of the quarantined statement.                                                                                                                           |
| `V$SQL_SHARED_CURSOR`       | Explains why a particular child cursor is not shared with existing child cursors. Each column identifies a specific reason why the cursor cannot be shared. The `USE_FEEDBACK_STATS` column shows whether a child cursor fails to match because of reoptimization.                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `V$SQL_PLAN`                | Contains the plan for every statement stored in the shared SQL area. The view definition is similar to `PLAN_TABLE`. The view includes a superset of all rows appearing in all final plans. `PLAN_LINE_ID` is consecutively numbered, but for a single final plan, the IDs may not be consecutive. As an alternative to `EXPLAIN PLAN`, you can display the plan by querying `V$SQL_PLAN`. The advantage of `V$SQL_PLAN` over `EXPLAIN PLAN` is that you do not need to know the compilation environment that was used to execute a particular statement. For `EXPLAIN PLAN`, you would need to set up an identical environment to get the same plan when executing the statement. |
| `V$SQL_PLAN_STATISTICS`     | Provides the actual execution statistics for every operation in the plan, such as the number of output rows and elapsed time. All statistics, except the number of output rows, are cumulative. For example, the statistics for a join operation also includes the statistics for its two inputs. The statistics in `V$SQL_PLAN_STATISTICS` are available for cursors that have been compiled with the `STATISTICS_LEVEL` initialization parameter set to `ALL`.                                                                                                                                                                                                                   |
| `V$SQL_PLAN_STATISTICS_ALL` | Contains memory usage statistics for row sources that use SQL memory (sort or hash join). This view concatenates information in `V$SQL_PLAN` with execution statistics from `V$SQL_PLAN_STATISTICS` and `V$SQL_WORKAREA`. `V$SQL_PLAN_STATISTICS_ALL` enables side-by-side comparisons of the estimates that the optimizer provides for the number of rows and elapsed time. This view combines both `V$SQL_PLAN` and `V$SQL_PLAN_STATISTICS` information for every cursor.                                                                                                                                                                                                        |

> See Also:
> 
> -   "[PLAN\_TABLE Columns](optimizer-ref.md)"
>     
> -   "[Monitoring Database Operations](monitoring-database-operations.md)" for information about the `V$SQL_PLAN_MONITOR` view
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-87561B21-721C-42EB-8E3D-28251C9BC50C) for more information about `V$SQL_PLAN` views
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-16B23F95-8644-407A-A6C8-E85CADFA61FF) for information about the `STATISTICS_LEVEL` initialization parameter
