**连接组（join group）** 是用户创建的一种数据字典对象，其中列出了一个或多个可以进行有意义连接的列。

本章包含以下主题：

# 8.1 关于内存连接（In-Memory Joins）

连接是数据仓库工作负载的重要组成部分。当被连接的表存储在内存中时，内存列存储（IM 列存储，In-Memory Column Store）可提升连接的性能。

由于扫描和连接处理速度更快，复杂的多表连接和使用 Bloom 过滤器（Bloom filter）的简单连接都可从 IM 列存储中获益。在数据仓库环境中，最常用的连接涉及一个事实表（fact table）和一个或多个维度表（dimension table）。

当表填充（populate）到 IM 列存储中时，以下连接运行得更快：

-   适合使用 Bloom 过滤器的连接
    
-   多个小维度表与一个事实表的连接
    
-   具有主键-外键关系的两个表之间的连接
    

# 8.2 关于连接组（Join Groups）

启用 IM 列存储后，数据库可以使用连接组来优化存储在 IM 列存储中的表的连接。

连接组是一组列，一组表经常基于这些列进行连接。该列集合包含一个或多个列，最多为 255 列。表集合包含一个或多个内部表。不支持外部表。

连接组中的列可以位于相同或不同的表中。例如，如果 `sales` 表和 `times` 表经常基于 `time_id` 列进行连接，则您可以为 `(times(time_id), sales(time_id))` 创建连接组。如果 `employees` 表经常基于 `employee_id` 列与自身连接，则连接组可以是 `(employees(employee_id))`。

> 注意：
> 
> 同一列不能成为多个连接组的成员。

创建连接组时，数据库会使连接组中引用的表的当前内存（In-Memory）内容失效。随后的[重新填充（repopulation）](glossary.zh.md)会使数据库使用[公共字典（common dictionary）](glossary.zh.md)对表的 IMCU（内存压缩单元，In-Memory Compression Unit）重新编码。因此，Oracle 建议您先创建连接组，然后再填充表。

使用 `CREATE INMEMORY JOIN GROUP` 语句创建连接组。要向连接组添加列或从中删除列，请使用 `ALTER INMEMORY JOIN GROUP` 语句。使用 `DROP INMEMORY JOIN GROUP` 语句删除连接组。

> 注意：
> 
> 在 Oracle Active Data Guard（活动数据卫士）中，备用数据库（standby database）会忽略连接组定义。备用数据库不使用公共字典，执行查询时就像连接组不存在一样。

示例 8-1 创建连接组

此示例创建一个名为 `deptid_jg` 的连接组，其中包含 `hr.employees` 表和 `hr.departments` 表中的 `department_id` 列。

```
CREATE INMEMORY JOIN GROUP deptid_jg (hr.employees(department_id),hr.departments(department_id));
```

# 8.3 连接组的用途

在某些查询中，连接组可以消除解压缩列值和计算列值哈希所带来的性能开销。

如果没有连接组，当优化器（optimizer）使用哈希连接（hash join）但无法使用 Bloom 过滤器，或者 Bloom 过滤器无法有效过滤行时，数据库必须解压缩 IMCU 并使用开销昂贵的哈希连接。为了说明此问题，假设星型模式（star schema）具有一个 `sales` 事实表和一个 `vehicles` 维度表。以下查询连接这些表，但不过滤输出，这意味着数据库无法使用 Bloom 过滤器：

```
SELECT v.year, v.name, s.sales_price
FROM   vehicles v, sales s
WHERE  v.name = s.name;
```

下图说明了数据库如何连接这两个数据集。

图 8-1 无连接组的哈希连接

![alt=图 8-1 的说明如下](.img/inmem_inmem_3v_004.png)  
["图 8-1 无连接组的哈希连接"的说明](img_text/inmem_3v_004.zh.md)

数据库按以下方式执行哈希连接：

1.  扫描 `vehicles` 表，解压缩满足谓词（predicate）的行（在本例中，由于不存在过滤器，所有行都满足谓词），并将这些行发送到哈希连接
    
2.  基于解压缩后的行在程序全局区（PGA）中构建哈希表
    
3.  扫描 `sales` 表并应用任何过滤器（在本例中，查询未指定过滤器）
    
4.  处理来自 IMCU 的匹配行，然后将这些行发送到连接
    
    当哈希连接可以消费来自探测端（probe side）（在本例中为 `sales` 表）的行集时，表扫描发送的行集采用压缩形式。根据是利用本地字典（local dictionary）还是连接组从构建端（build side）查找匹配行，哈希连接要么解压缩这些行，要么保持其未压缩状态。
    
5.  使用连接列（在本例中为车辆名称）探测哈希表
    

如果 `v.name` 列和 `s.name` 列上存在连接组，则数据库可以使上述步骤更高效，从而消除解压缩和过滤开销。连接组的优势如下：

-   数据库对压缩数据进行操作。
    
-   数据库避免了在连接键上计算哈希以及探测哈希表，这些操作需要比较探测行和哈希行的连接键。
    
    当存在连接组时，数据库会在[公共字典](glossary.zh.md)中为每个连接列值存储代码。数据库使用字典代码构建连接组数组（join group array）。每个数组元素都指向存储在哈希区（通常是 PGA 内存）中的构建端行。在探测期间，每个探测行都有一个与连接键关联的代码。数据库使用此代码搜索数组，以确定数组元素中是否存在指针。如果存在指针，则表示匹配；否则，表示不匹配。
    
-   字典代码是密集的并且具有固定长度，这使得它们在空间上更高效。
    
-   在无法使用 Bloom 过滤器的情况下，有时仍可以使用连接组来优化查询。
    

# 8.4 连接组的工作原理

在连接组中，数据库使用相同的公共字典压缩连接组中的所有列。

## 8.4.1 连接组如何使用公共字典

**公共字典（common dictionary）** 是一组表级、特定于实例的字典代码。

当在基础列上定义连接组时，数据库会在 IM 列存储中自动创建公共字典。公共字典使连接列能够共享相同的字典代码。

公共字典提供以下优势：

-   使用公共字典中的代码对本地字典中的值进行编码，这提供了压缩并提高了 IMCU 的缓存效率
    
-   使连接能够使用字典代码构建和探测哈希连接期间使用的数据结构
    
-   使优化器能够获取统计信息，例如基数（cardinality）、列值分布等
    

下图说明了与在 `sales.name` 和 `vehicles.name` 列上创建的连接组相对应的公共字典。

图 8-2 连接组的公共字典

![alt=图 8-2 的说明如下](.img/inmem_inmem_pb_001a.png)  
["图 8-2 连接组的公共字典"的说明](img_text/inmem_pb_001a.zh.md)

当数据库使用公共字典时，每个 CU（压缩单元，compression unit）的本地字典不存储原始值：`AUDI`、`BMW`、`CADILLAC`、`FORD` 等。相反，本地字典存储对公共字典中所存值的引用。例如，本地字典可能为 `Audi` 存储值 `101`，为 `BMW` 存储值 `220`。公共字典可能为 `Audi` 存储值 `0`，为 `BMW` 存储值 `1`。本地字典中的 `101`（AUDI）是指向公共字典中 `0`（AUDI）的指针。

## 8.4.2 连接组如何优化扫描

关键的优化是基于公共字典代码而不是列值进行连接，从而避免为连接使用哈希表。

考虑以下查询，该查询使用连接组在 `name` 列上连接 `vehicles` 表和 `sales` 表：

```
SELECT v.year, v.name, s.sales_price
FROM   vehicles v, sales s
WHERE  v.name = s.name
AND    v.name IN ('Audi', 'BMW', 'Porsche', 'VW');
```

下图说明了连接如何从为连接组创建的公共字典中获益。

图 8-3 带连接组的哈希连接

![alt=图 8-3 的说明如下](.img/inmem_inmem_3v_005.png)  
["图 8-3 带连接组的哈希连接"的说明](img_text/inmem_3v_005.zh.md)

如上图所示，数据库按以下方式对压缩数据执行哈希连接：

1.  扫描 `vehicles` 表，并将字典代码（而非原始列值）发送到哈希连接：`0`（Audi）、`1`（BMW）、`2`（Cadillac）等
    
2.  在 PGA 中构建不同的公共字典代码数组
    
3.  扫描 `sales` 表并应用任何过滤器（在本例中，过滤器仅针对德国汽车）
    
4.  以压缩格式将匹配行发送到连接
    
5.  在数组中查找相应的值，而不是探测哈希表，从而避免在连接键列上计算哈希函数的需要
    

在此示例中，`vehicles` 表只有 7 行。`vehicles.name` 列具有以下值：

```
Audi
BMW
Cadillac
Ford
Porsche
Tesla
VW
```

公共字典为每个不同的值分配一个字典代码。从概念上讲，公共字典如下所示：

```
Audi     0
BMW      1
Cadillac 2
Ford     3
Porsche  4
Tesla    5
VW       6
```

数据库扫描 `vehicles.name`，从第一个 IMCU 中的第一个字典代码开始，到最后一个 IMCU 中的最后一个代码结束。对于与过滤器（仅德国汽车）匹配的每一行，它存储 `1`，对于与过滤器不匹配的每一行，它存储 `0`。从概念上讲，数组可能如下所示：

```
array[0]: 1
array[1]: 1
array[2]: 0
array[3]: 0
array[4]: 1
array[5]: 0
array[6]: 1
```

数据库现在扫描 `sales` 事实表。为简化此示例，假设 `sales` 表只有 6 行。数据库按以下方式扫描这些行（每个值的公共字典代码显示在括号中）：

```
Cadillac (2)
Cadillac (2)
BMW      (1)
Ford     (3)
Audi     (0)
Tesla    (5)
```

然后，数据库遍历 `vehicles.name` 数组以查找匹配项。如果某行匹配，则数据库将匹配行连同其关联的公共字典代码一起发送，并从 `vehicles.name` 和 `sales.name` 的 IMCU 中检索相应的列值：

```
2  -> array[2] is 0, so no join
2  -> array[2] is 0, so no join
1  -> array[1] is 1, so join
3  -> array[3] is 0, so no join
0  -> array[0] is 1, so join
5  -> array[5] is 0, so no join
```

# 8.5 哈希连接何时使用公共字典编码

基于连接组中列的连接通常会获得性能提升。

创建连接组时，数据库会执行以下操作：

-   缓存连接键列的字典值哈希
    
-   缓存连接键列的 `NUMBER` 数据的二进制表示形式
    
-   使用相同的公共字典对列进行编码
    

基于连接组中列的连接始终使用前两种优化来提高性能。例如，如果优化器选择哈希连接，则查询使用缓存的哈希值来探测 Bloom 过滤器。如果查询使用 IM 聚合连接（IM aggregation join），则查询使用缓存的二进制数来索引键向量（key vector）。

哈希连接可能使用也可能不使用字典编码。当哈希连接的至少一列中存在字典编码时，查询可以通过以下方式利用这些编码：

-   连接组感知的哈希连接（join group-aware hash join）
    
    在运行时，哈希连接中的两列都携带公共字典编码数据。执行计划（execution plan）必须显示不带任何分发的并行哈希连接计划（即哈希连接两侧均不涉及分发），或者串行哈希连接计划。
    
-   编码感知的哈希连接（encoding-aware hash join）
    
    在运行时，哈希连接中的一个事实表列携带字典编码数据。执行计划必须显示不带任何分发的并行哈希连接计划（即哈希连接右侧不涉及分发），或者串行哈希连接计划。在某些情况下，如果公共字典具有较好的压缩率，并且并行哈希连接计划无法利用连接组感知的哈希连接（例如，在并行广播-无（broadcast-none）计划中），则查询可以对公共字典使用编码感知的哈希连接。
    

在 SQL Monitor 报告中，以下字段显示字典使用情况：`Columnar Encodings Observed`（观察到的列式编码）和 `Columnar Encodings Leveraged`（利用的列式编码）。这些统计信息是累积的。在并行哈希连接中，这些字段汇总了执行行源（row source）所涉及的所有从属进程（slave process）收集到的统计信息。在 IMCU 中本地字典的上下文中，这些统计信息显示从右侧子行源观察到的编码 ID 数量以及连接所利用的编码数量。如果单进程上的哈希连接利用了公共字典，则 `Columnar Encodings Leveraged` 显示连接中利用的编码数量。

下表说明了 `Columnar Encodings Observed` 和 `Columnar Encodings Leveraged` 的可能取值，以及这些组合的含义。

表 8-1 SQL Monitor 报告中的连接组使用情况

| Columnar Encodings Observed | Columnar Encodings Leveraged | 是否使用了编码感知的哈希连接？ | 是否使用了连接组感知的哈希连接？ |
| --------------------------- | ---------------------------- | ------------------------------ | -------------------------------- |
| 不存在                      | 不存在                       | 否                             | 否                               |
| 正值                        | 不存在                       | 否                             | 否                               |
| 正值                        | 正值                         | 是                             | 否                               |
| 不存在                      | 正值                         | 否                             | 是                               |

例如，如果报告显示 `Columnar Encodings Leveraged` 字段的值为 `4`（例如，因为并行度为 4），但 `Columnar Encodings Observed` 字段缺失，则说明查询为哈希连接利用了连接组。如果 `Columnar Encodings Observed` 字段的值为 `4`，但 `Columnar Encodings Leveraged` 字段缺失，则说明字典编码存在，但查询未使用它们。

多种因素可能会阻止查询采用编码感知的哈希连接。这些因素包括：

-   公共字典的压缩率不理想。
    
-   查询观察到太多从表扫描传递过来的不含公共字典的行集。
    
-   构建端的行长度太大。
    
-   构建端的行无法容纳到 PGA 内存中。
    
-   构建端存在重复的连接键。
    

> 另请参阅：
> 
> "[监视连接组使用情况](optimizing-queries-with-join-groups.zh.md)"

# 8.6 创建连接组

使用 `CREATE INMEMORY JOIN GROUP` 语句定义连接组。

适合创建连接组的候选列是经常在连接谓词中成对出现的列。典型示例包括连接事实表和维度表的列，或者将表与自身连接的列。

`CREATE INMEMORY JOIN GROUP` 语句会立即定义连接组，这意味着其元数据在数据字典中可见。数据库不会立即构建公共字典。相反，数据库会在连接组中引用的表下次填充或重新填充到 IM 列存储中时构建公共字典。

指导原则

创建、修改或删除连接组通常会使连接组中引用的所有基础表失效。因此，Oracle 建议您在最初填充表之前创建连接组。

要创建连接组，请执行以下操作：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有所需权限的用户身份登录数据库。
    
2.  使用以下形式的语句创建连接组：
    
    ```
    CREATE INMEMORY JOIN GROUP join_group_name ( table1(col1), table2(col2) );
    ```
    
    例如，以下语句创建一个名为 `sales_products_jg` 的连接组：
    
    ```
    CREATE INMEMORY JOIN GROUP sales_products_jg (sales(prod_id), products(prod_id));
    ```
    
3.  可选：通过查询数据字典查看连接组定义（包含示例输出）：
    
    ```
    COL JOINGROUP_NAME FORMAT a18
    COL TABLE_NAME FORMAT a8
    COL COLUMN_NAME FORMAT a7
    
    SELECT JOINGROUP_NAME, TABLE_NAME, COLUMN_NAME, GD_ADDRESS 
    FROM   DBA_JOINGROUPS;
    
    JOINGROUP_NAME     TABLE_NA COLUMN_ GD_ADDRESS
    ------------------ -------- ------- ----------------
    SALES_PRODUCTS_JG  SALES    PROD_ID 00000000A142AE50
    SALES_PRODUCTS_JG  PRODUCTS PROD_ID 00000000A142AE50
    ```
    
4.  填充连接组中引用的表，或者如果这些表当前已填充，则重新填充它们。
    

示例 8-2 使用连接组优化查询

在此示例中，您以 `SYSTEM` 身份登录数据库，然后在 `sales` 和 `products` 的 `prod_id` 列上创建连接组，这些表尚未填充到 IM 列存储中：

```
CREATE INMEMORY JOIN GROUP 
  sh.sales_products_jg (sh.sales(prod_id), sh.products(prod_id));
```

您启用 `sh.sales` 表和 `sh.products` 表以填充到 IM 列存储中：

```
ALTER TABLE sh.sales INMEMORY;
ALTER TABLE sh.products INMEMORY;
```

以下查询指示这些表尚未填充到 IM 列存储中（包含示例输出）：

```
COL OWNER FORMAT a3
COL NAME FORMAT a10
COL STATUS FORMAT a20

SELECT OWNER, SEGMENT_NAME NAME,
       POPULATE_STATUS STATUS
FROM   V$IM_SEGMENTS;

no rows selected
```

查询这两个表以将它们填充到 IM 列存储中：

```
SELECT /*+ FULL(s) NO_PARALLEL(s) */ COUNT(*) FROM sh.sales s;
SELECT /*+ FULL(p) NO_PARALLEL(p) */ COUNT(*) FROM sh.products p;
```

以下查询指示这些表现在已填充到 IM 列存储中（包含示例输出）：

```
COL OWNER FORMAT a3
COL NAME FORMAT a10
COL PARTITION FORMAT a13
COL STATUS FORMAT a20

SELECT OWNER, SEGMENT_NAME NAME, PARTITION_NAME PARTITION,
       POPULATE_STATUS STATUS, BYTES_NOT_POPULATED
FROM   V$IM_SEGMENTS;

OWN NAME       PARTITION     STATUS               BYTES_NOT_POPULATED
--- ---------- ------------- -------------------- -------------------
SH  SALES      SALES_Q3_1998 COMPLETED            0
SH  SALES      SALES_Q4_2001 COMPLETED            0
SH  SALES      SALES_Q4_1999 COMPLETED            0
SH  PRODUCTS                 COMPLETED            0
SH  SALES      SALES_Q1_2001 COMPLETED            0
SH  SALES      SALES_Q1_1999 COMPLETED            0
SH  SALES      SALES_Q2_2000 COMPLETED            0
SH  SALES      SALES_Q2_1998 COMPLETED            0
SH  SALES      SALES_Q3_2001 COMPLETED            0
SH  SALES      SALES_Q3_1999 COMPLETED            0
SH  SALES      SALES_Q4_2000 COMPLETED            0
SH  SALES      SALES_Q4_1998 COMPLETED            0
SH  SALES      SALES_Q1_2000 COMPLETED            0
SH  SALES      SALES_Q1_1998 COMPLETED            0
SH  SALES      SALES_Q2_2001 COMPLETED            0
SH  SALES      SALES_Q2_1999 COMPLETED            0
SH  SALES      SALES_Q3_2000 COMPLETED            0
```

查询 `DBA_JOINGROUPS` 以获取有关连接组的信息（包含示例输出）：

```
COL JOINGROUP_NAME FORMAT a18
COL TABLE_NAME FORMAT a8
COL COLUMN_NAME FORMAT a7

SELECT JOINGROUP_NAME, TABLE_NAME, COLUMN_NAME, GD_ADDRESS 
FROM   DBA_JOINGROUPS;

JOINGROUP_NAME     TABLE_NA COLUMN_ GD_ADDRESS
------------------ -------- ------- ----------------
SALES_PRODUCTS_JG  SALES    PROD_ID 00000000A142AE50
SALES_PRODUCTS_JG  PRODUCTS PROD_ID 00000000A142AE50
```

上述输出显示，连接组 `sales_products_jg` 基于相同的公共字典地址进行连接。

> 另请参阅：
> 
> -   有关 `CREATE INMEMORY JOIN GROUP` 语句的信息，请参见 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF-GUID-87CA7034-4F80-4D46-8EE1-5CC865C2D676)
>     
> -   有关 `DBA_JOINGROUPS` 视图的信息，请参见 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-285814BC-3BE0-47DA-8832-779229D5A93A)
