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

![alt=图 10-1 的说明如下](../.img/tgsql_tgsql_vm_009.png)  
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

### 系统统计信息（System Statistics）

系统统计信息（system statistics）描述硬件特性，如 I/O（输入/输出）和 CPU 的性能及利用率。

系统统计信息使查询优化器（query optimizer）在选择执行计划（execution plan）时能够更准确地估算 I/O 和 CPU 成本。更新系统统计信息时，数据库不会使先前已解析（parse）的 SQL 语句失效。数据库使用新的统计信息解析所有新的 SQL 语句。

> 另请参阅：
> 
> -   "[手动收集系统统计信息](gathering-optimizer-statistics.zh.md)"
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TGDBA-GUID-3FEB7C53-D5B3-4540-BD67-8FCBB2917695)

### 用户自定义优化器统计信息（User-Defined Optimizer Statistics）

可扩展优化器（extensible optimizer）使自定义函数和索引的编写者能够创建统计信息收集、选择率（selectivity）和成本函数。

优化器成本模型经过扩展，可集成用户提供的信息来评估 CPU 和 I/O 成本。统计信息类型（statistics type）充当影响执行计划选择的自定义函数的接口。然而，要使用统计信息类型，优化器需要一种机制将该类型绑定到数据库对象（如列、独立函数、对象类型、索引、索引类型（indextype）或包）。SQL 语句 [`ASSOCIATE STATISTICS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF01106) 允许进行这种绑定。

用户自定义统计信息的函数适用于使用标准 SQL 数据类型和对象类型的列，以及域索引（domain index）。当您将统计信息类型与列或域索引关联时，每当 `DBMS_STATS` 收集统计信息时，数据库都会调用统计信息类型中的统计信息收集方法。

> 另请参阅：
> 
> "[收集模式和表统计信息](gathering-optimizer-statistics.zh.md)"

## 数据库如何收集优化器统计信息

Oracle Database 提供了多种收集统计信息的机制。

### DBMS\_STATS 包

`DBMS_STATS` PL/SQL 包负责收集和管理优化器统计信息。

使用此包，您可以控制收集统计信息的内容和方式，包括并行度（degree of parallelism）、采样方法以及分区表（partitioned table）中统计信息收集的粒度。

> 注意：
> 
> 请勿使用 `ANALYZE` 语句的 `COMPUTE` 和 `ESTIMATE` 子句来收集优化器统计信息。这些子句已被弃用。请改用 `DBMS_STATS`。

使用 `DBMS_STATS` 包收集的统计信息是生成准确执行计划所必需的。例如，由 `DBMS_STATS` 收集的表统计信息包括行数、块数和平均行长。

默认情况下，Oracle Database 使用[自动优化器统计信息收集](glossary.zh.md)。在这种情况下，数据库会自动运行 `DBMS_STATS`，为所有统计信息缺失或过期的模式对象（schema objects）收集优化器统计信息。该过程消除了许多与管理优化器相关的手动任务，并显著降低了因统计信息缺失或过期而生成次优执行计划的风险。您还可以通过手动执行 `DBMS_STATS` 来更新和管理优化器统计信息。

Oracle Database 19c 引入了高频自动优化器统计信息收集。此轻量级任务会定期为过期对象收集统计信息。默认间隔为 15 分钟。与自动统计信息收集作业不同，高频任务不执行诸如清除不存在对象的统计信息或调用优化器统计信息顾问（Optimizer Statistics Advisor）等操作。您可以使用 `DBMS_STATS.SET_GLOBAL_PREFS` 过程为高频任务设置首选项，并使用 `DBA_AUTO_STAT_EXECUTIONS` 查看元数据。

> 另请参阅：
> 
> -   "[配置自动优化器统计信息收集](gathering-optimizer-statistics.zh.md)"
>     
> -   "[手动收集优化器统计信息](gathering-optimizer-statistics.zh.md)"
>     
> -   [Oracle Database Administrator's Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN12331) 以了解有关自动维护任务的更多信息
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS059) 以了解 `DBMS_STATS`

### 补充动态统计信息（Supplemental Dynamic Statistics）

默认情况下，当优化器统计信息缺失、过期或不足时，数据库会在解析期间自动收集动态统计信息（dynamic statistics）。数据库使用递归 SQL（recursive SQL）扫描表块的一小部分随机样本。

> 注意：
> 
> 动态统计信息是对统计信息的补充，而非替代。

动态统计信息补充优化器统计信息，如表和索引的块数、表和连接的基数（cardinality，估算的行数）、连接列统计信息以及 `GROUP BY` 统计信息。这些信息通过更好地估算谓词基数（predicate cardinality）帮助优化器改进执行计划。

在以下情况下，动态统计信息非常有用：

-   由于复杂谓词导致执行计划次优。
    
-   采样时间仅占查询总执行时间的一小部分。
    
-   查询执行多次，因此采样时间被分摊。
    

### 联机统计信息收集（Online Statistics Gathering）

在某些情况下，DDL 和 DML 操作会自动触发联机统计信息收集（online statistics gathering）。

#### 批量加载的联机统计信息收集

在以下类型的批量加载（bulk load）期间，数据库可以自动收集表统计信息：使用直接路径插入（direct path insert）的 `INSERT INTO ... SELECT`，以及 `CREATE TABLE AS SELECT`。

默认情况下，并行插入使用直接路径插入。您可以使用 `/*+APPEND*/` 提示（hint）强制进行直接路径插入。

> 另请参阅：
> 
> [Oracle Database Data Warehousing Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DWHSG8382) 以了解有关批量加载的更多信息

##### 批量加载的联机统计信息收集的目的

数据仓库（data warehouse）应用程序通常会将大量数据加载到数据库中。例如，销售数据仓库可能每天、每周或每月加载数据。

在早于 Oracle Database 12c 的版本中，最佳实践是在批量加载后手动收集统计信息。然而，由于疏忽，或由于等待维护窗口（maintenance window）启动收集，许多应用程序在加载后并未收集统计信息。统计信息缺失是导致次优执行计划的主要原因。

批量加载期间的自动统计信息收集具有以下优点：

-   性能提升
    
    在加载期间收集统计信息可避免为收集表统计信息而额外进行表扫描。
    
-   可管理性提升
    
    批量加载后无需用户干预即可收集统计信息。
    

##### 向分区表插入期间的全局统计信息

向分区表插入行时，数据库会在插入期间收集全局统计信息（global statistics）。

例如，如果 `sales` 是分区表，并且您运行 `INSERT INTO sales SELECT`，则数据库会收集全局统计信息。但是，数据库不会收集分区级统计信息。

假设另一种情况：您使用分区扩展语法（partition-extended syntax）将行插入特定的分区或子分区。数据库会在插入期间收集该分区的统计信息。但是，数据库不会收集全局统计信息。

假设您运行 `INSERT INTO sales PARTITION (sales_q4_2000) SELECT`。数据库会在插入期间收集统计信息。如果为 `sales` 启用了 `INCREMENTAL` 首选项，则数据库还会为 `sales_q4_2000` 收集[概要（synopsis）](glossary.zh.md)。插入后统计信息立即可用。但是，如果您回滚事务，则数据库会自动删除在批量加载期间收集的统计信息。

> 另请参阅：
> 
> -   "[增量统计信息维护注意事项](gathering-optimizer-statistics.zh.md)"
>     
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF01604) 了解 `INSERT` 的语法和语义

##### 批量加载后的直方图创建

收集联机统计信息后，数据库不会自动创建直方图（histogram）。

如果需要直方图，则 Oracle 建议在批量加载后运行带有 `options=>GATHER AUTO` 的 `DBMS_STATS.GATHER_TABLE_STATS`。例如，以下程序为 `myt` 表收集统计信息：

```
EXEC DBMS_STATS.GATHER_TABLE_STATS(user, 'MYT', options=>'GATHER AUTO');
```

前面的 PL/SQL 程序仅收集缺失或过期的统计信息。数据库不会收集在批量加载期间已收集的表和基本列统计信息。

> 注意：
> 
> 您可以在计划批量加载的表上将表首选项 `options` 设置为 `GATHER AUTO`。这样，在运行 `GATHER_TABLE_STATS` 时就无需显式设置 `options` 参数。

> 另请参阅：
> 
> -   "[收集模式和表统计信息](gathering-optimizer-statistics.zh.md)"
>     
> -   [Oracle Database Data Warehousing Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DWHSG-GUID-0C48B004-54C8-48A3-BBF8-6C69BB19F15E) 以了解有关批量加载的更多信息

##### 批量加载的联机统计信息收集限制

在某些情况下，批量加载不会自动收集优化器统计信息。

具体而言，当目标表、分区或子分区满足以下任一条件时，批量加载不会自动收集统计信息：

-   对象包含数据。仅当对象为空时，批量加载才会自动收集联机统计信息。
    
-   对象位于 Oracle 拥有的模式（如 `SYS`）中。
    
-   对象是以下类型的表之一：嵌套表（nested table）、索引组织表（index-organized table，IOT）、外部表（external table）或定义为 `ON COMMIT DELETE ROWS` 的全局临时表（global temporary table）。
    
    > 注意：
    > 
    > 数据库确实会为[混合分区表](glossary.zh.md)的内部分区自动收集联机统计信息。
    
-   对象的 `PUBLISH` 首选项设置为 `FALSE`。
    
-   对象的统计信息被锁定。
    
-   对象是使用多表 `INSERT` 语句加载的。
    

> 另请参阅：
> 
> -   "[收集模式和表统计信息](gathering-optimizer-statistics.zh.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-CDAA4742-5398-4A64-B871-E39F38D0021F) 以了解有关 `DBMS_STATS.SET_TABLE_PREFS` 的更多信息

##### 批量加载的联机统计信息收集的用户界面

默认情况下，数据库在批量加载期间收集统计信息。

您可以使用 `GATHER_OPTIMIZER_STATISTICS` 提示在语句级别启用此功能。您可以使用 `NO_GATHER_OPTIMIZER_STATISTICS` 提示在语句级别禁用此功能。例如，以下语句禁用批量加载的联机统计信息收集：

```
CREATE TABLE employees2 AS
  SELECT /*+NO_GATHER_OPTIMIZER_STATISTICS*/ * FROM employees
```

> 另请参阅：
> 
> [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF56406) 以了解 `GATHER_OPTIMIZER_STATISTICS` 和 `NO_GATHER_OPTIMIZER_STATISTICS` 提示

#### 分区维护操作的联机统计信息收集

Oracle Database 在特定分区维护操作（partition maintenance operations）期间提供类似的联机统计信息支持。

对于 `MOVE`、`COALESCE` 和 `MERGE`，数据库按如下方式维护全局和分区级统计信息：

-   如果分区使用增量或非增量统计信息，则数据库会直接更新全局表统计信息中的 `BLOCKS` 值。请注意，此更新不是统计信息收集操作。
    
-   数据库为生成的分区生成新的统计信息。如果启用了增量统计信息，则数据库会维护分区概要（synopses）。
    

对于 `TRUNCATE` 或 `DROP PARTITION`，数据库会更新全局表统计信息中的 `BLOCKS` 和 `NUM_ROWS` 值。此更新不需要执行统计信息收集操作。无论使用增量还是非增量统计信息，都会进行统计信息更新。

> 注意：
> 
> 对于具有多个目标段的维护操作，数据库不会维护分区级统计信息。

> 另请参阅：
> 
> [Oracle Database VLDB and Partitioning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-A226B597-BCF1-49E2-8284-739A99D3F9ED) 以了解有关分区维护操作的更多信息

#### 实时统计信息（Real-Time Statistics）

Oracle Database 可以在常规 DML（conventional DML）操作期间自动收集实时统计信息（real-time statistics）。

> 另请参阅：
> 
> [Oracle Database Licensing Information User Manual](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DBLIC-GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87) 了解不同版本和服务支持哪些功能的详细信息

##### 实时统计信息的目的

联机统计信息（无论是针对批量加载还是常规 DML）旨在降低优化器被过期统计信息误导的可能性。

Oracle Database 12c 引入了针对 `CREATE TABLE AS SELECT` 语句和直接路径插入的联机统计信息收集。Oracle Database 19c 引入了实时统计信息，将联机支持扩展到常规 DML 语句。由于统计信息可能会在两次 `DBMS_STATS` 作业之间过期，实时统计信息有助于优化器生成更优的执行计划。

批量加载操作会收集所有必要的统计信息，而实时统计信息是对传统统计信息的补充而非替代。因此，您必须继续使用 `DBMS_STATS` 定期收集统计信息，最好使用 AutoTask 作业。

##### 实时统计信息的工作原理

当 DML 操作正在修改某个表时，Oracle Database 会动态计算最关键统计信息的值。

考虑这样一种场景：某个事务正在向 `oe.orders` 表添加数万行数据。实时统计信息会在行插入过程中跟踪不断增长的行数。如果优化器对新查询执行硬解析（hard parse），则优化器可以使用实时统计信息获得更准确的成本估算。

##### 实时统计信息的用户界面

您可以通过 PL/SQL 包、数据字典（data dictionary）视图和提示来管理和访问实时统计信息。

OPTIMIZER\_REAL\_TIME\_STATISTICS 初始化参数

当 `OPTIMIZER_REAL_TIME_STATISTICS` 初始化参数设置为 `TRUE` 时，Oracle Database 会在常规 DML 操作期间自动收集实时统计信息。默认设置为 `FALSE`，表示禁用实时统计信息。

DBMS\_STATS

默认情况下，`DBMS_STATS` 子程序包含实时统计信息。您也可以指定参数以仅包含这些统计信息。

表 10-3 实时统计信息子程序

| 子程序 | 说明 |
| --- | --- |
| `EXPORT_TABLE_STATS` 和 `EXPORT_SCHEMA_STATS` | 这些子程序使您能够导出统计信息。默认情况下，`stat_category` 参数包含实时统计信息。`REALTIME_STATS` 值仅指定实时统计信息。 |
| `IMPORT_TABLE_STATS` 和 `IMPORT_SCHEMA_STATS` | 这些子程序使您能够导入统计信息。默认情况下，`stat_category` 参数包含实时统计信息。`REALTIME_STATS` 值仅指定实时统计信息。 |
| `DELETE_TABLE_STATS` 和 `DELETE_SCHEMA_STATS` | 这些子程序使您能够删除统计信息。默认情况下，`stat_category` 参数包含实时统计信息。`REALTIME_STATS` 值仅指定实时统计信息。 |
| `DIFF_TABLE_STATS_IN_STATTAB` | 此函数比较来自两个来源的表统计信息。统计信息始终包含实时统计信息。 |
| `DIFF_TABLE_STATS_IN_HISTORY` | 此函数比较某个表在两个指定时间点的统计信息。统计信息始终包含实时统计信息。 |

视图

如果实时统计信息可用，则您可以使用下表中的视图访问它们。请注意，不支持分区级统计信息，因此只有表级视图会显示实时统计信息。`DBA_*` 视图具有对应的 `ALL_*` 和 `USER_*` 版本。

表 10-4 实时统计信息视图

| 视图 | 说明 |
| --- | --- |
| `DBA_TAB_COL_STATISTICS` | 此视图显示从 `DBA_TAB_COLUMNS` 提取的列统计信息和直方图信息。实时统计信息通过 `NOTES` 列中的 `STATS_ON_CONVENTIONAL_DML` 和 `SCOPE` 列中的 `SHARED` 表示。 |
| `DBA_TAB_STATISTICS` | 此视图显示当前用户可访问的表的优化器统计信息。实时统计信息通过 `NOTES` 列中的 `STATS_ON_CONVENTIONAL_DML` 和 `SCOPE` 列中的 `SHARED` 表示。 |

提示

`NO_GATHER_OPTIMIZER_STATISTICS` 提示可阻止收集实时统计信息。

> 另请参阅：
> 
> -   "[导入和导出优化器统计信息](transporting-optimizer-statistics.zh.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-B930CE9B-7461-4691-8AA9-7E424C3C2C8C) 以了解 `DBMS_STATS` 子程序
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-40AC6263-089D-4471-B2E2-EBCA15BC4C65) 以了解 `ALL_TAB_COL_STATISTICS` 视图
>     
> -   [Oracle Database Licensing Information User Manual](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DBLIC-GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87) 了解不同版本和服务是否支持实时统计信息功能的详细信息

##### 实时统计信息：示例

在此示例中，常规 `INSERT` 语句触发实时统计信息的收集。

此示例假定已向 `sh` 用户授予 DBA 角色，并且您已以 `sh` 身份登录数据库。请执行以下步骤：

1.  为 `sales` 表收集统计信息：
    
    ```
    BEGIN
     DBMS_STATS.GATHER_TABLE_STATS('SH', 'SALES', METHOD_OPT=>'FOR ALL COLUMNS SIZE 2');
    END;
    /
    ```
    
2.  查询 `sales` 的列级统计信息：
    
    ```
    SET PAGESIZE 5000
    SET LINESIZE 200
    COL COLUMN_NAME FORMAT a13 
    COL LOW_VALUE FORMAT a14
    COL HIGH_VALUE FORMAT a14
    COL NOTES FORMAT a5
    COL PARTITION_NAME FORMAT a13
    
    SELECT COLUMN_NAME, LOW_VALUE, HIGH_VALUE, SAMPLE_SIZE, NOTES
    FROM   USER_TAB_COL_STATISTICS
    WHERE  TABLE_NAME = 'SALES'
    ORDER BY 1, 5;
    ```
    
    `Notes` 字段为空，表示尚未收集实时统计信息：
    
    ```
    COLUMN_NAME   LOW_VALUE      HIGH_VALUE     SAMPLE_SIZE NOTES
    ------------- -------------- -------------- ----------- -----
    AMOUNT_SOLD   C10729         C2125349              5594
    CHANNEL_ID    C103           C10A                918843
    CUST_ID       C103           C30B0B                5595
    PROD_ID       C10E           C20231                5593
    PROMO_ID      C122           C20A64              918843
    QUANTITY_SOLD C102           C102                  5593
    TIME_ID       77C60101010101 78650C1F010101        5593
    
    7 rows selected.
    ```
    
3.  查询 `sales` 的表级统计信息：
    
    ```
    SELECT NVL(PARTITION_NAME, 'GLOBAL') PARTITION_NAME, NUM_ROWS, BLOCKS, NOTES 
    FROM   USER_TAB_STATISTICS
    WHERE  TABLE_NAME = 'SALES'
    ORDER BY 1, 4;
    ```
    
    `Notes` 字段为空，表示尚未收集实时统计信息：
    
    ```
    PARTITION_NAM   NUM_ROWS     BLOCKS NOTES
    ------------- ---------- ---------- -----
    GLOBAL            918843       3315
    SALES_1995             0          0
    SALES_1996             0          0
    SALES_H1_1997          0          0
    SALES_H2_1997          0          0
    SALES_Q1_1998      43687        162
    SALES_Q1_1999      64186        227
    SALES_Q1_2000      62197        222
    SALES_Q1_2001      60608        222
    SALES_Q1_2002          0          0
    SALES_Q1_2003          0          0
    SALES_Q2_1998      35758        132
    SALES_Q2_1999      54233        187
    SALES_Q2_2000      55515        197
    SALES_Q2_2001      63292        227
    SALES_Q2_2002          0          0
    SALES_Q2_2003          0          0
    SALES_Q3_1998      50515        182
    SALES_Q3_1999      67138        232
    SALES_Q3_2000      58950        212
    SALES_Q3_2001      65769        242
    SALES_Q3_2002          0          0
    SALES_Q3_2003          0          0
    SALES_Q4_1998      48874        192
    SALES_Q4_1999      62388        217
    SALES_Q4_2000      55984        202
    SALES_Q4_2001      69749        260
    SALES_Q4_2002          0          0
    SALES_Q4_2003          0          0
    
    29 rows selected.
    ```
    
4.  使用常规 `INSERT` 语句将 918,843 行加载到 `sales` 中：
    
    ```
    INSERT INTO sales(prod_id, cust_id, time_id, channel_id, promo_id, 
                      quantity_sold, amount_sold)
      SELECT prod_id, cust_id, time_id, channel_id, promo_id, 
             quantity_sold * 2, amount_sold * 2 
      FROM   sales;
    COMMIT;
    ```
    
5.  从游标获取执行计划：
    
    ```
    SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR(format=>'TYPICAL'));
    ```
    
    该计划在第 1 步显示 `LOAD TABLE CONVENTIONAL`，在第 2 步显示 `OPTIMIZER STATISTICS GATHERING`，这意味着数据库在常规插入期间收集了实时统计信息：
    
    ```
    ---------------------------------------------------------------------------------------
    |Id| Operation                        | Name|Rows|Bytes|Cost (%CPU)|Time| Pstart|Pstop|
    ---------------------------------------------------------------------------------------
    | 0| INSERT STATEMENT                 |     |    |     |910 (100)|        |     |     |
    | 1|  LOAD TABLE CONVENTIONAL         |SALES|    |     |         |        |     |     |
    | 2|   OPTIMIZER STATISTICS GATHERING |     |918K|  25M|910   (2)|00:00:01|     |     |
    | 3|    PARTITION RANGE ALL           |     |918K|  25M|910   (2)|00:00:01|   1 |  28 |
    | 4|     TABLE ACCESS FULL            |SALES|918K|  25M|910   (2)|00:00:01|   1 |  28 |
    ---------------------------------------------------------------------------------------
    ```
    
6.  查询 `sales` 的列级统计信息。
    
    ```
    SET PAGESIZE 5000
    SET LINESIZE 200
    COL COLUMN_NAME FORMAT a13 
    COL LOW_VALUE FORMAT a14
    COL HIGH_VALUE FORMAT a14
    COL NOTES FORMAT a25
    COL PARTITION_NAME FORMAT a13
    
    SELECT COLUMN_NAME, LOW_VALUE, HIGH_VALUE, SAMPLE_SIZE, NOTES
    FROM   USER_TAB_COL_STATISTICS
    WHERE  TABLE_NAME = 'SALES'
    ORDER BY 1, 5;
    ```
    
    现在 `Notes` 字段显示 `STATS_ON_CONVENTIONAL_DML`，表示数据库在插入期间收集了实时统计信息：
    
    ```
    COLUMN_NAME   LOW_VALUE      HIGH_VALUE     SAMPLE_SIZE NOTES
    ------------- -------------- -------------- ----------- -------------------------
    AMOUNT_SOLD   C10729         C224422D              9073 STATS_ON_CONVENTIONAL_DML
    AMOUNT_SOLD   C10729         C2125349              5702
    CHANNEL_ID    C103           C10A                  9073 STATS_ON_CONVENTIONAL_DML
    CHANNEL_ID    C103           C10A                918843
    CUST_ID       C103           C30B0B                9073 STATS_ON_CONVENTIONAL_DML
    CUST_ID       C103           C30B0B                5702
    PROD_ID       C10E           C20231                9073 STATS_ON_CONVENTIONAL_DML
    PROD_ID       C10E           C20231                5701
    PROMO_ID      C122           C20A64                9073 STATS_ON_CONVENTIONAL_DML
    PROMO_ID      C122           C20A64              918843
    QUANTITY_SOLD C102           C103                  9073 STATS_ON_CONVENTIONAL_DML
    QUANTITY_SOLD C102           C102                  5701
    TIME_ID       77C60101010101 78650C1F010101        9073 STATS_ON_CONVENTIONAL_DML
    TIME_ID       77C60101010101 78650C1F010101        5701
    ```
    
    样本大小为 9073，约占所插入 918,843 行的 1%。在 `QUANTITY_SOLD` 和 `AMOUNT_SOLD` 中，高值和低值结合了手动收集的统计信息和实时统计信息。
    
7.  强制数据库将优化器统计信息写入数据字典。
    
    ```
    EXEC DBMS_STATS.FLUSH_DATABASE_MONITORING_INFO;
    ```
    
8.  查询 `sales` 的表级统计信息。
    
    ```
    SELECT NVL(PARTITION_NAME, 'GLOBAL') PARTITION_NAME, NUM_ROWS, BLOCKS, NOTES 
    FROM   USER_TAB_STATISTICS
    WHERE  TABLE_NAME = 'SALES'
    ORDER BY 1, 4;
    ```
    
    `Notes` 字段显示已在全局级别收集实时统计信息，行数显示为 1,837,686：
    
    ```
    PARTITION_NAM   NUM_ROWS     BLOCKS NOTES
    ------------- ---------- ---------- -------------------------
    GLOBAL           1837686       3315 STATS_ON_CONVENTIONAL_DML
    GLOBAL            918843       3315
    SALES_1995             0          0
    SALES_1996             0          0
    SALES_H1_1997          0          0
    SALES_H2_1997          0          0
    SALES_Q1_1998      43687        162
    SALES_Q1_1999      64186        227
    SALES_Q1_2000      62197        222
    SALES_Q1_2001      60608        222
    SALES_Q1_2002          0          0
    SALES_Q1_2003          0          0
    SALES_Q2_1998      35758        132
    SALES_Q2_1999      54233        187
    SALES_Q2_2000      55515        197
    SALES_Q2_2001      63292        227
    SALES_Q2_2002          0          0
    SALES_Q2_2003          0          0
    SALES_Q3_1998      50515        182
    SALES_Q3_1999      67138        232
    SALES_Q3_2000      58950        212
    SALES_Q3_2001      65769        242
    SALES_Q3_2002          0          0
    SALES_Q3_2003          0          0
    SALES_Q4_1998      48874        192
    SALES_Q4_1999      62388        217
    SALES_Q4_2000      55984        202
    SALES_Q4_2001      69749        260
    SALES_Q4_2002          0          0
    SALES_Q4_2003          0          0
    ```
    
9.  查询 `quantity_sold` 列：
    
    ```
    SELECT COUNT(*) FROM sales WHERE quantity_sold > 50;
    ```
    
10.  从游标获取执行计划：
     
     ```
     SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR(format=>'TYPICAL'));
     ```
     
     `Note` 字段显示该查询使用了实时统计信息。
     
     ```
     Plan hash value: 3519235612
     
     ------------------------------------------------------------------------
     |Id| Operation           |Name|Rows|Bytes|Cost (%CPU)|Time|Pstart|Pstop|
     ------------------------------------------------------------------------
     | 0| SELECT STATEMENT     |       |    |   |921 (100)|        |   |    |
     | 1|  SORT AGGREGATE      |       |   1|  3|         |        |   |    |
     | 2|   PARTITION RANGE ALL|       |   1|  3|921   (3)|00:00:01| 1 | 28 |
     |*3|    TABLE ACCESS FULL | SALES |   1|  3|921   (3)|00:00:01| 1 | 28 |
     ------------------------------------------------------------------------
     
     Predicate Information (identified by operation id):
     ---------------------------------------------------
     
        3 - filter("QUANTITY_SOLD">50)
     
     Note
     -----
        - dynamic statistics used: stats for conventional DML
     ```
     

> 另请参阅：
> 
> Oracle Database Reference，了解 [`USER_TAB_COL_STATISTICS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-4FF4364B-29D0-4365-AA0F-ABD17CE298EC) 和 [`USER_TAB_STATISTICS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-736A4F76-14F0-4CDD-93A0-33B59B103A0B)。

## 数据库何时收集优化器统计信息

数据库会在不同时间、从不同来源收集优化器统计信息。

### 优化器统计信息的来源

优化器使用多个不同的来源获取优化器统计信息。

这些来源如下：

-   `DBMS_STATS` 执行（自动或手动）
    
    该 PL/SQL 包是收集优化器统计信息的主要手段。
    
-   SQL 编译
    
    在 [SQL 编译](glossary.zh.md)期间，数据库可以扩充之前由 `DBMS_STATS` 收集的统计信息。在此阶段，数据库会运行额外的查询，以获取关于表中多少行满足 SQL 语句中 `WHERE` 子句谓词的更准确信息。
    
-   SQL 执行
    
    在执行期间，数据库可以进一步扩充之前收集的统计信息。在此阶段，Oracle Database 会收集 SQL 语句执行过程中每个行源（row source）产生的行数。执行结束时，优化器会判断估计的行数是否不准确到足以在下一次语句执行时触发重新解析（reparse）。如果游标被标记为需要重新解析，则优化器会使用上一次执行的实际行数而不是估计值。
    
-   SQL 配置文件（SQL profile）
    
    SQL 配置文件是查询的一组辅助统计信息集合。配置文件会将这些补充统计信息存储在数据字典中。优化器在优化过程中使用 SQL 配置文件来确定最优计划。
    

数据库将优化器统计信息存储在数据字典中，并根据需要更新或替换它们。您可以在数据字典视图中查询统计信息。

> 另请参阅：
> 
> -   "[数据库何时对数据采样](optimizer-statistics-concepts.zh.md)"
>     
> -   "[关于 SQL 配置文件](managing-sql-profiles.zh.md)"
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-CA6A56B9-0540-45E9-B1D7-D78769B7714C) 以了解 `DBMS_STATS.GATHER_TABLE_STATS` 过程

### SQL 计划指令（SQL plan directives）

**SQL 计划指令**是优化器可以用来生成更优执行计划的附加信息和指令。

该指令是优化器的“自我提示”，表明它正在错误估计（misestimate）某类谓词的基数（cardinality），同时也是对 `DBMS_STATS` 的提醒，要求其收集将来纠正这些错误估计所需的统计信息。例如，当连接两个在其连接列上存在数据偏斜（data skew）的表时，SQL 计划指令可以指示优化器使用动态统计信息（dynamic statistics）以获得更准确的连接基数估计。

#### 数据库何时创建 SQL 计划指令

数据库会根据在自动重新优化（automatic reoptimization）期间学到的信息自动创建 SQL 计划指令。如果在 SQL 执行期间发生基数错误估计，则数据库会创建 SQL 计划指令。

对于每条新指令，`DBA_SQL_PLAN_DIRECTIVES.STATE` 列显示的值均为 `USABLE`。该值表示数据库可以使用该指令来纠正错误估计。

优化器针对查询表达式定义 SQL 计划指令，例如，两个列上的过滤谓词被一起使用的情况。指令不与特定的 SQL 语句或 SQL ID 绑定。因此，优化器可以将指令用于不完全相同的语句。例如，指令可以帮助优化器处理使用类似模式的查询，例如除选择列表项（select list item）之外完全相同的查询。

执行计划的“备注”（Notes）部分会指明一条语句使用了多少条 SQL 计划指令。通过查询 `DBA_SQL_PLAN_DIRECTIVES` 和 `DBA_SQL_PLAN_DIR_OBJECTS` 视图可以获取有关这些指令的更多信息。

> 另请参阅：
> 
> [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-70035A22-E031-4975-A51C-871AE1F2F260) 以了解有关 `DBA_SQL_PLAN_DIRECTIVES` 的更多信息

#### 数据库如何使用 SQL 计划指令

在编译 SQL 语句时，如果优化器看到指令，则它会通过收集附加信息来遵循该指令。

优化器通过以下方式使用指令：

-   动态统计信息
    
    每当优化器没有与指令对应的足够统计信息时，它就会使用动态统计信息。例如，谓词中包含特定列对的查询，其基数估计可能严重错误。SQL 计划指令表明，每当包含这些列的查询被解析时，优化器都需要使用动态采样（dynamic sampling）来避免严重的基数错误估计。
    
    动态统计信息会带来一定的性能开销。每当优化器对适用动态统计信息指令的查询进行硬解析（hard parse）时，数据库都必须执行额外的采样。
    
    从 Oracle Database 12c 第 2 版（12.2）开始，数据库会将[自适应动态采样](glossary.zh.md)产生的统计信息写入 SQL 计划指令存储区，使其可供其他查询使用。
    
-   列组（column group）
    
    优化器会检查与指令对应的查询。如果缺少列组，并且受影响表的 `DBMS_STATS` 首选项 `AUTO_STAT_EXTENSIONS` 设置为 `ON`（默认值为 `OFF`），则优化器会在下次 `DBMS_STATS` 收集该表的统计信息时自动创建此列组。否则，优化器不会自动创建列组。
    
    如果列组已存在，则在下次执行此语句时，优化器会在可能的情况下（相等谓词、`GROUP BY` 等）使用[列组统计信息](glossary.zh.md)来代替 SQL 计划指令。在后续执行中，优化器可能会创建其他 SQL 计划指令来解决计划中的其他问题，例如连接或 `GROUP BY` 基数错误估计。
    
    > 注意：
    > 
    > 目前，优化器仅监视列组。优化器不会在表达式上创建扩展。
    

当引发指令的问题得到解决时（或者因为存在更好的指令，或者因为存在直方图（histogram）或扩展），`DBA_SQL_PLAN_DIRECTIVES.STATE` 值会从 `USABLE` 变为 `SUPERSEDED`。有关指令状态的更多信息显示在 `DBA_SQL_PLAN_DIRECTIVES.NOTES` 列中。

> 另请参阅：
> 
> -   "[管理扩展统计信息](managing-extended-statistics.zh.md)"
>     
> -   "[关于列组统计信息](managing-extended-statistics.zh.md)"
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-F993ADFE-85A9-4939-84D1-CC7A6E5C56D2) 以了解有关 `DBMS_STATS.SET_TABLE_STATS` 的 `AUTO_STAT_EXTENSIONS` 首选项的更多信息

#### SQL 计划指令维护

数据库会自动创建 SQL 计划指令。您无法手动创建它们。

数据库最初在共享池（shared pool）中创建指令。数据库会定期将指令写入 `SYSAUX` 表空间。数据库会自动清除在指定周数（`SPD_RETENTION_WEEKS`）内未被使用的任何 SQL 计划指令，该周数默认为 53。

您可以使用 `DBMS_SPD` 包来管理指令。例如，您可以：

-   启用和禁用 SQL 计划指令（`ALTER_SQL_PLAN_DIRECTIVE`）
    
-   更改 SQL 计划指令的保留期（`SET_PREFS`）
    
-   将指令导出到暂存表（`PACK_STGTAB_DIRECTIVE`）
    
-   删除指令（`DROP_SQL_PLAN_DIRECTIVE`）
    
-   强制数据库将指令写入磁盘（`FLUSH_SQL_PLAN_DIRECTIVE`）
    

> 另请参阅：
> 
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS73856) 以了解 `DBMS_SPD` 包

#### 优化器如何使用 SQL 计划指令：示例

本示例说明数据库如何为 SQL 语句自动创建和使用 SQL 计划指令。

前提条件

您计划对 `sh` 模式运行查询，并且您拥有此模式以及数据字典和 `V$` 视图的相应权限。

要查看数据库如何使用 SQL 计划指令，请执行以下操作：

1.  查询 `sh.customers` 表。
    
    ```
    SELECT /*+gather_plan_statistics*/ * 
    FROM   customers 
    WHERE  cust_state_province='CA' 
    AND    country_id='US';
    ```
    
    `gather_plan_statistics` 提示（hint）会显示计划中每个操作实际返回的行数。因此，您可以将优化器的估计值与实际返回的行数进行比较。
    
2.  查询前述查询的计划。
    
    以下示例显示了执行计划（包含示例输出）：
    
    ```
    SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR(FORMAT=>'ALLSTATS LAST'));
     
    PLAN_TABLE_OUTPUT
    -------------------------------------
    SQL_ID  b74nw722wjvy3, child number 0
    -------------------------------------
    select /*+gather_plan_statistics*/ * from customers where
    CUST_STATE_PROVINCE='CA' and country_id='US'
     
    Plan hash value: 1683234692
    ---------------------------------------------------------------------------------------
    | Id| Operation         | Name     |Starts|E-Rows|A-Rows| Time       | Buffers| Reads |
    ---------------------------------------------------------------------------------------
    | 0 | SELECT STATEMENT  |           |  1 |     |     29 |00:00:00.01 |     17 |    14 |
    |*1 |  TABLE ACCESS FULL| CUSTOMERS |  1 |   8 |     29 |00:00:00.01 |     17 |    14 |
    ---------------------------------------------------------------------------------------
     
    Predicate Information (identified by operation id):
    ---------------------------------------------------
     
       1 - filter(("CUST_STATE_PROVINCE"='CA' AND "COUNTRY_ID"='US'))
    ```
    
    计划中每个操作实际返回的行数（`A-Rows`）与估计值（`E-Rows`）相差很大。此语句是[自动重新优化](glossary.zh.md)的候选对象。
    
3.  检查 `customers` 查询是否可以被重新优化。
    
    以下语句查询 `V$SQL.IS_REOPTIMIZABLE` 值（包含示例输出）：
    
    ```
    SELECT SQL_ID, CHILD_NUMBER, SQL_TEXT, IS_REOPTIMIZABLE
    FROM   V$SQL
    WHERE  SQL_TEXT LIKE 'SELECT /*+gather_plan_statistics*/%';
     
    SQL_ID        CHILD_NUMBER SQL_TEXT    I
    ------------- ------------ ----------- -
    b74nw722wjvy3            0 select /*+g Y
                               ather_plan_
                               statistics*
                               / * from cu
                               stomers whe
                               re CUST_STA
                               TE_PROVINCE
                               ='CA' and c
                               ountry_id='
                               US'
    ```
    
    `IS_REOPTIMIZABLE` 列被标记为 `Y`，因此数据库将在下次执行时对 `customers` 查询执行硬解析。优化器使用此次初始执行的执行统计信息来确定计划。数据库会将从重新优化中学到的信息以 SQL 计划指令的形式持久化。
    
4.  显示 `sh` 模式的指令。
    
    以下示例使用 `DBMS_SPD` 将 SQL 计划指令写入磁盘，然后仅显示 `sh` 模式的指令：
    
    ```
    EXEC DBMS_SPD.FLUSH_SQL_PLAN_DIRECTIVE;
     
    SELECT TO_CHAR(d.DIRECTIVE_ID) dir_id, o.OWNER AS "OWN", o.OBJECT_NAME AS "OBJECT", 
           o.SUBOBJECT_NAME col_name, o.OBJECT_TYPE, d.TYPE, d.STATE, d.REASON
    FROM   DBA_SQL_PLAN_DIRECTIVES d, DBA_SQL_PLAN_DIR_OBJECTS o
    WHERE  d.DIRECTIVE_ID=o.DIRECTIVE_ID
    AND    o.OWNER IN ('SH')
    ORDER BY 1,2,3,4,5;
    
    DIR_ID              OW OBJECT    COL_NAME   OBJECT TYPE          STATE  REASON
    ------------------- -- --------- ---------- ------ ------------- ------ ------------
    1484026771529551585 SH CUSTOMERS COUNTRY_ID COLUMN DYNAMIC_SAMPL USABLE SINGLE TABLE
                                                                            CARDINALITY
                                                                            MISESTIMATE
    1484026771529551585 SH CUSTOMERS CUST_STATE COLUMN DYNAMIC_SAMPL USABLE SINGLE TABLE
                                    _PROVINCE                              CARDINALITY
                                                                            MISESTIMATE       
    1484026771529551585 SH CUSTOMERS            TABLE  DYNAMIC_SAMPL USABLE SINGLE TABLE
                                                                            CARDINALITY
                                                                            MISESTIMATE
    ```
    
    最初，数据库将 SQL 计划指令存储在内存中，然后每 15 分钟将其写入磁盘。因此，前面的示例调用了 `DBMS_SPD.FLUSH_SQL_PLAN_DIRECTIVE` 来强制数据库将指令写入 `SYSAUX` 表空间。
    
    使用视图 `DBA_SQL_PLAN_DIRECTIVES` 和 `DBA_SQL_PLAN_DIR_OBJECTS` 监视指令。视图中会出现三个条目，一个针对 `customers` 表本身，另外两个分别针对两个相关列。由于 `customers` 查询的 `IS_REOPTIMIZABLE` 值为 `Y`，如果您重新执行该语句，则数据库将再次对其进行硬解析，然后根据上一次的执行统计信息生成计划。
    
5.  再次查询 `customers` 表。
    
    例如，输入以下语句：
    
    ```
    SELECT /*+gather_plan_statistics*/ * 
    FROM   customers 
    WHERE  cust_state_province='CA' 
    AND    country_id='US';
    ```
    
6.  查询游标中的计划。
    
    以下示例显示了执行计划（包含示例输出）：
    
    ```
    SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR(FORMAT=>'ALLSTATS LAST'));
    
    PLAN_TABLE_OUTPUT
    -------------------------------------
    SQL_ID  b74nw722wjvy3, child number 1
    -------------------------------------
    select /*+gather_plan_statistics*/ * from customers where
    CUST_STATE_PROVINCE='CA' and country_id='US'
     
    Plan hash value: 1683234692
    ------------------------------------------------------------------------
    |Id| Operation         |Name    |Start|E-Rows|A-Rows|  A-Time  |Buffers|
    ------------------------------------------------------------------------
    | 0| SELECT STATEMENT  |         |  1|      |    29|00:00:00.01|     17|
    |*1|  TABLE ACCESS FULL|CUSTOMERS|  1|    29|    29|00:00:00.01|     17|
    ------------------------------------------------------------------------
    
    Predicate Information (identified by operation id):
    ---------------------------------------------------
     
       1 - filter(("CUST_STATE_PROVINCE"='CA' AND "COUNTRY_ID"='US'))
     
    Note
    -----
       - cardinality feedback used for this statement
    ```
    
    `Note`（备注）部分表明数据库对此语句使用了重新优化。估计行数（`E-Rows`）现在是正确的。SQL 计划指令尚未被使用。
    
7.  查询 `customers` 查询的游标。
    
    例如，运行以下查询（包含示例输出）：
    
    ```
    SELECT SQL_ID, CHILD_NUMBER, SQL_TEXT, IS_REOPTIMIZABLE
    FROM   V$SQL
    WHERE  SQL_TEXT LIKE 'SELECT /*+gather_plan_statistics*/%';
     
    SQL_ID        CHILD_NUMBER SQL_TEXT    I
    ------------- ------------ ----------- -
    b74nw722wjvy3            0 select /*+g Y
                               ather_plan_
                               statistics*
                               / * from cu
                               stomers whe
                               re CUST_STA
                               TE_PROVINCE
                               ='CA' and c
                               ountry_id='
                               US'
     
    b74nw722wjvy3            1 select /*+g N
                               ather_plan_
                               statistics*
                               / * from cu
                               stomers whe
                               re CUST_STA
                               TE_PROVINCE
                               ='CA' and c
                               ountry_id='
                               US'
    ```
    
    `customers` 查询现在有了新的计划，也有了新的子游标（child cursor）。
    
8.  确认 SQL 计划指令存在且可用于其他语句。
    
    例如，运行以下查询，该查询与原始 `customers` 查询类似但不完全相同（州为 `MA` 而不是 `CA`）：
    
    ```
    SELECT /*+gather_plan_statistics*/ CUST_EMAIL
    FROM   CUSTOMERS
    WHERE  CUST_STATE_PROVINCE='MA'
    AND    COUNTRY_ID='US';
    ```
    
9.  查询游标中的计划。
    
    以下语句查询游标（包含示例输出）：
    
    ```
    SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR(FORMAT=>'ALLSTATS LAST'));
    
    PLAN_TABLE_OUTPUT
    -------------------------------------
    SQL_ID  3tk6hj3nkcs2u, child number 0
    -------------------------------------
    Select /*+gather_plan_statistics*/ cust_email From   customers Where
    cust_state_province='MA' And    country_id='US'
     
    Plan hash value: 1683234692
    
    ----------------------------------------------------------------------
    |Id | Operation         | Name   |Starts|E-Rows|A-Rows|A-Time|Buffers|
    ----------------------------------------------------------------------
    | 0 | SELECT STATEMENT  |           |  1 |   |  2 |00:00:00.01|   16 |
    |*1 |  TABLE ACCESS FULL| CUSTOMERS |  1 | 2 |  2 |00:00:00.01|   16 |
    ----------------------------------------------------------------------
     
    Predicate Information (identified by operation id):
    ---------------------------------------------------
     
       1 - filter(("CUST_STATE_PROVINCE"='MA' AND "COUNTRY_ID"='US'))
     
    Note
    -----
       - dynamic sampling used for this statement (level=2)
       - 1 Sql Plan Directive used for this statement
    ```
    
    计划的 `Note` 部分显示，优化器对此语句使用了 SQL 指令，并且还使用了动态统计信息。
    

> 另请参阅：
> 
> -   "[自动重新优化](query-optimizer-concepts.zh.md)"
>     
> -   "[管理 SQL 计划指令](options-for-optimizer-statistics-gathering.zh.md)"
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23823) 以了解 `DBA_SQL_PLAN_DIRECTIVES`、`V$SQL` 和其他数据库视图
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS73856) 以了解 `DBMS_SPD`

#### 优化器如何使用扩展和 SQL 计划指令：示例

本示例说明数据库如何使用 SQL 计划指令，直到优化器确认扩展存在且统计信息适用为止。

此时，指令的状态将变为 `SUPERSEDED`。后续编译将使用统计信息而不是指令。

前提条件

本示例假定您已经按照“[优化器如何使用 SQL 计划指令：示例](optimizer-statistics-concepts.zh.md)”中的步骤进行了操作。

要查看优化器如何使用扩展和 SQL 计划指令，请执行以下操作：

1.  收集 `sh.customers` 表的统计信息。
    
    例如，执行以下 PL/SQL 程序：
    
    ```
    BEGIN
      DBMS_STATS.GATHER_TABLE_STATS('SH','CUSTOMERS');
    END;
    /
    ```
    
2.  检查 `customers` 表上是否存在扩展。
    
    例如，执行以下查询（包含示例输出）：
    
    ```
    SELECT TABLE_NAME, EXTENSION_NAME, EXTENSION 
    FROM   DBA_STAT_EXTENSIONS
    WHERE  OWNER='SH' 
    AND    TABLE_NAME='CUSTOMERS';
     
    TABLE_NAM EXTENSION_NAME                 EXTENSION
    --------- ------------------------------ -----------------------
    CUSTOMERS SYS_STU#S#WF25Z#QAHIHE#MOFFMM_ ("CUST_STATE_PROVINCE",
                                             "COUNTRY_ID")
    ```
    
    上述输出表明，`cust_state_province` 和 `country_id` 列上存在列组扩展。
    
3.  查询 SQL 计划指令的状态。
    
    [示例 10-6](optimizer-statistics-concepts.zh.md) 查询数据字典以获取有关指令的信息。
    
    尽管列组统计信息已经存在，但由于数据库尚未重新编译该语句，指令的状态仍为 `USABLE`。在下一次编译期间，优化器会验证统计信息是否适用。如果适用，则指令的状态将变为 `SUPERSEDED`。后续编译将使用统计信息而不是指令。
    
4.  查询 `sh.customers` 表。
    
    ```
    SELECT /*+gather_plan_statistics*/ * 
    FROM   customers 
    WHERE  cust_state_province='CA' 
    AND    country_id='US';
    ```
    
5.  查询游标中的计划。
    
    [示例 10-7](optimizer-statistics-concepts.zh.md) 显示了执行计划（包含示例输出）。
    
    `Note` 部分显示，优化器使用了指令而不是扩展统计信息。在编译期间，数据库验证了扩展统计信息。
    
6.  查询 SQL 计划指令的状态。
    
    [示例 10-8](optimizer-statistics-concepts.zh.md) 查询数据字典以获取有关指令的信息。
    
    指令的状态已变为 `SUPERSEDED`，这表明相应的列或组已具有扩展或直方图，或者存在可用于该指令的其他 SQL 计划指令。
    
7.  使用略微不同的语句形式再次查询 `sh.customers` 表。
    
    例如，运行以下查询：
    
    ```
    SELECT /*+gather_plan_statistics*/ /* force reparse */ * 
    FROM   customers 
    WHERE  cust_state_province='CA' 
    AND    country_id='US';
    ```
    
    如果游标位于共享 SQL 区域（shared SQL area）中，则数据库通常会共享该游标。为了强制重新解析，此步骤通过添加注释来略微更改 SQL 文本。
    
8.  查询游标中的计划。
    
    [示例 10-9](optimizer-statistics-concepts.zh.md) 显示了执行计划（包含示例输出）。
    
    没有 `Note` 部分表明优化器使用了扩展统计信息而不是 SQL 计划指令。如果该指令在 53 周内未被使用，则数据库会自动清除它。
    

> 另请参阅：
> 
> -   "[管理 SQL 计划指令](options-for-optimizer-statistics-gathering.zh.md)"
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23823) 以了解 `DBA_SQL_PLAN_DIRECTIVES`、`V$SQL` 和其他数据库视图
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS73856) 以了解 `DBMS_SPD`

示例 10-6 显示 sh 模式的指令

```
EXEC DBMS_SPD.FLUSH_SQL_PLAN_DIRECTIVE;
 
SELECT TO_CHAR(d.DIRECTIVE_ID) dir_id, o.OWNER, o.OBJECT_NAME, 
       o.SUBOBJECT_NAME col_name, o.OBJECT_TYPE, d.TYPE, d.STATE, d.REASON
FROM   DBA_SQL_PLAN_DIRECTIVES d, DBA_SQL_PLAN_DIR_OBJECTS o
WHERE  d.DIRECTIVE_ID=o.DIRECTIVE_ID
AND    o.OWNER IN ('SH')
ORDER BY 1,2,3,4,5;
 
DIR_ID              OWN OBJECT_NA COL_NAME   OBJECT  TYPE             STATE  REASON
------------------- --- --------- ---------- ------- ---------------- ------ ------------
1484026771529551585  SH CUSTOMERS COUNTRY_ID  COLUMN DYNAMIC_SAMPLING USABLE SINGLE TABLE 
                                                                             CARDINALITY 
                                                                             MISESTIMATE
1484026771529551585  SH CUSTOMERS CUST_STATE_ COLUMN DYNAMIC_SAMPLING USABLE SINGLE TABLE 
                                  PROVINCE                                   CARDINALITY
                                                                             MISESTIMATE
1484026771529551585  SH CUSTOMERS              TABLE DYNAMIC_SAMPLING USABLE SINGLE TABLE 
                                                                             CARDINALITY
                                                                             MISESTIMATE
```

示例 10-7 执行计划

```
SQL> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR(FORMAT=>'ALLSTATS LAST'));
 
PLAN_TABLE_OUTPUT
-------------------------------------
SQL_ID  b74nw722wjvy3, child number 0
-------------------------------------
select /*+gather_plan_statistics*/ * from customers where
CUST_STATE_PROVINCE='CA' and country_id='US'
 
Plan hash value: 1683234692
 
-----------------------------------------------------------------------------------------
| Id  | Operation         | Name      | Starts | E-Rows | A-Rows |   A-Time   | Buffers |
-----------------------------------------------------------------------------------------
|   0 | SELECT STATEMENT  |           |      1 |        |     29 |00:00:00.01 |      16 |
|*  1 |  TABLE ACCESS FULL| CUSTOMERS |      1 |     29 |     29 |00:00:00.01 |      16 |
-----------------------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
 
   1 - filter(("CUST_STATE_PROVINCE"='CA' AND "COUNTRY_ID"='US'))
 
Note
-----
   - dynamic sampling used for this statement (level=2)
   - 1 Sql Plan Directive used for this statement
```

示例 10-8 显示 sh 模式的指令

```
EXEC DBMS_SPD.FLUSH_SQL_PLAN_DIRECTIVE;
 
SELECT TO_CHAR(d.DIRECTIVE_ID) dir_id, o.OWNER, o.OBJECT_NAME, 
       o.SUBOBJECT_NAME col_name, o.OBJECT_TYPE, d.TYPE, d.STATE, d.REASON
FROM   DBA_SQL_PLAN_DIRECTIVES d, DBA_SQL_PLAN_DIR_OBJECTS o
WHERE  d.DIRECTIVE_ID=o.DIRECTIVE_ID
AND    o.OWNER IN ('SH')
ORDER BY 1,2,3,4,5;
 
DIR_ID              OWN OBJECT_NA  COL_NAME    OBJECT TYPE     STATE      REASON
------------------- --- ---------  ----------  ------ -------- ---------  ------------
1484026771529551585  SH CUSTOMERS  COUNTRY_ID  COLUMN DYNAMIC_ SUPERSEDED SINGLE TABLE  
                                                      SAMPLING            CARDINALITY 
                                                                          MISESTIMATE
1484026771529551585  SH CUSTOMERS  CUST_STATE_ COLUMN DYNAMIC_ SUPERSEDED SINGLE TABLE 
                                   PROVINCE           SAMPLING            CARDINALITY 
                                                                          MISESTIMATE
1484026771529551585  SH CUSTOMERS               TABLE DYNAMIC_ SUPERSEDED SINGLE TABLE
                                                      SAMPLING            CARDINALITY
                                                                          MISESTIMATE
```

示例 10-9 执行计划

```
SQL> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR(FORMAT=>'ALLSTATS LAST'));
 
PLAN_TABLE_OUTPUT
-------------------------------------
SQL_ID  b74nw722wjvy3, child number 0
-------------------------------------
select /*+gather_plan_statistics*/ * from customers where
CUST_STATE_PROVINCE='CA' and country_id='US'
 
Plan hash value: 1683234692
 
-----------------------------------------------------------------------------------------
| Id  | Operation         | Name      | Starts | E-Rows | A-Rows |   A-Time   | Buffers |
-----------------------------------------------------------------------------------------
|   0 | SELECT STATEMENT  |           |      1 |        |     29 |00:00:00.01 |      17 |
|*  1 |  TABLE ACCESS FULL| CUSTOMERS |      1 |     29 |     29 |00:00:00.01 |      17 |
-----------------------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
 
   1 - filter(("CUST_STATE_PROVINCE"='CA' AND "COUNTRY_ID"='US'))
 
19 rows selected.
```

### 数据库何时对数据进行采样

从 Oracle Database 12c 开始，优化器（optimizer）会自动决定动态统计信息（dynamic statistics）是否有用，以及为所有 SQL 语句使用多大的样本大小（sample size）。

> 注：
> 
> 在早期版本中，动态统计信息（dynamic statistics）被称为动态采样（dynamic sampling）。

决定是否使用动态统计信息（dynamic statistics）的主要因素，是现有统计信息是否足以生成最优计划（optimal plan）。如果统计信息不足，则优化器（optimizer）会使用动态统计信息。

当 `OPTIMIZER_DYNAMIC_SAMPLING` 初始化参数未设置为 `0` 时，自动动态统计信息（automatic dynamic statistics）处于启用状态。默认情况下，[动态统计信息级别](glossary.zh.md)设置为 `2`。

通常，优化器（optimizer）使用默认统计信息而非动态统计信息来计算在表、索引和列上进行优化时所需的统计信息。优化器（optimizer）会根据以下几个因素决定是否使用动态统计信息：

-   该 SQL 语句使用并行执行（parallel execution）。
    
-   存在 SQL 计划指令（SQL plan directive）。
    

下图说明了收集动态统计信息的过程。

图 10-2 动态统计信息

![alt=以下为图 10-2 的说明](../.img/tgsql_tgsql_vm_018.png)  
[“图 10-2 动态统计信息”的说明](img_text/tgsql_vm_018.zh.md)

如[图 10-2](optimizer-statistics-concepts.zh.md)所示，优化器（optimizer）在以下情况下会自动收集动态统计信息：

-   缺少统计信息
    
    当查询中的表没有统计信息时，优化器（optimizer）会在优化之前收集这些表的基本统计信息。统计信息可能缺失，是因为应用程序创建了新对象后没有随后调用 `DBMS_STATS` 来收集统计信息，或者因为在收集统计信息之前，统计信息已被锁定在某个对象上。
    
    在这种情况下，统计信息的质量或完整性不如使用 `DBMS_STATS` 包收集的统计信息。之所以做这种取舍，是为了限制对语句编译时间的影响。
    
-   统计信息不足
    
    只要优化器（optimizer）在估计谓词（过滤谓词或连接谓词）或 `GROUP BY` 子句的选择率（selectivity）时，没有考虑列之间的相关性、列数据分布中的偏斜、表达式上的统计信息等因素，统计信息就可能不足。
    
    扩展统计信息（extended statistics）可帮助优化器（optimizer）为复杂的谓词表达式获得准确的高质量基数（cardinality）估计。优化器（optimizer）可以使用动态统计信息来弥补扩展统计信息的不足，或者用于无法使用扩展统计信息的情况，例如非等值谓词。
    

> 注：
> 
> 对于包含 `AS OF` 子句的查询，数据库不使用动态统计信息。

> 另请参阅：
> 
> -   “[配置动态统计信息选项](options-for-optimizer-statistics-gathering.zh.md)”
>     
> -   “[关于列组统计信息](managing-extended-statistics.zh.md)”
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10140) 以了解 `OPTIMIZER_DYNAMIC_SAMPLING` 初始化参数

### 数据库如何对数据进行采样

在优化开始时，当决定某个表是否为动态统计信息的候选项时，优化器（optimizer）会检查该表上是否存在持久的 SQL 计划指令（SQL plan directive）。

对于每条指令，优化器（optimizer）都会注册一个统计表达式（statistics expression），优化器（optimizer）在确定涉及该表的谓词的基数（cardinality）时会计算该表达式。如[图 10-2](optimizer-statistics-concepts.zh.md)所示，数据库会发出递归 SQL（recursive SQL）语句，以扫描表块的一小部分随机样本。数据库会应用相关的单表谓词和连接来估计谓词基数（cardinality）。

数据库会将动态统计信息的结果作为可共享的统计信息（sharable statistics）持久保存。在 SQL 编译（SQL compilation）期间，数据库可以在同一查询的重新编译之间共享这些结果。对于具有相同模式的查询，数据库也可以重用这些结果。

> 另请参阅：
> 
> -   “[配置动态统计信息选项](options-for-optimizer-statistics-gathering.zh.md)”以了解如何设置动态统计信息级别
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10140) 以了解 `OPTIMIZER_DYNAMIC_SAMPLING` 初始化参数的详细信息
