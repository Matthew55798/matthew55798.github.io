### 4.2.3.10 在 Exadata 智能闪存缓存（Exadata Smart Flash Cache）上禁用列格式：示例

本示例在 Exadata 智能闪存缓存（Exadata Smart Flash Cache）存储上禁用 `oe.product_information` 的列格式（columnar format）。

默认情况下，Exadata 智能闪存缓存使用 `MEMCOMPRESS FOR CAPACITY LOW` 级别压缩数据。要更改压缩级别或完全禁用列格式，请使用 `ALTER TABLE ... NO CELLMEMORY` 语句。

以用户 `oe` 身份登录数据库，并执行以下 DDL 语句：

```
ALTER TABLE product_information NO CELLMEMORY;
```

# 4.3 启用和禁用内存表的列

您可以为内部表中的单个列指定 `INMEMORY` 子句。外部表不支持在列级别指定 `INMEMORY`。

## 4.3.1 关于启用 INMEMORY 列

对于内部表，内存虚拟列（IM 虚拟列，IM virtual column）和非虚拟列都符合 IM 填充条件。对于外部表，只有非虚拟列符合条件。

INMEMORY 对象中的 NO INMEMORY 列

> 注：
> 
> 被排除的列只能在表级别指定。您不能为分区或子分区指定它们。

默认情况下，如果内部对象具有 `INMEMORY` 属性，则该对象中的所有列都符合填充到 IM 列存储（IM column store）的条件。但是，您可以指定 `INMEMORY` 表中的某些列应具有 `NO INMEMORY` 属性，在这种情况下，只有 `INMEMORY` 列符合填充条件。

要将 `INMEMORY` 属性应用于一部分列，请指定 `ALTER TABLE table_name INMEMORY ... NO INMEMORY excluded_columns`，其中 excluded\_columns 列出要指定为 `NO INMEMORY` 的列。只有未指定为 `NO INMEMORY` 的列，即不在被排除列列表中的列，才继承段级别的 `INMEMORY` 属性。

在 `INMEMORY` 表中指定 `NO INMEMORY` 列会产生一个重要影响。引用 `NO INMEMORY` 列的查询将仅使用行存储（row store）。例如，如果 `sales` 是一个包含 7 列的 `INMEMORY` 表，并且只有 `promo_id` 列具有 `NO INMEMORY` 属性，那么任何 `SELECT` 列表包含 `promo_id` 的查询都将从行存储而非 IM 列存储中检索数据。同样，任何谓词引用 `promo_id` 的查询，无论 `promo_id` 是否在 `SELECT` 列表中，都只从行存储中检索数据。

虚拟列

IM 虚拟列与其他任何列一样，不同之处在于其值是通过对表达式求值而派生的。将预先计算好的 IM 虚拟列值存储在 IM 列存储中可以改善查询性能。该表达式可以包含同一表中的列、常量、SQL 函数和用户定义的 PL/SQL 函数（仅限 `DETERMINISTIC`）。您不能显式写入 IM 虚拟列。

> 注：
> 
> 虚拟列或 [IM 表达式](glossary.zh.md)计入每个已填充对象 1000 列的上限。

要在 IM 列存储中填充 IM 虚拟列，请将 `INMEMORY_VIRTUAL_COLUMNS` 初始化参数设置为以下值之一：

-   `MANUAL`（默认值）：如果某个表已为 IM 列存储启用，则除非显式将该表上定义的 IM 虚拟列设置为 `INMEMORY`，否则这些 IM 虚拟列都不符合填充条件。
    
-   `ENABLE`：如果某个表已为 IM 列存储启用，则该表上定义的所有 IM 虚拟列都符合填充条件，除非将它们显式设置为 `NO INMEMORY`。
    
    默认情况下，IM 列存储中列的压缩级别与其所在表或分区的压缩级别相同。但是，当为 IM 虚拟列指定了不同的压缩级别时，它将按指定的压缩级别进行填充。
    

要将此初始化参数设置为 `DISABLE`，以指定不在 IM 列存储中填充任何 IM 虚拟列。

IM 虚拟列和 IM 表达式的底层存储结构相同。但是，控制 IM 表达式和 IM 虚拟列的机制不同。

> 注：
> 
> -   IM 列存储仅为标记为 `INMEMORY` 的表填充虚拟列。
>     
> -   要在 IM 列存储中填充 IM 虚拟列，初始化参数 `COMPATIBLE` 的值必须设置为 12.1.0 或更高。

> 另请参阅：
> 
> -   "[为 IM 列存储启用和禁用表](populating-objects-in-memory.zh.md)"
>     
> -   "[IM 表达式基础架构](optimizing-in-memory-expressions.zh.md)"
>     
> -   "[内存中初始化参数](init-parameters-for-im-column-store.zh.md)"
>     
> -   [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF004)了解 `INMEMORY` 子句的语法和语义
>     
> -   [https://blogs.oracle.com/in-memory/what-happens-if-a-column-is-not-populated](https://blogs.oracle.com/in-memory/what-happens-if-a-column-is-not-populated)查看关于访问未填充列的博客文章

## 4.3.2 启用 IM 虚拟列

IM 虚拟列通过避免重复计算来改善查询性能。此外，数据库可以使用 SIMD 向量处理等技术来扫描和过滤 IM 虚拟列。

前提条件

要启用 IM 虚拟列，必须满足以下条件：

-   已为数据库启用 IM 列存储。
    
    请参阅"[为数据库启用 IM 列存储](enabling-the-im-column-store.zh.md)"。
    
-   包含虚拟列的表是内部表，并且具有 `INMEMORY` 属性。
    
    请参阅"[为 IM 列存储启用和禁用表](populating-objects-in-memory.zh.md)"。
    
-   `INMEMORY_VIRTUAL_COLUMNS` 初始化参数未设置为 `DISABLE`。
    
-   初始化参数 `COMPATIBLE` 的值设置为 `12.1.0` 或更高。
    

要启用 IM 虚拟列：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  将 `INMEMORY_VIRTUAL_COLUMNS` 初始化参数设置为 `ENABLE`，或者为 IM 列存储启用特定的虚拟列。
    

示例 4-3 为 IM 列存储启用虚拟列

在本示例中，您以 `SYSTEM` 身份登录数据库。IM 列存储已启用，但虚拟列的填充当前被禁用：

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

您向 `hr.employees` 表添加一个虚拟列，然后指定该表为 `INMEMORY`：

```
SQL> ALTER TABLE hr.employees ADD (weekly_sal AS (ROUND(salary*12/52,2)));

Table altered.

SQL> ALTER TABLE hr.employees INMEMORY;

Table altered.
```

在此阶段，`weekly_sal` 不符合填充条件，尽管 `hr.employees` 中的非虚拟列符合填充条件。以下语句启用 `weekly_sal` 以及 `hr.employees` 中的任何其他虚拟列的填充：

```
SQL> ALTER SYSTEM SET INMEMORY_VIRTUAL_COLUMNS=ENABLE SCOPE=BOTH;

System altered.
```

请注意，您也可以使用 `SCOPE=SPFILE`，但在这种情况下，更改要到下次数据库重新启动时才会生效。使用 `SCOPE=BOTH` 时，更改会立即生效，无需重新启动。

示例 4-4 为 IM 列存储启用特定的 IM 虚拟列

本示例假定 `INMEMORY_VIRTUAL_COLUMNS` 初始化参数设置为 `MANUAL`，这意味着必须显式地将 IM 虚拟列添加到 IM 列存储中。本示例首先创建 `hr.admin_emp` 表：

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

在此阶段，`hrly_rate` 虚拟列不符合填充条件。以下语句将虚拟列显式指定为 `INMEMORY`：

```
ALTER TABLE hr.admin_emp INMEMORY(hrly_rate);
```

## 4.3.3 为 IM 列存储启用部分列：示例

本示例为 IM 列存储启用 `oe.product_information` 表中的所有列，但 `weight_class` 和 `catalog_url` 除外。

以下语句还为为 IM 列存储启用的列指定了不同的 IM 列存储压缩方法：

```
ALTER TABLE oe.product_information  
   INMEMORY MEMCOMPRESS FOR QUERY (
      product_id, product_name, category_id, supplier_id, min_price)
   INMEMORY MEMCOMPRESS FOR CAPACITY HIGH (
      product_description, warranty_period, product_status, list_price)
   NO INMEMORY (
      weight_class, catalog_url);
```

请注意以下几点：

-   列 `product_id`、`product_name`、`category_id`、`supplier_id` 和 `min_price` 已使用 `MEMCOMPRESS FOR QUERY` 压缩方法为 IM 列存储启用。
    
-   列 `product_description`、`warranty_period`、`product_status` 和 `list_price` 已使用 `MEMCOMPRESS FOR CAPACITY HIGH` 压缩方法为 IM 列存储启用。
    
-   列 `weight_class` 和 `catalog_url` 未为 IM 列存储启用。因此，任何在 `SELECT` 列表或谓词中引用这两列的查询都必须使用行存储，而非 IM 列存储。
    
-   该表对 `PRIORITY` 子句使用默认值，即 `PRIORITY NONE`。
    

> 注：
> 
> 优先级级别设置必须应用于整个表或分区。不允许为表中不同列子集指定不同的 IM 列存储优先级级别。

要确定为数据库对象定义的选择性列压缩级别，请查询 `V$IM_COLUMN_LEVEL` 视图，如以下示例所示：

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

> 另请参阅：
> 
> -   "[内存压缩（In-Memory Compression）](in-memory-column-store-architecture.zh.md)"
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN30742)了解有关 `V$IM_COLUMN_LEVEL` 视图的更多信息

## 4.3.4 在 NO INMEMORY 表上指定 INMEMORY 列属性：示例

从 Oracle Database 12c 第 2 版（12.2）开始，您可以在尚未指定为 `INMEMORY` 的对象上于列级别指定 `INMEMORY` 子句。

在之前的版本中，列级别的 `INMEMORY` 子句仅在 `INMEMORY` 表或分区上指定时才有效。此限制意味着在表或分区与 `INMEMORY` 子句关联之前，列不能与 `INMEMORY` 子句关联。

从 Oracle Database 12c 第 2 版（12.2）开始，如果您在列级别指定 `INMEMORY` 子句，则数据库会记录指定列的属性。如果表为 `NO INMEMORY`（默认值），则列级别属性不会影响表的查询方式，直到表或分区被指定为 `INMEMORY`。如果您将表本身标记为 `NO INMEMORY`，则数据库会删除所有现有的列级别属性。

在本示例中，您的目标是确保分区表中列 `c3` 永远不会被填充到 IM 列存储中。请执行以下步骤：

1.  按如下方式创建分区表 `t`：
    
    ```
    CREATE TABLE t (c1 NUMBER, c2 NUMBER, c3 NUMBER) 
      NO INMEMORY -- this clause specifies the table itself as NO INMEMORY
      PARTITION BY LIST (c1) 
        ( PARTITION p1 VALUES (0), 
          PARTITION p2 VALUES (1), 
          PARTITION p3 VALUES (2) );
    ```
    
    表 `t` 为 `NO INMEMORY`。该表按列 `c1` 进行列表分区，并具有三个分区：`p1`、`p2` 和 `p3`。
    
2.  查询表中列的压缩情况（包含示例输出）：
    
    ```
    COL TABLE_NAME FORMAT a20
    COL COLUMN_NAME FORMAT a20
    
    SELECT TABLE_NAME, COLUMN_NAME, INMEMORY_COMPRESSION
    FROM   V$IM_COLUMN_LEVEL
    WHERE  TABLE_NAME = 'T'
    ORDER BY COLUMN_NAME;
    
    no rows selected
    ```
    
    如输出所示，未设置任何列级别的 `INMEMORY` 属性。
    
3.  为确保列 `c3` 永远不会被填充，请对列 `c3` 应用 `NO INMEMORY` 属性：
    
    ```
    ALTER TABLE t NO INMEMORY (c3);
    ```
    
4.  查询表中列的压缩情况（包含示例输出）：
    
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
    
    数据库已记录 `c3` 的 `NO INMEMORY` 属性。其他列使用默认压缩。
    
5.  将分区 `p3` 指定为 `INMEMORY`：
    
    ```
    ALTER TABLE t 
      MODIFY PARTITION p3 
        INMEMORY PRIORITY CRITICAL;
    ```
    
    由于列 `c3` 之前被指定为 `NO INMEMORY`，分区 `p3` 的初始填充将不包括列 `c3`。
    
6.  将整个表指定为 `INMEMORY`：
    
    ```
    ALTER TABLE t INMEMORY;
    ```
    
7.  查询表中列的压缩情况（包含示例输出）：
    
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
    
    数据库保留了列 `c3` 的 `NO INMEMORY` 设置。其他列使用默认压缩。
    
8.  对列 `c1` 和 `c2` 应用不同的压缩级别：
    
    ```
    ALTER TABLE t 
      INMEMORY MEMCOMPRESS FOR CAPACITY HIGH (c1) 
      INMEMORY MEMCOMPRESS FOR CAPACITY LOW (c2);
    ```
    
9.  查询表中列的压缩情况（包含示例输出）：
    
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
    
    现在每列都有不同的压缩级别。
    
10.  将整个表指定为 `NO INMEMORY`：
    
    ```
    ALTER TABLE t NO INMEMORY;
    ```
    
11.  查询表中列的压缩情况（包含示例输出）：
    
    ```
    SELECT TABLE_NAME, COLUMN_NAME, INMEMORY_COMPRESSION
    FROM   V$IM_COLUMN_LEVEL
    WHERE  TABLE_NAME = 'T'
    ORDER BY COLUMN_NAME;
    
    no rows selected
    ```
    
    由于整个表被指定为 `NO INMEMORY`，数据库删除了所有列级别的 `INMEMORY` 属性。
    

> 另请参阅：
> 
> [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-552E7373-BF93-477D-9DA3-B2C9386F2877)了解 `ALTER TABLE` 的语法和语义

# 4.4 启用和禁用 IM 列存储的表空间

您可以为 IM 列存储启用或禁用表空间。

在创建表空间时，使用包含 `INMEMORY` 子句的 `CREATE TABLESPACE` 语句为 IM 列存储启用表空间。您也可以使用包含 `INMEMORY` 子句的 `ALTER TABLESPACE` 语句更改表空间以将其为 IM 列存储启用。

通过在 `CREATE TABLESPACE` 或 `ALTER TABLESPACE` 语句中包含 `NO INMEMORY` 子句，可以为 IM 列存储禁用表空间。

当表空间为 IM 列存储启用时，表空间中的所有表和物化视图默认都为 IM 列存储启用。`INMEMORY` 子句对于表、物化视图和表空间是相同的。在为 IM 列存储启用表空间时，必须在 `INMEMORY` 子句之前使用 `DEFAULT` 存储子句；在为 IM 列存储禁用表空间时，必须在 `NO INMEMORY` 子句之前使用 `DEFAULT` 存储子句。

当表空间为 IM 列存储启用时，表空间中的各个表和物化视图可以具有不同的内存设置，并且各个数据库对象的设置会覆盖表空间的设置。例如，如果表空间设置为 `PRIORITY LOW` 以在内存中填充数据，并且表空间中的某个表设置为 `PRIORITY HIGH`，则该表使用 `PRIORITY HIGH`。

前提条件

确保已为数据库启用 IM 列存储。请参阅"[为数据库启用 IM 列存储](enabling-the-im-column-store.zh.md)"。

要为 IM 列存储启用或禁用表空间：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  运行包含 `INMEMORY` 子句或 `NO INMEMORY` 子句的 `CREATE TABLESPACE` 或 `ALTER TABLESPACE` 语句。
    

示例 4-5 创建表空间并为其启用 IM 列存储

以下示例创建 `users01` 表空间并为其启用 IM 列存储：

```
CREATE TABLESPACE users01 
   DATAFILE 'users01.dbf' SIZE 40M 
   ONLINE
   DEFAULT INMEMORY;
```

本示例使用 `INMEMORY` 子句的默认值。因此，使用 `MEMCOMPRESS FOR QUERY` 和 `PRIORITY NONE`。

示例 4-6 更改表空间以为其启用 IM 列存储

以下示例更改 `users01` 表空间以为其启用 IM 列存储，并为表空间中的数据库对象指定 `FOR CAPACITY HIGH` 压缩，以及为在内存中填充数据指定 `PRIORITY LOW`：

```
ALTER TABLESPACE users01 DEFAULT INMEMORY 
   MEMCOMPRESS FOR CAPACITY HIGH 
   PRIORITY LOW;
```

# 4.5 启用和禁用 IM 列存储的物化视图

您可以为 IM 列存储启用和禁用物化视图。

通过在 `CREATE MATERIALIZED VIEW` 或 `ALTER MATERIALIZED VIEW` 语句中包含 `INMEMORY` 子句，可以为 IM 列存储启用物化视图。通过在 `CREATE MATERIALIZED VIEW` 或 `ALTER MATERIALIZED VIEW` 语句中包含 `NO INMEMORY` 子句，可以为 IM 列存储禁用物化视图。

前提条件

确保已为数据库启用 IM 列存储。请参阅"[为数据库启用 IM 列存储](enabling-the-im-column-store.zh.md)"。

要为 IM 列存储启用或禁用物化视图：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  运行包含 `INMEMORY` 子句或 `NO INMEMORY` 子句的 `CREATE MATERIALIZED VIEW` 或 `ALTER MATERIALIZED VIEW` 语句。
    

示例 4-7 创建物化视图并为其启用 IM 列存储

以下语句创建 `oe.prod_info_mv` 物化视图并为其启用 IM 列存储：

```
CREATE MATERIALIZED VIEW oe.prod_info_mv INMEMORY 
  AS SELECT * FROM oe.product_information;
```

本示例使用 `INMEMORY` 子句的默认值：`MEMCOMPRESS FOR QUERY LOW` 和 `PRIORITY` `NONE`。

示例 4-8 以高数据填充优先级启用 IM 列存储的物化视图

以下语句为 IM 列存储启用 `oe.prod_info_mv` 物化视图：

```
ALTER MATERIALIZED VIEW oe.prod_info_mv INMEMORY PRIORITY HIGH;
```

本示例使用默认压缩：`MEMCOMPRESS FOR QUERY LOW`。

> 另请参阅：
> 
> [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-EE262CA4-01E5-4618-B659-6165D993CA1B)了解有关 `CREATE` 或 `ALTER MATERIALIZED VIEW` 语句的更多信息
