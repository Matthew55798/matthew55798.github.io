# 19 影响优化器

对于大多数操作而言，优化器（optimizer）的默认设置已足够，但并非对所有操作都如此。

在某些情况下，您可能拥有优化器所不知道的信息，或者需要针对特定类型的语句或工作负载调优优化器。在这种情况下，影响优化器可能会带来更好的性能。

## 影响优化器的技术

您可以使用多种技术来影响优化器，包括 SQL 配置文件（SQL profile）、SQL 计划管理（SPM）、初始化参数和提示（hint）。

下图显示了影响优化器的主要技术。

图 19-1 影响优化器的技术

![alt=图 19-1 的说明如下](../.img/tgsql_tgsql_vm_014.png)  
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

## 使用提示（Hints）影响优化器

优化器提示（optimizer hints）是 SQL 语句中的特殊注释，用于向优化器传递指令。

除非受某种条件限制，否则优化器会使用提示为该语句选择执行计划（execution plan）。

> 注意：
> 
> [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF00219) 包含所有 SQL 提示的完整参考。

### 关于优化器提示

提示（hint）嵌入在 SQL 注释中。

提示注释必须紧跟在 SQL 语句块的第一个关键字之后。可以使用两种注释样式之一：斜杠星号（`/*`）或双破折号（`--`）。加号（`+`）提示分隔符必须紧跟在注释分隔符之后，加号前不允许有空格，如下面的片段所示：

```
SELECT /*+ hint_text */ ...
```

加号后面的空格是可选的。一个语句块只能有一个包含提示的注释，但该注释可以包含许多以空格分隔的提示。多个提示之间至少用一个空格分隔，如下面的语句所示：

```
SELECT /*+ FULL (hr_emp) CACHE(hr_emp) */ last_name FROM employees hr_emp;
```

#### 提示的用途

提示使您能够做出通常由优化器做出的决策。

您可以使用提示来影响优化器模式（optimizer mode）、查询转换（query transformation）、访问路径（access path）、连接顺序（join order）和连接方法（join method）。在测试环境中，提示对于测试特定访问路径的性能非常有用。例如，您可能知道某个索引对于某些查询更具选择性（selectivity），从而产生更好的计划。下图说明了如何使用提示告诉优化器为特定语句使用特定索引。

图 19-2 优化器提示

![alt=图 19-2 的说明如下](../.img/tgsql_tgsql_vm_013.png)  
[“图 19-2 优化器提示”的说明](img_text/tgsql_vm_013.zh.md)

提示的缺点是需要额外的代码来管理、检查和维护。提示是在 Oracle7 中引入的，当时如果优化器生成了次优的计划，用户几乎没有其他办法。由于数据库和主机环境的变化可能使提示过时或产生负面后果，良好的做法是使用提示进行测试，但使用其他技术来管理执行计划。

Oracle 提供了多种工具（包括 SQL 调优顾问（SQL Tuning Advisor）、SQL 计划管理（SPM）和 SQL 性能分析器（SQL Performance Analyzer））来解决优化器无法解决的性能问题。Oracle 强烈建议您使用这些工具而不是提示，因为随着数据和数据库环境的变化，这些工具能够提供新的解决方案。

#### 提示的类型

您可以对表、查询块（query block）和语句使用提示。

提示分为以下类型：

-   单表（single-table）
    
    单表提示（single-table hints）指定在一张表或视图上。[`INDEX`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF50405) 和 [`USE_NL`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF50701) 是单表提示的示例。下面的语句使用了一个单表提示：
    
    ```
    SELECT /*+ INDEX (employees emp_department_ix)*/ employee_id, department_id
    FROM   employees 
    WHERE  department_id > 50;
    ```
    
-   多表（multitable）
    
    多表提示（multitable hints）与单表提示类似，区别在于该提示可以指定多张表或多个视图。[`LEADING`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF50705) 是多表提示的一个示例。下面的语句使用了一个多表提示：
    
    ```
    SELECT /*+ LEADING(e j) */ *
    FROM   employees e, departments d, job_history j
    WHERE  e.department_id = d.department_id
    AND    e.hire_date = j.start_date;
    ```
    
    > 注意：
    > 
    > [`USE_NL(table1 table2)`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF50701) 不被视为多表提示，因为它是 `USE_NL(table1)` 和 `USE_NL(table2)` 的简写形式。
    
-   查询块（query block）
    
    查询块提示（query block hints）作用于单个查询块。[`STAR_TRANSFORMATION`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF50508) 和 [`UNNEST`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF50905) 是查询块提示的示例。下面的语句使用查询块提示指定 `FULL` 提示仅应用于引用 `employees` 的查询块：
    
    ```
    SELECT /*+ INDEX(t1) FULL(@sel$2 t1) */ COUNT(*)
    FROM   jobs t1
    WHERE t1.job_id IN (SELECT job_id FROM employees t1);
    ```
    
-   语句（statement）
    
    语句提示（statement hints）应用于整个 SQL 语句。[`ALL_ROWS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF50301) 是语句提示的一个示例。下面的语句使用了一个语句提示：
    
    ```
    SELECT /*+ ALL_ROWS */ * FROM sales;
    ```
    

> 另请参阅：
> 
> 有关按功能类别划分的最常用提示，请参阅 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF51107)。

#### 提示的作用范围

当您在语句块中指定提示时，该提示将应用于语句块中相应的查询块、表或整个语句。提示会覆盖任何实例级或会话级参数。

**语句块（statement block）** 是以下内容之一：

-   简单的 `MERGE`、`SELECT`、`INSERT`、`UPDATE` 或 `DELETE` 语句
    
-   复杂语句的父语句或子查询
    
-   使用集合运算符（`UNION`、`MINUS`、`INTERSECT`）的查询的一部分
    

示例 19-1 使用集合运算符的查询

下面的查询由两个组件查询和 `UNION` 运算符组成：

```
SELECT /*+ FIRST_ROWS(10) */ prod_id, time_id FROM 2010_sales
UNION ALL
SELECT /*+ ALL_ROWS */ prod_id, time_id FROM current_year_sales;
```

上述语句有两个块，每个组件查询对应一个块。第一个组件查询中的提示仅应用于其自身的优化，而不应用于第二个组件查询的优化。例如，在 2015 年的第一周，您查询当年和去年的销售额。您对去年（2014 年）销售额的查询应用 `FIRST_ROWS(10)`，对今年（2015 年）销售额的查询应用 `ALL_ROWS` 提示。

> 另请参阅：
> 
> 有关提示的概述，请参阅 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF00219)。

### 连接顺序提示的使用准则

在某些情况下，您可以在 SQL 语句中指定连接顺序提示（join order hints），以便不访问对结果没有影响的行。

连接中的[驱动表（driving table）](glossary.zh.md)是其他表所连接的表。通常，驱动表包含可消除表中最高百分比行的[过滤条件（filter condition）](glossary.zh.md)。**连接顺序（join order）** 对 SQL 语句的性能有很大影响。

请考虑以下准则：

-   当索引能够更高效地检索所需行时，避免全表扫描（full table scan）。
    
-   当可以使用获取少量行的其他索引时，避免使用从驱动表获取大量行的索引。
    
-   选择连接顺序，使您在连接顺序中较靠后的表上连接较少的行。
    

下面的示例说明了如何有效地调整连接顺序：

```
SELECT *
FROM   taba a, 
       tabb b, 
       tabc c
WHERE  a.acol BETWEEN   100 AND   200
AND    b.bcol BETWEEN 10000 AND 20000
AND    c.ccol BETWEEN 10000 AND 20000
AND    a.key1 = b.key1
AND    a.key2 = c.key2;
```

1.  选择驱动表和驱动索引（如果有）。
    
    上一个示例中前三个条件中的每一个都是应用于单张表的过滤条件。最后两个条件是连接条件（join conditions）。
    
    过滤条件主导着驱动表和索引的选择。通常，驱动表包含可消除最高百分比行的过滤条件。由于 100 到 200 的范围与 `acol` 的范围相比很窄，而 10000 和 20000 的范围相对较大，因此在其他条件相同的情况下，`taba` 是驱动表。
    
    对于嵌套循环连接（nested loops join），连接通过连接索引（join indexes）进行，连接索引是用于将该表连接到连接树（join tree）中更早表的、基于主键或外键的索引。除驱动表外，您很少使用非连接条件上的索引。因此，在 `taba` 被选为驱动表之后，使用 `b.key1` 和 `c.key2` 上的索引分别驱动进入 `tabb` 和 `tabc`。
    
2.  选择最佳的连接顺序，尽早驱动到最佳的未使用过滤条件。
    
    您可以通过首先连接到具有最佳尚未使用过滤条件的表来减少后续连接的工作量。因此，如果 `bcol BETWEEN` 比 `ccol BETWEEN` 更具限制性（拒绝更高百分比的行），那么如果在 `tabc` 之前连接 `tabb`，最后的连接会更容易（行数更少）。
    
3.  您可以使用 `ORDERED` 或 `STAR` 提示强制连接顺序。
    

> 另请参阅：
> 
> 要了解 `OPTIMIZER_MODE`，请参阅 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10141)。

### 提示报告

已解释的计划（explained plan）包含一份报告，显示计划生成期间使用了哪些提示。

#### 提示使用情况报告的用途

在 Oracle Database 19c 之前的版本中，可能很难确定优化器为何未使用提示。提示使用情况报告（hint usage report）解决了这一问题。

除非有某种条件阻止优化器使用提示，否则优化器会使用提示中编码的指令为语句选择执行计划。对于被忽略的提示，数据库不会发出错误消息。提示报告显示哪些提示被使用、哪些被忽略，并通常会解释提示被忽略的原因。忽略提示的最常见原因如下：

-   语法错误（syntax errors）
    
    提示可能包含拼写错误或无效参数。如果同一提示块中出现多个提示，并且其中一个提示存在语法错误，那么优化器会遵循出错提示之前的所有提示，并忽略其后出现的提示。例如，在提示规范 `/*+ INDEX(t1) FULL(t2) MERG(v) USE_NL(t2) */` 中，`MERG(v)` 存在语法错误。优化器遵循 `INDEX(t1)` 和 `FULL(t2)`，但忽略 `MERG(v)` 和 `USE_NL(t2)`。提示使用情况报告将 `MERG(v)` 列为有错误，但未列出 `USE_NL(t2)`，因为它未被解析。
    
-   未解析的提示（unresolved hints）
    
    未解析的提示因语法错误以外的原因而无效。例如，语句指定了 `INDEX(employees emp_idx)`，其中 `emp_idx` 不是表 `employees` 的有效索引名。
    
-   相互冲突的提示（conflicting hints）
    
    数据库会忽略相互冲突的提示组合，即使这些提示指定正确。例如，语句指定了 `FULL(employees) INDEX(employees)`，但索引扫描和全表扫描是互斥的。在大多数情况下，优化器会忽略这两个相互冲突的提示。
    
-   受转换影响的提示
    
    转换（transformation）可能使某些提示无效。例如，语句指定了 `PUSH_PRED(some_view) MERGE(some_view)`。当 `some_view` 合并到其包含的查询块中时，优化器无法应用 `PUSH_PRED` 提示，因为 `some_view` 不可用。
    

> 另请参阅：
> 
> 要了解注释和提示的语法规则，请参阅 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF51098)。

#### 提示使用情况报告的用户界面

报告包含所有优化器提示的状态。其他提示中的一部分（包括 `PARALLEL` 和 `INMEMORY`）也会包含在内。

报告访问

提示跟踪（hint tracking）默认启用。您可以使用以下 `DBMS_XPLAN` 函数访问提示使用情况报告：

-   `DISPLAY`
    
-   `DISPLAY_CURSOR`
    
-   `DISPLAY_WORKLOAD_REPOSITORY`
    
-   `DISPLAY_SQL_PLAN_BASELINE`
    
-   `DISPLAY_SQLSET`
    

当您在 `format` 参数中指定值 `HINT_REPORT` 时，上述函数会生成报告。值 `TYPICAL` 仅显示最终计划中未使用的提示，而值 `ALL` 则同时显示已使用和未使用的提示。

报告格式

假设您解释以下带提示的查询：

```
SELECT /*+ INDEX(t1) FULL(@sel$2 t1) */ COUNT(*)
FROM   jobs t1
WHERE t1.job_id IN (SELECT /*+ FULL(t1) */ job_id FROM employees t1);
```

下面的 `DBMS_XPLAN.DISPLAY` 输出显示计划，包括提示报告：

```
---------------------------------------------------------------------------
| Id| Operation            | Name      | Rows  | Bytes | Cost (%CPU)| Time|
---------------------------------------------------------------------------
| 0 | SELECT STATEMENT     |           |   1 |    17 |  3  (34)| 00:00:01 |
| 1 |  SORT AGGREGATE      |           |   1 |    17 |         |          |
| 2 |   NESTED LOOPS       |           |  19 |   323 |  3  (34)| 00:00:01 |
| 3 |    SORT UNIQUE       |           | 107 |   963 |  2   (0)| 00:00:01 |
| 4 |     TABLE ACCESS FULL| EMPLOYEES | 107 |   963 |  2   (0)| 00:00:01 |
|*5 |    INDEX UNIQUE SCAN | JOB_ID_PK |   1 |     8 |  0   (0)| 00:00:01 |
---------------------------------------------------------------------------

Query Block Name / Object Alias (identified by operation id):
-------------------------------------------------------------

   1 - SEL$5DA710D3
   4 - SEL$5DA710D3 / "T1"@"SEL$2"
   5 - SEL$5DA710D3 / "T1"@"SEL$1"

Predicate Information (identified by operation id):
---------------------------------------------------

   5 - access("T1"."JOB_ID"="JOB_ID")

Column Projection Information (identified by operation id):
-----------------------------------------------------------

   1 - (#keys=0) COUNT(*)[22]
   2 - (#keys=0)
   3 - (#keys=1) "JOB_ID"[VARCHAR2,10]
   4 - (rowset=256) "JOB_ID"[VARCHAR2,10]

Hint Report (identified by operation id / Query Block Name / Object Alias):
Total hints for statement: 3 (U - Unused (1))
---------------------------------------------------------------------------

   4 -  SEL$5DA710D3 / "T1"@"SEL$2"
         U -  FULL(t1) / hint overridden by another in parent query block
           -  FULL(@sel$2 t1)

   5 -  SEL$5DA710D3 / "T1"@"SEL$1"
           -  INDEX(t1)
```

报告头显示报告中提示的总数。在本例中，语句总共包含 3 个提示。如果提示未使用、未解析或存在语法错误，则报告头会指定其数量。在本例中，只有 1 个提示未使用。

报告在计划中出现的对象（例如查询块和表）下方显示提示。每个对象前面都有一个数字，用于标识该对象在计划中首次出现的行。例如，上面的报告显示了应用于以下不同对象的提示：`T1@SEL$2` 和 `T1@SEL$1`。表 `T1@SEL$2` 出现在计划第 4 行的查询块 `SEL$5DA710D3` 中。表 `T1@SEL$1` 出现在同一查询块的第 5 行。

提示可能指定错误，或与最终计划中不存在的对象相关联。如果某个查询块未出现在最终计划中，则报告会为其分配行号 `0`。在上面的示例中，没有提示具有行号 0，因此所有查询块都出现在最终计划中。

报告显示提示的文本。提示还可能带有以下注释之一：

-   `E` 表示语法错误。
    
-   `N` 表示未解析的提示。
    
-   `U` 表示相应的提示未在最终计划中使用。
    

在上面的示例中，`U - FULL(t1)` 表示查询块 `SEL$5DA710D3` 出现在最终计划中，但未应用 `FULL(t1)` 提示。

在每个对象内，未使用的提示出现在开头，随后是已使用的提示。例如，报告首先显示未使用的 `FULL(t1)` 提示，然后显示已使用的 `FULL(@sel$2 t1)`。对于许多未使用的提示，报告会解释优化器为何未应用这些提示。在上面的示例中，报告指出 `FULL(t1)` 未使用的原因如下：`hint overridden by another in parent query block`（提示被父查询块中的另一个提示覆盖）。

> 另请参阅：
> 
> 要详细了解 `DBMS_XPLAN` 包，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-BAD480AA-351A-48FE-A8E7-F0D8EF643EBF)。

#### 提示使用情况报告：教程

您可以使用 `DBMS_XPLAN` 显示函数报告提示使用情况。

提示使用情况报告默认启用。显示带提示信息的计划的步骤与正常显示计划的步骤相同。

假设

本教程假定以下条件：

-   在 `employees.employee_id` 列上存在名为 `emp_emp_id_pk` 的索引。
    
-   您想要查询特定员工。
    
-   您想要使用 `INDEX` 提示强制优化器使用 `emp_emp_id_pk`。
    

要报告提示使用情况：

1.  启动 SQL\*Plus 或 SQL Developer，并以用户 `hr` 身份登录数据库。
    
2.  解释 `employees` 查询的计划。
    
    例如，输入以下语句：
    
    ```
    EXPLAIN PLAN FOR
      SELECT /*+ INDEX(e emp_emp_id_pk) */ COUNT(*) 
      FROM   employees e 
      WHERE  e.employee_id = 5;
    ```
    
3.  使用显示函数查询计划表。
    
    您可以在 `format` 参数中指定以下任一值：
    
    -   `ALL`
        
    -   `TYPICAL`
        
    
    下面的查询显示计划的所有部分，包括提示使用情况信息（包含示例输出）：
    
    ```
    SQL> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(format => 'ALL'));
    
    PLAN_TABLE_OUTPUT
    ----------------------------------------------------------------------
    
    Plan hash value: 2637910222
    ----------------------------------------------------------------------
    |Id | Operation          | Name       |Rows|Bytes | Cost (%CPU)| Time|
    ----------------------------------------------------------------------
    | 0 | SELECT STATEMENT   |               | 1 | 4 | 0   (0)| 00:00:01 |
    | 1 |  SORT AGGREGATE    |               | 1 | 4 |        |          |
    |*2 |   INDEX UNIQUE SCAN| EMP_EMP_ID_PK | 1 | 4 | 0   (0)| 00:00:01 |
    ----------------------------------------------------------------------
    
    Query Block Name / Object Alias (identified by operation id):
    ----------------------------------------------------------------------
    
       1 - SEL$1
       2 - SEL$1 / E@SEL$1
    
    Predicate Information (identified by operation id):
    ---------------------------------------------------
    
       2 - access("E"."EMPLOYEE_ID"=5)
    
    Column Projection Information (identified by operation id):
    ----------------------------------------------------------------------
    
       1 - (#keys=0) COUNT(*)[22]
    
    Hint Report (identified by operation id/Query Block Name/Object Alias)
    Total hints for statement: 1
    ----------------------------------------------------------------------
    
       2 -  SEL$1 / E@SEL$1
               -  INDEX(e emp_emp_id_pk)
    ```
    
    提示报告部分显示 `INDEX(e emp_emp_id_pk)` 提示的查询块是 `SEL$1`。表标识符是 `E@SEL$1`。计划行的行号为 `2`，对应于表 `E@SEL$1` 在计划表中首次出现的行。
    

> 另请参阅：
> 
> 要详细了解 `EXPLAIN PLAN`，请参阅 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-FD540872-4ED3-4936-96A2-362539931BA0)。

#### 提示使用情况报告：示例

这些示例展示了各种类型的提示使用情况报告。

以下示例均展示了 `hr` 模式中表的查询。

示例 19-2 语句级未使用的提示

下面的示例为 `emp_manager_ix` 索引指定了索引范围提示：

```
EXPLAIN PLAN FOR
  SELECT /*+ INDEX_RS(e emp_manager_ix) */ COUNT(*)
  FROM   employees e
  WHERE  e.job_id < 5;
```

下面的计划表查询指定 `format` 值为 `TYPICAL`，该值仅显示未使用的提示：

```
SQL> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(format => 'TYPICAL'));

PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------
Plan hash value: 2731009358

---------------------------------------------------------------------------
| Id  | Operation        | Name       | Rows  | Bytes| Cost (%CPU)| Time  |
---------------------------------------------------------------------------
|   0 | SELECT STATEMENT |            |    1 |   9  |   1   (0)| 00:00:01 |
|   1 |  SORT AGGREGATE  |            |    1 |    9 |          |          |
|*  2 |   INDEX FULL SCAN| EMP_JOB_IX |    5 |   45 |   1   (0)| 00:00:01 |
---------------------------------------------------------------------------

Predicate Information (identified by operation id):

PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------

   2 - filter(TO_NUMBER("E"."JOB_ID")<5)

Hint Report (identified by operation id / Query Block Name / Object Alias):
Total hints for statement: 1 (U - Unused (1))
---------------------------------------------------------------------------

   2 -  SEL$1 / E@SEL$1
         U -  INDEX_RS(e emp_manager_ix)
```

上面的提示使用情况报告中的 `U` 表示未使用 `INDEX_RS` 提示。报告显示未使用提示的总数：`U – Unused (1)`。

示例 19-3 相互冲突的提示

下面的示例指定了两个提示，一个用于跳跃扫描（skip scan），一个用于快速全扫描（fast full scan）：

```
EXPLAIN PLAN FOR
  SELECT /*+ INDEX_SS(e emp_manager_ix) INDEX_FFS(e) */ COUNT(*)
  FROM   employees e
  WHERE  e.manager_id < 5;
```

下面的计划表查询指定 `format` 值为 `TYPICAL`，该值仅显示未使用的提示：

```
SQL> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(format => 'TYPICAL'));

PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------
Plan hash value: 2262146496

---------------------------------------------------------------------------
| Id| Operation         | Name           |Rows  |Bytes |Cost (%CPU)|Time  |
---------------------------------------------------------------------------
| 0 | SELECT STATEMENT  |                | 1 |   4 |    1   (0)| 00:00:01 |
| 1 |  SORT AGGREGATE   |                | 1 |   4 |           |          |
|*2 |   INDEX RANGE SCAN| EMP_MANAGER_IX | 1 |   4 |    1   (0)| 00:00:01 |
---------------------------------------------------------------------------

Predicate Information (identified by operation id):

PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------

   2 - access("E"."MANAGER_ID"<5)

Hint Report (identified by operation id / Query Block Name / Object Alias):
Total hints for statement: 2 (U - Unused (2))
---------------------------------------------------------------------------

   2 -  SEL$1 / E@SEL$1
    U -  INDEX_FFS(e) / hint conflicts with another in sibling query block
    U -  INDEX_SS(e emp_manager_ix) / hint conflicts with another in 
         sibling query block
```

上面的报告显示 `INDEX_FFS(e)` 和 `INDEX_SS(e emp_manager_ix)` 提示相互冲突。索引跳跃扫描和索引快速全扫描是互斥的。如文本 `U — Unused (2)` 所示，优化器忽略了这两个提示。尽管优化器忽略了指定 `emp_manager_ix` 索引的提示，但优化器仍基于其基于成本的（cost-based）分析使用了该索引。

示例 19-4 多表提示

下面的示例指定了四个提示，其中一个提示指定了两张表：

```
EXPLAIN PLAN FOR
  SELECT /*+ ORDERED USE_NL(t1, t2) INDEX(t2) NLJ_PREFETCH(t2) */ COUNT(*)
  FROM   jobs t1, employees t2
  WHERE  t1.job_id = t2.employee_id;
```

下面的计划表查询指定 `format` 值为 `ALL`：

```
SQL> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(format => 'ALL'));

PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------
Plan hash value: 2668549896

---------------------------------------------------------------------------
| Id  | Operation           | Name          |Rows |Bytes |Cost (%CPU)|Time|
---------------------------------------------------------------------------
|   0 | SELECT STATEMENT    |               |  1 |  12 | 1  (0)| 00:00:01 |
|   1 |  SORT AGGREGATE     |               |  1 |  12 |       |          |
|   2 |   NESTED LOOPS      |               | 19 | 228 | 1  (0)| 00:00:01 |
|   3 |    INDEX FULL SCAN  | JOB_ID_PK     | 19 | 152 | 1  (0)| 00:00:01 |
|*  4 |    INDEX UNIQUE SCAN| EMP_EMP_ID_PK |  1 |   4 | 0  (0)| 00:00:01 |
---------------------------------------------------------------------------

PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------

Query Block Name / Object Alias (identified by operation id):
-------------------------------------------------------------

   1 - SEL$1
   3 - SEL$1 / T1@SEL$1
   4 - SEL$1 / T2@SEL$1

Predicate Information (identified by operation id):
---------------------------------------------------

   4 - access("T2"."EMPLOYEE_ID"=TO_NUMBER("T1"."JOB_ID"))

Column Projection Information (identified by operation id):
-----------------------------------------------------------

   1 - (#keys=0) COUNT(*)[22]
   2 - (#keys=0)
   3 - "T1"."JOB_ID"[VARCHAR2,10]

Hint Report (identified by operation id / Query Block Name / Object Alias):
Total hints for statement: 5 (U - Unused (2))
---------------------------------------------------------------------------

   1 -  SEL$1
           -  ORDERED

   3 -  SEL$1 / T1@SEL$1
         U -  USE_NL(t1, t2)

   4 -  SEL$1 / T2@SEL$1
         U -  NLJ_PREFETCH(t2)
           -  INDEX(t2)
           -  USE_NL(t1, t2)
```

上面的报告显示有两个提示未使用：`USE_NL(t1, t2)` 和 `NLJ_PREFETCH(t2)`。计划的步骤 3 是对 `jobs` 表的索引全扫描，该表使用别名 `t1`。报告显示优化器未对 `jobs` 的访问应用 `USE_NL(t1, t2)` 提示。步骤 4 是对 `employees` 表的索引唯一扫描，该表使用别名 `t2`。`USE_NL(t1, t2)` 没有 `U` 前缀，这意味着优化器确实对 `employees` 使用了该提示。

示例 19-5 用于未使用的查询块的提示

下面的示例在子查询上指定了两个提示 `UNNEST` 和 `SEMIJOIN`：

```
EXPLAIN PLAN FOR
  SELECT COUNT(*), manager_id
  FROM   departments
  WHERE  manager_id IN (SELECT /*+ UNNEST SEMIJOIN */ manager_id FROM employees)
  AND    ROWNUM <= 2
GROUP BY manager_id;
```

下面的计划表查询指定 `format` 值为 `ALL`：

```
SQL> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(format => 'ALL'));

PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------
Plan hash value: 173733304
---------------------------------------------------------------------------
| Id  |Operation           | Name          |Rows  |Bytes |Cost (%CPU)|Time|
---------------------------------------------------------------------------
| 0 | SELECT STATEMENT     |                |  2 | 14 | 3  (34)| 00:00:01 |
| 1 |  HASH GROUP BY       |                |  2 | 14 | 3  (34)| 00:00:01 |
|*2 |   COUNT STOPKEY      |                |    |    |        |          |
| 3 |    NESTED LOOPS SEMI |                |  2 | 14 | 2   (0)| 00:00:01 |
|*4 |     TABLE ACCESS FULL| DEPARTMENTS    |  2 |  6 | 2   (0)| 00:00:01 |
|*5 |     INDEX RANGE SCAN | EMP_MANAGER_IX | 107|428 | 0   (0)| 00:00:01 |
---------------------------------------------------------------------------

PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------

Query Block Name / Object Alias (identified by operation id):
-------------------------------------------------------------

   1 - SEL$5DA710D3
   4 - SEL$5DA710D3 / DEPARTMENTS@SEL$1
   5 - SEL$5DA710D3 / EMPLOYEES@SEL$2

Predicate Information (identified by operation id):
---------------------------------------------------

   2 - filter(ROWNUM<=2)
   4 - filter("MANAGER_ID" IS NOT NULL)
   5 - access("MANAGER_ID"="MANAGER_ID")

Column Projection Information (identified by operation id):
-----------------------------------------------------------

   1 - (#keys=1) "MANAGER_ID"[NUMBER,22], COUNT(*)[22]
   2 - "MANAGER_ID"[NUMBER,22]
   3 - (#keys=0) "MANAGER_ID"[NUMBER,22]
   4 - "MANAGER_ID"[NUMBER,22]

Hint Report (identified by operation id / Query Block Name / Object Alias):
Total hints for statement: 2
---------------------------------------------------------------------------

   0 -  SEL$2
           -  SEMIJOIN
           -  UNNEST
```

在此示例中，提示在查询块 `SEL$2` 中指定，但 `SEL$2` 未出现在最终计划中。报告在 `SEL$2` 下显示这些提示，并关联行号 `0`。

示例 19-6 被覆盖的提示

下面的示例在同一查询块中的同一张表上指定了两个 `FULL` 提示：

```
EXPLAIN PLAN FOR
  SELECT /*+ INDEX(t1) FULL(@sel$2 t1) */ COUNT(*)
  FROM   jobs t1
  WHERE t1.job_id IN (SELECT /*+ FULL(t1) NO_MERGE */ job_id FROM employees t1);
```

下面的计划表查询指定 `format` 值为 `ALL`：

```
SQL> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(format => 'ALL'));

PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------
Plan hash value: 3101158531

---------------------------------------------------------------------------
| Id  | Operation            | Name      |Rows  |Bytes |Cost (%CPU)|Time  |
---------------------------------------------------------------------------
|   0 | SELECT STATEMENT     |           |  1 |  17 |   3  (34)| 00:00:01 |
|   1 |  SORT AGGREGATE      |           |  1 |  17 |          |          |
|   2 |   NESTED LOOPS       |           | 19 | 323 |   3  (34)| 00:00:01 |
|   3 |    SORT UNIQUE       |           |107 | 963 |   2   (0)| 00:00:01 |
|   4 |     TABLE ACCESS FULL| EMPLOYEES |107 | 963 |   2   (0)| 00:00:01 |
|*  5 |    INDEX UNIQUE SCAN | JOB_ID_PK |  1 |   8 |   0   (0)| 00:00:01 |
---------------------------------------------------------------------------

Query Block Name / Object Alias (identified by operation id):
-------------------------------------------------------------

   1 - SEL$5DA710D3
   4 - SEL$5DA710D3 / T1@SEL$2
   5 - SEL$5DA710D3 / T1@SEL$1

Predicate Information (identified by operation id):
---------------------------------------------------

   5 - access("T1"."JOB_ID"="JOB_ID")

Column Projection Information (identified by operation id):
-----------------------------------------------------------

   1 - (#keys=0) COUNT(*)[22]
   2 - (#keys=0)
   3 - (#keys=1) "JOB_ID"[VARCHAR2,10]
   4 - (rowset=256) "JOB_ID"[VARCHAR2,10]

Hint Report (identified by operation id / Query Block Name / Object Alias):
Total hints for statement: 4 (U - Unused (1))
---------------------------------------------------------------------------

   0 -  SEL$2
           -  NO_MERGE

   4 -  SEL$5DA710D3 / T1@SEL$2
         U -  FULL(t1) / hint overridden by another in parent query block
           -  FULL(@sel$2 t1)

   5 -  SEL$5DA710D3 / T1@SEL$1
           -  INDEX(t1)
```

在指定的三个提示中，只有一个未被使用。查询块 `SEL$2` 中指定的提示 `FULL(t1)` 被查询块 `SEL$1` 中指定的提示 `FULL(@sel$2 T1)` 覆盖。查询块 `SEL$2` 中的 `NO_MERGE` 提示已使用。

以下使用 `TYPICAL` 格式设置对计划表进行的查询仅显示未使用的提示：

```
SQL> select * from table(dbms_xplan.display(format => 'TYPICAL'));
Plan hash value: 3101158531

---------------------------------------------------------------------------
| Id | Operation            | Name      |Rows  |Bytes |Cost (%CPU)|Time   |
---------------------------------------------------------------------------
|  0 | SELECT STATEMENT     |           |   1 |   17 |  3  (34)| 00:00:01 |
|  1 |  SORT AGGREGATE      |           |   1 |   17 |         |          |
|  2 |   NESTED LOOPS       |           |  19 |  323 |  3  (34)| 00:00:01 |
|  3 |    SORT UNIQUE       |           | 107 |  963 |  2   (0)| 00:00:01 |
|  4 |     TABLE ACCESS FULL| EMPLOYEES | 107 |  963 |  2   (0)| 00:00:01 |
|* 5 |    INDEX UNIQUE SCAN | JOB_ID_PK |   1 |    8 |  0   (0)| 00:00:01 |
---------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------

   5 - access("T1"."JOB_ID"="JOB_ID")

Hint Report (identified by operation id / Query Block Name / Object Alias):
Total hints for statement: 1 (U - Unused (1))
---------------------------------------------------------------------------

   4 -  SEL$5DA710D3 / T1@SEL$2
         U -  FULL(t1) / hint overridden by another in parent query block
```

示例 19-7 多个提示

以下 `UNION ALL` 查询指定了十个不同的提示：

```
SELECT /*+ FULL(t3) INDEX(t2) INDEX(t1) MERGE(@SEL$5) PARALLEL(2) */ t1.first_name
FROM   employees t1, jobs t2, job_history t3
WHERE  t1.job_id = t2.job_id
AND    t2.min_salary = 100000
AND    t1.department_id = t3.department_id
UNION ALL
SELECT /*+ INDEX(t3) USE_MERGE(t2) INDEX(t2) FULL(t1) NO_ORDER_SUBQ */ t1.first_name
FROM   departments t3, jobs t2, employees t1
WHERE  t1.job_id = t2.job_id
AND    t2.min_salary = 100000
AND    t1.department_id = t3.department_id;
```

以下对共享 SQL 区域的查询指定了 `ALL` 的 `format` 值（请注意，为便于阅读，计划行已被截断）：

```
SQL> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR(format => 'ALL'))

...

-------------------------------------------------------------------------------------------
| Id  | Operation                                   | Name      |Rows  |Bytes |Cost (%CPU)|
-------------------------------------------------------------------------------------------
|   0 | SELECT STATEMENT                            |             |      |      |  9 (100)|
|   1 |  UNION-ALL                                  |             |      |      |         |
|   2 |   PX COORDINATOR                            |             |      |      |         |
|   3 |    PX SEND QC (RANDOM)                      | :TQ10002    |    5 |  175 |  5   (0)|
|*  4 |     HASH JOIN                               |             |    5 |  175 |  5   (0)|
|   5 |      PX RECEIVE                             |             |    3 |   93 |  3   (0)|
|   6 |       PX SEND BROADCAST                     | :TQ10001    |    3 |   93 |  3   (0)|
|   7 |        NESTED LOOPS                         |             |    3 |   93 |  3   (0)|
|   8 |         NESTED LOOPS                        |             |    6 |   93 |  3   (0)|
|*  9 |          TABLE ACCESS BY INDEX ROWID BATCHED| JOBS        |    1 |   12 |  2   (0)|
|  10 |           BUFFER SORT                       |             |      |      |         |
|  11 |            PX RECEIVE                       |             |   19 |      |  1   (0)|
|  12 |             PX SEND HASH (BLOCK ADDRESS)    | :TQ10000    |   19 |      |  1   (0)|
|  13 |              PX SELECTOR                    |             |      |      |         |
|  14 |               INDEX FULL SCAN               | JOB_ID_PK   |   19 |      |  1   (0)|
|* 15 |          INDEX RANGE SCAN                   | EMP_JOB_IX  |    6 |      |  0   (0)|
|  16 |         TABLE ACCESS BY INDEX ROWID         | EMPLOYEES   |    6 |  114 |  1   (0)|
|  17 |      PX BLOCK ITERATOR                      |             |   10 |   40 |  2   (0)|
|* 18 |       TABLE ACCESS FULL                     | JOB_HISTORY |   10 |   40 |  2   (0)|
|  19 |   PX COORDINATOR                            |             |      |      |         |
|  20 |    PX SEND QC (RANDOM)                      | :TQ20002    |    3 |   93 |  4   (0)|
|* 21 |     HASH JOIN                               |             |    3 |   93 |  4   (0)|
|  22 |      JOIN FILTER CREATE                     | :BF0000     |    1 |   12 |  2   (0)|
|  23 |       PX RECEIVE                            |             |    1 |   12 |  2   (0)|
|  24 |        PX SEND BROADCAST                    | :TQ20001    |    1 |   12 |  2   (0)|
|* 25 |         TABLE ACCESS BY INDEX ROWID BATCHED | JOBS        |    1 |   12 |  2   (0)|
|  26 |          BUFFER SORT                        |             |      |      |         |
|  27 |           PX RECEIVE                        |             |   19 |      |  1   (0)|
|  28 |            PX SEND HASH (BLOCK ADDRESS)     | :TQ20000    |   19 |      |  1   (0)|
|  29 |             PX SELECTOR                     |             |      |      |         |
|  30 |              INDEX FULL SCAN                | JOB_ID_PK   |   19 |      |  1   (0)|
|  31 |      JOIN FILTER USE                        | :BF0000     |  106 | 2014 |  2   (0)|
|  32 |       PX BLOCK ITERATOR                     |             |  106 | 2014 |  2   (0)|
|* 33 |        TABLE ACCESS FULL                    | EMPLOYEES   |  106 | 2014 |  2   (0)|
-------------------------------------------------------------------------------------------

Query Block Name / Object Alias (identified by operation id):
-------------------------------------------------------------

   1 - SET$1
   4 - SEL$1
   9 - SEL$1        / T2@SEL$1
  14 - SEL$1        / T2@SEL$1
  15 - SEL$1        / T1@SEL$1
  16 - SEL$1        / T1@SEL$1
  18 - SEL$1        / T3@SEL$1
  21 - SEL$E0F432AE
  25 - SEL$E0F432AE / T2@SEL$2
  30 - SEL$E0F432AE / T2@SEL$2
  33 - SEL$E0F432AE / T1@SEL$2

Predicate Information (identified by operation id):
-----------------------------------------------------------

   4 - access("T1"."DEPARTMENT_ID"="T3"."DEPARTMENT_ID")
   9 - filter("T2"."MIN_SALARY"=100000)
  15 - access("T1"."JOB_ID"="T2"."JOB_ID")
  18 - access(:Z>=:Z AND :Z<=:Z)
  21 - access("T1"."JOB_ID"="T2"."JOB_ID")
  25 - filter("T2"."MIN_SALARY"=100000)
  33 - access(:Z>=:Z AND :Z<=:Z)
       filter(("T1"."DEPARTMENT_ID" IS NOT NULL AND 
         SYS_OP_BLOOM_FILTER(:BF0000,"T1"."JOB_ID")))

Column Projection Information (identified by operation id):
-----------------------------------------------------------

   1 - STRDEF[20]
   2 - "T1"."FIRST_NAME"[VARCHAR2,20]
   3 - (#keys=0) "T1"."FIRST_NAME"[VARCHAR2,20]
   4 - (#keys=1; rowset=256) "T1"."FIRST_NAME"[VARCHAR2,20]
   5 - (rowset=256) "T1"."DEPARTMENT_ID"[NUMBER,22], "T1"."FIRST_NAME"[VARCHAR2,20]
   6 - (#keys=0) "T1"."DEPARTMENT_ID"[NUMBER,22], "T1"."FIRST_NAME"[VARCHAR2,20]
   7 - "T1"."FIRST_NAME"[VARCHAR2,20], "T1"."DEPARTMENT_ID"[NUMBER,22]
   8 - "T1".ROWID[ROWID,10]
   9 - "T2"."JOB_ID"[VARCHAR2,10]
  10 - (#keys=0) "T2".ROWID[ROWID,10], "T2"."JOB_ID"[VARCHAR2,10]
  11 - (rowset=256) "T2".ROWID[ROWID,10], "T2"."JOB_ID"[VARCHAR2,10]
  12 - (#keys=1) "T2".ROWID[ROWID,10], "T2"."JOB_ID"[VARCHAR2,10]
  13 - "T2".ROWID[ROWID,10], "T2"."JOB_ID"[VARCHAR2,10]
  14 - "T2".ROWID[ROWID,10], "T2"."JOB_ID"[VARCHAR2,10]
  15 - "T1".ROWID[ROWID,10]
  16 - "T1"."FIRST_NAME"[VARCHAR2,20], "T1"."DEPARTMENT_ID"[NUMBER,22]
  17 - (rowset=256) "T3"."DEPARTMENT_ID"[NUMBER,22]
  18 - (rowset=256) "T3"."DEPARTMENT_ID"[NUMBER,22]
  19 - "T1"."FIRST_NAME"[VARCHAR2,20]
  20 - (#keys=0) "T1"."FIRST_NAME"[VARCHAR2,20]
  21 - (#keys=1; rowset=256) "T1"."FIRST_NAME"[VARCHAR2,20]
  22 - (rowset=256) "T2"."JOB_ID"[VARCHAR2,10]
  23 - (rowset=256) "T2"."JOB_ID"[VARCHAR2,10]
  24 - (#keys=0) "T2"."JOB_ID"[VARCHAR2,10]
  25 - "T2"."JOB_ID"[VARCHAR2,10]
  26 - (#keys=0) "T2".ROWID[ROWID,10], "T2"."JOB_ID"[VARCHAR2,10]
  27 - (rowset=256) "T2".ROWID[ROWID,10], "T2"."JOB_ID"[VARCHAR2,10]
  28 - (#keys=1) "T2".ROWID[ROWID,10], "T2"."JOB_ID"[VARCHAR2,10]
  29 - "T2".ROWID[ROWID,10], "T2"."JOB_ID"[VARCHAR2,10]
  30 - "T2".ROWID[ROWID,10], "T2"."JOB_ID"[VARCHAR2,10]
  31 - (rowset=256) "T1"."FIRST_NAME"[VARCHAR2,20], "T1"."JOB_ID"[VARCHAR2,10]
  32 - (rowset=256) "T1"."FIRST_NAME"[VARCHAR2,20], "T1"."JOB_ID"[VARCHAR2,10]
  33 - (rowset=256) "T1"."FIRST_NAME"[VARCHAR2,20], "T1"."JOB_ID"[VARCHAR2,10]

Hint Report (identified by operation id / Query Block Name / Object Alias):
Total hints for statement: 10 (U - Unused (2), N - Unresolved (1), E - Syntax error (1))
----------------------------------------------------------------------------------------

   0 -  STATEMENT
           -  PARALLEL(2)

   0 -  SEL$5
         N -  MERGE(@SEL$5)

   0 -  SEL$2
         E -  NO_ORDER_SUBQ

   9 -  SEL$1 / T2@SEL$1
           -  INDEX(t2)

  15 -  SEL$1 / T1@SEL$1
           -  INDEX(t1)

  18 -  SEL$1 / T3@SEL$1
           -  FULL(t3)

  21 -  SEL$E0F432AE / T3@SEL$2
         U -  INDEX(t3)

  25 -  SEL$E0F432AE / T2@SEL$2
         U -  USE_MERGE(t2)
           -  INDEX(t2)

  33 -  SEL$E0F432AE / T1@SEL$2
           -  FULL(t1)

Note
-----
   - Degree of Parallelism is 2 because of hint
```

该报告指示以下未使用的提示：

-   两个未使用的提示（`U`）
    
    该报告指示查询块 `SEL$E0F432AE` 中未使用 `INDEX(t3)` 和 `USE_MERGE(t2)`。
    
-   一个未解析的提示（`N`）
    
    由于查询块 `SEL$5` 不存在，提示 `MERGE` 未解析。
    
-   一个语法错误（`E`）
    
    在 `SEL$2` 中指定的提示 `NO_ORDER_SUBQ` 不是有效的提示。
