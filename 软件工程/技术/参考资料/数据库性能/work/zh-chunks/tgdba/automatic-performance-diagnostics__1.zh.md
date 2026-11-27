## 查看 ADDM 分析结果：示例

请考虑 [示例 7-1](automatic-performance-diagnostics.zh.md) 中 ADDM 报告的一个部分。

示例 7-1 ADDM 报告示例

```
FINDING 1: 31% impact (7798 seconds) 
------------------------------------ 
SQL statements were not shared due to the usage of literals. This resulted in 
additional hard parses which were consuming significant database time.

RECOMMENDATION 1: Application Analysis, 31% benefit (7798 seconds)
  ACTION: Investigate application logic for possible use of bind variables
    instead of literals. Alternatively, you may set the parameter 
    "cursor_sharing" to "force".
  RATIONALE: SQL statements with PLAN_HASH_VALUE 3106087033 were found to be
    using literals. Look in V$SQL for examples of such SQL statements.
```

在 [示例 7-1](automatic-performance-diagnostics.zh.md) 中，该发现指向一个特定的根因，即在 SQL 语句中使用字面量（literal），据估计在分析期间其影响约占全部 `DB` `time` 的 31%。

该发现关联一条建议，由一项操作（action）和一条理由（rationale）组成。操作针对发现的问题给出了解决方案，据估计在分析期间可获得最高达 `DB` `time` 的 31% 的最大收益。请注意，收益按占全部 `DB` `time` 的比例给出，而不是按占该发现影响的百分比给出。理由提供了关于跟踪可能使用了字面量并导致此性能问题的潜在 SQL 语句的附加信息。DBA 可以使用指定的可能有问题的 SQL 语句的计划哈希值（plan hash value），快速检查若干示例语句。

当某个特定问题有多个成因时，ADDM 可能会报告多个问题发现和症状发现。在这种情况下，这些多个发现的影响可能包含相同的 `DB` `time` 部分。由于各发现的性能问题可能重叠，所有发现的影响之和可能超过 `DB` `time` 的 100%。例如，如果系统执行大量读取，则 ADDM 可能会将因 I/O 活动而占用 50% `DB` `time` 的某个 SQL 语句报告为一个发现，而将占 `DB` `time` 的 75% 的容量不足的缓冲区缓存（buffer cache）报告为另一个发现。

当一个问题发现关联多条建议时，这些建议可能包含解决问题的备选方案。在这种情况下，各建议的收益之和可能高于该发现的影响。

在适当情况下，一项 ADDM 操作可能提供多个解决方案供您选择。在本示例中，最有效的解决方案是使用绑定变量（bind variable）。但是，修改应用程序通常比较困难。更改 `CURSOR_SHARING` 初始化参数的值实现起来要容易得多，而且可以带来显著的改进。

# 设置 ADDM

自动数据库诊断监视（automatic database diagnostic monitoring）在默认情况下处于启用状态，并由 `CONTROL_MANAGEMENT_PACK_ACCESS` 和 `STATISTICS_LEVEL` 初始化参数控制。

应将 `CONTROL_MANAGEMENT_PACK_ACCESS` 参数设置为 `DIAGNOSTIC` 或 `DIAGNOSTIC+TUNING`，以启用自动数据库诊断监视。默认设置为 `DIAGNOSTIC+TUNING`。将 `CONTROL_MANAGEMENT_PACK_ACCESS` 设置为 `NONE` 将禁用 ADDM。

应将 `STATISTICS_LEVEL` 参数设置为 `TYPICAL` 或 `ALL`，以启用自动数据库诊断监视。默认设置为 `TYPICAL`。将 `STATISTICS_LEVEL` 设置为 `BASIC` 会禁用许多 Oracle Database 功能（包括 ADDM），因此强烈不建议这样做。

> 另请参阅：
> 
> 有关 [`CONTROL_MANAGEMENT_PACK_ACCESS`](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-A5CA11BA-AE1F-4A2E-9C59-A98BA1F4E5C2) 和 [`STATISTICS_LEVEL`](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-16B23F95-8644-407A-A6C8-E85CADFA61FF) 初始化参数的信息，请参见 Oracle Database Reference

ADDM 对 I/O 性能的分析部分地依赖于一个参数 `DBIO_EXPECTED`，该参数描述了 I/O 子系统的预期性能。`DBIO_EXPECTED` 的值是以微秒为单位的读取单个数据库块所需的平均时间。Oracle Database 使用默认值 10 毫秒，该值对大多数现代硬盘驱动器都是合适的。如果您的硬件差异很大——例如非常旧的硬件或速度非常快的 RAM 磁盘——则应考虑使用不同的值。

要确定 DBIO\_EXPECTED 参数的正确设置：

1.  测量您的硬件读取单个数据库块的平均读取时间。
    
    请注意，此测量针对的是随机 I/O，如果您使用标准硬盘驱动器，则其中包含寻道时间。硬盘驱动器的典型值在 5000 到 20000 微秒之间。
    
2.  为所有后续 ADDM 执行设置一次该值。
    
    例如，如果测量值为 8000 微秒，您应以 SYS 用户身份执行以下命令：
    
    ```
    EXECUTE DBMS_ADVISOR.SET_DEFAULT_TASK_PARAMETER(
                         'ADDM', 'DBIO_EXPECTED', 8000);
    ```
    

# 使用 ADDM 诊断数据库性能问题

要诊断数据库性能问题，首先应查看每次拍摄 AWR 快照时自动创建的 ADDM 分析结果。如果需要进行不同的分析（例如更长的分析时段、使用不同的 `DBIO_EXPECTED` 设置或更改分析模式），您可以按照本节所述手动运行 ADDM。

ADDM 可以分析（同一数据库上的）任意两个 AWR 快照，只要这两个快照仍存储在 AWR 中（尚未被清除）。ADDM 只能分析在开始快照之前启动并一直运行到结束快照的实例。此外，ADDM 不会分析在生成 AWR 快照时遇到重大错误的实例。在这种情况下，ADDM 将分析未遇到这些问题的最大实例子集。

诊断监视的主要界面是 Cloud Control。只要有可能，请按照 [Oracle Database 2 Day + Performance Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT020) 中的说明使用 Cloud Control 运行 ADDM。如果无法使用 Cloud Control，则使用 `DBMS_ADDM` 包运行 ADDM。要运行 `DBMS_ADDM` API，必须向用户授予 `ADVISOR` 权限。

本节包含以下主题：

-   [在数据库模式下运行 ADDM](automatic-performance-diagnostics.zh.md)
    
-   [在实例模式下运行 ADDM](automatic-performance-diagnostics.zh.md)
    
-   [在部分模式下运行 ADDM](automatic-performance-diagnostics.zh.md)
    
-   [显示 ADDM 报告](automatic-performance-diagnostics.zh.md)
    

> 另请参阅：
> 
> 有关 `DBMS_ADDM` 包的信息，请参见 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS232)

## 在数据库模式下运行 ADDM

对于 Oracle RAC（真实应用集群）配置，您可以在数据库模式下运行 ADDM，以分析数据库的所有实例。对于单实例配置，您仍然可以在数据库模式下运行 ADDM；此时 ADDM 的行为与在实例模式下运行时相同。

要在数据库模式下运行 ADDM，请使用 `DBMS_ADDM`.`ANALYZE_DB` 过程：

```
BEGIN
DBMS_ADDM.ANALYZE_DB (
   task_name           IN OUT VARCHAR2,
   begin_snapshot      IN     NUMBER,
   end_snapshot        IN     NUMBER,
   db_id               IN     NUMBER := NULL);
END;
/
```

`task_name` 参数指定将要创建的分析任务的名称。`begin_snapshot` 参数指定分析时段内开始快照的快照编号。`end_snapshot` 参数指定分析时段内结束快照的快照编号。`db_id` 参数指定将要分析的数据库的数据库标识符。如果未指定，此参数默认为您当前所连接数据库的数据库标识符。

以下示例以数据库分析模式创建一个 ADDM 任务，并执行该任务以诊断快照 137 和 145 所定义时间段内整个数据库的性能：

```
VAR tname VARCHAR2(30);
BEGIN
  :tname := 'ADDM for 7PM to 9PM';
  DBMS_ADDM.ANALYZE_DB(:tname, 137, 145);
END;
/
```

## 在实例模式下运行 ADDM

要分析数据库的特定实例，您可以在实例模式下运行 ADDM。要在实例模式下运行 ADDM，请使用 `DBMS_ADDM`.`ANALYZE_INST` 过程：

```
BEGIN
DBMS_ADDM.ANALYZE_INST (
   task_name           IN OUT VARCHAR2,
   begin_snapshot      IN     NUMBER,
   end_snapshot        IN     NUMBER,
   instance_number     IN     NUMBER := NULL,
   db_id               IN     NUMBER := NULL);
END;
/
```

`task_name` 参数指定将要创建的分析任务的名称。`begin_snapshot` 参数指定分析时段内开始快照的快照编号。`end_snapshot` 参数指定分析时段内结束快照的快照编号。`instance_number` 参数指定将要分析的实例的实例编号。如果未指定，此参数默认为您当前所连接实例的实例编号。`db_id` 参数指定将要分析的数据库的数据库标识符。如果未指定，此参数默认为您当前所连接数据库的数据库标识符。

以下示例以实例分析模式创建一个 ADDM 任务，并执行该任务以诊断快照 137 和 145 所定义时间段内实例编号 1 的性能：

```
VAR tname VARCHAR2(30);
BEGIN
  :tname := 'my ADDM for 7PM to 9PM';
  DBMS_ADDM.ANALYZE_INST(:tname, 137, 145, 1);
END;
/
```

## 在部分模式下运行 ADDM

要分析所有数据库实例中的一部分，您可以在部分模式下运行 ADDM。要在部分模式下运行 ADDM，请使用 `DBMS_ADDM`.`ANALYZE_PARTIAL` 过程：

```
BEGIN
DBMS_ADDM.ANALYZE_PARTIAL (
   task_name           IN OUT VARCHAR2,
   instance_numbers    IN     VARCHAR2,
   begin_snapshot      IN     NUMBER,
   end_snapshot        IN     NUMBER,
   db_id               IN     NUMBER := NULL);
END;
/
```

`task_name` 参数指定将要创建的分析任务的名称。`instance_numbers` 参数指定将要分析的实例编号的逗号分隔列表。`begin_snapshot` 参数指定分析时段内开始快照的快照编号。`end_snapshot` 参数指定分析时段内结束快照的快照编号。`db_id` 参数指定将要分析的数据库的数据库标识符。如果未指定，此参数默认为您当前所连接数据库的数据库标识符。

以下示例以部分分析模式创建一个 ADDM 任务，并执行该任务以诊断快照 137 和 145 所定义时间段内实例编号 1、2 和 4 的性能：

```
VAR tname VARCHAR2(30);
BEGIN
  :tname := 'my ADDM for 7PM to 9PM';
  DBMS_ADDM.ANALYZE_PARTIAL(:tname, '1,2,4', 137, 145);
END;
/
```

## 显示 ADDM 报告

要显示已执行 ADDM 任务的文本报告，请使用 `DBMS_ADDM`.`GET_REPORT` 函数：

```
DBMS_ADDM.GET_REPORT (
   task_name           IN VARCHAR2
  RETURN CLOB);
```

以下示例使用 `tname` 变量显示由其任务名称指定的 ADDM 任务的文本报告：

```
SET LONG 1000000 PAGESIZE 0;
SELECT DBMS_ADDM.GET_REPORT(:tname) FROM DUAL;
```

请注意，报告的返回类型为 `CLOB`，其格式被设置为适合 80 的行宽。有关查看 ADDM 报告中 ADDM 分析结果的信息，请参见“[ADDM 分析结果](automatic-performance-diagnostics.zh.md)”。

# ADDM 视图

通常，您应使用 Cloud Control 或 `DBMS_ADDM` 包子程序查看 ADDM 分析。

但是，您也可以使用 `DBA_ADDM_*` 和 `DBA_ADVISOR_*` 视图获取 ADDM 信息。这组视图包括：

-   `DBA_ADVISOR_FINDINGS`
    
    此视图显示所有顾问发现的所有发现。每个发现都带有相关的发现 ID、名称和类型。对于具有多次执行的任务，还会列出与每个发现关联的每次任务执行的名称。
    
-   `DBA_ADDM_FINDINGS`
    
    此视图包含相关的 `DBA_ADVISOR_FINDINGS` 视图中显示的发现的子集。此视图仅显示所有顾问发现的 ADDM 发现。每个 ADDM 发现都带有相关的发现 ID、名称和类型。
    
-   `DBA_ADVISOR_FINDING_NAMES`
    
    此视图列出在顾问框架中注册的所有发现名称。
    
-   `DBA_ADVISOR_RECOMMENDATIONS`
    
    此视图显示已完成的诊断任务的结果，其中包含针对每次执行中识别出的问题的建议。应按照 `RANK` 列的顺序查看建议，因为该列传达了建议所对应问题的严重程度。`BENEFIT` 列显示执行建议后您可以预期的系统收益。对于具有多次执行的任务，还会列出与每个顾问任务关联的每次任务执行的名称。
    
-   `DBA_ADVISOR_TASKS`
    
    此视图提供有关现有任务的基本信息，例如任务 ID、任务名称以及任务的创建时间。对于具有多次执行的任务，还会列出与每个顾问任务关联的最后一次或当前执行的名称和类型。
    

> 另请参阅：
> 
> -   有关 `DBA_ADDM_*` 和 `DBA_ADVISOR_*` 视图的更多信息，请参见 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN002)
>     
> -   “[显示 ADDM 报告](automatic-performance-diagnostics.zh.md)”
