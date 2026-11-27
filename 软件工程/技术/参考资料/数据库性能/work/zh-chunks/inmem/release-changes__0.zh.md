本前言概述了 Oracle Database 19c、Oracle Database 18c 和 Oracle Database 12c 的内存（In-Memory）功能。

本节包含以下主题：

# Oracle Database 19c 19.20 版中的更改

针对 Oracle Database 19c 19.20 版的《Oracle Database 内存指南》包含新的 `DBMS_INMEMORY_ADVISE` PL/SQL 包。

`DBMS_INMEMORY_ADVISE` 包含 `IS_INMEMORY_ELIGIBLE` 过程，您可以运行该过程来快速评估数据库工作负载是否可以从数据库内存（Database In-Memory）中获益。

> 请参阅：
> 
> [unresolvable-reference.html#GUID-D1EDC6A8-4187-4B25-8654-CBC0BA8952D9](unresolvable-reference.zh.md)

# Oracle Database 19c 19.8 版中的更改

针对 Oracle Database 19c 19.8 版的《Oracle Database 内存指南》包含以下更改。

## 新增功能

以下主要功能是此版本中的新增功能。

-   数据库内存基础级别（Database In-Memory Base Level）
    
    从 Oracle Database 19c 19.8 版开始，您可以通过将 `INMEMORY_FORCE` 初始化参数设置为 `BASE_LEVEL` 来启用数据库内存基础级别（Database In-Memory Base Level）。基础级别（Base Level）使您无需购买 Oracle Database In-Memory 选件即可试用内存功能。
    
    启用基础级别后，内存列存储（In-Memory Column Store，简称 IM 列存储）的大小限制为 16 GB，适用于 CDB（容器数据库）或非 CDB，以及 Oracle RAC（真实应用集群）数据库中的每个数据库实例。此外，所有对象和列的压缩级别都会自动、透明地设置为 `QUERY LOW`，并且自动内存（Automatic In-Memory）会被禁用。
    
-   从 Oracle Database 19c 19.8 版开始，您可以通过设置 `INMEMORY_FORCE=CELLMEMORY_LEVEL` 和 `INMEMORY_SIZE=0`，在不启用 IM 列存储的情况下使用 CellMemory（存储单元内存）功能。使用这些设置时，不会启用 IM 列存储，查询可以使用 CellMemory 扫描对象。
    
    在 Oracle Database 的早期版本中，要使用 CellMemory 功能，即使您无意使用 IM 列存储，也必须启用它。这会产生启用 IM 列存储的开销，而没有任何益处。
    

> 另请参阅：
> 
> -   请参阅"[为数据库启用 IM 列存储](enabling-the-im-column-store.zh.md)"。
>     
> -   有关不同版本和服务支持哪些功能的详细信息，请参阅 [Oracle Database 许可信息用户手册](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=DBLIC-GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87)

# Oracle Database 19c 19.1 版中的更改

针对 Oracle Database 19c 19.1 版的《Oracle Database 内存指南》包含以下更改。

## 新增功能

以下主要功能是此版本中的新增功能。

-   数据库内存基础级别（Database In-Memory Base Level）
    
    通过将 `INMEMORY_FORCE` 初始化参数设置为 `BASE_LEVEL` 来启用数据库内存基础级别（Database In-Memory Base Level）。基础级别使您无需购买 Oracle Database In-Memory 选件即可试用内存功能。
    
    启用基础级别后，IM 列存储的大小限制为 16 GB，适用于 CDB 或非 CDB，以及 Oracle RAC 数据库中的每个数据库实例。此外，所有对象和列的压缩级别都会自动、透明地设置为 `QUERY LOW`，并且自动内存（Automatic In-Memory）会被禁用。
    
    请参阅"[为数据库启用 IM 列存储](enabling-the-im-column-store.zh.md)"和 [Oracle Database 许可信息用户手册](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=DBLIC-GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87)。
    
-   数据库内存填充等待（Database In-Memory wait on populate）
    
    `DBMS_INMEMORY_ADMIN.POPULATE_WAIT` 函数会启动对所有优先级大于或等于指定优先级的 `INMEMORY` 对象的填充（population），并返回填充的状态值。用户指定的时间间隔用于指定函数在将值返回给调用方之前等待的最长时间。
    
    请参阅"[强制对内存对象进行初始填充](populating-the-imcs-manually.zh.md)"。
    
-   内存外部表（In-Memory External Tables）的 Big Data 和性能增强
    
    此版本对内存外部表功能引入了若干可管理性和性能改进：
    
    -   支持 `ORACLE_HIVE` 和 `ORACLE_BIGDATA` 驱动程序。
        
    -   支持并行查询。
        
    -   全表扫描会填充内存外部表。在早期版本中，填充需要使用 `DBMS_INMEMORY` 的 `POPULATE` 或 `REPOPULATE` 过程。
        
    -   现在由内存后台进程而不是前台进程删除 IM 段。
        
    
    请参阅"[内存外部表](populating-objects-in-memory.zh.md)"。
    
-   混合分区表（hybrid partitioned table）
    
    分区既可以驻留在 Oracle Database 段中，也可以驻留在外部文件和外部源中。此功能显著增强了 Big Data SQL 的分区功能，其中表的大部分可以驻留在外部分区中。只有混合分区表的内部分区才继承 `INMEMORY` 属性。
    
    请参阅"[内存表](populating-objects-in-memory.zh.md)"。
    
-   为数据库内存自动启用 Oracle Database 资源管理器（Resource Manager）
    
    当 `INMEMORY_SIZE` 大于 `0` 时，会自动启用 Resource Manager。
    
    请参阅"[IM 动态扫描接口](in-memory-column-store-architecture.zh.md)"。
    
-   Oracle Data Guard 多实例重做应用（Multi-Instance Redo Apply）支持 IM 列存储
    
    将初始化参数 `ENABLE_IMC_WITH_MIRA` 设置为 `TRUE`，可以在 Active Data Guard（活动数据卫士）备用数据库上同时启用 IM 列存储和 Data Guard 多实例重做应用。默认情况下，`ENABLE_IMC_WITH_MIRA` 为 `FALSE`。
    
    有关 `ENABLE_IMC_WITH_MIRA` 的更多信息，请参阅 [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN-GUID-124E6841-C552-4DA8-96D4-83CE16B6B6AB)。
    

> 另请参阅：
> 
> 有关不同版本和服务支持哪些功能的详细信息，请参阅 [Oracle Database 许可信息用户手册](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=DBLIC-GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87)

# Oracle Database 18c 18.1 版中的更改

针对 Oracle Database 18c 18.1 版的《Oracle Database 内存指南》包含以下更改。

## 新增功能

以下主要功能是此版本中的新增功能。

-   自动内存（Automatic In-Memory）
    
    此功能使用段和列的使用情况统计信息来自动管理 IM 列存储的内容。如果填充（populate）作业因 IM 列存储已满而失败，则自动内存会逐出非活动段，以便为活动段腾出空间。
    
    请参阅"[配置自动内存](configuring-memory-management.zh.md)"。
    
-   内存动态扫描（In-Memory Dynamic Scans）
    
    IM 动态扫描通过使用轻量级进程线程，自动、透明地并行化表扫描。当 Oracle Resource Manager 感知到 CPU 资源空闲且可以利用它们来加快查询速度时，它会分配这些线程。
    
    请参阅"[内存动态扫描](in-memory-column-store-architecture.zh.md)"。
    
-   IM 表达式窗口捕获
    
    您可以定义任意长度的表达式捕获窗口，这样可以确保只考虑在此窗口内出现的表达式进行内存（In-Memory）物化。当您知道某个能够代表整个工作负载的小时间间隔时，此机制尤其有用。例如，在交易窗口期间，经纪公司可以收集表达式集，并在 IM 列存储中物化这些表达式，以加快整个工作负载将来的查询处理速度。
    
    请参阅"[表达式捕获时间间隔](optimizing-in-memory-expressions.zh.md)"。
    
-   对外部表的内存（In-Memory）支持
    
    您可以将外部表填充到 IM 列存储中。此功能对于组合内部和外部数据的分析查询非常有用。
    
    请参阅"[内存外部表](populating-objects-in-memory.zh.md)"和"[示例：使用 DBMS\_INMEMORY.POPULATE 填充内存外部表](populating-the-imcs-manually.zh.md)"。
    
-   内存优化运算（In-Memory Optimized Arithmetic）
    
    对于使用 `QUERY LOW` 压缩的表，`NUMBER` 列使用优化的格式进行编码，从而可以在硬件中进行本机计算。使用此格式的聚合和算术运算的 SIMD 向量处理可以实现显著的性能提升。当 `INMEMORY_OPTIMIZED_ARITHMETIC` 设置为 `ENABLE` 时，将启用此功能。
    
    请参阅"[优化内存运算](optimizing-in-memory-aggregation.zh.md)"。
    
-   增强大对象（LOB）的性能
    
    在早期版本中，虽然 LOB 和 LOB 指针已填充到 IM 列存储中，但数据库仍使用缓冲区缓存（buffer cache）来满足查询。在此版本中，对标量列应用范围谓词或对 LOB 列应用 SQL 运算符的内存查询可从 SIMD 向量处理中获益。
    
    IM 列存储在 IMCU（内存压缩单元）内为内联 LOB（小于 4 KB 的 LOB）提供连续存储。对于外联 LOB，IM 列存储仅存储 LOB 定位符，即 40 字节。上述规则有一个例外：IMEU（内存表达式单元）可以为定义为 LOB 数据类型的 JSON 列分配最多 32 KB 的连续存储。IMEU 以 OSON（二进制 JSON）格式存储这些列。
    
    请参阅"[CPU 体系结构：SIMD 向量处理](in-memory-column-store-architecture.zh.md)"。
    
-   单列上的内存（In-Memory）连接组
    
    您可以使用以下语法为单列上的自连接创建连接组（join group）：`CREATE INMEMORY JOIN GROUP jg_name(table_name(column_name))`。
    
    请参阅"[使用连接组优化连接](optimizing-queries-with-join-groups.zh.md)"。
    

# Oracle Database 12c 第 2 版（12.2.0.1）中的更改

针对 Oracle Database 12c 第 2 版（12.2.0.1）的《Oracle Database 内存指南》包含以下更改。

## 新增功能

以下主要功能是此版本中的新增功能：

-   内存列存储（IM 列存储）动态调整大小
    
    现在，您无需重新打开数据库即可动态增加内存区（In-Memory Area）的大小。
    
    请参阅"[动态增加 IM 列存储的大小](enabling-the-im-column-store.zh.md)"。
    
-   内存表达式（IM 表达式）
    
    Oracle Database 会自动识别经常使用（"热门"）的、可作为 IM 列存储填充候选的表达式。候选表达式可以是 `(monthly_sales*12)/52`。IM 表达式可以显著提高使用计算密集型表达式并访问大型数据集的分析查询的性能。
    
    请参阅"[使用内存表达式优化查询](optimizing-in-memory-expressions.zh.md)"。
    
-   内存虚拟列（IM 虚拟列）
    
    IM 虚拟列使 IM 列存储能够物化表中的部分或全部虚拟列。
    
    请参阅"[为内存表启用和禁用列](populating-objects-in-memory.zh.md)"。
    
-   IM FastStart
    
    IM FastStart 通过将 IMCU 直接存储在磁盘上，优化 IM 列存储中数据库对象的填充。
    
    请参阅"[管理 IM 列存储的 IM FastStart](managing-im-faststart-for-im-column-store.zh.md)"。
    
-   对服务的对象级支持
    
    对于单个对象，`INMEMORY ... DISTRIBUTE` 子句包含一个 `FOR SERVICE` 子子句，用于将填充限制在此服务可以运行的数据库实例上。例如，您可以将 `INMEMORY` 对象配置为仅在实例 1 的 IM 列存储中填充，或仅在实例 2 中填充，或在两个实例中都填充。
    
    请参阅"[对象级服务控制](deploying-in-memory-in-oracle-rac.zh.md)"。
    
-   备用数据库上的 IM 列存储
    
    您可以在 Oracle Active Data Guard 备用数据库中启用 IM 列存储。您可以在主数据库和备用数据库上的内存列存储中填充完全不同的数据集，从而有效地使应用程序可用的内存列存储大小增加一倍。
    
    请参阅"[使用 Oracle Active Data Guard 部署 IM 列存储](deploying-im-column-store-with-adg.zh.md)"。
    
-   对 IM 列存储的 ADO 支持
    
    您可以使用自动数据优化（Automatic Data Optimization，ADO）策略，根据 Heat Map（热图）统计信息将表、分区或子分区等对象从 IM 列存储中逐出。策略成功完成后，会为指定对象设置 `NO INMEMORY`。
    
    请参阅"[为 IM 列存储启用 ADO](configuring-memory-management.zh.md)"。
    
-   连接组（join group）
    
    连接组是用户创建的对象，其中列出两个可以进行有意义的连接的列。在某些查询中，连接组使数据库能够消除解压缩列值和对列值进行哈希计算的性能开销。连接组需要 IM 列存储。
    
    请参阅"[使用连接组优化连接](optimizing-queries-with-join-groups.zh.md)"。
