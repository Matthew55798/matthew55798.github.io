### 4.2.3.10 Disabling Columnar Format on Exadata Smart Flash Cache: Example

This example disables the columnar format for `oe.product_information` on Exadata Smart Flash Cache storage.

By default, Exadata Smart Flash Cache compresses data using the level `MEMCOMPRESS FOR CAPACITY LOW`. To change the compression level or disable the columnar format altogether, use the `ALTER TABLE ... NO CELLMEMORY` statement.

Log in to the database as user `oe`, and execute the following DDL statement:

```
ALTER TABLE product_information NO CELLMEMORY;
```

# 4.3 Enabling and Disabling Columns for In-Memory Tables

You can specify the `INMEMORY` clause for individual columns in an internal table. External tables do not support specifying `INMEMORY` at the column level.

## 4.3.1 About Enabling INMEMORY Columns

For internal tables, both In-Memory virtual columns (IM virtual columns) and nonvirtual columns are eligible for IM population. For external tables, only nonvirtual columns are eligible.

NO INMEMORY Columns in INMEMORY Objects

> Note:
> 
> Excluded columns can be specified at the table level only. You cannot specify them for partitions or sub-partitions

By default, if an internal object has the `INMEMORY` attribute, then all columns in this object are eligible for population into the IM column store. However, you can specify that some columns in an `INMEMORY` table should have the `NO INMEMORY` attribute, in which case only the `INMEMORY` columns are eligible for population.

To apply the `INMEMORY` attribute to a subset of columns, specify `ALTER TABLE table_name INMEMORY ... NO INMEMORY excluded_columns`, where excluded\_columns lists the columns to be specified as `NO INMEMORY`. Only the columns that are not specified as `NO INMEMORY`, that is, the columns that are not in the excluded columns list, inherit the segment-level `INMEMORY` attribute.

Specifying `NO INMEMORY` columns in an `INMEMORY` table has an important consequence. A query that references a `NO INMEMORY` column uses the row store exclusively. For example, if `sales` is an `INMEMORY` table with 7 columns, and if only the `promo_id` column has the `NO INMEMORY` attribute, then any query whose `SELECT` list includes `promo_id` retrieves data from the row store rather than the IM column store. Likewise, any query whose predicate references `promo_id`, regardless of whether `promo_id` is in the `SELECT` list, retrieves data exclusively from the row store.

Virtual Columns

An IM virtual column is like any other column, except that its value is derived by evaluating an expression. Storing the precalculated IM virtual column values in the IM column store can improve query performance. The expression can include columns from the same table, constants, SQL functions, and user-defined PL/SQL functions (`DETERMINISTIC` only). You cannot explicitly write to an IM virtual column.

> Note:
> 
> A virtual column or [IM expression](glossary.md) counts toward the limit of 1000 columns per populated object.

To populate IM virtual columns in the IM column store, set the `INMEMORY_VIRTUAL_COLUMNS` initialization parameter to one of the following values:

-   `MANUAL` (default): If a table is enabled for the IM column store, then no IM virtual columns defined on this table are eligible for population, unless they are explicitly set as `INMEMORY`.
    
-   `ENABLE`: If a table is enabled for the IM column store, then all IM virtual columns defined on this table are eligible for population, unless they are explicitly set as `NO INMEMORY`.
    
    By default, the compression level of the column in the IM column store is the same as the table or partition in which it is stored. However, when a different compression level is specified for the IM virtual column, it is populated at the specified compression level.
    

To specify that no IM virtual columns are populated in the IM column store, set this initialization parameter to `DISABLE`.

The underlying storage structures for IM virtual columns and IM expressions are the same. However, different mechanisms control IM expressions and IM virtual columns.

> Note:
> 
> -   The IM column store only populates virtual columns for tables marked `INMEMORY`.
>     
> -   To populate IM virtual columns in the IM column store, the value for the initialization parameter `COMPATIBLE` must be set to 12.1.0 or higher.

> See Also:
> 
> -   "[Enabling and Disabling Tables for the IM Column Store](populating-objects-in-memory.md)"
>     
> -   "[IM Expressions Infrastructure](optimizing-in-memory-expressions.md)"
>     
> -   "[In-Memory Initialization Parameters](init-parameters-for-im-column-store.md)"
>     
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF004) for the syntax and semantics of the `INMEMORY` clause
>     
> -   [https://blogs.oracle.com/in-memory/what-happens-if-a-column-is-not-populated](https://blogs.oracle.com/in-memory/what-happens-if-a-column-is-not-populated) for a blog entry on accessing columns that are not populated

## 4.3.2 Enabling IM Virtual Columns

IM virtual columns improve query performance by avoiding repeated calculations. Also, the database can scan and filter IM virtual columns using techniques such as SIMD vector processing.

Prerequisites

To enable IM virtual columns, the following conditions must be true:

-   The IM column store is enabled for the database.
    
    See "[Enabling the IM Column Store for a Database](enabling-the-im-column-store.md)".
    
-   The table that contains the virtual columns is internal and has the `INMEMORY` attribute.
    
    See "[Enabling and Disabling Tables for the IM Column Store](populating-objects-in-memory.md)".
    
-   The `INMEMORY_VIRTUAL_COLUMNS` initialization parameter is not set to `DISABLE`.
    
-   The value for the initialization parameter `COMPATIBLE` is set to `12.1.0` or higher.
    

To enable IM virtual columns:

1.  In SQL\*Plus or SQL Developer, log in to the database as a user with the necessary privileges.
    
2.  Either set the `INMEMORY_VIRTUAL_COLUMNS` initialization parameter to `ENABLE`, or enable specific virtual columns for the IM column store.
    

Example 4-3 Enabling Virtual Columns for the IM Column Store

In this example, you are logged in to the database as `SYSTEM`. The IM column store is enabled, but population of virtual columns is currently disabled:

```
SQL> SHOW PARAMETER INMEMORY_SIZE

NAME                                 TYPE        VALUE
------------------------------------ ----------- -----
inmemory_size                        big integer 200M

SQL> SHOW PARAMETER INMEMORY_VIRTUAL_COLUMNS

NAME                                 TYPE        VALUE
------------------------------------ ----------- -------
inmemory_virtual_columns             string      DISABLE
```

You add a virtual column to the `hr.employees` table, and then specify that the table is `INMEMORY`:

```
SQL> ALTER TABLE hr.employees ADD (weekly_sal AS (ROUND(salary*12/52,2)));

Table altered.

SQL> ALTER TABLE hr.employees INMEMORY;

Table altered.
```

At this stage, `weekly_sal` is not eligible for population, although the non-virtual columns in `hr.employees` are eligible for population. The following statement enables `weekly_sal`, and any other virtual columns in `hr.employees`, to be populated:

```
SQL> ALTER SYSTEM SET INMEMORY_VIRTUAL_COLUMNS=ENABLE SCOPE=BOTH;

System altered.
```

Note that you could also use `SCOPE=SPFILE`, but in that case the change will not take effect until the next database restart. When `SCOPE=BOTH` is used, the alteration takes place immediately and a restart is not required.

Example 4-4 Enabling a Specific IM Virtual Column for the IM Column Store

This example assumes that the `INMEMORY_VIRTUAL_COLUMNS` initialization parameter is set to `MANUAL`, which means that IM virtual columns must be added to the IM column store explicitly. This example first creates the `hr.admin_emp` table:

```
CREATE TABLE hr.admin_emp (
      empno      NUMBER(5) PRIMARY KEY,
      ename      VARCHAR2(15) NOT NULL,
      job        VARCHAR2(10),
      sal        NUMBER(7,2),
      hrly_rate  NUMBER(7,2) GENERATED ALWAYS AS (sal/2080),
      deptno     NUMBER(3) NOT NULL)
   INMEMORY;
```

At this stage, the `hrly_rate` virtual column is not eligible for population. The following statement explicitly specifies the virtual column as `INMEMORY`:

```
ALTER TABLE hr.admin_emp INMEMORY(hrly_rate);
```

## 4.3.3 Enabling a Subset of Columns for the IM Column Store: Example

This example enables all columns in the `oe.product_information` table for the IM column store except `weight_class` and `catalog_url`.

The following statement also specifies different IM column store compression methods for the columns enabled for the IM column store:

```
ALTER TABLE oe.product_information  
   INMEMORY MEMCOMPRESS FOR QUERY (
      product_id, product_name, category_id, supplier_id, min_price)
   INMEMORY MEMCOMPRESS FOR CAPACITY HIGH (
      product_description, warranty_period, product_status, list_price)
   NO INMEMORY (
      weight_class, catalog_url);
```

Note the following:

-   The columns `product_id`, `product_name`, `category_id`, `supplier_id`, and `min_price` are enabled for the IM column store with the `MEMCOMPRESS FOR QUERY` compression method.
    
-   The columns `product_description`, `warranty_period`, `product_status`, and `list_price` are enabled for the IM column store with the `MEMCOMPRESS FOR CAPACITY HIGH` compression method.
    
-   The `weight_class` and `catalog_url` columns are not enabled for the IM column store. Consequently, any query that references these two columns, either in the `SELECT` list or in the predicate, must use the row store rather than the IM column store.
    
-   The table uses the default for the `PRIORITY` clause, which is `PRIORITY NONE`.
    

> Note:
> 
> The priority level setting must apply to an entire table or partition. Specifying different IM column store priority levels for different subsets of columns in a table is not allowed.

To determine the selective column compression levels defined for a database object, query the `V$IM_COLUMN_LEVEL` view, as shown in the following example:

```
COL TABLE_NAME FORMAT a20
COL COLUMN_NAME FORMAT a20

SELECT TABLE_NAME, COLUMN_NAME, INMEMORY_COMPRESSION 
FROM   V$IM_COLUMN_LEVEL 
WHERE  TABLE_NAME = 'PRODUCT_INFORMATION'
ORDER BY COLUMN_NAME;

TABLE_NAME           COLUMN_NAME          INMEMORY_COMPRESSION
-------------------- -------------------- --------------------------
PRODUCT_INFORMATION  CATALOG_URL          NO INMEMORY
PRODUCT_INFORMATION  CATEGORY_ID          FOR QUERY LOW
PRODUCT_INFORMATION  LIST_PRICE           FOR CAPACITY HIGH
PRODUCT_INFORMATION  MIN_PRICE            FOR QUERY LOW
PRODUCT_INFORMATION  PRODUCT_DESCRIPTION  FOR CAPACITY HIGH
PRODUCT_INFORMATION  PRODUCT_ID           FOR QUERY LOW
PRODUCT_INFORMATION  PRODUCT_NAME         FOR QUERY LOW
PRODUCT_INFORMATION  PRODUCT_STATUS       FOR CAPACITY HIGH
PRODUCT_INFORMATION  SUPPLIER_ID          FOR QUERY LOW
PRODUCT_INFORMATION  WARRANTY_PERIOD      FOR CAPACITY HIGH
PRODUCT_INFORMATION  WEIGHT_CLASS         NO INMEMORY
```

> See Also:
> 
> -   "[In-Memory Compression](in-memory-column-store-architecture.md)"
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN30742) for more information about the `V$IM_COLUMN_LEVEL` view

## 4.3.4 Specifying INMEMORY Column Attributes on a NO INMEMORY Table: Example

Starting in Oracle Database 12c Release 2 (12.2), you can specify the `INMEMORY` clause at the column level on an object that is not yet specified as `INMEMORY`.

In previous releases, the column-level `INMEMORY` clause was only valid when specified on an `INMEMORY` table or partition. This restriction meant that a column could not be associated with an `INMEMORY` clause before the table or partition was associated with an `INMEMORY` clause.

Starting in Oracle Database 12c Release 2 (12.2), if you specify the `INMEMORY` clause at the column level, then the database records the attributes of the specified column. If the table is `NO INMEMORY` (default), then the column-level attributes do not affect how the table is queried until the table or partition is specified as `INMEMORY`. If you mark the table itself as `NO INMEMORY`, then the database drops any existing column-level attributes.

In this example, your goal is to ensure that column `c3` in a partitioned table is never populated in the IM column store. You perform the following steps:

1.  Create a partitioned table `t` as follows:
    
    ```
    CREATE TABLE t (c1 NUMBER, c2 NUMBER, c3 NUMBER) 
      NO INMEMORY -- this clause specifies the table itself as NO INMEMORY
      PARTITION BY LIST (c1) 
        ( PARTITION p1 VALUES (0), 
          PARTITION p2 VALUES (1), 
          PARTITION p3 VALUES (2) );
    ```
    
    Table `t` is `NO INMEMORY`. The table is partitioned by list on column `c1`, and has three partitions: `p1`, `p2`, and `p3`.
    
2.  Query the compression of the columns in the table (sample output included):
    
    ```
    COL TABLE_NAME FORMAT a20
    COL COLUMN_NAME FORMAT a20
    
    SELECT TABLE_NAME, COLUMN_NAME, INMEMORY_COMPRESSION
    FROM   V$IM_COLUMN_LEVEL
    WHERE  TABLE_NAME = 'T'
    ORDER BY COLUMN_NAME;
    
    no rows selected
    ```
    
    As shown by the output, no column-level `INMEMORY` attributes are set.
    
3.  To ensure that column `c3` is never populated, apply the `NO INMEMORY` attribute to column `c3`:
    
    ```
    ALTER TABLE t NO INMEMORY (c3);
    ```
    
4.  Query the compression of the columns in the table (sample output included):
    
    ```
    SELECT TABLE_NAME, COLUMN_NAME, INMEMORY_COMPRESSION
    FROM   V$IM_COLUMN_LEVEL
    WHERE  TABLE_NAME = 'T'
    ORDER BY COLUMN_NAME;
    
    TABLE_NAME           COLUMN_NAME          INMEMORY_COMPRESSION
    -------------------- -------------------- --------------------
    T                    C1                   DEFAULT
    T                    C2                   DEFAULT
    T                    C3                   NO INMEMORY
    ```
    
    The database has recorded the `NO INMEMORY` attribute for `c3`. The other columns use the default compression.
    
5.  Specify partition `p3` as `INMEMORY`:
    
    ```
    ALTER TABLE t 
      MODIFY PARTITION p3 
        INMEMORY PRIORITY CRITICAL;
    ```
    
    Because column `c3` was previously specified as `NO INMEMORY`, initial population of partition `p3` will not include column `c3`.
    
6.  Specify the entire table as `INMEMORY`:
    
    ```
    ALTER TABLE t INMEMORY;
    ```
    
7.  Query the compression of the columns in the table (sample output included):
    
    ```
    SELECT TABLE_NAME, COLUMN_NAME, INMEMORY_COMPRESSION
    FROM   V$IM_COLUMN_LEVEL
    WHERE  TABLE_NAME = 'T'
    ORDER BY COLUMN_NAME;
    
    TABLE_NAME           COLUMN_NAME          INMEMORY_COMPRESSION
    -------------------- -------------------- --------------------------
    T                    C1                   DEFAULT
    T                    C2                   DEFAULT
    T                    C3                   NO INMEMORY
    ```
    
    The database has retained the `NO INMEMORY` setting for column `c3`. The other columns use the default compression.
    
8.  Apply different compression levels to columns `c1` and `c2`:
    
    ```
    ALTER TABLE t 
      INMEMORY MEMCOMPRESS FOR CAPACITY HIGH (c1) 
      INMEMORY MEMCOMPRESS FOR CAPACITY LOW (c2);
    ```
    
9.  Query the compression of the columns in the table (sample output included):
    
    ```
    SELECT TABLE_NAME, COLUMN_NAME, INMEMORY_COMPRESSION
    FROM   V$IM_COLUMN_LEVEL
    WHERE  TABLE_NAME = 'T'
    ORDER BY COLUMN_NAME;
    
    TABLE_NAME           COLUMN_NAME          INMEMORY_COMPRESSION
    -------------------- -------------------- --------------------------
    T                    C1                   FOR CAPACITY HIGH
    T                    C2                   FOR CAPACITY LOW
    T                    C3                   NO INMEMORY
    ```
    
    Each column now has a different compression level.
    
10.  Specify the entire table as `NO INMEMORY`:
     
     ```
     ALTER TABLE t NO INMEMORY;
     ```
     
11.  Query the compression of the columns in the table (sample output included):
     
     ```
     SELECT TABLE_NAME, COLUMN_NAME, INMEMORY_COMPRESSION
     FROM   V$IM_COLUMN_LEVEL
     WHERE  TABLE_NAME = 'T'
     ORDER BY COLUMN_NAME;
     
     no rows selected
     ```
     
     Because the entire table was specified as `NO INMEMORY`, the database dropped all column-level `INMEMORY` attributes.
     

> See Also:
> 
> [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-552E7373-BF93-477D-9DA3-B2C9386F2877) for `ALTER TABLE` syntax and semantics

# 4.4 Enabling and Disabling Tablespaces for the IM Column Store

You can enable or disable tablespaces for the IM column store.

Enable a tablespace for the IM column store during tablespace creation with a `CREATE TABLESPACE` statement that includes the `INMEMORY` clause. You can also alter a tablespace to enable it for the IM column store with an `ALTER TABLESPACE` statement that includes the `INMEMORY` clause.

Disable a tablespace for the IM column store by including a `NO INMEMORY` clause in a `CREATE TABLESPACE` or `ALTER TABLESPACE` statement.

When a tablespace is enabled for the IM column store, all tables and materialized views in the tablespace are enabled for the IM column store by default. The `INMEMORY` clause is the same for tables, materialized views, and tablespaces. The `DEFAULT` storage clause is required before the `INMEMORY` clause when enabling a tablespace for the IM column store and before the `NO INMEMORY` clause when disabling a tablespace for the IM column store.

When a tablespace is enabled for the IM column store, individual tables and materialized views in the tablespace can have different in-memory settings, and the settings for individual database objects override the settings for the tablespace. For example, if the tablespace is set to `PRIORITY LOW` for populating data in memory, and if a table in the tablespace is set to `PRIORITY HIGH`, then the table uses `PRIORITY HIGH`.

Prerequisites

Ensure that the IM column store is enabled for the database. See "[Enabling the IM Column Store for a Database](enabling-the-im-column-store.md)".

To enable or disable tablespaces for the IM column store:

1.  In SQL\*Plus or SQL Developer, log in to the database as a user with the necessary privileges.
    
2.  Run a `CREATE TABLESPACE` or `ALTER TABLESPACE` statement with an `INMEMORY` clause or a `NO INMEMORY` clause.
    

Example 4-5 Creating a Tablespace and Enabling It for the IM Column Store

The following example creates the `users01` tablespace and enables it for the IM column store:

```
CREATE TABLESPACE users01 
   DATAFILE 'users01.dbf' SIZE 40M 
   ONLINE
   DEFAULT INMEMORY;
```

This example uses the defaults for the `INMEMORY` clause. Therefore, `MEMCOMPRESS FOR QUERY` is used, and `PRIORITY NONE` is used.

Example 4-6 Altering a Tablespace to Enable It for the IM Column Store

The following example alters the `users01` tablespace to enable it for the IM column store and specifies `FOR CAPACITY HIGH` compression for the database objects in the tablespace and `PRIORITY LOW` for populating data in memory:

```
ALTER TABLESPACE users01 DEFAULT INMEMORY 
   MEMCOMPRESS FOR CAPACITY HIGH 
   PRIORITY LOW;
```

# 4.5 Enabling and Disabling Materialized Views for the IM Column Store

You can enable and disable materialized views for the IM column store.

Enable a materialized view for the IM column store by including an `INMEMORY` clause in a `CREATE MATERIALIZED VIEW` or `ALTER MATERIALIZED VIEW` statement. Disable a materialized view for the IM column store by including a `NO INMEMORY` clause in a `CREATE MATERIALIZED VIEW` or `ALTER MATERIALIZED VIEW` statement.

Prerequisites

Ensure that the IM column store is enabled for the database. See "[Enabling the IM Column Store for a Database](enabling-the-im-column-store.md)".

To enable or disable a materialized view for the IM column store:

1.  In SQL\*Plus or SQL Developer, log in to the database as a user with the necessary privileges.
    
2.  Run a `CREATE MATERIALIZED VIEW` or `ALTER MATERIALIZED VIEW` statement with either an `INMEMORY` clause or a `NO INMEMORY` clause.
    

Example 4-7 Creating a Materialized View and Enabling It for the IM Column Store

The following statement creates the `oe.prod_info_mv` materialized view and enables it for the IM column store:

```
CREATE MATERIALIZED VIEW oe.prod_info_mv INMEMORY 
  AS SELECT * FROM oe.product_information;
```

This example uses the defaults for the `INMEMORY` clause: `MEMCOMPRESS FOR QUERY LOW` and `PRIORITY` `NONE`.

Example 4-8 Enabling a Materialized View for the IM Column Store with HIGH Data Population Priority

The following statement enables the `oe.prod_info_mv` materialized view for the IM column store:

```
ALTER MATERIALIZED VIEW oe.prod_info_mv INMEMORY PRIORITY HIGH;
```

This example uses the default compression: `MEMCOMPRESS FOR QUERY LOW`.

> See Also:
> 
> [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-EE262CA4-01E5-4618-B659-6165D993CA1B) to learn more about the `CREATE` or `ALTER MATERIALIZED VIEW` statements
