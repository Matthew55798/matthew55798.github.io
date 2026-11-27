### Prerequisites for Fast Ingest Table

Fast Ingest is not supported for tables with certain characteristics, objects, or partitioning.

When the Autonomous Database supports an item and does not have that limitation, it is so noted.

-   Tables with the following characteristics cannot use fast ingest:
    
    -   disk compression
    -   in-memory compression
    -   function-based indexes
    -   domain indexes
    -   bitmap indexes
    -   bitmap join indexes
    -   ref types
    -   varray types
    -   OID$ types
    -   unused columns
    -   LOBs
    -   triggers
    -   binary columns
    -   foreign keys
    -   row archival
    -   invisible columns \[Autonomous Database supports virtual columns.\]
-   The following objects cannot use fast ingest.
    
    -   Temporary tables
    -   Nested tables
    -   Index organized tables
    -   External tables
    -   Materialized views with on-demand refresh
    -   Sub-partitioning is not supported. \[Autonomous Database supports sub-partitioning.\]
-   The following partitioning types are not supported.
    
    -   REFERENCE
    -   SYSTEM
    -   INTERVAL \[Autonomous Database supports this.\]
    -   AUTOLIST \[Autonomous Database supports this.\]

The following are some additional considerations for fast ingest:

-   Assuming (for most applications but not all) that all inserted data needs to be written to the database, it is critical that the application implement process checks to see that the inserted data has actually been written to the database before destroying that data. Only when that confirmation has occurred can the data be deleted from the inserting process.
    
-   Because fast ingest buffers data in the large pool, there is a possibility of data loss in the event of a system failure. To avoid data loss, a client must keep a local copy of the data after performing inserts, so that it can replay the inserts in the event of a system failure before the data is written to disk. A client can use the `DBMS_MEMOPTIMIZE` package subprograms to track the durability of the inserts. After inserts are written to disk, a client can destroy its local copy of the inserted data.
    
-   Queries do not read data from the large pool, hence data inserted using fast ingest cannot be queried until it is written to disk.
    
-   Index operations are supported by fast ingest similar to the regular inserts. However, for fast ingest, database performs index operations while writing data to disk, and not while writing data into the large pool.
    
-   The size allocated to the fast ingest buffers in the Large pool is fixed once created. If the buffer fills, further ingest waits until the background processes drain the buffer.
    

> Note:
> 
> A table can be configured for using both fast ingest and fast lookup.

### Enabling a Table for Fast Ingest

You can enable a table for fast ingest by specifying the `MEMOPTIMIZE FOR WRITE` clause in the `CREATE TABLE` or `ALTER TABLE` statement.

To enable a table for fast ingest:

1.  In SQL\*Plus, log in to the database as a user with `ALTER TABLE` privileges.
    
2.  Run the `CREATE TABLE` or `ALTER TABLE` statement with the `MEMOPTIMIZE FOR WRITE` clause.
    
    The following example creates a new table `test_fast_ingest` and enables it for fast ingest:
    
    ```
    CREATE TABLE test_fast_ingest (
         id        NUMBER(5) PRIMARY KEY,
         test_col  VARCHAR2(15))
      SEGMENT CREATION IMMEDIATE
      MEMOPTIMIZE FOR WRITE;
    ```
    
    The following example enables the existing table `hr.employees` for fast ingest:
    
    ```
    ALTER TABLE hr.employees MEMOPTIMIZE FOR WRITE;
    ```
    

### Specifying a Hint for Using Fast Ingest for Data Inserts

You can use fast ingest for data inserts by specifying the `MEMOPTIMIZE_WRITE` hint in `INSERT` statements.

Prerequisites

This task assumes:

-   The table is already enabled for fast ingest.
    
-   The optimizer is allowed to use hints, meaning `optimizer_ignore_hints=FALSE`.
    

To use fast ingest for data inserts:

1.  In SQL\*Plus, log in to the database as a user with the privileges to insert data into tables.
    
2.  Run the `INSERT` statement with the `MEMOPTIMIZE_WRITE` hint for a table that is already enabled for fast ingest.
    
    For example:
    
    ```
    INSERT  /*+ MEMOPTIMIZE_WRITE */ INTO test_fast_ingest VALUES (1,'test');
    ```
    

> See Also:
> 
> "[Enabling a Table for Fast Ingest](tuning-system-global-area.md)"

### Disabling a Table for Fast Ingest

You can disable a table for fast ingest by specifying the `NO MEMOPTIMIZE FOR WRITE` clause in the `ALTER TABLE` statement.

To disable a table for fast ingest:

1.  In SQL\*Plus, log in to the database as a user with the `ALTER TABLE` privileges.
    
2.  Run the `ALTER TABLE` statement with the `NO MEMOPTIMIZE FOR WRITE` clause.
    
    The following example disables the table `hr.employees` for fast ingest:
    
    ```
    ALTER TABLE hr.employees NO MEMOPTIMIZE FOR WRITE;
    ```
    

### Managing Fast Ingest Data in the Large Pool

You can view the fast ingest data in the large pool using the `V$MEMOPTIMIZE_WRITE_AREA` view. You can also view and control the fast ingest data in the large pool using the subprograms of the packages `DBMS_MEMOPTIMIZE` and `DBMS_MEMOPTIMIZE_ADMIN`.

Overview of the V$MEMOPTIMIZE\_WRITE\_AREA view

The `V$MEMOPTIMIZE_WRITE_AREA` view provides the following information about the memory usage and data inserts in the large pool by fast ingest:

-   Total amount of memory allocated for fast ingest data in the large pool
    
-   Total amount of memory currently used by fast ingest data in the large pool
    
-   Total amount of memory currently free for storing fast ingest data in the large pool
    
-   Number of fast ingest insert operations for which data is still in the large pool and is yet to be written to disk
    
-   Number of clients currently using fast ingest for inserting data into the database
    

> See Also:
> 
> [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-C6904827-0F5B-436B-8C2D-0E487EB8BE70) for information about the `V$MEMOPTIMIZE_WRITE_AREA` view

Overview of the DBMS\_MEMOPTIMIZE package subprograms

You can use the following subprograms of the `DBMS_MEMOPTIMIZE` package to view and control the fast ingest data in the large pool:

| Subprogram            | Description                                                                                                                              |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `GET_APPLY_HWM_SEQID` | Returns the low high-water mark (low HWM) of sequence numbers of data records that are successfully written to disk by all the sessions. |
| `GET_WRITE_HWM_SEQID` | Returns the high-water mark (HWM) sequence number of the data record that is written to the large pool for the current session.          |
| `WRITE_END`           | Flushes all the fast ingest data from the large pool to disk for the current session.                                                    |

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS-GUID-49F0E799-97F0-41E7-9CD3-24AE3CAA8105) for information about the `DBMS_MEMOPTIMIZE` package

Overview of the DBMS\_MEMOPTIMIZE\_ADMIN package subprograms

You can use the following subprograms of the `DBMS_MEMOPTIMIZE_ADMIN` package to control the fast ingest data in the large pool:

| Subprogram     | Description                                                                        |
| -------------- | ---------------------------------------------------------------------------------- |
| `WRITES_FLUSH` | Flushes all the fast ingest data from the large pool to disk for all the sessions. |

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS-GUID-8D800B44-7360-4C8D-B91A-EBA7466D43B2) for information about the `DBMS_MEMOPTIMIZE_ADMIN` package

## Using Fast Lookup

Fast lookup enables fast data retrieval from database tables for applications, such as Internet of Things (IoT) applications.

Fast lookup uses a hash index that is stored in the SGA buffer area called memoptimize pool to provide fast access to blocks of tables permanently pinned in the buffer cache, thus avoiding disk I/O and improving query performance.

Steps for using fast lookup for a table

The following are the steps for using fast lookup for a table:

1.  Enable the memoptimize pool
    
    This task is achieved by setting the `MEMOPTIMIZE_POOL_SIZE` initialization parameter to a non-zero value.
    
    See "[Enabling the Memoptimize Pool](tuning-system-global-area.md)" for more information.
    
2.  Enable a table for fast lookup
    
    This task is achieved by specifying the `MEMOPTIMIZE FOR READ` clause in the `CREATE TABLE` or `ALTER TABLE` statement.
    
    See "[Enabling a Table for Fast Lookup](tuning-system-global-area.md)" for more information.
    

Limitations for using fast lookup

The following are the limitations for using fast lookup:

-   Tables enabled for fast lookup cannot be compressed.
    
-   Tables enabled for fast lookup must have a primary key constraint enabled.
    

> Note:
> 
> A table can be configured for using both fast ingest and fast lookup.

> See Also:
> 
> -   [Enabling the Memoptimize Pool](tuning-system-global-area.md)
>     
> -   [Enabling a Table for Fast Lookup](tuning-system-global-area.md)
>     
> -   [Disabling a Table for Fast Lookup](tuning-system-global-area.md)
>     
> -   [Managing Fast Lookup Data in the Memoptimize Pool](tuning-system-global-area.md)
>     
> -   [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT-GUID-D58DC90F-0ABB-4B1E-96C1-6094A04A5E12) for information about the memoptimize pool memory architecture
>     
> -   [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-D33BB2FE-94A7-475F-B8C8-CC9AC61B502F) for information about the `MEMOPTIMIZE_POOL_SIZE` initialization parameter

### Enabling the Memoptimize Pool

You must enable the memoptimize pool before using fast lookup. The memoptimize pool resides in the SGA, and stores the data and hash index for the tables that are enabled for fast lookup.

Prerequisites

This task assumes that the `COMPATIBLE` initialization parameter is set to `18.0.0` or higher.

To enable the memoptimize pool:

1.  In SQL\*Plus, log in to the database as a user with administrative privileges.
    
2.  Set the `MEMOPTIMIZE_POOL_SIZE` initialization parameter to a non-zero value. The minimum setting is `100 MB`. When you set this initialization parameter in a server parameter file (SPFILE) using the `ALTER SYSTEM` statement, you must specify `SCOPE=SPFILE`.
    
    For example, the following statement sets the memoptimize pool size to 10 GB:
    
    ```
    ALTER SYSTEM SET MEMOPTIMIZE_POOL_SIZE = 10G SCOPE=SPFILE;
    ```
    
3.  Restart the database for the change to take effect.
    

Example: Enabling the Memoptimize Pool

Assume that the `MEMOPTIMIZE_POOL_SIZE` initialization parameter is initially set to 0. The following example enables the memoptimize pool by setting the `MEMOPTIMIZE_POOL_SIZE` to 10 GB:

```
SQL> SHOW PARAMETER MEMOPTIMIZE_POOL_SIZE

NAME                   TYPE         VALUE
---------------------  -----------  -----
memoptimize_pool_size  big integer  0

SQL> ALTER SYSTEM SET MEMOPTIMIZE_POOL_SIZE=10G SCOPE=SPFILE;

System altered.

SQL> SHUTDOWN IMMEDIATE
Database closed.
Database dismounted.
ORACLE instance shut down.

SQL> STARTUP
ORACLE instance started.

Total System Global Area 1.1832E+10 bytes
Fixed Size                  9010864 bytes
Variable Size            1.1799E+10 bytes
Database Buffers           16777216 bytes
Redo Buffers                7766016 bytes
Database mounted.
Database opened.

SQL> SHOW PARAMETER MEMOPTIMIZE_POOL_SIZE

NAME                   TYPE         VALUE
---------------------  -----------  -----
memoptimize_pool_size  big integer  10G
```

> Note:
> 
> The `MEMOPTIMIZE_POOL_SIZE` value does count toward `SGA_TARGET`, but the database does not grow and shrink the memoptimize pool automatically. For example, if `SGA_TARGET` is 10 GB, and if `MEMOPTIMIZE_POOL_SIZE` is 1 GB, then a total of 9 GB is available for SGA memory other than the memoptimize pool.

> See Also:
> 
> -   [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT-GUID-D58DC90F-0ABB-4B1E-96C1-6094A04A5E12) for information about the memoptimize pool memory architecture
>     
> -   [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-D33BB2FE-94A7-475F-B8C8-CC9AC61B502F) for information about the `MEMOPTIMIZE_POOL_SIZE` initialization parameter

### Enabling a Table for Fast Lookup

You can enable a table for fast lookup by specifying the `MEMOPTIMIZE FOR READ` clause in the `CREATE TABLE` or `ALTER TABLE` statement.

Prerequisites

This task assumes that the memoptimize pool is enabled.

To enable a table for fast lookup:

1.  In SQL\*Plus, log in to the database as a user with `ALTER TABLE` privileges.
    
2.  Run the `CREATE TABLE` or `ALTER TABLE` statement with the `MEMOPTIMIZE FOR READ` clause for the table that needs to be enabled for fast lookup.
    
    The following example creates a new table `test_fast_lookup` and enables it for fast lookup:
    
    ```
    CREATE TABLE test_fast_lookup (
         id        NUMBER(5) PRIMARY KEY,
         test_col  VARCHAR2(15))
      MEMOPTIMIZE FOR READ;
    ```
    
    The following example enables the existing table `hr.employees` for fast lookup:
    
    ```
    ALTER TABLE hr.employees MEMOPTIMIZE FOR READ;
    ```
    

> See Also:
> 
> -   [Enabling the Memoptimize Pool](tuning-system-global-area.md)
>     
> -   [Disabling a Table for Fast Lookup](tuning-system-global-area.md)
>     
> -   [Managing Fast Lookup Data in the Memoptimize Pool](tuning-system-global-area.md)

### Disabling a Table for Fast Lookup

You can disable a table for fast lookup by specifying the `NO MEMOPTIMIZE FOR READ` clause in the `ALTER TABLE` statement.

Prerequisites

This task assumes that a table is already enabled for fast lookup.

To disable a table for fast lookup:

1.  In SQL\*Plus, log in to the database as a user with the `ALTER TABLE` privileges.
    
2.  Run the `ALTER TABLE` statement with the `NO MEMOPTIMIZE FOR READ` clause for the table that needs to be disabled for fast lookup.
    
    The following example disables the `hr.employees` table for fast lookup:
    
    ```
    ALTER TABLE hr.employees NO MEMOPTIMIZE FOR READ;
    ```
    

> See Also:
> 
> "[Enabling a Table for Fast Lookup](tuning-system-global-area.md)"

### Managing Fast Lookup Data in the Memoptimize Pool

The memoptimize pool stores the data (fast lookup data) of all the tables that are enabled for fast lookup. You can explicitly delete or populate fast lookup data for a table in the memoptimize pool using the `DBMS_MEMOPTIMIZE` package subprograms.

Overview of the DBMS\_MEMOPTIMIZE package subprograms

The following are the `DBMS_MEMOPTIMIZE` package subprograms that can be used to delete or populate fast lookup data for a table in the memoptimize pool:

| Subprogram    | Description                                                     |
| ------------- | --------------------------------------------------------------- |
| `DROP_OBJECT` | Removes fast lookup data for a table from the memoptimize pool. |
| `POPULATE`    | Populates fast lookup data for a table in the memoptimize pool. |

> See Also:
> 
> -   "[Enabling a Table for Fast Lookup](tuning-system-global-area.md)"
>     
> -   "[Enabling the Memoptimize Pool](tuning-system-global-area.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS-GUID-49F0E799-97F0-41E7-9CD3-24AE3CAA8105) for information about the `DBMS_MEMOPTIMIZE` package
>     
> -   [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT-GUID-D58DC90F-0ABB-4B1E-96C1-6094A04A5E12) for information about the memoptimize pool memory architecture
