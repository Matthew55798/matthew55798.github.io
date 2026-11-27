### Creating and Using SQL Access Advisor Task Templates

A **task template** is a saved configuration on which to base future tasks and workloads.

A template enables you to set up any number of tasks or workloads that can serve as starting points or templates for future task creation. By setting up a template, you can save time when performing tuning analysis. This approach also enables you to custom fit a tuning analysis to the business operation.

Physically, there is no difference between a task and a template. However, a template cannot be executed. To create a task from a template, you specify the template to be used when a new task is created. At that time, SQL Access Advisor copies the data and parameter settings from the template into the newly created task. You can also set an existing task to be a template by setting the template attribute when creating the task or later using the `UPDATE_TASK_ATTRIBUTE` procedure.

The following table describes procedures that you can use to manage task templates.

Table 26-3 DBMS\_ADVISOR Procedures for Task Templates

| Procedure                | Description                                                                                                                                                                                                                                                                                                                                                    |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CREATE_TASK`            | The `template` parameter is an optional task name of an existing task or task template. To specify built-in SQL Access Advisor templates, use the template name as described in [Table 26-6](sql-access-advisor.md). `is_template` is an optional parameter that enables you to set the newly created task as a template. Valid values are `true` and `false`. |
| `SET_TASK_PARAMETER`     | The `INDEX_NAME_TEMPLATE` parameter specifies the method by which new index names are formed. The `MVIEW_NAME_TEMPLATE` parameter specifies the method by which new materialized view names are formed. The `PARTITION_NAME_TEMPLATE` parameter specifies the method by which new partition names are formed.                                                  |
| `UPDATE_TASK_ATTRIBUTES` | `is_template` marks the task as a template. Physically, there is no difference between a task and a template; however, a template cannot be executed. Possible values are: `true` and `false`. If the value is `NULL` or contains the value `ADVISOR_UNUSED`, then the setting is not changed.                                                                 |

Assumptions

This tutorial assumes the following:

-   You want to create a template named `MY_TEMPLATE`.
    
-   You want to set naming conventions for indexes and materialized views that are recommended by tasks based on `MY_TEMPLATE`.
    
-   You want to create task `NEWTASK` based on `MY_TEMPLATE`.
    

To create a template and base a task on this template:

1.  Connect SQL\*Plus to the database as user `sh`, and then create a task as a template.
    
    For example, create a template named `MY_TEMPLATE` as follows:
    
    ```
    VARIABLE template_id NUMBER;
    VARIABLE template_name VARCHAR2(255);
    EXECUTE :template_name := 'MY_TEMPLATE';
    BEGIN 
      DBMS_ADVISOR.CREATE_TASK (
        'SQL Access Advisor'
    ,   :template_id
    ,   :template_name
    ,   is_template => 'true'
    );
    END;
    ```
    
2.  Set template parameters.
    
    For example, the following statements set the naming conventions for recommended indexes and materialized views:
    
    ```
    -- set naming conventions for recommended indexes/mvs
    BEGIN 
      DBMS_ADVISOR.SET_TASK_PARAMETER ( 
        :template_name
    ,   'INDEX_NAME_TEMPLATE'
    ,   'SH_IDX$$_<SEQ>'
    );
    END;
    
    BEGIN 
      DBMS_ADVISOR.SET_TASK_PARAMETER (
        :template_name
    ,   'MVIEW_NAME_TEMPLATE'
    ,   'SH_MV$$_<SEQ>'
    );
    END;
    ```
    
3.  Create a task based on a preexisting template.
    
    For example, enter the following commands to create `NEWTASK` based on `MY_TEMPLATE`:
    
    ```
    VARIABLE task_id NUMBER;
    VARIABLE task_name VARCHAR2(255);
    EXECUTE :task_name := 'NEWTASK';
    BEGIN 
      DBMS_ADVISOR.CREATE_TASK (
        'SQL Access Advisor'
    ,   :task_id
    ,   :task_name
    ,   template=>'MY_TEMPLATE'
    );
    END;
    ```
    

> See Also:
> 
> Oracle Database PL/SQL Packages and Types Reference to learn about the [`CREATE_TASK`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS350) and [`SET_TASK_PARAMETER`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS350) procedures

### Terminating SQL Access Advisor Task Execution

SQL Access Advisor enables you to interrupt the recommendation process or allow it to complete.

An interruption signals SQL Access Advisor to stop processing and marks the task as `INTERRUPTED`. At that point, you may update recommendation attributes and generate scripts.

Intermediate results represent recommendations for the workload contents up to that point in time. If recommendations must be sensitive to the entire workload, then Oracle recommends that you let the task complete. Additionally, recommendations made by the advisor early in the recommendation process do not contain base table partitioning recommendations. The partitioning analysis requires a large part of the workload to be processed before it can determine whether partitioning would be beneficial. Therefore, if SQL Access Advisor detects a benefit, then only later intermediate results contain base table partitioning recommendations.

#### Interrupting SQL Access Advisor Tasks

The `DBMS_ADVISOR.INTERRUPT_TASK` procedure causes a SQL Access Advisor task execution to terminate as if it had reached its normal end.

Thus, you can see any recommendations that have been formed up to the point of the interruption. An interrupted task cannot be restarted. The syntax is as follows:

```
DBMS_ADVISOR.INTERRUPT_TASK (task_name IN VARCHAR2);
```

Assumptions

This tutorial assumes the following:

-   Long-running task `MYTASK` is currently executing.
    
-   You want to interrupt this task, and then view the recommendations.
    

To interrupt a currently executing task:

1.  Connect SQL\*Plus to the database as `sh`, and then interrupt the task.
    
    For example, create a template named `MY_TEMPLATE` as follows:
    
    ```
    EXECUTE DBMS_ADVISOR.INTERRUPT_TASK ('MYTASK');
    ```
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65135) to learn about the `INTERRUPT_TASK` procedure

#### Canceling SQL Access Advisor Tasks

You can stop task execution by calling the `DBMS_ADVISOR.CANCEL_TASK` procedure and passing in the task name for this recommendation process.

SQL Access Advisor may take a few seconds to respond to this request. Because all advisor task procedures are synchronous, to cancel an operation, you must use a separate database session. If you use `CANCEL_TASK`, then SQL Access Advisor makes no recommendations.

A cancel command effective restores the task to its condition before the start of the canceled operation. Therefore, a canceled task or data object cannot be restarted. However, you can reset the task using `DBMS_ADVISOR.RESET_TASK`, and then execute it again. The `CANCEL_TASK` syntax is as follows:

```
DBMS_ADVISOR.CANCEL_TASK (task_name   IN  VARCHAR2);
```

The `RESET_TASK` procedure resets a task to its initial starting point, which has the effect of removing all recommendations and intermediate data from the task. The task status is set to `INITIAL`. The syntax is as follows:

```
DBMS_ADVISOR.RESET_TASK (task_name     IN VARCHAR2);
```

Assumptions

This tutorial assumes the following:

-   Long-running task `MYTASK` is currently executing. This task is set to make partitioning recommendations.
    
-   You want to cancel this task, and then reset it so that the task makes only index recommendations.
    

To cancel a currently executing task:

1.  Connect SQL\*Plus to the database as user `sh`, and then cancel the task.
    
    For example, create a template named `MY_TEMPLATE` as follows:
    
    ```
    EXECUTE DBMS_ADVISOR.CANCEL_TASK ('MYTASK');
    ```
    
2.  Reset the task.
    
    For example, execute the `RESET_TASK` procedure as follows:
    
    ```
    EXECUTE DBMS_ADVISOR.RESET_TASK('MYTASK');
    ```
    
3.  Set task parameters.
    
    For example, change the analysis scope to `INDEX` as follows:
    
    ```
    EXECUTE DBMS_ADVISOR.SET_TASK_PARAMETER(:task_name, 'ANALYSIS_SCOPE', 'INDEX');
    ```
    
4.  Execute the task.
    
    For example, execute `MYTASK` as follows:
    
    ```
    EXECUTE DBMS_ADVISOR.EXECUTE_TASK ('MYTASK');
    ```
    

> See Also:
> 
> Oracle Database PL/SQL Packages and Types Reference to learn more about [`RESET_TASK`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65143) and [`CANCEL_TASK`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS350)

### Deleting SQL Access Advisor Tasks

The `DBMS_ADVISOR.DELETE_TASK` procedure deletes existing SQL Access Advisor tasks from the repository.

The syntax for SQL Access Advisor task deletion is as follows:

```
DBMS_ADVISOR.DELETE_TASK (task_name  IN VARCHAR2);
```

If a task is linked to an STS workload, and if you want to delete the task or workload, then you must remove the link between the task and the workload using the `DELETE_STS_REF` procedure. The following example deletes the link between task `MYTASK` and the current user's SQL tuning set `MY_STS_WORKLOAD`:

```
EXECUTE DBMS_ADVISOR.DELETE_STS_REF('MYTASK', null, 'MY_STS_WORKLOAD');
```

Assumptions

This tutorial assumes the following:

-   User `sh` currently owns multiple SQL Access Advisor tasks.
    
-   You want to delete `MYTASK`.
    
-   The task `MYTASK` is currently linked to workload `MY_STS_WORKLOAD`.
    

To delete a SQL Access Advisor task:

1.  Connect SQL\*Plus to the database as user `sh`, and then query existing SQL Access Advisor tasks.
    
    For example, query the data dictionary as follows (sample output included):
    
    ```
    SELECT TASK_NAME 
    FROM   USER_ADVISOR_TASKS 
    WHERE  ADVISOR_NAME = 'SQL Access Advisor';
     
    TASK_NAME
    -------------------------
    MYTASK
    NEWTASK
    ```
    
2.  Delete the link between `MYTASK` and `MY_STS_WORKLOAD`.
    
    For example, delete the reference as follows:
    
    ```
    EXECUTE DBMS_ADVISOR.DELETE_STS_REF('MYTASK', null, 'MY_STS_WORKLOAD');
    ```
    
3.  Delete the desired task.
    
    For example, delete `MYTASK` as follows:
    
    ```
    EXECUTE DBMS_ADVISOR.DELETE_TASK('MYTASK');
    ```
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65113) to learn more about the `DELETE_TASK` procedure and its parameters

### Marking SQL Access Advisor Recommendations

By default, all SQL Access Advisor recommendations are ready to be implemented. However, you can choose to skip or exclude selected recommendations by using the `DBMS_ADVISOR.MARK_RECOMMENDATION` procedure.

`MARK_RECOMMENDATION` enables you to annotate a recommendation with a `REJECT` or `IGNORE` setting, which causes the `GET_TASK_SCRIPT` to skip it when producing the implementation procedure.

If SQL Access Advisor makes a recommendation to partition one or multiple previously nonpartitioned base tables, then consider carefully before skipping this recommendation. Changing a table's partitioning scheme affects the cost of all queries, indexes, and materialized views defined on the table. Therefore, if you skip the partitioning recommendation, then the advisor's remaining recommendations on this table are no longer optimal. To see recommendations on your workload that do not contain partitioning, reset the advisor task and rerun it with the `ANALYSIS_SCOPE` parameter changed to exclude partitioning recommendations.

The syntax is as follows:

```
DBMS_ADVISOR.MARK_RECOMMENDATION (
   task_name          IN VARCHAR2
   id                 IN NUMBER,
   action             IN VARCHAR2);
```

Assumptions

This tutorial assumes the following:

-   You are reviewing the recommendations as described in tutorial "[Viewing SQL Access Advisor Task Results](sql-access-advisor.md)".
    
-   You want to reject the first recommendation, which partitions a table.
    

To mark a recommendation:

1.  Connect SQL\*Plus to the database as user `sh`, and then mark the recommendation.
    
    For example, reject recommendation `1` as follows:
    
    ```
    EXECUTE DBMS_ADVISOR.MARK_RECOMMENDATION('MYTASK', 1, 'REJECT');
    ```
    
    This recommendation and any dependent recommendations do not appear in the script.
    
2.  Generate the script as explained in "[Generating and Executing a Task Script](sql-access-advisor.md)".
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS350) to learn more about the `MARK_RECOMMENDATIONS` procedure and its parameters

### Modifying SQL Access Advisor Recommendations

Using the `UPDATE_REC_ATTRIBUTES` procedure, SQL Access Advisor names and assigns ownership to new objects such as indexes and materialized views during analysis.

SQL Access Advisor may not necessarily choose appropriate names. In this case, you may choose to manually set the owner, name, and tablespace values for new objects. For recommendations referencing existing database objects, owner and name values cannot be changed. The syntax is as follows:

```
DBMS_ADVISOR.UPDATE_REC_ATTRIBUTES (
   task_name            IN VARCHAR2
   rec_id               IN NUMBER,
   action_id            IN NUMBER,
   attribute_name       IN VARCHAR2,
   value                IN VARCHAR2);
```

The `attribute_name` parameter can take the following values:

-   `OWNER`
    
    Specifies the owner name of the recommended object.
    
-   `NAME`
    
    Specifies the name of the recommended object.
    
-   `TABLESPACE`
    
    Specifies the tablespace of the recommended object.
    

Assumptions

This tutorial assumes the following:

-   You are reviewing the recommendations as described in tutorial "[Viewing SQL Access Advisor Task Results](sql-access-advisor.md)".
    
-   You want to change the tablespace for recommendation 1, action 1 to `SH_MVIEWS`.
    

To mark a recommendation:

1.  Connect SQL\*Plus to the database as user `sh`, and then update the recommendation attribute.
    
    For example, change the tablespace name to `SH_MVIEWS` as follows:
    
    ```
    BEGIN 
      DBMS_ADVISOR.UPDATE_REC_ATTRIBUTES (
        'MYTASK'
    ,   1
    ,   1
    ,   'TABLESPACE'
    ,   'SH_MVIEWS'
    );
    END;
    ```
    
2.  Generate the script as explained in "[Generating and Executing a Task Script](sql-access-advisor.md)".
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65163) to learn more about the `UPDATE_REC_ATTRIBUTES` procedure and its parameters

## SQL Access Advisor Examples

Oracle Database provides a script that contains several SQL Access Advisor examples that you can run on a test database.

The script is named `ORACLE_HOME/rdbms/demo/aadvdemo.sql`.

## SQL Access Advisor Reference

You can access metadata about SQL Access Advisor using data dictionary views.

### Action Attributes in the DBA\_ADVISOR\_ACTIONS View

The DBA\_ADVISOR\_ACTIONS view displays information about the actions associated with all recommendations in the database. Each action is specified by the `COMMAND` and `ATTR1` through `ATTR6` columns.

The following table maps SQL Access Advisor actions to attribute columns in the `DBA_ADVISOR_ACTIONS` view. In the table, `MV` refers to a materialized view.

Table 26-4 SQL Access Advisor Action Attributes

| Action                           | ATTR1 Column        | ATTR2 Column                                                    | ATTR3 Column                                                         | ATTR4 Column                                                            | ATTR5 Column                   | ATTR6 Column              | NUM\_ATTR1 Column                   |
| -------------------------------- | ------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------ | ------------------------- | ----------------------------------- |
| `CREATE INDEX`                   | Index name          | Index tablespace                                                | Target table                                                         | `BITMAP` or`BTREE`                                                      | Index column list / expression | Unused                    | Storage size in bytes for the index |
| `CREATE MATERIALIZED VIEW`       | MV name             | MV tablespace                                                   | `REFRESH COMPLETE`, `REFRESH FAST`,`REFRESH FORCE`, `NEVER REFRESH`  | `ENABLE QUERY REWRITE`, `DISABLE QUERY REWRITE`                         | SQL `SELECT` statement         | Unused                    | Storage size in bytes for the MV    |
| `CREATE MATERIALIZED VIEW LOG`   | Target table name   | MV log tablespace                                               | `ROWID PRIMARY KEY`,`SEQUENCE OBJECT ID`                             | `INCLUDING NEW VALUES`, `EXCLUDING NEW VALUES`                          | Table column list              | Partitioning subclauses   | Unused                              |
| `CREATE REWRITE EQUIVALENCE`     | Name of equivalence | Checksum value                                                  | Unused                                                               | Unused                                                                  | Source SQL statement           | Equivalent SQL statement  | Unused                              |
| `DROP INDEX`                     | Index name          | Unused                                                          | Unused                                                               | Unused                                                                  | Index columns                  | Unused                    | Storage size in bytes for the index |
| `DROP MATERIALIZED VIEW`         | MV name             | Unused                                                          | Unused                                                               | Unused                                                                  | Unused                         | Unused                    | Storage size in bytes for the MV    |
| `DROP MATERIALIZED VIEW LOG`     | Target table name   | Unused                                                          | Unused                                                               | Unused                                                                  | Unused                         | Unused                    | Unused                              |
| `PARTITION TABLE`                | Table name          | `RANGE`, `INTERVAL`, `LIST`, `HASH`, `RANGE-HASH`, `RANGE-LIST` | Partition key for partitioning (column name or list of column names) | Partition key for subpartitioning (column name or list of column names) | SQL `PARTITION` clause         | SQL `SUBPARTITION` clause | Unused                              |
| `PARTITION INDEX`                | Index name          | `LOCAL`, `RANGE`, `HASH`                                        | Partition key for partitioning (list of column names)                | Unused                                                                  | SQL `PARTITION` clause         | Unused                    | Unused                              |
| `PARTITION ON MATERIALIZED VIEW` | MV name             | `RANGE`, `INTERVAL`, `LIST`, `HASH`, `RANGE-HASH`, `RANGE-LIST` | Partition key for partitioning (column name or list of column names) | Partition key for subpartitioning (column name or list of column names) | SQL `SUBPARTITION` clause      | SQL `SUBPARTITION` clause | Unused                              |
| `RETAIN INDEX`                   | Index name          | Unused                                                          | Target table                                                         | `BITMAP` or `BTREE`                                                     | Index columns                  | Unused                    | Storage size in bytes for the index |
| `RETAIN MATERIALIZED VIEW`       | MV name             | Unused                                                          | `REFRESH COMPLETE` or `REFRESH FAST`                                 | Unused                                                                  | SQL `SELECT` statement         | Unused                    | Storage size in bytes for the MV    |
| `RETAIN MATERIALIZED VIEW LOG`   | Target table name   | Unused                                                          | Unused                                                               | Unused                                                                  | Unused                         | Unused                    | Unused                              |

### Categories for SQL Access Advisor Task Parameters

SQL Access Advisor task parameters fall into the following categories: workload filtering, task configuration, schema attributes, and recommendation options.

The following table groups the most relevant SQL Access Advisor task parameters into categories. All task parameters for workload filtering are deprecated.

Table 26-5 Types of Advisor Task Parameters And Their Uses

| Workload Filtering        | Task Configuration   | Schema Attributes          | Recommendation Options     |
| ------------------------- | -------------------- | -------------------------- | -------------------------- |
| `END_TIME`                | `DAYS_TO_EXPIRE`     | `DEF_INDEX_OWNER`          | `ANALYSIS_SCOPE`           |
| `INVALID_ACTION_LIST`     | `JOURNALING`         | `DEF_INDEX_TABLESPACE`     | `COMPATIBILITY`            |
| `INVALID_MODULE_LIST`     | `REPORT_DATE_FORMAT` | `DEF_MVIEW_OWNER`          | `CREATION_COST`            |
| `INVALID_SQLSTRING_LIMIT` |                      | `DEF_MVIEW_TABLESPACE`     | `DML_VOLATILITY`           |
| `INVALID_TABLE_LIST`      |                      | `DEF_MVLOG_TABLESPACE`     | `LIMIT_PARTITION_SCHEMES`  |
| `INVALID_USERNAME_LIST`   |                      | `DEF_PARTITION_TABLESPACE` | `MODE`                     |
| `RANKING_MEASURE`         |                      | `INDEX_NAME_TEMPLATE`      | `PARTITIONING_TYPES`       |
| `SQL_LIMIT`               |                      | `MVIEW_NAME_TEMPLATE`      | `REFRESH_MODE`             |
| `START_TIME`              |                      |                            | `STORAGE_CHANGE`           |
| `TIME_LIMIT`              |                      |                            | `USE_SEPARATE_TABLESPACES` |
| `VALID_ACTION_LIST`       |                      |                            | `WORKLOAD_SCOPE`           |
| `VALID_MODULE_LIST`       |                      |                            |                            |
| `VALID_SQLSTRING_LIST`    |                      |                            |                            |
| `VALID_TABLE_LIST`        |                      |                            |                            |
| `VALID_USERNAME_LIST`     |                      |                            |                            |

### SQL Access Advisor Constants

`DBMS_ADVISOR` provides a number of constants.

You can use the constants shown in the following table with SQL Access Advisor.

Table 26-6 SQL Access Advisor Constants

| Constant              | Description                                                                                                                                                                                                                     |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ADVISOR_ALL`         | A value that indicates all possible values. For string parameters, this value is equivalent to the wildcard (`%`) character.                                                                                                    |
| `ADVISOR_CURRENT`     | Indicates the current time or active set of elements. Typically, this is used in time parameters.                                                                                                                               |
| `ADVISOR_DEFAULT`     | Indicates the default value. Typically used when setting task or workload parameters.                                                                                                                                           |
| `ADVISOR_UNLIMITED`   | A value that represents an unlimited numeric value.                                                                                                                                                                             |
| `ADVISOR_UNUSED`      | A value that represents an unused entity. When a parameter is set to `ADVISOR_UNUSED`, it has no effect on the current operation. A typical use for this constant is to set a parameter as unused for its dependent operations. |
| `SQLACCESS_GENERAL`   | Specifies the name of a default SQL Access general-purpose task template. This template sets the `DML_VOLATILITY` task parameter to `true` and `ANALYSIS_SCOPE` to `INDEX`, `MVIEW`.                                            |
| `SQLACCESS_OLTP`      | Specifies the name of a default SQL Access OLTP task template. This template sets the `DML_VOLATILITY` task parameter to `true` and `ANALYSIS_SCOPE` to `INDEX`.                                                                |
| `SQLACCESS_WAREHOUSE` | Specifies the name of a default SQL Access warehouse task template. This template sets the `DML_VOLATILITY` task parameter to `false` and `EXECUTION_TYPE` to `INDEX`, `MVIEW`.                                                 |
| `SQLACCESS_ADVISOR`   | Contains the formal name of SQL Access Advisor. You can specify this name when procedures require the Advisor name as an argument.                                                                                              |
