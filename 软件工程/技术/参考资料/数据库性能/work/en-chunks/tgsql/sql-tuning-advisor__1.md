### SQL Tuning Advisor Operation

You can run SQL Tuning Advisor automatically or on demand. You can also run the advisor on a local or remote database.

#### Automatic and On-Demand SQL Tuning

Configure SQL Tuning Advisor to run automatically using `DBMS_AUTO_SQLTUNE`, or on demand using `DBMS_SQLTUNE`.

The methods of invocation differ as follows:

-   Automatically
    
    You can configure SQL Tuning Advisor to run during nightly system maintenance windows. When run by `AUTOTASK`, the advisor is known as [Automatic SQL Tuning Advisor](glossary.md) and performs [automatic SQL tuning](glossary.md).
    
-   On-Demand
    
    In [on-demand SQL tuning](glossary.md), you manually invoke SQL Tuning Advisor to diagnose and fix SQL-related performance problems after they have been discovered. Oracle Enterprise Manager Cloud Control (Cloud Control) is the preferred interface for tuning SQL on demand, but you can also use the `DBMS_SQLTUNE` PL/SQL package.
    

SQL Tuning Advisor uses Automatic Tuning Optimizer to perform its analysis. This optimization is "automatic" because the optimizer analyzes the SQL instead of the user. Do not confuse Automatic Tuning Optimizer with automatic SQL tuning, which in this document refers only to the work performed by the Automatic SQL Tuning task.

> See Also:
> 
> -   "[Running SQL Tuning Advisor On Demand](sql-tuning-advisor.md)"
>     
> -   "[Managing the Automatic SQL Tuning Task](sql-tuning-advisor.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS220) to learn about `DBMS_SQLTUNE`

#### SQL Tuning on Active Data Guard Databases

You can run SQL Tuning Advisor either in a primary database or in a Data Guard Active Standby Database. In a Standby database, the SQL statement being tuned must be created in the standby database and you use a database link to write tuning details and results in the primary database.

In the simplest case, SQL Tuning Advisor accepts input, executes, and stores results within a single database. Local mode is appropriate for databases in which the performance overhead of SQL Tuning Advisor execution is acceptable.

In remote tuning, you issue SQL Tuning Advisor tasks on a standby database in order to tune individual SQL statements. The SQL statement being tuned must be created on the primary database. A private, secure standby-to-primary database link is used to write data to and read data from the primary database. The link is necessary because the standby database, which is read-only, cannot write the SQL tuning data locally.

You can do remote tuning on the standby database by manually running `DBMS_SQLTUNE` statements on the command line. Starting with Oracle Database 19c, you also can use Oracle Enterprise Manager Cloud Control on the standby to create and execute tuning tasks and implement SQL profile recommendations.

The following below the general setup for tuning a standby database workload on a primary database. This technique requires a standby-to-primary database link.

Figure 25-10 Tuning a Standby Workload on a Primary Database

![alt=Description of Figure 25-10 follows](.img/tgsql_tgsql_vm_098.png)  
[Description of "Figure 25-10 Tuning a Standby Workload on a Primary Database"](img_text/tgsql_vm_098.md)

> See Also:
> 
> -   "[Configuring a SQL Tuning Task](sql-tuning-advisor.md)"
>     
> -   [Oracle Data Guard Concepts and Administration](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SBYDB-GUID-07CB190C-C248-4FF5-AB64-EAA9C6D42677) to learn how to perform remote tuning in a Data Guard environment
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-02C23DDE-6304-49E4-9DFC-EA39D44F943C) for details about `DBMS_SQLTUNE`.

##### Using DBMS\_SQLTUNE to Tune the Primary Database Remotely

If you want to tune a SQL statement written on the primary database on the standby database, then on the standby, specify the `database_link_to` parameter in `DBMS_SQLTUNE` procedures. By default, the `database_link_to` parameter is null, which means that tuning is local.

The `database_link_to` parameter must specify a private database link. This link must be owned by `SYS` and accessed by the default privileged user `SYS$UMF`. The following sample statement creates a link named `lnk_to_pri`:

```
CREATE DATABASE LINK lnk_to_pri CONNECT TO SYS$UMF IDENTIFIED BY password USING 'inst1';
```

The following table illustrates a typical remote tuning session. You issue the SQL tuning statement on the standby database. `DBMS_SQLTUNE` uses the database link both to fetch data from the primary database, and store data in the primary database.

Table 25-1 Using DBMS\_SQLTUNE on a Standby Database to Remotely Tune the Primary Database

| Step | Statement Issued on Standby Database | Result                                                                                                                                                                                                                                     |
| ---- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1    | `CREATE_TUNING_TASK`                 | `DBMS_SQLTUNE` creates the task data in the primary database using the standby-to-primary database link.                                                                                                                                   |
| 2    | `EXECUTE_TUNING_TASK`                | `DBMS_SQLTUNE` uses the database link to read the SQL Tuning Advisor task data stored in the primary database. The tuning analysis occurs on the standby database, but `DBMS_SQLTUNE` writes the results remotely to the primary database. |
| 3    | `REPORT_TUNING_TASK`                 | `DBMS_SQLTUNE` uses the database link to read the SQL Tuning Advisor report data from the primary database, and then constructs the report locally on the standby database.                                                                |
| 4    | `ACCEPT_SQL_PROFILE`                 | `DBMS_SQLTUNE` uses the database link to write the SQL profile data remotely to the primary database.                                                                                                                                      |

##### Using Enterprise Manager Cloud Control to Tune an Active Standby Query Workload

Prerequisites

-   Enterprise Manager must be discovered and must be connected to an Active Data Guard Standby Database.
-   The SQL tuning statement used must be created on the primary database.
-   A non-public database link that points to the primary database must be created on the primary database for user `SYS$UMF`. In each case, in order to execute tuning tasks from an Active Data Guard Standby Database in a PDB, a separate database link must be created for that PDB. For example:
    
    ```
    CREATE DATABASE LINK lnk_to_pri CONNECT TO SYS$UMF IDENTIFIED BY <password> USING \
    '(DESCRIPTION=(ADDRESS=(PROTOCOL=TCP)(HOST=<fully_qualified_hostname>)(PORT=<port_number>)) \
    (CONNECT_DATA=(SERVICE_NAME=<fully_qualified_service_name>)))';
    ```
    
    You select this database link in SQL Tuning Advisor on the standby.
    
-   The `SYS$UMF` account must be unlocked with password set to the same password as the database link.

> Note:
> 
> In all cases in this section, the "standby" refers to an Active Data Guard Standby Database.

> See Also:
> 
> [Oracle Data Guard Concepts and Administration](https://docs.oracle.com/en/database/oracle/oracle-database/19/sbydb/introduction-to-oracle-data-guard-concepts.md).

Steps

1.  Log in to the standby database as a user with privileges to execute `DBMS_SQLTUNE` procedures, such as the `SYS` user.
2.  There are several different ways to select the query you want to tune. From the Performance menu, one way is to click Performance Hub, and then Ash Analytics. Find and select the query, then click Tune SQL to bring the query into SQL Tuning Advisor. ![alt=Description of sql_advisor_from_standbyem.png follows](.img/tgsql_sql_advisor_from_standbyem.png)  
    [Description of the illustration sql\_advisor\_from\_standbyem.png](img_text/sql_advisor_from_standbyem.md)
    
    > Note:
    > 
    > The Database Link field shown above appears only in SQL Tuning Advisor on the standby. It is not visible from a primary database.
    
3.  You can either accept the default tuning task name or change it. The default name includes an " `_STDBY_`" segment so that you can distinguish tasks created on the standby from those created on the primary. If you change it, be sure to give it a name which indicates that the task was created from the standby.
4.  In the Database Link field, select the database link to the primary database. This must be a `SYS$UMF` link.
5.  Click Submit.
6.  When the task is done, the SQL Tuning Result Summary page displays. After reviewing the results, click SQL Profile. (See Viewing the Result of a SQL Tuning Task at the end of this topic, which shows an example of a result summary.)
7.  On the SQL Result Details page, click View Recommendations.
8.  On the Recommendation for SQL <ID name\> page, click Implement.
9.  On the Confirmation page, click Yes. ( You may choose to implement the new profile with forced matching if you want this to impact the same SQL, but with different values ).

> Note:
> 
> You can access previously-created SQL tuning tasks by navigating to Advisors Home. From there, you can view all tasks that were created on both the primary database and on the standby. You can select and implement SQL Profile recommendations for tuning tasks that were created from the standby.

SQL Tuning Advisor Limitations From the Active Data Guard Standby Database

-   You can only implement SQL Profile recommendations for tasks that were created on the standby. (This is why it is important that the name of a task includes some indicator that it was created on the standby.)
-   You cannot implement recommendations for the `SYS_AUTO_SQL_TUNING_TASK` or any other task that was created from the primary database.
-   You cannot collect optimizer statistics.
-   You cannot implement index recommendations.
-   A tuning task can tune only a single SQL statement (not a SQL tuning set).

The image below shows the Advisor Tasks section of Advisors Home. By default, user-created tasks include "\_STDBY\_" in the task name, as shown in this list. The tasks that do not include that segment in the name are presumed to tasks that were created from the primary database. SQL Profile recommendations for these tasks cannot be implemented from the standby database. The SYS\_AUTO\_SQL\_TUNING\_TASK also cannot be implemented from the standby database.

![alt=Description of sql_advisor_home2.png follows](.img/tgsql_sql_advisor_home2.png)  
[Description of the illustration sql\_advisor\_home2.png](img_text/sql_advisor_home2.md)

Viewing the Result of a SQL Tuning Task

The SQL Tuning Task Result Summary displays after a SQL Tuning Task completes and also when you select a tuning task from the Advisor Central page.

On an Active Data Guard Standby database you can view the result summary of a completed SQL tuning task that was executed on the same standby. You can click SQL Profiles view and implement recommended SQL profiles. The Index and Statistics links are view only.

## Managing the Automatic SQL Tuning Task

When your goal is to identify SQL performance problems proactively, configuring SQL Tuning Advisor as an automated task is a simple solution. The task processes selected high-load SQL statements from AWR that qualify as tuning candidates.

> See Also:
> 
> [Oracle Database Administrator’s Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN12331) to learn more about automated maintenance tasks

### About the Automatic SQL Tuning Task

By default, the Automatic SQL Tuning task runs for in a nightly maintenance window.

> See Also:
> 
> [Oracle Database Administrator’s Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-7F7C805E-BA64-43A5-9A09-FC259FFA9AA8) to learn more about automatic maintenance tasks

#### Purpose of Automatic SQL Tuning

Configuring automatic SQL tuning instead of tuning manually decreases cost and increases manageability

Many DBAs do not have the time needed for the intensive analysis required for SQL tuning. Even when they do, SQL tuning involves several manual steps. Because several different SQL statements may be high load on any given day, DBAs may have to expend considerable effort to monitor and tune them. .

The automated SQL tuning task does not process the following types of SQL:

-   Ad hoc SQL statements or SQL statements that do not repeat within a week
    
-   Parallel queries
    
-   Queries that take too long to run after being SQL profiled, so that it is not practical for SQL Tuning Advisor to test execution
    
-   Recursive SQL
    

You can run SQL Tuning Advisor on demand to tune the preceding types of SQL statements.

#### Automatic SQL Tuning Concepts

Oracle Scheduler uses the automated maintenance tasks infrastructure (known as AutoTask) to schedules tasks to run automatically.

By default, the Automatic SQL Tuning task runs for at most one hour in a nightly maintenance window. You can customize attributes of the maintenance windows, including start and end time, frequency, and days of the week.

> See Also:
> 
> -   [Oracle Database Administrator’s Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN033) to learn about Oracle Scheduler
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS032) to learn about `DBMS_AUTO_TASK_ADMIN`

#### Command-Line Interface to SQL Tuning Advisor

On the command line, you can use PL/SQL packages to perform SQL tuning tasks.

The following table describes the most relevant packages.

Table 25-2 SQL Tuning Advisor Packages

| Package                | Description                                                                                                                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `DBMS_AUTO_SQLTUNE`    | Enables you run SQL Tuning Advisor, manage SQL profiles, manage SQL tuning sets, and perform real-time SQL performance monitoring. To use this API, you must have the `ADVISOR` privilege. |
| `DBMS_AUTO_TASK_ADMIN` | Provides an interface to `AUTOTASK`. You can use this interface to enable and disable the Automatic SQL Tuning task.                                                                       |

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS150) to learn about `DBMS_SQLTUNE` ad `DBMS_AUTO_TASK_ADMIN`

#### Basic Tasks for Automatic SQL Tuning

This section explains the basic tasks in running SQL Tuning Advisor as an automatic task.

The following graphic shows the basic workflow.

Figure 25-11 Automatic SQL Tuning APIs

![alt=Description of Figure 25-11 follows](.img/tgsql_tgsql_vm_026.png)  
[Description of "Figure 25-11 Automatic SQL Tuning APIs"](img_text/tgsql_vm_026.md)

As shown in [Figure 25-12](sql-tuning-advisor.md), the basic procedure is as follows:

1.  Enable the Automatic SQL Tuning task.
    
    See "[Enabling and Disabling the Automatic SQL Tuning Task](sql-tuning-advisor.md)".
    
2.  Optionally, configure the Automatic SQL Tuning task.
    
    See "[Configuring the Automatic SQL Tuning Task](sql-tuning-advisor.md)".
    
3.  Display the results of the Automatic SQL Tuning task.
    
    See "[Viewing Automatic SQL Tuning Reports](sql-tuning-advisor.md)".
    
4.  Disable the Automatic SQL Tuning task.
    
    See "[Enabling and Disabling the Automatic SQL Tuning Task](sql-tuning-advisor.md)".
    

### Enabling and Disabling the Automatic SQL Tuning Task

You can enable or disable the Automatic SQL Tuning task using Cloud Control (preferred) or a command-line interface.

#### Enabling and Disabling the Automatic SQL Tuning Task Using Cloud Control

You can enable and disable all automatic maintenance tasks, including the Automatic SQL Tuning task, using Cloud Control.

To enable or disable the Automatic SQL Tuning task using Cloud Control:

1.  Log in to Cloud Control with the appropriate credentials.
    
2.  Under the Targets menu, select Databases.
    
3.  In the list of database targets, select the target for the Oracle Database instance that you want to administer.
    
4.  If prompted for database credentials, then enter the minimum credentials necessary for the tasks you intend to perform.
    
5.  From the Administration menu, select Oracle Scheduler, then Automated Maintenance Tasks.
    
    The Automated Maintenance Tasks page appears.
    
    This page shows the predefined tasks. You access each task by clicking the corresponding link to get more information about the task.
    
6.  Click Automatic SQL Tuning.
    
    The Automatic SQL Tuning Result Summary page appears.
    
    The Task Status section shows whether the Automatic SQL Tuning Task is enabled or disabled. In the following graphic, the task is disabled:
    
    ![alt=Description of sta_task_status_disabled.gif follows](.img/tgsql_sta_task_status_disabled.gif)  
    [Description of the illustration sta\_task\_status\_disabled.gif](img_text/sta_task_status_disabled.md)
    
7.  In Automatic SQL Tuning, click Configure.
    
    The Automated Maintenance Tasks Configuration page appears.
    
    ![alt=Description of sta_maint_task_config.gif follows](.img/tgsql_sta_maint_task_config.gif)  
    [Description of the illustration sta\_maint\_task\_config.gif](img_text/sta_maint_task_config.md)
    
    By default, Automatic SQL Tuning executes in all predefined maintenance windows in `MAINTENANCE_WINDOW_GROUP`.
    
8.  Perform the following steps:
    
    1.  In the Task Settings for Automatic SQL Tuning, select either Enabled or Disabled to enable or disable the automated task.
        
    2.  To disable Automatic SQL Tuning for specific days in the week, check the appropriate box next to the window name.
        
    3.  To change the characteristics of a window, click Edit Window Group.
        
    4.  Click Apply.
        

#### Enabling and Disabling the Automatic SQL Tuning Task from the Command Line

If you do not use Cloud Control to enable and disable the Automatic SQL Tuning task, then you must use the command line.

You have the following options:

-   Run the `ENABLE` or `DISABLE` procedure in the `DBMS_AUTO_TASK_ADMIN` PL/SQL package.
    
    This package is the recommended command-line technique. For both the `ENABLE` and `DISABLE` procedures, you can specify a particular maintenance window with the `window_name` parameter.
    
-   Set the `STATISTICS_LEVEL` initialization parameter to `BASIC` to disable collection of all advisories and statistics, including Automatic SQL Tuning Advisor.
    
    Because monitoring and many automatic features are disabled, Oracle strongly recommends that you do not set `STATISTICS_LEVEL` to `BASIC`.
    

To enable or disable Automatic SQL Tuning using DBMS\_AUTO\_TASK\_ADMIN:

1.  Connect SQL\*Plus to the database with administrator privileges, and then do one of the following:
    
    -   To enable the automated task, execute the following PL/SQL block:
        
        ```
        BEGIN
          DBMS_AUTO_TASK_ADMIN.ENABLE (
            client_name => 'sql tuning advisor'
        ,   operation   => NULL
        ,   window_name => NULL
        );
        END;
        /
        ```
        
    -   To disable the automated task, execute the following PL/SQL block:
        
        ```
        BEGIN
          DBMS_AUTO_TASK_ADMIN.DISABLE (
            client_name => 'sql tuning advisor'
        ,   operation   => NULL
        ,   window_name => NULL
        );
        END;
        /
        ```
        
2.  Query the data dictionary to confirm the change.
    
    For example, query `DBA_AUTOTASK_CLIENT` as follows (sample output included):
    
    ```
    COL CLIENT_NAME FORMAT a20
    
    SELECT CLIENT_NAME, STATUS
    FROM   DBA_AUTOTASK_CLIENT
    WHERE  CLIENT_NAME = 'sql tuning advisor';
     
    CLIENT_NAME          STATUS
    -------------------- --------
    sql tuning advisor   ENABLED
    ```
    

To disable collection of all advisories and statistics:

1.  Connect SQL\*Plus to the database with administrator privileges, and then query the current statistics level setting.
    
    The following SQL\*Plus command shows that `STATISTICS_LEVEL` is set to `ALL`:
    
    ```
    sys@PROD> SHOW PARAMETER statistics_level
     
    NAME                                 TYPE        VALUE
    ------------------------------------ ----------- -----
    statistics_level                     string      ALL
    ```
    
2.  Set `STATISTICS_LEVEL` to `BASIC` as follows:
    
    ```
    sys@PROD> ALTER SYSTEM SET STATISTICS_LEVEL ='BASIC';
     
    System altered.
    ```
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS032) for complete reference information

### Configuring the Automatic SQL Tuning Task

You can configure the Automatic SQL Tuning task using Cloud Control or the command line.

#### Configuring the Automatic SQL Tuning Task Using Cloud Control

You can enable and disable all automatic maintenance tasks, including the Automatic SQL Tuning task, using Cloud Control. You must perform the operation as `SYS` or have the `EXECUTE` privilege on the PL/SQL package `DBMS_AUTO_SQLTUNE`.

To configure the Automatic SQL Tuning task using Cloud Control:

1.  Log in to Cloud Control with the appropriate credentials.
    
2.  Under the Targets menu, select Databases.
    
3.  In the list of database targets, select the target for the Oracle Database instance that you want to administer.
    
4.  If prompted for database credentials, then enter the minimum credentials necessary for the tasks you intend to perform.
    
5.  From the Administration menu, click Oracle Scheduler, then Automated Maintenance Tasks.
    
    The Automated Maintenance Tasks page appears.
    
    This page shows the predefined tasks. You access each task by clicking the corresponding link to get more information about the task itself.
    
6.  Click Automatic SQL Tuning.
    
    The Automatic SQL Tuning Result Summary page appears.
    
7.  Under Task Settings, click Configure next to Automatic SQL Tuning (`SYS_AUTO_SQL_TUNING_TASK`).
    
    The Automated Maintenance Tasks Configuration page appears.
    
8.  Under Task Settings, click Configure next to Automatic SQL Tuning.
    
    The Automatic SQL Tuning Settings page appears.
    
    ![alt=Description of auto_sql_tuning_settings.gif follows](.img/tgsql_auto_sql_tuning_settings.gif)  
    [Description of the illustration auto\_sql\_tuning\_settings.gif](img_text/auto_sql_tuning_settings.md)
    
9.  Make the desired changes and click Apply.
    

#### Configuring the Automatic SQL Tuning Task Using the Command Line

The `DBMS_AUTO_SQLTUNE` package enables you to configure automatic SQL tuning by specifying the task parameters using the `SET_AUTO_TUNING_TASK_PARAMETER` procedure.

Because the task is owned by `SYS`, only `SYS` can set task parameters.

The `ACCEPT_SQL_PROFILE` tuning task parameter specifies whether to implement SQL profiles automatically (`true`) or require user intervention (`false`). The default is `AUTO`, which means `true` if at least one SQL statement exists with a SQL profile and `false` if this condition is not satisfied.

> Note:
> 
> When automatic implementation is enabled, the advisor only implements recommendations to create SQL profiles. Recommendations such as creating new indexes, gathering optimizer statistics, and creating SQL plan baselines are not automatically implemented.

Assumptions

This tutorial assumes the following:

-   You want the database to implement SQL profiles automatically, but to implement no more than 50 SQL profiles per execution, and no more than 50 profiles total on the database.
    
-   You want the task to time out after 1200 seconds per execution.
    

To set Automatic SQL Tuning task parameters:

1.  Connect SQL\*Plus to the database with the appropriate privileges, and then optionally query the current task settings.
    
    For example, connect SQL\*Plus to the database with administrator privileges and execute the following query:
    
    ```
    COL PARAMETER_NAME FORMAT a25 
    COL VALUE FORMAT a10   
    
    SELECT PARAMETER_NAME, PARAMETER_VALUE AS "VALUE"
    FROM   DBA_ADVISOR_PARAMETERS
    WHERE  ( (TASK_NAME = 'SYS_AUTO_SQL_TUNING_TASK') AND
             ( (PARAMETER_NAME LIKE '%PROFILE%') OR 
               (PARAMETER_NAME = 'LOCAL_TIME_LIMIT') OR
               (PARAMETER_NAME = 'EXECUTION_DAYS_TO_EXPIRE') ) );
    ```
    
    Sample output appears as follows:
    
    ```
    PARAMETER_NAME            VALUE
    ------------------------- ----------
    EXECUTION_DAYS_TO_EXPIRE  30
    LOCAL_TIME_LIMIT          1000
    ACCEPT_SQL_PROFILES       FALSE
    MAX_SQL_PROFILES_PER_EXEC 20
    MAX_AUTO_SQL_PROFILES     10000
    ```
    
2.  Set parameters using PL/SQL code of the following form:
    
    ```
    BEGIN
      DBMS_SQLTUNE.SET_TUNING_TASK_PARAMETER (
        task_name => 'SYS_AUTO_SQL_TUNING_TASK'
    ,   parameter => parameter_name
    ,   value     => value
    );
    END;
    /
    ```
    

Example 25-3 Setting SQL Tuning Task Parameters

The following PL/SQL block sets a time limit to 20 minutes, and also automatically implements SQL profiles and sets limits for these profiles:

```
BEGIN
  DBMS_SQLTUNE.SET_TUNING_TASK_PARAMETER('SYS_AUTO_SQL_TUNING_TASK',
    'LOCAL_TIME_LIMIT', 1200);
  DBMS_SQLTUNE.SET_TUNING_TASK_PARAMETER('SYS_AUTO_SQL_TUNING_TASK',
    'ACCEPT_SQL_PROFILES', 'true');
  DBMS_SQLTUNE.SET_TUNING_TASK_PARAMETER('SYS_AUTO_SQL_TUNING_TASK',
    'MAX_SQL_PROFILES_PER_EXEC', 50);
  DBMS_SQLTUNE.SET_TUNING_TASK_PARAMETER('SYS_AUTO_SQL_TUNING_TASK',
    'MAX_AUTO_SQL_PROFILES', 10002);
END;
/
```

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68398) for complete reference information for `DBMS_AUTO_SQLTUNE`
