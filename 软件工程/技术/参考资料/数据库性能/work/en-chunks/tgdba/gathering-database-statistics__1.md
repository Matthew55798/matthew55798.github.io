### Modifying Snapshot Settings

You can adjust the interval, retention period, and number of top SQL to flush for snapshot generation, but note that this can affect the precision of the Oracle Database diagnostic tools.

Modifying Snapshot Settings Using the Command-Line Interface

You can modify snapshot settings using the following parameters of the `DBMS_WORKLOAD_REPOSITORY.MODIFY_SNAPSHOT_SETTINGS` procedure:

| Parameter   | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `INTERVAL`  | This setting affects how often the database automatically generates snapshots.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `RETENTION` | This setting affects how long the database stores snapshots in AWR.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `TOPNSQL`   | This setting affects the number of top SQL to flush for each SQL criteria (elapsed time, CPU time, parse calls, sharable memory, and version count). This setting is not affected by the statistics/flush level and overrides the system default behavior for AWR SQL collection. It is possible to set the value for this setting to `MAXIMUM` to capture the complete set of SQL in the shared SQL area, though doing so (or by setting the value to a very high number) may lead to possible space and performance issues because there will be more data to collect and store. |

The following example shows how to modify snapshot settings using the `DBMS_WORKLOAD_REPOSITORY.MODIFY_SNAPSHOT_SETTINGS` procedure:

```
BEGIN
  DBMS_WORKLOAD_REPOSITORY.MODIFY_SNAPSHOT_SETTINGS( retention  => 43200, 
                                                     interval   => 30, 
                                                     topnsql    => 100, 
                                                     dbid       => 3310949047);
END;
/
```

In this example, snapshot settings for the database with the database identifier of `3310949047` are modified as follows:

-   The retention period is specified as 43200 minutes (30 days).
    
-   The interval between each snapshot is specified as 30 minutes.
    
-   The number of top SQL to flush for each SQL criteria is specified as 100.
    

To get information about the current snapshot settings for your database, use the `DBA_HIST_WR_CONTROL` view as shown in the following example:

```
SQL> select snap_interval, retention from DBA_HIST_WR_CONTROL; 

SNAP_INTERVAL               RETENTION 
--------------------------------------- 
+00000 01:00:00.0        +00008 00:00:00.0
```

The `snap_interval` and `retention` values are displayed in the format:

```
+[days] [hours]:[minutes]:[seconds].[nanoseconds]
```

> See Also:
> 
> -   [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS-GUID-E2B46878-1BDB-4789-8A21-016A625530F1) for more information about the `DBMS_WORKLOAD_REPOSITORY.MODIFY_SNAPSHOT_SETTINGS` procedure
>     
> -   [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN23462) for more information about the `DBA_HIST_WR_CONTROL` view

## Managing Baselines

By default, Oracle Database automatically maintains a system-defined moving window baseline. When necessary, you can manually create, drop, or rename a baseline and view the baseline threshold settings. Additionally, you can manually resize the window size of the moving window baseline.

This section describes how to manage baselines and contains the following topics:

-   [User Interface for Managing Baselines](gathering-database-statistics.md)
    
-   [Creating a Baseline](gathering-database-statistics.md)
    
-   [Dropping a Baseline](gathering-database-statistics.md)
    
-   [Renaming a Baseline](gathering-database-statistics.md)
    
-   [Displaying Baseline Metrics](gathering-database-statistics.md)
    
-   [Resizing the Default Moving Window Baseline](gathering-database-statistics.md)
    

> See Also:
> 
> "[Baselines](gathering-database-statistics.md)" for information about baselines

### User Interface for Managing Baselines

The primary interface for managing baselines is Oracle Enterprise Manager Cloud Control (Cloud Control). Whenever possible, manage baselines using Cloud Control.

If Cloud Control is unavailable, then manage baselines using the `DBMS_WORKLOAD_REPOSITORY` package in the command-line interface. The DBA role is required to invoke the `DBMS_WORKLOAD_REPOSITORY` procedures.

> See Also:
> 
> -   [Oracle Database 2 Day + Performance Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT230) for more information about managing baselines using Cloud Control
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093) for information about the `DBMS_WORKLOAD_REPOSITORY` package

### Creating a Baseline

By default, Oracle Database automatically maintains a system-defined moving window baseline. However, you may want to manually create a fixed baseline that represents the system operating at an optimal level, so you can compare it with other baselines or snapshots captured during periods of poor performance.

To create baselines using command-line interface, use the `CREATE_BASELINE` procedure as shown in the following example:

```
BEGIN
    DBMS_WORKLOAD_REPOSITORY.CREATE_BASELINE (start_snap_id => 270, 
                                              end_snap_id   => 280, 
                                              baseline_name => 'peak baseline', 
                                              dbid          => 3310949047, 
                                              expiration    => 30);
END;
/
```

In this example, a baseline is created on the database instance with the database identifier of `3310949047` with the following settings:

-   The start snapshot sequence number is 270.
    
-   The end snapshot sequence number is 280.
    
-   The name of baseline is `peak baseline`.
    
-   The expiration of the baseline is 30 days.
    

Oracle Database automatically assigns a unique ID to the new baseline when the baseline is created.

> Tip:
> 
> To determine the range of snapshots to include in a baseline, use the `DBA_HIST_SNAPSHOT` view to review the existing snapshots

> See Also:
> 
> -   [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093) for information about the `DBMS_WORKLOAD_REPOSITORY` package
>     
> -   [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN23442) for information about the `DBA_HIST_SNAPSHOT` view

### Dropping a Baseline

To conserve disk space, consider periodically dropping a baseline that is no longer being used. The snapshots associated with a baseline are retained indefinitely until you explicitly drop the baseline or the baseline has expired.

To drop a baseline using command-line interface, use the `DROP_BASELINE` procedure as shown in the following example:

```
BEGIN
  DBMS_WORKLOAD_REPOSITORY.DROP_BASELINE (baseline_name => 'peak baseline',
                                          cascade       => FALSE, 
                                          dbid          => 3310949047);
END;
/
```

In the example, the baseline `peak baseline` is dropped from the database instance with the database identifier of `3310949047` and the associated snapshots are preserved.

> Tip:
> 
> To determine which baseline to drop, use the `DBA_HIST_BASELINE` view to review the existing baselines.

> Tip:
> 
> To drop the associated snapshots along with the baseline, set the `cascade` parameter to `TRUE`.

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093) for information about the `DBMS_WORKLOAD_REPOSITORY` package

### Renaming a Baseline

To rename a baseline using command-line interface, use the `RENAME_BASELINE` procedure. The following example shows a `RENAME_BASELINE` procedure call.

```
BEGIN
    DBMS_WORKLOAD_REPOSITORY.RENAME_BASELINE (old_baseline_name => 'peak baseline', 
                                              new_baseline_name => 'peak mondays', 
                                              dbid              => 3310949047);
END;
/
```

In this example, the name of the baseline on the database instance with the database identifier of `3310949047` is renamed from `peak baseline` to `peak mondays`.

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093) for information about the `DBMS_WORKLOAD_REPOSITORY` package

### Displaying Baseline Metrics

When used with adaptive thresholds, a baseline contains AWR data that the database can use to compute metric threshold values.

To display the summary statistics for metric values in a baseline period using the command-line interface, use the `SELECT_BASELINE_METRICS` function:

```
DBMS_WORKLOAD_REPOSITORY.SELECT_BASELINE_METRICS (baseline_name IN VARCHAR2,
                                                  dbid          IN NUMBER DEFAULT NULL,
                                                  instance_num  IN NUMBER DEFAULT NULL)
   RETURN awr_baseline_metric_type_table PIPELINED;
```

> See Also:
> 
> -   "[Adaptive Thresholds](gathering-database-statistics.md)" for information about baseline metric thresholds
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093) for information about the `DBMS_WORKLOAD_REPOSITORY` package

### Resizing the Default Moving Window Baseline

By default, Oracle Database automatically maintains a system-defined moving window baseline. The default window size for the system-defined moving window baseline is the current AWR retention period, which by default is 8 days. In certain circumstances, you may want to modify the window size of the default moving window baseline, such as increasing its size to more accurately compute threshold values for adaptive thresholds.

To modify the window size of the default moving window baseline using the command-line interface, use the `MODIFY_BASELINE_WINDOW_SIZE` procedure as shown in the following example:

```
BEGIN
    DBMS_WORKLOAD_REPOSITORY.MODIFY_BASELINE_WINDOW_SIZE (window_size => 30, 
                                                          dbid        => 3310949047);
END;
/
```

In this example, the default moving window is resized to 30 days on the database instance with the database identifier of `3310949047`.

> Note:
> 
> The window size must be set to a value that is equal to or less than the value of the AWR retention setting. To set a window size that is greater than the current AWR retention period, you must first increase the value of the `retention` parameter as described in "[Modifying Snapshot Settings](gathering-database-statistics.md)".

> See Also:
> 
> -   "[Moving Window Baselines](gathering-database-statistics.md)" for information about moving window baselines
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093) for information about the `DBMS_WORKLOAD_REPOSITORY` package

## Managing Baseline Templates

Baseline templates enable you to automatically create baselines to capture specified time periods in the future. This section describes how to manage baseline templates and contains the following topics:

-   [User Interfaces for Managing Baseline Templates](gathering-database-statistics.md)
    
-   [Creating a Single Baseline Template](gathering-database-statistics.md)
    
-   [Creating a Repeating Baseline Template](gathering-database-statistics.md)
    
-   [Dropping a Baseline Template](gathering-database-statistics.md)
    

> See Also:
> 
> "[Baseline Templates](gathering-database-statistics.md)" for information about baseline templates

### User Interfaces for Managing Baseline Templates

The primary interface for managing baseline templates is Oracle Enterprise Manager Cloud Control (Cloud Control). Whenever possible, manage baseline templates using Cloud Control.

If Cloud Control is unavailable, then manage baseline templates using the `DBMS_WORKLOAD_REPOSITORY` package in the command-line interface. The DBA role is required to invoke the `DBMS_WORKLOAD_REPOSITORY` procedures.

> See Also:
> 
> [Oracle Database 2 Day + Performance Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT230) for more information about managing baseline templates using Cloud Control

### Creating a Single Baseline Template

You can use a single baseline template to create a baseline during a single, fixed time interval in the future. For example, you can create a single baseline template to generate a baseline that is captured on April 2, 2012 from 5:00 p.m. to 8:00 p.m.

To create a single baseline template using command-line interface, use the `CREATE_BASELINE_TEMPLATE` procedure as shown in the following example:

```
BEGIN
    DBMS_WORKLOAD_REPOSITORY.CREATE_BASELINE_TEMPLATE (start_time    => '2012-04-02 17:00:00 PST', 
                                                       end_time      => '2012-04-02 20:00:00 PST', 
                                                       baseline_name => 'baseline_120402', 
                                                       template_name => 'template_120402', 
                                                       expiration    => 30, 
                                                       dbid          => 3310949047);
END;
/
```

In this example, a baseline template named `template_120402` is created that will generate a baseline named `baseline_120402` for the time period from 5:00 p.m. to 8:00 p.m. on April 2, 2012 on the database with a database ID of `3310949047`. The baseline will expire after 30 days.

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093) for information about the `DBMS_WORKLOAD_REPOSITORY` package

### Creating a Repeating Baseline Template

You can use a repeating baseline template to automatically create baselines that repeat during a particular time interval over a specific period in the future. For example, you can create a repeating baseline template to generate a baseline that repeats every Monday from 5:00 p.m. to 8:00 p.m. for the year 2012.

To create a repeating baseline template using command-line, use the `CREATE_BASELINE_TEMPLATE` procedure as shown in the following example:

```
BEGIN
    DBMS_WORKLOAD_REPOSITORY.CREATE_BASELINE_TEMPLATE (day_of_week => 'monday', 
                                                       hour_in_day => 17,
                                                       duration => 3, expiration => 30,
                                                       start_time => '2012-04-02 17:00:00 PST', 
                                                       end_time => '2012-12-31 20:00:00 PST', 
                                                       baseline_name_prefix => 'baseline_2012_mondays_', 
                                                       template_name => 'template_2012_mondays',
                                                       dbid => 3310949047);
END;
/
```

In this example, a baseline template named `template_2012_mondays` is created that will generate a baseline on every Monday from 5:00 p.m. to 8:00 p.m. beginning on April 2, 2012 at 5:00 p.m. and ending on December 31, 2012 at 8:00 p.m. on the database with a database ID of `3310949047`. Each of the baselines will be created with a baseline name with the prefix `baseline_2012_mondays_` and will expire after 30 days.

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093) for information about the `DBMS_WORKLOAD_REPOSITORY` package

### Dropping a Baseline Template

Periodically, you may want to remove baselines templates that are no longer used to conserve disk space.

To drop a baseline template using command-line, use the `DROP_BASELINE_TEMPLATE` procedure as shown in the following example:

```
BEGIN
  DBMS_WORKLOAD_REPOSITORY.DROP_BASELINE_TEMPLATE (template_name => 'template_2012_mondays',
                                                   dbid          => 3310949047);
END;
/
```

In this example, the baseline template named `template_2012_mondays` is dropped from the database instance with the database identifier of `3310949047`.

> Tip:
> 
> To determine which baseline template to drop, use the `DBA_HIST_BASELINE_TEMPLATE` view to review the existing baseline templates.

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093) for information about the `DBMS_WORKLOAD_REPOSITORY` package

## Transporting Automatic Workload Repository Data to Another System

Oracle Database enables you to transport AWR data between systems. This is useful in cases where you want to use a separate system to perform analysis of AWR data, so as to reduce the overhead caused by performance analysis on a production system.

To transport AWR data from one system to another, first export the AWR data from the database on the source system, and then import it into the database on the target system.

This section contains the following topics:

-   "[Exporting AWR Data](gathering-database-statistics.md)"
    
-   "[Importing AWR Data](gathering-database-statistics.md)"
    

### Exporting AWR Data

The `awrextr.sql` script exports AWR data for a range of snapshots from the database into a Data Pump export file. After it is created, you can transport this dump file to another database where you can import the exported AWR data. To run the `awrextr.sql` script, you must be connected to the database as the `SYS` user.

To export AWR data:

1.  At the SQL prompt, enter:
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrextr.sql
    ```
    
    A list of the databases in the AWR schema is displayed.
    
2.  Specify the database from which AWR data needs to be exported:
    
    ```
    Enter value for db_id: 1377863381
    ```
    
    In this example, the database with the database identifier of `1377863381` is specified.
    
3.  Specify the number of days for which you want to view all the snapshot IDs:
    
    ```
    Enter value for num_days: 2
    ```
    
    In this example, all the snapshots captured in the last 2 days are displayed.
    
4.  Define the range of snapshots for which AWR data needs to be exported by specifying the beginning and the ending snapshot IDs:
    
    ```
    Enter value for begin_snap: 30
    Enter value for end_snap: 40
    ```
    
    In this example, the snapshot ID of 30 is specified as the beginning snapshot, and the snapshot ID of 40 is specified as the ending snapshot.
    
    A list of directory objects is displayed.
    
5.  Specify the directory object pointing to the directory where the export dump file needs to be stored:
    
    ```
    Enter value for directory_name: DATA_PUMP_DIR
    ```
    
    In this example, the directory object `DATA_PUMP_DIR` is specified that points to the directory `ORACLE_HOME/rdbms/log`, where `ORACLE_HOME` is `/u01/app/oracle/product/database_release_number/dbhome_1`.
    
6.  Specify a name for the export dump file without the file extension. By default, the file extension of `.dmp` is used.
    
    ```
    Enter value for file_name: awrdata_30_40
    ```
    
    In this example, an export dump file named `awrdata_30_40.dmp` is created in the directory specified in the directory object `DATA_PUMP_DIR`:
    
    ```
    Dump file set for SYS.SYS_EXPORT_TABLE_01 is:
    /u01/app/oracle/product/database_release_number/dbhome_1/rdbms/log/awrdata_30_40.dmp
    Job "SYS"."SYS_EXPORT_TABLE_01" successfully completed at 08:58:20
    ```
    
    Depending on the amount of AWR data that must be exported, the AWR export operation may take a while to complete. After the dump file is created, you can use Data Pump to transport the file to another system.
    

> See Also:
> 
> [Oracle Database Utilities](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=SUTIL100) for information about using Data Pump

### Importing AWR Data

After the export dump file is transported to the target system, import the exported AWR data using the `awrload.sql` script. The `awrload.sql` script creates a staging schema where the snapshot data is transferred from the Data Pump file into the database. The data is then transferred from the staging schema into the appropriate AWR tables. To run the `awrload.sql` script, you must be connected to the database as the `SYS` user.

To import AWR data:

1.  At the SQL prompt, enter:
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrload.sql
    ```
    
    A list of directory objects is displayed.
    
2.  Specify the directory object pointing to the directory where the export dump file is located:
    
    ```
    Enter value for directory_name: DATA_PUMP_DIR
    ```
    
    In this example, the directory object `DATA_PUMP_DIR` is specified that points to the directory where the export dump file is located.
    
3.  Specify the name of the export dump file without the file extension. By default, the file extension of `.dmp` is used.
    
    ```
    Enter value for file_name: awrdata_30_40
    ```
    
    In this example, the export dump file named `awrdata_30_40.dmp` is selected.
    
4.  Specify the name of the staging schema where the AWR data needs to be imported:
    
    ```
    Enter value for schema_name: AWR_STAGE
    ```
    
    In this example, a staging schema named `AWR_STAGE` is created.
    
5.  Specify the default tablespace for the staging schema:
    
    ```
    Enter value for default_tablespace: SYSAUX
    ```
    
    In this example, the `SYSAUX` tablespace is specified.
    
6.  Specify the temporary tablespace for the staging schema:
    
    ```
    Enter value for temporary_tablespace: TEMP
    ```
    
    In this example, the `TEMP` tablespace is specified.
    
7.  First the AWR data is imported into the `AWR_STAGE` schema and then it is transferred to the AWR tables in the `SYS` schema:
    
    ```
    Processing object type TABLE_EXPORT/TABLE/CONSTRAINT/CONSTRAINT
    Completed 113 CONSTRAINT objects in 11 seconds
    Processing object type TABLE_EXPORT/TABLE/CONSTRAINT/REF_CONSTRAINT
    Completed 1 REF_CONSTRAINT objects in 1 seconds
    Job "SYS"."SYS_IMPORT_FULL_03" successfully completed at 09:29:30
    ... Dropping AWR_STAGE user
    End of AWR Load
    ```
    
    Depending on the amount of AWR data that must be imported, the AWR import operation may take a while to complete. After AWR data is imported, the staging schema will be dropped automatically.
    

## Using Automatic Workload Repository Views

Typically, you would view AWR data using Oracle Enterprise Manager Cloud Control (Cloud Control) or AWR reports. However, you can also view historical data stored in the AWR using the following `DBA_HIST` views.

> Note:
> 
> In a multitenant environment, these `DBA_HIST` views can also be interchanged with the `AWR_ROOT` views and `AWR_PDB` views at the CDB level and the PDB level respectively. For example, you can use the `AWR_PDB_ACTIVE_SESS_HISTORY` view for retrieving the AWR data about the active session history at the PDB level, which is equivalent to the `DBA_HIST_ACTIVE_SESS_HISTORY` view in an independent database in a non-multitenant environment. The `AWR_PDB` views will not show any AWR data, if the PDB level snapshots have not been collected.

Table 6-1 DBA\_HIST Views

| DBA\_HIST View                   | Description                                                                                                                          |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `DBA_HIST_ACTIVE_SESS_HISTORY`   | Displays the history of the contents of the in-memory active session history for recent system activity.                             |
| `DBA_HIST_BASELINE`              | Displays information about the baselines captured on the system, such as the time range of each baseline and the baseline type.      |
| `DBA_HIST_BASELINE_DETAILS`      | Displays details about a specific baseline.                                                                                          |
| `DBA_HIST_BASELINE_TEMPLATE`     | Displays information about the baseline templates used by the system to generate baselines.                                          |
| `DBA_HIST_CON_SYS_TIME_MODEL`    | Displays historical system time model statistics, including OLAP timed statistics.                                                   |
| `DBA_HIST_CON_SYSMETRIC_HIST`    | Displays the historical information about the system metric values.                                                                  |
| `DBA_HIST_CON_SYSMETRIC_SUMM`    | Displays history of the statistical summary of all the metric values in the system metrics for the long duration (60 seconds) group. |
| `DBA_HIST_CON_SYSSTAT`           | Displays historical system statistics, including OLAP kernel statistics.                                                             |
| `DBA_HIST_CON_SYSTEM_EVENT`      | Displays historical information about the total waits for an event.                                                                  |
| `DBA_HIST_DATABASE_INSTANCE`     | Displays information about the database environment.                                                                                 |
| `DBA_HIST_DB_CACHE_ADVICE`       | Displays historical predictions of the number of physical reads for the cache size corresponding to each row.                        |
| `DBA_HIST_DISPATCHER`            | Displays historical information for each dispatcher process at the time of the snapshot.                                             |
| `DBA_HIST_DYN_REMASTER_STATS`    | Displays statistical information about the dynamic remastering process.                                                              |
| `DBA_HIST_IOSTAT_DETAIL`         | Displays historical I/O statistics aggregated by file type and function.                                                             |
| `DBA_HIST_RSRC_PDB_METRIC`       | Displays historical information about the Resource Manager metrics for pluggable databases (PDBs) for the past one hour.             |
| `DBA_HIST_RSRC_METRIC`           | Displays historical information about the Resource Manager metrics for consumer groups for the past one hour.                        |
| `DBA_HIST_SHARED_SERVER_SUMMARY` | Displays historical information for shared servers, such as shared server activity, common queues and dispatcher queues.             |
| `DBA_HIST_SNAPSHOT`              | Displays information on snapshots in the system.                                                                                     |
| `DBA_HIST_SQL_PLAN`              | Displays the SQL execution plans.                                                                                                    |
| `DBA_HIST_WR_CONTROL`            | Displays the settings for controlling AWR.                                                                                           |
| `DBA_HIST_WR_SETTINGS`           | Displays the settings and metadata of the AWR.                                                                                       |
| `DBA_HIST_PROCESS_WAITTIME`      | Displays CPU and wait time for a process type.                                                                                       |

> See Also:
> 
> [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN) for more information about the `DBA_HIST` views
