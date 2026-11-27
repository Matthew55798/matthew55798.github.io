Oracle 数据库内存（Oracle Database In-Memory，即 Database In-Memory）是一套可大幅提升实时分析和混合工作负载性能的特性。内存列存储（In-Memory Column Store，简称 IM 列存储）是 Database In-Memory 的关键特性。

> 注：
>
> Database In-Memory 特性需要 Oracle Database In-Memory 选件。对于 Database In-Memory 基础级别（Base Level），IM 列存储在 CDB 级别的大小限制为 16 GB。有关不同版本和服务支持哪些特性的详细信息，请参阅 [《Oracle Database 许可信息用户手册》](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=DBLIC-GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87)。

# 1.1 分析应用程序面临的挑战

传统上，要使分析查询获得良好性能，需要满足若干要求。

在典型的数据仓库或混合用途数据库中，要求包括以下各项：

-   必须了解用户访问模式。

-   必须提供良好的性能，这通常需要创建索引、物化视图和 OLAP 多维数据集（OLAP cube）。

例如，如果为某个表创建 1 到 3 个索引（1 个主键索引和 2 个外键索引）以让 OLTP（联机事务处理）应用程序获得良好性能，那么您可能还需要创建其他索引，以便让分析查询获得良好性能。

图 1-1 多个索引

![alt=下面是图 1-1 的说明](../.img/inmem_inmem_3v_015.png)  
[“图 1-1 多个索引”的说明](img_text/inmem_3v_015.zh.md)

满足上述要求会带来可管理性和性能问题。额外的访问结构会造成性能开销，因为您必须创建、管理和调优它们。例如，向表中插入一行数据需要更新该表上的所有索引，这会增加响应时间。

实时分析的需求意味着越来越多的分析查询在混合工作负载数据库中执行。传统方法已难以为继。

# 1.2 单一格式方法

传统上，关系数据库以行格式或列格式存储数据。内存和磁盘以相同的格式存储数据。

Oracle 数据库在数据块中连续存储行。例如，在一个包含三行的表中，Oracle 数据块先存储第一行，然后是第二行，再然后是第三行。每一行都包含该行的所有列值。以行格式存储的数据针对事务处理进行了优化。例如，更新少量行中的所有列可能只需修改少量数据块。

为了解决与分析查询相关的问题，一些数据库厂商引入了列格式。列式数据库连续存储选定的列（而非行）。例如，在一个大型销售表中，销售 ID 位于某一列中，而销售区域位于另一列中。

分析型工作负载在扫描时只访问少量列，但会扫描整个数据集。因此，列格式对分析而言效率最高。由于各列分开存储，分析查询可以只访问所需的列，从而避免读取无关数据。例如，按区域统计销售总额的报表可以在仅访问少量列的同时快速处理大量行。

数据库厂商通常迫使客户在列格式和行格式之间做出选择。例如，如果数据格式为列格式，则数据库会在内存和磁盘上均以列格式存储数据。获得一种格式的优势就意味着失去另一种格式的优势。应用程序要么获得快速分析，要么获得快速事务处理，但不能两者兼得。以单一格式存储数据无法解决混合用途数据库的性能问题。

# 1.3 Oracle 数据库内存解决方案

Oracle 数据库内存（Database In-Memory）特性集包括内存列存储（IM 列存储）、高级查询优化和可用性解决方案。

Database In-Memory 优化使分析查询在数据仓库和混合用途数据库上的运行速度快了几个数量级。

## 1.3.1 什么是 Database In-Memory？

Database In-Memory 特性集包括 IM 列存储、高级查询优化和可用性解决方案。

Database In-Memory 特性相互结合，可在不牺牲 OLTP 性能或可用性的前提下，将分析查询加速几个数量级。

> 另请参阅：
>
> [《Oracle Database 许可信息用户手册》](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-4686EA53-B59D-44ED-9FB0-37FCE4D4E065)，了解 Database In-Memory 选件

### 1.3.1.1 IM 列存储

**IM 列存储**以针对快速扫描优化的压缩列格式维护表、分区和单个列的副本。

> 视频：

IM 列存储驻留在[内存区（In-Memory Area）](glossary.zh.md)中，该区域是系统全局区（SGA）的可选组成部分。IM 列存储不会取代基于行的存储或数据库缓冲区缓存（buffer cache），而是对它们进行补充。数据库允许数据同时以行格式和列格式驻留在内存中，从而兼得两者之长。IM 列存储提供了表数据的另一份事务一致副本，该副本独立于磁盘格式。

图 1-2 双格式数据库

![alt=下面是图 1-2 的说明](../.img/inmem_inmem_3v_011.png)  
[“图 1-2 双格式数据库”的说明](img_text/inmem_3v_011.zh.md)

> 注：
>
> 填充到 IM 列存储中的对象无需同时加载到缓冲区缓存中。

在 DDL 语句中使用 `INMEMORY` 子句，可在以下任何级别启用 IM 列存储：

-   列（非虚拟列或虚拟列）

-   表（内部表或外部表）、物化视图或分区

    > 注：
    >
    > 如果将 `INMEMORY` 属性应用于混合分区表，则该属性仅适用于内部分区。

-   表空间

如果在表空间级别指定 `INMEMORY` 属性，则该表空间中的所有新表和物化视图默认都会针对 IM 列存储启用。在 Database In-Memory 的上下文中，[填充（population）](glossary.zh.md)是指将磁盘上基于行的数据自动转换为 IM 列存储中的列数据。您可以配置数据库对象的全部或部分列填充到 IM 列存储中。同样，对于分区表或分区物化视图，您可以配置全部或部分分区进行填充。

例如，您可以将 `sh` 模式中的三个表（`customers`、`products` 和 `sales`）配置为填充到 IM 列存储中。IM 列存储按列而非按行存储每个表的数据，并将每列划分为单独的行子集。一种名为[内存压缩单元（In-Memory Compression Unit，简称 IMCU）](glossary.zh.md)的特殊容器用于存储表段中某行子集的所有列。

> 另请参阅：
>
> -   “[内存列存储体系结构](in-memory-column-store-architecture.zh.md)”

> -   “[为数据库启用 IM 列存储](enabling-the-im-column-store.zh.md)”

> -   有关 `INMEMORY` 子句的详细信息，请参阅 [《Oracle Database SQL 语言参考》](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF56871)

### 1.3.1.2 高级查询优化

Database In-Memory 包含多项针对分析查询的性能优化。

优化包括：

-   [表达式（expression）](glossary.zh.md)是一个或多个值、运算符和 SQL 函数（仅限 `DETERMINISTIC`）的组合，其结果为某个值。默认情况下，[内存表达式（In-Memory Expression，简称 IM 表达式）](glossary.zh.md)优化会使 `DBMS_INMEMORY_ADMIN.IME_CAPTURE_EXPRESSIONS` 过程识别并填充 IM 列存储中的“热”（hot）表达式。IM 表达式作为隐藏虚拟列物化，但访问方式与非虚拟列相同。

-   [连接组（join group）](glossary.zh.md)是一种用户定义对象，用于指定经常用来连接一组表的列集合。在某些查询中，连接组使数据库能够消除解压缩和哈希处理列值的性能开销。

-   对于将小型维度表连接到大型事实表的聚合查询，[内存聚合（In-Memory Aggregation，简称 IM 聚合）](glossary.zh.md)使用 `VECTOR GROUP BY` 操作来提升性能。此优化在扫描事实表期间而非扫描之后聚合数据。

-   在 IM 列存储中，[重新填充（repopulation）](glossary.zh.md)是指当 IMCU 中的数据发生重大修改后自动更新 IMCU。如果 IMCU 包含过时条目但未达到陈旧阈值，则后台进程可能会启动[涓流式重新填充（trickle repopulation）](glossary.zh.md)，即对 IM 列存储进行渐进式重新填充。

**相关主题**

-   [优化内存查询](advanced-optimizations-for-in-memory-queries.zh.md)

### 1.3.1.3 高可用性支持

可用性是指应用程序、服务或功能按需可访问的程度。

Database In-Memory 支持以下可用性特性：

-   [内存快速启动（In-Memory FastStart，简称 IM FastStart）](glossary.zh.md)可在数据库实例重启时缩短向 IM 列存储填充数据的时间。IM FastStart 通过定期以压缩列格式将当前填充在 IM 列存储中的数据副本保存到磁盘上来实现这一点。

-   Oracle 真实应用集群（Oracle Real Application Clusters，简称 Oracle RAC）环境中的每个节点都有自己的 IM 列存储。可以做到在每个节点上填充完全不同的对象，也可以将较大的对象分布到集群中的所有 IM 列存储中。在工程系统（Engineered Systems）中，还可以让相同的对象出现在每个节点的 IM 列存储中。

-   从 Oracle Database 12c 第 2 版（12.2）开始，Active Data Guard（活动数据卫士）环境中的备用数据库（standby database）支持 IM 列存储。

**相关主题**

-   [高可用性与 IM 列存储](high-availability-and-the-im-column-store.zh.md)

## 1.3.2 分析查询的性能改进

压缩列格式可实现更快的扫描、查询、连接和聚合。

### 1.3.2.1 数据扫描的性能改进

列格式为扫描大量数据提供了高吞吐量。

IM 列存储使您能够实时分析数据，从而可以探索各种可能性并进行迭代。具体而言，IM 列存储可以大幅提升以下类型查询的性能：

-   扫描大量行并应用使用 `<`、`>`、`=` 和 `IN` 等运算符的过滤器

-   从包含许多列的表或物化视图中选择少量列，例如访问 100 列中的 5 列的查询

-   使用 SQL 运算符选择 LOB 列

> 视频：

列格式对大多数数值数据类型和短字符串数据类型使用定宽列。此优化支持快速向量处理，使数据库能够更快地响应查询。

IM 列存储的扫描之所以比基于行的数据的扫描更快，原因如下：

-   消除缓冲区缓存开销

    IM 列存储以纯内存列格式存储数据。数据不会持久保存在数据文件中（也不会生成重做），因此数据库避免了将数据从磁盘读取到缓冲区缓存的开销。

-   数据修剪（data pruning）

    数据库只扫描查询所需的列，而不是整行数据。此外，数据库使用存储索引和内部字典，只为特定查询读取所需的 IMCU。例如，如果查询请求商店 ID 小于 8 的某商店的所有销售记录，则数据库可以使用 [IMCU 修剪（IMCU pruning）](glossary.zh.md)来排除不包含此值的 IMCU。

-   压缩（compression）

    传统上，压缩的目的是节省空间。而在 IM 列存储中，压缩的目的是加速扫描。数据库使用允许针对压缩格式应用 `WHERE` 子句谓词的算法自动压缩列数据。根据所应用的压缩类型，Oracle Database 可以在不解压的情况下直接扫描压缩格式的数据。因此，数据库在 IM 列存储中必须扫描的数据量小于数据库缓冲区缓存中相应的数据量。

-   向量处理（vector processing）

    每个 CPU 核心扫描本地的内存列。为了将数据作为数组（集合）处理，扫描使用 SIMD 向量指令。例如，查询可以在单条 CPU 指令中读取一组值，而不是逐值读取。CPU 核心的向量扫描比行扫描快几个数量级。

例如，假设用户执行以下临时查询（ad hoc query）：

```
SELECT cust_id, time_id, channel_id
FROM   sales
WHERE  prod_id BETWEEN 14 and 29
```

使用缓冲区缓存时，数据库通常会扫描索引以查找产品 ID，使用 rowid 将行从磁盘提取到缓冲区缓存中，然后丢弃不需要的列值。在缓冲区缓存中以行格式扫描数据需要大量 CPU 指令，可能导致 CPU 效率欠佳。

使用 IM 列存储时，数据库可以只扫描所请求的 `sales` 列，完全避免访问磁盘。以列格式扫描数据时，只有必要的列会流水线式地送入 CPU，从而提高了效率。每个 CPU 核心都使用 SIMD 向量指令扫描本地的内存列。

**相关主题**

-   [CPU 体系结构：SIMD 向量处理](in-memory-column-store-architecture.zh.md)
-   [双格式：列与行](in-memory-column-store-architecture.zh.md)
-   [配置和填充 IM 列存储](configuring-the-im-column-store.zh.md)

### 1.3.2.2 连接的性能改进

布隆过滤器（Bloom filter）是一种低内存数据结构，用于测试集合成员资格。IM 列存储利用布隆过滤器来提高连接的性能。

布隆过滤器通过将小型维度表上的谓词转换为大型事实表上的过滤器来加速连接。在将多个维度与一个大型事实表进行连接时，此优化非常有用。事实表上的维度键具有许多重复值。扫描性能和重复值优化使连接速度提升了几个数量级。

**相关主题**

-   [关于内存连接](optimizing-queries-with-join-groups.zh.md)

> 另请参阅：
>
> “[关于内存连接](optimizing-queries-with-join-groups.zh.md)”

### 1.3.2.3 聚合的性能改进

分析的一个重要方面是通过聚合数据来确定模式和趋势。当数据存储在 IM 列存储中时，聚合和复杂的 SQL 查询运行得更快。

在 Oracle Database 中，聚合通常涉及 `GROUP BY` 子句。传统上，数据库使用 `SORT` 和 `HASH` 运算符。从 Oracle Database 12c 第 1 版（12.1）开始，数据库提供了 `VECTOR GROUP BY` 转换，以实现高效的内存数组聚合。

在扫描事实表期间，数据库将聚合值累加到内存数组中，并使用高效算法执行聚合。基于主键和外键关系的连接针对星型模式（star schema）和雪花模式（snowflake schema）进行了优化。

> 另请参阅：
>
> -   “[使用 VECTOR GROUP BY 优化内存聚合](optimizing-in-memory-aggregation.zh.md)”

> -   要了解有关 SQL 聚合的更多信息，请参阅 [《Oracle Database 数据仓库指南》](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-E051A04E-0C53-491D-9B16-B71BA00B80C2)

## 1.3.3 混合工作负载的性能改进

虽然 OLTP 应用程序不会因访问 IM 列存储中的数据而受益，但双内存格式可以间接提升 OLTP 性能。

当所有数据都以行格式存储时，要提高分析查询的性能就需要创建访问结构。标准做法是创建分析索引、物化视图和 OLAP 多维数据集。例如，一个表可能需要 3 个索引来提升 OLTP 应用程序的性能（1 个主键索引和 2 个外键索引），并需要额外 10-20 个索引来提升分析查询的性能。虽然这种技术可以提高分析查询的性能，但会拖慢 OLTP 性能。向表中插入一行需要修改该表上的所有索引。随着索引数量的增加，插入速度会下降。

当您将数据填充到 IM 列存储中时，可以删除分析访问结构。此技术可减少存储空间和处理开销，因为所需的索引、物化视图和 OLAP 多维数据集更少。例如，一次插入只需修改 1-3 个索引，而不是 11-23 个索引。

虽然 IM 列存储可以大幅提升业务应用程序中的分析查询、临时分析查询和数据仓库工作负载的性能，但使用索引查找执行短事务的纯 OLTP 数据库受益较少。IM 列存储不会提升以下类型查询的性能：

-   具有复杂谓词的查询

-   选择许多列的查询

-   返回许多行的查询

> 另请参阅：
>
> 要了解有关物理数据仓库设计的更多信息，请参阅 [《Oracle Database 数据仓库指南》](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-442BF782-BE78-4D7A-A2D0-A9F4FA2B7ACD)

## 1.3.4 Exadata 闪存缓存的内存支持

并非所有标记为 `INMEMORY` 的对象都能同时容纳在 DRAM 内存中。如果您使用 Oracle Exadata 存储服务器软件（Oracle Exadata Storage Server Software），则 Exadata 智能闪存缓存（Exadata Smart Flash Cache）可以用作补充内存。

启用 IM 列存储后，Exadata 智能闪存缓存会自动将数据重新格式化为内存列格式。在早期的 Exadata 版本中，只有混合列压缩（Hybrid Column Compressed）数据才有资格以 IM 列格式存储在闪存中。重新格式化适用于压缩表（包括 OLTP 压缩）和未压缩表。

> 注：
>
> 如果启用了 Database In-Memory 基础级别（Base Level），则针对 `CELLMEMORY` 表的 Exadata 扫描和填充将被禁用。

使用此格式时，智能扫描（Smart Scan）支持大多数 Database In-Memory 性能增强功能，包括连接和聚合。此外，将未压缩和 OLTP 压缩的数据块重新格式化为 IM 列格式可以显著减少所需的闪存容量。

Exadata 智能闪存缓存按以下阶段转换数据：

1.  Oracle Exadata 以旧式列格式缓存符合条件的扫描数据，以便立即可用这些数据。此格式是列格式，但与 IM 列存储使用的格式不同。

2.  在后台，Oracle Exadata 以较低优先级将数据重新格式化为纯 IM 列存储格式。后台写入可避免干扰主要工作负载。

如果数据库未运行 OLTP 工作负载，则数据仓库工作负载可以使用 100% 的闪存缓存。但是，如果存在 OLTP 工作负载，则数据仓库工作负载最多只能使用 50% 的闪存缓存。此优化可确保不会为了分析扫描而牺牲 OLTP 工作负载的性能。

默认情况下，Exadata 智能闪存缓存使用 `MEMCOMPRESS FOR CAPACITY LOW` 级别压缩数据。要更改压缩级别或完全禁用列格式，请使用 `ALTER TABLE ... NO CELLMEMORY` 语句。

> 另请参阅：
>
> -   “[为数据库启用 IM 列存储](enabling-the-im-column-store.zh.md)”

> -   “[CPU 体系结构：SIMD 向量处理](in-memory-column-store-architecture.zh.md)”

> -   要了解有关 `CELLMEMORY` 属性的更多信息，请参阅 [《Oracle Exadata 数据库机系统概览》](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=DBMSO-GUID-D3F05A21-F1A8-48D0-AC3C-88AF3D725DCD)

> -   有关不同版本和服务支持哪些特性的详细信息，请参阅 [《Oracle Database 许可信息用户手册》](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=DBLIC-GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87)

## 1.3.5 高可用性支持

IM 列存储已完全集成到 Oracle Database 中。支持所有高可用性特性。

列格式不会改变 Oracle 数据库的磁盘存储格式。因此，缓冲区缓存修改和重做日志记录（redo logging）以相同方式工作。完全支持 RMAN、Oracle Data Guard（数据卫士）和 Oracle ASM 等特性。

在 Oracle 真实应用集群（Oracle Real Application Clusters，简称 Oracle RAC）环境中，默认情况下每个节点都有自己的 IM 列存储。根据您的需求，您可以通过不同方式填充对象：

-   在每个节点上填充不同的表。例如，`sales` 事实表位于一个节点上，而 `products` 维度表位于另一个节点上。

-   将单个表分布到不同的节点。例如，同一个哈希分区表的不同分区位于不同节点上，或者单个非分区表的不同 rowid 范围位于不同节点上。

-   某些对象出现在每个节点的 IM 列存储中。例如，您可以在每个节点中填充 `products` 维度表，但将 `sales` 事实表的分区分布到不同节点上。

> 另请参阅：
>
> “[高可用性与 IM 列存储](high-availability-and-the-im-column-store.zh.md)”

## 1.3.6 易于采用

Database In-Memory 实施简单，无需更改应用程序。

采用 Database In-Memory 的关键方面包括：

-   易于部署
    
    无需用户管理的数据迁移。数据库在磁盘上以行格式存储数据，并在填充 IM 列存储时自动将行数据转换为列格式。
    
-   与现有应用程序的兼容性
    
    无需更改应用程序。优化器（optimizer）会自动利用列格式。如果您的应用程序连接到数据库并发出 SQL，则可以受益于 Database In-Memory 功能。
    
-   完全的 SQL 兼容性
    
    Database In-Memory 对 SQL 没有任何限制。分析查询无论使用 Oracle 分析函数还是自定义 PL/SQL 代码，都可以从中受益。
    
-   易于使用
    
    无需复杂的设置。`INMEMORY_SIZE` 初始化参数指定为 IM 列存储保留的内存量。DDL 语句中的 `INMEMORY` 子句指定要填充到 IM 列存储中的对象或列。通过配置 IM 列存储，您可以立即提高现有分析工作负载和临时查询（ad hoc queries）的性能。
    

> 另请参阅：
> 
> -   "[启用和调整 IM 列存储的大小](enabling-the-im-column-store.zh.md)"，了解如何启用 IM 列存储
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN10348)，了解 `INMEMORY_SIZE` 和 `INMEMORY_FORCE` 初始化参数

# 1.4 Database In-Memory 的要求

所有 Database In-Memory 功能都需要 Oracle Database In-Memory 选件。对于 16 GB 或更小的 IM 列存储，可以使用 Database In-Memory 基础级别（Base Level）。

要求包括：

-   要使用 Database In-Memory 基础级别（Base Level），必须在 CDB 级别的初始化参数文件中将 `INMEMORY_FORCE` 初始化参数设置为 `BASE_LEVEL`。您不能动态设置此参数，也不能在 PDB 级别设置它。`BASE_LEVEL` 设置具有以下影响：
    
    -   所有 `INMEMORY` 对象和列都会自动、透明地使用 `QUERY LOW` 压缩级别。
        
    -   自动内存（Automatic In-Memory）将被禁用。
        
-   对于基础级别（Base Level），IM 列存储的大小不得超过 16 GB。
    
-   IM 列存储至少需要 100 MB 的内存。存储大小计入 `MEMORY_TARGET`。
    
-   对于 Oracle RAC 数据库，还适用以下附加要求：
    
    -   `DUPLICATE` 和 `DUPLICATE ALL` 选项需要 Oracle 工程系统（Oracle Engineered Systems）。
        
    -   如果将 `INMEMORY_FORCE` 初始化参数设置为 `BASE_LEVEL`，则每个数据库实例的大小将限制为 16 GB。
        

IM 列存储不需要特殊的硬件。

> 另请参阅：
> 
> -   "[估算 IM 列存储所需的大小](enabling-the-im-column-store.zh.md)"
>     
> -   "[在 Oracle RAC 中部署 IM 列存储](deploying-in-memory-in-oracle-rac.zh.md)"
>     
> -   [Oracle Database Licensing Information User Manual](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87)，获取 Database In-Memory 的所有许可相关信息

# 1.5 Database In-Memory 的主要任务

要使查询受益于 IM 列存储，唯一必需的任务是调整 IM 列存储的大小并指定要填充的对象。查询优化和可用性功能需要附加配置。

配置 IM 列存储的主要任务

下表列出了主要配置任务。

表 1-1 配置任务

| 任务                                                                                                                                                | 说明                                                                                                                                                                                                                                                                                                                                                                                               | 了解更多                                                                    |
| --------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| 通过指定其大小来启用 IM 列存储。                                                                                                  | 将 `INMEMORY_SIZE` 设置为至少 100 MB。仅对于 In-Memory Free Tier（免费层级），非 CDB 或 CDB 的大小必须小于或等于 16 GB。在 Oracle RAC 数据库中，每个实例的大小必须小于或等于 16 GB。`COMPATIBLE` 初始化参数必须设置为 `12.1.0` 或更高版本。                                                                           | "[为数据库启用 IM 列存储](enabling-the-im-column-store.zh.md)" |
| 对于 Database In-Memory 基础级别（Base Level），请执行附加配置。                                                                            | 仅对于 Database In-Memory 基础级别（Base Level），必须在 CDB 级别将 `INMEMORY_FORCE` 初始化参数设置为 `BASE_LEVEL`，并且 `INMEMORY_SIZE` 必须小于或等于 16 GB。                                                                                                                                                                                                    |                                                                                  |
| 仅对于 In-Memory Free Tier（免费层级），请执行附加配置。                                                                                 | `INMEMORY_FORCE` 初始化参数必须设置为 `FREE`。                                                                                                                                                                                                                                                                                                                                | "[为数据库启用 IM 列存储](enabling-the-im-column-store.zh.md)" |
| 指定要填充到 IM 列存储中的表（内部或外部）、列（非虚拟或虚拟）、表空间或物化视图。 | `INMEMORY` 子句可为 IM 列存储启用对象，但不会立即填充该对象。                                                                                                                                                                                                                                                                                              | "[启用对象进行内存填充](populating-objects-in-memory.zh.md)"   |
| 可选地，创建自动数据优化（Automatic Data Optimization，ADO）策略，以在 IM 列存储中的对象上设置 `INMEMORY` 属性。                       | 例如，某个策略可以在 `sales` 表 10 天未被访问后将其从 IM 列存储中逐出。内存 ADO 功能要求将 `HEAT_MAP=ON` 设置为 `ON`，并将 `INMEMORY_SIZE` 设置为非零值。                                                                                                                                                                              | "[为 IM 列存储启用 ADO](configuring-memory-management.zh.md)"       |
| 可选地，配置自动内存（Automatic In-Memory）以逐出冷段，确保工作数据集始终被填充                                                            | 例如，由于 IM 列存储几乎达到最大容量，某个填充作业只加载了表分区的一半，这会触发自动内存逐出一个冷段。针对新分区的下一个填充作业将完整填充该分区。内存 ADO 功能要求将 `AUTOMATIC_INMEMORY_LEVEL` 设置为 `LOW` 或 `MEDIUM`，并将 `INMEMORY_SIZE` 设置为非零值。 | "[配置自动内存](configuring-memory-management.zh.md)"            |

优化内存查询的主要任务

内存查询优化并非 IM 列存储正常运行所必需。以下优化任务是可选的。

表 1-2 查询优化任务

| 任务                                                                                                                                                                               | 说明                                                                                                                                                                                                                                                                                                                           | 了解更多                                                         |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| 使用 `DBMS_INMEMORY_ADMIN` 包管理 IM 列存储中 IM 表达式的自动检测。                                                                    | 例如，调用 `IME_CAPTURE_EXPRESSIONS` 过程来定义数据库识别“热”表达式的时段，然后逐步填充这些表达式。`INMEMORY_EXPRESSIONS_USAGE` 初始化参数控制数据库可以填充的 IM 表达式类型：静态、动态或两者兼有。 | "[INMEMORY\_EXPRESSIONS\_USAGE](optimizing-in-memory-expressions.zh.md)" |
| 使用 `CREATE INMEMORY JOIN GROUP` 语句定义连接组（join group）。                                                                                                               | 候选对象是经常在连接谓词中成对出现的列，例如，连接事实表和维度表的列。                                                                                                                                                                                                | "[创建连接组](optimizing-queries-with-join-groups.zh.md)"      |
| 如有必要，可在查询块中指定 `VECTOR_TRANSFORM` 提示（hint）以启用内存聚合，或指定 `NO_VECTOR_TRANSFORM` 以禁用它。                                       | 内存聚合是一项自动启用的功能，无法通过初始化参数或 DDL 进行控制。                                                                                                                                                                                                      | "[IM 聚合的控制](optimizing-in-memory-aggregation.zh.md)"  |
| 通过设置初始化参数 `INMEMORY_TRICKLE_REPOPULATE_SERVERS_PERCENT`，限制在两分钟间隔内通过涓流重新填充（trickle repopulation）更新的 IMCU 数量。 | 可以通过将此初始化参数设置为 `0` 来禁用涓流重新填充。                                                                                                                                                                                                                                           | "[基于阈值和涓流的重新填充](repopulation-and-dml.zh.md)" |

管理可用性的主要任务

主要任务如下表所示。

表 1-3 可用性任务

| 任务                                                                                                                                                              | 说明                                                                                                                                                                                                                                                                                   | 了解更多                                                                                   |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| 使用 `DBMS_INMEMORY_ADMIN.ENABLE_FASTSTART` 过程指定 In-Memory 快速启动（IM FastStart）表空间。                                              | 当数据库重新启动时，IM FastStart 可优化 IM 列存储中数据库对象的填充。IM FastStart 将信息存储在磁盘上，以便更快地填充 IM 列存储。                                                                                  | "[为 IM 列存储启用 IM FastStart](managing-im-faststart-for-im-column-store.zh.md)" |
| 对于对象或表空间，在 DDL 语句中指定带有 `DISTRIBUTE` 或 `DUPLICATE` 关键字的 `INMEMORY`，以控制 Oracle RAC 中数据的分布。 | 默认情况下，每个 In-Memory 对象分布在各个 Oracle RAC 实例之间，实际上为 IM 列存储采用了无共享（share-nothing）架构。                                                                                                                            | "[在 Oracle RAC 中部署 IM 列存储](deploying-in-memory-in-oracle-rac.zh.md)"              |
| 在 Oracle Data Guard 环境中，可以在主数据库或备用数据库上使用相同的 Database In-Memory 初始化参数和语句。           | 例如，可以通过设置 `INMEMORY_SIZE` 在主数据库和备用数据库上都启用 IM 列存储。可选地，在 DDL 中使用 `INMEMORY DISTRIBUTE FOR SERVICE` 子句，在主数据库和备用数据库的 IM 列存储中填充不同的数据集。 | "[关于手动启用对象进行内存填充](populating-objects-in-memory.zh.md)"   |

# 1.6 IM 列存储的工具

管理 IM 列存储或其他 Database In-Memory 功能不需要特殊的工具或实用程序。SQL\*Plus、SQL Developer 和 Oracle Enterprise Manager（Enterprise Manager）等管理工具均受完全支持。

本节介绍具有特定 Database In-Memory 功能支持的工具。

## 1.6.1 In-Memory 资格测试

In-Memory 资格测试（In-Memory Eligibility Test）可帮助您确定数据库工作负载是否会从 Database In-Memory 功能的使用中受益。

许多工作负载都会从 Database In-Memory 中受益，但有些可能不会。In-Memory 资格测试可确定给定的工作负载是否适合使用 Database In-Memory，并评估其使用此功能的资格。资格通过工作负载中分析活动的百分比来衡量。如果您计划实施 Database In-Memory，则可以使用此工具快速识别并筛选出不合格的数据库——即分析活动较低、使用 Database In-Memory 不会带来实质性收益的数据库。然后，您可以将 Database In-Memory 部署集中在工作负载包含更密集分析活动、因而能够大幅受益的数据库上。工作负载中分析活动的百分比越高，您从 Database In-Memory 中获得的收益就越大。

In-Memory 资格测试是 PL/SQL 包 `DBMS_INMEMORY_ADVISE` 中的 `IS_INMEMORY_ELIGIBLE` 过程。此包内置于 Oracle Database 中，您无需下载和安装。

运行 In-Memory 资格测试是您在对任何考虑启用 Database In-Memory 的数据库运行 In-Memory 顾问之前应执行的预备步骤。这可以节省时间，因为 In-Memory 资格测试会进行快速分析，在您运行 In-Memory 顾问（耗时更长）之前预先告知您 Database In-Memory 是否适合给定的工作负载。对于 In-Memory 资格测试告知您分析活动水平不足以使用 Database In-Memory 的工作负载，您应跳过 In-Memory 顾问的运行。

如果您正在考虑是否在数据库上启用 Database In-Memory，请执行以下操作：

1.  对候选数据库工作负载运行 In-Memory 资格测试，以确定哪些工作负载可以有效使用 Database In-Memory，哪些不能。
2.  对任何工作负载运行 In-Memory 顾问，但 In-Memory 资格测试确定不合格的工作负载除外。

> 另请参阅：
> 
> -   《Database PL/SQL Packages and Types Reference》（数据库 PL/SQL 包和类型参考）介绍了 [DBMS\_INMEMORY\_ADVISE](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ARPLS-GUID-66FCEDB1-9C49-49AB-AC95-87851E6607FC) 包，包括用于测试 Database In-Memory 资格的 `IS_INMEMORY_ELIGIBLE` 过程。
> -   《Database Performance Tuning Guide》（数据库性能调优指南）中的 [导出 AWR 数据](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=TGDBA-GUID-CC6A87BD-BFEA-4A1B-9FD1-3445DC11BE72) 说明了如何导出 AWR 快照数据。
> -   [In-Memory 顾问](intro-to-in-memory-column-store.zh.md) 说明了如何下载和使用 In-Memory 顾问。

## 1.6.2 In-Memory 顾问

**In-Memory 顾问（In-Memory Advisor）** 是一个可下载的 PL/SQL 包，用于分析数据库中分析处理的工作负载。

In-Memory 顾问根据 SQL 计划基数（cardinality）、活动会话历史（Active Session History，ASH）、并行查询使用情况和其他统计信息，将分析处理与其他数据库活动区分开来。In-Memory 顾问基于统计信息和启发式压缩因子来估算 IM 列存储中对象的大小。

该顾问基于以下内容估算分析处理性能的提升因子：

-   消除等待事件，例如用户 I/O 等待、集群传输等待和缓冲区缓存闩锁（latch）等待
    
-   与特定压缩类型相关的查询处理优势
    
-   针对特定压缩类型的解压缩成本启发式
    
-   SQL 计划基数、结果集中的列数等
    

输出是一份报告，其中建议了 IM 列存储的大小以及可从内存填充中受益的对象列表。该顾问还会生成一个 SQL\*Plus 脚本，该脚本使用 `INMEMORY` 子句修改所建议的对象。

In-Memory 顾问不包含在已存储的 PL/SQL 包中。您必须从 Oracle 支持（Oracle Support）下载该包。

> 另请参阅：
> 
> 有关 In-Memory 顾问的更多信息，请参阅 [My Oracle Support 说明 1965343.1](https://support.oracle.com/CSP/main/article?cmd=show&type=NOT&id=1965343.1)

## 1.6.3 IM 列存储的 Cloud Control 页面

Enterprise Manager Cloud Control（Cloud Control）提供了 In-Memory Column Store Central Home（IM 列存储中央主页）页面。此页面为 IM 列存储提供了仪表板界面。

使用此页面监视表、索引、分区和表空间等数据库对象的内存支持。您可以查看对象的 In-Memory 功能并监视其 In-Memory 使用情况统计信息。除非另有说明，本手册介绍的是 Database In-Memory 功能的命令行界面。

**相关主题**

-   [在 Cloud Control 中使用 IM 列存储](using-im-column-store-in-enterprise-manager.zh.md)

> 另请参阅：
> 
> “[在 Cloud Control 中使用 IM 列存储](using-im-column-store-in-enterprise-manager.zh.md)”说明了如何使用 Cloud Control 管理 IM 列存储。

## 1.6.4 Oracle 压缩顾问

Oracle 压缩顾问（Oracle Compression Advisor）估算您可以使用 `MEMCOMPRESS` 子句实现的压缩率。该顾问使用 `DBMS_COMPRESSION` 接口。

> 另请参阅：
> 
> -   "[Oracle 压缩顾问](populating-objects-in-memory.zh.md)"
>     
> -   有关 `DBMS_COMPRESSION` 的更多信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-9F37CAD6-C72C-407C-AFEE-CB5FD1129627)

## 1.6.5 Oracle 数据泵与 IM 列存储

您可以使用 `impdp` 命令的 `TRANSFORM=INMEMORY:y` 选项导入已为 IM 列存储启用的数据库对象。

使用此选项时，Oracle 数据泵（Data Pump）会为所有具有 IM 列存储子句的对象保留该子句。指定 `TRANSFORM=INMEMORY:n` 选项时，数据泵会从所有具有 IM 列存储子句的对象中删除该子句。

您还可以使用 `TRANSFORM=INMEMORY_CLAUSE:``string` 选项，在导入期间覆盖转储文件中数据库对象的 IM 列存储子句。例如，您可以使用此选项更改导入的数据库对象的 IM 列存储压缩。

> 视频：

> 另请参阅：
> 
> 有关 `TRANSFORM impdb` 参数的更多信息，请参阅 [Oracle Database Utilities](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SUTIL3244)
