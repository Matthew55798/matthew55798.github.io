本章概述了 Oracle 为性能而配置数据库的方法。尽管可以持续地对 Oracle Database 进行性能调整，但通过正确的数据库初始配置，可以获得显著的收益。

本章包含以下小节：

-   [初始实例配置的性能注意事项](configuring-database-for-performance.zh.md)
    
-   [创建和维护表以实现最佳性能](configuring-database-for-performance.zh.md)
    
-   [共享服务器的性能注意事项](configuring-database-for-performance.zh.md)
    
-   [预派生进程（Prespawned Process）带来的客户端连接性能改进](configuring-database-for-performance.zh.md)
    

# 初始实例配置的性能注意事项

对数据库性能有重要影响的初始数据库实例配置选项包括：

-   初始化参数
    
-   撤销空间
    
-   重做日志文件
    
-   表空间
    

> 注意：
> 
> 如果使用数据库配置助手（DBCA）创建数据库，则随附的种子数据库包含必要的基本初始化参数，并满足本文档中提到的性能建议。

> 另请参阅：
> 
> -   [《Oracle Database Administrator's Guide》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN12479)，了解如何使用数据库配置助手创建数据库
>     
> -   [《Oracle Database Administrator's Guide》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN002)，了解如何使用 SQL 语句创建数据库

## 初始化参数

运行中的 Oracle 数据库实例通过初始化参数进行配置，这些参数在初始化参数文件中设置。这些参数会影响运行中实例的行为，包括对性能的影响。一般而言，只包含少量相关设置的非常简单的初始化文件即可满足大多数情况的需求；除了下表中描述的少数几个参数外，不应将初始化文件视为进行性能调优的首选位置。

下表描述了最小化初始化文件中必需的参数。虽然这些参数是必需的，但它们对性能没有影响。

表 4-1 无性能影响的必需初始化参数

| Parameter       | Description                                                                                                                                |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `DB_NAME`       | 数据库的名称。该名称应与 `ORACLE_SID` 环境变量匹配。                                                                                             |
| `DB_DOMAIN`     | 数据库在 Internet 点分表示法中的位置。                                                                                                         |
| `OPEN_CURSORS`  | 每个会话的最大游标（活动的 SQL 语句）数量限制。该设置取决于应用程序；建议设置为 500。 |
| `CONTROL_FILES` | 设置为至少包含位于不同磁盘驱动器上的两个文件，以防止因控制文件丢失而导致故障。                                     |
| `DB_FILES`      | 设置为可分配给数据库的最大文件数。                                                                      |

下表列出了需要设置的对性能有影响的最重要参数：

表 4-2 有性能影响的重要初始化参数

| Parameter              | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `COMPATIBLE`           | 指定 Oracle 数据库必须保持兼容的版本。它使您无需在环境中测试新功能，即可立即在生产系统中利用新版本在维护方面的改进。如果您的应用程序是为 Oracle Database 的特定版本设计的，而您实际安装的是更高版本，则可能需要将此参数设置为先前版本的版本号。 |
| `DB_BLOCK_SIZE`        | 设置存储在数据库文件中并缓存在系统全局区（SGA）中的 Oracle 数据库块的大小。取值范围取决于操作系统，但事务处理系统通常为 8192，数据仓库系统使用更大的值。                                                                             |
| `SGA_TARGET`           | 指定所有 SGA 组件的总大小。如果指定了 `SGA_TARGET`，则缓冲区缓存（buffer cache）（`DB_CACHE_SIZE`）、Java 池（`JAVA_POOL_SIZE`）、大型池（large pool）（`LARGE_POOL_SIZE`）和共享池（shared pool）（`SHARED_POOL_SIZE`）内存池将自动调整大小。                                                                                |
| `PGA_AGGREGATE_TARGET` | 指定可供附加到该实例的所有服务器进程使用的目标程序全局区（PGA）内存总量。                                                                                                                                                                                                                                                                                                                                                                          |
| `PROCESSES`            | 设置该实例可以启动的最大进程数。这是需要设置的最重要的主要参数，因为许多其他参数值都由它推导得出。                                                                                                                                                                                                                                                                                                                                                     |
| `SESSIONS`             | 默认情况下，该参数由 processes 的值设置。但是，如果您使用共享服务器，则推导出的值很可能不足。                                                                                                                                                                                                                                                                                                                                                                                          |
| `UNDO_MANAGEMENT`      | 指定数据库使用的撤销空间管理模式。默认为 `AUTO`。如果未指定，数据库将使用 `AUTO`。                                                                                                                                                                                                                                                                                                                                                |
| `UNDO_TABLESPACE`      | 指定实例启动时要使用的撤销表空间。                                                                                                                                                                                                                                                                                                                                              |

> 另请参阅：
> 
> 有关这些初始化参数的更多信息，请参阅以下指南：
> 
> -   [《Oracle Database Administrator's Guide》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN-GUID-807DE711-C82C-4BB2-8C31-5EE89CA71349)
>     
> -   [《Oracle Database Reference》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-FD266F6F-D047-4EBB-8D96-B51B1DCA2D61)

## 撤销空间

数据库使用撤销空间来存储用于读一致性（read consistency）、恢复和回滚语句的数据。这些数据存在于一个或多个撤销表空间中。如果使用数据库配置助手（DBCA）创建数据库，则会自动创建撤销表空间。要手动创建撤销表空间，请在 `CREATE` `DATABASE` 语句中添加 `UNDO` `TABLESPACE` 子句。

为自动化撤销数据的管理，Oracle Database 使用自动撤销管理（automatic undo management），它会透明地创建和管理撤销段（undo segment）。要启用自动撤销管理，请将 `UNDO_MANAGEMENT` 初始化参数设置为 `AUTO`（默认设置）。如果未指定，则 `UNDO_MANAGEMENT` 初始化参数将使用 `AUTO` 设置。Oracle 强烈建议使用自动撤销管理，因为它能显著简化数据库管理，并消除了对手动调优撤销（回滚）段的需求。出于向后兼容性考虑，支持使用回滚段（rollback segment）进行手动撤销管理。

`V$UNDOSTAT` 视图包含用于监控和调优撤销空间的统计信息。使用此视图，您可以更好地估算当前工作负载所需的撤销空间量。Oracle Database 也使用这些信息来帮助调优撤销空间的使用。`V$ROLLSTAT` 视图包含有关撤销表空间中撤销段行为的信息。

> 另请参阅：
> 
> -   [《Oracle Database 2 Day DBA》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMQS-GUID-5801E369-B27D-4DF0-B291-68C37D641C43)和 Oracle Enterprise Manager Cloud Control（Cloud Control）联机帮助，以了解撤销管理顾问（Undo Management Advisor）
>     
> -   [《Oracle Database Administrator's Guide》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN013)，获取有关使用自动撤销管理管理撤销空间的信息
>     
> -   [《Oracle Database Reference》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-A0AAF38C-F78A-44BF-9AA2-801F235D1457)，获取有关 `V$ROLLSTAT` 视图的更多信息
>     
> -   [《Oracle Database Reference》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-39DB6CBC-AF75-4C3A-A8E1-6C923F137246)，获取有关 `V$UNDOSTAT` 视图的更多信息

## 重做日志文件

重做日志文件的大小会影响性能，因为数据库写进程（database writer）和归档进程（archiver）的行为取决于重做日志的大小。通常，较大的重做日志文件可提供更好的性能。过小的日志文件会增加检查点活动并降低性能。

虽然重做日志文件的大小不影响 LGWR 的性能，但会影响 DBWR 和检查点行为。检查点频率受多种因素影响，包括日志文件大小和 `FAST_START_MTTR_TARGET` 初始化参数的设置。如果将 `FAST_START_MTTR_TARGET` 参数设置为限制实例恢复时间，则 Oracle Database 会自动根据需要尽可能频繁地执行检查点。在这种情况下，日志文件的大小应足够大，以避免因日志文件过小而触发额外的检查点。可以通过查询 `V$INSTANCE_RECOVERY` 视图中的 `OPTIMAL_LOGFILE_SIZE` 列获得最佳大小。您还可以在 Oracle Enterprise Manager Cloud Control（Cloud Control）的“Redo Log Groups”（重做日志组）页面获取大小建议。

并非总能针对重做日志文件提供具体的大小建议，但 100 MB 到数 GB 范围内的重做日志文件被认为是合理的。请根据系统生成的重做量来确定联机重做日志文件的大小。一个粗略的准则是，日志文件最多每 20 分钟切换一次。

> 另请参阅：
> 
> [《Oracle Database Administrator's Guide》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN007)，获取有关管理联机重做日志的信息

## 表空间

如果使用数据库配置助手（DBCA）创建数据库，则种子数据库会自动包含所需的表空间。如果选择不使用 DBCA，则必须在创建数据库后创建额外的表空间。

所有数据库都应在 `SYSTEM` 和 `SYSAUX` 表空间之外再拥有几个表空间。这些额外的表空间包括：

-   用于排序等操作的临时表空间
    
-   用于包含读一致性、恢复和撤销语句相关信息的撤销表空间
    
-   至少一个供应用程序使用的表空间（在大多数情况下，应用程序需要多个表空间）
    

对于包含许多数据文件的超大型表空间，您可以并行运行多个 `ALTER TABLESPACE ... ADD DATAFILE` 语句。在表空间创建期间，构成表空间的数据文件会使用特殊的空块映像进行初始化。临时文件不会被初始化。

Oracle Database 这样做是为了确保可以完整地写入所有数据文件，但串行执行显然可能是一个漫长的过程。因此，请并发运行多个 `CREATE TABLESPACE` 语句以加快表空间创建。对于永久表，在创建表空间时选择本地区管理还是全局区管理（extent management）会极大地影响性能。对于任何与读取操作相比具有中等至大量插入、修改或删除操作的永久表空间，请选择本地区管理（local extent management）。

永久表空间 - 自动段空间管理

对于永久表空间，Oracle 建议使用自动段空间管理（automatic segment-space management）。此类表空间通常称为位图表空间（bitmap tablespace），是采用位图段空间管理的本地管理表空间。

> 另请参阅：
> 
> -   [《Oracle Database Concepts》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT003)，了解有关空闲空间管理的讨论
>     
> -   [《Oracle Database Administrator's Guide》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN011)，获取有关为表空间创建和使用自动段空间管理的更多信息

临时表空间

正确配置临时表空间有助于优化磁盘排序性能。临时表空间可以是字典管理的，也可以是本地管理的。Oracle 建议使用区大小为 1 `MB` 的 `UNIFORM`（统一）本地管理临时表空间。

您应监控临时表空间的活动，以检查数据库为临时段（temporary segment）分配了多少个区（extent）。如果应用程序大量使用临时表，例如许多用户并发使用临时表的情况，则区大小可以设置得较小，例如 256K，因为每次使用至少需要一个区。对于临时表空间，`EXTENT` `MANAGEMENT` `LOCAL` 子句是可选的，因为所有临时表空间都是以统一大小的本地管理区创建的。`SIZE` 的默认值为 `1M`。

> 另请参阅：
> 
> -   [《Oracle Database Administrator's Guide》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN011)，获取有关管理临时表空间的更多信息
>     
> -   [《Oracle Database Concepts》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT003)，获取有关临时表空间的更多信息
>     
> -   [《Oracle Database SQL Language Reference》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=SQLRF01403)，获取有关将 `CREATE` 和 `ALTER` `TABLESPACE` 语句与 `TEMPORARY` 子句一起使用的更多信息

# 创建和维护表以实现最佳性能

安装应用程序时，初始步骤是创建所有必需的表和索引。当您创建段（segment）（如表）时，数据库会为数据分配空间。如果后续数据库操作导致数据量增加并超出已分配的空间，则 Oracle Database 会扩展该段。

创建表和索引时，请注意以下几点：

-   为表空间指定自动段空间管理
    
    这样，Oracle Database 会自动管理段空间以获得最佳性能。
    
-   谨慎设置存储选项
    
    应用程序应根据表或索引的预期用途谨慎设置存储选项。这包括设置 `PCTFREE` 的值。请注意，使用自动段空间管理后无需再指定 `PCTUSED`。
    
    > 注意：
    > 
    > 不建议使用空闲列表（free list）。要使用自动段空间管理，请创建本地管理的表空间，并将段空间管理子句设置为 `AUTO`。
    

## 表压缩

您可以将堆组织表（heap-organized table）以压缩格式存储，这种格式对任何类型的应用程序都是透明的。数据库块中的压缩数据是自包含的，这意味着重新创建块中未压缩数据所需的所有信息都可在该块内获得。块在缓冲区缓存中也是压缩的。表压缩不仅减少了磁盘存储，还减少了内存使用，特别是缓冲区缓存的需求。性能改进通过减少访问表所需的 I/O 操作量以及提高缓冲区缓存命中率来实现。

Oracle Database 具有高级压缩选项（Advanced Compression Option），使您能够在减少数据库所需磁盘存储的同时，提升任何类型应用程序工作负载的性能——包括数据仓库和 OLTP（联机事务处理）应用。您可以将高级压缩功能用于所有类型的数据，包括结构化数据、非结构化数据、备份数据和网络数据。

> 另请参阅：
> 
> [《Oracle Database Administrator's Guide》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN13948)，获取有关使用表压缩的信息

估算压缩因子

表压缩通过消除单个块内的列值重复来实现。块中所有行和列中的重复值在块开头只存储一次，即所谓的该块的符号表（symbol table）。此类值的所有出现位置都会被替换为对符号表的简短引用。具有更多重复值的块压缩率更高。

在压缩大表之前，您应估算预期的压缩因子（compression factor）。压缩因子的定义是：以未压缩形式存储信息所需的块数除以压缩存储所需的块数。可以通过对要压缩的表的少量代表性数据块进行抽样，并比较未压缩和压缩情况下每个块的平均记录数来估算压缩因子。经验表明，大约 1000 个数据块即可提供非常准确的压缩因子估算。请注意，抽样的块越多，结果就越准确。

通过调优获得更好的压缩率

在许多情况下，Oracle Database 无需特殊调优即可获得良好的压缩因子。作为 DBA（数据库管理员）或应用程序开发人员，您可以尝试在压缩发生时通过重新组织记录来调优压缩因子。调优在某些情况下可以略微提高压缩因子，在其他情况下则可以显著提高。

要提高压缩因子，必须增加数据块内值重复的可能性。可实现的压缩因子取决于特定列或列对的基数（cardinality）（表示列值重复的可能性）以及这些列的平均行长。表压缩不仅压缩单列的重复值，而且会尽可能使用多列值对。如果不详细了解数据分布，很难预测最优的排列顺序。

使用属性聚簇表

属性聚簇表（attribute-clustered table）是一种堆组织表，它根据用户指定的聚簇指令将数据在磁盘上就近存储。这些指令决定表中存储的数据是按指定列排序，还是按一种允许多列 I/O 缩减的特殊算法排序。属性聚簇仅适用于批量插入操作——例如 `INSERT/*+APPEND*/` 或 `ALTER TABLE ... MOVE PARTITION` 命令——而对于常规 DML（数据操纵语言）操作则会被忽略。

通过与区域映射（zone map）相结合来减少物理 I/O，使用属性聚簇表可以显著降低表扫描的 I/O 成本。此外，它还可以改善数据压缩，因为当相同的值在磁盘上彼此更接近时，数据更容易被压缩。

> 另请参阅：
> 
> -   [《Oracle Database Concepts》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT89316)，获取有关属性聚簇表的信息
>     
> -   [《Oracle Database Data Warehousing Guide》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=DWHSG8917)，获取有关使用属性聚簇表的信息

## 回收未使用的空间

随着时间的推移，段空间变得碎片化，或者段因更新和删除操作而获得大量空闲空间，这是常见的情况。由此产生的稀疏填充对象在查询和 DML 操作期间可能会出现性能下降。如果对象确实有可回收的空间，则可以压缩和收缩段，或者释放段末尾未使用的空间。

Oracle Database 提供了段顾问（Segment Advisor），它根据对象内部的空间碎片化程度，就对象是否有可回收空间提供建议。

> 另请参阅：
> 
> [《Oracle Database Administrator's Guide》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN-GUID-1950156D-DECC-4E76-84D9-2C2A3D8D6565)，了解有关管理模式对象空间和段顾问的讨论

## 为数据建立索引

创建索引最有效的时机是在数据加载之后。这样，空间管理变得更简单，并且不会针对每行插入的数据进行索引维护。SQL\*Loader 自动使用此技术，但如果您使用其他方法进行初始数据加载，则可能需要手动创建索引。此外，您可以使用 `CREATE` `INDEX` 语句的 `PARALLEL` 子句并行执行索引创建。但是，SQL\*Loader 无法并行化索引创建，因此您必须在加载数据后手动并行创建索引。

> 另请参阅：
> 
> [《Oracle Database Utilities》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=SUTIL-GUID-DD843EE2-1FAB-4E72-A115-21D97A501ECC)，获取有关 SQL\*Loader 的信息

为数据排序指定内存

在包含数据的表上创建索引期间，必须对数据进行排序。如果所有可用内存都用于排序，则可以以最快的方式完成此排序。Oracle 建议您通过设置 `PGA_AGGREGATE_TARGET` 初始化参数来启用 SQL 工作区（SQL working area）的自动大小调整。

> 另请参阅：
> 
> -   “[调优程序全局区（Tuning the Program Global Area）](tuning-program-global-area.zh.md) ”，获取有关 PGA 内存管理的信息
>     
> -   [《Oracle Database Reference》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN10165)，获取有关 `PGA_AGGREGATE_TARGET` 初始化参数的信息

# 共享服务器的性能注意事项

使用共享服务器（shared server）可减少数据库主机上消耗的进程数量和内存量。共享服务器对于有许多 OLTP 用户执行间歇性事务的数据库非常有益。

对于与数据库具有高连接速率的系统，使用共享服务器而非专用服务器（dedicated server）通常也更好。使用共享服务器时，当收到连接请求时，会有调度进程（dispatcher）可用于处理并发连接请求。而使用专用服务器时，则会针对每个连接请求按顺序初始化一个连接专用的专用服务器。

使用共享服务器体系结构时，某些数据库功能的性能可以提高，而另一些数据库功能的性能可能会略有下降。例如，在并行执行处于活动状态时，可以防止会话迁移到另一个共享服务器。

即使客户端的请求已被处理，会话也可能保持不可迁移状态，因为并非所有用户信息都已存储在用户全局区（UGA）中。如果服务器要处理来自客户端的请求，则未存储在 UGA 中的那部分用户状态将无法访问。为避免这种情况，各个共享服务器通常需要保持与用户会话的绑定。

> 另请参阅：
> 
> -   [《Oracle Database Administrator's Guide》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN005)，了解如何管理共享服务器
>     
> -   [《Oracle Database Net Services Administrator's Guide》](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=NETAG-GUID-CAF99423-AFB9-4141-A36B-5EAF6B2CA7C0)，了解如何为共享服务器配置调度进程

使用某些功能时，您可能需要配置更多的共享服务器，因为某些服务器可能会在过长时间内与会话保持绑定。

本节讨论如何减少对 Oracle Database 体系结构所用进程的争用：

-   [使用调度进程专用视图识别并减少争用](configuring-database-for-performance.zh.md)
    
-   [识别共享服务器的争用](configuring-database-for-performance.zh.md)

## 使用调度器专用视图识别并减少争用

以下视图提供调度器（dispatcher）性能统计信息：

-   `V$DISPATCHER`：有关调度器进程的常规信息
    
-   `V$DISPATCHER_RATE`：调度器处理统计信息
    

`V$DISPATCHER_RATE` 视图包含若干类别的当前、平均和最大调度器统计信息。前缀为 `CUR_` 的统计信息是当前样本的统计信息。前缀为 `AVG_` 的统计信息是统计信息收集期开始后的平均值。前缀为 `MAX_` 的统计信息是统计信息收集开始后这些类别的最大值。

要评估调度器性能，请查询 `V$DISPATCHER_RATE` 视图，并将当前值与最大值进行比较。如果您当前系统的吞吐量提供了足够的响应时间，并且该视图中的当前值接近平均值且小于最大值，那么您的共享服务器（shared server）环境可能已得到最优调整。

如果当前值和平均值明显小于最大值，则考虑减少调度器数量。反之，如果当前值和平均值接近最大值，则可能需要添加更多调度器。一般原则是在系统使用高峰和低谷时段都检查 `V$DISPATCHER_RATE` 统计信息。确定共享服务器负载模式后，相应地调整参数。

如有必要，您还可以通过运行系统压力测试并定期轮询 `V$DISPATCHER_RATE` 统计信息来模拟处理负载。对这些统计信息的正确解读因平台而异。不同类型的应用程序也可能导致 `V$DISPATCHER_RATE` 中记录的统计值出现显著变化。

> 另请参阅：
> 
> -   [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN30063) 了解有关 `V$DISPATCHER` 和 `V$DISPATCHER_RATE` 视图的详细信息

减少调度器进程的争用

为减少争用，请考虑以下几点：

-   添加调度器进程
    
    调度器进程的总数受初始化参数 `MAX_DISPATCHERS` 值的限制。在添加调度器进程之前，您可能需要增大此值。
    
-   启用连接池（connection pooling）
    
    当系统负载增加且调度器吞吐量达到最大化时，立即添加更多调度器不一定是个好主意。相反，请考虑配置调度器，通过连接池支持更多用户。
    
-   启用会话多路复用（Session Multiplexing）
    
    连接管理器进程使用多路复用（multiplexing）来建立和维护从多个用户到各个调度器的网络会话。例如，多个用户进程可以通过连接管理器进程的单个连接连接到同一个调度器。会话多路复用很有用，因为它可以最大化利用调度器进程的连接。多路复用还可用于在调度器之间复用数据库链接（database link）会话。
    
    > 另请参阅：
    > 
    > -   [Oracle Database Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN005) 了解如何配置调度器进程
    >     
    > -   [Oracle Database Net Services Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=NETAG012) 了解如何配置连接池
    >     
    > -   [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN10049) 了解有关 `DISPATCHERS` 和 `MAX_DISPATCHERS` 初始化参数的信息
    

## 识别共享服务器的争用

请求队列中持续增长的等待时间表明共享服务器存在争用。要检查等待时间数据，请使用动态性能视图（dynamic performance view）`V$QUEUE`。该视图包含显示共享服务器请求队列活动的统计信息。默认情况下，此视图仅对用户 `SYS` 以及具有 `SELECT` `ANY` `TABLE` 系统权限的其他用户（如 `SYSTEM`）可用。[表 4-3](configuring-database-for-performance.zh.md) 列出了显示请求等待时间和队列中请求数的列。

表 4-3 V$QUEUE 中的等待时间和请求列

| 列       | 说明                                                                             |
| -------- | -------------------------------------------------------------------------------- |
| `WAIT`   | 显示所有曾经在队列中的请求的总等待时间（以百分之一秒为单位）                     |
| `TOTALQ` | 显示所有曾经在队列中的请求的总数                                                 |

在应用程序运行期间，偶尔发出以下 SQL 语句来监视这些统计信息：

```
SELECT DECODE(TOTALQ, 0, 'No Requests',
   WAIT/TOTALQ || ' HUNDREDTHS OF SECONDS') "AVERAGE WAIT TIME PER REQUESTS"
  FROM V$QUEUE
 WHERE TYPE = 'COMMON';
```

此查询返回的计算结果显示以下内容：

```
AVERAGE WAIT TIME PER REQUEST
-----------------------------
.090909 HUNDREDTHS OF SECONDS
```

从结果可以看出，请求在处理之前平均在队列中等待 0.09 百分之一秒。

您还可以通过发出以下查询来确定当前正在运行的共享服务器数量：

```
SELECT COUNT(*) "Shared Server Processes"
  FROM V$SHARED_SERVER
 WHERE STATUS != 'QUIT';
```

此查询的结果可能如下所示：

```
Shared Server Processes
-----------------------
10
```

如果您检测到共享服务器存在资源争用，那么首先通过检查共享池（shared pool）和大型池（large pool）来确认这不是内存争用问题。如果性能仍然不佳，那么您可能需要创建更多资源以减少共享服务器进程争用。为此，您可以修改可选的服务器进程初始化参数：

-   `MAX_DISPATCHERS`
    
-   `MAX_SHARED_SERVERS`
    
-   `DISPATCHERS`
    
-   `SHARED_SERVERS`
    
    > 另请参阅：
    > 
    > [Oracle Database Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN005) 了解如何设置共享服务器进程初始化参数
    

# 预派生进程（Prespawned Processes）改善客户端连接性能

当启用专用代理连接模式（dedicated broker connection mode）或线程执行模式（threaded execution mode）时，Oracle Database 会预派生（prespawn）服务器进程池。在这种情况下，每当客户端请求数据库连接时，它都会从进程池中获得与现有服务器进程的专用连接，从而提高了客户端连接的效率。

`V$PROCESS_POOL` 视图显示有关这些服务器进程池的信息，您可以使用 `DBMS_PROCESS` 包管理这些池。

> 另请参阅：
> 
> -   [Oracle Database Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN-GUID-22936BCB-87C5-492C-A533-EDC165B88B9A) 了解有关在 Oracle Database 中管理预派生进程的更多信息
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS-GUID-3D1BA173-E9E8-4177-998A-A10D76B5BCAE) 了解有关 `DBMS_PROCESS` 包的信息
