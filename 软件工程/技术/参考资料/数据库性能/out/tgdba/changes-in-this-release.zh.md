本前言包含：

-   [Oracle Database 19c（版本 19.1）中的变更](changes-in-this-release.zh.md)
    
-   [Oracle Database 18c（版本 18.1）中的变更](changes-in-this-release.zh.md)
    
-   [Oracle Database 12c 第 2 版（12.2）中的变更](changes-in-this-release.zh.md)
    
-   [Oracle Database 12c 第 1 版（12.1.0.2）中的变更](changes-in-this-release.zh.md)
    
-   [Oracle Database 12c 第 1 版（12.1.0.1）中的变更](changes-in-this-release.zh.md)
    

# Oracle Database 19c（版本 19.1）中的变更

以下是针对 Oracle Database 19c（版本 19.1）的《Oracle Database 性能调优指南》（Oracle Database Performance Tuning Guide）中的变更。

## 新增功能

本版本中包含以下新增功能：

-   内存优化行存储（Memoptimized Rowstore）——快速摄取（Fast Ingest）
    
    Memoptimized Rowstore 的快速摄取（fast ingest）功能优化了应用程序（如物联网（IoT）应用程序）中高频、单行数据插入的处理。
    
    请参阅“[使用快速摄取（Using Fast Ingest）](tuning-system-global-area.zh.md)”。
    
-   自动数据库诊断监视器（ADDM）对可插拔数据库（PDB）的支持
    
    现在，您可以使用 ADDM 分析 PDB 中的 AWR 数据，以识别并解决与性能相关的问题。
    
    请参阅“[在多租户环境中使用 ADDM](automatic-performance-diagnostics.zh.md)”。
    

## 不再支持的功能

本版本中不再支持以下功能。

-   Oracle Streams
    
    从 Oracle Database 19c 开始，Oracle Streams 功能不再受支持。请使用 Oracle GoldenGate 替代 Oracle Streams 的所有复制功能。
    

# Oracle Database 18c（版本 18.1）中的变更

以下是针对 Oracle Database 18c（版本 18.1）的《Oracle Database 性能调优指南》（Oracle Database Performance Tuning Guide）中的变更。

## 新增功能

本版本中包含以下新增功能：

-   内存优化行存储（Memoptimized Rowstore）
    
    Memoptimized Rowstore 使指定了 `MEMOPTIMIZE FOR READ` 子句的表能够实现高性能读取。此功能对于主要以非常高的频率基于主键值查询表的应用程序（如物联网（IoT）应用程序）特别有用。
    
    请参阅“[使用内存优化行存储（Memoptimized Rowstore）实现高性能数据流](tuning-system-global-area.zh.md)”。
    

# Oracle Database 12c 第 2 版（12.2）中的变更

以下是针对 Oracle Database 12c 第 2 版（12.2）的《Oracle Database 性能调优指南》（Oracle Database Performance Tuning Guide）中的变更。

## 新增功能

本版本中包含以下新增功能：

-   每个进程的 PGA 限制
    
    消耗过多 PGA 内存的失控查询可能在 Oracle Database 中造成严重的性能问题。在多租户容器数据库（CDB）中，此类查询可能影响所有可插拔数据库（PDB）的性能。为防止此问题，您现在可以为特定使用者组（consumer group）中的每个会话指定可使用的 PGA 内存量的绝对限制。
    
    请参阅“[使用资源管理器（Resource Manager）调整程序全局区（PGA）的大小](tuning-program-global-area.zh.md)”。
    
-   预派生服务器进程（Prespawned server processes）
    
    当启用专用代理连接模式（dedicated broker connection mode）或线程化执行模式（threaded execution mode）时，Oracle Database 现在会预派生服务器进程池。此功能改善了这些数据库运行模式下的客户端连接性能。
    
    请参阅“[由于预派生进程而改善的客户端连接性能](configuring-database-for-performance.zh.md)”。
    
-   自动工作负载仓库（AWR）对多租户环境的支持
    
    现在，您可以在多租户环境中捕获可插拔数据库（PDB）的自动工作负载仓库（AWR）数据。此功能支持在多租户环境中对 PDB 进行性能调优。
    
    请参阅“[在多租户环境中管理自动工作负载仓库](gathering-database-statistics.zh.md)”。
    
-   自动工作负载仓库（AWR）对 Oracle Active Data Guard 备用数据库的支持
    
    现在，您可以为 Oracle Active Data Guard 备用数据库捕获自动工作负载仓库（AWR）数据。此功能支持对 Oracle Active Data Guard 备用数据库进行性能调优。
    
    请参阅“[在 Active Data Guard 备用数据库中管理自动工作负载仓库](gathering-database-statistics.zh.md)”。
    
-   直接 NFS 客户端（Direct NFS Client）性能改进功能——并行 NFS（Parallel NFS）和 Direct NFS 调度器（Dispatcher）
    
    并行 NFS（Parallel NFS）是 Oracle 直接 NFS 客户端（Direct NFS Client）的可选功能，在 NFS 4.1 版中引入。此功能可实现高度可扩展的分布式 NAS 存储，从而获得更好的 I/O 性能。
    
    Direct NFS 调度器（dispatcher）功能整合了从数据库实例到 NFS 服务器所创建的 TCP 连接数量。在大型数据库部署中，使用 Direct NFS 调度器可提高可扩展性和网络性能。
    
    请参阅“[使用直接 NFS 客户端（Direct NFS Client）改善 I/O 性能](managing-operating-system-resources.zh.md)”。
    
-   面向服务的缓冲区缓存访问优化（Service-oriented buffer cache access optimization）
    
    集群管理的服务（Cluster-managed services）将工作负载分配到各个 Oracle 真实应用集群（Oracle RAC）数据库实例中。这些服务还从 Oracle RAC 数据库实例访问数据，并将其提供给请求数据的应用程序。面向服务的缓冲区缓存访问优化（Service-oriented Buffer Cache Access Optimization）功能允许 Oracle RAC 缓存每个服务频繁访问的特定于服务的数据，从而缩短这些服务的数据访问时间。这种基于数据的缓存还可以在跨 Oracle RAC 数据库实例访问数据时带来更一致的响应时间。此功能在 Oracle RAC 中永久启用。
    

# Oracle Database 12c 第 1 版（12.1.0.2）中的变更

以下是针对 Oracle Database 12c 第 1 版（12.1.0.2）的《Oracle Database 性能调优指南》（Oracle Database Performance Tuning Guide）中的变更。

## 新增功能

本版本中包含以下新增功能：

-   内存列存储（In-Memory Column Store）
    
    内存列存储（IM 列存储）是 SGA 中的一个可选区域，以针对快速扫描优化的列式格式存储表、分区和其他数据库对象的副本。IM 列存储可加速分析、数据仓库和联机事务处理（OLTP）应用程序的数据库性能。
    
    请参阅“[使用内存列存储（In-Memory Column Store）改善查询性能](tuning-system-global-area.zh.md)”。
    
-   内存列存储的可管理性支持
    
    SQL Monitor 报告、ASH 报告和 AWR 报告现在会显示各种内存操作（in-memory operations）的统计信息。
    
-   强制全数据库缓存模式（Force full database caching mode）
    
    强制全数据库缓存模式使您可以将整个数据库缓存在内存中，在执行全表扫描或访问 LOB 时，这可能带来显著的性能提升。
    
    请参阅“[配置数据库缓存模式](tuning-database-buffer-cache.zh.md)”。
    

# Oracle Database 12c 第 1 版（12.1.0.1）中的变更

以下是针对 Oracle Database 12c 第 1 版（12.1.0.1）的《Oracle Database 性能调优指南》（Oracle Database Performance Tuning Guide）中的变更。

## 新增功能

本版本中包含以下新增功能：

-   实时 ADDM（Real-Time ADDM）
    
    实时 ADDM（Real-Time ADDM）帮助您分析和解决无响应或挂起（hung）数据库中的问题，而无需重新启动数据库。
    
    请参阅“[实时 ADDM 分析](automatic-performance-diagnostics.zh.md)”。
    
-   限制程序全局区（PGA）的大小
    
    `PGA_AGGREGATE_LIMIT` 初始化参数使您能够指定 PGA 内存使用的硬性上限。Oracle Database 通过终止消耗最多 PGA 内存的会话或进程来确保 PGA 大小不超过此上限。
    
    请参阅“[限制程序全局区（PGA）的大小](tuning-program-global-area.zh.md)”。
    

## 其他变更

本版本中还包含以下其他变更：

-   新增图书
    
    《Oracle Database 性能调优指南》（Oracle Database Performance Tuning Guide）在本版本中进行了大规模重写。因此，图书结构发生了重大变化。本书现在仅包含与数据库本身相关的调优主题。所有与 SQL 相关的调优主题均已移至《Oracle Database SQL 调优指南》（Oracle Database SQL Tuning Guide）。
