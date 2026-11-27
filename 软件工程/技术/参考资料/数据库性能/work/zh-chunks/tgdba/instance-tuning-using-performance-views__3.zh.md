## enqueue（入队）等待

enqueue（入队）是协调对数据库资源访问的锁。此事件表示会话正在等待由另一个会话持有的锁。

enqueue 的名称作为等待事件名称的一部分，格式为 `enq:` `enqueue`\_`type` `-` `related`\_`details`。在某些情况下，同一 enqueue 类型可能因不同目的而被持有，例如以下相关的 `TX` 类型：

-   `enq:` `TX` `-` `allocate` `ITL` `entry`
    
-   `enq:` `TX` `-` `contention`
    
-   `enq:` `TX` `-` `index` `contention`
    
-   `enq:` `TX` `-` `row` `lock` `contention`
    

`V$EVENT_NAME` 视图提供了所有 `enq:` 等待事件的完整列表。

您可以检查以下 `V$SESSION_WAIT` 参数列以获取附加信息：

-   `P1`：锁 `TYPE`（或名称）和 `MODE`
    
-   `P2`：锁的资源标识符 ID1
    
-   `P3`：锁的资源标识符 ID2
    

> 另请参阅：
> 
> 有关 Oracle Database enqueue 的更多信息，请参阅 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN102)

查找锁和锁持有者

查询 `V$LOCK` 以查找持有锁的会话。对于每个等待 enqueue 事件的会话，`V$LOCK` 中都有一行 `REQUEST` <> `0` 的记录。使用以下两个查询之一来查找持有锁和等待锁的会话。

如果存在 enqueue 等待，您可以使用以下语句查看：

```
SELECT * FROM V$LOCK WHERE request > 0;
```

要仅显示正在被等待的锁的持有者和等待者，请使用以下语句：

```
SELECT DECODE(request,0,'Holder: ','Waiter: ') || 
          sid sess, id1, id2, lmode, request, type
   FROM V$LOCK
 WHERE (id1, id2, type) IN (SELECT id1, id2, type FROM V$LOCK WHERE request > 0)
   ORDER BY id1, request;
```

操作

适当的操作取决于 enqueue 的类型。

如果被争用的 enqueue 是 ST enqueue，那么问题很可能出在动态空间分配上。当段中没有更多可用空闲空间时，Oracle Database 会动态地为段分配一个区（extent）。此 enqueue 仅用于字典管理表空间（dictionary managed tablespace）。

要解决此资源上的争用：

-   检查临时（即排序）表空间是否使用 `TEMPFILES`。如果没有，则改用 `TEMPFILES`。
    
-   如果包含动态增长段的表空间是字典管理的，则改用本地管理表空间（locally managed tablespace）。
    
-   如果无法切换到本地管理表空间，则可以通过将增长对象的下一个区（next extent）大小改为足够大，以避免持续的空间分配，从而减少 ST enqueue 资源的使用。要确定哪些段在持续增长，请监视 `DBA_SEGMENTS` 视图中所有 `SEGMENT_NAMEs` 的 `EXTENTS` 列。
    
-   在段中预分配空间，例如，使用 `ALTER` `TABLE` `ALLOCATE` `EXTENT` SQL 语句分配区。
    

> 另请参阅：
> 
> -   有关 `TEMPFILES` 和本地管理表空间的详细信息，请参阅 [Oracle Database Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN-GUID-1C162C60-6698-44F2-B2A9-F3E2D2958D88)
>     
> -   有关获取空间使用情况详细信息的更多信息，请参阅 [Oracle Database Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN014)

HW enqueue 用于串行化段的高水位线（high water mark）以上空间的分配。

-   `V$SESSION_WAIT.P2` / `V$LOCK.ID1` 是表空间编号。
    
-   `V$SESSION_WAIT.P3` / `V$LOCK.ID2` 是正在为其分配空间的对象的段头（segment header）的相对数据块地址（dba）。
    

如果这是某个对象的争用点，那么手动分配区即可解决问题。

TM 锁等待最常见的原因通常涉及外键约束，其中被约束的列没有建立索引。为外键列建立索引可避免此问题。

当事务发起第一个更改时，会以独占方式获取这些锁，并一直持有到事务执行 `COMMIT` 或 `ROLLBACK` 为止。

-   对模式 6 的 TX 等待：当会话正在等待由另一个会话持有的行级锁时发生。当一个用户正在更新或删除某一行，而另一个会话也想更新或删除该行时，就会出现这种情况。此类 TX enqueue 等待对应于等待事件 `enq:` `TX` `-` `row` `lock` `contention`。
    
    解决方案是让持有锁的第一个会话执行 `COMMIT` 或 `ROLLBACK`。
    
-   如果会话正在等待块中的 ITL（感兴趣事务列表，interested transaction list）槽位，则可能发生对模式 4 的 TX 等待。当会话想要锁定块中的一行，但一个或多个其他会话已在同一块中锁定了行，且块中没有空闲的 ITL 槽位时，就会发生这种情况。通常，Oracle Database 会动态地添加另一个 ITL 槽位。如果块中没有足够的空闲空间来添加 ITL，则可能无法做到这一点。如果是这样，会话会等待以模式 4 获取 TX enqueue 槽位。此类 TX enqueue 等待对应于等待事件 `enq:` `TX` `-` `allocate` `ITL` `entry`。
    
    解决方案是增加可用的 ITL 数量，可以通过更改表的 `INITRANS` 或 `MAXTRANS` 来实现（可以使用 `ALTER` 语句，也可以使用更高的值重新创建表）。
    
-   如果会话因 `UNIQUE` 索引中的潜在重复而等待，也可能发生对模式 4 的 TX 等待。如果两个会话尝试插入相同的键值，第二个会话必须等待，以确定是否应引发 `ORA-0001` 错误。此类 TX enqueue 等待对应于等待事件 `enq:` `TX` `-` `row` `lock` `contention`。
    
    解决方案是让持有锁的第一个会话执行 `COMMIT` 或 `ROLLBACK`。
    
-   如果会话因共享位图索引片段而等待，也可能发生对模式 4 的 TX 等待。位图索引（bitmap index）对键值和一段 rowid 范围建立索引。位图索引中的每个条目可以覆盖实际表中的许多行。如果两个会话想要更新由同一位图索引片段覆盖的行，那么第二个会话会通过等待模式 4 的 TX 锁，等待第一个事务执行 `COMMIT` 或 `ROLLBACK`。此类 TX enqueue 等待对应于等待事件 `enq:` `TX` `-` `row` `lock` `contention`。
    
-   对模式 4 的 TX 等待也可能发生在等待 `PREPARED`（已准备）事务时。
    
-   当在索引中插入行的事务必须等待另一个事务完成的索引块拆分结束时，也会发生对模式 4 的 TX 等待。此类 TX enqueue 等待对应于等待事件 `enq:` `TX` `-` `index` `contention`。
    

> 另请参阅：
> 
> 有关参照完整性（referential integrity）和显式锁定数据的更多信息，请参阅 [Oracle Database Development Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADFNS007)

## 其他等待类（Other wait class）中的事件

此事件属于 Other（其他）等待类，通常不应在系统上发生。此事件是 Other 等待类中所有其他事件（如 `latch free`）的聚合，仅在 `V$SESSION_EVENT` 和 `V$SERVICE_EVENT` 视图中使用。在这些视图中，Other 等待类中的事件不会在每个会话中单独维护。相反，这些事件将汇总到这一个事件中，以减少用于维护 Other 等待类事件统计信息的内存。

## free buffer waits（空闲缓冲区等待）

此等待事件表示服务器进程无法找到空闲缓冲区，并已通知数据库写入器（database writer）通过写出脏缓冲区（dirty buffer）来腾出空闲缓冲区。脏缓冲区是其内容已被修改的缓冲区。当 DBWR 将块写入磁盘后，脏缓冲区才会被释放以供重用。

原因

在以下情况下，DBWR 可能无法及时写出脏缓冲区：

-   I/O 系统速度慢。
    
-   存在它正在等待的资源，例如闩锁（latch）。
    
-   缓冲区缓存（buffer cache）太小，导致 DBWR 大部分时间都在为服务器进程清理缓冲区。
    
-   缓冲区缓存太大，一个 DBWR 进程不足以释放缓存中足够的缓冲区来满足请求。
    

操作

如果此事件频繁发生，请检查会话对 DBWR 的等待，以确定是否有任何因素导致 DBWR 延迟。

如果 DBWR 正在等待写入，请确定是什么导致了写入延迟并予以修复。请检查以下各项：

-   检查 `V$FILESTAT`，以确定大多数写入发生在何处。
    
-   检查主机操作系统针对 I/O 系统的统计信息。写入时间是否可以接受？
    

如果 I/O 速度慢：

-   考虑使用更快的 I/O 替代方案来加快写入时间。
    
-   将 I/O 活动分散到大量的主轴（磁盘）和控制器上。
    

DBWR 非常活跃可能是因为缓存太小。通过查看缓冲区缓存命中率（buffer cache hit ratio）是否偏低，来调查这是否是可能的原因。还可以使用 `V$DB_CACHE_ADVICE` 视图来确定更大的缓存大小是否有益。

如果缓存大小充足且 I/O 分布均匀，那么您可以通过使用异步 I/O（asynchronous I/O）或多个数据库写入器来修改 DBWR 的行为。

考虑多个数据库写入器（DBWR）进程或 I/O 从属进程（I/O slave）

当事务速率较高，或缓冲区缓存大小过大以致单个 DBWn 进程无法跟上负载时，配置多个数据库写入器进程或使用 I/O 从属进程非常有用。

`DB_WRITER_PROCESSES` 初始化参数允许您配置多个数据库写入器进程（从 DBW0 到 DBW9 以及从 DBWa 到 DBWj）。配置多个 DBWR 进程可以分担识别待写入缓冲区所需的工作，还可以将 I/O 负载分布到这些进程上。对于具有多个 CPU（每 8 个 CPU 至少一个数据库写入器）或多个处理器组（数据库写入器至少与处理器组数量相同）的系统，强烈建议使用多个数据库写入器进程。

根据 CPU 数量和处理器组数量，Oracle Database 要么为 `DB_WRITER_PROCESSES` 选择合适的默认设置，要么调整用户指定的设置。

如果使用多个 DBWR 进程不切实际，那么 Oracle Database 提供了一种机制，可以将 I/O 负载分布到多个从属进程上。DBWR 进程是唯一扫描缓冲区缓存 LRU 列表以查找待写出块的进程。但是，这些块的 I/O 由 I/O 从属进程执行。I/O 从属进程的数量由参数 `DBWR_IO_SLAVES` 决定。

`DBWR_IO_SLAVES` 适用于无法使用多个 `DB_WRITER_PROCESSES` 的场景（例如，只有单个 CPU 的情况）。当异步 I/O 不可用时，I/O 从属进程也很有用，因为多个 I/O 从属进程通过释放 DBWR 使其继续识别缓存中待写入的块，来模拟非阻塞的异步请求。如果您拥有操作系统级别的异步 I/O，通常更可取。

在数据库打开后发出第一个 I/O 请求时，会立即分配 DBWR I/O 从属进程。除执行 I/O 外，DBWR 继续执行所有与 DBWR 相关的工作。I/O 从属进程只是代表 DBWR 执行 I/O。批次的写入在 I/O 从属进程之间并行化。

> 注：
> 
> 实现 `DBWR_IO_SLAVES` 需要为 I/O 缓冲区和请求队列分配额外的共享内存。多个 DBWR 进程不能与 I/O 从属进程一起使用。配置 I/O 从属进程将强制只启动一个 DBWR 进程。

当单个 DBWR 进程无法跟上所需工作负载时，配置多个 DBWR 进程有利于提高性能。但是，在配置多个 DBWR 进程之前，请检查系统上是否可用并已配置异步 I/O。如果系统支持异步 I/O 但目前未使用，请启用异步 I/O，看看这是否能缓解问题。如果系统不支持异步 I/O，或者已配置异步 I/O 但仍存在 DBWR 瓶颈，则配置多个 DBWR 进程。

> 注：
> 
> 如果您的平台不支持异步 I/O，则可以通过将 `DISK_ASYNCH_IO` 初始化参数设置为 `FALSE` 来禁用异步 I/O。

使用多个 DBWR 可并行化缓冲区的收集和写入。因此，与具有相同数量 I/O 从属进程的单个 DBWR 进程相比，多个 DBWn 进程应能提供更高的吞吐量（throughput）。出于这个原因，I/O 从属进程的使用已被弃用，取而代之的是多个 DBWR 进程。只有在无法配置多个 DBWR 进程的情况下，才应使用 I/O 从属进程。

## 空闲等待事件（Idle Wait Events）

这些事件属于 Idle（空闲）等待类，表示服务器进程因没有工作而在等待。这通常意味着，如果存在瓶颈，那么瓶颈不在于数据库资源。调优时，应忽略大多数空闲事件，因为它们不能表明性能瓶颈的性质。某些空闲事件有助于表明瓶颈不在哪里。此类事件的一个示例是最常遇到的空闲等待事件 `SQL Net message from client`。该事件和其他空闲事件（及其类别）列于[表 10-2](instance-tuning-using-performance-views.zh.md)中。

表 10-2 空闲等待事件

| 等待名称                     | 后台进程空闲事件 | 用户进程空闲事件 | 并行查询空闲事件 | 共享服务器空闲事件 | Oracle 真实应用集群空闲事件 |
| ----------------------------- | ----------------------------- | ----------------------- | ------------------------- | ------------------------ | ------------------------------------------- |
| `dispatcher timer`            | .                             | .                       | .                         | X                        | .                                           |
| `pipe get`                    | .                             | X                       | .                         | .                        | .                                           |
| `pmon timer`                  | X                             | .                       | .                         | .                        | .                                           |
| `PX Idle Wait`                | .                             | .                       | X                         | .                        | .                                           |
| `PX Deq Credit: need buffer`  | .                             | .                       | X                         | .                        | .                                           |
| `rdbms ipc message`           | X                             | .                       | .                         | .                        | .                                           |
| `shared server idle wait`     | .                             | .                       | .                         | X                        | .                                           |
| `smon timer`                  | X                             | .                       | .                         | .                        | .                                           |
| `SQL*Net message from client` | .                             | X                       | .                         | .                        | .                                           |

> 另请参阅：
> 
> 有关每个空闲等待事件的说明，请参阅 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-2FDDFAA4-24D0-4B80-A157-A907AF5C68E2)

## 闩锁（latch）事件

闩锁（latch）是 Oracle Database 用于保护内存结构的低级内部锁。当服务器进程尝试获取闩锁，而该闩锁在第一次尝试时不可用时，latch free 事件就会被更新。

对于经常产生显著争用的较流行闩锁，有专门的闩锁相关等待事件。对于这些事件，闩锁的名称会出现在等待事件名称中，例如 `latch:` `library` `cache` 或 `latch:` `cache` `buffers` `chains`。这使您能够快速确定特定类型的闩锁是否导致了大部分闩锁相关争用。所有其他闩锁的等待都归入通用 `latch` `free` 等待事件。

> 另请参阅：
> 
> 有关闩锁和内部锁的更多信息，请参阅 [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT-GUID-E926E638-0161-4389-887B-4A31A529478A)

操作

只有当闩锁等待占整个系统等待时间的很大一部分，或对遇到问题的单个用户而言，此事件才应引起关注。

-   检查相关资源的资源使用情况。例如，如果库缓存（library cache）闩锁争用严重，请检查硬解析（hard parse）和软解析（soft parse）的速率。
    
-   检查遇到闩锁争用的会话的 SQL 语句，看是否存在任何共性。
    

检查以下 `V$SESSION_WAIT` 参数列：

-   `P1`：闩锁的地址
    
-   `P2`：闩锁编号
    
-   `P3`：进程等待闩锁时休眠的次数
    

示例：查找当前正在等待的闩锁

```
SELECT EVENT, SUM(P3) SLEEPS, SUM(SECONDS_IN_WAIT) SECONDS_IN_WAIT
  FROM V$SESSION_WAIT
 WHERE EVENT LIKE 'latch%'
  GROUP BY EVENT;
```

上一个查询的问题在于，它更多地反映的是会话调优或瞬时实例调优，而非实例或长期实例调优。

以下查询提供更多关于长期实例调优的信息，显示闩锁等待在整个数据库时间（database time）中是否显著。

```
SELECT EVENT, TIME_WAITED_MICRO, 
       ROUND(TIME_WAITED_MICRO*100/S.DBTIME,1) PCT_DB_TIME 
  FROM V$SYSTEM_EVENT, 
   (SELECT VALUE DBTIME FROM V$SYS_TIME_MODEL WHERE STAT_NAME = 'DB time') S
 WHERE EVENT LIKE 'latch%'
 ORDER BY PCT_DB_TIME ASC;
```

以下是一个不专门针对闩锁等待的更通用的查询：

```
SELECT EVENT, WAIT_CLASS, 
      TIME_WAITED_MICRO,ROUND(TIME_WAITED_MICRO*100/S.DBTIME,1) PCT_DB_TIME
  FROM V$SYSTEM_EVENT E, V$EVENT_NAME N,
    (SELECT VALUE DBTIME FROM V$SYS_TIME_MODEL WHERE STAT_NAME = 'DB time') S
   WHERE E.EVENT_ID = N.EVENT_ID
    AND N.WAIT_CLASS NOT IN ('Idle', 'System I/O')
  ORDER BY PCT_DB_TIME ASC;
```

表 10-3 闩锁等待事件

| 闩锁                      | SGA 区域               | 可能的原因                                                                                                                                                                                                                                                                                                        | 查找内容：                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| -------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 共享池、库缓存 | 共享池            | 缺乏语句重用；语句未使用绑定变量（bind variable）；应用程序游标缓存（application cursor cache）大小不足；每次执行后显式关闭游标；频繁登录和注销；修改底层对象结构（例如截断 truncate）；共享池太小                                           | `V$SESSTAT` 中以下数值较高的会话： -   `parse time CPU` -   `parse` `time` `elapse`d -   `parse count (hard)` / `execute` `coun`t 的比率 -   `parse count (total)` / `execute` `count` 的比率 `V$SQLAREA`/`V$SQLSTATS` 中满足以下条件的游标： -   `PARSE_CALLS` / `EXECUTIONS` 比率较高 -   `EXECUTIONS` \= 1，且仅 `WHERE` 子句中的字面量（literal）不同（即未使用绑定变量） -   `RELOADS` 较高 -   `INVALIDATIONS` 较高 -   `SHARABLE_MEM` 较大（> 1mb） |
| cache buffers lru chain    | 缓冲区缓存 LRU 列表 | 缓冲区缓存吞吐量过高。例如，低效 SQL 迭代访问不正确的索引（大型索引范围扫描）或大量全表扫描；DBWR 跟不上脏缓冲区工作负载，因此前台进程持有闩锁查找空闲缓冲区的时间更长；缓存可能太小 | 逻辑 I/O 或物理 I/O 非常高、使用选择性差（unselective）的索引的语句                                                                                                                                                                                                                                                                                                                                                                                                     |
| cache buffers chains       | 缓冲区缓存缓冲区   | 重复访问某个块（或少量块），称为热块（hot block）                                                                                                                                                                                                                                           | 通过更新表中的行来生成序号而非使用序列号生成器的序号生成代码；大量进程扫描具有非常相似谓词的同一非选择性索引，导致索引叶块追踪（index leaf chasing）；确定热块所属的段                                                                                                                                                                                        |
| row cache objects          |                        |                                                                                                                                                                                                                                                                                                                        |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

共享池和库缓存闩锁争用

共享池或库缓存闩锁争用的一个主要原因是解析（parse）。有几种技术可用于识别不必要的解析，以及几种类型的不必要解析：

此方法可识别如果将字面量替换为绑定变量就可以共享的相似 SQL 语句。其思路是：

-   手动检查仅执行过一次的 SQL 语句，看它们是否相似：
    
    ```
    SELECT SQL_TEXT
      FROM V$SQLSTATS
     WHERE EXECUTIONS < 4
     ORDER BY SQL_TEXT;
    ```
    
-   或者，通过将可能相似的语句分组来自动化此过程。估计 SQL 语句中可能相同的字节数，并按此字节数对 SQL 语句进行分组。例如，以下示例将仅在最初 60 个字节之后才不同的语句分组。
    
    ```
    SELECT SUBSTR(SQL_TEXT, 1, 60), COUNT(*)
      FROM V$SQLSTATS
     WHERE EXECUTIONS < 4 
     GROUP BY SUBSTR(SQL_TEXT, 1, 60)
     HAVING COUNT(*) > 1;
    ```
    
-   或者报告具有相同执行计划（execution plan）的不同 SQL 语句。以下查询选择至少四次共享同一执行计划的不同 SQL 语句。这些 SQL 语句很可能使用的是字面量而不是绑定变量。
    
    ```
    SELECT SQL_TEXT FROM V$SQLSTATS WHERE PLAN_HASH_VALUE IN
      (SELECT PLAN_HASH_VALUE 
         FROM V$SQLSTATS 
        GROUP BY PLAN_HASH_VALUE HAVING COUNT(*) > 4)
      ORDER BY PLAN_HASH_VALUE;
    ```
    

检查 `V$SQLSTATS` 视图。输入以下查询：

```
SELECT SQL_TEXT, PARSE_CALLS, EXECUTIONS 
  FROM V$SQLSTATS
ORDER BY PARSE_CALLS;
```

当给定语句的 `PARSE_CALLS` 值接近 `EXECUTIONS` 值时，您可能正在持续重新解析该语句。请调优解析调用次数较多的语句。

通过确定解析调用发生的会话，来识别不必要的解析调用。可能是特定的批处理程序或某些类型的应用程序进行了大部分重新解析。为实现此目标，请运行以下查询：

```
SELECT pa.SID, pa.VALUE "Hard Parses", ex.VALUE "Execute Count" 
  FROM V$SESSTAT pa, V$SESSTAT ex 
 WHERE pa.SID = ex.SID 
   AND pa.STATISTIC#=(SELECT STATISTIC# 
       FROM V$STATNAME WHERE NAME = 'parse count (hard)') 
   AND ex.STATISTIC#=(SELECT STATISTIC# 
       FROM V$STATNAME WHERE NAME = 'execute count') 
   AND pa.VALUE > 0;
```

结果是一个列表，包含所有会话及其执行的重新解析量。对于每个会话标识符（SID），请转到 `V$SESSION` 查找导致重新解析的程序名称。

> 注：
> 
> 由于此查询统计的是自实例启动以来的所有解析调用，因此最好查找解析速率较高的会话。例如，一个已连接 50 天的连接可能显示较高的解析数值，但另一个连接可能只连接了 10 分钟，而其解析速率要高得多。

输出类似于以下内容：

```
SID  Hard Parses  Execute Count
------  -----------  -------------
     7            1             20
     8            3          12690
     6           26            325
    11           84           1619
```

`cache` `buffers` `lru` `chain` 闩锁保护缓存中的缓冲区列表。在向列表添加、移动或从列表移除缓冲区时，必须获取闩锁。

对于对称多处理器（SMP）系统，Oracle Database 会自动将 LRU 闩锁的数量设置为系统 CPU 数量的一半。对于非 SMP 系统，一个 LRU 闩锁就足够了。

LRU 闩锁争用会妨碍具有大量 CPU 的 SMP 计算机的性能。可通过查询 `V$LATCH`、`V$SESSION_EVENT` 和 `V$SYSTEM_EVENT` 来检测 LRU 闩锁争用。为避免争用，请考虑调优应用程序、对 DSS 作业绕过缓冲区缓存，或重新设计应用程序。

`cache` `buffers` `chains` 闩锁用于保护缓冲区缓存中的缓冲区列表。在缓冲区缓存中搜索、添加或移除缓冲区时会使用这些闩锁。此闩锁上的争用通常意味着存在一个被激烈争用的块（称为热块）。

要识别访问频繁的缓冲区链，进而确定被争用的块，请使用 `V$LATCH_CHILDREN` 视图查看 `cache` `buffers` `chains` 闩锁的闩锁统计信息。如果某个特定的 `cache` `buffers` `chains` 子闩锁的 `GETS`、`MISSES` 和 `SLEEPS` 明显多于其他子闩锁，那么这就是被争用的子闩锁。

此闩锁有一个内存地址，由 `ADDR` 列标识。使用 `ADDR` 列中的值与 `X$BH` 表连接，以识别由此闩锁保护的块。例如，给定争用激烈的闩锁的地址（`V$LATCH_CHILDREN.ADDR`），可以查询文件和块编号：

```
SELECT OBJ data_object_id, FILE#, DBABLK,CLASS, STATE, TCH
  FROM X$BH
 WHERE HLADDR = 'address of latch'
  ORDER BY TCH;
```

`X$BH.TCH` 是缓冲区的触摸计数（touch count）。`X$BH.TCH` 的值较高表明存在热块。

每个闩锁保护许多块。这些缓冲区中可能有一个是热块。任何 `TCH` 值较高的块都可能是热块。多次执行此查询，并确定始终出现在输出中的块。确定热块后，使用文件编号和块编号查询 `DBA_EXTENTS`，以确定所属段。

确定热块后，您可以使用以下查询确定它所属的段：

```
SELECT OBJECT_NAME, SUBOBJECT_NAME
  FROM DBA_OBJECTS
 WHERE DATA_OBJECT_ID = &obj;
```

在查询中，`&obj` 是上一个对 `X$BH` 的查询中 `OBJ` 列的值。

`row` `cache` `objects` 闩锁保护数据字典（data dictionary）。
