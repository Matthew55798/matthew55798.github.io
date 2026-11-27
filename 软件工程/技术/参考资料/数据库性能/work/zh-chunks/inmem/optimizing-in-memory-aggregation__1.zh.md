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
