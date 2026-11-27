### 读一致性要求

快照若要可重用，必须具有读一致性（read consistency）。结果集若要符合缓存条件，必须满足以下条件之一：

-   用于构建结果的读一致性快照必须检索数据最新、已提交的状态。
    
-   查询使用闪回查询（flashback query）指向明确的某个时间点。
    

如果当前会话存在引用查询中对象的活动事务，则该查询的结果不符合缓存条件。

### 查询参数要求

如果查询等价且参数值相同，则使用变量值进行参数化的缓存结果可以被重用。不同的值或绑定变量（bind variable）名称可能导致缓存未命中（cache miss）。如果查询中使用了以下任一构造，则结果会被参数化：

-   绑定变量
    
-   SQL 函数 `DBTIMEZONE`、`SESSIONTIMEZONE`、`USERENV/SYS_CONTEXT`（使用常量变量）、`UID` 和 `USER`
    
-   NLS 参数
    

### 结果缓存的限制

当查询中出现以下对象或函数时，无法缓存结果：

-   临时表以及 `SYS` 或 `SYSTEM` 模式（schema）中的表
    
-   序列（sequence）的 `CURRVAL` 和 `NEXTVAL` 伪列
    
-   SQL 函数 `CURRENT_DATE`、`CURRENT_TIMESTAMP`、`LOCAL_TIMESTAMP`、`USERENV/SYS_CONTEXT`（使用非常量变量）、`SYS_GUID`、`SYSDATE` 和 `SYSTIMESTAMP`
    

客户端结果缓存（client result cache）对结果缓存还有其他额外限制。

> 说明：
> 
> 结果缓存不适用于以只读模式打开的 Active Data Guard 备用数据库。

> 另请参阅：
> 
> 有关客户端结果缓存的其他限制的信息，请参阅 [Oracle Call Interface 程序员指南](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=LNOCI10103)

# 指定用于结果缓存的查询

本节介绍如何指定用于结果缓存的查询，包含以下主题：

-   [使用 SQL 结果缓存提示（hint）](tuning-result-cache.zh.md)
    
-   [使用结果缓存表注释](tuning-result-cache.zh.md)
    

## 使用 SQL 结果缓存提示

在应用程序级别使用结果缓存提示来控制缓存行为。SQL 结果缓存提示优先于结果缓存模式（result cache mode）和结果缓存表注释。

本节介绍如何使用 SQL 结果缓存提示，包含以下主题：

-   [使用 RESULT\_CACHE 提示](tuning-result-cache.zh.md)
    
-   [使用 NO\_RESULT\_CACHE 提示](tuning-result-cache.zh.md)
    
-   [在视图中使用 RESULT\_CACHE 提示](tuning-result-cache.zh.md)
    

> 另请参阅：
> 
> 有关 `RESULT_CACHE` 和 `NO_RESULT_CACHE` 提示的信息，请参阅 [Oracle Database SQL 语言参考](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=SQLRF-GUID-06C047B1-133B-4211-9949-5FE9C0659D44)

### 使用 RESULT\_CACHE 提示

当结果缓存模式为 `MANUAL` 时，`/*+ RESULT_CACHE */` 提示指示数据库缓存查询块的结果，并在将来的执行中使用缓存的结果。

[示例 15-3](tuning-result-cache.zh.md) 显示了一个使用 `RESULT_CACHE` 提示的查询。

示例 15-3 使用 RESULT\_CACHE 提示

```
SELECT /*+ RESULT_CACHE */ prod_id, SUM(amount_sold)
  FROM sales 
 GROUP BY prod_id
 ORDER BY prod_id;
```

在此示例中，该查询指示数据库缓存对 `sales` 表查询的行。

### 使用 NO\_RESULT\_CACHE 提示

`/*+ NO_RESULT_CACHE */` 提示指示数据库不要将结果缓存在服务器或客户端结果缓存中。

[示例 15-4](tuning-result-cache.zh.md) 显示了一个使用 `NO_RESULT_CACHE` 提示的查询。

示例 15-4 使用 NO\_RESULT\_CACHE 提示

```
SELECT /*+ NO_RESULT_CACHE */ prod_id, SUM(amount_sold) 
  FROM sales 
 GROUP BY prod_id
 ORDER BY prod_id;
```

在此示例中，该查询指示数据库不要缓存对 `sales` 表查询的行。

### 在视图中使用 RESULT\_CACHE 提示

`RESULT_CACHE` 提示仅适用于指定该提示的查询块。如果提示仅在视图中指定，则只缓存这些结果。视图缓存具有以下特征：

-   视图必须是以下类型之一：
    
    -   标准视图（使用 `CREATE ... VIEW` 语句创建的视图）
        
    -   在 `SELECT` 语句的 `FROM` 子句中指定的内联视图（inline view）
        
    -   使用 `WITH` 子句创建的内联视图
        
-   带有相关列（对外部查询块的引用）的视图查询结果不能被缓存。
    
-   查询结果存储在服务器结果缓存（server result cache）中，而不是客户端结果缓存中。
    
-   缓存视图不会与其外部（或引用它的）查询块合并。
    
    向内联视图添加 `RESULT_CACHE` 提示会禁用外部查询与内联视图之间的优化，以最大限度地提高缓存结果的可重用性。
    

以下示例显示了对内联视图 `view1` 的查询。

```
SELECT *
  FROM ( SELECT /*+ RESULT_CACHE */ department_id, manager_id, count(*) count
           FROM hr.employees 
          GROUP BY department_id, manager_id ) view1
 WHERE department_id = 30;
```

在此示例中，对 `view1` 的 `SELECT` 语句是外部块，而对 `employees` 的 `SELECT` 语句是内部块。由于 `RESULT_CACHE` 提示仅在内部块中指定，因此内部查询的结果存储在服务器结果缓存中，而外部查询的结果不会被缓存。

假设同一会话运行对视图 `view2` 的查询，如下例所示。

```
WITH view2 AS
( SELECT /*+ RESULT_CACHE */ department_id, manager_id, count(*) count
    FROM hr.employees 
   GROUP BY department_id, manager_id ) 
SELECT *
  FROM view2 
 WHERE count BETWEEN 1 and 5;
```

在此示例中，由于 `RESULT_CACHE` 提示仅在 `WITH` 子句的查询块中指定，因此对 `employees` 查询的结果符合缓存条件。由于第一个示例中的查询已缓存这些结果，因此第二个示例中 `WITH` 子句中的 `SELECT` 语句可以检索缓存的行。

## 使用结果缓存表注释

您还可以使用表注释来控制结果缓存。表注释影响整个查询，而不是查询的片段。使用表注释的主要好处是无需在应用程序级别向查询添加结果缓存提示。由于表注释的优先级低于 SQL 结果缓存提示，您可以在查询级别使用提示来覆盖表和会话设置。

[表 15-4](tuning-result-cache.zh.md) 描述了 `RESULT_CACHE` 表注释的有效值。

表 15-4 RESULT\_CACHE 表注释的值

| 值         | 说明                                                                                                                                                                                                                                                                                                                                    |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DEFAULT` | 如果查询中至少有一个表设置为 `DEFAULT`，则不会在表级别为此查询启用结果缓存，除非 `RESULT_CACHE_MODE` 初始化参数设置为 `FORCE` 或指定了 `RESULT_CACHE` 提示。这是默认值。                                                                                             |
| `FORCE`   | 如果查询的所有表都标记为 `FORCE`，则该查询的结果将被考虑用于缓存。表注释 `FORCE` 优先于在会话级别设置的 `RESULT_CACHE_MODE` 参数值 `MANUAL`。                                                                                                                             |

本节介绍如何使用 `RESULT_CACHE` 表注释，包含以下主题：

-   [使用 DEFAULT 表注释](tuning-result-cache.zh.md)
    
-   [使用 FORCE 表注释](tuning-result-cache.zh.md)
    

### 使用 DEFAULT 表注释

`DEFAULT` 表注释可阻止数据库在表级别缓存结果。

[示例 15-5](tuning-result-cache.zh.md) 显示了一条使用 `DEFAULT` 表注释创建表 `sales` 的 `CREATE` `TABLE` 语句，以及对该表的查询。

示例 15-5 使用 DEFAULT 表注释

```
CREATE TABLE sales (...) RESULT_CACHE (MODE DEFAULT);

SELECT prod_id, SUM(amount_sold)
  FROM sales 
 GROUP BY prod_id 
 ORDER BY prod_id;
```

在此示例中，创建 `sales` 表时使用了禁用结果缓存的表注释。该示例还显示了对 `sales` 表的查询，由于该表注释，其结果不会被考虑用于缓存。

> 另请参阅：
> 
> 有关 `CREATE` `TABLE` 语句及其语法的信息，请参阅 [Oracle Database SQL 语言参考](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=SQLRF01402)

### 使用 FORCE 表注释

FORCE 表注释强制数据库在表级别缓存结果。

对于在 [示例 15-5](tuning-result-cache.zh.md) 中创建的 `sales` 表，假设您决定对该表强制进行结果缓存，则可以使用 `FORCE` 表注释来实现。

[示例 15-6](tuning-result-cache.zh.md) 显示了一条在 `sales` 表上使用 `FORCE` 表注释的 `ALTER` `TABLE` 语句。

示例 15-6 使用 FORCE 表注释

```
ALTER TABLE sales RESULT_CACHE (MODE FORCE);

SELECT prod_id, SUM(amount_sold)
  FROM sales 
 GROUP BY prod_id 
HAVING prod_id=136;

SELECT /*+ NO_RESULT_CACHE */ * 
  FROM sales
 ORDER BY time_id DESC;
```

此示例包含对 `sales` 表的两个查询。第一个查询使用频繁且返回的行数较少，由于表注释而符合缓存条件。第二个查询是一次性查询，返回的行数较多，使用提示来阻止结果缓存。

# 监视结果缓存

要查看有关服务器和客户端结果缓存的信息，请查询相关的数据库视图和表。

[表 15-5](tuning-result-cache.zh.md) 描述了用于监视结果缓存的最有用的视图和表。

表 15-5 包含结果缓存相关信息的视图和表

| 视图/表                                   | 说明                                                                                                                                                                                                                                                                                                                                                                                                               |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `V$RESULT_CACHE_STATISTICS`               | 列出各种服务器结果缓存设置和内存使用统计信息。                                                                                                                                                                                                                                                                                                                                                                    |
| `V$RESULT_CACHE_MEMORY`                   | 列出服务器结果缓存中的所有内存块及其相应的统计信息。                                                                                                                                                                                                                                                                                                                                                              |
| `V$RESULT_CACHE_OBJECTS`                  | 列出其结果位于服务器结果缓存中的所有对象及其属性。                                                                                                                                                                                                                                                                                                                                                                |
| `V$RESULT_CACHE_DEPENDENCY`               | 列出服务器结果缓存中结果之间的依赖关系详细信息以及这些结果之间的依赖。                                                                                                                                                                                                                                                                                                                                          |
| `CLIENT_RESULT_CACHE_STATS$`              | 存储从 OCI 客户端进程获得的客户端结果缓存的缓存设置和内存使用统计信息。此统计表包含每个使用结果缓存的客户端进程的条目。客户端进程终止后，数据库会从该表中删除它们的条目。客户端表包含与 `V$RESULT_CACHE_STATISTICS` 类似的信息。                                                                                                                                                         |
| `DBA_TABLES`, `USER_TABLES`, `ALL_TABLES` | 包含一个 `RESULT_CACHE` 列，该列显示表的 结果缓存模式注释。如果表没有注释，则此列显示 `DEFAULT`。此列同时适用于服务器和客户端结果缓存。                                                                                                                                                                                                                                                                    |

> 另请参阅：
> 
> 有关这些视图和表的更多信息，请参阅 [Oracle Database 参考](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN)

以下示例显示了对 `V$RESULT_CACHE_STATISTICS` 视图的查询，用于监视服务器结果缓存统计信息。

```
COLUMN name FORMAT a20
SELECT name, value
  FROM V$RESULT_CACHE_STATISTICS;
```

此查询的输出可能如下所示：

```
NAME                          VALUE
--------------------     ----------
Block Size (Bytes)             1024
Block Count Maximum            3136
Block Count Current              32
Result Size Maximum (Blocks)    156
Create Count Success              2
Create Count Failure              0
Find Count                        0
Invalidation Count                0
Delete Count Invalid              0
Delete Count Valid                0
```

以下示例显示了对 `CLIENT_RESULT_CACHE_STATS$` 表的查询，用于监视客户端结果缓存统计信息。

```
SELECT stat_id, SUBSTR(name,1,20), value, cache_id
  FROM CLIENT_RESULT_CACHE_STATS$
 ORDER BY cache_id, stat_id;
```

此查询的输出可能如下所示：

```
STAT_ID    NAME OF STATISTICS      VALUE   CACHE_ID
=======    ==================      =====   ========
    1      Block Size               256         124
    2      Block Count Max          256         124
    3      Block Count Current      128         124
    4      Hash Bucket Count       1024         124
    5      Create Count Success      10         124
    6      Create Count Failure       0         124
    7      Find Count                12         124
    8      Invalidation Count         8         124
    9      Delete Count Invalid       0         124
   10      Delete Count Valid         0         124
```

`CLIENT_RESULT_CACHE_STATS$` 表包含执行客户端结果缓存的每个活动客户端进程的统计条目。每个客户端进程都有一个唯一的缓存 ID。

要查找执行客户端缓存的会话的客户端连接信息：

1.  从 `GV$SESSION_CONNECT_INFO` 视图中与 `CLIENT_RESULT_CACHE_STATS$` 表中的 `CACHE_ID` 列对应的 `CLIENT_REGID` 列获取会话 ID。
    
2.  查询 `GV$SESSION_CONNECT_INFO` 和 `GV$SESSION` 视图中的相关列。
    

对于服务器和客户端结果缓存统计信息，针对结果缓存进行优化的数据库，其 `Create Count Failure` 和 `Delete Count Valid` 统计信息应显示相对较低的值，而 `Find Count` 统计信息应显示相对较高的值。
