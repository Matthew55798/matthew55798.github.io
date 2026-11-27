本章介绍如何为 Oracle Database 收集数据库统计信息，包含以下主题：

-   [关于收集数据库统计信息](gathering-database-statistics.zh.md)
    
-   [管理自动工作负载仓库](gathering-database-statistics.zh.md)
    
-   [生成自动工作负载仓库报告](gathering-database-statistics.zh.md)
    
-   [生成性能中心活动报告](gathering-database-statistics.zh.md)
    

# 关于收集数据库统计信息

Oracle Database 会自动将大多数统计信息在所有级别（会话级别除外）的累计值和增量值持久保存到自动工作负载仓库（Automatic Workload Repository，AWR）中。此过程按固定时间间隔重复执行，结果被捕获到 AWR 快照（snapshot）中。快照捕获的增量值表示每个统计信息在该时间段内的变化情况。

统计基线（statistical baseline）是通常在系统以最优水平良好运行的时间段内采集的一组统计信息速率。使用统计基线诊断性能问题的方法是将基线中捕获的统计信息与性能不佳期间捕获的统计信息进行比较。这样您可以识别出可能显著增加并可能是问题原因的特定统计信息。AWR 支持通过将一对或一个范围的 AWR 快照指定并保留为基线来捕获基线数据。

指标（metric）通常是累计统计信息的变化速率。您可以针对各种单位来衡量该速率，包括时间、事务数或数据库调用次数。例如，每秒数据库调用次数就是一个指标。指标值通过某些 `V$` 视图公开显示，这些值是在一个相当短的时间间隔（通常为 60 秒）内的平均值。近期指标值的历史记录可通过 `V$` 视图获得，某些数据也会由 AWR 快照持久保存。

以下各节介绍使您能够更有效地收集数据库统计信息的各种 Oracle Database 功能：

-   [自动工作负载仓库](gathering-database-statistics.zh.md)
    
-   [快照](gathering-database-statistics.zh.md)
    
-   [基线](gathering-database-statistics.zh.md)
    
-   [空间消耗](gathering-database-statistics.zh.md)
    
-   [自适应阈值](gathering-database-statistics.zh.md)
    

> 注意：
> 
> -   在可插拔数据库（pluggable database，PDB）中使用 AWR 功能时，数据可见性和权限要求可能有所不同。有关可管理性功能（包括 AWR 功能）如何在多租户容器数据库（multitenant container database，CDB）中工作的信息，请参见 [Oracle Multitenant Administrator’s Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=MULTI-GUID-DF42C0D3-8968-4810-9327-9D176337D356)。
>    
> -   使用本章所述的 AWR 功能需要获得 Oracle Diagnostic Pack 的许可。

## 自动工作负载仓库

AWR 收集、处理和维护用于问题检测和自调优（self-tuning）目的的性能统计信息。这些收集到的数据既存储在内存中，也存储在数据库中，并同时显示在报告和视图中。

由 AWR 收集和处理的统计信息包括：

-   确定数据库段（segment）的访问和使用统计信息的对象统计信息（object statistics）
    
-   基于活动时间使用情况的时间模型统计信息（time model statistics），显示在 `V$SYS_TIME_MODEL` 和 `V$SESS_TIME_MODEL` 视图中
    
-   在 `V$SYSSTAT` 和 `V$SESSTAT` 视图中收集的部分系统和会话统计信息
    
-   基于经过时间（elapsed time）和 CPU 时间等条件，对系统产生最高负载的 SQL 语句
    
-   活动会话历史（Active Session History，ASH）统计信息，表示近期会话活动的历史记录
    

> 另请参见：
> 
> -   有关各类数据库统计信息的信息，请参见“[关于数据库统计信息](measuring-database-performance.zh.md)”
>    
> -   有关视图 `V$SYS_TIME_MODEL`、`V$SESS_TIME_MODEL`、`V$SYSSTAT` 和 `V$SESSTAT` 的更多信息，请参见 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN)

## 快照

快照是特定时间段的历史数据集，自动数据库诊断监视器（Automatic Database Diagnostic Monitor，ADDM）使用这些数据集进行性能比较。默认情况下，Oracle Database 每小时自动生成一次性能数据快照，并在 AWR 中保留统计信息 8 天。您也可以手动创建快照或更改快照保留期，但通常没有必要。

AWR 比较快照之间的差异，根据对系统负载的影响来确定要捕获哪些 SQL 语句。这减少了随时间推移必须捕获的 SQL 语句数量。快照创建后，ADDM 会分析快照中捕获的数据以执行其性能分析。

> 另请参见：
> 
> 有关管理快照的信息，请参见“[管理快照](gathering-database-statistics.zh.md)”

## 基线

基线（baseline）是在出现性能问题时为与其他快照进行比较而保留的来自特定时间段的一组快照。基线中包含的快照被排除在自动 AWR 清除（purging）过程之外，并无限期保留。

可用的基线有以下几种类型：

-   [固定基线](gathering-database-statistics.zh.md)
    
-   [移动窗口基线](gathering-database-statistics.zh.md)
    
-   [基线模板](gathering-database-statistics.zh.md)
    

### 固定基线

固定基线（fixed baseline）对应您指定的过去一段固定的连续时间段。在创建固定基线之前，请仔细考虑您选择作为基线的时间段，因为基线应代表系统以最优水平运行时的状态。将来，您可以将该基线与性能不佳期间捕获的其他基线或快照进行比较，以分析性能随时间的下降情况。

> 另请参见：
> 
> 有关管理固定基线的信息，请参见“[管理基线](gathering-database-statistics.zh.md)”

### 移动窗口基线

移动窗口基线（moving window baseline）对应 AWR 保留期内存在的所有 AWR 数据。这在您使用自适应阈值（adaptive thresholds）时非常有用，因为数据库可以使用整个 AWR 保留期内的 AWR 数据来计算指标阈值。

Oracle Database 会自动维护一个系统定义的移动窗口基线。系统定义的移动窗口基线的默认窗口大小是当前 AWR 保留期，默认情况下为 8 天。如果您计划使用自适应阈值，请考虑使用更大的移动窗口（例如 30 天）以准确计算阈值。您可以通过将移动窗口的天数更改为等于或小于 AWR 保留期天数的值来调整移动窗口基线的大小。因此，要增大移动窗口，必须首先相应地增大 AWR 保留期。

> 另请参见：
> 
> 有关调整移动窗口基线的信息，请参见“[调整默认移动窗口基线的大小](gathering-database-statistics.zh.md)”

### 基线模板

基线模板（baseline template）使您能够为将来一段连续的时间段创建基线。基线模板有两种类型：

-   [单次基线模板](gathering-database-statistics.zh.md)
    
-   [重复基线模板](gathering-database-statistics.zh.md)
    

> 另请参见：
> 
> 有关管理基线模板的信息，请参见“[管理基线模板](gathering-database-statistics.zh.md)”

#### 单次基线模板

使用单次基线模板（single baseline template）为将来单个连续的时间段创建基线。如果您事先知道将来打算捕获的时间段，这将非常有用。例如，您可能希望在计划于即将到来的周末进行的系统测试期间捕获 AWR 数据。在这种情况下，您可以创建单次基线模板，以自动捕获测试发生时的时间段。

#### 重复基线模板

使用重复基线模板（repeating baseline template）根据重复的时间计划创建和删除基线。如果您希望 Oracle Database 持续自动捕获一段连续的时间段，这将非常有用。例如，您可能希望在一个月内捕获每个周一上午的 AWR 数据。在这种情况下，您可以创建重复基线模板，按重复计划为每个周一自动创建基线，并在指定的到期间隔（例如一个月）后自动删除较早的基线。

## 空间消耗

AWR 消耗的空间由以下几个因素决定：

-   任意时刻数据库中活动会话（active session）的数量
    
-   快照间隔
    
    快照间隔决定捕获快照的频率。较小的快照间隔会提高频率，从而增加 AWR 收集的数据量。
    
-   历史数据保留期
    
    保留期决定这些数据在被清除之前保留多长时间。较长的保留期会增加 AWR 消耗的空间。
    

默认情况下，Oracle Database 每小时捕获一次快照，并在数据库中保留 8 天。在这些默认设置下，平均有 10 个并发活动会话的典型系统，其 AWR 数据大约需要 200 至 300 MB 的空间。

为减少 AWR 空间消耗，请增大快照间隔并缩短保留期。在缩短保留期时，请注意，Oracle Database 的若干自管理功能依赖于 AWR 数据才能正常运行。数据不足会影响这些组件和功能的有效性和准确性，包括：

-   自动数据库诊断监视器（ADDM）
    
-   SQL 调优顾问（SQL Tuning Advisor）
    
-   撤销顾问（Undo Advisor）
    
-   段顾问（Segment Advisor）
    

如果可能，Oracle 建议您将 AWR 保留期设置得足够长，以捕获至少一个完整的工作负载周期。如果您的系统经历每周工作负载周期（例如工作日为 OLTP 工作负载，周末为批处理作业），则无需更改默认的 8 天 AWR 保留期。但是，如果您的系统在月末结账期间承受每月峰值负载，则可能需要将保留期设置为一个月。

在特殊情况下，您可以通过将快照间隔设置为 0 来禁用自动快照收集。在这种情况下，工作负载和统计数据的自动收集将停止，并且大多数 Oracle Database 自管理功能无法运行。此外，您无法手动创建快照。因此，Oracle 强烈建议不要禁用自动快照收集。

> 注意：
> 
> 默认情况下，Oracle Database 使用 `SYSAUX` 表空间存储 AWR 数据。从 Oracle Database 19c 开始，您可以指定任何其他表空间来存储 AWR 数据，以避免 `SYSAUX` 表空间过载。

> 另请参见：
> 
> 有关更改快照间隔和保留期默认值的信息，请参见“[修改快照设置](gathering-database-statistics.zh.md)”

## 自适应阈值

自适应阈值使您能够监视和检测性能问题，同时最大限度地减少管理开销。自适应阈值使用从移动窗口基线中捕获的指标值派生的统计信息，自动为某些系统指标设置警告和严重警报阈值。这些阈值的统计信息每周重新计算一次，随着系统性能随时间演变，可能会产生新的阈值。此外，自适应阈值可以根据周期性工作负载模式，为一天或一周中的不同时间计算不同的阈值。

例如，许多数据库在白天支持联机事务处理（online transaction processing，OLTP）工作负载，在夜间进行批处理。每事务响应时间这一性能指标可用于检测白天 OLTP 性能的下降。但是，适合 OLTP 的阈值通常对于批处理工作负载来说太低，因为批处理工作负载中长事务可能很常见。因此，适合 OLTP 的阈值可能在批处理期间触发频繁的虚假性能警报。自适应阈值可以检测此类工作负载模式，并自动为白天和夜间设置不同的阈值。

自适应阈值有两种类型：

-   [最大值百分比阈值](gathering-database-statistics.zh.md)
    
-   [显著性水平阈值](gathering-database-statistics.zh.md)
    

### 最大值百分比阈值

最大值百分比阈值（percentage of maximum threshold）的阈值计算为移动窗口基线中观测到的数据最大值的某个百分比倍数。

当系统按峰值工作负载进行配置，并且您希望在当前工作负载量接近或超过之前的高值时收到警报时，最大值百分比阈值最为有用。具有未知但有明确限制值的指标是这些设置的主要候选对象。例如，每秒生成的重做（redo）量指标通常是最大值百分比阈值的不错候选对象。

### 显著性水平阈值

显著性水平阈值（significance level threshold）的阈值设置为一个统计百分位数，该百分位数表示根据移动窗口基线中的数据，观测到高于该阈值值的值的罕见程度。

对于在系统正常运行期间表现出统计稳定行为、但在系统性能不佳时可能在大范围内波动的指标，显著性水平阈值最为有用。例如，对于调优良好的 OLTP 系统，每事务响应时间指标应保持稳定，但在出现性能问题时可能大幅波动。显著性水平阈值旨在当条件同时产生异常的指标值和异常的系统性能时生成警报。

显著性水平阈值可以设置为以下级别之一：

-   高（High，.95）
    
    预计每 100 次观测中只有 5 次会超过此值。
    
-   很高（Very High，.99）
    
    预计每 100 次观测中只有 1 次会超过此值。
    
-   严重（Severe，.999）
    
    预计每 1,000 次观测中只有 1 次会超过此值。
    
-   极端（Extreme，.9999）
    
    预计每 10,000 次观测中只有 1 次会超过此值。
    

当您指定显著性水平阈值时，Oracle Database 会执行内部计算来设置阈值。在某些情况下，Oracle Database 无法使用基线中的数据在较高显著性水平下确定阈值，此时不会设置显著性水平阈值。

如果您指定了严重（.999）或极端（.9999）显著性水平阈值，但没有按预期收到警报，请尝试将显著性水平阈值设置为较低的值，例如很高（.99）或高（.95）。或者，请考虑改用最大值百分比阈值。如果您更改阈值后发现收到的警报过多，请尝试增加触发警报所需的发生次数。

> 注意：
> 
> 管理基线指标的主要界面是 Oracle Enterprise Manager Cloud Control（Cloud Control）。要为基线指标创建自适应阈值，请按照 [Oracle Database 2 Day + Performance Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT334) 中的说明使用 Cloud Control。

> 另请参见：
> 
> -   有关移动窗口基线的信息，请参见“[移动窗口基线](gathering-database-statistics.zh.md)”
>    
> -   有关管理基线指标的信息，请参见“[管理基线](gathering-database-statistics.zh.md)”

# 管理自动工作负载仓库

本节介绍如何管理 Oracle Database 的 AWR 功能，包含以下主题：

-   [启用自动工作负载仓库](gathering-database-statistics.zh.md)
    
-   [管理快照](gathering-database-statistics.zh.md)
    
-   [管理基线](gathering-database-statistics.zh.md)
    
-   [管理基线模板](gathering-database-statistics.zh.md)
    
-   [将自动工作负载仓库数据传输到其他系统](gathering-database-statistics.zh.md)
    
-   [使用自动工作负载仓库视图](gathering-database-statistics.zh.md)
    
-   [在多租户环境中管理自动工作负载仓库](gathering-database-statistics.zh.md)
    
-   [在 Active Data Guard 备用数据库中管理自动工作负载仓库](gathering-database-statistics.zh.md)
    

> 另请参见：
> 
> 有关 AWR 的说明，请参见“[自动工作负载仓库](gathering-database-statistics.zh.md)”

## 启用自动工作负载仓库

使用 AWR 收集数据库统计信息默认处于启用状态，并由 `STATISTICS_LEVEL` 初始化参数控制。

要启用由 AWR 进行的统计信息收集：

-   将 `STATISTICS_LEVEL` 参数设置为 `TYPICAL` 或 `ALL`。
    
    此参数的默认设置为 `TYPICAL`。
    

将 `STATISTICS_LEVEL` 设置为 `BASIC` 会禁用许多 Oracle Database 功能（包括 AWR），因此不建议这样做。如果 `STATISTICS_LEVEL` 设置为 `BASIC`，您仍然可以使用 `DBMS_WORKLOAD_REPOSITORY` 包手动捕获 AWR 统计信息。但是，由于许多系统统计信息（例如段统计信息和内存顾问（memory advisor）信息）的内存收集将被禁用，这些快照中捕获的统计信息可能不完整。

> 另请参见：
> 
> 有关 `STATISTICS_LEVEL` 初始化参数的信息，请参见 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN10214)

## 管理快照

默认情况下，Oracle Database 每小时生成一次快照，并在工作负载仓库中保留统计信息 8 天。必要时，您可以手动创建或删除快照，并修改快照设置。

本节介绍如何管理快照，包含以下主题：

-   [用于管理快照的用户界面](gathering-database-statistics.zh.md)
    
-   [创建快照](gathering-database-statistics.zh.md)
    
-   [删除快照](gathering-database-statistics.zh.md)
    
-   [修改快照设置](gathering-database-statistics.zh.md)
    

> 另请参见：
> 
> 有关快照的信息，请参见“[快照](gathering-database-statistics.zh.md)”

### 用于管理快照的用户界面

管理快照的主要界面是 Oracle Enterprise Manager Cloud Control（Cloud Control）。只要有可能，您就应该使用 Cloud Control 管理快照。

如果 Cloud Control 不可用，则在命令行界面中使用 `DBMS_WORKLOAD_REPOSITORY` 包管理快照。调用 `DBMS_WORKLOAD_REPOSITORY` 过程需要 DBA 角色。

> 另请参见：
> 
> 有关 `DBMS_WORKLOAD_REPOSITORY` 包的信息，请参见 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093)

### 创建快照

默认情况下，Oracle Database 每小时自动生成一次快照。但是，您可能希望手动创建快照，以在与自动生成的快照不同的时间捕获统计信息。

使用命令行界面创建快照

要手动创建快照，请使用 `CREATE_SNAPSHOT` 过程。以下示例演示了 `CREATE_SNAPSHOT` 过程调用。

```
BEGIN
  DBMS_WORKLOAD_REPOSITORY.CREATE_SNAPSHOT ();
END;
/
```

在此示例中，快照会立即在本地数据库实例上创建。要查看现有快照的信息，请使用 `DBA_HIST_SNAPSHOT` 视图。

> 注意：
> 
> 您可以将 `CREATE_SNAPSHOT` 过程的 `flush_level` 参数值指定为 TYPICAL 或 ALL。flush 级别的默认值为 TYPICAL。
> 
> flush 级别表示要捕获的 AWR 统计信息的广度和深度。如果要捕获所有 AWR 统计信息，请将 flush 级别设置为 ALL。如果出于性能原因要跳过少数 AWR 统计信息（例如 SQL 统计信息、段统计信息以及文件和表空间统计信息），请将 flush 级别设置为 TYPICAL。

> 另请参见：
> 
> -   有关 `DBMS_WORKLOAD_REPOSITORY` 包的信息，请参见 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093)
>    
> -   有关 `DBA_HIST_SNAPSHOT` 视图的信息，请参见 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN23442)

### 删除快照

默认情况下，Oracle Database 会自动清除在 AWR 中存储超过 8 天的快照。但是，您可能希望手动删除一个范围的快照以释放空间。

使用命令行界面删除快照

要手动删除一个范围的快照，请使用 `DROP_SNAPSHOT_RANGE` 过程。以下示例演示了 `DROP_SNAPSHOT_RANGE` 过程调用。

```
BEGIN
  DBMS_WORKLOAD_REPOSITORY.DROP_SNAPSHOT_RANGE (low_snap_id  => 22, 
                                                high_snap_id => 32, 
                                                dbid         => 3310949047);
END;
/
```

在此示例中，快照 ID 从 22 到 32 的快照会立即从数据库标识符为 `3310949047` 的数据库实例中删除。在此快照范围内捕获的任何 ASH 数据也会被清除。

> 提示：
> 
> 要确定要删除哪些快照，请使用 `DBA_HIST_SNAPSHOT` 视图查看现有快照

> 另请参见：
> 
> -   有关 `DBMS_WORKLOAD_REPOSITORY` 包的信息，请参见 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093)
>    
> -   有关 `DBA_HIST_SNAPSHOT` 视图的信息，请参见 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN23442)
