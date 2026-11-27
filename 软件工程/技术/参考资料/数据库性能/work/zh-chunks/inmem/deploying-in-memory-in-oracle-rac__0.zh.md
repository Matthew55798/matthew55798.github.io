本章介绍如何在 Oracle 真实应用集群（Real Application Clusters，Oracle RAC）环境中启用 IM 列存储（IM column store），并配置要填充（populate）的对象。

本节包含以下主题：

# 12.1 数据库内存（Database In-Memory）与 Oracle RAC 概述

每个 Oracle RAC 节点都有自己的内存列存储（In-Memory Column Store，缩写为 IM 列存储）。默认情况下，已填充的对象分布在集群中的所有 IM 列存储中。

Oracle 建议您在每个 Oracle RAC 节点上将 IM 列存储的大小设置为相同值。如果某个 Oracle RAC 节点不需要 IM 列存储，则将该节点上的 `INMEMORY_SIZE` 参数设置为 `0`。

您可以在每个节点上填充完全不同的对象，也可以让较大的对象分布在集群中的所有 IM 列存储中。在 Oracle 工程系统（Engineered System）上，还可以让相同的对象出现在每个节点的 IM 列存储中。集群中对象在各 IM 列存储之间的分布由 `INMEMORY` 属性的两个子句控制：`DISTRIBUTE` 和 `DUPLICATE`。

在 Oracle RAC 环境中，仅指定了 `INMEMORY` 属性的对象会自动分布在集群中的各 IM 列存储中。您可以使用 `DISTRIBUTE` 子句指定对象在集群中的分布方式。默认情况下，所使用的分区类型（如果有）决定对象的分布方式。如果对象未分区，则按 rowid 范围进行分布。或者，您可以指定 `DISTRIBUTE` 子句来覆盖默认行为。

在 Oracle 工程系统上，您可以跨集群中的各 IM 列存储复制（duplicate）或镜像（mirror）已填充的对象。这种技术提供了最高级别的冗余。`DUPLICATE` 子句控制对象的复制方式。如果仅指定 `DUPLICATE`，则数据的一份镜像副本会分布在集群中的各 IM 列存储中。要在每个 IM 列存储中复制整个对象，请指定 `DUPLICATE ALL`。

> 注意：
> 
> 当您在非工程系统上部署 Oracle RAC 时，`DUPLICATE` 子句将被视为 `NO DUPLICATE`。

## 12.1.1 多个 IM 列存储

在 Oracle RAC 中，每个数据库实例都有自己的 IM 列存储。

从概念上讲，Oracle RAC 环境中的 IM 列存储采用无共享（shared-nothing）架构。在每个数据库实例上，您可以分别调整和管理 IM 列存储的大小。数据库实例不使用缓存融合（Cache Fusion）来回传输内存压缩单元（IMCU）。

图 12-1 Oracle RAC 数据库中的 IM 列存储

此图显示了一个双节点 Oracle RAC 集群。每个实例都有各自独立配置的 IM 列存储。

![alt=图 12-1 的说明如下](.img/inmem_inmem_3v_030.png)  
[“图 12-1 Oracle RAC 数据库中的 IM 列存储”的说明](img_text/inmem_3v_030.zh.md)

Oracle 建议您将每个 Oracle RAC 节点上的 IM 列存储大小设置为相同的值。例如，您可以为每个 IM 列存储分配 100 GB 内存。对于任何不需要 IM 列存储的节点，请将该节点上的 `INMEMORY_SIZE` 初始化参数设置为 0。

图 12-2 具有两个 IM 列存储的三节点 Oracle RAC 数据库

在此示例中，实例 1 和实例 2 都有 IM 列存储。实例 3 不需要 IM 列存储，因此该节点上的 `INMEMORY_SIZE` 初始化参数被设置为 0。

![alt=图 12-2 的说明如下](.img/inmem_inmem_3v_026.png)  
[“图 12-2 具有两个 IM 列存储的三节点 Oracle RAC 数据库”的说明](img_text/inmem_3v_026.zh.md)

> 另请参阅：
> 
> -   "[为数据库启用 IM 列存储](enabling-the-im-column-store.zh.md)"
>     
> -   有关 `INMEMORY_SIZE` 初始化参数的更多信息，请参阅 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN-GUID-B5BEB6BF-5308-485F-920D-CBB584DDDE8F)
>     
> -   有关 Oracle RAC 的介绍，请参阅 [Oracle Real Application Clusters Administration and Deployment Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=RACAD-GUID-5A1B02A2-A327-42DD-A1AD-20610B2A9D92)

## 12.1.2 Oracle RAC 中列数据的分布与复制

指定 `INMEMORY` 后，`DISTRIBUTE` 和 `DUPLICATE` 关键字控制对象的分布。

Oracle RAC 提供多种分布选项。您可以在每个节点上填充不同的对象，也可以让较大的对象分布在 Oracle RAC 集群中的所有 IM 列存储中。您还可以让相同的对象填充在每个节点的 IM 列存储中（仅限 Oracle 工程系统）。

> 注意：
> 
> 如果某个表当前已填充在 IM 列存储中，并且您更改了该表除 `PRIORITY` 之外的任何 `INMEMORY` 属性，则数据库会将该表从 IM 列存储中逐出（evict）。重新填充（repopulation）行为取决于 `PRIORITY` 设置。

本节包含以下主题：

### 12.1.2.1 Oracle RAC 中列数据的分布

`INMEMORY` 的 `DISTRIBUTE` 子句控制 IM 列存储中的表数据如何分布在各个 Oracle RAC 实例上。

当设置默认选项 `AUTO` 时，Oracle RAC 实例会自动分布数据。在填充段（segment）期间，空间管理从属进程（Space Management Slave Processes，Wnnn）会尝试在每个实例上放置等量的数据。分布取决于访问模式和对象大小。或者，您可以手动指定数据库应如何在实例之间分布分区、子分区或 rowid 范围。

均衡的数据分布对性能很重要。目标是让并行查询进程处理相同大小的数据集，以便它们都能在最短时间内完成。如果数据分布不均匀（skewed），则运行时间较长的进程会延迟查询的完成。

如果某个 Oracle RAC 实例发生故障，则该实例上的 IMCU 将不可用。因此，需要访问存储在不可用 IMCU 中的数据的查询必须从其他地方读取这些数据：数据库缓冲区缓存（buffer cache）、闪存存储（flash storage）、磁盘或其他 IM 列存储中的镜像 IMCU。

`DBA_TABLES.INMEMORY_DISTRIBUTE` 列指示 IMCU 的分布方式。当设置 `AUTO` 选项时，该列的值为 `AUTO-DISTRIBUTE`。

示例 12-1 默认分布

此示例显示数据库分布仅包含分区的 `sales` 表：`sales_2013_pt` 和 `sales_2014_pt`。数据库自动将 `sales_2013_pt` 分区放在实例 1 中，将 `sales_2014_pt` 分区放在实例 2 中。

图 12-3 Oracle RAC 中的自动内存分布

![alt=图 12-3 的说明如下](.img/inmem_cncpt_vm_387.png)  
[“图 12-3 Oracle RAC 中的自动内存分布”的说明](img_text/cncpt_vm_387.zh.md)

本节包含以下主题：

> 另请参阅：
> 
> -   "[空间管理工作进程（Wnnn）](in-memory-column-store-architecture.zh.md)"
>     
> -   要了解如何在 Oracle RAC 上管理 IM 列存储，请参阅 [Oracle Real Application Clusters Administration and Deployment Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=RACAD-GUID-5A1B02A2-A327-42DD-A1AD-20610B2A9D92)
>     
> -   要了解有关 `DISTRIBUTE` 子句的更多信息，请参阅 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF56768)
>     
> -   要了解 Wnnn 后台进程，请参阅 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN104)

#### 12.1.2.1.1 按分区分布

您可以使用 `DISTRIBUTE BY PARTITION` 子句将分区中的数据分布到不同的 Oracle RAC 实例。

这种技术非常适合哈希（hash）分区。例如，要均衡分布 `orders` 表中的分区，您可以按 `order_id` 列进行哈希分区。如下图所示，Oracle Database 通过对 `order_id` 列进行哈希运算，将分区分布到四个实例中。

图 12-4 按哈希分布分区

![alt=图 12-4 的说明如下](.img/inmem_inmem_3v_028.png)  
[“图 12-4 按哈希分布分区”的说明](img_text/inmem_3v_028.zh.md)

当各分区被均匀访问时，这种技术也适用于其他分区方案。`DISTRIBUTE BY PARTITION` 子句还支持分区连接（partition-wise join）。

> 注意：
> 
> 如果您的分区策略导致严重的数据不均匀分布，即某个分区远大于其他分区，则 Oracle 建议您手动指定 `DISTRIBUTE BY ROWID RANGE` 来覆盖默认分布（`BY PARTITION`）。

> 另请参阅：
> 
> -   要了解有关 `DISTRIBUTE BY PARTITION` 子句的更多信息，请参阅 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF56768)
>     
> -   有关分区表的介绍，请参阅 [Oracle Database VLDB and Partitioning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=VLDBG-GUID-D01AB935-0567-42C5-B21E-FB36BA9C7BAD)

#### 12.1.2.1.2 按子分区分布

在采用复合分区（composite partitioning）方案的表上，您可以使用 `DISTRIBUTE BY SUBPARTITION` 子句将子分区中的数据分布到不同的实例。

这种技术非常适合哈希子分区。例如，要均衡分布 `orders` 表中的分区，您可以按 `order_date` 列进行范围（range）分区，并按 `order_id` 列进行哈希分区。

图 12-5 按范围分布分区并按哈希分布子分区

![alt=图 12-5 的说明如下](.img/inmem_inmem_3v_027.png)  
[“图 12-5 按范围分布分区并按哈希分布子分区”的说明](img_text/inmem_3v_027.zh.md)

当各子分区被均匀访问时，这种技术也适用于其他分区方案。`DISTRIBUTE BY PARTITION ... SUBPARTITION` 子句还支持分区连接（partition-wise join）。

> 另请参阅：
> 
> -   要了解有关复合分区的更多信息，请参阅 [Oracle Database VLDB and Partitioning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-BE424ACC-F746-4CA8-973C-F578CF98FF10)
>     
> -   要了解有关 `DISTRIBUTE BY PARTITION ... SUBPARTITION` 子句的更多信息，请参阅 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF56768)

#### 12.1.2.1.3 按 Rowid 范围分布

您可以使用 `DISTRIBUTE BY ROWID RANGE` 子句将特定 rowid 范围内的数据分布到不同的 Oracle RAC 实例。

这种技术通过对第一个 rowid 进行均匀哈希来分布 IMCU。例如，Oracle Database 可能会将 `orders` 表中的第 1-105 行分布到一个数据库实例，将第 106-121 行分布到另一个实例，依此类推。

图 12-6 按 Rowid 范围分布

![alt=图 12-6 的说明如下](.img/inmem_inmem_3v_029.png)  
[“图 12-6 按 Rowid 范围分布”的说明](img_text/inmem_3v_029.zh.md)

rowid 分布技术对非分区表最为有用。但是，如果您的分区策略导致严重的数据不均匀分布，例如某个分区远大于其他分区，则 Oracle 建议手动指定 `DISTRIBUTE BY ROWID RANGE` 来覆盖默认分布（`BY PARTITION`）。

> 另请参阅：
> 
> 要了解有关 `DISTRIBUTE BY ROWID RANGE` 子句的更多信息，请参阅 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF56768)

### 12.1.2.2 Oracle RAC 中列数据的复制

`DUPLICATE` 子句控制 Oracle RAC 数据库如何在各个 Oracle RAC 实例之间复制列数据。

> 注意：
> 
> `DUPLICATE` 子句仅在 Oracle 工程系统上运行的 Oracle RAC 中可用。当 Oracle RAC 不在 Oracle 工程系统上运行时，`DUPLICATE` 子句在功能上等同于 `NO DUPLICATE`。

为了提供 IM 列存储容错能力，您可以选择镜像 IMCU。通过 [IMCU 镜像](glossary.zh.md)，同一个 IMCU 会驻留在多个 IM 列存储中。这种技术与存储镜像类似。

图 12-7 Oracle RAC 中 IMCU 的复制

![alt=图 12-7 的说明如下](.img/inmem_inmem_3v_025.png)  
[“图 12-7 Oracle RAC 中 IMCU 的复制”的说明](img_text/inmem_3v_025.zh.md)

使用 `DUPLICATE` 子句在表空间或对象（表、分区或子分区）级别镜像数据可带来以下好处：

-   提供容错能力，因为如果某个节点发生故障，则可以从其他节点访问镜像的列数据
    
-   提高性能，因为查询可以在本地访问数据，从而避免访问缓冲区缓存或磁盘
    
    例如，在星型（star）查询中，事实表（fact table）可能是分区的，而维表（dimension table）使用 `DUPLICATE ALL`。在这种情况下，所有连接都在本地节点上完全进行。
    
-   增强可管理性，因为您可以复制对象的子集
    
    例如，您可以复制今年的分区，而同一表中的其他分区不复制。
    

IMCU 镜像的一个缺点是，当一个对象被复制 n 次时，其内存需求会增加 n 倍。例如，一个 500 MB 的表在 4 个实例中被复制，将总共占用 2000 MB 内存。

本节包含以下主题：

> 另请参阅：
> 
> 要了解有关 `DUPLICATE` 子句的更多信息，请参阅 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF56953)

#### 12.1.2.2.1 Oracle RAC 中的 DUPLICATE 子句

`DUPLICATE` 子句指定数据库在另一个数据库实例中维护每个 IMCU 的副本。因此，同一段会在恰好两个 Oracle RAC 实例中被填充。

对于每个对象，一个 IMCU 是主副本（primary）。辅助 IMCU 驻留在不同的数据库实例上。数据库可以使用任一副本满足查询。如果持有 IMCU 主副本的数据库实例发生故障，则数据库可以使用存活的 IMCU 满足查询。

例如，您可以对 `sales_q1_2014` 分区指定 `DUPLICATE`。实例 1 和实例 2 中的 IM 列存储都拥有该数据的相同副本。如果实例 1 终止，则实例 2 上的 IM 列存储可以满足对 `sales_q1_2014` 的请求。

> 另请参阅：
> 
> -   "[内存压缩单元（IMCU）](in-memory-column-store-architecture.zh.md)"
>     
> -   要了解有关 `DUPLICATE` 子句的更多信息，请参阅 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF56953)

#### 12.1.2.2.2 Oracle RAC 中的 DUPLICATE ALL 子句

`DUPLICATE ALL` 子句指定每个内存（In-Memory）对象在每个数据库实例上都进行镜像。

此设置提供最高级别的冗余，并提供线性可扩展性，因为查询可以在单个节点内完全执行。例如，`sales` 表的每个 IMCU 都填充在实例 1、实例 2 和实例 3 的 IM 列存储中。因此，任何数据库实例都可以检索对 `sales` 的查询所请求的数据。

`DUPLICATE ALL` 子句的一个结果是 `DISTRIBUTE` 子句不再适用，因为该对象的所有 IMCU 都已分布。您是在对象级别指定复制，这意味着并非 IM 列存储中的所有对象都需要 `DUPLICATE ALL` 子句。

`DUPLICATE ALL` 技术的主要优点如下：

-   高可用性
    
    当您对所有内存对象使用 `DUPLICATE ALL` 子句时，具有 n 个实例的 Oracle RAC 数据库可以承受 n\-1 个 Oracle RAC 实例的故障。如果您需要将一个数据库实例下线进行维护，则关键数据至少在某个 IM 列存储中仍然可用。所有数据都不可访问的唯一情况是集群中的所有数据库实例全部发生故障。
    
-   星型查询的性能
    
    如果查询将较小的维表连接到大型分区事实表，则您可以使用 `DUPLICATE ALL` 在每个 Oracle RAC 实例中镜像维表。事实表按分区或子分区分布。在这种策略下，每个数据库实例中的 IM 列存储都拥有星型连接（star join）所需的数据。这种技术与分区连接类似，因为整个维表都填充在每个 IM 列存储中。
    

> 另请参阅：
> 
> 要了解有关 `DUPLICATE ALL` 子句的更多信息，请参阅 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF56953)

#### 12.1.2.2.3 Oracle RAC 中的 NO DUPLICATE 子句

默认的 `NO DUPLICATE` 子句指定数据库仅维护对象的一个副本。

例如，三节点 Oracle RAC 数据库可能会将 sales 表的 2012 分区存储在实例 1 中，将 2013 分区存储在实例 2 中，将 2014 分区存储在实例 3 中。每个表分区恰好驻留在一个数据库实例中。

如果 Oracle RAC 节点未复制列数据，则故障节点上的列数据在集群的 IM 列存储中不可用。针对缺失数据发出的查询不会失败。相反，查询会从数据库缓冲区缓存或永久存储（permanent storage）中访问数据，这可能会对性能产生负面影响。如果该节点保持宕机一段时间，并且存活的 IM 列存储中有可用空间，则 Oracle RAC 会在集群中其余节点上填充缺失的对象或对象片段。

> 另请参阅：
> 
> 要了解有关 `NO DUPLICATE` 子句的更多信息，请参阅 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF56953)

## 12.1.3 Oracle RAC 中的并行性

数据库实例必须访问其所在 IM 列存储中的 IMCU。Oracle RAC 中 IM 列存储的填充和访问必须并行进行，以便任何实例都可以访问所有 IM 列存储。

### 12.1.3.1 Oracle RAC 中的串行查询与并行查询

Oracle RAC 中的数据库内存（Database In-Memory）采用无共享（shared-nothing）架构。除非每个活动实例上至少运行一个并行服务器（parallel server）进程，否则无法保证查询能够从 IM 列存储中访问所有必要的数据。

串行查询

在 Oracle RAC 数据库的某个节点上运行的串行查询无法访问其他 IM 列存储中的 IMCU。例如，在实例 1 上运行的串行查询请求对 `sales` 进行全扫描（full scan）。`sales` 的一些分区填充在实例 1 的 IM 列存储中，而其他分区填充在实例 2 的 IM 列存储中。该查询只能访问实例 1 上 IM 列存储中的 IMCU：其余数据必须来自磁盘上的存储。

并行查询

当启用并行执行，但 `PARALLEL_DEGREE_POLICY` 初始化参数未设置为 `AUTO` 时，情况与串行查询类似。查询协调器（query coordinator）在查询执行的数据库实例上运行。PQ 进程（并行查询进程）将数据发送给协调器。在这种情况下，数据库会启动多个 PQ 进程。但是，除非 DOP（并行度）大于或等于包含查询中引用的对象所填充 IMCU 的 IM 列存储数量，否则并非所有数据都可以从 IM 列存储访问。当未启用自动 DOP（Auto DOP）时，请确保 DOP 至少等于查询中已填充对象所驻留 IMCU 的 IM 列存储数量。

内存动态扫描

串行查询和并行查询都可以执行内存动态扫描（In-Memory Dynamic Scan，即 [IM 动态扫描](glossary.zh.md)），并使用[轻量级线程（lightweight thread）](glossary.zh.md)基础架构。并行执行基础架构与新的线程基础架构共存，后者由 Oracle Database Resource Manager（资源管理器，Resource Manager）动态管理。当 `INMEMORY_SIZE` 大于 `0` 时，Resource Manager 默认启用。

[表扫描进程（table scan process）](glossary.zh.md)可以是串行查询中的前台进程（foreground process），也可以是并行查询中的并行服务器进程。当并行查询执行 IM 动态扫描时，每个表扫描进程都可以拥有一个线程池。

> 另请参阅：
> 
> -   "[内存动态扫描](in-memory-column-store-architecture.zh.md)"
>     
> -   要了解有关 Resource Manager 的更多信息，请参阅 [Oracle Database Administrator's Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ADMIN-GUID-E8FABE8D-A781-49BB-B623-98F096DED239)
>     
> -   要了解有关 Oracle RAC 中并行查询的更多信息，请参阅 [Oracle Database VLDB and Partitioning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-0266F26D-7342-49CB-9613-228687108924)
>     
> -   要了解有关 `PARALLEL_DEGREE_POLICY` 初始化参数的更多信息，请参阅 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-BF09265F-8545-40D4-BD29-E58D5F02B0E5)

### 12.1.3.2 Oracle RAC 中的自动 DOP

借助自动并行度（Automatic Degree of Parallelism，Auto DOP），优化器会执行基于成本的（cost-based）计算，以确定 SQL 语句的并行度。

通过将 `PARALLEL_DEGREE_POLICY` 初始化参数设置为 `AUTO` 来启用自动 DOP。当优化器解析 SQL 语句时，它会估算执行时间。它会将该估算值与 `PARALLEL_MIN_TIME_THRESHOLD` 初始化参数的设置进行比较，该参数在启用 IM 列存储时会自动设置。然后，优化器会做出以下基于成本的决策：

-   如果估算时间小于 `PARALLEL_MIN_TIME_THRESHOLD`，则该语句串行执行。
    
-   如果估算时间大于 `PARALLEL_MIN_TIME_THRESHOLD`，则该语句并行执行。
    
    优化器根据资源需求计算并行度。该计算受到 `PARALLEL_DEGREE_LIMIT` 初始化参数以及（如果已配置）Database Resource Manager 的限制。
    

在 Oracle RAC 环境中使用 IM 列存储时，目标是避免访问磁盘或缓冲区缓存。为此，您必须保证每个活动数据库实例上至少运行一个并行服务器进程。自动 DOP 是实现此目标的推荐方式。

> 注意：
> 
> 如果您不使用自动 DOP，则必须确保 DOP 大于或等于包含查询所需 IMCU 的 IM 列存储数量。

自动 DOP 保证进程得到充分分布，因为每个共享池（shared pool）都存储着指示所有 IMCU 所在位置、大小等的元数据。每个共享池中都包含相同的地图。无论查询在集群中的何处发起，并行查询协调器都能感知 IMCU 的[主位置（home location）](glossary.zh.md)（驻留实例）。

例如，PQ 协调器知道 2016 年的 sales 分区在实例 1 中，而 2015 年的分区在实例 2 中。如果实例 1 上运行的查询同时请求 2015 和 2016 年的分区，则查询协调器会使用主位置来确定要访问哪些 IM 列存储。如果 DOP 设置得足够高，协调器会自动在两个实例上启动 PQ 进程，这些进程会将请求的数据发送回查询协调器。

> 另请参阅：
> 
> 要了解自动 DOP，请参阅 [Oracle Database VLDB and Partitioning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-AFEB5E27-9E6F-4924-B9C2-5354A948A8A5)
