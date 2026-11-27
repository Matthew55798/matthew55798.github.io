## 使用 V$DB\_CACHE\_ADVICE 视图调整各个缓冲池

与默认缓冲池一样，可以使用 `V$DB_CACHE_ADVICE` 视图来帮助确定其他池的缓存大小。在估算出初始缓存大小并运行代表性工作负载之后，请针对要使用的池查询 `V$DB_CACHE_ADVICE` 视图。

有关使用 `V$DB_CACHE_ADVICE` 视图的详细信息，请参见“[使用 V$DB\_CACHE\_ADVICE 视图](tuning-database-buffer-cache.zh.md)”。

[示例 13-2](tuning-database-buffer-cache.zh.md) 显示了对该视图的查询，该查询从 `KEEP` 池查询数据：

示例 13-2 查询 KEEP 池的 V$DB\_CACHE\_ADVICE 视图

```
SELECT size_for_estimate, buffers_for_estimate, estd_physical_read_factor, 
       estd_physical_reads
  FROM V$DB_CACHE_ADVICE
 WHERE name = 'KEEP'
   AND block_size = (SELECT value FROM V$PARAMETER WHERE name = 'db_block_size')
   AND advice_status = 'ON';
```

## 计算各个缓冲池的缓冲池命中率

`V$SYSSTAT` 视图中的数据反映了一组统计信息中所有缓冲池的逻辑读取和物理读取。要分别确定各缓冲池的命中率，请查询 `V$BUFFER_POOL_STATISTICS` 视图。该视图维护每个池的逻辑读取和写入次数统计信息。

> 另请参阅：
> 
> -   “[计算缓冲区缓存命中率](tuning-database-buffer-cache.zh.md)”以了解有关计算命中率的详细信息
>     
> -   [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-1E914318-C648-4A72-9AA9-711F8CAA92FB) 以了解有关 `V$BUFFER_POOL_STATISTICS` 视图的详细信息

以下查询使用 `V$BUFFER_POOL_STATISTICS` 视图计算命中率。

示例 13-3 查询 V$BUFFER\_POOL\_STATISTICS 视图

```
SELECT name, physical_reads, db_block_gets, consistent_gets,
       1 - (physical_reads / (db_block_gets + consistent_gets)) "Hit Ratio"
  FROM V$BUFFER_POOL_STATISTICS;
```

## 检查缓冲区缓存使用模式

`V$BH` 视图显示当前驻留在 SGA 中的所有块的数据对象 ID。要确定哪些段在池中拥有许多缓冲区，请使用该视图检查缓冲区缓存使用模式。可以按照以下各节所述，检查所有段或特定段的缓冲区缓存使用模式：

-   [检查所有段的缓冲区缓存使用模式](tuning-database-buffer-cache.zh.md)
    
-   [检查特定段的缓冲区缓存使用模式](tuning-database-buffer-cache.zh.md)
    

### 检查所有段的缓冲区缓存使用模式

确定哪些段在池中拥有许多缓冲区的一种方法是：在给定时间查询缓冲区缓存中所有段的块数。根据缓冲区缓存的大小，这可能需要大量的排序空间。

[示例 13-4](tuning-database-buffer-cache.zh.md) 显示了一个对所有段计数块数的查询。

示例 13-4 查询所有段的块数

```
COLUMN object_name FORMAT A40
COLUMN number_of_blocks FORMAT 999,999,999,999

SELECT o.object_name, COUNT(*) number_of_blocks
  FROM DBA_OBJECTS o, V$BH bh
 WHERE o.data_object_id = bh.OBJD
   AND o.owner != 'SYS'
 GROUP BY o.object_Name
 ORDER BY COUNT(*);
```

该查询的输出可能如下所示：

```
OBJECT_NAME                              NUMBER_OF_BLOCKS
---------------------------------------- ----------------
OA_PREF_UNIQ_KEY                                        1
SYS_C002651                                             1
..
DS_PERSON                                              78
OM_EXT_HEADER                                         701
OM_SHELL                                            1,765
OM_HEADER                                           5,826
OM_INSTANCE                                        12,644
```

### 检查特定段的缓冲区缓存使用模式

确定哪些段在池中拥有许多缓冲区的另一种方法是：计算在给定时间内单个对象使用的缓冲区缓存的百分比。

要计算单个对象使用的缓冲区缓存的百分比：

1.  通过查询 `DBA_OBJECTS` 视图查找段的 Oracle Database 内部对象号：
    
    ```
    SELECT data_object_id, object_type
    FROM DBA_OBJECTS 
    WHERE object_name = UPPER('segment_name');
    ```
    
    由于两个对象可以具有相同的名称（如果它们是不同类型的对象），因此请使用 `OBJECT_TYPE` 列来标识感兴趣的对象。
    
2.  查找 `SEGMENT_NAME` 在缓冲区缓存中的缓冲区数：
    
    ```
    SELECT COUNT(*) buffers
    FROM V$BH
    WHERE objd = data_object_id_value;
    ```
    
    对于 `data_object_id_value`，请使用上一步中的 `DATA_OBJECT_ID` 值。
    
3.  查找数据库实例中的缓冲区数：
    
    ```
    SELECT name, block_size, SUM(buffers)
    FROM V$BUFFER_POOL
    GROUP BY name, block_size
    HAVING SUM(buffers) > 0;
    ```
    
4.  计算缓冲区数与缓冲区总数的比率，以获得 `SEGMENT_NAME` 当前使用的缓存百分比：
    
    ```
    % cache used by segment_name = [buffers(Step2)/total buffers(Step3)]
    ```
    

> 注：
> 
> 此方法仅适用于单个段。对于分区对象，请针对每个分区运行该查询。

## 配置 KEEP 池

`KEEP` 缓冲池的目的是将对象保留在内存中，从而避免 I/O 操作。内存中保留的每个对象都会产生一种权衡。将频繁访问的块保留在缓存中更为有利。避免在缓存中保留不常用的块，因为这会导致其他更活跃的块可用的空间减少。

如果应用程序中有某些段被频繁引用，请考虑将这些段中的块存储在 `KEEP` 缓冲池中。通常保留在 `KEEP` 池中的段是小型、频繁使用的引用表。要确定哪些表是候选表，请按照“[检查缓冲区缓存使用模式](tuning-database-buffer-cache.zh.md)”中所述，通过查询 `V$BH` 视图检查候选表的块数。

要配置 KEEP 池：

1.  计算 `KEEP` 缓冲池的大致大小。
    
    `KEEP` 缓冲池的大小取决于要保留在缓冲区缓存中的对象。要估算其大小，请将分配给该池的所有对象使用的块相加。
    
    如果对段收集了统计信息，请查询 `DBA_TABLES.BLOCKS` 和 `DBA_TABLES`.`EMPTY_BLOCKS` 以确定使用的块数。
    
2.  在不同时间获取两次系统性能快照。
    
    按照“[使用 V$DB\_CACHE\_ADVICE 视图调整各个缓冲池](tuning-database-buffer-cache.zh.md)”中所述，使用 `V$DB_CACHE_ADVICE` 视图查询每个快照中 `KEEP` 池的数据。
    
3.  从较早的值中减去较新的 `physical` `reads`（物理读取）、`block` `gets`（块获取）和 `consistent` `gets`（一致性获取）值，并使用结果计算命中率。
    
    缓冲池命中率 100% 可能并非最佳。通常，可以减小 `KEEP` 缓冲池的大小，同时仍保持足够高的命中率。将从 `KEEP` 缓冲池中移出的块分配给其他缓冲池。
    
4.  通过将 `DB_KEEP_CACHE_SIZE` 参数的值设置为所需大小，将内存分配给 `KEEP` 缓冲池。
    
    `KEEP` 池的内存不是默认池的子集。
    

> 注：
> 
> 如果对象的大小增大，则它可能不再适合 `KEEP` 缓冲池。缓存中的块将开始丢失。

## 配置 RECYCLE 池

可以为不希望保留在内存中的那些段所属的块配置 `RECYCLE` 缓冲池。`RECYCLE` 池的目的是保留很少扫描或不经常引用的段。如果应用程序随机访问一个非常大的对象的块，那么存储在缓冲池中的块在被老化淘汰之前被重用的可能性很小。无论缓冲池的大小如何（在可用物理内存量的限制下），情况都是如此。因此，该对象的块不需要被缓存；缓存缓冲区可以分配给其他对象。

不要过快地从内存中丢弃块。如果缓冲池太小，那么块可能会在事务或 SQL 语句完成执行之前从缓存中老化淘汰。例如，应用程序可能从表中选取一个值，使用该值处理一些数据，然后更新该记录。如果在 `SELECT` 语句之后从缓存中移除了该块，那么必须再次从磁盘读取该块才能执行更新。该块应在用户事务的持续期间保留。

要配置 RECYCLE 池：

-   通过将 `DB_RECYCLE_CACHE_SIZE` 参数的值设置为所需大小，将内存分配给 `RECYCLE` 缓冲池。
    
    `RECYCLE` 池的内存不是默认池的子集。
    

# 配置重做日志缓冲区

在缓冲区缓存中更改数据块的服务器进程会将重做数据生成到日志缓冲区。如果满足以下任一条件，日志写进程（LGWR）将开始将重做日志缓冲区中的条目复制到联机重做日志：

-   重做日志缓冲区至少满三分之一
    
-   服务器进程在执行 `COMMIT` 或 `ROLLBACK` 时通知 LGWR
    
-   数据库写进程（DBWR）通知 LGWR 执行此操作
    

当 LGWR 将重做日志缓冲区中的重做条目写入重做日志文件或磁盘时，用户进程可以将新条目复制到内存中已写入磁盘的条目之上，如下图所示。

图 13-2 重做日志缓冲区

![alt=图 13-2 的说明如下](.img/tgdba_figure_132_redo_log_buffer.png)  
[“图 13-2 重做日志缓冲区”的说明](img_text/figure_132_redo_log_buffer.zh.md)

LGWR 会尝试足够快地写入，以确保重做日志缓冲区中有空间容纳新条目，即使该缓冲区被频繁访问也是如此。较大的重做日志缓冲区更有可能为新条目留出空间，并且还使 LGWR 能够高效地处理重做记录。在具有大量更新的系统上，如果重做日志缓冲区太小，LGWR 将持续将重做刷新到磁盘，以使其保持三分之二的空余空间。

在处理器速度快而磁盘相对较慢的系统上，处理器可能会在重做日志写进程将一部分重做日志缓冲区移至磁盘所需的时间内填满重做日志缓冲区的其余部分。在这种情况下，较大的重做日志缓冲区可以暂时掩盖较慢磁盘的影响。或者，考虑改进以下任一情况：

-   检查点或归档过程
    
-   LGWR 的性能，方法是将所有联机日志移至快速原始设备
    

要提高重做日志缓冲区的性能，请确保您：

-   将批处理作业的提交操作合并执行，以便 LGWR 能够高效地写入重做日志条目
    
-   在加载大量数据时使用 `NOLOGGING` 操作
    

本节介绍如何配置重做日志缓冲区，并包含以下主题：

-   [调整重做日志缓冲区的大小](tuning-database-buffer-cache.zh.md)
    
-   [使用重做日志缓冲区统计信息](tuning-database-buffer-cache.zh.md)
    

## 调整重做日志缓冲区的大小

重做日志缓冲区的默认大小按如下方式计算：

```
MAX(0.5M, (128K * number of cpus))
```

插入、修改或删除大量数据的应用程序可能需要更改重做日志缓冲区的默认大小。Oracle 建议将重做日志缓冲区大小设置为至少 8 MB。对于使用闪回（flashback）功能且 SGA 为 4GB 或更高的数据库，请将其设置为至少 64 MB。如果使用 Oracle Data Guard 且采用异步重做传输，并且重做生成速率较高，则将其设置为至少 256 MB。

要确定重做日志缓冲区的大小是否太小，请按照“[使用重做日志缓冲区统计信息](tuning-database-buffer-cache.zh.md)”中所述监控重做日志缓冲区统计信息。还可以检查 `log` `buffer` `space` 等待事件是否是数据库实例等待时间中的重要因素。如果不是，则日志缓冲区的大小很可能已足够。

要调整重做日志缓冲区的大小：

-   通过将 `LOG_BUFFER` 初始化参数的值设置为所需大小，设置重做日志缓冲区的大小。
    
    该参数的值以字节表示。
    
    > 注：
    > 
    > 实例启动后无法修改重做日志缓冲区的大小。
    

## 使用重做日志缓冲区统计信息

`REDO` `BUFFER` `ALLOCATION` `RETRIES` 统计信息反映用户进程等待重做日志缓冲区空间的次数。可以使用 `V$SYSSTAT` 性能视图查询此统计信息。

应在应用程序运行期间的一段时间内监控 `redo buffer allocation retries` 统计信息。在一个时间间隔内，此统计信息的值应接近零。如果此值持续增大，则表示用户进程不得不等待重做日志缓冲区中有可用空间。该等待可能是由重做日志缓冲区太小或检查点引起的。在这种情况下，请考虑以下选项之一：

-   按照“[调整重做日志缓冲区的大小](tuning-database-buffer-cache.zh.md)”中所述增大重做日志缓冲区的大小
    
-   改进检查点或归档过程
    

[示例 13-5](tuning-database-buffer-cache.zh.md) 显示了对 `V$SYSSTAT` 视图查询此统计信息的示例。

示例 13-5 查询 V$SYSSTAT 视图

```
SELECT name, value
  FROM V$SYSSTAT
 WHERE name = 'redo buffer allocation retries';
```

# 配置数据库缓存模式

从 Oracle Database 12c 第 1 版（12.1.0.2）开始，有两种数据库缓存模式：以前版本的 Oracle Database 中使用的默认数据库缓存模式，以及此版本新增的强制全数据库缓存模式。在默认缓存模式下，当用户查询大表时，Oracle Database 并不总是缓存底层数据。在强制全数据库缓存模式下，Oracle Database 假定缓冲区缓存足够大，可以缓存整个数据库，并尝试缓存查询访问的所有块。

本节包含以下主题：

-   [默认数据库缓存模式](tuning-database-buffer-cache.zh.md)
    
-   [强制全数据库缓存模式](tuning-database-buffer-cache.zh.md)
    
-   [确定何时使用强制全数据库缓存模式](tuning-database-buffer-cache.zh.md)
    
-   [验证数据库缓存模式](tuning-database-buffer-cache.zh.md)
    

> 注：
> 
> 强制全数据库缓存模式从 Oracle Database 12c 第 1 版（12.1.0.2）开始可用。

## 默认数据库缓存模式

默认情况下，Oracle Database 在执行全表扫描时使用默认数据库缓存模式。在默认缓存模式下，当用户查询大表时，Oracle Database 并不总是缓存底层数据，因为这样做可能会从缓冲区缓存中移除更有用的数据。

如果 Oracle Database 实例确定缓冲区缓存中有足够的空间来缓存整个数据库，并且这样做是有益的，那么实例会自动将整个数据库缓存在缓冲区缓存中。

如果 Oracle Database 实例确定缓冲区缓存中没有足够的空间来缓存整个数据库，则：

-   仅当表大小小于缓冲区缓存大小的 2% 时，较小的表才会加载到内存中。
    
-   对于中型表，Oracle Database 会分析上次表扫描与缓冲区缓存老化时间戳之间的时间间隔。如果上次表扫描中重用的表的大小大于剩余缓冲区缓存大小，则缓存该表。
    
-   大型表通常不会加载到内存中，除非显式将表声明到 KEEP 缓冲池。
    

> 注：
> 
> 在默认缓存模式下，Oracle Database 实例不会在缓冲区缓存中缓存 `NOCACHE` LOB。

> 另请参阅：
> 
> [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT94672) 以了解有关默认数据库缓存模式的信息

## 强制全数据库缓存模式

随着向数据库添加更多内存，缓冲区缓存大小可能会持续增长。在某些情况下，缓冲区缓存的大小可能变得非常大，以至于整个数据库都可以装入内存。在执行全表扫描或访问 LOB 时，将整个数据库缓存到内存中的能力可以大幅提高数据库性能。

在强制全数据库缓存模式下，当数据库的大小小于数据库缓冲区缓存的大小时，Oracle Database 会将整个数据库缓存到内存中。所有数据文件，包括 `NOCACHE` LOB 和使用 SecureFiles 的 LOB，都会在访问时加载到缓冲区缓存中。

> 另请参阅：
> 
> -   [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT94675)
>     
> -   [Oracle Database Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN14235)

## 确定何时使用强制全数据库缓存模式

要提高表扫描和 LOB 数据访问的数据库性能，尤其是对于受 I/O 吞吐量或响应时间限制的工作负载，只要数据库缓冲区缓存的大小大于数据库的大小，就应考虑使用强制全数据库缓存模式。

在以下情况下考虑使用强制全数据库缓存模式：

-   逻辑数据库大小（或实际已用空间）小于 Oracle RAC 环境中每个数据库实例的单个缓冲区缓存。这也适用于非 Oracle RAC 数据库。
    
-   对于 Oracle RAC 环境中分区良好的工作负载（按实例访问），逻辑数据库大小小于所有数据库实例的缓冲区缓存总大小的 80%。
    
-   数据库使用 SGA\_TARGET 或 MEMORY\_TARGET。
    
-   需要缓存 `NOCACHE` LOB。除非使用强制全数据库缓存，否则 `NOCACHE` LOB 永远不会被缓存。
    

对于前三种情况，应定期监控系统性能，以验证性能数据是否符合预期。

当 Oracle RAC 数据库实例之一使用强制全数据库缓存模式时，Oracle RAC 环境中的所有其他数据库实例也将使用强制全数据库缓存模式。

在多租户环境中，强制全数据库缓存模式适用于整个容器数据库（CDB），包括其所有可插拔数据库（PDB）。

## 验证数据库缓存模式

默认情况下，Oracle Database 以默认数据库缓存模式运行。

要验证是否启用了强制全数据库缓存模式：

-   如下所示查询 `V$DATABASE` 视图：
    
    ```
    SELECT FORCE_FULL_DB_CACHING FROM V$DATABASE;
    ```
    
    如果查询返回 `YES` 值，则表示数据库上已启用强制全数据库缓存模式。如果查询返回 `NO` 值，则表示强制全数据库缓存模式已禁用，数据库处于默认数据库缓存模式。
    
    > 注：
    > 
    > 要启用强制全数据库缓存模式，请使用以下 `ALTER DATABASE` 命令：
    > 
    > ```
    > ALTER DATABASE FORCE FULL DATABASE CACHING;
    > ```
    

> 另请参阅：
> 
> -   [Oracle Database Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN14235) 以了解有关启用和禁用强制全数据库缓存模式的详细信息
>     
> -   [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN30047) 以了解有关 `V$DATABASE` 视图的详细信息
