### 使用库缓存统计信息

在调整共享池（shared pool）大小时，目标是在不过度分配内存的情况下，将多次执行的 SQL 语句缓存在库缓存（library cache）中。为实现此目标，请检查以下库缓存统计信息：

-   `RELOADS`
    
    `V$LIBRARYCACHE` 视图中的 `RELOADS` 列显示因老化（aged out）而退出缓存的已缓存 SQL 语句的重新加载（或重新解析）次数。如果应用程序有效地重用 SQL，并且在共享池大小最优的系统上运行，则该统计信息的值应接近于零。
    
-   `INVALIDATIONS`
    
    `V$LIBRARYCACHE` 视图中的 `INVALIDATIONS` 列显示库缓存数据被失效（invalidated）并不得不重新解析的次数。该统计信息的值应接近于零，尤其是在高峰负载期间的 OLTP（联机事务处理）系统上。这意味着可共享的 SQL 语句被某些操作（例如数据定义语言 DDL）失效了。
    
-   库缓存命中率（library cache hit ratio）
    
    库缓存命中率是库缓存健康状况的一个总体指标。该值应与其他统计信息一起考虑，例如硬解析（hard parse）率，以及是否存在共享池或库缓存闩锁（latch）争用。
    
-   共享池中的可用内存量
    
    要查看共享池中的可用内存量，请查询 `V$SGASTAT` 性能视图。理想情况下，可用内存应尽可能低，同时不会导致系统上发生任何重新解析。
    

以下各节介绍如何查看和检查这些库缓存统计信息：

-   [使用 V$LIBRARYCACHE 视图](tuning-shared-pool-and-large-pool.zh.md)
    
-   [计算库缓存命中率](tuning-shared-pool-and-large-pool.zh.md)
    
-   [查看共享池中的可用内存量](tuning-shared-pool-and-large-pool.zh.md)
    

#### 使用 V$LIBRARYCACHE 视图

使用 `V$LIBRARYCACHE` 视图监视反映库缓存活动的统计信息。这些统计信息反映最近一次数据库实例启动后的所有库缓存活动。

此视图中的每一行包含库缓存中保存的一种类型项的统计信息。每行所描述的项由 `NAMESPACE` 列的值标识。具有以下 `NAMESPACE` 值的行反映 SQL 语句和 PL/SQL 块的库缓存活动：

-   `SQL` `AREA`
    
-   `TABLE/PROCEDURE`
    
-   `BODY`
    
-   `TRIGGER`
    

具有其他 `NAMESPACE` 值的行反映 Oracle Database 用于依赖关系维护的对象定义的库缓存活动。

[示例 14-1](tuning-shared-pool-and-large-pool.zh.md) 显示了查询此视图以分别检查每个命名空间的查询语句。

示例 14-1 查询 V$LIBRARYCACHE 视图

```
SELECT namespace, pins, pinhits, reloads, invalidations
  FROM V$LIBRARYCACHE
 ORDER BY namespace;
```

此查询的输出可能如下所示：

```
NAMESPACE             PINS    PINHITS    RELOADS INVALIDATIONS
--------------- ---------- ---------- ---------- -------------
BODY                  8870       8819          0             0
CLUSTER                393        380          0             0
INDEX                   29          0          0             0
OBJECT                   0          0          0             0
PIPE                 55265      55263          0             0
SQL AREA          21536413   21520516      11204             2
TABLE/PROCEDURE   10775684   10774401          0             0
TRIGGER               1852       1844          0             0
```

在此示例中，输出显示：

-   对于 `SQL AREA` 命名空间，共有 21,536,413 次执行。
    
-   其中 11,204 次执行导致库缓存未命中（library cache miss），要求数据库隐式地重新解析语句或块，或者重新加载因老化而退出库缓存的对象定义。
    
-   SQL 语句被失效了两次，再次导致库缓存未命中。
    

> 注：
> 
> 此查询返回的是自实例启动以来的数据。改用在一段时间间隔内收集的统计信息可能更能识别问题。有关在一段时间间隔内收集信息的信息，请参见[自动性能诊断](automatic-performance-diagnostics.zh.md)。

> 另请参阅：
> 
> 有关 `V$LIBRARYCACHE` 视图的信息，请参见 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-3BE0F434-A392-42C9-BD77-FD2A7B72D6DB)

#### 计算库缓存命中率

要计算库缓存命中率，请使用以下公式：

```
Library Cache Hit Ratio = sum(pinhits) / sum(pins)
```

将库缓存命中率公式应用于[示例 14-1](tuning-shared-pool-and-large-pool.zh.md)可得出以下库缓存命中率：

```
SUM(PINHITS)/SUM(PINS)
----------------------
            .999466248
```

在此示例中，命中率约为 99.94%，这意味着只有 .06% 的执行导致了重新解析。

#### 查看共享池中的可用内存量

共享池中的可用内存量在 `V$SGASTAT` 视图中报告。

[示例 14-2](tuning-shared-pool-and-large-pool.zh.md) 显示了对此视图的查询。

示例 14-2 查询 V$SGASTAT 视图

```
SELECT *
  FROM V$SGASTAT
 WHERE name = 'free memory'
   AND pool = 'shared pool';
```

此查询的输出可能如下所示：

```
POOL        NAME                            BYTES
----------- -------------------------- ----------
shared pool free memory                   4928280
```

如果共享池中始终有可用内存，那么增大其大小几乎或完全没有益处。然而，仅仅因为共享池已满并不一定意味着存在问题。这可能表明系统配置良好。

### 使用共享池顾问统计信息

可用于库缓存的内存量会极大地影响 Oracle Database 的解析（parse）率。为帮助您正确调整库缓存的大小，Oracle Database 提供了以下共享池顾问视图：

-   `V$SHARED_POOL_ADVICE`
    
-   `V$LIBRARY_CACHE_MEMORY`
    
-   `V$JAVA_POOL_ADVICE`
    
-   `V$JAVA_LIBRARY_CACHE_MEMORY`
    

这些共享池顾问视图提供有关库缓存内存的信息，使您能够预测更改共享池大小会如何影响共享池中对象的老化。这些视图中的共享池顾问统计信息跟踪库缓存对共享池内存的使用情况，并预测库缓存在不同大小的共享池中的行为。使用这些视图可以确定：

-   库缓存正在使用多少内存
    
-   当前固定（pinned）了多少内存
    
-   共享池的最近最少使用（LRU）列表上有多少内存
    
-   更改共享池大小可能会损失或节省多少时间
    

当启用共享池顾问时，这些视图会显示共享池顾问统计信息。当禁用该顾问时，统计信息会重置。

以下各节将更详细地介绍这些视图：

-   [关于 V$SHARED\_POOL\_ADVICE 视图](tuning-shared-pool-and-large-pool.zh.md)
    
-   [关于 V$LIBRARY\_CACHE\_MEMORY 视图](tuning-shared-pool-and-large-pool.zh.md)
    
-   [关于 V$JAVA\_POOL\_ADVICE 和 V$JAVA\_LIBRARY\_CACHE\_MEMORY 视图](tuning-shared-pool-and-large-pool.zh.md)
    

#### 关于 V$SHARED\_POOL\_ADVICE 视图

`V$SHARED_POOL_ADVICE` 视图显示不同共享池大小下共享池中估计解析时间的信息。大小范围从当前共享池大小的 10% 或固定的库缓存内存量（取两者中较高者）到当前共享池大小的 200%，以相等间隔递增。间隔的值取决于共享池的当前大小。

> 另请参阅：
> 
> 有关 `V$SHARED_POOL_ADVICE` 视图的更多信息，请参见 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-A88630F5-B271-48B5-B863-32A58F22E2C1)

#### 关于 V$LIBRARY\_CACHE\_MEMORY 视图

`V$LIBRARY_CACHE_MEMORY` 视图显示分配给不同命名空间中库缓存内存对象的内存的有关信息。内存对象（memory object）是为了高效管理而对内存进行的内部分组。库缓存对象可能由一个或多个内存对象组成。

> 另请参阅：
> 
> 有关 `V$LIBRARY_CACHE_MEMORY` 视图的更多信息，请参见 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-BCA78008-713C-46F2-9E15-A068A2199841)

#### 关于 V$JAVA\_POOL\_ADVICE 和 V$JAVA\_LIBRARY\_CACHE\_MEMORY 视图

`V$JAVA_POOL_ADVICE` 和 `V$JAVA_LIBRARY_CACHE_MEMORY` 视图包含 Java 池顾问统计信息，这些统计信息跟踪用于 Java 的库缓存内存的相关信息，并预测更改 Java 池大小会如何影响解析率。

`V$JAVA_POOL_ADVICE` 视图显示不同 Java 池大小下 Java 池中估计解析时间的信息。大小范围从当前 Java 池大小的 10% 或固定的 Java 库缓存内存量（取两者中较高者）到当前 Java 池大小的 200%，以相等间隔递增。间隔的值取决于 Java 池的当前大小。

> 另请参阅：
> 
> 有关“[V$JAVA\_POOL\_ADVICE](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-5F080CE2-96F7-41FB-8731-82C892E6EB18)”和“[V$JAVA\_LIBRARY\_CACHE\_MEMORY](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-349DD31C-A425-4015-9827-D49F64273B00)”视图的更多信息，请参见 Oracle Database Reference

### 使用字典缓存统计信息

通常，如果共享池的大小足以满足库缓存的需求，那么它也将足以容纳字典缓存（dictionary cache）数据。

在某些情况下，数据字典缓存的未命中是意料之中的。当数据库实例启动时，数据字典缓存不包含任何数据。因此，发出的任何 SQL 语句都很可能导致缓存未命中。随着更多数据读入缓存，缓存未命中的可能性会降低。最终，数据库达到稳定状态，此时最常用的字典数据位于缓存中。在这一点上，很少发生缓存未命中。

`V$ROWCACHE` 视图中的每一行包含单一类型数据字典项的统计信息。这些统计信息反映自最近一次实例启动以来的所有数据字典活动。

[表 14-1](tuning-shared-pool-and-large-pool.zh.md) 列出了 `V$ROWCACHE` 视图中反映数据字典缓存使用情况和有效性的列。

表 14-1 V$ROWCACHE 视图中的数据字典列

| Column          | Description                                                                                                                                                                                                                            |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PARAMETER`     | 标识特定的数据字典项。对于每一行，此列中的值是带有 `dc_` 前缀的项。例如，在包含文件描述统计信息的行中，此列包含值 `dc_files`。                                                                                                        |
| `GETS`          | 显示对相应项信息的请求总数。例如，在包含文件描述统计信息的行中，此列包含对文件描述数据的请求总数。                                                                                                    |
| `GETMISSES`     | 显示未由缓存满足且需要 I/O 的数据请求数。                                                                                                                                             |
| `MODIFICATIONS` | 显示字典缓存中数据被更新的次数。                                                                                                                                                                    |

[示例 14-3](tuning-shared-pool-and-large-pool.zh.md) 显示了在应用程序运行期间查询此视图以在一段时间内监视统计信息的查询语句。派生列 `PCT_SUCC_GETS` 可视为特定项的命中率。

示例 14-3 查询 V$ROWCACHE 视图

```
column parameter format a21
column pct_succ_gets format 999.9
column updates format 999,999,999

SELECT parameter,
       sum(gets),
       sum(getmisses),
       100*sum(gets - getmisses) / sum(gets) pct_succ_gets,
       sum(modifications) updates
  FROM V$ROWCACHE
 WHERE gets > 0
 GROUP BY parameter;
```

此查询的输出可能如下所示：

```
PARAMETER              SUM(GETS) SUM(GETMISSES) PCT_SUCC_GETS      UPDATES
--------------------- ---------- -------------- ------------- ------------
dc_database_links             81              1          98.8            0
dc_free_extents            44876          20301          54.8       40,453
dc_global_oids                42              9          78.6            0
dc_histogram_defs           9419            651          93.1            0
dc_object_ids              29854            239          99.2           52
dc_objects                 33600            590          98.2           53
dc_profiles                19001              1         100.0            0
dc_rollback_segments       47244             16         100.0           19
dc_segments               100467          19042          81.0       40,272
dc_sequence_grants           119             16          86.6            0
dc_sequences               26973             16          99.9       26,811
dc_synonyms                 6617            168          97.5            0
dc_tablespace_quotas         120              7          94.2           51
dc_tablespaces            581248             10         100.0            0
dc_used_extents            51418          20249          60.6       42,811
dc_user_grants             76082             18         100.0            0
dc_usernames              216860             12         100.0            0
dc_users                  376895             22         100.0            0
```

在此示例中，输出显示以下内容：

-   已用区（used extents）、空闲区（free extents）和段（segments）存在大量的未命中和更新。这暗示数据库实例进行了大量的动态空间扩展。
    
-   将成功获取（gets）的百分比与实际获取次数进行比较，表明共享池足够大，可以充分存储字典缓存数据。
    

您还可以使用以下查询计算总体字典缓存命中率；但是，对所有缓存的数据求和会失去更细粒度的数据：

```
SELECT (SUM(gets - getmisses - fixed)) / SUM(gets) "row cache"
  FROM V$ROWCACHE;
```

### 增加分配给共享池的内存

增加共享池的内存量会增加库缓存、字典缓存和结果缓存（result cache）可用的内存量。在此之前，请查看共享池统计信息并检查：

-   `V$LIBRARYCACHE`.`RELOADS` 列的值是否接近于零
    
-   对于频繁访问的字典缓存，`V$ROWCACHE`.`GETMISSES` 列的总值与 `V$ROWCACHE`.`GETS` 的总值之比是否小于 10% 或 15%（具体取决于应用程序）
    

如果这两个条件都满足，则说明共享池的大小已足够，增加其内存很可能不会提高性能。另一方面，如果这两个条件中有任何一个未满足，并且应用程序正在有效地使用共享池，如“[使用共享池](tuning-shared-pool-and-large-pool.zh.md)”中所述，那么请考虑增加共享池的内存。

要增大共享池的大小：

-   增大 `SHARED_POOL_SIZE` 初始化参数的值，直到满足条件。
    
    此参数的最大值取决于您的操作系统。此项措施可减少执行时对 SQL 语句和 PL/SQL 块的隐式重新解析。
    

IC - 需要指向“使用初始化参数管理服务器结果缓存内存”的链接

### 减少分配给共享池的内存

如果 `V$LIBRARYCACHE`.`RELOADS` 列的值接近于零，并且共享池中的可用内存量很少，则说明共享池的大小足以存储最常访问的数据。如果共享池中始终有大量可用内存，并且您希望将这些内存分配到他处，那么请考虑减小共享池的大小。

要减小共享池的大小

-   减小 `SHARED_POOL_SIZE` 初始化参数的值，同时确保保持良好的性能。
    

## 释放游标

如果没有库缓存未命中，那么请考虑将 `CURSOR_SPACE_FOR_TIME` 初始化参数的值设置为 `TRUE`，以加快执行调用（execution call）。此参数指定是否可以从库缓存中释放游标，以便为新 SQL 语句腾出空间。

如果 `CURSOR_SPACE_FOR_TIME` 参数设置为：

-   `FALSE`（默认值），则无论与其 SQL 语句关联的应用程序游标是否处于打开状态，都可以从库缓存中释放游标。
    
    在这种情况下，Oracle Database 必须验证包含该 SQL 语句的游标位于库缓存中。
    
-   `TRUE`，则仅当与其语句关联的所有应用程序游标都已关闭时，才能释放游标。
    
    在这种情况下，Oracle Database 无需验证游标是否位于库缓存中，因为只要与其关联的应用程序游标处于打开状态，就不能释放该游标。
    

将该参数的值设置为 `TRUE` 可为 Oracle Database 节省少量时间，并可能略微提高执行调用的性能。此值还会阻止释放游标，直到关联的应用程序游标关闭为止。

在以下情况下，请勿将 `CURSOR_SPACE_FOR_TIME` 参数的值设置为 `TRUE`：

-   在执行调用中发现库缓存未命中
    
    库缓存未命中表明共享池不够大，无法容纳所有并发打开游标的共享 SQL 区（shared SQL area）。如果共享池没有足够的空间容纳新的 SQL 语句，并且此参数的值设置为 `TRUE`，则无法解析该语句，Oracle Database 会返回一个错误，指示共享内存不足。
    
-   每个用户可用于私有 SQL 区（private SQL area）的内存量不足
    
    此值还会阻止释放与打开的游标关联的私有 SQL 区。如果所有并发打开游标的私有 SQL 区填满了可用内存，以至于没有空间容纳新的 SQL 语句，则无法解析该语句，Oracle Database 会返回一个错误，指示内存不足。
    

如果共享池没有足够的空间容纳新的 SQL 语句，并且此参数的值设置为 `FALSE`，则 Oracle Database 会释放一个现有游标。尽管释放游标可能会导致后续的库缓存未命中（如果该游标被重新执行），但这比因无法解析 SQL 语句而导致应用程序停止的错误要好。

## 缓存会话游标

会话游标缓存（session cursor cache）包含 SQL 和 PL/SQL（包括递归 SQL）的已关闭会话游标。此缓存对使用 Oracle Forms 的应用程序很有用，因为从一个表单切换到另一个表单会关闭与第一个表单关联的所有会话游标。如果应用程序反复对同一组 SQL 语句发出解析调用，则重新打开会话游标可能会降低性能。通过重用游标，数据库可缩短解析时间，从而加快总体执行时间。

本节介绍会话游标缓存，并包含以下主题：

-   [关于会话游标缓存](tuning-shared-pool-and-large-pool.zh.md)
    
-   [启用会话游标缓存](tuning-shared-pool-and-large-pool.zh.md)
    
-   [调整会话游标缓存的大小](tuning-shared-pool-and-large-pool.zh.md)
    

### 关于会话游标缓存

会话游标（session cursor）表示存储在共享池中的共享子游标（child cursor）在特定会话中的实例化。每个会话游标都存储对它所实例化的子游标的引用。

Oracle Database 会检查库缓存，以确定是否已对给定语句发出了三次以上的解析请求。如果游标已被关闭三次，则 Oracle Database 会假定与该语句关联的会话游标应被缓存，并将该游标移入会话游标缓存。

同一会话随后对 SQL 语句的解析请求会在数组中搜索指向共享游标的指针。如果找到该指针，则数据库会解引用该指针，以确定共享游标是否存在。要从缓存中重用游标，缓存管理器会检查游标的缓存状态是否与当前会话和系统环境匹配。

> 注：
> 
> 重用已缓存的游标仍会计为一次解析，即使它不是硬解析。

LRU 算法会在需要时删除会话游标缓存中的条目，以便为新条目腾出空间。该缓存还使用内部基于时间的算法，使空闲一定时间的游标老化。

### 启用会话游标缓存

以下初始化参数与会话游标缓存相关：

-   `SESSION_CACHED_CURSORS`
    
    此参数设置每个会话缓存的已关闭游标的最大数量。默认值为 50。使用此参数可在同一会话中重复执行的语句重用缓存中的游标。
    
-   `OPEN_CURSORS`
    
    此参数指定一个会话可以同时打开的游标的最大数量。例如，如果其值设置为 1000，则每个会话一次最多可以打开 1000 个游标。
    

这些参数彼此独立。例如，您可以将 `SESSION_CACHED_CURSORS` 参数的值设置得高于 `OPEN_CURSORS` 参数的值，因为会话游标不会以打开状态被缓存。

要启用会话游标缓存：

1.  确定要在缓存中保留的会话游标的最大数量。
    
2.  执行以下操作之一：
    
    -   要启用静态缓存，请将 `SESSION_CACHED_CURSORS` 参数的值设置为上一步中确定的数字。
        
    -   要启用动态缓存，请执行以下语句：
        
        ```
        ALTER SESSION SET SESSION_CACHED_CURSORS = value;
        ```
        
