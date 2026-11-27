### Creating and Configuring a SQL Access Advisor Task

Use the `DBMS_ADVISOR.CREATE_TASK` procedure to create a SQL Access Advisor task.

In the SQL Access Advisor task, you define what the advisor must analyze and the location of the results. You can create multiple tasks, each with its own specialization. All are based on the same Advisor task model and share the same repository.

Configuring the task involves the following steps:

-   Defining task parameters
    
    At the time the recommendations are generated, you can apply a filter to the workload to restrict what is analyzed. This restriction provides the ability to generate different sets of recommendations based on different workload scenarios.
    
    SQL Access Advisor parameters control the recommendation process and customization of the workload. These parameters control various aspects of the process, such as the type of recommendation required and the naming conventions for what it recommends.
    
    If parameters are not defined, then the database uses the defaults. You can set task parameters by using the `DBMS_ADVISOR.SET_TASK_PARAMETER` procedure. Parameters are persistent in that they remain set for the life span of the task. When a parameter value is set using `SET_TASK_PARAMETER`, it does not change until you make another call to this procedure.
    
-   Linking the task to the workload
    
    Because the workload is independent, you must link it to a task using the `DBMS_ADVISOR.ADD_STS_REF` procedure. After this link has been established, you cannot delete or modify the workload until all advisor tasks have removed their dependency on the workload. A workload reference is removed when a user deletes a parent advisor task or manually removes the workload reference from the task by using the `DBMS_ADVISOR.DELETE_STS_REF` procedure.
    

Prerequisites

The user creating the task must have been granted the `ADVISOR` privilege.

Assumptions

This tutorial assumes the following:

-   You want to create a task named `MYTASK`.
    
-   You want to use this task to analyze the workload that you defined in "[Populating a SQL Tuning Set with a User-Defined Workload](sql-access-advisor.md)".
    
-   You want to terminate the task if it takes longer than 30 minutes to execute.
    
-   You want to SQL Access Advisor to only consider indexes.
    

To create and configure a SQL Access Advisor task:

1.  Connect SQL\*Plus to the database as user `sh`, and then create the task.
    
    For example, enter the following commands:
    
    ```
    EXEC :task_name := 'MYTASK';
    EXEC DBMS_ADVISOR.CREATE_TASK('SQL Access Advisor', :task_id, :task_name);
    ```
    
2.  Set task parameters.
    
    For example, execute the following statements:
    
    ```
    EXEC DBMS_ADVISOR.SET_TASK_PARAMETER(:task_name, 'TIME_LIMIT', 30);
    EXEC DBMS_ADVISOR.SET_TASK_PARAMETER(:task_name, 'ANALYSIS_SCOPE', 'ALL');
    ```
    
3.  Link the task to the workload.
    
    For example, execute the following statement:
    
    ```
    EXECUTE DBMS_ADVISOR.ADD_STS_REF(:task_name, 'SH', :workload_name);
    ```
    

> See Also:
> 
> -   "[Categories for SQL Access Advisor Task Parameters](sql-access-advisor.md)"
>     
> -   "[Deleting SQL Access Advisor Tasks](sql-access-advisor.md)"
>     
> -   Oracle Database PL/SQL Packages and Types Reference to learn about the [`DBMS_ADVISOR.CREATE_TASK`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65103), [`DBMS_ADVISOR.SET_TASK_PARAMETER`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65151), and [`DBMS_ADVISOR.ADD_STS_REF`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65091) procedures

### Executing a SQL Access Advisor Task

The `DBMS_ADVISOR.EXECUTE_TASK` procedure performs SQL Access Advisor analysis or evaluation for the specified task.

Task execution is a synchronous operation, so the database does not return control to the user until the operation has completed, or the database detects a user interrupt. After the return or execution of the task, you can check the `DBA_ADVISOR_LOG` table for the execution status.

Running `EXECUTE_TASK` generates recommendations. A recommendation includes one or more actions, such as creating a materialized view log or a materialized view.

Prerequisites

When processing a workload, SQL Access Advisor attempts to validate each statement to identify table and column references. The database achieves validation by processing each statement as if it were being executed by the statement's original user.

If the user does not have `SELECT` privileges to a particular table, then SQL Access Advisor bypasses the statement referencing the table. This behavior can cause many statements to be excluded from analysis. If SQL Access Advisor excludes all statements in a workload, then the workload is invalid. SQL Access Advisor returns the following message:

```
QSM-00774, there are no SQL statements to process for task TASK_NAME
```

To avoid missing critical workload queries, the current database user must have `SELECT` privileges on the tables targeted for materialized view analysis. For these tables, these `SELECT` privileges cannot be obtained through a role.

Assumptions

This tutorial assumes that you want to execute the task you configured in "[Creating and Configuring a SQL Access Advisor Task](sql-access-advisor.md)".

To create and configure a SQL Access Advisor task:

1.  In SQL\*Plus or SQL Developer, log in to the database as a user with the necessary privileges.
    
2.  Execute the task.
    
    For example, execute the following statement:
    
    ```
    EXECUTE DBMS_ADVISOR.EXECUTE_TASK(:task_name);
    ```
    
3.  Optionally, query `USER_ADVISOR_LOG` to check the status of the task.
    
    For example, execute the following statements (sample output included):
    
    ```
    COL TASK_ID FORMAT 999
    COL TASK_NAME FORMAT a25
    COL STATUS_MESSAGE FORMAT a25
    
    SELECT TASK_ID, TASK_NAME, STATUS, STATUS_MESSAGE 
    FROM   USER_ADVISOR_LOG;
    
    TASK_ID TASK_NAME                 STATUS      STATUS_MESSAGE
    ------- ------------------------- ----------- -------------------------
        103 MYTASK                    COMPLETED   Access advisor execution
                                                  completed
    ```
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS350) to learn more about the `EXECUTE_TASK` procedure and its parameters

### Viewing SQL Access Advisor Task Results

You can view each recommendation generated by SQL Access Advisor using several data dictionary views.

The views are summarized in [Table 26-2](sql-access-advisor.md). However, it is easier to use the `DBMS_ADVISOR.GET_TASK_SCRIPT` procedure or Cloud Control, which graphically displays the recommendations and provides hyperlinks to quickly see which SQL statements benefit from a recommendation.

Each recommendation produced by SQL Access Advisor is linked to the SQL statement it benefits. Each recommendation corresponds to one or more actions. Each action has one or more attributes.

Each action has attributes pertaining to the access structure properties. The name and tablespace for each applicable access structure are in the `ATTR1` and `ATTR2` columns of `USER_ADVISOR_ATTRIBUTES`. The space occupied by each new access structure is in the `NUM_ATTR1` column. Other attributes are different for each action.

Table 26-2 Views Showing Task Results

| Data Dictionary View (DBA, USER) | Description                                                                                                                                                                                                                                                                                                                                                                    |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `DBA_ADVISOR_TASKS`              | Displays information about advisor tasks. To see SQL Access Advisor tasks, select where `ADVISOR_NAME = 'SQL Access Advisor'.`                                                                                                                                                                                                                                                 |
| `DBA_ADVISOR_RECOMMENDATIONS`    | Displays the results of an analysis of all recommendations in the database. A recommendation can have multiple actions associated with it. The `DBA_ADVISOR_ACTIONS` view describe the actions. A recommendation also points to a set of rationales that present a justification/reasoning for that recommendation. The `DBA_ADVISOR_RATIONALE` view describes the rationales. |
| `DBA_ADVISOR_ACTIONS`            | Displays information about the actions associated with all recommendations in the database. Each action is specified by the `COMMAND` and `ATTR1` through `ATTR6` columns. Each command defines how to use the attribute columns.                                                                                                                                              |
| `DBA_ADVISOR_RATIONALE`          | Displays information about the rationales for all recommendations in the database.                                                                                                                                                                                                                                                                                             |
| `DBA_ADVISOR_SQLA_WK_STMTS`      | Displays information about all workload objects in the database after a SQL Access Advisor analysis. The precost and postcost numbers are in terms of the estimated optimizer cost (shown in `EXPLAIN PLAN`) without and with the recommended access structure.                                                                                                                |

Assumptions

This tutorial assumes that you want to view results of the task you executed in "[Executing a SQL Access Advisor Task](sql-access-advisor.md)".

To view the results of a SQL Access Advisor task:

1.  Connect SQL\*Plus to the database with the appropriate privileges, and then query the advisor recommendations.
    
    For example, execute the following statements (sample output included):
    
    ```
    VARIABLE workload_name VARCHAR2(255); 
    VARIABLE task_name VARCHAR2(255);
    EXECUTE :task_name := 'MYTASK';
    EXECUTE :workload_name := 'MY_STS_WORKLOAD'; 
    
    SELECT REC_ID, RANK, BENEFIT
    FROM   USER_ADVISOR_RECOMMENDATIONS 
    WHERE  TASK_NAME = :task_name
    ORDER BY RANK;
    
        REC_ID       RANK    BENEFIT
    ---------- ---------- ----------
             1          1        236
             2          2        356
    ```
    
    The preceding output shows the recommendations (`rec_id`) produced by an SQL Access Advisor run, with their rank and total benefit. The rank is a measure of the importance of the queries that the recommendation helps. The benefit is the total improvement in execution cost (in terms of optimizer cost) of all queries using the recommendation.
    
2.  Identify which query benefits from which recommendation.
    
    For example, execute the following query of `USER_ADVISOR_SQLA_WK_STMTS` (sample output included):
    
    ```
    SELECT SQL_ID, REC_ID, PRECOST, POSTCOST,
           (PRECOST-POSTCOST)*100/PRECOST AS PERCENT_BENEFIT
    FROM   USER_ADVISOR_SQLA_WK_STMTS
    WHERE  TASK_NAME = :task_name
    AND    WORKLOAD_NAME = :workload_name
    ORDER BY percent_benefit DESC;
    
    SQL_ID            REC_ID    PRECOST   POSTCOST PERCENT_BENEFIT
    ------------- ---------- ---------- ---------- ---------------
    fn4bsxdm98w3u          2        578        222      61.5916955
    29bbju72rv3t2          1       5750       5514      4.10434783
    133ym38r6gbar          0        772        772               0
    ```
    
    The precost and postcost numbers are in terms of the estimated optimizer cost (shown in `EXPLAIN` `PLAN`) both without and with the recommended access structure changes.
    
3.  Display the number of distinct actions for this set of recommendations.
    
    For example, use the following query (sample output included):
    
    ```
    SELECT 'Action Count', COUNT(DISTINCT action_id) cnt
    FROM   USER_ADVISOR_ACTIONS 
    WHERE  TASK_NAME = :task_name;
    
    'ACTIONCOUNT        CNT
    ------------ ----------
    Action Count          4
    ```
    
4.  Display the actions for this set of recommendations.
    
    For example, use the following query (sample output included):
    
    ```
    SELECT REC_ID, ACTION_ID, SUBSTR(COMMAND,1,30) AS command
    FROM   USER_ADVISOR_ACTIONS 
    WHERE  TASK_NAME = :task_name
    ORDER BY rec_id, action_id;
    
        REC_ID  ACTION_ID COMMAND
    ---------- ---------- ------------------------------
             1          1 PARTITION TABLE
             1          2 RETAIN INDEX
             2          1 PARTITION TABLE
             2          3 RETAIN INDEX
             2          4 RETAIN INDEX
    ```
    
5.  Display attributes of the recommendations.
    
    For example, create the following PL/SQL procedure `show_recm`, and then execute it to see attributes of the actions:
    
    ```
    CREATE OR REPLACE PROCEDURE show_recm (in_task_name IN VARCHAR2) IS 
    CURSOR curs IS
      SELECT DISTINCT action_id, command, attr1, attr2, attr3, attr4
      FROM user_advisor_actions
      WHERE task_name = in_task_name
      ORDER BY action_id;
      v_action        number;
      v_command     VARCHAR2(32);
      v_attr1       VARCHAR2(4000);
      v_attr2       VARCHAR2(4000);
      v_attr3       VARCHAR2(4000);
      v_attr4       VARCHAR2(4000);
      v_attr5       VARCHAR2(4000);
    BEGIN
      OPEN curs;
      DBMS_OUTPUT.PUT_LINE('=========================================');
      DBMS_OUTPUT.PUT_LINE('Task_name = ' || in_task_name);
      LOOP
         FETCH curs INTO  
           v_action, v_command, v_attr1, v_attr2, v_attr3, v_attr4 ;
       EXIT when curs%NOTFOUND;
       DBMS_OUTPUT.PUT_LINE('Action ID: ' || v_action);
       DBMS_OUTPUT.PUT_LINE('Command : ' || v_command);
       DBMS_OUTPUT.PUT_LINE('Attr1 (name)      : ' || SUBSTR(v_attr1,1,30));
       DBMS_OUTPUT.PUT_LINE('Attr2 (tablespace): ' || SUBSTR(v_attr2,1,30));
       DBMS_OUTPUT.PUT_LINE('Attr3             : ' || SUBSTR(v_attr3,1,30));
       DBMS_OUTPUT.PUT_LINE('Attr4             : ' || v_attr4);
       DBMS_OUTPUT.PUT_LINE('Attr5             : ' || v_attr5);
       DBMS_OUTPUT.PUT_LINE('----------------------------------------');  
       END LOOP;   
       CLOSE curs;      
       DBMS_OUTPUT.PUT_LINE('=========END RECOMMENDATIONS============');
    END show_recm;
    /
    
    SET SERVEROUTPUT ON SIZE 99999
    EXECUTE show_recm(:task_name);
    ```
    
    The following output shows attributes of actions in the recommendations:
    
    ```
    =========================================
    Task_name = MYTASK
    Action ID: 1
    Command : PARTITION TABLE
    Attr1 (name)      : "SH"."SALES"
    Attr2 (tablespace):
    Attr3             : ("TIME_ID")
    Attr4             : INTERVAL
    Attr5             :
    ----------------------------------------
    Action ID: 2
    Command : RETAIN INDEX
    Attr1 (name)      : "SH"."PRODUCTS_PK"
    Attr2 (tablespace):
    Attr3             : "SH"."PRODUCTS"
    Attr4             : BTREE
    Attr5             :
    ----------------------------------------
    Action ID: 3
    Command : RETAIN INDEX
    Attr1 (name)      : "SH"."TIMES_PK"
    Attr2 (tablespace):
    Attr3             : "SH"."TIMES"
    Attr4             : BTREE
    Attr5             :
    ----------------------------------------
    Action ID: 4
    Command : RETAIN INDEX
    Attr1 (name)      : "SH"."SALES_TIME_BIX"
    Attr2 (tablespace):
    Attr3             : "SH"."SALES"
    Attr4             : BITMAP
    Attr5             :
    ----------------------------------------
    =========END RECOMMENDATIONS============
    ```
    

> See Also:
> 
> -   "[Action Attributes in the DBA\_ADVISOR\_ACTIONS View](sql-access-advisor.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS020) for details regarding `Attr5` and `Attr6`

### Generating and Executing a Task Script

You can use the procedure `DBMS_ADVISOR.GET_TASK_SCRIPT` to create a script of the SQL statements for the SQL Access Advisor recommendations. The script is an executable SQL file that can contain `DROP`, `CREATE`, and `ALTER` statements.

For new objects, the names of the materialized views, materialized view logs, and indexes are automatically generated by using the user-specified name template. Review the generated SQL script before attempting to execute it.

Assumptions

This tutorial assumes that you want to save and execute a script that contains the recommendations generated in "[Executing a SQL Access Advisor Task](sql-access-advisor.md)".

To save and execute a SQL script:

1.  Connect SQL\*Plus to the database as an administrator.
    
2.  Create a directory object and grant permissions to read and write to it.
    
    For example, use the following statements:
    
    ```
    CREATE DIRECTORY ADVISOR_RESULTS AS '/tmp';
    GRANT READ ON DIRECTORY ADVISOR_RESULTS TO PUBLIC;
    GRANT WRITE ON DIRECTORY ADVISOR_RESULTS TO PUBLIC;
    ```
    
3.  Connect to the database as `sh`, and then save the script to a file.
    
    For example, use the following statement:
    
    ```
    EXECUTE DBMS_ADVISOR.CREATE_FILE(DBMS_ADVISOR.GET_TASK_SCRIPT('MYTASK'),
    'ADVISOR_RESULTS', 'advscript.sql');
    ```
    
4.  Use a text editor to view the contents of the script.
    
    The following is a fragment of a script generated by this procedure:
    
    ```
    Rem  Username:        SH
    Rem  Task:            MYTASK
    Rem  Execution date:
    Rem
     
    Rem
    Rem  Repartitioning table "SH"."SALES"
    Rem
     
    SET SERVEROUTPUT ON
    SET ECHO ON
     
    Rem
    Rem Creating new partitioned table
    Rem
      CREATE TABLE "SH"."SALES1"
       (    "PROD_ID" NUMBER,
            "CUST_ID" NUMBER,
            "TIME_ID" DATE,
            "CHANNEL_ID" NUMBER,
            "PROMO_ID" NUMBER,
            "QUANTITY_SOLD" NUMBER(10,2),
            "AMOUNT_SOLD" NUMBER(10,2)
       ) PCTFREE 5 PCTUSED 40 INITRANS 1 MAXTRANS 255
     NOCOMPRESS  NOLOGGING
      TABLESPACE "EXAMPLE"
    PARTITION BY RANGE ("TIME_ID") INTERVAL( NUMTOYMINTERVAL( 1, 'MONTH')) 
    ( PARTITION VALUES LESS THAN (TO_DATE(' 1998-02-01 00:00:00', 
    'SYYYY-MM-DD HH24:MI:SS', 'NLS_CALENDAR=GREGORIAN')) );
    .
    .
    .
    ```
    
5.  Optionally, in SQL\*Plus, run the SQL script.
    
    For example, enter the following command:
    
    ```
    @/tmp/advscript.sql
    ```
    

> See Also:
> 
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF01207) for `CREATE DIRECTORY` syntax
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65121) to learn more about the `GET_TASK_SCRIPT` function

## Performing a SQL Access Advisor Quick Tune

To tune a single SQL statement, the `DBMS_ADVISOR.QUICK_TUNE` procedure accepts as its input a `task_name` and a single SQL statement.

The `DBMS_ADVISOR.QUICK_TUNE` procedure creates a task and workload and executes this task. `EXECUTE_TASK` and `QUICK_TUNE` produce the same results. However, `QUICK_TUNE` is easier when tuning a single SQL statement.

Assumptions

This tutorial assumes the following:

-   You want to tune a single SQL statement.
    
-   You want to name the task `MY_QUICKTUNE_TASK`.
    

To create a template and base a task on this template:

1.  Connect SQL\*Plus to the database as user `sh`, and then initialize SQL\*Plus variables for the SQL statement and task name.
    
    For example, enter the following commands:
    
    ```
    VARIABLE t_name VARCHAR2(255);
    VARIABLE sq VARCHAR2(4000);
    EXEC :sq := 'SELECT COUNT(*) FROM customers WHERE cust_state_province =''CA''';
    EXECUTE :t_name := 'MY_QUICKTUNE_TASK';
    ```
    
2.  Perform the quick tune.
    
    For example, the following statement executes `MY_QUICKTUNE_TASK`:
    
    ```
    EXEC DBMS_ADVISOR.QUICK_TUNE(DBMS_ADVISOR.SQLACCESS_ADVISOR,:t_name,:sq);
    ```
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS350) to learn more about the `QUICK_TUNE` procedure and its parameters

## Using SQL Access Advisor: Advanced Tasks

This section describes advanced tasks involving SQL Access Advisor.

### Evaluating Existing Access Structures

SQL Access Advisor operates in two modes: problem-solving and evaluation.

By default, SQL Access Advisor attempts to solve access method problems by looking for enhancements to index structures, partitions, materialized views, and materialized view logs. For example, a problem-solving run may recommend creating a new index, adding a new column to a materialized view log, and so on.

When you set the `ANALYSIS_SCOPE` parameter to `EVALUATION`, SQL Access Advisor comments only on which access structures the supplied workload uses. An evaluation-only run may only produce recommendations such as retaining an index, retaining a materialized view, and so on. The evaluation mode can be useful to see exactly which indexes and materialized views a workload is using. SQL Access Advisor does not evaluate the performance impact of existing base table partitioning.

To create a task and set it to evaluation mode:

1.  Connect SQL\*Plus to the database with the appropriate privileges, and then create a task.
    
    For example, enter the following statement, where `t_name` is a SQL\*Plus variable set to the name of the task:
    
    ```
    EXECUTE DBMS_ADVISOR.EXECUTE_TASK(:t_name);
    ```
    
2.  Perform the quick tune.
    
    For example, the following statement sets the previous task to evaluation mode:
    
    ```
    EXECUTE DBMS_ADVISOR.SET_TASK_PARAMETER(:t_name,'ANALYSIS_SCOPE','EVALUATION');
    ```
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS350) to learn about the `SET_TASK_PARAMETER` procedure and its parameters

### Updating SQL Access Advisor Task Attributes

You can use the `DBMS_ADVISOR.UPDATE_TASK_ATTRIBUTES` procedure to set attributes for the task.

You can set the following attributes:

-   Change the name of a task.
    
-   Give a task a description.
    
-   Set the task to be read-only so it cannot be changed.
    
-   Make the task a template upon which you can define other tasks.
    
-   Changes various attributes of a task or a task template.
    

Assumptions

This tutorial assumes the following:

-   You want to change the name of existing task `MYTASK` to `TUNING1`.
    
-   You want to make the task `TUNING1` read-only.
    

To update task attributes:

1.  Connect SQL\*Plus to the database as user `sh`, and then change the name of the task.
    
    For example, use the following statement:
    
    ```
    EXECUTE DBMS_ADVISOR.UPDATE_TASK_ATTRIBUTES('MYTASK', 'TUNING1');
    ```
    
2.  Set the task to read-only.
    
    For example, use the following statement:
    
    ```
    EXECUTE DBMS_ADVISOR.UPDATE_TASK_ATTRIBUTES('TUNING1', 
      read_only => 'true');
    ```
    

> See Also:
> 
> -   "[Creating and Using SQL Access Advisor Task Templates](sql-access-advisor.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS350) for more information regarding the `UPDATE_TASK_ATTRIBUTES` procedure and its parameters
