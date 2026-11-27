# 10 优化器统计信息概念

Oracle Database **优化器统计信息（optimizer statistics）**描述数据库及其对象的详细信息。

## 优化器统计信息简介

优化器**成本模型（cost model）**依赖于针对查询所涉及对象以及查询运行所在的数据库和主机收集的统计信息。

优化器使用统计信息来估算从表、分区或索引检索的行数（和字节数）。优化器估算访问的成本，确定可能计划的成本，然后选择成本最低的[执行计划](glossary.zh.md)。

优化器统计信息包括以下内容：

-   表统计信息（table statistics）
    
    -   行数
        
    -   块数
        
    -   平均行长度
        
-   列统计信息（column statistics）
    
    -   列中不同值的数量（NDV）
        
    -   列中的空值数量
        
    -   数据分布（直方图（histogram））
        
    -   扩展统计信息（extended statistics）
        
-   索引统计信息（index statistics）
    
    -   叶子块数量
        
    -   层次数量
        
    -   索引聚簇因子（index clustering factor）
        
-   系统统计信息（system statistics）
    
    -   I/O 性能与利用率
        
    -   CPU 性能与利用率
        

如[图 10-1](optimizer-statistics-concepts.zh.md)所示，数据库在数据字典中存储表、列、索引和系统的优化器统计信息。您可以使用数据字典视图访问这些统计信息。

> 注意：
> 
> 优化器统计信息不同于通过 `V$` 视图可见的性能统计信息。

图 10-1 优化器统计信息

![alt=图 10-1 的说明如下](.img/tgsql_tgsql_vm_009.png)  
[图 10-1"优化器统计信息"的说明](img_text/tgsql_vm_009.zh.md)

## 关于优化器统计信息类型

优化器收集不同类型数据库对象以及数据库环境特征的统计信息。

### 表统计信息

表统计信息包含优化器在制定执行计划时使用的元数据。

#### 永久表统计信息

在 Oracle Database 中，表统计信息包括有关行和块的信息。

优化器使用这些统计信息来确定表扫描和表连接的成本。数据库跟踪有关永久表的所有相关统计信息。例如，存储在 `DBA_TAB_STATISTICS` 中的表统计信息跟踪以下内容：

-   行数
    
    在确定基数（cardinality）时，数据库使用存储在 `DBA_TAB_STATISTICS` 中的行数。
    
-   平均行长度
-   数据块数
    
    优化器使用数据块数与 `DB_FILE_MULTIBLOCK_READ_COUNT` 初始化参数来确定基表访问成本。
    
-   空数据块数
    

`DBMS_STATS.GATHER_TABLE_STATS` 在收集永久表的统计信息之前会先提交。

示例 10-1 表统计信息

此示例查询 `sh.customers` 表的表统计信息。

```
SELECT NUM_ROWS, AVG_ROW_LEN, BLOCKS, 
       EMPTY_BLOCKS, LAST_ANALYZED
FROM   DBA_TAB_STATISTICS
WHERE  OWNER='SH'
AND    TABLE_NAME='CUSTOMERS';
```

示例输出如下所示：

```
NUM_ROWS AVG_ROW_LEN     BLOCKS EMPTY_BLOCKS LAST_ANAL
---------- ----------- ---------- ------------ ---------
     55500         189       1517            0 25-MAY-17
```

> 另请参阅：
> 
> -   "[关于优化器初始化参数](influencing-the-optimizer.zh.md)"
>     
> -   "[收集 Schema 和表统计信息](gathering-optimizer-statistics.zh.md)"
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23376) 有关 `DBA_TAB_STATISTICS` 视图和 `DB_FILE_MULTIBLOCK_READ_COUNT` 初始化参数的说明

#### 临时表统计信息

`DBMS_STATS` 可以为永久表和全局临时表收集统计信息，但后者需要额外的注意事项。

##### 临时表的类型

临时表分为全局、私有或游标生存期（cursor-duration）三类。

在所有类型的临时表中，数据仅对插入数据的会话可见。这些表的区别如下：

-   **全局临时表（global temporary table）**是显式创建的持久对象，用于在特定持续时间内存储会话私有的中间数据。
    
    该表之所以是全局的，是因为其定义对所有会话可见。`CREATE GLOBAL TEMPORARY TABLE` 的 `ON COMMIT` 子句指明该表是事务特定（transaction-specific）的（`DELETE ROWS`）还是会话特定（session-specific）的（`PRESERVE ROWS`）。全局临时表的优化器统计信息可以是共享的，也可以是会话特定的。
    
-   **私有临时表（private temporary table）**是显式创建的对象，由仅存在于内存中的私有元数据定义，用于在特定持续时间内存储会话私有的中间数据。
    
    该表之所以是私有的，是因为其定义仅对创建该表的会话可见。`CREATE PRIVATE TEMPORARY TABLE` 的 `ON COMMIT` 子句指明该表是事务特定的（`DROP DEFINITION`）还是会话特定的（`PRESERVE DEFINITION`）。
    
-   **游标生存期临时表（cursor-duration temporary table）**是与游标关联的隐式创建的仅内存对象。
    
    与全局临时表和私有临时表不同，`DBMS_STATS` 无法为游标生存期临时表收集统计信息。
    

这些表的区别在于数据的存储位置、创建和删除方式，以及元数据的持续时间和可见性。请注意，数据库在会话首次向全局临时表插入数据时分配存储空间，而不是在创建表时分配。

表 10-1 临时表的重要特征

| 特征 | 全局临时表 | 私有临时表 | 游标生存期临时表 |
| --- | --- | --- | --- |
| 数据的可见性 | 插入数据的会话 | 插入数据的会话 | 插入数据的会话 |
| 数据的存储 | 持久性存储 | 内存或临时文件，但仅限于会话或事务持续期间 | 仅内存 |
| 元数据的可见性 | 所有会话 | 创建表的会话（在 `USER_PRIVATE_TEMP_TABLES` 视图中，该视图基于 `V$` 视图） | 执行游标的会话 |
| 元数据的持续时间 | 直到显式删除表 | 直到显式删除表，或会话（`PRESERVE DEFINITION`）或事务（`DROP DEFINITION`）结束 | 直到游标从共享池中老化移除 |
| 表的创建 | `CREATE GLOBAL TEMPORARY TABLE`（支持 `AS SELECT`） | `CREATE PRIVATE TEMPORARY TABLE`（支持 `AS SELECT`） | 当优化器认为其有用时隐式创建 |
| 创建对现有事务的影响 | 无隐式提交 | 无隐式提交 | 无隐式提交 |
| 命名规则 | 与永久表相同 | 必须以 `ORA$PTT_` 开头 | 内部生成的唯一名称 |
| 表的删除 | `DROP GLOBAL TEMPORARY TABLE` | `DROP PRIVATE TEMPORARY TABLE`，或在会话（`PRESERVE DEFINITION`）或事务（`DROP DEFINITION`）结束时隐式删除 | 会话结束时隐式删除 |

> 另请参阅：
> 
> -   "[游标生存期临时表](query-transformations.zh.md)"
>     
> -   [Oracle Database Administrator’s Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN-GUID-A48CB362-FC15-4A26-8386-906A55F6788E) 了解如何管理临时表

##### 全局临时表的统计信息

`DBMS_STATS` 为全局临时表收集的统计信息类型与永久表相同。

> 注意：
> 
> 您无法为私有临时表收集统计信息。

下表说明全局临时表在收集和存储优化器统计信息方面的差异，具体取决于这些表的作用域是事务还是会话。

表 10-2 全局临时表的优化器统计信息

| 特征 | 事务特定 | 会话特定 |
| --- | --- | --- |
| `DBMS_STATS` 收集的影响 | 不提交 | 提交 |
| 统计信息的存储 | 仅内存 | 数据字典表 |
| 直方图创建 | 不支持 | 支持 |

以下过程对事务特定的临时表不执行提交，以便这些表中的行不会被删除：

-   `GATHER_TABLE_STATS`
    
-   `DELETE_obj_STATS`，其中 `obj` 为 `TABLE`、`COLUMN` 或 `INDEX`
    
-   `SET_obj_STATS`，其中 `obj` 为 `TABLE`、`COLUMN` 或 `INDEX`
    
-   `GET_obj_STATS`，其中 `obj` 为 `TABLE`、`COLUMN` 或 `INDEX`
    

上述程序单元遵循 `GLOBAL_TEMP_TABLE_STATS` 统计信息首选项。例如，如果表首选项设置为 `SESSION`，则 `SET_TABLE_STATS` 设置会话统计信息，而 `GATHER_TABLE_STATS` 保留事务特定临时表中的所有行。但是，如果表首选项设置为 `SHARED`，则 `SET_TABLE_STATS` 设置共享统计信息，而 `GATHER_TABLE_STATS` 会删除事务特定临时表中的所有行。

> 另请参阅：
> 
> -   "[收集 Schema 和表统计信息](gathering-optimizer-statistics.zh.md)"
>     
> -   [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT88820) 了解全局临时表
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-CA6A56B9-0540-45E9-B1D7-D78769B7714C) 了解 `DBMS_STATS.GATHER_TABLE_STATS` 过程

##### 全局临时表的共享与会话特定统计信息

从 Oracle Database 12c 开始，您可以设置表级首选项 `GLOBAL_TEMP_TABLE_STATS`，使全局临时表上的统计信息成为共享的（`SHARED`）或会话特定的（`SESSION`）。

当 `GLOBAL_TEMP_TABLE_STATS` 为 `SESSION` 时，您可以在一个会话中为全局临时表收集优化器统计信息，然后仅在此会话中使用这些统计信息。同时，用户还可以继续维护共享版本的统计信息。在优化期间，优化器首先检查全局临时表是否具有会话特定统计信息。如果有，则优化器使用这些统计信息。否则，如果存在共享统计信息，优化器将使用共享统计信息。

> 注意：
> 
> 在 Oracle Database 12c 之前的版本中，数据库对全局临时表和非全局临时表的优化器统计信息维护方式没有区别。数据库只维护一个由所有会话共享的统计信息版本，即使不同会话中的数据可能不同。

会话特定优化器统计信息具有以下特征：

-   跟踪统计信息的数据字典视图在当前会话中同时显示共享统计信息和会话特定统计信息。
    
    这些视图是 `DBA_TAB_STATISTICS`、`DBA_IND_STATISTICS`、`DBA_TAB_HISTOGRAMS` 和 `DBA_TAB_COL_STATISTICS`（每个视图都有相应的 `USER_` 和 `ALL_` 版本）。`SCOPE` 列显示统计信息是会话特定的还是共享的。会话特定统计信息必须存储在数据字典中，以便多个进程可以在 Oracle RAC 中访问它们。
    
-   `CREATE ... AS SELECT` 会自动收集优化器统计信息。但是，当 `GLOBAL_TEMP_TABLE_STATS` 设置为 `SHARED` 时，您必须使用 `DBMS_STATS` 手动收集统计信息。
    
-   不支持暂挂统计信息（pending statistics）。
    
-   其他会话不共享使用会话特定统计信息的游标。
    
    与 Oracle Database 12c 之前的版本一样，不同会话可以共享使用共享统计信息的游标。同一会话可以共享使用会话特定统计信息的游标。
    
-   默认情况下，对临时表执行 `GATHER_TABLE_STATS` 会立即使同一会话中先前编译的游标失效。但是，此过程不会使其他会话中编译的游标失效。
    

> 另请参阅：
> 
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-CDAA4742-5398-4A64-B871-E39F38D0021F) 了解 `GLOBAL_TEMP_TABLE_STATS` 首选项
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-03D846F8-5906-42FE-983B-E3434F5545A7) 有关 `DBA_TAB_STATISTICS` 视图的说明

### 列统计信息

列统计信息跟踪有关列值和数据分布的信息。

优化器使用列统计信息来生成准确的基数估计值，并在索引使用、连接顺序、连接方法等方面做出更好的决策。例如，`DBA_TAB_COL_STATISTICS` 中的统计信息跟踪以下内容：

-   不同值的数量
    
-   空值数量
    
-   最大值和最小值
    
-   与直方图相关的信息
    

优化器可以使用[扩展统计信息](glossary.zh.md)，它是一种特殊类型的列统计信息。这些统计信息有助于向优化器告知列之间的逻辑关系。

> 另请参阅：
> 
> -   "[直方图](histograms.zh.md)"
>     
> -   "[关于列组统计信息](managing-extended-statistics.zh.md)"
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23376) 有关 `DBA_TAB_COL_STATISTICS` 视图的说明

### 索引统计信息

**索引统计信息**包括有关索引层次数、索引块数以及索引与数据块之间关系的信息。优化器使用这些统计信息来确定索引扫描的成本。

#### 索引统计信息的类型

`DBA_IND_STATISTICS` 视图跟踪索引统计信息。

统计信息包括以下内容：

-   层次（levels）
    
    `BLEVEL` 列显示从根块（root block）到达叶子块（leaf block）所需的块数。B 树索引（B-tree index）有两种类型的块：用于搜索的分支块（branch block）和存储值的叶子块（leaf block）。有关 B 树索引的概念概述，请参阅 [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT1170)。
    
-   不同键值（distinct keys）
    
    此列跟踪不同索引值的数量。如果定义了唯一约束且未定义 `NOT NULL` 约束，则该值等于非空值的数量。
    
-   每个不同索引键的平均叶子块数
    
-   每个不同索引键指向的平均数据块数
    

> 另请参阅：
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23376) 有关 `DBA_IND_STATISTICS` 视图的说明

示例 10-2 索引统计信息

此示例查询 `sh.customers` 表上 `cust_lname_ix` 和 `customers_pk` 索引的一些索引统计信息（包含示例输出）：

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

#### 索引聚簇因子

对于 B 树索引，**索引聚簇因子**衡量行相对于索引值（如姓氏）的物理分组情况。

索引聚簇因子帮助优化器决定对于某些查询，索引扫描还是全表扫描更高效。较低的聚簇因子表明索引扫描更高效。

接近表中块数的聚簇因子表明行在表块中按索引键进行了物理排序。如果数据库执行[全表扫描](glossary.zh.md)，则数据库倾向于按索引键排序的磁盘存储顺序检索行。接近行数的聚簇因子表明行相对于索引键在数据库块中随机分散。如果数据库执行全表扫描，则数据库不会按此索引键以任何排序顺序检索行。

聚簇因子是特定索引的属性，而不是表的属性。如果表上存在多个索引，则一个索引的聚簇因子可能很小，而另一个索引的聚簇因子可能很大。试图重组表以改善一个索引的聚簇因子，可能会降低另一个索引的聚簇因子。

示例 10-3 索引聚簇因子

此示例说明优化器如何使用索引聚簇因子来确定使用索引是否比全表扫描更有效。

1.  启动 SQL\*Plus，以 `sh` 用户身份连接到数据库，然后查询 `sh.customers` 表中的行数和块数（包含示例输出）：
    
    ```
    SELECT  table_name, num_rows, blocks
    FROM    user_tables
    WHERE   table_name='CUSTOMERS';
     
    TABLE_NAME                       NUM_ROWS     BLOCKS
    ------------------------------ ---------- ----------
    CUSTOMERS                           55500       1486
    ```
    
2.  在 `customers.cust_last_name` 列上创建索引。
    
    例如，执行以下语句：
    
    ```
    CREATE INDEX CUSTOMERS_LAST_NAME_IDX ON customers(cust_last_name);
    ```
    
3.  查询新创建索引的索引聚簇因子。
    
    以下查询表明 `customers_last_name_idx` 索引具有较高的聚簇因子，因为该聚簇因子明显大于表中的块数：
    
    ```
    SELECT index_name, blevel, leaf_blocks, clustering_factor
    FROM   user_indexes
    WHERE  table_name='CUSTOMERS'
    AND    index_name= 'CUSTOMERS_LAST_NAME_IDX';
     
    INDEX_NAME                         BLEVEL LEAF_BLOCKS CLUSTERING_FACTOR
    ------------------------------ ---------- ----------- -----------------
    CUSTOMERS_LAST_NAME_IDX                 1         141              9859
    ```
    
4.  创建 `customers` 表的新副本，行按 `cust_last_name` 排序。
    
    例如，执行以下语句：
    
    ```
    DROP TABLE customers3 PURGE;
    CREATE TABLE customers3 AS 
      SELECT * 
      FROM   customers 
      ORDER BY cust_last_name;
    ```
    
5.  收集 `customers3` 表的统计信息。
    
    例如，按如下方式执行 `GATHER_TABLE_STATS` 过程：
    
    ```
    EXEC DBMS_STATS.GATHER_TABLE_STATS(null,'CUSTOMERS3');
    ```
    
6.  查询 `customers3` 表中的行数和块数。
    
    例如，输入以下查询（包含示例输出）：
    
    ```
    SELECT    TABLE_NAME, NUM_ROWS, BLOCKS
    FROM      USER_TABLES
    WHERE     TABLE_NAME='CUSTOMERS3';
     
    TABLE_NAME                       NUM_ROWS     BLOCKS
    ------------------------------ ---------- ----------
    CUSTOMERS3                          55500       1485
    ```
    
7.  在 `customers3` 的 `cust_last_name` 列上创建索引。
    
    例如，执行以下语句：
    
    ```
    CREATE INDEX CUSTOMERS3_LAST_NAME_IDX ON customers3(cust_last_name);
    ```
    
8.  查询 `customers3_last_name_idx` 索引的索引聚簇因子。
    
    以下查询表明 `customers3_last_name_idx` 索引具有较低的聚簇因子：
    
    ```
    SELECT INDEX_NAME, BLEVEL, LEAF_BLOCKS, CLUSTERING_FACTOR
    FROM   USER_INDEXES
    WHERE  TABLE_NAME = 'CUSTOMERS3'
    AND    INDEX_NAME = 'CUSTOMERS3_LAST_NAME_IDX';
     
    INDEX_NAME                         BLEVEL LEAF_BLOCKS CLUSTERING_FACTOR
    ------------------------------ ---------- ----------- -----------------
    CUSTOMERS3_LAST_NAME_IDX                1         141              1455
    ```
    
    `customers3` 表与原始 `customers` 表具有相同的数据，但 `customers3` 上的索引聚簇因子低得多，因为表中的数据按 `cust_last_name` 排序。现在聚簇因子约为块数的 10 倍，而不是 70 倍。
    
9.  查询 `customers` 表。
    
    例如，执行以下查询（包含示例输出）：
    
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
    
10.  显示该查询的游标。
     
     例如，执行以下查询（包含部分示例输出）：
     
     ```
     SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR());
     
     -------------------------------------------------------------------------------
     | Id | Operation                 | Name      | Rows |Bytes|Cost (%CPU)| Time  |
     -------------------------------------------------------------------------------
     |   0| SELECT STATEMENT          |           |      |     | 405 (100)|        |
     |*  1|  TABLE ACCESS STORAGE FULL| CUSTOMERS |  2335|35025| 405   (1)|00:00:01|
     -------------------------------------------------------------------------------
     ```
     
     上述计划表明，优化器没有使用原始 `customers` 表上的索引。
     
11.  查询 `customers3` 表。
     
     例如，执行以下查询（包含示例输出）：
     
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
     
12.  显示该查询的游标。
     
     例如，执行以下查询（包含部分示例输出）：
     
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
     
     结果集相同，但优化器选择了索引。该计划的成本远低于原始 `customers` 表所用计划的成本。
     
13.  使用强制优化器使用索引的提示（hint）查询 `customers`。
     
     例如，执行以下查询（包含部分示例输出）：
     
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
     
14.  显示该查询的游标。
     
     例如，执行以下查询（包含部分示例输出）：
     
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
     
     上述计划表明，在 `customers` 上使用索引的成本高于全表扫描的成本。因此，使用索引不一定能提高性能。索引聚簇因子是衡量索引扫描是否比全表扫描更有效的指标。
     

#### 索引聚簇因子对成本的影响：示例

此示例说明索引聚簇因子如何影响表访问成本。

请考虑以下场景：

-   一个表包含 9 行数据，存储于 3 个数据块中。
    
-   `col1` 列当前存储值 `A`、`B` 和 `C`。
    
-   该表的 `col1` 列上存在名为 `col1_idx` 的非唯一索引。
    

示例 10-4 并置数据

假设行在数据块中的存储方式如下：

```
Block 1       Block 2        Block 3
-------       -------        -------
A  A  A       B  B  B        C  C  C
```

在此示例中，`col1_idx` 的索引聚簇因子较低。`col1` 具有相同索引列值的行位于表中相同的数据块中。因此，使用索引范围扫描返回所有值为 `A` 的行的成本较低，因为只需读取表中的一个块。

示例 10-5 分散数据

假设相同的行分散在数据块中，如下所示：

```
Block 1       Block 2        Block 3
-------       -------        -------
A  B  C       A  C  B        B  A  C
```

在此示例中，`col1_idx` 的索引聚簇因子较高。数据库必须读取表中的全部三个块，才能检索出 `col1` 中所有值为 `A` 的行。

> 另请参阅：
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23376) 有关 `DBA_INDEXES` 视图的说明
