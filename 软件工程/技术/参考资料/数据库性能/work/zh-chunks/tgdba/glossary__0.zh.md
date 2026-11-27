# ADO 策略

一种为[自动数据优化（Automatic Data Optimization，ADO）](glossary.zh.md)指定规则和条件的策略。例如，ADO 策略可以指定某个对象在创建 30 天后被标记为 `NOINMEMORY`（操作）。使用 `CREATE TABLE` 和 `ALTER TABLE` 语句的 `ILM` 子句来指定 ADO 策略。

# 自动数据优化（Automatic Data Optimization，ADO）

一种创建策略并基于这些策略自动执行操作的技术，用于实现[信息生命周期管理（Information Lifecycle Management，ILM）](glossary.zh.md)策略。

# 自动内存填充（Automatic In-Memory）

一种功能，可自动将冷（不常访问的）段从内存列存储（IM 列存储）中驱逐，以确保工作数据集始终被填充。

# 可用性（availability）

应用程序、服务或功能按需可访问的程度。

# 布隆过滤器（Bloom filter）

一种低内存数据结构，用于测试集合成员资格。数据库使用布隆过滤器（Bloom filter）来提高哈希连接（hash join）的性能。

# 列压缩单元（Column Compression Unit，CU）

[内存压缩单元（In-Memory Compression Unit，IMCU）](glossary.zh.md)中某一列的连续存储空间。

# 列式数据池（columnar data pool）

内存区（In-Memory Area）中用于存储列式数据的子池，也称为 1 MB 池。

# 列式格式（columnar format）

驻留在内存列存储（In-Memory Column Store）中的对象所采用的基于列的格式。列式格式与数据块中使用的行格式形成对比。

# 公共字典（common dictionary）

一组段级、实例特定的主字典代码集合，由本地字典（local dictionary）创建。本地字典是特定于[列压缩单元（Column Compression Unit，CU）](glossary.zh.md)的字典代码排序列表。[连接组（join group）](glossary.zh.md)使用公共字典来优化连接。

# 压缩分层（compression tiering）

根据数据的访问模式对数据应用不同级别的压缩。例如，管理员可以更高的压缩率压缩非活动数据，代价是访问速度较慢。

# 数据流运算符（data flow operator，DFO）

并行查询中数据重分布阶段之间的工作单元。

# 数据库缓冲区缓存（database buffer cache）

保存数据块副本的 [unresolvable-reference.html](unresolvable-reference.zh.md) 的一部分。所有并发连接到 [unresolvable-reference.html](unresolvable-reference.zh.md) 的客户端进程共享对缓冲区缓存的访问。

# 密集分组键（dense grouping key）

一种键，表示所有分组列来自特定事实表或维度的分组键。

# 密集连接键（dense join key）

一种键，表示所有连接列来自特定事实表或维度的连接键。

# 密集键（dense key）

一种以本机整数存储且具有值范围的数字键。

# 双重缓冲（double buffering）

一种[重新填充（repopulation）](glossary.zh.md)机制，后台进程通过将原始行与最新修改的行合并来创建新的内存压缩单元（IMCU）版本。在重新填充期间，过期的 IMCU 仍可供查询访问。

# 表达式（expression）

一个或多个值、运算符和 SQL 函数的组合，其计算结果为一个值。

# 表达式捕获间隔（expression capture interval）

数据库在此时间间隔内考虑对内存表达式（IM 表达式）进行捕获。

# 表达式捕获窗口（expression capture window）

通过调用 `DBMS_INMEMORY_ADMIN` 包中的 `IME_OPEN_CAPTURE_WINDOW` 和 `IME_OPEN_CAPTURE_WINDOW` 过程定义的表达式捕获间隔。

# 表达式统计信息存储（Expression Statistics Store，ESS）

由优化器（optimizer）维护的用于存储表达式求值统计信息的仓库。对于每个段，ESS 监视诸如执行频率、求值成本、求值时间戳等统计信息。ESS 本质上是持久的，并在系统全局区（SGA）中具有用于快速查找表达式的表示形式。

# 热图（Heat Map）

热图（Heat Map）显示数据块和行的热门程度。自动数据优化（ADO）据此决定哪些段是移动到不同存储层级的候选对象。

# 主位置（home location）

IMCU 所在的数据库实例。当在 Oracle RAC（真实应用集群）上启用自动 DOP 时，并行查询协调器使用主位置来确定每个 IMCU 的位置、大小等信息。

# 内存混合扫描（In-Memory hybrid scan）

同时扫描 IM 列存储和行存储的查询。当所有谓词列都具有 `INMEMORY` 属性，而 `SELECT` 列表中的某些列不具有 `INMEMORY` 属性时，优化器会自动考虑内存混合扫描。

# 混合分区表（hybrid partitioned table）

一种表，其中某些分区存储于数据文件段中，某些分区存储于外部数据源中。

# IM 聚合（IM aggregation）

一种优化，可加速从单个大表连接到多个小表的查询的聚合。该转换使用 `KEY VECTOR` 和 `VECTOR GROUP BY` 运算符，因此也称为 `VECTOR GROUP BY` 聚合。

# IM 列存储（IM column store）

一个可选的 SGA 区域，以针对快速扫描优化的列式格式存储表和分区的副本。

# IM 动态扫描（IM dynamic scan）

使用轻量级线程（lightweight thread）自动并行化内存表扫描。

# IM 表达式（IM expression）

一种 SQL 表达式，其结果存储在[内存列存储（In-Memory Column Store）](glossary.zh.md)中。如果 `last_name` 是存储在 IM 列存储中的列，那么 IM 表达式可以是 `UPPER(last_name)`。

# IMCU 镜像（IMCU mirroring）

在 Oracle RAC 中，将 IMCU 复制到多个 IM 列存储中。例如，实例 1 和实例 2 上的 IM 列存储都填充了相同的 `sales` 表。

# IMCU 修剪（IMCU pruning）

在[内存列存储（In-Memory Column Store）](glossary.zh.md)的查询中，根据每个 IMCU 中的最大值和最小值来消除 IMCU。例如，如果某个语句筛选产品 ID 大于 100，则数据库会避免扫描包含小于 100 的值的 IMCU。

# IM 存储索引（IM storage index）

IMCU 头部中的一种数据结构，用于存储 IMCU 内所有列的最小值和最大值。

# 内存顾问（In-Memory Advisor）

一个可下载的 PL/SQL 包，用于分析数据库中的分析处理工作负载。该顾问会推荐 IM 列存储的大小以及可从内存填充（In-Memory population）中受益的对象列表。

# 内存聚合（In-Memory Aggregation）

参见 [IM 聚合](glossary.zh.md)。

# 内存区（In-Memory Area）

包含 IM 列存储的可选 SGA 组件。

# 内存列存储（In-Memory Column Store）

参见 [IM 列存储](glossary.zh.md)。

# 内存压缩单元（In-Memory Compression Unit，IMCU）

内存列存储中针对更快扫描而优化的存储单元。内存列存储分别存储表中每一列并对其进行压缩。每个 IMCU 包含特定表段中行子集的所有列。

IMCU 与一组数据库块之间存在一对多映射。例如，如果某个表包含列 `c1` 和 `c2`，并且其行存储在磁盘上的 100 个数据库块中，那么 IMCU 1 可能存储块 1-50 的两列值，而 IMCU 2 可能存储块 51-100 的两列值。

# 内存协调器进程（In-Memory Coordinator Process，IMCO）

一种后台进程，其主要任务是启动列式数据的后台填充和重新填充。

# 内存动态扫描（In-Memory Dynamic Scan）

参见 [IM 动态扫描](glossary.zh.md)。

# 内存表达式（In-Memory Expression）

参见 [IM 表达式](glossary.zh.md)。

# 内存表达式单元（In-Memory Expression Unit，IMEU）

存储[内存表达式（In-Memory Expression）](glossary.zh.md)（IM 表达式）计算结果的容器。每个 IMEU 都链接到其自身的[内存压缩单元（In-Memory Compression Unit，IMCU）](glossary.zh.md)父单元。

# 内存快速启动（In-Memory FastStart）

一种功能，可在数据库实例重新启动时显著减少将数据填充到 IM 列存储所需的时间。

# 内存填充（In-Memory population）

参见 [填充（population）](glossary.zh.md)。

# 内存虚拟列（In-Memory virtual column）

有资格在内存列存储中填充的虚拟列（virtual column）。

# 信息生命周期管理（Information Lifecycle Management，ILM）

一套用于在整个有效生命周期内管理数据的流程和策略。

# 连接组（join group）

一种用户定义的对象，用于指定来自同一表或不同表的经常连接的列。不支持外部表（external table）。

典型的连接组候选对象是用于连接事实表和维度表的一组列。仅当 `INMEMORY_SIZE` 为非零值时，才支持连接组。

# 键向量（key vector）

一种在密集连接键和密集分组键之间建立映射的数据结构。

# 大型池（large pool）

[SGA](unresolvable-reference.zh.md)中的可选区域，为备份和恢复操作、I/O（输入/输出）服务器进程以及[共享服务器（shared server）](unresolvable-reference.zh.md)和 [Oracle XA](unresolvable-reference.zh.md) 的会话内存提供大块内存分配。

# 本地字典（local dictionary）

特定于[列压缩单元（Column Compression Unit，CU）](glossary.zh.md)的字典代码排序列表。

# 轻量级线程（lightweight thread）

内存动态扫描中使用的一种执行实体。轻量级线程有助于并行化 IMCU 的扫描。

# 元数据池（metadata pool）

内存区的一个子池，用于存储驻留在 IM 列存储中的对象的相关元数据。元数据池也称为 64 KB 池。

# memoptimize 池（memoptimize pool）

一种 SGA 池，用于存储指定为 `MEMOPTIMIZE FOR READ` 的堆组织表的缓冲区及相关结构。

# 按需填充（on-demand population）

当 `INMEMORY PRIORITY` 设置为 `NONE` 时，IM 列存储仅在该对象通过全扫描访问时才对其进行填充。如果该对象从未被访问，或者仅通过索引扫描或按 rowid 提取访问，则永远不会被填充。

# OSON

Oracle 的优化二进制 JSON 格式。OSON 支持在 Oracle 数据库服务器和 Oracle 数据库客户端中快速查询和更新 JSON 数据模型。

# OZIP

一种提供极快解压速度的专有压缩技术。OZIP 专门针对 Oracle 数据库进行了调优。

# 分区交换加载（partition exchange load）

一种技术，先创建表并加载数据，然后将现有的表分区与该表进行交换。此交换过程是一种不涉及实际数据移动的 DDL（数据定义语言）操作。

# 填充（population）

从数据文件中读取现有数据块、将行转换为列式格式、然后将列式数据写入 IM 列存储的操作。相比之下，加载（loading）是指使用 DML（数据操作语言）或 DDL 将新数据导入数据库。

# 基于优先级的填充（priority-based population）

当 `PRIORITY` 设置为 `NONE` 以外的值时，Oracle 数据库会将该对象添加到优先[填充（population）](glossary.zh.md)队列中。数据库根据对象在队列中的位置（从 `CRITICAL` 到 `LOW`）填充对象。之所以称为“基于优先级”，是因为每当数据库重新打开时，IM 列存储都会使用优先列表自动填充对象。与[按需填充（on-demand population）](glossary.zh.md)不同，对象无需全扫描即可被填充。

# 重新填充（repopulation）

当前已填充的[内存压缩单元（In-Memory Compression Unit，IMCU）](glossary.zh.md)在其数据发生重大修改后自动刷新。相比之下，填充（population）是在 IM 列存储中初次创建 IMCU。

# 服务（service）

应用程序工作负载的逻辑表示，具有共同的属性、性能阈值和优先级。单个服务可以与 Oracle RAC 数据库的一个或多个实例关联，而单个实例可以支持多个服务。

# SIMD

单指令多数据（Single Instruction, Multiple Data）。一种将数据作为单个单元（称为**向量（vector）**）处理的指令，而不是作为单独的指令处理。SIMD 处理称为**向量化（vectorization）**。

# 快照元数据单元（Snapshot Metadata Unit，SMU）

内存区中的一种存储单元，包含关联的内存压缩单元（IMCU）的元数据和事务信息。

# 空间管理工作进程（Space Management Worker Process，Wnnn）

代表[内存协调器进程（In-Memory Coordinator Process，IMCO）](glossary.zh.md)在 IM 列存储中填充或重新填充数据的进程。

# 过期阈值（staleness threshold）

内部设置的 IMCU [事务日志（transaction journal）](glossary.zh.md)中触发重新填充的条目百分比。

# 存储分层（storage tiering）

根据数据的访问级别将数据部署在不同层级的存储上。例如，管理员将非活动数据从高性能、高成本的存储迁移到低成本的存储。

# 表扫描进程（table scan process）

协调 IM 动态扫描的前台进程或 PQ（并行查询）进程。

# 基于阈值的重新填充（threshold-based repopulation）

当 IMCU 中过期条目的数量达到内部的[过期阈值（staleness threshold）](glossary.zh.md)时，自动重新填充该 IMCU。

# 事务日志（transaction journal）

[快照元数据单元（Snapshot Metadata Unit，SMU）](glossary.zh.md)中的元数据，用于保持 IM 列存储的事务一致性。

# 涓流重新填充（trickle repopulation）

[基于阈值的重新填充（threshold-based repopulation）](glossary.zh.md)的补充。内存协调器进程（IMCO）可以自动对 IM 列存储中任何具有过期条目但未达到过期阈值的 IMCU 发起涓流重新填充。

# 向量聚合（vector aggregation）

参见 [IM 聚合](glossary.zh.md)。

# 虚拟列（virtual column）

不存储在磁盘上的列。数据库通过计算一组表达式或函数，按需派生虚拟列中的值。

# 工作数据集（working data set）

在给定时间被积极查询的 `INMEMORY` 对象的子集。通常，工作数据集会随时间变化。
