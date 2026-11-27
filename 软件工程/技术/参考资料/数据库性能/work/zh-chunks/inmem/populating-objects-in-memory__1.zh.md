### 4.1.3.3 IM 列存储压缩方法

根据您的需求，可以在不同级别压缩内存（In-Memory）对象。

通常，压缩（compression）是一种节省空间的机制。然而，IM 列存储（In-Memory Column Store）可以使用一套新的算法来压缩数据，这些算法还能提高查询性能。如果使用 `FOR DML` 或 `FOR QUERY` 选项压缩列式数据，则 SQL 查询将直接对压缩数据执行。因此，扫描和过滤操作将在数量少得多的数据上执行。数据库仅在结果集需要时才解压数据。

> 视频：

`V$IM_SEGMENTS` 和 `V$IM_COLUMN_LEVEL` 视图显示当前的压缩级别。您可以使用相应的 `ALTER` 命令更改压缩级别。如果某个表当前已填充（populate）到 IM 列存储中，并且您更改了该表的除 `PRIORITY` 之外的任何 `INMEMORY` 属性，则数据库会将该表从 IM 列存储中逐出。重新填充（repopulation）行为取决于 `PRIORITY` 设置。

下表总结了 IM 列存储支持的数据压缩方法。

表 4-2 IM 列存储压缩方法

| CREATE/ALTER 语法 | 说明 |
| --- | --- |
| `NO MEMCOMPRESS` | 数据不进行压缩。 |
| `MEMCOMPRESS FOR DML` | 此方法可带来最佳的 DML 性能。除 `NO MEMCOMPRESS` 之外，此方法对 IM 列存储数据的压缩程度最低。> 注：> > Exadata 闪存缓存上的 `CELLMEMORY` 存储不支持此压缩方法。 |
| `MEMCOMPRESS FOR QUERY LOW` | 此方法可带来最佳的查询性能。此方法对 IM 列存储数据的压缩程度高于 `MEMCOMPRESS FOR DML`，但低于 `MEMCOMPRESS FOR QUERY HIGH`。当在 `CREATE` 或 `ALTER` SQL 语句中指定 `INMEMORY` 子句而未指定压缩方法时，或者指定 `MEMCOMPRESS FOR QUERY` 而未包含 `LOW` 或 `HIGH` 时，此方法是默认方法。注：如果 `INMEMORY_FORCE` 初始化参数设置为 `BASE_LEVEL`，则 `INMEMORY` 对象和列会自动使用 `QUERY LOW` 压缩。数据字典视图可能会继续显示原有的压缩设置，但 Base Level 始终以 `QUERY LOW` 级别透明地压缩对象和列。 |
| `MEMCOMPRESS FOR QUERY HIGH` | 此方法可带来良好的查询性能，并节省空间。此方法对 IM 列存储数据的压缩程度高于 `MEMCOMPRESS FOR QUERY LOW`，但低于 `MEMCOMPRESS FOR CAPACITY LOW`。 |
| `MEMCOMPRESS FOR CAPACITY LOW` | 此方法在节省空间和查询性能之间取得平衡，并偏向于节省空间。此方法对 IM 列存储数据的压缩程度高于 `MEMCOMPRESS FOR QUERY HIGH`，但低于 `MEMCOMPRESS FOR CAPACITY HIGH`。此方法应用一种称为 Oracle Zip（OZIP）的专有压缩技术，该技术提供专门针对 Oracle Database 调优的极速解压。数据必须先解压才能被扫描。当指定 `MEMCOMPRESS FOR CAPACITY` 而未包含 `LOW` 或 `HIGH` 时，此方法是默认方法。 |
| `MEMCOMPRESS FOR CAPACITY HIGH` | 此方法可带来最佳的节省空间效果。此方法对 IM 列存储数据的压缩程度最高。 |

在 SQL 语句中，`MEMCOMPRESS` 关键字前必须带有 `INMEMORY` 关键字。

> 另请参阅：
> 
> -   "[关于 IM 列存储的重新填充](repopulation-and-dml.zh.md)"
>     
> -   [Oracle Exadata System Software 用户指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SAGUG-GUID-76E92D13-C65B-4B74-B92D-2AA01D923902) 以了解更多关于 `ALTER TABLE ... CELLMEMORY` 的信息
>     
> -   [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-F9CE0CC3-13AE-4744-A43C-EAC7A71AAAB6) 以了解 `CREATE TABLE ... INMEMORY PRIORITY` 的语法和语义

### 4.1.3.4 Oracle 压缩顾问（Compression Advisor）

Oracle 压缩顾问（Compression Advisor）可以估算使用 `MEMCOMPRESS` 子句所能实现的压缩率。该顾问使用 `DBMS_COMPRESSION` 接口。

当您为某个表运行 `DBMS_COMPRESSION.GET_COMPRESSION_RATIO` 时，Oracle Database 会分析一部分行的样本。因此，Oracle 压缩顾问可以较好地估算某个表在填充到 IM 列存储之后所能达到的压缩结果。

> 另请参阅：
> 
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ARPLS65605) 以了解 `DBMS_COMPRESSION.GET_COMPRESSION_RATIO`

# 4.2 为 IM 列存储启用和禁用表

通过在 `CREATE TABLE` 或 `ALTER TABLE` 语句中包含 `INMEMORY` 子句，可以为 IM 列存储启用表。通过在 `CREATE TABLE` 或 `ALTER TABLE` 语句中包含 `NO INMEMORY` 子句，可以为 IM 列存储禁用表。

## 4.2.1 为内存列存储（In-Memory Column Store）启用新表

通过在 `CREATE TABLE` 语句中包含 `INMEMORY` 子句，可以为 IM 列存储启用新表。

您可以为 IM 列存储启用内部表或外部表。某些 `INMEMORY` 子子句（包括 COLUMNS 和 PRIORITY 子子句）对外部表无效。

前提条件

确保已为数据库启用 IM 列存储。请参阅“[为数据库启用 IM 列存储](enabling-the-im-column-store.zh.md)”。

要为 IM 列存储启用新表：

1.  以具有创建表所需权限的用户身份登录数据库。
    
2.  运行包含 `INMEMORY` 子句的 `CREATE TABLE` 语句。
    

> 另请参阅：
> 
> -   "[为 IM 列存储启用和禁用表](populating-objects-in-memory.zh.md)"
>     
> -   "[为 IM 列存储启用部分列：示例](populating-objects-in-memory.zh.md)"
>     
> -   [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF01402) 以获取有关 `CREATE TABLE` 语句的 `INMEMORY` 子句的信息

## 4.2.2 为 IM 列存储启用和禁用现有表

通过在 `ALTER TABLE` 语句中包含 `INMEMORY` 或 `NO INMEMORY` 子句，可以为 IM 列存储启用或禁用现有表。

前提条件

确保已为数据库启用 IM 列存储。请参阅“[为数据库启用 IM 列存储](enabling-the-im-column-store.zh.md)”。

要为 IM 列存储启用或禁用现有表：

1.  以具有 `ALTER TABLE` 权限的用户身份登录数据库。
    
2.  运行包含 `INMEMORY` 子句或 `NO INMEMORY` 子句的 `ALTER TABLE` 语句。
    
3.  可选：要查看有关内存段（In-Memory segment）的元数据（大小、优先级、压缩级别），请查询 `V$IM_SEGMENTS`。
    

> 另请参阅：
> 
> -   "[为 IM 列存储启用和禁用表](populating-objects-in-memory.zh.md)"
>     
> -   "[为 IM 列存储启用部分列：示例](populating-objects-in-memory.zh.md)"
>     
> -   [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF01001) 以获取有关 `ALTER TABLE` 语句的信息
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-1CD070FD-2864-452D-B2AA-50E977C4885A) 以获取有关 `V$IM_SEGMENTS` 视图的信息

## 4.2.3 为 IM 列存储启用和禁用表

以下示例说明了如何为 IM 列存储启用或禁用表。

### 4.2.3.1 创建内存表（In-Memory Table）：示例

此示例创建 `test_inmem` 表并为其启用 IM 列存储。

此示例创建 test\_inmem 表并为其启用 IM 列存储。在 SQL\*Plus 中，以将要拥有该表的用户身份登录数据库，然后执行以下 SQL 语句：

```
CREATE TABLE test_inmem ( id NUMBER(5) PRIMARY KEY, test_col VARCHAR2(15)) INMEMORY;
```

上述语句使用 `INMEMORY` 子句的默认值：`MEMCOMPRESS FOR QUERY` 和 `PRIORITY NONE`。由于 `PRIORITY` 为 `NONE`，数据库不会自动填充该表。

您可以使用 CTAS（`CREATE TABLE AS SELECT`）语句创建新表来预先填充（prepopulate）该表，同时通过该语句为新表启用内存（In-Memory）功能，该语句从 Oracle 提供的 sh 示例模式中提取数据：

```
CREATE TABLE test_inmem INMEMORY AS SELECT * FROM sh.sales;
```

您还可以包含 `INMEMORY` 子子句：

```
CREATE TABLE test_inmem INMEMORY MEMCOMPRESS for capacity high AS SELECT * FROM sh.sales;
```

请注意，以下语句格式不正确。`INMEMORY` 子句及相关子子句必须位于 `SELECT` 之前。此处它被添加在 `SELECT` 之后：

```
CREATE TABLE test_inmem AS SELECT * from sh.sales INMEMORY MEMCOMPRESS for capacity high;
```

在这种不正确的用法中，INMEMORY 被解释为关键字（keyword），而不是保留字（reserved word）。它会被静默忽略，INMEMORY 仍处于禁用状态。而 `MEMCOMPRESS` 虽然同样被解释为关键字，却会引发错误。

### 4.2.3.2 创建带内存分区（In-Memory Partitions）的表：示例

此示例创建一个名为 `range_sales` 的分区表，并将一部分分区指定为 `INMEMORY`。

以将要拥有新表的用户身份登录 SQL\*Plus，然后执行以下 DDL 语句：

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

上述 SQL 为 IM 列存储中的前三个分区指定了不同的压缩级别。最后两个分区不符合在 IM 列存储中填充（population）的条件。

### 4.2.3.3 创建内存外部表（In-Memory External Table）：示例

此示例创建带 `INMEMORY` 选项的外部表。

此示例假定主机具有目录 `/tmp/data/`、`/tmp/log/` 和 `/tmp/bad/`。

以下 SQL 脚本根据 `sh.sales` 表创建逗号分隔的平面文件 `/tmp/data/sh_sales.csv`。以用户 `sh` 身份执行该脚本。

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

使用 `sh_sales.csv` 文件，以下 SQL 脚本创建带 `INMEMORY` 选项的外部表 `sh.admin_ext_sales`：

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

对 `ALL_EXTERNAL_TABLES` 的以下查询显示 `admin_ext_sales` 表已为 `INMEMORY` 启用：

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

相关视图包括 `ALL_XTERNAL_PART_TABLES`、`ALL_XTERNAL_TAB_PARTITIONS` 和 `ALL_XTERNAL_TAB_SUBPARTITIONS`。

> 另请参阅：
> 
> -   "[使用 DBMS\_INMEMORY.POPULATE 填充内存外部表：示例](populating-the-imcs-manually.zh.md)"
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-23655494-DF65-4F0E-A89F-8333222297F5) 以了解 `ALL_EXTERNAL_TABLES` 及相关的外部表视图

### 4.2.3.4 创建并填充混合外部表（Hybrid External Table）：示例

此示例创建带 `INMEMORY` 选项的混合外部表，然后填充内部分区和外部分区。

此示例假定 `sh.sales` 表存在。目标是创建一个具有两个内部分区的混合分区表 `sales_hpt`，其中一个分区使用 `sh.sales` 中的数据，然后添加一个外部分区。当您对 `sales_hpt` 应用 `INMEMORY` 属性时，该属性将应用于所有分区。

1.  在 Linux 中，创建一个临时目录，然后创建一个包含一行销售数据的文本文件。
    
    ```
    rm -rf /tmp/sales_data
    mkdir /tmp/sales_data
    echo "1002,110,19-MAR-2016,12,18,150,4800" > /tmp/sales_data/sales2016_data.txt
    ```
    
2.  在 SQL\*Plus 中，以管理员权限登录，然后为销售数据创建目录对象：
    
    ```
    CONNECT / AS SYSDBA
    CREATE DIRECTORY sales_data AS '/tmp/sales_data';
    GRANT READ,WRITE ON DIRECTORY sales_data TO sh;
    ```
    
3.  以用户 `sh` 身份登录，然后创建 `sales_hpt` 表：
    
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
    
    上述语句显示该表有三个分区：`sales_2014`、`sales_2015` 和 `sales_2016`。只有 `sales_2016` 被指定为外部分区。
    
4.  查询数据字典以确认该表是混合表（包含示例输出）：
    
    ```
    COL TABLE_NAME FORMAT a25
    SELECT TABLE_NAME, HYBRID FROM USER_TABLES WHERE HYBRID = 'YES';
    
    TABLE_NAME                HYB
    ------------------------- ---
    SALES_HPT                 YES
    ```
    
5.  将行插入内部分区 `sales_2014` 和 `sales_2015`：
    
    ```
    INSERT INTO sh.sales_hpt (SELECT * FROM sales);
    INSERT INTO sh.sales_hpt 
      VALUES (30, 21086, TO_DATE('2015-12-30','SYYYY-MM-DD'), 2, 999, 1, 10.19);
    COMMIT;
    ```
    
    上述第一条语句插入 `sales` 表中的所有行。`sales` 中的所有日期都在 2002 年之前，因此 `sales` 中的所有行都会插入到 `sales_2014` 分区中。第二条语句向 `sales_2015` 分区插入一行。
    
6.  查询各个分区以确认存在正确的数据：
    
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
    
7.  在表级别应用 `INMEMORY` 属性，然后强制数据库将该表填充到 IM 列存储中：
    
    ```
    ALTER TABLE sales_hpt INMEMORY;
    EXEC DBMS_INMEMORY.POPULATE('SH', 'SALES_HPT');
    ```
    
8.  查询 `sales_hpt` 各分区的填充状态：
    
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
    
    该查询显示所有分区（包括内部和外部）均已填充。
    

### 4.2.3.5 为 IM 列存储启用现有表：示例

此示例为 IM 列存储启用现有的 `sh.sales` 表。

在 SQL\*Plus 中，以 `sh` 用户身份登录数据库，然后执行以下 DDL 语句：

```
ALTER TABLE sales INMEMORY;
```

上述语句使用 `INMEMORY` 子句的默认值：`MEMCOMPRESS FOR QUERY` 和 `PRIORITY NONE`。

### 4.2.3.6 将内存压缩（In-Memory Compression）设置为 FOR CAPACITY LOW：示例

此示例为 IM 列存储启用现有的 `oe.product_information` 表，并指定压缩方法 `FOR CAPACITY LOW`。

在 SQL\*Plus 中，以 `oe` 用户身份登录数据库，然后执行以下 DDL 语句：

```
ALTER TABLE product_information 
  INMEMORY 
  MEMCOMPRESS FOR CAPACITY LOW;
```

上述语句使用 `PRIORITY` 子句的默认值 `NONE`。通过强制执行全表扫描来填充该表，如下所示（包含示例输出）：

```
SELECT /*+ FULL(p) NO_PARALLEL(p) */ COUNT(*) 
FROM   product_information p;

  COUNT(*)
----------
       288
```

在另一个会话中，以具有管理员权限的用户身份登录，然后通过执行以下查询来计算压缩率（包含示例输出）：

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

### 4.2.3.7 将内存优先级（In-Memory Priority）设置为 HIGH：示例

此示例为 IM 列存储启用 `oe.product_information` 表，并指定 `PRIORITY HIGH`，用于将表数据填充到 IM 列存储中。

在 SQL\*Plus 中，以 `oe` 用户身份登录数据库，然后执行以下 DDL 语句：

```
ALTER TABLE 
  product_information 
  INMEMORY 
  PRIORITY HIGH;
```

### 4.2.3.8 更改内存表的压缩和优先级设置：示例

此示例更改 `oe.product_information` 表，以使用 `FOR CAPACITY HIGH` 表压缩和 `LOW` 优先级设置。

在 SQL\*Plus 中，以管理员用户身份登录数据库，然后执行以下查询以显示 `oe.product_information` 表当前的优先级和压缩设置：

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

以下 DDL 语句将 `oe.product_information` 更改为使用 `FOR CAPACITY HIGH` 表压缩和 `PRIORITY LOW`：

```
ALTER TABLE oe.product_information 
  INMEMORY 
  MEMCOMPRESS FOR CAPACITY HIGH 
  PRIORITY LOW;
```

### 4.2.3.9 为 IM 列存储禁用表：示例

要为 IM 列存储禁用表，请指定 `NO INMEMORY` 子句。

以用户 `oe` 身份登录数据库，然后执行以下语句，为 IM 列存储禁用 `product_information` 表：

```
ALTER TABLE oe.product_information NO INMEMORY;
```

`V$IM_SEGMENTS` 视图列出已填充到 IM 列存储中的数据库对象。
