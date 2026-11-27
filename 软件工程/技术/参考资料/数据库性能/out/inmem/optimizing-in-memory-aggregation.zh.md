数据库内存（Database In-Memory）提供加速聚合和算术运算的优化功能。

# 9.1 使用 VECTOR GROUP BY 优化内存聚合（In-Memory Aggregation）

从 Oracle Database 12c 第 1 版（12.1.0.2）开始，**内存聚合（In-Memory Aggregation，简称 IM 聚合）**使查询能够在扫描的同时进行聚合。

## 9.1.1 关于 IM 聚合

IM 聚合优化包含聚合操作以及大表与多个小表连接的查询块（query block）。

`KEY VECTOR` 和 `VECTOR GROUP BY` 操作使用高效的数组进行连接和聚合。优化器（optimizer）基于成本为 `GROUP BY` 操作选择 `VECTOR GROUP BY`。对于 `GROUP BY ROLLUP`、`GROUPING SETS` 或 `CUBE` 操作，优化器不会选择 `VECTOR GROUP BY` 聚合。

> 注：
>
> IM 聚合也称为向量聚合（vector aggregation）和 `VECTOR GROUP BY` 聚合。

IM 聚合要求将 `INMEMORY_SIZE` 设置为非零值。但是，IM 聚合不要求所引用的表在内存列存储（IM 列存储）中填充（populate）。

> 另请参阅：
>
> -   "[为数据库启用 IM 列存储](enabling-the-im-column-store.zh.md)"
>
> -   [Oracle Database 数据仓库指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-E051A04E-0C53-491D-9B16-B71BA00B80C2)，以了解有关 SQL 聚合的更多信息

## 9.1.2 IM 聚合的用途

IM 聚合预处理小表，以加速对大表执行的逐行工作。

典型的分析查询从事实表（fact table）聚合数据，并将其与维度表（dimension table）连接。此类查询扫描大量数据，可选地进行过滤，并对 1 到 40 列执行 `GROUP BY`。对事实表的首次聚合处理的行数最多。

在 Oracle Database 12c 之前，唯一的 `GROUP BY` 操作是 `HASH` 和 `SORT`。`VECTOR GROUP BY` 是一种额外的基于成本的转换（cost-based transformation），它将维度表与事实表之间的连接转换为过滤器（filter）。数据库可以在事实表扫描期间应用此过滤器。连接使用与 Bloom 过滤器（Bloom filter）类似的键向量（key vector），聚合则使用 `VECTOR GROUP BY`。

> 注：
>
> 尽管向量转换与 IM 列存储无关，但通过 SIMD 向量处理，可以非常高效地将它们应用于内存数据。

IM 聚合使向量连接（vector join）和 `GROUP BY` 操作能够与大表的扫描同时进行。因此，这些操作在扫描的同时进行聚合，无需等待表扫描和连接操作完成。IM 聚合优化了 CPU 的使用，尤其是 CPU 缓存。

IM 聚合可以极大地提高查询性能。数据库可以动态创建报表大纲（report outline），然后在扫描事实表期间填充报表详细信息。

> 另请参阅：
>
> -   "[CPU 架构：SIMD 向量处理](in-memory-column-store-architecture.zh.md)"
>
> -   [Oracle Database SQL 调优指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-B2914447-CD6D-411C-8467-6E10E78F3DE0)，以了解有关查询转换的更多信息

### 9.1.2.1 IM 聚合何时有用

IM 聚合可提高将相对较小的表连接到相对较大的事实表并对事实表中的数据进行聚合的查询的性能。这通常出现在星型（star）或雪花（snowflake）查询中。

行存储（row-store）表和 IM 列存储中的表都可以从 IM 聚合中获益。

示例 9-1 VECTOR GROUP BY

考虑以下查询，该查询将 `customers` 维度表与 `sales` 事实表连接：

```
SELECT c.customer_id, s.quantity_sold, s.amount_sold 
FROM   customers c, sales s
WHERE  c.customer_id = s.customer_id 
AND    c.country_id = 'FR';
```

当两个表都在 IM 列存储中填充时，数据库可以使用 SIMD 向量处理来扫描行集（row set）并应用过滤器。下图显示了查询如何使用向量连接。优化器将 `customers` 表上的谓词 `c.country_id='FR'` 转换为 `sales` 事实表上的过滤器。该过滤器为 `country_id='FR'`。由于 `sales` 以列格式存储，查询只需扫描一列即可确定结果。

图 9-1 使用内存列存储的向量连接

![alt=图 9-1 的说明如下](../.img/inmem_in_mem_joins.gif)  
[“图 9-1 使用内存列存储的向量连接”的说明](img_text/in_mem_joins.zh.md)

### 9.1.2.2 IM 聚合何时无益

当存在足够的系统资源时，IM 聚合对某些星型查询有利。其他查询可能获益甚微或毫无获益。

VECTOR GROUP BY 聚合无益的情形

具体而言，在以下场景中，`VECTOR GROUP BY` 聚合无益于性能提升：

-   在两个非常大的表之间执行连接。

    默认情况下，仅当相对较小的表与相对较大的表连接时，优化器才会选择 `VECTOR GROUP BY` 转换。

-   维度包含超过 20 亿行。

    如果维度包含超过 20 亿行，则不使用 `VECTOR GROUP BY` 转换。

-   系统没有足够的内存。

    大多数使用 IM 列存储的数据库都能从 IM 聚合中获益。

## 9.1.3 IM 聚合的工作原理

典型的分析查询将行分配到各个处理阶段。

这些阶段如下：

1.  过滤表并生成行集

2.  连接行集

3.  聚合行

`VECTOR GROUP BY` 转换将不同阶段的工作合并起来，在扫描事实表的同时将连接转换为过滤器并进行聚合。

阶段之间的工作单元称为[数据流操作符（DFO）](glossary.zh.md)。`VECTOR GROUP BY` 聚合为每个维度使用一个 DFO 来创建键向量结构和临时表（temporary table）。在聚合事实表中的度量列（measure column）时，数据库使用此键向量将事实连接键转换为其密集分组键（dense grouping key）。延迟物化（late materialization）步骤使用密集分组键连接到临时表。

### 9.1.3.1 优化器何时选择 IM 聚合

优化器根据键向量的大小（即不同的连接键）、不同分组键的数量以及其他因素来决定是否使用向量转换（vector transformation）。

当维度连接键具有较低的基数（cardinality）时，优化器倾向于选择此转换。当满足以下条件时，Oracle Database 使用 `VECTOR GROUP BY` 聚合来执行数据聚合：

-   查询或子查询聚合事实表中的数据，并将事实表连接到一个或多个维度。

    也支持多个事实表连接到相同维度的情形，前提是这些事实表仅通过连接到维度的连接相互关联。在这种情况下，`VECTOR GROUP BY` 分别聚合每个事实表，然后按分组键连接结果。

-   维度与事实表仅通过连接列相互关联。

    具体而言，查询不得有任何其他涉及多个维度中的列或同时涉及维度与事实表中的列的谓词。如果查询先连接两个或多个表，然后将结果连接到事实表，则 `VECTOR GROUP BY` 聚合会将多个维度视为单个维度。

> 注：
>
> 您可以通过使用查询块提示（query block hint）或表提示（table hint）来指示数据库对查询使用 `VECTOR GROUP BY` 聚合。

`VECTOR GROUP BY` 聚合不支持以下情况：

-   跨多个维度或在维度与事实表之间的半连接（semi-join）和反连接（anti-join）

-   跨多个维度的等值连接（equijoin）

-   使用 `DISTINCT` 函数执行的聚合

> 注：
>
> Bloom 过滤器和 `VECTOR GROUP BY` 聚合是互斥的。因此，如果查询使用 Bloom 过滤器连接行集，则 `VECTOR GROUP BY` 聚合不适用于此查询的处理。

> 另请参阅：
>
> [Oracle Database 数据仓库指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-E051A04E-0C53-491D-9B16-B71BA00B80C2)，以了解有关 SQL 聚合的更多信息

### 9.1.3.2 键向量（Key Vector）

**键向量（key vector）**是一种在密集连接键（dense join key）与密集分组键之间进行映射的数据结构。

密集键（dense key）是一种以本机整数形式存储并具有一定值范围的数字键。[密集连接键](glossary.zh.md)表示其连接列来自特定事实表或维度的所有连接键。[密集分组键](glossary.zh.md)表示其分组列来自特定事实表或维度的所有分组键。键向量支持快速查找。

示例 9-2 键向量

假设 `hr.locations` 表具有如下所示的 `country_id` 值（仅显示前几个结果）：

```
SQL> SELECT country_id FROM locations;
 
CO
--
IT
IT
JP
JP
US
US
US
US
CA
CA
CN
```

复杂的分析查询对 `locations` 表应用过滤器 `WHERE country_id='US'`。此过滤器的键向量可能如下所示的一维数组：

```
0
0
0
0
1
1
1
1
0
0
0
```

在前面的数组中，`1` 是 `country_id='US'` 的密集分组键。`0` 值表示 `locations` 中不匹配此过滤器的行。如果查询使用过滤器 `WHERE country_id IN ('US','JP')`，则数组可能如下所示，其中 `2` 是 `JP` 的密集分组键，`1` 是 `US` 的密集分组键：

```
0
0
2
2
1
1
1
1
0
0
0
```

### 9.1.3.3 IM 聚合的两个阶段

通常，`VECTOR GROUP BY` 聚合按顺序处理每个维度，然后处理事实表。

执行 IM 聚合时，数据库按以下步骤进行：

1.  按如下方式依次处理每个维度：

    1.  查找唯一的密集分组键。

    2.  创建键向量。

    3.  创建临时表（`CURSOR DURATION MEMORY`）。

    下图说明了此阶段的步骤，从 DFO 0 中扫描维度表开始，到创建临时表结束。在并行 `GROUP BY` 或连接处理的最简单形式中，数据库在每个 DFO 中处理每个连接或 `GROUP BY`。

    图 9-2 内存聚合的第 1 阶段

    ![alt=图 9-2 的说明如下](../.img/inmem_tgsql_vm_079.png)  
    [“图 9-2 内存聚合的第 1 阶段”的说明](img_text/tgsql_vm_079.zh.md)

2.  处理事实表。

    1.  使用前一阶段创建的键向量处理所有连接和聚合。

    2.  将结果连接回每个临时表。

    [图 9-3](optimizing-in-memory-aggregation.zh.md) 说明了事实表与两个维度连接时的第 2 阶段。在 DFO 0 中，数据库对事实表执行全扫描（full scan），然后使用每个维度的键向量过滤掉不匹配的行。DFO 2 将 DFO 0 的结果与 DFO 1 连接。DFO 4 将 DFO 2 的结果与 DFO 3 连接。

    图 9-3 内存聚合的第 2 阶段

    ![alt=图 9-3 的说明如下](../.img/inmem_tgsql_vm_078.png)  
    [“图 9-3 内存聚合的第 2 阶段”的说明](img_text/tgsql_vm_078.zh.md)

### 9.1.3.4 IM 聚合：示例场景

本节给出了 `VECTOR GROUP BY` 聚合工作原理的概念性示例。

> 注：
>
> 该场景不使用示例模式（sample schema）表，也不显示实际的执行计划（execution plan）。

#### 9.1.3.4.1 星型模式的示例分析查询

此场景中的示例星型模式（star schema）包含 `sales_online` 事实表和两个维度表：`geography` 和 `products`。

`geography` 中的每一行由 `geog_id` 列唯一标识。`products` 中的每一行由 `prod_id` 列唯一标识。`sales_online` 中的每一行由 `geog_id`、`prod_id` 和销售量唯一标识。

表 9-1 geography 表中的示例行

| 国家 | 州 | 城市    | geog\_id |
| ------- | ----- | ------- | -------- |
| USA     | WA    | seattle | 2        |
| USA     | WA    | spokane | 3        |
| USA     | CA    | SF      | 7        |
| USA     | CA    | LA      | 8        |

表 9-2 products 表中的示例行

| 制造商 | 类别 | 子类别 | prod\_id |
| ----- | -------- | ----------- | -------- |
| Acme  | sport    | bike        | 4        |
| Acme  | sport    | ball        | 3        |
| Acme  | electric | bulb        | 1        |
| Acme  | electric | switch      | 8        |

表 9-3 sales\_online 表中的示例行

| prod\_id | geog\_id | 金额 |
| -------- | -------- | ------ |
| 8        | 1        | 100    |
| 9        | 1        | 150    |
| 8        | 2        | 100    |
| 4        | 3        | 110    |
| 2        | 30       | 130    |
| 6        | 20       | 400    |
| 3        | 1        | 100    |
| 1        | 7        | 120    |
| 3        | 8        | 130    |
| 4        | 3        | 200    |

一位经理提出了这样的业务问题：“华盛顿州每个子类别分别在线销售了多少种 Acme 产品？加利福尼亚州又销售了多少种？”为了回答这个问题，对 `sales_online` 事实表的分析查询按如下方式连接 `products` 和 `geography` 维度表：

```
SELECT p.category, p.subcategory, g.country, g.state, SUM(s.amount)
FROM   sales_online s, products p, geography g
WHERE  s.geog_id = g.geog_id 
AND    s.prod_id = p.prod_id
AND    g.state IN ('WA','CA')
AND    p.manuf = 'ACME'
GROUP BY category, subcategory, country, state
```

#### 9.1.3.4.2 第 1 步：为 geography 维度创建键向量和临时表

在此查询的 `VECTOR GROUP BY` 聚合的第一阶段，数据库为华盛顿州或加利福尼亚州各城市中的每个城市/州组合创建一个密集分组键。

在[表 9-6](optimizing-in-memory-aggregation.zh.md)中，`1` 是 `USA,WA` 分组键，`2` 是 `USA,CA` 分组键。

表 9-4 geography 的密集分组键

| 国家 | 州 | 城市    | geog\_id | dense\_gr\_key\_geog |
| ------- | ----- | ------- | -------- | -------------------- |
| USA     | WA    | seattle | 2        | 1                    |
| USA     | WA    | spokane | 3        | 1                    |
| USA     | CA    | SF      | 7        | 2                    |
| USA     | CA    | LA      | 8        | 2                    |

`geography` 表的键向量类似于[表 9-5](optimizing-in-memory-aggregation.zh.md)中最后一列所示的数组。这些值就是 `geography` 的密集分组键。因此，键向量指示 `sales_online` 中的哪些行满足 `geography.state` 过滤条件（在 `CA` 或 `WA` 州进行的销售），以及每一行属于哪个国家/州组（`USA,WA` 组或 `USA,CA` 组）。

表 9-5 在线销售

| prod\_id | geog\_id | 金额 | geography 的键向量 |
| -------- | -------- | ------ | ------------------------ |
| 8        | 1        | 100    | 0                        |
| 9        | 1        | 150    | 0                        |
| 8        | 2        | 100    | 1                        |
| 4        | 3        | 110    | 1                        |
| 2        | 30       | 130    | 0                        |
| 6        | 20       | 400    | 0                        |
| 3        | 1        | 100    | 0                        |
| 1        | 7        | 120    | 2                        |
| 3        | 8        | 130    | 2                        |
| 4        | 3        | 200    | 1                        |

在内部，数据库会创建一个类似于下面的临时表：

```
CREATE TEMPORARY TABLE tt_geography AS
SELECT MAX(country), MAX(state), KEY_VECTOR_CREATE(...) dense_gr_key_geog
FROM   geography
WHERE  state IN ('WA','CA')
GROUP BY country, state
```

[表 9-6](optimizing-in-memory-aggregation.zh.md) 显示了 `tt_geography` 临时表中的行。`USA,WA` 组合的密集分组键为 `1`，`USA,CA` 组合的密集分组键为 `2`。

表 9-6 tt\_geography

| 国家 | 州 | dense\_gr\_key\_geog |
| ------- | ----- | -------------------- |
| USA     | WA    | 1                    |
| USA     | CA    | 2                    |

#### 9.1.3.4.3 第 2 步：为 products 维度创建键向量和临时表

数据库为 Acme 产品的每个不同类别/子类别组合创建一个密集分组键。

例如，在[表 9-7](optimizing-in-memory-aggregation.zh.md)中，`4` 是 Acme 电子开关的密集分组键。

表 9-7 products 表中的示例行

| 制造商 | 类别 | 子类别 | prod\_id | dense\_gr\_key\_prod |
| ----- | -------- | ----------- | -------- | -------------------- |
| Acme  | sport    | bike        | 4        | 1                    |
| Acme  | sport    | ball        | 3        | 2                    |
| Acme  | electric | bulb        | 1        | 3                    |
| Acme  | electric | switch      | 8        | 4                    |

`products` 表的键向量可能类似于[表 9-8](optimizing-in-memory-aggregation.zh.md)中最后一列所示的数组。这些值表示 `products` 的密集分组键。例如，`4` 表示 Acme 电子开关的在线销售。因此，键向量指示 `sales_online` 中的哪些行满足 `products` 过滤条件（Acme 产品的销售）。

表 9-8 键向量

| prod\_id | geog\_id | 金额 | products 的键向量 |
| -------- | -------- | ------ | ----------------------- |
| 8        | 1        | 100    | 4                       |
| 9        | 1        | 150    | 0                       |
| 8        | 2        | 100    | 4                       |
| 4        | 3        | 110    | 1                       |
| 2        | 30       | 130    | 0                       |
| 6        | 20       | 400    | 0                       |
| 3        | 1        | 100    | 2                       |
| 1        | 7        | 120    | 3                       |
| 3        | 8        | 130    | 2                       |
| 4        | 3        | 200    | 1                       |

在内部，数据库会创建一个类似于下面的临时表：

```
CREATE TEMPORTARY TABLE tt_products AS
SELECT MAX(category), MAX(subcategory), KEY_VECTOR_CREATE(...) dense_gr_key_prod
FROM   products
WHERE  manuf = 'ACME'
GROUP BY category, subcategory
```

[表 9-9](optimizing-in-memory-aggregation.zh.md) 显示了此临时表中的行。

表 9-9 tt\_products

| 类别 | 子类别 | dense\_gr\_key\_prod |
| -------- | ----------- | -------------------- |
| sport    | bike        | 1                    |
| sport    | ball        | 2                    |
| electric | bulb        | 3                    |
| electric | switch      | 4                    |

#### 9.1.3.4.4 第 3 步：键向量查询转换

在此阶段，数据库处理事实表。

优化器将原始查询转换为以下访问键向量的等效查询：

```
SELECT KEY_VECTOR_PROD(prod_id),
       KEY_VECTOR_GEOG(geog_id),
       SUM(amount)
FROM   sales_online
WHERE  KEY_VECTOR_PROD_FILTER(prod_id) IS NOT NULL 
AND    KEY_VECTOR_GEOG_FILTER(geog_id) IS NOT NULL 
GROUP BY KEY_VECTOR_PROD(prod_id), KEY_VECTOR_GEOG(geog_id)
```

前面的转换并非内部 SQL 的精确呈现（内部 SQL 要复杂得多），而是一种旨在说明基本概念的概念性表示。

#### 9.1.3.4.5 第 4 步：从事实表中过滤行

此阶段获取每个分组键组合的销售量。

数据库使用键向量从事实表中过滤掉不需要的行。在[表 9-10](optimizing-in-memory-aggregation.zh.md)中，前三列表示 `sales_online` 表。后两列提供 `geography` 和 `products` 表的密集分组键。

表 9-10 sales\_online 表的密集分组键

| prod\_id | geog\_id | 金额 | dense\_gr\_key\_prod | dense\_gr\_key\_geog |
| -------- | -------- | ------ | -------------------- | -------------------- |
| 7        | 1        | 100    | 4                    |                      |
| 9        | 1        | 150    |                      |                      |
| 8        | 2        | 100    | 4                    | 1                    |
| 4        | 3        | 110    | 1                    | 1                    |
| 2        | 30       | 130    |                      |                      |
| 6        | 20       | 400    |                      |                      |
| 3        | 1        | 100    | 2                    |                      |
| 1        | 7        | 120    | 3                    | 2                    |
| 3        | 8        | 130    | 2                    | 2                    |
| 4        | 3        | 200    | 1                    | 1                    |

如[表 9-11](optimizing-in-memory-aggregation.zh.md)所示，数据库仅从 `sales_online` 中检索两个密集分组键均为非空值的行，这些行表示满足所有过滤条件的行。

表 9-11 从 sales\_online 表中过滤出的行

| geog\_id | prod\_id | 金额 | dense\_gr\_key\_prod | dense\_gr\_key\_geog |
| -------- | -------- | ------ | -------------------- | -------------------- |
| 2        | 8        | 100    | 4                    | 1                    |
| 3        | 4        | 110    | 1                    | 1                    |
| 3        | 4        | 200    | 1                    | 1                    |
| 7        | 1        | 120    | 3                    | 2                    |
| 8        | 3        | 130    | 2                    | 2                    |

#### 9.1.3.4.6 第 5 步：使用数组进行聚合

数据库使用多维数组来执行聚合。

在[表 9-12](optimizing-in-memory-aggregation.zh.md)中，`geography` 分组键是水平的，`products` 分组键是垂直的。数据库将每个密集分组键组合交集处的值相加。例如，对于 `geography` 分组键 `1` 与 `products` 分组键 `1` 的交集，`110` 与 `200` 之和为 `310`。

表 9-12 聚合数组

| dgkp/dgkg | 1         | 2     |
| --------- | --------- | ----- |
| 1         | `110,200` |       |
| 2         |           | `130` |
| 3         |           | `120` |
| 4         | `100`     |       |

#### 9.1.3.4.7 第 6 步：连接回临时表

在处理的最后阶段，数据库使用密集分组键将行连接回临时表，以获取地区和类别的名称。

结果如下所示：

```
CATEGORY SUBCATEGORY COUNTRY STATE AMOUNT
-------- ----------- ------- ----- ------
electric bulb        USA     CA    120
electric switch      USA     WA    100
sport    ball        USA     CA    130
sport    bike        USA     WA    310
```

## 9.1.4 IM 聚合的控制

IM 聚合（IM aggregation）与优化器（optimizer）集成在一起。

无需任何新的 SQL 或初始化参数。IM 聚合不需要额外的索引、外键或维度。

要手动控制 IM 聚合，可以使用以下成对的提示（hint）：

-   查询块提示（query block hint）

    `VECTOR_TRANSFORM` 在指定查询块上启用向量转换（vector transformation），无论成本如何。`NO_VECTOR_TRANSFORM` 在指定查询块上禁用向量转换。

-   表提示（table hint）

    可以使用以下成对的提示：

    -   `VECTOR_TRANSFORM_FACT` 将指定的 `FROM` 表达式包含在由向量转换生成的事实表（fact table）中。`NO_VECTOR_TRANSFORM_FACT` 将指定的 `FROM` 表达式从由向量转换生成的事实表中排除。

    -   `VECTOR_TRANSFORM_DIMS` 将指定的 `FROM` 表达式包含在由向量转换生成的已启用维度中。`NO_VECTOR_TRANSFORM_DIMS` 将指定的 `FROM` 表达式从由向量转换生成的已启用维度中排除。

> 另请参阅：
>
> [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF00219) 以了解有关 `VECTOR_TRANSFORM_FACT` 和 `VECTOR_TRANSFORM_DIMS` 提示的更多信息

## 9.1.5 内存聚合：示例

在本示例中，业务问题是"每个日历年度中每个类别的产品售出了多少？"

编写以下查询，该查询连接 `times`、`products` 和 `sales` 表：

```
SELECT t.calendar_year, p.prod_category, SUM(quantity_sold)
FROM   times t, products p, sales s
WHERE  t.time_id = s.time_id
AND    p.prod_id = s.prod_id
GROUP BY t.calendar_year, p.prod_category;
```

示例 9-3 VECTOR GROUP BY 执行计划

以下示例显示了当前游标中包含的执行计划（execution plan）。步骤 4 和 8 显示了维度表 `times` 和 `products` 的键向量（key vector）的创建。步骤 17 和 18 显示了先前创建的键向量的使用。步骤 15 显示了 `VECTOR GROUP BY` 操作。

```
----------------------------------------------------------
Execution Plan
----------------------------------------------------------
Plan hash value: 2093829546

------------------------------------------------------------------------------------------------------------------
|Id| Operation                               | Name                   |Rows|Bytes|Cost(%CPU)|Time |Pstart| Pstop |
------------------------------------------------------------------------------------------------------------------
|0 |SELECT STATEMENT                         |                        | 18 | 1116|302(90)|0:00:01|       |       |
|1 | TEMP TABLE TRANSFORMATION               |                        |    |     |       |       |       |       |
|2 |  LOAD AS SELECT (CURSOR DURATION MEMORY)|SYS_TEMP_0FD9D6608_F6A13|    |     |       |       |       |       |
|3 |   HASH GROUP BY                         |                        |  5 |  80 | 3 (67)|0:00:01|       |       |
|4 |    KEY VECTOR CREATE BUFFERED           | :KV0000                |  5 |  80 | 2 (50)|0:00:01|       |       |
|5 |     TABLE ACCESS INMEMORY FULL          | TIMES                  |1826|21912| 2 (50)|0:00:01|       |       |
|6 |  LOAD AS SELECT (CURSOR DURATION MEMORY)|SYS_TEMP_0FD9D6607_F6A13|    |     |       |       |       |       |
|7 |   HASH GROUP BY                         |                        |  5 | 125 | 2 (50)|0:00:01|       |       |
|8 |    KEY VECTOR CREATE BUFFERED           | :KV0001                |  5 | 125 | 1  (0)|0:00:01|       |       |
|9 |     TABLE ACCESS INMEMORY FULL          | PRODUCTS               | 72 |1512 | 1  (0)|0:00:01|       |       |
|10|  HASH GROUP BY                          |                        | 18 |1116 |297(91)|0:00:01|       |       |
|11|   HASH JOIN                             |                        | 18 |1116 |296(91)|0:00:01|       |       |
|12|    HASH JOIN                            |                        | 18 | 666 |294(91)|0:00:01|       |       |
|13|     TABLE ACCESS FULL                   |SYS_TEMP_0FD9D6608_F6A13|  5 |  80 | 2  (0)|0:00:01|       |       |
|14|     VIEW                                | VW_VT_0737CF93         | 18 | 378 |291(92)|0:00:01|       |       |
|15|      VECTOR GROUP BY                    |                        | 18 | 414 |291(92)|0:00:01|       |       |
|16|       HASH GROUP BY                     |                        | 18 | 414 |291(92)|0:00:01|       |       |
|17|        KEY VECTOR USE                   | :KV0000                |918K| 20M |285(92)|0:00:01|       |       |
|18|         KEY VECTOR USE                  | :KV0001                |918K| 16M |284(92)|0:00:01|       |       |
|19|          PARTITION RANGE ITERATOR       |                        |918K| 13M |282(92)|0:00:01|:KV0000|:KV0000|
|20|           TABLE ACCESS INMEMORY FULL    | SALES                  |918K| 13M |282(92)|0:00:01|:KV0000|:KV0000|
|21|    TABLE ACCESS FULL                    |SYS_TEMP_0FD9D6607_F6A13|  5 | 125 | 2  (0)|0:00:01|       |       |
------------------------------------------------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------

11 - access("ITEM_9"=INTERNAL_FUNCTION("C0"))
12 - access("ITEM_8"=INTERNAL_FUNCTION("C0"))
20 - inmemory(SYS_OP_KEY_VECTOR_FILTER("S"."PROD_ID",:KV0001) AND SYS_OP_KEY_VECTOR_FILTER("S"."TIME_ID",:KV0000))
       filter(SYS_OP_KEY_VECTOR_FILTER("S"."PROD_ID",:KV0001) AND SYS_OP_KEY_VECTOR_FILTER("S"."TIME_ID",:KV0000))

Note
-----
   - vector transformation used for this statement

Statistics
----------------------------------------------------------
         26  recursive calls
         13  db block gets
        124  consistent gets
         67  physical reads
       2200  redo size
       1454  bytes sent via SQL*Net to client
        634  bytes received via SQL*Net from client
          3  SQL*Net roundtrips to/from client
          2  sorts (memory)
          0  sorts (disk)
         20  rows processed
```

# 9.2 优化内存算术运算

内存优化算术运算（In-Memory Optimized Arithmetic）使用优化的 `NUMBER` 格式，利用 SIMD 硬件进行快速计算。

## 9.2.1 关于内存优化算术运算

内存优化 `NUMBER` 格式支持利用 SIMD 硬件进行快速计算。

对于使用 `QUERY LOW` 压缩的表，`NUMBER` 列使用一种优化的格式进行编码，该格式支持在硬件中进行原生计算。SIMD 向量处理使简单聚合、`GROUP BY` 聚合和算术运算能够显著受益。性能提升取决于聚合在算术计算上花费的时间。某些聚合的性能提升最高可达 9 倍。

并非查询处理引擎中的所有行源（row source）都支持内存优化数字格式。因此，IM 列存储必须同时存储传统的 Oracle Database `NUMBER` 数据类型和内存优化数字类型。这种双重存储会增加空间开销，有时高达 15%。

> 另请参阅：
>
> "[估算 IM 列存储所需大小](enabling-the-im-column-store.zh.md)"

## 9.2.2 启用和禁用内存优化算术运算

通过将初始化参数 `INMEMORY_OPTIMIZED_ARITHMETIC` 设置为 `DISABLE`（默认值）或 `ENABLE` 来控制该功能。

当设置为 `ENABLE` 时，Oracle Database 对使用 `FOR QUERY LOW` 压缩的表中的 `NUMBER` 列使用内存优化编码。当设置为 `DISABLE` 时，数据库不使用优化编码。

从 `ENABLE` 切换到 `DISABLE` 不会立即删除现有 IMCU（In-Memory Compression Unit，内存压缩单元）的优化数字编码。相反，当 IM 列存储重新填充（repopulate）IMCU 时，新的 IMCU 不使用优化编码。

要启用和禁用内存优化算术运算：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。

2.  使用 `ALTER SYSTEM` 语句指定 `INMEMORY_OPTIMIZED_ARITHMETIC`。

    以下示例启用内存优化算术运算：

    ```
    ALTER SYSTEM SET INMEMORY_OPTIMIZED_ARITHMETIC = 'ENABLE' SCOPE=BOTH;
    ```

> 另请参阅：
>
> [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN-GUID-7321D23C-A75B-4830-9375-99E5B06E06EB) 以了解有关 `INMEMORY_OPTIMIZED_ARITHMETIC` 初始化参数的更多信息
