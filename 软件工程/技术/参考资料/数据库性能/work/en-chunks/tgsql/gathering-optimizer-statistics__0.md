# 13 Gathering Optimizer Statistics

This chapter explains how to use the `DBMS_STATS.GATHER_*_STATS` program units.

> See Also:
> 
> -   "[Optimizer Statistics Concepts](optimizer-statistics-concepts.md)"
>     
> -   "[Query Optimizer Concepts](query-optimizer-concepts.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-CA6A56B9-0540-45E9-B1D7-D78769B7714C) to learn about `DBMS_STATS.GATHER_TABLE_STATS`

## Configuring Automatic Optimizer Statistics Collection

Oracle Database can gather optimizer statistics automatically.

### About Automatic Optimizer Statistics Collection

The automated maintenance tasks infrastructure (known as AutoTask) schedules tasks to run automatically in Oracle Scheduler windows known as maintenance windows.

By default, one window is scheduled for each day of the week. Automatic optimizer statistics collection runs as part of AutoTask. By default, the collection runs in all predefined maintenance windows.

> Note:
> 
> Data visibility and privilege requirements may differ when using automatic optimizer statistics collection with pluggable databases.

To collect the optimizer statistics, the database calls an internal procedure that operates similarly to the `GATHER_DATABASE_STATS` procedure with the `GATHER AUTO` option. Automatic statistics collection honors all preferences set in the database.

The principal difference between manual and automatic collection is that the latter prioritizes database objects that need statistics. Before the maintenance window closes, automatic collection assesses all objects and prioritizes objects that have no statistics or very old statistics.

> Note:
> 
> When gathering statistics manually, you can reproduce the object prioritization of automatic collection by using the `DBMS_AUTO_TASK_IMMEDIATE` package. This package runs the same statistics gathering job that is executed during the automatic nightly statistics gathering job.

> See Also:
> 
> [Oracle Database Administrator’s Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN13885) for a table that summarizes how manageability features work in a container database (CDB)

### Configuring Automatic Optimizer Statistics Collection Using Cloud Control

You can enable and disable all automatic maintenance tasks, including automatic optimizer statistics collection, using Cloud Control.

The default window timing works well for most situations. However, you may have operations such as bulk loads that occur during the window. In such cases, to avoid potential conflicts that result from operations occurring at the same time as automatic statistics collection, Oracle recommends that you change the window accordingly.

Prerequisites

Access the Database Home page, as described in "[Accessing the Database Home Page in Cloud Control](options-for-optimizer-statistics-gathering.md)."

To control automatic optimizer statistics collection using Cloud Control:

1.  From the Administration menu, select Oracle Scheduler, then Automated Maintenance Tasks.
    
    The Automated Maintenance Tasks page appears.
    
    This page shows the predefined tasks. To retrieve information about each task, click the corresponding link for the task.
    
2.  Click Configure.
    
    The Automated Maintenance Tasks Configuration page appears.
    
    By default, automatic optimizer statistics collection executes in all predefined maintenance windows in `MAINTENANCE_WINDOW_GROUP`.
    
3.  Perform the following steps:
    
    1.  In the Task Settings section for Optimizer Statistics Gathering, select either Enabled or Disabled to enable or disable an automated task.
        
        > Note:
        > 
        > Oracle strongly recommends that you not disable automatic statistics gathering because it is critical for the optimizer to generate optimal plans for queries against dictionary and user objects. If you disable automatic collection, ensure that you have a good manual statistics collection strategy for dictionary and user schemas.
        
    2.  To disable statistics gathering for specific days in the week, check the appropriate box next to the window name.
        
    3.  To change the characteristics of a window group, click Edit Window Group.
        
    4.  To change the times for a window, click the name of the window (for example, MONDAY\_WINDOW), and then in the Schedule section, click Edit.
        
        The Edit Window page appears.
        
        ![alt=Description of edit_window.jpg follows](.img/tgsql_edit_window.jpg)  
        [Description of the illustration edit\_window.jpg](img_text/edit_window.md)
        
        In this page, you can change the parameters such as duration and start time for window execution.
        
    5.  Click Apply.
        

> See Also:
> 
> Online Help for Oracle Enterprise Manager Cloud Control

### Configuring Automatic Optimizer Statistics Collection from the Command Line

If you do not use Cloud Control to configure automatic optimizer statistics collection, then you must use the command line.

You have the following options:

-   Run the `ENABLE` or `DISABLE` procedure in the `DBMS_AUTO_TASK_ADMIN` PL/SQL package.
    
    This package is the recommended command-line technique. For both the `ENABLE` and `DISABLE` procedures, you can specify a particular maintenance window with the `window_name` parameter.
    
-   Set the `STATISTICS_LEVEL` initialization level to `BASIC` to disable collection of all advisories and statistics, including Automatic SQL Tuning Advisor.
    
    > Note:
    > 
    > Because monitoring and many automatic features are disabled, Oracle strongly recommends that you do not set `STATISTICS_LEVEL` to `BASIC`.
    

To control automatic statistics collection using DBMS\_AUTO\_TASK\_ADMIN:

1.  In SQL\*Plus or SQL Developer, log in to the database as a user with administrative privileges.
    
2.  Do one of the following:
    
    -   To enable the automated task, execute the following PL/SQL block:
        
        ```
        BEGIN
          DBMS_AUTO_TASK_ADMIN.ENABLE (  
            client_name  => 'auto optimizer stats collection'
        ,   operation    => NULL
        ,   window_name  => NULL 
        );
        END;
        /
        ```
        
    -   To disable the automated task, execute the following PL/SQL block:
        
        ```
        BEGIN
          DBMS_AUTO_TASK_ADMIN.DISABLE (  
            client_name  => 'auto optimizer stats collection'
        ,   operation    => NULL
        ,   window_name  => NULL 
        );
        END;
        /
        ```
        
3.  Query the data dictionary to confirm the change.
    
    For example, query `DBA_AUTOTASK_CLIENT` as follows:
    
    ```
    COL CLIENT_NAME FORMAT a31
    
    SELECT CLIENT_NAME, STATUS
    FROM   DBA_AUTOTASK_CLIENT
    WHERE  CLIENT_NAME = 'auto optimizer stats collection';
    ```
    
    Sample output appears as follows:
    
    ```
    CLIENT_NAME                     STATUS
    ------------------------------- --------
    auto optimizer stats collection ENABLED
    ```
    

To change the window attributes for automatic statistics collection:

1.  Connect SQL\*Plus to the database with administrator privileges.
    
2.  Change the attributes of the maintenance window as needed.
    
    For example, to change the Monday maintenance window so that it starts at 5 a.m., execute the following PL/SQL program:
    
    ```
    BEGIN 
      DBMS_SCHEDULER.SET_ATTRIBUTE (
        'MONDAY_WINDOW'
    ,   'repeat_interval'
    ,   'freq=daily;byday=MON;byhour=05;byminute=0;bysecond=0'
    );
    END;
    /
    ```
    

> See Also:
> 
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-8CD58D39-436B-4642-BAEB-00C651DE8A8F) to learn about the `DBMS_AUTO_TASK_ADMIN` package
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-16B23F95-8644-407A-A6C8-E85CADFA61FF) to learn about the `STATISTICS_LEVEL` initialization parameter

## Configuring High-Frequency Automatic Optimizer Statistics Collection

This lightweight task supplements standard automatic statistics collection.

### About High-Frequency Automatic Optimizer Statistics Collection

You can configure automatic statistics collection to occur more frequently.

Purpose of High-Frequency Automatic Optimizer Statistics Collection

AutoTask schedules tasks to run automatically in maintenance windows. By default, one window is scheduled for each day of the week. Automatic optimizer statistics collection (`DBMS_STATS`) runs in all predefined maintenance windows.

Statistics can go stale between two consecutive statistics collection tasks. If data changes frequently, the stale statistics could cause performance problems. For example, a brokerage company might receive tremendous data during trading hours, leading the optimizer to use stale statistics for queries executed during this period.

High-frequency automatic optimizer statistics collection complements the standard statistics collection job. By default, the collection occurs every 15 minutes, meaning that statistics have less time in which to be stale.

How High-Frequency Automatic Optimizer Statistics Collection Works

To enable and disable the high-frequency task, set the execution interval, and set the maximum run time, use the `DBMS_STATS.SET_GLOBAL_PREFS` procedure. The high-frequency task is “lightweight” and only gathers stale statistics. It does not perform actions such as purging statistics for non-existent objects or invoking Optimizer Statistics Advisor. The standard automated job performs these additional tasks.

Automatic statistics collection jobs that run in the maintenance window are not affected by the high-frequency jobs. The high-frequency task may execute in maintenance windows, but it will not execute while the maintenance window auto stats gathering job is executing. You can monitor the tasks by querying `DBA_AUTO_STAT_EXECUTIONS`.

### Setting Preferences for High-Frequency Automatic Optimizer Statistics Collection

To enable and disable the task, use `DBMS_STATS.SET_GLOBAL_PREFS`.

You can use `DBMS_STATS.SET_GLOBAL_PREFS` to set preferences to any of the following values:

-   `AUTO_TASK_STATUS`
    
    Enables or disables the high-frequency automatic optimizer statistics collection. Values are:
    
    -   `ON` — Enables high-frequency automatic optimizer statistics collection.
        
    -   `OFF` — Disables high-frequency automatic optimizer statistics collection. This is the default.
        
-   `AUTO_TASK_MAX_RUN_TIME`
    
    Configures the maximum run time in seconds of an execution of high-frequency automatic optimizer statistics collection. The maximum value is `3600` (equal to 1 hour), which is the default.
    
-   `AUTO_TASK_INTERVAL`
    
    Specifies the interval in seconds between executions of high-frequency automatic optimizer statistics collection. The minimum value is `60`. The default is `900` (equal to 15 minutes).
    

To configure the high-frequency task, you must have administrator privileges.

To configure the high-frequency task:

1.  Log in to the database as a user with administrator privileges.
    
2.  To enable the high-frequency task, set the `AUTO_TASK_STATUS` preference to `ON`.
    
    The following example enables the automatic task:
    
    ```
    EXEC DBMS_STATS.SET_GLOBAL_PREFS('AUTO_TASK_STATUS','ON');
    ```
    
3.  To set the maximum run time, set the `AUTO_TASK_MAX_RUN_TIME` preference to the desired number of seconds.
    
    The following example sets the maximum run time to 10 minutes:
    
    ```
    EXEC DBMS_STATS.SET_GLOBAL_PREFS('AUTO_TASK_MAX_RUN_TIME','600');
    ```
    
4.  To set the frequency, set the `AUTO_TASK_INTERVAL` preference to the desired number of seconds.
    
    The following example sets the frequency to 8 minutes:
    
    ```
    EXEC DBMS_STATS.SET_GLOBAL_PREFS('AUTO_TASK_INTERVAL','240');
    ```
    

### High-Frequency Automatic Optimizer Statistics Collection: Example

In this example, you enable run DML statements, and then enable the high-frequency statistics collection job.

This example assumes the following:

-   You are logged in to the database as an administrator.
    
-   The statistics for the `sh` schema are fresh.
    
-   High-frequency automatic optimizer statistics collection
    
    is not enabled.

1.  Query the data dictionary for the statistics for the `sales` and `customers` tables (sample output included):
    
    ```
    SET LINESIZE 170
    SET PAGESIZE 5000
    COL TABLE_NAME FORMAT a20
    COL PARTITION_NAME FORMAT a20
    COL NUM_ROWS FORMAT 9999999
    COL STALE_STATS FORMAT a3
    
    SELECT TABLE_NAME, PARTITION_NAME, NUM_ROWS, STALE_STATS
    FROM   DBA_TAB_STATISTICS
    WHERE  OWNER = 'SH'
    AND    TABLE_NAME IN ('CUSTOMERS','SALES')
    ORDER BY TABLE_NAME, PARTITION_NAME;
    
    TABLE_NAME           PARTITION_NAME       NUM_ROWS STA
    -------------------- -------------------- -------- ---
    CUSTOMERS                                    55500 NO
    SALES                SALES_1995                  0 NO
    SALES                SALES_1996                  0 NO
    SALES                SALES_H1_1997               0 NO
    SALES                SALES_H2_1997               0 NO
    SALES                SALES_Q1_1998           43687 NO
    SALES                SALES_Q1_1999           64186 NO
    SALES                SALES_Q1_2000           62197 NO
    SALES                SALES_Q1_2001           60608 NO
    SALES                SALES_Q1_2002               0 NO
    SALES                SALES_Q1_2003               0 NO
    SALES                SALES_Q2_1998           35758 NO
    SALES                SALES_Q2_1999           54233 NO
    SALES                SALES_Q2_2000           55515 NO
    SALES                SALES_Q2_2001           63292 NO
    SALES                SALES_Q2_2002               0 NO
    SALES                SALES_Q2_2003               0 NO
    SALES                SALES_Q3_1998           50515 NO
    SALES                SALES_Q3_1999           67138 NO
    SALES                SALES_Q3_2000           58950 NO
    SALES                SALES_Q3_2001           65769 NO
    SALES                SALES_Q3_2002               0 NO
    SALES                SALES_Q3_2003               0 NO
    SALES                SALES_Q4_1998           48874 NO
    SALES                SALES_Q4_1999           62388 NO
    SALES                SALES_Q4_2000           55984 NO
    SALES                SALES_Q4_2001           69749 NO
    SALES                SALES_Q4_2002               0 NO
    SALES                SALES_Q4_2003               0 NO
    SALES                                       918843 NO
    ```
    
    The preceding output shows that none of the statistics are stale.
    
2.  Perform DML on `sales` and `customers`:
    
    ```
    -- insert 918K rows in sales
    INSERT INTO sh.sales SELECT * FROM sh.sales;
    -- update around 15% of sales rows 
    UPDATE sh.sales SET amount_sold = amount_sold + 1 WHERE amount_sold > 100;
    -- insert 1 row into customers
    INSERT INTO sh.customers(cust_id, cust_first_name, cust_last_name, 
        cust_gender, cust_year_of_birth, cust_main_phone_number,  
        cust_street_address, cust_postal_code, cust_city_id, 
        cust_city, cust_state_province_id, cust_state_province, 
        country_id, cust_total, cust_total_id) 
      VALUES(188710, 'Jenny', 'Smith', 'F', '1966', '555-111-2222', 
        '400 oracle parkway','94065',51402, 'Redwood Shores', 
        52564, 'CA', 52790, 'Customer total', '52772');
    COMMIT;
    ```
    
    The total number of `sales` rows increased by 100%, but only 1 row was added to `customers`.
    
3.  Save the optimizer statistics to disk:
    
    ```
    EXEC DBMS_STATS.FLUSH_DATABASE_MONITORING_INFO;
    ```
    
4.  Query the table statistics again (sample output included):
    
    ```
    SELECT TABLE_NAME, PARTITION_NAME, NUM_ROWS, STALE_STATS 
    FROM   DBA_TAB_STATISTICS
    WHERE  OWNER = 'SH'
    AND    TABLE_NAME IN ('CUSTOMERS','SALES')
    ORDER BY TABLE_NAME, PARTITION_NAME;
    
    TABLE_NAME           PARTITION_NAME       NUM_ROWS STA
    -------------------- -------------------- -------- ---
    CUSTOMERS                                    55500 NO
    SALES                SALES_1995                  0 NO
    SALES                SALES_1996                  0 NO
    SALES                SALES_H1_1997               0 NO
    SALES                SALES_H2_1997               0 NO
    SALES                SALES_Q1_1998           43687 YES
    SALES                SALES_Q1_1999           64186 YES
    SALES                SALES_Q1_2000           62197 YES
    SALES                SALES_Q1_2001           60608 YES
    SALES                SALES_Q1_2002               0 NO
    SALES                SALES_Q1_2003               0 NO
    SALES                SALES_Q2_1998           35758 YES
    SALES                SALES_Q2_1999           54233 YES
    SALES                SALES_Q2_2000           55515 YES
    SALES                SALES_Q2_2001           63292 YES
    SALES                SALES_Q2_2002               0 NO
    SALES                SALES_Q2_2003               0 NO
    SALES                SALES_Q3_1998           50515 YES
    SALES                SALES_Q3_1999           67138 YES
    SALES                SALES_Q3_2000           58950 YES
    SALES                SALES_Q3_2001           65769 YES
    SALES                SALES_Q3_2002               0 NO
    SALES                SALES_Q3_2003               0 NO
    SALES                SALES_Q4_1998           48874 YES
    SALES                SALES_Q4_1999           62388 YES
    SALES                SALES_Q4_2000           55984 YES
    SALES                SALES_Q4_2001           69749 YES
    SALES                SALES_Q4_2002               0 NO
    SALES                SALES_Q4_2003               0 NO
    SALES                                      1837686
    SALES                                       918843 YES
    
    31 rows selected.
    ```
    
    The preceding output shows that the statistics are not stale for `customers` but are stale for `sales`.
    
5.  Configure high-frequency automatic optimizer statistics collection:
    
    ```
    EXEC DBMS_STATS.SET_GLOBAL_PREFS('AUTO_TASK_STATUS','ON');
    EXEC DBMS_STATS.SET_GLOBAL_PREFS('AUTO_TASK_MAX_RUN_TIME','180');
    EXEC DBMS_STATS.SET_GLOBAL_PREFS('AUTO_TASK_INTERVAL','240');
    ```
    
    The preceding PL/SQL programs enable high-frequency collection, set the maximum run time to 3 minutes, and set the task execution interval to 4 minutes.
    
6.  Wait for a few minutes, and then query the data dictionary:
    
    ```
    COL OPID FORMAT 9999
    COL STATUS FORMAT a11
    COL ORIGIN FORMAT a20
    COL COMPLETED FORMAT 99999
    COL FAILED FORMAT 99999
    COL TIMEOUT FORMAT 99999
    COL INPROG FORMAT 99999
    
    SELECT OPID, ORIGIN, STATUS, TO_CHAR(START_TIME, 'DD/MM HH24:MI:SS' ) AS BEGIN_TIME,
           TO_CHAR(END_TIME, 'DD/MM HH24:MI:SS') AS END_TIME, COMPLETED, FAILED,
           TIMED_OUT AS TIMEOUT, IN_PROGRESS AS INPROG
    FROM  DBA_AUTO_STAT_EXECUTIONS
    ORDER BY OPID;
    ```
    
    The output shows that the high-frequency job executed twice, and the standard automatic statistics collection job executed once:
    
    ```
    ID  ORIGIN               STATUS   BEGIN_TIME     END_TIME       COMP FAIL TIMEO INPRO
    --- -------------------- -------- -------------- -------------- ---- ---- ----- -----
    790 HIGH_FREQ_AUTO_TASK  COMPLETE 03/10 14:54:02 03/10 14:54:35  338    3     0     0
    793 HIGH_FREQ_AUTO_TASK  COMPLETE 03/10 14:58:11 03/10 14:58:45  193    3     0     0
    794 AUTO_TASK            COMPLETE 03/10 15:00:02 03/10 15:00:20   52    3     0     0
    ```
    

## Gathering Optimizer Statistics Manually

As an alternative or supplement to automatic statistics gathering, you can use the `DBMS_STATS` package to gather optimizer statistics manually.

> See Also:
> 
> -   "[Configuring Automatic Optimizer Statistics Collection](gathering-optimizer-statistics.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS059) to learn about the `DBMS_STATS` package

### About Manual Statistics Collection with DBMS\_STATS

Use the `DBMS_STATS` package to manipulate optimizer statistics. You can gather statistics on objects and columns at various levels of granularity: object, schema, and database. You can also gather statistics for the physical system.

The following table summarizes the `DBMS_STATS` procedures for gathering optimizer statistics. This package does not gather statistics for table clusters. However, you can gather statistics on individual tables in a [table cluster](glossary.md).

Table 13-1 DBMS\_STATS Procedures for Gathering Optimizer Statistics

| Procedure                 | Purpose                                                                                                                            |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `GATHER_INDEX_STATS`      | Collects index statistics                                                                                                          |
| `GATHER_TABLE_STATS`      | Collects table, column, and index statistics                                                                                       |
| `GATHER_SCHEMA_STATS`     | Collects statistics for all objects in a schema                                                                                    |
| `GATHER_DICTIONARY_STATS` | Collects statistics for all system schemas, including `SYS` and `SYSTEM`, and other optional schemas, such as `CTXSYS` and `DRSYS` |
| `GATHER_DATABASE_STATS`   | Collects statistics for all objects in a database                                                                                  |

When the `OPTIONS` parameter is set to `GATHER STALE` or `GATHER AUTO`, the `GATHER_SCHEMA_STATS` and `GATHER_DATABASE_STATS` procedures gather statistics for any table that has stale statistics and any table that is missing statistics. If a monitored table has been modified more than 10%, then the database considers these statistics stale and gathers them again.

> Note:
> 
> As explained in "[Configuring Automatic Optimizer Statistics Collection](gathering-optimizer-statistics.md)", you can configure a nightly job to gather statistics automatically.

> See Also:
> 
> -   "[Gathering System Statistics Manually](gathering-optimizer-statistics.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS059) to learn more about the `DBMS_STATS` package

### Guidelines for Gathering Optimizer Statistics Manually

In most cases, automatic statistics collection is sufficient for database objects modified at a moderate speed.

Automatic collection may sometimes be inadequate or unavailable, as shown in the following table.

Table 13-2 Reasons for Gathering Statistics Manually

| Issue                                                                                                                                                                | To Learn More                                                                                            |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| You perform certain types of [bulk load](glossary.md) and cannot wait for the maintenance window to collect statistics because queries must be executed immediately. | "[Online Statistics Gathering for Bulk Loads](optimizer-statistics-concepts.md)"                         |
| During a nonrepresentative workload, automatic statistics collection gathers statistics for fixed tables.                                                            | "[Gathering Statistics for Fixed Objects](gathering-optimizer-statistics.md)"                            |
| Automatic statistics collection does not gather system statistics.                                                                                                   | "[Gathering System Statistics Manually](gathering-optimizer-statistics.md)"                              |
| Volatile tables are being deleted or truncated, and then rebuilt during the day.                                                                                     | "[Gathering Statistics for Volatile Tables Using Dynamic Statistics](gathering-optimizer-statistics.md)" |

#### Guideline for Setting the Sample Size

In the context of optimizer statistics, sampling is the gathering of statistics from a random subset of table rows. By enabling the database to avoid full table scans and sorts of entire tables, sampling minimizes the resources necessary to gather statistics.

The database gathers the most accurate statistics when it processes all rows in the table, which is a 100% sample. However, larger sample sizes increase the time of statistics gathering operations. The challenge is determining a sample size that provides accurate statistics in a reasonable time.

`DBMS_STATS` uses sampling when a user specifies the parameter `ESTIMATE_PERCENT`, which controls the percentage of the rows in the table to sample. To maximize performance gains while achieving necessary statistical accuracy, Oracle recommends that the `ESTIMATE_PERCENT` parameter use the default setting of `DBMS_STATS.AUTO_SAMPLE_SIZE`. In this case, Oracle Database chooses the sample size automatically. This setting enables the use of the following:

-   A hash-based algorithm that is much faster than sampling
    
    This algorithm reads all rows and produces statistics that are nearly as accurate as statistics from a 100% sample. The statistics computed using this technique are deterministic.
    
-   Incremental statistics
    
-   Concurrent statistics
    
-   New histogram types
    

The `DBA_TABLES.SAMPLE_SIZE` column indicates the actual sample size used to gather statistics.

> See Also:
> 
> -   "[Hybrid Histograms](histograms.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-7BA4CA2E-013E-403B-9AB7-7AB62FE61FEE) to learn more about `DBMS_STATS.AUTO_SAMPLE_SIZE`

#### Guideline for Gathering Statistics in Parallel

By default, the database gathers statistics with the parallelism degree specified at the table or index level.

You can override this setting with the `degree` argument to the `DBMS_STATS` gathering procedures. Oracle recommends setting `degree` to `DBMS_STATS.AUTO_DEGREE`. This setting enables the database to choose an appropriate degree of parallelism based on the object size and the settings for the parallelism-related initialization parameters.

The database can gather most statistics serially or in parallel. However, the database does not gather some index statistics in parallel, including cluster indexes, domain indexes, and bitmap join indexes. The database can use sampling when gathering parallel statistics.

> Note:
> 
> Do not confuse gathering statistics in parallel with gathering statistics concurrently.

> See Also:
> 
> -   "[About Concurrent Statistics Gathering](gathering-optimizer-statistics.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-7BA4CA2E-013E-403B-9AB7-7AB62FE61FEE) to learn more about `DBMS_STATS.AUTO_DEGREE`

#### Guideline for Partitioned Objects

For partitioned tables and indexes, `DBMS_STATS` can gather separate statistics for each partition and global statistics for the entire table or index.

Similarly, for composite partitioning, `DBMS_STATS` can gather separate statistics for subpartitions, partitions, and the entire table or index.

To determine the type of partitioning statistics to be gathered, specify the `granularity` argument to the `DBMS_STATS` procedures. Oracle recommends setting `granularity` to the default value of `AUTO` to gather subpartition, partition, or global statistics, depending on partition type. The `ALL` setting gathers statistics for all types.

> See Also:
> 
> "[Gathering Incremental Statistics on Partitioned Objects](gathering-optimizer-statistics.md)"

#### Guideline for Frequently Changing Objects

When tables are frequently modified, gather statistics often enough so that they do not go stale, but not so often that collection overhead degrades performance.

You may only need to gather new statistics every week or month. The best practice is to use a script or job scheduler to regularly run the `DBMS_STATS.GATHER_SCHEMA_STATS` and `DBMS_STATS.GATHER_DATABASE_STATS` procedures.

#### Guideline for External Tables

Because the database does not permit data manipulation against external tables, the database never marks statistics on external tables as stale. If new statistics are required for an external table, for example, because the underlying data files change, then regather the statistics.

For external tables, use the same `DBMS_STATS` procedures that you use for internal tables. Note that the `scanrate` parameter of `DBMS_STATS.SET_TABLE_STATS` and `DBMS_STATS.GET_TABLE_STATS` specifies the rate (in MB/s) at which Oracle Database scans data in tables, and is relevant only for external tables. The `SCAN_RATE` column appears in the `DBA_TAB_STATISTICS` and `DBA_TAB_PENDING_STATS` data dictionary views.

> See Also:
> 
> -   "[Creating Artificial Optimizer Statistics for Testing](controlling-the-use-of-optimizer-statistics.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-17645D4E-279E-4C6F-9FF5-6AC909EDBCD3) to learn about `SET_TABLE_STATS` and `GET_TABLE_STATS`
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-03D846F8-5906-42FE-983B-E3434F5545A7) to learn about the `DBA_TAB_STATISTICS` view
