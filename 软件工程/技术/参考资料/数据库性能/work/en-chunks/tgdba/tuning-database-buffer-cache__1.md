## Using the V$DB\_CACHE\_ADVICE View for Individual Buffer Pools

As with the default buffer pool, you can use `V$DB_CACHE_ADVICE` view to assist in cache sizing of other pools. After estimating the initial cache size and running a representative workload, query the `V$DB_CACHE_ADVICE` view for the pool you want to use.

For more information about using the `V$DB_CACHE_ADVICE` view, see "[Using the V$DB\_CACHE\_ADVICE View](tuning-database-buffer-cache.md)".

[Example 13-2](tuning-database-buffer-cache.md) shows a query of this view that queries data from the `KEEP` pool:

Example 13-2 Querying the V$DB\_CACHE\_ADVICE View for the KEEP Pool

```
SELECT size_for_estimate, buffers_for_estimate, estd_physical_read_factor, 
       estd_physical_reads
  FROM V$DB_CACHE_ADVICE
 WHERE name = 'KEEP'
   AND block_size = (SELECT value FROM V$PARAMETER WHERE name = 'db_block_size')
   AND advice_status = 'ON';
```

## Calculating the Buffer Pool Hit Ratio for Individual Buffer Pools

The data in the `V$SYSSTAT` view reflects the logical and physical reads for all buffer pools within one set of statistics. To determine the hit ratio for the buffer pools individually, query the `V$BUFFER_POOL_STATISTICS` view. This view maintains statistics on the number of logical reads and writes for each pool.

> See Also:
> 
> -   "[Calculating the Buffer Cache Hit Ratio](tuning-database-buffer-cache.md)" for more information about calculating hit ratios
>     
> -   [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-1E914318-C648-4A72-9AA9-711F8CAA92FB) for more information about `V$BUFFER_POOL_STATISTICS` view

The following query calculates the hit ratio using the `V$BUFFER_POOL_STATISTICS` view.

Example 13-3 Querying the V$BUFFER\_POOL\_STATISTICS View

```
SELECT name, physical_reads, db_block_gets, consistent_gets,
       1 - (physical_reads / (db_block_gets + consistent_gets)) "Hit Ratio"
  FROM V$BUFFER_POOL_STATISTICS;
```

## Examining the Buffer Cache Usage Pattern

The `V$BH` view shows the data object ID of all blocks that currently reside in the SGA. To determine which segments have many buffers in the pool, use this view to examine the buffer cache usage pattern. You can either examine the buffer cache usage pattern for all segments or a specific segment, as described in the following sections:

-   [Examining the Buffer Cache Usage Pattern for All Segments](tuning-database-buffer-cache.md)
    
-   [Examining the Buffer Cache Usage Pattern for a Specific Segment](tuning-database-buffer-cache.md)
    

### Examining the Buffer Cache Usage Pattern for All Segments

One method to determine which segments have many buffers in the pool is to query the number of blocks for all segments that reside in the buffer cache at a given time. Depending on buffer cache size, this might require a lot of sort space.

[Example 13-4](tuning-database-buffer-cache.md) shows a query that counts the number of blocks for all segments.

Example 13-4 Querying the Number of Blocks for All Segments

```
COLUMN object_name FORMAT A40
COLUMN number_of_blocks FORMAT 999,999,999,999

SELECT o.object_name, COUNT(*) number_of_blocks
  FROM DBA_OBJECTS o, V$BH bh
 WHERE o.data_object_id = bh.OBJD
   AND o.owner != 'SYS'
 GROUP BY o.object_Name
 ORDER BY COUNT(*);
```

The output of this query might look like the following:

```
OBJECT_NAME                              NUMBER_OF_BLOCKS
---------------------------------------- ----------------
OA_PREF_UNIQ_KEY                                        1
SYS_C002651                                             1
..
DS_PERSON                                              78
OM_EXT_HEADER                                         701
OM_SHELL                                            1,765
OM_HEADER                                           5,826
OM_INSTANCE                                        12,644
```

### Examining the Buffer Cache Usage Pattern for a Specific Segment

Another method to determine which segments have many buffers in the pool is to calculate the percentage of the buffer cache used by an individual object at a given time.

To calculate the percentage of the buffer cache used by an individual object:

1.  Find the Oracle Database internal object number of the segment by querying the `DBA_OBJECTS` view:
    
    ```
    SELECT data_object_id, object_type
    FROM DBA_OBJECTS 
    WHERE object_name = UPPER('segment_name');
    ```
    
    Because two objects can have the same name (if they are different types of objects), use the `OBJECT_TYPE` column to identify the object of interest.
    
2.  Find the number of buffers in the buffer cache for `SEGMENT_NAME`:
    
    ```
    SELECT COUNT(*) buffers
    FROM V$BH
    WHERE objd = data_object_id_value;
    ```
    
    For `data_object_id_value`, use the value of `DATA_OBJECT_ID` from the previous step.
    
3.  Find the number of buffers in the database instance:
    
    ```
    SELECT name, block_size, SUM(buffers)
    FROM V$BUFFER_POOL
    GROUP BY name, block_size
    HAVING SUM(buffers) > 0;
    ```
    
4.  Calculate the ratio of buffers to total buffers to obtain the percentage of the cache currently used by `SEGMENT_NAME`:
    
    ```
    % cache used by segment_name = [buffers(Step2)/total buffers(Step3)]
    ```
    

> Note:
> 
> This method works only for a single segment. For a partitioned object, run the query for each partition.

## Configuring the KEEP Pool

The purpose of the `KEEP` buffer pool is to retain objects in memory, thus avoiding I/O operations. Each object kept in memory results in a trade-off. It is more beneficial to keep frequently-accessed blocks in the cache. Avoid retaining infrequently-used blocks in the cache, as this results in less space for other, more active blocks

If there are certain segments in your application that are referenced frequently, then consider storing the blocks from those segments in the `KEEP` buffer pool. Typical segments that are kept in the `KEEP` pool are small, frequently-used reference tables. To determine which tables are candidates, check the number of blocks from candidate tables by querying the `V$BH` view, as described in "[Examining the Buffer Cache Usage Pattern](tuning-database-buffer-cache.md)".

To configure the KEEP pool:

1.  Compute an approximate size for the `KEEP` buffer pool.
    
    The size of the `KEEP` buffer pool depends on the objects to be kept in the buffer cache. To estimate its size, add the blocks used by all objects assigned to this pool.
    
    If you gathered statistics on the segments, query `DBA_TABLES.BLOCKS` and `DBA_TABLES`.`EMPTY_BLOCKS` to determine the number of blocks used.
    
2.  Taking two snapshots of system performance at different times.
    
    Query data from the `KEEP` pool for each snapshot using the `V$DB_CACHE_ADVICE` view, as described in "[Using the V$DB\_CACHE\_ADVICE View for Individual Buffer Pools](tuning-database-buffer-cache.md)".
    
3.  Subtract the more recent values for `physical` `reads`, `block` `gets`, and `consistent` `gets` from the older values, and use the results to calculate the hit ratio.
    
    A buffer pool hit ratio of 100% may not be optimal. Oftentimes, you can decrease the size of the `KEEP` buffer pool and still maintain a sufficiently high hit ratio. Allocate blocks removed from the `KEEP` buffer pool to other buffer pools.
    
4.  Allocate memory to the `KEEP` buffer pool by setting the value of the `DB_KEEP_CACHE_SIZE` parameter to the required size.
    
    The memory for the `KEEP` pool is not a subset of the default pool.
    

> Note:
> 
> If an object grows in size, then it might no longer fit in the `KEEP` buffer pool. You will begin to lose blocks out of the cache.

## Configuring the RECYCLE Pool

You can configure a `RECYCLE` buffer pool for blocks belonging to those segments that you do not want to keep in memory. The purpose of the `RECYCLE` pool is to retain segments that are scanned rarely or are not referenced frequently. If an application randomly accesses the blocks of a very large object, then it is unlikely for a block stored in the buffer pool to be reused before it is aged out. This is true regardless of the size of the buffer pool (given the constraint of the amount of available physical memory). Consequently, the object's blocks do not need to be cached; the cache buffers can be allocated to other objects.

Do not discard blocks from memory too quickly. If the buffer pool is too small, then blocks can age out of the cache before the transaction or SQL statement completes its execution. For example, an application might select a value from a table, use the value to process some data, and then update the record. If the block is removed from the cache after the `SELECT` statement, then it must be read from disk again to perform the update. The block should be retained for the duration of the user transaction.

To configure the RECYCLE POOL:

-   Allocate memory to the `RECYCLE` buffer pool by setting the value of the `DB_RECYCLE_CACHE_SIZE` parameter to the required size.
    
    The memory for the `RECYCLE` pool is not a subset of the default pool.
    

# Configuring the Redo Log Buffer

Server processes making changes to data blocks in the buffer cache generate redo data into the log buffer. The log writer process (LGWR) begins writing to copy entries from the redo log buffer to the online redo log if any of the following conditions are true:

-   The redo log buffer becomes at least one-third full
    
-   LGWR is posted by a server process performing a `COMMIT` or `ROLLBACK`
    
-   A database writer process (DBWR) posts LGWR to do so
    

When LGWR writes redo entries from the redo log buffer to a redo log file or disk, user processes can copy new entries over the entries in memory that are written to disk, as illustrated in the following figure.

Figure 13-2 Redo Log Buffer

![alt=Description of Figure 13-2 follows](.img/tgdba_figure_132_redo_log_buffer.png)  
[Description of "Figure 13-2 Redo Log Buffer"](img_text/figure_132_redo_log_buffer.md)

LGWR attempts to write fast enough to ensure that space is available in the redo log buffer for new entries, even if it is frequently accessed. Having a larger redo log buffer makes it more likely that there is space for new entries, and also enables LGWR to efficiently process redo records. On a system with large updates, if the redo log buffer is too small, LGWR will continuously flush redo to disk so that it remains two-thirds empty.

On systems with fast processors and relatively slow disks, the processors might be filling the rest of the redo log buffer in the time it takes the redo log writer to move a portion of the redo log buffer to disk. In this situation, a larger redo log buffer can temporarily mask the effects of slower disks. Alternatively, consider either improving:

-   The checkpointing or archiving process
    
-   The performance of LGWR by moving all online logs to fast raw devices
    

To improve the performance of the redo log buffer, ensure that you are:

-   Batching commit operations for batch jobs, so that LGWR is able to write redo log entries efficiently
    
-   Using `NOLOGGING` operations when loading large quantities of data
    

This section describes how to configure the redo log buffer and contains the following topics:

-   [Sizing the Redo Log Buffer](tuning-database-buffer-cache.md)
    
-   [Using Redo Log Buffer Statistics](tuning-database-buffer-cache.md)
    

## Sizing the Redo Log Buffer

The default size of the redo log buffer is calculated as follows:

```
MAX(0.5M, (128K * number of cpus))
```

Applications that insert, modify, or delete large volumes of data may require changing the default size of the redo log buffer. Oracle recommends setting the redo log buffer size to minimum of 8 MB. Set it to a minimum of 64 MB for databases using flashback functionality and having 4GB or higher SGAs. Set it to a minimum of 256 MB if you are using Oracle Data Guard with asynchronous redo transport and have a high redo generation rate.

To determine if the size of the redo log buffer is too small, monitor the redo log buffer statistics, as described in "[Using Redo Log Buffer Statistics](tuning-database-buffer-cache.md)". You can also check if the `log` `buffer` `space` wait event is a significant factor in the wait time for the database instance. If it is not, then the log buffer size is most likely adequately-sized.

To size the redo log buffer:

-   Set the size of the redo log buffer by setting the value of the `LOG_BUFFER` initialization parameter to the required size.
    
    The value of this parameter is expressed in bytes.
    
    > Note:
    > 
    > The size of the redo log buffer cannot be modified after instance startup.
    

## Using Redo Log Buffer Statistics

The `REDO` `BUFFER` `ALLOCATION` `RETRIES` statistic reflects the number of times a user process waits for space in the redo log buffer. This statistic can be queried using the `V$SYSSTAT` performance view.

You should monitor the `redo buffer allocation retries` statistic over a period while the application is running. The value of this statistic should be near zero over an interval. If this value increases consistently, then it means user processes had to wait for space in the redo log buffer to become available. The wait can be caused by the redo log buffer being too small or by checkpointing. In this case, consider one of the following options:

-   Increase the size of the redo log buffer, as described in "[Sizing the Redo Log Buffer](tuning-database-buffer-cache.md)"
    
-   Improve the checkpointing or archiving process
    

[Example 13-5](tuning-database-buffer-cache.md) shows a query of the `V$SYSSTAT` view for this statistic.

Example 13-5 Querying the V$SYSSTAT View

```
SELECT name, value
  FROM V$SYSSTAT
 WHERE name = 'redo buffer allocation retries';
```

# Configuring the Database Caching Mode

Starting with Oracle Database 12c Release 1 (12.1.0.2), there are two database caching modes: the default database caching mode used in previous versions of Oracle Database, and the force full database caching mode that is new to this release. In default caching mode, Oracle Database does not always cache the underlying data when a user queries a large table. In force full database caching mode, Oracle Database assumes that the buffer cache is large enough to cache the full database and tries to cache all the blocks that are accessed by queries.

This section contains the following topics:

-   [Default Database Caching Mode](tuning-database-buffer-cache.md)
    
-   [Force Full Database Caching Mode](tuning-database-buffer-cache.md)
    
-   [Determining When to Use Force Full Database Caching Mode](tuning-database-buffer-cache.md)
    
-   [Verifying the Database Caching Mode](tuning-database-buffer-cache.md)
    

> Note:
> 
> Force full database caching mode is available starting with Oracle Database 12c Release 1 (12.1.0.2).

## Default Database Caching Mode

By default, Oracle Database uses the default database caching mode when performing full table scans. In default caching mode, Oracle Database does not always cache the underlying data when a user queries a large table, because doing so might remove more useful data from the buffer cache.

If the Oracle Database instance determines that there is enough space to cache the full database in the buffer cache and that it would be beneficial to do so, then the instance automatically caches the full database in the buffer cache.

If the Oracle Database instance determines that there is not enough space to cache the full database in the buffer cache, then:

-   Smaller tables are loaded into memory only when the table size is less than 2 percent of the buffer cache size.
    
-   For medium tables, Oracle Database analyzes the interval between the last table scan and the aging timestamp of the buffer cache. If the size of the table reused in the last table scan is greater than the remaining buffer cache size, then the table is cached.
    
-   Large tables are typically not loaded into memory, unless if you explicitly declare the table for the KEEP buffer pool.
    

> Note:
> 
> In default caching mode, Oracle Database instance does not cache `NOCACHE` LOBs in the buffer cache.

> See Also:
> 
> [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT94672) for information about the default database caching mode

## Force Full Database Caching Mode

As more memory is added to a database, buffer cache sizes may continually grow. In some cases, the size of the buffer cache may become so large that the entire database can fit into memory. The ability to cache an entire database in memory can drastically improve database performance when performing full table scans or accessing LOBs.

In force full database caching mode, Oracle Database caches the entire database in memory when the size of the database is smaller than the database buffer cache size. All data files, including `NOCACHE` LOBs and LOBS that use SecureFiles, are loaded into the buffer cache as they are being accessed.

> See Also:
> 
> -   [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT94675)
>     
> -   [Oracle Database Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN14235)

## Determining When to Use Force Full Database Caching Mode

To improve database performance for table scans and LOB data access, especially for workloads that are limited by I/O throughput or response time, consider using force full database caching mode whenever the size of the database buffer cache is greater than the size of the database.

Consider using force full database caching mode in the following situations:

-   The logical database size (or actual used space) is smaller than the individual buffer cache of each database instance in an Oracle RAC environment. This is applicable for non-Oracle RAC database as well.
    
-   The logical database size is smaller than 80% of the combined buffer cache sizes of all the database instances for well-partitioned workloads (by instance access) in an Oracle RAC environment.
    
-   The database uses SGA\_TARGET or MEMORY\_TARGET.
    
-   The `NOCACHE` LOBs need to be cached. The `NOCACHE` LOBs are never cached unless force full database caching is used.
    

For the first three situations, you should monitor the system performance periodically to verify that the performance figures are according to your expectations.

When one Oracle RAC database instance uses force full database caching mode, then all the other database instances in the Oracle RAC environment will also use force full database caching mode.

In a multitenant environment, force full database caching mode applies to the entire container database (CDB), including all of its pluggable databases (PDBs).

## Verifying the Database Caching Mode

By default, Oracle Database runs in the default database caching mode.

To verify if force full database caching mode is enabled:

-   Query the `V$DATABASE` view as shown:
    
    ```
    SELECT FORCE_FULL_DB_CACHING FROM V$DATABASE;
    ```
    
    If the query returns a value of `YES`, then force full database caching mode is enabled on the database. If the query returns a value of `NO`, then force full database caching mode is disabled and the database is in default database caching mode.
    
    > Note:
    > 
    > To enable force full database caching mode, use the following `ALTER DATABASE` command:
    > 
    > ```
    > ALTER DATABASE FORCE FULL DATABASE CACHING;
    > ```
    

> See Also:
> 
> -   [Oracle Database Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN14235) for more information about enabling and disabling force full database caching mode
>     
> -   [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN30047) for more information about the `V$DATABASE` view
