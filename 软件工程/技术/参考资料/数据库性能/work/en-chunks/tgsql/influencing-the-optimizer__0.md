# 19 Influencing the Optimizer

Optimizer defaults are adequate for most operations, but not all.

In some cases you may have information unknown to the optimizer, or need to tune the optimizer for a specific type of statement or workload. In such cases, influencing the optimizer may provide better performance.

## Techniques for Influencing the Optimizer

You can influence the optimizer using several techniques, including SQL profiles, SQL Plan Management, initialization parameters, and hints.

The following figure shows the principal techniques for influencing the optimizer.

Figure 19-1 Techniques for Influencing the Optimizer

![alt=Description of Figure 19-1 follows](.img/tgsql_tgsql_vm_014.png)  
[Description of "Figure 19-1 Techniques for Influencing the Optimizer"](img_text/tgsql_vm_014.md)

The overlapping squares in the preceding diagram show that SQL plan management uses both initialization parameters and hints. SQL profiles also technically include hints.

> Note:
> 
> A [stored outline](glossary.md) is a legacy technique that serve a similar purpose to SQL plan baselines.

You can use the following techniques to influence the optimizer:

Table 19-1 Optimizer Techniques

| Technique                               | Description                                                                                                                                                                                                                                                                                                              | To Learn More                                                                              |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| Initialization parameters               | Parameters influence many types of optimizer behavior at the database instance and session level.                                                                                                                                                                                                                        | "[Influencing the Optimizer with Initialization Parameters](influencing-the-optimizer.md)" |
| Hints                                   | A [hint](glossary.md) is a commented instruction in a SQL statement. Hints control a wide range of behavior.                                                                                                                                                                                                             | "[Influencing the Optimizer with Hints](influencing-the-optimizer.md)"                     |
| `DBMS_STATS`                            | This package updates and manages optimizer statistics. The more accurate the statistics, the better the optimizer estimates. This chapter does not cover `DBMS_STATS`.                                                                                                                                                   | "[Gathering Optimizer Statistics](gathering-optimizer-statistics.md)"                      |
| SQL profiles                            | A [SQL profile](glossary.md) is a database object that contains auxiliary statistics specific to a SQL statement. Conceptually, a SQL profile is to a SQL statement what a set of object-level statistics is to a table or index. A SQL profile can correct suboptimal optimizer estimates discovered during SQL tuning. | "[Managing SQL Profiles](managing-sql-profiles.md)"                                        |
| SQL plan management and stored outlines | [SQL plan management](glossary.md) is a preventative mechanism that enables the optimizer to automatically manage execution plans, ensuring that the database uses only known or verified plans. This chapter does not cover SQL plan management.                                                                        | "[Managing SQL Plan Baselines](managing-sql-plan-baselines.md)"                            |

In some cases, multiple techniques optimize the same behavior. For example, you can set optimizer goals using both initialization parameters and hints.

> See Also:
> 
> "[Migrating Stored Outlines to SQL Plan Baselines](migrating-stored-outlines.md)" to learn how to migrate stored outlines to SQL plan baselines

## Influencing the Optimizer with Initialization Parameters

This chapter explains which initialization parameters affect optimization, and how to set them.

### About Optimizer Initialization Parameters

Oracle Database provides initialization parameters to influence various aspects of optimizer behavior, including cursor sharing, adaptive optimization, and the optimizer mode.

The following table lists some of the most important optimizer parameters. Note that this table does not include the approximate query initialization parameters, which are described in "[Approximate Query Initialization Parameters](query-optimizer-concepts.md)".

Table 19-2 Initialization Parameters That Control Optimizer Behavior

| Initialization Parameter            | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CURSOR_INVALIDATION`               | Provides the default cursor invalidation level for DDL statements. `IMMEDIATE` sets the same cursor invalidation behavior for DDL as in releases before Oracle Database 12c Release 2 (12.2). This is the default. `DEFERRED` allows an application to take advantage of the reduced cursor invalidation for DDL without making any application changes. Deferred invalidation reduces the number of cursor invalidations and spreads the recompilation workload over time. For this reason, a cursor may run with a suboptimal plan until it is recompiled, and may incur small execution-time overhead. You can set this parameter at the `SYSTEM` or `SESSION` level. See "[About the Life Cycle of Shared Cursors](improving-rwp-cursor-sharing.md)".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `CURSOR_SHARING`                    | Converts literal values in SQL statements to bind variables. Converting the values improves cursor sharing and can affect the execution plans of SQL statements. The optimizer generates the execution plan based on the presence of the bind variables and not the actual literal values. Set to `FORCE` to enable the creation of a new cursor when sharing an existing cursor, or when the cursor plan is not optimal. Set to `EXACT` to allow only statements with identical text to share the same cursor.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `DB_FILE_MULTIBLOCK_READ_COUNT`     | Specifies the number of blocks that are read in a single I/O during a full table scan or index fast full scan. The optimizer uses the value of this parameter to calculate the cost of full table scans and index fast full scans. Larger values result in a lower cost for full table scans, which may result in the optimizer choosing a full table scan over an index scan. The default value of this parameter corresponds to the maximum I/O size that the database can perform efficiently. This value is platform-dependent and is 1 MB for most platforms. Because the parameter is expressed in blocks, it is set to a value equal to the maximum I/O size that can be performed efficiently divided by the standard block size. If the number of sessions is extremely large, then the multiblock read count value decreases to avoid the buffer cache getting flooded with too many table scan buffers.                                                                                                                                                                                                                                                                                                                                                                        |
| `OPTIMIZER_ADAPTIVE_PLANS`          | Controls adaptive plans. An adaptive plan has alternative choices. The optimizer decides on a plan at run time based on statistics collected as the query executes. By default, this parameter is `true`, which means adaptive plans are enabled. Setting to this parameter to `false` disables the following features: -   Nested loops and hash join selection -   Star transformation bitmap pruning -   Adaptive parallel distribution method See "[About Adaptive Query Plans](query-optimizer-concepts.md)".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `OPTIMIZER_ADAPTIVE_REPORTING_ONLY` | Controls the reporting mode for automatic reoptimization and adaptive plans (see "[Adaptive Query Plans](query-optimizer-concepts.md)"). By default, reporting mode is off (`false`), which means that adaptive optimizations are enabled. If set to `true`, then adaptive optimizations run in reporting-only mode. In this case, the database gathers information required for an adaptive optimization, but takes no action to change the plan. For example, an adaptive plan always choose the default plan, but the database collects information about which plan the database would use if the parameter were set to `false`. You can view the report by using `DBMS_XPLAN.DISPLAY_CURSOR`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `OPTIMIZER_ADAPTIVE_STATISTICS`     | Controls adaptive statistics. The optimizer can use adaptive statistics when query predicates are too complex to rely on base table statistics alone. By default, `OPTIMIZER_ADAPTIVE_STATISTICS` is `false`, which means that the following features are disabled: -   SQL plan directives -   Statistics feedback -   Adaptive dynamic sampling See "[Adaptive Statistics](query-optimizer-concepts.md)".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `OPTIMIZER_MODE`                    | Sets the optimizer mode at database instance startup. Possible values are `ALL_ROWS`, `FIRST_ROWS_``n`, and `FIRST_ROWS`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `OPTIMIZER_INDEX_CACHING`           | Controls the cost analysis of an index probe with a nested loop. The range of values `0` to `100` indicates percentage of index blocks in the buffer cache, which modifies optimizer assumptions about index caching for nested loops and IN-list iterators. A value of `100` infers that 100% of the index blocks are likely to be found in the buffer cache, so the optimizer adjusts the cost of an index probe or nested loop accordingly. Use caution when setting this parameter because execution plans can change in favor of index caching.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `OPTIMIZER_INDEX_COST_ADJ`          | Adjusts the cost of index probes. The range of values is `1` to `10000`. The default value is `100`, which means that the optimizer evaluates indexes as an access path based on the normal cost model. A value of `10` means that the cost of an index access path is one-tenth the normal cost of an index access path.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `OPTIMIZER_INMEMORY_AWARE`          | This parameter enables (`TRUE`) or disables (`FALSE`) all Oracle Database In-Memory (Database In-Memory) optimizer features, including the cost model for the IM column store, table expansion, Bloom filters, and so on. Setting the parameter to `FALSE` causes the optimizer to ignore the `INMEMORY` property of tables during the optimization of SQL statements.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `OPTIMIZER_REAL_TIME_STATISTICS`    | When the `OPTIMIZER_REAL_TIME_STATISTICS` initialization parameter is set to `true`, Oracle Database automatically gathers real-time statistics during conventional DML operations. The default setting is `false`, which means real-time statistics are disabled.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `OPTIMIZER_SESSION_TYPE`            | Determines whether the database verifies statements during automatic index verification. The default is `NORMAL`, which means statements are verified. `CRITICAL` takes precedence over `NORMAL`. By setting the `OPTIMIZER_SESSION_TYPE` initialization parameter to `ADHOC` in a session, you can suspend automatic indexing for queries in this session. The automatic indexing process does not identify index candidates, or create and verify indexes. This control may be useful for ad hoc queries or testing new functionality.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `OPTIMIZER_CAPTURE_SQL_QUARANTINE`  | Enables or disables the automatic creation of SQL Quarantine configurations.To enable SQL Quarantine to create configurations automatically after the Resource Manager terminates a query, set the `OPTIMIZER_CAPTURE_SQL_QUARANTINE` initialization parameter to `TRUE` (the default is `FALSE`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `OPTIMIZER_USE_INVISIBLE_INDEXES`   | Enables or disables the use of invisible indexes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `QUERY_REWRITE_ENABLED`             | Enables or disables the query rewrite feature of the optimizer. `TRUE`, which is the default, enables the optimizer to utilize materialized views to enhance performance. `FALSE` disables the query rewrite feature of the optimizer and directs the optimizer not to rewrite queries using materialized views even when the estimated query cost of the unoptimized query is lower. `FORCE` enables the query rewrite feature of the optimizer and directs the optimizer to rewrite queries using materialized views even when the estimated query cost of the unoptimized query is lower.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `OPTIMIZER_USE_SQL_QUARANTINE`      | Determines whether the optimizer considers SQL Quarantine configurations when choosing an execution plan for a SQL statement. To disable the use of existing SQL Quarantine configurations, set `OPTIMIZER_USE_SQL_QUARANTINE` to `FALSE` (the default is `TRUE`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `QUERY_REWRITE_INTEGRITY`           | Determines the degree to which query rewrite is enforced. By default, the integrity level is set to `ENFORCED`. In this mode, all constraints must be validated. The database does not use query rewrite transformations that rely on unenforced constraints. Therefore, if you use `ENABLE NOVALIDATE RELY`, some types of query rewrite might not work. To enable query rewrite when constraints are in `NOVALIDATE` mode, the integrity level must be `TRUSTED` or `STALE_TOLERATED`. In `TRUSTED` mode, the optimizer trusts that the relationships declared in dimensions and `RELY` constraints are correct. In `STALE_TOLERATED` mode, the optimizer uses materialized views that are valid but contain stale data as well as those that contain fresh data. This mode offers the maximum rewrite capability but creates the risk of generating inaccurate results.                                                                                                                                                                                                                                                                                                                                                                                                                |
| `RESULT_CACHE_MODE`                 | Controls whether the database uses the SQL query result cache for all queries, or only for the queries that are annotated with the result cache hint. When set to `MANUAL` (default), you must use the `RESULT_CACHE` hint to specify that a specific result is to be stored in the cache. When set to `FORCE`, the database stores all results in the cache. The corresponding options `MANUAL TEMP` and `FORCE TEMP` specify that query results can reside in the temporary tablespace, unless prohibited by a hint. When setting this parameter, consider how the result cache handles PL/SQL functions. The database invalidates query results in the result cache using the same mechanism that tracks data dependencies for PL/SQL functions, but otherwise permits caching of queries that contain PL/SQL functions. Because PL/SQL function result cache invalidation does not track all kinds of dependencies (such as on sequences, `SYSDATE`, `SYS_CONTEXT`, and package variables), indiscriminate use of the query result cache on queries calling such functions can result in changes to results, that is, incorrect results. Thus, consider correctness and performance when choosing to enable the result cache, especially when setting `RESULT_CACHE_MODE` to `FORCE`. |
| `RESULT_CACHE_MAX_SIZE`             | Specifies the maximum amount of SGA memory (in bytes) that can be used by the result cache. The default is derived from the values of `SHARED_POOL_SIZE`, `SGA_TARGET`, and `MEMORY_TARGET`. The value of this parameter is rounded to the largest multiple of 32 KB that is not greater than the specified value. The value `0` disables the cache.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `RESULT_CACHE_MAX_RESULT`           | Specifies the percentage of `RESULT_CACHE_MAX_SIZE` that any single result can use. The default value is `5`, but you can specify any percentage value between `1` and `100`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `RESULT_CACHE_MAX_TEMP_RESULT`      | Specifies the maximum percentage of temporary tablespace memory that one cached query can consume. The default value is `5`. This parameter is only modifiable at the system level.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `RESULT_CACHE_MAX_TEMP_SIZE`        | Specifies the maximum amount of temporary tablespace memory that the result cache can consume in a PDB. This parameter is only modifiable at the system level. The default is 10 times the default or initialized value of `RESULT_CACHE_MAX_SIZE`. Any positive value below `5` is rounded to `5`. The specified value cannot exceed 10% of the currently estimated total free temporary tablespace in the `SYS` schema. The value `0` disables the feature.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `RESULT_CACHE_REMOTE_EXPIRATION`    | Specifies the number of minutes for which a result that depends on remote database objects remains valid. The default is `0`, which implies that the database should not cache results using remote objects. Setting this parameter to a nonzero value can produce stale answers, such as if a remote database modifies a table that is referenced in a result.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `STAR_TRANSFORMATION_ENABLED`       | Enables the optimizer to cost a star transformation for star queries (if `true`). The star transformation combines the bitmap indexes on the various fact table columns.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

> See Also:
> 
> -   [Oracle Database Performance Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TGDBA616) to learn how to tune the query result cache
>     
> -   [Oracle Database Data Warehousing Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DWHSG9070)
>     
>     to learn more about star transformations and query rewrite
> -   [Oracle Database In-Memory Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-BFA53515-7643-41E5-A296-654AB4A9F9E7) to learn more about Database In-Memory features
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN001) for complete information about the preceding initialization parameters

### Enabling Optimizer Features

The `OPTIMIZER_FEATURES_ENABLE` initialization parameter (or hint) controls a set of optimizer-related features, depending on the database release.

The parameter accepts one of a list of valid string values corresponding to the release numbers, such as `11.2.0.2` or `12.2.0.1`. You can use this parameter to preserve the old behavior of the optimizer after a database upgrade. For example, if you upgrade Oracle Database 12c Release 1 (12.1.0.2) to Oracle Database 12c Release 2 (12.2.0.1), then the default value of the `OPTIMIZER_FEATURES_ENABLE` parameter changes from `12.1.0.2` to `12.2.0.1`.

For backward compatibility, you may not want the execution plans to change because of new optimizer features in a new release. In such cases, you can set `OPTIMIZER_FEATURES_ENABLE` to an earlier version. If you upgrade to a new release, and if you want to enable the features in the new release, then you do not need to explicitly set the `OPTIMIZER_FEATURES_ENABLE` initialization parameter.

> Caution:
> 
> Oracle does not recommend explicitly setting the `OPTIMIZER_FEATURES_ENABLE` initialization parameter to an earlier release. To avoid SQL performance regression that may result from execution plan changes, consider using SQL plan management instead.

Assumptions

This tutorial assumes the following:

-   You recently upgraded the database from Oracle Database 12c Release 1 (12 1.0.2) to Oracle Database 12c Release 2 (12.2.0.1).
    
-   You want to preserve the optimizer behavior from the earlier release.
    

To enable query optimizer features for a specific release:

1.  Log in to the database with the appropriate privileges, and then query the current optimizer features settings.
    
    For example, run the following SQL\*Plus command:
    
    ```
    SQL> SHOW PARAMETER optimizer_features_enable
     
    NAME                                 TYPE        VALUE
    ------------------------------------ ----------- --------
    optimizer_features_enable            string      12.2.0.1
    ```
    
2.  Set the optimizer features setting at the instance or session level.
    
    For example, run the following SQL statement to set the optimizer version to `12.1.0.2`:
    
    ```
    SQL> ALTER SYSTEM SET OPTIMIZER_FEATURES_ENABLE='12.1.0.2';
    ```
    
    The preceding statement restores the optimizer functionality that existed in Oracle Database 12c Release 1 (12.1.0.2).
    

> See Also:
> 
> -   "[Managing SQL Plan Baselines](managing-sql-plan-baselines.md)"
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10141) to learn about optimizer features enabled when you set `OPTIMIZER_FEATURES_ENABLE` to different release values

### Choosing an Optimizer Goal

The **optimizer goal** is the prioritization of resource usage by the optimizer.

Using the `OPTIMIZER_MODE` initialization parameter, you can set the following optimizer goals:

-   Best [throughput](glossary.md) (default)
    
    When you set the `OPTIMIZER_MODE` value to `ALL_ROWS`, the database uses the least amount of resources necessary to process all rows that the statement accessed.
    
    For batch applications such as Oracle Reports, optimize for best throughput. Usually, throughput is more important in batch applications because the user is only concerned with the time necessary for the application to complete. Response time is less important because the user does not examine the results of individual statements while the application is running.
    
-   Best [response time](glossary.md)
    
    When you set the `OPTIMIZER_MODE` value to `FIRST_ROWS_``n`, the database optimizes with a goal of best response time to return the first n rows, where n equals `1`, `10`, `100`, or `1000`.
    
    For interactive applications in Oracle Forms or SQL\*Plus, optimize for response time. Usually, response time is important because the interactive user is waiting to see the first row or rows that the statement accessed.
    

Assumptions

This tutorial assumes the following:

-   The primary application is interactive, so you want to set the optimizer goal for the database instance to minimize response time.
    
-   For the current session only, you want to run a report and optimize for throughput.
    

To enable query optimizer features for a specific release:

1.  Connect SQL\*Plus to the database with the appropriate privileges, and then query the current optimizer mode.
    
    For example, run the following SQL\*Plus command:
    
    ```
    dba1@PROD> SHOW PARAMETER OPTIMIZER_MODE
    
    NAME                                 TYPE        VALUE
    ------------------------------------ ----------- --------
    optimizer_mode                       string      ALL_ROWS
    ```
    
2.  At the instance level, optimize for response time.
    
    For example, run the following SQL statement to configure the system to retrieve the first 10 rows as quickly as possible:
    
    ```
    SQL> ALTER SYSTEM SET OPTIMIZER_MODE='FIRST_ROWS_10';
    ```
    
3.  At the session level only, optimize for throughput before running a report.
    
    For example, run the following SQL statement to configure only this session to optimize for throughput:
    
    ```
    SQL> ALTER SESSION SET OPTIMIZER_MODE='ALL_ROWS';
    ```
    

> See Also:
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10141) to learn about the `OPTIMIZER_MODE` initialization parameter

### Controlling Adaptive Optimization

In Oracle Database, **adaptive query optimization** is the process by which the optimizer adapts an execution plan based on statistics collected at run time.

Adaptive plans are enabled when the following initialization parameters are set:

-   `OPTIMIZER_ADAPTIVE_PLANS` is `TRUE` (default)
    
-   `OPTIMIZER_FEATURES_ENABLE` is `12.1.0.1` or later
    
-   `OPTIMIZER_ADAPTIVE_REPORTING_ONLY` is `FALSE` (default)
    

If `OPTIMIZER_ADAPTIVE_REPORTING_ONLY` is set to `true`, then adaptive optimization runs in reporting-only mode. In this case, the database gathers information required for adaptive optimization, but does not change the plans. An adaptive plan always chooses the default plan, but the database collects information about the execution as if the parameter were set to `false`.

Adaptive statistics are enabled when the following initialization parameters are set:

-   `OPTIMIZER_ADAPTIVE_STATISTICS` is `TRUE` (the default is `FALSE`)
    
-   `OPTIMIZER_FEATURES_ENABLE` is `12.1.0.1` or later
    

Assumptions

This tutorial assumes the following:

-   The `OPTIMIZER_FEATURES_ENABLE` initialization parameter is set to `12.1.0.1` or later.
    
-   The `OPTIMIZER_ADAPTIVE_REPORTING_ONLY` initialization parameter is set to `false` (default).
    
-   You want to disable adaptive plans for testing purposes so that the database generates only reports.
    

To disable adaptive plans:

1.  Connect SQL\*Plus to the database as `SYSTEM`, and then query the current settings.
    
    For example, run the following SQL\*Plus command:
    
    ```
    SHOW PARAMETER OPTIMIZER_ADAPTIVE_REPORTING_ONLY
    
    NAME                                 TYPE        VALUE
    ------------------------------------ ----------- -----
    optimizer_adaptive_reporting_only    boolean     FALSE
    ```
    
2.  At the session level, set the `OPTIMIZER_ADAPTIVE_REPORTING_ONLY` initialization parameter to `true`.
    
    For example, in SQL\*Plus run the following SQL statement:
    
    ```
    ALTER SESSION SET OPTIMIZER_ADAPTIVE_REPORTING_ONLY=true;
    ```
    
3.  Run a query.
    
4.  Run `DBMS_XPLAN.DISPLAY_CURSOR` with the `+REPORT` parameter.
    
    When the `+REPORT` parameter is set, the report shows the plan the optimizer would have picked if automatic reoptimization had been enabled.
    

> See Also:
> 
> -   "[About Adaptive Query Optimization](query-optimizer-concepts.md)"
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10327) to learn about the `OPTIMIZER_ADAPTIVE_REPORTING_ONLY` initialization parameter
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS70136) to learn about the `+REPORT` parameter of the `DBMS_XPLAN.DISPLAY_CURSOR` function
