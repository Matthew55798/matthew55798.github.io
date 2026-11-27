### 临时表转换：场景

在前面场景中，优化器（optimizer）不会将 `channels` 表连接回 `sales` 表，因为该表在外部没有被引用，而且 `channel_id` 是唯一的。

但是，如果优化器无法消除连接回（join back），那么数据库会将子查询结果存储在临时表（temporary table）中，以避免为位图键（bitmap key）生成和连接回而重新扫描维度表（dimension table）。此外，如果查询以并行方式运行，那么数据库会物化（materialize）结果，这样每个并行执行服务器都可以从临时表中选择结果，而不必再次执行子查询。

示例 5-8 使用临时表的星型转换（Star Transformation）

在本示例中，数据库将 `customers` 上的子查询结果物化到临时表中：

```
SELECT t1.c1 cust_city, t.calendar_quarter_desc calendar_quarter_desc, 
       SUM(s.amount_sold) sales_amount
FROM   sales s, sh.times t, sys_temp_0fd9d6621_e7e24 t1 
WHERE  s.time_id=t.time_id
AND    s.cust_id=t1.c0
AND    (t.calendar_quarter_desc='1999-q1' OR t.calendar_quarter_desc='1999-q2')
AND    s.cust_id IN    ( SELECT t1.c0 
                         FROM   sys_temp_0fd9d6621_e7e24 t1 )
AND    s.channel_id IN ( SELECT ch.channel_id 
                         FROM   channels ch
                         WHERE  ch.channel_desc='internet' )
AND    s.time_id IN    ( SELECT t.time_id
                         FROM   times t
                         WHERE  t.calendar_quarter_desc='1999-q1'
                         OR     t.calendar_quarter_desc='1999-q2' )
GROUP BY t1.c1, t.calendar_quarter_desc
```

优化器用临时表 `sys_temp_0fd9d6621_e7e24` 替换 `customers` 表，并将对 `cust_id` 和 `cust_city` 列的引用替换为临时表中相应的列。数据库创建的临时表包含两列：`(c0 NUMBER, c1 VARCHAR2(30))`。这两列分别对应于 `customers` 表的 `cust_id` 和 `cust_city`。数据库在前一个查询执行开始时执行以下查询来填充（populate）临时表：

```
SELECT c.cust_id, c.cust_city FROM customers WHERE c.cust_state_province = 'CA'
```

示例 5-9 使用临时表的星型转换的部分执行计划

以下示例显示了 [示例 5-8](query-transformations.zh.md) 中查询的执行计划的编辑版本：

```
---------------------------------------------------------------------------
| Id  | Operation                          | Name
---------------------------------------------------------------------------
|   0 | SELECT STATEMENT                   |
|   1 |  TEMP TABLE TRANSFORMATION         |
|   2 |   LOAD AS SELECT                   |
|*  3 |    TABLE ACCESS FULL               | CUSTOMERS
|   4 |   HASH GROUP BY                    | 
|*  5 |    HASH JOIN                       | 
|   6 |     TABLE ACCESS FULL              | SYS_TEMP_0FD9D6613_C716F
|*  7 |     HASH JOIN                      | 
|*  8 |      TABLE ACCESS FULL             | TIMES 
|   9 |      VIEW                          | VW_ST_A3F94988 
|  10 |       NESTED LOOPS                 | 
|  11 |        PARTITION RANGE SUBQUERY    | 
|  12 |         BITMAP CONVERSION TO ROWIDS| 
|  13 |          BITMAP AND                | 
|  14 |           BITMAP MERGE             | 
|  15 |            BITMAP KEY ITERATION    |  
|  16 |             BUFFER SORT            |  
|* 17 |              TABLE ACCESS FULL     | CHANNELS 
|* 18 |             BITMAP INDEX RANGE SCAN| SALES_CHANNEL_BIX 
|  19 |           BITMAP MERGE             |  
|  20 |            BITMAP KEY ITERATION    | 
|  21 |             BUFFER SORT            |  
|* 22 |              TABLE ACCESS FULL     | TIMES 
|* 23 |             BITMAP INDEX RANGE SCAN| SALES_TIME_BIX 
|  24 |           BITMAP MERGE             |  
|  25 |            BITMAP KEY ITERATION    |  
|  26 |             BUFFER SORT            | 
|  27 |              TABLE ACCESS FULL     | SYS_TEMP_0FD9D6613_C716F 
|* 28 |             BITMAP INDEX RANGE SCAN| SALES_CUST_BIX 
|  29 |        TABLE ACCESS BY USER ROWID  | SALES 
---------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
 
   3 - filter("C"."CUST_STATE_PROVINCE"='CA')
   5 - access("ITEM_1"="C0")
   7 - access("ITEM_2"="T"."TIME_ID")
   8 - filter(("T"."CALENDAR_QUARTER_DESC"='1999-01' OR 
               "T"."CALENDAR_QUARTER_DESC"='1999-02'))
  17 - filter("CH"."CHANNEL_DESC"='Internet')
  18 - access("S"."CHANNEL_ID"="CH"."CHANNEL_ID")
  22 - filter(("T"."CALENDAR_QUARTER_DESC"='1999-01' OR 
               "T"."CALENDAR_QUARTER_DESC"='1999-02'))
  23 - access("S"."TIME_ID"="T"."TIME_ID")
  28 - access("S"."CUST_ID"="C0")
```

计划的第 1、2 和 3 行将 `customers` 子查询物化到临时表中。在第 6 行中，数据库扫描临时表（而不是子查询），以便从事实表（fact table）构建位图。第 27 行扫描临时表以进行连接回，而不是扫描 `customers` 表。数据库无需在临时表上应用针对 `customers` 的过滤条件，因为该过滤条件在物化临时表时已经应用。

## 内存聚合（In-Memory Aggregation，VECTOR GROUP BY）

内存聚合的关键优化在于在扫描的同时进行聚合。

为了优化涉及聚合以及从单个大表到多个小表的连接的查询块（例如典型的星型查询中），该转换使用 `KEY VECTOR` 和 `VECTOR GROUP BY` 操作。这些操作使用高效的内存数组进行连接和聚合，当底层表是内存列式表（in-memory columnar table）时尤其有效。

> 另请参阅：
> 
> [Oracle Database In-Memory 指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=INMEM-GUID-2C4FA6C6-3DA8-4CEA-9EF0-294396D15077)，了解有关内存聚合的更多信息

## 游标持续时间临时表（Cursor-Duration Temporary Tables）

为了物化查询的中间结果，Oracle Database 可能会在查询编译期间在内存中隐式创建**游标持续时间临时表（cursor-duration temporary table）**。

### 游标持续时间临时表的目的

复杂查询有时会多次处理同一个查询块，这会产生不必要的性能开销。

为避免这种情况，Oracle Database 可以自动为查询结果创建临时表，并在游标（cursor）的持续期间将其存储在内存中。对于诸如 `WITH` 子句查询、星型转换和分组集（grouping sets）等复杂操作，此优化增强了重复使用的子查询的中间结果的物化。通过这种方式，游标持续时间临时表提高了性能并优化了 I/O（输入/输出）。

### 游标持续时间临时表的工作原理

游标持续时间临时表的定义驻留在内存中。该表定义与游标相关联，并且仅对执行该游标的会话可见。

使用游标持续时间临时表时，数据库执行以下步骤：

1.  选择使用游标持续时间临时表的计划
    
2.  使用唯一名称创建临时表
    
3.  重写查询以引用临时表
    
4.  将数据加载到内存中，直到没有剩余内存为止，在这种情况下会在磁盘上创建临时段
    
5.  执行查询，从临时表返回数据
    
6.  截断该表，释放内存和磁盘上的所有临时段
    

> 注：
> 
> 只要游标在内存中，游标持续时间临时表的元数据（metadata）就保留在内存中。该元数据不存储在数据字典（data dictionary）中，这意味着无法通过数据字典视图查看它。您不能显式删除该元数据。

前面的场景依赖于内存的可用性。对于串行查询（serial query），临时表使用程序全局区（PGA）内存。

游标持续时间临时表的实现与排序类似。如果没有更多可用内存，那么数据库会将数据写入临时段。对于游标持续时间临时表，区别如下：

-   数据库在查询结束时释放内存和临时段，而不是在[行源（row source）](glossary.zh.md)不再活动时。
    
-   内存中的数据会保留在内存中，这与排序不同，排序中的数据可以在内存和临时段之间移动。
    

当数据库使用游标持续时间临时表时，执行计划中会出现关键字 `CURSOR DURATION MEMORY`。

### 游标持续时间临时表：示例

重复相同子查询的 `WITH` 查询有时可以从游标持续时间临时表中获益。

以下查询使用 `WITH` 子句创建三个子查询块：

```
WITH 
  q1 AS (SELECT department_id, SUM(salary) sum_sal FROM hr.employees GROUP BY department_id),
  q2 AS (SELECT * FROM q1),
  q3 AS (SELECT department_id, sum_sal FROM q1)
SELECT * FROM q1
UNION ALL
SELECT * FROM q2
UNION ALL
SELECT * FROM q3;
```

以下示例计划显示了该转换：

```
SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR(FORMAT=>'BASIC +ROWS +COST'));

PLAN_TABLE_OUTPUT
-------------------------------------------------------------------------------------------
| Id | Operation                                 | Name                 |Rows |Cost (%CPU)|
-------------------------------------------------------------------------------------------
|  0 | SELECT STATEMENT                          |                           |    |6 (100)|
|  1 |  TEMP TABLE TRANSFORMATION                |                           |    |       |
|  2 |   LOAD AS SELECT (CURSOR DURATION MEMORY) | SYS_TEMP_0FD9D6606_1AE004 |    |       |
|  3 |    HASH GROUP BY                          |                           | 11 | 3 (34)|
|  4 |     TABLE ACCESS FULL                     | EMPLOYEES                 |107 | 2 (0) |
|  5 |   UNION-ALL                               |                           |    |       |
|  6 |    VIEW                                   |                           | 11 | 2 (0) |
|  7 |     TABLE ACCESS FULL                     | SYS_TEMP_0FD9D6606_1AE004 | 11 | 2 (0) |
|  8 |    VIEW                                   |                           | 11 | 2 (0) |
|  9 |     TABLE ACCESS FULL                     | SYS_TEMP_0FD9D6606_1AE004 | 11 | 2 (0) |
| 10 |    VIEW                                   |                           | 11 | 2 (0) |
| 11 |     TABLE ACCESS FULL                     | SYS_TEMP_0FD9D6606_1AE004 | 11 | 2 (0) |
-------------------------------------------------------------------------------------------
```

在上述计划中，步骤 1 中的 `TEMP TABLE TRANSFORMATION` 表示数据库使用游标持续时间临时表来执行该查询。步骤 2 中的 `CURSOR DURATION MEMORY` 关键字表示数据库在内存可用的情况下使用内存存储 `SYS_TEMP_0FD9D6606_1AE004` 的结果。如果内存不可用，那么数据库会将临时数据写入磁盘。

## 表扩展（Table Expansion）

在**表扩展（table expansion）**中，优化器生成的计划对分区表中以读取为主（read-mostly）的部分使用索引，但不对表中活动的部分使用索引。

### 表扩展的目的

基于索引的计划可以提高性能，但索引维护会产生开销。在许多数据库中，DML（数据操纵语言）只影响一小部分数据。

表扩展对高更新率的表使用基于索引的计划。您可以只在以读取为主的数据上创建索引，从而消除活动数据上的索引开销。通过这种方式，表扩展在避免索引维护的同时提高了性能。

### 表扩展的工作原理

表分区（partitioning）使表扩展成为可能。

如果分区表上存在本地索引（local index），那么优化器可以将该索引标记为对特定分区不可用（unusable）。实际上，某些分区没有索引。

在表扩展中，优化器将查询转换为 `UNION ALL` 语句，其中一些子查询访问已索引的分区，而其他子查询访问未索引的分区。优化器可以为某个分区选择可用的最高效访问方法，而不管该方法是否对该查询访问的所有分区都存在。

优化器并不总是选择表扩展：

-   表扩展是基于成本（cost-based）的。
    
    虽然数据库在 `UNION ALL` 的所有分支中只访问扩展表的每个分区一次，但数据库与扩展表连接的任何表都会在每个分支中被访问。
    
-   语义问题可能会使扩展无效。
    
    例如，出现在外连接（outer join）右侧的表不适合进行表扩展。
    

您可以使用 `EXPAND_TABLE` 提示（hint）控制表扩展。该提示会覆盖基于成本的决策，但不会覆盖语义检查。

> 另请参阅：
> 
> -   "[使用提示影响优化器（Influencing the Optimizer with Hints）](influencing-the-optimizer.zh.md)"
>     
> -   [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF00219)，了解有关 SQL 提示的更多信息

### 表扩展：场景

优化器根据查询中出现的谓词（predicate）跟踪必须从每个表访问哪些分区。分区裁剪（partition pruning）使优化器能够使用表扩展生成更优的计划。

假设

本场景假设如下：

-   您希望对 `sh.sales` 表运行星型查询，该表按 `time_id` 列进行了范围分区（range-partitioned）。
    
-   您希望禁用特定分区上的索引，以查看表扩展的好处。
    

要使用表扩展：

1.  以 `sh` 用户身份登录数据库。
    
2.  运行以下查询：
    
    ```
    SELECT * 
    FROM   sales 
    WHERE  time_id >= TO_DATE('2000-01-01 00:00:00', 'SYYYY-MM-DD HH24:MI:SS') 
    AND    prod_id = 38;
    ```
    
3.  通过查询 `DBMS_XPLAN` 解释计划：
    
    ```
    SET LINESIZE 150
    SET PAGESIZE 0
    SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR(format => 'BASIC,PARTITION'));
    ```
    
    如下列计划中的 `Pstart` 和 `Pstop` 列所示，优化器根据过滤条件确定只需访问表中 28 个分区中的 16 个分区：
    
    ```
    Plan hash value: 3087065703
    
    ------------------------------------------------------------------------
    |Id| Operation                                  | Name    |Pstart|Pstop|
    ------------------------------------------------------------------------
    | 0| SELECT STATEMENT                           |              |  |    |
    | 1|  PARTITION RANGE ITERATOR                  |              |13| 28 |
    | 2|   TABLE ACCESS BY LOCAL INDEX ROWID BATCHED| SALES        |13| 28 |
    | 3|    BITMAP CONVERSION TO ROWIDS             |              |  |    |
    |*4|     BITMAP INDEX SINGLE VALUE              |SALES_PROD_BIX|13| 28 |
    ------------------------------------------------------------------------
     
    Predicate Information (identified by operation id):
    ---------------------------------------------------
     
       4 - access("PROD_ID"=38)
    ```
    
    在优化器确定要访问的分区之后，它会考虑在所有那些分区上均可用的任何索引。在上面的计划中，优化器选择使用 `sales_prod_bix` 位图索引（bitmap index）。
    
4.  禁用 `sales` 表的 `SALES_1995` 分区上的索引：
    
    ```
    ALTER INDEX sales_prod_bix MODIFY PARTITION sales_1995 UNUSABLE;
    ```
    
    上述 DDL（数据定义语言）禁用了分区 1 上的索引，该分区包含 1996 年之前的所有销售数据。
    
    > 注：
    > 
    > 您可以通过查询 `USER_IND_PARTITIONS` 视图获取分区信息。
    
5.  再次执行 sales 查询，然后查询 `DBMS_XPLAN` 以获取计划。
    
    输出显示计划没有变化：
    
    ```
    Plan hash value: 3087065703
    
    ------------------------------------------------------------------------
    |Id| Operation                                  | Name     |Pstart|Pstop
    ------------------------------------------------------------------------
    | 0| SELECT STATEMENT                           |               |  |   |
    | 1|  PARTITION RANGE ITERATOR                  |               |13|28 |
    | 2|   TABLE ACCESS BY LOCAL INDEX ROWID BATCHED| SALES         |13|28 |
    | 3|    BITMAP CONVERSION TO ROWIDS             |               |  |   |
    |*4|     BITMAP INDEX SINGLE VALUE              | SALES_PROD_BIX|13|28 |
    ------------------------------------------------------------------------
     
    Predicate Information (identified by operation id):
    ---------------------------------------------------
     
       4 - access("PROD_ID"=38)
    ```
    
    计划没有变化，因为被禁用的索引分区与查询无关。如果查询访问的所有分区都已建立索引，那么数据库就可以使用该索引来回答查询。由于查询只访问分区 16 到 28，因此禁用分区 1 上的索引不会影响该计划。
    
6.  禁用查询需要访问的分区 28（`SALES_Q4_2003`）上的索引：
    
    ```
    ALTER INDEX sales_prod_bix MODIFY PARTITION sales_q4_2003 UNUSABLE;
    ALTER INDEX sales_time_bix MODIFY PARTITION sales_q4_2003 UNUSABLE;
    ```
    
    通过禁用查询确实需要访问的分区上的索引，该查询将无法再使用此索引（在没有表扩展的情况下）。
    
7.  使用 `DBMS_XPLAN` 查询计划。
    
    如下列计划所示，优化器不使用该索引：
    
    ```
    Plan hash value: 3087065703
     
    ------------------------------------------------------------------------
    | Id| Operation                              | Name        |Pstart|Pstop
    ------------------------------------------------------------------------
    | 0 | SELECT STATEMENT                       |                |   |    |
    | 1 |  PARTITION RANGE ITERATOR              |                |13 | 28 |
    |*2 |   TABLE ACCESS FULL                    | SALES          |13 | 28 |
    ------------------------------------------------------------------------
     
    Predicate Information (identified by operation id):
    ---------------------------------------------------
       2 - access("PROD_ID"=38)
    ```
    
    在前面的示例中，查询访问 16 个分区。其中 15 个分区有可用索引，但最后一个分区没有可用索引。由于优化器必须选择其中一种访问路径（access path），因此优化器无法在任何分区上使用该索引。
    
8.  启用表扩展后，优化器将原始查询重写如下：
    
    ```
    SELECT * 
    FROM   sales 
    WHERE  time_id >= TO_DATE('2000-01-01 00:00:00', 'SYYYY-MM-DD HH24:MI:SS') 
    AND    time_id <  TO_DATE('2003-10-01 00:00:00', 'SYYYY-MM-DD HH24:MI:SS')
    AND    prod_id = 38
    UNION ALL
    SELECT * 
    FROM   sales 
    WHERE  time_id >= TO_DATE('2003-10-01 00:00:00', 'SYYYY-MM-DD HH24:MI:SS') 
    AND    time_id < TO_DATE('2004-01-01 00:00:00', 'SYYYY-MM-DD HH24:MI:SS')
    AND    prod_id = 38;
    ```
    
    在前面的查询中，`UNION ALL` 中的第一个查询块访问已索引的分区，而第二个查询块访问未索引的分区。这两个子查询使优化器能够在第一个查询块中选择使用索引，如果这比对所有被访问的分区进行表扫描（table scan）更优的话。
    
9.  使用 `DBMS_XPLAN` 查询计划。
    
    计划如下所示：
    
    ```
    Plan hash value: 2120767686
     
    ------------------------------------------------------------------------
    |Id| Operation                                   |Name    |Pstart|Pstop|
    ------------------------------------------------------------------------
    | 0|SELECT STATEMENT                             |              |  |   |
    | 1| VIEW                                        |VW_TE_2       |  |   |
    | 2|  UNION-ALL                                  |              |  |   |
    | 3|   PARTITION RANGE ITERATOR                  |              |13| 27|
    | 4|    TABLE ACCESS BY LOCAL INDEX ROWID BATCHED|SALES         |13| 27|
    | 5|     BITMAP CONVERSION TO ROWIDS             |              |  |   |
    |*6|      BITMAP INDEX SINGLE VALUE              |SALES_PROD_BIX|13| 27|
    | 7|   PARTITION RANGE SINGLE                    |              |28| 28|
    |*8|    TABLE ACCESS FULL                        |SALES         |28| 28|
    ------------------------------------------------------------------------
     
    Predicate Information (identified by operation id):
    ---------------------------------------------------
     
       6 - access("PROD_ID"=38)
       8 - filter("PROD_ID"=38)
    ```
    
    如上列计划所示，优化器为两个查询块使用 `UNION ALL`（步骤 2）。优化器选择使用索引来访问第一个查询块中的分区 13 至 27（步骤 6）。由于分区 28 没有可用索引，优化器在第二个查询块中选择全表扫描（full table scan）（步骤 8）。
    

### 表扩展与星型转换：场景

星型转换使特定类型的查询能够避免访问大型事实表的大部分数据。

星型转换需要定义多个索引，而在频繁更新的表中，这些索引可能会产生开销。借助表扩展，您可以只在非活动分区上定义索引，这样优化器就可以只考虑对表中已被索引的部分进行星型转换。

假设

本场景假设如下：

-   您查询的是 "[星型转换：场景（Star Transformation: Scenario）](query-transformations.zh.md)"中使用的同一模式。
    
-   `sales` 表的最后一个分区正在被频繁更新，这对于按时间分区的表来说很常见。
    
-   您希望优化器利用表扩展。
    

要在星型查询中利用表扩展：

1.  按如下方式禁用最后一个分区上的索引：
    
    ```
    ALTER INDEX sales_channel_bix MODIFY PARTITION sales_q4_2003 UNUSABLE;
    ALTER INDEX sales_cust_bix MODIFY PARTITION sales_q4_2003 UNUSABLE;
    ```
    
2.  执行以下星型查询：
    
    ```
    SELECT t.calendar_quarter_desc, SUM(s.amount_sold) sales_amount 
    FROM   sales s, times t, customers c, channels ch
    WHERE  s.time_id = t.time_id 
    AND    s.cust_id = c.cust_id 
    AND    s.channel_id = ch.channel_id 
    AND    c.cust_state_province = 'CA' 
    AND    ch.channel_desc = 'Internet'
    AND    t.calendar_quarter_desc IN ('1999-01','1999-02') 
    GROUP BY t.calendar_quarter_desc;
    ```
    
3.  使用 `DBMS_XPLAN` 查询游标，其显示如下计划：
    
    ```
    ---------------------------------------------------------------------------
    |Id| Operation                          | Name            | Pstart| Pstop |
    ---------------------------------------------------------------------------
    | 0| SELECT STATEMENT                   |                 |       |       |
    | 1|  HASH GROUP BY                     |                 |       |       |
    | 2|   VIEW                             |VW_TE_14         |       |       |
    | 3|    UNION-ALL                       |                 |       |       |
    | 4|     HASH JOIN                      |                 |       |       |
    | 5|      TABLE ACCESS FULL             |TIMES            |       |       |
    | 6|      VIEW                          |VW_ST_1319B6D8   |       |       |
    | 7|       NESTED LOOPS                 |                 |       |       |
    | 8|        PARTITION RANGE SUBQUERY    |                 |KEY(SQ)|KEY(SQ)|
    | 9|         BITMAP CONVERSION TO ROWIDS|                 |       |       |
    |10|          BITMAP AND                |                 |       |       |
    |11|           BITMAP MERGE             |                 |       |       |
    |12|            BITMAP KEY ITERATION    |                 |       |       |
    |13|             BUFFER SORT            |                 |       |       |
    |14|              TABLE ACCESS FULL     |CHANNELS         |       |       |
    |15|             BITMAP INDEX RANGE SCAN|SALES_CHANNEL_BIX|KEY(SQ)|KEY(SQ)|
    |16|           BITMAP MERGE             |                 |       |       |
    |17|            BITMAP KEY ITERATION    |                 |       |       |
    |18|             BUFFER SORT            |                 |       |       |
    |19|              TABLE ACCESS FULL     |TIMES            |       |       |
    |20|             BITMAP INDEX RANGE SCAN|SALES_TIME_BIX   |KEY(SQ)|KEY(SQ)|
    |21|           BITMAP MERGE             |                 |       |       |
    |22|            BITMAP KEY ITERATION    |                 |       |       |
    |23|             BUFFER SORT            |                 |       |       |
    |24|              TABLE ACCESS FULL     |CUSTOMERS        |       |       |
    |25|             BITMAP INDEX RANGE SCAN|SALES_CUST_BIX   |KEY(SQ)|KEY(SQ)|
    |26|        TABLE ACCESS BY USER ROWID  |SALES            | ROWID | ROWID |
    |27|     NESTED LOOPS                   |                 |       |       |
    |28|      NESTED LOOPS                  |                 |       |       |
    |29|       NESTED LOOPS                 |                 |       |       |
    |30|        NESTED LOOPS                |                 |       |       |
    |31|         PARTITION RANGE SINGLE     |                 |    28 |    28 |
    |32|          TABLE ACCESS FULL         |SALES            |    28 |    28 |
    |33|         TABLE ACCESS BY INDEX ROWID|CHANNELS         |       |       |
    |34|          INDEX UNIQUE SCAN         |CHANNELS_PK      |       |       |
    |35|        TABLE ACCESS BY INDEX ROWID |CUSTOMERS        |       |       |
    |36|         INDEX UNIQUE SCAN          |CUSTOMERS_PK     |       |       |
    |37|       INDEX UNIQUE SCAN            |TIMES_PK         |       |       |
    |38|      TABLE ACCESS BY INDEX ROWID   |TIMES            |       |       |
    ---------------------------------------------------------------------------
    ```
    
    上述计划使用了表扩展。访问除最后一个分区以外的所有分区的 `UNION ALL` 分支使用了星型转换。由于分区 28 上的索引已被禁用，因此数据库使用全表扫描来访问最后一个分区。