本章介绍如何调优程序全局区（PGA）。如果您使用自动内存管理来管理系统上的数据库内存，则无需按照本章所述手动调优 PGA。

本章包含以下主题：

-   [关于程序全局区（PGA）](tuning-program-global-area.zh.md)
    
-   [使用自动内存管理调整程序全局区大小](tuning-program-global-area.zh.md)
    
-   [使用硬性限制调整程序全局区大小](tuning-program-global-area.zh.md)
    

# 关于程序全局区（PGA）

程序全局区（PGA）是一个专用内存区域，包含服务器进程的数据和控制信息。只有服务器进程才能访问 PGA。Oracle Database 代表服务器进程在 PGA 中读写信息。此类信息的一个示例是游标的运行时区域。每次执行游标时，都会在执行该游标的服务器进程的 PGA 内存区域中为该游标创建一个新的运行时区域。

> 注：
> 
> 使用共享服务器时，运行时区域的一部分可以位于共享全局区（SGA）中。

对于复杂查询（如决策支持查询），运行时区域的很大一部分用于由内存密集型运算符（memory intensive operators）分配的工作区，包括：

-   基于排序的运算符（sort-based operators），如 `ORDER` `BY`、`GROUP` `BY`、`ROLLUP` 和窗口函数（window functions）
    
-   哈希连接（hash-join）
    
-   位图合并（bitmap merge）
    
-   位图创建（bitmap create）
    
-   批量加载操作使用的写缓冲区（write buffers）
    

排序运算符使用工作区（排序区）在内存中对一组行进行排序。类似地，哈希连接运算符使用工作区（哈希区）根据其左输入构建哈希表。

## 工作区大小

Oracle Database 使您可以控制并调优工作区的大小。通常，较大的工作区可以显著提高特定运算符的性能，但代价是更高的内存消耗。可用的工作区大小包括：

-   最优（Optimal）
    
    当工作区的大小足够大，能够容纳其关联的 SQL 运算符所分配的输入数据和辅助内存结构时，即为最优大小。这是工作区的理想大小。
    
-   单遍（One-pass）
    
    当工作区的大小低于最优大小，并且需要对部分输入数据执行一遍额外扫描时，即为单遍大小。使用单遍大小时，响应时间会增加。
    
-   多遍（Multi-pass）
    
    当工作区的大小低于单遍阈值，并且需要对输入数据执行多遍扫描时，即为多遍大小。使用多遍大小时，由于工作区的大小与输入数据大小相比过小，响应时间会急剧增加。
    

例如，必须对 10 GB 数据进行排序的串行排序操作，以最优大小运行需要略多于 10 GB 的内存，以单遍大小运行至少需要 40 MB。如果工作区小于 40 MB，则排序操作必须对输入数据执行多遍扫描。

在确定工作区大小时，目标是使大多数工作区以最优大小运行（超过 90%，对于纯 OLTP（联机事务处理）系统甚至可以达到 100%），只有少数工作区以单遍大小运行（低于 10%）。应避免多遍执行，原因如下：

-   多遍执行会严重降低性能。
    
    大量多遍工作区会对其关联的 SQL 运算符的响应时间产生指数级的不利影响。
    
-   以单遍方式执行不需要大量内存。
    
    以单遍大小对 1 GB 数据进行排序仅需 22 MB。
    

即使对于运行大型排序和哈希连接的 DSS（决策支持系统）系统，单遍执行的内存需求也相对较小。配置了合理 PGA 内存量的系统不应需要对输入数据执行多遍扫描。

# 使用自动内存管理调整程序全局区大小

自动 PGA 内存管理简化并改进了 PGA 内存的分配方式。默认情况下，PGA 内存管理处于启用状态。在此模式下，Oracle Database 根据 SGA 内存大小的 20%，通过动态调整专用于工作区的 PGA 内存部分来自动确定 PGA 的大小。最小值为 10 MB。

> 注：
> 
> 为了向后兼容，可以通过将 `PGA_AGGREGATE_TARGET` 初始化参数的值设置为 0 来禁用自动 PGA 内存管理。禁用自动 PGA 内存管理后，可以使用关联的 `_AREA_SIZE` 参数（如 `SORT_AREA_SIZE` 初始化参数）来设置工作区的最大大小。

本节介绍如何使用自动 PGA 内存管理来确定 PGA 的大小，并包含以下主题：

-   [配置自动 PGA 内存管理](tuning-program-global-area.zh.md)
    
-   [设置 PGA\_AGGREGATE\_TARGET 的初始值](tuning-program-global-area.zh.md)
    
-   [监视自动 PGA 内存管理](tuning-program-global-area.zh.md)
    
-   [调优 PGA\_AGGREGATE\_TARGET](tuning-program-global-area.zh.md)
    

## 配置自动 PGA 内存管理

在以自动 PGA 内存管理模式运行 Oracle Database 时，所有会话的工作区大小调整都是自动的，在此模式下运行的所有会话都会忽略 `*_AREA_SIZE` 参数。Oracle Database 根据 `PGA_AGGREGATE_TARGET` 初始化参数自动推导出可用于活动工作区的 PGA 内存总量。PGA 内存量设置为 `PGA_AGGREGATE_TARGET` 的值减去分配给系统其他组件（如会话分配的 PGA 内存）的 PGA 内存量。然后，Oracle Database 根据各个活动工作区的具体内存需求，将剩余的 PGA 内存分配给它们。

Oracle Database 通过动态控制分配给工作区的 PGA 内存量，尝试遵守 DBA 设置的 `PGA_AGGREGATE_TARGET` 值。为实现此目标，Oracle Database 首先尝试最大化所有内存密集型 SQL 操作的最优工作区数量。其余工作区以单遍模式执行，除非 DBA（使用 `PGA_AGGREGATE_TARGET` 参数）设置的 PGA 内存限制过低，以至于需要多遍执行来降低内存消耗，以满足 PGA 目标限制。

在配置新的数据库实例时，可能很难确定 `PGA_AGGREGATE_TARGET` 的适当设置。

配置自动 PGA 内存管理的步骤：

1.  按照"[设置 PGA\_AGGREGATE\_TARGET 的初始值](tuning-program-global-area.zh.md)"中所述，对 `PGA_AGGREGATE_TARGET` 参数的值进行初步估算。
    
2.  在数据库实例上运行代表性工作负载并监视其性能，如"[监视自动 PGA 内存管理](tuning-program-global-area.zh.md)"中所述。
    
3.  使用 Oracle PGA 建议统计信息调优 `PGA_AGGREGATE_TARGET` 参数的值，如"[调优 PGA\_AGGREGATE\_TARGET](tuning-program-global-area.zh.md)"中所述。
    

> 另请参阅：
> 
> [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-DEBBD3F7-9F6D-4AC8-952C-0E0B2E62312D)，了解有关 `PGA_AGGREGATE_TARGET` 初始化参数的信息

## 设置 PGA\_AGGREGATE\_TARGET 的初始值

根据 Oracle 数据库实例的可用内存量设置 `PGA_AGGREGATE_TARGET` 初始化参数的初始值。然后可以在实例级别调优和动态修改此值。默认情况下，Oracle Database 使用 SGA 大小的 20% 作为此值。但是，对于大型 DSS 系统，此设置可能过低。

设置 PGA\_AGGREGATE\_TARGET 初始值的步骤：

1.  确定要为操作系统和同一系统上运行的其他非 Oracle 应用程序保留多少总物理内存。
    
    例如，您可能决定为操作系统和其他非 Oracle 应用程序保留总物理内存的 20%，将系统上 80% 的内存专用于 Oracle 数据库实例。
    
2.  将剩余的可用内存在 SGA 和 PGA 之间进行分配：
    
    -   对于 OLTP 系统，PGA 内存通常只占可用内存的一小部分，将剩余的大部分内存留给 SGA。
        
        Oracle 建议最初将可用内存的 20% 专用于 PGA，80% 专用于 SGA。因此，OLTP 系统的 `PGA_AGGREGATE_TARGET` 参数的初始值可以计算为：
        
        `PGA_AGGREGATE_TARGET` = (`total_mem` \* 0.8) \* 0.2，其中 `total_mem` 是系统上可用的总物理内存量。
        
    -   对于运行大型内存密集型查询的 DSS 系统，PGA 内存通常可以使用可用内存的 70%。
        
        Oracle 建议最初将可用内存的 50% 专用于 PGA，50% 专用于 SGA。因此，DSS 系统的 `PGA_AGGREGATE_TARGET` 参数的初始值可以计算为：
        
        `PGA_AGGREGATE_TARGET` = (`total_mem` \* 0.8) \* 0.5，其中 `total_mem` 是系统上可用的总物理内存量。
        

例如，如果 Oracle 数据库实例配置在具有 4 GB 物理内存的系统上运行，并且将 80%（即 3.2 GB）的内存专用于 Oracle 数据库实例，则对于 OLTP 系统，最初应将 `PGA_AGGREGATE_TARGET` 设置为 640 MB；对于 DSS 系统，设置为 1,600 MB。

## 监视自动 PGA 内存管理

在开始调优过程之前，请在数据库实例上运行代表性工作负载并监视其性能。Oracle Database 收集的 PGA 统计信息使您能够确定最大 PGA 大小是配置不足还是配置过度。监视这些统计信息使您能够评估自动 PGA 内存管理的性能，并相应地调优 `PGA_AGGREGATE_TARGET` 参数的值。

本节介绍如何使用性能视图监视自动 PGA 内存管理，并包含以下主题：

-   [使用 V$PGASTAT 视图](tuning-program-global-area.zh.md)
    
-   [使用 V$PROCESS 视图](tuning-program-global-area.zh.md)
    
-   [使用 V$PROCESS\_MEMORY 视图](tuning-program-global-area.zh.md)
    
-   [使用 V$SQL\_WORKAREA\_HISTOGRAM 视图](tuning-program-global-area.zh.md)
    
-   [使用 V$WORKAREA\_ACTIVE 视图](tuning-program-global-area.zh.md)
    
-   [使用 V$SQL\_WORKAREA 视图](tuning-program-global-area.zh.md)
    

### 使用 V$PGASTAT 视图

`V$PGASTAT` 视图提供有关 PGA 内存使用情况和自动 PGA 内存管理器的实例级统计信息。

以下示例显示了对该视图的查询。

```
SELECT *
  FROM V$PGASTAT;
```

该查询的输出可能如下所示：

```
NAME                                                          VALUE UNIT
-------------------------------------------------------- ---------- ------------
aggregate PGA target parameter                             41156608 bytes
aggregate PGA auto target                                  21823488 bytes
global memory bound                                         2057216 bytes
total PGA inuse                                            16899072 bytes
total PGA allocated                                        35014656 bytes
maximum PGA allocated                                     136795136 bytes
total freeable PGA memory                                    524288 bytes
PGA memory freed back to OS                              1713242112 bytes
total PGA used for auto workareas                                 0 bytes
maximum PGA used for auto workareas                         2383872 bytes
total PGA used for manual workareas                               0 bytes
maximum PGA used for manual workareas                       8470528 bytes
over allocation count                                           291
bytes processed                                          2124600320 bytes
extra bytes read/written                                   39949312 bytes
cache hit percentage                                          98.15 percent
```

[表 16-1](tuning-program-global-area.zh.md) 描述了 `V$PGASTAT` 视图中显示的主要统计信息。

表 16-1 V$PGASTAT 视图中的统计信息

| 统计信息 | 说明 |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aggregate PGA target parameter`    | 此统计信息显示 `PGA_AGGREGATE_TARGET` 参数的当前值。默认值为 SGA 大小的 20%。将此参数设置为 0 会禁用自动 PGA 内存管理。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `aggregate PGA auto target`         | 此统计信息显示 Oracle Database 可用于以自动模式运行的工作区的 PGA 内存量。此数量是根据 `PGA_AGGREGATE_TARGET` 参数的值和当前工作区工作负载动态推导出来的。因此，Oracle Database 会持续对其进行调整。如果此值与 `PGA_AGGREGATE_TARGET` 值相比很小，则说明大部分 PGA 内存被其他系统组件（如 PL/SQL 或 Java）使用，留给工作区的内存很少。请确保为以自动模式运行的工作区保留足够的 PGA 内存。                                                                                                                                                                                                                   |
| `global memory bound`               | 此统计信息显示以自动模式执行的工作区的最大大小。Oracle Database 会持续调整此值，以反映工作区工作负载的当前状态。当系统中活动工作区的数量增加时，全局内存上限通常会降低。根据经验，全局上限的值不应降至 1 MB 以下。如果确实如此，请增大 `PGA_AGGREGATE_TARGET` 参数的值。                                                                                                                                                                                                                                                                                                                         |
| `total PGA allocated`               | 此统计信息显示数据库实例当前分配的 PGA 内存量。Oracle Database 会尽量使此数值小于 `PGA_AGGREGATE_TARGET` 的值。但是，如果工作区工作负载快速增长，或者 `PGA_AGGREGATE_TARGET` 参数设置的值过低，则已分配的 PGA 内存可能会在短时间内略微超过此值。                                                                                                                                                                                                                                                                                                                                                                          |
| `total freeable PGA memory`         | 此统计信息指示可以释放多少已分配的 PGA 内存。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `total PGA used for auto workareas` | 此统计信息指示当前以自动模式运行的工作区消耗了多少 PGA 内存。使用此数值可以确定 PGA 内存的其他使用者（如 PL/SQL 或 Java）消耗了多少内存： ``` PGA other = total PGA allocated - total PGA used for auto workareas ```                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `over allocation count`             | 此统计信息从实例启动起累计。如果 `PGA_AGGREGATE_TARGET` 的值太小，无法容纳 `PGA other` 组件和执行工作区工作负载所需的最小内存，则可能发生 PGA 内存过度分配。在这种情况下，Oracle Database 无法遵守 `PGA_AGGREGATE_TARGET` 的值，必须分配额外的 PGA 内存。如果发生过度分配，请按照"[使用 V$PGA\_TARGET\_ADVICE 视图](tuning-program-global-area.zh.md)"中所述，使用 `V$PGA_TARGET_ADVICE` 视图提供的信息增大 `PGA_AGGREGATE_TARGET` 参数的值。                                                                                                                                                                       |
| `total bytes processed`             | 此统计信息指示自实例启动以来内存密集型 SQL 运算符处理的字节数。例如，已处理的字节数就是排序操作的输入大小。此数值用于计算 `cache` `hit` `percentage`（缓存命中百分比）指标。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `extra bytes read/written`          | 当工作区无法以最优方式运行时，会对输入数据执行一遍或多遍额外扫描。此统计信息表示自实例启动以来在这些额外扫描期间处理的字节数。此数值也用于计算 `cache` `hit` `percentage` 指标。理想情况下，与 `total bytes processed` 相比，它应该很小。                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `cache hit percentage`              | 此指标由 Oracle Database 计算，用于反映 PGA 内存组件的性能。它从实例启动起累计。100% 的值表示自实例启动以来系统执行的所有工作区都使用了最优量的 PGA 内存。这是理想情况，但除了纯 OLTP 系统外很少发生。通常，根据 PGA 内存的总体大小，某些工作区会以单遍甚至多遍方式运行。当工作区无法以最优方式运行时，会对输入数据执行一遍或多遍额外扫描。这会按输入数据的大小和执行的额外扫描遍数成比例地降低 `cache` `hit` `percentage`。有关如何计算此指标的示例，请参阅[示例 16-1](tuning-program-global-area.zh.md)。 |

[示例 16-1](tuning-program-global-area.zh.md) 说明了额外扫描如何影响 `cache` `hit` `percentage` 指标。

示例 16-1 计算缓存命中百分比

已执行四次排序操作，其中三次较小（1 MB 输入数据），一次较大（100 MB 输入数据）。四次操作处理的总字节数（BP）为 103 MB。如果其中一个较小的排序以单遍方式运行，则会对 1 MB 的输入数据执行一遍额外扫描。这 1 MB 的值就是 `extra` `bytes` `read/written` 的数量，即 EBP。

`cache` `hit` `percentage` 使用以下公式计算：

```
BP x 100 / (BP + EBP)
```

在此示例中，`cache` `hit` `percentage` 为 99.03%。此值反映只有其中一个较小的排序操作执行了额外扫描，而所有其他排序操作都能够以最优大小运行。因此，`cache` `hit` `percentage` 几乎为 100%，因为对 1 MB 数据的额外扫描只代表很小的开销。但是，如果较大的排序操作以单遍大小运行，则 EBP 为 100 MB 而不是 1 MB，`cache` `hit` `percentage` 将降至 50.73%，因为额外扫描的影响要大得多。

### 使用 V$PROCESS 视图

`V$PROCESS` 视图包含连接到数据库实例的每个 Oracle 进程的一行。使用此视图中的以下列来监视这些进程的 PGA 内存使用情况：

-   `PGA_USED_MEM`
    
-   `PGA_ALLOC_MEM`
    
-   `PGA_FREEABLE_MEM`
    
-   `PGA_MAX_MEM`
    

[示例 16-2](tuning-program-global-area.zh.md) 显示了对该视图的查询。

示例 16-2 查询 V$PROCESS 视图

```
SELECT program, pga_used_mem, pga_alloc_mem, pga_freeable_mem, pga_max_mem
  FROM V$PROCESS;
```

该查询的输出可能如下所示：

```
PROGRAM                 PGA_USED_MEM PGA_ALLOC_MEM PGA_FREEABLE_MEM PGA_MAX_MEM
----------------------- ------------ ------------- ---------------- -----------
PSEUDO                             0             0                0           0
oracle@examp1690 (PMON)       314540        685860                0      685860
oracle@examp1690 (MMAN)       313992        685860                0      685860
oracle@examp1690 (DBW0)       696720       1063112                0     1063112
oracle@examp1690 (LGWR)     10835108      22967940                0    22967940
oracle@examp1690 (CKPT)       352716        710376                0      710376
oracle@examp1690 (SMON)       541508        948004                0     1603364
oracle@examp1690 (RECO)       323688        685860                0      816932
oracle@examp1690 (q001)       233508        585128                0      585128
oracle@examp1690 (QMNC)       314332        685860                0      685860
oracle@examp1690 (MMON)       885756       1996548           393216     1996548
oracle@examp1690 (MMNL)       315068        685860                0      685860
oracle@examp1690 (q000)       330872        716200            65536      716200
oracle@examp1690 (CJQ0)       533476       1013540                0     1144612
```

### 使用 V$PROCESS\_MEMORY 视图

`V$PROCESS_MEMORY` 视图按命名组件类别显示每个 Oracle 进程的动态 PGA 内存使用情况。此视图为每个 Oracle 进程最多包含六行，每行对应：

-   每个命名组件类别：
    
    -   Java
        
    -   PL/SQL
        
    -   OLAP
        
    -   SQL
        
-   Freeable（可释放）
    
    已由操作系统分配给进程、但未分配给特定类别的内存
    
-   Other（其他）
    
    已分配给某个类别、但未分配给命名类别的内存
    

使用此视图中的以下列，按六个类别分别动态监视 Oracle 进程的 PGA 内存使用情况：

-   `CATEGORY`
    
-   `ALLOCATED`
    
-   `USED`
    
-   `MAX_ALLOCATED`
    

> 注：
> 
> `V$PROCESS_MEMORY_DETAIL` 视图显示 PGA 使用量超过 500 MB 的 Oracle 进程的动态 PGA 内存使用情况。`V$PROCESS_MEMORY_DETAIL` 视图从 Oracle Database 12c Release 2 开始可用。

> 另请参阅：
> 
> Oracle Database Reference，了解有关 [`V$PROCESS_MEMORY`](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-D16BB4C3-C11D-4EAD-BA06-F96A5450F8E8) 和 [`V$PROCESS_MEMORY_DETAIL`](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-D16BB4C3-C11D-4EAD-BA06-F96A5450F8E8) 视图的更多信息

### 使用 V$SQL\_WORKAREA\_HISTOGRAM 视图

`V$SQL_WORKAREA_HISTOGRAM` 视图显示自实例启动以来以最优、单遍和多遍内存大小执行的工作区数量。此视图中的统计信息分为多个存储桶（bucket）。存储桶由工作区的最优内存需求定义。每个存储桶由最优内存需求范围标识，该范围由 `LOW_OPTIMAL_SIZE` 和 `HIGH_OPTIMAL_SIZE` 列中的值指定。

例如，排序操作可能需要 3 MB 内存才能以最优大小（缓存）运行。有关此排序操作使用的工作区的统计信息会放入由以下值定义的存储桶中：

-   `LOW_OPTIMAL_SIZE` = 2097152（2 MB）
    
-   `HIGH_OPTIMAL_SIZE` = 4194303（4 MB 减 1 字节）
    

统计信息按工作区大小分段，因为以最优、单遍或多遍大小运行工作区的性能影响主要取决于工作区的大小。在此示例中，有关工作区的统计信息放在此存储桶中，因为 3 MB 位于该最优大小范围内。

[示例 16-3](tuning-program-global-area.zh.md) 和[示例 16-4](tuning-program-global-area.zh.md) 显示了查询此视图的两种方法。

示例 16-3 查询 V$SQL\_WORKAREA\_HISTOGRAM 视图：非空存储桶

以下查询显示所有非空存储桶的统计信息：

```
SELECT low_optimal_size/1024 low_kb,
       (high_optimal_size+1)/1024 high_kb,
       optimal_executions, onepass_executions, multipasses_executions
  FROM V$SQL_WORKAREA_HISTOGRAM
 WHERE total_executions != 0;
```

查询结果可能如下所示：

```
LOW_KB HIGH_KB OPTIMAL_EXECUTIONS ONEPASS_EXECUTIONS MULTIPASSES_EXECUTIONS
------ ------- ------------------ ------------------ ----------------------
     8      16             156255                  0                      0
    16      32                150                  0                      0
    32      64                 89                  0                      0
    64     128                 13                  0                      0
   128     256                 60                  0                      0
   256     512                  8                  0                      0
   512    1024                657                  0                      0
  1024    2048                551                 16                      0
  2048    4096                538                 26                      0
  4096    8192                243                 28                      0
  8192   16384                137                 35                      0
 16384   32768                 45                107                      0
 32768   65536                  0                153                      0
 65536  131072                  0                 73                      0
131072  262144                  0                 44                      0
262144  524288                  0                 22                      0
```

在此示例中，输出显示：在 1 MB 到 2 MB 的存储桶中，有 551 个工作区以最优大小运行，16 个以单遍大小运行，没有工作区以多遍大小运行。输出还显示，所有小于 1 MB 的工作区都能够以最优大小运行。

示例 16-4 查询 V$SQL\_WORKAREA\_HISTOGRAM 视图：最优百分比

以下查询显示自启动以来工作区以最优、单遍或多遍大小执行的次数百分比。此查询仅考虑具有一定大小、最优内存需求至少为 64 KB 的工作区：

```
SELECT optimal_count, ROUND(optimal_count*100/total, 2) optimal_perc, 
       onepass_count, ROUND(onepass_count*100/total, 2) onepass_perc,
       multipass_count, ROUND(multipass_count*100/total, 2) multipass_perc
FROM
 (SELECT DECODE(SUM(total_executions), 0, 1, SUM(total_executions)) total,
         SUM(optimal_executions) optimal_count,
         SUM(onepass_executions) onepass_count,
         SUM(multipass_executions) multipass_count
    FROM V$SQL_WORKAREA_HISTOGRAM
   WHERE low_optimal_size >= 64*1024);
```

该查询的输出可能如下所示：

```
OPTIMAL_COUNT OPTIMAL_PERC ONEPASS_COUNT ONEPASS_PERC MULTIPASS_COUNT MULTIPASS_PERC
------------- ------------ ------------- ------------ --------------- --------------
         2239        81.63           504        18.37               0              0
```

在此示例中，输出显示 81.63% 的工作区能够以最优大小运行。其余工作区（18.37%）以单遍大小运行，没有工作区以多遍大小运行。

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

![alt=图 16-1 的说明如下](../.img/tgdba_figure_161_v_pga_target_advice.png)  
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

## 使用资源管理器（Resource Manager）调整程序全局区的大小

您可以使用 Oracle Database 资源管理器（Resource Manager）的 `DBMS_RESOURCE_MANAGER.CREATE_PLAN_DIRECTIVE` 过程的 `SESSION_PGA_LIMIT` 参数，为特定消费者组（consumer group）中的每个会话设置可分配 PGA 内存的绝对上限。如果某个会话超过其消费者组所设置的 PGA 内存限制，则该会话将以 `ORA-10260` 错误消息终止。

> 另请参阅：
> 
> -   Oracle Database 管理指南（Oracle Database Administration Guide）中的主题：
>     
>     -   ["程序全局区（PGA）"](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN-GUID-6D549CB5-9AEB-43F2-9901-0092C7B76115) 提供有关限制消费者组中每个会话 PGA 内存的更多信息。
>         
>     -   ["创建资源计划指令"](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN-GUID-3BDCC024-22DD-479D-A7C3-92E7145C854F) 提供有关使用 `DBMS_RESOURCE_MANAGER.CREATE_PLAN_DIRECTIVE` 过程创建资源计划指令的更多信息。
>         
> -   [Oracle Database PL/SQL 包和类型参考（Oracle Database PL/SQL Packages and Types Reference）](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS-GUID-8EC6C735-338D-46D4-B346-AD16D0622B30) 提供 `DBMS_RESOURCE_MANAGER.CREATE_PLAN_DIRECTIVE` 过程的语法。
