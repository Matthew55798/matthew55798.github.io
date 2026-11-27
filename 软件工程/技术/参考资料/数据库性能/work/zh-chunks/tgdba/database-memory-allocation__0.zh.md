本章介绍 Oracle Database 中的内存分配以及用于管理内存的各种方法。

本章包含以下主题：

-   [关于数据库内存缓存和其他内存结构](database-memory-allocation.zh.md)
    
-   [数据库内存管理方法](database-memory-allocation.zh.md)
    
-   [使用自动内存管理](database-memory-allocation.zh.md)
    
-   [监视内存管理](database-memory-allocation.zh.md)
    

# 关于数据库内存缓存和其他内存结构

Oracle Database 将信息存储在内存缓存和磁盘上。内存访问比磁盘访问快得多。与内存访问相比，磁盘访问（物理 I/O）需要耗费大量时间，通常在 10 毫秒量级。由于设备驱动程序和操作系统事件调度程序中的路径长度，物理 I/O 还会增加所需的 CPU 资源。因此，对于频繁访问对象的数据请求，由内存来执行比同时要求磁盘访问更为高效。正确调整 Oracle Database 内存缓存的大小并有效使用它们可极大地提高数据库性能。

影响性能的主要 Oracle Database 内存缓存包括：

-   数据库缓冲区缓存（database buffer cache）
    
    数据库缓冲区缓存存储从磁盘读取的数据块。
    
-   重做日志缓冲区（redo log buffer）
    
    重做日志缓冲区存储对缓冲区缓存中数据块所做更改的重做条目（redo entry）。
    
-   共享池（shared pool）
    
    共享池缓存多种不同类型的数据，主要由以下组件组成：
    
    -   库缓存（library cache）
        
    -   数据字典缓存（data dictionary cache）
        
    -   服务器结果缓存（server result cache）
        
-   大型池（large pool）
    
    大型池为以下 Oracle Database 功能提供大型内存分配：
    
    -   共享服务器体系结构
        
    -   并行查询
        
    -   恢复管理器（Recovery Manager，简称 RMAN）
        
-   Java 池（Java pool）
    
    Java 池存储特定于会话的 Java 代码和 Java 虚拟机（Java Virtual Machine，简称 JVM）数据。
    
-   Streams 池（Streams pool）
    
    Streams 池为 Oracle 高级队列（Oracle Advanced Queuing，简称 AQ）和复制进程提供内存。
    
-   进程私有内存（process-private memory）
    
    进程私有内存包括用于排序和哈希连接（hash join）等操作的内存。
    
-   内存列存储（IM 列存储）
    
    从 Oracle Database 12c 第 1 版（12.1.0.2）开始，IM 列存储是一个可选的静态 SGA 池，用于存储表和分区的副本。在 IM 列存储中，数据以特殊的列式格式存储，从而提高了扫描（scan）、连接（join）和聚合（aggregation）等操作的性能。
    
    > 注意：
    > 
    > IM 列存储不会取代缓冲区缓存，而是作为补充，使两个内存区域可以以不同格式存储相同的数据。
    

> 另请参阅：
> 
> 有关 Oracle Database 内存体系结构的信息，请参阅 [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT007)。

# 数据库内存管理方法

内存管理的目标是尽可能减少物理 I/O 开销，既可以通过提高所需数据位于内存中的可能性，也可以通过使检索所需数据的过程更高效来实现。要实现这一目标，正确调整 Oracle Database 内存缓存的大小并有效使用它们至关重要。

Oracle Database 提供以下方法来管理数据库内存：

-   [自动内存管理](database-memory-allocation.zh.md)
    
-   [自动共享内存管理](database-memory-allocation.zh.md)
    
-   [手动共享内存管理](database-memory-allocation.zh.md)
    
-   [自动 PGA 内存管理](database-memory-allocation.zh.md)
    
-   [手动 PGA 内存管理](database-memory-allocation.zh.md)
    

## 自动内存管理

自动内存管理使 Oracle Database 能够自动管理和调优数据库内存。在自动内存管理模式下，共享全局区（SGA）和程序全局区（实例 PGA）内存的管理完全由 Oracle Database 处理。此方法自动化程度最高，是 Oracle 强烈推荐的方法。在手动设置任何内存池大小之前，强烈建议考虑使用自动内存管理。

有关使用自动内存管理的信息，请参阅"[使用自动内存管理](database-memory-allocation.zh.md)"。

## 自动共享内存管理

如果禁用了自动内存管理，则 Oracle Database 将使用自动共享内存管理来管理 SGA 内存。在此模式下，Oracle Database 会根据您为 SGA 总内存设置的目标大小，自动将内存分配给各个 SGA 组件。

有关使用自动共享内存管理的信息，请参阅"[使用自动共享内存管理](tuning-system-global-area.zh.md)"。

## 手动共享内存管理

如果同时禁用了自动内存管理和自动共享内存管理，则必须通过调整 SGA 中各个内存池的大小来手动管理 SGA 内存。虽然此模式使您可以完全控制 SGA 内存的分配方式，但它需要付出最多的努力，因为必须持续手动调优 SGA 组件。

有关使用手动共享内存管理的信息，请参阅"[手动调整 SGA 组件大小](tuning-system-global-area.zh.md)"。

## 自动 PGA 内存管理

如果禁用了自动内存管理，则 Oracle Database 将使用自动 PGA 内存管理来管理 PGA 内存。在此模式下，Oracle Database 会根据您为 PGA 总内存设置的目标大小，自动将内存分配给实例 PGA 中的工作区（work area）。

有关自动 PGA 内存管理的信息，请参阅 [调优程序全局区](tuning-program-global-area.zh.md)。

## 手动 PGA 内存管理

如果同时禁用了自动内存管理和自动 PGA 内存管理，则必须通过调整每个工作区专用的 PGA 内存部分来手动管理 PGA 内存。由于工作负载总是在变化，此方法可能非常困难，Oracle 不建议使用。尽管 Oracle Database 支持手动 PGA 内存管理，但 Oracle 强烈建议改用自动内存管理或自动 PGA 内存管理。

# 使用自动内存管理

要使用自动内存管理，请设置以下初始化参数：

-   `MEMORY_TARGET`
    
    `MEMORY_TARGET` 初始化参数指定目标内存大小。数据库会根据为此参数指定的值进行调优，根据需要重新分配 SGA 与实例 PGA 之间的内存。此参数是动态的，因此无需重新启动数据库即可随时更改其值。
    
-   `MEMORY_MAX_TARGET`
    
    `MEMORY_MAX_TARGET` 初始化参数指定最大内存大小。为此参数指定的值用作 `MEMORY_TARGET` 初始化参数可以设置的上限。此参数是静态的，因此实例启动后无法更改其值。
    

如果需要有关 `MEMORY_TARGET` 参数的调优建议，请使用 `V$MEMORY_TARGET_ADVICE` 视图。

> 另请参阅：
> 
> 有关使用自动内存管理的信息，请参阅 [Oracle Database Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN11011)。

# 监视内存管理

[表 11-1](database-memory-allocation.zh.md) 列出了提供有关内存大小调整操作信息的视图。

表 11-1 内存管理视图

| 视图 | 说明 |
| --- | --- |
| `V$MEMORY_CURRENT_RESIZE_OPS` | 显示当前正在进行的内存大小调整操作（包括自动和手动）的信息。 |
| `V$MEMORY_DYNAMIC_COMPONENTS` | 显示所有动态调优的内存组件的当前大小信息，包括 SGA 和实例 PGA 的总大小。 |
| `V$MEMORY_RESIZE_OPS` | 显示最近 800 个已完成的内存大小调整操作（包括自动和手动）的信息。这不包括当前正在进行中的操作。 |
| `V$MEMORY_TARGET_ADVICE` | 显示针对 `MEMORY_TARGET` 初始化参数的调优建议。 |

> 另请参阅：
> 
> 有关这些视图的详细信息，请参阅 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN)。
