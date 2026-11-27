### 4.1.3.3 IM Column Store Compression Methods

Depending on your requirement, you can compress In-Memory objects at different levels.

Typically, compression is a space-saving mechanism. However, the IM column store can compress data using a new set of algorithms that also improve query performance. If the columnar data is compressed using the `FOR DML` or `FOR QUERY` options, then SQL queries execute directly on the compressed data. Thus, scanning and filtering operations execute on a much smaller amount of data. The database only decompresses data when it is required for the result set.

> Video:

The `V$IM_SEGMENTS` and `V$IM_COLUMN_LEVEL` views indicate the current compression level. You can change compression levels by using the appropriate `ALTER` command. If a table is currently populated in the IM column store, and if you change any `INMEMORY` attribute of the table other than `PRIORITY`, then the database evicts the table from the IM column store. The repopulation behavior depends on the `PRIORITY` setting.

The following table summarizes the data compression methods supported in the IM column store.

Table 4-2 IM Column Store Compression Methods

| CREATE/ALTER Syntax             | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NO MEMCOMPRESS`                | The data is not compressed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `MEMCOMPRESS FOR DML`           | This method results in the best DML performance. This method compresses IM column store data the least, with the exception of `NO MEMCOMPRESS`. > Note: > > This compression method is not supported for `CELLMEMORY` storage on Exadata flash cache.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `MEMCOMPRESS FOR QUERY LOW`     | This method results in the best query performance. This method compresses IM column store data more than `MEMCOMPRESS FOR DML` but less than `MEMCOMPRESS FOR QUERY HIGH`. This method is the default when the `INMEMORY` clause is specified without a compression method in a `CREATE` or `ALTER` SQL statement or when `MEMCOMPRESS FOR QUERY` is specified without including either `LOW` or `HIGH`. Note: If the `INMEMORY_FORCE` initialization parameter is set to `BASE_LEVEL`, then `INMEMORY` objects and columns automatically use `QUERY LOW` compression. The data dictionary views may continue to show pre-existing compression settings, but the Base Level always transparently compresses objects and columns at the `QUERY LOW` level. |
| `MEMCOMPRESS FOR QUERY HIGH`    | This method results in good query performance, and saves space. This method compresses IM column store data more than `MEMCOMPRESS FOR QUERY LOW` but less than `MEMCOMPRESS FOR CAPACITY LOW`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `MEMCOMPRESS FOR CAPACITY LOW`  | This method balances space saving and query performance, with a bias toward space saving. This method compresses IM column store data more than `MEMCOMPRESS FOR QUERY HIGH` but less than `MEMCOMPRESS FOR CAPACITY HIGH`. This method applies a proprietary compression technique called Oracle Zip (OZIP) that offers extremely fast decompression that is tuned specifically for Oracle Database. That data must be decompressed before it can be scanned. This method is the default when `MEMCOMPRESS FOR CAPACITY` is specified without including either `LOW` or `HIGH`.                                                                                                                                                                          |
| `MEMCOMPRESS FOR CAPACITY HIGH` | This method results in the best space saving. This method compresses IM column store data the most.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

In a SQL statement, the `MEMCOMPRESS` keyword must be preceded by the `INMEMORY` keyword.

> See Also:
> 
> -   "[About Repopulation of the IM Column Store](repopulation-and-dml.md)"
>     
> -   [Oracle Exadata System Software User's Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SAGUG-GUID-76E92D13-C65B-4B74-B92D-2AA01D923902) to learn more about `ALTER TABLE ... CELLMEMORY`
>     
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-F9CE0CC3-13AE-4744-A43C-EAC7A71AAAB6) for `CREATE TABLE ... INMEMORY PRIORITY` syntax and semantics

### 4.1.3.4 Oracle Compression Advisor

Oracle Compression Advisor estimates the compression ratio that you can realize using the `MEMCOMPRESS` clause. The advisor uses the `DBMS_COMPRESSION` interface.

When you run `DBMS_COMPRESSION.GET_COMPRESSION_RATIO` for a table, Oracle Database analyzes a sample of the rows. For this reason, Oracle Compression Advisor provides a good estimate of the compression results that a table achieves after it is populated into the IM column store.

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ARPLS65605) to learn about `DBMS_COMPRESSION.GET_COMPRESSION_RATIO`

# 4.2 Enabling and Disabling Tables for the IM Column Store

Enable a table for the IM column store by including an `INMEMORY` clause in a `CREATE TABLE` or `ALTER TABLE` statement. Disable a table for the IM column store by including a `NO INMEMORY` clause in a `CREATE TABLE` or `ALTER TABLE` statement.

## 4.2.1 Enabling New Tables for the In-Memory Column Store

You enable a new table for the IM column store by including an `INMEMORY` clause in a `CREATE TABLE` statement.

You can enable either internal or external tables for the IM column store. Some `INMEMORY` subclauses, including the columns and priority subclauses, are not valid for external tables.

Prerequisites

Ensure that the IM column store is enabled for the database. See "[Enabling the IM Column Store for a Database](enabling-the-im-column-store.md)".

To enable a new table for the IM column store:

1.  Log in to the database as a user with the necessary privileges to create the table.
    
2.  Run a `CREATE TABLE` statement with an `INMEMORY` clause.
    

> See Also:
> 
> -   "[Enabling and Disabling Tables for the IM Column Store](populating-objects-in-memory.md)"
>     
> -   "[Enabling a Subset of Columns for the IM Column Store: Example](populating-objects-in-memory.md)"
>     
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF01402) for information about `INMEMORY` clause of the `CREATE TABLE` statement

## 4.2.2 Enabling and Disabling Existing Tables for the IM Column Store

Enable or disable an existing table for the IM column store by including an `INMEMORY` or `NO INMEMORY` clause in an `ALTER TABLE` statement.

Prerequisites

Ensure that the IM column store is enabled for the database. See "[Enabling the IM Column Store for a Database](enabling-the-im-column-store.md)".

To enable or disable an existing table for the IM column store:

1.  Log in to the database as a user with `ALTER TABLE` privileges.
    
2.  Run an `ALTER TABLE` statement with an `INMEMORY` clause or a `NO INMEMORY` clause.
    
3.  Optionally, to view metadata (size, priority, compression level) about the In-Memory segment, query `V$IM_SEGMENTS`.
    

> See Also:
> 
> -   "[Enabling and Disabling Tables for the IM Column Store](populating-objects-in-memory.md)"
>     
> -   "[Enabling a Subset of Columns for the IM Column Store: Example](populating-objects-in-memory.md)"
>     
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF01001) for information about the `ALTER TABLE` statement
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-1CD070FD-2864-452D-B2AA-50E977C4885A) for information about the `V$IM_SEGMENTS` view

## 4.2.3 Enabling and Disabling Tables for the IM Column Store

The following examples illustrate how to enable or disable tables for the IM column store.

### 4.2.3.1 Creating an In-Memory Table: Example

This example creates the `test_inmem` table and enables it for the IM column store.

This example creates the test\_inmem table and enables it for the IM column store. In SQL\*Plus, log in to the database as the user who will own the table, and then execute the following SQL statement:

```
CREATE TABLE test_inmem ( id NUMBER(5) PRIMARY KEY, test_col VARCHAR2(15)) INMEMORY;
```

The preceding statement uses the defaults for the `INMEMORY` clause: `MEMCOMPRESS FOR QUERY` and `PRIORITY NONE`. Because `PRIORITY` is `NONE`, the database will not automatically populate the table.

You can prepopulate a new table by creating it with a CTAS (`CREATE TABLE AS SELECT`) statement and at the same time enable In-Memory on the new table with this statement, which pulls data from the sh sample schema provided by Oracle:

```
CREATE TABLE test_inmem INMEMORY AS SELECT * FROM sh.sales;
```

You can also include `INMEMORY` subclauses:

```
CREATE TABLE test_inmem INMEMORY MEMCOMPRESS for capacity high AS SELECT * FROM sh.sales;
```

Note that the following statement format is not correct. The `INMEMORY` clause and related subclauses must precede the `SELECT`. Here it it added after the `SELECT`:

```
CREATE TABLE test_inmem AS SELECT * from sh.sales INMEMORY MEMCOMPRESS for capacity high;
```

In this incorrect usage, INMEMORY is interpreted as keyword, not a reserved word. It is silently ignored and INMEMORY remains disabled. Although `MEMCOMPRESS`, which is also interpreted as a keyword, raises an error.

### 4.2.3.2 Creating a Table with In-Memory Partitions: Example

This example creates a partitioned table named `range_sales`, specifying a subset of the partitions as `INMEMORY`.

Log in to SQL\*Plus as the user that will own the new table, and then execute the following DDL statement:

```
CREATE TABLE range_sales
    ( prod_id        NUMBER(6)
    , cust_id        NUMBER
    , time_id        DATE
    , channel_id     CHAR(1)
    , promo_id       NUMBER(6)
    , quantity_sold  NUMBER(3)
    , amount_sold    NUMBER(10,2)
    ) 
PARTITION BY RANGE (time_id)
  (PARTITION SALES_Q4_1999 
      VALUES LESS THAN (TO_DATE('01-JAN-2015','DD-MON-YYYY'))
      INMEMORY MEMCOMPRESS FOR DML,
   PARTITION SALES_Q1_2000 
      VALUES LESS THAN (TO_DATE('01-APR-2015','DD-MON-YYYY'))
      INMEMORY MEMCOMPRESS FOR QUERY,
   PARTITION SALES_Q2_2000 
      VALUES LESS THAN (TO_DATE('01-JUL-2015','DD-MON-YYYY'))
      INMEMORY MEMCOMPRESS FOR CAPACITY,
   PARTITION SALES_Q3_2000 
      VALUES LESS THAN (TO_DATE('01-OCT-2015','DD-MON-YYYY'))
      NO INMEMORY,
   PARTITION SALES_Q4_2000 
      VALUES LESS THAN (MAXVALUE));
```

The preceding SQL specifies a different compression level for the first three partitions in the IM column store. The last two partitions are not eligible for population in the IM column store.

### 4.2.3.3 Creating an In-Memory External Table: Example

This example creates an external table with the `INMEMORY` option.

This example assumes that the host has the directories `/tmp/data/`, `/tmp/log/`, and `/tmp/bad/`.

The following SQL script creates the comma-delimited flat file `/tmp/data/sh_sales.csv` from the `sh.sales` table. Execute the script as user `sh`.

```
SET HEAD OFF
SET TRIMSPOOL ON
SET PAGES 0
SET FEEDBACK OFF
SET TERMOUT OFF
SPOOL /tmp/data/sh_sales.csv
SELECT prod_id       || ',' || cust_id  || ',' || time_id || ',' || 
       channel_id    || ',' || promo_id || ',' || 
       quantity_sold || ',' || amount_sold 
FROM   sales;
SPOOL OFF
```

Using the `sh_sales.csv` file, the following SQL script creates the external table `sh.admin_ext_sales` with the `INMEMORY` option:

```
CONNECT  /  AS SYSDBA;
-- Set up directories and grant access to sh 
CREATE OR REPLACE DIRECTORY admin_dat_dir
    AS '/tmp/data'; 
CREATE OR REPLACE DIRECTORY admin_log_dir 
    AS '/tmp/log'; 
CREATE OR REPLACE DIRECTORY admin_bad_dir 
    AS '/tmp/bad'; 
GRANT READ ON DIRECTORY admin_dat_dir TO sh; 
GRANT WRITE ON DIRECTORY admin_log_dir TO sh; 
GRANT WRITE ON DIRECTORY admin_bad_dir TO sh;
-- sh connects. Provide the user password (sh) when prompted.
CONNECT sh
-- create the external table
DROP TABLE admin_ext_sales;
CREATE TABLE admin_ext_sales
     (  prod_id           NUMBER, 
        cust_id           NUMBER,
        time_id           DATE, 
        channel_id        NUMBER,
        promo_id          NUMBER,
        quantity_sold     NUMBER(10,2),
        amount_sold       NUMBER(10,2)
     ) 
     ORGANIZATION EXTERNAL 
     ( TYPE ORACLE_LOADER 
       DEFAULT DIRECTORY admin_dat_dir 
       ACCESS PARAMETERS 
       ( records delimited by newline 
         badfile admin_bad_dir:'empxt%a_%p.bad' 
         logfile admin_log_dir:'empxt%a_%p.log' 
         fields terminated by ',' 
         missing field values are null 
         ( prod_id, cust_id,
           time_id char date_format date mask "dd-mon-yy", 
           channel_id, promo_id, quantity_sold, amount_sold 
         ) 
       ) 
       LOCATION ('sh_sales.csv') 
     ) 
     REJECT LIMIT UNLIMITED
     INMEMORY;
```

The following query of `ALL_EXTERNAL_TABLES` shows that the `admin_ext_sales` table is enabled for `INMEMORY`:

```
COL OWNER FORMAT A10
COL TABLE_NAME FORMAT A15

SELECT OWNER, TABLE_NAME, 
       INMEMORY, INMEMORY_COMPRESSION 
FROM   ALL_EXTERNAL_TABLES 
WHERE  TABLE_NAME = 'ADMIN_EXT_SALES';

OWNER      TABLE_NAME      INMEMORY INMEMORY_COMPRESS
---------- --------------- -------- -----------------
SH         ADMIN_EXT_SALES ENABLED  FOR QUERY LOW
```

Related views include `ALL_XTERNAL_PART_TABLES`, `ALL_XTERNAL_TAB_PARTITIONS`, and `ALL_XTERNAL_TAB_SUBPARTITIONS`.

> See Also:
> 
> -   "[Populating an In-Memory External Table Using DBMS\_INMEMORY.POPULATE: Example](populating-the-imcs-manually.md)"
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-23655494-DF65-4F0E-A89F-8333222297F5) to learn about `ALL_EXTERNAL_TABLES` and the related external table views

### 4.2.3.4 Creating and Populating a Hybrid External Table: Example

This example creates a hybrid external table with the `INMEMORY` option, and then populates both the internal and external partitions.

This example assumes the existence of the `sh.sales` table. The goal is to create a hybrid partitioned table `sales_hpt` with two internal partitions, one of which uses the data from `sh.sales`, and then add one external partition. When you apply the `INMEMORY` attribute to `sales_hpt`, this attribute applies to all partitions.

1.  In Linux, create a temporary directory, and then create a text file with one row of sales data.
    
    ```
    rm -rf /tmp/sales_data
    mkdir /tmp/sales_data
    echo "1002,110,19-MAR-2016,12,18,150,4800" > /tmp/sales_data/sales2016_data.txt
    ```
    
2.  In SQL\*Plus, log is with administrator privileges, and then create a directory object for the sales data:
    
    ```
    CONNECT / AS SYSDBA
    CREATE DIRECTORY sales_data AS '/tmp/sales_data';
    GRANT READ,WRITE ON DIRECTORY sales_data TO sh;
    ```
    
3.  Log in as user `sh`, and then create the `sales_hpt` table:
    
    ```
    CONNECT sh
    
    DROP TABLE sales_hpt;
    CREATE TABLE sales_hpt
      ( prod_id       NUMBER        NOT NULL,
        cust_id       NUMBER        NOT NULL,
        time_id       DATE          NOT NULL,
        channel_id    NUMBER        NOT NULL,
        promo_id      NUMBER        NOT NULL,
        quantity_sold NUMBER(10,2)  NOT NULL,
        amount_sold   NUMBER(10,2)  NOT NULL
      )
        EXTERNAL PARTITION ATTRIBUTES (
          TYPE ORACLE_LOADER 
          DEFAULT DIRECTORY sales_data
           ACCESS PARAMETERS(
             FIELDS TERMINATED BY ','
             (prod_id,cust_id,time_id DATE 'dd-mm-yyyy',channel_id,promo_id,quantity_sold,amount_sold)
           ) 
          REJECT LIMIT UNLIMITED
         ) 
        PARTITION BY RANGE (time_id)
        (
         PARTITION sales_2014 VALUES LESS THAN (TO_DATE('01-01-2015','dd-mm-yyyy')),
         PARTITION sales_2015 VALUES LESS THAN (TO_DATE('01-01-2016','dd-mm-yyyy')),
         PARTITION sales_2016 VALUES LESS THAN (TO_DATE('01-01-2017','dd-mm-yyyy')) 
           EXTERNAL LOCATION ('sales2016_data.txt')
    );
    ```
    
    The preceding statement shows that the table has three partitions: `sales_2014`, `sales_2015`, and `sales_2016`. Only `sales_2016` is designated as external.
    
4.  Query the data dictionary to confirm that the table is a hybrid (sample output included):
    
    ```
    COL TABLE_NAME FORMAT a25
    SELECT TABLE_NAME, HYBRID FROM USER_TABLES WHERE HYBRID = 'YES';
    
    TABLE_NAME                HYB
    ------------------------- ---
    SALES_HPT                 YES
    ```
    
5.  Insert rows into the internal partitions `sales_2014` and `sales_2015`:
    
    ```
    INSERT INTO sh.sales_hpt (SELECT * FROM sales);
    INSERT INTO sh.sales_hpt 
      VALUES (30, 21086, TO_DATE('2015-12-30','SYYYY-MM-DD'), 2, 999, 1, 10.19);
    COMMIT;
    ```
    
    The first of the preceding statements inserts all rows from the `sales` table. All dates in `sales` are before 2002, so all rows from `sales` are inserted into the `sales_2014` partition. The second statement inserts a single row into the `sales_2015` partition.
    
6.  Query the partitions to confirm that the correct data exists:
    
    ```
    SQL> SELECT COUNT(*) FROM sales_hpt PARTITION(sales_2014);
    
      COUNT(*)
    ----------
        918843
    
    SQL> SELECT COUNT(*) FROM sales_hpt PARTITION(sales_2015);
    
      COUNT(*)
    ----------
             1
    
    SQL> SELECT COUNT(*) FROM sales_hpt PARTITION(sales_2016);
    
      COUNT(*)
    ----------
             1
    ```
    
7.  Apply the `INMEMORY` attribute at the table level, and then force the database to populate the table into the IM column store:
    
    ```
    ALTER TABLE sales_hpt INMEMORY;
    EXEC DBMS_INMEMORY.POPULATE('SH', 'SALES_HPT');
    ```
    
8.  Query the population status of the `sales_hpt` partitions:
    
    ```
    COL OWNER FORMAT a3
    COL SEGMENT FORMAT a18
    COL PARTITION FORMAT a13
    COL STATUS FORMAT a9
    COL BNP FORMAT 99999
    
    SELECT OWNER, SEGMENT_NAME SEGMENT, PARTITION_NAME PARTITION,
           IS_EXTERNAL AS EXT, POPULATE_STATUS STATUS, 
           BYTES_NOT_POPULATED AS "BNP"
    FROM   V$IM_SEGMENTS
    WHERE  SEGMENT_NAME = 'SALES_HPT'
    ORDER BY PARTITION;
    
    OWN SEGMENT            PARTITION     EXT   STATUS       BNP
    --- ------------------ ------------- ----- --------- ------
    SH  SALES_HPT          SALES_2014    FALSE COMPLETED      0
    SH  SALES_HPT          SALES_2015    FALSE COMPLETED      0
    SH  SALES_HPT          SALES_2016    TRUE  COMPLETED      0
    ```
    
    The query shows that all partitions, both internal and external, were populated.
    

### 4.2.3.5 Enabling an Existing Table for the IM Column Store: Example

This example enables the existing `sh.sales` table for the IM column store.

In SQL\*Plus, log in to the database as the `sh` user, and then execute the following DDL statement:

```
ALTER TABLE sales INMEMORY;
```

The preceding statement uses the defaults for the `INMEMORY` clause: `MEMCOMPRESS FOR QUERY` and `PRIORITY NONE`.

### 4.2.3.6 Setting In-Memory Compression to FOR CAPACITY LOW: Example

This example enables the existing `oe.product_information` table for the IM column store and specifies the compression method `FOR CAPACITY LOW`.

In SQL\*Plus, log in to the database as the `oe` user, and then execute the following DDL statement:

```
ALTER TABLE product_information 
  INMEMORY 
  MEMCOMPRESS FOR CAPACITY LOW;
```

The preceding statement uses the default for the `PRIORITY` clause of `NONE`. Populate the table by forcing a full table scan as follows (sample output included):

```
SELECT /*+ FULL(p) NO_PARALLEL(p) */ COUNT(*) 
FROM   product_information p;

  COUNT(*)
----------
       288
```

In a separate session, log in as a user with administrative privileges, and then calculate the compression ratio by executing the following query (sample output included):

```
COL OWNER FORMAT a5
COL SEGMENT_NAME FORMAT a19
SET PAGESIZE 50000

SELECT OWNER, SEGMENT_NAME, BYTES ORIG_SIZE,
       INMEMORY_SIZE IN_MEM_SIZE,
       ROUND (BYTES / INMEMORY_SIZE, 2) COMP_RATIO
FROM   V$IM_SEGMENTS
WHERE  SEGMENT_NAME LIKE 'P%'
ORDER BY 4;

OWNER SEGMENT_NAME         ORIG_SIZE IN_MEM_SIZE COMP_RATIO
----- ------------------- ---------- ----------- ----------
OE    PRODUCT_INFORMATION      98304     1310720        .08
```

### 4.2.3.7 Setting In-Memory Priority to HIGH: Example

This example enables the `oe.product_information` table for the IM column store and specifies `PRIORITY HIGH` for populating the table data in the IM column store.

In SQL\*Plus, log in to the database as the `oe` user, and then execute the following DDL statement:

```
ALTER TABLE 
  product_information 
  INMEMORY 
  PRIORITY HIGH;
```

### 4.2.3.8 Changing the Compression and Priority Settings for an In-Memory Table: Example

This example alters the `oe.product_information` table to use `FOR CAPACITY HIGH` table compression and a `LOW` priority setting.

In SQL\*Plus, log in to the database as an administrative user, and then execute the following query to show the current priority and compression setting for the `oe.product_information` table:

```
COL OWNER FORMAT a5
COL SEGMENT_NAME FORMAT a19
SET PAGESIZE 50000

SELECT v.OWNER, v.SEGMENT_NAME, v.INMEMORY_PRIORITY,
       v.INMEMORY_COMPRESSION
FROM   V$IM_SEGMENTS v
WHERE  SEGMENT_NAME LIKE 'P%';

OWNER SEGMENT_NAME        INMEMORY INMEMORY_COMPRESS
----- ------------------- -------- -----------------
OE    PRODUCT_INFORMATION HIGH     FOR CAPACITY LOW
```

The following DDL statement alters `oe.product_information` to use `FOR CAPACITY HIGH` table compression and `PRIORITY LOW`:

```
ALTER TABLE oe.product_information 
  INMEMORY 
  MEMCOMPRESS FOR CAPACITY HIGH 
  PRIORITY LOW;
```

### 4.2.3.9 Disabling a Table for the IM Column Store: Example

To disable a table for the IM column store, specify the `NO INMEMORY` clause.

Log in to the database as the user `oe`, and then execute the following statement to disable the `product_information` table for the IM column store:

```
ALTER TABLE oe.product_information NO INMEMORY;
```

The `V$IM_SEGMENTS` view lists the database objects that are populated in the IM column store.
