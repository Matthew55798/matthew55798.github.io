本章介绍如何调优系统全局区（SGA）。如果您正在使用自动内存管理（automatic memory management）来管理系统上的数据库内存，则无需按照本章所述对 SGA 进行调优。

本章包含以下主题：

-   [使用自动共享内存管理](tuning-system-global-area.zh.md)
    
-   [手动设置 SGA 组件大小](tuning-system-global-area.zh.md)
    
-   [监视共享内存管理](tuning-system-global-area.zh.md)
    
-   [使用内存列存储（In-Memory Column Store）提高查询性能](tuning-system-global-area.zh.md)
    
-   [使用 Memoptimized Rowstore 启用高性能数据流式处理](tuning-system-global-area.zh.md)
    

# 使用自动共享内存管理

自动共享内存管理（automatic shared memory management）通过自动分配 SGA 中的内存来简化 SGA 的配置，分配对象为以下内存池：

-   数据库缓冲区缓存（默认池）
    
-   共享池（shared pool）
    
-   大型池（large pool）
    
-   Java 池
    
-   Streams 池
    

自动共享内存管理由 `SGA_TARGET` 参数控制。`SGA_TARGET` 参数值的更改会自动调整这些内存池的大小。如果这些内存池设置为非零值，则自动共享内存管理会将这些值用作最小值。Oracle 建议您根据应用程序组件正常运行所需的最小内存量来设置这些最小值。

以下内存缓存是手动设置大小的组件，不受自动共享内存管理控制：

-   重做日志缓冲区（redo log buffer）
    
    重做日志缓冲区使用 `LOG_BUFFER` 初始化参数设置大小，如"[配置重做日志缓冲区](tuning-database-buffer-cache.zh.md)"中所述。
    
-   其他缓冲区缓存（如 `KEEP`、`RECYCLE` 和其他非默认块大小）
    
    `KEEP` 池使用 `DB_KEEP_CACHE_SIZE` 初始化参数设置大小，如"[配置 KEEP 池](tuning-database-buffer-cache.zh.md)"中所述。
    
    `RECYCLE` 池使用 `DB_RECYCLE_CACHE_SIZE` 初始化参数设置大小，如"[配置 RECYCLE 池](tuning-database-buffer-cache.zh.md)"中所述。
    
-   固定 SGA 和其他内部分配
    
    固定 SGA 和其他内部分配使用 `DB_nK_CACHE_SIZE` 初始化参数设置大小。
    

在自动共享内存管理计算自动调优内存池的值时，分配给这些内存缓存的内存将从 `SGA_TARGET` 参数的值中扣除。

以下各节介绍如何访问和设置 `SGA_TARGET` 参数的值：

-   [用于设置 SGA\_TARGET 参数的用户界面](tuning-system-global-area.zh.md)
    
-   [设置 SGA\_TARGET 参数](tuning-system-global-area.zh.md)
    

> 另请参阅：
> 
> -   [Oracle Database Concepts（Oracle 数据库概念）](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT802)，了解有关 SGA 的信息
>     
> -   [Oracle Database Administrator's Guide（Oracle 数据库管理员指南）](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN00207)，了解有关管理 SGA 的信息
>     
> -   [Oracle Database Administrator's Guide（Oracle 数据库管理员指南）](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN002)，了解有关使用初始化参数的信息

## 用于设置 SGA\_TARGET 参数的用户界面

本节介绍用于设置 `SGA_TARGET` 参数值的用户界面。

本节包含以下主题：

-   [在 Oracle Enterprise Manager Cloud Control 中设置 SGA\_TARGET 参数](tuning-system-global-area.zh.md)
    
-   [在命令行界面中设置 SGA\_TARGET 参数](tuning-system-global-area.zh.md)
    

### 在 Oracle Enterprise Manager Cloud Control 中设置 SGA\_TARGET 参数

您可以通过从"内存参数 SGA"页面访问 SGA 大小顾问（SGA Size Advisor），在 Oracle Enterprise Manager Cloud Control（Cloud Control）中更改 `SGA_TARGET` 参数的值。

### 在命令行界面中设置 SGA\_TARGET 参数

您可以通过查询 `V$SGA_TARGET_ADVICE` 视图并使用 `ALTER` `SYSTEM` 命令，在命令行界面中更改 `SGA_TARGET` 参数的值。

## 设置 SGA\_TARGET 参数

本节介绍如何通过设置 `SGA_TARGET` 参数的值来启用和禁用自动共享内存管理。

本节包含以下主题：

-   [启用自动共享内存管理](tuning-system-global-area.zh.md)
    
-   [禁用自动共享内存管理](tuning-system-global-area.zh.md)
    

### 启用自动共享内存管理

要启用自动共享内存管理，请设置以下初始化参数：

-   将 `STATISTICS_LEVEL` 设置为 `TYPICAL` 或 `ALL`
    
-   将 `SGA_TARGET` 设置为非零值
    
    `SGA_TARGET` 参数可以设置为小于或等于 `SGA_MAX_SIZE` 初始化参数值的值。将 `SGA_TARGET` 参数的值设置为您打算分配给 SGA 的内存量。
    

### 禁用自动共享内存管理

要禁用自动共享内存管理，请在实例启动时将 `SGA_TARGET` 参数的值动态设置为 0。

这将禁用自动共享内存管理，每个内存池将使用当前自动调优的大小。如有必要，您可以手动调整每个内存池的大小，如"[手动设置 SGA 组件大小](tuning-system-global-area.zh.md)"中所述。

# 统一程序全局区

统一程序全局区（PGA）池是一个共享全局区（SGA）组件，供某些可插拔数据库（PDB）用作 PGA 工作区，与多租户容器数据库（CDB）相比，这些 PDB 的每 CPU SGA 目标值较小。

PGA 允许使用自治数据仓库（ADW）PDB 替换自治事务处理（ATP）PDB。这是通过从 SGA 中透明地为 ADW PDB 分配部分 PGA 来实现的。

在 ATP-D 环境中，内存分为 SGA 和 PGA 使用两部分。SGA 由大页（large pages）支持，大页通常在虚拟机或主机启动时或内存碎片化之前的早期阶段预留。系统内存中的 SGA 部分根据事务处理需求进行配置，通常为 65% 用于 SGA、35% 用于 PGA。但是，ADW 可插拔数据库需要更多私有内存，通常范围为 35% 用于 SGA、65% 用于 PGA。遗憾的是，由于系统是为 ATP 配置的，因此无法将大页（为 SGA 配置）中的内存释放给 PGA 使用。一旦内存碎片化，将来很难回收大页。

统一 PGA 池是一种新的结构，允许将共享全局区（SGA）用于可插拔数据库（PDB）的程序全局区（PGA）。统一 PGA 仅在需要增长时才从缓冲区缓存请求完整的粒度单元（granule），并在不再需要时释放完整的粒度单元。在实例启动时，PGA 的最小大小可以为 0，也可以为下划线大小参数所定义的大小。

> 注：
> 
> 由于统一 PGA 池只能使用完整的粒度单元，因此需要谨慎考虑请求增长粒度单元的频率以及将它们归还给系统列表的速度。

# 手动设置 SGA 组件大小

如果系统未使用自动内存管理或自动共享内存管理，则必须手动配置以下 SGA 组件的大小：

-   数据库缓冲区缓存
    
    数据库缓冲区缓存使用 `DB_CACHE_SIZE` 初始化参数设置大小，如"[配置数据库缓冲区缓存](tuning-database-buffer-cache.zh.md)"中所述。
    
-   共享池
    
    共享池使用 `SHARED_POOL_SIZE` 初始化参数设置大小，如"[配置共享池](tuning-shared-pool-and-large-pool.zh.md)"中所述。
    
-   大型池
    
    大型池使用 `LARGE_POOL_SIZE` 初始化参数设置大小，如"[配置大型池](tuning-shared-pool-and-large-pool.zh.md)"中所述。
    
-   Java 池
    
    Java 池使用 `JAVA_POOL_SIZE` 初始化参数设置大小。
    
-   Streams 池
    
    Streams 池使用 `STREAMS_POOL_SIZE` 初始化参数设置大小。
    
-   IM 列存储
    
    IM 列存储使用 `INMEMORY_SIZE` 初始化参数设置大小。
    

这些参数的值也可以使用 `ALTER` `SYSTEM` 语句进行动态配置。

在配置这些 SGA 组件的大小之前，请考虑以下事项：

-   [SGA 大小设置单位](tuning-system-global-area.zh.md)
    
-   [SGA 的最大大小](tuning-system-global-area.zh.md)
    
-   [应用程序注意事项](tuning-system-global-area.zh.md)
    
-   [操作系统内存使用](tuning-system-global-area.zh.md)
    
-   [配置过程中的迭代](tuning-system-global-area.zh.md)
    

> 另请参阅：
> 
> -   [Oracle Database Java Developer's Guide（Oracle 数据库 Java 开发人员指南）](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=JJDEV-GUID-0E6A9749-5505-4009-AEC6-47C84947DCFA)，了解有关 Java 内存使用和 `JAVA_POOL_SIZE` 初始化参数的信息
>     
> -   [Oracle Database In-Memory Guide（Oracle 数据库内存指南）](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=INMEM-GUID-3CC8549A-A394-49CC-A907-AEB471A19CB3)，了解有关 `INMEMORY_SIZE` 初始化参数的信息

## SGA 大小设置单位

缓冲区缓存、共享池、大型池和 Java 池的内存以粒度单元（granule）为单位分配。如果 SGA 大小小于 1 GB，则粒度单元大小为 4MB；如果 SGA 大小大于 1 GB，则粒度单元大小变为 16MB。粒度单元大小在数据库实例启动时计算并固定。该大小在实例的整个生命周期内不会改变。

要查看 SGA 当前使用的粒度单元大小，请使用 `V$SGA_DYNAMIC_COMPONENTS` 视图。SGA 中的所有动态组件都使用相同的粒度单元大小。

## SGA 的最大大小

数据库实例可使用的最大内存量在实例启动时由 `SGA_MAX_SIZE` 初始化参数的值确定。您可以将 SGA 总大小扩展到等于 `SGA_MAX_SIZE` 参数的值。`SGA_MAX_SIZE` 参数的值默认为所有 SGA 组件的聚合设置。

如果未设置 `SGA_MAX_SIZE` 参数的值，则在必要时请减小一个缓存的大小，并将该内存重新分配给另一个缓存。或者，您可以将 `SGA_MAX_SIZE` 参数的值设置为大于所有 SGA 组件（如缓冲区缓存和共享池）的总和。这样做使您能够动态增加某个缓存的大小，而无需减小另一个缓存的大小。

> 注：
> 
> `SGA_MAX_SIZE` 参数的值无法动态调整大小。

## 应用程序注意事项

在配置内存时，应根据应用程序的需求适当设置内存缓存的大小。反之，调整应用程序对内存缓存的使用可以大幅降低资源需求。高效使用内存缓存还可以减轻相关资源（如闩锁（latch）、CPU 和 I/O 系统）的负载。

为获得最佳性能，请考虑以下事项：

-   设计缓存，以最高效的方式使用操作系统和数据库资源。
    
-   为 Oracle Database 内存结构分配内存，以最好地反映应用程序的需求。
    
-   如果对现有应用程序进行更改或添加，请调整 Oracle Database 内存结构的大小，以满足修改后应用程序的需求。
    
-   如果应用程序使用 Java，请调查是否需要修改 Java 池的默认配置。
    

> 另请参阅：
> 
> [Oracle Database Java Developer's Guide（Oracle 数据库 Java 开发人员指南）](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=JJDEV-GUID-D660F569-3654-4C5F-9D25-5D5A3E05E9AD)，了解有关 Java 内存使用的信息

## 操作系统内存使用

对于大多数操作系统，在配置内存时考虑以下事项非常重要：

-   [减少分页（paging）](tuning-system-global-area.zh.md)
    
-   [将 SGA 放入主内存](tuning-system-global-area.zh.md)
    
-   [为各个用户提供足够的内存](tuning-system-global-area.zh.md)
    

> 另请参阅：
> 
> 有关调优操作系统内存使用的更多信息，请参阅您的操作系统硬件和软件文档，以及针对您的操作系统的 Oracle 文档

### 减少分页

当操作系统仅为了将新页面加载到内存而将驻留在内存中的页面传输到磁盘时，就会发生分页（paging）。许多操作系统通过分页来容纳无法装入实际内存的大量信息。在大多数操作系统上，分页会降低性能。

要确定主机系统上是否发生大量分页，请使用操作系统实用程序检查操作系统。如果发生大量分页，则系统总内存可能不足以容纳已为其分配内存的内存缓存。请考虑增加系统上的总内存，或减少分配的内存量。

### 将 SGA 放入主内存

由于 SGA 的目的是将数据存储在内存中以便快速访问，因此 SGA 应驻留在主内存中。如果 SGA 的页面被交换到磁盘，则数据将无法再快速访问。在大多数操作系统上，分页的缺点远远超过大型 SGA 的优点。

本节包含以下主题：

-   [查看 SGA 内存分配](tuning-system-global-area.zh.md)
    
-   [将 SGA 锁定到物理内存](tuning-system-global-area.zh.md)
    

#### 查看 SGA 内存分配

要查看分配给 SGA 及其每个内部结构的内存量，请使用 SQL\*Plus 中的 `SHOW SGA` 语句，如下例所示：

```
SQL> SHOW SGA
```

此语句的输出可能类似于以下内容：

```
Total System Global Area  840205000 bytes
Fixed Size                   279240 bytes
Variable Size             520093696 bytes
Database Buffers          318767104 bytes
Redo Buffers                1064960 bytes
```

#### 将 SGA 锁定到物理内存

为防止 SGA 被换出（paged out），请考虑通过启用 `LOCK_SGA` 参数将 SGA 锁定到物理内存。启用 `LOCK_SGA` 参数后，数据库不会使用 `MEMORY_TARGET` 和 `MEMORY_MAX_TARGET` 参数。

### 为各个用户提供足够的内存

在设置 SGA 大小时，请确保为各个服务器进程以及系统上运行的任何其他程序留出足够的内存。

## 配置过程中的迭代

配置内存分配涉及根据应用程序的需求将可用内存分配给 Oracle Database 内存结构。分配给 Oracle Database 结构的内存会影响 Oracle Database 正常运行所需的物理 I/O 量。合理的初始内存配置可以表明 I/O 系统是否已有效配置。

完成内存配置过程的初始一轮后，可能有必要重复内存分配的各个步骤。后续的每一轮使您能够根据后续步骤中的更改对早期步骤进行调整。例如，减小缓冲区缓存的大小使您能够增加另一个内存结构（如共享池）的大小。

# 监视共享内存管理

[表 12-1](tuning-system-global-area.zh.md) 列出了提供有关 SGA 调整大小操作信息的视图。

表 12-1 共享内存管理视图

| 视图 | 说明 |
| --- | --- |
| `V$SGA_CURRENT_RESIZE_OPS` | 显示有关当前正在进行中的 SGA 调整大小操作的信息。 |
| `V$SGA_RESIZE_OPS` | 显示有关最近 800 次已完成的 SGA 调整大小操作的信息。这不包括当前正在进行中的操作。 |
| `V$SGA_DYNAMIC_COMPONENTS` | 显示有关 SGA 中动态组件的信息。此视图汇总了实例启动后发生的所有已完成的 SGA 调整大小操作的信息。 |
| `V$SGA_DYNAMIC_FREE_MEMORY` | 显示有关可供将来动态 SGA 调整大小操作使用的 SGA 内存量的信息。 |

> 另请参阅：
> 
> [Oracle Database Reference（Oracle 数据库参考）](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN)，了解有关这些视图的信息

# 使用内存列存储提高查询性能

内存列存储（IM 列存储）是系统全局区（SGA）的可选部分，以列格式（columnar format）存储表、分区和其他数据库对象的副本，并且此列式数据针对快速扫描进行了优化。由于 IM 列存储将数据库对象存储在内存中，因此与对存储在磁盘上的数据执行这些操作相比，Oracle Database 可以更快地对这些数据执行扫描、查询、连接和聚合操作。

> 注：
> 
> -   IM 列存储和数据库缓冲区缓存存储相同的数据，但格式不同。IM 列存储不会取代数据库缓冲区缓存中基于行的存储，而是对其进行补充，以实现更好的查询性能。
>     
> -   IM 列存储从 Oracle Database 12c 第 1 版（12.1.0.2）开始可用。

> 另请参阅：
> 
> [Oracle Database In-Memory Guide（Oracle 数据库内存指南）](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=INMEM-GUID-BFA53515-7643-41E5-A296-654AB4A9F9E7)，了解有关 IM 列存储的更多信息

# 使用 Memoptimized Rowstore 启用高性能数据流式处理

Memoptimized Rowstore（内存优化行存储）为应用程序（如物联网（IoT）应用程序）启用高性能数据流式处理。

本节包含以下主题：

-   [关于 Memoptimized Rowstore](tuning-system-global-area.zh.md)
    
-   [使用快速摄取（Fast Ingest）](tuning-system-global-area.zh.md)
    
-   [使用快速查找（Fast Lookup）](tuning-system-global-area.zh.md)
    

## 关于 Memoptimized Rowstore

Memoptimized Rowstore 为应用程序（如物联网（IoT）应用程序）启用高性能数据流式处理，这类应用程序通常以单行插入的方式同时从大量客户端流式传入少量数据，并且以非常高的频率为客户查询数据。

Memoptimized Rowstore 提供以下功能：

-   快速摄取（Fast Ingest）
    
    快速摄取优化了向数据库进行高频单行数据插入的处理。快速摄取使用大型池在将插入写入磁盘之前对其进行缓冲，以提高数据插入性能。
    
-   快速查找（Fast Lookup）
    
    快速查找支持为高频查询从数据库快速检索数据。快速查找使用 SGA 中称为 memoptimize 池的独立内存区域来缓冲从表查询的数据，以提高查询性能。
    
    > 注：
    > 
    > 要使用快速查找，您必须使用 `MEMOPTIMIZE_POOL_SIZE` 初始化参数为 memoptimize 池分配适当大小的内存。
    

> 另请参阅：
> 
> -   "[使用快速摄取](tuning-system-global-area.zh.md)"
>     
> -   "[使用快速查找](tuning-system-global-area.zh.md)"

## 使用快速摄取（Fast Ingest）

快速摄取优化了应用程序（如物联网（IoT）应用程序）向数据库进行高频单行数据插入的处理。

快速摄取使用 `MEMOPTIMIZE_WRITE` 提示（hint）将数据插入到指定为 `MEMOPTIMIZE FOR WRITE` 的表中。数据库会暂时将这些插入缓冲在大型池中，并在将这些缓冲的插入写入磁盘时自动提交更改。这些更改无法回滚。

使用快速摄取的插入也称为延迟插入（deferred insert），因为它们最初缓冲在大型池中，之后由后台进程异步写入磁盘。

使用快速摄取将数据插入表的步骤

以下是使用快速摄取将数据插入表的步骤：

1.  通过在执行 `CREATE TABLE` 或 `ALTER TABLE` 语句时指定 `MEMOPTIMIZE FOR WRITE` 子句，为快速摄取启用表。
    
    ```
    SQL> create table test_fast_ingest (
    id number primary key,
    test_col varchar2(15))
    segment creation immediate
    memoptimize for write;
    
    Table created.
    ```
    
    有关详细信息，请参见"[为快速摄取启用表](tuning-system-global-area.zh.md)"。
    
2.  通过在执行 `INSERT` 语句时指定 `MEMOPTIMIZE_WRITE` 提示，为插入启用快速摄取。
    
    以下示例并非快速摄取的预期用法，但演示了其机制。
    
    ```
    SQL> insert /*+ memoptimize_write */ into test_fast_ingest values (1, 'test');
    
    1 row created
    
    SQL> insert /*+ memotimize_write */ into test_fast_ingest values (2, 'test');
    
    1 row created
    ```
    
    有关详细信息，请参见"[指定用于数据插入的快速摄取提示](tuning-system-global-area.zh.md)"。
    

上述两次插入的结果是将数据写入 SGA 大型池中的摄取缓冲区（ingest buffer）。在某个时刻，这些数据会被刷新（flush）到 `TEST_FAST_INGEST` 表。在此之前，数据不具有持久性。

由于快速摄取（fast-ingest）的目的是支持高性能数据流式处理，因此更实际的架构是让一个或多个应用程序或摄取服务器收集数据，并将插入批量提交给数据库。

首次执行插入时，将从大型池分配快速摄取区域。分配的内存量会写入 `alert.log`。

```
Memoptimize Write allocated 2055M from large pool
```

如果请求连最低内存需求都无法分配，则会向 `alert.log` 写入一条错误消息。

```
Memoptimize Write disabled. Unable to allocate sufficient memory from large pool.
```

关于快速摄取的详细信息

快速摄取（fast-ingest）旨在支持生成大量信息性数据的应用程序，这些数据在总体上具有重要价值，但未必需要完整的 ACID 保证。物联网（IoT）中的许多应用程序具有快速的"发出即忘（fire and forget）"型工作负载，例如传感器数据、智能电表数据甚至交通摄像头数据。对于这些应用程序，可能会收集大量数据并写入数据库以供以后分析。

下图说明了 Memoptimized Rowstore – 快速摄取（Fast Ingest）功能的工作原理。

图 12-1 高频插入的快速摄取（Fast-Ingest）。

![alt=图 12-1 的说明如下](../.img/tgdba_fast-ingest2.png)  
[“图 12-1 高频插入的快速摄取（Fast-Ingest）”的说明](img_text/fast-ingest2.zh.md)

摄取的数据在大型池中批量暂存，不会立即写入数据库。因此，摄取过程非常快。可以高效地摄取大量数据，而无需逐行处理。但是，如果在摄取的数据写入数据库文件之前数据库发生故障，则可能会丢失数据。

快速摄取与正常的 Oracle Database 事务处理截然不同，在正常事务处理中，数据会被记录，一旦"写入"（即提交）数据库便不会丢失。为了获得最大的摄取吞吐量，会绕过正常的 Oracle 事务机制，应用程序有责任检查所有数据是否确实已写入数据库。已添加特殊的 API，可以调用这些 API 来检查数据是否已写入数据库。

在快速摄取的上下文中，`commit`（提交）操作没有意义，因为它不是传统意义上的 Oracle 事务。无法回滚这些插入。在数据从快速摄取缓冲区刷新到磁盘之前，您也无法查询这些数据。您可以通过查询 `V$MEMOPTIMIZE_WRITE_AREA` 视图来查看有关快速摄取缓冲区的一些管理信息。

您还可以使用 `DBMS_MEMOPTIMIZE` 和 `DBMS_MEMOPTIMIZE_ADMIN` 包来执行诸如将快速摄取数据从大型池中刷新以及确定已刷新数据的序列 ID 等功能。

仅当数据从大型池中的快速摄取区域写入磁盘时，才会执行索引操作和约束检查。如果后台进程将数据写入磁盘时发生主键冲突，则数据库不会将这些行写入数据库。

假设（对大多数应用程序而言，但并非全部）所有插入的数据都需要写入数据库，那么应用程序的插入进程必须在销毁数据之前检查插入的数据是否确实已写入数据库，这一点至关重要。只有得到该确认后，才能从插入进程中删除这些数据。

> 另请参阅：
> 
> -   [快速摄取表的先决条件](tuning-system-global-area.zh.md)
>     
> -   [为快速摄取启用表](tuning-system-global-area.zh.md)
>     
> -   [指定用于数据插入的快速摄取提示](tuning-system-global-area.zh.md)
>     
> -   [管理大型池中的快速摄取数据](tuning-system-global-area.zh.md)
>     
> -   [禁用表的快速摄取](tuning-system-global-area.zh.md)
>     
> -   [Oracle Database Concepts（Oracle 数据库概念）](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT-GUID-07D4439A-8E4E-4FBC-A403-1B0F0B9E0058)，了解有关延迟插入机制的更多信息

### 快速数据摄取（Fast Ingest）表的先决条件

快速数据摄取（fast ingest）不支持具有某些特征、对象或分区的表。

如果自治数据库（Autonomous Database）支持某项功能且没有该限制，则会作出相应注明。

-   具有以下特征的表不能使用快速数据摄取：
    
    -   磁盘压缩（disk compression）
    -   内存压缩（in-memory compression）
    -   基于函数的索引（function-based indexes）
    -   域索引（domain indexes）
    -   位图索引（bitmap indexes）
    -   位图连接索引（bitmap join indexes）
    -   REF 类型（ref types）
    -   VARRAY 类型（varray types）
    -   OID$ 类型（OID$ types）
    -   未使用的列
    -   LOB
    -   触发器（triggers）
    -   二进制列（binary columns）
    -   外键（foreign keys）
    -   行归档（row archival）
    -   不可见列 \[Autonomous Database 支持虚拟列。\]
-   以下对象不能使用快速数据摄取。
    
    -   临时表（Temporary tables）
    -   嵌套表（Nested tables）
    -   索引组织表（Index organized tables）
    -   外部表（External tables）
    -   按需刷新的物化视图（Materialized views with on-demand refresh）
    -   不支持子分区。\[Autonomous Database 支持子分区。\]
-   以下分区类型不受支持。
    
    -   REFERENCE
    -   SYSTEM
    -   INTERVAL \[Autonomous Database 支持此项。\]
    -   AUTOLIST \[Autonomous Database 支持此项。\]

以下是一些有关快速数据摄取的补充注意事项：

-   假定（对于大多数应用程序而言，但并非全部）所有插入的数据都需要写入数据库，那么应用程序必须实现进程检查，以确认插入的数据在实际销毁之前已确实写入数据库。只有在获得该确认之后，才能从插入进程中删除这些数据。
    
-   由于快速数据摄取在大型池（large pool）中缓冲数据，因此系统发生故障时存在数据丢失的可能性。为避免数据丢失，客户端必须在执行插入后保留数据的本地副本，以便在数据写入磁盘之前发生系统故障时能够重放这些插入。客户端可以使用 `DBMS_MEMOPTIMIZE` 包子程序跟踪插入的持久性（durability）。插入写入磁盘后，客户端可以销毁其插入数据的本地副本。
    
-   查询不会从大型池读取数据，因此，使用快速数据摄取插入的数据在写入磁盘之前无法被查询。
    
-   快速数据摄取支持索引操作，与常规插入类似。但是，对于快速数据摄取，数据库在将数据写入磁盘时执行索引操作，而不是在将数据写入大型池时执行。
    
-   大型池中分配给快速数据摄取缓冲区的空间一旦创建即为固定大小。如果缓冲区已满，后续摄取将等待后台进程排空缓冲区。
    

> 注：
> 
> 一个表可以配置为同时使用快速数据摄取和快速查找。

### 启用表的快速数据摄取（Fast Ingest）

您可以通过在 `CREATE TABLE` 或 `ALTER TABLE` 语句中指定 `MEMOPTIMIZE FOR WRITE` 子句来启用表的快速数据摄取。

要启用表的快速数据摄取：

1.  在 SQL\*Plus 中，以具有 `ALTER TABLE` 权限的用户身份登录数据库。
    
2.  运行带有 `MEMOPTIMIZE FOR WRITE` 子句的 `CREATE TABLE` 或 `ALTER TABLE` 语句。
    
    以下示例创建一个新表 `test_fast_ingest` 并为其启用快速数据摄取：
    
    ```
    CREATE TABLE test_fast_ingest (
         id        NUMBER(5) PRIMARY KEY,
         test_col  VARCHAR2(15))
      SEGMENT CREATION IMMEDIATE
      MEMOPTIMIZE FOR WRITE;
    ```
    
    以下示例为现有表 `hr.employees` 启用快速数据摄取：
    
    ```
    ALTER TABLE hr.employees MEMOPTIMIZE FOR WRITE;
    ```
    

### 为数据插入指定使用快速数据摄取的提示（Hint）

您可以通过在 `INSERT` 语句中指定 `MEMOPTIMIZE_WRITE` 提示（hint）来对数据插入使用快速数据摄取。

先决条件

此任务假定：

-   表已启用快速数据摄取。
    
-   优化器（optimizer）允许使用提示，即 `optimizer_ignore_hints=FALSE`。
    

要对数据插入使用快速数据摄取：

1.  在 SQL\*Plus 中，以具有向表中插入数据权限的用户身份登录数据库。
    
2.  对已启用快速数据摄取的表运行带有 `MEMOPTIMIZE_WRITE` 提示的 `INSERT` 语句。
    
    例如：
    
    ```
    INSERT  /*+ MEMOPTIMIZE_WRITE */ INTO test_fast_ingest VALUES (1,'test');
    ```
    

> 另请参阅：
> 
> “[启用表的快速数据摄取](tuning-system-global-area.zh.md)”

### 禁用表的快速数据摄取

您可以通过在 `ALTER TABLE` 语句中指定 `NO MEMOPTIMIZE FOR WRITE` 子句来禁用表的快速数据摄取。

要禁用表的快速数据摄取：

1.  在 SQL\*Plus 中，以具有 `ALTER TABLE` 权限的用户身份登录数据库。
    
2.  运行带有 `NO MEMOPTIMIZE FOR WRITE` 子句的 `ALTER TABLE` 语句。
    
    以下示例禁用表 `hr.employees` 的快速数据摄取：
    
    ```
    ALTER TABLE hr.employees NO MEMOPTIMIZE FOR WRITE;
    ```
    

### 管理大型池中的快速数据摄取数据

您可以使用 `V$MEMOPTIMIZE_WRITE_AREA` 视图查看大型池中的快速数据摄取数据。您还可以使用 `DBMS_MEMOPTIMIZE` 和 `DBMS_MEMOPTIMIZE_ADMIN` 包的子程序查看和控制大型池中的快速数据摄取数据。

V$MEMOPTIMIZE\_WRITE\_AREA 视图概述

`V$MEMOPTIMIZE_WRITE_AREA` 视图提供有关快速数据摄取在大型池中的内存使用情况和数据插入的以下信息：

-   为大型池中的快速数据摄取数据分配的内存总量
    
-   大型池中的快速数据摄取数据当前使用的内存总量
    
-   大型池中当前可用于存储快速数据摄取数据的空闲内存总量
    
-   数据仍在大型池中且尚未写入磁盘的快速数据摄取插入操作数
    
-   当前使用快速数据摄取向数据库插入数据的客户端数
    

> 另请参阅：
> 
> 有关 `V$MEMOPTIMIZE_WRITE_AREA` 视图的信息，请参阅 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-C6904827-0F5B-436B-8C2D-0E487EB8BE70)

DBMS\_MEMOPTIMIZE 包子程序概述

您可以使用 `DBMS_MEMOPTIMIZE` 包的以下子程序查看和控制大型池中的快速数据摄取数据：

| 子程序                 | 说明                                                                                                  |
| ---------------------- | ----------------------------------------------------------------------------------------------------- |
| `GET_APPLY_HWM_SEQID`  | 返回所有会话成功写入磁盘的数据记录的序列号低高水位线（low HWM）。                                      |
| `GET_WRITE_HWM_SEQID`  | 返回当前会话写入大型池的数据记录的序列号高水位线（HWM）。                                             |
| `WRITE_END`            | 将当前会话的所有快速数据摄取数据从大型池刷新到磁盘。                                                  |

> 另请参阅：
> 
> 有关 `DBMS_MEMOPTIMIZE` 包的信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS-GUID-49F0E799-97F0-41E7-9CD3-24AE3CAA8105)

DBMS\_MEMOPTIMIZE\_ADMIN 包子程序概述

您可以使用 `DBMS_MEMOPTIMIZE_ADMIN` 包的以下子程序控制大型池中的快速数据摄取数据：

| 子程序          | 说明                                                                             |
| --------------- | -------------------------------------------------------------------------------- |
| `WRITES_FLUSH`  | 将所有会话的所有快速数据摄取数据从大型池刷新到磁盘。                              |

> 另请参阅：
> 
> 有关 `DBMS_MEMOPTIMIZE_ADMIN` 包的信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS-GUID-8D800B44-7360-4C8D-B91A-EBA7466D43B2)

## 使用快速查找（Fast Lookup）

快速查找可为应用程序（例如物联网（Internet of Things，IoT）应用程序）提供从数据库表快速检索数据的能力。

快速查找使用存储在名为 memoptimize 池的系统全局区（SGA）缓冲区区域中的哈希索引（hash index），以提供对永久固定在缓冲区缓存（buffer cache）中的表块的快速访问，从而避免磁盘 I/O（输入/输出）并提高查询性能。

对表使用快速查找的步骤

以下是对表使用快速查找的步骤：

1.  启用 memoptimize 池
    
    通过将 `MEMOPTIMIZE_POOL_SIZE` 初始化参数设置为非零值即可完成此任务。
    
    有关详细信息，请参阅“[启用 memoptimize 池](tuning-system-global-area.zh.md)”。
    
2.  启用表的快速查找
    
    通过在 `CREATE TABLE` 或 `ALTER TABLE` 语句中指定 `MEMOPTIMIZE FOR READ` 子句即可完成此任务。
    
    有关详细信息，请参阅“[启用表的快速查找](tuning-system-global-area.zh.md)”。
    

使用快速查找的限制

以下是使用快速查找的限制：

-   启用快速查找的表不能进行压缩（compression）。
    
-   启用快速查找的表必须启用主键约束。
    

> 注：
> 
> 一个表可以配置为同时使用快速数据摄取和快速查找。

> 另请参阅：
> 
> -   [启用 memoptimize 池](tuning-system-global-area.zh.md)
>     
> -   [启用表的快速查找](tuning-system-global-area.zh.md)
>     
> -   [禁用表的快速查找](tuning-system-global-area.zh.md)
>     
> -   [管理 memoptimize 池中的快速查找数据](tuning-system-global-area.zh.md)
>     
> -   有关 memoptimize 池内存体系结构的信息，请参阅 [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT-GUID-D58DC90F-0ABB-4B1E-96C1-6094A04A5E12)
>     
> -   有关 `MEMOPTIMIZE_POOL_SIZE` 初始化参数的信息，请参阅 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-D33BB2FE-94A7-475F-B8C8-CC9AC61B502F)

### 启用 memoptimize 池

必须先启用 memoptimize 池，然后才能使用快速查找。memoptimize 池驻留在 SGA 中，存储已启用快速查找的表的数据和哈希索引。

先决条件

此任务假定 `COMPATIBLE` 初始化参数设置为 `18.0.0` 或更高版本。

要启用 memoptimize 池：

1.  在 SQL\*Plus 中，以具有管理权限的用户身份登录数据库。
    
2.  将 `MEMOPTIMIZE_POOL_SIZE` 初始化参数设置为非零值。最小设置为 `100 MB`。使用 `ALTER SYSTEM` 语句在服务器参数文件（SPFILE）中设置此初始化参数时，必须指定 `SCOPE=SPFILE`。
    
    例如，以下语句将 memoptimize 池大小设置为 10 GB：
    
    ```
    ALTER SYSTEM SET MEMOPTIMIZE_POOL_SIZE = 10G SCOPE=SPFILE;
    ```
    
3.  重新启动数据库以使更改生效。
    

示例：启用 memoptimize 池

假定 `MEMOPTIMIZE_POOL_SIZE` 初始化参数最初设置为 0。以下示例通过将 `MEMOPTIMIZE_POOL_SIZE` 设置为 10 GB 来启用 memoptimize 池：

```
SQL> SHOW PARAMETER MEMOPTIMIZE_POOL_SIZE

NAME                   TYPE         VALUE
---------------------  -----------  -----
memoptimize_pool_size  big integer  0

SQL> ALTER SYSTEM SET MEMOPTIMIZE_POOL_SIZE=10G SCOPE=SPFILE;

System altered.

SQL> SHUTDOWN IMMEDIATE
Database closed.
Database dismounted.
ORACLE instance shut down.

SQL> STARTUP
ORACLE instance started.

Total System Global Area 1.1832E+10 bytes
Fixed Size                  9010864 bytes
Variable Size            1.1799E+10 bytes
Database Buffers           16777216 bytes
Redo Buffers                7766016 bytes
Database mounted.
Database opened.

SQL> SHOW PARAMETER MEMOPTIMIZE_POOL_SIZE

NAME                   TYPE         VALUE
---------------------  -----------  -----
memoptimize_pool_size  big integer  10G
```

> 注：
> 
> `MEMOPTIMIZE_POOL_SIZE` 值会计入 `SGA_TARGET`，但数据库不会自动增大或缩小 memoptimize 池。例如，如果 `SGA_TARGET` 为 10 GB，且 `MEMOPTIMIZE_POOL_SIZE` 为 1 GB，则除 memoptimize 池之外，SGA 内存共有 9 GB 可用。

> 另请参阅：
> 
> -   有关 memoptimize 池内存体系结构的信息，请参阅 [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT-GUID-D58DC90F-0ABB-4B1E-96C1-6094A04A5E12)
>     
> -   有关 `MEMOPTIMIZE_POOL_SIZE` 初始化参数的信息，请参阅 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-D33BB2FE-94A7-475F-B8C8-CC9AC61B502F)

### 启用表的快速查找

您可以通过在 `CREATE TABLE` 或 `ALTER TABLE` 语句中指定 `MEMOPTIMIZE FOR READ` 子句来启用表的快速查找。

先决条件

此任务假定已启用 memoptimize 池。

要启用表的快速查找：

1.  在 SQL\*Plus 中，以具有 `ALTER TABLE` 权限的用户身份登录数据库。
    
2.  对需要启用快速查找的表运行带有 `MEMOPTIMIZE FOR READ` 子句的 `CREATE TABLE` 或 `ALTER TABLE` 语句。
    
    以下示例创建一个新表 `test_fast_lookup` 并为其启用快速查找：
    
    ```
    CREATE TABLE test_fast_lookup (
         id        NUMBER(5) PRIMARY KEY,
         test_col  VARCHAR2(15))
      MEMOPTIMIZE FOR READ;
    ```
    
    以下示例为现有表 `hr.employees` 启用快速查找：
    
    ```
    ALTER TABLE hr.employees MEMOPTIMIZE FOR READ;
    ```
    

> 另请参阅：
> 
> -   [启用 memoptimize 池](tuning-system-global-area.zh.md)
>     
> -   [禁用表的快速查找](tuning-system-global-area.zh.md)
>     
> -   [管理 memoptimize 池中的快速查找数据](tuning-system-global-area.zh.md)

### 禁用表的快速查找

您可以通过在 `ALTER TABLE` 语句中指定 `NO MEMOPTIMIZE FOR READ` 子句来禁用表的快速查找。

先决条件

此任务假定表已启用快速查找。

要禁用表的快速查找：

1.  在 SQL\*Plus 中，以具有 `ALTER TABLE` 权限的用户身份登录数据库。
    
2.  对需要禁用快速查找的表运行带有 `NO MEMOPTIMIZE FOR READ` 子句的 `ALTER TABLE` 语句。
    
    以下示例禁用表 `hr.employees` 的快速查找：
    
    ```
    ALTER TABLE hr.employees NO MEMOPTIMIZE FOR READ;
    ```
    

> 另请参阅：
> 
> “[启用表的快速查找](tuning-system-global-area.zh.md)”

### 管理 memoptimize 池中的快速查找数据

memoptimize 池存储所有已启用快速查找的表的数据（快速查找数据）。您可以使用 `DBMS_MEMOPTIMIZE` 包子程序显式删除或填充（populate）memoptimize 池中表的快速查找数据。

DBMS\_MEMOPTIMIZE 包子程序概述

以下 `DBMS_MEMOPTIMIZE` 包子程序可用于删除或填充 memoptimize 池中表的快速查找数据：

| 子程序         | 说明                                                      |
| -------------- | --------------------------------------------------------- |
| `DROP_OBJECT`  | 从 memoptimize 池中删除表的快速查找数据。                 |
| `POPULATE`     | 填充 memoptimize 池中表的快速查找数据。                   |

> 另请参阅：
> 
> -   “[启用表的快速查找](tuning-system-global-area.zh.md)”
>     
> -   “[启用 memoptimize 池](tuning-system-global-area.zh.md)”
>     
> -   有关 `DBMS_MEMOPTIMIZE` 包的信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS-GUID-49F0E799-97F0-41E7-9CD3-24AE3CAA8105)
>     
> -   有关 memoptimize 池内存体系结构的信息，请参阅 [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT-GUID-D58DC90F-0ABB-4B1E-96C1-6094A04A5E12)
