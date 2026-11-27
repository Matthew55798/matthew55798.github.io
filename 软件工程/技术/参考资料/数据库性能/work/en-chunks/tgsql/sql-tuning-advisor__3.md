### Monitoring a SQL Tuning Task

When you create a SQL tuning task in Cloud Control, no separate monitoring step is necessary. Cloud Control displays the status page automatically.

If you do not use Cloud Control, then you can monitor currently executing SQL tuning tasks by querying the data dictionary and dynamic performance views. The following table describes the relevant views.

Table 25-3 DBMS\_SQLTUNE.EXECUTE\_TUNING\_TASK Parameters

| View                 | Description                                                                                                                                                                                                                                        |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `USER_ADVISOR_TASKS` | Displays information about tasks owned by the current user. The view contains one row for each task. Each task has a name that is unique to the owner. Task names are just informational and no uniqueness is enforced within any other namespace. |
| `V$ADVISOR_PROGRESS` | Displays information about the progress of advisor execution.                                                                                                                                                                                      |

Assumptions

This tutorial assumes the following:

-   You tune as user `hr`, who has the `ADVISOR` privilege.
    
-   You monitor the `STA_SPECIFIC_EMP_TASK` that you executed in "[Executing a SQL Tuning Task](sql-tuning-advisor.md)".
    

To monitor a SQL tuning task:

1.  Connect SQL\*Plus to the database with the appropriate privileges, and then determine whether the task is executing or completed.
    
    For example, query the status of `STA_SPECIFIC_EMP_TASK` as follows:
    
    ```
    SELECT STATUS 
    FROM   USER_ADVISOR_TASKS
    WHERE  TASK_NAME = 'STA_SPECIFIC_EMP_TASK';
    ```
    
    The following output shows that the task has completed:
    
    ```
    STATUS
    -----------
    EXECUTING
    ```
    
2.  Determine the progress of an executing task.
    
    The following example queries the status of the task with task ID `884`:
    
    ```
    VARIABLE my_tid NUMBER;  
    EXEC :my_tid := 884
    COL ADVISOR_NAME FORMAT a20
    COL SOFAR FORMAT 999
    COL TOTALWORK FORMAT 999
    
    SELECT TASK_ID, ADVISOR_NAME, SOFAR, TOTALWORK, 
           ROUND(SOFAR/TOTALWORK*100,2) "%_COMPLETE"
    FROM   V$ADVISOR_PROGRESS
    WHERE  TASK_ID = :my_tid;
    ```
    
    Sample output appears below:
    
    ```
    TASK_ID ADVISOR_NAME         SOFAR TOTALWORK %_COMPLETE
    ---------- -------------------- ----- --------- ----------
           884 SQL Tuning Advisor       1         2         50
    ```
    

> See Also:
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN30327) to learn about the `V$ADVISOR_PROGRESS` view

### Displaying the Results of a SQL Tuning Task

To report the results of a tuning task, use the `DBMS_SQLTUNE.REPORT_TUNING_TASK` function.

The report contains all the findings and recommendations of SQL Tuning Advisor. For each proposed recommendation, the report provides the rationale and benefit along with the SQL statements needed to implement the recommendation.

Assumptions

This tutorial assumes the following:

-   You want to tune as user `hr`, who has the `ADVISOR` privilege.
    
-   You want to access the report for the `STA_SPECIFIC_EMP_TASK` executed in "[Executing a SQL Tuning Task](sql-tuning-advisor.md)".
    

To view the report for a SQL tuning task:

1.  Connect SQL\*Plus to the database with the appropriate privileges, and then run the `DBMS_SQLTUNE.REPORT_TUNING_TASK` function.
    
    For example, you run the following statements:
    
    ```
    SET LONG 1000
    SET LONGCHUNKSIZE 1000
    SET LINESIZE 100
    SELECT DBMS_SQLTUNE.REPORT_TUNING_TASK( 'STA_SPECIFIC_EMP_TASK' )
    FROM   DUAL;
    ```
    
    Truncated sample output appears below:
    
    ```
    DBMS_SQLTUNE.REPORT_TUNING_TASK('STA_SPECIFIC_EMP_TASK')
    ------------------------------------------------------------------------
    GENERAL INFORMATION SECTION
    ------------------------------------------------------------------------
    Tuning Task Name   : STA_SPECIFIC_EMP_TASK
    Tuning Task Owner  : HR
    Workload Type      : Single SQL Statement
    Execution Count    : 11
    Current Execution  : EXEC_1057
    Execution Type     : TUNE SQL
    Scope              : COMPREHENSIVE
    Time Limit(seconds): 300
    Completion Status  : COMPLETED
    Started at         : 04/22/2012 07:35:49
    Completed at       : 04/22/2012 07:35:50
     
    ------------------------------------------------------------------------
    Schema Name: HR
    SQL ID     : dg7nfaj0bdcvk
    SQL Text   : SELECT /*+ ORDERED */ * FROM employees e, locations l,
                 departments d WHERE e.department_id = d.department_id AND
                 l.location_id = d.location_id AND e.employee_id < :bnd
    Bind Variables :
     1 -  (NUMBER):100
     
    ------------------------------------------------------------------------
    FINDINGS SECTION (4 findings)
    -----------------------------------------------
    ```
    
2.  Interpret the results.
    

> See Also:
> 
> -   "[Viewing Automatic SQL Tuning Reports Using the Command Line](sql-tuning-advisor.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68446) for complete reference information
