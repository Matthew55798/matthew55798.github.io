本章介绍如何调优数据库缓冲区缓存（database buffer cache）。如果您正在使用自动内存管理（automatic memory management）来管理系统上的数据库内存，则无需手动调优本章所述的各内存缓存。

本章包含以下主题：

-   [关于数据库缓冲区缓存（Database Buffer Cache）](tuning-database-buffer-cache.zh.md)
    
-   [配置数据库缓冲区缓存（Database Buffer Cache）](tuning-database-buffer-cache.zh.md)
    
-   [配置多个缓冲池（Buffer Pool）](tuning-database-buffer-cache.zh.md)
    
-   [配置重做日志缓冲区（Redo Log Buffer）](tuning-database-buffer-cache.zh.md)
    
-   [配置数据库缓存模式（Database Caching Mode）](tuning-database-buffer-cache.zh.md)
    

# 关于数据库缓冲区缓存（Database Buffer Cache）

对于多种类型的操作，Oracle 数据库都使用缓冲区缓存（buffer cache）来存储从磁盘读取的数据块。对于特定操作（例如排序和并行读取），Oracle 数据库会绕过缓冲区缓存。

为有效使用数据库缓冲区缓存，请对应用程序的 SQL 语句进行调优，以避免不必要的资源消耗。为实现这一目标，请验证频繁执行的 SQL 语句和执行大量缓冲区获取（buffer get）的 SQL 语句是否已得到良好调优。

使用并行查询时，可考虑将数据库配置为使用数据库缓冲区缓存，而不是执行到程序全局区（PGA）的直接读取。当系统拥有大量内存时，此配置可能较为合适。

> 另请参阅：
> 
> -   [Oracle Database SQL Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TGSQL-GUID-B653E5F3-F078-4BBC-9516-B892960046A2)（Oracle 数据库 SQL 调优指南），了解有关 SQL 语句调优的信息
>     
> -   [Oracle Database VLDB and Partitioning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=VLDBG010)（Oracle 数据库 VLDB 和分区指南），了解有关并行执行的信息

# 配置数据库缓冲区缓存（Database Buffer Cache）

在配置新的数据库实例时，无法预先得知缓冲区缓存的正确大小。通常，数据库管理员会先对缓存大小做出初步估计，然后在实例上运行具有代表性的工作负载（workload），并检查相关统计信息，以判断缓存是配置不足还是配置过度。

本节介绍如何配置数据库缓冲区缓存。如果您正在使用自动共享内存管理（automatic shared memory management）来配置共享全局区（SGA），则无需按本节所述手动调优数据库缓冲区缓存。

本节包含以下主题：

-   [使用 V$DB\_CACHE\_ADVICE 视图](tuning-database-buffer-cache.zh.md)
    
-   [计算缓冲区缓存命中率（buffer cache hit ratio）](tuning-database-buffer-cache.zh.md)
    
-   [解读缓冲区缓存命中率（buffer cache hit ratio）](tuning-database-buffer-cache.zh.md)
    
-   [增加分配给数据库缓冲区缓存的内存](tuning-database-buffer-cache.zh.md)
    
-   [减少分配给数据库缓冲区缓存的内存](tuning-database-buffer-cache.zh.md)
    

## 使用 V$DB\_CACHE\_ADVICE 视图

`V$DB_CACHE_ADVICE` 视图显示一系列潜在缓冲区缓存大小的模拟未命中率（miss rate）。该视图通过提供可预测每种潜在缓存大小的物理读取（physical read）次数的信息，来帮助确定缓存大小。该数据还包括物理读取因子（physical read factor），它表示如果将缓冲区缓存调整到给定大小，当前物理读取次数预计将变化的倍数。

但是，在 Oracle 数据库中，物理读取并不一定表示磁盘读取，因为物理读取可以通过从文件系统缓存中读取来完成。因此，在缓存中成功找到数据块的概率与缓存大小之间的关系并不总是一条平滑的曲线。在确定缓冲池大小时，应避免使用那些对缓存命中率（cache hit ratio）没有贡献（或贡献甚微）的额外缓冲区。

下图说明了物理 I/O 比率与缓冲区缓存大小之间的关系。

图 13-1 物理 I/O 比率与缓冲区缓存大小

![alt=图 13-1 的说明如下](../.img/tgdba_figure_131_physical_io_ratio_and_buffer_cache_size.png)  
["图 13-1 物理 I/O 比率与缓冲区缓存大小"的说明](img_text/figure_131_physical_io_ratio_and_buffer_cache_size.zh.md)

对如上图所示的示例进行分析，可以得出以下观察结论：

-   随着缓冲区数量的增加，物理 I/O 比率随之下降。
    
-   如曲线中的虚线所示，A 点与 B 点之间以及 B 点与 C 点之间的物理 I/O 下降并不平滑。
    
-   从 A 点增加到 B 点的收益远高于从 B 点增加到 C 点的收益。
    
-   随着缓冲区数量的增加，增加缓冲区所带来的收益会逐渐减少。
    

使用此顾问视图（advisory view）会产生一定的开销。启用顾问功能后，由于需要进行额外的簿记（bookkeeping）工作，CPU 使用率会略有增加。为减少簿记工作带来的 CPU 和内存开销，Oracle 数据库使用抽样（sampling）来收集缓存顾问统计信息。如果某个缓冲池中的缓冲区数量本身较少，则不使用抽样。

要使用 V$DB\_CACHE\_ADVICE 视图，请执行以下步骤：

1.  将 `DB_CACHE_ADVICE` 初始化参数的值设置为 `ON`。
    
    这将启用顾问视图。`DB_CACHE_ADVICE` 参数是动态的，因此可以动态地启用和禁用顾问功能，以便您针对特定的工作负载收集顾问数据。
    
2.  在数据库实例上运行具有代表性的工作负载。
    
    在查询 `V$DB_CACHE_ADVICE` 视图之前，请等待工作负载趋于稳定。
    
3.  查询 `V$DB_CACHE_ADVICE` 视图。
    

以下示例展示了对此视图的查询，该查询针对各种缓存大小返回默认缓冲池的预测 I/O 需求。

```
COLUMN size_for_estimate          FORMAT 999,999,999,999 heading 'Cache Size (MB)'
COLUMN buffers_for_estimate       FORMAT 999,999,999 heading 'Buffers'
COLUMN estd_physical_read_factor  FORMAT 999.90 heading 'Estd Phys|Read Factor'
COLUMN estd_physical_reads        FORMAT 999,999,999 heading 'Estd Phys| Reads'

SELECT size_for_estimate, buffers_for_estimate, estd_physical_read_factor,
       estd_physical_reads
FROM   V$DB_CACHE_ADVICE
WHERE  name = 'DEFAULT'
  AND  block_size = (SELECT value FROM V$PARAMETER WHERE name = 'db_block_size')
  AND  advice_status = 'ON';
```

该查询的输出可能如下所示：

```
Estd Phys    Estd Phys
 Cache Size (MB)      Buffers Read Factor        Reads
---------------- ------------ ----------- ------------
              30        3,802       18.70  192,317,943      10% of Current Size 
              60        7,604       12.83  131,949,536
              91       11,406        7.38   75,865,861
             121       15,208        4.97   51,111,658
             152       19,010        3.64   37,460,786
             182       22,812        2.50   25,668,196
             212       26,614        1.74   17,850,847
             243       30,416        1.33   13,720,149
             273       34,218        1.13   11,583,180
             304       38,020        1.00   10,282,475      Current Size 
             334       41,822         .93    9,515,878
             364       45,624         .87    8,909,026
             395       49,426         .83    8,495,039
             424       53,228         .79    8,116,496
             456       57,030         .76    7,824,764
             486       60,832         .74    7,563,180
             517       64,634         .71    7,311,729
             547       68,436         .69    7,104,280
             577       72,238         .67    6,895,122
             608       76,040         .66    6,739,731      200% of Current Size
```

在此示例中，输出显示：如果缓存大小为 212 MB 而非当前的 304 MB，则估计的物理读取次数将增加 1.74 倍，即增加 74%。因此，不建议将缓存大小减小到 212 MB。

但是，将缓存大小增加到 334 MB 可能会使读取次数减少至原来的 0.93 倍，即减少 7%。如果系统上还有 30 MB 的可用内存，且 `SGA_MAX_SIZE` 参数的值允许进行此增量调整，则建议将默认缓冲池缓存大小增加到 334 MB。

## 计算缓冲区缓存命中率（buffer cache hit ratio）

缓冲区缓存命中率（buffer cache hit ratio）用于衡量请求的数据块在无需访问磁盘的情况下从缓冲区缓存中找到的频率。该比率使用从 `V$SYSSTAT` 性能视图中选取的数据计算得出。使用缓冲区缓存命中率可以验证 `V$DB_CACHE_ADVICE` 视图预测的物理 I/O。

[表 13-1](tuning-database-buffer-cache.zh.md) 列出了用于计算缓冲区缓存命中率的 `V$SYSSTAT` 视图中的统计信息。

表 13-1 用于计算缓冲区缓存命中率的统计信息

| 统计信息                    | 说明                                                                        |
| ---------------------------- | ---------------------------------------------------------------------------------- |
| `consistent gets from cache` | 从缓冲区缓存中请求对某个数据块进行一致性读取（consistent read）的次数。 |
| `db block gets from cache`   | 从缓冲区缓存中请求 `CURRENT` 数据块的次数。             |
| `physical reads cache`       | 从磁盘读入缓冲区缓存的数据块总数。                      |

[示例 13-1](tuning-database-buffer-cache.zh.md) 展示了对此视图的查询。

示例 13-1 查询 V$SYSSTAT 视图

```
SELECT name, value
FROM V$SYSSTAT
WHERE name IN ('db block gets from cache', 'consistent gets from cache', 
'physical reads cache');
```

在此示例中，通过直接使用从 `V$SYSSTAT` 视图中选取的值（而非某个时间间隔内的值）来简化查询。建议在应用程序运行期间计算这些统计信息在一个时间间隔内的增量（delta），然后使用这些增量值来确定缓冲区缓存命中率。有关在一个时间间隔内收集统计信息的信息，请参阅[自动性能诊断（Automatic Performance Diagnostics）](automatic-performance-diagnostics.zh.md) 。

使用该查询输出中的值，通过以下公式计算缓冲区缓存的命中率：

```
1 - (('physical reads cache') / ('consistent gets from cache' + 
'db block gets from cache'))
```

> 另请参阅：
> 
> [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-250136E5-E07E-4A78-9F67-28C0D3C6E922)（Oracle 数据库参考），了解有关 `V$SYSSTAT` 视图的信息

## 解读缓冲区缓存命中率（buffer cache hit ratio）

在决定是增加还是减小缓冲区缓存大小之前，应首先检查缓冲区缓存命中率。

较低的缓存命中率并不一定意味着增加缓冲区缓存大小会提高性能。此外，较高的缓存命中率也可能错误地表明缓冲区缓存的大小对于当前工作负载而言已经足够。

要解读缓冲区缓存命中率，请考虑以下因素：

-   通过单次扫描（single pass）完成处理或优化 SQL 语句，避免重复扫描频繁访问的数据。
    
    重复扫描同一张大表或索引会人为地抬高原本偏低的缓存命中率。请检查缓冲区获取次数较多的频繁执行的 SQL 语句，以确保这些 SQL 语句的执行计划（execution plan）是最优的。
    
-   通过在客户端程序或中间层（middle tier）中缓存频繁访问的数据，避免重复查询相同的数据。
    
-   在运行 OLTP 应用程序的大型数据库中，许多行只会被访问一次（或从未被访问）。因此，在使用之后将数据块保留在内存中没有任何意义。
    
-   不要持续不断地增加缓冲区缓存大小。
    
    如果数据库正在执行全表扫描（full table scan）或不使用缓冲区缓存的操作，那么持续增加缓冲区缓存大小不会产生任何效果。
    
-   当发生大型全表扫描时，要考虑命中率偏低的情况。
    
    在长时间的全表扫描期间访问的数据库块会被放置在最近最少使用（LRU）列表的尾部，而不是列表的头部。因此，这些数据块比执行索引查找或小表扫描时读取的数据块老化（age out）得更快。
    
    > 注意：
    > 
    > 短表扫描（short table scan）是指对低于特定大小阈值（size threshold）的表执行的扫描。小表（small table）的定义是缓冲区缓存的 2% 与 20 两者中的较大值。
    

## 增加分配给数据库缓冲区缓存的内存

如果缓存命中率较低，并且您的应用程序已经过调优以避免执行全表扫描，则可考虑增加缓冲区缓存的大小。如有可能，请动态调整缓冲池大小，而不是通过关闭实例来完成此更改。

要增加数据库缓冲区缓存的大小，请执行以下步骤：

1.  将 `DB_CACHE_ADVICE` 初始化参数的值设置为 `ON`。
    
2.  等待缓冲区缓存统计信息趋于稳定。
    
3.  按照"[使用 V$DB\_CACHE\_ADVICE 视图](tuning-database-buffer-cache.zh.md)"中所述，检查 `V$DB_CACHE_ADVICE` 视图中的顾问数据，以确定显著减少所执行的物理 I/O 量所需的下一增量。
    
4.  如果可以在不导致系统分页（page）的情况下将所需的额外内存分配给缓冲区缓存，则分配此内存。
    
5.  要增加分配给缓冲区缓存的内存量，请增大 `DB_CACHE_SIZE` 初始化参数的值。
    
    `DB_CACHE_SIZE` 参数指定数据库标准块大小（block size）的默认缓存的大小。要创建和使用块大小不同于数据库标准块大小的表空间（例如用于可传输表空间（transportable tablespace）），请为所使用的每种块大小配置单独的缓存。使用 `DB_nK_CACHE_SIZE` 参数配置所需的非标准块大小（其中 `n` 为 2、4、8、16 或 32，且不是标准块大小）。
    

> 注意：
> 
> -   无论缓存是默认的标准块大小缓存、`KEEP` 缓存或 `RECYCLE` 缓存，还是非标准块大小缓存，选择缓存大小的过程都是相同的。
>     
> -   当缓存大小发生显著调整（超过 20%）时，旧的缓存顾问值将被丢弃，缓存顾问将设置为新的大小。否则，将通过现有值的插值（interpolation）将旧的缓存顾问值调整为新的大小。

> 另请参阅：
> 
> 有关 `DB_nK_CACHE_SIZE` 参数的更多信息，请参阅：
> 
> -   [Oracle Database Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN-GUID-A789CECE-226C-4280-8BC4-39F064036965)（Oracle 数据库管理员指南）
>     
> -   [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-025ECEB2-E535-49D2-9721-268E3925FE09)（Oracle 数据库参考）

## 减少分配给数据库缓冲区缓存的内存

如果缓存命中率较高，则缓冲区缓存很可能足以存储最频繁访问的数据。如果情况确实如此，并且有其他内存结构需要内存，则可考虑减小缓冲区缓存的大小。

要减小数据库缓冲区缓存的大小，请执行以下步骤：

1.  按照"[使用 V$DB\_CACHE\_ADVICE 视图](tuning-database-buffer-cache.zh.md)"中所述，检查 `V$DB_CACHE_ADVICE` 视图中的顾问数据，以确定减小缓冲区缓存大小是否会显著增加物理 I/O 次数。
    
2.  要减少分配给缓冲区缓存的内存量，请减小 `DB_CACHE_SIZE` 初始化参数的值。
    

# 配置多个缓冲池（Buffer Pool）

对于大多数系统，单个默认缓冲池（buffer pool）通常就足够了。但是，对应用程序缓冲池有深入了解的数据库管理员可以从配置多个缓冲池中获益。

对于访问模式（access pattern）非典型的段（segment），可考虑将这些段的数据块存储在两个独立的缓冲池中：`KEEP` 池和 `RECYCLE` 池。如果某个段被持续访问（有时称为热段（hot））或很少被访问（例如每天仅被批处理作业访问一次的大型段），则该段的访问模式可能属于非典型。

使用多个缓冲池可以解决这些不规则问题。您可以使用 `KEEP` 池将频繁访问的段保留在缓冲区缓存中，并使用 `RECYCLE` 池防止对象占用缓冲区缓存中不必要的空间。当对象与缓冲区缓存关联时，该对象的所有数据块都会被放置在该缓存中。Oracle 数据库为未分配给特定缓冲池的对象维护一个 `DEFAULT` 缓冲池。默认缓冲池的大小由 `DB_CACHE_SIZE` 初始化参数决定。每个缓冲池都使用相同的 LRU 替换策略。例如，如果 `KEEP` 池不够大，无法存储分配给它的所有段，那么最旧的数据块就会从缓存中老化（age out）出去。

通过将对象分配到合适的缓冲池，您可以：

-   减少或消除 I/O
    
-   将对象隔离或限制在单独的缓存中
    

本节介绍如何配置多个缓冲池，并包含以下主题：

-   [使用多个缓冲池的注意事项](tuning-database-buffer-cache.zh.md)
    
-   [使用多个缓冲池](tuning-database-buffer-cache.zh.md)
    
-   [针对单个缓冲池使用 V$DB\_CACHE\_ADVICE 视图](tuning-database-buffer-cache.zh.md)
    
-   [计算单个缓冲池的缓冲池命中率](tuning-database-buffer-cache.zh.md)
    
-   [检查缓冲区缓存使用模式](tuning-database-buffer-cache.zh.md)
    
-   [配置 KEEP 池](tuning-database-buffer-cache.zh.md)
    
-   [配置 RECYCLE 池](tuning-database-buffer-cache.zh.md)
    

## 使用多个缓冲池的注意事项

使用多个缓冲池时，请考虑以下注意事项：

-   [大型段的随机访问](tuning-database-buffer-cache.zh.md)
    
-   [Oracle 真实应用集群（Real Application Clusters）实例](tuning-database-buffer-cache.zh.md)
    

### 大型段的随机访问

当通过大型或无界索引范围扫描（index range scan）访问非常大的段（与缓冲区缓存大小相比）时，LRU 老化方法可能会出现问题。任何在非顺序物理读取（nonsequential physical read）中占相当大比例（超过 10%）的单个段都可以被视为非常大。对大型段的随机读取可能会导致包含其他段数据的缓冲区从缓存中老化出去。大型段最终会占用缓冲区缓存的很大一部分，但它并不能从缓存中获益。

非常频繁访问的段不会受到大型段读取的影响，因为它们的缓冲区被频繁加热（warm），不会从缓冲区缓存中老化出去。但是，该问题会影响那些访问频率不足以在大型段读取引起的缓冲区老化中存活的温热段（warm segment）。解决此问题有三种方案：

-   如果被访问的对象是索引，请确定该索引是否具有选择性（selective）。如果不是，请调优 SQL 语句以使用更具选择性的索引。
    
-   如果 SQL 语句已经过调优，请将大型段移入单独的 `RECYCLE` 缓存，使其不影响其他段。`RECYCLE` 缓存应小于 `DEFAULT` 缓冲池，并且应更快地重用缓冲区。
    
-   或者，可考虑将较小的温热段移入一个不用于大型段的单独 `KEEP` 缓存。请调整 `KEEP` 缓存的大小，以最大限度减少缓存中的未命中（miss）。您可以通过将查询访问的段存储在 `KEEP` 缓存中，确保它们不会老化出去，从而使特定查询的响应时间（response time）更具可预测性。
    

### Oracle 真实应用集群（Real Application Clusters）实例

在 Oracle 真实应用集群（Oracle RAC）环境中，可考虑为每个数据库实例创建多个缓冲池。不必为数据库的每个实例定义相同的缓冲池集合。不同实例之间的缓冲池可以大小不同，也可以不定义。请根据每个实例的应用程序要求分别对该实例进行调优。

## 使用多个缓冲池

要为对象定义默认缓冲池，请使用 `STORAGE` 子句的 `BUFFER_POOL` 关键字。该子句适用于以下 SQL 语句：

-   `CREATE TABLE`
    
-   `CREATE CLUSTER`
    
-   `CREATE INDEX`
    
-   `ALTER TABLE`
    
-   `ALTER CLUSTER`
    
-   `ALTER INDEX`
    

定义缓冲池后，为对象读取的所有后续数据块都会被放置在该缓冲池中。如果为分区表或分区索引定义了缓冲池，则对象的每个分区都会从表或索引定义中继承该缓冲池，除非被特定的缓冲池覆盖。

使用 `ALTER` 语句更改对象的缓冲池时，当前包含已更改段的数据块的所有缓冲区仍保留在执行 `ALTER` 语句之前所在的缓冲池中。新加载的数据块以及老化后重新加载的数据块会被放置到新的缓冲池中。

> 另请参阅：
> 
> [Oracle Database SQL Language Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=SQLRF-GUID-C5A67610-3160-41E9-8D48-03206BD5ED15)（Oracle 数据库 SQL 语言参考），了解有关在 `STORAGE` 子句中指定 `BUFFER_POOL` 的信息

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

![alt=图 13-2 的说明如下](../.img/tgdba_figure_132_redo_log_buffer.png)  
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
