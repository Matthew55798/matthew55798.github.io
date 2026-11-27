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

![alt=图 13-1 的说明如下](.img/tgdba_figure_131_physical_io_ratio_and_buffer_cache_size.png)  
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
