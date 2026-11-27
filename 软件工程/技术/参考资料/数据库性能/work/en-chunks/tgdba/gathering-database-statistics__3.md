### Managing Snapshots for Active Data Guard Standby Databases

The AWR snapshots for ADG standby databases are called remote snapshots. Similar to local AWR snapshots, remote AWR snapshots can be generated automatically at scheduled time intervals or can be generated manually. The Push-on-Demand mechanism is used for generating remote snapshots, where the snapshots generation process is initiated by the destination, which then instructs the sources to start pushing the snapshot data to the destination over database links. The destination periodically initiates automatic snapshots based on the snapshot time interval configured for each of the sources.

> Note:
> 
> The destination is responsible for purging the expired remote snapshots based on the snapshot data or AWR data retention settings for individual sources. Purging of locally generated snapshots occurs as part of the regularly scheduled purging process. By default, Oracle Database automatically purges snapshots that have been stored in AWR for over 8 days. The partitioning of AWR table for remote snapshots is done in the same way as that of the local snapshots.

Creating, Modifying, and Deleting Remote Snapshots

The APIs for creating, modifying, and deleting remote snapshots are same as that for the local snapshots.

> Note:
> 
> For creating remote snapshots, you can also use the `DBMS_WORKLOAD_REPOSITORY.CREATE_REMOTE_SNAPSHOT` API. This API works similar to the local snapshot creation API `DBMS_WORKLOAD_REPOSITORY.CREATE_SNAPSHOT`, but it takes the additional parameter of RMF topology name.

> See Also:
> 
> -   "[Creating Snapshots](gathering-database-statistics.md)"
>     
> -   "[Modifying Snapshot Settings](gathering-database-statistics.md)"
>     
> -   "[Dropping Snapshots](gathering-database-statistics.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS-GUID-B58FD031-FF96-4569-B0C8-DECA33F364E6) for the syntax of the `DBMS_WORKLOAD_REPOSITORY.CREATE_REMOTE_SNAPSHOT` API.

Managing Baselines for Remote Snapshots

The APIs for managing baselines for remote snapshots are same as that for the local snapshots.

> See Also:
> 
> "[Managing Baselines](gathering-database-statistics.md)"

Exporting and Importing Remote Snapshots

> Note:
> 
> You cannot execute the AWR export and import scripts related to remote snapshots on an ADG standby database, that is, on a source database. Always execute these scripts on a destination database.

The process of exporting and importing AWR data for remote snapshots is same as that for the local snapshots. Starting with Oracle Database 12c Release 2 (12.2), the AWR data export and import scripts `awrextr.sql` and `awrload.sql` use the source name identifier to distinguish snapshots originating from a particular source. A source name is stored in a dump file during an export operation and is used as a default source name during an import operation.

> See Also:
> 
> "[Transporting Automatic Workload Repository Data to Another System](gathering-database-statistics.md)" for information about exporting and importing AWR data for local snapshots.

Exporting Remote Snapshots Using the awrextr.sql Script

The process of exporting remote snapshots is similar to exporting local snapshots using the `awrextr.sql` script described in the section "[Exporting AWR Data](gathering-database-statistics.md)" with the following differences:

-   The default export log file directory is the same as that of the dump file, but you can also specify any other directory for an export log file.
    
-   The `.dmp` suffix can be specified to the name of the dump file to export.
    
-   The export script displays the values of `SOURCE_DBID` and `SOURCE_NAME` columns of AWR tables before prompting for the Mapped Database ID value to export.
    

Importing Remote Snapshots Using the awrload.sql Script

The process of importing remote snapshots is similar to importing local snapshots using the `awrload.sql` script described in the section "[Importing AWR Data](gathering-database-statistics.md)" with the following differences:

-   The default import log file directory is the same as that of the dump file, but you can also specify any other directory for an import log file. This is particularly useful when the dump file resides in a read-only directory.
    
-   The `.dmp` suffix can be specified to the name of the dump file to import.
    
-   The import script uses the values of `SOURCE_DBID` and `SOURCE_NAME` columns present in the dump file to determine the appropriate Mapped Database ID to use for storing the snapshot data in AWR.
    

> Note:
> 
> The snapshot import operation is not affected by the version of the Oracle database from which the snapshot dump was generated.

### Viewing AWR Data in Active Data Guard Standby Databases

You can view the AWR data stored in the ADG standby databases using Oracle supplied AWR views and AWR reports.

Viewing AWR Data Using AWR Views

You can view the historical data stored in AWR using the `DBA_HIST` views described in the section "[Using Automatic Workload Repository Views](gathering-database-statistics.md)".

> Note:
> 
> Starting with Oracle Database 12c Release 2 (12.2), the view `DBA_HIST_DATABASE_INSTANCE` contains the column `DB_UNIQUE_NAME` to support AWR for ADG standby databases. The column `DB_UNIQUE_NAME` stores the unique identifier of a source by which it is known to the destination.

Viewing AWR Data Using AWR Reports

You can view the performance statistics related to ADG standby databases using AWR reports. The primary interface for generating AWR reports is Oracle Enterprise Manager Cloud Control (Cloud Control). Whenever possible, generate AWR reports using Cloud Control. If Cloud Control is unavailable, then generate AWR reports using the Oracle supplied SQL scripts. The DBA role is required to run these scripts.

The AWR data can be queried for a particular source using the source name-mapped database ID pair. The mapped database ID is similar to the database identifier (DBID) that is used by AWR to identify a database instance and is stored in the `DBID` column in the AWR tables. The AWR DBID value is derived as follows for the ADG standby databases:

-   For a destination, the AWR DBID value is the value of `V$DATABASE.CON_DBID`.
    
-   For a source, the AWR DBID value is the value of `DBMS_UMF.GET_NODE_ID_LOCAL()` or the value of the column `NODE_ID` in the `DBA_UMF_REGISTRATION` view.
    

As snapshot IDs are not unique across sources, the pair of snapshot ID-mapped database ID identifies a snapshot for a particular source.

> See Also:
> 
> "[Generating an AWR Report for a Specific Database](gathering-database-statistics.md)" for information about generating AWR reports using Oracle supplied SQL scripts.

# Generating Automatic Workload Repository Reports

An AWR report shows data captured between two snapshots (or two points in time). AWR reports are divided into multiple sections. The content of the report contains the workload profile of the system for the selected range of snapshots. The HTML report includes links that can be used to navigate quickly between sections.

> Note:
> 
> If you run a report on a database that does not have any workload activity during the specified range of snapshots, then calculated percentages for some report statistics can be less than 0 or greater than 100. This result means that there is no meaningful value for the statistic.

This section describes how to generate AWR reports and contains the following topics:

-   [User Interface for Generating an AWR Report](gathering-database-statistics.md)
    
-   [Generating an AWR Report Using the Command-Line Interface](gathering-database-statistics.md)
    

## User Interface for Generating an AWR Report

The primary interface for generating AWR reports is Oracle Enterprise Manager Cloud Control (Cloud Control). Whenever possible, generate AWR reports using Cloud Control.

If Cloud Control is unavailable, then generate AWR reports by running SQL scripts. The DBA role is required to run these scripts.

> See Also:
> 
> [Oracle Database 2 Day + Performance Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT032) for more information about generating AWR reports using Cloud Control

## Generating an AWR Report Using the Command-Line Interface

This section describes how to generate AWR reports by running SQL scripts in the command-line interface. The DBA role is required to run these scripts. Click on an appropriate task link in the following table for the detailed steps to generate the required AWR report.

Table 6-4 SQL Scripts for Generating AWR Reports

| Task                                                                                                    | SQL Script     | Description                                                                                                                                                          |
| ------------------------------------------------------------------------------------------------------- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Generating an AWR Report for the Local Database](gathering-database-statistics.md)                     | `awrrpt.sql`   | Generates an AWR report in HTML or text format that displays statistics from a range of snapshot IDs in the local database instance.                                 |
| [Generating an AWR Report for a Specific Database](gathering-database-statistics.md)                    | `awrrpti.sql`  | Generates an AWR report in HTML or text format that displays statistics from a range of snapshot IDs in a specific database instance.                                |
| [Generating an AWR Report for the Local Database in Oracle RAC](gathering-database-statistics.md)       | `awrgrpt.sql`  | Generates an AWR report in HTML or text format that displays statistics from a range of snapshot IDs in the local database instance in an Oracle RAC environment.    |
| [Generating an AWR Report for a Specific Database in Oracle RAC](gathering-database-statistics.md)      | `awrgrpti.sql` | Generates an AWR report in HTML or text format that displays statistics from a range of snapshot IDs in a specific database instance in an Oracle RAC environment.   |
| [Generating an AWR Report for a SQL Statement on the Local Database](gathering-database-statistics.md)  | `awrsqrpt.sql` | Generates an AWR report in HTML or text format that displays statistics for a particular SQL statement from a range of snapshot IDs in the local database instance.  |
| [Generating an AWR Report for a SQL Statement on a Specific Database](gathering-database-statistics.md) | `awrsqrpi.sql` | Generates an AWR report in HTML or text format that displays statistics for a particular SQL statement from a range of snapshot IDs in a specific database instance. |

### Generating an AWR Report for the Local Database

The `awrrpt.sql` SQL script generates an HTML or text report that displays statistics from a range of snapshot IDs.

To generate an AWR report on the local database instance using the command-line interface:

1.  At the SQL prompt, enter:
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrrpt.sql
    ```
    
2.  Specify whether you want an HTML or a text report:
    
    ```
    Enter value for report_type: text
    ```
    
    In this example, a text report is chosen.
    
3.  Specify the number of days for which you want to list snapshot IDs.
    
    ```
    Enter value for num_days: 2
    ```
    
    A list of existing snapshots for the specified time range is displayed. In this example, snapshots captured in the last 2 days are displayed.
    
4.  Specify a beginning and ending snapshot ID for the workload repository report:
    
    ```
    Enter value for begin_snap: 150
    Enter value for end_snap: 160
    ```
    
    In this example, the snapshot with a snapshot ID of 150 is selected as the beginning snapshot, and the snapshot with a snapshot ID of 160 is selected as the ending snapshot.
    
5.  Enter a report name, or accept the default report name:
    
    ```
    Enter value for report_name: 
    Using the report name awrrpt_1_150_160
    ```
    
    In this example, the default name is accepted and an AWR report named `awrrpt_1_150_160` is generated.
    

### Generating an AWR Report for a Specific Database

The `awrrpti.sql` SQL script generates an HTML or text report that displays statistics from a range of snapshot IDs using a specific database instance. This script enables you to specify a database identifier and instance for which the AWR report will be generated.

To generate an AWR report on a specific database instance using the command-line interface:

1.  At the SQL prompt, enter:
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrrpti.sql
    ```
    
2.  Specify whether you want an HTML or a text report:
    
    ```
    Enter value for report_type: text
    ```
    
    In this example, a text report is chosen.
    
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
    ```
    
    > Note:
    > 
    > For an ADG standby database, the value for `dbid` can be determined as follows:
    > 
    > -   For a Destination node, use the value of `v$database.con_dbid` .
    >     
    > -   For a Source node, use the value of `dbms_umf.get_node_id_local()`.
    
4.  Specify the number of days for which you want to list snapshot IDs.
    
    ```
    Enter value for num_days: 2
    ```
    
    A list of existing snapshots for the specified time range is displayed. In this example, snapshots captured in the last 2 days are displayed.
    
5.  Specify a beginning and ending snapshot ID for the workload repository report:
    
    ```
    Enter value for begin_snap: 150
    Enter value for end_snap: 160
    ```
    
    In this example, the snapshot with a snapshot ID of 150 is selected as the beginning snapshot, and the snapshot with a snapshot ID of 160 is selected as the ending snapshot.
    
6.  Enter a report name, or accept the default report name:
    
    ```
    Enter value for report_name: 
    Using the report name awrrpt_1_150_160
    ```
    
    In this example, the default name is accepted and an AWR report named `awrrpt_1_150_160` is generated on the database instance with a database ID value of `3309173529`.
    

### Generating an AWR Report for the Local Database in Oracle RAC

The `awrgrpt.sql` SQL script generates an HTML or text report that displays statistics from a range of snapshot IDs using the current database instance in an Oracle Real Application Clusters (Oracle RAC) environment.

> Note:
> 
> In an Oracle RAC environment, Oracle recommends generating an HTML report (instead of a text report) because it is much easier to read.

To generate an AWR report for Oracle RAC on the local database instance using the command-line interface:

1.  At the SQL prompt, enter:
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrgrpt.sql
    ```
    
2.  Specify whether you want an HTML or a text report:
    
    ```
    Enter value for report_type: html
    ```
    
    In this example, an HTML report is chosen.
    
3.  Specify the number of days for which you want to list snapshot IDs.
    
    ```
    Enter value for num_days: 2
    ```
    
    A list of existing snapshots for the specified time range is displayed. In this example, snapshots captured in the last day are displayed.
    
4.  Specify a beginning and ending snapshot ID for the workload repository report:
    
    ```
    Enter value for begin_snap: 150
    Enter value for end_snap: 160
    ```
    
    In this example, the snapshot with a snapshot ID of 150 is selected as the beginning snapshot, and the snapshot with a snapshot ID of 160 is selected as the ending snapshot.
    
5.  Enter a report name, or accept the default report name:
    
    ```
    Enter value for report_name: 
    Using the report name awrrpt_rac_150_160.html
    ```
    
    In this example, the default name is accepted and an AWR report named `awrrpt_rac_150_160.html` is generated.
    

### Generating an AWR Report for a Specific Database in Oracle RAC

The `awrgrpti.sql` SQL script generates an HTML or text report that displays statistics from a range of snapshot IDs using specific databases instances running in an Oracle RAC environment. This script enables you to specify database identifiers and a comma-delimited list of database instances for which the AWR report will be generated.

> Note:
> 
> In an Oracle RAC environment, Oracle recommends generating an HTML report (instead of a text report) because it is much easier to read.

To generate an AWR report for Oracle RAC on a specific database instance using the command-line interface:

1.  At the SQL prompt, enter:
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrgrpti.sql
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
     3309173529        2 TINT251      tint252      samp252
    ```
    
3.  Enter the value for the database identifier (`dbid)`:
    
    ```
    Enter value for dbid: 3309173529
    Using 3309173529 for database Id
    ```
    
4.  Enter the value for the instance numbers (`instance_numbers_or_all`) of the Oracle RAC instances you want to include in the report:
    
    ```
    Enter value for instance_numbers_or_all: 1,2
    ```
    
5.  Specify the number of days for which you want to list snapshot IDs.
    
    ```
    Enter value for num_days: 2
    ```
    
    A list of existing snapshots for the specified time range is displayed. In this example, snapshots captured in the last 2 days are displayed.
    
6.  Specify a beginning and ending snapshot ID for the workload repository report:
    
    ```
    Enter value for begin_snap: 150
    Enter value for end_snap: 160
    ```
    
    In this example, the snapshot with a snapshot ID of 150 is selected as the beginning snapshot, and the snapshot with a snapshot ID of 160 is selected as the ending snapshot.
    
7.  Enter a report name, or accept the default report name:
    
    ```
    Enter value for report_name: 
    Using the report name awrrpt_rac_150_160.html
    ```
    
    In this example, the default name is accepted and an AWR report named `awrrpt_rac_150_160.html` is generated on the database instance with a database ID value of `3309173529`.
    

### Generating an AWR Report for a SQL Statement on the Local Database

The `awrsqrpt.sql` SQL script generates an HTML or text report that displays statistics of a particular SQL statement from a range of snapshot IDs. Run this report to inspect or debug the performance of a SQL statement.

To generate an AWR report for a SQL statement on the local database instance using the command-line interface:

1.  At the SQL prompt, enter:
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrsqrpt.sql
    ```
    
2.  Specify whether you want an HTML or a text report:
    
    ```
    Enter value for report_type: html
    ```
    
    In this example, an HTML report is chosen.
    
3.  Specify the number of days for which you want to list snapshot IDs.
    
    ```
    Enter value for num_days: 1
    ```
    
    A list of existing snapshots for the specified time range is displayed. In this example, snapshots captured in the previous day are displayed.
    
4.  Specify a beginning and ending snapshot ID for the workload repository report:
    
    ```
    Enter value for begin_snap: 146
    Enter value for end_snap: 147
    ```
    
    In this example, the snapshot with a snapshot ID of 146 is selected as the beginning snapshot, and the snapshot with a snapshot ID of 147 is selected as the ending snapshot.
    
5.  Specify the SQL ID of a particular SQL statement to display statistics:
    
    ```
    Enter value for sql_id: 2b064ybzkwf1y
    ```
    
    In this example, the SQL statement with a SQL ID of `2b064ybzkwf1y` is selected.
    
6.  Enter a report name, or accept the default report name:
    
    ```
    Enter value for report_name: 
    Using the report name awrrpt_1_146_147.html
    ```
    
    In this example, the default name is accepted and an AWR report named `awrrpt_1_146_147` is generated.
    
