# Wait Events Statistics

The `V$SESSION`, `V$SESSION_WAIT`, `V$SESSION_HISTORY`, `V$SESSION_EVENT`, and `V$SYSTEM_EVENT` views provide information on what resources were waited for, and, if the configuration parameter `TIMED_STATISTICS` is set to `true`, how long each resource was waited for.

> See Also:
> 
> -   "[Setting the Level of Statistics Collection](instance-tuning-using-performance-views.md)" for information about the `STATISTICS_LEVEL` settings
>     
> -   [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-03BFEEFB-1020-4F3F-8CF8-A23E7026684B) for information about the `V$` views containing wait event statistics

Investigate wait events and related timing data when performing reactive performance tuning. The events with the most time listed against them are often strong indications of the performance bottleneck.

The following views contain related, but different, views of the same data:

-   `V$SESSION` lists session information for each current session. It lists either the event currently being waited for, or the event last waited for on each session. This view also contains information about blocking sessions, the wait state, and the wait time.
    
-   `V$SESSION_WAIT` is a current state view. It lists either the event currently being waited for, or the event last waited for on each session, the wait state, and the wait time.
    
-   `V$SESSION_WAIT_HISTORY` lists the last 10 wait events for each current session and the associated wait time.
    
-   `V$SESSION_EVENT` lists the cumulative history of events waited for on each session. After a session exits, the wait event statistics for that session are removed from this view.
    
-   `V$SYSTEM_EVENT` lists the events and times waited for by the whole instance (that is, all session wait events data rolled up) since instance startup.
    

Because `V$SESSION_WAIT` is a current state view, it also contains a finer-granularity of information than `V$SESSION_EVENT` or `V$SYSTEM_EVENT`. It includes additional identifying data for the current event in three parameter columns: `P1`, `P2`, and `P3`.

For example, `V$SESSION_EVENT` can show that session 124 (SID=124) had many waits on the `db` `file` `scattered` `read`, but it does not show which file and block number. However, `V$SESSION_WAIT` shows the file number in `P1`, the block number read in `P2`, and the number of blocks read in `P3` (`P1` and `P2` let you determine for which segments the wait event is occurring).

This section concentrates on examples using `V$SESSION_WAIT`. However, Oracle recommends capturing performance data over an interval and keeping this data for performance and capacity analysis. This form of rollup data is queried from the `V$SYSTEM_EVENT` view by AWR.

Most commonly encountered events are described in this chapter, listed in case-sensitive alphabetical order. Other event-related data to examine is also included. The case used for each event name is that which appears in the `V$SYSTEM_EVENT` view.

## Changes to Wait Event Statistics from Past Releases

Starting with Oracle Database 11g, Oracle Database accumulates wait counts and time outs for wait events (such as in the `V$SYSTEM_EVENT` view) differently than in past releases. Continuous waits for certain types of resources (such as enqueues) are internally divided into a set of shorter wait calls. In releases prior to Oracle Database 11g, each individual internal wait call was counted as a separate wait. Starting with Oracle Database 11g, a single resource wait is recorded as a single wait, irrespective of the number of internal time outs experienced by the session during the wait.

This change allows Oracle Database to display a more representative wait count, and an accurate total time spent waiting for the resource. Time outs now refer to the resource wait, instead of the individual internal wait calls. This change also affects the average wait time and the maximum wait time. For example, if a user session must wait for an enqueue in order for a transaction row lock to update a single row in a table, and it takes 10 seconds to acquire the enqueue, Oracle Database breaks down the enqueue wait into 3-second wait calls. In this example, there will be three 3-second wait calls, followed by a 1-second wait call. From the session's perspective, however, there is only one wait on an enqueue.

In releases prior to Oracle Database 11g, the `V$SYSTEM_EVENT` view would represent this wait scenario as follows:

-   `TOTAL_WAITS`: 4 waits (three 3-second waits, one 1-second wait)
    
-   `TOTAL_TIMEOUTS`: 3 time outs (the first three waits time out and the enqueue is acquired during the final wait)
    
-   `TIME_WAITED`: 10 seconds (sum of the times from the 4 waits)
    
-   `AVERAGE_WAIT`: 2.5 seconds
    
-   `MAX_WAIT`: 3 seconds
    

Starting with Oracle Database 11g, this wait scenario is represented as:

-   `TOTAL_WAITS`: 1 wait (one 10-second wait)
    
-   `TOTAL_TIMEOUTS`: 0 time outs (the enqueue is acquired during the resource wait)
    
-   TIME\_WAITED: 10 seconds (time for the resource wait)
    
-   `AVERAGE_WAIT`: 10 seconds
    
-   `MAX_WAIT`: 10 seconds
    

The following common wait events are affected by this change:

-   Enqueue waits (such as `enq: name - reason` waits)
    
-   Library cache lock waits
    
-   Library cache pin waits
    
-   Row cache lock waits
    

The following statistics are affected by this change:

-   Wait counts
    
-   Wait time outs
    
-   Average wait time
    
-   Maximum wait time
    

The following views are affected by this change:

-   `V$EVENT_HISTOGRAM`
    
-   `V$EVENTMETRIC`
    
-   `V$SERVICE_EVENT`
    
-   `V$SERVICE_WAIT_CLASS`
    
-   `V$SESSION_EVENT`
    
-   `V$SESSION_WAIT`
    
-   `V$SESSION_WAIT_CLASS`
    
-   `V$SESSION_WAIT_HISTORY`
    
-   `V$SYSTEM_EVENT`
    
-   `V$SYSTEM_WAIT_CLASS`
    
-   `V$WAITCLASSMETRIC`
    
-   `V$WAITCLASSMETRIC_HISTORY`
    

> See Also:
> 
> [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-65909323-09BD-48D1-B573-FF64BFA82C9A) for a description of the `V$SYSTEM_EVENT` view

## buffer busy waits

This wait indicates that there are some buffers in the buffer cache that multiple processes are attempting to access concurrently. Query `V$WAITSTAT` for the wait statistics for each class of buffer. Common buffer classes that have buffer busy waits include `data` `block`, `segment` `header`, `undo` `header`, and `undo` `block`.

Check the following `V$SESSION_WAIT` parameter columns:

-   `P1`: File ID
    
-   `P2`: Block ID
    
-   `P3`: Class ID
    

Causes

To determine the possible causes, first query `V$SESSION` to identify the value of `ROW_WAIT_OBJ#` when the session waits for `buffer` `busy` `waits`. For example:

```
SELECT row_wait_obj# 
  FROM V$SESSION 
 WHERE EVENT = 'buffer busy waits';
```

To identify the object and object type contended for, query `DBA_OBJECTS` using the value for `ROW_WAIT_OBJ#` that is returned from `V$SESSION`. For example:

```
SELECT owner, object_name, subobject_name, object_type
  FROM DBA_OBJECTS
 WHERE data_object_id = &row_wait_obj;
```

Actions

The action required depends on the class of block contended for and the actual segment.

Segment Header

If the contention is on the segment header, then this is most likely free list contention.

Automatic segment-space management in locally managed tablespaces eliminates the need to specify the `PCTUSED`, `FREELISTS`, and `FREELIST` `GROUPS` parameters. If possible, switch from manual space management to automatic segment-space management (ASSM).

The following information is relevant if you are unable to use ASSM (for example, because the tablespace uses dictionary space management).

A free list is a list of free data blocks that usually includes blocks existing in several different extents within the segment. Free lists are composed of blocks in which free space has not yet reached PCTFREE or used space has shrunk below PCTUSED. Specify the number of process free lists with the `FREELISTS` parameter. The default value of `FREELISTS` is one. The maximum value depends on the data block size.

To find the current setting for free lists for that segment, run the following:

```
SELECT SEGMENT_NAME, FREELISTS
  FROM DBA_SEGMENTS
 WHERE SEGMENT_NAME = segment name
   AND SEGMENT_TYPE = segment type;
```

Set free lists, or increase the number of free lists. If adding more free lists does not alleviate the problem, then use free list groups (even in single instance this can make a difference). If using Oracle RAC, then ensure that each instance has its own free list group(s).

> See Also:
> 
> [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT-GUID-13CE5EDA-8C66-4CA0-87B5-4069215A368D) for information about automatic segment-space management, free lists, `PCTFREE`, and `PCTUSED`

Data Block

If the contention is on tables or indexes (not the segment header):

-   Check for right-hand indexes. These are indexes that are inserted into at the same point by many processes. For example, those that use sequence number generators for the key values.
    
-   Consider using ASSM, global hash partitioned indexes, or increasing free lists to avoid multiple processes attempting to insert into the same block.
    

Undo Header

For contention on rollback segment header:

-   If you are not using automatic undo management, then add more rollback segments.
    

Undo Block

For contention on rollback segment block:

-   If you are not using automatic undo management, then consider making rollback segment sizes larger.
    

## db file scattered read

This event signifies that the user process is reading buffers into the SGA buffer cache and is waiting for a physical I/O call to return. A `db file scattered read` issues a scattered read to read the data into multiple discontinuous memory locations. A scattered read is usually a multiblock read. It can occur for a fast full scan (of an index) in addition to a full table scan.

The `db` `file` `scattered` `read` wait event identifies that a full scan is occurring. When performing a full scan into the buffer cache, the blocks read are read into memory locations that are not physically adjacent to each other. Such reads are called scattered read calls, because the blocks are scattered throughout memory. This is why the corresponding wait event is called 'db file scattered read'. multiblock (up to `DB_FILE_MULTIBLOCK_READ_COUNT` blocks) reads due to full scans into the buffer cache show up as waits for 'db file scattered read'.

Check the following `V$SESSION_WAIT` parameter columns:

-   `P1`: The absolute file number
    
-   `P2`: The block being read
    
-   `P3`: The number of blocks (should be greater than 1)
    

Actions

On a healthy system, physical read waits should be the biggest waits after the idle waits. However, also consider whether there are direct read waits (signifying full table scans with parallel query) or `db` `file` `scattered` `read` waits on an operational (OLTP) system that should be doing small indexed accesses.

Other things that could indicate excessive I/O load on the system include the following:

-   Poor buffer cache hit ratio
    
-   These wait events accruing most of the wait time for a user experiencing poor response time
    

Managing Excessive I/O

There are several ways to handle excessive I/O waits. In the order of effectiveness, these are as follows:

-   Reduce the I/O activity by SQL tuning.
    
-   Reduce the need to do I/O by managing the workload.
    
-   Gather system statistics with `DBMS_STATS` package, allowing the query optimizer to accurately cost possible access paths that use full scans.
    
-   Use Automatic Storage Management.
    
-   Add more disks to reduce the number of I/Os for each disk.
    
-   Alleviate I/O hot spots by redistributing I/O across existing disks.
    

The first course of action should be to find opportunities to reduce I/O. Examine the SQL statements being run by sessions waiting for these events and statements causing high physical I/Os from `V$SQLAREA`. Factors that can adversely affect the execution plans causing excessive I/O include the following:

-   Improperly optimized SQL
    
-   Missing indexes
    
-   High degree of parallelism for the table (skewing the optimizer toward scans)
    
-   Lack of accurate statistics for the optimizer
    
-   Setting the value for `DB_FILE_MULTIBLOCK_READ_COUNT` initialization parameter too high which favors full scans
    

Inadequate I/O Distribution

Besides reducing I/O, also examine the I/O distribution of files across the disks. Is I/O distributed uniformly across the disks, or are there hot spots on some disks? Are the number of disks sufficient to meet the I/O needs of the database?

See the total I/O operations (reads and writes) by the database, and compare those with the number of disks used. Remember to include the I/O activity of LGWR and ARCH processes.

Finding the SQL Statement executed by Sessions Waiting for I/O

Use the following query to determine, at a point in time, which sessions are waiting for I/O:

```
SELECT SQL_ADDRESS, SQL_HASH_VALUE
  FROM V$SESSION 
 WHERE EVENT LIKE 'db file%read';
```

Finding the Object Requiring I/O

To determine the possible causes, first query `V$SESSION` to identify the value of `ROW_WAIT_OBJ#` when the session waits for `db` `file` `scattered` `read`. For example:

```
SELECT row_wait_obj# 
  FROM V$SESSION 
 WHERE EVENT = 'db file scattered read';
```

To identify the object and object type contended for, query `DBA_OBJECTS` using the value for `ROW_WAIT_OBJ#` that is returned from `V$SESSION`. For example:

```
SELECT owner, object_name, subobject_name, object_type
  FROM DBA_OBJECTS
 WHERE data_object_id = &row_wait_obj;
```

## db file sequential read

This event signifies that the user process is reading a buffer into the SGA buffer cache and is waiting for a physical I/O call to return. A sequential read is a single-block read.

Single block I/Os are usually the result of using indexes. Rarely, full table scan calls could get truncated to a single block call because of extent boundaries, or buffers present in the buffer cache. These waits would also show up as `db file sequential read`.

Check the following `V$SESSION_WAIT` parameter columns:

-   `P1`: The absolute file number
    
-   `P2`: The block being read
    
-   `P3`: The number of blocks (should be 1)
    
    > See Also:
    > 
    > "[db file scattered read](instance-tuning-using-performance-views.md)" for information about managing excessive I/O, inadequate I/O distribution, and finding the SQL causing the I/O and the segment the I/O is performed on.
    

Actions

On a healthy system, physical read waits should be the biggest waits after the idle waits. However, also consider whether there are `db` `file` `sequential` `reads` on a large data warehouse that should be seeing mostly full table scans with parallel query.

The following figure shows differences between these wait events:

-   `db` `file` `sequential` `read` (single block read into one SGA buffer)
    
-   `db` `file` `scattered` `read` (multiblock read into many discontinuous SGA buffers)
    
-   `direct` `read` (single or multiblock read into the PGA, bypassing the SGA)
    

Figure 10-1 Scattered Read, Sequential Read, and Direct Path Read

![alt=Description of Figure 10-1 follows](.img/tgdba_figure_101_scattered_read_sequential_read_and_direct_path_read.png)  
[Description of "Figure 10-1 Scattered Read, Sequential Read, and Direct Path Read"](img_text/figure_101_scattered_read_sequential_read_and_direct_path_read.md)

## direct path read and direct path read temp

When a session is reading buffers from disk directly into the PGA (opposed to the buffer cache in SGA), it waits on this event. If the I/O subsystem does not support asynchronous I/Os, then each wait corresponds to a physical read request.

If the I/O subsystem supports asynchronous I/O, then the process is able to overlap issuing read requests with processing the blocks existing in the PGA. When the process attempts to access a block in the PGA that has not yet been read from disk, it then issues a wait call and updates the statistics for this event. Hence, the number of waits is not necessarily the same as the number of read requests (unlike `db` `file` `scattered` `read` and `db` `file` `sequential` `read`).

Check the following `V$SESSION_WAIT` parameter columns:

-   `P1`: File\_id for the read call
    
-   `P2`: Start block\_id for the read call
    
-   `P3`: Number of blocks in the read call
    

Causes

This situation occurs in the following situations:

-   The sorts are too large to fit in memory and some of the sort data is written out directly to disk. This data is later read back in, using direct reads.
    
-   Parallel execution servers are used for scanning data.
    
-   The server process is processing buffers faster than the I/O system can return the buffers. This can indicate an overloaded I/O system.
    

Actions

The `file_id` shows if the reads are for an object in `TEMP` tablespace (sorts to disk) or full table scans by parallel execution servers. This wait is the largest wait for large data warehouse sites. However, if the workload is not a Decision Support Systems (DSS) workload, then examine why this situation is happening.

Sorts to Disk

Examine the SQL statement currently being run by the session experiencing waits to see what is causing the sorts. Query `V$TEMPSEG_USAGE` to find the SQL statement that is generating the sort. Also query the statistics from `V$SESSTAT` for the session to determine the size of the sort. See if it is possible to reduce the sorting by tuning the SQL statement. If `WORKAREA_SIZE_POLICY` is `MANUAL`, then consider increasing the `SORT_AREA_SIZE` for the system (if the sorts are not too big) or for individual processes. If `WORKAREA_SIZE_POLICY` is `AUTO`, then investigate whether to increase `PGA_AGGREGATE_TARGET`.

Full Table Scans

If tables are defined with a high degree of parallelism, then this setting could skew the optimizer to use full table scans with parallel execution servers. Check the object being read into using the direct path reads. If the full table scans are a valid part of the workload, then ensure that the I/O subsystem is adequate for the degree of parallelism. Consider using disk striping if you are not already using it or Oracle Automatic Storage Management (Oracle ASM).

Hash Area Size

For query plans that call for a hash join, excessive I/O could result from having `HASH_AREA_SIZE` too small. If `WORKAREA_SIZE_POLICY` is `MANUAL`, then consider increasing the `HASH_AREA_SIZE` for the system or for individual processes. If `WORKAREA_SIZE_POLICY` is `AUTO`, then investigate whether to increase `PGA_AGGREGATE_TARGET`.

> See Also:
> 
> -   "Managing Excessive I/O" in the section "[db file scattered read](instance-tuning-using-performance-views.md)"

## direct path write and direct path write temp

When a process is writing buffers directly from PGA (as opposed to the DBWR writing them from the buffer cache), the process waits on this event for the write call to complete. Operations that could perform direct path writes include sorts on disk, parallel DML operations, direct-path `INSERT`s, parallel create table as select, and some LOB operations.

Like direct path reads, the number of waits is not the same as number of write calls issued if the I/O subsystem supports asynchronous writes. The session waits if it has processed all buffers in the PGA and cannot continue work until an I/O request completes.

> See Also:
> 
> [Oracle Database Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN01509) for information about direct-path inserts

Check the following `V$SESSION_WAIT` parameter columns:

-   `P1`: File\_id for the write call
    
-   `P2`: Start block\_id for the write call
    
-   `P3`: Number of blocks in the write call
    

Causes

This happens in the following situations:

-   Sorts are too large to fit in memory and are written to disk
    
-   Parallel DML are issued to create/populate objects
    
-   Direct path loads
    

Actions

For large sorts see "Sorts To Disk".

For parallel DML, check the I/O distribution across disks and ensure that the I/O subsystem is adequately configured for the degree of parallelism.
