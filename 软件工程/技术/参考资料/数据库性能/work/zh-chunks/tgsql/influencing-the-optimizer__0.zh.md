# 19 影响优化器

对于大多数操作而言，优化器（optimizer）的默认设置已足够，但并非对所有操作都如此。

在某些情况下，您可能拥有优化器所不知道的信息，或者需要针对特定类型的语句或工作负载调优优化器。在这种情况下，影响优化器可能会带来更好的性能。

## 影响优化器的技术

您可以使用多种技术来影响优化器，包括 SQL 配置文件（SQL profile）、SQL 计划管理（SPM）、初始化参数和提示（hint）。

下图显示了影响优化器的主要技术。

图 19-1 影响优化器的技术

![alt=图 19-1 的说明如下](.img/tgsql_tgsql_vm_014.png)  
[“图 19-1 影响优化器的技术”的说明](img_text/tgsql_vm_014.zh.md)

上图中的重叠方块表明，SQL 计划管理既使用初始化参数，也使用提示。从技术上讲，SQL 配置文件也包含提示。

> 注意：
> 
> [存储大纲（stored outline）](glossary.zh.md) 是一种旧式技术，其用途与 SQL 计划基线类似。

您可以使用以下技术来影响优化器：

表 19-1 优化器技术

| 技术                                     | 说明                                                                                                                                                                                                                                                                                                                      | 了解更多                                                                                    |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| 初始化参数                               | 这些参数在数据库实例和会话级别影响多种优化器行为。                                                                                                                                                                                                                                                                | "[通过初始化参数影响优化器](influencing-the-optimizer.zh.md)" |
| 提示（hint）                             | [提示（hint）](glossary.zh.md) 是 SQL 语句中的注释指令。提示控制的行为范围很广。                                                                                                                                                                                                           | "[通过提示影响优化器](influencing-the-optimizer.zh.md)"                     |
| `DBMS_STATS`                            | 该包用于更新和管理优化器统计信息。统计信息越准确，优化器的估算就越好。本章不介绍 `DBMS_STATS`。                                                                                                                                                   | "[收集优化器统计信息](gathering-optimizer-statistics.zh.md)"                      |
| SQL 配置文件（SQL profile）             | [SQL 配置文件（SQL profile）](glossary.zh.md) 是一种数据库对象，包含特定于某个 SQL 语句的辅助统计信息。从概念上讲，SQL 配置文件之于 SQL 语句，就如同对象级统计信息之于表或索引。SQL 配置文件可以纠正 SQL 调优期间发现的次优优化器估算。 | "[管理 SQL 配置文件](managing-sql-profiles.zh.md)"                                        |
| SQL 计划管理和存储大纲                   | [SQL 计划管理（SPM）](glossary.zh.md) 是一种预防性机制，使优化器能够自动管理执行计划，确保数据库只使用已知或已验证的计划。本章不介绍 SQL 计划管理。                                                                        | "[管理 SQL 计划基线](managing-sql-plan-baselines.zh.md)"                            |

在某些情况下，多种技术会优化同一行为。例如，您既可以使用初始化参数，也可以使用提示来设置优化器目标。

> 另请参阅：
> 
> “[将存储大纲迁移到 SQL 计划基线](migrating-stored-outlines.zh.md)”，了解如何将存储大纲迁移到 SQL 计划基线

## 通过初始化参数影响优化器

本章介绍哪些初始化参数会影响优化，以及如何设置这些参数。

### 关于优化器初始化参数

Oracle Database 提供了用于影响优化器行为各个方面的初始化参数，包括游标共享（cursor sharing）、自适应优化（adaptive optimization）和优化器模式（optimizer mode）。

下表列出了部分最重要的优化器参数。请注意，此表不包含近似查询（approximate query）初始化参数，这些参数在“[近似查询初始化参数](query-optimizer-concepts.zh.md)”中介绍。

表 19-2 控制优化器行为的初始化参数

| 初始化参数                              | 说明                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CURSOR_INVALIDATION`               | 为 DDL 语句提供默认的游标失效级别。`IMMEDIATE` 使 DDL 的游标失效行为与 Oracle Database 12c Release 2 (12.2) 之前的版本相同。这是默认值。`DEFERRED` 允许应用程序在不做任何应用程序更改的情况下，利用 DDL 减少游标失效的特性。延迟失效会减少游标失效的次数，并将重新编译的工作负载分散到一段时间内。因此，游标在重新编译之前可能会使用次优计划运行，并可能产生较小的执行时间开销。您可以在 `SYSTEM` 或 `SESSION` 级别设置此参数。请参阅“[关于共享游标的生命周期](improving-rwp-cursor-sharing.zh.md)”。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `CURSOR_SHARING`                    | 将 SQL 语句中的字面量（literal）值转换为绑定变量。转换这些值可以改善游标共享，并可能影响 SQL 语句的执行计划。优化器根据绑定变量的存在情况而非实际字面量值来生成执行计划。设置为 `FORCE` 可在共享现有游标时，或当游标计划不是最优时，允许创建新游标。设置为 `EXACT` 则只允许文本完全相同的语句共享同一游标。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `DB_FILE_MULTIBLOCK_READ_COUNT`     | 指定全表扫描（full table scan）或索引快速全扫描（index fast full scan）期间单次 I/O 读取的块数。优化器使用此参数的值来计算全表扫描和索引快速全扫描的成本。较大的值会降低全表扫描的成本，这可能导致优化器选择全表扫描而非索引扫描。此参数的默认值对应于数据库能够高效执行的最大 I/O 大小。该值与平台相关，在大多数平台上为 1 MB。由于该参数以块为单位表示，因此其设置值等于可高效执行的最大 I/O 大小除以标准块大小。如果会话数量极大，则多块读取计数值会减小，以避免缓冲区缓存（buffer cache）被过多的表扫描缓冲区淹没。                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `OPTIMIZER_ADAPTIVE_PLANS`          | 控制自适应计划（adaptive plan）。自适应计划具有备选方案。优化器根据查询执行期间收集的统计信息在运行时决定计划。默认情况下，此参数为 `true`，表示启用自适应计划。将此参数设置为 `false` 会禁用以下功能：-   嵌套循环与哈希连接选择 -   星型转换位图剪枝 -   自适应并行分发方法 请参阅“[关于自适应查询计划](query-optimizer-concepts.zh.md)”。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `OPTIMIZER_ADAPTIVE_REPORTING_ONLY` | 控制自动重新优化（automatic reoptimization）和自适应计划的报告模式（请参阅“[自适应查询计划](query-optimizer-concepts.zh.md)”）。默认情况下，报告模式为关闭（`false`），表示启用自适应优化。如果设置为 `true`，则自适应优化将以仅报告模式运行。在这种情况下，数据库会收集自适应优化所需的信息，但不采取任何更改计划的行动。例如，自适应计划始终选择默认计划，但数据库会收集如果该参数设置为 `false` 时数据库将使用哪个计划的信息。您可以使用 `DBMS_XPLAN.DISPLAY_CURSOR` 查看报告。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `OPTIMIZER_ADAPTIVE_STATISTICS`     | 控制自适应统计信息（adaptive statistics）。当查询谓词过于复杂、无法仅依赖基表统计信息时，优化器可以使用自适应统计信息。默认情况下，`OPTIMIZER_ADAPTIVE_STATISTICS` 为 `false`，表示以下功能被禁用：-   SQL 计划指令 -   统计信息反馈 -   自适应动态采样 请参阅“[自适应统计信息](query-optimizer-concepts.zh.md)”。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `OPTIMIZER_MODE`                    | 在数据库实例启动时设置优化器模式。可能的值有 `ALL_ROWS`、`FIRST_ROWS_``n` 和 `FIRST_ROWS`。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `OPTIMIZER_INDEX_CACHING`           | 控制带嵌套循环的索引探测（index probe）的成本分析。值 `0` 到 `100` 的范围表示缓冲区缓存中索引块的百分比，这会修改优化器对嵌套循环和 IN-list 迭代器（IN-list iterator）的索引缓存假设。值为 `100` 表示推断 100% 的索引块很可能在缓冲区缓存中找到，因此优化器会相应地调整索引探测或嵌套循环的成本。设置此参数时请谨慎，因为执行计划可能会发生有利于索引缓存的变化。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `OPTIMIZER_INDEX_COST_ADJ`          | 调整索引探测的成本。值的范围为 `1` 到 `10000`。默认值为 `100`，表示优化器基于正常成本模型将索引评估为访问路径。值为 `10` 表示索引访问路径的成本是正常索引访问路径成本的十分之一。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `OPTIMIZER_INMEMORY_AWARE`          | 此参数启用（`TRUE`）或禁用（`FALSE`）所有 Oracle Database In-Memory（Database In-Memory）优化器功能，包括 IM 列存储的成本模型、表展开、布隆过滤器（Bloom filter）等。将该参数设置为 `FALSE` 会使优化器在优化 SQL 语句期间忽略表的 `INMEMORY` 属性。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `OPTIMIZER_REAL_TIME_STATISTICS`    | 当 `OPTIMIZER_REAL_TIME_STATISTICS` 初始化参数设置为 `true` 时，Oracle Database 会在常规 DML 操作期间自动收集实时统计信息。默认设置为 `false`，表示禁用实时统计信息。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `OPTIMIZER_SESSION_TYPE`            | 确定数据库在自动索引验证期间是否验证语句。默认值为 `NORMAL`，表示语句会被验证。`CRITICAL` 优先于 `NORMAL`。通过在会话中将 `OPTIMIZER_SESSION_TYPE` 初始化参数设置为 `ADHOC`，可以挂起此会话中查询的自动索引。自动索引进程不会识别索引候选，也不会创建和验证索引。此控制对于临时查询或测试新功能可能很有用。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `OPTIMIZER_CAPTURE_SQL_QUARANTINE`  | 启用或禁用 SQL Quarantine 配置的自动创建。要在资源管理器（Resource Manager）终止查询后让 SQL Quarantine 自动创建配置，请将 `OPTIMIZER_CAPTURE_SQL_QUARANTINE` 初始化参数设置为 `TRUE`（默认为 `FALSE`）。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `OPTIMIZER_USE_INVISIBLE_INDEXES`   | 启用或禁用不可见索引（invisible index）的使用。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `QUERY_REWRITE_ENABLED`             | 启用或禁用优化器的查询重写（query rewrite）功能。默认值 `TRUE` 使优化器能够利用物化视图（materialized view）来提高性能。`FALSE` 禁用优化器的查询重写功能，并指示优化器即使未优化查询的估算查询成本更低，也不使用物化视图重写查询。`FORCE` 启用优化器的查询重写功能，并指示优化器即使未优化查询的估算查询成本更低，也使用物化视图重写查询。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `OPTIMIZER_USE_SQL_QUARANTINE`      | 确定优化器在为 SQL 语句选择执行计划时是否考虑 SQL Quarantine 配置。要禁用对现有 SQL Quarantine 配置的使用，请将 `OPTIMIZER_USE_SQL_QUARANTINE` 设置为 `FALSE`（默认为 `TRUE`）。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `QUERY_REWRITE_INTEGRITY`           | 确定查询重写的强制执行程度。默认情况下，完整性级别设置为 `ENFORCED`。在此模式下，所有约束都必须经过验证。数据库不使用依赖于未强制执行约束的查询重写转换。因此，如果您使用 `ENABLE NOVALIDATE RELY`，某些类型的查询重写可能无法工作。要在约束处于 `NOVALIDATE` 模式下启用查询重写，完整性级别必须为 `TRUSTED` 或 `STALE_TOLERATED`。在 `TRUSTED` 模式下，优化器信任维度中声明的关系和 `RELY` 约束是正确的。在 `STALE_TOLERATED` 模式下，优化器既使用有效但包含陈旧数据（stale data）的物化视图，也使用包含新数据的物化视图。此模式提供最大的重写能力，但存在生成不准确结果的风险。                                                                                                                                                                                                                                                                                                                                                                                                                |
| `RESULT_CACHE_MODE`                 | 控制数据库是对所有查询使用 SQL 查询结果缓存（query result cache），还是仅对带有结果缓存提示的查询使用。当设置为 `MANUAL`（默认值）时，您必须使用 `RESULT_CACHE` 提示来指定将特定结果存储在缓存中。当设置为 `FORCE` 时，数据库会将所有结果存储在缓存中。相应的选项 `MANUAL TEMP` 和 `FORCE TEMP` 指定查询结果可以驻留在临时表空间中，除非提示禁止这样做。设置此参数时，请考虑结果缓存如何处理 PL/SQL 函数。数据库使用与跟踪 PL/SQL 函数数据依赖关系相同的机制来使结果缓存中的查询结果失效，但除此之外，它允许缓存包含 PL/SQL 函数的查询。由于 PL/SQL 函数结果缓存失效并不跟踪所有类型的依赖关系（例如对序列、`SYSDATE`、`SYS_CONTEXT` 和包变量的依赖），因此不加区分地对调用此类函数的查询使用查询结果缓存可能导致结果发生变化，即产生不正确的结果。因此，在决定启用结果缓存时，请考虑正确性和性能，尤其是在将 `RESULT_CACHE_MODE` 设置为 `FORCE` 时。 |
| `RESULT_CACHE_MAX_SIZE`             | 指定结果缓存可以使用的 SGA 内存（以字节为单位）的最大量。默认值由 `SHARED_POOL_SIZE`、`SGA_TARGET` 和 `MEMORY_TARGET` 的值推导得出。此参数的值会被取整为不大于指定值的最大 32 KB 倍数。值 `0` 禁用缓存。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `RESULT_CACHE_MAX_RESULT`           | 指定任何单个结果可以使用的 `RESULT_CACHE_MAX_SIZE` 的百分比。默认值为 `5`，但您可以指定 `1` 到 `100` 之间的任意百分比值。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `RESULT_CACHE_MAX_TEMP_RESULT`      | 指定一个缓存查询可以消耗的临时表空间内存的最大百分比。默认值为 `5`。此参数只能在系统级别修改。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `RESULT_CACHE_MAX_TEMP_SIZE`        | 指定结果缓存在一个可插拔数据库（PDB）中可以消耗的临时表空间内存的最大量。此参数只能在系统级别修改。默认值为 `RESULT_CACHE_MAX_SIZE` 默认值或初始化值的 10 倍。任何低于 `5` 的正值都会取整为 `5`。指定的值不能超过 `SYS` 模式中当前估算的可用临时表空间总量的 10%。值 `0` 禁用此功能。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `RESULT_CACHE_REMOTE_EXPIRATION`    | 指定依赖远程数据库对象的结果保持有效的分钟数。默认值为 `0`，表示数据库不应缓存使用远程对象的结果。将此参数设置为非零值可能会产生过期答案，例如远程数据库修改了结果中引用的表时。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `STAR_TRANSFORMATION_ENABLED`       | 使优化器能够为星型查询（star query）计算星型转换（star transformation）的成本（如果为 `true`）。星型转换会组合各个事实表（fact table）列上的位图索引（bitmap index）。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

> 另请参阅：
> 
> -   [Oracle Database Performance Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TGDBA616)，了解如何调优查询结果缓存
>     
> -   [Oracle Database Data Warehousing Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DWHSG9070)
>     
>     了解有关星型转换和查询重写的更多信息
> -   [Oracle Database In-Memory Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-BFA53515-7643-41E5-A296-654AB4A9F9E7)，了解有关 Database In-Memory 功能的更多信息
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN001)，获取有关上述初始化参数的完整信息

### 启用优化器功能

`OPTIMIZER_FEATURES_ENABLE` 初始化参数（或提示）控制一组与优化器相关的功能，具体取决于数据库版本。

该参数接受一系列与版本号对应的有效字符串值之一，例如 `11.2.0.2` 或 `12.2.0.1`。您可以使用此参数在数据库升级后保留优化器的旧行为。例如，如果您将 Oracle Database 12c Release 1 (12.1.0.2) 升级到 Oracle Database 12c Release 2 (12.2.0.1)，则 `OPTIMIZER_FEATURES_ENABLE` 参数的默认值会从 `12.1.0.2` 变为 `12.2.0.1`。

出于向后兼容的考虑，您可能不希望执行计划因新版本中的新优化器功能而发生变化。在这种情况下，您可以将 `OPTIMIZER_FEATURES_ENABLE` 设置为更早的版本。如果您升级到新版本，并且希望启用新版本中的功能，则无需显式设置 `OPTIMIZER_FEATURES_ENABLE` 初始化参数。

> 警告：
> 
> Oracle 不建议将 `OPTIMIZER_FEATURES_ENABLE` 初始化参数显式设置为更早的版本。为避免执行计划更改可能导致 SQL 性能回退（performance regression），请考虑改用 SQL 计划管理。

假设

本教程假设以下条件：

-   您最近将数据库从 Oracle Database 12c Release 1 (12 1.0.2) 升级到 Oracle Database 12c Release 2 (12.2.0.1)。
    
-   您希望保留更早版本中的优化器行为。
    

要为特定版本启用查询优化器功能：

1.  使用适当的权限登录数据库，然后查询当前的优化器功能设置。
    
    例如，运行以下 SQL\*Plus 命令：
    
    ```
    SQL> SHOW PARAMETER optimizer_features_enable
     
    NAME                                 TYPE        VALUE
    ------------------------------------ ----------- --------
    optimizer_features_enable            string      12.2.0.1
    ```
    
2.  在实例或会话级别设置优化器功能设置。
    
    例如，运行以下 SQL 语句将优化器版本设置为 `12.1.0.2`：
    
    ```
    SQL> ALTER SYSTEM SET OPTIMIZER_FEATURES_ENABLE='12.1.0.2';
    ```
    
    上述语句恢复了 Oracle Database 12c Release 1 (12.1.0.2) 中存在的优化器功能。
    

> 另请参阅：
> 
> -   “[管理 SQL 计划基线](managing-sql-plan-baselines.zh.md)”
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10141)，了解将 `OPTIMIZER_FEATURES_ENABLE` 设置为不同版本值时所启用的优化器功能

### 选择优化器目标

**优化器目标（optimizer goal）** 是优化器对资源使用的优先级排序。

使用 `OPTIMIZER_MODE` 初始化参数，您可以设置以下优化器目标：

-   最佳[吞吐量（throughput）](glossary.zh.md)（默认）
    
    当您将 `OPTIMIZER_MODE` 值设置为 `ALL_ROWS` 时，数据库使用处理语句所访问的所有行所需的最少资源。
    
    对于 Oracle Reports 等批处理应用程序，请优化为最佳吞吐量。通常，吞吐量在批处理应用程序中更为重要，因为用户只关心应用程序完成所需的时间。响应时间则不那么重要，因为用户在应用程序运行期间不会检查单个语句的结果。
    
-   最佳[响应时间（response time）](glossary.zh.md)
    
    当您将 `OPTIMIZER_MODE` 值设置为 `FIRST_ROWS_``n` 时，数据库以最佳响应时间返回前 n 行为目标进行优化，其中 n 等于 `1`、`10`、`100` 或 `1000`。
    
    对于 Oracle Forms 或 SQL\*Plus 中的交互式应用程序，请优化响应时间。通常，响应时间很重要，因为交互式用户正在等待查看语句访问的第一行或前几行。
    

假设

本教程假设以下条件：

-   主要应用程序是交互式的，因此您希望为数据库实例设置优化器目标，以最小化响应时间。
    
-   仅在当前会话中，您希望运行一个报表并优化吞吐量。
    

要为特定版本启用查询优化器功能：

1.  使用适当的权限将 SQL\*Plus 连接到数据库，然后查询当前的优化器模式。
    
    例如，运行以下 SQL\*Plus 命令：
    
    ```
    dba1@PROD> SHOW PARAMETER OPTIMIZER_MODE
    
    NAME                                 TYPE        VALUE
    ------------------------------------ ----------- --------
    optimizer_mode                       string      ALL_ROWS
    ```
    
2.  在实例级别，优化响应时间。
    
    例如，运行以下 SQL 语句，将系统配置为尽可能快地检索前 10 行：
    
    ```
    SQL> ALTER SYSTEM SET OPTIMIZER_MODE='FIRST_ROWS_10';
    ```
    
3.  仅在会话级别，在运行报表之前优化吞吐量。
    
    例如，运行以下 SQL 语句，仅将此会话配置为优化吞吐量：
    
    ```
    SQL> ALTER SESSION SET OPTIMIZER_MODE='ALL_ROWS';
    ```
    

> 另请参阅：
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10141)，了解 `OPTIMIZER_MODE` 初始化参数

### 控制自适应优化

在 Oracle Database 中，**自适应查询优化（adaptive query optimization）** 是优化器根据运行时收集的统计信息调整执行计划的过程。

当设置以下初始化参数时，将启用自适应计划：

-   `OPTIMIZER_ADAPTIVE_PLANS` 为 `TRUE`（默认）
    
-   `OPTIMIZER_FEATURES_ENABLE` 为 `12.1.0.1` 或更高版本
    
-   `OPTIMIZER_ADAPTIVE_REPORTING_ONLY` 为 `FALSE`（默认）
    

如果将 `OPTIMIZER_ADAPTIVE_REPORTING_ONLY` 设置为 `true`，则自适应优化将以仅报告模式运行。在这种情况下，数据库会收集自适应优化所需的信息，但不会更改计划。自适应计划始终选择默认计划，但数据库会收集有关执行的信息，就好像该参数设置为 `false` 一样。

当设置以下初始化参数时，将启用自适应统计信息：

-   `OPTIMIZER_ADAPTIVE_STATISTICS` 为 `TRUE`（默认为 `FALSE`）
    
-   `OPTIMIZER_FEATURES_ENABLE` 为 `12.1.0.1` 或更高版本
    

假设

本教程假设以下条件：

-   `OPTIMIZER_FEATURES_ENABLE` 初始化参数设置为 `12.1.0.1` 或更高版本。
    
-   `OPTIMIZER_ADAPTIVE_REPORTING_ONLY` 初始化参数设置为 `false`（默认值）。
    
-   出于测试目的，您希望禁用自适应计划，以便数据库仅生成报告。
    

要禁用自适应计划：

1.  以 `SYSTEM` 身份将 SQL\*Plus 连接到数据库，然后查询当前设置。
    
    例如，运行以下 SQL\*Plus 命令：
    
    ```
    SHOW PARAMETER OPTIMIZER_ADAPTIVE_REPORTING_ONLY
    
    NAME                                 TYPE        VALUE
    ------------------------------------ ----------- -----
    optimizer_adaptive_reporting_only    boolean     FALSE
    ```
    
2.  在会话级别，将 `OPTIMIZER_ADAPTIVE_REPORTING_ONLY` 初始化参数设置为 `true`。
    
    例如，在 SQL\*Plus 中运行以下 SQL 语句：
    
    ```
    ALTER SESSION SET OPTIMIZER_ADAPTIVE_REPORTING_ONLY=true;
    ```
    
3.  运行一个查询。
    
4.  使用 `+REPORT` 参数运行 `DBMS_XPLAN.DISPLAY_CURSOR`。
    
    设置 `+REPORT` 参数后，报告会显示如果启用了自动重新优化，优化器本会选择的计划。
    

> 另请参阅：
> 
> -   “[关于自适应查询优化](query-optimizer-concepts.zh.md)”
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10327)，了解 `OPTIMIZER_ADAPTIVE_REPORTING_ONLY` 初始化参数
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS70136)，了解 `DBMS_XPLAN.DISPLAY_CURSOR` 函数的 `+REPORT` 参数
