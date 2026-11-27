## 关于自适应查询优化

在 Oracle 数据库中，**自适应查询优化（adaptive query optimization）**使优化器（optimizer）能够在运行时对执行计划（execution plan）进行调整，并发现可带来更好统计信息的附加信息。

当现有统计信息不足以生成最优计划时，自适应优化（adaptive optimization）很有帮助。下图显示了自适应查询优化的功能集。

图 4-6 自适应查询优化

![alt=图 4-6 的说明如下](.img/tgsql_tgsql_vm_069.png)  
[描述“图 4-6 自适应查询优化”](img_text/tgsql_vm_069.zh.md)

### 自适应查询计划

**自适应查询计划（adaptive query plan）**使优化器能够在语句执行期间做出计划决策。

自适应查询计划使优化器能够在运行时修复某些类别的问题。自适应计划默认启用。

#### 关于自适应查询计划

自适应查询计划包含多个预先确定的子计划以及一个优化器统计信息收集器（optimizer statistics collector）。动态计划协调器（dynamic plan coordinator）根据执行期间收集的统计信息，在运行时选择最佳计划。

动态计划

为了在运行时更改计划，自适应查询计划使用[动态计划（dynamic plan）](glossary.zh.md)，它表示为一组子计划组。[子计划组（subplan group）](glossary.zh.md)是一组子计划。[子计划（subplan）](glossary.zh.md)是计划的一部分，优化器可以在运行时切换到该部分作为备选方案。例如，嵌套循环连接（nested loops join）可以在执行期间切换到哈希连接（hash join）。

优化器在运行时决定使用哪个子计划。当收到与某个子计划组相关的新统计值时，协调器会将其分派给该子组的处理函数。

图 4-7 动态计划协调器

![alt=图 4-7 的说明如下](.img/tgsql_tgsql_vm_095.png)  
[描述“图 4-7 动态计划协调器”](img_text/tgsql_vm_095.zh.md)

优化器统计信息收集器

[优化器统计信息收集器（optimizer statistics collector）](glossary.zh.md)是一种行源（row source），在关键点插入到计划中，用于收集与基数（cardinality）和直方图（histogram）相关的运行时统计信息。这些统计信息帮助优化器在多个子计划之间做出最终决策。该收集器还支持可选的缓冲（buffering），缓冲量最多可达内部阈值。

对于并行缓冲统计信息收集器，每个并行执行服务器（parallel execution server）收集统计信息，并行查询协调器（parallel query coordinator）对这些统计信息进行汇总，然后发送给客户端。在此上下文中，客户端是所收集统计信息的消费者，例如动态计划。每个客户端都指定一个回调函数，该函数将在每个并行服务器或查询协调器上执行。

#### 自适应查询计划的目的

优化器根据执行期间获得的统计信息调整计划的能力，可以极大地提高查询性能。

自适应查询计划之所以有用，是因为优化器有时会由于基数估计错误而选择次优的[默认计划（default plan）](glossary.zh.md)。优化器根据实际执行统计信息在运行时选择最佳计划的能力，会带来更优化的[最终计划（final plan）](glossary.zh.md)。选择最终计划后，优化器会在后续执行中继续使用该计划，从而确保不会重用次优计划。

#### 自适应查询计划的工作原理

对于语句的第一次执行，优化器使用默认计划，然后存储自适应计划。除非满足特定条件，否则数据库会在后续执行中使用自适应计划。

在语句的第一次执行期间，数据库执行以下步骤：

1.  数据库使用默认计划开始执行语句。
    
2.  统计信息收集器收集正在进行的执行的相关信息，并缓冲子计划收到的一些行。
    
    对于并行缓冲统计信息收集器，每个从属进程（slave process）收集统计信息，查询协调器在发送给客户端之前对这些统计信息进行汇总。
    
3.  根据收集器收集的统计信息，优化器选择一个子计划。
    
    动态计划协调器决定在运行时为所有此类子计划组使用哪个子计划。当收到与某个子计划组相关的新统计值时，协调器会将其分派给该子组的处理函数。
    
4.  收集器停止收集统计信息和缓冲行，转而允许行直接通过。
    
5.  数据库将自适应计划存储在子游标（child cursor）中，以便语句的下一次执行可以使用该计划。
    

在子游标的后续执行中，优化器继续使用相同的自适应计划，除非满足以下条件之一，在这种情况下，它会为当前执行选择新计划：

-   当前计划从共享池（shared pool）中老化淘汰。
    
-   另一个优化器功能（例如自适应游标共享（adaptive cursor sharing）或统计信息反馈（statistics feedback））使当前计划失效。
    

##### 自适应查询计划：连接方法示例

此示例说明优化器如何根据运行时收集的信息选择不同的计划。

以下查询显示了 `order_items` 表和 `prod_info` 表的连接。

```
SELECT product_name  
FROM   order_items o, prod_info p  
WHERE  o.unit_price = 15 
AND    quantity > 1  
AND    p.product_id = o.product_id
```

该语句的自适应查询计划显示了两个可能的计划，一个使用嵌套循环连接，另一个使用哈希连接：

```
SELECT * FROM TABLE(DBMS_XPLAN.display_cursor(FORMAT => 'ADAPTIVE'));

SQL_ID	7hj8dwwy6gm7p, child number 0
-------------------------------------
SELECT product_name FROM   order_items o, prod_info p WHERE
o.unit_price = 15 AND	 quantity > 1 AND    p.product_id = o.product_id

Plan hash value: 1553478007

-----------------------------------------------------------------------------
| Id | Operation                     | Name     |Rows|Bytes|Cost (%CPU)|Time|
-----------------------------------------------------------------------------
|   0| SELECT STATEMENT              |              | |     |7(100)|        |
| * 1|  HASH JOIN                    |              |4| 128 | 7 (0)|00:00:01|
|-  2|   NESTED LOOPS                |              |4| 128 | 7 (0)|00:00:01|
|-  3|    NESTED LOOPS               |              |4| 128 | 7 (0)|00:00:01|
|-  4|     STATISTICS COLLECTOR      |              | |     |      |        |
| * 5|      TABLE ACCESS FULL        | ORDER_ITEMS  |4|  48 | 3 (0)|00:00:01|
|-* 6|     INDEX UNIQUE SCAN         | PROD_INFO_PK |1|     | 0 (0)|        |
|-  7|    TABLE ACCESS BY INDEX ROWID| PROD_INFO    |1|  20 | 1 (0)|00:00:01|
|   8|   TABLE ACCESS FULL           | PROD_INFO    |1|  20 | 1 (0)|00:00:01|
-----------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------

   1 - access("P"."PRODUCT_ID"="O"."PRODUCT_ID")
   5 - filter(("O"."UNIT_PRICE"=15 AND "QUANTITY">1))
   6 - access("P"."PRODUCT_ID"="O"."PRODUCT_ID")

Note
-----
   - this is an adaptive plan (rows marked '-' are inactive)
```

如果数据库可以避免扫描 `prod_info` 的大部分数据（因为其行由连接谓词过滤），则嵌套循环连接更可取。但是，如果过滤掉的行很少，则在哈希连接中扫描右侧表更可取。

下图显示了自适应过程。对于前面示例中的查询，默认计划的自适应部分包含两个子计划，每个子计划使用不同的连接方法。优化器会根据连接左侧的基数自动确定每种连接方法何时是最优的。

统计信息收集器缓冲来自 `order_items` 表的足够多的行，以确定使用哪种连接方法。如果行数低于优化器确定的阈值，则优化器选择嵌套循环连接；否则，优化器选择哈希连接。在本例中，来自 `order_items` 表的行数高于阈值，因此优化器为最终计划选择哈希连接，并禁用缓冲。

图 4-8 自适应连接方法

![alt=图 4-8 的说明如下](.img/tgsql_tgsql_vm_076.png)  
[描述“图 4-8 自适应连接方法”](img_text/tgsql_vm_076.zh.md)

执行计划的 `Note`（备注）部分指示计划是否为自适应计划，以及计划中的哪些行处于非活动状态。

> 另请参阅：
> 
> -   "[控制自适应优化](influencing-the-optimizer.zh.md)"
>     
> -   "[显示自适应查询计划：教程](generating-and-displaying-execution-plans.zh.md)"，其中包含显示自适应查询计划的扩展示例

##### 自适应查询计划：并行分发方法

通常，并行执行需要数据重新分发（data redistribution）来执行并行排序、聚合和连接等操作。

Oracle 数据库可以使用许多不同的数据分发方法。数据库根据要分发的行数和操作中的并行服务器进程数来选择方法。

例如，请考虑以下备选情形：

-   许多并行服务器进程分发少量行。
    
    数据库可能会选择广播（broadcast）分发方法。在这种情况下，每个并行服务器进程都会收到结果集中的每一行。
    
-   少数并行服务器进程分发大量行。
    
    如果在数据重新分发期间遇到数据倾斜（data skew），则可能会对语句的性能产生不利影响。数据库更有可能选择哈希（hash）分发，以确保每个并行服务器进程收到相等数量的行。
    

[混合哈希分发技术（hybrid hash distribution technique）](glossary.zh.md)是一种自适应并行数据分发方式，它直到执行时才决定最终的数据分发方法。优化器在操作的生产者端的并行服务器进程之前插入统计信息收集器。如果行数小于阈值（定义为[并行度（DOP）](glossary.zh.md)的两倍），则数据分发方法从哈希切换为广播。否则，分发方法为哈希。

广播分发

下图描绘了 `departments` 表和 `employees` 表之间的混合哈希连接，查询协调器指挥 8 个并行服务器进程：P5-P8 是生产者，而 P1-P4 是消费者。每个生产者都有自己对应的消费者。

图 4-9 并行度为 4 的自适应查询

![alt=图 4-9 的说明如下](.img/tgsql_tgsql_vm_077.png)  
[描述“图 4-9 并行度为 4 的自适应查询”](img_text/tgsql_vm_077.zh.md)

数据库在每个扫描 `departments` 表的生产者进程之前插入一个统计信息收集器。查询协调器汇总收集到的统计信息。分发方法基于运行时统计信息。在[图 4-9](query-optimizer-concepts.zh.md)中，行数低于阈值（8），即 DOP（4）的两倍，因此优化器为 `departments` 表选择广播技术。

混合哈希分发

考虑一个返回更多行的示例。在下面的计划中，阈值是 8，即指定 DOP 4 的两倍。但是，由于统计信息收集器（步骤 10）发现行数（27）大于阈值（8），因此优化器选择混合哈希分发而不是广播分发。

> 注意：
> 
> 为了使各行能在一页内显示，以下计划中 `Name` 和 `Time` 的值被截断了。

```
EXPLAIN PLAN FOR 
  SELECT /*+ parallel(4) full(e) full(d) */ department_name, sum(salary)
  FROM   employees e, departments d
  WHERE  d.department_id=e.department_id
  GROUP BY department_name;

-------------------------------------------------------------------------------------------
Plan hash value: 2940813933
-------------------------------------------------------------------------------------------
|Id|Operation                          |Name  |Rows|Bytes|Cost|Time| TQ |IN-OUT|PQ Distrib|
-------------------------------------------------------------------------------------------
| 0|SELECT STATEMENT                   |DEPARTME| 27|621 |6(34)|:01|     |    |           |
| 1| PX COORDINATOR                    |        |   |    |     |   |     |    |           |
| 2|  PX SEND QC (RANDOM)              |:TQ10003| 27|621 |6(34)|:01|Q1,03|P->S| QC (RAND) |
| 3|   HASH GROUP BY                   |        | 27|621 |6(34)|:01|Q1,03|PCWP|           |
| 4|    PX RECEIVE                     |        | 27|621 |6(34)|:01|Q1,03|PCWP|           |
| 5|     PX SEND HASH                  |:TQ10002| 27|621 |6(34)|:01|Q1,02|P->P| HASH      |
| 6|      HASH GROUP BY                |        | 27|621 |6(34)|:01|Q1,02|PCWP|           |
|*7|       HASH JOIN                   |        |106|2438|5(20)|:01|Q1,02|PCWP|           |
| 8|        PX RECEIVE                 |        | 27|432 |2 (0)|:01|Q1,02|PCWP|           |
| 9|         PX SEND HYBRID HASH       |:TQ10000| 27|432 |2 (0)|:01|Q1,00|P->P|HYBRID HASH|
|10|          STATISTICS COLLECTOR     |        |   |    |     |   |Q1,00|PCWC|           |
|11|           PX BLOCK ITERATOR       |        | 27|432 |2 (0)|:01|Q1,00|PCWC|           |
|12|            TABLE ACCESS FULL      |DEPARTME| 27|432 |2 (0)|:01|Q1,00|PCWP|           |
|13|        PX RECEIVE                 |        |107|749 |2 (0)|:01|Q1,02|PCWP|           |
|14|         PX SEND HYBRID HASH (SKEW)|:TQ10001|107|749 |2 (0)|:01|Q1,01|P->P|HYBRID HASH|
|15|          PX BLOCK ITERATOR        |        |107|749 |2 (0)|:01|Q1,01|PCWC|           |
|16|           TABLE ACCESS FULL       |EMPLOYEE|107|749 |2 (0)|:01|Q1,01|PCWP|           |
-------------------------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------

   7 - access("D"."DEPARTMENT_ID"="E"."DEPARTMENT_ID")

Note
-----
   - Degree of Parallelism is 4 because of hint

32 rows selected.
```

> 另请参阅：
> 
> [Oracle Database VLDB and Partitioning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=VLDBG1382)，以了解更多有关并行数据重新分发技术的信息

##### 自适应查询计划：位图索引裁剪

自适应计划会裁剪（prune）那些不能显著减少匹配行数的索引。

当优化器生成星型转换（star transformation）计划时，它必须选择正确的位图索引（bitmap index）组合，以尽可能高效地缩减相关的 rowid 集合。如果存在许多索引，某些索引可能无法大幅缩减 rowid 集合，但会在查询执行期间引入显著的处理开销。自适应计划可以通过不使用会降低性能的索引来解决此问题。

示例 4-2 位图索引裁剪

在此示例中，您发出以下星型查询，该查询将 `cars` 事实表（fact table）与多个维表（dimension table）连接（包含示例输出）：

```
SELECT /*+ star_transformation(r) */ l.color_name, k.make_name, 
       h.filter_col, count(*)
FROM   cars r, colors l, makes k, models d, hcc_tab h
WHERE  r.make_id = k.make_id
AND    r.color_id = l.color_id
AND    r.model_id = d.model_id
AND    r.high_card_col = h.high_card_col
AND    d.model_name = 'RAV4'
AND    k.make_name = 'Toyota'
AND    l.color_name = 'Burgundy'
AND    h.filter_col = 100
GROUP BY l.color_name, k.make_name, h.filter_col;

COLOR_NA MAKE_N FILTER_COL   COUNT(*)
-------- ------ ---------- ----------
Burgundy Toyota        100      15000
```

以下示例执行计划显示，该查询在步骤 12 和步骤 17 中未为位图节点生成任何行。自适应优化器确定使用 `CAR_MODEL_IDX` 和 `CAR_MAKE_IDX` 索引过滤行效率低下。该查询未使用计划中以短横线（`-`）开头的步骤。

```
-----------------------------------------------------------
| Id  | Operation                         | Name           |
-----------------------------------------------------------
|   0 | SELECT STATEMENT                  |                |
|   1 |  SORT GROUP BY NOSORT             |                |
|   2 |   HASH JOIN                       |                |
|   3 |    VIEW                           | VW_ST_5497B905 |
|   4 |     NESTED LOOPS                  |                |
|   5 |      BITMAP CONVERSION TO ROWIDS  |                |
|   6 |       BITMAP AND                  |                |
|   7 |        BITMAP MERGE               |                |
|   8 |         BITMAP KEY ITERATION      |                |
|   9 |          TABLE ACCESS FULL        | COLORS         |
|  10 |          BITMAP INDEX RANGE SCAN  | CAR_COLOR_IDX  |
|- 11 |        STATISTICS COLLECTOR       |                |
|- 12 |         BITMAP MERGE              |                |
|- 13 |          BITMAP KEY ITERATION     |                |
|- 14 |           TABLE ACCESS FULL       | MODELS         |
|- 15 |           BITMAP INDEX RANGE SCAN | CAR_MODEL_IDX  |
|- 16 |        STATISTICS COLLECTOR       |                |
|- 17 |         BITMAP MERGE              |                |
|- 18 |          BITMAP KEY ITERATION     |                |
|- 19 |           TABLE ACCESS FULL       | MAKES          |
|- 20 |           BITMAP INDEX RANGE SCAN | CAR_MAKE_IDX   |
|  21 |      TABLE ACCESS BY USER ROWID   | CARS           |
|  22 |    MERGE JOIN CARTESIAN           |                |
|  23 |     MERGE JOIN CARTESIAN          |                |
|  24 |      MERGE JOIN CARTESIAN         |                |
|  25 |       TABLE ACCESS FULL           | MAKES          |
|  26 |       BUFFER SORT                 |                |
|  27 |        TABLE ACCESS FULL          | MODELS         |
|  28 |      BUFFER SORT                  |                |
|  29 |       TABLE ACCESS FULL           | COLORS         |
|  30 |     BUFFER SORT                   |                |
|  31 |      TABLE ACCESS FULL            | HCC_TAB        |
-----------------------------------------------------------

Note
-----
   - dynamic statistics used: dynamic sampling (level=2)
   - star transformation used for this statement
   - this is an adaptive plan (rows marked '-' are inactive)
```

#### 自适应查询计划的启用条件

自适应查询计划默认启用。

当设置以下初始化参数时，会启用自适应计划：

-   `OPTIMIZER_ADAPTIVE_PLANS` 为 `TRUE`（默认值）
    
-   `OPTIMIZER_FEATURES_ENABLE` 为 `12.1.0.1` 或更高版本
    
-   `OPTIMIZER_ADAPTIVE_REPORTING_ONLY` 为 `FALSE`（默认值）
    

自适应计划控制以下优化：

-   嵌套循环连接和哈希连接的选择
    
-   星型转换位图裁剪
    
-   自适应并行分发方法
    

> 另请参阅：
> 
> -   "[控制自适应优化](influencing-the-optimizer.zh.md)"
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-58C3E867-36BA-449A-B452-4E90FE6DCF05)，以了解更多有关 `OPTIMIZER_ADAPTIVE_PLANS` 的信息

### 自适应统计信息

当查询谓词过于复杂、无法仅依赖基表统计信息时，优化器可以使用**自适应统计信息（adaptive statistics）**。默认情况下，自适应统计信息处于禁用状态（`OPTIMIZER_ADAPTIVE_STATISTICS` 为 `false`）。

#### 动态统计信息

动态统计信息（dynamic statistics）是一种优化技术，数据库通过执行递归 SQL 语句来扫描表块的一小部分随机样本，以估计谓词的基数。

在 SQL 编译期间，优化器通过考虑现有统计信息是否足以生成最优计划来决定是否使用动态统计信息。如果现有统计信息不足，则优化器使用动态统计信息来补充统计信息。为了提高优化器决策的质量，优化器可以对表扫描、索引访问、连接和 `GROUP BY` 操作使用动态统计信息。

#### 自动重新优化

在**自动重新优化（automatic reoptimization）**中，优化器在初次执行之后，于后续执行时更改计划。

自适应查询计划并非适用于所有类型的计划更改。例如，连接顺序不佳的查询可能性能欠佳，但自适应查询计划不支持在执行期间调整连接顺序。在 SQL 语句第一次执行结束时，优化器使用执行期间收集的信息来确定自动重新优化是否具有成本效益。如果执行信息与优化器的估计存在显著差异，则优化器会在下一次执行时寻找替代计划。

优化器使用上一次执行期间收集的信息来帮助确定备选计划。优化器可以对查询进行多次重新优化，每次都收集额外的数据并进一步改进计划。

##### 重新优化：统计信息反馈

一种称为**统计信息反馈（statistics feedback）**（以前称为**基数反馈（cardinality feedback）**）的重新优化形式会自动改进存在基数估计错误的重复查询的计划。

由于多种原因（例如统计信息缺失、统计信息不准确或谓词复杂），优化器可能会错误地估计基数。使用统计信息反馈进行重新优化的基本过程如下：

1.  在 SQL 语句的第一次执行期间，优化器生成执行计划。
    
    在以下情况下，优化器可能会为共享 SQL 区域启用统计信息反馈监控：
    
    -   没有统计信息的表
        
    -   表上的多个合取或析取过滤谓词
        
    -   包含复杂运算符的谓词，优化器无法准确计算这些谓词的选择率（selectivity）估计值
        
2.  在第一次执行结束时，优化器将其初始基数估计与执行期间计划中每个操作返回的实际行数进行比较。
    
    如果估计值与实际基数存在显著差异，则优化器会存储正确的估计值以供后续使用。优化器还会创建 SQL 计划指令（SQL plan directive），以便其他 SQL 语句也能从此次初始执行期间获得的信息中受益。
    
3.  如果再次执行该查询，则优化器将使用修正后的基数估计值，而不是其通常的估计值。
    

`OPTIMIZER_ADAPTIVE_STATISTICS` 初始化参数并不控制自动重新优化的所有功能。具体来说，该参数仅在自动重新优化的上下文中控制连接基数方面的统计信息反馈。例如，将 `OPTIMIZER_ADAPTIVE_STATISTICS` 设置为 `FALSE` 会禁用针对连接基数估计错误的统计信息反馈，但不会禁用针对单表基数估计错误的统计信息反馈。

示例 4-3 统计信息反馈

此示例说明数据库如何使用统计信息反馈来调整错误的估计值。

1.  用户 `oe` 运行以下针对 `orders`、`order_items` 和 `product_information` 表的查询：
    
    ```
    SELECT o.order_id, v.product_name
    FROM   orders o,
           ( SELECT order_id, product_name
             FROM   order_items o, product_information p
             WHERE  p.product_id = o.product_id
             AND    list_price < 50
             AND    min_price < 40 ) v
    WHERE  o.order_id = v.order_id
    ```
    
2.  查询游标中的计划显示，估计行数（`E-Rows`）远少于实际行数（`A-Rows`）。
    
    ```
    --------------------------------------------------------------------------------------------------
    | Id | Operation             | Name          |Starts|E-Rows|A-Rows|A-Time|Buffers|OMem|1Mem|O/1/M|
    --------------------------------------------------------------------------------------------------
    | 0| SELECT STATEMENT      |                   |   1|     | 269 |00:00:00.14|1338|    |    |     |
    | 1|  NESTED LOOPS         |                   |   1|   1 | 269 |00:00:00.14|1338|    |    |     |
    | 2|   MERGE JOIN CARTESIAN|                   |   1|   4 |9135 |00:00:00.05|  33|    |    |     |
    |*3|    TABLE ACCESS FULL  |PRODUCT_INFORMATION|   1|   1 |  87 |00:00:00.01|  32|    |    |     |
    | 4|    BUFFER SORT        |                   |  87| 105 |9135 |00:00:00.02|   1|4096|4096|1/0/0|
    | 5|     INDEX FULL SCAN   |ORDER_PK           |   1| 105 | 105 |00:00:00.01|   1|    |    |     |
    |*6|   INDEX UNIQUE SCAN   |ORDER_ITEMS_UK     |9135|   1 | 269 |00:00:00.04|1305|    |    |     |
    --------------------------------------------------------------------------------------------------
    
    Predicate Information (identified by operation id):
    ---------------------------------------------------
    
       3 - filter(("MIN_PRICE"<40 AND "LIST_PRICE"<50))
       6 - access("O"."ORDER_ID"="ORDER_ID" AND "P"."PRODUCT_ID"="O"."PRODUCT_ID")
    ```
    
3.  用户 `oe` 重新运行步骤 1 中的查询。
    
4.  查询游标中的计划显示，优化器在第二次执行时使用了统计信息反馈（如 `Note` 所示），并且选择了不同的计划。
    
    ```
    --------------------------------------------------------------------------------------------------
    |Id | Operation             | Name   | Starts |E-Rows|A-Rows|A-Time|Buffers|Reads|OMem|1Mem|O/1/M|
    --------------------------------------------------------------------------------------------------
    | 0| SELECT STATEMENT       |                   |  1|   | 269 |00:00:00.05|60|1|     |     |     |
    | 1|  NESTED LOOPS          |                   |  1|269| 269 |00:00:00.05|60|1|     |     |     |
    |*2|   HASH JOIN            |                   |  1|313| 269 |00:00:00.05|39|1|1398K|1398K|1/0/0|
    |*3|    TABLE ACCESS FULL   |PRODUCT_INFORMATION|  1| 87|  87 |00:00:00.01|15|0|     |     |     |
    | 4|    INDEX FAST FULL SCAN|ORDER_ITEMS_UK     |  1|665| 665 |00:00:00.01|24|1|     |     |     |
    |*5|   INDEX UNIQUE SCAN    |ORDER_PK           |269|  1| 269 |00:00:00.01|21|0|     |     |     |
    --------------------------------------------------------------------------------------------------
    
    Predicate Information (identified by operation id):
    ---------------------------------------------------
    
       2 - access("P"."PRODUCT_ID"="O"."PRODUCT_ID")
       3 - filter(("MIN_PRICE"<40 AND "LIST_PRICE"<50))
       5 - access("O"."ORDER_ID"="ORDER_ID")
    
    Note
    -----
       - statistics feedback used for this statement
    ```
    
    在前面的输出中，步骤 1 中的估计行数（`269`）与实际行数一致。
    

##### 重新优化：性能反馈

重新优化的另一种形式是性能反馈（performance feedback）。当 `PARALLEL_DEGREE_POLICY` 设置为 `ADAPTIVE` 时，这种重新优化有助于改进为重复杂 SQL 语句自动选择的并行度。

使用性能反馈进行重新优化的基本过程如下：

1.  在 SQL 语句的第一次执行期间，当 `PARALLEL_DEGREE_POLICY` 设置为 `ADAPTIVE` 时，优化器确定是否并行执行该语句，如果是，则确定使用多大的并行度。
    
    优化器根据语句的估计性能选择并行度。所有语句都会启用额外的性能监控。
    
2.  在初始执行结束时，优化器比较以下内容：
    
    -   优化器选择的并行度
        
    -   根据语句实际执行期间收集的性能统计信息（例如 CPU 时间）计算出的并行度
        
    
    如果这两个值差异显著，则数据库将该语句标记为需要重新解析（reparse），并将初始执行统计信息存储为反馈。此反馈有助于更好地计算后续执行的并行度。
    
3.  如果再次执行该查询，则优化器会使用初始执行期间收集的性能统计信息，以便更好地确定语句的并行度。
    

> 注意：
> 
> 即使 `PARALLEL_DEGREE_POLICY` 未设置为 `ADAPTIVE`，统计信息反馈也可能会影响为语句选择的并行度。

#### SQL 计划指令

SQL 计划指令（SQL plan directive）是优化器用来生成更优化计划的附加信息。

该指令是优化器给自己的“自我提示”，提醒它正在错误估计某些类型谓词的基数，同时也是一个提醒，提示 `DBMS_STATS` 收集将来纠正这些估计错误所需的统计信息。

例如，在查询优化期间，在决定该表是否是动态统计信息的候选表时，数据库会查询统计信息仓库中关于该表的指令。如果查询连接的两个表在其连接列上存在数据倾斜，则 SQL 计划指令可以指示优化器使用动态统计信息来获得准确的基数估计。

优化器在查询表达式级别而非语句级别收集 SQL 计划指令，以便将指令应用于多个 SQL 语句。优化器不仅纠正自身，还会记录有关错误的信息，这样即使在查询（以及任何类似查询）从共享池中被刷新之后，数据库也能继续纠正其估计值。

数据库会自动创建指令，并将其存储在 `SYSAUX` 表空间中。您可以使用 PL/SQL 包 `DBMS_SPD` 修改指令、将指令保存到磁盘以及传输指令。

> 另请参阅：
> 
> -   "[SQL 计划指令](optimizer-statistics-concepts.zh.md)"
>     
> -   "[管理 SQL 计划指令](options-for-optimizer-statistics-gathering.zh.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS73856)，以了解 `DBMS_SPD` 包

#### 自适应统计信息的启用条件

自适应统计信息默认处于禁用状态。

当设置以下初始化参数时，会启用自适应统计信息：

-   `OPTIMIZER_ADAPTIVE_STATISTICS` 为 `TRUE`（默认值为 `FALSE`）
    
-   `OPTIMIZER_FEATURES_ENABLE` 为 `12.1.0.1` 或更高版本
    

将 `OPTIMIZER_ADAPTIVE_STATISTICS` 设置为 `TRUE` 会启用以下功能：

-   SQL 计划指令
    
-   针对连接基数的统计信息反馈
    
-   自适应动态采样（adaptive dynamic sampling）
    

> 注意：
> 
> 将 `OPTIMIZER_ADAPTIVE_STATISTICS` 设置为 `FALSE` 会保留针对单表基数估计错误的统计信息反馈。

> 另请参阅：
> 
> -   "[控制自适应优化](influencing-the-optimizer.zh.md)"
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-D52B4342-3887-4054-A65C-5AEA83F69E35)，以了解更多有关 `OPTIMIZER_ADAPTIVE_STATISTICS` 的信息
