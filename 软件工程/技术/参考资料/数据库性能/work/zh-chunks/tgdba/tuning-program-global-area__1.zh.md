### 使用 V$WORKAREA\_ACTIVE 视图

`V$WORKAREA_ACTIVE` 视图显示数据库实例中处于活动状态（或正在执行）的工作区（work area）。小于 64 KB 的小型活动排序操作不包含在此视图中。使用此视图可以精确监视所有活动工作区的大小，并确定这些活动工作区是否溢出（spill）到临时段。

[示例 16-5](tuning-program-global-area.zh.md) 显示了对此视图的查询。

示例 16-5 查询 V$WORKAREA\_ACTIVE 视图

```
SELECT TO_NUMBER(DECODE(sid, 65535, null, sid)) sid,
       operation_type operation,
       TRUNC(expected_size/1024) esize,
       TRUNC(actual_mem_used/1024) mem,
       TRUNC(max_mem_used/1024) "max mem",
       number_passes pass,
       TRUNC(TEMPSEG_SIZE/1024) tsize
  FROM V$SQL_WORKAREA_ACTIVE
 ORDER BY 1,2;
```

此查询的输出可能如下所示：

```
SID         OPERATION     ESIZE       MEM   MAX MEM  PASS   TSIZE
--- ----------------- --------- --------- --------- ----- -------
  8   GROUP BY (SORT)       315       280       904     0
  8         HASH-JOIN      2995      2377      2430     1   20000
  9   GROUP BY (SORT)     34300     22688     22688     0
 11         HASH-JOIN     18044     54482     54482     0
 12         HASH-JOIN     18044     11406     21406     1  120000
```

在此示例中，输出显示：

-   会话 12（`SID` 列）正在一个以一次通过大小（`PASS` 列）运行的工作区中执行哈希连接（hash-join）操作（`OPERATION` 列）

-   PGA 内存管理器预计此哈希连接操作将使用的最大内存量为 18044 KB（`ESIZE` 列）

-   该工作区当前正在使用 11406 KB 的内存（`MEM` 列）

-   该工作区过去曾使用高达 21406 KB 的 PGA 内存（`MAX` `MEM` 列）

-   该工作区溢出到大小为 120000 KB 的临时段（`TSIZE` 列）

当工作区被释放（deallocate）——或其关联的 SQL 运算符执行完成——时，它会自动从该视图中移除。

### 使用 V$SQL\_WORKAREA 视图

对于每个执行计划使用一个或多个工作区的已加载游标（cursor），Oracle Database 都会维护累计的工作区统计信息。每次工作区被释放时，`V$SQL_WORKAREA` 视图都会使用该工作区的执行统计信息进行更新。

您可以将 `V$SQL_WORKAREA` 视图与 `V$SQL` 视图连接，以将工作区与游标关联起来；还可以将其与 `V$SQL_PLAN` 视图连接，以精确确定计划中哪个运算符使用了工作区。

[示例 16-6](tuning-program-global-area.zh.md) 显示了对此视图的三个查询。

示例 16-6 查询 V$SQL\_WORKAREA 视图

以下查询查找需要最多缓存内存（cache memory）的前 10 个工作区：

```
SELECT *
FROM   (SELECT workarea_address, operation_type, policy, estimated_optimal_size
        FROM V$SQL_WORKAREA
        ORDER BY estimated_optimal_size DESC)
 WHERE ROWNUM <= 10;
```

以下查询查找含有一个或多个按一次或多次通过方式执行的工作区的游标：

```
col sql_text format A80 wrap 
SELECT sql_text, sum(ONEPASS_EXECUTIONS) onepass_cnt,
       sum(MULTIPASSES_EXECUTIONS) mpass_cnt 
FROM V$SQL s, V$SQL_WORKAREA wa 
WHERE s.address = wa.address 
GROUP BY sql_text 
HAVING sum(ONEPASS_EXECUTIONS+MULTIPASSES_EXECUTIONS)>0;
```

以下查询使用特定游标的哈希值（hash value）和地址显示该游标的执行计划，包括有关关联工作区的信息：

```
col "O/1/M" format a10
col name format a20
SELECT operation, options, object_name name, trunc(bytes/1024/1024) "input(MB)",
       TRUNC(last_memory_used/1024) last_mem,
       TRUNC(estimated_optimal_size/1024) optimal_mem, 
       TRUNC(estimated_onepass_size/1024) onepass_mem, 
       DECODE(optimal_executions, null, null, 
              optimal_executions||'/'||onepass_executions||'/'||
              multipasses_executions) "O/1/M"
  FROM V$SQL_PLAN p, V$SQL_WORKAREA w 
 WHERE p.address=w.address(+) 
   AND p.hash_value=w.hash_value(+) 
   AND p.id=w.operation_id(+) 
   AND p.address='88BB460C'
   AND p.hash_value=3738161960;
```

此查询的输出可能如下所示：

```
OPERATION    OPTIONS  NAME     input(MB) LAST_MEM OPTIMAL_ME ONEPASS_ME O/1/M 
------------ -------- -------- --------- -------- ---------- ---------- ------
SELECT STATE                                                                  
HASH         GROUP BY               4582        8         16         16 16/0/0
HASH JOIN    SEMI                   4582     5976       5194       2187 16/0/0
TABLE ACCESS FULL     ORDERS          51                                      
TABLE ACCESS FUL      LINEITEM      1000
```

您可以按照下面的查询所示，通过在查询中指定模式（pattern）从 `V$SQL` 视图获取地址和哈希值：

```
SELECT address, hash_value 
  FROM V$SQL 
 WHERE sql_text LIKE '%my_pattern%';
```

## 调整 PGA_AGGREGATE_TARGET

为了帮助您调整 `PGA_AGGREGATE_TARGET` 初始化参数的值，Oracle Database 提供了两个 PGA 性能顾问视图（performance advisory view）：`V$PGA_TARGET_ADVICE` 和 `V$PGA_TARGET_ADVICE_HISTOGRAM`。通过使用这些视图，您无需采用经验方法（empirical approach）来调整 `PGA_AGGREGATE_TARGET` 参数的值。相反，您可以使用这些视图预测更改 `PGA_AGGREGATE_TARGET` 参数的值将如何影响关键的 PGA 统计信息。

本节介绍如何调整 `PGA_AGGREGATE_TARGET` 初始化参数的值，包含以下主题：

-   [启用 PGA 性能顾问视图的自动生成](tuning-program-global-area.zh.md)

-   [使用 V$PGA\_TARGET\_ADVICE 视图](tuning-program-global-area.zh.md)

-   [使用 V$PGA\_TARGET\_ADVICE\_HISTOGRAM 视图](tuning-program-global-area.zh.md)

-   [使用 V$SYSSTAT 和 V$SESSTAT 视图](tuning-program-global-area.zh.md)

-   [教程：如何调整 PGA\_AGGREGATE\_TARGET](tuning-program-global-area.zh.md)

### 启用 PGA 性能顾问视图的自动生成

Oracle Database 通过记录工作负载历史（workload history），然后针对 `PGA_AGGREGATE_TARGET` 参数的不同值模拟该历史，来生成 `V$PGA_TARGET_ADVICE` 和 `V$PGA_TARGET_ADVICE_HISTOGRAM` 视图。`PGA_AGGREGATE_TARGET` 参数的值取自其当前值的分数和倍数，以评估可能更高和更低的值。这些值用于预测，范围从 10 MB 到最大 256 GB。模拟过程在后台进行，并持续更新工作负载历史以产生模拟结果。您可以随时通过查询这些视图来查看结果。

要启用 PGA 性能顾问视图的自动生成：

1.  设置 `PGA_AGGREGATE_TARGET` 参数，以启用自动 PGA 内存管理（automatic PGA memory management）。

    将此参数设置为 0 会禁用自动 PGA 内存管理，不建议这样做。有关设置此参数的信息，请参阅“[为 PGA_AGGREGATE_TARGET 设置初始值](tuning-program-global-area.zh.md)”。

2.  将 `STATISTICS_LEVEL` 参数设置为 `TYPICAL`（默认值）或 `ALL`。

    将此参数设置为 `BASIC` 会禁用 PGA 性能顾问视图的生成，不建议这样做。

> 注意：
> 
> PGA 顾问性能视图的内容会在实例启动时或 `PGA_AGGREGATE_TARGET` 参数的值发生更改时重置。

### 使用 V$PGA\_TARGET\_ADVICE 视图

`V$PGA_TARGET_ADVICE` 视图预测更改 `PGA_AGGREGATE_TARGET` 初始化参数的值将如何影响 `V$PGASTAT` 视图中的以下统计信息：

-   缓存命中百分比（cache hit percentage）

-   过度分配计数（over allocation count）

以下示例显示了对此视图的查询。

```
SELECT ROUND(pga_target_for_estimate/1024/1024) target_mb,
       estd_pga_cache_hit_percentage cache_hit_perc,
       estd_overalloc_count
  FROM V$PGA_TARGET_ADVICE;
```

此查询的输出可能如下所示：

```
TARGET_MB  CACHE_HIT_PERC  ESTD_OVERALLOC_COUNT
----------  --------------  --------------------
        63              23                   367
       125              24                    30
       250              30                     3
       375              39                     0
       500              58                     0
       600              59                     0
       700              59                     0
       800              60                     0
       900              60                     0
      1000              61                     0
      1500              67                     0
      2000              76                     0
      3000              83                     0
      4000              85                     0
```

下图说明了如何绘制此查询的结果。

图 16-1 V$PGA\_TARGET\_ADVICE 的图形表示

![alt=图 16-1 的说明如下](.img/tgdba_figure_161_v_pga_target_advice.png)  
["图 16-1 V$PGA\_TARGET\_ADVICE 的图形表示"的说明](img_text/figure_161_v_pga_target_advice.zh.md)

该曲线显示 PGA `缓存` `命中` `百分比`如何随 `PGA_AGGREGATE_TARGET` 参数值的增大而改善。图中的阴影区域表示 `过度` `分配` 区域，即 `ESTD_OVERALLOCATION_COUNT` 列的值非零的区域。该区域表明 `PGA_AGGREGATE_TARGET` 参数的值太小，无法满足最低 PGA 内存要求。如果 `PGA_AGGREGATE_TARGET` 参数的值设置在 `过度` `分配` 区域内，则内存管理器将过度分配内存，实际消耗的 PGA 内存将超过所设置的限制。因此，在该区域内设置 `PGA_AGGREGATE_TARGET` 参数的值毫无意义。在此特定示例中，`PGA_AGGREGATE_TARGET` 参数应设置为至少 375 MB。

在 `过度` `分配` 区域之外，PGA `缓存` `命中` `百分比`的值迅速提高。这是因为最优（optimal）或一次通过（one-pass）工作区的数量增加，而多次通过（multi-pass）执行的数量减少。在某个时刻（在本示例中约为 500 MB），曲线上的拐点对应这样一个点：大多数（可能是全部）工作区都能以最优或至少一次通过大小运行。超过此点后，`缓存` `命中` `百分比`继续提高，尽管速度较慢，直到开始趋于平缓，此时继续增大 `PGA_AGGREGATE_TARGET` 参数的值只能获得轻微的改善。在图中，这发生在 `PGA_AGGREGATE_TARGET` 达到 3 GB 时。此时，`缓存` `命中` `百分比`为 83%，再增加 1 GB PGA 内存只能获得微小的改善（2%）。在此示例中，3 GB 是 `PGA_AGGREGATE_TARGET` 参数的最优值。

> 注意：
> 
> 尽管 PGA `缓存` `命中` `百分比`的理论最大值是 100%，但工作区的最大大小存在实际限制，即使进一步增大 `PGA_AGGREGATE_TARGET` 参数的值，也可能无法达到该理论最大值。这通常只发生在大规模 DSS（决策支持系统）系统中，此类系统的最优内存需求较大，可能导致 `缓存` `命中` `百分比`的值在较低的百分比（如 90%）处趋于平缓。

理想情况下，`PGA_AGGREGATE_TARGET` 参数的值应设置为最优值，或至少设置为 `过度` `分配` 区域之外可能的最大值。根据经验法则，PGA `缓存` `命中` `百分比`应高于 60%，因为在 60% 时，系统处理的字节数几乎是理想情况下实际需要处理字节数的两倍。在此示例中，`PGA_AGGREGATE_TARGET` 参数的值应设置为至少 500 MB，并尽可能接近 3 GB。但是，`PGA_AGGREGATE_TARGET` 参数的正确设置取决于可以专用于 PGA 组件的内存量。通常，增加 PGA 内存需要减少某些 SGA 组件（如共享池（shared pool）或缓冲区缓存（buffer cache））的内存，因为专用于数据库实例的总内存通常受系统可用物理内存量的限制。因此，任何增加 PGA 内存的决策都必须在系统可用内存以及各 SGA 组件的性能（您可以使用共享池顾问（shared pool advisory）和缓冲区缓存顾问（buffer cache advisory）统计信息进行监视）这一更大的背景下做出。如果无法从 SGA 组件中减少内存，请考虑向系统添加更多物理内存。

### 使用 V$PGA\_TARGET\_ADVICE\_HISTOGRAM 视图

`V$PGA_TARGET_ADVICE_HISTOGRAM` 视图预测更改 `PGA_AGGREGATE_TARGET` 初始化参数的值将如何影响 `V$SQL_WORKAREA_HISTOGRAM` 视图中的统计信息。使用此视图可显示用于预测的 `PGA_AGGREGATE_TARGET` 值所对应的最优、一次通过和多次通过工作区执行次数的预测详细信息。

`V$PGA_TARGET_ADVICE_HISTOGRAM` 视图与 `V$SQL_WORKAREA_HISTOGRAM` 视图完全相同，只是多了两个列，用于表示用于预测的 `PGA_AGGREGATE_TARGET` 值。因此，任何针对 `V$SQL_WORKAREA_HISTOGRAM` 视图执行的查询都可以在此视图上使用，只需添加一个额外的谓词（predicate）来选择所需的 `PGA_AGGREGATE_TARGET` 参数值。

[示例 16-7](tuning-program-global-area.zh.md) 显示了对此视图的查询，该查询显示当 `PGA_AGGREGATE_TARGET` 参数的值设置为其当前值的两倍时 `V$SQL_WORKAREA_HISTOGRAM` 视图的预测内容。

示例 16-7 查询 V$PGA\_TARGET\_ADVICE\_HISTOGRAM 视图

```
SELECT low_optimal_size/1024 low_kb, (high_optimal_size+1)/1024 high_kb,
       estd_optimal_executions estd_opt_cnt,
       estd_onepass_executions estd_onepass_cnt,
       estd_multipasses_executions estd_mpass_cnt
  FROM V$PGA_TARGET_ADVICE_HISTOGRAM
 WHERE pga_target_factor = 2
   AND estd_total_executions != 0
 ORDER BY 1;
```

此查询的输出可能如下所示：

```
LOW_KB   HIGH_KB   ESTD_OPTIMAL_CNT   ESTD_ONEPASS_CNT   ESTD_MPASS_CNT
------   -------   ----------------   ----------------   --------------
     8        16             156107                  0                0
    16        32                148                  0                0
    32        64                 89                  0                0
    64       128                 13                  0                0
   128       256                 58                  0                0
   256       512                 10                  0                0
   512      1024                653                  0                0
  1024      2048                530                  0                0
  2048      4096                509                  0                0
  4096      8192                227                  0                0
  8192     16384                176                  0                0
 16384     32768                133                 16                0
 32768     65536                 66                103                0
 65536    131072                 15                 47                0
131072    262144                  0                 48                0
262144    524288                  0                 23                0
```

在此示例中，输出显示，将 `PGA_AGGREGATE_TARGET` 参数的值增大 2 倍将使所有小于 16 MB 的工作区能够以最优大小执行。

### 使用 V$SYSSTAT 和 V$SESSTAT 视图

`V$SYSSTAT` 和 `V$SESSTAT` 视图中的统计信息显示以最优、一次通过和多次通过内存大小执行的工作区总数。这些统计信息自实例或会话启动以来是累计的。

[示例 16-8](tuning-program-global-area.zh.md) 显示了 `V$SYSSTAT` 视图的查询，该查询显示自实例启动以来工作区以这三种大小执行的次数总数和百分比：

示例 16-8 查询 V$SYSSTAT 视图

```
SELECT name profile, cnt, DECODE(total, 0, 0, ROUND(cnt*100/total)) percentage
  FROM (SELECT name, value cnt, (SUM(value) over ()) total
  FROM V$SYSSTAT
 WHERE name
  LIKE 'workarea exec%');
```

此查询的输出可能如下所示：

```
PROFILE                                    CNT PERCENTAGE
----------------------------------- ---------- ----------
workarea executions - optimal             5395         95
workarea executions - onepass              284          5
workarea executions - multipass              0          0
```

在此示例中，输出显示 5,395 次工作区执行（95%）以最优大小执行，284 次工作区执行（5%）以一次通过大小执行。

### 教程：如何调整 PGA_AGGREGATE_TARGET

本教程提供了使用本章讨论的各种视图调整 `PGA_AGGREGATE_TARGET` 参数值的指南。

要调整 PGA_AGGREGATE_TARGET：

1.  设置 `PGA_AGGREGATE_TARGET` 参数的值，以避免内存过度分配。

    如“[使用 V$PGA\_TARGET\_ADVICE 视图](tuning-program-global-area.zh.md)”中所述，使用 `V$PGA_TARGET_ADVICE` 视图确保 `PGA_AGGREGATE_TARGET` 值未设置在过度分配区域内。在示例 16–8 中，`PGA_AGGREGATE_TARGET` 值应设置为至少 375 MB。

2.  根据响应时间要求和内存约束，最大化 PGA `缓存` `命中` `百分比`。

    如“[使用 V$PGA\_TARGET\_ADVICE 视图](tuning-program-global-area.zh.md)”中所述，使用 `V$PGA_TARGET_ADVICE` 视图确定 `PGA_AGGREGATE_TARGET` 参数的最优值，并将其值设置为最优值或可能的最大值。

    假设可分配给 PGA 的内存上限为 X：

    -   如果上限 X 高于最优值，则将 `PGA_AGGREGATE_TARGET` 参数的值设置为最优值。

        在示例 16–8 中，如果您有 10 GB 可专用于 PGA，则将 `PGA_AGGREGATE_TARGET` 参数的值设置为 3 GB，并将剩余的 7 GB 专用于 SGA。

    -   如果上限 X 小于最优值，则将 `PGA_AGGREGATE_TARGET` 参数的值设置为 X。

        在示例 16–8 中，如果您只有 2 GB 可专用于 PGA，则将 `PGA_AGGREGATE_TARGET` 参数的值设置为 2 GB，并接受 75% 的 `缓存` `命中` `百分比`。

3.  验证 `PGA_AGGREGATE_TARGET` 参数的新值将产生所需数量的最优和一次通过工作区执行，并避免任何多次通过工作区执行。

    如“[使用 V$PGA\_TARGET\_ADVICE\_HISTOGRAM 视图](tuning-program-global-area.zh.md)”中所述，使用 `V$PGA_TARGET_ADVICE_HISTOGRAM` 视图预测最优、一次通过和多次通过工作区执行的次数。

4.  如果需要更多 PGA 内存，则可通过减少 SGA 组件的内存或向系统添加更多物理内存来增加 PGA 内存。

5.  在任何时候，确保最优、一次通过和多次通过工作区执行的次数与预测相符，并在必要时调整 `PGA_AGGREGATE_TARGET` 参数的值。

    如“[使用 V$SYSSTAT 和 V$SESSTAT 视图](tuning-program-global-area.zh.md)”中所述，使用 `V$SYSSTAT` 和 `V$SESSTAT` 视图分别验证自实例或会话启动以来以最优、一次通过和多次通过内存大小执行的工作区总数。

# 通过指定绝对限制来确定程序全局区的大小

在自动 PGA 内存管理模式下，Oracle Database 通过动态控制分配给工作区的 PGA 内存量来尝试遵循 `PGA_AGGREGATE_TARGET` 值。但是，由于以下原因，PGA 内存使用量有时可能会超过 `PGA_AGGREGATE_TARGET` 设置：

-   `PGA_AGGREGATE_TARGET` 设置是目标（target），而不是限制（limit）。

-   `PGA_AGGREGATE_TARGET` 仅控制可调内存（tunable memory）的分配。

过度的 PGA 使用会导致高交换率（swapping）。发生这种情况时，系统可能会变得无响应且不稳定。在这种情况下，请考虑使用以下任一方法对 PGA 内存使用量指定绝对限制：

-   使用 `PGA_AGGREGATE_LIMIT` 参数对整体 PGA 内存使用量设置绝对限制。

    请参阅“[使用 PGA_AGGREGATE_LIMIT 参数确定程序全局区大小](tuning-program-global-area.zh.md)”

-   使用资源管理器（Resource Manager）过程 `DBMS_RESOURCE_MANAGER.CREATE_PLAN_DIRECTIVE` 为特定消费者组（consumer group）中的每个会话设置 PGA 内存使用量的绝对限制。

    请参阅“[使用资源管理器确定程序全局区大小](tuning-program-global-area.zh.md)”

## 使用 PGA_AGGREGATE_LIMIT 参数确定程序全局区大小

`PGA_AGGREGATE_LIMIT` 初始化参数使您能够对 PGA 内存使用量指定绝对限制。如果超过 `PGA_AGGREGATE_LIMIT` 值，Oracle Database 将按以下顺序中止或终止消耗最多不可调 PGA 内存的会话或进程：

-   中止消耗最多不可调 PGA 内存的会话的调用。

-   如果 PGA 内存使用量仍超过 `PGA_AGGREGATE_LIMIT`，则终止消耗最多不可调 PGA 内存的会话和进程。

在确定要中止或终止的会话和进程时，Oracle Database 将并行查询视为一个整体。

默认情况下，`PGA_AGGREGATE_LIMIT` 参数设置为 2 GB、`PGA_AGGREGATE_TARGET` 值的 200%、`PROCESSES` 参数值乘以 3 MB 三者中的较大值。但是，它不会超过物理内存大小的 120% 减去 SGA 总大小。默认值会打印到告警日志（alert log）中。如果无法确定系统上的物理内存量，则会在告警日志中打印一条警告消息。

要设置 PGA_AGGREGATE_LIMIT：

-   将 `PGA_AGGREGATE_LIMIT` 初始化参数设置为所需的字节数值。

    该值表示为一个数字后跟 `K`（表示千字节，kilobytes）、`M`（表示兆字节，megabytes）或 `G`（表示吉字节，gigabytes）。将该值设置为 0 将禁用 PGA 内存的硬限制。

> 另请参阅：
> 
> -   [Oracle Database 参考（Oracle Database Reference）](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN10328)：有关 `PGA_AGGREGATE_LIMIT` 初始化参数的信息
>     
> -   [Oracle Database 参考（Oracle Database Reference）](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN30180)：有关 `V$PGASTAT` 视图的信息
>     
> -   [Oracle Database 管理员指南（Oracle Database Administrator's Guide）](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN027)：有关 Oracle Database 资源管理器（Resource Manager）和消费者组（consumer group）的信息
