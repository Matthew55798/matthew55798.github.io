IM 列存储会定期刷新已修改的对象。您可以使用初始化参数和 `DBMS_INMEMORY` 包来控制此行为。

# 10.1 关于 IM 列存储的重新填充

在发生重大修改后对列式数据的自动刷新称为重新填充（repopulation）。

## 10.1.1 行修改与事务日志

内存压缩单元（In-Memory Compression Unit，IMCU）是一种只读结构，当对内部表执行 DML 时，它不会就地修改数据。

与每个 IMCU 关联的[快照元数据单元（Snapshot Metadata Unit，SMU）](glossary.zh.md)会在[事务日志（transaction journal）](glossary.zh.md)中跟踪行修改。如果查询访问数据并发现已修改的行，则可以从事务日志中获取相应的 rowid，然后从缓冲区缓存（buffer cache）中检索已修改的行。

随着修改次数的增加，SMU 的大小以及必须从事务日志或数据库缓冲区缓存获取的数据量也会增加。为避免因访问日志而降低查询性能，后台进程会重新填充已修改的对象。

## 10.1.2 自动重新填充

当 IM 列存储中的对象发生 DML 时，数据库会自动重新填充这些对象。

自动重新填充采用以下形式：

-   [基于阈值的重新填充（threshold-based repopulation）](glossary.zh.md)
    
    此形式取决于 IMCU 的事务日志中陈旧条目的百分比。
    
-   [涓流式重新填充（trickle repopulation）](glossary.zh.md)
    
    此形式通过定期刷新列式数据来补充基于阈值的重新填充，即使尚未达到陈旧阈值（staleness threshold）也会执行。
    

在自动重新填充期间，传统访问机制仍然可用。数据始终可以从缓冲区缓存或磁盘访问。此外，IM 列存储始终与磁盘上的数据保持事务一致性。无论查询从哪里访问数据，数据库始终返回一致的结果。

> 另请参阅：
> 
> -   "[事务日志](in-memory-column-store-architecture.zh.md)"
>     
> -   "[内存进程体系结构](in-memory-column-store-architecture.zh.md)"

## 10.1.3 外部表的手动重新填充

外部表（external table）不符合自动重新填充的条件。

IM 列存储管理外部表的方式与内部表不同。由于外部表是只读的，它们不会通过 DML 进行更新，因此不依赖事务日志。出于此原因，数据库不会自动重新填充外部表。但是，您可以使用 `DBMS_INMEMORY.REPOPULATE` 手动刷新外部表。仅当外部表在 IM 列存储中完全填充后，才支持对外部表进行内存扫描（In-Memory scan）。

> 注意：
> 
> 查询内存外部表的会话必须将初始化参数 `QUERY_REWRITE_INTEGRITY` 设置为 `stale_tolerated`。
> 
> 请务必牢记，如果修改了外部表，则 IM 列存储返回的结果是不确定的。如果分区被更改（通过删除或添加值），结果同样是不确定的。这可能会导致基于 IM 的扫描与非 IM 的扫描之间产生结果差异。您可以运行 `DBMS_INMEMORY.REPOPULATE` 来刷新 IM 存储，使其与表数据重新同步。

> 另请参阅：
> 
> -   "[使用 DBMS_INMEMORY.POPULATE 填充内存外部表的示例](populating-the-imcs-manually.zh.md)"
>     
> -   有关 `QUERY_REWRITE_INTEGRITY` 初始化参数的更多信息，请参阅 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN-GUID-23655494-DF65-4F0E-A89F-8333222297F5)

# 10.2 IM 列存储如何处理数据加载

IM 列存储根据数据加载的类型使用不同的机制：常规 DML、直接路径加载（direct path load）和分区交换加载（partition exchange load）。

## 10.2.1 IM 列存储如何处理常规 DML

常规 DML 一次处理一行或一批行，并在高水位标记（high water mark）以下插入行。无论是否启用 IM 列存储，数据库都使用缓冲区缓存处理 DML。

IMCU 是只读的。当语句修改 IMCU 中的某行时，IM 列存储会在关联的 SMU 中记录该行的 rowid。

[列压缩单元（Column Compression Unit，CU）](glossary.zh.md)条目的值若与其对应日志条目中的值不同，则该条目即变为陈旧条目。例如，某个事务可能将员工的周薪从 `1000` 更改为 `1200`，但 IMCU 中的实际值仍然是 `1000`。事务日志会记录陈旧行的 rowid 及其 SCN。

> 注意：
> 
> 事务日志不记录新值，而是在特定 SCN 时将相应的行标记为陈旧。

### 10.2.1.1 陈旧阈值

随着 IMCU 中陈旧条目数量的增加，IMCU 扫描的速度会下降。

性能下降是因为数据库必须从缓冲区缓存或磁盘（而不是从 IM 列存储）获取已修改的行。因此，当 IMCU 中的陈旧条目数量达到内部[陈旧阈值](glossary.zh.md)时，Oracle Database 会重新填充该 IMCU。

数据库使用启发式方法来确定该阈值，这些方法会考虑 IMCU 的访问频率和陈旧行的数量。对于访问频繁或陈旧行占比较高的 IMCU，重新填充会更频繁。

> 另请参阅：
> 
> -   "[内存压缩单元（IMCUs）](in-memory-column-store-architecture.zh.md)"
>     
> -   有关数据库缓冲区缓存的更多信息，请参阅 [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-4FF66585-E469-4631-9225-29D75594CD14)

### 10.2.1.2 双重缓冲

在双重缓冲（double buffering）中，后台进程通过将原始行与最新修改的行合并来创建新的 IMCU 版本。

当数据库开始执行[基于阈值的重新填充](glossary.zh.md)或[涓流式重新填充](glossary.zh.md)时，IM 列存储会使用双重缓冲。如下图所示，IM 列存储同时维护 IMCU 的两个版本，原始的陈旧 IMCU 仍可供查询访问。

图 10-1 双重缓冲

![alt=图 10-1 的说明如下](../.img/inmem_inmem_3v_021.png)  
[“图 10-1 双重缓冲”的说明](img_text/inmem_3v_021.zh.md)

双重缓冲的基本步骤如下：

1.  在原始 SMU 中，数据库将现有 IMCU 标记为自特定 SCN 起的原始版本。
    
2.  后台进程通过将原始行与已修改行的最新版本合并来创建 IMCU 的新版本。
    
3.  在新 SMU 的日志中，数据库跟踪 IMCU 创建期间发生的 DML 操作。
    

这样，原始 IMCU 保持在线。只要旧版和新版 IMCU 仍然有用，或者直到 IM 列存储面临空间压力，数据库都会同时保留这两个版本。

## 10.2.2 IM 列存储如何处理直接路径加载

直接路径加载是 `INSERT /*+APPEND*/` 语句或 `DIRECT=true` 的 SQL\*Loader 操作。

在直接路径加载中，数据库将格式化后的数据块直接写入数据文件，绕过数据库缓冲区缓存。数据库将数据追加到高水位标记之上，高水位标记是段中已用空间与未用空间之间的边界。直接路径加载是“全有或全无”操作：该操作要么插入全部数据，要么不插入任何数据。

图 10-2 直接路径加载与高水位标记

![alt=图 10-2 的说明如下](../.img/inmem_inmem_3v_024.png)  
[“图 10-2 直接路径加载与高水位标记”的说明](img_text/inmem_3v_024.zh.md)

当段已在 IM 列存储中填充时，直接路径加载的工作方式如下：

1.  您使用 `CREATE TABLE AS SELECT` 或 `INSERT /*+APPEND*/` 语句加载数据。只有当前会话知道该 DML。
    
2.  您提交该语句。
    
3.  高水位标记移动以涵盖新数据，这提醒 IMCU 存在缺失数据。此时 `V$IM_SEGMENTS.BYTES_NOT_POPULATED` 指示新插入数据的大小。
    
4.  IM 列存储根据以下算法管理重新填充：
    
    -   如果受影响对象的 `PRIORITY` 设置为 `NONE` 以外的值，则数据库会重新填充该数据。
        
    -   如果受影响对象的 `PRIORITY` 设置为 `NONE`，则数据库会在下次对该对象进行全扫描时重新填充。
        

## 10.2.3 IM 列存储如何处理分区交换加载

分区交换加载是一种用表交换分区的技术。交换加载几乎是瞬间完成的，因为它修改的是元数据而不是数据。

要执行交换加载，请执行以下步骤：

1.  创建一个非分区表，称为源表。
    
2.  将行加载到源表中。
    
3.  用该表交换现有的表分区，称为目标分区。
    

要使目标分区在交换后填充到 IM 列存储中，源表必须在交换前已填充到 IM 列存储中。根据目标分区是否已填充，可能出现以下情形：

-   交换前，目标分区未填充到 IM 列存储中。例如，该分区为空。
    
    交换后，源表不再填充到 IM 列存储中。源 IMCU 现在与目标分区相关联。
    
-   交换前，目标分区已填充到 IM 列存储中。
    
    交换后，源表仍保持填充在 IM 列存储中。
    

示例 10-1 INMEMORY 分区交换加载

在此示例中，分区表 `sales` 在表级别设置了 `INMEMORY` 属性。该表中的所有非空分区当前都已填充。`sales_p042616` 分区当前为空。您的目标是用文本文件中包含的数据填充空分区 `sales_p042616`。下图说明了交换前后的情形。

图 10-3 分区交换

![alt=图 10-3 的说明如下](../.img/inmem_inmem_3v_023.png)  
[“图 10-3 分区交换”的说明](img_text/inmem_3v_023.zh.md)

要执行交换，请执行以下操作：

1.  使用 `CREATE TABLE ... ORGANIZATION EXTERNAL` 语句创建外部表 `sales_tmp_ext`。
    
    外部表不驻留在数据库中，可以采用提供了访问驱动程序（access driver）的任何格式。该表是只读的。
    
2.  使用 `CREATE TABLE ... AS SELECT * FROM sales_tmp_ext` 创建名为 `sales_tmp_ld` 的非分区表。
    
    `sales_tmp_ld` 表不是外部表，这意味着它将行存储在数据文件中。
    
3.  使用 `ALTER TABLE` 语句在 `sales_tmp_ld` 中设置 `INMEMORY` 属性。
    
    `sales_tmp_ld` 表现在被标记为 `INMEMORY`，但尚未填充到 IM 列存储中。
    
4.  通过强制全表扫描将 `sales_tmp_ld` 填充到 IM 列存储中。
    
    例如，以下查询会强制进行全扫描：
    
    ```
    SELECT /*+ FULL(s) NO_PARALLEL(s) */ COUNT(*) FROM sales_tmp_ld s;
    ```
    
5.  用 `sales_tmp_ld` 表交换 `sales_p042616` 分区。
    
    例如，按如下方式修改 `sales` 表：
    
    ```
    ALTER TABLE sales EXCHANGE PARTITION sales_p042616 WITH TABLE sales_tmp_ld;
    ```
    

交换完成后，`sales_p042616` 分区已填充到 IM 列存储中，而 `sales_tmp_ld` 不再填充。

> 另请参阅：
> 
> 有关分区交换加载的更多信息，请参阅 [Oracle Database VLDB and Partitioning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-2AF83B38-5895-495F-B3E5-6529A2660AE8)

# 10.3 数据库何时重新填充 IM 列存储

数据库根据内部算法自动重新填充 IM 列存储。您可以手动禁用重新填充，并影响其激进程度。

> 注意：
> 
> 本节介绍自动重新填充。您可以使用 `DBMS_INMEMORY.REPOPULATE` 过程手动强制重新填充。

> 另请参阅：
> 
> 有关 `DBMS_INMEMORY.REPOPULATE` 过程的信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-DE324946-9889-49A6-A379-4ACEEF99C184)

## 10.3.1 基于阈值的重新填充与涓流式重新填充

自动重新填充采用两种形式：基于阈值的重新填充和涓流式重新填充。

自动重新填充始终检查陈旧的日志条目并使用双重缓冲。但是，重新填充有不同的触发条件：

-   基于阈值的重新填充
    
    当事务日志中记录的更改数达到内部[陈旧阈值](glossary.zh.md)时，数据库会重新填充 IMCU。当 `INMEMORY_MAX_POPULATE_SERVERS` 初始化参数设置为 `0` 以外的值时，基于阈值的重新填充会自动发生。
    
-   涓流式重新填充
    
    IMCO（内存协调器，In-Memory Coordinator）后台进程会定期检查是否存在陈旧行，然后将 IMCU 添加到重新填充队列中。此机制不依赖于是否达到陈旧阈值。`INMEMORY_TRICKLE_REPOPULATE_SERVERS_PERCENT` 初始化参数限制用于涓流式重新填充的后台进程数。将此参数设置为 `0` 会禁用涓流式重新填充。
    

涓流式重新填充类似于 Java 垃圾回收。该机制的工作方式如下：

1.  IMCO 唤醒。
    
2.  IMCO 确定是否需要执行任何填充任务，包括与 IMCU 关联的[事务日志](glossary.zh.md)中是否存在任何陈旧条目。
    
3.  如果 IMCO 发现陈旧条目，则它会触发空间管理工作进程（Space Management Worker Process，Wnnn）创建 IMCU 的新版本。
    
    在 IMCU 创建期间，数据库会在事务日志中记录已修改行的 rowid。
    
4.  IMCO 休眠两分钟，然后返回到步骤 1。
    

图 10-4 涓流式重新填充

![alt=图 10-4 的说明如下](../.img/inmem_inmem_3v_022.png)  
[“图 10-4 涓流式重新填充”的说明](img_text/inmem_3v_022.zh.md)

例如，数据库每天可能繁忙 8 小时。大多数 SMU 只包含少量事务日志条目（低于陈旧阈值）。当数据库空闲时，IMCO 会唤醒，检查日志以确定哪些 IMCU 有陈旧条目，然后使用涓流式重新填充来刷新这些 IMCU。

> 另请参阅：
> 
> -   "[内存进程体系结构](in-memory-column-store-architecture.zh.md)"
>     
> -   "[事务日志](in-memory-column-store-architecture.zh.md)"
>     
> -   有关内存后台进程的信息，请参阅 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN104)

## 10.3.2 影响重新填充的因素

触发重新填充的算法是内部算法，取决于多个因素。

影响重新填充的主要因素如下：

-   DML 更改速率
    
    随着已修改行数量的增加，陈旧列式数据的百分比也随之增加。事务日志不断增大，从而增加了使用缓冲区缓存来满足查询的需要。
    
-   DML 操作的类型
    
    通常，插入操作比删除和更新操作产生的性能开销更小，因为插入的数据通常进入新的数据块。
    
-   已修改行在数据块内的位置
    
    集中在同一个数据库块或表分区内的更改，其影响小于分布在整个表中的更改。对每个 IMCU 进行版本控制的影响大于对少量 IMCU 进行版本控制的影响。
    
-   应用于 `INMEMORY` 对象的压缩级别
    
    由于[双重缓冲](glossary.zh.md)，压缩级别较高的表在重新填充期间会产生更多的查询和 DML 开销。例如，`MEMCOMPRESS FOR CAPACITY HIGH` 产生的开销大于 `MEMCOMPRESS FOR DML`。
    
-   活动工作进程数
    
    随着工作进程数量的增加，会有更多工作并行执行。因此，重新填充的速率也会提高。
    

> 另请参阅：
> 
> -   "[IM 列存储压缩方法](populating-objects-in-memory.zh.md)"
>     
> -   有关 `INMEMORY_TRICKLE_REPOPULATE_SERVERS_PERCENT` 初始化参数的信息，请参阅 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN10358)

# 10.4 IM 列存储重新填充的控制

默认情况下会自动进行重新填充，但您可以控制其激进程度，或完全禁用它。

初始化参数

以下初始化参数会影响后台进程的行为：

-   `INMEMORY_MAX_POPULATE_SERVERS`
    
    此参数限制可用于填充和重新填充（基于阈值的和涓流式的）的 Wnnn 进程的最大数量。默认值为 `CPU_COUNT` 的一半。此参数起到节流阀（throttle）的作用，防止这些服务器进程使数据库的其余部分过载。将此参数设置为 `0` 会同时禁用填充和重新填充。
    
    > 警告：
    > 
    > 注意不要将此参数的值设置得过高。如果将其设置为接近核心数或更高，则系统的其余部分可能没有可用的 CPU 来运行。
    
-   `INMEMORY_TRICKLE_REPOPULATE_SERVERS_PERCENT`
    
    此参数限制执行涓流式重新填充的进程占填充和重新填充进程总数的百分比。其作用是限制在两分钟时间间隔内通过涓流式重新填充的 IMCU 数量。
    
    此参数的值是 `INMEMORY_MAX_POPULATE_SERVERS` 值的百分比。例如，如果 `INMEMORY_TRICKLE_REPOPULATE_SERVERS_PERCENT` 为 `5`%，且 `INMEMORY_MAX_POPULATE_SERVERS` 为 `20`，则 IM 列存储平均使用 1 个核心（.05 \* 20）进行涓流式重新填充。
    
    要以增加后台 CPU 开销为代价来提高吞吐量，请将此参数设置为更高的值，例如 `5` 或 `10`。不允许大于 `50` 的值，这样 `INMEMORY_MAX_POPULATE_SERVERS` 进程中至少有一半可用于其他任务。
    
    将此参数设置为 `0` 会禁用涓流式填充。
    

> 另请参阅：
> 
> -   有关 `INMEMORY_TRICKLE_REPOPULATE_SERVERS_PERCENT` 的信息，请参阅 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-499850D5-6418-4AD3-BEB5-865C4A165C39)
>     
> -   有关 `INMEMORY_MAX_POPULATE_SERVERS` 的信息，请参阅 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-3428C0FF-5AA9-491C-908E-F0BD88095A5A)

DBMS\_INMEMORY.REPOPULATE 过程

要手动重新填充表、分区或子分区，请使用 `DBMS_INMEMORY.REPOPULATE` 过程。只有当前已填充到 IM 列存储中的对象才符合重新填充的条件。

`force` 参数可以采用以下值：

-   `FALSE` — 数据库仅重新填充包含已修改行的 IMCU。这是默认值。
    
-   `TRUE` — 数据库删除该段，然后重建它。数据库会递增统计信息，并执行与初始填充相关的所有其他任务。
    

例如，IMCU 1 包含第 1 行到第 500,000 行，IMCU 2 包含第 500,001 行到第 1,000,000 行。某个语句修改了第 600,000 行。当 `force` 为 `FALSE` 时，数据库仅重新填充 IMCU 2。当 `force` 为 `TRUE` 时，数据库会重新填充这两个 IMCU。

再进一步假设，`INMEMORY_VIRTUAL_COLUMNS` 初始化参数设置为 `ENABLE`，并且某个应用程序创建了新的虚拟列。当 `force` 为 `FALSE` 时，数据库仅使用新列重新填充 IMCU 2。当 `force` 为 `TRUE` 时，数据库会使用新列重新填充这两个 IMCU。

> 另请参阅：
> 
> 有关 `DBMS_INMEMORY.REPOPULATE` 的更多信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-DE324946-9889-49A6-A379-4ACEEF99C184)

# 10.5 优化涓流式重新填充：教程

在本教程中，您将提高可用于涓流式重新填充的后台进程的百分比。

假设

本教程假设以下情况：

-   已启用 IM 列存储。
    
-   您希望将更多 CPU 分配给执行涓流式重新填充的空间管理工作进程（Wnnn）。
    
-   数据库服务器有 12 个 CPU 核心。
    

要提高重新填充的激进程度：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有管理权限的用户身份登录数据库。
    
2.  显示与重新填充相关的初始化参数的设置（包括示例输出）：
    
    ```
    SHOW PARAMETER POPULATE_SERVERS
    
    NAME                                        TYPE        VALUE
    ------------------------------------        ----------- -----------
    inmemory_max_populate_servers               integer     12
    inmemory_trickle_repopulate_servers_percent integer     1
    ```
    
    上述输出表明有 12 个核心可用于填充和重新填充任务。`INMEMORY_TRICKLE_REPOPULATE_SERVERS_PERCENT` 为 `INMEMORY_MAX_POPULATE_SERVERS` 值的 1%。在可用于填充和重新填充任务的服务器进程中，IM 列存储最多可以使用 .12 个 CPU 核心（.01 \* 12）进行涓流式重新填充。
    
3.  将涓流式重新填充的上限提高到 `INMEMORY_MAX_POPULATE_SERVERS` 初始化参数值的 25%。
    
    例如，使用以下语句：
    
    ```
    ALTER SYSTEM 
      SET INMEMORY_TRICKLE_REPOPULATE_SERVERS_PERCENT=25
      SCOPE=BOTH;
    ```
    
    这样，在可用于填充和重新填充工作的总共 12 个核心中，IM 列存储现在最多使用 3 个 CPU 核心（.25 \* 12）进行涓流式重新填充。
    

> 另请参阅：
> 
> -   有关 `INMEMORY_TRICKLE_REPOPULATE_SERVERS_PERCENT` 的信息，请参阅 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-499850D5-6418-4AD3-BEB5-865C4A165C39)
>     
> -   有关 `INMEMORY_MAX_POPULATE_SERVERS` 的信息，请参阅 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-3428C0FF-5AA9-491C-908E-F0BD88095A5A)
