# 10 Optimizer Statistics Concepts

Oracle Database **optimizer statistics** describe details about the database and its objects.

## Introduction to Optimizer Statistics

The optimizer **cost model** relies on statistics collected about the objects involved in a query, and the database and host where the query runs.

The optimizer uses statistics to get an estimate of the number of rows (and number of bytes) retrieved from a table, partition, or index. The optimizer estimates the cost for the access, determines the cost for possible plans, and then picks the [execution plan](glossary.md) with the lowest cost.

Optimizer statistics include the following:

-   Table statistics
    
    -   Number of rows
        
    -   Number of blocks
        
    -   Average row length
        
-   Column statistics
    
    -   Number of distinct values (NDV) in a column
        
    -   Number of nulls in a column
        
    -   Data distribution (histogram)
        
    -   Extended statistics
        
-   Index statistics
    
    -   Number of leaf blocks
        
    -   Number of levels
        
    -   Index clustering factor
        
-   System statistics
    
    -   I/O performance and utilization
        
    -   CPU performance and utilization
        

As shown in [Figure 10-1](optimizer-statistics-concepts.md), the database stores optimizer statistics for tables, columns, indexes, and the system in the data dictionary. You can access these statistics using data dictionary views.

> Note:
> 
> The optimizer statistics are different from the performance statistics visible through `V$` views.

Figure 10-1 Optimizer Statistics

![alt=Description of Figure 10-1 follows](.img/tgsql_tgsql_vm_009.png)  
[Description of "Figure 10-1 Optimizer Statistics"](img_text/tgsql_vm_009.md)

## About Optimizer Statistics Types

The optimizer collects statistics on different types of database objects and characteristics of the database environment.

### Table Statistics

Table statistics contain metadata that the optimizer uses when developing an execution plan.

#### Permanent Table Statistics

In Oracle Database, table statistics include information about rows and blocks.

The optimizer uses these statistics to determine the cost of table scans and table joins. The database tracks all relevant statistics about permanent tables. For example, table statistics stored in `DBA_TAB_STATISTICS` track the following:

-   Number of rows
    
    The database uses the row count stored in `DBA_TAB_STATISTICS` when determining [cardinality](glossary.md).
    
-   Average row length
-   Number of data blocks
    
    The optimizer uses the number of data blocks with the `DB_FILE_MULTIBLOCK_READ_COUNT` initialization parameter to determine the base table access cost.
    
-   Number of empty data blocks
    

`DBMS_STATS.GATHER_TABLE_STATS` commits before gathering statistics on permanent tables.

Example 10-1 Table Statistics

This example queries table statistics for the `sh.customers` table.

```
SELECT NUM_ROWS, AVG_ROW_LEN, BLOCKS, 
       EMPTY_BLOCKS, LAST_ANALYZED
FROM   DBA_TAB_STATISTICS
WHERE  OWNER='SH'
AND    TABLE_NAME='CUSTOMERS';
```

Sample output appears as follows:

```
NUM_ROWS AVG_ROW_LEN     BLOCKS EMPTY_BLOCKS LAST_ANAL
---------- ----------- ---------- ------------ ---------
     55500         189       1517            0 25-MAY-17
```

> See Also:
> 
> -   "[About Optimizer Initialization Parameters](influencing-the-optimizer.md)"
>     
> -   "[Gathering Schema and Table Statistics](gathering-optimizer-statistics.md)"
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23376) for a description of the `DBA_TAB_STATISTICS` view and the `DB_FILE_MULTIBLOCK_READ_COUNT` initialization parameter

#### Temporary Table Statistics

`DBMS_STATS` can gather statistics for both permanent and global temporary tables, but additional considerations apply to the latter.

##### Types of Temporary Tables

Temporary tables are classified as global, private, or cursor-duration.

In all types of temporary table, the data is only visible to the session that inserts it. The tables differ as follows:

-   A **global temporary table** is an explicitly created persistent object that stores intermediate session-private data for a specific duration.
    
    The table is global because the definition is visible to all sessions. The `ON COMMIT` clause of `CREATE GLOBAL TEMPORARY TABLE` indicates whether the table is transaction-specific (`DELETE ROWS`) or session-specific (`PRESERVE ROWS`). Optimizer statistics for global temporary tables can be shared or session-specific.
    
-   A **private temporary table** is an explicitly created object, defined by private memory-only metadata, that stores intermediate session-private data for a specific duration.
    
    The table is private because the definition is visible only to the session that created the table. The `ON COMMIT` clause of `CREATE PRIVATE TEMPORARY TABLE` indicates whether the table is transaction-specific (`DROP DEFINITION`) or session-specific (`PRESERVE DEFINITION`).
    
-   A **cursor-duration temporary table** is an implicitly created memory-only object that is associated with a cursor.
    
    Unlike global and private temporary tables, `DBMS_STATS` cannot gather statistics for cursor-duration temporary tables.
    

The tables differ in where they store data, how they are created and dropped, and in the duration and visibility of metadata. Note that the database allocates storage space when a session first inserts data into a global temporary table, not at table creation.

Table 10-1 Important Characteristics of Temporary Tables

| Characteristic                              | Global Temporary Table                                 | Private Temporary Table                                                                                                            | Cursor-Duration Temporary Table                       |
| ------------------------------------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Visibility of Data                          | Session inserting data                                 | Session inserting data                                                                                                             | Session inserting data                                |
| Storage of Data                             | Persistent                                             | Memory or tempfiles, but only for the duration of the session or transaction                                                       | Only in memory                                        |
| Visibility of Metadata                      | All sessions                                           | Session that created table (in `USER_PRIVATE_TEMP_TABLES` view, which is based on a `V$` view)                                     | Session executing cursor                              |
| Duration of Metadata                        | Until table is explicitly dropped                      | Until table is explicitly dropped, or end of session (`PRESERVE DEFINITION`) or transaction (`DROP DEFINITION`)                    | Until cursor ages out of shared pool                  |
| Creation of Table                           | `CREATE GLOBAL TEMPORARY TABLE` (supports `AS SELECT`) | `CREATE PRIVATE TEMPORARY TABLE` (supports `AS SELECT`)                                                                            | Implicitly created when optimizer considers it useful |
| Effect of Creation on Existing Transactions | No implicit commit                                     | No implicit commit                                                                                                                 | No implicit commit                                    |
| Naming Rules                                | Same as for permanent tables                           | Must begin with `ORA$PTT_`                                                                                                         | Internally generated unique name                      |
| Dropping of Table                           | `DROP GLOBAL TEMPORARY TABLE`                          | `DROP PRIVATE TEMPORARY TABLE`, or implicitly dropped at end of session (`PRESERVE DEFINITION`) or transaction (`DROP DEFINITION`) | Implicitly dropped at end of session                  |

> See Also:
> 
> -   "[Cursor-Duration Temporary Tables](query-transformations.md)"
>     
> -   [Oracle Database Administrator’s Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN-GUID-A48CB362-FC15-4A26-8386-906A55F6788E) to learn how to manage temporary tables

##### Statistics for Global Temporary Tables

`DBMS_STATS` collects the same types of statistics for global temporary tables as for permanent tables.

> Note:
> 
> You cannot collect statistics for private temporary tables.

The following table shows how global temporary tables differ in how they gather and store optimizer statistics, depending on whether the tables are scoped to a transaction or session.

Table 10-2 Optimizer Statistics for Global Temporary Tables

| Characteristic                    | Transaction-Specific | Session-Specific  |
| --------------------------------- | -------------------- | ----------------- |
| Effect of `DBMS_STATS` collection | Does not commit      | Commits           |
| Storage of statistics             | Memory only          | Dictionary tables |
| Histogram creation                | Not supported        | Supported         |

The following procedures do not commit for transaction-specific temporary tables, so that rows in these tables are not deleted:

-   `GATHER_TABLE_STATS`
    
-   `DELETE_obj_STATS`, where `obj` is `TABLE`, `COLUMN`, or `INDEX`
    
-   `SET_obj_STATS`, where `obj` is `TABLE`, `COLUMN`, or `INDEX`
    
-   `GET_obj_STATS`, where `obj` is `TABLE`, `COLUMN`, or `INDEX`
    

The preceding program units observe the `GLOBAL_TEMP_TABLE_STATS` statistics preference. For example, if the table preference is set to `SESSION`, then `SET_TABLE_STATS` sets the session statistics, and `GATHER_TABLE_STATS` preserves all rows in a transaction-specific temporary table. If the table preference is set to `SHARED`, however, then `SET_TABLE_STATS` sets the shared statistics, and `GATHER_TABLE_STATS` deletes all rows from a transaction-specific temporary table.

> See Also:
> 
> -   "[Gathering Schema and Table Statistics](gathering-optimizer-statistics.md)"
>     
> -   [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT88820) to learn about global temporary tables
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-CA6A56B9-0540-45E9-B1D7-D78769B7714C) to learn about the `DBMS_STATS.GATHER_TABLE_STATS` procedure

##### Shared and Session-Specific Statistics for Global Temporary Tables

Starting in Oracle Database 12c, you can set the table-level preference `GLOBAL_TEMP_TABLE_STATS` to make statistics on a global temporary table shared (`SHARED`) or session-specific (`SESSION`).

When `GLOBAL_TEMP_TABLE_STATS` is `SESSION`, you can gather optimizer statistics for a global temporary table in one session, and then use the statistics for this session only. Meanwhile, users can continue to maintain a shared version of the statistics. During optimization, the optimizer first checks whether a global temporary table has session-specific statistics. If yes, then the optimizer uses them. Otherwise, the optimizer uses shared statistics if they exist.

> Note:
> 
> In releases before Oracle Database 12c, the database did not maintain optimizer statistics for global temporary tables and non-global temporary tables differently. The database maintained one version of the statistics shared by all sessions, even though data in different sessions could differ.

Session-specific optimizer statistics have the following characteristics:

-   Dictionary views that track statistics show both the shared statistics and the session-specific statistics in the current session.
    
    The views are `DBA_TAB_STATISTICS`, `DBA_IND_STATISTICS`, `DBA_TAB_HISTOGRAMS`, and `DBA_TAB_COL_STATISTICS` (each view has a corresponding `USER_` and `ALL_` version). The `SCOPE` column shows whether statistics are session-specific or shared. Session-specific statistics must be stored in the data dictionary so that multiple processes can access them in Oracle RAC.
    
-   `CREATE ... AS SELECT` automatically gathers optimizer statistics. When `GLOBAL_TEMP_TABLE_STATS` is set to `SHARED`, however, you must gather statistics manually using `DBMS_STATS`.
    
-   Pending statistics are not supported.
    
-   Other sessions do not share a cursor that uses the session-specific statistics.
    
    Different sessions can share a cursor that uses shared statistics, as in releases earlier than Oracle Database 12c. The same session can share a cursor that uses session-specific statistics.
    
-   By default, `GATHER_TABLE_STATS` for the temporary table immediately invalidates previous cursors compiled in the same session. However, this procedure does not invalidate cursors compiled in other sessions.
    

> See Also:
> 
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-CDAA4742-5398-4A64-B871-E39F38D0021F) to learn about the `GLOBAL_TEMP_TABLE_STATS` preference
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-03D846F8-5906-42FE-983B-E3434F5545A7) for a description of the `DBA_TAB_STATISTICS` view

### Column Statistics

Column statistics track information about column values and data distribution.

The optimizer uses column statistics to generate accurate cardinality estimates and make better decisions about index usage, join orders, join methods, and so on. For example, statistics in `DBA_TAB_COL_STATISTICS` track the following:

-   Number of distinct values
    
-   Number of nulls
    
-   High and low values
    
-   Histogram-related information
    

The optimizer can use [extended statistics](glossary.md), which are a special type of column statistics. These statistics are useful for informing the optimizer of logical relationships among columns.

> See Also:
> 
> -   "[Histograms](histograms.md)"
>     
> -   "[About Statistics on Column Groups](managing-extended-statistics.md)"
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23376) for a description of the `DBA_TAB_COL_STATISTICS` view

### Index Statistics

The **index statistics** include information about the number of index levels, the number of index blocks, and the relationship between the index and the data blocks. The optimizer uses these statistics to determine the cost of index scans.

#### Types of Index Statistics

The `DBA_IND_STATISTICS` view tracks index statistics.

Statistics include the following:

-   Levels
    
    The `BLEVEL` column shows the number of blocks required to go from the root block to a leaf block. A B-tree index has two types of blocks: branch blocks for searching and leaf blocks that store values. See [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT1170) for a conceptual overview of B-tree indexes.
    
-   Distinct keys
    
    This columns tracks the number of distinct indexed values. If a unique constraint is defined, and if no `NOT NULL` constraint is defined, then this value equals the number of non-null values.
    
-   Average number of leaf blocks for each distinct indexed key
    
-   Average number of data blocks pointed to by each distinct indexed key
    

> See Also:
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23376) for a description of the `DBA_IND_STATISTICS` view

Example 10-2 Index Statistics

This example queries some index statistics for the `cust_lname_ix` and `customers_pk` indexes on the `sh.customers` table (sample output included):

```
SELECT INDEX_NAME, BLEVEL, LEAF_BLOCKS AS "LEAFBLK", DISTINCT_KEYS AS "DIST_KEY",
       AVG_LEAF_BLOCKS_PER_KEY AS "LEAFBLK_PER_KEY",
       AVG_DATA_BLOCKS_PER_KEY AS "DATABLK_PER_KEY"
FROM   DBA_IND_STATISTICS
WHERE  OWNER = 'SH'
AND    INDEX_NAME IN ('CUST_LNAME_IX','CUSTOMERS_PK');

INDEX_NAME     BLEVEL LEAFBLK DIST_KEY LEAFBLK_PER_KEY DATABLK_PER_KEY
-------------- ------ ------- -------- --------------- ---------------
CUSTOMERS_PK        1     115    55500               1               1
CUST_LNAME_IX       1     141      908               1              10
```

#### Index Clustering Factor

For a B-tree index, the **index clustering factor** measures the physical grouping of rows in relation to an index value, such as last name.

The index clustering factor helps the optimizer decide whether an index scan or full table scan is more efficient for certain queries). A low clustering factor indicates an efficient index scan.

A clustering factor that is close to the number of blocks in a table indicates that the rows are physically ordered in the table blocks by the index key. If the database performs a [full table scan](glossary.md), then the database tends to retrieve the rows as they are stored on disk sorted by the index key. A clustering factor that is close to the number of rows indicates that the rows are scattered randomly across the database blocks in relation to the index key. If the database performs a full table scan, then the database would not retrieve rows in any sorted order by this index key.

The clustering factor is a property of a specific index, not a table. If multiple indexes exist on a table, then the clustering factor for one index might be small while the factor for another index is large. An attempt to reorganize the table to improve the clustering factor for one index may degrade the clustering factor of the other index.

Example 10-3 Index Clustering Factor

This example shows how the optimizer uses the index clustering factor to determine whether using an index is more effective than a full table scan.

1.  Start SQL\*Plus and connect to a database as `sh`, and then query the number of rows and blocks in the `sh.customers` table (sample output included):
    
    ```
    SELECT  table_name, num_rows, blocks
    FROM    user_tables
    WHERE   table_name='CUSTOMERS';
     
    TABLE_NAME                       NUM_ROWS     BLOCKS
    ------------------------------ ---------- ----------
    CUSTOMERS                           55500       1486
    ```
    
2.  Create an index on the `customers.cust_last_name` column.
    
    For example, execute the following statement:
    
    ```
    CREATE INDEX CUSTOMERS_LAST_NAME_IDX ON customers(cust_last_name);
    ```
    
3.  Query the index clustering factor of the newly created index.
    
    The following query shows that the `customers_last_name_idx` index has a high clustering factor because the clustering factor is significantly more than the number of blocks in the table:
    
    ```
    SELECT index_name, blevel, leaf_blocks, clustering_factor
    FROM   user_indexes
    WHERE  table_name='CUSTOMERS'
    AND    index_name= 'CUSTOMERS_LAST_NAME_IDX';
     
    INDEX_NAME                         BLEVEL LEAF_BLOCKS CLUSTERING_FACTOR
    ------------------------------ ---------- ----------- -----------------
    CUSTOMERS_LAST_NAME_IDX                 1         141              9859
    ```
    
4.  Create a new copy of the `customers` table, with rows ordered by `cust_last_name`.
    
    For example, execute the following statements:
    
    ```
    DROP TABLE customers3 PURGE;
    CREATE TABLE customers3 AS 
      SELECT * 
      FROM   customers 
      ORDER BY cust_last_name;
    ```
    
5.  Gather statistics on the `customers3` table.
    
    For example, execute the `GATHER_TABLE_STATS` procedure as follows:
    
    ```
    EXEC DBMS_STATS.GATHER_TABLE_STATS(null,'CUSTOMERS3');
    ```
    
6.  Query the number of rows and blocks in the `customers3` table .
    
    For example, enter the following query (sample output included):
    
    ```
    SELECT    TABLE_NAME, NUM_ROWS, BLOCKS
    FROM      USER_TABLES
    WHERE     TABLE_NAME='CUSTOMERS3';
     
    TABLE_NAME                       NUM_ROWS     BLOCKS
    ------------------------------ ---------- ----------
    CUSTOMERS3                          55500       1485
    ```
    
7.  Create an index on the `cust_last_name` column of `customers3`.
    
    For example, execute the following statement:
    
    ```
    CREATE INDEX CUSTOMERS3_LAST_NAME_IDX ON customers3(cust_last_name);
    ```
    
8.  Query the index clustering factor of the `customers3_last_name_idx` index.
    
    The following query shows that the `customers3_last_name_idx` index has a lower clustering factor:
    
    ```
    SELECT INDEX_NAME, BLEVEL, LEAF_BLOCKS, CLUSTERING_FACTOR
    FROM   USER_INDEXES
    WHERE  TABLE_NAME = 'CUSTOMERS3'
    AND    INDEX_NAME = 'CUSTOMERS3_LAST_NAME_IDX';
     
    INDEX_NAME                         BLEVEL LEAF_BLOCKS CLUSTERING_FACTOR
    ------------------------------ ---------- ----------- -----------------
    CUSTOMERS3_LAST_NAME_IDX                1         141              1455
    ```
    
    The table `customers3` has the same data as the original `customers` table, but the index on `customers3` has a much lower clustering factor because the data in the table is ordered by the `cust_last_name`. The clustering factor is now about 10 times the number of blocks instead of 70 times.
    
9.  Query the `customers` table.
    
    For example, execute the following query (sample output included):
    
    ```
    SELECT cust_first_name, cust_last_name
    FROM   customers
    WHERE  cust_last_name BETWEEN 'Puleo' AND 'Quinn';
     
    CUST_FIRST_NAME      CUST_LAST_NAME
    -------------------- ----------------------------------------
    Vida                 Puleo
    Harriett             Quinlan
    Madeleine            Quinn
    Caresse              Puleo
    ```
    
10.  Display the cursor for the query.
     
     For example, execute the following query (partial sample output included):
     
     ```
     SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR());
     
     -------------------------------------------------------------------------------
     | Id | Operation                 | Name      | Rows |Bytes|Cost (%CPU)| Time  |
     -------------------------------------------------------------------------------
     |   0| SELECT STATEMENT          |           |      |     | 405 (100)|        |
     |*  1|  TABLE ACCESS STORAGE FULL| CUSTOMERS |  2335|35025| 405   (1)|00:00:01|
     -------------------------------------------------------------------------------
     ```
     
     The preceding plan shows that the optimizer did not use the index on the original `customers` tables.
     
11.  Query the `customers3` table.
     
     For example, execute the following query (sample output included):
     
     ```
     SELECT cust_first_name, cust_last_name
     FROM   customers3
     WHERE  cust_last_name BETWEEN 'Puleo' AND 'Quinn';
      
     CUST_FIRST_NAME      CUST_LAST_NAME
     -------------------- ----------------------------------------
     Vida                 Puleo
     Harriett             Quinlan
     Madeleine            Quinn
     Caresse              Puleo
     ```
     
12.  Display the cursor for the query.
     
     For example, execute the following query (partial sample output included):
     
     ```
     SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR());
     
     ---------------------------------------------------------------------------------------
     |Id| Operation                   | Name                   |Rows|Bytes|Cost(%CPU)| Time|
     ---------------------------------------------------------------------------------------
     | 0| SELECT STATEMENT            |                        |    |     |69(100)|        |
     | 1|  TABLE ACCESS BY INDEX ROWID|CUSTOMERS3              |2335|35025|69(0)  |00:00:01|
     |*2|   INDEX RANGE SCAN          |CUSTOMERS3_LAST_NAME_IDX|2335|     |7(0)   |00:00:01|
     ---------------------------------------------------------------------------------------
     ```
     
     The result set is the same, but the optimizer chooses the index. The plan cost is much less than the cost of the plan used on the original `customers` table.
     
13.  Query `customers` with a hint that forces the optimizer to use the index.
     
     For example, execute the following query (partial sample output included):
     
     ```
     SELECT /*+ index (Customers CUSTOMERS_LAST_NAME_IDX) */ cust_first_name, 
            cust_last_name 
     FROM   customers 
     WHERE  cust_last_name BETWEEN 'Puleo' and 'Quinn';
      
     CUST_FIRST_NAME      CUST_LAST_NAME
     -------------------- ----------------------------------------
     Vida                 Puleo
     Caresse              Puleo
     Harriett             Quinlan
     Madeleine            Quinn
     ```
     
14.  Display the cursor for the query.
     
     For example, execute the following query (partial sample output included):
     
     ```
     SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR());
     
     ---------------------------------------------------------------------------------------
     | Id | Operation                | Name                  |Rows|Bytes|Cost(%CPU)|Time   |
     ---------------------------------------------------------------------------------------
     | 0| SELECT STATEMENT            |                       |    |     |422(100)|        |
     | 1|  TABLE ACCESS BY INDEX ROWID|CUSTOMERS              |335 |35025|422(0)  |00:00:01|
     |*2|   INDEX RANGE SCAN          |CUSTOMERS_LAST_NAME_IDX|2335|     |7(0)    |00:00:01|
     ---------------------------------------------------------------------------------------
     ```
     
     The preceding plan shows that the cost of using the index on `customers` is higher than the cost of a full table scan. Thus, using an index does not necessarily improve performance. The index clustering factor is a measure of whether an index scan is more effective than a full table scan.
     

#### Effect of Index Clustering Factor on Cost: Example

This example illustrates how the index clustering factor can influence the cost of table access.

Consider the following scenario:

-   A table contains 9 rows that are stored in 3 data blocks.
    
-   The `col1` column currently stores the values `A`, `B`, and `C`.
    
-   A nonunique index named `col1_idx` exists on `col1` for this table.
    

Example 10-4 Collocated Data

Assume that the rows are stored in the data blocks as follows:

```
Block 1       Block 2        Block 3
-------       -------        -------
A  A  A       B  B  B        C  C  C
```

In this example, the index clustering factor for `col1_idx` is low. The rows that have the same indexed column values for `col1` are in the same data blocks in the table. Thus, the cost of using an index range scan to return all rows with value `A` is low because only one block in the table must be read.

Example 10-5 Scattered Data

Assume that the same rows are scattered across the data blocks as follows:

```
Block 1       Block 2        Block 3
-------       -------        -------
A  B  C       A  C  B        B  A  C
```

In this example, the index clustering factor for `col1_idx` is higher. The database must read all three blocks in the table to retrieve all rows with the value `A` in `col1`.

> See Also:
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23376) for a description of the `DBA_INDEXES` view
