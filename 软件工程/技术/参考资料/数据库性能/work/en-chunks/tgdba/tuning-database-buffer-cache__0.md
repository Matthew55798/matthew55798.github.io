This chapter describes how to tune the database buffer cache. If you are using automatic memory management to manage the database memory on your system, there is no need to manually tune the memory caches described in this chapter.

This chapter contains the following topics:

-   [About the Database Buffer Cache](tuning-database-buffer-cache.md)
    
-   [Configuring the Database Buffer Cache](tuning-database-buffer-cache.md)
    
-   [Configuring Multiple Buffer Pools](tuning-database-buffer-cache.md)
    
-   [Configuring the Redo Log Buffer](tuning-database-buffer-cache.md)
    
-   [Configuring the Database Caching Mode](tuning-database-buffer-cache.md)
    

# About the Database Buffer Cache

For many types of operations, Oracle Database uses the buffer cache to store data blocks read from disk. Oracle Database bypasses the buffer cache for particular operations, such as sorting and parallel reads.

To use the database buffer cache effectively, tune SQL statements for the application to avoid unnecessary resource consumption. To meet this goal, verify that frequently executed SQL statements and SQL statements that perform many buffer gets are well-tuned.

When using parallel query, consider configuring the database to use the database buffer cache instead of performing direct reads into the Program Global Area (PGA). This configuration may be appropriate when the system has a large amount of memory.

> See Also:
> 
> -   [Oracle Database SQL Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TGSQL-GUID-B653E5F3-F078-4BBC-9516-B892960046A2) for information about tuning SQL statements
>     
> -   [Oracle Database VLDB and Partitioning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=VLDBG010) for information about parallel execution

# Configuring the Database Buffer Cache

When configuring a new database instance, it is impossible to know the correct size for the buffer cache. Typically, a database administrator makes a first estimate for the cache size, then runs a representative workload on the instance and examines the relevant statistics to see whether the cache is under-configured or over-configured.

This section describes how to configure the database buffer cache. If you are using automatic shared memory management to configure the Shared Global Area (SGA), there is no need to manually tune the database buffer cache as described in this section.

This section contains the following topics:

-   [Using the V$DB\_CACHE\_ADVICE View](tuning-database-buffer-cache.md)
    
-   [Calculating the Buffer Cache Hit Ratio](tuning-database-buffer-cache.md)
    
-   [Interpreting the Buffer Cache Hit Ratio](tuning-database-buffer-cache.md)
    
-   [Increasing Memory Allocated to the Database Buffer Cache](tuning-database-buffer-cache.md)
    
-   [Reducing Memory Allocated to the Database Buffer Cache](tuning-database-buffer-cache.md)
    

## Using the V$DB\_CACHE\_ADVICE View

The `V$DB_CACHE_ADVICE` view shows the simulated miss rates for a range of potential buffer cache sizes. This view assists in cache sizing by providing information that predicts the number of physical reads for each potential cache size. The data also includes a physical read factor, which is a factor by which the current number of physical reads is estimated to change if the buffer cache is resized to a given value.

However, physical reads do not necessarily indicate disk reads in Oracle Database, because physical reads may be accomplished by reading from the file system cache. Hence, the relationship between successfully finding a block in the cache and the size of the cache is not always a smooth distribution. When sizing the buffer pool, avoid using additional buffers that do not contribute (or contribute very little) to the cache hit ratio.

The following figure illustrates the relationship between physical I/O ratio and buffer cache size.

Figure 13-1 Physical I/O Ratio and Buffer Cache Size

![alt=Description of Figure 13-1 follows](.img/tgdba_figure_131_physical_io_ratio_and_buffer_cache_size.png)  
[Description of "Figure 13-1 Physical I/O Ratio and Buffer Cache Size"](img_text/figure_131_physical_io_ratio_and_buffer_cache_size.md)

Examining the example illustrated in the above figure leads to the following observations:

-   As the number of buffers increases, the physical I/O ratio decreases.
    
-   The decrease in the physical I/O between points A and B and points B and C is not smooth, as indicated by the dotted line in the graph.
    
-   The benefit from increasing buffers from point A to point B is considerably higher than from point B to point C.
    
-   The benefit from increasing buffers decreases as the number of buffers increases.
    

There is some overhead associated with using this advisory view. When the advisory is enabled, there is a small increase in CPU usage, because additional bookkeeping is required. To reduce both the CPU and memory overhead associated with bookkeeping, Oracle Database uses sampling to gather cache advisory statistics. Sampling is not used if the number of buffers in a buffer pool is small to begin with.

To use the V$DB\_CACHE\_ADVICE view:

1.  Set the value of the `DB_CACHE_ADVICE` initialization parameter to `ON`.
    
    This enables the advisory view. The `DB_CACHE_ADVICE` parameter is dynamic, so the advisory can be enabled and disabled dynamically to enable you to collect advisory data for a specific workload.
    
2.  Run a representative workload on the database instance.
    
    Allow the workload to stabilize before querying the `V$DB_CACHE_ADVICE` view.
    
3.  Query the `V$DB_CACHE_ADVICE` view.
    

The following example shows a query of this view that returns the predicted I/O requirement for the default buffer pool for various cache sizes.

```
COLUMN size_for_estimate          FORMAT 999,999,999,999 heading 'Cache Size (MB)'
COLUMN buffers_for_estimate       FORMAT 999,999,999 heading 'Buffers'
COLUMN estd_physical_read_factor  FORMAT 999.90 heading 'Estd Phys|Read Factor'
COLUMN estd_physical_reads        FORMAT 999,999,999 heading 'Estd Phys| Reads'

SELECT size_for_estimate, buffers_for_estimate, estd_physical_read_factor,
       estd_physical_reads
FROM   V$DB_CACHE_ADVICE
WHERE  name = 'DEFAULT'
  AND  block_size = (SELECT value FROM V$PARAMETER WHERE name = 'db_block_size')
  AND  advice_status = 'ON';
```

The output of this query might look like the following:

```
Estd Phys    Estd Phys
 Cache Size (MB)      Buffers Read Factor        Reads
---------------- ------------ ----------- ------------
              30        3,802       18.70  192,317,943      10% of Current Size 
              60        7,604       12.83  131,949,536
              91       11,406        7.38   75,865,861
             121       15,208        4.97   51,111,658
             152       19,010        3.64   37,460,786
             182       22,812        2.50   25,668,196
             212       26,614        1.74   17,850,847
             243       30,416        1.33   13,720,149
             273       34,218        1.13   11,583,180
             304       38,020        1.00   10,282,475      Current Size 
             334       41,822         .93    9,515,878
             364       45,624         .87    8,909,026
             395       49,426         .83    8,495,039
             424       53,228         .79    8,116,496
             456       57,030         .76    7,824,764
             486       60,832         .74    7,563,180
             517       64,634         .71    7,311,729
             547       68,436         .69    7,104,280
             577       72,238         .67    6,895,122
             608       76,040         .66    6,739,731      200% of Current Size
```

In this example, the output shows that if the cache was 212 MB instead of the current size of 304 MB, the estimated number of physical reads would increase by a factor of 1.74, or 74%. Hence, it is not advisable to decrease the cache size to 212MB.

However, increasing the cache size to 334MB may potentially decrease reads by a factor of .93, or 7%. If an additional 30MB memory is available on the system and the value of the `SGA_MAX_SIZE` parameter allows for the increment, it is advisable to increase the default buffer cache pool size to 334MB.

## Calculating the Buffer Cache Hit Ratio

The buffer cache hit ratio calculates how often a requested block has been found in the buffer cache without requiring disk access. This ratio is computed using data selected from the `V$SYSSTAT` performance view. Use the buffer cache hit ratio to verify the physical I/O as predicted by the `V$DB_CACHE_ADVICE` view.

[Table 13-1](tuning-database-buffer-cache.md) lists the statistics from the `V$SYSSTAT` view used to calculate the buffer cache hit ratio.

Table 13-1 Statistics for Calculating the Buffer Cache Hit Ratio

| Statistic                    | Description                                                                        |
| ---------------------------- | ---------------------------------------------------------------------------------- |
| `consistent gets from cache` | Number of times a consistent read was requested for a block from the buffer cache. |
| `db block gets from cache`   | Number of times a `CURRENT` block was requested from the buffer cache.             |
| `physical reads cache`       | Total number of data blocks read from disk into buffer cache.                      |

[Example 13-1](tuning-database-buffer-cache.md) shows a query of this view.

Example 13-1 Querying the V$SYSSTAT View

```
SELECT name, value
FROM V$SYSSTAT
WHERE name IN ('db block gets from cache', 'consistent gets from cache', 
'physical reads cache');
```

In this example, the query is simplified by using values selected directly from the `V$SYSSTAT` view, rather than over an interval. It is recommended to calculate the delta of these statistics over an interval while the application is running, then use these delta values to determine the buffer cache hit ratio. For information about collecting statistics over an interval, see [Automatic Performance Diagnostics](automatic-performance-diagnostics.md) .

Using the values from the output of this query, calculate the hit ratio for the buffer cache using the following formula:

```
1 - (('physical reads cache') / ('consistent gets from cache' + 
'db block gets from cache'))
```

> See Also:
> 
> [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-250136E5-E07E-4A78-9F67-28C0D3C6E922) for information about the `V$SYSSTAT` view

## Interpreting the Buffer Cache Hit Ratio

Before deciding whether to increase or decrease the buffer cache size, you should first examine the buffer cache hit ratio.

A low cache hit ratio does not necessarily imply that increasing the size of the buffer cache will benefit performance. Moreover, a high cache hit ratio may wrongly indicate that the buffer cache is adequately sized for the workload.

To interpret the buffer cache hit ratio, consider the following factors:

-   Avoid repeated scanning of frequently accessed data by performing the processing in a single pass or by optimizing the SQL statement.
    
    Repeated scanning of the same large table or index can artificially inflate a low cache hit ratio. Examine frequently executed SQL statements with a large number of buffer gets, to ensure that the execution plans for these SQL statements are optimal.
    
-   Avoid requerying the same data by caching frequently accessed data in the client program or middle tier.
    
-   In large databases running OLTP applications, many rows are accessed only once (or never). Hence, there is no purpose in keeping the block in memory following its use.
    
-   Do not continuously increase the buffer cache size.
    
    Continuous increases of the buffer cache size have no effect if the database is performing full table scans or operations that do not use the buffer cache.
    
-   Consider poor hit ratios when large full table scans are occurring.
    
    Database blocks accessed during a long full table scan are placed on the tail end of the Least Recently Used (LRU) list and not on the head of the list. Therefore, the blocks age out faster than blocks read when performing indexed lookups or small table scans.
    
    > Note:
    > 
    > Short table scans are scans performed on tables under a certain size threshold. The definition of a small table is the maximum of 2% of the buffer cache or 20, whichever is bigger.
    

## Increasing Memory Allocated to the Database Buffer Cache

If the cache hit ratio is low and your application is tuned to avoid performing full table scans, consider increasing the size of the buffer cache. If possible, resize the buffer pools dynamically, rather than shutting down the instance to perform this change.

To increase the size of the database buffer cache:

1.  Set the value of the `DB_CACHE_ADVICE` initialization parameter to `ON`.
    
2.  Allow the buffer cache statistics to stabilize.
    
3.  Examine the advisory data in the `V$DB_CACHE_ADVICE` view to determine the next increment required to significantly decrease the amount of physical I/O performed, as described in "[Using the V$DB\_CACHE\_ADVICE View](tuning-database-buffer-cache.md)".
    
4.  If it is possible to allocate the extra memory required to the buffer cache without causing the system to page, then allocate this memory.
    
5.  To increase the amount of memory allocated to the buffer cache, increase the value of the `DB_CACHE_SIZE` initialization parameter.
    
    The `DB_CACHE_SIZE` parameter specifies the size of the default cache for the database's standard block size. To create and use tablespaces with block sizes other than the database's standard block sizes (such as for transportable tablespaces), configure a separate cache for each block size used. Use the `DB_nK_CACHE_SIZE` parameter to configure the nonstandard block size needed (where `n` is 2, 4, 8, 16 or 32 and not the standard block size).
    

> Note:
> 
> -   The process of choosing a cache size is the same, regardless of whether the cache is the default standard block size cache, the `KEEP` or `RECYCLE` cache, or a nonstandard block size cache.
>     
> -   When the cache is resized significantly (greater than 20%), the old cache advisory value is discarded and the cache advisory is set to the new size. Otherwise, the old cache advisory value is adjusted to the new size by the interpolation of existing values.

> See Also:
> 
> For more information about the `DB_nK_CACHE_SIZE` parameter, see:
> 
> -   [Oracle Database Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN-GUID-A789CECE-226C-4280-8BC4-39F064036965)
>     
> -   [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-025ECEB2-E535-49D2-9721-268E3925FE09)

## Reducing Memory Allocated to the Database Buffer Cache

If the cache hit ratio is high, then the buffer cache is likely large enough to store the most frequently accessed data. If this is the case and memory is required for another memory structure, consider reducing the size of the buffer cache.

To reduce the size of the database buffer cache:

1.  Examine the advisory data in the `V$DB_CACHE_ADVICE` view to determine if decreasing the size of the buffer cache will significantly increase the number of physical I/Os, as described in "[Using the V$DB\_CACHE\_ADVICE View](tuning-database-buffer-cache.md)".
    
2.  To reduce the amount of memory allocated to the buffer cache, decrease the value of the `DB_CACHE_SIZE` initialization parameter.
    

# Configuring Multiple Buffer Pools

For most systems, a single default buffer pool is generally adequate. However, database administrators with detailed knowledge of an application's buffer pool may benefit from configuring multiple buffer pools.

For segments that have atypical access patterns, consider storing blocks from these segments in two separate buffer pools: the `KEEP` pool and the `RECYCLE` pool. A segment's access pattern may be atypical if it is constantly accessed (sometimes referred to as hot) or infrequently accessed (such as a large segment that is accessed by a batch job only once a day).

Using multiple buffer pools enables you to address these irregularities. You can use the `KEEP` pool to maintain frequently accessed segments in the buffer cache, and the `RECYCLE` pool to prevent objects from consuming unnecessary space in the buffer cache. When an object is associated with a buffer cache, all blocks from that object are placed in that cache. Oracle Database maintains a `DEFAULT` buffer pool for objects that are not assigned to a specific buffer pool. The default buffer pool size is determined by the `DB_CACHE_SIZE` initialization parameter. Each buffer pool uses the same LRU replacement policy. For example, if the `KEEP` pool is not large enough to store all of the segments allocated to it, then the oldest blocks age out of the cache.

By allocating objects to appropriate buffer pools, you can:

-   Reduce or eliminate I/Os
    
-   Isolate or limit an object to a separate cache
    

This section describes how to configure multiple buffer pools and contains the following topics:

-   [Considerations for Using Multiple Buffer Pools](tuning-database-buffer-cache.md)
    
-   [Using Multiple Buffer Pools](tuning-database-buffer-cache.md)
    
-   [Using the V$DB\_CACHE\_ADVICE View for Individual Buffer Pools](tuning-database-buffer-cache.md)
    
-   [Calculating the Buffer Pool Hit Ratio for Individual Buffer Pools](tuning-database-buffer-cache.md)
    
-   [Examining the Buffer Cache Usage Pattern](tuning-database-buffer-cache.md)
    
-   [Configuring the KEEP Pool](tuning-database-buffer-cache.md)
    
-   [Configuring the RECYCLE Pool](tuning-database-buffer-cache.md)
    

## Considerations for Using Multiple Buffer Pools

When using multiple buffer pools, take the following considerations into account:

-   [Random Access to Large Segments](tuning-database-buffer-cache.md)
    
-   [Oracle Real Application Cluster Instances](tuning-database-buffer-cache.md)
    

### Random Access to Large Segments

A problem may occur with an LRU aging method when a very large segment (compared to the size of the buffer cache) is accessed with a large or unbounded index range scan. Any single segment that accounts for a substantial portion (more than 10%) of nonsequential physical reads can be considered very large. Random reads to a large segment may cause buffers that contain data for other segments to be aged out of the cache. The large segment ends up consuming a large percentage of the buffer cache, but it does not benefit from the cache.

Very frequently accessed segments are not affected by large segment reads because their buffers are warmed frequently enough that they do not age out of the buffer cache. However, the problem affects warm segments that are not accessed frequently enough to survive the buffer aging caused by the large segment reads. There are three options for solving this problem:

-   If the object accessed is an index, determine whether the index is selective. If not, tune the SQL statement to use a more selective index.
    
-   If the SQL statement is tuned, move the large segment into a separate `RECYCLE` cache so it does not affect the other segments. The `RECYCLE` cache should be smaller than the `DEFAULT` buffer pool, and it should reuse buffers more quickly.
    
-   Alternatively, consider moving the small, warm segments into a separate `KEEP` cache that is not used for large segments. Size the `KEEP` cache to minimize misses in the cache. You can make the response times for specific queries more predictable by storing the segments accessed by the queries in the `KEEP` cache to ensure that they do not age out.
    

### Oracle Real Application Cluster Instances

In an Oracle Real Application Cluster (Oracle RAC) environment, consider creating multiple buffer pools for each database instance. It is not necessary to define the same set of buffer pools for each instance of the database. Among instances, the buffer pools can be different sizes or undefined. Tune each instance according to the application requirements for that instance.

## Using Multiple Buffer Pools

To define a default buffer pool for an object, use the `BUFFER_POOL` keyword of the `STORAGE` clause. This clause is valid for the following SQL statements:

-   `CREATE TABLE`
    
-   `CREATE CLUSTER`
    
-   `CREATE INDEX`
    
-   `ALTER TABLE`
    
-   `ALTER CLUSTER`
    
-   `ALTER INDEX`
    

After a buffer pool is defined, all subsequent blocks read for the object are placed in that pool. If a buffer pool is defined for a partitioned table or index, then each partition of the object inherits the buffer pool from the table or index definition, unless if it is overridden by a specific buffer pool.

When the buffer pool of an object is changed using the `ALTER` statement, all buffers currently containing blocks of the altered segment remain in the buffer pool they were in before the `ALTER` statement. Newly loaded blocks and any blocks that age out and are reloaded are placed into the new buffer pool.

> See Also:
> 
> [Oracle Database SQL Language Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=SQLRF-GUID-C5A67610-3160-41E9-8D48-03206BD5ED15) for information about specifying `BUFFER_POOL` in the `STORAGE` clause
