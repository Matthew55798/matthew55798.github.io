### Generating an AWR Report for a SQL Statement on a Specific Database

The `awrsqrpi.sql` SQL script generates an HTML or text report that displays statistics of a particular SQL statement from a range of snapshot IDs using a specific database instance.This script enables you to specify a database identifier and instance for which the AWR report will be generated. Run this report to inspect or debug the performance of a SQL statement on a specific database and instance.

To generate an AWR report for a SQL statement on a specific database instance using the command-line interface:

1.  At the SQL prompt, enter:
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrsqrpi.sql
    ```
    
2.  Specify whether you want an HTML or a text report:
    
    ```
    Enter value for report_type: html
    ```
    
    In this example, an HTML report is chosen.
    
    A list of available database identifiers and instance numbers are displayed:
    
    ```
    Instances in this Workload Repository schema
    ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
       DB Id    Inst Num DB Name      Instance     Host
    ----------- -------- ------------ ------------ ------------
     3309173529        1 MAIN         main         examp1690
     3309173529        1 TINT251      tint251      samp251
    ```
    
3.  Enter the values for the database identifier (`dbid)` and instance number (`inst_num)`:
    
    ```
    Enter value for dbid: 3309173529
    Using 3309173529 for database Id
    Enter value for inst_num: 1
    Using 1 for instance number
    ```
    
4.  Specify the number of days for which you want to list snapshot IDs.
    
    ```
    Enter value for num_days: 1
    ```
    
    A list of existing snapshots for the specified time range is displayed. In this example, snapshots captured in the previous day are displayed.
    
5.  Specify a beginning and ending snapshot ID for the workload repository report:
    
    ```
    Enter value for begin_snap: 146
    Enter value for end_snap: 147
    ```
    
    In this example, the snapshot with a snapshot ID of 146 is selected as the beginning snapshot, and the snapshot with a snapshot ID of 147 is selected as the ending snapshot.
    
6.  Specify the SQL ID of a particular SQL statement to display statistics:
    
    ```
    Enter value for sql_id: 2b064ybzkwf1y
    ```
    
    In this example, the SQL statement with a SQL ID of `2b064ybzkwf1y` is selected.
    
7.  Enter a report name, or accept the default report name:
    
    ```
    Enter value for report_name: 
    Using the report name awrrpt_1_146_147.html
    ```
    
    In this example, the default name is accepted and an AWR report named `awrrpt_1_146_147` is generated on the database instance with a database ID value of `3309173529`.
    

# Generating Performance Hub Active Report

Performance Hub feature of EM Express provides an active report with a consolidated view of all performance data for a specified time period. The report is fully interactive; its contents are saved in a HTML file, which you can access offline using a web browser.

> See Also:
> 
> [Oracle Database 2 Day DBA](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMQS12446) for more information about Performance Hub feature of EM Express

This section describes how to generate Performance Hub active report and contains the following topics:

-   [Overview of Performance Hub Active Report](gathering-database-statistics.md)
    
-   [Command-Line User Interface for Generating a Performance Hub Active Report](gathering-database-statistics.md)
    
-   [Generating a Performance Hub Active Report Using a SQL Script](gathering-database-statistics.md)
    

## Overview of Performance Hub Active Report

Performance Hub active report enables you to view all performance data available for a time period that you specify. Different tabs are available in the Performance Hub, depending on whether real-time or historical data is selected for the time period. When real-time data is selected, more granular data is presented, because real-time data for the last hour is displayed. When historical data is selected, more detailed data is presented, but the data points are averaged out to the Automatic Workload Repository (AWR) interval for the selected time period.

This section describes Performance Hub active report and contains the following topics:

-   [About Performance Hub Active Report Tabs](gathering-database-statistics.md)
    
-   [About Performance Hub Active Report Types](gathering-database-statistics.md)
    

### About Performance Hub Active Report Tabs

Performance Hub active report contains interactive tabs that enable you to view and navigate through performance data categorized into various performance areas.

The tabs contained in a Performance Hub active report include the following:

-   Summary
    
    The Summary tab provides an overview of system performance, including resource consumption, average active sessions, and load profile information. This tab is available for real-time data as well as historical data.
    
-   Activity
    
    The Activity tab displays ASH analytics. This tab is available for real-time data as well as historical data.
    
-   Workload
    
    The Workload tab displays metric information about the workload profile, such as call rates, logon rate, and top SQL. This tab is available for real-time data as well as historical data.
    
-   RAC
    
    The RAC tab displays metrics specific to Oracle RAC, such as the number of global cache blocks received and the average block latency. This tab is only available in Oracle RAC environments. This tab is available for real-time data as well as historical data.
    
-   Monitored SQL
    
    The Monitored SQL tab displays information about monitored SQL statements. This tab is available for real-time data as well as historical data.
    
-   ADDM
    
    The ADDM tab displays information for ADDM analysis tasks and Real-Time ADDM analysis reports. This tab is available for real-time data as well as historical data.
    
-   Current ADDM Findings
    
    The Current ADDM Findings tab displays a real-time analysis of system performance for the past 5 minutes. This tab is only available if the specified time period for the Performance Hub active report is within the past hour. This tab is available only for real-time data.
    
-   Database time
    
    The Database Time tab displays wait events by category for various metrics. This tab is available only for historical data.
    
-   Resources
    
    The Resources tab displays operating system and I/O usage statistics. This tab is available only for historical data.
    
-   System Statistics
    
    The System Statistics tab displays database and system statistics. This tab is available only for historical data.
    

### About Performance Hub Active Report Types

You can choose the level of details displayed within each tab of the Performance Hub active report by selecting the report type.

The available report types for the Performance Hub active report include the following:

-   Basic
    
    Only the basic information for all the tabs is saved to the report.
    
-   Typical
    
    In addition to the information saved in the basic report type, the SQL Monitor information for the top SQL statements contained in the Monitored SQL tab and the ADDM reports are saved to the report.
    
-   All
    
    In addition to the information saved in the typical report type, the SQL Monitor information for all SQL statements contained in the Monitored SQL tab and all detailed reports for all tabs are saved to the report.
    

## Command-Line User Interface for Generating a Performance Hub Active Report

You can generate a Performance Hub active report using the command-line interface in one of two ways:

-   Using a SQL script, as described in "[Generating a Performance Hub Active Report Using a SQL Script](gathering-database-statistics.md)".
    
-   Using the `DBMS_PERF` package, as described in [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS75006).
    

## Generating a Performance Hub Active Report Using a SQL Script

This section describes how to generate Performance Hub active report by running the `perfhubrpt.sql` SQL script in the command-line interface. The DBA role is required to run this script.

To generate a Performance Hub active report:

1.  At the SQL prompt, enter:
    
    ```
    @$ORACLE_HOME/rdbms/admin/perfhubrpt.sql
    ```
    
2.  Specify the desired report type:
    
    ```
    Please enter report type: typical
    ```
    
    For information about the available report types, see "[About Performance Hub Active Report Types](gathering-database-statistics.md)".
    
3.  Enter the value for the database identifier of the database you want to use:
    
    ```
    Please enter database ID: 3309173529
    ```
    
    To use the local database, enter a null value (the default value). If you specify a database identifier for a database other than the local database, then the Performance Hub active report is generated from imported AWR data.
    
4.  Enter the value for the instance number of the database instance you want to use:
    
    ```
    Please enter instance number: all instances
    ```
    
    To specify all instances, enter `all instances` (the default value).
    
5.  Enter the desired time period by specifying an end time and a start time in the format of `dd:mm:yyyy hh:mi:ss`:
    
    ```
    Please enter end time in format of dd:mm:yyyy hh24:mi:ss: 03:04:2014 17:00:00
    Please enter start time in format of dd:mm:yyyy hh24:mi:ss: 03:04:2014 16:00:00
    ```
    
6.  Enter a report name, or accept the default report name:
    
    ```
    Enter value for report_name: my_perfhub_report.html
    ```
    
    In this example, a Performance Hub active report named `my_perfhub_report` is generated on all database instances with a database ID value of `3309173529` for the specified time period from 4:00 p.m. to 5:00 p.m on April 3, 2014.
