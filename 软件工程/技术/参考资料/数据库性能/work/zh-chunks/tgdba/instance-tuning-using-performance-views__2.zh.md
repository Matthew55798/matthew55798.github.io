# 等待事件统计信息

`V$SESSION`、`V$SESSION_WAIT`、`V$SESSION_HISTORY`、`V$SESSION_EVENT` 和 `V$SYSTEM_EVENT` 视图提供了有关等待了哪些资源的信息，并且，如果配置参数 `TIMED_STATISTICS` 设置为 `true`，还提供每个资源被等待了多长时间的信息。

> 另请参阅：
> 
> -   有关 `STATISTICS_LEVEL` 设置的信息，请参见“[设置统计信息收集级别](instance-tuning-using-performance-views.zh.md)”
>     
> -   有关包含等待事件统计信息的 `V$` 视图的信息，请参见 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-03BFEEFB-1020-4F3F-8CF8-A23E7026684B)

在执行反应式性能调优（reactive performance tuning）时，请调查等待事件及相关的计时数据。列出的耗时最多的事件通常是性能瓶颈的强烈迹象。

以下视图包含同一数据的相关但不同的视图：

-   `V$SESSION` 列出每个当前会话的会话信息。它列出每个会话当前正在等待的事件，或上次等待的事件。此视图还包含有关阻塞会话、等待状态和等待时间的信息。
    
-   `V$SESSION_WAIT` 是一个当前状态视图。它列出每个会话当前正在等待的事件或上次等待的事件、等待状态和等待时间。
    
-   `V$SESSION_WAIT_HISTORY` 列出每个当前会话的最后 10 个等待事件及相关的等待时间。
    
-   `V$SESSION_EVENT` 列出每个会话等待事件的累计历史。会话退出后，该会话的等待事件统计信息将从此视图中删除。
    
-   `V$SYSTEM_EVENT` 列出自实例启动以来整个实例（即所有会话等待事件数据的汇总）等待的事件和时间。
    

由于 `V$SESSION_WAIT` 是一个当前状态视图，它包含的信息粒度也比 `V$SESSION_EVENT` 或 `V$SYSTEM_EVENT` 更细。它在三个参数列 `P1`、`P2` 和 `P3` 中包含当前事件的附加标识数据。

例如，`V$SESSION_EVENT` 可以显示会话 124（SID=124）在 `db` `file` `scattered` `read` 上有很多等待，但不显示是哪个文件和块号。然而，`V$SESSION_WAIT` 在 `P1` 中显示文件号，在 `P2` 中显示读取的块号，在 `P3` 中显示读取的块数（通过 `P1` 和 `P2` 可以确定等待事件发生在哪些段上）。

本节重点介绍使用 `V$SESSION_WAIT` 的示例。但是，Oracle 建议在一段时间间隔内捕获性能数据，并保留这些数据以进行性能和容量分析。这种形式的汇总数据由 AWR 从 `V$SYSTEM_EVENT` 视图中查询。

本章介绍最常见的等待事件，按区分大小写的字母顺序列出。还包括其他需要检查的事件相关数据。每个事件名称使用的大小写与 `V$SYSTEM_EVENT` 视图中出现的相同。

## 与以往版本相比等待事件统计信息的变更

从 Oracle Database 11g 开始，Oracle Database 累积等待事件的等待次数和超时次数的方式（例如在 `V$SYSTEM_EVENT` 视图中）与以往版本不同。对某些类型的资源（如队列（enqueue））的持续等待在内部被划分为一组较短的等待调用。在 Oracle Database 11g 之前的版本中，每次单独的内部等待调用都被计为一次单独的等待。从 Oracle Database 11g 开始，无论会话在等待期间经历了多少次内部超时，一次资源等待都记录为一次等待。

此项变更使 Oracle Database 能够显示更具代表性的等待次数，以及等待该资源所花费的准确总时间。超时现在指的是资源等待，而不是单独的内部等待调用。此项变更还影响平均等待时间和最大等待时间。例如，如果用户会话必须等待一个队列（enqueue），以便事务行锁更新表中的单一行，并且获取该队列需要 10 秒，则 Oracle Database 会将队列等待分解为 3 秒的等待调用。在此示例中，将有三次 3 秒的等待调用，随后是一次 1 秒的等待调用。然而，从会话的角度来看，对队列只有一次等待。

在 Oracle Database 11g 之前的版本中，`V$SYSTEM_EVENT` 视图将如下表示此等待场景：

-   `TOTAL_WAITS`：4 次等待（三次 3 秒等待，一次 1 秒等待）
    
-   `TOTAL_TIMEOUTS`：3 次超时（前三次等待超时，在最后一次等待期间获取队列）
    
-   `TIME_WAITED`：10 秒（4 次等待的时间总和）
    
-   `AVERAGE_WAIT`：2.5 秒
    
-   `MAX_WAIT`：3 秒
    

从 Oracle Database 11g 开始，此等待场景表示为：

-   `TOTAL_WAITS`：1 次等待（一次 10 秒等待）
    
-   `TOTAL_TIMEOUTS`：0 次超时（在资源等待期间获取队列）
    
-   TIME\_WAITED：10 秒（资源等待的时间）
    
-   `AVERAGE_WAIT`：10 秒
    
-   `MAX_WAIT`：10 秒
    

以下常见等待事件受此项变更影响：

-   队列等待（如 `enq: name - reason` 等待）
    
-   库缓存锁（library cache lock）等待
    
-   库缓存固定（library cache pin）等待
    
-   行缓存锁（row cache lock）等待
    

以下统计信息受此项变更影响：

-   等待次数
    
-   等待超时次数
    
-   平均等待时间
    
-   最大等待时间
    

以下视图受此项变更影响：

-   `V$EVENT_HISTOGRAM`
    
-   `V$EVENTMETRIC`
    
-   `V$SERVICE_EVENT`
    
-   `V$SERVICE_WAIT_CLASS`
    
-   `V$SESSION_EVENT`
    
-   `V$SESSION_WAIT`
    
-   `V$SESSION_WAIT_CLASS`
    
-   `V$SESSION_WAIT_HISTORY`
    
-   `V$SYSTEM_EVENT`
    
-   `V$SYSTEM_WAIT_CLASS`
    
-   `V$WAITCLASSMETRIC`
    
-   `V$WAITCLASSMETRIC_HISTORY`
    

> 另请参阅：
> 
> 有关 `V$SYSTEM_EVENT` 视图的说明，请参见 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-65909323-09BD-48D1-B573-FF64BFA82C9A)

## buffer busy waits

此等待表示缓冲区缓存（buffer cache）中有一些缓冲区被多个进程并发尝试访问。查询 `V$WAITSTAT` 以获取每类缓冲区的等待统计信息。存在 buffer busy waits 的常见缓冲区类别包括 `data` `block`、`segment` `header`、`undo` `header` 和 `undo` `block`。

请检查以下 `V$SESSION_WAIT` 参数列：

-   `P1`：文件 ID
    
-   `P2`：块 ID
    
-   `P3`：类 ID
    

原因

要确定可能的原因，首先查询 `V$SESSION` 以识别会话等待 `buffer` `busy` `waits` 时 `ROW_WAIT_OBJ#` 的值。例如：

```
SELECT row_wait_obj# 
  FROM V$SESSION 
 WHERE EVENT = 'buffer busy waits';
```

要识别被争用的对象和对象类型，请使用从 `V$SESSION` 返回的 `ROW_WAIT_OBJ#` 值查询 `DBA_OBJECTS`。例如：

```
SELECT owner, object_name, subobject_name, object_type
  FROM DBA_OBJECTS
 WHERE data_object_id = &row_wait_obj;
```

措施

所需采取的措施取决于被争用的块类别和实际的段。

段头

如果争用发生在段头上，那么这很可能是空闲列表（free list）争用。

本地管理表空间（locally managed tablespace）中的自动段空间管理（automatic segment-space management，ASSM）消除了指定 `PCTUSED`、`FREELISTS` 和 `FREELIST` `GROUPS` 参数的需要。如果可能，请从手动空间管理切换到自动段空间管理（ASSM）。

如果您无法使用 ASSM（例如，因为表空间使用数据字典空间管理（dictionary space management）），则以下信息是相关的。

空闲列表（free list）是空闲数据块的列表，通常包含段内几个不同区（extent）中的块。空闲列表由空闲空间尚未达到 PCTFREE 或已用空间已缩减到 PCTUSED 以下的块组成。使用 `FREELISTS` 参数指定进程空闲列表的数量。`FREELISTS` 的默认值为 1。最大值取决于数据块大小。

要查找该段的空闲列表当前设置，请运行以下命令：

```
SELECT SEGMENT_NAME, FREELISTS
  FROM DBA_SEGMENTS
 WHERE SEGMENT_NAME = segment name
   AND SEGMENT_TYPE = segment type;
```

设置空闲列表，或增加空闲列表的数量。如果增加更多空闲列表不能缓解问题，则使用空闲列表组（即使在单实例中也能产生效果）。如果使用 Oracle RAC，请确保每个实例都有自己的空闲列表组。

> 另请参阅：
> 
> 有关自动段空间管理、空闲列表、`PCTFREE` 和 `PCTUSED` 的信息，请参见 [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT-GUID-13CE5EDA-8C66-4CA0-87B5-4069215A368D)

数据块

如果争用发生在表或索引上（而不是段头）：

-   检查右侧索引（right-hand index）。这些索引会被许多进程在同一位置插入。例如，那些使用序列号生成器生成键值的索引。
    
-   考虑使用 ASSM、全局哈希分区索引（global hash partitioned index），或增加空闲列表，以避免多个进程尝试插入到同一块。
    

撤销头

对于回滚段（rollback segment）头的争用：

-   如果您未使用自动撤销管理（automatic undo management），则添加更多回滚段。
    

撤销块

对于回滚段块的争用：

-   如果您未使用自动撤销管理，则考虑增大回滚段的大小。
    

## db file scattered read

此事件表示用户进程正在将缓冲区读入 SGA 缓冲区缓存，并等待物理 I/O 调用返回。`db file scattered read` 发出分散读（scattered read）以将数据读入多个不连续的内存位置。分散读通常是多块读（multiblock read）。除了全表扫描之外，它也可能发生在（索引的）快速全扫描（fast full scan）期间。

`db` `file` `scattered` `read` 等待事件标识正在发生全扫描。当对缓冲区缓存执行全扫描时，读取的块被读入彼此物理上不相邻的内存位置。此类读取称为分散读调用（scattered read call），因为块分散在整个内存中。这就是相应的等待事件被称为“db file scattered read”的原因。由于对缓冲区缓存进行全扫描而产生的多块（最多 `DB_FILE_MULTIBLOCK_READ_COUNT` 个块）读取会显示为对“db file scattered read”的等待。

请检查以下 `V$SESSION_WAIT` 参数列：

-   `P1`：绝对文件号
    
-   `P2`：正在读取的块
    
-   `P3`：块数（应大于 1）
    

措施

在健康的系统上，物理读等待应该是除空闲等待之外最大的等待。但是，还要考虑在应执行小型索引访问的操作型（OLTP）系统上是否存在直接读等待（表示带并行查询的全表扫描）或 `db` `file` `scattered` `read` 等待。

可能表明系统 I/O 负载过高的其他情况包括：

-   缓冲区缓存命中率不佳
    
-   对于响应时间不佳的用户，这些等待事件累积了大部分等待时间
    

管理过多的 I/O

有几种方法可以处理过多的 I/O 等待。按有效性排序，如下所示：

-   通过 SQL 调优减少 I/O 活动。
    
-   通过管理工作负载来减少执行 I/O 的需求。
    
-   使用 `DBMS_STATS` 包收集系统统计信息，使查询优化器能够准确地为使用全扫描的可能访问路径估算成本。
    
-   使用自动存储管理（Automatic Storage Management）。
    
-   添加更多磁盘以减少每个磁盘的 I/O 数量。
    
-   通过在现有磁盘之间重新分配 I/O 来缓解 I/O 热点。
    

首先应采取的措施是寻找减少 I/O 的机会。检查正在等待这些事件的会话所运行的 SQL 语句，以及从 `V$SQLAREA` 中导致高物理 I/O 的语句。可能对导致过多 I/O 的执行计划产生不利影响的因素包括：

-   优化不当的 SQL
    
-   缺少索引
    
-   表的高并行度（使优化器偏向于扫描）
    
-   缺乏供优化器使用的准确统计信息
    
-   将 `DB_FILE_MULTIBLOCK_READ_COUNT` 初始化参数的值设置得过高，这会偏向于全扫描
    

I/O 分布不足

除了减少 I/O 之外，还要检查文件在磁盘上的 I/O 分布。I/O 是否均匀分布在磁盘上，还是某些磁盘上存在热点？磁盘数量是否足以满足数据库的 I/O 需求？

查看数据库的总 I/O 操作（读和写），并将这些操作与使用的磁盘数量进行比较。请记住要包括 LGWR 和 ARCH 进程的 I/O 活动。

查找等待 I/O 的会话所执行的 SQL 语句

使用以下查询确定在某个时间点哪些会话正在等待 I/O：

```
SELECT SQL_ADDRESS, SQL_HASH_VALUE
  FROM V$SESSION 
 WHERE EVENT LIKE 'db file%read';
```

查找需要 I/O 的对象

要确定可能的原因，首先查询 `V$SESSION` 以识别会话等待 `db` `file` `scattered` `read` 时 `ROW_WAIT_OBJ#` 的值。例如：

```
SELECT row_wait_obj# 
  FROM V$SESSION 
 WHERE EVENT = 'db file scattered read';
```

要识别被争用的对象和对象类型，请使用从 `V$SESSION` 返回的 `ROW_WAIT_OBJ#` 值查询 `DBA_OBJECTS`。例如：

```
SELECT owner, object_name, subobject_name, object_type
  FROM DBA_OBJECTS
 WHERE data_object_id = &row_wait_obj;
```

## db file sequential read

此事件表示用户进程正在将缓冲区读入 SGA 缓冲区缓存，并等待物理 I/O 调用返回。顺序读（sequential read）是单块读（single-block read）。

单块 I/O 通常是使用索引的结果。极少数情况下，全表扫描调用可能会因区边界或缓冲区缓存中已存在的缓冲区而被截断为单块调用。这些等待也会显示为 `db file sequential read`。

请检查以下 `V$SESSION_WAIT` 参数列：

-   `P1`：绝对文件号
    
-   `P2`：正在读取的块
    
-   `P3`：块数（应为 1）
    
    > 另请参阅：
    > 
    > 有关管理过多的 I/O、I/O 分布不足以及查找导致 I/O 的 SQL 和执行 I/O 的段的信息，请参见“[db file scattered read](instance-tuning-using-performance-views.zh.md)”。
    

措施

在健康的系统上，物理读等待应该是除空闲等待之外最大的等待。但是，还要考虑在大型数据仓库上是否存在 `db` `file` `sequential` `reads`，这种系统通常应主要看到带并行查询的全表扫描。

下图显示了这些等待事件之间的差异：

-   `db` `file` `sequential` `read`（单块读入一个 SGA 缓冲区）
    
-   `db` `file` `scattered` `read`（多块读入多个不连续的 SGA 缓冲区）
    
-   `direct` `read`（单块或多块读入 PGA，绕过 SGA）
    

图 10-1 分散读、顺序读和直接路径读

![alt=图 10-1 的说明如下](.img/tgdba_figure_101_scattered_read_sequential_read_and_direct_path_read.png)  
[“图 10-1 分散读、顺序读和直接路径读”的说明](img_text/figure_101_scattered_read_sequential_read_and_direct_path_read.zh.md)

## direct path read and direct path read temp

当会话直接从磁盘将缓冲区读入 PGA（而不是 SGA 中的缓冲区缓存）时，它会等待此事件。如果 I/O 子系统不支持异步 I/O，则每次等待都对应一个物理读请求。

如果 I/O 子系统支持异步 I/O，则进程可以将发出读请求与处理 PGA 中已有的块重叠进行。当进程尝试访问 PGA 中尚未从磁盘读取的块时，它会发出等待调用并更新此事件的统计信息。因此，等待次数不一定与读请求数相同（不同于 `db` `file` `scattered` `read` 和 `db` `file` `sequential` `read`）。

请检查以下 `V$SESSION_WAIT` 参数列：

-   `P1`：读调用的 File\_id
    
-   `P2`：读调用的起始 block\_id
    
-   `P3`：读调用中的块数
    

原因

此情况发生在以下情形中：

-   排序太大而无法放入内存，部分排序数据被直接写出到磁盘。这些数据稍后使用直接读读回。
    
-   使用并行执行服务器（parallel execution server）扫描数据。
    
-   服务器进程处理缓冲区的速度快于 I/O 系统返回缓冲区的速度。这可能表明 I/O 系统过载。
    

措施

`file_id` 显示读取是针对 `TEMP` 表空间中的对象（排序到磁盘）还是由并行执行服务器进行的全表扫描。此等待是大型数据仓库站点最大的等待。但是，如果工作负载不是决策支持系统（Decision Support System，DSS）工作负载，则请检查为什么会发生此情况。

排序到磁盘

检查正在经历等待的会话当前运行的 SQL 语句，以了解导致排序的原因。查询 `V$TEMPSEG_USAGE` 以查找生成排序的 SQL 语句。还要查询该会话的 `V$SESSTAT` 统计信息以确定排序的大小。看看是否可以通过调优 SQL 语句来减少排序。如果 `WORKAREA_SIZE_POLICY` 为 `MANUAL`，则考虑为系统（如果排序不太大）或为单个进程增大 `SORT_AREA_SIZE`。如果 `WORKAREA_SIZE_POLICY` 为 `AUTO`，则调查是否要增大 `PGA_AGGREGATE_TARGET`。

全表扫描

如果表定义了较高的并行度，则此设置可能会使优化器偏向于使用带并行执行服务器的全表扫描。检查使用直接路径读（direct path read）读取的对象。如果全表扫描是工作负载的合理组成部分，则确保 I/O 子系统足以满足该并行度。如果您尚未使用磁盘条带化（disk striping）或 Oracle 自动存储管理（Oracle Automatic Storage Management，Oracle ASM），请考虑使用。

哈希区大小

对于需要哈希连接（hash join）的查询计划，`HASH_AREA_SIZE` 过小可能导致过多的 I/O。如果 `WORKAREA_SIZE_POLICY` 为 `MANUAL`，则考虑为系统或为单个进程增大 `HASH_AREA_SIZE`。如果 `WORKAREA_SIZE_POLICY` 为 `AUTO`，则调查是否要增大 `PGA_AGGREGATE_TARGET`。

> 另请参阅：
> 
> -   在“[db file scattered read](instance-tuning-using-performance-views.zh.md)”一节中“管理过多的 I/O”

## direct path write and direct path write temp

当进程直接从 PGA 写出缓冲区（而不是由 DBWR 从缓冲区缓存写出）时，进程会等待此事件以等待写调用完成。可以执行直接路径写（direct path write）的操作包括磁盘上的排序、并行 DML 操作、直接路径 `INSERT`、并行 create table as select 以及某些 LOB 操作。

与直接路径读一样，如果 I/O 子系统支持异步写，则等待次数与发出的写调用数不同。如果会话已处理完 PGA 中的所有缓冲区，并且在 I/O 请求完成之前无法继续工作，则会话会等待。

> 另请参阅：
> 
> 有关直接路径插入（direct-path insert）的信息，请参见 [Oracle Database Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN01509)

请检查以下 `V$SESSION_WAIT` 参数列：

-   `P1`：写调用的 File\_id
    
-   `P2`：写调用的起始 block\_id
    
-   `P3`：写调用中的块数
    

原因

这发生在以下情形中：

-   排序太大而无法放入内存并被写入磁盘
    
-   发出并行 DML 以创建/填充对象
    
-   直接路径加载
    

措施

对于大型排序，请参见“排序到磁盘”。

对于并行 DML，请检查磁盘间的 I/O 分布，并确保 I/O 子系统的配置足以满足并行度。
