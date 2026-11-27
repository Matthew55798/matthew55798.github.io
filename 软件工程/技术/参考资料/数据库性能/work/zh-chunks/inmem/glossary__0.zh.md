# ADO 策略

用于指定[自动数据优化（ADO）](glossary.zh.md)的规则和条件的策略。例如，ADO 策略可以指定某个对象在创建 30 天后被标记为 `NOINMEMORY`（操作）（条件）。使用 `CREATE TABLE` 和 `ALTER TABLE` 语句的 `ILM` 子句指定 ADO 策略。

# 自动数据优化（ADO）

一种创建策略并根据这些策略自动执行操作的技术，用于实施[信息生命周期管理（ILM）](glossary.zh.md)策略。

# 自动内存（Automatic In-Memory）

一种自动将冷（不常访问的）段从 IM 列存储中逐出，以确保工作数据集始终被填充的功能。

# 可用性（availability）

应用程序、服务或功能按需可访问的程度。

# 布隆过滤器（Bloom filter）

一种低内存数据结构，用于测试集合成员资格。数据库使用布隆过滤器来提高哈希连接的性能。

# 列压缩单元（CU）

[内存压缩单元（IMCU）](glossary.zh.md)中某一列的连续存储。

# 列式数据池（columnar data pool）

[内存区（In-Memory Area）](glossary.zh.md)中存储列式数据的子池。它也称为 1 MB 池。

# 列式格式（columnar format）

驻留在内存列存储中的对象所采用的基于列的格式。列式格式与数据块中使用的行格式形成对比。

# 公共字典（common dictionary）

由本地字典创建的、段级、实例特定的公共字典代码集。本地字典是特定于[列压缩单元（CU）](glossary.zh.md)的字典代码排序列表。[连接组（join group）](glossary.zh.md)使用公共字典来优化连接。

# 压缩分层（compression tiering）

根据数据的访问模式对数据应用不同级别的压缩。例如，管理员可以对不活跃的数据以更高的压缩率进行压缩，代价是访问速度较慢。

# 数据流操作符（DFO）

并行查询中数据重分布阶段之间的工作单元。

# 密集分组键（dense grouping key）

表示所有分组列来自特定事实表或维度的分组键的键。

# 密集连接键（dense join key）

表示所有连接列来自特定事实表或维度的连接键的键。

# 密集键（dense key）

一种以原生整数存储且具有值范围的数字键。

# 双缓冲（double buffering）

一种[重新填充（repopulation）](glossary.zh.md)机制，后台进程通过将原始行与最新修改的行组合来创建新的[内存压缩单元（IMCU）](glossary.zh.md)版本。在重新填充期间，过时的 IMCU 对查询仍然可访问。

# 表达式（expression）

一个或多个值、操作符和 SQL 函数的组合，其结果为一个值。

# 表达式捕获时间间隔（expression capture interval）

数据库考虑捕获 IM 表达式的时间间隔。

# 表达式捕获窗口（expression capture window）

通过调用 `DBMS_INMEMORY_ADMIN` 包中的 `IME_OPEN_CAPTURE_WINDOW` 和 `IME_OPEN_CAPTURE_WINDOW` 过程定义的表达式捕获时间间隔。

# 表达式统计信息存储（ESS）

优化器维护的用于存储表达式求值统计信息的存储库。对于每个段，ESS 会监视诸如执行频率、求值成本、求值时间戳等统计信息。ESS 本质上是持久化的，并具有 SGA 表示形式，以便快速查找表达式。

# 快速启动（FastStart）区域

数据库定期向其中写入内存列式数据的指定表空间。

# 热图（Heat Map）

热图（Heat Map）显示数据块和行的热度。[自动数据优化（ADO）](glossary.zh.md) 决定哪些段适合移动到不同的存储层。

# 主位置（home location）

IMCU 所在的数据库实例。在 Oracle RAC 上启用自动 DOP 时，并行查询协调器使用主位置来确定每个 IMCU 的位置、大小等信息。

# 混合分区表（hybrid partitioned table）

某些分区存储在数据文件段中，而某些分区存储在外部数据源中的表。

# IM 聚合（IM aggregation）

一种优化，可加速从单个大表连接到多个小表的查询的聚合。该转换使用 `KEY VECTOR` 和 `VECTOR GROUP BY` 操作符，因此也称为 `VECTOR GROUP BY` 聚合。

# IM 列存储（IM column store）

一个可选的 SGA 区域，以针对快速扫描优化的列式格式存储表和分区的副本。

# IM 动态扫描（IM dynamic scan）

使用轻量级线程自动并行化内存表扫描。

# IM 表达式（IM expression）

其结果存储在[内存列存储](glossary.zh.md)中的 SQL 表达式。如果 `last_name` 是存储在 IM 列存储中的列，则 IM 表达式可能是 `UPPER(last_name)`。

# IMCU 镜像（IMCU mirroring）

在 Oracle RAC 中，一个 IMCU 在多个 IM 列存储中的复制。例如，实例 1 和实例 2 上的 IM 列存储都填充了相同的 `sales` 表。

# IMCU 修剪（IMCU pruning）

在[内存列存储](glossary.zh.md)的查询中，根据每个 IMCU 中的高值和低值消除 IMCU。例如，如果语句筛选产品 ID 大于 100，则数据库会避免扫描包含小于 100 的值的 IMCU。

# IM 存储索引（IM storage index）

IMCU 头中的一种数据结构，存储 IMCU 内所有列的最小值和最大值。

# 内存顾问（In-Memory Advisor）

一个可下载的 PL/SQL 包，用于分析数据库中的分析处理工作负载。该顾问会推荐 IM 列存储的大小以及受益于[内存填充（population）](glossary.zh.md)的对象列表。

# 内存聚合（In-Memory Aggregation）

请参见 [IM 聚合](glossary.zh.md)。

# 内存区（In-Memory Area）

包含 IM 列存储的可选 SGA 组件。

# 内存列存储（In-Memory Column Store）

请参见 [IM 列存储](glossary.zh.md)。

# 内存压缩单元（IMCU）

内存列存储中针对更快扫描而优化的存储单元。内存列存储分别存储表中每一列并对其进行压缩。每个 IMCU 都包含特定表段中行子集的所有列。

IMCU 与一组数据库块之间存在一对多映射。例如，如果表包含列 `c1` 和 `c2`，并且其行存储在磁盘上的 100 个数据库块中，那么 IMCU 1 可能存储块 1-50 中两列的值，而 IMCU 2 可能存储块 51-100 中两列的值。

# 内存协调进程（IMCO）

一个后台进程，其主要任务是启动列式数据的后台填充和重新填充。

# 内存动态扫描（In-Memory Dynamic Scan）

请参见 [IM 动态扫描](glossary.zh.md)。

# 内存表达式（In-Memory Expression）

请参见 [IM 表达式](glossary.zh.md)。

# 内存表达式单元（IMEU）

存储[内存表达式](glossary.zh.md)（IM 表达式）计算结果的容器。每个 IMEU 都链接到其自身的父[内存压缩单元（IMCU）](glossary.zh.md)。

# 内存快速启动（In-Memory FastStart）

一项功能，可在数据库实例重新启动时显著缩短将数据填充到 IM 列存储的时间。

# 内存填充（In-Memory population）

请参见 [填充（population）](glossary.zh.md)。

# 内存虚拟列（In-Memory virtual column）

有资格在[内存列存储](glossary.zh.md)中填充的虚拟列。

# 信息生命周期管理（ILM）

用于在整个有效生命周期内管理数据的一组流程和策略。

# 连接组（join group）

用户定义的对象，用于指定来自同一表或不同表的频繁连接的列。不支持外部表。

典型的连接组候选者是用于连接事实表和维度表的一组列。仅当 `INMEMORY_SIZE` 为非零值时，才支持连接组。

# 键向量（key vector）

在密集连接键和密集分组键之间进行映射的数据结构。

# 本地字典（local dictionary）

特定于[列压缩单元（CU）](glossary.zh.md)的字典代码排序列表。

# 轻量级线程（lightweight thread）

[内存动态扫描](glossary.zh.md)中使用的执行实体。轻量级线程有助于并行化 IMCU 的扫描。

# 元数据池（metadata pool）

[内存区（In-Memory Area）](glossary.zh.md)的一个子池，用于存储驻留在 IM 列存储中的对象的元数据。元数据池也称为 64 KB 池。

# 按需填充（on-demand population）

当 `INMEMORY PRIORITY` 设置为 `NONE` 时，IM 列存储仅在该对象通过全扫描访问时才填充该对象。如果对象从未被访问，或者仅通过索引扫描或按 rowid 提取来访问，则永远不会被填充。

# OSON

Oracle 优化的二进制 JSON 格式。OSON 支持在 Oracle 数据库服务器和 Oracle 数据库客户端中快速查询和更新 JSON 数据模型。

# OZIP

一种专有压缩技术，可提供极快的解压缩速度。OZIP 专门针对 Oracle 数据库进行了调优。

# 分区交换加载（partition exchange load）

一种技术，您创建一个表，将数据加载到其中，然后将现有表分区与该表进行交换。此交换过程是一种没有实际数据移动的 DDL 操作。

# 填充（population）

从数据文件中读取现有数据块、将行转换为列式格式、然后将列式数据写入 IM 列存储的操作。相比之下，加载（loading）是指使用 DML 或 DDL 将新数据引入数据库。

# 基于优先级的填充（priority-based population）

当 `PRIORITY` 设置为 `NONE` 以外的值时，Oracle 数据库会将该对象添加到优先[填充（population）](glossary.zh.md)队列中。数据库根据对象在队列中的位置（从 `CRITICAL` 到 `LOW`）填充对象。之所以称为“基于优先级”，是因为每当数据库重新打开时，IM 列存储都会使用优先级列表自动填充对象。与[按需填充（on-demand population）](glossary.zh.md)不同，对象不需要全扫描即可被填充。

# 重新填充（repopulation）

已填充的[内存压缩单元（IMCU）](glossary.zh.md)在其数据被大量修改后自动刷新。相比之下，[填充（population）](glossary.zh.md)是在 IM 列存储中初始创建 IMCU。

# 服务（service）

共享公共属性、性能阈值和优先级的应用程序工作负载的逻辑表示。单个服务可以与 Oracle RAC 数据库的一个或多个实例关联，单个实例也可以支持多个服务。

# 快照元数据单元（SMU）

[内存区（In-Memory Area）](glossary.zh.md)中的存储单元，包含关联[内存压缩单元（IMCU）](glossary.zh.md)的元数据和事务信息。

# 空间管理工作进程（Wnnn）

代表[内存协调进程（IMCO）](glossary.zh.md)在 IM 列存储中填充或重新填充数据的进程。

# 陈旧阈值（staleness threshold）

内部设置的、IMCU 的[事务日志（transaction journal）](glossary.zh.md)中触发[重新填充（repopulation）](glossary.zh.md)的条目百分比。

# 存储分层（storage tiering）

根据数据的访问级别将数据部署在不同的存储层上。例如，管理员将不活跃的数据从高性能、高成本的存储迁移到低成本存储。

# 表扫描进程（table scan process）

协调 IM 动态扫描的前台或 PQ 进程。

# 基于阈值的重新填充（threshold-based repopulation）

当 IMCU 中陈旧条目的数量达到内部[陈旧阈值（staleness threshold）](glossary.zh.md)时，自动[重新填充（repopulation）](glossary.zh.md)该 IMCU。

# 事务日志（transaction journal）

[快照元数据单元（SMU）](glossary.zh.md)中使[IM 列存储](glossary.zh.md)保持事务一致性的元数据。

# 缓慢重新填充（trickle repopulation）

[基于阈值的重新填充（threshold-based repopulation）](glossary.zh.md)的补充。[内存协调进程（IMCO）](glossary.zh.md)可以为 IM 列存储中具有陈旧条目但未达到[陈旧阈值（staleness threshold）](glossary.zh.md)的任何 IMCU 自动启动缓慢重新填充。

# 向量聚合（vector aggregation）

请参见 [IM 聚合](glossary.zh.md)。

# 虚拟列（virtual column）

不存储在磁盘上的列。数据库通过计算一组表达式或函数按需派生虚拟列中的值。

# 工作数据集（working data set）

在给定时间被主动查询的 `INMEMORY` 对象的子集。通常，工作数据集会随时间变化。
