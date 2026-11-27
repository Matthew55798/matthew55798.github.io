## 连接因式分解（Join Factorization）

在称为**连接因式分解（join factorization）**的基于成本的转换中，优化器（optimizer）可以对 `UNION ALL` 查询各分支中的公共计算进行因式分解。

### 连接因式分解的目的

`UNION ALL` 查询在数据库应用中很常见，尤其是在数据集成应用中。

通常，`UNION ALL` 查询中的各分支会引用相同的基础表。如果没有连接因式分解，优化器会独立评估 `UNION ALL` 查询的每个分支，这会导致重复处理，包括数据访问和连接。连接因式分解转换可以在 `UNION ALL` 各分支之间共享公共计算。避免对大型基础表进行额外扫描可以带来巨大的性能提升。

### 连接因式分解的工作原理

连接因式分解可以对多个表以及来自两个以上 `UNION ALL` 分支的表进行因式分解。

连接因式分解最好通过示例来说明。

示例 5-10 UNION ALL 查询

以下查询展示了涉及四个表（`t1`、`t2`、`t3` 和 `t4`）以及两个 `UNION ALL` 分支的查询：

```
SELECT t1.c1, t2.c2
FROM   t1, t2, t3
WHERE  t1.c1 = t2.c1 
AND    t1.c1 > 1
AND    t2.c2 = 2
AND    t2.c2 = t3.c2 
UNION ALL
SELECT t1.c1, t2.c2
FROM   t1, t2, t4
WHERE  t1.c1 = t2.c1 
AND    t1.c1 > 1
AND    t2.c3 = t4.c3
```

在上述查询中，表 `t1` 出现在两个 `UNION ALL` 分支中，过滤谓词 `t1.c1 > 1` 和连接谓词 `t1.c1 = t2.c1` 也是如此。如果不进行任何转换，数据库必须对表 `t1` 执行两次扫描和过滤，每个分支各一次。

示例 5-11 因式分解后的查询

以下查询使用连接因式分解来转换[示例 5-10](query-transformations.zh.md)中的查询。

```
SELECT t1.c1, VW_JF_1.item_2
FROM   t1, (SELECT t2.c1 item_1, t2.c2 item_2
            FROM   t2, t3
            WHERE  t2.c2 = t3.c2 
            AND    t2.c2 = 2                 
            UNION ALL
            SELECT t2.c1 item_1, t2.c2 item_2
            FROM   t2, t4 
            WHERE  t2.c3 = t4.c3) VW_JF_1
WHERE  t1.c1 = VW_JF_1.item_1 
AND    t1.c1 > 1
```

在此情况下，由于表 `t1` 被因式分解，数据库只对 `t1` 执行一次表扫描和过滤。如果 `t1` 很大，那么这种因式分解可以避免两次扫描和过滤 `t1` 所带来的巨大性能开销。

> 注：
> 
> 如果 `UNION ALL` 查询中的分支使用了 `DISTINCT` 函数的子句，则连接因式分解不适用。

### 因式分解与连接顺序：场景

连接因式分解可以为连接顺序创造更多可能性。

示例 5-12 涉及五个表的查询

在以下查询中，视图 `V` 与[示例 5-10](query-transformations.zh.md)中的查询相同：

```
SELECT *
FROM   t5, (SELECT t1.c1, t2.c2
            FROM   t1, t2, t3
            WHERE  t1.c1 = t2.c1 
            AND    t1.c1 > 1 
            AND    t2.c2 = 2 
            AND    t2.c2 = t3.c2 
            UNION ALL
            SELECT t1.c1, t2.c2
            FROM   t1, t2, t4
            WHERE  t1.c1 = t2.c1 
            AND    t1.c1 > 1 
            AND    t2.c3 = t4.c3) V
WHERE  t5.c1 = V.c1
```

在连接因式分解之前，数据库必须先连接 `t1`、`t2` 和 `t3`，然后再与 `t5` 连接。

示例 5-13 从视图 V 中对 t1 进行因式分解

如果连接因式分解将 `t1` 从视图 `V` 中因式分解出来，如下面的查询所示，则数据库可以将 `t1` 与 `t5` 连接。：

```
SELECT *
FROM   t5, ( SELECT t1.c1, VW_JF_1.item_2
             FROM   t1, (SELECT t2.c1 item_1, t2.c2 item_2
                         FROM   t2, t3
                         WHERE  t2.c2 = t3.c2
                         AND    t2.c2 = 2
                         UNION ALL
                         SELECT t2.c1 item_1, t2.c2 item_2
                         FROM   t2, t4
                         WHERE  t2.c3 = t4.c3) VW_JF_1 
             WHERE  t1.c1 = VW_JF_1.item_1 
             AND    t1.c1 > 1 )
WHERE  t5.c1 = V.c1
```

上述查询转换开启了新的连接顺序。然而，连接因式分解会施加特定的连接顺序。例如，在上述查询中，表 `t2` 和 `t3` 出现在视图 `VW_JF_1` 中 `UNION ALL` 查询的第一个分支中。数据库必须先连接 `t2` 与 `t3`，然后才能与 `t1` 连接，而 `t1` 并未在 `VW_JF_1` 视图中定义。所施加的连接顺序不一定是最佳连接顺序。因此，优化器使用基于成本的转换框架来执行连接因式分解。优化器计算有连接因式分解和无连接因式分解的计划成本，然后选择成本最低的计划。

示例 5-14 移除视图定义后从视图 V 中对 t1 进行因式分解

以下查询与[示例 5-13](query-transformations.zh.md)中的查询相同，但移除了视图定义，以便更容易看出因式分解：

```
SELECT *
FROM   t5, (SELECT t1.c1, VW_JF_1.item_2
            FROM   t1, VW_JF_1
            WHERE  t1.c1 = VW_JF_1.item_1
            AND    t1.c1 > 1)
WHERE  t5.c1 = V.c1
```

### 外连接的因式分解：场景

数据库支持对外连接、反连接（antijoin）和半连接（semijoin）进行连接因式分解，但仅限于此类连接中的右侧表。

例如，连接因式分解可以通过对 `t2` 进行因式分解来转换以下 `UNION ALL` 查询：

```
SELECT t1.c2, t2.c2
FROM   t1, t2
WHERE  t1.c1 = t2.c1(+) 
AND    t1.c1 = 1
UNION ALL
SELECT t1.c2, t2.c2
FROM   t1, t2
WHERE  t1.c1 = t2.c1(+) 
AND    t1.c1 = 2
```

以下示例展示了该转换。表 `t2` 现在不再出现在子查询的 `UNION ALL` 分支中。

```
SELECT VW_JF_1.item_2, t2.c2
FROM   t2, (SELECT t1.c1 item_1, t1.c2 item_2
            FROM   t1
            WHERE  t1.c1 = 1
            UNION ALL
            SELECT t1.c1 item_1, t1.c2 item_2
            FROM   t1
            WHERE  t1.c1 = 2) VW_JF_1
WHERE  VW_JF_1.item_1 = t2.c1(+)
```
