This chapter describes how to tune the System Global Area (SGA). If you are using automatic memory management to manage the database memory on your system, then there is no need to tune the SGA as described in this chapter.

This chapter contains the following topics:

-   [Using Automatic Shared Memory Management](tuning-system-global-area.md)
    
-   [Sizing the SGA Components Manually](tuning-system-global-area.md)
    
-   [Monitoring Shared Memory Management](tuning-system-global-area.md)
    
-   [Improving Query Performance with the In-Memory Column Store](tuning-system-global-area.md)
    
-   [Enabling High Performance Data Streaming with the Memoptimized Rowstore](tuning-system-global-area.md)
    

# Using Automatic Shared Memory Management

Automatic shared memory management simplifies the configuration of the SGA by automatically distributing the memory in the SGA for the following memory pools:

-   Database buffer cache (default pool)
    
-   Shared pool
    
-   Large pool
    
-   Java pool
    
-   Streams pool
    

Automatic shared memory management is controlled by the `SGA_TARGET` parameter. Changes in the value of the `SGA_TARGET` parameter automatically resize these memory pools. If these memory pools are set to nonzero values, then automatic shared memory management uses these values as minimum levels. Oracle recommends that you set the minimum values based on the minimum amount of memory an application component requires to function properly.

The following memory caches are manually-sized components and are not controlled by automatic shared memory management:

-   Redo log buffer
    
    The redo log buffer is sized using the `LOG_BUFFER` initialization parameter, as described in "[Configuring the Redo Log Buffer](tuning-database-buffer-cache.md)".
    
-   Other buffer caches (such as `KEEP`, `RECYCLE`, and other nondefault block size)
    
    The `KEEP` pool is sized using the `DB_KEEP_CACHE_SIZE` initialization parameter, as described in "[Configuring the KEEP Pool](tuning-database-buffer-cache.md)".
    
    The `RECYCLE` pool is sized using the `DB_RECYCLE_CACHE_SIZE` initialization parameter, as described in "[Configuring the RECYCLE Pool](tuning-database-buffer-cache.md)".
    
-   Fixed SGA and other internal allocations
    
    Fixed SGA and other internal allocations are sized using the `DB_nK_CACHE_SIZE` initialization parameter.
    

The memory allocated to these memory caches is deducted from the value of the `SGA_TARGET` parameter when automatic shared memory management computes the values of the automatically-tuned memory pools.

The following sections describe how to access and set the value of the `SGA_TARGET` parameter:

-   [User Interfaces for Setting the SGA\_TARGET Parameter](tuning-system-global-area.md)
    
-   [Setting the SGA\_TARGET Parameter](tuning-system-global-area.md)
    

> See Also:
> 
> -   [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT802) for information about the SGA
>     
> -   [Oracle Database Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN00207) for information about managing the SGA
>     
> -   [Oracle Database Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN002) for information about using initialization parameters

## User Interfaces for Setting the SGA\_TARGET Parameter

This section describes the user interfaces for setting the value of the `SGA_TARGET` parameter.

This section contains the following topics:

-   [Setting the SGA\_TARGET Parameter in Oracle Enterprise Manager Cloud Control](tuning-system-global-area.md)
    
-   [Setting the SGA\_TARGET Parameter in the Command-Line Interface](tuning-system-global-area.md)
    

### Setting the SGA\_TARGET Parameter in Oracle Enterprise Manager Cloud Control

You can change the value of the `SGA_TARGET` parameter in Oracle Enterprise Manager Cloud Control (Cloud Control) by accessing the SGA Size Advisor from the Memory Parameters SGA page.

### Setting the SGA\_TARGET Parameter in the Command-Line Interface

You can change the value of the `SGA_TARGET` parameter in the command-line interface by querying the `V$SGA_TARGET_ADVICE` view and using the `ALTER` `SYSTEM` command.

## Setting the SGA\_TARGET Parameter

This section describes how to enable and disable automatic shared memory management by setting the value of the `SGA_TARGET` parameter.

This section contains the following topics:

-   [Enabling Automatic Shared Memory Management](tuning-system-global-area.md)
    
-   [Disabling Automatic Shared Memory Management](tuning-system-global-area.md)
    

### Enabling Automatic Shared Memory Management

To enable automatic shared memory management, set the following initialization parameters:

-   `STATISTICS_LEVEL` to `TYPICAL` or `ALL`
    
-   `SGA_TARGET` to a nonzero value
    
    The `SGA_TARGET` parameter can be set to a value that is less than or equal to the value of the `SGA_MAX_SIZE` initialization parameter. Set the value of the `SGA_TARGET` parameter to the amount of memory that you intend to dedicate to the SGA.
    

### Disabling Automatic Shared Memory Management

To disable automatic shared memory management, set the value of the `SGA_TARGET` parameter dynamically to 0 at instance startup.

This disables automatic shared memory management and the current auto-tuned sizes will be used for each memory pool. If necessary, you can manually resize each memory pool, as described in "[Sizing the SGA Components Manually](tuning-system-global-area.md)".

# Unified Program Global Area

The unified program global area (PGA) pool is a shared global area (SGA) component that is used for PGA work areas by certain pluggable databases (PDBs) that have smaller SGA target values per-CPU compared to the multi-tenant container database (CDB).

The PGA allows the replacement of an Autonomous Transaction Processing (ATP) pluggable database (PDB) with an Autonomous Data Warehouse (ADW) PDB. This is achieved by transparently allocating some PGA for the ADW PDB from the SGA.

In an ATP-D environment, the memory is split between SGA and PGA usage. The SGA is supported by the large pages that are typically reserved during the virtual machine or host start-up time or in the early stage before the memory is fragmented. The SGA portion of system memory is configured based on transaction process requirements, typically 65% for SGA and 35% for PGA. However, ADW pluggable databases require more private memory and are typically in the range of 35% for SGA and 65% for PGA. Unfortunately, because the system is configured for ATP, the memory from huge pages (configured for SGA) cannot be released for PGA needs. It is difficult to reclaim the large pages in the future once it is fragmented.

The unified PGA pool is a new construct that allows the shared global area (SGA) to be used for pluggable databases' (PDB) program global area (PGA). The unified PGA only requests full granules from the buffer cache when it needs to grow, and it gives up full granules when no longer needed. At instance start-up, the PGA can have a minimum size of 0 or the size defined by an underscore size parameter.

> Note:
> 
> Because only full granules can be consumed by the unified PGA pool, care is taken as to how often the granules are requested for growth and how soon they are given back to the system list.

# Sizing the SGA Components Manually

If the system is not using automatic memory management or automatic shared memory management, then you must manually configure the sizes of the following SGA components:

-   Database buffer cache
    
    The database buffer cache is sized using the `DB_CACHE_SIZE` initialization parameter, as described in "[Configuring the Database Buffer Cache](tuning-database-buffer-cache.md)".
    
-   Shared pool
    
    The shared pool is sized using the `SHARED_POOL_SIZE` initialization parameter, as described in "[Configuring the Shared Pool](tuning-shared-pool-and-large-pool.md)".
    
-   Large pool
    
    The large pool is sized using the `LARGE_POOL_SIZE` initialization parameter, as described in "[Configuring the Large Pool](tuning-shared-pool-and-large-pool.md)".
    
-   Java pool
    
    The Java pool is sized using the `JAVA_POOL_SIZE` initialization parameter.
    
-   Streams pool
    
    The Streams pool is sized using the `STREAMS_POOL_SIZE` initialization parameter.
    
-   IM column store
    
    The IM column store is sized using the `INMEMORY_SIZE` initialization parameter.
    

The values for these parameters are also dynamically configurable using the `ALTER` `SYSTEM` statement.

Before configuring the sizes of these SGA components, take the following considerations into account:

-   [SGA Sizing Unit](tuning-system-global-area.md)
    
-   [Maximum Size of the SGA](tuning-system-global-area.md)
    
-   [Application Considerations](tuning-system-global-area.md)
    
-   [Operating System Memory Use](tuning-system-global-area.md)
    
-   [Iteration During Configuration](tuning-system-global-area.md)
    

> See Also:
> 
> -   [Oracle Database Java Developer's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=JJDEV-GUID-0E6A9749-5505-4009-AEC6-47C84947DCFA) for information about Java memory usage and the `JAVA_POOL_SIZE` initialization parameter
>     
> -   [Oracle Database In-Memory Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=INMEM-GUID-3CC8549A-A394-49CC-A907-AEB471A19CB3) for information about the `INMEMORY_SIZE` initialization parameter

## SGA Sizing Unit

Memory for the buffer cache, shared pool, large pool, and Java pool is allocated in units of granules. If the SGA size is less than 1 GB, then the granule size is 4MB. If the SGA size is greater than 1 GB, the granule size changes to 16MB. The granule size is calculated and fixed when the database instance starts up. The size does not change during the lifetime of the instance.

To view the granule size that is currently being used for the SGA, use the `V$SGA_DYNAMIC_COMPONENTS` view. The same granule size is used for all dynamic components in the SGA.

## Maximum Size of the SGA

The maximum amount of memory usable by the database instance is determined at instance startup by the value of the `SGA_MAX_SIZE` initialization parameter. You can expand the total SGA size to a value equal to the `SGA_MAX_SIZE` parameter. The value of the `SGA_MAX_SIZE` parameter defaults to the aggregate setting of all the SGA components.

If the value of the `SGA_MAX_SIZE` parameter is not set, then decrease the size of one cache and reallocate that memory to another cache if necessary. Alternatively, you can set the value of the `SGA_MAX_SIZE` parameter to be larger than the sum of all of the SGA components, such as the buffer cache and the shared pool. Doing so enables you to dynamically increase a cache size without having to decrease the size of another cache.

> Note:
> 
> The value of the `SGA_MAX_SIZE` parameter cannot be dynamically resized.

## Application Considerations

When configuring memory, size the memory caches appropriately based on the application's needs. Conversely, tuning the application's use of the memory caches can greatly reduce resource requirements. Efficient use of the memory caches also reduces the load on related resources, such as latches, CPU, and the I/O system.

For optimal performance, consider the following:

-   Design the cache to use the operating system and database resources in the most efficient manner.
    
-   Allocate memory to Oracle Database memory structures to best reflect the needs of the application.
    
-   If changes or additions are made to an existing application, resize Oracle Database memory structures to meet the needs of the modified application.
    
-   If the application uses Java, investigate whether the default configuration for the Java pool needs to be modified.
    

> See Also:
> 
> [Oracle Database Java Developer's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=JJDEV-GUID-D660F569-3654-4C5F-9D25-5D5A3E05E9AD) for information about Java memory usage

## Operating System Memory Use

For most operating systems, it is important to consider the following when configuring memory:

-   [Reduce Paging](tuning-system-global-area.md)
    
-   [Fit the SGA into Main Memory](tuning-system-global-area.md)
    
-   [Allow Adequate Memory to Individual Users](tuning-system-global-area.md)
    

> See Also:
> 
> Your operating system hardware and software documentation, and the Oracle documentation specific to your operating system, for more information on tuning operating system memory usage

### Reduce Paging

Paging occurs when an operating system transfers memory-resident pages to disk solely to load new pages into memory. Many operating systems page to accommodate large amounts of information that do not fit into real memory. On most operating systems, paging reduces performance.

To determine whether significant paging is occurring on the host system, use operating system utilities to examine the operating system. If significant paging is occurring, then the total system memory may not be large enough to hold the memory caches for which memory is allocated. Consider either increasing the total memory on the system, or decreasing the amount of memory allocated.

### Fit the SGA into Main Memory

Because the purpose of the SGA is to store data in memory for fast access, the SGA should reside in the main memory. If pages of the SGA are swapped to disk, then the data is no longer quickly accessible. On most operating systems, the disadvantage of paging significantly outweighs the advantage of a large SGA.

This section contains the following topics:

-   [Viewing SGA Memory Allocation](tuning-system-global-area.md)
    
-   [Locking the SGA into Physical Memory](tuning-system-global-area.md)
    

#### Viewing SGA Memory Allocation

To view how much memory is allocated to the SGA and each of its internal structures, use the `SHOW SGA` statement in SQL\*Plus as shown in the following example:

```
SQL> SHOW SGA
```

The output of this statement might look like the following:

```
Total System Global Area  840205000 bytes
Fixed Size                   279240 bytes
Variable Size             520093696 bytes
Database Buffers          318767104 bytes
Redo Buffers                1064960 bytes
```

#### Locking the SGA into Physical Memory

To prevent the SGA from being paged out, consider locking the SGA into physical memory by enabling the `LOCK_SGA` parameter. The database does not use the `MEMORY_TARGET` and `MEMORY_MAX_TARGET` parameters when the `LOCK_SGA` parameter is enabled.

### Allow Adequate Memory to Individual Users

When sizing the SGA, ensure that you allow enough memory for the individual server processes and any other programs running on the system.

## Iteration During Configuration

Configuring memory allocation involves distributing available memory to Oracle Database memory structures, depending on the needs of the application. The distribution of memory to Oracle Database structures can affect the amount of physical I/O necessary for Oracle Database to operate properly. Having a proper initial memory configuration provides an indication of whether the I/O system is effectively configured.

After the initial pass through the memory configuration process, it may be necessary to repeat the steps of memory allocation. Subsequent passes enable you to make adjustments to earlier steps, based on changes in subsequent steps. For example, decreasing the size of the buffer cache enables you to increase the size of another memory structure, such as the shared pool.

# Monitoring Shared Memory Management

[Table 12-1](tuning-system-global-area.md) lists the views that provide information about SGA resize operations.

Table 12-1 Shared Memory Management Views

| View                        | Description                                                                                                                                                                 |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `V$SGA_CURRENT_RESIZE_OPS`  | Displays information about SGA resize operations that are currently in progress.                                                                                            |
| `V$SGA_RESIZE_OPS`          | Displays information about the last 800 completed SGA resize operations. This does not include operations that are currently in progress.                                   |
| `V$SGA_DYNAMIC_COMPONENTS`  | Displays information about the dynamic components in the SGA. This view summarizes information of all completed SGA resize operations that occurred after instance startup. |
| `V$SGA_DYNAMIC_FREE_MEMORY` | Displays information about the amount of SGA memory available for future dynamic SGA resize operations.                                                                     |

> See Also:
> 
> [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN) for information about these views

# Improving Query Performance with the In-Memory Column Store

The In-Memory Column Store (IM column store) is an optional portion of the system global area (SGA) that stores copies of tables, partitions, and other database objects in columnar format, and this columnar data is optimized for rapid scans. As the IM column store stores database objects in memory, Oracle Database can perform scans, queries, joins, and aggregates on that data much faster as compared to performing these operations on a data that is stored on a disk.

> Note:
> 
> -   The IM column store and database buffer cache store the same data, but in different formats. The IM column store does not replace the row-based storage in the database buffer cache, but supplements it for achieving better query performance.
>     
> -   The IM column store is available starting with Oracle Database 12c Release 1 (12.1.0.2).

> See Also:
> 
> [Oracle Database In-Memory Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=INMEM-GUID-BFA53515-7643-41E5-A296-654AB4A9F9E7) for more information about the IM column store

# Enabling High Performance Data Streaming with the Memoptimized Rowstore

The Memoptimized Rowstore enables high performance data streaming for applications, such as Internet of Things (IoT).

This section contains the following topics:

-   [About the Memoptimized Rowstore](tuning-system-global-area.md)
    
-   [Using Fast Ingest](tuning-system-global-area.md)
    
-   [Using Fast Lookup](tuning-system-global-area.md)
    

## About the Memoptimized Rowstore

The Memoptimized Rowstore enables high performance data streaming for applications, such as Internet of Things (IoT) applications, which typically stream small amounts of data in single-row inserts from a large number of clients simultaneously and also query data for clients at a very high frequency.

The Memoptimized Rowstore provides the following functionality:

-   Fast ingest
    
    Fast ingest optimizes the processing of high-frequency, single-row data inserts into a database. Fast ingest uses the large pool for buffering the inserts before writing them to disk, so as to improve data insert performance.
    
-   Fast lookup
    
    Fast lookup enables fast retrieval of data from a database for high-frequency queries. Fast lookup uses a separate memory area in the SGA called the memoptimize pool for buffering the data queried from tables, so as to improve query performance.
    
    > Note:
    > 
    > For using fast lookup, you must allocate appropriate memory size to the memoptimize pool using the `MEMOPTIMIZE_POOL_SIZE` initialization parameter.
    

> See Also:
> 
> -   "[Using Fast Ingest](tuning-system-global-area.md)"
>     
> -   "[Using Fast Lookup](tuning-system-global-area.md)"

## Using Fast Ingest

Fast ingest optimizes the processing of high-frequency, single-row data inserts into database from applications, such as Internet of Things (IoT) applications.

Fast ingest uses the `MEMOPTIMIZE_WRITE` hint to insert data into tables specified as `MEMOPTIMIZE FOR WRITE`. The database temporarily buffers these inserts in the large pool and automatically commits the changes at the time of writing these buffered inserts to disk. The changes cannot be rolled back.

The inserts using fast ingest are also known as deferred inserts, because they are initially buffered in the large pool and later written to disk asynchronously by background processes.

Steps for using fast ingest for inserting data into a table

The following are the steps for using fast ingest for inserting data into a table:

1.  Enable a table for fast ingest by specifying the `MEMOPTIMIZE FOR WRITE` clause in the `CREATE TABLE` or `ALTER TABLE` statement.
    
    ```
    SQL> create table test_fast_ingest (
    id number primary key,
    test_col varchar2(15))
    segment creation immediate
    memoptimize for write;
    
    Table created.
    ```
    
    See "[Enabling a Table for Fast Ingest](tuning-system-global-area.md)" for more information.
    
2.  Enable fast ingest for inserts by specifying the `MEMOPTIMIZE_WRITE` hint in the `INSERT` statement.
    
    The following is not how fast ingest is meant to be used, but demonstrates the mechanism.
    
    ```
    SQL> insert /*+ memoptimize_write */ into test_fast_ingest values (1, 'test');
    
    1 row created
    
    SQL> insert /*+ memotimize_write */ into test_fast_ingest values (2, 'test');
    
    1 row created
    ```
    
    See "[Specifying a Hint for Using Fast Ingest for Data Inserts](tuning-system-global-area.md)" for more information.
    

The result of the two inserts above is to write data to the ingest buffer in the large pool of the SGA. At some point, that data is flushed to the `TEST_FAST_INGEST` table. Until that happens, the data is not durable.

Because the purpose of fast-ingest is to support high performance data streaming, a more realistic architecture would involve having one or more application or ingest servers collecting data and batching inserts to the database.

The first time an insert is run, the fast ingest area is allocated from the large pool. The amount of memory allocated is written to the `alert.log`.

```
Memoptimize Write allocated 2055M from large pool
```

If the request fails to allocate even the minimal memory requirement, then an error message is written to the `alert.log`.

```
Memoptimize Write disabled. Unable to allocate sufficient memory from large pool.
```

Details about Fast Ingest

The intent of fast-ingest is to support applications that generate lots of informational data that has important value in the aggregate but that doesn't necessarily require full ACID guarantees. Many applications in the Internet of Things (IoT) have a rapid "fire and forget" type workload, such as sensor data, smart meter data or even traffic cameras. For these applications, data might be collected and written to the database in high volumes for later analysis.

The following diagram shows how this might work with the Memoptimized Rowstore – Fast Ingest feature.

Figure 12-1 Fast-Ingest with high-frequency inserts.

![alt=Description of Figure 12-1 follows](.img/tgdba_fast-ingest2.png)  
[Description of "Figure 12-1 Fast-Ingest with high-frequency inserts."](img_text/fast-ingest2.md)

The ingested data is batched in the large pool and is not immediately written to the database. Thus, the ingest process is very fast. Very large volumes of data can be ingested efficiently without having to process individual rows. However, if the database goes down before the ingested data is written out to the database files, it is possible to lose data.

Fast ingest is very different from normal Oracle Database transaction processing where data is logged and never lost once "written" to the database (i.e. committed). In order to achieve the maximum ingest throughput, the normal Oracle transaction mechanisms are bypassed, and it is the responsibility of the application to check to see that all data was indeed written to the database. Special APIs have been added that can be called to check if the data has been written to the database.

The `commit` operation has no meaning in the context of fast ingest, because it is not a transaction in the traditional Oracle sense. There is no ability to rollback the inserts. You also cannot query the data until it has been flushed from the fast ingest buffers to disk. You can see some administrative information about the fast ingest buffers by querying the view `V$MEMOPTIMIZE_WRITE_AREA`.

You can also use the packages `DBMS_MEMOPTIMIZE` and `DBMS_MEMOPTIMIZE_ADMIN` to perform functions like flushing fast ingest data from the large pool and determining the sequence id of data that has been flushed.

Index operations and constraint checking is done only when the data is written from the fast ingest area in the large pool to disk. If primary key violations occur when the background processes write data to disk, then the database will not write those rows to the database.

Assuming (for most applications but not all) that all inserted data needs to be written to the database, it is critical that the application insert process checks to see that the inserted data has actually been written to the database before destroying that data. Only when that confirmation has occurred can the data be deleted from the inserting process.

> See Also:
> 
> -   [Prerequisites for Fast Ingest Table](tuning-system-global-area.md)
>     
> -   [Enabling a Table for Fast Ingest](tuning-system-global-area.md)
>     
> -   [Specifying a Hint for Using Fast Ingest for Data Inserts](tuning-system-global-area.md)
>     
> -   [Managing Fast Ingest Data in the Large Pool](tuning-system-global-area.md)
>     
> -   [Disabling a Table for Fast Ingest](tuning-system-global-area.md)
>     
> -   [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT-GUID-07D4439A-8E4E-4FBC-A403-1B0F0B9E0058) for more information about the deferred insert mechanism
