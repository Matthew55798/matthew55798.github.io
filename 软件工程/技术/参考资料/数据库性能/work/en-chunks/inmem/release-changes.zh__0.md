本前言总结了 Oracle Database 19c、Oracle Database 18c 和 Oracle Database 12c 的 In-Memory 功能。

本节包含以下主题：

# Oracle Database 19c 版本 19.20 中的变更

适用于 Oracle Database 19c 版本 19.20 的《Oracle Database In-Memory 指南》新增了 `DBMS_INMEMORY_ADVISE` PL/SQL 包。

`DBMS_INMEMORY_ADVISE` 包含 `IS_INMEMORY_ELIGIBLE` 过程，您可以运行该过程来快速评估某个数据库工作负载是否可以从 Database In-Memory 中受益。

> 请参阅：
> 
> [unresolvable-reference.html#GUID-D1EDC6A8-4187-4B25-8654-CBC0BA8952D9](unresolvable-reference.zh.md)

# Oracle Database 19c 版本 19.8 中的变更

适用于 Oracle Database 19c 版本 19.8 的《Oracle Database In-Memory 指南》包含以下变更。

## 新增功能

以下主要功能是本版本新增的。

-   Database In-Memory 基础级别（Base Level）
    
    从 Oracle Database 19c 版本 19.8 开始，您可以通过将 `INMEMORY_FORCE` 初始化参数设置为 `BASE_LEVEL` 来启用 Database In-Memory 基础级别。基础级别使您无需购买 Oracle Database In-Memory 选件即可体验 In-Memory 功能。
    
    启用基础级别后，对于 CDB 或非 CDB，以及 Oracle RAC（真实应用集群）数据库中的每个数据库实例，内存列存储（In-Memory Column Store）的大小限制为 16 GB。此外，所有对象和列的压缩（compression）级别都会自动且透明地设置为 `QUERY LOW`，并且 Automatic In-Memory（自动内存）功能会被禁用。
    
-   从 Oracle Database 19c 版本 19.8 开始，您可以通过设置 `INMEMORY_FORCE=CELLMEMORY_LEVEL` 和 `INMEMORY_SIZE=0`，在不启用 IM 列存储的情况下使用 CellMemory 功能。使用这些设置时，IM 列存储不会启用，查询可以使用 CellMemory 扫描对象。
    
    在 Oracle Database 的早期版本中，要使用 CellMemory 功能，即使您无意使用 IM 列存储，也必须启用它。这会带来启用 IM 列存储的开销，却得不到任何好处。
    

> 另请参阅：
> 
> -   请参阅"[为数据库启用 IM 列存储](enabling-the-im-column-store.zh.md)"。
>     
> -   [Oracle Database 许可信息用户手册](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=DBLIC-GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87)，了解不同版本和服务支持哪些功能的详细信息

# Oracle Database 19c 版本 19.1 中的变更

适用于 Oracle Database 19c 版本 19.1 的《Oracle Database In-Memory 指南》包含以下变更。

## 新增功能

以下主要功能是本版本新增的。

-   Database In-Memory 基础级别（Base Level）
    
    通过将 `INMEMORY_FORCE` 初始化参数设置为 `BASE_LEVEL` 来启用 Database In-Memory 基础级别。基础级别使您无需购买 Oracle Database In-Memory 选件即可体验 In-Memory 功能。
    
    启用基础级别后，对于 CDB 或非 CDB，以及 Oracle RAC 数据库中的每个数据库实例，IM 列存储的大小限制为 16 GB。此外，所有对象和列的压缩级别都会自动且透明地设置为 `QUERY LOW`，并且 Automatic In-Memory 功能会被禁用。
    
    请参阅"[为数据库启用 IM 列存储](enabling-the-im-column-store.zh.md)"和 [Oracle Database 许可信息用户手册](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=DBLIC-GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87)。
    
-   Database In-Memory 填充等待（wait on populate）
    
    `DBMS_INMEMORY_ADMIN.POPULATE_WAIT` 函数会启动对所有优先级大于或等于指定优先级的 `INMEMORY` 对象的填充，并返回填充的状态值。用户指定的时间间隔规定了该函数在将值返回给调用方之前等待的最长时间。
    
    请参阅"[强制对内存对象进行初始填充](populating-the-imcs-manually.zh.md)"。
    
-   针对 In-Memory 外部表（external tables）的大数据与性能增强
    
    本版本对 In-Memory 外部表功能引入了多项可管理性和性能方面的改进：
    
    -   支持 `ORACLE_HIVE` 和 `ORACLE_BIGDATA` 驱动程序。
        
    -   支持并行查询。
        
    -   全表扫描即可填充 In-Memory 外部表。在早期版本中，填充需要使用 `DBMS_INMEMORY` 的 `POPULATE` 或 `REPOPULATE` 过程。
        
    -   现在由 In-Memory 后台进程（而不是前台进程）删除 IM 段。
        
    
    请参阅"[In-Memory 外部表](populating-objects-in-memory.zh.md)"。
    
-   混合分区表（Hybrid partitioned tables）
    
    分区既可以驻留在 Oracle Database 段中，也可以驻留在外部文件和外部源中。该功能显著增强了 Big Data SQL 的分区能力，使表的大部分数据可以驻留在外部分区中。混合分区表只有内部分区继承 `INMEMORY` 属性。
    
    请参阅"[In-Memory 表](populating-objects-in-memory.zh.md)"。
    
-   自动为 Database In-Memory 启用 Oracle Database 资源管理器（Resource Manager）
    
    当 `INMEMORY_SIZE` 大于 `0` 时，Resource Manager 会自动启用。
    
    请参阅"[IM 动态扫描接口](in-memory-column-store-architecture.zh.md)"。
    
-   Oracle Data Guard（数据卫士）多实例重做应用（Multi-Instance Redo Apply）支持 IM 列存储
    
    将初始化参数 `ENABLE_IMC_WITH_MIRA` 设置为 `TRUE`，可以在 Active Data Guard（活动数据卫士）备库上同时启用 IM 列存储和 Data Guard 多实例重做应用。默认情况下，`ENABLE_IMC_WITH_MIRA` 为 `FALSE`。
    
    请参阅 [Oracle Database 参考手册](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN-GUID-124E6841-C552-4DA8-96D4-83CE16B6B6AB)，了解有关 `ENABLE_IMC_WITH_MIRA` 的更多信息。
    

> 另请参阅：
> 
> [Oracle Database 许可信息用户手册](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=DBLIC-GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87)，了解不同版本和服务支持哪些功能的详细信息

# Oracle Database 18c 版本 18.1 中的变更

适用于 Oracle Database 18c 版本 18.1 的《Oracle Database In-Memory 指南》包含以下变更。

## 新增功能

以下主要功能是本版本新增的。

-   Automatic In-Memory
    
    该功能使用段和列的使用统计信息自动管理 IM 列存储的内容。如果填充作业因 IM 列存储已满而失败，则 Automatic In-Memory 会逐出非活动段，为活动段腾出空间。
    
    请参阅"[配置 Automatic In-Memory](configuring-memory-management.zh.md)"。
    
-   In-Memory 动态扫描（IM dynamic scans）
    
    IM 动态扫描通过使用轻量级进程线程，自动且透明地将表扫描并行化。当 Oracle Resource Manager 感知到 CPU 资源空闲且可以利用这些资源加快查询速度时，会分配这些线程。
    
    请参阅"[In-Memory 动态扫描](in-memory-column-store-architecture.zh.md)"。
    
-   IM 表达式窗口捕获（IM expressions window capture）
    
    您可以定义任意长度的表达式捕获窗口，从而确保只考虑在此窗口内出现的表达式进行 In-Memory 物化（materialization）。当您知道某个较小时段能够代表整个工作负载时，这种机制尤其有用。例如，在交易时段内，证券公司可以收集表达式集合并将其物化到 IM 列存储中，以加快整个工作负载后续的查询处理速度。
    
    请参阅"[表达式捕获间隔](optimizing-in-memory-expressions.zh.md)"。
    
-   In-Memory 对外部表的支持
    
    您可以将外部表填充到 IM 列存储中。对于结合内部数据和外部数据的分析查询，此功能非常有用。
    
    请参阅"[In-Memory 外部表](populating-objects-in-memory.zh.md)"和"[使用 DBMS\_INMEMORY.POPULATE 填充 In-Memory 外部表：示例](populating-the-imcs-manually.zh.md)"。
    
-   In-Memory 优化算术（In-Memory Optimized Arithmetic）
    
    对于使用 `QUERY LOW` 压缩的表，`NUMBER` 列采用一种优化格式进行编码，该格式支持在硬件中进行原生计算。对使用此格式的聚合和算术运算进行 SIMD 向量处理，可以获得显著的性能提升。当 `INMEMORY_OPTIMIZED_ARITHMETIC` 设置为 `ENABLE` 时，即会启用该功能。
    
    请参阅"[优化 In-Memory 算术](optimizing-in-memory-aggregation.zh.md)"。
    
-   大对象（Large Objects，LOB）性能增强
    
    在早期版本中，虽然 LOB 和 LOB 指针会填充到 IM 列存储中，但数据库仍使用缓冲区缓存（buffer cache）来满足查询。在本版本中，对标量列应用范围谓词或对 LOB 列应用 SQL 运算符的 In-Memory 查询，可以受益于 SIMD 向量处理。
    
    IM 列存储在 IMCU 内为内联 LOB（小于 4 KB 的 LOB）提供连续存储。对于外联 LOB，IM 列存储只存储 LOB 定位器，其大小为 40 字节。上述规则有一个例外：对于定义为 LOB 数据类型的 JSON 列，IMEU 可以分配最多 32 KB 的连续存储空间。IMEU 以 OSON（二进制 JSON）格式存储这些列。
    
    请参阅"[CPU 架构：SIMD 向量处理](in-memory-column-store-architecture.zh.md)"。
    
-   单列上的 In-Memory 连接组（join group）
    
    您可以使用以下语法为单列上的自连接创建连接组：`CREATE INMEMORY JOIN GROUP jg_name(table_name(column_name))`。
    
    请参阅"[使用连接组优化连接](optimizing-queries-with-join-groups.zh.md)"。
    

# Oracle Database 12c 第 2 版（12.2.0.1）中的变更

适用于 Oracle Database 12c 第 2 版（12.2.0.1）的《Oracle Database In-Memory 指南》包含以下变更。

## 新增功能

以下主要功能是本版本新增的：

-   内存列存储（In-Memory Column Store，即 IM 列存储）动态调整大小
    
    现在，您无需重新打开数据库，即可动态增大内存区（In-Memory Area）的大小。
    
    请参阅"[动态增大 IM 列存储的大小](enabling-the-im-column-store.zh.md)"。
    
-   内存表达式（IM 表达式）
    
    Oracle Database 会自动识别经常使用（“热”）的表达式，这些表达式是 IM 列存储中填充的候选对象。候选表达式可能是 `(monthly_sales*12)/52`。IM 表达式可以显著提高使用计算密集型表达式并访问大型数据集的查询的性能。
    
    请参阅"[使用内存表达式优化查询](optimizing-in-memory-expressions.zh.md)"。
    
-   内存虚拟列（IM 虚拟列）
    
    IM 虚拟列使 IM 列存储能够物化表中的部分或全部虚拟列。
    
    请参阅"[为 In-Memory 表启用和禁用列](populating-objects-in-memory.zh.md)"。
    
-   IM FastStart
    
    IM FastStart 通过将 IMCU 直接存储在磁盘上，优化数据库对象在 IM 列存储中的填充。
    
    请参阅"[管理 IM 列存储的 IM FastStart](managing-im-faststart-for-im-column-store.zh.md)"。
    
-   对服务的对象级支持
    
    对于单个对象，`INMEMORY ... DISTRIBUTE` 子句具有 `FOR SERVICE` 子子句，可将填充限制在可以运行该服务的数据库实例上。例如，您可以将 `INMEMORY` 对象配置为仅在实例 1、仅在实例 2，或同时在两个实例的 IM 列存储中进行填充。
    
    请参阅"[对象级服务控制](deploying-in-memory-in-oracle-rac.zh.md)"。
    
-   备库上的 IM 列存储
    
    您可以在 Oracle Active Data Guard 备库中启用 IM 列存储。您可以在主库和备库的内存列存储中填充完全不同的数据集，从而有效地将可供应用程序使用的内存列存储容量扩大一倍。
    
    请参阅"[使用 Oracle Active Data Guard 部署 IM 列存储](deploying-im-column-store-with-adg.zh.md)"。
    
-   ADO 对 IM 列存储的支持
    
    您可以使用自动数据优化（Automatic Data Optimization，ADO）策略，根据热度图（Heat Map）统计信息将表、分区或子分区等对象从 IM 列存储中逐出。策略成功完成后，指定的对象会被设置为 `NO INMEMORY`。
    
    请参阅"[为 IM 列存储启用 ADO](configuring-memory-management.zh.md)"。
    
-   连接组（join group）
    
    连接组是用户创建的对象，用于列出可以有意义地进行连接的两列。在某些查询中，连接组使数据库能够消除解压缩列值和计算列值哈希所带来的性能开销。连接组需要 IM 列存储。
    
    请参阅"[使用连接组优化连接](optimizing-queries-with-join-groups.zh.md)"。
