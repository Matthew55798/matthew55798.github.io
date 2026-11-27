
Figure 13-2 Aggregating Statistics

![alt=Description of Figure 13-2 follows](.img/tgsql_tgsql_vm_074.png)  
[Description of "Figure 13-2 Aggregating Statistics"](img_text/tgsql_vm_074.md)

The following graphic shows a new partition, containing data for May 24, being added to the `sales` table. The database gathers statistics for the newly added partition, retrieves synopses for the other partitions, and then aggregates the synopses to create global statistics.

Figure 13-3 Aggregating Statistics after Adding a Partition

![alt=Description of Figure 13-3 follows](.img/tgsql_tgsql_vm_075.png)  
[Description of "Figure 13-3 Aggregating Statistics after Adding a Partition"](img_text/tgsql_vm_075.md)

#### Gathering Statistics for a Partitioned Table: Basic Steps

This section explains how to gather optimizer statistics for a partitioned table.

##### Considerations for Incremental Statistics Maintenance

Enabling incremental statistics maintenance has several consequences.

Specifically, note the following:

-   If a table uses composite partitioning, then the database only gathers statistics for modified subpartitions. The database does not gather statistics at the subpartition level for unmodified subpartitions. In this way, the database reduces work by skipping unmodified partitions.
    
-   If a table uses incremental statistics, and if this table has a locally partitioned index, then the database gathers index statistics at the global level and for modified (not unmodified) index partitions. The database does not generate global index statistics from the partition-level index statistics. Rather, the database gathers global index statistics by performing a full index scan.
    
-   A [hybrid partitioned table](glossary.md) contains both internal and external partitions. For internal partitions only, DDL changes invoke incremental statistic maintenance on individual partitions and on the table itself. For example, if `june18` is an internal partition, then `ALTER TABLE ... MODIFY PARTITION jun18 ...` triggers incremental statistics maintenance during statistics collection; if `june18` is an external partition, however, then incremental maintenance does not occur.
    
-   The `SYSAUX` tablespace consumes additional space to maintain global statistics for partitioned tables.
    

> See Also:
> 
> -   [Oracle Database VLDB and Partitioning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-09CFA3CD-66B7-4CDF-A086-6958D113BDD1) to learn how to create hybrid partitioned tables
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-01FAB8ED-E4A3-4C3E-8FE2-88717DCDDA06) to learn more about `DBMS_STATS`

##### Enabling Incremental Statistics Using SET\_TABLE\_PREFS

To enable incremental statistics maintenance for a partitioned table, use `DBMS_STATS.SET_TABLE_PREFS` to set the `INCREMENTAL` value to `true`. When `INCREMENTAL` is set to `false`, which is the default, the database uses a full table scan to maintain global statistics.

For the database to update global statistics incrementally by scanning only the partitions that have changed, the following conditions must be met:

-   The `PUBLISH` value for the partitioned table is `true`.
    
-   The `INCREMENTAL` value for the partitioned table is `true`.
    
-   The statistics gathering procedure must specify `AUTO_SAMPLE_SIZE` for `ESTIMATE_PERCENT` and `AUTO` for `GRANULARITY`.
    

Example 13-3 Enabling Incremental Statistics

Assume that the `PUBLISH` value for the partitioned table `sh.sales` is `true`. The following program enables incremental statistics for this table:

```
EXEC DBMS_STATS.SET_TABLE_PREFS('sh', 'sales', 'INCREMENTAL', 'TRUE');
```

##### About the APPROXIMATE\_NDV\_ALGORITHM Settings

The `DBMS_STATS.APPROXIMATE_NDV_ALGORITHM` preference specifies the synopsis generation algorithm, either HyperLogLog or adaptive sampling. The `INCREMENTAL_STALENESS` preference controls when the database reformats synopses that use the adaptive sampling format.

The `APPROXIMATE_NDV_ALGORITHM` preference has the following possible values:

-   `REPEAT OR HYPERLOGLOG`
    
    This is the default. If `INCREMENTAL` is enabled on the table, then the database preserves the format of any existing synopses that use the adaptive sampling algorithm. However, the database creates any new synopses in HyperLogLog format. This approach is attractive when existing performance is acceptable, and you do not want to incur the performance cost of reformatting legacy content.
    
-   `ADAPTIVE SAMPLING`
    
    The database uses the adaptive sampling algorithm for all synopses. This is the most conservative option.
    
-   `HYPERLOGLOG`
    
    The database uses the HyperLogLog algorithm for all new and stale synopses.
    

The `INCREMENTAL_STALENESS` preference controls when a synopsis is considered stale. When the `APPROXIMATE_NDV_ALGORITHM` preference is set to `HYPERLOGLOG`, then the following `INCREMENTAL_STALENESS` settings apply:

-   `ALLOW_MIXED_FORMAT`
    
    This is the default. If this value is specified, and if the following conditions are met, then the database does not consider existing adaptive sampling synopses as stale:
    
    -   The synopses are fresh.
        
    -   You gather statistics manually.
        
    
    Thus, synopses in both the legacy and HyperLogLog formats can co-exist. However, over time the automatic statistics gathering job regathers statistics on synopses that use the old format, and replaces them with synopses in HyperLogLog format. In this way, the automatic statistics gather job gradually phases out the old format. Manual statistics gathering jobs do not reformat synopses that use the adaptive sampling format.
    
-   Null
    
    Any partitions with the synopses in the legacy format are considered stale, which immediately triggers the database to regather statistics for stale synopses. The advantage is that the performance cost occurs only once. The disadvantage is that regathering all statistics on large tables can be resource-intensive.
    

##### Configuring Synopsis Generation: Examples

These examples show different approaches, both conservative and aggressive, to switching synopses to the new HyperLogLog format.

Example 13-4 Taking a Conservative Approach to Reformatting Synopses

In this example, you allow synopses in mixed formats to coexist for the `sh.sales` table. Mixed formats yield less accurate statistics. However, you do not need to regather statistics for all partitions of the table.

To ensure that all new and stale synopses use the HyperLogLog algorithm, set the `APPROXIMATE_NDV_ALGORITHM` preference to `HYPERLOGLOG`. To ensure that the automatic statistics gathering job reformats stale synopses gradually over time, set the `INCREMENTAL_STALENESS` preference to `ALLOW_MIXED_FORMAT`.

```
BEGIN
  DBMS_STATS.SET_TABLE_PREFS
    (   ownname => 'sh'
    ,   tabname => 'sales'
    ,   pname   => 'approximate_ndv_algorithm'
    ,   pvalue  => 'hyperloglog' );

  DBMS_STATS.SET_TABLE_PREFS
    (  ownname  => 'sh'
    ,  tabname  => 'sales'
    ,  pname    => 'incremental_staleness'
    ,  pvalue   => 'allow_mixed_format' );
END;
```

Example 13-5 Taking an Aggressive Approach to Reformatting Synopses

In this example, you force all synopses to use the HyperLogLog algorithm for the `sh.sales` table. In this case, the database must regather statistics for all partitions of the table.

To ensure that all new and stale synopses use the HyperLogLog algorithm, set the `APPROXIMATE_NDV_ALGORITHM` preference to `HYPERLOGLOG`. To force the database to immediately regather statistics for all partitions in the table and store them in the new format, set the `INCREMENTAL_STALENESS` preference to null.

```
BEGIN
  DBMS_STATS.SET_TABLE_PREFS
    (   ownname => 'sh'
    ,   tabname => 'sales'
    ,   pname   => 'approximate_ndv_algorithm'
    ,   pvalue  => 'hyperloglog' );

  DBMS_STATS.SET_TABLE_PREFS
    (  ownname  => 'sh'
    ,  tabname  => 'sales'
    ,  pname    => 'incremental_staleness'
    ,  pvalue   => 'null' );
END;
```

#### Maintaining Incremental Statistics for Partition Maintenance Operations

A **partition maintenance operation** is a partition-related operation such as adding, exchanging, merging, or splitting table partitions.

Oracle Database provides the following support for incremental statistics maintenance:

-   If a partition maintenance operation triggers statistics gathering, then the database can reuse synopses that would previously have been dropped with the old segments.
    
-   `DBMS_STATS` can create a synopsis on a nonpartitioned table. The synopsis enables the database to maintain incremental statistics as part of a partition exchange operation without having to explicitly gather statistics on the partition after the exchange.
    

When the `DBMS_STATS` preference `INCREMENTAL` is set to `true` on a table, the `INCREMENTAL_LEVEL` preference controls which synopses are collected and when. This preference takes the following values:

-   `TABLE`
    
    `DBMS_STATS` gathers table-level synopses on this table. You can only set `INCREMENTAL_LEVEL` to `TABLE` at the table level, not at the schema, database, or global level.
    
-   `PARTITION` (default)
    
    `DBMS_STATS` only gathers synopsis at the partition level of partitioned tables.
    

When performing a partition exchange, to have synopses after the exchange for the partition being exchanged, set `INCREMENTAL` to `true` and `INCREMENTAL_LEVEL` to `TABLE` on the table to be exchanged with the partition.

Assumptions

This tutorial assumes the following:

-   You want to load empty partition `p_sales_01_2010` in a `sales` table.
    
-   You create a staging table `t_sales_01_2010`, and then populate the table.
    
-   You want the database to maintain incremental statistics as part of the partition exchange operation without having to explicitly gather statistics on the partition after the exchange.
    

To maintain incremental statistics as part of a partition exchange operation:

1.  Set incremental statistics preferences for staging table `t_sales_01_2010`.
    
    For example, run the following statement:
    
    ```
    BEGIN
      DBMS_STATS.SET_TABLE_PREFS (   
          ownname  =>  'sh'
    ,     tabname  =>  't_sales_01_2010'
    ,     pname    =>  'INCREMENTAL'
    ,     pvalue   =>  'true'
    ); 
      DBMS_STATS.SET_TABLE_PREFS (  
          ownname  =>  'sh'
    ,     tabname  =>  't_sales_01_2010'
    ,     pname    =>  'INCREMENTAL_LEVEL'
    ,     pvalue   =>  'table'
    );
    END;
    ```
    
2.  Gather statistics on staging table `t_sales_01_2010`.
    
    For example, run the following PL/SQL code:
    
    ```
    BEGIN
      DBMS_STATS.GATHER_TABLE_STATS ( 
          ownname  => 'SH'
    ,     tabname  => 'T_SALES_01_2010'
    );
    END;
    /
    ```
    
    `DBMS_STATS` gathers table-level synopses on `t_sales_01_2010`.
    
3.  Ensure that the `INCREMENTAL` preference is `true` on the `sh.sales` table.
    
    For example, run the following PL/SQL code:
    
    ```
    BEGIN
      DBMS_STATS.SET_TABLE_PREFS (
          ownname  =>  'sh'
    ,     tabname  =>  'sales'
    ,     pname    =>  'INCREMENTAL'
    ,     pvalue   =>  'true'
    );
    END;
    /
    ```
    
4.  If you have never gathered statistics on `sh.sales` before with `INCREMENTAL` set to `true`, then gather statistics on the partition to be exchanged.
    
    For example, run the following PL/SQL code:
    
    ```
    BEGIN
      DBMS_STATS.GATHER_TABLE_STATS (
          ownname  =>  'sh'
    ,     tabname  =>  'sales'
    ,     pname    =>  'p_sales_01_2010'
    ,     pvalue   =>  granularity=>'partition'
    );
    END;
    /
    ```
    
5.  Perform the partition exchange.
    
    For example, use the following SQL statement:
    
    ```
    ALTER TABLE sales EXCHANGE PARTITION p_sales_01_2010 WITH TABLE t_sales_01_2010;
    ```
    
    After the exchange, the partitioned table has both statistics and a synopsis for partition `p_sales_01_2010`.
    
    In releases before Oracle Database 12c, the preceding statement swapped the segment data and statistics of `p_sales_01_2010` with `t_sales_01_2010`. The database did not maintain synopses for nonpartitioned tables such as `t_sales_01_2010`. To gather global statistics on the partitioned table, you needed to rescan the `p_sales_01_2010` partition to obtain its synopses.
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-CDAA4742-5398-4A64-B871-E39F38D0021F) to learn more about `DBMS_STATS.SET_TABLE_PREFS`

#### Maintaining Incremental Statistics for Tables with Stale or Locked Partition Statistics

Starting in Oracle Database 12c, incremental statistics can automatically calculate global statistics for a partitioned table even if the partition or subpartition statistics are stale and locked.

When incremental statistics are enabled in releases before Oracle Database 12c, if any DML occurs on a partition, then the optimizer considers statistics on this partition to be stale. Thus, `DBMS_STATS` must gather the statistics again to accurately aggregate the global statistics. Furthermore, if DML occurs on a partition whose statistics are locked, then `DBMS_STATS` cannot regather the statistics on the partition, so a full table scan is the only means of gathering global statistics. Regathering statistics creates performance overhead.

In Oracle Database 12c, the statistics preference `INCREMENTAL_STALENESS` controls how the database determines whether the statistics on a partition or subpartition are stale. This preference takes the following values:

-   `USE_STALE_PERCENT`
    
    A partition or subpartition is not considered stale if DML changes are less than the `STALE_PERCENT` preference specified for the table. The default value of `STALE_PERCENT` is `10`, which means that if DML causes more than 10% of row changes, then the table is considered stale.
    
-   `USE_LOCKED_STATS`
    
    Locked partition or subpartition statistics are not considered stale, regardless of DML changes.
    
-   `NULL` (default)
    
    A partition or subpartition is considered stale if it has any DML changes. This behavior is identical to the Oracle Database 11g behavior. When the default value is used, statistics gathered in incremental mode are guaranteed to be the same as statistics gathered in nonincremental mode. When a nondefault value is used, statistics gathered in incremental mode might be less accurate than those gathered in nonincremental mode.
    

You can specify `USE_STALE_PERCENT` and `USE_LOCKED_STATS` together. For example, you can write the following anonymous block:

```
BEGIN
  DBMS_STATS.SET_TABLE_PREFS (
    ownname     => null
,   table_name  => 't'
,   pname       => 'incremental_staleness'
,   pvalue      => 'use_stale_percent,use_locked_stats'
);
END;
```

Assumptions

This tutorial assumes the following:

-   The `STALE_PERCENT` for a partitioned table is set to `10`.
    
-   The `INCREMENTAL` value is set to `true`.
    
-   The table has had statistics gathered in `INCREMENTAL` mode before.
    
-   You want to discover how statistics gathering changes depending on the setting for `INCREMENTAL_STALENESS`, whether the statistics are locked, and the percentage of DML changes.
    

To test for tables with stale or locked partition statistics:

1.  Set `INCREMENTAL_STALENESS` to `NULL`.
    
    Afterward, 5% of the rows in one partition change because of DML activity.
    
2.  Use `DBMS_STATS` to gather statistics on the table.
    
    `DBMS_STATS` regathers statistics for the partition that had the 5% DML activity, and incrementally maintains the global statistics.
    
3.  Set `INCREMENTAL_STALENESS` to `USE_STALE_PERCENT`.
    
    Afterward, 5% of the rows in one partition change because of DML activity.
    
4.  Use `DBMS_STATS` to gather statistics on the table.
    
    `DBMS_STATS` does not regather statistics for the partition that had DML activity (because the changes are under the staleness threshold of 10%), and incrementally maintains the global statistics.
    
5.  Lock the partition statistics.
    
    Afterward, 20% of the rows in one partition change because of DML activity.
    
6.  Use `DBMS_STATS` to gather statistics on the table.
    
    `DBMS_STATS` does not regather statistics for the partition because the statistics are locked. The database gathers the global statistics with a full table scan.
    
    Afterward, 5% of the rows in one partition change because of DML activity.
    
7.  Use `DBMS_STATS` to gather statistics on the table.
    
    When you gather statistics on this table, `DBMS_STATS` does not regather statistics for the partition because they are not considered stale. The database maintains global statistics incrementally using the existing statistics for this partition.
    
8.  Set `INCREMENTAL_STALENESS` to `USE_LOCKED_STATS` and `USE_STALE_PERCENT`.
    
    Afterward, 20% of the rows in one partition change because of DML activity.
    
9.  Use `DBMS_STATS` to gather statistics on the table.
    
    Because `USE_LOCKED_STATS` is set, `DBMS_STATS` ignores the fact that the statistics are stale and uses the locked statistics. The database maintains global statistics incrementally using the existing statistics for this partition.
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-CDAA4742-5398-4A64-B871-E39F38D0021F) to learn more about `DBMS_STATS.SET_TABLE_PREFS`

## Gathering System Statistics Manually

System statistics describe hardware characteristics, such as I/O and CPU performance and utilization, to the optimizer.

### About System Statistics

System statistics measure the performance of CPU and storage so that the optimizer can use these inputs when evaluating plans.

When a query executes, it consumes CPU. In many cases, a query also consumes storage subsystem resources. Each plan in a typical query may consume a different proportion of CPU and I/O. Using the [cost](glossary.md) metric, the optimizer chooses the plan that it estimates will execute most quickly. If the optimizer knows the speed of CPU and storage, then it can make finer judgments about the cost of each alternative plan.

The following figure shows a query that has three possible plans. Each plan uses different amounts of CPU and I/O. For the sake of this example, the optimizer has assigned Plan 1 the lowest cost.

![alt=Description of mm-3242_tgsql_pb_001b.eps follows](.img/tgsql_mm-3242_tgsql_pb_001b.png)  
[Description of the illustration mm-3242\_tgsql\_pb\_001b.eps](img_text/mm-3242_tgsql_pb_001b.md)

The database automatically gathers essential system statistics, called noworkload statistics, at the first instance startup. Typically, these characteristics only change when some aspect of the hardware configuration is upgraded.

The following figure shows the same database after adding high-performance storage. Gathering system statistics enables the optimizer to take the storage performance into account. In this example, the high-performance storage lowers the relative cost of Plan 2 and Plan 3 significantly. Plan 1 shows only marginal improvement because it uses less I/O. Plan 3 has now been assigned the lowest cost.

![alt=Description of mm-3242_tgsql_pb_002b.eps follows](.img/tgsql_mm-3242_tgsql_pb_002b.png)  
[Description of the illustration mm-3242\_tgsql\_pb\_002b.eps](img_text/mm-3242_tgsql_pb_002b.md)

On systems with fast I/O infrastructure, system statistics increase the probability that queries choose table scans over index access methods.

### Guidelines for Gathering System Statistics

Unless there is a good reason to gather manually, Oracle recommends using the defaults for system statistics.

System statistics are important for performance because they affect every SQL statement executed in the database. Changing system statistics may change SQL execution plans, perhaps in unexpected or unwanted ways. For this reason, Oracle recommends considering the options carefully before changing system statistics.

When to Consider Gathering System Statistics Manually

If you are using Oracle Exadata, and if the database is running a pure data warehouse load, then gathering system statistics using the `EXADATA` option can help performance in some cases because table scans are more strongly favored. However, even on Exadata, the defaults are best for most workloads.

If you are not using Oracle Exadata, and if you choose to gather system statistics manually, then Oracle recommends the following:

-   Gather system statistics when a physical change occurs in your environment, for example, the server gets faster CPUs, more memory, or different disk storage. Oracle recommends that you gather noworkload statistics after you create new tablespaces on storage that is not used by any other tablespace.
    
-   Capture statistics when the system has the most common workload. Gathering workload statistics does not generate additional overhead.
    

When to Consider Using Default Statistics

Oracle recommends using the defaults for system statistics in most cases. To reset system statistics to their default values, execute `DBMS_STATS.DELETE_SYSTEM_STATS`, and then shut down and reopen the database. To ensure that appropriate defaults are used, this step is also recommended on a newly created database.

### Gathering System Statistics with DBMS\_STATS

To gather system statistics manually, use the `DBMS_STATS.GATHER_SYSTEM_STATS` procedure.

#### About the GATHER\_SYSTEM\_STATS Procedure

The `DBMS_STATS.GATHER_SYSTEM_STATS` procedure analyzes activity in a specified time period (**workload statistics**) or simulates a workload (**noworkload statistics**).

The input arguments to `DBMS_STATS.GATHER_SYSTEM_STATS` are:

-   `NOWORKLOAD`
    
    The optimizer gathers statistics based on system characteristics only, without regard to the workload.
    
-   `INTERVAL`
    
    After the specified number of minutes has passed, the optimizer updates system statistics either in the data dictionary, or in an alternative table (specified by `stattab`). Statistics are based on system activity during the specified interval.
    
-   `START` and `STOP`
    
    `START` initiates gathering statistics. `STOP` calculates statistics for the elapsed period (since `START`) and refreshes the data dictionary or an alternative table (specified by `stattab`). The optimizer ignores `INTERVAL`.
    
-   `EXADATA`
    
    The system statistics consider the unique capabilities provided by using Exadata, such as large I/O size and high I/O throughput. The optimizer sets the multiblock read count and I/O throughput statistics along with CPU speed.
    

The following table lists the optimizer system statistics gathered by `DBMS_STATS` and the options for gathering or manually setting specific system statistics.

Table 13-4 Optimizer System Statistics in the DBMS\_STATS Package

| Parameter Name | Description                                                                                                                                          | Initialization                   | Options for Gathering or Setting Statistics                                                   | Unit       |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- | --------------------------------------------------------------------------------------------- | ---------- |
| `cpuspeedNW`   | Represents noworkload CPU speed. CPU speed is the average number of CPU cycles in each second.                                                       | At system startup                | Set `gathering_mode` = `NOWORKLOAD` or set statistics manually.                               | millions/s |
| `ioseektim`    | Represents the time it takes to position the disk head to read data. I/O seek time equals seek time + latency time + operating system overhead time. | At system startup 10 (default)   | Set `gathering_mode` = `NOWORKLOAD` or set statistics manually.                               | ms         |
| `iotfrspeed`   | Represents the rate at which an Oracle database can read data in the single read request.                                                            | At system startup 4096 (default) | Set `gathering_mode` = `NOWORKLOAD` or set statistics manually.                               | bytes/ms   |
| `cpuspeed`     | Represents workload CPU speed. CPU speed is the average number of CPU cycles in each second.                                                         | None                             | Set `gathering_mode` = `NOWORKLOAD`, `INTERVAL`, or `START|STOP`, or set statistics manually. | millions/s |
| `maxthr`       | Maximum I/O throughput is the maximum throughput that the I/O subsystem can deliver.                                                                 | None                             | Set `gathering_mode` = `NOWORKLOAD`, `INTERVAL`, or `START|STOP`, or set statistics manually. | bytes/s    |
| `slavethr`     | Slave I/O throughput is the average parallel execution server I/O throughput.                                                                        | None                             | Set `gathering_mode` = `INTERVAL` or `START|STOP`, or set statistics manually.                | bytes/s    |
| `sreadtim`     | Single-block read time is the average time to read a single block randomly.                                                                          | None                             | Set `gathering_mode` = `INTERVAL` or `START|STOP`, or set statistics manually.                | ms         |
| `mreadtim`     | Multiblock read is the average time to read a multiblock sequentially.                                                                               | None                             | Set `gathering_mode` = `INTERVAL` or `START|STOP`, or set statistics manually.                | ms         |
| `mbrc`         | Multiblock count is the average multiblock read count sequentially.                                                                                  | None                             | Set `gathering_mode` = `INTERVAL` or `START|STOP`, or set statistics manually.                | blocks     |

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS059) for detailed information on the procedures in the `DBMS_STATS` package for gathering and deleting system statistics

#### Gathering Workload Statistics

Oracle recommends that you use `DBMS_STATS.GATHER_SYSTEM_STATS` to capture statistics when the database has the most typical workload.

For example, database applications can process OLTP transactions during the day and generate OLAP reports at night.

##### About Workload Statistics

Workload statistics analyze activity in a specified time period.

Workload statistics include the following statistics listed in [Table 13-4](gathering-optimizer-statistics.md):

-   Single block (`sreadtim`) and multiblock (`mreadtim`) read times
    
-   Multiblock count (`mbrc`)
    
-   CPU speed (`cpuspeed`)
    
-   Maximum system throughput (`maxthr`)
    
-   Average parallel execution throughput (`slavethr`)
    

The database computes `sreadtim`, `mreadtim`, and `mbrc` by comparing the number of physical sequential and random reads between two points in time from the beginning to the end of a workload. The database implements these values through counters that change when the buffer cache completes synchronous read requests.

Because the counters are in the buffer cache, they include not only I/O delays, but also waits related to latch contention and task switching. Thus, workload statistics depend on system activity during the workload window. If system is I/O bound (both latch contention and I/O throughput), then the statistics promote a less I/O-intensive plan after the database uses the statistics.

As shown in [Figure 13-4](gathering-optimizer-statistics.md), if you gather workload statistics, then the optimizer uses the `mbrc` value gathered for workload statistics to estimate the cost of a full table scan.

Figure 13-4 Workload Statistics Counters

![alt=Description of Figure 13-4 follows](.img/tgsql_tgsql_vm_019.png)  
[Description of "Figure 13-4 Workload Statistics Counters"](img_text/tgsql_vm_019.md)

When gathering workload statistics, the database may not gather the `mbrc` and `mreadtim` values if no table scans occur during serial workloads, as is typical of OLTP systems. However, full table scans occur frequently on DSS systems. These scans may run parallel and bypass the buffer cache. In such cases, the database still gathers the `sreadtim` because index lookups use the buffer cache.

If the database cannot gather or validate gathered `mbrc` or `mreadtim` values, but has gathered `sreadtim` and `cpuspeed`, then the database uses only `sreadtim` and `cpuspeed` for costing. In this case, the optimizer uses the value of the initialization parameter `DB_FILE_MULTIBLOCK_READ_COUNT` to cost a full table scan. However, if `DB_FILE_MULTIBLOCK_READ_COUNT` is `0` or is not set, then the optimizer uses a value of `8` for calculating cost.

Use the `DBMS_STATS.GATHER_SYSTEM_STATS` procedure to gather workload statistics. The `GATHER_SYSTEM_STATS` procedure refreshes the data dictionary or a staging table with statistics for the elapsed period. To set the duration of the collection, use either of the following techniques:

-   Specify `START` the beginning of the workload window, and then `STOP` at the end of the workload window.
    
-   Specify `INTERVAL` and the number of minutes before statistics gathering automatically stops. If needed, you can use `GATHER_SYSTEM_STATS (gathering_mode=>'STOP')` to end gathering earlier than scheduled.
    

> See Also:
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10037) to learn about the `DB_FILE_MULTIBLOCK_READ_COUNT` initialization parameter

##### Starting and Stopping System Statistics Gathering

This tutorial explains how to set the workload interval with the `START` and `STOP` parameters of `GATHER_SYSTEM_STATS`.

Assumptions

This tutorial assumes the following:

-   The hour between 10 a.m. and 11 a.m. is representative of the daily workload.
    
-   You intend to collect system statistics directly in the data dictionary.
    

To gather workload statistics using START and STOP:

1.  Start SQL\*Plus and connect to the database with administrator privileges.
    
2.  Start statistics collection.
    
    For example, at 10 a.m., execute the following procedure to start collection:
    
    ```
    EXECUTE DBMS_STATS.GATHER_SYSTEM_STATS( gathering_mode => 'START' );
    ```
    
3.  Generate the workload.
    
4.  End statistics collection.
    
    For example, at 11 a.m., execute the following procedure to end collection:
    
    ```
    EXECUTE DBMS_STATS.GATHER_SYSTEM_STATS( gathering_mode => 'STOP' );
    ```
    
    The optimizer can now use the workload statistics to generate execution plans that are effective during the normal daily workload.
    
5.  Optionally, query the system statistics.
    
    For example, run the following query:
    
    ```
    COL PNAME FORMAT a15
    SELECT PNAME, PVAL1 
    FROM   SYS.AUX_STATS$ 
    WHERE  SNAME = 'SYSSTATS_MAIN';