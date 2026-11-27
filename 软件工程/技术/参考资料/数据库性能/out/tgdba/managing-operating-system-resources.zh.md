本章介绍如何调优操作系统，以使 Oracle Database 获得最佳性能。

本章包含以下章节：

-   [了解操作系统性能问题](managing-operating-system-resources.zh.md)
    
-   [解决操作系统问题](managing-operating-system-resources.zh.md)
    
-   [了解 CPU](managing-operating-system-resources.zh.md)
    
-   [解决 CPU 问题](managing-operating-system-resources.zh.md)
    

> 另请参阅：
> 
> -   您的操作系统文档
>     
> -   您的 Oracle Database 平台相关文档，其中包含针对您平台的具体调优信息

# 了解操作系统性能问题

操作系统性能问题通常涉及进程管理、内存管理和调度。如果您已经调优了 Oracle 数据库实例，但仍需要提高性能，请核实您的工作或尝试减少系统时间。确保有足够的 I/O（输入/输出）带宽、CPU 处理能力和交换空间（swap space）。但是，不要期望进一步调优操作系统会对应用程序性能产生显著影响。与单纯调优操作系统相比，更改 Oracle Database 配置或应用程序更有可能对操作系统效率产生更显著的差异。

例如，如果应用程序经历过多的缓冲区忙等待（buffer busy waits），则系统调用的次数会增加。如果通过调优应用程序来减少缓冲区忙等待，则系统调用的次数会减少。

本节涵盖以下与操作系统性能问题相关的主题：

-   [使用操作系统缓存](managing-operating-system-resources.zh.md)
    
-   [内存使用情况](managing-operating-system-resources.zh.md)
    
-   [使用操作系统资源管理器](managing-operating-system-resources.zh.md)
    

## 使用操作系统缓存

操作系统和设备控制器提供的数据缓存不会直接与 Oracle Database 的缓存管理冲突。尽管如此，这些结构仍可能消耗资源，而带来的性能收益却很少或没有。当数据库文件存储在 Linux 或 UNIX 文件系统中时，这种情况最为明显。默认情况下，所有数据库 I/O 都经过文件系统缓存。

在某些 Linux 和 UNIX 系统上，可以对文件存储（filestore）使用直接 I/O（direct I/O）。这种配置允许在文件系统内访问数据库文件，同时绕过文件系统缓存。直接 I/O 可节省 CPU 资源，并允许文件系统缓存专用于非数据库活动，例如程序文本和假脱机文件（spool file）。

> 注意：
> 
> 此问题不会在 Windows 上发生。数据库发出的所有文件请求都会绕过文件系统中的缓存。

尽管由于 Oracle Database 缓冲区缓存（buffer cache）会缓冲块，操作系统缓存常常是多余的，但在某些情况下，数据库不会使用数据库缓冲区缓存。在这些情况下，使用直接 I/O 或原始设备（raw device）可能比使用操作系统缓冲的性能更差。示例包括：

-   对 `TEMP` 表空间（tablespace）的读取或写入
    
-   存储在 `NOCACHE` LOB 中的数据
    
-   并行执行（parallel execution）服务器读取数据
    
    > 注意：
    > 
    > 在某些情况下，数据库可以将并行查询数据缓存在数据库缓冲区缓存中，而不是从磁盘直接读取到程序全局区（PGA）。当数据库服务器具有大量内存时，此配置可能比较合适。请参阅 [Oracle Database VLDB and Partitioning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=VLDBG010) 以了解有关使用并行执行的更多信息。
    

您可能希望在操作系统级别缓存部分（而非全部）文件。

### 异步 I/O

对于同步 I/O（synchronous I/O），当向操作系统提交 I/O 请求时，写入进程会阻塞，直到写入被确认为完成。之后它才能继续处理。对于异步 I/O（asynchronous I/O），在提交和处理 I/O 请求期间处理会继续进行。尽可能使用异步 I/O 以避免瓶颈。

某些平台默认支持异步 I/O，其他平台需要特殊配置，还有一些平台仅对某些底层文件系统类型支持异步 I/O。

### FILESYSTEMIO_OPTIONS 初始化参数

您可以使用 `FILESYSTEMIO_OPTIONS` 初始化参数来启用或禁用文件系统文件上的异步 I/O 或直接 I/O。此参数是平台相关的，其默认值最适合特定平台。

`FILESYSTEMIO_OPTIONS` 可以设置为以下值之一：

-   `ASYNCH:` 在文件系统文件上启用异步 I/O，此模式对传输没有时序要求。
    
-   `DIRECTIO:` 在文件系统文件上启用直接 I/O，此模式会绕过缓冲区缓存。
    
-   `SETALL:` 在文件系统文件上同时启用异步 I/O 和直接 I/O。
    
-   `NONE:` 在文件系统文件上同时禁用异步 I/O 和直接 I/O。
    
    > 另请参阅：
    > 
    > 有关更多详细信息，请参阅您的平台相关文档
    

### 在 NFS 服务器环境中限制异步 I/O

在某些网络文件存储（NFS）服务器环境中，如果在短时间内发出大量异步 I/O 请求，性能可能会受到影响。在这种情况下，可以使用 `DNFS_BATCH_SIZE` 初始化参数，通过限制 Oracle 进程发出的 I/O 数量来提高系统性能并增强稳定性。

`DNFS_BATCH_SIZE` 初始化参数用于控制在启用 Direct NFS Client 时 Oracle 前台进程可以排队的异步 I/O 数量。在 NFS 服务器无法处理大量未完成异步 I/O 请求的环境中，Oracle 建议将此参数设置为 128。然后您可以根据 NFS 服务器的性能来增大或减小其值。

> 注意：
> 
> `DNFS_BATCH_SIZE` 初始化参数的默认设置为 4096。建议值 128 仅适用于 NFS 服务器无法处理大量异步 I/O 请求且检测到严重延迟的系统。

> 另请参阅：
> 
> 有关 `DNFS_BATCH_SIZE` 初始化参数的信息，请参阅 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN10334)

### 使用 Direct NFS Client 提高 I/O 性能

Direct NFS Client 将 NFS 客户端功能直接集成到 Oracle Database 中。由于 Direct NFS Client 是面向 Oracle Database 的专用 NFS 客户端，因此经过了高度优化。与传统的操作系统 NFS 客户端相比，Direct NFS Client 可显著提高数据库在 NFS 上的性能。

并行 NFS（Parallel NFS）是 Direct NFS Client 的一项可选功能，在 NFS 4.1 版中引入，受 Oracle Database 12c Release 2 (12.2) 及更高版本支持。并行 NFS 是一种高度可扩展的分布式存储协议，其中客户端、服务器和存储设备共同负责管理文件访问。在早于 4.1 的 NFS 版本中，只有服务器负责管理文件访问。因此，并行 NFS 可实现高度可扩展的分布式 NAS 存储，以获得更好的 I/O 性能。

从 Oracle Database 12c Release 2 (12.2) 开始，您还可以使用 Direct NFS Client 的 Direct NFS 调度程序（Direct NFS dispatcher）功能。Direct NFS 调度程序会合并从数据库实例到 NFS 服务器创建的 TCP 连接。在大型数据库部署中，使用 Direct NFS 调度程序可提高可扩展性和网络性能。因此，对于大量 TCP 连接，Oracle 建议在 Direct NFS Client 部署中将 Direct NFS 调度程序与并行 NFS 一起使用。

> 另请参阅：
> 
> -   有关通过在 Direct NFS 配置文件 `oranfstab` 中将 `nfs_version` 参数的值设置为 `pNFS` 来为 Direct NFS Client 启用并行 NFS 功能的信息，请参阅 [Oracle Database Installation Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=LADBI-GUID-C16A1AF8-CCC5-46C2-875E-4276C2CCCF22)
>     
> -   有关通过将 `ENABLE_DNFS_DISPATCHER` 初始化参数的值设置为 `true` 来为 Direct NFS Client 启用 Direct NFS 调度程序功能的信息，请参阅 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-2209E40B-1280-4C38-ADD8-324EAACF3501)

## 内存使用情况

内存使用情况既受缓冲区缓存限制的影响，也受初始化参数的影响。

### 缓冲区缓存限制

UNIX 缓冲区缓存会消耗操作系统内存资源。尽管在某些 UNIX 版本中，UNIX 缓冲区缓存可能会被分配固定数量的内存，但如今通常会使用更复杂的内存管理机制。通常，这些机制允许使用空闲内存页来缓存 I/O。在此类系统中，操作系统报告工具通常会显示没有空闲内存，这通常不是问题。如果进程需要更多内存，通常会释放缓存 I/O 数据的内存，以便为进程分配内存。

### 影响内存使用的参数

任何单个 Oracle Database 会话所需的内存都取决于许多因素。通常，主要的促成因素是：

-   打开的游标（cursor）数量
    
-   PL/SQL 使用的内存，例如 PL/SQL 表
    
-   `SORT_AREA_SIZE` 初始化参数
    

在 Oracle Database 中，`PGA_AGGREGATE_TARGET` 初始化参数可以更好地控制会话的内存使用。

## 使用操作系统资源管理器

某些平台提供操作系统资源管理器（operating system resource manager）。这些管理器旨在通过按优先级安排对系统资源的访问来降低峰值负载使用模式的影响。它们通常实施管理策略，规定用户可以访问哪些资源以及允许每个用户消耗多少这些资源。

操作系统资源管理器不同于域（domain）或其他类似设施。域在一个系统内提供一个或多个完全分离的环境。磁盘、CPU、内存以及所有其他资源都专用于每个域，并且无法从任何其他域访问。其他类似设施只是将系统资源的一部分完全分离到不同区域，通常是分离的 CPU 或内存区域。与域类似，分离的资源区域仅专用于分配给该区域的处理；进程不能跨边界迁移。与域不同，系统上的所有分区都可以访问所有其他资源（通常是磁盘）。

只要分区内存（RAM）资源的分配是固定的而不是动态的，Oracle Database 就可以在域内以及这些其他不太完整的分区结构中运行。

操作系统资源管理器在全局资源池（通常是域或整个系统）内按优先级安排资源分配。进程被分配到组，而组又被分配到资源池内任意位置的资源。

> 注意：
> 
> -   如果某个节点上有多个实例，并且您希望在它们之间分配资源，则每个实例都应分配到专用的操作系统资源管理器组或受管实体（managed entity）。要在受管实体中运行多个实例，请使用实例托管（instance caging）来管理受管实体内的 CPU 资源应如何在实例之间分配。当 Oracle Database Resource Manager（Oracle 数据库资源管理器）管理 CPU 资源时，它期望实例获得固定数量的 CPU 资源。在不使用实例托管的情况下，它期望可用 CPU 资源等于受管实体中的 CPU 数量。使用实例托管时，它期望可用 CPU 资源等于 `CPU_COUNT` 初始化参数的值。如果 CPU 资源少于预期，则 Oracle Database Resource Manager 在强制实施资源计划中的资源分配方面效果会降低。
>     
> -   不支持将 Oracle Database 与任何 UNIX 操作系统资源管理器的内存管理和分配设施一起使用。提供 Oracle 数据库实例内资源分配功能的 Oracle Database Resource Manager 不能与任何操作系统资源管理器一起使用。
>     
>     有关与 Oracle Database 和 Oracle Database Resource Manager 兼容的操作系统资源管理以及资源分配和解除分配功能的完整列表，请咨询您的系统供应商和 Oracle 代表。Oracle 不认证这些系统功能与特定发行级别的兼容性。

> 另请参阅：
> 
> -   有关 Oracle Database Resource Manager 的信息，请参阅 [Oracle Database Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN027)
>     
> -   有关实例托管的信息，请参阅 [Oracle Database Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN13332)

# 解决操作系统问题

本节通过介绍以下主题，提供调优各种系统的提示：

-   [UNIX 系统上的性能提示](managing-operating-system-resources.zh.md)
    
-   [Windows 系统上的性能提示](managing-operating-system-resources.zh.md)
    
-   [HP OpenVMS 系统上的性能提示](managing-operating-system-resources.zh.md)
    

请熟悉平台相关问题，以便了解操作系统提供了哪些性能选项。

> 另请参阅：
> 
> 您的 Oracle 平台相关文档和操作系统供应商文档

## UNIX 系统上的性能提示

在 UNIX 系统上，请尽量在操作系统用于完成系统调用和执行进程调度的时间与应用程序运行的时间之间建立良好的比例。目标应该是大部分时间在应用程序模式（也称为用户模式）下运行，而不是在系统模式下运行。

每种模式下花费的时间比例只是潜在问题的症状，该问题可能涉及以下方面：

-   分页（paging）或交换（swapping）
    
-   执行过多操作系统调用
    
-   运行过多进程
    

如果存在此类情况，则应用程序可运行的时间就会减少。您能从操作系统方面释放的时间越多，应用程序可以执行的事务就越多。

## Windows 系统上的性能提示

在 Windows 系统上，与 UNIX 系统一样，请在应用程序模式时间与系统模式时间之间建立适当的比例。您可以使用 Windows 管理性能工具轻松监视许多因素：CPU、网络、I/O 和内存都会显示在同一张图表上，以帮助您避免这些领域中的任何瓶颈。

## HP OpenVMS 系统上的性能提示

请考虑大型机上的分页参数，并记住 Oracle Database 可以利用非常大的工作集（working set）。

在 HP OpenVMS 环境中，空闲内存实际上是指未映射到任何操作系统进程的内存。在繁忙的系统中，空闲内存很可能包含属于一个或多个当前活动进程的页。当发生该访问时，会发生`软页错误（soft page fault）`，该页会被纳入进程的工作集。如果进程无法扩展其工作集，则必须将进程当前映射的其中一个页移动到空闲集。

任意数量的进程的工作集中都可能包含共享内存的页。因此，各工作集大小之和可能明显超过可用内存。当 Oracle 服务器运行时，系统全局区（SGA）、Oracle Database 内核代码和 Oracle Forms 运行时可执行文件通常都是可共享的，可能占访问页面的 80% 或 90%。

# 了解 CPU

要解决 CPU 问题，首先应对系统应使用的 CPU 资源量建立适当的预期。然后，确定是否有足够的 CPU 资源可用，并识别系统何时消耗了过多资源。首先确定 Oracle 数据库实例在以下三种情况下消耗的系统 CPU 资源量：

-   系统空闲时，即 Oracle Database 和非 Oracle 活动很少时
    
-   系统处于平均工作负载时
    
-   系统处于峰值工作负载时
    

您可以使用自动工作负载仓库（AWR）、Statspack 或 `UTLBSTAT`/`UTLESTAT` 实用程序捕获各种工作负载快照。操作系统实用程序（如 UNIX 上的 `vmstat`、`sar` 和 `iostat`，以及 Windows 上的管理性能监视工具）可以在与 AWR、Statspack 或 `UTLBSTAT`/`UTLESTAT` 相同的时间间隔内与 `V$OSSTAT` 或 `V$SYSMETRIC_HISTORY` 视图一起使用，以提供整体统计信息的补充视图。

在评估系统的 CPU 利用率水平时，工作负载是一个重要因素。在峰值工作负载时段，90% 的 CPU 利用率加上 10% 的空闲和等待时间是可以接受的。即使在低工作负载时段 30% 的利用率也是可以理解的。但是，如果您的系统在正常工作负载下显示高利用率，则没有空间容纳峰值工作负载。例如，下图说明了某个应用程序在一段时间内的工作负载，该应用程序的峰值时段在上午 10:00 和下午 2:00。

图 18-1 平均工作负载和峰值工作负载

![alt=图 18-1 的说明如下](../.img/tgdba_figure_181_average_workload_and_peak_workload.png)  
[“图 18-1 平均工作负载和峰值工作负载”的说明](img_text/figure_181_average_workload_and_peak_workload.zh.md)

此示例应用程序有 100 个用户，每天工作 8 小时。每个用户每 5 分钟输入一个事务，换算下来每天有 9,600 个事务。在 8 小时内，系统必须每小时支持 1,200 个事务，即平均每分钟 20 个事务。如果需求速率是恒定的，那么您可以构建一个系统来满足此平均工作负载。

但是，使用模式不是恒定的，在这种情况下，每分钟 20 个事务只能理解为最低要求。如果您需要达到的峰值速率是每分钟 120 个事务，那么您必须配置一个能够支持此峰值工作负载的系统。

对于此示例，假设在峰值工作负载下，Oracle Database 使用 90% 的 CPU 资源。那么，在平均工作负载期间，Oracle Database 使用的可用 CPU 资源不超过约 15%，如下面的等式所示：

```
20 tpm / 120 tpm * 90% = 15% of available CPU resource
```

其中 `tpm` 是每分钟事务数。

如果系统需要 50% 的 CPU 资源才能达到 20 tpm，那么就存在问题：系统无法使用 90% 的 CPU 达到每分钟 120 个事务。但是，如果您对系统进行了调优，使其仅使用 15% 的 CPU 即可达到 20 tpm，那么假设线性可扩展性，系统也许可以使用 90% 的 CPU 资源达到每分钟 120 个事务。

随着应用程序用户的增加，工作负载可能会上升到以前的峰值水平。届时将没有更多的 CPU 容量可用于新的峰值速率，而新的峰值速率实际上比之前的更高。

# 解决 CPU 问题

您可以通过以下方式解决 CPU 容量问题：

-   检测并解决因过度消耗而导致的 CPU 问题，如“[查找和调优 CPU 利用率](managing-operating-system-resources.zh.md)”中所述。
    
-   使用 Oracle Database Resource Manager 按优先级安排 CPU 资源分配，以降低峰值负载使用模式的影响，如“[使用 Oracle Database Resource Manager 管理 CPU 资源](managing-operating-system-resources.zh.md)”中所述。
    
-   在多 CPU 系统上运行多个数据库实例时，使用实例托管来限制数据库实例可以同时使用的 CPU 数量，如“[使用实例托管管理 CPU 资源](managing-operating-system-resources.zh.md)”中所述。
    
-   增加硬件容量并改进系统架构。
    

## 查找和调优 CPU 利用率

系统上运行的每个进程都会影响可用的 CPU 资源。因此，调优非数据库因素也可以提高数据库性能。

使用 `V$OSSTAT` 或 `V$SYSMETRIC_HISTORY` 视图监视来自操作系统的系统利用率统计信息。`V$OSSTAT` 和 `V$SYSMETRIC_HISTORY` 中包含的有用统计信息包括：

-   CPU 数量
    
-   CPU 利用率
    
-   负载
    
-   分页
    
-   物理内存
    

> 另请参阅：
> 
> 有关 `V$OSSTAT` 和 `V$SYSMETRIC_HISTORY` 的更多信息，请参阅 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN30321)

您可以使用操作系统监视工具来确定整个系统上运行了哪些进程。如果系统负载过重，请检查本节后面介绍的内存、I/O 和进程管理方面。

在许多 UNIX 系统上，您可以使用 `sar` `-u` 等工具检查系统上的 CPU 利用率水平。在 UNIX 中，统计信息会显示用户时间、系统时间、空闲时间以及等待 I/O 的时间。如果在正常或较低工作负载下空闲时间和等待 I/O 的时间都接近于零（小于 5%），则存在 CPU 问题。

在 Windows 上，您可以使用管理性能工具监视 CPU 利用率。此实用程序提供有关处理器时间、用户时间、特权时间、中断时间和 DPC 时间的统计信息。

相关主题：

-   [检查内存管理](managing-operating-system-resources.zh.md)
    
-   [检查 I/O 管理](managing-operating-system-resources.zh.md)
    
-   [检查网络管理](managing-operating-system-resources.zh.md)
    
-   [检查进程管理](managing-operating-system-resources.zh.md)
    

> 注意：
> 
> 本文档介绍如何在大多数 UNIX 系统和 Windows 系统上检查系统 CPU 利用率。对于其他平台，请参阅操作系统文档。

### 检查内存管理

检查以下内存管理方面：

-   [分页与交换](managing-operating-system-resources.zh.md)
    
-   [过大的页表](managing-operating-system-resources.zh.md)
    

#### 分页与交换（Paging and Swapping）

使用 `V$OSSTAT` 视图、UNIX 上诸如 `sar` 或 `vmstat` 之类的实用程序，或 Windows 上的管理性能工具，来调查分页和交换的原因。

#### 过大的页表（Oversize Page Tables）

在 UNIX 上，如果处理空间变得过大，则可能导致页表变得过大。这在 Windows 系统上不是问题。

### 检查 I/O 管理

抖动（thrashing）是一个 I/O 管理问题。请确保您的工作负载能够装入内存，从而使计算机不会发生抖动（将进程换入换出内存的交换和分页）。操作系统会分配固定的时间段，在这些时间段内 CPU 资源可供您的进程使用。如果进程在每个时间段内浪费大部分时间进行检查，以确保它可以运行并确保所有必要组件都在计算机中，那么该进程可能只使用了所分配时间的 50% 来实际执行工作。

### 检查网络管理

检查客户端/服务器往返（round trip）。处理消息存在开销。当应用程序生成许多需要通过网络发送的消息时，发送消息的延迟可能导致 CPU 过载。为缓解此问题，请捆绑多条消息，而不是执行大量往返。例如，您可以使用数组插入（array insert）、数组提取（array fetch）等。

### 检查进程管理

应检查本节中讨论的几个进程管理问题。

-   调度与切换（Scheduling and Switching）
    
-   上下文切换（Context Switching）
    
-   启动新的操作系统进程
    

#### 调度与切换（Scheduling and Switching）

操作系统可能会花费过多时间调度和切换进程。请检查您使用操作系统的方式，因为可能存在使用过多进程的情况。在 Windows 系统上，不要用过多的非数据库进程使服务器过载。

#### 上下文切换（Context Switching）

由于操作系统特有的特性，您的系统可能会在上下文切换上花费大量时间。上下文切换可能代价高昂，尤其是在 SGA 很大的情况下。上下文切换在 Windows 上不是问题，因为 Windows 上每个实例只有一个进程。所有线程共享同一个页表。

Oracle Database 具有以下几个针对上下文切换的特性：

-   通知等待驱动程序（Post-wait driver）
    
    Oracle 进程必须能够通知另一个 Oracle 进程（向其发送消息），并且还必须能够等待被通知。例如，前台进程可能需要通知 LGWR，让它写出截至某个给定点的所有块，以便它可以确认提交。
    
    这种通知等待机制通常通过 UNIX 信号量（Semaphore）实现，但信号量可能占用大量资源。因此，某些平台提供了通知等待驱动程序（post-wait driver），通常是内核设备驱动程序，这是一种实现通知等待接口的轻量级方法。
    
-   内存映射系统定时器（memory-mapped system timer）
    
    Oracle Database 通常需要查询系统时间以获取计时信息。这可能会涉及操作系统调用，从而产生相对昂贵的上下文切换。某些平台实现了内存映射定时器，它使用进程虚拟地址空间内的一个地址来保存当前时间信息。从该内存映射定时器读取时间的开销低于系统调用引发上下文切换的开销。
    
-   列表 I/O（List I/O）接口：在单次调用中提交多个异步 I/O
    
    列表 I/O 是一个应用程序编程接口，它允许在单个系统调用中提交多个异步 I/O 请求，而不是通过单独的系统调用提交多个 I/O 请求。该特性的主要好处是减少所需的上下文切换次数。
    

#### 启动新的操作系统进程

启动新的操作系统进程成本很高。开发人员常常创建一个单一用途的进程，退出该进程，然后再创建一个新的进程。这种技术每次都重新创建和销毁进程，会消耗过多的 CPU，尤其是在具有较大 SGA 的应用程序中。每次都需要 CPU 来构建页表。当您钉住（pin）或锁定共享内存时，问题会更加严重，因为您必须访问每一个页。

例如，如果您有一个 1 GB 的 SGA，那么每 4 KB 可能就有一个页表项，而每个页表项可能是 8 字节。您最终可能会得到 (1 GB / 4 KB) \* 8 字节的页表项。这会变得代价高昂，因为您需要持续确保页表已加载。

## 使用 Oracle 数据库资源管理器（Oracle Database Resource Manager）管理 CPU 资源

Oracle 数据库资源管理器通过以下方式在数据库用户和应用程序之间分配和管理 CPU 资源：

-   防止 CPU 饱和
    
    如果 CPU 以 100% 运行，则可以使用 Oracle 数据库资源管理器为每个使用者组（consumer group）中的会话分配最大 CPU 量。此特性可以确保高优先级会话能够立即运行，并降低低优先级会话的 CPU 消耗。
    
-   限制使用者组的 CPU 使用
    
    您可以使用资源管理器指令 `max_utilization_limit` 对使用者组可以使用的 CPU 百分比设置硬性限制。此特性可限制低优先级会话的 CPU 消耗，并有助于为使用者组中的工作负载提供更一致的性能。
    
-   限制失控查询（runaway query）造成的损害
    
    从 Oracle Database 11g Release 2 (11.2.0.2) 开始，Oracle 数据库资源管理器可以通过限制调用的最大执行时间，或将长时间运行的查询移至较低优先级的使用者组，来限制失控查询造成的损害。
    
-   限制使用者组的并行语句活动
    
    从 Oracle Database 11g Release 2 (11.2.0.2) 开始，您可以使用资源管理器指令 `parallel_target_percentage` 来防止一个使用者组独占所有并行服务器。如果并行语句会导致超出此限制，数据库会将其排队。
    
    例如，假设并行服务器的目标数量为 64，而使用者组 `ETL` 将此指令设置为 50%。如果使用者组 `ETL` 正在使用 30 个并行服务器，并且新的并行语句需要 4 个并行服务器，则数据库将对此语句进行排队。
    

> 另请参阅：
> 
> -   [Oracle Database 管理员指南](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN027) 了解如何使用 Oracle 数据库资源管理器
>     
> -   [Oracle Database VLDB 和分区指南](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=VLDBG010) 了解如何使用并行查询

## 使用实例笼（Instance Caging）管理 CPU 资源

在单个系统上运行多个数据库实例时，这些实例会竞争 CPU 资源。一个资源密集型数据库实例可能会显著降低其他实例的性能。为避免此问题，您可以使用实例笼（instance caging）来限制每个实例可以使用的 CPU 数量。然后，Oracle 数据库资源管理器会根据您为实例设置的资源计划在各数据库会话之间分配 CPU，从而最大限度地降低实例受 CPU 限制的可能性。

> 另请参阅：
> 
> [Oracle Database 管理员指南](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN13333) 了解有关使用实例笼的信息
