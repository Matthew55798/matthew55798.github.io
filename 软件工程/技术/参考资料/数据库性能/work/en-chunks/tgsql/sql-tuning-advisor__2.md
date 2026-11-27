### Viewing Automatic SQL Tuning Reports

At any time during or after the running of the Automatic SQL Tuning task, you can view a tuning report.

The tuning report contains information about all executions of the automatic SQL tuning task. Depending on the sections that were included in the report, you can view information in the following sections:

-   General information
    
    This section has a high-level description of the automatic SQL tuning task, including information about the inputs given for the report, the number of SQL statements tuned during the maintenance, and the number of SQL profiles created.
    
-   Summary
    
    This section lists the SQL statements (by their SQL identifiers) that were tuned during the maintenance window and the estimated benefit of each SQL profile, or the execution statistics after performing a test execution of the SQL statement with the SQL profile.
    
-   Tuning findings
    
    This section contains the following information about each SQL statement analyzed by SQL Tuning Advisor:
    
    -   All findings associated with each SQL statement
        
    -   Whether the profile was implemented on the database, and why
        
    -   Whether the SQL profile is currently enabled on the database
        
    -   Detailed execution statistics captured when testing the SQL profile
        
-   Explain plans
    
    This section shows the old and new explain plans used by each SQL statement analyzed by SQL Tuning Advisor.
    
-   Errors
    
    This section lists all errors encountered by the automatic SQL tuning task.
    

#### Viewing Automatic SQL Tuning Reports Using the Command Line

To generate a SQL tuning report as a `CLOB`, execute the `DBMS_SQLTUNE.REPORT_AUTO_TUNING_TASK` function.

You can store the `CLOB` in a variable and then print the variable to view the report.

Assumptions

This section assumes that you want to show all SQL statements that were analyzed in the most recent execution, including recommendations that were not implemented.

To create and access an Automatic SQL Tuning Advisor report:

1.  Connect SQL\*Plus to the database with administrator privileges, and then execute the `DBMS_SQLTUNE.REPORT_AUTO_TUNING_TASK` function.
    
    The following example generates a text report to show all SQL statements that were analyzed in the most recent execution, including recommendations that were not implemented:
    
    ```
    VARIABLE my_rept CLOB;
    BEGIN
      :my_rept :=DBMS_SQLTUNE.REPORT_AUTO_TUNING_TASK (
        begin_exec   => NULL
    ,   end_exec     => NULL
    ,   type         => 'TEXT'
    ,   level        => 'TYPICAL'
    ,   section      => 'ALL'
    ,   object_id    => NULL
    ,   result_limit => NULL
    );
    END;
    /
    
    PRINT :my_rept
    ```
    
2.  Read the general information section for an overview of the tuning execution.
    
    The following sample shows the Automatic SQL Tuning task analyzed 17 SQL statements in just over 7 minutes:
    
    ```
    MY_REPT
    ------------------------------------------------------------------------
    GENERAL INFORMATION SECTION
    ------------------------------------------------------------------------
    Tuning Task Name                     : SYS_AUTO_SQL_TUNING_TASK
    Tuning Task Owner                    : SYS
    Workload Type                        : Automatic High-Load SQL Workload
    Execution Count                      : 6
    Current Execution                    : EXEC_170
    Execution Type                       : TUNE SQL
    Scope                                : COMPREHENSIVE
    Global Time Limit(seconds)           : 3600
    Per-SQL Time Limit(seconds)          : 1200
    Completion Status                    : COMPLETED
    Started at                           : 04/16/2012 10:00:00
    Completed at                         : 04/16/2012 10:07:11
    Number of Candidate SQLs             : 17
    Cumulative Elapsed Time of SQL (s)   : 8
    ```
    
3.  Look for findings and recommendations.
    
    If SQL Tuning Advisor makes a recommendation, then weigh the pros and cons of accepting it.
    
    The following example shows that SQL Tuning Advisor found a plan for a statement that is potentially better than the existing plan. The advisor recommends implementing a SQL profile.
    
    ```
    ------------------------------------------------------------------------
    SQLs with Findings Ordered by Maximum (Profile/Index) Benefit, Object ID
    ------------------------------------------------------------------------
    ob ID  SQL ID        stats profile(benefit) index(benefit) restructure
    ------ ------------- ----- ---------------- -------------- -----------
        82 dqjcc345dd4ak                 58.03%
        72 51bbkcd9zwsjw                                                 2
        81 03rxjf8gb18jg
    
    ------------------------------------------------------------------------
    DETAILS SECTION
    ------------------------------------------------------------------------
     Statements with Results Ordered by Max (Profile/Index) Benefit, Obj ID
    ------------------------------------------------------------------------
    Object ID  : 82
    Schema Name: DBA1
    SQL ID     : dqjcc345dd4ak
    SQL Text   : SELECT status FROM dba_autotask_client WHERE client_name=:1
     
    ------------------------------------------------------------------------
    FINDINGS SECTION (1 finding)
    ------------------------------------------------------------------------
     
    1- SQL Profile Finding (see explain plans section below)
    --------------------------------------------------------
      A potentially better execution plan was found for this statement.
      The SQL profile was not automatically created because the verified
      benefit was too low.
     
      Recommendation (estimated benefit: 58.03%)
      ------------------------------------------
      - Consider accepting the recommended SQL profile.
        execute dbms_sqltune.accept_sql_profile(task_name =>
             'SYS_AUTO_SQL_TUNING_TASK', object_id => 82, replace => TRUE);
     
      Validation results
      ------------------
      The SQL profile was tested by executing its plan and the original 
      plan and measuring their respective execution statistics. A plan 
      may have been only partially executed if the other could be run 
      to completion in less time.
     
                               Original Plan  With SQL Profile  % Improved
                               -------------  ----------------  ----------
      Completion Status:            COMPLETE          COMPLETE
      Elapsed Time(us):               26963              8829      67.25 %
      CPU Time(us):                   27000              9000      66.66 %
      User I/O Time(us):                 25                14         44 %
      Buffer Gets:                      905               380      58.01 %
      Physical Read Requests:             0                 0
      Physical Write Requests:            0                 0
      Physical Read Bytes:                0                 0
      Physical Write Bytes:            7372              7372          0 %
      Rows Processed:                     1                 1
      Fetches:                            1                 1
      Executions:                         1                 1
     
      Notes
      -----
      1. The original plan was first executed to warm the buffer cache.
      2. Statistics for original plan were averaged over next 9 executions.
      3. The SQL profile plan was first executed to warm the buffer cache.
      4. Statistics for the SQL profile plan were averaged over 
         next 9 executions.
    ```
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS73163) for complete reference information.

## The Automatic SQL Tuning Set

The Automatic SQL Tuning Set (ASTS) is a system-maintained record of SQL execution plans and SQL statement performance metrics seen by the database.

The ASTS is required by automatic features such as automatic indexing and automatic SQL plan management. Over time, it accumulates information on all SQL statements executed on the system (including details of all execution plans).

ASTS and AWR

ASTS is complementary to AWR. Both are core manageability infrastructure components of Oracle Database.

Like AWR, the ASTS is a historic record of SQL execution plans and SQL statement performance metrics. It differs from the Automatic Workload Repository (AWR) because it is not limited to statements that consume significant system resources. Over time, ASTS will include examples of all queries seen on the system. However, it does impose a limit on the collection of non-reusable statements such as ad-hoc queries or statements that use literals instead of bind variables.

ASTS is particularly useful for diagnosing and potentially correcting SQL performance regressions in situations where the regression is caused by a plan change. In cases like this, the better plan may not be available in AWR, but it is likely to be available in ASTS. This is significant because, for example, SQL plan management can be used to locate, test, and enforce better SQL execution plans contained in ASTS. Automatic SQL plan management implements this entire workflow without manual intervention.

Example 25-4 How to View Captured SQL statements in ASTS

```
CopySelect  sql_text
From  dba_sqlset_Statements
Where  sqlset_name = 'SYS_AUTO_STS';
```

Example 25-5 Enabling the ASTS Task

```
CopyBegin
   DBMS_Auto_Task_Admin.Enable(
       Client_Name => 'Auto STS Capture Task',
       Operation => NULL,
       Window_name => NULL);
End;
/
```

Example 25-6 Disabling the ASTS Task

```
CopyBegin
   DBMS_Auto_Task_Admin.Disable(
       Client_Name => 'Auto STS Capture Task',
       Operation => NULL,
       Window_name => NULL);
End;
/
```

Example 25-7 Viewing Task Status

```
CopySelect Task_Name, Enabled
From   DBA_AutoTask_Schedule_Control
Where  Task_Name = 'Auto STS Capture Task';
```

> See Also:
> 
> The Oracle Database Reference for the following views.
> 
> -   [DBA\_AUTOTASK\_SCHEDULE\_CONTROL](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-5DBD6FC0-FBCE-4903-9A96-922C5F269CB6)
> -   [DBA\_AUTOTASK\_SETTINGS](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-EBF23F07-BEC2-4152-8CF6-5A5664FBE0C5)

## Running SQL Tuning Advisor On Demand

You can run SQL Tuning Advisor on demand.

### About On-Demand SQL Tuning

On-demand SQL tuning is defined as any invocation of SQL Tuning Advisor that does not result from the Automatic SQL Tuning task.

#### Purpose of On-Demand SQL Tuning

Typically, you invoke SQL Tuning Advisor to run ADDM proactively, or to tune SQL statement reactively when users complain about suboptimal performance.

In both the proactive and reactive scenarios, running SQL Tuning Advisor is usually the quickest way to fix unexpected SQL performance problems.

#### User Interfaces for On-Demand SQL Tuning

The recommended user interface for running SQL Tuning Advisor manually is Cloud Control.

##### Accessing the SQL Tuning Advisor Using Cloud Control

Automatic Database Diagnostic Monitor (ADDM) automatically identifies high-load SQL statements. If ADDM identifies such statements, then click Schedule/Run SQL Tuning Advisor on the Recommendation Detail page to run SQL Tuning Advisor.

To tune SQL statements manually using SQL Tuning Advisor:

1.  Log in to Cloud Control with the appropriate credentials.
    
2.  Under the Targets menu, select Databases.
    
3.  In the list of database targets, select the target for the Oracle Database instance that you want to administer.
    
4.  If prompted for database credentials, then enter the minimum credentials necessary for the tasks you intend to perform.
    
5.  From the Performance menu, click SQL, then SQL Tuning Advisor.
    
    The Schedule SQL Tuning Advisor page appears.
    
    ![alt=Description of sql_tuning_advisor_empty.gif follows](.img/tgsql_sql_tuning_advisor_empty.gif)  
    [Description of the illustration sql\_tuning\_advisor\_empty.gif](img_text/sql_tuning_advisor_empty.md)
    

> See Also:
> 
> [Oracle Database 2 Day + Performance Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TDPPT161) to learn how to configure and run SQL Tuning Advisor using Cloud Control.

##### Command-Line Interface to On-Demand SQL Tuning

If Cloud Control is unavailable, then you can run SQL Tuning Advisor using procedures in the `DBMS_SQLTUNE` package.

To use the APIs, the user must have the `ADVISOR` privilege.

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS220) for complete reference information

#### Basic Tasks in On-Demand SQL Tuning

This section explains the basic tasks in running SQL Tuning Advisor using the `DBMS_SQLTUNE` package.

The following graphic shows the basic workflow when using the PL/SQL APIs.

Figure 25-12 SQL Tuning Advisor APIs

![alt=Description of Figure 25-12 follows](.img/tgsql_tgsql_vm_029.png)  
[Description of "Figure 25-12 SQL Tuning Advisor APIs"](img_text/tgsql_vm_029.md)

As shown in [Figure 25-12](sql-tuning-advisor.md), the basic procedure is as follows:

1.  Prepare or create the input to SQL Tuning Advisor. The input can be either:
    
    -   The text of a single SQL statement
        
    -   A SQL tuning set that contains one or more statements
        
2.  Create a SQL tuning task.
    
    See "[Creating a SQL Tuning Task](sql-tuning-advisor.md)".
    
3.  Optionally, configure the SQL tuning task that you created.
    
    See "[Configuring a SQL Tuning Task](sql-tuning-advisor.md)".
    
4.  Execute a SQL tuning task.
    
    See "[Executing a SQL Tuning Task](sql-tuning-advisor.md)".
    
5.  Optionally, check the status or progress of a SQL tuning task.
    
    "[Monitoring a SQL Tuning Task](sql-tuning-advisor.md)".
    
6.  Display the results of a SQL tuning task.
    
    "[Displaying the Results of a SQL Tuning Task](sql-tuning-advisor.md)".
    
7.  Implement recommendations as appropriate.
    

> See Also:
> 
> [Oracle Database 2 Day + Performance Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TDPPT161) to learn how to tune SQL using Cloud Control

### Creating a SQL Tuning Task

To create a SQL tuning task execute the `DBMS_SQLTUNE.CREATE_TUNING_TASK` function.

You can create tuning tasks from any of the following:

-   The text of a single SQL statement
    
-   A SQL tuning set containing multiple statements
    
-   A SQL statement selected by SQL identifier from the shared SQL area
    
-   A SQL statement selected by SQL identifier from AWR
    

The `scope` parameter is one of the most important for this function. You can set this parameter to the following values:

-   `LIMITED`
    
    SQL Tuning Advisor produces recommendations based on statistical checks, access path analysis, and SQL structure analysis. SQL profile recommendations are not generated.
    
-   `COMPREHENSIVE`
    
    SQL Tuning Advisor carries out all the analysis it performs under limited scope plus SQL profiling.
    

Assumptions

This tutorial assumes the following:

-   You want to tune as user `hr`, who has the `ADVISOR` privilege.
    
-   You want to tune the following query:
    
    ```
    SELECT /*+ ORDERED */ * 
    FROM   employees e, locations l, departments d
    WHERE  e.department_id = d.department_id 
    AND    l.location_id = d.location_id 
    AND    e.employee_id < :bnd;
    ```
    
-   You want to pass the bind variable `100` to the preceding query.
    
-   You want SQL Tuning Advisor to perform SQL profiling.
    
-   You want the task to run no longer than 60 seconds.
    

To create a SQL tuning task:

1.  Connect SQL\*Plus to the database with the appropriate privileges, and then run the `DBMS_SQLTUNE.CREATE_TUNING_TASK` function.
    
    For example, execute the following PL/SQL program:
    
    ```
    DECLARE
      my_task_name VARCHAR2(30);
      my_sqltext   CLOB;
    BEGIN
      my_sqltext := 'SELECT /*+ ORDERED */ * '                      ||
                    'FROM employees e, locations l, departments d ' ||
                    'WHERE e.department_id = d.department_id AND '  ||
                          'l.location_id = d.location_id AND '      ||
                          'e.employee_id < :bnd';
    
      my_task_name := DBMS_SQLTUNE.CREATE_TUNING_TASK (
              sql_text    => my_sqltext
    ,         bind_list   => sql_binds(anydata.ConvertNumber(100))
    ,         user_name   => 'HR'
    ,         scope       => 'COMPREHENSIVE'
    ,         time_limit  => 60
    ,         task_name   => 'STA_SPECIFIC_EMP_TASK'
    ,         description => 'Task to tune a query on a specified employee'
    );
    END;
    /
    ```
    
2.  Optionally, query the status of the task.
    
    The following example queries the status of all tasks owned by the current user, which in this example is `hr`:
    
    ```
    COL TASK_ID FORMAT 999999
    COL TASK_NAME FORMAT a25
    COL STATUS_MESSAGE FORMAT a33
    
    SELECT TASK_ID, TASK_NAME, STATUS, STATUS_MESSAGE
    FROM   USER_ADVISOR_LOG;
    ```
    
    Sample output appears below:
    
    ```
    TASK_ID TASK_NAME                 STATUS      STATUS_MESSAGE
    ------- ------------------------- ----------- --------------
        884 STA_SPECIFIC_EMP_TASK     INITIAL
    ```
    
    In the preceding output, the `INITIAL` status indicates that the task has not yet started execution.
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68414) to learn about the `DBMS_SQLTUNE.CREATE_TUNING_TASK` function

### Configuring a SQL Tuning Task

To change the parameters of a tuning task after it has been created, execute the `DBMS_SQLTUNE.SET_TUNING_TASK_PARAMETER` function.

This tutorial assumes the following:

-   You want to tune with user account `hr`, which has been granted the `ADVISOR` privilege.
    
-   You want to tune the `STA_SPECIFIC_EMP_TASK` created in "[Creating a SQL Tuning Task](sql-tuning-advisor.md)".
    
-   You want to change the maximum time that the SQL tuning task can run to 300 seconds.
    

To configure a SQL tuning task:

1.  Connect SQL\*Plus to the database with the appropriate privileges, and then run the `DBMS_SQLTUNE.SET_TUNING_TASK_PARAMETER` function.
    
    For example, execute the following PL/SQL program to change the time limit of the tuning task to 300 seconds:
    
    ```
    BEGIN
      DBMS_SQLTUNE.SET_TUNING_TASK_PARAMETER (
        task_name => 'STA_SPECIFIC_EMP_TASK'
    ,   parameter => 'TIME_LIMIT'
    ,   value     => 300
    );
    END;
    /
    ```
    
2.  Optionally, verify that the task parameter was changed.
    
    The following example queries the values of all used parameters in task `STA_SPECIFIC_EMP_TASK`:
    
    ```
    COL PARAMETER_NAME FORMAT a25 
    COL VALUE FORMAT a15   
    
    SELECT PARAMETER_NAME, PARAMETER_VALUE AS "VALUE"
    FROM   USER_ADVISOR_PARAMETERS
    WHERE  TASK_NAME = 'STA_SPECIFIC_EMP_TASK'
    AND    PARAMETER_VALUE != 'UNUSED'
    ORDER BY PARAMETER_NAME;
    ```
    
    Sample output appears below:
    
    ```
    PARAMETER_NAME            VALUE
    ------------------------- ---------------
    DAYS_TO_EXPIRE            30
    DEFAULT_EXECUTION_TYPE    TUNE SQL
    EXECUTION_DAYS_TO_EXPIRE  UNLIMITED
    JOURNALING                INFORMATION
    MODE                      COMPREHENSIVE
    SQL_LIMIT                 -1
    SQL_PERCENTAGE            1
    TARGET_OBJECTS            1
    TEST_EXECUTE              AUTO
    TIME_LIMIT                300
    ```
    

Example 25-8 Tuning a Standby Database Workload Using a Database Link

Starting in Oracle Database 12c Release 2 (12.2), you can tune a standby database workload by specifying a database link in the `database_link_to` parameter. For security reasons, Oracle recommends using a private database link. The link must be owned by `SYS` and accessed by a privileged user. Oracle Database includes a default privileged user named `SYS$UMF`.

The following program, which is issued on the standby database, shows a sample SQL tuning session for a query of `table1`. The `database_link_to` parameter specifies the name of the standby-to-primary database link.

```
VARIABLE tname VARCHAR2(30);
VARIABLE query VARCHAR2(500);

EXEC :tname := 'my_task';
EXEC :query := 'SELECT /*+ FULL(t)*/ col1 FROM table1 t WHERE col1=9000';

BEGIN 
:tname := DBMS_SQLTUNE.CREATE_TUNING_TASK(
            sql_text         => :query
          , task_name        => :tname
          , database_link_to => 'lnk_to_pri' );
END;
/

EXEC DBMS_SQLTUNE.EXECUTE_TUNING_TASK(:tname);

SELECT DBMS_SQLTUNE.REPORT_TUNING_TASK(:tname) FROM DUAL;

BEGIN
  DBMS_SQLTUNE.ACCEPT_SQL_PROFILE(
    task_name        => :tname
,   name             => 'prof'
,   task_owner       => 'SYS'
,   replace          => TRUE
,   database_link_to => 'lnk_to_pri' );
END;
/
```

Note that the `bind_list` parameter of `CREATE_TUNING_TASK` is not supported on a standby database.

> See Also:
> 
> -   "[SQL Tuning on Active Data Guard Databases](sql-tuning-advisor.md)"
>     
> -   [Oracle Data Guard Concepts and Administration](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SBYDB-GUID-07CB190C-C248-4FF5-AB64-EAA9C6D42677) to learn how to perform remote tuning in a Data Guard environment
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68462) for `DBMS_SQLTUNE.SET_TUNING_TASK_PARAMETER` syntax and semantics

### Executing a SQL Tuning Task

To execute a SQL tuning task, use the `DBMS_SQLTUNE.EXECUTE_TUNING_TASK` function. The most important parameter is `task_name`.

> Note:
> 
> You can also execute the automatic tuning task `SYS_AUTO_SQL_TUNING_TASK` using the `EXECUTE_TUNING_TASK` API. SQL Tuning Advisor performs the same analysis and actions as it would when run automatically.

Assumptions

This tutorial assumes the following:

-   You want to tune as user `hr`, who has the `ADVISOR` privilege.
    
-   You want to execute the `STA_SPECIFIC_EMP_TASK` created in "[Creating a SQL Tuning Task](sql-tuning-advisor.md)".
    

To execute a SQL tuning task:

1.  Connect SQL\*Plus to the database with the appropriate privileges, and then run the `DBMS_SQLTUNE.EXECUTE_TUNING_TASK` function.
    
    For example, execute the following PL/SQL program:
    
    ```
    BEGIN
      DBMS_SQLTUNE.EXECUTE_TUNING_TASK(task_name=>'STA_SPECIFIC_EMP_TASK');
    END;
    /
    ```
    
2.  Optionally, query the status of the task.
    
    The following example queries the status of all tasks owned by the current user, which in this example is `hr`:
    
    ```
    COL TASK_ID FORMAT 999999
    COL TASK_NAME FORMAT a25
    COL STATUS_MESSAGE FORMAT a33
    
    SELECT TASK_ID, TASK_NAME, STATUS, STATUS_MESSAGE
    FROM   USER_ADVISOR_LOG;
    ```
    
    Sample output appears below:
    
    ```
    TASK_ID TASK_NAME                 STATUS      STATUS_MESSAGE
    ------- ------------------------- ----------- --------------
        884 STA_SPECIFIC_EMP_TASK     COMPLETED
    ```
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68424) for complete reference information about the `DBMS_SQLTUNE.EXECUTE_TUNING_TASK` function
