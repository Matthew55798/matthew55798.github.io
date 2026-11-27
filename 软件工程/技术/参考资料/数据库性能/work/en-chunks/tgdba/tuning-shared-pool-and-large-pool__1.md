### Using Library Cache Statistics

When sizing the shared pool, the goal is to cache SQL statements that are executed multiple times in the library cache without over-allocating memory. To accomplish this goal, examine the following library cache statistics:

-   `RELOADS`
    
    The `RELOADS` column in the `V$LIBRARYCACHE` view shows the amount of reloading (or reparsing) of a previously-cached SQL statement that aged out of the cache. If the application reuses SQL effectively and runs on a system with an optimal shared pool size, this statistic should have a value near zero.
    
-   `INVALIDATIONS`
    
    The `INVALIDATIONS` column in `V$LIBRARYCACHE` view shows the number of times library cache data was invalidated and had to be reparsed. This statistic should have a value near zero, especially on OLTP systems during peak loads. This means SQL statements that can be shared were invalidated by some operation (such as a DDL).
    
-   Library cache hit ratio
    
    The library cache hit ratio is a broad indicator of the library cache health. This value should be considered along with the other statistics, such as the rate of hard parsing and if there is any shared pool or library cache latch contention.
    
-   Amount of free memory in the shared pool
    
    To view the amount of free memory in the shared pool, query the `V$SGASTAT` performance view. Ideally, free memory should be as low as possible, without causing any reparsing on the system.
    

The following sections describe how to view and examine these library cache statistics:

-   [Using the V$LIBRARYCACHE View](tuning-shared-pool-and-large-pool.md)
    
-   [Calculating the Library Cache Hit Ratio](tuning-shared-pool-and-large-pool.md)
    
-   [Viewing the Amount of Free Memory in the Shared Pool](tuning-shared-pool-and-large-pool.md)
    

#### Using the V$LIBRARYCACHE View

Use the `V$LIBRARYCACHE` view to monitor statistics that reflect library cache activity. These statistics reflect all library cache activity after the most recent database instance startup.

Each row in this view contains statistics for one type of item kept in the library cache. The item described by each row is identified by the value of the `NAMESPACE` column. Rows with the following `NAMESPACE` values reflect library cache activity for SQL statements and PL/SQL blocks:

-   `SQL` `AREA`
    
-   `TABLE/PROCEDURE`
    
-   `BODY`
    
-   `TRIGGER`
    

Rows with other `NAMESPACE` values reflect library cache activity for object definitions that Oracle Database uses for dependency maintenance.

[Example 14-1](tuning-shared-pool-and-large-pool.md) shows a query of this view to examine each namespace individually.

Example 14-1 Querying the V$LIBRARYCACHE View

```
SELECT namespace, pins, pinhits, reloads, invalidations
  FROM V$LIBRARYCACHE
 ORDER BY namespace;
```

The output of this query might look like the following:

```
NAMESPACE             PINS    PINHITS    RELOADS INVALIDATIONS
--------------- ---------- ---------- ---------- -------------
BODY                  8870       8819          0             0
CLUSTER                393        380          0             0
INDEX                   29          0          0             0
OBJECT                   0          0          0             0
PIPE                 55265      55263          0             0
SQL AREA          21536413   21520516      11204             2
TABLE/PROCEDURE   10775684   10774401          0             0
TRIGGER               1852       1844          0             0
```

In this example, the output shows that:

-   For the `SQL AREA` namespace, there are 21,536,413 executions.
    
-   11,204 of these executions resulted in a library cache miss, requiring the database to implicitly reparse a statement or block, or reload an object definition because it aged out of the library cache.
    
-   SQL statements are invalidated twice, again causing library cache misses.
    

> Note:
> 
> This query returns data from instance startup. Using statistics gathered over an interval instead may better identify the problem. For information about gathering information over an interval, see [Automatic Performance Diagnostics](automatic-performance-diagnostics.md) .

> See Also:
> 
> [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-3BE0F434-A392-42C9-BD77-FD2A7B72D6DB) for information about the `V$LIBRARYCACHE` view

#### Calculating the Library Cache Hit Ratio

To calculate the library cache hit ratio, use the following formula:

```
Library Cache Hit Ratio = sum(pinhits) / sum(pins)
```

Applying the library cache hit ratio formula to [Example 14-1](tuning-shared-pool-and-large-pool.md) results in the following library cache hit ratio:

```
SUM(PINHITS)/SUM(PINS)
----------------------
            .999466248
```

In this example, the hit percentage is about 99.94%, which means that only .06% of executions resulted in reparsing.

#### Viewing the Amount of Free Memory in the Shared Pool

The amount of free memory in the shared pool is reported in the `V$SGASTAT` view.

[Example 14-2](tuning-shared-pool-and-large-pool.md) shows a query of this view.

Example 14-2 Querying the V$SGASTAT View

```
SELECT *
  FROM V$SGASTAT
 WHERE name = 'free memory'
   AND pool = 'shared pool';
```

The output of this query might look like the following:

```
POOL        NAME                            BYTES
----------- -------------------------- ----------
shared pool free memory                   4928280
```

If free memory is always available in the shared pool, then increasing its size offers little or no benefit. Yet, just because the shared pool is full does not necessarily mean there is a problem. It may be indicative of a well-configured system.

### Using Shared Pool Advisory Statistics

The amount of memory available for the library cache can drastically affect the parse rate of Oracle Database. To help you correctly size the library cache, Oracle Database provides the following shared pool advisory views:

-   `V$SHARED_POOL_ADVICE`
    
-   `V$LIBRARY_CACHE_MEMORY`
    
-   `V$JAVA_POOL_ADVICE`
    
-   `V$JAVA_LIBRARY_CACHE_MEMORY`
    

These shared pool advisory views provide information about library cache memory, enabling you to predict how changing the size of the shared pool can affect aging out of objects in the shared pool. The shared pool advisory statistics in these views track the library cache's use of shared pool memory and predict how the library cache will behave in shared pools of different sizes. Using these views enable you to determine:

-   How much memory the library cache is using
    
-   How much memory is currently pinned
    
-   How much memory is on the shared pool's Least Recently Used (LRU) list
    
-   How much time might be lost or gained by changing the size of the shared pool
    

These views display shared pool advisory statistics when the shared pool advisory is enabled. The statistics reset when the advisory is disabled.

The following sections describe these views in more detail:

-   [About the V$SHARED\_POOL\_ADVICE View](tuning-shared-pool-and-large-pool.md)
    
-   [About the V$LIBRARY\_CACHE\_MEMORY View](tuning-shared-pool-and-large-pool.md)
    
-   [About V$JAVA\_POOL\_ADVICE and V$JAVA\_LIBRARY\_CACHE\_MEMORY Views](tuning-shared-pool-and-large-pool.md)
    

#### About the V$SHARED\_POOL\_ADVICE View

The `V$SHARED_POOL_ADVICE` view displays information about estimated parse time in the shared pool for different pool sizes. The sizes range from 10% of the current shared pool size or the amount of pinned library cache memory—whichever is higher—to 200% of the current shared pool size, in equal intervals. The value of the interval depends on the current size of the shared pool.

> See Also:
> 
> [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-A88630F5-B271-48B5-B863-32A58F22E2C1) for more information about the `V$SHARED_POOL_ADVICE` view

#### About the V$LIBRARY\_CACHE\_MEMORY View

The `V$LIBRARY_CACHE_MEMORY` view displays information about memory allocated to library cache memory objects in different namespaces. A memory object is an internal grouping of memory for efficient management. A library cache object may consist of one or more memory objects.

> See Also:
> 
> [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-BCA78008-713C-46F2-9E15-A068A2199841) for more information about the `V$LIBRARY_CACHE_MEMORY` view

#### About V$JAVA\_POOL\_ADVICE and V$JAVA\_LIBRARY\_CACHE\_MEMORY Views

The `V$JAVA_POOL_ADVICE` and `V$JAVA_LIBRARY_CACHE_MEMORY` views contain Java pool advisory statistics that track information about library cache memory used for Java and predict how changing the size of the Java pool affects the parse rate.

The `V$JAVA_POOL_ADVICE` view displays information about estimated parse time in the Java pool for different pool sizes. The sizes range from 10% of the current Java pool size or the amount of pinned Java library cache memory—whichever is higher—to 200% of the current Java pool size, in equal intervals. The value of the interval depends on the current size of the Java pool.

> See Also:
> 
> Oracle Database Reference for more information about the "[V$JAVA\_POOL\_ADVICE](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-5F080CE2-96F7-41FB-8731-82C892E6EB18)" and "[V$JAVA\_LIBRARY\_CACHE\_MEMORY](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-349DD31C-A425-4015-9827-D49F64273B00)" views

### Using Dictionary Cache Statistics

Typically, if the shared pool is adequately sized for the library cache, it will also be adequate sized for the dictionary cache data.

Misses on the data dictionary cache are to be expected in some cases. When the database instance starts up, the data dictionary cache does not contain any data. Therefore, any SQL statement issued is likely to result in cache misses. As more data is read into the cache, the likelihood of cache misses decreases. Eventually, the database reaches a steady state, in which the most frequently-used dictionary data is in the cache. At this point, very few cache misses occur.

Each row in the `V$ROWCACHE` view contains statistics for a single type of data dictionary item. These statistics reflect all data dictionary activity since the most recent instance startup.

[Table 14-1](tuning-shared-pool-and-large-pool.md) lists the columns in the `V$ROWCACHE` view that reflect the use and effectiveness of the data dictionary cache.

Table 14-1 Data Dictionary Columns in the V$ROWCACHE View

| Column          | Description                                                                                                                                                                                                                            |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PARAMETER`     | Identifies a particular data dictionary item. For each row, the value in this column is the item prefixed by `dc_`. For example, in the row that contains statistics for file descriptions, this column contains the value `dc_files`. |
| `GETS`          | Shows the total number of requests for information about the corresponding item. For example, in the row that contains statistics for file descriptions, this column contains the total number of requests for file description data.  |
| `GETMISSES`     | Shows the number of data requests that are not satisfied by the cache and required an I/O.                                                                                                                                             |
| `MODIFICATIONS` | Shows the number of times data in the dictionary cache was updated.                                                                                                                                                                    |

[Example 14-3](tuning-shared-pool-and-large-pool.md) shows a query of this view to monitor the statistics over a period while the application is running. The derived column `PCT_SUCC_GETS` can be considered as the item-specific hit ratio.

Example 14-3 Querying the V$ROWCACHE View

```
column parameter format a21
column pct_succ_gets format 999.9
column updates format 999,999,999

SELECT parameter,
       sum(gets),
       sum(getmisses),
       100*sum(gets - getmisses) / sum(gets) pct_succ_gets,
       sum(modifications) updates
  FROM V$ROWCACHE
 WHERE gets > 0
 GROUP BY parameter;
```

The output of this query might look like the following:

```
PARAMETER              SUM(GETS) SUM(GETMISSES) PCT_SUCC_GETS      UPDATES
--------------------- ---------- -------------- ------------- ------------
dc_database_links             81              1          98.8            0
dc_free_extents            44876          20301          54.8       40,453
dc_global_oids                42              9          78.6            0
dc_histogram_defs           9419            651          93.1            0
dc_object_ids              29854            239          99.2           52
dc_objects                 33600            590          98.2           53
dc_profiles                19001              1         100.0            0
dc_rollback_segments       47244             16         100.0           19
dc_segments               100467          19042          81.0       40,272
dc_sequence_grants           119             16          86.6            0
dc_sequences               26973             16          99.9       26,811
dc_synonyms                 6617            168          97.5            0
dc_tablespace_quotas         120              7          94.2           51
dc_tablespaces            581248             10         100.0            0
dc_used_extents            51418          20249          60.6       42,811
dc_user_grants             76082             18         100.0            0
dc_usernames              216860             12         100.0            0
dc_users                  376895             22         100.0            0
```

In this example, the output shows the following:

-   There are large numbers of misses and updates for used extents, free extents, and segments. This implies that the database instance had a significant amount of dynamic space extension.
    
-   Comparing the percentage of successful gets with the actual number of gets indicates the shared pool is large enough to adequately store dictionary cache data.
    

You can also calculate the overall dictionary cache hit ratio using the following query; however, summing up the data over all the caches will lose the finer granularity of data:

```
SELECT (SUM(gets - getmisses - fixed)) / SUM(gets) "row cache"
  FROM V$ROWCACHE;
```

### Increasing Memory Allocated to the Shared Pool

Increasing the amount of memory for the shared pool increases the amount of memory available to the library cache, the dictionary cache, and the result cache. Before doing so, review the shared pool statistics and examine:

-   If the value of the `V$LIBRARYCACHE`.`RELOADS` column is near zero
    
-   If the ratio of total `V$ROWCACHE`.`GETMISSES` column to total `V$ROWCACHE`.`GETS` is less than 10% or 15% for frequently-accessed dictionary caches, depending on the application
    

If both of these conditions are met, then the shared pool is adequately sized and increasing its memory will likely not improve performance. On the other hand, if either of these conditions is not met, and the application is using the shared pool effectively, as described in "[Using the Shared Pool](tuning-shared-pool-and-large-pool.md)", then consider increasing the memory of the shared pool.

To increase the size of the shared pool:

-   Increase the value of the `SHARED_POOL_SIZE` initialization parameter until the conditions are met.
    
    The maximum value for this parameter depends on your operating system. This measure reduces implicit reparsing of SQL statements and PL/SQL blocks on execution.
    

IC - Need link to "Managing Server Result Cache Memory with Init Parameters"

### Reducing Memory Allocated to the Shared Pool

If the value of the `V$LIBRARYCACHE`.`RELOADS` column is near zero, and there is a small amount of free memory in the shared pool, then the shared pool is adequately sized to store the most frequently-accessed data. If there are always significant amounts of free memory in the shared pool and you want to allocate this memory elsewhere, then consider reducing the shared pool size.

To decrease the size of the shared pool

-   Reduce the value of the `SHARED_POOL_SIZE` initialization parameter, while ensuring that good performance is maintained.
    

## Deallocating Cursors

If there are no library cache misses, then consider setting the value of the `CURSOR_SPACE_FOR_TIME` initialization parameter to `TRUE` to accelerate execution calls. This parameter specifies whether a cursor can be deallocated from the library cache to make room for a new SQL statement.

If the `CURSOR_SPACE_FOR_TIME` parameter is set to:

-   `FALSE` (the default), then a cursor can be deallocated from the library cache regardless of whether application cursors associated with its SQL statement are open.
    
    In this case, Oracle Database must verify that the cursor containing the SQL statement is in the library cache.
    
-   `TRUE`, then a cursor can be deallocated only when all application cursors associated with its statement are closed.
    
    In this case, Oracle Database does not need to verify that a cursor is in the library cache because it cannot be deallocated while an application cursor associated with it is open.
    

Setting the value of the parameter to `TRUE` saves Oracle Database a small amount of time and may slightly improve the performance of execution calls. This value also prevents the deallocation of cursors until associated application cursors are closed.

Do not set the value of the `CURSOR_SPACE_FOR_TIME` parameter to `TRUE` if:

-   Library cache misses are found in execution calls
    
    Library cache misses indicate that the shared pool is not large enough to hold the shared SQL areas of all concurrently open cursors. If the shared pool does not have enough space for a new SQL statement and the value for this parameter is set to `TRUE`, then the statement cannot be parsed and Oracle Database returns an error indicating that there is not enough shared memory.
    
-   The amount of memory available to each user for private SQL areas is scarce
    
    This value also prevents the deallocation of private SQL areas associated with open cursors. If the private SQL areas for all concurrently open cursors fills the available memory so that there is no space for a new SQL statement, then the statement cannot be parsed and Oracle Database returns an error indicating that there is not enough memory.
    

If the shared pool does not have enough space for a new SQL statement and the value of this parameter is set to `FALSE`, then Oracle Database deallocates an existing cursor. Although deallocating a cursor may result in a subsequent library cache miss (if the cursor is re-executed), this is preferable to an error halting the application because a SQL statement cannot be parsed.

## Caching Session Cursors

The session cursor cache contains closed session cursors for SQL and PL/SQL, including recursive SQL. This cache can be useful to applications that use Oracle Forms because switching from one form to another closes all session cursors associated with the first form. If an application repeatedly issues parse calls on the same set of SQL statements, then reopening session cursors can degrade performance. By reusing cursors, the database reduces parse times, leading to faster overall execution times.

This section describes the session cursor cache and contains the following topics:

-   [About the Session Cursor Cache](tuning-shared-pool-and-large-pool.md)
    
-   [Enabling the Session Cursor Cache](tuning-shared-pool-and-large-pool.md)
    
-   [Sizing the Session Cursor Cache](tuning-shared-pool-and-large-pool.md)
    

### About the Session Cursor Cache

A session cursor represents an instantiation of a shared child cursor, which is stored in the shared pool, for a specific session. Each session cursor stores a reference to a child cursor that it has instantiated.

Oracle Database checks the library cache to determine whether more than three parse requests have been issued on a given statement. If a cursor has been closed three times, then Oracle Database assumes that the session cursor associated with the statement should be cached and moves the cursor into the session cursor cache.

Subsequent requests to parse a SQL statement by the same session search an array for pointers to the shared cursor. If the pointer is found, then the database dereferences the pointer to determine whether the shared cursor exists. To reuse a cursor from the cache, the cache manager checks whether the cached states of the cursor match the current session and system environment.

> Note:
> 
> Reuse of a cached cursor still registers as a parse, even though it is not a hard parse.

An LRU algorithm removes entries in the session cursor cache to make room for new entries when needed. The cache also uses an internal time-based algorithm to age out cursors that have been idle for an certain amount of time.

### Enabling the Session Cursor Cache

The following initialization parameters pertain to the session cursor cache:

-   `SESSION_CACHED_CURSORS`
    
    This parameter sets the maximum number of cached closed cursors for each session. The default value is 50. Use this parameter to reuse cursors from the cache for the statements that get executed repeatedly in the same session.
    
-   `OPEN_CURSORS`
    
    This parameter specifies the maximum number of cursors a session can have open simultaneously. For example, if its value is set to 1000, then each session can have up to 1000 cursors open at one time.
    

These parameters are independent. For example, you can set the value of the `SESSION_CACHED_CURSORS` parameter higher than the value of the `OPEN_CURSORS` parameter because session cursors are not cached in an open state.

To enable the session cursor cache:

1.  Determine the maximum number of session cursors to keep in the cache.
    
2.  Do one of the following:
    
    -   To enable static caching, set the value of the `SESSION_CACHED_CURSORS` parameter to the number determined in the previous step.
        
    -   To enable dynamic caching, execute the following statement:
        
        ```
        ALTER SESSION SET SESSION_CACHED_CURSORS = value;
        ```
        
