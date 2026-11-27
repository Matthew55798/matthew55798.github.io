# 8 Optimizer Access Paths

An **access path** is a technique used by a query to retrieve rows from a row source.

## Introduction to Access Paths

A **row source** is a set of rows returned by a step in an execution plan. A row source can be a table, view, or result of a join or grouping operation.

A unary operation such as an [access path](glossary.md), which is a technique used by a query to retrieve rows from a row source, accepts a single row source as input. For example, a full table scan is the retrieval of rows of a single row source. In contrast, a join is binary and receives inputs from exactly two row sources

The database uses different access paths for different relational data structures. The following table summarizes common access paths for the major data structures.

Table 8-1 Data Structures and Access Paths

| Access Path                                            | Heap-Organized Tables | B-Tree Indexes and IOTs | Bitmap Indexes | Table Clusters |
| ------------------------------------------------------ | --------------------- | ----------------------- | -------------- | -------------- |
| [Full Table Scans](optimizer-access-paths.md)          | x                     |                         |                |                |
| [Table Access by Rowid](optimizer-access-paths.md)     | x                     |                         |                |                |
| [Sample Table Scans](optimizer-access-paths.md)        | x                     |                         |                |                |
| [Index Unique Scans](optimizer-access-paths.md)        |                       | x                       |                |                |
| [Index Range Scans](optimizer-access-paths.md)         |                       | x                       |                |                |
| [Index Full Scans](optimizer-access-paths.md)          |                       | x                       |                |                |
| [Index Fast Full Scans](optimizer-access-paths.md)     |                       | x                       |                |                |
| [Index Skip Scans](optimizer-access-paths.md)          |                       | x                       |                |                |
| [Index Join Scans](optimizer-access-paths.md)          |                       | x                       |                |                |
| [Bitmap Index Single Value](optimizer-access-paths.md) |                       |                         | x              |                |
| [Bitmap Index Range Scans](optimizer-access-paths.md)  |                       |                         | x              |                |
| [Bitmap Merge](optimizer-access-paths.md)              |                       |                         | x              |                |
| Bitmap Index Range Scans                               |                       |                         | x              |                |
| [Cluster Scans](optimizer-access-paths.md)             |                       |                         |                | x              |
| [Hash Scans](optimizer-access-paths.md)                |                       |                         |                | x              |

The optimizer considers different possible execution plans, and then assigns each plan a [cost](glossary.md). The optimizer chooses the plan with the lowest cost. In general, index access paths are more efficient for statements that retrieve a small subset of table rows, whereas full table scans are more efficient when accessing a large portion of a table.

> See Also:
> 
> -   "[Joins](joins.md)"
>     
> -   "[Cost-Based Optimization](query-optimizer-concepts.md)"
>     
> -   [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT88798) for an overview of these structures

## Table Access Paths

A table is the basic unit of data organization in an Oracle database.

Relational tables are the most common table type. Relational tables have with the following organizational characteristics:

-   A [heap-organized table](glossary.md) does not store rows in any particular order.
    
-   An [index-organized table](glossary.md) orders rows according to the primary key values.
    
-   An [external table](glossary.md) is a read-only table whose metadata is stored in the database but whose data is stored outside the database.
    

> See Also:
> 
> -   [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT211) for an overview of tables
>     
> -   [Oracle Database Administrator’s Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN015) to learn how to manage tables

### About Heap-Organized Table Access

By default, a table is organized as a heap, which means that the database places rows where they fit best rather than in a user-specified order.

As users add rows, the database places the rows in the first available free space in the data segment. Rows are not guaranteed to be retrieved in the order in which they were inserted.

#### Row Storage in Data Blocks and Segments: A Primer

The database stores rows in data blocks. In tables, the database can write a row anywhere in the bottom part of the block. Oracle Database uses the block overhead, which contains the row directory and table directory, to manage the block itself.

An extent is made up of logically contiguous data blocks. The blocks may not be physically contiguous on disk. A segment is a set of extents that contains all the data for a logical storage structure within a tablespace. For example, Oracle Database allocates one or more extents to form the data segment for a table. The database also allocates one or more extents to form the index segment for a table.

By default, the database uses automatic segment space management (ASSM) for permanent, locally managed tablespaces. When a session first inserts data into a table, the database formats a bitmap block. The bitmap tracks the blocks in the segment. The database uses the bitmap to find free blocks and then formats each block before writing to it. ASSM spread out inserts among blocks to avoid concurrency issues.

The high water mark (HWM) is the point in a segment beyond which data blocks are unformatted and have never been used. Below the HWM, a block may be formatted and written to, formatted and empty, or unformatted. The low high water mark (low HWM) marks the point below which all blocks are known to be formatted because they either contain data or formerly contained data.

During a full table scan, the database reads all blocks up to the low HWM, which are known to be formatted, and then reads the segment bitmap to determine which blocks between the HWM and low HWM are formatted and safe to read. The database knows not to read past the HWM because these blocks are unformatted.

> See Also:
> 
> [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT302) to learn about data block storage

#### Importance of Rowids for Row Access

Every row in a heap-organized table has a rowid unique to this table that corresponds to the physical address of a row piece. A rowid is a 10-byte physical address of a row.

The rowid points to a specific file, block, and row number. For example, in the rowid `AAAPecAAFAAAABSAAA`, the final `AAA` represents the row number. The row number is an index into a row directory entry. The row directory entry contains a pointer to the location of the row on the block.

The database can sometimes move a row in the bottom part of the block. For example, if row movement is enabled, then the row can move because of partition key updates, Flashback Table operations, shrink table operations, and so on. If the database moves a row within a block, then the database updates the row directory entry to modify the pointer. The rowid stays constant.

Oracle Database uses rowids internally for the construction of indexes. For example, each key in a B-tree index is associated with a rowid that points to the address of the associated row. Physical rowids provide the fastest possible access to a table row, enabling the database to retrieve a row in as little as a single I/O.

> See Also:
> 
> [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT1130) to learn about rowids

#### Direct Path Reads

In a **direct path read**, the database reads buffers from disk directly into the PGA, bypassing the SGA entirely.

The following figure shows the difference between scattered and sequential reads, which store buffers in the SGA, and direct path reads.

Figure 8-1 Direct Path Reads

![alt=Description of Figure 8-1 follows](.img/tgsql_pfgrf210.png)  
[Description of "Figure 8-1 Direct Path Reads"](img_text/pfgrf210.md)

Situations in which Oracle Database may perform direct path reads include:

-   Execution of a `CREATE TABLE AS SELECT` statement
    
-   Execution of an `ALTER REBUILD` or `ALTER MOVE` statement
    
-   Reads from a temporary tablespace
    
-   Parallel queries
    
-   Reads from a LOB segment
    

> See Also:
> 
> [Oracle Database Performance Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TGDBA-GUID-2833BD11-FDF6-4134-A0DD-62E8CB32AE2C) to learn about wait events for direct path reads

### Full Table Scans

A **full table scan** reads all rows from a table, and then filters out those rows that do not meet the selection criteria.

#### When the Optimizer Considers a Full Table Scan

In general, the optimizer chooses a full table scan when it cannot use a different access path, or another usable access path is higher cost.

The following table shows typical reasons for choosing a full table scan.

Table 8-2 Typical Reasons for a Full Table Scan

| Reason                                                                                           | Explanation                                                                                                                                                                                                                                                                                                                                                                                                                       | To Learn More                                                                                                                                                  |
| ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No index exists.                                                                                 | If no index exists, then the optimizer uses a full table scan.                                                                                                                                                                                                                                                                                                                                                                    | [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT-GUID-DE7A95BC-6E4A-47EA-9FC5-B85B54F8CF41)               |
| The query predicate applies a function to the indexed column.                                    | Unless the index is a function-based index, the database indexes the values of the column, not the values of the column with the function applied. A typical application-level mistake is to index a character column, such as `char_col`, and then query the column using syntax such as `WHERE char_col=1`. The database implicitly applies a `TO_NUMBER` function to the constant number `1`, which prevents use of the index. | [Oracle Database Development Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-44AD4D28-A056-4977-B2F7-AC1BC50EDC87)            |
| A `SELECT COUNT(*)` query is issued, and an index exists, but the indexed column contains nulls. | The optimizer cannot use the index to count the number of table rows because the index cannot contain null entries.                                                                                                                                                                                                                                                                                                               | "[B-Tree Indexes and Nulls](optimizer-access-paths.md)"                                                                                                        |
| The query predicate does not use the leading edge of a B-tree index.                             | For example, an index might exist on `employees(first_name,last_name)`. If a user issues a query with the predicate `WHERE last_name='KING'`, then the optimizer may not choose an index because column `first_name` is not in the predicate. However, in this situation the optimizer may choose to use an index skip scan.                                                                                                      | "[Index Skip Scans](optimizer-access-paths.md)"                                                                                                                |
| The query is [unselective](glossary.md).                                                         | If the optimizer determines that the query requires most of the blocks in the table, then it uses a full table scan, even though indexes are available. Full table scans can use larger I/O calls. Making fewer large I/O calls is cheaper than making many smaller calls.                                                                                                                                                        | "[Selectivity](query-optimizer-concepts.md)"                                                                                                                   |
| The table statistics are stale.                                                                  | For example, a table was small, but now has grown large. If the table statistics are stale and do not reflect the current size of the table, then the optimizer does not know that an index is now most efficient than a full table scan.                                                                                                                                                                                         | "[Introduction to Optimizer Statistics](optimizer-statistics-concepts.md)"                                                                                     |
| The table is small.                                                                              | If a table contains fewer than n blocks under the high water mark, where n equals the setting for the `DB_FILE_MULTIBLOCK_READ_COUNT` initialization parameter, then a full table scan may be cheaper than an index range scan. The scan may be less expensive regardless of the fraction of tables being accessed or indexes present.                                                                                            | [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-69E45087-14DF-492B-B55A-8F2E936947A5)              |
| The table has a high degree of parallelism.                                                      | A high degree of parallelism for a table skews the optimizer toward full table scans over range scans. Query the value in the `ALL_TABLES.DEGREE` column to determine the degree of parallelism.                                                                                                                                                                                                                                  | [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-6823CD28-0681-468E-950B-966C6F71325D)              |
| The query uses a full table scan hint.                                                           | The hint ``FULL(`table` `alias`)`` instructs the optimizer to use a full table scan.                                                                                                                                                                                                                                                                                                                                              | [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF-GUID-581F6C91-1395-4ED0-81DE-59AE168FE183) |

#### How a Full Table Scan Works

In a full table scan, the database sequentially reads every formatted block under the high water mark. The database reads each block only once.

The following graphic depicts a scan of a table segment, showing how the scan skips unformatted blocks below the high water mark.

Figure 8-2 High Water Mark

![alt=Description of Figure 8-2 follows](.img/tgsql_cncpt371.png)  
[Description of "Figure 8-2 High Water Mark"](img_text/cncpt371.md)

Because the blocks are adjacent, the database can speed up the scan by making I/O calls larger than a single block, known as a [multiblock read](glossary.md). The size of a read call ranges from one block to the number of blocks specified by the `DB_FILE_MULTIBLOCK_READ_COUNT` initialization parameter. For example, setting this parameter to `4` instructs the database to read up to 4 blocks in a single call.

The algorithms for caching blocks during full table scans are complex. For example, the database caches blocks differently depending on whether tables are small or large.

> See Also:
> 
> -   "[Table 19-2](influencing-the-optimizer.md)"
>     
> -   [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT1224) for an overview of the default caching mode
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10037) to learn about the `DB_FILE_MULTIBLOCK_READ_COUNT` initialization parameter

#### Full Table Scan: Example

This example scans the `hr.employees` table.

The following statement queries monthly salaries over $4000:

```
SELECT salary 
FROM   hr.employees 
WHERE  salary > 4000;
```

Example 8-1 Full Table Scan

The following plan was retrieved using the `DBMS_XPLAN.DISPLAY_CURSOR` function. Because no index exists on the `salary` column, the optimizer cannot use an index range scan, and so uses a full table scan.

```
SQL_ID  54c20f3udfnws, child number 0
-------------------------------------
select salary from hr.employees where salary > 4000
 
Plan hash value: 3476115102
 
---------------------------------------------------------------------------
| Id| Operation         | Name      | Rows | Bytes |Cost (%CPU)| Time     |
---------------------------------------------------------------------------
|  0| SELECT STATEMENT  |           |      |       |    3 (100)|          |
|* 1|  TABLE ACCESS FULL| EMPLOYEES |   98 |  6762 |    3   (0)| 00:00:01 |
---------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
 
   1 - filter("SALARY">4000)
```

### Table Access by Rowid

A **rowid** is an internal representation of the storage location of data.

The rowid of a row specifies the data file and data block containing the row and the location of the row in that block. Locating a row by specifying its rowid is the fastest way to retrieve a single row because it specifies the exact location of the row in the database.

> Note:
> 
> Rowids can change between versions. Accessing data based on position is not recommended because rows can move.

> See Also:
> 
> [Oracle Database Development Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-E8E35A33-F4CF-49CB-B2F2-45754F1082DA) to learn more about rowids

#### When the Optimizer Chooses Table Access by Rowid

In most cases, the database accesses a table by rowid after a scan of one or more indexes.

However, table access by rowid need not follow every index scan. If the index contains all needed columns, then access by rowid might not occur.

#### How Table Access by Rowid Works

To access a table by rowid, the database performs multiple steps.

The database does the following:

1.  Obtains the rowids of the selected rows, either from the statement `WHERE` clause or through an index scan of one or more indexes
    
    Table access may be needed for columns in the statement not present in the index.
    
2.  Locates each selected row in the table based on its rowid
    

#### Table Access by Rowid: Example

This example demonstrates rowid access of the `hr.employees` table.

Assume that you run the following query:

```
SELECT * 
FROM   employees 
WHERE  employee_id > 190;
```

Step 2 of the following plan shows a range scan of the `emp_emp_id_pk` index on the `hr.employees` table. The database uses the rowids obtained from the index to find the corresponding rows from the `employees` table, and then retrieve them. The `BATCHED` access shown in Step 1 means that the database retrieves a few rowids from the index, and then attempts to access rows in block order to improve the clustering and reduce the number of times that the database must access a block.

```
--------------------------------------------------------------------------------
|Id| Operation                           | Name     |Rows|Bytes|Cost(%CPU)|Time|
--------------------------------------------------------------------------------
| 0| SELECT STATEMENT                    |             |  |    |2(100)|        |
| 1|  TABLE ACCESS BY INDEX ROWID BATCHED|EMPLOYEES    |16|1104|2  (0)|00:00:01|
|*2|   INDEX RANGE SCAN                  |EMP_EMP_ID_PK|16|    |1  (0)|00:00:01|
--------------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
 
   2 - access("EMPLOYEE_ID">190)
```

### Sample Table Scans

A **sample table scan** retrieves a random sample of data from a simple table or a complex `SELECT` statement, such as a statement involving joins and views.

#### When the Optimizer Chooses a Sample Table Scan

The database uses a sample table scan when a statement `FROM` clause includes the `SAMPLE` keyword.

The `SAMPLE` clause has the following forms:

-   `SAMPLE` `(``sample_percent``)`
    
    The database reads a specified percentage of rows in the table to perform a sample table scan.
    
-   `SAMPLE BLOCK` `(``sample_percent``)`
    
    The database reads a specified percentage of table blocks to perform a sample table scan.
    

The sample\_percent specifies the percentage of the total row or block count to include in the sample. The value must be in the range `.000001` up to, but not including, `100`. This percentage indicates the probability of each row, or each cluster of rows in block sampling, being selected for the sample. It does not mean that the database retrieves exactly sample\_percent of the rows.

> Note:
> 
> Block sampling is possible only during full table scans or index fast full scans. If a more efficient execution path exists, then the database does not sample blocks. To guarantee block sampling for a specific table or index, use the `FULL` or `INDEX_FFS` hint.

> See Also:
> 
> -   "[Influencing the Optimizer with Hints](influencing-the-optimizer.md)"
>     
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF55293) to learn about the `SAMPLE` clause

#### Sample Table Scans: Example

This example uses a sample table scan to access 1% of the `employees` table, sampling by blocks instead of rows.

Example 8-2 Sample Table Scan

```
SELECT * FROM hr.employees SAMPLE BLOCK (1);
```

The `EXPLAIN PLAN` output for this statement might look as follows:

```
-------------------------------------------------------------------------
| Id  | Operation            |  Name       | Rows  | Bytes | Cost (%CPU)|
-------------------------------------------------------------------------
|   0 | SELECT STATEMENT     |             |     1 |    68 |     3  (34)|
|   1 |  TABLE ACCESS SAMPLE | EMPLOYEES   |     1 |    68 |     3  (34)|
-------------------------------------------------------------------------
```

### In-Memory Table Scans

An **In-Memory scan** retrieves rows from the In-Memory Column Store (IM column store).

The IM column store is an optional SGA area that stores copies of tables and partitions in a special columnar format optimized for rapid scans.

> See Also:
> 
> [Oracle Database In-Memory Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=INMEM-GUID-BFA53515-7643-41E5-A296-654AB4A9F9E7) for an introduction to the IM column store

#### When the Optimizer Chooses an In-Memory Table Scan

The optimizer cost model is aware of the content of the IM column store.

When a user executes a query that references a table in the IM column store, the optimizer calculates the cost of all possible access methods—including the In-Memory table scan—and selects the access method with the lowest cost.

#### In-Memory Query Controls

You can control In-Memory queries using initialization parameters.

The following database initialization parameters affect the In-Memory features:

-   `INMEMORY_QUERY`
    
    This parameter enables or disables In-Memory queries for the database at the session or system level. This parameter is helpful when you want to test workloads with and without the use of the IM column store.
    
-   `OPTIMIZER_INMEMORY_AWARE`
    
    This parameter enables (`TRUE`) or disables (`FALSE`) all of the In-Memory enhancements made to the optimizer cost model, table expansion, bloom filters, and so on. Setting the parameter to `FALSE` causes the optimizer to ignore the In-Memory property of tables during the optimization of SQL statements.
    
-   `OPTIMIZER_FEATURES_ENABLE`
    
    When set to values lower than `12.1.0.2`, this parameter has the same effect as setting `OPTIMIZER_INMEMORY_AWARE` to `FALSE`.
    

To enable or disable In-Memory queries, you can specify the `INMEMORY` or `NO_INMEMORY` hints, which are the per-query equivalent of the `INMEMORY_QUERY` initialization parameter. If a SQL statement uses the `INMEMORY` hint, but the object it references is not already loaded in the IM column store, then the database does not wait for the object to be populated in the IM column store before executing the statement. However, initial access of the object triggers the object population in the IM column store.

> See Also:
> 
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10351) to learn more about the `INMEMORY_QUERY`, `OPTIMIZER_INMEMORY_AWARE`, and `OPTIMIZER_FEATURES_ENABLE` initialization parameters
>     
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF56788) to learn more about the `INMEMORY` hints

#### In-Memory Table Scans: Example

This example shows an execution plan that includes the `TABLE ACCESS INMEMORY` operation.

The following example shows a query of the `oe.product_information` table, which has been altered with the `INMEMORY HIGH` option.

Example 8-3 In-Memory Table Scan

```
SELECT * 
FROM   oe.product_information
WHERE  list_price > 10 
ORDER BY product_id
```

The plan for this statement might look as follows, with the `INMEMORY` keyword in Step 2 indicating that some or all of the object was accessed from the IM column store:

```
SQL> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR);

SQL_ID  2mb4h57x8pabw, child number 0
-------------------------------------
select * from oe.product_information where list_price > 10 order byproduct_id

Plan hash value: 2256295385
-------------------------------------------------------------------------------------------
|Id| Operation                   | Name                |Rows|Bytes|TempSpc|Cost(%CPU)|Time|
-------------------------------------------------------------------------------------------
| 0| SELECT STATEMENT            |                     |   |      |     |21 (100)|        |
| 1|  SORT ORDER BY              |                     |285| 62415|82000|21   (5)|00:00:01|
|*2|   TABLE ACCESS INMEMORY FULL| PRODUCT_INFORMATION |285| 62415|     | 5   (0)|00:00:01|
-------------------------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------
   2 - inmemory("LIST_PRICE">10)
       filter("LIST_PRICE">10)
```
