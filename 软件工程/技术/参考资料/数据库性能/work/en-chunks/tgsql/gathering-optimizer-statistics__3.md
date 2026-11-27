    ```
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-257CDCB8-3595-464B-8337-43EF23A6068D) to learn about the `DBMS_STATS.GATHER_SYSTEM_STATS` procedure

##### Gathering System Statistics During a Specified Interval

This tutorial explains how to set the workload interval with the `INTERVAL` parameter of `GATHER_SYSTEM_STATS`.

Assumptions

This tutorial assumes the following:

-   The database application processes OLTP transactions during the day and runs OLAP reports at night. To gather representative statistics, you collect them during the day for two hours and then at night for two hours.
    
-   You want to store statistics in a table named `workload_stats`.
    
-   You intend to switch between the statistics gathered.
    

To gather workload statistics using INTERVAL:

1.  Start SQL\*Plus and connect to the production database as administrator `dba1`.
    
2.  Create a table to hold the production statistics.
    
    For example, execute the following PL/SQL program to create user statistics table `workload_stats`:
    
    ```
    BEGIN
      DBMS_STATS.CREATE_STAT_TABLE (
          ownname  =>  'dba1'
    ,     stattab  =>  'workload_stats'
    );
    END;
    /
    ```
    
3.  Ensure that `JOB_QUEUE_PROCESSES` is not `0` so that `DBMS_JOB` jobs and Oracle Scheduler jobs run.
    
    ```
    ALTER SYSTEM SET JOB_QUEUE_PROCESSES = 1;
    ```
    
4.  Gather statistics during the day.
    
    For example, gather statistics for two hours with the following program:
    
    ```
    BEGIN
      DBMS_STATS.GATHER_SYSTEM_STATS ( 
          interval  =>  120
    ,     stattab   => 'workload_stats'
    ,     statid    => 'OLTP' 
    );
    END;
    /
    ```
    
5.  Gather statistics during the evening.
    
    For example, gather statistics for two hours with the following program:
    
    ```
    BEGIN
      DBMS_STATS.GATHER_SYSTEM_STATS (
          interval  =>  120
    ,     stattab   => 'workload_stats' 
    ,     statid    => 'OLAP' 
    );
    END;
    /
    ```
    
6.  In the day or evening, import the appropriate statistics into the data dictionary.
    
    For example, during the day you can import the OLTP statistics from the staging table into the dictionary with the following program:
    
    ```
    BEGIN
      DBMS_STATS.IMPORT_SYSTEM_STATS (
          stattab  =>  'workload_stats'
    ,     statid   =>  'OLTP' 
    );
    END;
    /
    ```
    
    For example, during the night you can import the OLAP statistics from the staging table into the dictionary with the following program:
    
    ```
    BEGIN
      DBMS_STATS.IMPORT_SYSTEM_STATS (
          stattab  =>  'workload_stats'
    ,     statid   =>  'OLAP' 
    );
    END;
    /
    ```
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-257CDCB8-3595-464B-8337-43EF23A6068D) to learn about the `DBMS_STATS.GATHER_SYSTEM_STATS` procedure

#### Gathering Noworkload Statistics

Noworkload statistics capture characteristics of the I/O system.

By default, Oracle Database uses noworkload statistics and the CPU cost model. The values of noworkload statistics are initialized to defaults at the first instance startup. You can also use the `DBMS_STATS.GATHER_SYSTEM_STATS` procedure to gather noworkload statistics manually.

Noworkload statistics include the following system statistics listed in [Table 13-4](gathering-optimizer-statistics.md):

-   I/O transfer speed (`iotfrspeed`)
    
-   I/O seek time (`ioseektim`)
    
-   CPU speed (`cpuspeednw`)
    

The major difference between workload statistics and noworkload statistics is in the gathering method. Noworkload statistics gather data by submitting random reads against all data files, whereas workload statistics uses counters updated when database activity occurs. If you gather workload statistics, then Oracle Database uses them instead of noworkload statistics.

To gather noworkload statistics, run `DBMS_STATS.GATHER_SYSTEM_STATS` with no arguments or with the gathering mode set to `noworkload`. There is an overhead on the I/O system during the gathering process of noworkload statistics. The gathering process may take from a few seconds to several minutes, depending on I/O performance and database size.

When you gather noworkload statistics, the database analyzes the information and verifies it for consistency. In some cases, the values of noworkload statistics may retain their default values. You can either gather the statistics again, or use `SET_SYSTEM_STATS` to set the values manually to the I/O system specifications.

Assumptions

This tutorial assumes that you want to gather noworkload statistics manually.

To gather noworkload statistics manually:

1.  Start SQL\*Plus and connect to the database with administrator privileges.
    
2.  Gather the noworkload statistics.
    
    For example, run the following statement:
    
    ```
    BEGIN 
      DBMS_STATS.GATHER_SYSTEM_STATS ( 
        gathering_mode => 'NOWORKLOAD' 
    );
    END;
    ```
    
3.  Optionally, query the system statistics.
    
    For example, run the following query:
    
    ```
    COL PNAME FORMAT a15
    
    SELECT PNAME, PVAL1 
    FROM   SYS.AUX_STATS$
    WHERE  SNAME = 'SYSSTATS_MAIN';
    ```
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-257CDCB8-3595-464B-8337-43EF23A6068D) to learn about the `DBMS_STATS.GATHER_SYSTEM_STATS` procedure

### Deleting System Statistics

The `DBMS_STATS.DELETE_SYSTEM_STATS` procedure deletes system statistics.

This procedure deletes workload statistics collected using the `INTERVAL` or `START` and `STOP` options, and then resets the default to noworkload statistics. However, if the `stattab` parameter specifies a table for storing statistics, then the subprogram deletes all system statistics with the associated `statid` from the statistics table.

If the database is newly created, then Oracle recommends deleting system statistics, shutting down the database, and then reopening the database. This sequence of steps ensures that the database establishes appropriate defaults for system statistics.

Assumptions

This tutorial assumes the following:

-   You gathered statistics for a specific intensive workload, but no longer want the optimizer to use these statistics.
    
-   You stored workload statistics in the default location, not in a user-specified table.
    

To delete system statistics:

1.  In SQL\*Plus, log in to the database as a user with administrative privileges.
    
2.  Delete the system statistics.
    
    For example, run the following statement:
    
    ```
    EXEC DBMS_STATS.DELETE_SYSTEM_STATS;
    ```
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-69DC84A3-704B-4E48-8C17-7C7E01A368EC) to learn about the `DBMS_STATS.DELETE_SYSTEM_STATS` procedure

## Running Statistics Gathering Functions in Reporting Mode

You can run the `DBMS_STATS` statistics gathering procedures in reporting mode.

When you use the `REPORT_*` procedures, the optimizer does not actually gather statistics. Rather, the package reports objects that would be processed if you were to use a specified statistics gathering function.

The following table lists the `DBMS_STATS.REPORT_GATHER_*_STATS` functions. For all functions, the input parameters are the same as for the corresponding `GATHER_*_STATS` procedure, with the following additional parameters: `detail_level` and `format`. Supported formats are `XML`, `HTML`, and `TEXT`.

Table 13-5 DBMS\_STATS Reporting Mode Functions

| Function                         | Description                                                                                                                                                                                 |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `REPORT_GATHER_TABLE_STATS`      | Runs `GATHER_TABLE_STATS` in reporting mode. The procedure does not collect statistics, but reports all objects that would be affected by invoking `GATHER_TABLE_STATS`.                    |
| `REPORT_GATHER_SCHEMA_STATS`     | Runs `GATHER_SCHEMA_STATS` in reporting mode. The procedure does not actually collect statistics, but reports all objects that would be affected by invoking `GATHER_SCHEMA_STATS`.         |
| `REPORT_GATHER_DICTIONARY_STATS` | Runs `GATHER_DICTIONARY_STATS` in reporting mode. The procedure does not actually collect statistics, but reports all objects that would be affected by invoking `GATHER_DICTIONARY_STATS`. |
| `REPORT_GATHER_DATABASE_STATS`   | Runs `GATHER_DATABASE_STATS` in reporting mode. The procedure does not actually collect statistics, but reports all objects that would be affected by invoking `GATHER_DATABASE_STATS`.     |
| `REPORT_GATHER_FIXED_OBJ_STATS`  | Runs `GATHER_FIXED_OBJ_STATS` in reporting mode. The procedure does not actually collect statistics, but reports all objects that would be affected by invoking `GATHER_FIXED_OBJ_STATS`.   |
| `REPORT_GATHER_AUTO_STATS`       | Runs the automatic statistics gather job in reporting mode. The procedure does not actually collect statistics, but reports all objects that would be affected by running the job.          |

Assumptions

This tutorial assumes that you want to generate an HTML report of the objects that would be affected by running `GATHER_SCHEMA_STATS` on the `oe` schema.

To report on objects affected by running GATHER\_SCHEMA\_STATS:

1.  Start SQL\*Plus and connect to the database with administrator privileges.
    
2.  Run the `DBMS_STATS.REPORT_GATHER_SCHEMA_STATS` function.
    
    For example, run the following commands in SQL\*Plus:
    
    ```
    SET LINES 200 PAGES 0
    SET LONG 100000
    COLUMN REPORT FORMAT A200
    
    VARIABLE my_report CLOB;
    BEGIN
      :my_report :=DBMS_STATS.REPORT_GATHER_SCHEMA_STATS(
        ownname      => 'OE'       , 
        detail_level => 'TYPICAL'  ,
        format       => 'HTML'     );
    END;
    /
    ```
    

The following graphic shows a partial example report:

![alt=Description of report_gs_oe.png follows](.img/tgsql_report_gs_oe.png)  
[Description of the illustration report\_gs\_oe.png](img_text/report_gs_oe.md)

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS059) to learn more about `DBMS_STATS`
