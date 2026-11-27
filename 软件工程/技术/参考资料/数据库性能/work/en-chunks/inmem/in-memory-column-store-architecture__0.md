The In-Memory Column Store (IM column store) stores tables and partitions in memory using a columnar format optimized for rapid scans. Oracle Database uses a sophisticated architecture to manage data in columnar and row formats simultaneously.

# 2.1 Dual-Format: Column and Row

When you enable an IM column store, the SGA manages data in separate locations: the In-Memory Area and the database buffer cache.

The IM column store encodes data in a columnar format: each column is a separate structure. The columns are stored contiguously, which optimizes them for analytic queries. The database buffer cache can modify objects that are also populated in the IM column store. However, the buffer cache stores data in the traditional row format. Data blocks store the rows contiguously, optimizing them for transactions.

The following figure illustrates the difference between row-based storage and columnar storage.

Figure 2-1 Columnar and Row-Based Storage

![alt=Description of Figure 2-1 follows](.img/inmem_inmem_3v_012.png)  
[Description of "Figure 2-1 Columnar and Row-Based Storage"](img_text/inmem_3v_012.md)

## 2.1.1 Columnar Data in the In-Memory Area

The **In-Memory Area** is an optional SGA component that contains the IM column store.

### 2.1.1.1 Size of the In-Memory Area

The In-Memory Area is controlled by the `INMEMORY_SIZE` initialization parameter. By default, the size of the In-Memory Area is 0, which means the IM column store is disabled.

To enable the IM column store, set the In-Memory Area to at least 100 MB. The size is shown in `V$SGA`.

The In-Memory Area and SGA\_TARGET

The In-Memory Area is subtracted from the `SGA_TARGET` initialization parameter setting. For example, if you set `SGA_TARGET` to 10 GB, and if you set the `INMEMORY_SIZE` to 4 GB, then 40% of the `SGA_TARGET` setting is allocated to the In-Memory Area. The following graphic illustrates the relationship.

Figure 2-2 INMEMORY\_SIZE and SGA\_TARGET

![alt=Description of Figure 2-2 follows](.img/inmem_inmem_3v_017.png)  
[Description of "Figure 2-2 INMEMORY\_SIZE and SGA\_TARGET"](img_text/inmem_3v_017.md)

Unlike the other components of the SGA, including the buffer cache and the shared pool, the In-Memory Area size is not controlled by automatic memory management. The database does not automatically shrink the In-Memory Area when the buffer cache or shared pool requires more memory, or increase the In-Memory Area when it runs out of space.

Dynamic Resizing of the In-Memory Area

Starting in Oracle Database 12c Release 2 (12.2), you can dynamically increase `INMEMORY_SIZE` by using the `ALTER SYSTEM` statement. The database allocates increased memory when the following conditions are met:

-   Free memory is available in the SGA.
    
-   The new size for `INMEMORY_SIZE` is at least 128 MB greater than the current setting.
    
    > Note:
    > 
    > You cannot use `ALTER SYSTEM` to reduce `INMEMORY_SIZE`.
    

The `V$INMEMORY_AREA` and `V$SGA` views immediately reflect the change.

The In-Memory Area in a Multitenant Environment

In a CDB, the size of the IM column store is set by the `INMEMORY_SIZE` parameter in the CDB root. By default, the IM column store is shared among the PDBs. Consequently, a PDB can "starve" other PDBs by consuming the available memory.

Within a PDB, you can limit memory consumption by using `ALTER SYSTEM SET INMEMORY_SIZE`. For example, at the CDB level, you might set `INMEMORY_SIZE` to `20G`, and then configure the PDBs as follows:

-   In `hrpdb`, set `INMEMORY_SIZE` to `0`
    
-   In `salespdb`, set `INMEMORY_SIZE` to `10G`
    
-   In `oepdb`, set `INMEMORY_SIZE` to `11G`
    

In the preceding example, the `INMEMORY_SIZE` settings at the PDB level add up to `21G`, even though `INMEMORY_SIZE` at the CDB level is only `20G`. Oversubscription ensures that valuable space in the IM column store is not wasted if a PDB is shut down or unplugged.

> See Also:
> 
> -   "[Increasing the Size of the IM Column Store Dynamically](enabling-the-im-column-store.md)"
>     
> -   [Oracle Database Administrator’s Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-8F54391B-D42A-4FDA-9D12-E1F81FD113EA) to learn more about automatic memory management
>     
> -   Oracle Database Reference to learn about [`INMEMORY_SIZE`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-B5BEB6BF-5308-485F-920D-CBB584DDDE8F), [`V$INMEMORY_AREA`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-EDC517A6-FF55-4294-B348-032A3FC498EB), and [`V$SGA`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-4E216A4C-5C7E-43F6-8E2C-CDE442A1CEEC)

### 2.1.1.2 Memory Pools in the In-Memory Area

The In-Memory Area is divided into subpools for columnar data and metadata.

The In-Memory area is subdivided into the following subpools:

-   The [columnar data pool](glossary.md)
    
    This subpool stores the IMCUs, which contain the columnar data. The `V$INMEMORY_AREA.POOL` column identifies this subpool as `1MB POOL`, as shown in [Example 2-1](in-memory-column-store-architecture.md).
    
-   The [metadata pool](glossary.md)
    
    This subpool stores metadata about the objects that reside in the IM column store. The `V$INMEMORY_AREA.POOL` column identifies this subpool as `64KB POOL`, as shown in [Example 2-1](in-memory-column-store-architecture.md).
    

Figure 2-3 Subpools in the In-Memory Area

![alt=Description of Figure 2-3 follows](.img/inmem_cncpt_vm_380.png)  
[Description of "Figure 2-3 Subpools in the In-Memory Area"](img_text/cncpt_vm_380.md)

The database determines the relative size of the two subpools using internal heuristics. The database allocates the majority of space in the In-Memory Area to the columnar data pool (1 MB pool).

> Note:
> 
> Oracle Database automatically determines the subpool sizes. You cannot change the space allocations.

Example 2-1 V$INMEMORY\_AREA View

This example queries the `V$INMEMORY_AREA` view to determine the amount of available memory in each subpool (sample output included):

```
COL POOL FORMAT a9
COL POPULATE_STATUS FORMAT a15
SSELECT POOL, TRUNC(ALLOC_BYTES/(1024*1024*1024),2) "ALLOC_GB",
        TRUNC(USED_BYTES/(1024*1024*1024),2) "USED_GB",
        POPULATE_STATUS
FROM    V$INMEMORY_AREA;

POOL      ALLOC_GB   USED_GB    POPULATE_STATUS
--------- ---------- ---------- ---------------
1MB POOL  7.99       0          DONE
64KB POOL 1.98       0          DONE
```

The current size of the In-Memory area is visible in `V$SGA`:

```
SELECT NAME, VALUE/(1024*1024*1024) "SIZE_IN_GB"
FROM   V$SGA 
WHERE  NAME LIKE '%Mem%';

NAME                 SIZE_IN_GB
-------------------- ----------
In-Memory Area       10
```

In this example, the memory allocated to the subpools is 9.97 GB, whereas the size of the In-Memory Area is 10 GB. The database uses a small percentage of memory for internal management structures.

> See Also:
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-EDC517A6-FF55-4294-B348-032A3FC498EB) to learn about `V$INMEMORY_AREA`

## 2.1.2 Row Data in the Database Buffer Cache

The database buffer cache stores and processes data blocks in the same way whether the IM column store is enabled or disabled. Buffer I/O and buffer pools function the same.

The IM column store enables data to be simultaneously populated in the SGA in both the traditional row format (the buffer cache) and the columnar format. The database transparently sends OLTP queries (such as primary key lookups) to the buffer cache, and analytic and reporting queries to the IM column store. When fetching data, Oracle Database can also read data from both memory areas within the same query.

> Note:
> 
> In the execution plan, the operation `TABLE ACCESS IN MEMORY FULL` indicates that some or all data is accessed in the IM column store.

The dual-format architecture does not double memory requirements. The buffer cache is optimized to run with a much smaller size than the size of the database.

The following figure shows a sample IM column store. The database stores the `sh.sales` table on disk in traditional row format. The SGA stores the data in columnar format in the IM column store, and in row format in the database buffer cache.

Figure 2-4 IM Column Store

![alt=Description of Figure 2-4 follows](.img/inmem_cncpt_vm_379.png)  
[Description of "Figure 2-4 IM Column Store"](img_text/cncpt_vm_379.md)

Every on-disk data format for permanent, heap-organized tables is supported by the IM column store. The columnar format does not affect the format of data stored in data files or in the buffer cache, nor does it affect undo data and online redo logging.

The database processes DML modifications in the same way, regardless of whether the IM column store is enabled, by updating the buffer cache, online redo log, and undo tablespace. However, the database uses an internal mechanism to track changes and ensure that the IM column store is consistent with the rest of the database. For example, if the `sales` table is populated in the IM column store, and if an application updates a row in `sales`, then the database automatically keeps the copy of the `sales` table in the IM column store transactionally consistent. A query that accesses the IM column store always returns the same results for a query that accesses the buffer cache.

> See Also:
> 
> [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-4FF66585-E469-4631-9225-29D75594CD14) to learn more about the database buffer cache

# 2.2 In-Memory Storage Units

The IM column store manages both data and metadata in optimized storage units, not in traditional Oracle data blocks.

Oracle Database maintains the storage units in the In-Memory Area. The following graphic gives an overview of the In-Memory Area and the database processes that interact with it. The remaining chapter describes the various memory components.

Figure 2-5 IM Column Store: Memory and Process Architecture

![alt=Description of Figure 2-5 follows](.img/inmem_inmem_3v_013.png)  
[Description of "Figure 2-5 IM Column Store: Memory and Process Architecture"](img_text/inmem_3v_013.md)

## 2.2.1 In-Memory Compression Units (IMCUs)

An **In-Memory Compression Unit (IMCU)** is a compressed, read-only storage unit that contains data for one or more columns.

An IMCU is analogous to a tablespace extent. An IMCU has two parts: a set of Column Compression Units (CUs), and a header that contains metadata such as the [IM storage index](glossary.md).

### 2.2.1.1 IMCUs and Schema Objects

The IM column store stores data for a single object (table, partition, materialized view) in a set of IMCUs. An IMCU stores columnar data for one and only one object.

#### 2.2.1.1.1 IMCUs and INMEMORY Columns

For an object specified as `INMEMORY`, every column listed in the `INMEMORY` clause is included in every IMCU.

For example, the `sh.sales` table has 7 columns. The following DDL statement specifies the table as `INMEMORY`, which means that every IMCU for `sales` includes columnar data for these 7 columns:

```
ALTER TABLE sh.sales INMEMORY MEMCOMPRESS FOR QUERY LOW;
```

NO INMEMORY Columns in INMEMORY Objects

You can specify that some but not all columns in an `INMEMORY` table have the `INMEMORY` attribute. For example, the `sh.customers` table has 23 columns. The following DDL statement specifies that 15 columns in `sh.customers` have the `NO INMEMORY` attribute, which means that the other 8 columns in the table have the `INMEMORY` attribute:

```
ALTER TABLE sh.customers INMEMORY 
  MEMCOMPRESS FOR QUERY LOW
  NO INMEMORY ( cust_gender, cust_year_of_birth, cust_marital_status,
                cust_postal_code, cust_city, cust_state_province,
                cust_main_phone_number, cust_income_level, cust_credit_limit,
                cust_email, cust_total, cust_total_id, cust_eff_from,
                cust_eff_to, cust_valid );
```

The following query shows the compression levels of the columns in `sh.customers`, indicating which columns are `NO INMEMORY`:

```
SET LINESIZE 200
COL TABLE_NAME FORMAT a25
COL SEG_COL_ID FORMAT 999
COL COLUMN_NAME FORMAT a25
COL INMEMORY_COMPRESSION FORMAT a11
SELECT SEGMENT_COLUMN_ID AS "SEG_COL_ID", COLUMN_NAME, INMEMORY_COMPRESSION 
FROM   V$IM_COLUMN_LEVEL WHERE TABLE_NAME = 'CUSTOMERS'
ORDER BY SEG_COL_ID;

SEG_COL_ID COLUMN_NAME               INMEMORY_CO
---------- ------------------------- -----------
         1 CUST_ID                   DEFAULT
         2 CUST_FIRST_NAME           DEFAULT
         3 CUST_LAST_NAME            DEFAULT
         4 CUST_GENDER               NO INMEMORY
         5 CUST_YEAR_OF_BIRTH        NO INMEMORY
         6 CUST_MARITAL_STATUS       NO INMEMORY
         7 CUST_STREET_ADDRESS       DEFAULT
         8 CUST_POSTAL_CODE          NO INMEMORY
         9 CUST_CITY                 NO INMEMORY
        10 CUST_CITY_ID              DEFAULT
        11 CUST_STATE_PROVINCE       NO INMEMORY
        12 CUST_STATE_PROVINCE_ID    DEFAULT
        13 COUNTRY_ID                DEFAULT
        14 CUST_MAIN_PHONE_NUMBER    NO INMEMORY
        15 CUST_INCOME_LEVEL         NO INMEMORY
        16 CUST_CREDIT_LIMIT         NO INMEMORY
        17 CUST_EMAIL                NO INMEMORY
        18 CUST_TOTAL                NO INMEMORY
        19 CUST_TOTAL_ID             NO INMEMORY
        20 CUST_SRC_ID               DEFAULT
        21 CUST_EFF_FROM             NO INMEMORY
        22 CUST_EFF_TO               NO INMEMORY
        23 CUST_VALID                NO INMEMORY
```

The following graphic represents three tables from the `sh` schema populated in the IM column store: `customers`, `products`, and `sales`. In this example, each table has a different number of columns specified `INMEMORY`. The IMCUs for each table include only data for the `INMEMORY` columns.

Figure 2-6 Columns and IMCUs

![alt=Description of Figure 2-6 follows](.img/inmem_cncpt_vm_378.png)  
[Description of "Figure 2-6 Columns and IMCUs"](img_text/cncpt_vm_378.md)

Queries That Reference NO INMEMORY Columns

When a query references a `NO INMEMORY` column, the table scan retrieves data from the row store rather than the IMCUs in the IM column store. Row store access occurs even if all other columns referenced in the query are populated `INMEMORY` columns.

For example, assume that the `customers` table is populated into the IM column store. The `cust_id` and `cust_last_name` columns are specified `INMEMORY`, but the `cust_postal_code` column is specified as `NO INMEMORY`. You issue the following query:

```
SELECT cust_id, cust_last_name, cust_postal_code 
FROM   customers 
WHERE  cust_id < 5001
ORDER BY cust_id;
```

In this case, the database accesses the row store, not the IM column store, even though `cust_postal_code` is the only `NO INMEMORY` column referenced in the query. The following query, which has `cust_postal_code` in the predicate but not the `SELECT` list, must also access the row store:

```
SELECT cust_id, cust_last_name 
FROM   customers 
WHERE  cust_postal_code = 77501
ORDER BY cust_id;
```

> See Also:
> 
> -   "[About Enabling INMEMORY Columns](populating-objects-in-memory.md)"
>     
> -   [https://blogs.oracle.com/in-memory/what-happens-if-a-column-is-not-populated](https://blogs.oracle.com/in-memory/what-happens-if-a-column-is-not-populated) for a blog entry on accessing columns that are not populated in the IM column store
>     
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-552E7373-BF93-477D-9DA3-B2C9386F2877) to learn about the `ALTER TABLE` statement

#### 2.2.1.1.2 In-Memory Compression

The IM column store uses special compression formats optimized for access speed rather than storage reduction. The columnar format enables queries to execute directly against the compressed columns.

Compression enables scanning and filtering operations to process a much smaller amount of data, which optimizes query performance. Oracle Database only decompresses data when it is required for the result set.

The compression applied in the IM column store is closely related to Hybrid Columnar Compression. Both technologies process column vectors. The primary difference is that the column vectors for the IM column store are optimized for SIMD vector processing, whereas the column vectors for Hybrid Columnar Compression are optimized for disk storage.

When you enable an object for population into the IM column store, you specify the type of compression in the `INMEMORY` clause: `FOR DML`, `FOR QUERY` (`LOW` or `HIGH`), `FOR CAPACITY` (`LOW` or `HIGH`), or `NONE`.

> See Also:
> 
> -   "[Controls for In-Memory Objects](populating-objects-in-memory.md)"
>     
> -   [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-901A054B-B47F-4ADF-A57B-2074EBB85341) to learn more about Hybrid Columnar Compression

#### 2.2.1.1.3 IMCUs and Rows

Each IMCU contains all column values (including nulls) for a subset of rows in a table segment. A subset of rows is called a granule.

All IMCUs for a given segment contain approximately the same number of rows. Oracle Database determines the size of a granule automatically depending on data type, data format, and compression type. A higher compression level results in more rows in the IMCU.

A one-to-many mapping exists between an IMCU and a set of database blocks. As illustrated in [Example 2-2](in-memory-column-store-architecture.md), each IMCU stores the values for columns for a different set of blocks.

The columns in an IMCU are not sorted. Oracle Database populates them in the order that they are read from disk.

The number of rows in an IMCU dictates the amount of space an IMCU consumes. If the target number of rows causes an IMCU to grow beyond the amount of contiguous 1 MB extents available in the 1 MB pool, then the IMCU creates additional extents (pieces) to hold the remaining column CUs. An IMCU always allocates space in 1 MB increments.

Example 2-2 IMCUs and Row Subsets

In this simplified example, only the following 4 columns of the `customers` table have the `INMEMORY` attribute: `cust_id`, `cust_first_name`, `cust_last_name`, and `cust_gender`. Only 5 rows exist in the table, stored in 2 data blocks. Conceptually, the first data block stores its rows as follows:

```
82,Madeline,Li,F;37004,Abel,Embrey,M;1714,Hardy,Gentle,M
```

The second data block stores rows as follows:

```
100439,Uma,Campbell,F;3047,Lucia,Downey,F
```

Assume IMCU 1 stores the data for the first data block. In this case, the `cust_id` column values for the 3 rows in this data block stores are stored “vertically” within a CU as follows:

```
82
37004
1714
```

IMCU 2 stores the data from the second data block. The `cust_id` column values for these 2 rows are stored within a CU as follows:

```
100439
3047
```

Because the `cust_id` value is the first value for each row in the data block, the `cust_id` column is in the first position within the IMCU. Columns always occupy the same position, so Oracle Database can reconstruct the rows by reading the IMCUs for a segment.

**Related Topics**

-   [Controls for In-Memory Objects](populating-objects-in-memory.md)

### 2.2.1.2 Column Compression Units (CUs)

A Column Compression Unit (CU) is contiguous storage for a single column in an IMCU. Every IMCU has one or more CUs.

#### 2.2.1.2.1 Structure of a CU

A CU is divided into a body and a header.

The body of every CU stores the column values for the range of rows included in the IMCU. The header contains metadata about the values stored in the CU body, for example, the minimum and maximum value within the CU. It may also contain a [local dictionary](glossary.md), which is a sorted list of the distinct values in that column and their corresponding dictionary codes.

The following figure shows an IMCU with 4 CUs for the `sales` table: `prod_id`, `cust_id`, `time_id`, and `channel_id`. Each CU stores the column values for the range of rows included in the IMCU.

Figure 2-7 CUs in an IMCU

![alt=Description of Figure 2-7 follows](.img/inmem_cus_and_imcu.png)  
[Description of "Figure 2-7 CUs in an IMCU"](img_text/cus_and_imcu.md)

The CUs store values in rowid order. For this reason, the database can answer queries by “stitching” the rows back together. For example, an application issues the following query:

```
SELECT cust_id, time_id, channel_id
FROM   sales
WHERE  prod_id =5;
```

The database begins by scanning the `prod_id` column for entries with the value `5`. Assume that the database finds `5` in position two in the `prod_id` column. The database now must find the corresponding `cust_id`, `time_id`, and `channel_id` for this row. Because the CUs store data in rowid order, the database can find the corresponding `cust_id`, `time_id`, and `channel_id` values in position 2 in those columns. Thus, to answer the query, the database must extract the values from position 2 in the `cust_id`, `time_id`, and `channel_id` columns, and then stitch the row back together to return it to the end user.

#### 2.2.1.2.2 Local Dictionary

In a CU, the local dictionary has a list of distinct values and their corresponding dictionary codes.

The local dictionary stores the symbol contained in the column. The following figure illustrates how a CU stores a `name` column in a `vehicles` table.

Figure 2-8 Local Dictionary

![alt=Description of Figure 2-8 follows](.img/inmem_inmem_3v_006.png)  
[Description of "Figure 2-8 Local Dictionary"](img_text/inmem_3v_006.md)

In the preceding figure, the CU contains only 7 rows. Every distinct value in this CU, such as `Cadillac` or `Audi`, is assigned a different dictionary code, such as `2` for `Cadillac` and `0` for `Audi`. The CU stores the dictionary code rather than the original value.

> Note:
> 
> When the database uses a [common dictionary](glossary.md) for a [join group](glossary.md), the local dictionary contains references to the common dictionary rather than the symbols. For example, rather than storing the values `Audi`, `BWM`, and `Cadillac` for the `vehicles.name` column, the local dictionary stores dictionary codes such as `101`, `220`, and `66`.

The CU header contains the minimum and maximum values for the column. In this example, the minimum value is `Audi` and the maximum value is `Cadillac`. The local dictionary stores the list of distinct values: `Audi`, `BMW`, and `Cadillac`. Their corresponding dictionary codes (`0`, `1`, and `2`) are implicit. The local dictionary for a CU in each IMCU is independent of the local dictionaries in other IMCUs.

If a query filters on Audi automobiles, then the database scans this IMCU for only `0` codes.

**Related Topics**

-   [How a Join Group Uses a Common Dictionary](optimizing-queries-with-join-groups.md)

> See Also:
> 
> "[How a Join Group Uses a Common Dictionary](optimizing-queries-with-join-groups.md)"
