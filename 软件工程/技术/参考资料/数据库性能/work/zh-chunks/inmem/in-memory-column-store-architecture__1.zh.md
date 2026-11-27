### 2.2.1.3 内存存储索引（In-Memory Storage Indexes）

每个 IMCU（内存压缩单元，In-Memory Compression Unit）头会自动为其 CU（压缩单元，compression unit）创建并管理内存存储索引（IM 存储索引）。IM 存储索引存储 IMCU 内所有列的最小值和最大值。

例如，`sales` 已填充到 IM 列存储中。该表的每个 IMCU 都包含所有列。`sales.prod_id` 列存储在每一个 IMCU 内的一个独立 CU 中。IMCU 头中保存了每个 `prod_id` CU（以及其他每个 CU）的最小值和最大值。

为了消除不必要的扫描，数据库可以根据 SQL 过滤谓词执行 [IMCU 剪除（IMCU pruning）](glossary.zh.md)。数据库只扫描满足查询谓词的 IMCU，如下方图形中 `WHERE prod_id > 14 AND prod_id < 29` 的示例所示。

图 2-9 列式数据的存储索引

![alt=图 2-9 的说明如下](.img/inmem_inmem_3v_016.png)  
[“图 2-9 列式数据的存储索引”的说明](img_text/inmem_3v_016.zh.md)

## 2.2.2 快照元数据单元（SMUs）

快照元数据单元（SMU）包含与其关联的 IMCU 的元数据和事务信息。

### 2.2.2.1 IMCU 与 SMU

内存区（In-Memory Area）的列式池存储实际数据：IMCU 和 IMEU。内存区中的元数据池存储 SMU。

图 2-10 IMCU 与 SMU

此图显示了数据池中的 IMCU 和元数据池中的 SMU。

![alt=图 2-10 的说明如下](.img/inmem_inmem_3v_014.png)  
[“图 2-10 IMCU 与 SMU”的说明](img_text/inmem_3v_014.zh.md)

每个 IMCU 都映射到一个独立的 SMU。因此，如果列式数据池包含 100 个 IMCU，那么元数据池就包含 100 个 SMU。SMU 为其关联的 IMCU 存储多种类型的元数据，包括以下内容：

-   对象编号
    
-   列编号
    
-   行的映射信息
    

### 2.2.2.2 事务日志（Transaction Journal）

每个 SMU 都包含一个事务日志。数据库使用事务日志来保持 IMCU 的事务一致性。

与未启用 IM 列存储时一样，数据库使用缓冲区缓存（buffer cache）处理 DML。例如，`UPDATE` 语句可能会修改 IMCU 中的一行。在这种情况下，数据库会将被修改行的 rowid 添加到事务日志中，并将其标记为自该 DML 语句的 SCN 起已过期。如果查询需要访问该行的新版本，则数据库从数据库缓冲区缓存中获取该行。

图 2-11 事务日志

![alt=图 2-11 的说明如下](.img/inmem_inmem_3v_020.png)  
[“图 2-11 事务日志”的说明](img_text/inmem_3v_020.zh.md)

数据库通过合并列、事务日志和缓冲区缓存的内容来实现读一致性。当 IMCU 在[重新填充（repopulation）](glossary.zh.md)期间被刷新时，查询可以直接从 IMCU 访问最新行。

> 另请参阅：
> 
> “[优化 IM 列存储的重新填充](repopulation-and-dml.zh.md)”，深入讨论了 IM 列存储如何保持事务一致性

## 2.2.3 内存表达式单元（IMEUs）

内存表达式单元（IMEU）是用于存储已物化的内存表达式（IM 表达式）和用户定义的虚拟列的存储容器。

数据库将物化表达式视为与 IMCU 中的其他列一样。从概念上讲，IMEU 是其父 IMCU 的逻辑扩展。正如 IMCU 可以包含多个列一样，IMEU 也可以包含多个虚拟列。

每个 IMEU 恰好映射到一个 IMCU，并映射到相同的行集。IMEU 包含其关联 IMCU 中所含数据的表达式结果。当 IMCU 被填充时，关联的 IMEU 也会被填充。

典型的 IM 表达式涉及一个或多个列（可能包含常量），并且与表中的行一一对应。例如，`employees` 表的某个 IMCU 包含 `weekly_salary` 列的第 1–1000 行。对于存储在此 IMCU 中的行，IMEU 会计算自动检测到的 IM 表达式 `weekly_salary*52`，以及用户定义的虚拟列 `quarterly_salary`（定义为 `weekly_salary*12`）。IMCU 中的第 3 行映射到 IMEU 中的第 3 行。

IMEU 是特定段（segment）的 IMCU 的逻辑扩展。默认情况下，IMEU 从基段继承 `INMEMORY` 子句属性，包括 Oracle 真实应用集群（Oracle RAC）属性（如 `DISTRIBUTE` 和 `DUPLICATE`）。您可以选择性地启用或禁用要在 IMEU 中存储的虚拟列。您还可以为不同的列指定压缩级别。

**相关主题**

-   [关于启用 INMEMORY 列](populating-objects-in-memory.zh.md)
-   [内存视图（In-Memory Views）](views-related-to-im-column-store.zh.md)

# 2.3 表达式统计信息存储（ESS）

**表达式统计信息存储（ESS）** 是由优化器维护的一个仓库，用于存储有关表达式求值的统计信息。ESS 驻留在 SGA 中并持久化到磁盘上。

启用 IM 列存储后，数据库会利用 ESS 来实现其内存表达式（IM 表达式）功能。但是，ESS 独立于 IM 列存储。ESS 是数据库的永久组件，无法禁用。

数据库使用 ESS 来确定表达式是否为“热”（频繁访问）表达式，从而判断其是否为 IM 表达式的候选。在对查询进行硬解析期间，ESS 会在 `SELECT` 列表、`WHERE` 子句、`GROUP BY` 子句等中查找活动表达式。

对于每个段，ESS 维护如下所示的表达式统计信息：

-   执行频率
    
-   求值成本
    
-   求值时间戳
    

优化器根据成本和表达式被求值的次数为每个表达式分配一个加权得分。这些值是近似值而非精确值。越活跃的表达式得分越高。ESS 维护着一个最常访问表达式的内部列表。

使用 `DBMS_INMEMORY_ADMIN` 包控制 IM 表达式的行为。例如，`IME_CAPTURE_EXPRESSIONS` 过程会提示数据库识别并逐渐填充数据库中最热的表达式。`IME_POPULATE_EXPRESSIONS` 过程会强制数据库立即填充这些表达式。

ESS 信息存储在数据字典中，并通过 `DBA_EXPRESSION_STATISTICS` 视图公开。该视图显示优化器在 ESS 中收集的元数据。IM 表达式在 `DBA_IM_EXPRESSIONS` 视图中以系统生成的虚拟列形式公开，并带有前缀字符串 `SYS_IME`。

> 另请参阅：
> 
> -   “[关于 IM 表达式](optimizing-in-memory-expressions.zh.md)”
>     
> -   [Oracle Database SQL 调优指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-44EB8261-A7B1-4402-94ED-5152EE1C5D08)，以了解有关 ESS 的更多信息
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-9617514D-FFED-4B5D-B8C7-FB08FCB9CC91)，以了解有关 `DBA_EXPRESSION_STATISTICS` 视图的更多信息
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-398720DF-7D8D-4418-B395-5F7C5FC85BC5)，以了解有关 `DBMS_INMEMORY_ADMIN` 包的更多信息

# 2.4 内存（In-Memory）进程体系结构

作为对查询和 DML 的响应，服务器进程会扫描列式数据并更新 SMU 元数据。后台进程会将磁盘中的行数据填充到 IM 列存储中。

## 2.4.1 内存协调器进程（IMCO）

内存协调器进程（IMCO）为 IM 列存储管理许多任务。其主要任务是启动列式数据的后台填充和重新填充。

填充是一种流式机制，将行数据转换为列式格式，然后对其进行压缩。IMCO 会自动启动对优先级不是 `NONE` 的 `INMEMORY` 对象的填充。当访问优先级为 `NONE` 的对象时，IMCO 会使用空间管理工作进程（Wnnn）进程填充它们。

当 IM 列存储对象达到陈旧阈值时，IMCO 后台进程还会启动[基于阈值的重新填充（threshold-based repopulation）](glossary.zh.md)。对于 IM 列存储中存在过期条目但未达到[陈旧阈值（staleness threshold）](glossary.zh.md)的任何 IMCU，IMCO 可能会启动[滴流式重新填充（trickle repopulation）](glossary.zh.md)。

滴流式重新填充在后台自动进行。步骤如下：

1.  IMCO 被唤醒。
    
2.  IMCO 确定是否需要执行填充任务，包括 IMCU 中是否存在过期条目。
    
3.  如果 IMCO 发现过期条目，则它会触发一个空间管理工作进程来重新填充 IMCU 中的这些条目。
    
4.  IMCO 休眠两分钟，然后返回步骤 1。
    

> 另请参阅：
> 
> -   “[优化 IM 列存储的重新填充](repopulation-and-dml.zh.md)”
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-86184690-5531-405F-AA05-BB935F57B76D)，以了解有关后台进程的更多信息

## 2.4.2 空间管理工作进程（Wnnn）

空间管理工作进程（Wnnn）代表 IMCO 填充或重新填充数据。

在填充期间，Wnnn 进程负责创建 IMCU、SMU 和 IMEU。在创建 IMEU 时，工作进程会执行以下任务：

-   识别要填充的虚拟列
    
-   创建虚拟列值
    
-   为每一行计算值，将数据转换为列式格式并进行压缩
    
-   在空间层注册对象
    
-   将 IMEU 与其对应的 IMCU 关联
    

> 注意：
> 
> 在 IMEU 创建期间，父 IMCU 仍可用于查询。

在重新填充期间，Wnnn 进程基于现有 IMCU 和事务日志创建 IMCU 的新版本，同时临时保留旧版本。这种机制称为[双缓冲（double buffering）](glossary.zh.md)。

数据库可以快速地将 IM 表达式移入和移出 IM 列存储。例如，如果某个 IMCU 在创建时没有 IMEU，则数据库可以在以后添加 IMEU，而无需强制该 IMCU 经历完整的重新填充机制。

初始化参数 `INMEMORY_MAX_POPULATE_SERVERS` 控制可用于填充的工作进程的最大数量。初始化参数 `INMEMORY_TRICKLE_REPOPULATE_PERCENT` 控制工作进程可执行滴流式重新填充的时间最大百分比。

> 另请参阅：
> 
> -   “[关于手动启用对象进行内存填充](populating-objects-in-memory.zh.md)”
>     
> -   “[关于 IM 列存储的重新填充](repopulation-and-dml.zh.md)”
>     
> -   “[内存（In-Memory）初始化参数](init-parameters-for-im-column-store.zh.md)”
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-86184690-5531-405F-AA05-BB935F57B76D)，以了解有关后台进程的更多信息

## 2.4.3 内存动态扫描（In-Memory Dynamic Scans）

**内存动态扫描（IM 动态扫描）** 使用轻量级线程来并行化内存表扫描。

### 2.4.3.1 IM 动态扫描的用途

当有额外的 CPU 可用时，IM 动态扫描可以加速受 CPU 限制的内存表扫描。

IM 动态扫描自动使用空闲的 CPU 资源并行扫描 IMCU，从而最大化 CPU 利用率。当 CPU 资源可用时，应用程序可以自动获得更快的分析查询结果。由于扫描是动态的，它们可以在不影响现有工作负载的情况下利用多余的 CPU 带宽。

IM 动态扫描比传统的 Oracle 并行执行更灵活，尽管两者并不互斥。动态扫描在一个进程内使用多个轻量级执行线程。通常，动态扫描的性能开销很低。

> 另请参阅：
> 
> [Oracle Database 管理员指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ADMIN-GUID-2BEF5482-CF97-4A85-BD90-9195E41E74EF)，以了解有关 Resource Manager 的更多信息

### 2.4.3.2 IM 动态扫描的工作原理

IM 动态扫描通过并行读取 IMCU 来获得最佳性能。

#### 2.4.3.2.1 关于轻量级线程

**轻量级线程**是一种有助于并行化全表扫描的执行实体。它之所以“轻量级”，是因为它不会产生 Oracle 进程那样较高的内存开销。

> 注意：
> 
> IM 动态扫描使用的轻量级线程不同于多线程 Oracle Database 模型中的常规线程。

轻量级线程共享父前台进程或 PQ 进程（称为[表扫描进程（table scan process）](glossary.zh.md)）的资源，该进程负责协调一组 IMCU 的扫描。线程维护自己独立的执行流。数据库可以通过对线程设置优先级并异步执行它们来并行化扫描。

对于符合条件的查询，进程会分配一个线程池。Resource Manager 会根据数据库主机中的 CPU 数量和系统当前负载自动确定线程池中的线程数。除非空闲时间达到内部阈值（此时数据库会终止这些线程），否则线程池会保持对会话可用，以供后续查询使用。

线程之间的通信完全在进程内进行。因此，在数据库实例级别不会发生争用。

> 另请参阅：
> 
> [Oracle Database 概念](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=CNCPT-GUID-4B460E97-18A0-4F5A-A62F-9608FFD43664)，以了解多线程 Oracle Database 模型

#### 2.4.3.2.2 数据库何时考虑使用 IM 动态扫描

当启用了 CPU 资源计划（例如 `RESOURCE_MANAGER_PLAN=DEFAULT_PLAN`）并且数据库的 CPU 利用率较低时，轻量级线程才会启用。

如果启用了轻量级线程，那么当应用程序查询当前已填充到 IM 列存储中的对象时，数据库会考虑使用 IM 动态扫描。通常，串行或并行查询在具有以下特征时才会成为 IM 动态扫描的候选：

-   访问大量 IMCU 或列
    
-   处理表中的所有行
    
-   属于 CPU 密集型
    

IM 动态扫描需要 Oracle Database Resource Manager（Resource Manager），当 `INMEMORY_SIZE` 大于 `0` 时它会自动启用。Resource Manager 决定何时以及如何使用轻量级线程。轻量级线程是数据库中优先级最低的操作，因为它们利用的是未使用的资源。

> 注意：
> 
> 要执行 IM 动态扫描，`CPU_COUNT` 必须大于或等于 `24`。

#### 2.4.3.2.3 IM 动态扫描的工作原理

Resource Manager 分配轻量级线程来并行化 IMCU 的扫描。

当数据库确定查询可以从 IM 动态扫描中获益时，它通常会按以下步骤进行：

1.  表扫描进程生成一个轻量级线程池。
    
2.  表扫描进程为每个必须扫描的 IMCU 创建一个单独的任务，然后将每个任务添加到任务队列中。
    
3.  Resource Manager 确定可以参与表扫描的线程数。
    
4.  活动线程从任务队列中拾取任务，表扫描进程则消费已完成任务的结果。
    

根据数据库负载，Resource Manager 会在查询运行期间持续调整活动轻量级线程的数量。如果 CPU 资源不可用，则表扫描进程将不使用轻量级线程来执行扫描。

下图演示了 `sales` 表中 12 个 IMCU 的 IM 动态扫描。

图 2-12 IM 动态扫描

![alt=图 2-12 的说明如下](.img/inmem_inmem_pb_001b.png)  
[“图 2-12 IM 动态扫描”的说明](img_text/inmem_pb_001b.zh.md)

在上图中，数据库主机有 8 个 CPU 内核。基于内部算法，Resource Manager 分配 4 个线程来协助表扫描进程。在此场景中，4 个 CPU 内核保持空闲，可供其他并发数据库操作使用。

### 2.4.3.3 IM 动态扫描的接口

IM 动态扫描是透明的，这意味着它们不需要更改应用程序，并且由 Resource Manager 自动控制。

IM 动态扫描需要 Resource Manager，当 `INMEMORY_SIZE` 大于 `0` 时它会自动启用。不需要特定的资源计划。

几个新的会话统计信息会跟踪 IM 动态扫描的使用情况。每个线程都会将跟踪数据写入单独的跟踪文件。

执行计划保持不变。下图显示了一个示例执行计划。

```
SQL> SELECT MAX(l_quantity) largest_order FROM lineitem;

LARGEST_ORDER
-------------
           50

Elapsed: 00:00:03.41

Execution Plan
----------------------------------------------------------
Plan hash value: 1885658499
-------------------------------------------------------------------------------------------
|Id| Operation                   | Name     |Rows| Bytes |Cost(%CPU)| Time  |Pstart| Pstop|
-------------------------------------------------------------------------------------------
|0| SELECT STATEMENT             |          |    1 |    3| 116K  (4)| 00:00:05 |    |     |
|1|  SORT AGGREGATE              |          |    1 |    3|          |          |    |     |
|2|   PARTITION RANGE ALL        |          | 600M |1716M| 116K  (4)| 00:00:05 |  1 |  84 |
|3|    TABLE ACCESS INMEMORY FULL| LINEITEM | 600M |1716M| 116K  (4)| 00:00:05 |  1 |  84 |
-------------------------------------------------------------------------------------------

NAME                                              VALUE
-------------------------------------------------------
IM scan CUs memcompress for query low              1147
IM scan bytes in-memory                      5.1790E+10
IM scan bytes uncompressed                   7.6722E+10
IM scan CUs columns accessed                       1147
IM scan rows                                  600037902
IM scan rows projected                               29
IM scan (dynamic) rows                        600037902
IM scan (dynamic) multi-threaded scans                1
IM scan (dynamic) tasks processed by thread        1146
```

请考虑该计划的特征：

1.  执行计划保持不变。
    
    请注意，该计划在第 3 步中未提及 IM 动态扫描。但是，在 SQL Monitor 报告中单击双筒望远镜图标会显示“Dynamic Scan Tasks on Thread”（线程上的动态扫描任务）。
    
2.  `IM scan (dynamic) multi-threaded scans` 非零，这意味着数据库使用了 IM 动态扫描。
    
3.  `IM scan CUs memcompress for query low` 表示 `lineitem` 表中存在 1147 个 IMCU。
    
4.  `IM scan (dynamic) tasks processed by thread` 表示并行处理的 IMCU 数量。
    
    该数字为 1146，小于 `IM scan CUs memcompress for query low` 中显示的总数 1147。数据库先在不并行的情况下分析第一个 IMCU，以确定并行化是否值得。由于答案是肯定的，数据库随后并行扫描剩余的 1146 个 IMCU。
    
5.  `IM scan (dynamic) rows` 和 `IM scan rows` 相等，这意味着线程检索了查询所需的所有行。
    

> 另请参阅：
> 
> -   [Oracle Database 管理员指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ADMIN-GUID-E8FABE8D-A781-49BB-B623-98F096DED239)，以了解有关 Resource Manager 的更多信息
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN-GUID-2FBC1B7E-9123-41DD-8178-96176260A639)，了解内存（In-Memory）统计信息的说明

# 2.5 CPU 体系结构：SIMD 向量处理

对于填充在 IM 列存储中的数据，数据库使用 SIMD（单指令多数据，single instruction, multiple data）处理。

SIMD 单元是一种处理器，它使单条指令能够将数据作为一个单元（称为**向量**）来处理，而不是用单独的指令来处理数据。例如，与其使用循环来执行四次加法运算，SIMD 可以将这四组数字加载到向量中并执行一次加法运算。SIMD 处理有时被称为**向量化（vectorization）**。

IM 列存储可最大化 CPU 能够加载到向量寄存器并进行求值的列条目数量。数据库不是逐个求值列中的每个条目，而是通过单条 CPU 指令对一组列值进行求值。SIMD 向量处理使数据库能够每秒扫描数十亿行。

例如，应用程序发出一个查询，以查找 `sales` 表中使用 `promo_id` 值 `9999` 的订单总数。`sales` 表驻留在 IM 列存储中。该查询首先只扫描 `sales.promo_id` 列，如下图所示：

图 2-13 SIMD 向量处理

![alt=图 2-13 的说明如下](.img/inmem_cncpt_vm_382.png)  
[“图 2-13 SIMD 向量处理”的说明](img_text/cncpt_vm_382.zh.md)

CPU 按如下方式求值数据：

1.  从 `promo_id` 列中将前 8 个值（数量因数据类型和压缩模式而异）加载到 SIMD 寄存器中，然后在单条指令中与值 `9999` 进行比较
    
2.  丢弃这些条目。
    
3.  将另外 8 个值加载到 SIMD 寄存器中，然后以这种方式继续，直到求值完所有条目。
    

## 2.5.1 SIMD 与 Oracle LOB

Oracle Database 18c 为涉及对特定 LOB 列执行 SQL 运算符的查询提供 SIMD 向量支持。

支持的性质取决于 LOB 的类型：

-   内联 LOB（Inline LOBs）
    
    IM 列存储为 IMCU 内的内联 LOB（小于 4 KB 的 LOB）提供连续存储。列式存储消除了从数据库缓冲区缓存组装 LOB 数据的开销，从而加快了查询处理速度。
    
-   非内联 LOB（Out-of-line LOBs）
    
    在这种情况下，IM 列存储只存储 LOB 定位符（40 字节）。非内联列无法从列式优化中获益。
    

上述规则有一个例外。IMEU 可以为定义为 LOB 数据类型的 JSON 列分配最多 32 KB 的连续存储。IMEU 以 [OSON](glossary.zh.md) 格式存储这些列，该格式可以通过 SIMD 处理提供更快的查询性能。

> 另请参阅：
> 
> [Oracle Database SecureFiles 和大对象开发人员指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ADLOB-GUID-1A2B0023-9EE8-48AF-AA76-171D1FC5C241)，以了解有关 LOB 的更多信息
