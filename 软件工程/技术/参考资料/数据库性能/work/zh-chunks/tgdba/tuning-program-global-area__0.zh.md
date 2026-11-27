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
