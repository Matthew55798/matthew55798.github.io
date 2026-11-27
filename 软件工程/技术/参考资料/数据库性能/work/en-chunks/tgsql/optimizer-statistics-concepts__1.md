### System Statistics

The system statistics describe hardware characteristics such as I/O and CPU performance and utilization.

System statistics enable the query optimizer to more accurately estimate I/O and CPU costs when choosing execution plans. The database does not invalidate previously parsed SQL statements when updating system statistics. The database parses all new SQL statements using new statistics.

> See Also:
> 
> -   "[Gathering System Statistics Manually](gathering-optimizer-statistics.md)"
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TGDBA-GUID-3FEB7C53-D5B3-4540-BD67-8FCBB2917695)

### User-Defined Optimizer Statistics

The **extensible optimizer** enables authors of user-defined functions and indexes to create statistics collection, selectivity, and cost functions.

The optimizer cost model is extended to integrate information supplied by the user to assess CPU and the I/O cost. Statistics types act as interfaces for user-defined functions that influence the choice of execution plan. However, to use a statistics type, the optimizer requires a mechanism to bind the type to a database object such as a column, standalone function, object type, index, indextype, or package. The SQL statement [`ASSOCIATE STATISTICS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF01106) allows this binding to occur.

Functions for user-defined statistics are relevant for columns that use both standard SQL data types and object types, and for domain indexes. When you associate a statistics type with a column or domain index, the database calls the statistics collection method in the statistics type whenever `DBMS_STATS` gathers statistics.

> See Also:
> 
> "[Gathering Schema and Table Statistics](gathering-optimizer-statistics.md)"

## How the Database Gathers Optimizer Statistics

Oracle Database provides several mechanisms to gather statistics.

### DBMS\_STATS Package

The `DBMS_STATS` PL/SQL package collects and manages optimizer statistics.

This package enables you to control what and how statistics are collected, including the degree of parallelism, sampling methods, and granularity of statistics collection in partitioned tables.

> Note:
> 
> Do not use the `COMPUTE` and `ESTIMATE` clauses of the `ANALYZE` statement to collect optimizer statistics. These clauses have been deprecated. Instead, use `DBMS_STATS`.

Statistics gathered with the `DBMS_STATS` package are required for the creation of accurate execution plans. For example, table statistics gathered by `DBMS_STATS` include the number of rows, number of blocks, and average row length.

By default, Oracle Database uses [automatic optimizer statistics collection](glossary.md). In this case, the database automatically runs `DBMS_STATS` to collect optimizer statistics for all schema objects for which statistics are missing or stale. The process eliminates many manual tasks associated with managing the optimizer, and significantly reduces the risks of generating suboptimal execution plans because of missing or stale statistics. You can also update and manage optimizer statistics by manually executing `DBMS_STATS`.

Oracle Database 19c introduces high-frequency automatic optimizer statistics collection. This lightweight task periodically gathers statistics for stale objects. The default interval is 15 minutes. In contrast to the automated statistics collection job, the high-frequency task does not perform actions such as purging statistics for non-existent objects or invoking Optimizer Statistics Advisor. You can set preferences for the high-frequency task using the `DBMS_STATS.SET_GLOBAL_PREFS` procedure, and view metadata using `DBA_AUTO_STAT_EXECUTIONS`.

> See Also:
> 
> -   "[Configuring Automatic Optimizer Statistics Collection](gathering-optimizer-statistics.md)"
>     
> -   "[Gathering Optimizer Statistics Manually](gathering-optimizer-statistics.md)"
>     
> -   [Oracle Database Administrator’s Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN12331) to learn more about automated maintenance tasks
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS059) to learn about `DBMS_STATS`

### Supplemental Dynamic Statistics

By default, when optimizer statistics are missing, stale, or insufficient, the database automatically gathers dynamic statistics during a parse. The database uses recursive SQL to scan a small random sample of table blocks.

> Note:
> 
> Dynamic statistics augment statistics rather than providing an alternative to them.

Dynamic statistics supplement optimizer statistics such as table and index block counts, table and join cardinalities (estimated number of rows), join column statistics, and `GROUP BY` statistics. This information helps the optimizer improve plans by making better estimates for predicate cardinality.

Dynamic statistics are beneficial in the following situations:

-   An execution plan is suboptimal because of complex predicates.
    
-   The sampling time is a small fraction of total execution time for the query.
    
-   The query executes many times so that the sampling time is amortized.
    

### Online Statistics Gathering

In some circumstances, DDL and DML operations automatically trigger online statistics gathering.

#### Online Statistics Gathering for Bulk Loads

The database can gather table statistics automatically during the following types of bulk loads: `INSERT INTO ... SELECT` using a direct path insert, and `CREATE TABLE AS SELECT`.

By default, a parallel insert uses a direct path insert. You can force a direct path insert by using the `/*+APPEND*/` hint.

> See Also:
> 
> [Oracle Database Data Warehousing Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DWHSG8382) to learn more about bulk loads

##### Purpose of Online Statistics Gathering for Bulk Loads

Data warehouse applications typically load large amounts of data into the database. For example, a sales data warehouse might load data every day, week, or month.

In releases earlier than Oracle Database 12c, the best practice was to gather statistics manually after a bulk load. However, many applications did not gather statistics after the load because of negligence or because they waited for the maintenance window to initiate collection. Missing statistics are the leading cause of suboptimal execution plans.

Automatic statistics gathering during bulk loads has the following benefits:

-   Improved performance
    
    Gathering statistics during the load avoids an additional table scan to gather table statistics.
    
-   Improved manageability
    
    No user intervention is required to gather statistics after a bulk load.
    

##### Global Statistics During Inserts into Partitioned Tables

When inserting rows into a partitioned table, the database gathers global statistics during the insert.

For example, if `sales` is a partitioned table, and if you run `INSERT INTO sales SELECT`, then the database gathers global statistics. However, the database does not gather partition-level statistics.

Assume a different case in which you use partition-extended syntax to insert rows into a specific partition or subpartition. The database gathers statistics on the partition during the insert. However, the database does not gather global statistics.

Assume that you run `INSERT INTO sales PARTITION (sales_q4_2000) SELECT`. The database gathers statistics during the insert. If the `INCREMENTAL` preference is enabled for `sales`, then the database also gathers a [synopsis](glossary.md) for `sales_q4_2000`. Statistics are immediately available after the insert. However, if you roll back the transaction, then the database automatically deletes statistics gathered during the bulk load.

> See Also:
> 
> -   "[Considerations for Incremental Statistics Maintenance](gathering-optimizer-statistics.md)"
>     
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF01604) for `INSERT` syntax and semantics

##### Histogram Creation After Bulk Loads

After gathering online statistics, the database does not automatically create histograms.

If histograms are required, then after the bulk load Oracle recommends running `DBMS_STATS.GATHER_TABLE_STATS` with `options=>GATHER AUTO`. For example, the following program gathers statistics for the `myt` table:

```
EXEC DBMS_STATS.GATHER_TABLE_STATS(user, 'MYT', options=>'GATHER AUTO');
```

The preceding PL/SQL program only gathers missing or stale statistics. The database does not gather table and basic column statistics collected during the bulk load.

> Note:
> 
> You can set the table preference `options` to `GATHER AUTO` on the tables that you plan to bulk load. In this way, you need not explicitly set the `options` parameter when running `GATHER_TABLE_STATS`.

> See Also:
> 
> -   "[Gathering Schema and Table Statistics](gathering-optimizer-statistics.md)"
>     
> -   [Oracle Database Data Warehousing Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DWHSG-GUID-0C48B004-54C8-48A3-BBF8-6C69BB19F15E) to learn more about bulk loads

##### Restrictions for Online Statistics Gathering for Bulk Loads

In certain cases, bulk loads do not automatically gather optimizer statistics.

Specifically, bulk loads do not gather statistics automatically when any of the following conditions applies to the target table, partition, or subpartition:

-   The object contains data. Bulk loads only gather online statistics automatically when the object is empty.
    
-   It is in an Oracle-owned schema such as `SYS`.
    
-   It is one of the following types of tables: nested table, index-organized table (IOT), external table, or global temporary table defined as `ON COMMIT DELETE ROWS`.
    
    > Note:
    > 
    > The database does gather online statistics automatically for the internal partitions of a [hybrid partitioned table](glossary.md).
    
-   It has a `PUBLISH` preference set to `FALSE`.
    
-   Its statistics are locked.
    
-   It is loaded using a multitable `INSERT` statement.
    

> See Also:
> 
> -   "[Gathering Schema and Table Statistics](gathering-optimizer-statistics.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-CDAA4742-5398-4A64-B871-E39F38D0021F) to learn more about `DBMS_STATS.SET_TABLE_PREFS`

##### User Interface for Online Statistics Gathering for Bulk Loads

By default, the database gathers statistics during bulk loads.

You can enable the feature at the statement level by using the `GATHER_OPTIMIZER_STATISTICS` hint. You can disable the feature at the statement level by using the `NO_GATHER_OPTIMIZER_STATISTICS` hint. For example, the following statement disables online statistics gathering for bulk loads:

```
CREATE TABLE employees2 AS
  SELECT /*+NO_GATHER_OPTIMIZER_STATISTICS*/ * FROM employees
```

> See Also:
> 
> [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF56406) to learn about the `GATHER_OPTIMIZER_STATISTICS` and `NO_GATHER_OPTIMIZER_STATISTICS` hints

#### Online Statistics Gathering for Partition Maintenance Operations

Oracle Database provides analogous support for online statistics during specific partition maintenance operations.

For `MOVE`, `COALESCE`, and `MERGE`, the database maintains global and partition-level statistics as follows:

-   If the partition uses either incremental or non-incremental statistics, then the database makes a direct update to the `BLOCKS` value in the global table statistics. Note that this update is not a statistics gathering operation.
    
-   The database generates fresh statistics for the resulting partition. If incremental statistics are enabled, then the database maintains partition synopses.
    

For `TRUNCATE` or `DROP PARTITION`, the database updates the `BLOCKS` and `NUM_ROWS` values in the global table statistics. The update does not require a gathering statistics operation. The statistics update occurs when either incremental or non-incremental statistics are used.

> Note:
> 
> The database does not maintain partition-level statistics for maintenance operations that have multiple destination segments.

> See Also:
> 
> [Oracle Database VLDB and Partitioning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-A226B597-BCF1-49E2-8284-739A99D3F9ED) to learn more about partition maintenance operations

#### Real-Time Statistics

Oracle Database can automatically gather real-time statistics during conventional DML operations.

> See Also:
> 
> [Oracle Database Licensing Information User Manual](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DBLIC-GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87) for details on which features are supported for different editions and services

##### Purpose of Real-Time Statistics

Online statistics, whether for bulk loads or conventional DML, aim to reduce the possibility of the optimizer being misled by stale statistics.

Oracle Database 12c introduced online statistics gathering for `CREATE TABLE AS SELECT` statements and direct-path inserts. Oracle Database 19c introduces real-time statistics, which extend online support to conventional DML statements. Because statistics can go stale between `DBMS_STATS` jobs, real-time statistics help the optimizer generate more optimal plans.

Whereas bulk load operations gather all necessary statistics, real-time statistics augment rather than replace traditional statistics. For this reason, you must continue to gather statistics regularly using `DBMS_STATS`, preferably using the AutoTask job.

##### How Real-Time Statistics Work

When a DML operation is currently modifying a table, Oracle Database dynamically computes values for the most essential statistics.

Consider a scenario in which a transaction is currently adding tens of thousands of rows to the `oe.orders` table. Real-time statistics keep track of the increasing row count as rows are being inserted. If the optimizer performs a hard parse of a new query, then the optimizer can use the real-time statistics to obtain a more accurate cost estimate.

##### User Interface for Real-Time Statistics

You can use manage and access real-time statistics through PL/SQL packages, data dictionary views, and hints.

OPTIMIZER\_REAL\_TIME\_STATISTICS Initialization Parameter

When the `OPTIMIZER_REAL_TIME_STATISTICS` initialization parameter is set to `TRUE`, Oracle Database automatically gathers real-time statistics during conventional DML operations. The default setting is `FALSE`, which means real-time statistics are disabled.

DBMS\_STATS

By default, `DBMS_STATS` subprograms include real-time statistics. You can also specify parameters to include only these statistics.

Table 10-3 Subprograms for Real-Time Statistics

| Subprogram                                     | Description                                                                                                                                                                                 |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `EXPORT_TABLE_STATS` and `EXPORT_SCHEMA_STATS` | These subprograms enable you to export statistics. By default, the `stat_category` parameter includes real-time statistics. The `REALTIME_STATS` value specifies only real-time statistics. |
| `IMPORT_TABLE_STATS` and `IMPORT_SCHEMA_STATS` | These subprograms enable you to import statistics. By default, the `stat_category` parameter includes real-time statistics. The `REALTIME_STATS` value specifies only real-time statistics. |
| `DELETE_TABLE_STATS` and `DELETE_SCHEMA_STATS` | These subprograms enable you to delete statistics. By default, the `stat_category` parameter includes real-time statistics. The `REALTIME_STATS` value specifies only real-time statistics. |
| `DIFF_TABLE_STATS_IN_STATTAB`                  | This function compares table statistics from two sources. The statistics always include real-time statistics.                                                                               |
| `DIFF_TABLE_STATS_IN_HISTORY`                  | This function compares statistics for a table as of two specified timestamps. The statistics always include real-time statistics.                                                           |

Views

If real-time statistics are available, then you can access them using the views in the following table. Note that partition-level statistics are not supported, so the only table-level views show real-time statistics. The `DBA_*` views have `ALL_*` and `USER_*` versions.

Table 10-4 Views for Real-Time Statistics

| View                     | Description                                                                                                                                                                                                                  |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DBA_TAB_COL_STATISTICS` | This view displays column statistics and histogram information extracted from `DBA_TAB_COLUMNS`. Real-time statistics are indicated by `STATS_ON_CONVENTIONAL_DML` in the `NOTES` column and `SHARED` in the `SCOPE` column. |
| `DBA_TAB_STATISTICS`     | This view displays optimizer statistics for the tables accessible to the current user. Real-time statistics are indicated by `STATS_ON_CONVENTIONAL_DML` in the `NOTES` column and `SHARED` in the `SCOPE` column.           |

Hints

The `NO_GATHER_OPTIMIZER_STATISTICS` hint prevents the collection of real-time statistics.

> See Also:
> 
> -   "[Importing and Exporting Optimizer Statistics](transporting-optimizer-statistics.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-B930CE9B-7461-4691-8AA9-7E424C3C2C8C) to learn about `DBMS_STATS` subprograms
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-40AC6263-089D-4471-B2E2-EBCA15BC4C65) to learn about the `ALL_TAB_COL_STATISTICS` view
>     
> -   [Oracle Database Licensing Information User Manual](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DBLIC-GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87) for details on whether the real-time statistics feature is supported for different editions and services

##### Real-Time Statistics: Example

In this example, a conventional `INSERT` statement triggers the collection of real-time statistics.

This example assumes that the `sh` user has been granted the DBA role, and you have logged in to the database as `sh`. You perform the following steps:

1.  Gather statistics for the `sales` table:
    
    ```
    BEGIN
     DBMS_STATS.GATHER_TABLE_STATS('SH', 'SALES', METHOD_OPT=>'FOR ALL COLUMNS SIZE 2');
    END;
    /
    ```
    
2.  Query the column-level statistics for `sales`:
    
    ```
    SET PAGESIZE 5000
    SET LINESIZE 200
    COL COLUMN_NAME FORMAT a13 
    COL LOW_VALUE FORMAT a14
    COL HIGH_VALUE FORMAT a14
    COL NOTES FORMAT a5
    COL PARTITION_NAME FORMAT a13
    
    SELECT COLUMN_NAME, LOW_VALUE, HIGH_VALUE, SAMPLE_SIZE, NOTES
    FROM   USER_TAB_COL_STATISTICS
    WHERE  TABLE_NAME = 'SALES'
    ORDER BY 1, 5;
    ```
    
    The `Notes` fields are blank, meaning that real-time statistics have not been gathered:
    
    ```
    COLUMN_NAME   LOW_VALUE      HIGH_VALUE     SAMPLE_SIZE NOTES
    ------------- -------------- -------------- ----------- -----
    AMOUNT_SOLD   C10729         C2125349              5594
    CHANNEL_ID    C103           C10A                918843
    CUST_ID       C103           C30B0B                5595
    PROD_ID       C10E           C20231                5593
    PROMO_ID      C122           C20A64              918843
    QUANTITY_SOLD C102           C102                  5593
    TIME_ID       77C60101010101 78650C1F010101        5593
    
    7 rows selected.
    ```
    
3.  Query the table-level statistics for `sales`:
    
    ```
    SELECT NVL(PARTITION_NAME, 'GLOBAL') PARTITION_NAME, NUM_ROWS, BLOCKS, NOTES 
    FROM   USER_TAB_STATISTICS
    WHERE  TABLE_NAME = 'SALES'
    ORDER BY 1, 4;
    ```
    
    The `Notes` fields are blank, meaning that real-time statistics have not been gathered:
    
    ```
    PARTITION_NAM   NUM_ROWS     BLOCKS NOTES
    ------------- ---------- ---------- -----
    GLOBAL            918843       3315
    SALES_1995             0          0
    SALES_1996             0          0
    SALES_H1_1997          0          0
    SALES_H2_1997          0          0
    SALES_Q1_1998      43687        162
    SALES_Q1_1999      64186        227
    SALES_Q1_2000      62197        222
    SALES_Q1_2001      60608        222
    SALES_Q1_2002          0          0
    SALES_Q1_2003          0          0
    SALES_Q2_1998      35758        132
    SALES_Q2_1999      54233        187
    SALES_Q2_2000      55515        197
    SALES_Q2_2001      63292        227
    SALES_Q2_2002          0          0
    SALES_Q2_2003          0          0
    SALES_Q3_1998      50515        182
    SALES_Q3_1999      67138        232
    SALES_Q3_2000      58950        212
    SALES_Q3_2001      65769        242
    SALES_Q3_2002          0          0
    SALES_Q3_2003          0          0
    SALES_Q4_1998      48874        192
    SALES_Q4_1999      62388        217
    SALES_Q4_2000      55984        202
    SALES_Q4_2001      69749        260
    SALES_Q4_2002          0          0
    SALES_Q4_2003          0          0
    
    29 rows selected.
    ```
    
4.  Load 918,843 rows into `sales` by using a conventional `INSERT` statement:
    
    ```
    INSERT INTO sales(prod_id, cust_id, time_id, channel_id, promo_id, 
                      quantity_sold, amount_sold)
      SELECT prod_id, cust_id, time_id, channel_id, promo_id, 
             quantity_sold * 2, amount_sold * 2 
      FROM   sales;
    COMMIT;
    ```
    
5.  Obtain the execution plan from the cursor:
    
    ```
    SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR(format=>'TYPICAL'));
    ```
    
    The plan shows `LOAD TABLE CONVENTIONAL` in Step 1 and `OPTIMIZER STATISTICS GATHERING` in Step 2, which means that the database gathered real-time statistics during the conventional insert:
    
    ```
    ---------------------------------------------------------------------------------------
    |Id| Operation                        | Name|Rows|Bytes|Cost (%CPU)|Time| Pstart|Pstop|
    ---------------------------------------------------------------------------------------
    | 0| INSERT STATEMENT                 |     |    |     |910 (100)|        |     |     |
    | 1|  LOAD TABLE CONVENTIONAL         |SALES|    |     |         |        |     |     |
    | 2|   OPTIMIZER STATISTICS GATHERING |     |918K|  25M|910   (2)|00:00:01|     |     |
    | 3|    PARTITION RANGE ALL           |     |918K|  25M|910   (2)|00:00:01|   1 |  28 |
    | 4|     TABLE ACCESS FULL            |SALES|918K|  25M|910   (2)|00:00:01|   1 |  28 |
    ---------------------------------------------------------------------------------------
    ```
    
6.  Query the column-level statistics for `sales`.
    
    ```
    SET PAGESIZE 5000
    SET LINESIZE 200
    COL COLUMN_NAME FORMAT a13 
    COL LOW_VALUE FORMAT a14
    COL HIGH_VALUE FORMAT a14
    COL NOTES FORMAT a25
    COL PARTITION_NAME FORMAT a13
    
    SELECT COLUMN_NAME, LOW_VALUE, HIGH_VALUE, SAMPLE_SIZE, NOTES
    FROM   USER_TAB_COL_STATISTICS
    WHERE  TABLE_NAME = 'SALES'
    ORDER BY 1, 5;
    ```
    
    Now the `Notes` fields show `STATS_ON_CONVENTIONAL_DML`, meaning that the database gathered real-time statistics during the insert:
    
    ```
    COLUMN_NAME   LOW_VALUE      HIGH_VALUE     SAMPLE_SIZE NOTES
    ------------- -------------- -------------- ----------- -------------------------
    AMOUNT_SOLD   C10729         C224422D              9073 STATS_ON_CONVENTIONAL_DML
    AMOUNT_SOLD   C10729         C2125349              5702
    CHANNEL_ID    C103           C10A                  9073 STATS_ON_CONVENTIONAL_DML
    CHANNEL_ID    C103           C10A                918843
    CUST_ID       C103           C30B0B                9073 STATS_ON_CONVENTIONAL_DML
    CUST_ID       C103           C30B0B                5702
    PROD_ID       C10E           C20231                9073 STATS_ON_CONVENTIONAL_DML
    PROD_ID       C10E           C20231                5701
    PROMO_ID      C122           C20A64                9073 STATS_ON_CONVENTIONAL_DML
    PROMO_ID      C122           C20A64              918843
    QUANTITY_SOLD C102           C103                  9073 STATS_ON_CONVENTIONAL_DML
    QUANTITY_SOLD C102           C102                  5701
    TIME_ID       77C60101010101 78650C1F010101        9073 STATS_ON_CONVENTIONAL_DML
    TIME_ID       77C60101010101 78650C1F010101        5701
    ```
    
    The sample size is 9073, which is roughly 1% of the 918,843 rows inserted. In `QUANTITY_SOLD` and `AMOUNT_SOLD`, the high and low values combine the manually gathered statistics and the real-time statistics.
    
7.  Force the database to write optimizer statistics to the data dictionary.
    
    ```
    EXEC DBMS_STATS.FLUSH_DATABASE_MONITORING_INFO;
    ```
    
8.  Query the table-level statistics for `sales`.
    
    ```
    SELECT NVL(PARTITION_NAME, 'GLOBAL') PARTITION_NAME, NUM_ROWS, BLOCKS, NOTES 
    FROM   USER_TAB_STATISTICS
    WHERE  TABLE_NAME = 'SALES'
    ORDER BY 1, 4;
    ```
    
    The `Notes` field shows that real-time statistics have been gathered at the global level, showing the number of rows as 1,837,686:
    
    ```
    PARTITION_NAM   NUM_ROWS     BLOCKS NOTES
    ------------- ---------- ---------- -------------------------
    GLOBAL           1837686       3315 STATS_ON_CONVENTIONAL_DML
    GLOBAL            918843       3315
    SALES_1995             0          0
    SALES_1996             0          0
    SALES_H1_1997          0          0
    SALES_H2_1997          0          0
    SALES_Q1_1998      43687        162
    SALES_Q1_1999      64186        227
    SALES_Q1_2000      62197        222
    SALES_Q1_2001      60608        222
    SALES_Q1_2002          0          0
    SALES_Q1_2003          0          0
    SALES_Q2_1998      35758        132
    SALES_Q2_1999      54233        187
    SALES_Q2_2000      55515        197
    SALES_Q2_2001      63292        227
    SALES_Q2_2002          0          0
    SALES_Q2_2003          0          0
    SALES_Q3_1998      50515        182
    SALES_Q3_1999      67138        232
    SALES_Q3_2000      58950        212
    SALES_Q3_2001      65769        242
    SALES_Q3_2002          0          0
    SALES_Q3_2003          0          0
    SALES_Q4_1998      48874        192
    SALES_Q4_1999      62388        217
    SALES_Q4_2000      55984        202
    SALES_Q4_2001      69749        260
    SALES_Q4_2002          0          0
    SALES_Q4_2003          0          0
    ```
    
9.  Query the `quantity_sold` column:
    
    ```
    SELECT COUNT(*) FROM sales WHERE quantity_sold > 50;
    ```
    
10.  Obtain the execution plan from the cursor:
     
     ```
     SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR(format=>'TYPICAL'));
     ```
     
     The `Note` field shows that the query used the real-time statistics.
     
     ```
     Plan hash value: 3519235612
     
     ------------------------------------------------------------------------
     |Id| Operation           |Name|Rows|Bytes|Cost (%CPU)|Time|Pstart|Pstop|
     ------------------------------------------------------------------------
     | 0| SELECT STATEMENT     |       |    |   |921 (100)|        |   |    |
     | 1|  SORT AGGREGATE      |       |   1|  3|         |        |   |    |
     | 2|   PARTITION RANGE ALL|       |   1|  3|921   (3)|00:00:01| 1 | 28 |
     |*3|    TABLE ACCESS FULL | SALES |   1|  3|921   (3)|00:00:01| 1 | 28 |
     ------------------------------------------------------------------------
     
     Predicate Information (identified by operation id):
     ---------------------------------------------------
     
        3 - filter("QUANTITY_SOLD">50)
     
     Note
     -----
        - dynamic statistics used: stats for conventional DML
     ```
     

> See Also:
> 
> Oracle Database Reference to learn about [`USER_TAB_COL_STATISTICS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-4FF4364B-29D0-4365-AA0F-ABD17CE298EC)and [`USER_TAB_STATISTICS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-736A4F76-14F0-4CDD-93A0-33B59B103A0B).
