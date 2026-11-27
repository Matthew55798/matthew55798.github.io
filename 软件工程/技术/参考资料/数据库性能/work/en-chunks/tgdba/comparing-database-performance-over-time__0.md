This chapter describes how to compare database performance over time using Automatic Workload Repository (AWR) Compare Periods reports and contains the following topics:

-   [About Automatic Workload Repository Compare Periods Reports](comparing-database-performance-over-time.md)
    
-   [Generating Automatic Workload Repository Compare Periods Reports](comparing-database-performance-over-time.md)
    
-   [Interpreting Automatic Workload Repository Compare Periods Reports](comparing-database-performance-over-time.md)
    

# About Automatic Workload Repository Compare Periods Reports

Performance degradation of the database occurs when your database was performing optimally in the past, but has over time gradually degraded to a point where it becomes noticeable to the users. AWR Compare Periods report enables you to compare database performance over time.

An AWR report shows AWR data during a period in time between two snapshots (or two points in time). An AWR Compare Periods report, on the other hand, shows the difference between two periods in time (or two AWR reports, which equates to four snapshots). Using AWR Compare Periods reports helps you to identify detailed performance attributes and configuration settings that differ between two time periods.

For example, assume that a batch workload runs daily during a maintenance window between 10:00 p.m. and midnight is showing poor performance and is now completing at 2 a.m instead. You can generate an AWR Compare Periods report for the time period from 10:00 p.m. to midnight on a day when performance was good, and another report for the time period from 10:00 a.m. to 2 a.m. on a day when performance was poor. You can then compare these reports to identify configuration settings, workload profile, and statistics that differ between these two time periods. Based on those differences, you can more easily diagnose the cause of the performance degradation.

The two time periods selected in an AWR Compare Periods report can be of different durations because the report normalizes the statistics by the amount of time spent on the database for each time period, and presents statistical data ordered by the largest difference between the time periods.

> Note:
> 
> Data visibility and privilege requirements may differ when using AWR features with pluggable databases (PDBs). For information about how manageability features, including AWR features, work in a multitenant container database (CDB), see [Oracle Multitenant Administrator’s Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=MULTI-GUID-DF42C0D3-8968-4810-9327-9D176337D356).

> See Also:
> 
> -   "[Automatic Workload Repository](gathering-database-statistics.md)" for information about the AWR
>     
> -   "[Generating Automatic Workload Repository Reports](gathering-database-statistics.md)" for information about AWR reports

# Generating Automatic Workload Repository Compare Periods Reports

If the performance of your database degrades over time, AWR Compare Periods reports enable you to compare two periods in time to identify key differences that can help you diagnose the cause of the performance degradation.

AWR Compare Periods reports are divided into multiple sections. The HTML report includes links that can be used to navigate quickly between sections. The content of the report contains the workload profile of the system for the selected range of snapshots.

-   [User Interfaces for Generating AWR Compare Periods Reports](comparing-database-performance-over-time.md)
    
-   [Generating an AWR Compare Periods Report Using the Command-Line Interface](comparing-database-performance-over-time.md)
    

## User Interfaces for Generating AWR Compare Periods Reports

The primary interface for generating AWR Compare Periods reports is Oracle Enterprise Manager Cloud Control (Cloud Control). Whenever possible, generate AWR Compare Periods reports using Cloud Control.

If Cloud Control is unavailable, then generate AWR Compare Periods reports by running SQL scripts. The DBA role is required to run these scripts.

> See Also:
> 
> [Oracle Database 2 Day + Performance Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT091) for information about generating AWR Compare Periods reports using Cloud Control

## Generating an AWR Compare Periods Report Using the Command-Line Interface

This topic describes how to generate AWR Compare Periods reports by running SQL scripts in the command-line interface.

-   [Generating an AWR Compare Periods Report for the Local Database](comparing-database-performance-over-time.md)
    
-   [Generating an AWR Compare Periods Report for a Specific Database](comparing-database-performance-over-time.md)
    
-   [Generating an Oracle RAC AWR Compare Periods Report for the Local Database](comparing-database-performance-over-time.md)
    
-   [Generating an Oracle RAC AWR Compare Periods Report for a Specific Database](comparing-database-performance-over-time.md)
    

### Generating an AWR Compare Periods Report for the Local Database

The `awrddrpt.sql` SQL script generates an HTML or text report that compares detailed performance attributes and configuration settings between two selected time periods on the local database instance.

To generate an AWR Compare Periods report on the local database instance using the command-line interface:

1.  At the SQL prompt, enter:
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrddrpt.sql
    ```
    
2.  Specify whether you want an HTML or a text report:
    
    ```
    Enter value for report_type: html
    ```
    
    In this example, an HTML report is chosen.
    
3.  Specify the number of days for which you want to list snapshot IDs in the first time period.
    
    ```
    Enter value for num_days: 2
    ```
    
    A list of existing snapshots for the specified time range is displayed. In this example, snapshots captured in the last 2 days are displayed.
    
4.  Specify a beginning and ending snapshot ID for the first time period:
    
    ```
    Enter value for begin_snap: 102
    Enter value for end_snap: 103
    ```
    
    In this example, the snapshot with a snapshot ID of 102 is selected as the beginning snapshot, and the snapshot with a snapshot ID of 103 is selected as the ending snapshot for the first time period.
    
5.  Specify the number of days for which you want to list snapshot IDs in the second time period.
    
    ```
    Enter value for num_days2: 1
    ```
    
    A list of existing snapshots for the specified time range is displayed. In this example, snapshots captured in the previous day are displayed.
    
6.  Specify a beginning and ending snapshot ID for the second time period:
    
    ```
    Enter value for begin_snap2: 126
    Enter value for end_snap2: 127
    ```
    
    In this example, the snapshot with a snapshot ID of 126 is selected as the beginning snapshot, and the snapshot with a snapshot ID of 127 is selected as the ending snapshot for the second time period.
    
7.  Enter a report name, or accept the default report name:
    
    ```
    Enter value for report_name: 
    Using the report name awrdiff_1_102_1_126.txt
    ```
    
    In this example, the default name is accepted and an AWR report named `awrdiff_1_102_126` is generated.
    

### Generating an AWR Compare Periods Report for a Specific Database

The `awrddrpi.sql` SQL script generates an HTML or text report that compares detailed performance attributes and configuration settings between two selected time periods on a specific database and instance. This script enables you to specify a database identifier and instance for which AWR Compare Periods report will be generated.

To generate an AWR Compare Periods report on a specific database instance using the command-line interface:

1.  At the SQL prompt, enter:
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrddrpi.sql
    ```
    
2.  Specify whether you want an HTML or a text report:
    
    ```
    Enter value for report_type: text
    ```
    
    In this example, a text report is chosen.
    
3.  A list of available database identifiers and instance numbers are displayed:
    
    ```
    Instances in this Workload Repository schema
    ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
       DB Id    Inst Num DB Name      Instance     Host
    ----------- -------- ------------ ------------ ------------
     3309173529        1 MAIN         main         examp1690
     3309173529        1 TINT251      tint251      samp251
    ```
    
    Enter the values for the database identifier (`dbid)` and instance number (`inst_num)` for the first time period:
    
    ```
    Enter value for dbid: 3309173529
    Using 3309173529 for Database Id for the first pair of snapshots
    Enter value for inst_num: 1
    Using 1 for Instance Number for the first pair of snapshots
    ```
    
4.  Specify the number of days for which you want to list snapshot IDs in the first time period.
    
    ```
    Enter value for num_days: 2
    ```
    
    A list of existing snapshots for the specified time range is displayed. In this example, snapshots captured in the last 2 days are displayed.
    
5.  Specify a beginning and ending snapshot ID for the first time period:
    
    ```
    Enter value for begin_snap: 102
    Enter value for end_snap: 103
    ```
    
    In this example, the snapshot with a snapshot ID of 102 is selected as the beginning snapshot, and the snapshot with a snapshot ID of 103 is selected as the ending snapshot for the first time period.
    
6.  Enter the values for the database identifier (`dbid)` and instance number (`inst_num)` for the second time period:
    
    ```
    Enter value for dbid2: 3309173529
    Using 3309173529 for Database Id for the second pair of snapshots
    Enter value for inst_num2: 1
    Using 1 for Instance Number for the second pair of snapshots
    ```
    
7.  Specify the number of days for which you want to list snapshot IDs in the second time period.
    
    ```
    Enter value for num_days2: 1
    ```
    
    A list of existing snapshots for the specified time range is displayed. In this example, snapshots captured in the previous day are displayed.
    
8.  Specify a beginning and ending snapshot ID for the second time period:
    
    ```
    Enter value for begin_snap2: 126
    Enter value for end_snap2: 127
    ```
    
    In this example, the snapshot with a snapshot ID of 126 is selected as the beginning snapshot, and the snapshot with a snapshot ID of 127 is selected as the ending snapshot for the second time period.
    
9.  Enter a report name, or accept the default report name:
    
    ```
    Enter value for report_name: 
    Using the report name awrdiff_1_102_1_126.txt
    ```
    
    In this example, the default name is accepted and an AWR report named `awrdiff_1_102_126` is generated on the database instance with a database ID value of `3309173529`.
    

### Generating an Oracle RAC AWR Compare Periods Report for the Local Database

The `awrgdrpt.sql` SQL script generates an HTML or text report that compares detailed performance attributes and configuration settings between two selected time periods using the current database identifier and all available database instances in an Oracle Real Application Clusters (Oracle RAC) environment.

> Note:
> 
> In an Oracle RAC environment, generate an HTML report (instead of a text report) because it is much easier to read.

To generate an AWR Compare Periods report for Oracle RAC on the local database instance using the command-line interface:

1.  At the SQL prompt, enter:
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrgdrpt.sql
    ```
    
2.  Specify whether you want an HTML or a text report:
    
    ```
    Enter value for report_type: html
    ```
    
    In this example, an HTML report is chosen.
    
3.  Specify the number of days for which you want to list snapshot IDs in the first time period.
    
    ```
    Enter value for num_days: 2
    ```
    
    A list of existing snapshots for the specified time range is displayed. In this example, snapshots captured in the last 2 days are displayed.
    
4.  Specify a beginning and ending snapshot ID for the first time period:
    
    ```
    Enter value for begin_snap: 102
    Enter value for end_snap: 103
    ```
    
    In this example, the snapshot with a snapshot ID of 102 is selected as the beginning snapshot, and the snapshot with a snapshot ID of 103 is selected as the ending snapshot for the first time period.
    
5.  Specify the number of days for which you want to list snapshot IDs in the second time period.
    
    ```
    Enter value for num_days2: 1
    ```
    
    A list of existing snapshots for the specified time range is displayed. In this example, snapshots captured in the previous day are displayed.
    
6.  Specify a beginning and ending snapshot ID for the second time period:
    
    ```
    Enter value for begin_snap2: 126
    Enter value for end_snap2: 127
    ```
    
    In this example, the snapshot with a snapshot ID of 126 is selected as the beginning snapshot, and the snapshot with a snapshot ID of 127 is selected as the ending snapshot for the second time period.
    
7.  Enter a report name, or accept the default report name:
    
    ```
    Enter value for report_name: 
    Using the report name awrracdiff_1st_1_2nd_1.html
    ```
    
    In this example, the default name is accepted and an AWR report named `awrrac_1st_1_2nd_1.html` is generated.
    

### Generating an Oracle RAC AWR Compare Periods Report for a Specific Database

The `awrgdrpi.sql` SQL script generates an HTML or text report that compares detailed performance attributes and configuration settings between two selected time periods using specific databases and instances in an Oracle RAC environment. This script enables you to specify database identifiers and a comma-delimited list of database instances for which AWR Compare Periods report will be generated.

> Note:
> 
> In an Oracle RAC environment, you should always generate an HTML report (instead of a text report) because they are much easier to read.

To generate an AWR Compare Periods report for Oracle RAC on a specific database using the command-line interface:

1.  At the SQL prompt, enter:
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrgdrpi.sql
    ```
    
2.  Specify whether you want an HTML or a text report:
    
    ```
    Enter value for report_type: html
    ```
    
    In this example, an HTML report is chosen.
    
3.  A list of available database identifiers and instance numbers are displayed:
    
    ```
    Instances in this Workload Repository schema
    ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
       DB Id    Inst Num DB Name      Instance     Host
    ----------- -------- ------------ ------------ ------------
     3309173529        1 MAIN         main         examp1690
     3309173529        1 TINT251      tint251      samp251
     3309173529        2 TINT251      tint252      samp252
     3309173529        3 TINT251      tint253      samp253
     3309173529        4 TINT251      tint254      samp254
    ```
    
    Enter the values for the database identifier (`dbid)` and instance number (`instance_numbers_or_all)` for the first time period:
    
    ```
    Enter value for dbid: 3309173529
    Using 3309173529 for Database Id for the first pair of snapshots
    Enter value for inst_num: 1,2
    Using instances 1 for the first pair of snapshots
    ```
    
4.  Specify the number of days for which you want to list snapshot IDs in the first time period.
    
    ```
    Enter value for num_days: 2
    ```
    
    A list of existing snapshots for the specified time range is displayed. In this example, snapshots captured in the last 2 days are displayed.
    
5.  Specify a beginning and ending snapshot ID for the first time period:
    
    ```
    Enter value for begin_snap: 102
    Enter value for end_snap: 103
    ```
    
    In this example, the snapshot with a snapshot ID of 102 is selected as the beginning snapshot, and the snapshot with a snapshot ID of 103 is selected as the ending snapshot for the first time period.
    
6.  A list of available database identifiers and instance numbers are displayed:
    
    ```
    Instances in this Workload Repository schema
    ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
       DB Id    Inst Num DB Name      Instance     Host
    ----------- -------- ------------ ------------ ------------
     3309173529        1 MAIN         main         examp1690
     3309173529        1 TINT251      tint251      samp251
     3309173529        2 TINT251      tint252      samp252
     3309173529        3 TINT251      tint253      samp253
     3309173529        4 TINT251      tint254      samp254
    INSTNUM1
    -----------------------------------------------------
    1,2
    ```
    
    Enter the values for the database identifier (`dbid2)` and instance numbers (`instance_numbers_or_all2`) for the second time period:
    
    ```
    Enter value for dbid2: 3309173529
    Using 3309173529 for Database Id for the second pair of snapshots
    Enter value for instance_numbers_or_all2: 3,4
    ```
    
7.  Specify the number of days for which you want to list snapshot IDs in the second time period.
    
    ```
    Enter value for num_days2: 1
    ```
    
    A list of existing snapshots for the specified time range is displayed. In this example, snapshots captured in the previous day are displayed.
    
8.  Specify a beginning and ending snapshot ID for the second time period:
    
    ```
    Enter value for begin_snap2: 126
    Enter value for end_snap2: 127
    ```
    
    In this example, the snapshot with a snapshot ID of 126 is selected as the beginning snapshot, and the snapshot with a snapshot ID of 127 is selected as the ending snapshot for the second time period.
    
9.  Enter a report name, or accept the default report name:
    
    ```
    Enter value for report_name: 
    Using the report name awrracdiff_1st_1_2nd_1.html
    ```
    
    In this example, the default name is accepted and an AWR report named `awrrac_1st_1_2nd_1.html` is generated.
    

# Interpreting Automatic Workload Repository Compare Periods Reports

After generating an AWR Compare Periods report for the time periods you want to compare, review its contents to identify possible causes of performance degradation over time.

The content of the AWR Compare Periods report is divided into the following sections:

-   [Summary of the AWR Compare Periods Report](comparing-database-performance-over-time.md)
    
-   [Details of the AWR Compare Periods Report](comparing-database-performance-over-time.md)
    
-   [Supplemental Information in the AWR Compare Periods Report](comparing-database-performance-over-time.md)
    

## Summary of the AWR Compare Periods Report

The report summary is at the beginning of the AWR Compare Periods report, and summarizes information about the snapshot sets and workloads used in the report.

The report summary contains the following sections:

-   [Snapshot Sets](comparing-database-performance-over-time.md)
    
-   [Host Configuration Comparison](comparing-database-performance-over-time.md)
    
-   [System Configuration Comparison](comparing-database-performance-over-time.md)
    
-   [Load Profile](comparing-database-performance-over-time.md)
    
-   [Top 5 Timed Events](comparing-database-performance-over-time.md)
    

### Snapshot Sets

The Snapshot Sets section displays information about the snapshot sets used for this report, such as instance, host, and snapshot information.

### Host Configuration Comparison

The Host Configuration Comparison section compares the host configurations used in the two snapshot sets. For example, the report compares physical memory and number of CPUs. Any differences in the configurations are quantified as percentages differed in the %Diff column.
