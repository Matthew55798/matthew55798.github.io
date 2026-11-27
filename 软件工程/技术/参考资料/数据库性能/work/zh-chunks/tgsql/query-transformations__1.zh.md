## 子查询展开（subquery unnesting）

在**子查询展开（subquery unnesting）**中，优化器（optimizer）将嵌套查询转换为等效的连接语句，然后优化该连接。

该转换使优化器能够在访问路径（access path）、连接方法（join method）和连接顺序（join order）的选择过程中考虑子查询的表。只有当生成的连接语句保证返回与原始语句相同的行，并且子查询不包含诸如 `AVG` 之类的聚合函数时，优化器才能执行该转换。

例如，假设您以用户 `sh` 身份连接并执行以下查询：

```
SELECT * 
FROM   sales
WHERE  cust_id IN ( SELECT cust_id 
                    FROM   customers );
```

由于 `customers.cust_id` 列是主键，优化器可以将该复杂查询转换为以下保证返回相同数据的连接语句：

```
SELECT sales.* 
FROM   sales, customers
WHERE  sales.cust_id = customers.cust_id;
```

如果优化器无法将复杂语句转换为连接语句，它会像对待两个独立的语句一样，为父语句和子查询分别选择执行计划（execution plan）。然后，优化器执行子查询，并使用返回的行来执行父查询。为了提高整个执行计划的执行速度，优化器会对子计划进行高效排序。

## 使用物化视图的查询重写（query rewrite）

**物化视图（materialized view）**是将查询结果存储在表中的对象。

当优化器发现用户查询与某个物化视图关联的查询兼容时，数据库可以依据该物化视图重写查询。由于数据库已经预先计算出查询结果的大部分内容，因此该技术可以改善查询执行性能。

优化器会查找与用户查询兼容的物化视图，然后使用基于成本的算法选择用于重写查询的物化视图。除非物化视图计划的成本低于生成的计划，否则优化器不会重写查询。

> 另请参阅：
> 
> [Oracle Database Data Warehousing Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DWHSG-GUID-DB76286B-8557-446B-A6CC-BC987C378076)（Oracle 数据库数据仓库指南），了解有关查询重写的更多信息

### 关于查询重写与优化器

查询需要经过多项检查，以确定其是否为查询重写的候选对象。

如果查询未通过任何一项检查，则该查询将应用于明细表（detail table）而非物化视图。无法重写可能会在响应时间（response time）和处理能力方面代价高昂。

优化器使用两种不同的方法来确定何时依据物化视图重写查询。第一种方法将查询的 SQL 文本与物化视图定义的 SQL 文本进行匹配。如果第一种方法失败，优化器将使用更通用的方法，即比较查询与物化视图之间的连接、选择、数据列、分组列和聚合函数。

查询重写适用于以下类型的 SQL 语句中的查询和子查询：

-   `SELECT`
    
-   `CREATE TABLE … AS SELECT`
    
-   `INSERT INTO … SELECT`
    

它还适用于集合运算符 `UNION`、`UNION ALL`、`INTERSECT` 和 `MINUS` 中的子查询，以及 `INSERT`、`DELETE` 和 `UPDATE` 等 DML 语句中的子查询。

维度（dimension）、约束以及重写完整性级别会影响查询是否被重写为使用物化视图。此外，可以通过 `REWRITE` 和 `NOREWRITE` 提示（hint）以及 `QUERY_REWRITE_ENABLED` 会话参数来启用或禁用查询重写。

`DBMS_MVIEW.EXPLAIN_REWRITE` 过程会给出建议，说明查询重写是否适用于某个查询，如果适用，将使用哪些物化视图。它还会解释查询无法被重写的原因。

### 关于查询重写的初始化参数

查询重写行为由某些数据库初始化参数控制。

表 5-1 控制查询重写行为的初始化参数

| 初始化参数名称 | 初始化参数值                            | 查询重写的行为                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `OPTIMIZER_MODE`              | `ALL_ROWS`（默认值）、`FIRST_ROWS` 或 `FIRST_ROWS_``n`   | 当 `OPTIMIZER_MODE` 设置为 `FIRST_ROWS` 时，优化器使用成本与启发式方法的组合来寻找能够快速返回前几行的最佳计划。当设置为 `FIRST_ROWS_``n` 时，优化器采用基于成本的方法，并以最佳响应时间返回前 `n` 行为目标进行优化（其中 n = 1、10、100、1000）。                                                                                                                                                                                                                                                                    |
| `QUERY_REWRITE_ENABLED`       | `TRUE`（默认值）、`FALSE` 或 `FORCE`                     | 此选项启用优化器的查询重写功能，使优化器能够利用物化视图来提高性能。如果设置为 `FALSE`，此选项将禁用优化器的查询重写功能，并指示优化器即使未重写查询的估计查询成本更低，也不使用物化视图重写查询。如果设置为 `FORCE`，此选项将启用优化器的查询重写功能，并指示优化器即使未重写查询的估计查询成本更低，也使用物化视图重写查询。 |
| `QUERY_REWRITE_INTEGRITY`     | `STALE_TOLERATED`、`TRUSTED` 或 `ENFORCED`（默认值） | 此参数是可选的。但是，如果设置了该参数，其值必须是“初始化参数值”列中指定的值之一。默认情况下，完整性级别设置为 `ENFORCED`。在此模式下，所有约束都必须经过验证。因此，如果您使用 `ENABLE NOVALIDATE RELY`，某些类型的查询重写可能无法工作。要在这种环境（约束尚未验证）中启用查询重写，应将完整性级别设置为更低粒度级别，例如 `TRUSTED` 或 `STALE_TOLERATED`。                                                          |

**相关主题**

-   [关于查询重写的准确性](query-transformations.zh.md)

### 关于查询重写的准确性

查询重写提供三个级别的重写完整性，由初始化参数 `QUERY_REWRITE_INTEGRITY` 控制。

可以为 `QUERY_REWRITE_INTEGRITY` 参数设置的值如下：

-   `ENFORCED`
    
    这是默认模式。优化器仅使用物化视图中的新数据，并且仅使用那些基于 `ENABLED VALIDATED` 主键、唯一键或外键约束的关系。
    
-   `TRUSTED`
    
    在 `TRUSTED` 模式下，优化器信任维度中声明的关系以及 `RELY` 约束是正确的。在此模式下，优化器还会使用预构建的物化视图或基于视图的物化视图，并且既使用未强制实施的关系，也使用已强制实施的关系。它还信任已声明但未 `ENABLED VALIDATED` 的主键或唯一键约束，以及使用维度指定的数据关系。此模式提供更强的查询重写能力，但如果您声明的任何受信任关系不正确，也会带来结果错误的风险。
    
-   `STALE_TOLERATED`
    
    在 `STALE_TOLERATED` 模式下，优化器既使用有效但包含陈旧数据（stale data）的物化视图，也使用包含新数据的物化视图。此模式提供最大的重写能力，但存在生成不准确结果的风险。
    

如果将重写完整性设置为最安全的级别 `ENFORCED`，优化器仅使用已强制实施的主键约束和引用完整性约束，以确保查询结果与直接访问明细表时得到的结果相同。

如果将重写完整性设置为 `ENFORCED` 以外的级别，则存在几种情况下，启用重写后的输出可能与未启用重写时不同：

-   物化视图可能与数据的主副本失去同步。这通常是因为在对物化视图的一个或多个明细表执行批量加载（bulk load）或 DML 操作后，物化视图刷新过程处于挂起状态。在某些数据仓库站点中，这种情况是可接受的，因为一些物化视图按一定时间间隔刷新并不罕见。
    
-   维度对象所隐含的关系无效。例如，层次结构中某个级别上的值不会上卷（roll up）到恰好一个父值。
    
-   预构建物化视图表中存储的值可能不正确。
    
-   由于未强制实施的表或视图约束所定义的错误数据关系，可能会产生错误的结果。
    

您可以在初始化参数文件中设置 `QUERY_REWRITE_INTEGRITY`，也可以使用 `ALTER SYSTEM` 或 `ALTER SESSION` 语句进行设置。

### 查询重写示例

此示例说明了使用物化视图进行查询重写的强大功能。

请考虑以下物化视图 `cal_month_sales_mv`，它提供了每个月售出金额的聚合结果：

```
CREATE MATERIALIZED VIEW cal_month_sales_mv
ENABLE QUERY REWRITE AS
SELECT t.calendar_month_desc, SUM(s.amount_sold) AS dollars
FROM sales s, times t WHERE s.time_id = t.time_id
GROUP BY t.calendar_month_desc;
```

我们假设在典型的一个月中，商店的销售笔数约为一百万。因此，该物化聚合视图已经预先计算了每个月售出金额的聚合结果。

请考虑以下查询，该查询要求按日历月汇总商店售出的金额：

```
SELECT t.calendar_month_desc, SUM(s.amount_sold)
FROM sales s, times t WHERE s.time_id = t.time_id
GROUP BY t.calendar_month_desc;
```

在没有上述物化视图和查询重写功能的情况下，Oracle Database 必须直接访问 `sales` 表，并计算售出金额的总和来返回结果。这需要从 `sales` 表中读取数百万行，由于磁盘访问的原因，这必然会增加查询的响应时间。查询中的连接也会进一步减慢查询响应速度，因为需要在数百万行上计算连接。

在存在物化视图 `cal_month_sales_mv` 的情况下，查询重写会将上述查询透明地重写为以下查询：

```
SELECT calendar_month, dollars
FROM cal_month_sales_mv;
```

由于物化视图 `cal_month_sales_mv` 中只有几十行且没有连接，Oracle Database 会立即返回结果。

## 星型转换（star transformation）

星型转换（star transformation）是一种优化器转换，可避免对星型模式（star schema）中的事实表（fact table）进行全表扫描。

### 关于星型模式

星型模式将数据划分为事实（fact）和维度（dimension）。

事实是事件（例如销售）的度量值，通常是数字。维度是标识事实的类别，例如日期、地点和产品。

事实表具有由模式中维度表的主键构成的复合键。维度表充当查找表或参考表，使您能够选择用于约束查询的值。

示意图通常显示一个居中的事实表，其与维度表之间用线条相连，呈现出星型的外观。下图将 `sales` 显示为事实表，将 `products`、`times`、`customers` 和 `channels` 显示为维度表。

图 5-1 星型模式

![alt=图 5-1 的说明如下](.img/tgsql_dwhsg007.gif)  
[“图 5-1 星型模式”的说明](img_text/dwhsg007.zh.md)

[雪花模式](glossary.zh.md)是一种维度表引用其他表的星型模式。[雪暴模式](glossary.zh.md)是多个雪花模式的组合。

> 另请参阅：
> 
> [Oracle Database Data Warehousing Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DWHSG9069)（Oracle 数据库数据仓库指南），了解有关星型模式的更多信息

### 星型转换的目的

在事实表和维度表的连接中，星型转换可以避免对事实表进行全扫描。

星型转换仅获取与约束维度行相连接的相关事实行，从而提高性能。在某些情况下，查询对维度表的其他列具有限制性过滤条件。过滤条件的组合可以大幅减少数据库从事实表处理的数据集。

### 星型转换的工作原理

星型转换会添加与约束维度对应的子查询谓词，称为位图半连接谓词（bitmap semijoin predicate）。

当事实连接列上存在索引时，优化器会执行该转换。通过对子查询提供的键值执行位图 `AND` 和 `OR` 操作，数据库只需从事实表中检索相关行。如果维度表上的谓词过滤掉了大量数据，那么该转换可能比对事实表进行全扫描更高效。

在数据库从事实表中检索到相关行之后，数据库可能需要使用原始谓词将这些行与维度表重新连接。当满足以下条件时，数据库可以省去与维度表的回连（join back）：

-   维度表上的所有谓词都是半连接子查询谓词的一部分。
    
-   从子查询中选择的列是唯一的。
    
-   维度列不在 `SELECT` 列表、`GROUP BY` 子句等中。
    

### 星型转换的控制

`STAR_TRANSFORMATION_ENABLED` 初始化参数控制星型转换。

此参数可以取以下值：

-   `true`
    
    优化器通过自动识别事实表和约束维度表来执行星型转换。只有当转换后计划的成本低于其他备选方案时，优化器才会执行星型转换。此外，只要物化（materialization）能够提高性能，优化器就会自动尝试临时表转换（请参阅“[临时表转换：场景](query-transformations.zh.md)”）。
    
-   `false`（默认值）
    
    优化器不执行星型转换。
    
-   `TEMP_DISABLE`
    
    此值与 `true` 相同，区别仅在于优化器不会尝试临时表转换。
    

> 另请参阅：
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10213)（Oracle 数据库参考），了解 `STAR_TRANSFORMATION_ENABLED` 初始化参数的相关信息

### 星型转换：场景

此场景演示了星型查询的星型转换。

示例 5-5 星型查询

以下查询查找 1999 年第一季度（Q1）和第二季度（Q2）加利福尼亚州所有城市的 Internet 销售总额：

```
SELECT c.cust_city, 
       t.calendar_quarter_desc, 
       SUM(s.amount_sold) sales_amount
FROM   sales s, 
       times t, 
       customers c, 
       channels ch
WHERE  s.time_id = t.time_id
AND    s.cust_id = c.cust_id
AND    s.channel_id = ch.channel_id
AND    c.cust_state_province = 'CA'
AND    ch.channel_desc = 'Internet'
AND    t.calendar_quarter_desc IN ('1999-01','1999-02')
GROUP BY c.cust_city, t.calendar_quarter_desc;
```

示例输出如下：

```
CUST_CITY                      CALENDA SALES_AMOUNT
----------------------------- ------- ------------
Montara                        1999-02      1618.01
Pala                           1999-01      3263.93
Cloverdale                     1999-01        52.64
Cloverdale                     1999-02       266.28
. . .
```

在此示例中，`sales` 是事实表，其他表是维度表。`sales` 表为每笔产品销售包含一行，因此它可能包含数十亿条销售记录。但是，在指定的季度中，只有少数产品通过 Internet 销售给加利福尼亚州的客户。

示例 5-6 星型转换

此示例显示了对 [示例 5-5](query-transformations.zh.md) 中查询的星型转换。该转换避免了对 `sales` 的全表扫描。

```
SELECT c.cust_city, t.calendar_quarter_desc, SUM(s.amount_sold) sales_amount
FROM   sales s, times t, customers c
WHERE  s.time_id = t.time_id
AND    s.cust_id = c.cust_id
AND    c.cust_state_province = 'CA'
AND    t.calendar_quarter_desc IN ('1999-01','1999-02')
AND    s.time_id IN ( SELECT time_id
                      FROM   times 
                      WHERE  calendar_quarter_desc IN('1999-01','1999-02') )
AND    s.cust_id IN ( SELECT cust_id
                      FROM   customers
                      WHERE  cust_state_province='CA' )
AND    s.channel_id IN ( SELECT channel_id  
                         FROM   channels 
                         WHERE  channel_desc = 'Internet' )
GROUP BY c.cust_city, t.calendar_quarter_desc;
```

示例 5-7 星型转换的部分执行计划

此示例显示 [示例 5-6](query-transformations.zh.md) 中星型转换的执行计划的编辑版本。

第 26 行显示 `sales` 表采用索引访问路径而非全表扫描。对于 `channels`（第 14 行）、`times`（第 19 行）和 `customers`（第 24 行）子查询产生的每个键值，数据库都会从 `sales` 事实表的索引中检索一个位图（第 15、20、25 行）。

位图中的每一位对应于事实表中的一行。当子查询中的键值与事实表行中的值相同时，该位被置位。例如，在位图 `101000...` 中（省略号表示其余行的值为 `0`），事实表的第 1 行和第 3 行具有与子查询匹配的键值。

第 12、17 和 22 行中的操作会遍历子查询中的键并检索相应的位图。在 [示例 5-6](query-transformations.zh.md) 中，`customers` 子查询查找州或省为 `CA` 的客户 ID。假设位图 `101000...` 对应于来自 `customers` 表子查询的客户 ID 键值 `103515`。同时假设 `customers` 子查询产生键值 `103516` 及其位图 `010000...`，这意味着 `sales` 中只有第 2 行具有与子查询匹配的键值。

数据库对每个子查询的位图执行合并（使用 `OR` 运算符）（第 11、16、21 行）。在我们的 `customers` 示例中，数据库合并两个位图后，为 `customers` 子查询生成一个位图 `111000...`：

```
101000...   # bitmap corresponding to key 103515
010000...   # bitmap corresponding to key 103516
---------
111000...   # result of OR operation
```

在第 10 行，数据库对合并后的位图应用 `AND` 运算符。假设数据库执行完所有 `OR` 操作后，`channels` 的结果位图为 `100000...`。如果数据库对该位图与 `customers` 子查询的位图执行 `AND` 操作，则结果如下：

```
100000...   # channels bitmap after all OR operations performed
111000...   # customers bitmap after all OR operations performed
---------
100000...   # bitmap result of AND operation for channels and customers
```

在第 9 行，数据库生成最终位图对应的 rowid。数据库使用 rowid 从 `sales` 事实表中检索行（第 26 行）。在我们的示例中，数据库只生成一个 rowid，它对应于第一行，因此只获取一行，而不是扫描整个 `sales` 表。

```
---------------------------------------------------------------------------
| Id  | Operation                         | Name
---------------------------------------------------------------------------
|   0 | SELECT STATEMENT                  |    
|   1 |  HASH GROUP BY                    | 
|*  2 |   HASH JOIN                       |
|*  3 |    TABLE ACCESS FULL              | CUSTOMERS
|*  4 |    HASH JOIN                      | 
|*  5 |     TABLE ACCESS FULL             | TIMES 
|   6 |     VIEW                          | VW_ST_B1772830 
|   7 |      NESTED LOOPS                 | 
|   8 |       PARTITION RANGE SUBQUERY    |  
|   9 |        BITMAP CONVERSION TO ROWIDS|  
|  10 |         BITMAP AND                |
|  11 |          BITMAP MERGE             | 
|  12 |           BITMAP KEY ITERATION    | 
|  13 |            BUFFER SORT            |
|* 14 |             TABLE ACCESS FULL     | CHANNELS 
|* 15 |            BITMAP INDEX RANGE SCAN| SALES_CHANNEL_BIX 
|  16 |          BITMAP MERGE             | 
|  17 |           BITMAP KEY ITERATION    |
|  18 |            BUFFER SORT            |
|* 19 |             TABLE ACCESS FULL     | TIMES 
|* 20 |            BITMAP INDEX RANGE SCAN| SALES_TIME_BIX
|  21 |          BITMAP MERGE             |
|  22 |           BITMAP KEY ITERATION    | 
|  23 |            BUFFER SORT            | 
|* 24 |             TABLE ACCESS FULL     | CUSTOMERS 
|* 25 |            BITMAP INDEX RANGE SCAN| SALES_CUST_BIX 
|  26 |       TABLE ACCESS BY USER ROWID  | SALES
---------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------

   2 - access("ITEM_1"="C"."CUST_ID")
   3 - filter("C"."CUST_STATE_PROVINCE"='CA')
   4 - access("ITEM_2"="T"."TIME_ID")
   5 - filter(("T"."CALENDAR_QUARTER_DESC"='1999-01' 
               OR "T"."CALENDAR_QUARTER_DESC"='1999-02'))
  14 - filter("CH"."CHANNEL_DESC"='Internet')
  15 - access("S"."CHANNEL_ID"="CH"."CHANNEL_ID")
  19 - filter(("T"."CALENDAR_QUARTER_DESC"='1999-01' 
               OR "T"."CALENDAR_QUARTER_DESC"='1999-02'))
  20 - access("S"."TIME_ID"="T"."TIME_ID")
  24 - filter("C"."CUST_STATE_PROVINCE"='CA')
  25 - access("S"."CUST_ID"="C"."CUST_ID")

Note
-----
   - star transformation used for this statement
```
