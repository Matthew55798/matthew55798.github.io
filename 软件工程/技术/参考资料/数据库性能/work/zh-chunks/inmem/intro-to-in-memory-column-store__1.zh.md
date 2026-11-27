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
