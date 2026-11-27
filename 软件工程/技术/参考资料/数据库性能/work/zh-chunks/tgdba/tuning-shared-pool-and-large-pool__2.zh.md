### 调整会话游标缓存的大小

使用 `V$SESSTAT` 视图来确定会话游标缓存（session cursor cache）对于数据库实例而言是否大小合适。

要调整会话游标缓存的大小：

1.  查询 `V$SESSTAT` 视图，确定特定会话当前缓存的游标数量。
    
2.  查询 `V$SESSTAT` 视图，找出在会话游标缓存中找到游标的解析调用所占的百分比。
    
3.  如果以下条件成立，请考虑增大 `SESSION_CACHED_CURSORS` 参数的值：
    
    -   会话游标缓存计数接近最大值
        
    -   相对于总解析次数，会话游标缓存命中率较低
        
    -   应用程序反复对相同的查询执行解析调用
        

[示例 14-4](tuning-shared-pool-and-large-pool.zh.md) 显示了对此视图的两次查询。

示例 14-4 查询 V$SESSTAT 视图

以下查询用于找出特定会话当前缓存的游标数量：

```
SELECT a.value curr_cached, p.value max_cached,
       s.username, s.sid, s.serial#
  FROM v$sesstat a, v$statname b, v$session s, v$parameter2 p
 WHERE a.statistic# = b.statistic#  and s.sid=a.sid and a.sid=&sid
   AND p.name='session_cached_cursors'
   AND b.name = 'session cursor cache count';
```

该查询的输出可能如下所示：

```
CURR_CACHED MAX_CACHED USERNAME   SID    SERIAL#
----------- ---------- -------- ----- ----------
        49 50         APP         35        263
```

该输出显示，会话 35 当前缓存的游标数量已接近最大值。

以下查询用于找出在会话游标缓存中找到游标的解析调用所占的百分比：

```
SELECT cach.value cache_hits, prs.value all_parses,
       round((cach.value/prs.value)*100,2) as "% found in cache"
  FROM v$sesstat cach, v$sesstat prs, v$statname nm1, v$statname nm2
 WHERE cach.statistic# = nm1.statistic#
   AND nm1.name = 'session cursor cache hits'
   AND prs.statistic#=nm2.statistic#
   AND nm2.name= 'parse count (total)'
   AND cach.sid= &sid and prs.sid= cach.sid;
```

该查询的输出可能如下所示：

```
CACHE_HITS ALL_PARSES % found in cache
---------- ---------- ----------------
       34        700             4.57
```

该输出显示，与解析总次数相比，会话 35 在会话游标缓存中的命中次数较低。

在本示例中，将 `SESSION_CACHED_CURSORS` 参数的值设置为 100 可能有助于提升性能。

## 共享游标

在 SQL 解析的上下文中，完全相同语句（identical statement）是指文本与另一条语句逐字符完全相同（包括空格、大小写和注释）的 SQL 语句。相似语句（similar statement）除了某些字面量（literal）的值不同外，其余完全相同。

解析阶段会将语句文本与共享池（shared pool）中的语句进行比较，以确定该语句是否可以共享。如果 `CURSOR_SHARING` 初始化参数的值设置为 `EXACT`（默认值），并且共享池中没有完全相同的语句，则数据库不会共享 SQL 区（SQL area）。相反，每条 SQL 语句都有自己的父游标（parent cursor），并基于语句中的字面量拥有自己的执行计划。

本节介绍游标如何共享，包含以下主题：

-   [关于游标共享](tuning-shared-pool-and-large-pool.zh.md)
    
-   [强制游标共享](tuning-shared-pool-and-large-pool.zh.md)
    

### 关于游标共享

当 SQL 语句使用字面量而不是绑定变量（bind variable）时，将 `CURSOR_SHARING` 初始化参数的值设置为 `FORCE`，可使数据库用系统生成的绑定变量替换字面量。使用此技术，数据库可以减少共享 SQL 区中父游标的数量。

当 `CURSOR_SHARING` 参数的值设置为 `FORCE` 时，数据库在解析阶段执行以下步骤：

1.  在共享池中搜索完全相同的语句。
    
    如果找到完全相同的语句，则数据库跳过下一步并继续执行第 3 步。否则，数据库继续执行下一步。
    
2.  在共享池中搜索相似语句。
    
    如果未找到相似语句，则数据库执行硬解析（hard parse）。如果找到相似语句，则数据库继续执行下一步。
    
3.  继续执行解析阶段的其余步骤，以确保现有语句的执行计划适用于新语句。
    
    如果该执行计划不适用，则数据库执行硬解析。如果该执行计划适用，则数据库继续执行下一步。
    
4.  共享该语句的 SQL 区。
    

有关数据库执行的各种检查的详细信息，请参阅“[SQL 共享标准](tuning-shared-pool-and-large-pool.zh.md)”。

### 强制游标共享

最佳实践是编写可共享的 SQL，并将 `CURSOR_SHARING` 初始化参数的值设置为默认值 `EXACT`。默认情况下，Oracle Database 使用自适应游标共享（adaptive cursor sharing），使包含绑定变量的单个 SQL 语句可以使用多个执行计划。但是，对于存在大量使用字面量而非绑定变量的相似语句的应用程序，将 `CURSOR_SHARING` 参数的值设置为 `FORCE` 可以改善游标共享，从而减少内存使用、加快解析速度并减少闩锁（latch）争用。当共享池中的语句仅在字面量值上存在差异，并且由于库缓存（library cache）未命中次数过多而导致响应时间不佳时，请考虑采用此方法。在这种情况下，将 `CURSOR_SHARING` 参数的值设置为 `FORCE` 可最大限度地实现游标共享，并利用自适应游标共享根据不同的字面量取值范围生成多个执行计划。

如果存储大纲（stored outline）是在 `CURSOR_SHARING` 参数的值设置为 `EXACT` 的情况下生成的，则数据库不会使用基于字面量生成的存储大纲。为避免此问题，请在 `CURSOR_SHARING` 设置为 `FORCE` 的情况下生成大纲，并使用 `CREATE_STORED_OUTLINES` 参数。

将 `CURSOR_SHARING` 参数的值设置为 `FORCE` 存在以下缺点：

-   在软解析（soft parse）期间，数据库必须执行额外的工作才能在共享池中找到相似语句。
    
-   `SELECT` 语句中包含字面量的任何所选表达式的最大长度（由 `DESCRIBE` 返回）都会增大。但是，返回数据的实际长度不会改变。
    
-   不支持星型转换（star transformation）。
    

当 `CURSOR_SHARING` 参数的值设置为 `FORCE` 时，对于每条不同的 SQL 语句，数据库使用一个父游标和一个子游标（child cursor）。同一语句的每次执行都使用相同的执行计划。例如，考虑以下 SQL 语句：

```
SELECT *
  FROM hr.employees
 WHERE employee_id = 101;
```

如果 `CURSOR_SHARING` 参数的值设置为 `FORCE`，则数据库会像该语句包含绑定变量一样对其进行优化，并使用绑定变量窥视（bind peeking）来估算基数（cardinality）。

> 说明：
> 
> 从 Oracle Database 11g 第 2 版（11g Release 2）开始，将 `CURSOR_SHARING` 参数的值设置为 `SIMILAR` 已过时。请考虑改用自适应游标共享。

> 另请参阅：
> 
> -   有关 `CURSOR_SHARING` 初始化参数的信息，请参阅 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN10025)
>     
> -   有关自适应游标共享的信息，请参阅 [Oracle Database SQL Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TGSQL848)

## 保留大型对象以防止老化

条目加载到共享池后便无法移动。有时，随着条目的加载和老化移出（aging out），空闲内存可能会变得碎片化。共享 SQL 区和 PL/SQL 区根据与数据库缓冲区类似的 LRU 算法从共享池中老化移出。为了提高性能并避免重新解析，请防止大型 SQL 区或 PL/SQL 区从共享池中老化移出。

`DBMS_SHARED_POOL` 包使您能够将对象保留在共享内存中，这样它们就不会随正常的 LRU 机制老化移出。通过在内存碎片化发生之前使用 `DBMS_SHARED_POOL` 包加载 SQL 区和 PL/SQL 区，可以将这些对象保留在内存中。这可以确保内存可用，并防止在 SQL 区和 PL/SQL 区老化移出后被访问时出现的用户响应时间突然变慢。

请考虑使用 `DBMS_SHARED_POOL` 包：

-   在加载大型 PL/SQL 对象（例如 `STANDARD` 和 `DIUTIL` 包）时。
    
    加载大型 PL/SQL 对象时，如果较小的对象必须从共享池中老化移出以为较大的对象腾出空间，则可能会影响用户响应时间。在某些情况下，可能没有足够的内存来加载大型对象。
    
-   将常用表上已编译的触发器保留在共享池中。
    
-   支持序列。
    
    当序列从共享池中老化移出时，序列号会丢失。`DBMS_SHARED_POOL` 包将序列保留在共享池中，从而防止序列号丢失。
    

要将 SQL 区或 PL/SQL 区保留在共享内存中：

1.  确定要在内存中保留哪些包或游标。
    
2.  启动数据库。
    
3.  调用 `DBMS_SHARED_POOL`.`KEEP` 包过程来固定（pin）这些对象。
    
    此过程可确保在固定对象加载之前系统不会耗尽共享内存。在数据库实例生命周期的早期固定这些对象，可防止因在共享池中间保留一大块内存而可能导致的内存碎片化。
    

> 另请参阅：
> 
> 有关使用 `DBMS_SHARED_POOL` 过程的信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS-GUID-AF8E502A-F2C6-4015-9742-DC19AEA92E1C)

## 配置保留池

尽管 Oracle Database 会将非常大的内存请求分解为较小的块，但在某些系统上，可能仍然需要找到一块连续的内存（例如超过 5 KB；保留池分配的默认最小值是 4,400 字节）。

如果共享池中没有足够的空闲空间，则 Oracle Database 必须搜索并释放足够的内存来满足此请求。此操作可能会长时间占用闩锁资源，对并发尝试进行内存分配的其他操作造成轻微干扰。

为避免这种情况，Oracle Database 默认在共享池内部保留一小块内存区域，当共享池空间不足时数据库可以使用该区域。这个保留池使大块内存的分配更加高效。数据库可以将此内存用于 PL/SQL 和触发器编译等操作，或用于加载 Java 对象时的临时空间。从保留池分配的内存释放后，会返回到保留池。

对于大型分配，Oracle Database 按以下顺序尝试在共享池中分配空间：

1.  从共享池的未保留部分。
    
2.  从保留池。
    
    如果共享池的未保留部分空间不足，则 Oracle Database 会检查保留池是否有足够的空间。
    
3.  从内存中。
    
    如果共享池的未保留部分和保留部分空间都不足，则 Oracle Database 会尝试释放足够的内存以供分配。然后数据库会重试共享池的未保留部分和保留部分。
    

本节介绍如何配置保留池，包含以下主题：

-   [调整保留池的大小](tuning-shared-pool-and-large-pool.zh.md)
    
-   [增加分配给保留池的内存](tuning-shared-pool-and-large-pool.zh.md)
    
-   [减少分配给保留池的内存](tuning-shared-pool-and-large-pool.zh.md)
    

### 调整保留池的大小

通常，没有必要更改 Oracle Database 为保留池保留的默认空间量。但是，在某些情况下，您可能需要在共享池中为异常大的内存分配预留空间。

您可以通过设置 `SHARED_POOL_RESERVED_SIZE` 初始化参数的值来设置保留池大小。`SHARED_POOL_RESERVED_SIZE` 参数的默认值是 `SHARED_POOL_SIZE` 参数的 5%。

如果将 `SHARED_POOL_RESERVED_SIZE` 参数的值设置为超过 `SHARED_POOL_SIZE` 参数值的一半，则 Oracle Database 会返回错误，因为数据库不允许您为保留池预留过多内存。操作系统可用的内存量也可能限制共享池的大小。通常，请将 `SHARED_POOL_RESERVED_SIZE` 参数的值设置为不超过 `SHARED_POOL_SIZE` 参数值的 10%。在大多数系统上，如果共享池经过适当调整，此值就足够了。如果增大此值，则数据库会从共享池中占用更多内存，从而减少可供较小分配使用的未保留共享池内存量。

在调整这些参数时，请使用 `V$SHARED_POOL_RESERVED` 视图中的统计信息。在具有充足空闲内存可以增大 SGA 大小的系统上，`REQUEST_MISSES` 统计信息的值应等于零。如果系统受操作系统内存限制，则目标是使 `REQUEST_FAILURES` 统计信息等于零，或者至少防止其值增大。如果无法达到这些目标值，请增大 `SHARED_POOL_RESERVED_SIZE` 参数的值。同时，将 `SHARED_POOL_SIZE` 参数的值增大相同的量，因为保留列表（reserved list）取自共享池。

`V$SHARED_POOL_RESERVED` 固定视图还可以指示 `SHARED_POOL_SIZE` 参数的值何时过小。如果 `REQUEST_FAILURES` 统计信息大于零且不断增大，则可能属于这种情况。如果启用了保留列表，则减小 `SHARED_POOL_RESERVED_SIZE` 参数的值。如果未启用保留列表，则增大 `SHARED_POOL_SIZE` 参数的值，如“[增加分配给共享池的内存](tuning-shared-pool-and-large-pool.zh.md)”中所述。

### 增加分配给保留池的内存

如果 `REQUEST_FAILURES` 统计信息的值大于零且不断增大，则说明保留池过小。在这种情况下，请增加保留池可用的内存量。

> 说明：
> 
> 增加保留列表上的可用内存量不会影响不从保留列表分配内存的用户。

要增大保留池的大小：

-   相应地增大 `SHARED_POOL_RESERVED_SIZE` 和 `SHARED_POOL_SIZE` 初始化参数的值。
    
    您为这些参数选择的值取决于系统的 SGA 大小限制，如“[调整保留池的大小](tuning-shared-pool-and-large-pool.zh.md)”中所述。
    

### 减少分配给保留池的内存

如果出现以下情况，则说明保留池过大：

-   `REQUEST_MISSES` 统计信息为零或没有增大
    
-   `FREE_SPACE` 统计信息大于或等于 `SHARED_POOL_RESERVED_SIZE` 最小值的 50%
    

如果这两个条件中的任何一个成立，请减少保留池可用的内存量。

要减小保留池的大小：

-   减小 `SHARED_POOL_RESERVED_SIZE` 初始化参数的值。
    

# 配置大型池

与共享池不同，大型池（large pool）没有 LRU 列表。Oracle Database 不会尝试将对象从大型池中老化移出。如果数据库实例使用以下任何 Oracle Database 功能，请考虑配置大型池：

-   共享服务器（shared server）
    
    在共享服务器架构中，每个客户端进程的会话内存包含在共享池中。
    
-   并行查询
    
    并行查询使用共享池内存来缓存并行执行消息缓冲区。
    
-   恢复管理器
    
    恢复管理器（Recovery Manager，RMAN）在备份和恢复操作期间使用共享池来缓存 I/O 缓冲区。对于 I/O 服务器进程、备份和恢复操作，Oracle Database 会分配大小为几百 KB 的缓冲区。
    

本节介绍如何为共享服务器架构配置大型池，包含以下主题：

-   [为共享服务器架构配置大型池](tuning-shared-pool-and-large-pool.zh.md)
    
-   [为并行查询配置大型池](tuning-shared-pool-and-large-pool.zh.md)
    
-   [调整大型池的大小](tuning-shared-pool-and-large-pool.zh.md)
    
-   [限制用户会话的内存使用](tuning-shared-pool-and-large-pool.zh.md)
    
-   [使用三层连接减少内存使用](tuning-shared-pool-and-large-pool.zh.md)
    

> 另请参阅：
> 
> -   有关大型池的信息，请参阅 [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT-GUID-1ECB5213-AC4E-4BB4-9113-91C761676B34)
>     
> -   有关使用恢复管理器调整大型池大小的信息，请参阅 [Oracle Database Backup and Recovery User's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=BRADV89857)

## 为共享服务器架构配置大型池

由于 Oracle Database 会将共享池内存分配给共享服务器会话，因此可供库缓存和数据字典缓存（data dictionary cache）使用的共享池内存量会减少。如果从不同的池分配共享服务器会话内存，则可以将共享池保留用于缓存共享 SQL。

Oracle 建议使用大型池为共享服务器架构分配用户全局区（User Global Area，UGA）。使用大型池而非共享池可以减少共享池的碎片化，并消除因共享 SQL 缓存缩小而产生的性能开销。

默认情况下，不会配置大型池。如果不配置大型池，则 Oracle Database 会使用共享池来存放共享服务器用户会话内存。如果确实配置了大型池，则在采用共享服务器架构时，Oracle Database 仍会从共享池为每个配置的会话分配固定数量的内存（约 10K）。无论哪种情况，都请考虑相应地增大共享池的大小。

> 说明：
> 
> 尽管使用共享服务器会增加共享内存的使用，但内存使用的总量会减少。这是因为进程数量较少；因此，与专用服务器（dedicated server）环境相比，Oracle Database 在使用共享服务器时使用的 PGA 内存较少。

> 提示：
> 
> 要指定数据库允许的最大并发共享服务器会话数，请使用 `CIRCUITS` 初始化参数。

> 提示：
> 
> 为在使用共享服务器时获得最佳的排序操作性能，请将 `SORT_AREA_SIZE` 和 `SORT_AREA_RETAINED_SIZE` 初始化参数的值设置为相同值。这样可以将排序结果保留在大型池中，而不是写入磁盘。

## 为并行查询配置大型池

在未启用自动内存管理（Automatic Memory Management）或自动共享内存管理（Automatic Shared Memory Management）时，并行查询会使用共享池内存来缓存并行执行消息缓冲区。在共享池中缓存并行执行消息缓冲区会增加其工作负载，并可能导致碎片化。

为避免对性能产生可能的负面影响，Oracle 建议在使用并行查询时不要手动管理 SGA 内存。相反，您应该启用自动内存管理或自动共享内存管理，以确保使用大型池来缓存并行执行内存缓冲区。

> 另请参阅：
> 
> -   “[自动内存管理](database-memory-allocation.zh.md)”
>     
> -   “[自动共享内存管理](database-memory-allocation.zh.md)”
>     
> -   [Oracle Database VLDB and Partitioning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=VLDBG-GUID-7ED3242C-D2FF-4279-AF8A-C7CFB7ED5F2A)

## 调整大型池的大小

在大型池中存储与共享服务器相关的 UGA 时，Oracle Database 使用的 UGA 确切数量取决于应用程序。每个应用程序为会话信息所需的内存量不同，大型池的配置应反映内存需求。

Oracle Database 收集会话使用的内存统计信息，并将其存储在 `V$SESSTAT` 视图中。[表 14-2](tuning-shared-pool-and-large-pool.zh.md) 列出了此视图中反映会话 UGA 内存的统计信息。

表 14-2 V$SESSTAT 视图中的内存统计信息

| 统计信息                | 说明                                                                |
| ------------------------ | -------------------------------------------------------------------------- |
| `session UGA memory`     | 显示分配给会话的内存量（以字节为单位）。              |
| `session UGA memory max` | 显示曾经分配给会话的最大内存量（以字节为单位）。 |

使用此视图确定大型池的正确大小有两种方法。一种方法是根据同时处于活动状态的会话数来配置大型池的大小。为此，请观察典型用户的 UGA 内存使用量，并将该数量乘以估计的用户会话数。例如，如果共享服务器为典型用户会话存储会话信息需要 200K 到 300K，并且您预计同时有 100 个活动用户会话，则将大型池配置为 30 MB。

另一种方法是计算所有用户会话正在使用的内存总量和最大内存量。[示例 14-5](tuning-shared-pool-and-large-pool.zh.md) 显示了为完成此操作而对 `V$SESSTAT` 和 `V$STATNAME` 视图进行的两次查询。

示例 14-5 查询 V$SESSTAT 和 V$STATNAME 视图

在应用程序运行期间，发出以下查询：

```
SELECT SUM(value) || ' bytes' "total memory for all sessions"
  FROM V$SESSTAT, V$STATNAME
 WHERE name = 'session uga memory'
   AND V$SESSTAT.STATISTIC# = V$STATNAME.STATISTIC#;
```

```
SELECT SUM(value) || ' bytes' "total max mem for all sessions"
  FROM V$SESSTAT, V$STATNAME
 WHERE name = 'session uga memory max'
   AND V$SESSTAT.STATISTIC# = V$STATNAME.STATISTIC#;
```

这些查询还从 `V$STATNAME` 视图中进行选择，以获取 `session memory` 和 `max session memory` 的内部标识符。

这些查询的输出可能如下所示：

```
TOTAL MEMORY FOR ALL SESSIONS
-----------------------------
157125 BYTES
```

```
TOTAL MAX MEM FOR ALL SESSIONS
------------------------------
417381 BYTES
```

第一次查询的结果显示，当前分配给所有会话的内存为 157,125 字节。该值是内存总量，其位置取决于会话连接到数据库的方式。如果会话连接到专用服务器进程，则此内存属于用户进程内存的一部分。如果会话连接到共享服务器进程，则此内存属于共享池的一部分。

第二次查询的结果显示，所有会话的最大内存大小之和为 417,381 字节。第二次结果大于第一次结果，因为某些会话在分配了最大内存量之后已释放了部分内存。

使用任一查询的结果来确定共享池的正确大小。第一个值可能比第二个值更准确，除非您预计所有会话会同时达到其最大分配量。

要调整大型池的大小：

1.  通过检查 `V$SGASTAT` 视图中的 `POOL` 列，验证对象内存所在的池（共享池或大型池）。
    
2.  为 `LARGE_POOL_SIZE` 初始化参数设置一个值。
    
    此参数的最小值为 300K。
