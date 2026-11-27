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

### 修改快照设置

您可以调整生成快照时的时间间隔（interval）、保留期（retention period）和要刷出（flush）的 Top SQL 数量，但请注意，这可能会影响 Oracle Database 诊断工具的精确度。

使用命令行界面修改快照设置

您可以使用 `DBMS_WORKLOAD_REPOSITORY.MODIFY_SNAPSHOT_SETTINGS` 过程的以下参数修改快照设置：

| 参数       | 说明                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `INTERVAL`  | 此设置影响数据库自动生成快照的频率。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `RETENTION` | 此设置影响数据库在自动工作负载仓库（AWR）中存储快照的时间长度。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `TOPNSQL`   | 此设置影响针对每个 SQL 条件（经过时间（耗时）、CPU 时间、解析调用（parse calls）、可共享内存（sharable memory）和版本计数（version count））刷出（flush）的 Top SQL 数量。此设置不受统计信息/刷出级别的影响，并会覆盖 AWR SQL 收集的系统默认行为。您可以将此设置的值设为 `MAXIMUM`，以捕获共享 SQL 区（shared SQL area）中的完整 SQL 集，但这样做（或将值设为很大的数字）可能导致空间和性能问题，因为需要收集和存储的数据会更多。 |

以下示例说明如何使用 `DBMS_WORKLOAD_REPOSITORY.MODIFY_SNAPSHOT_SETTINGS` 过程修改快照设置：

```
BEGIN
  DBMS_WORKLOAD_REPOSITORY.MODIFY_SNAPSHOT_SETTINGS( retention  => 43200, 
                                                     interval   => 30, 
                                                     topnsql    => 100, 
                                                     dbid       => 3310949047);
END;
/
```

在此示例中，对数据库标识符为 `3310949047` 的数据库的快照设置进行了如下修改：

-   保留期指定为 43200 分钟（30 天）。
    
-   每个快照之间的时间间隔指定为 30 分钟。
    
-   针对每个 SQL 条件刷出的 Top SQL 数量指定为 100。
    

要获取数据库当前快照设置的信息，请使用 `DBA_HIST_WR_CONTROL` 视图，如下例所示：

```
SQL> select snap_interval, retention from DBA_HIST_WR_CONTROL; 

SNAP_INTERVAL              RETENTION 
--------------------------------------- 
+00000 01:00:00.0        +00008 00:00:00.0
```

`snap_interval` 和 `retention` 值以下列格式显示：

```
+[days] [hours]:[minutes]:[seconds].[nanoseconds]
```

> 另请参阅：
> 
> -   有关 `DBMS_WORKLOAD_REPOSITORY.MODIFY_SNAPSHOT_SETTINGS` 过程的详细信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS-GUID-E2B46878-1BDB-4789-8A21-016A625530F1)
>     
> -   有关 `DBA_HIST_WR_CONTROL` 视图的详细信息，请参阅 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN23462)

## 管理基线（baseline）

默认情况下，Oracle Database 会自动维护一个系统定义的移动窗口基线（moving window baseline）。必要时，您可以手动创建、删除或重命名基线，并查看基线阈值（threshold）设置。此外，您还可以手动调整移动窗口基线的窗口大小。

本节介绍如何管理基线，并包含以下主题：

-   [管理基线的用户界面](gathering-database-statistics.zh.md)
    
-   [创建基线](gathering-database-statistics.zh.md)
    
-   [删除基线](gathering-database-statistics.zh.md)
    
-   [重命名基线](gathering-database-statistics.zh.md)
    
-   [显示基线指标](gathering-database-statistics.zh.md)
    
-   [调整默认移动窗口基线](gathering-database-statistics.zh.md)
    

> 另请参阅：
> 
> 有关基线的信息，请参阅"[基线（Baselines）](gathering-database-statistics.zh.md)"

### 管理基线的用户界面

管理基线的主要界面是 Oracle Enterprise Manager Cloud Control（Cloud Control）。只要可能，请使用 Cloud Control 管理基线。

如果 Cloud Control 不可用，则在命令行界面中使用 `DBMS_WORKLOAD_REPOSITORY` 包管理基线。调用 `DBMS_WORKLOAD_REPOSITORY` 过程需要 DBA 角色。

> 另请参阅：
> 
> -   有关使用 Cloud Control 管理基线的详细信息，请参阅 [Oracle Database 2 Day + Performance Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT230)
>     
> -   有关 `DBMS_WORKLOAD_REPOSITORY` 包的信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093)

### 创建基线

默认情况下，Oracle Database 会自动维护一个系统定义的移动窗口基线。但是，您可能希望手动创建一个代表系统在最佳水平下运行的固定基线（fixed baseline），以便将其与性能不佳时期捕获的其他基线或快照进行比较。

要使用命令行界面创建基线，请使用 `CREATE_BASELINE` 过程，如下例所示：

```
BEGIN
    DBMS_WORKLOAD_REPOSITORY.CREATE_BASELINE (start_snap_id => 270, 
                                              end_snap_id   => 280, 
                                              baseline_name => 'peak baseline', 
                                              dbid          => 3310949047, 
                                              expiration    => 30);
END;
/
```

在此示例中，在数据库标识符为 `3310949047` 的数据库实例上使用以下设置创建了一个基线：

-   开始快照序列号为 270。
    
-   结束快照序列号为 280。
    
-   基线名称为 `peak baseline`。
    
-   基线的过期时间为 30 天。
    

创建基线时，Oracle Database 会自动为新基线分配一个唯一 ID。

> 提示：
> 
> 要确定基线中包含的快照范围，请使用 `DBA_HIST_SNAPSHOT` 视图查看现有快照

> 另请参阅：
> 
> -   有关 `DBMS_WORKLOAD_REPOSITORY` 包的信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093)
>     
> -   有关 `DBA_HIST_SNAPSHOT` 视图的信息，请参阅 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN23442)

### 删除基线

为节省磁盘空间，请考虑定期删除不再使用的基线。与基线关联的快照将无限期保留，直到您显式删除基线或基线过期。

要使用命令行界面删除基线，请使用 `DROP_BASELINE` 过程，如下例所示：

```
BEGIN
  DBMS_WORKLOAD_REPOSITORY.DROP_BASELINE (baseline_name => 'peak baseline',
                                          cascade       => FALSE, 
                                          dbid          => 3310949047);
END;
/
```

在此示例中，从数据库标识符为 `3310949047` 的数据库实例中删除了基线 `peak baseline`，并保留了关联的快照。

> 提示：
> 
> 要确定要删除哪个基线，请使用 `DBA_HIST_BASELINE` 视图查看现有基线。

> 提示：
> 
> 要连同基线一起删除关联的快照，请将 `cascade` 参数设置为 `TRUE`。

> 另请参阅：
> 
> 有关 `DBMS_WORKLOAD_REPOSITORY` 包的信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093)

### 重命名基线

要使用命令行界面重命名基线，请使用 `RENAME_BASELINE` 过程。以下示例显示了一个 `RENAME_BASELINE` 过程调用。

```
BEGIN
    DBMS_WORKLOAD_REPOSITORY.RENAME_BASELINE (old_baseline_name => 'peak baseline', 
                                              new_baseline_name => 'peak mondays', 
                                              dbid              => 3310949047);
END;
/
```

在此示例中，数据库标识符为 `3310949047` 的数据库实例上的基线名称从 `peak baseline` 重命名为 `peak mondays`。

> 另请参阅：
> 
> 有关 `DBMS_WORKLOAD_REPOSITORY` 包的信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093)

### 显示基线指标

当与自适应阈值（adaptive thresholds）一起使用时，基线包含数据库可用于计算指标阈值（metric threshold）值的 AWR 数据。

要使用命令行界面显示基线期间指标值的汇总统计信息，请使用 `SELECT_BASELINE_METRICS` 函数：

```
DBMS_WORKLOAD_REPOSITORY.SELECT_BASELINE_METRICS (baseline_name IN VARCHAR2,
                                                  dbid          IN NUMBER DEFAULT NULL,
                                                  instance_num  IN NUMBER DEFAULT NULL)
   RETURN awr_baseline_metric_type_table PIPELINED;
```

> 另请参阅：
> 
> -   有关基线指标阈值的信息，请参阅"[自适应阈值（Adaptive Thresholds）](gathering-database-statistics.zh.md)"
>     
> -   有关 `DBMS_WORKLOAD_REPOSITORY` 包的信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093)

### 调整默认移动窗口基线的大小

默认情况下，Oracle Database 会自动维护一个系统定义的移动窗口基线。系统定义的移动窗口基线的默认窗口大小为当前的 AWR 保留期（默认为 8 天）。在某些情况下，您可能希望修改默认移动窗口基线的窗口大小，例如增大其大小以更准确地计算自适应阈值的阈值。

要使用命令行界面修改默认移动窗口基线的窗口大小，请使用 `MODIFY_BASELINE_WINDOW_SIZE` 过程，如下例所示：

```
BEGIN
    DBMS_WORKLOAD_REPOSITORY.MODIFY_BASELINE_WINDOW_SIZE (window_size => 30, 
                                                          dbid        => 3310949047);
END;
/
```

在此示例中，数据库标识符为 `3310949047` 的数据库实例上的默认移动窗口被调整为 30 天。

> 注：
> 
> 窗口大小必须设置为等于或小于 AWR 保留设置值的值。要将窗口大小设置为大于当前 AWR 保留期的值，必须先按"[修改快照设置](gathering-database-statistics.zh.md)"中所述增大 `retention` 参数的值。

> 另请参阅：
> 
> -   有关移动窗口基线的信息，请参阅"[移动窗口基线（Moving Window Baselines）](gathering-database-statistics.zh.md)"
>     
> -   有关 `DBMS_WORKLOAD_REPOSITORY` 包的信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093)

## 管理基线模板（baseline template）

基线模板使您能够自动创建基线，以捕获未来指定的时间段。本节介绍如何管理基线模板，并包含以下主题：

-   [管理基线模板的用户界面](gathering-database-statistics.zh.md)
    
-   [创建单次基线模板](gathering-database-statistics.zh.md)
    
-   [创建重复基线模板](gathering-database-statistics.zh.md)
    
-   [删除基线模板](gathering-database-statistics.zh.md)
    

> 另请参阅：
> 
> 有关基线模板的信息，请参阅"[基线模板（Baseline Templates）](gathering-database-statistics.zh.md)"

### 管理基线模板的用户界面

管理基线模板的主要界面是 Oracle Enterprise Manager Cloud Control（Cloud Control）。只要可能，请使用 Cloud Control 管理基线模板。

如果 Cloud Control 不可用，则在命令行界面中使用 `DBMS_WORKLOAD_REPOSITORY` 包管理基线模板。调用 `DBMS_WORKLOAD_REPOSITORY` 过程需要 DBA 角色。

> 另请参阅：
> 
> 有关使用 Cloud Control 管理基线模板的详细信息，请参阅 [Oracle Database 2 Day + Performance Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT230)

### 创建单次基线模板

您可以使用单次基线模板在未来某个单一固定时间间隔内创建基线。例如，您可以创建单次基线模板，以生成在 2012 年 4 月 2 日下午 5:00 至晚上 8:00 捕获的基线。

要使用命令行界面创建单次基线模板，请使用 `CREATE_BASELINE_TEMPLATE` 过程，如下例所示：

```
BEGIN
    DBMS_WORKLOAD_REPOSITORY.CREATE_BASELINE_TEMPLATE (start_time    => '2012-04-02 17:00:00 PST', 
                                                       end_time      => '2012-04-02 20:00:00 PST', 
                                                       baseline_name => 'baseline_120402', 
                                                       template_name => 'template_120402', 
                                                       expiration    => 30, 
                                                       dbid          => 3310949047);
END;
/
```

在此示例中，创建了一个名为 `template_120402` 的基线模板，它将在数据库 ID 为 `3310949047` 的数据库上生成名为 `baseline_120402` 的基线，时间范围为 2012 年 4 月 2 日下午 5:00 至晚上 8:00。该基线将在 30 天后过期。

> 另请参阅：
> 
> 有关 `DBMS_WORKLOAD_REPOSITORY` 包的信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093)

### 创建重复基线模板

您可以使用重复基线模板自动创建在将来特定时间段内按特定时间间隔重复的基线。例如，您可以创建重复基线模板，以生成在 2012 年全年每周一下午 5:00 至晚上 8:00 重复的基线。

要使用命令行创建重复基线模板，请使用 `CREATE_BASELINE_TEMPLATE` 过程，如下例所示：

```
BEGIN
    DBMS_WORKLOAD_REPOSITORY.CREATE_BASELINE_TEMPLATE (day_of_week => 'monday', 
                                                       hour_in_day => 17,
                                                       duration => 3, expiration => 30,
                                                       start_time => '2012-04-02 17:00:00 PST', 
                                                       end_time => '2012-12-31 20:00:00 PST', 
                                                       baseline_name_prefix => 'baseline_2012_mondays_', 
                                                       template_name => 'template_2012_mondays',
                                                       dbid => 3310949047);
END;
/
```

在此示例中，创建了一个名为 `template_2012_mondays` 的基线模板，它将在数据库 ID 为 `3310949047` 的数据库上，从 2012 年 4 月 2 日下午 5:00 开始到 2012 年 12 月 31 日晚上 8:00 结束，每周一下午 5:00 至晚上 8:00 生成一个基线。每个基线都将使用前缀为 `baseline_2012_mondays_` 的基线名称创建，并将在 30 天后过期。

> 另请参阅：
> 
> 有关 `DBMS_WORKLOAD_REPOSITORY` 包的信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093)

### 删除基线模板

为节省磁盘空间，您可能需要定期删除不再使用的基线模板。

要使用命令行删除基线模板，请使用 `DROP_BASELINE_TEMPLATE` 过程，如下例所示：

```
BEGIN
  DBMS_WORKLOAD_REPOSITORY.DROP_BASELINE_TEMPLATE (template_name => 'template_2012_mondays',
                                                   dbid          => 3310949047);
END;
/
```

在此示例中，从数据库标识符为 `3310949047` 的数据库实例中删除了名为 `template_2012_mondays` 的基线模板。

> 提示：
> 
> 要确定要删除哪个基线模板，请使用 `DBA_HIST_BASELINE_TEMPLATE` 视图查看现有的基线模板。

> 另请参阅：
> 
> 有关 `DBMS_WORKLOAD_REPOSITORY` 包的信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093)

## 将自动工作负载仓库数据传送到其他系统

Oracle Database 使您能够在系统之间传送 AWR 数据。当您希望使用单独的系统执行 AWR 数据分析，以减少生产系统上性能分析造成的开销时，此功能非常有用。

要将 AWR 数据从一个系统传送到另一个系统，首先从源系统的数据库中导出 AWR 数据，然后将其导入目标系统的数据库。

本节包含以下主题：

-   "[导出 AWR 数据](gathering-database-statistics.zh.md)"
    
-   "[导入 AWR 数据](gathering-database-statistics.zh.md)"
    

### 导出 AWR 数据

`awrextr.sql` 脚本将数据库中的一系列快照的 AWR 数据导出到数据泵（Data Pump）导出文件中。创建该文件后，您可以将其传送到另一数据库，并在该数据库中导入导出的 AWR 数据。要运行 `awrextr.sql` 脚本，您必须以 `SYS` 用户身份连接到数据库。

要导出 AWR 数据：

1.  在 SQL 提示符下，输入：
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrextr.sql
    ```
    
    将显示 AWR 模式（schema）中的数据库列表。
    
2.  指定需要从中导出 AWR 数据的数据库：
    
    ```
    Enter value for db_id: 1377863381
    ```
    
    在此示例中，指定了数据库标识符为 `1377863381` 的数据库。
    
3.  指定要查看所有快照 ID 的天数：
    
    ```
    Enter value for num_days: 2
    ```
    
    在此示例中，将显示过去 2 天内捕获的所有快照。
    
4.  通过指定开始和结束快照 ID 来定义需要导出 AWR 数据的快照范围：
    
    ```
    Enter value for begin_snap: 30
    Enter value for end_snap: 40
    ```
    
    在此示例中，快照 ID 30 被指定为开始快照，快照 ID 40 被指定为结束快照。
    
    将显示目录对象（directory object）列表。
    
5.  指定指向存储导出转储文件（dump file）的目录的目录对象：
    
    ```
    Enter value for directory_name: DATA_PUMP_DIR
    ```
    
    在此示例中，指定了指向目录 `ORACLE_HOME/rdbms/log` 的目录对象 `DATA_PUMP_DIR`，其中 `ORACLE_HOME` 为 `/u01/app/oracle/product/database_release_number/dbhome_1`。
    
6.  为导出转储文件指定不带文件扩展名的名称。默认情况下，使用 `.dmp` 文件扩展名。
    
    ```
    Enter value for file_name: awrdata_30_40
    ```
    
    在此示例中，将在目录对象 `DATA_PUMP_DIR` 指定的目录中创建名为 `awrdata_30_40.dmp` 的导出转储文件：
    
    ```
    Dump file set for SYS.SYS_EXPORT_TABLE_01 is:
    /u01/app/oracle/product/database_release_number/dbhome_1/rdbms/log/awrdata_30_40.dmp
    Job "SYS"."SYS_EXPORT_TABLE_01" successfully completed at 08:58:20
    ```
    
    根据需要导出的 AWR 数据量，AWR 导出操作可能需要一段时间才能完成。创建转储文件后，您可以使用数据泵（Data Pump）将该文件传送到其他系统。
    

> 另请参阅：
> 
> 有关使用数据泵（Data Pump）的信息，请参阅 [Oracle Database Utilities](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=SUTIL100)

### 导入 AWR 数据

将导出转储文件传送到目标系统后，使用 `awrload.sql` 脚本导入导出的 AWR 数据。`awrload.sql` 脚本会创建一个中转模式（staging schema），快照数据将从 Data Pump 文件传输到数据库中的该模式。然后，数据从中转模式传输到相应的 AWR 表中。要运行 `awrload.sql` 脚本，您必须以 `SYS` 用户身份连接到数据库。

要导入 AWR 数据：

1.  在 SQL 提示符下，输入：
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrload.sql
    ```
    
    将显示目录对象列表。
    
2.  指定指向导出转储文件所在目录的目录对象：
    
    ```
    Enter value for directory_name: DATA_PUMP_DIR
    ```
    
    在此示例中，指定了指向导出转储文件所在目录的目录对象 `DATA_PUMP_DIR`。
    
3.  指定不带文件扩展名的导出转储文件名称。默认情况下，使用 `.dmp` 文件扩展名。
    
    ```
    Enter value for file_name: awrdata_30_40
    ```
    
    在此示例中，选择了名为 `awrdata_30_40.dmp` 的导出转储文件。
    
4.  指定需要导入 AWR 数据的中转模式的名称：
    
    ```
    Enter value for schema_name: AWR_STAGE
    ```
    
    在此示例中，创建了名为 `AWR_STAGE` 的中转模式。
    
5.  为中转模式指定默认表空间：
    
    ```
    Enter value for default_tablespace: SYSAUX
    ```
    
    在此示例中，指定了 `SYSAUX` 表空间。
    
6.  为中转模式指定临时表空间：
    
    ```
    Enter value for temporary_tablespace: TEMP
    ```
    
    在此示例中，指定了 `TEMP` 表空间。
    
7.  首先将 AWR 数据导入 `AWR_STAGE` 模式，然后将其传输到 `SYS` 模式中的 AWR 表：
    
    ```
    Processing object type TABLE_EXPORT/TABLE/CONSTRAINT/CONSTRAINT
    Completed 113 CONSTRAINT objects in 11 seconds
    Processing object type TABLE_EXPORT/TABLE/CONSTRAINT/REF_CONSTRAINT
    Completed 1 REF_CONSTRAINT objects in 1 seconds
    Job "SYS"."SYS_IMPORT_FULL_03" successfully completed at 09:29:30
    ... Dropping AWR_STAGE user
    End of AWR Load
    ```
    
    根据需要导入的 AWR 数据量，AWR 导入操作可能需要一段时间才能完成。导入 AWR 数据后，将自动删除中转模式。
    

## 使用自动工作负载仓库视图

通常，您可以使用 Oracle Enterprise Manager Cloud Control（Cloud Control）或 AWR 报告查看 AWR 数据。但是，您也可以使用以下 `DBA_HIST` 视图查看存储在 AWR 中的历史数据。

> 注：
> 
> 在多租户环境中，这些 `DBA_HIST` 视图还可以分别在 CDB 级别和 PDB 级别与 `AWR_ROOT` 视图和 `AWR_PDB` 视图互换使用。例如，您可以使用 `AWR_PDB_ACTIVE_SESS_HISTORY` 视图检索 PDB 级别有关活动会话历史（ASH）的 AWR 数据，该视图等同于非多租户环境中独立数据库中的 `DBA_HIST_ACTIVE_SESS_HISTORY` 视图。如果尚未收集 PDB 级别的快照，则 `AWR_PDB` 视图不会显示任何 AWR 数据。

表 6-1 DBA\_HIST 视图

| DBA\_HIST 视图                   | 说明                                                                                                                          |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `DBA_HIST_ACTIVE_SESS_HISTORY`   | 显示近期系统活动在内存中的活动会话历史内容的历史记录。                                                                        |
| `DBA_HIST_BASELINE`              | 显示系统上捕获的基线的相关信息，例如每个基线的时间范围和基线类型。                                                            |
| `DBA_HIST_BASELINE_DETAILS`      | 显示有关特定基线的详细信息。                                                                                                  |
| `DBA_HIST_BASELINE_TEMPLATE`     | 显示系统用于生成基线的基线模板的相关信息。                                                                                    |
| `DBA_HIST_CON_SYS_TIME_MODEL`    | 显示历史系统时间模型统计信息，包括 OLAP 计时统计信息。                                                                        |
| `DBA_HIST_CON_SYSMETRIC_HIST`    | 显示有关系统指标值的历史信息。                                                                                                |
| `DBA_HIST_CON_SYSMETRIC_SUMM`    | 显示系统指标中长期（60 秒）组中所有指标值的统计汇总历史。                                                                     |
| `DBA_HIST_CON_SYSSTAT`           | 显示历史系统统计信息，包括 OLAP 内核统计信息。                                                                                |
| `DBA_HIST_CON_SYSTEM_EVENT`      | 显示有关事件总等待的历史信息。                                                                                                |
| `DBA_HIST_DATABASE_INSTANCE`     | 显示有关数据库环境的信息。                                                                                                    |
| `DBA_HIST_DB_CACHE_ADVICE`       | 显示与每行对应的缓存大小下物理读（physical read）次数的历史预测。                                                             |
| `DBA_HIST_DISPATCHER`            | 显示快照时每个调度进程（dispatcher process）的历史信息。                                                                      |
| `DBA_HIST_DYN_REMASTER_STATS`    | 显示有关动态重新主控（dynamic remastering）过程的统计信息。                                                                   |
| `DBA_HIST_IOSTAT_DETAIL`         | 显示按文件类型和功能聚合的历史 I/O 统计信息。                                                                                 |
| `DBA_HIST_RSRC_PDB_METRIC`       | 显示过去一小时内可插拔数据库（PDB）的 Resource Manager 指标的历史信息。                                                       |
| `DBA_HIST_RSRC_METRIC`           | 显示过去一小时内使用者组（consumer group）的 Resource Manager 指标的历史信息。                                                |
| `DBA_HIST_SHARED_SERVER_SUMMARY` | 显示共享服务器（shared server）的历史信息，例如共享服务器活动、公共队列和调度队列。                                          |
| `DBA_HIST_SNAPSHOT`              | 显示系统中快照的相关信息。                                                                                                    |
| `DBA_HIST_SQL_PLAN`              | 显示 SQL 执行计划。                                                                                                           |
| `DBA_HIST_WR_CONTROL`            | 显示用于控制 AWR 的设置。                                                                                                     |
| `DBA_HIST_WR_SETTINGS`           | 显示 AWR 的设置和元数据。                                                                                                     |
| `DBA_HIST_PROCESS_WAITTIME`      | 显示进程类型的 CPU 和等待时间。                                                                                               |

> 另请参阅：
> 
> 有关 `DBA_HIST` 视图的详细信息，请参阅 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN)

## 在多租户环境中管理自动工作负载仓库

在多租户环境中，集中的自动工作负载仓库（Automatic Workload Repository，AWR）存储与 CDB 和 PDB 相关的性能数据。

CDB 和各个 PDB 可以存储、查看和管理 AWR 数据。您可以在 CDB 级别或 PDB 级别获取 AWR 快照。

本节包含以下主题：

-   [多租户环境中 AWR 数据的分类](gathering-database-statistics.zh.md)
    
-   [多租户环境中 AWR 数据的存储和检索](gathering-database-statistics.zh.md)
    
-   [多租户环境中查看 AWR 数据](gathering-database-statistics.zh.md)
    

### 多租户环境中 AWR 数据的分类

在多租户环境中，AWR 数据分为不同的类别。

类别如下：

-   常规 AWR 数据
    
    此类数据没有安全影响，可以在 CDB 中的所有租户之间安全共享。所有 PDB 都可以访问此类数据，并且此类数据会在 CDB 级别和 PDB 级别的快照中捕获。常规 AWR 数据的示例包括统计信息、闩锁（latch）和参数的名称。
    
-   针对 CDB 的 AWR 数据
    
    此类别汇总了 CDB 中所有租户的数据。此类数据包含整个数据库的状态，仅对 CDB 管理员有用。此类数据仅在 CDB 级别的快照中捕获。
    
-   针对各个 PDB 的 AWR 数据
    
    此类数据描述 CDB 中的各个 PDB。它显示特定于容器的数据，这些数据表示每个 PDB 对整个数据库实例的贡献。因此，此类数据对 CDB 管理员和 PDB 管理员都有用。此类数据在 CDB 级别和 PDB 级别的快照中都会捕获。
    

### 多租户环境中 AWR 数据的存储和检索

本节介绍在多租户环境中管理快照以及导出和导入 AWR 数据的过程。

管理快照

从 Oracle Database 12c Release 2 (12.2) 开始，您可以在 CDB 级别（即在 CDB 根上）以及 PDB 级别（即在各个 PDB 上）获取 AWR 快照。默认情况下，CDB 级别的快照数据存储在 CDB 根的 `SYSAUX` 表空间中，PDB 级别的快照数据存储在 PDB 的 `SYSAUX` 表空间中。

CDB 级别的快照包含有关 CDB 统计信息以及所有 PDB 统计信息（例如 ASH、SQL 统计信息和文件统计信息）的信息。CDB 管理员可以执行特定于 CDB 的管理操作，例如为 CDB 根设置 AWR 数据保留期、设置快照计划、获取手动快照以及清除快照数据。

PDB 级别的快照包含 PDB 统计信息，以及一些可用于诊断与该 PDB 相关的性能问题的全局统计信息。PDB 管理员可以执行特定于 PDB 的管理操作，例如为 PDB 设置 AWR 数据保留期、设置快照计划、获取手动快照以及清除快照数据。

CDB 级别和 PDB 级别的快照操作（例如创建快照和清除快照）可以在自动模式或手动模式下执行。

自动快照操作是计划执行的，以便在特定时间自动执行。`AWR_PDB_AUTOFLUSH_ENABLED` 初始化参数使您能够指定是为 CDB 中的所有 PDB 还是为 CDB 中的各个 PDB 启用或禁用自动快照。对于 CDB，自动快照操作在默认情况下是启用的，但对于 PDB，在默认情况下是禁用的。要为 PDB 启用自动快照，PDB 管理员必须连接到该 PDB，将 `AWR_PDB_AUTOFLUSH_ENABLED` 参数的值设置为 `true`，并将快照生成间隔设置为大于 0 的值。

> 另请参阅：
> 
> 有关 `AWR_PDB_AUTOFLUSH_ENABLED` 初始化参数的更多信息，请参阅 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-08FA21BC-8FB1-4C51-BEEA-139C734D17A7)

手动快照操作由用户显式发起。自动快照和手动快照捕获相同的 AWR 信息。Oracle 建议通常对 PDB 使用手动快照。出于性能原因，您只应对 PDB 有选择地启用自动快照。

管理快照的主要界面是 Oracle Enterprise Manager Cloud Control（Cloud Control）。如果 Cloud Control 不可用，则可以使用 `DBMS_WORKLOAD_REPOSITORY` 包中的过程来管理快照。使用 `DBMS_WORKLOAD_REPOSITORY` 包中的过程需要 Oracle DBA 角色。为 CDB 根和 PDB 创建、删除和修改快照的 SQL 过程与非 CDB 的相同。如果在过程调用中未提供目标数据库信息，则这些 SQL 过程默认在本地数据库上执行其操作。

> 注意：
> 
> -   PDB 级别的快照具有唯一的快照 ID，与 CDB 级别的快照无关。
>     
> -   CDB 中 PDB 的插入（plugging）和拔出（unplugging）操作不会影响存储在 PDB 上的 AWR 数据。
>     
> -   CDB 管理员可以通过在该 PDB 上执行以下 SQL 语句，使用 PDB 锁定配置文件（lockdown profile）禁用某个 PDB 的 AWR 功能：
>     
>     ```
>     SQL> alter lockdown profile profile_name disable feature=('AWR_ACCESS');
>     ```
>     
>     一旦在某个 PDB 上禁用了 AWR 功能，就无法在该 PDB 上执行快照操作。
>     
>     可以通过在该 PDB 上执行以下 SQL 语句，重新为该 PDB 启用 AWR 功能：
>     
>     ```
>     SQL> alter lockdown profile profile_name enable feature=('AWR_ACCESS');
>     ```
>     
> -   默认情况下，快照数据存储在 CDB 和 PDB 的 `SYSAUX` 表空间中。从 Oracle Database 19c 开始，您可以通过修改快照设置，为 CDB 和 PDB 指定任何其他表空间来存储快照数据。

> 另请参阅：
> 
> -   "[创建快照](gathering-database-statistics.zh.md)"
>     
> -   "[删除快照](gathering-database-statistics.zh.md)"
>     
> -   "[修改快照设置](gathering-database-statistics.zh.md)"
>     
> -   有关 PDB 锁定配置文件的更多信息，请参阅 [Oracle Database Security Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=DBSEG-GUID-AB5E62DB-7E2A-4B5A-BA96-A2BD2DF15275)

导出和导入 AWR 数据

在多租户环境中，为 CDB 根和 PDB 导出和导入 AWR 数据的过程与为非 CDB 导出和导入 AWR 数据的过程类似。

> 另请参阅：
> 
> -   "[导出 AWR 数据](gathering-database-statistics.zh.md)" 有关从 Oracle 数据库导出 AWR 数据的信息
>     
> -   "[导入 AWR 数据](gathering-database-statistics.zh.md)" 有关将 AWR 数据导入 Oracle 数据库的信息

### 多租户环境中查看 AWR 数据

您可以使用各种 Oracle Database 报告和视图查看多租户环境中的 AWR 数据。

AWR 报告

生成 AWR 报告的主要界面是 Oracle Enterprise Manager Cloud Control（Cloud Control）。只要有可能，请使用 Cloud Control 生成 AWR 报告。

> 另请参阅：
> 
> 有关使用 Cloud Control 生成 AWR 报告的更多信息，请参阅 [Oracle Database 2 Day + Performance Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT-GUID-71C2B1BD-6906-47B0-9FF5-BD3268F0C7C8)

如果 Cloud Control 不可用，则可以按下面所述运行 SQL 脚本生成 AWR 报告。运行这些脚本需要 DBA 角色。

-   您可以从 CDB 根生成特定于 CDB 的 AWR 报告，该报告显示整个多租户环境的全局系统数据统计信息。您可以使用"[为本地数据库生成 AWR 报告](gathering-database-statistics.zh.md)"一节中所述的 SQL 脚本生成此 AWR 报告。
    
-   您可以从 PDB 生成特定于 PDB 的 AWR 报告，该报告显示与该 PDB 相关的统计信息。您可以使用"[为本地数据库生成 AWR 报告](gathering-database-statistics.zh.md)"一节中所述的 SQL 脚本生成此 AWR 报告。
    
-   您可以从 CDB 根生成特定于 PDB 的 AWR 报告，该报告显示与特定 PDB 相关的统计信息。您可以使用"[为特定数据库生成 AWR 报告](gathering-database-statistics.zh.md)"一节中所述的 SQL 脚本生成此 AWR 报告。
    

AWR 视图

下表列出了用于访问多租户环境中存储在 CDB 根和各个 PDB 上的 AWR 数据的 Oracle Database 视图。

> 另请参阅：
> 
> 有关这些 AWR 视图的更多信息，请参阅"[使用自动工作负载仓库视图](gathering-database-statistics.zh.md)"

表 6-2 用于在多租户环境中访问 AWR 数据的视图

| Views                | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DBA_HIST` 视图     | -   `DBA_HIST` 视图仅显示 CDB 根上存在的 AWR 数据。-   从 CDB 根访问 `DBA_HIST` 视图时，它们显示存储在 CDB 根上的所有 AWR 数据。-   从 PDB 访问 `DBA_HIST` 视图时，它们显示 CDB 根 AWR 数据中特定于该 PDB 的子集。                                                                                                                                                                                                                                                                                   |
| `DBA_HIST_CON` 视图 | -   `DBA_HIST_CON` 视图与 `DBA_HIST` 视图类似，但它们提供有关每个容器的更细粒度信息，因此它们拥有的数据比 `DBA_HIST` 视图更多。-   `DBA_HIST_CON` 视图仅显示 CDB 根上存在的 AWR 数据。-   从 CDB 根访问 `DBA_HIST_CON` 视图时，它们显示存储在 CDB 根上的所有 AWR 数据。-   从 PDB 访问 `DBA_HIST_CON` 视图时，它们显示 CDB 根 AWR 数据中特定于该 PDB 的子集。       |
| `AWR_ROOT` 视图     | -   `AWR_ROOT` 视图从 Oracle Database 12c Release 2 (12.2) 开始可用，并且仅在多租户环境中可用。-   `AWR_ROOT` 视图与 `DBA_HIST` 视图等效。-   `AWR_ROOT` 视图仅显示 CDB 根上存在的 AWR 数据。-   从 CDB 根访问 `AWR_ROOT` 视图时，它们显示存储在 CDB 根上的所有 AWR 数据。-   从 PDB 访问 `AWR_ROOT` 视图时，它们显示 CDB 根 AWR 数据中特定于该 PDB 的子集。 |
| `AWR_PDB` 视图      | -   `AWR_PDB` 视图从 Oracle Database 12c Release 2 (12.2) 开始可用。-   `AWR_PDB` 视图显示 CDB 根或 PDB 上存在的本地 AWR 数据。-   从 CDB 根访问 `AWR_PDB` 视图时，它们显示存储在 CDB 根上的 AWR 数据。-   从 PDB 访问 `AWR_PDB` 视图时，它们显示存储在该 PDB 上的 AWR 数据。                                                                                                                                                           |
| `CDB_HIST` 视图     | -   `CDB_HIST` 视图显示存储在 PDB 上的 AWR 数据。-   从 CDB 根访问 `CDB_HIST` 视图时，它们显示存储在所有制 PDB 上的 AWR 数据的并集。-   从 PDB 访问 `CDB_HIST` 视图时，它们显示存储在该 PDB 上的 AWR 数据。                                                                                                                                                                                                                                                       |

## 在 Active Data Guard 备用数据库中管理自动工作负载仓库

从 Oracle Database 12c Release 2 (12.2) 开始，可以为 Active Data Guard（ADG）备用数据库捕获自动工作负载仓库（AWR）数据。此功能支持分析 ADG 备用数据库的任何与性能相关的问题。

针对 ADG 备用数据库的 AWR 快照称为远程快照（remote snapshot）。一个称为目标（destination）的数据库节点负责存储从称为源（source）的远程 ADG 备用数据库节点收集的快照。

目标可以是 ADG 主数据库，也可以是非 ADG 数据库。如果目标是 ADG 主数据库，那么它也是源数据库，其快照就是本地快照（local snapshot）。

源通过一个唯一名称或源名称（source name）来标识，目标以此名称识别该源。

您可以在配置期间为目标节点或源节点指定名称。否则，初始化参数 `DB_UNIQUE_NAME` 的值将作为节点的名称。

每个源必须具有两个数据库链接：一个目标到源的数据库链接和一个源到目标的数据库链接。这些数据库链接在 ADG 部署期间为每个源配置。在发生某些 ADG 事件（例如故障转移（failover）、切换（switchover）以及添加和删除主机）之后，您必须手动重新配置这些数据库链接，以便在这些事件之后数据库应用程序继续正常运行。

您可以按计划的时间间隔自动获取远程快照，也可以手动获取。远程快照始终由目标节点启动。在目标启动快照创建过程后，源使用数据库链接将其快照数据推送到目标。可以使用 AWR 报告、Oracle Database 导入和导出功能以及用户定义的查询来访问存储在目标上的快照数据或 AWR 数据。自动数据库诊断监视器（Automatic Database Diagnostic Monitor，ADDM）应用程序可以使用 AWR 数据分析任何与数据库性能相关的问题。

目标数据库的职责

目标数据库管理以下任务：

-   注册源
    
-   为每个源分配唯一标识符
    
-   在目标与源之间创建数据库链接
    
-   为源计划并启动自动快照
    
-   通过在源之间协调快照来管理目标工作负载
    
-   管理每个源的快照设置
    
-   为新生成的快照分配标识符
    
-   对 AWR 表进行分区
    
-   将性能数据存储在本地 AWR 中
    
-   清除目标和源的 AWR 数据
    

源数据库的职责

源数据库管理以下任务：

-   将其性能数据存储在本地 AWR 中
    
-   将其 AWR 数据发送到目标
    
-   响应来自目标的服务请求
    
-   从目标提取 AWR 数据
    

在 ADG 备用数据库中管理 AWR 的主要步骤

以下是在 ADG 备用数据库中管理 AWR 的主要步骤：

1.  [配置远程管理框架（RMF）](gathering-database-statistics.zh.md)
    
2.  [管理 Active Data Guard 备用数据库的快照](gathering-database-statistics.zh.md)
    
3.  [在 Active Data Guard 备用数据库中查看 AWR 数据](gathering-database-statistics.zh.md)
    

> 注意：
> 
> 在开始为 ADG 环境配置 AWR 之前，请确保所有 ADG 备用数据库的数据库链接已在 ADG 部署期间配置完成。

### 配置远程管理框架（RMF）

远程管理框架（Remote Management Framework，RMF）是一种用于在 Oracle 数据库中捕获性能统计信息（AWR 数据）的体系结构。

> 注意：
> 
> RMF 只能用于 ADG 备用数据库和独立数据库（standalone database）。

RMF 拓扑是一种集中式体系结构，由所有参与的数据库节点及其元数据和连接信息组成。RMF 拓扑有一个称为目标（destination）的数据库节点，负责存储和管理从称为源（source）的数据库节点收集的性能数据（AWR 数据）。候选目标（candidate destination）是一个源，可以将其配置为在原始目标不可用或降级时替换原始目标。一个拓扑只能有一个目标，并且可以有一个或多个候选目标。

拓扑中的每个数据库节点都必须分配一个唯一名称。可以在配置节点期间使用过程 `DBMS_UMF.configure_node()` 来完成此操作。如果在此过程中未提供节点的名称，则初始化参数 `DB_UNIQUE_NAME` 的值将用作节点的名称。

拓扑中的数据库节点使用数据库链接相互通信。必须在 ADG 部署期间为每个 ADG 备用数据库创建目标到源以及源到目标之间的数据库链接。

服务（service）是在拓扑上运行的应用程序。例如，在拓扑上运行的 AWR 服务可为该拓扑中的所有数据库节点启用远程 AWR 快照。

RMF API 是可用于配置 RMF 拓扑的 PL/SQL 过程和函数。RMF API 在 PL/SQL 包 `DBMS_UMF` 中声明。

> 注意：
> 
> -   `SYS$UMF` 用户是默认数据库用户，拥有访问系统级 RMF 视图和表的所有权限。RMF 中所有与 AWR 相关的操作只能由 `SYS$UMF` 用户执行。`SYS$UMF` 用户在默认情况下处于锁定状态，在部署 RMF 拓扑之前必须将其解锁。
>     
> -   在 RMF 拓扑中创建数据库链接时，需要为 `SYS$UMF` 用户提供密码。如果更改了 `SYS$UMF` 用户的密码，则必须重新创建 RMF 拓扑中的所有数据库链接。

> 另请参阅：
> 
> 有关 `DBMS_UMF` 包的更多信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS-GUID-9B44C2DE-512A-4B55-B91E-9828FCF04BFD)

设置 RMF 拓扑

您需要设置 RMF 拓扑以收集 Oracle 数据库的性能统计信息。

以下是设置 RMF 拓扑的先决条件：

-   必须为要注册到 RMF 拓扑中的所有数据库节点创建目标到源以及源到目标的数据库链接。此设置应在 ADG 部署期间完成。
    

以下是设置 RMF 拓扑的步骤：

1.  配置要添加到拓扑中的数据库节点。
    
2.  创建拓扑。
    
3.  向拓扑注册数据库节点。
    
4.  （可选）注册拓扑中各节点之间的数据库链接。当目标变得不可用并且候选目标需要使用数据库链接连接到拓扑中的其余节点时，需要此配置。
    

设置 RMF 拓扑的示例

在此示例中，三个数据库节点 `T`、`S0` 和 `S1` 被添加到拓扑 `Topology_1` 中。节点 `T` 是目标节点，节点 `S0` 和 `S1` 是源节点。节点 `S1` 是候选目标，即当原始目标 `T` 不可用时，节点 `S1` 成为新的目标。AWR 服务在拓扑中的所有源上启用。

假设以下数据库链接已在 ADG 部署期间创建：

-   `DBLINK_T_to_S0`：从 `T` 到 `S0` 的数据库链接。
    
-   `DBLINK_T_to_S1`：从 `T` 到 `S1` 的数据库链接。
    
-   `DBLINK_S0_to_T`：从 `S0` 到 `T` 的数据库链接。
    
-   `DBLINK_S0_to_S1`：从 `S0` 到 `S1` 的数据库链接。
    
-   `DBLINK_S1_to_T`：从 `S1` 到 `T` 的数据库链接。
    
-   `DBLINK_S1_to_S0`：从 `S1` 到 `S0` 的数据库链接。
    

以下是设置 RMF 拓扑的示例代码：

```
/* Configure the nodes T, S0, and S1 by executing these procedures */

/* Execute this procedure on node T */
SQL> exec DBMS_UMF.configure_node ('T');

/* Execute this procedure on node S0 */
SQL> exec DBMS_UMF.configure_node ('S0', 'DBLINK_S0_to_T');

/* Execute this procedure on node S1 */
SQL> exec DBMS_UMF.configure_node ('S1', 'DBLINK_S1_to_T');

/* Execute all the following procedures on the destination node T */

/* Create the topology 'Topology_1' */
SQL> exec DBMS_UMF.create_topology ('Topology_1');

/* Register the node S0 with the topology 'Topology_1' */
SQL> exec DBMS_UMF.register_node ('Topology_1',
                                  'S0',
                                  'DBLINK_T_to_S0',
                                  'DBLINK_S0_to_T',
                                  'TRUE'  /* Set it as a source */,
                                  'FALSE' /* Set it as not a candidate destination */);

/* Register the node S1 with the topology 'Topology_1' */
SQL> exec DBMS_UMF.register_node ('Topology_1',
                                  'S1',
                                  'DBLINK_T_to_S1',
                                  'DBLINK_S1_to_T', 
                                  'TRUE'  /* Set it as a source */,
                                  'TRUE'  /* Set it as a candidate destination */);

/* Register the database links between the nodes S0 and S1 in the topology 'Topology_1'. 
 * When destination T is unavailable at the time of failover, the source S0 can connect
 * to the candidate destination S1 using this database link.
 */
SQL> exec DBMS_UMF.create_link ('Topology_1',
                                'S0',
                                'S1',
                                'DBLINK_S0_to_S1',
                                'DBLINK_S1_to_S0');

/* Enable the AWR service on the node S0 in the topology 'Topology_1' */
SQL> exec DBMS_WORKLOAD_REPOSITORY.register_remote_database(node_name=>'S0');

/* Enable the AWR service on the node S1 in the topology 'Topology_1' */
SQL> exec DBMS_WORKLOAD_REPOSITORY.register_remote_database(node_name=>'S1');
```

> 注意：
> 
> 可以使用以下过程禁用节点的 AWR 服务：
> 
> ```
> SQL> exec DBMS_WORKLOAD_REPOSITORY.unregister_remote_database(node_name)
> ```

管理 ADG 角色转换

当 ADG 主数据库或原始目标发生故障（故障转移事件）时，或者当 ADG 备用数据库或候选目标在维护阶段接管 ADG 主数据库的角色（切换事件）时，就会发生 ADG 角色转换。

Oracle 建议您在做出角色更改之前执行以下配置步骤，即在因故障转移或切换事件将候选目标作为新目标之前：

1.  在源与候选目标之间创建数据库链接。必须通过在每个源上执行以下过程来为所有源完成此配置：
    
    ```
    SQL> EXEC DBMS_UMF.CREATE_LINK (topology name, 
                                    source name, 
                                    candidate destination name,
                                    source to candidate destination database link,
                                    candidate destination to source database link);
    ```
    
    > 注意：
    > 
    > Oracle 建议您在拓扑中的所有节点之间创建数据库链接，以避免在角色更改时可能出现任何意外问题。
    
2.  在候选目标上获取 AWR 快照。
    
    > 注意：
    > 
    > 要在角色更改后为候选目标生成 AWR 报告，请在角色更改之前至少为候选目标获取一个快照。
    
3.  重新启动候选目标以及所有源。
    

完成上述配置步骤后，可以通过在候选目标上执行以下过程来进行角色更改：

```
SQL> EXEC DBMS_UMF.SWITCH_DESTINATION(topology name, force_switch=>FALSE);
```

> 注意：
> 
> Oracle 建议您在角色转换期间不要为源获取任何快照。执行 `DBMS_UMF.SWITCH_DESTINATION` 过程完成角色更改过程后，您可以为源获取快照。如果要在角色更改后为源生成 AWR 报告，则必须只选择角色更改后获取的快照。

获取已注册 RMF 拓扑的详细信息

下面所述的 RMF 视图显示多数据库环境中所有已注册 RMF 拓扑的配置信息。

表 6-3 RMF 视图

| RMF View               | Description                                                                                                                                                                                                                  |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DBA_UMF_TOPOLOGY`     | 显示多数据库环境中所有已注册的拓扑。每个拓扑都有拓扑名称、目标 ID 和拓扑状态。要启用 RMF，至少一个拓扑的拓扑状态应为 `ACTIVE`。 |
| `DBA_UMF_REGISTRATION` | 显示多数据库环境中所有拓扑中所有已注册的节点。                                                                                                                                        |
| `DBA_UMF_LINK`         | 显示多数据库环境中所有拓扑中所有已注册的数据库链接。                                                                                                                               |
| `DBA_UMF_SERVICE`      | 显示多数据库环境中所有拓扑中所有已注册的服务。                                                                                                                                     |

> 另请参阅：
> 
> 有关这些 RMF 视图的更多信息，请参阅 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN)

### 管理 Active Data Guard 备用数据库的快照

ADG 备用数据库的 AWR 快照称为远程快照（remote snapshot）。与本地 AWR 快照类似，远程 AWR 快照可以按计划的时间间隔自动生成，也可以手动生成。远程快照的生成使用按需推送（Push-on-Demand）机制，该机制由目标端（destination）发起快照生成过程，然后指示源端（source）开始通过数据库链接（database link）将快照数据推送到目标端。目标端根据为每个源端配置的快照时间间隔定期发起自动快照。

> 注：
>
> 目标端负责根据各个源端的快照数据或 AWR 数据保留设置清除已过期的远程快照。本地生成的快照的清除作为定期安排的清除过程的一部分进行。默认情况下，Oracle Database 会自动清除已在 AWR 中存储超过 8 天的快照。远程快照的 AWR 表分区方式与本地快照相同。

创建、修改和删除远程快照

用于创建、修改和删除远程快照的 API 与用于本地快照的 API 相同。

> 注：
>
> 对于创建远程快照，您还可以使用 `DBMS_WORKLOAD_REPOSITORY.CREATE_REMOTE_SNAPSHOT` API。此 API 的工作方式与本地快照创建 API `DBMS_WORKLOAD_REPOSITORY.CREATE_SNAPSHOT` 类似，但它多接受一个 RMF（远程管理框架）拓扑名称参数。

> 另请参阅：
>
> -   "[创建快照](gathering-database-statistics.zh.md)"
>
> -   "[修改快照设置](gathering-database-statistics.zh.md)"
>
> -   "[删除快照](gathering-database-statistics.zh.md)"
>
> -   [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS-GUID-B58FD031-FF96-4569-B0C8-DECA33F364E6)，了解 `DBMS_WORKLOAD_REPOSITORY.CREATE_REMOTE_SNAPSHOT` API 的语法。

管理远程快照的基线

用于管理远程快照基线的 API 与用于本地快照的 API 相同。

> 另请参阅：
>
> "[管理基线](gathering-database-statistics.zh.md)"

导出和导入远程快照

> 注：
>
> 您不能在 ADG 备用数据库（即源端数据库）上执行与远程快照相关的 AWR 导出和导入脚本。始终在目标端数据库上执行这些脚本。

远程快照的 AWR 数据导出和导入过程与本地快照相同。从 Oracle Database 12c Release 2 (12.2) 开始，AWR 数据导出和导入脚本 `awrextr.sql` 和 `awrload.sql` 使用源名称标识符来区分源自特定源端的快照。在导出操作期间，源名称存储在转储文件（dump file）中，并在导入操作期间用作默认源名称。

> 另请参阅：
>
> "[将自动工作负载仓库数据传输到另一系统](gathering-database-statistics.zh.md)"，了解有关导出和导入本地快照 AWR 数据的信息。

使用 awrextr.sql 脚本导出远程快照

使用 `awrextr.sql` 脚本导出远程快照的过程与"[导出 AWR 数据](gathering-database-statistics.zh.md)"一节中所述的导出本地快照的过程类似，但存在以下差异：

-   默认导出日志文件目录与转储文件目录相同，但您也可以为导出日志文件指定任何其他目录。
    
-   可以为要导出的转储文件名称指定 `.dmp` 后缀。
    
-   在提示输入要导出的映射数据库 ID（Mapped Database ID）值之前，导出脚本会显示 AWR 表的 `SOURCE_DBID` 和 `SOURCE_NAME` 列的值。
    

使用 awrload.sql 脚本导入远程快照

使用 `awrload.sql` 脚本导入远程快照的过程与"[导入 AWR 数据](gathering-database-statistics.zh.md)"一节中所述的导入本地快照的过程类似，但存在以下差异：

-   默认导入日志文件目录与转储文件目录相同，但您也可以为导入日志文件指定任何其他目录。当转储文件位于只读目录中时，这一点尤其有用。
    
-   可以为要导入的转储文件名称指定 `.dmp` 后缀。
    
-   导入脚本使用转储文件中存在的 `SOURCE_DBID` 和 `SOURCE_NAME` 列的值来确定用于在 AWR 中存储快照数据的适当映射数据库 ID。
    

> 注：
>
> 快照导入操作不受生成快照转储的 Oracle 数据库版本的影响。

### 查看 Active Data Guard 备用数据库中的 AWR 数据

您可以使用 Oracle 提供的 AWR 视图和 AWR 报告查看存储在 ADG 备用数据库中的 AWR 数据。

使用 AWR 视图查看 AWR 数据

您可以使用"[使用自动工作负载仓库视图](gathering-database-statistics.zh.md)"一节中所述的 `DBA_HIST` 视图查看存储在 AWR 中的历史数据。

> 注：
>
> 从 Oracle Database 12c Release 2 (12.2) 开始，视图 `DBA_HIST_DATABASE_INSTANCE` 包含列 `DB_UNIQUE_NAME`，以支持 ADG 备用数据库的 AWR。列 `DB_UNIQUE_NAME` 存储源端的唯一标识符，目标端通过该标识符识别源端。

使用 AWR 报告查看 AWR 数据

您可以使用 AWR 报告查看与 ADG 备用数据库相关的性能统计信息。生成 AWR 报告的主要界面是 Oracle Enterprise Manager Cloud Control（Cloud Control）。只要可能，请使用 Cloud Control 生成 AWR 报告。如果 Cloud Control 不可用，则使用 Oracle 提供的 SQL 脚本生成 AWR 报告。运行这些脚本需要 DBA 角色。

可以使用源名称-映射数据库 ID 对来查询特定源端的 AWR 数据。映射数据库 ID 类似于 AWR 用于标识数据库实例的数据库标识符（DBID），并存储在 AWR 表的 `DBID` 列中。对于 ADG 备用数据库，AWR DBID 值的推导方式如下：

-   对于目标端，AWR DBID 值是 `V$DATABASE.CON_DBID` 的值。
    
-   对于源端，AWR DBID 值是 `DBMS_UMF.GET_NODE_ID_LOCAL()` 的值或 `DBA_UMF_REGISTRATION` 视图中 `NODE_ID` 列的值。
    

由于快照 ID 在源端之间并不唯一，因此快照 ID-映射数据库 ID 对可标识特定源端的快照。

> 另请参阅：
>
> "[为特定数据库生成 AWR 报告](gathering-database-statistics.zh.md)"，了解有关使用 Oracle 提供的 SQL 脚本生成 AWR 报告的信息。

# 生成自动工作负载仓库报告

AWR 报告显示在两个快照（或两个时间点）之间捕获的数据。AWR 报告分为多个部分。报告内容包含所选快照范围内系统的工作负载概要（workload profile）。HTML 报告包含可用于在各部分之间快速导航的链接。

> 注：
>
> 如果在指定快照范围内没有任何工作负载活动的数据库上运行报告，则某些报告统计信息的计算百分比可能小于 0 或大于 100。此结果意味着该统计信息没有有意义的数值。

本节介绍如何生成 AWR 报告，包含以下主题：

-   [生成 AWR 报告的用户界面](gathering-database-statistics.zh.md)
    
-   [使用命令行界面生成 AWR 报告](gathering-database-statistics.zh.md)
    

## 生成 AWR 报告的用户界面

生成 AWR 报告的主要界面是 Oracle Enterprise Manager Cloud Control（Cloud Control）。只要可能，请使用 Cloud Control 生成 AWR 报告。

如果 Cloud Control 不可用，则通过运行 SQL 脚本来生成 AWR 报告。运行这些脚本需要 DBA 角色。

> 另请参阅：
>
> [Oracle Database 2 Day + Performance Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT032)，了解有关使用 Cloud Control 生成 AWR 报告的更多信息

## 使用命令行界面生成 AWR 报告

本节介绍如何在命令行界面中通过运行 SQL 脚本来生成 AWR 报告。运行这些脚本需要 DBA 角色。单击下表中相应的任务链接，了解生成所需 AWR 报告的详细步骤。

表 6-4 用于生成 AWR 报告的 SQL 脚本

| 任务                                                                                                    | SQL 脚本      | 说明                                                                                                                                                          |
| ------------------------------------------------------------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [为本地数据库生成 AWR 报告](gathering-database-statistics.zh.md)                                        | `awrrpt.sql`  | 生成 HTML 或文本格式的 AWR 报告，显示本地数据库实例中某个快照 ID 范围内的统计信息。                                                                            |
| [为特定数据库生成 AWR 报告](gathering-database-statistics.zh.md)                                        | `awrrpti.sql` | 生成 HTML 或文本格式的 AWR 报告，显示特定数据库实例中某个快照 ID 范围内的统计信息。                                                                            |
| [在 Oracle RAC 中为本地数据库生成 AWR 报告](gathering-database-statistics.zh.md)                        | `awrgrpt.sql` | 生成 HTML 或文本格式的 AWR 报告，显示 Oracle RAC 环境中本地数据库实例的某个快照 ID 范围内的统计信息。                                                          |
| [在 Oracle RAC 中为特定数据库生成 AWR 报告](gathering-database-statistics.zh.md)                        | `awrgrpti.sql`| 生成 HTML 或文本格式的 AWR 报告，显示 Oracle RAC 环境中特定数据库实例的某个快照 ID 范围内的统计信息。                                                          |
| [为本地数据库上的 SQL 语句生成 AWR 报告](gathering-database-statistics.zh.md)                           | `awrsqrpt.sql`| 生成 HTML 或文本格式的 AWR 报告，显示本地数据库实例中某个快照 ID 范围内特定 SQL 语句的统计信息。                                                               |
| [为特定数据库上的 SQL 语句生成 AWR 报告](gathering-database-statistics.zh.md)                           | `awrsqrpi.sql`| 生成 HTML 或文本格式的 AWR 报告，显示特定数据库实例中某个快照 ID 范围内特定 SQL 语句的统计信息。                                                               |

### 为本地数据库生成 AWR 报告

`awrrpt.sql` SQL 脚本生成 HTML 或文本报告，显示某个快照 ID 范围内的统计信息。

要使用命令行界面在本地数据库实例上生成 AWR 报告：

1.  在 SQL 提示符下，输入：
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrrpt.sql
    ```
    
2.  指定您需要 HTML 还是文本报告：
    
    ```
    Enter value for report_type: text
    ```
    
    在此示例中，选择了文本报告。
    
3.  指定您希望列出快照 ID 的天数。
    
    ```
    Enter value for num_days: 2
    ```
    
    将显示指定时间范围内现有快照的列表。在此示例中，将显示过去 2 天内捕获的快照。
    
4.  为工作负载仓库报告指定开始和结束快照 ID：
    
    ```
    Enter value for begin_snap: 150
    Enter value for end_snap: 160
    ```
    
    在此示例中，选择快照 ID 为 150 的快照作为开始快照，选择快照 ID 为 160 的快照作为结束快照。
    
5.  输入报告名称，或接受默认报告名称：
    
    ```
    Enter value for report_name: 
    Using the report name awrrpt_1_150_160
    ```
    
    在此示例中，接受默认名称并生成名为 `awrrpt_1_150_160` 的 AWR 报告。
    

### 为特定数据库生成 AWR 报告

`awrrpti.sql` SQL 脚本使用特定数据库实例生成 HTML 或文本报告，显示某个快照 ID 范围内的统计信息。此脚本使您能够指定要为其生成 AWR 报告的数据库标识符和实例。

要使用命令行界面在特定数据库实例上生成 AWR 报告：

1.  在 SQL 提示符下，输入：
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrrpti.sql
    ```
    
2.  指定您需要 HTML 还是文本报告：
    
    ```
    Enter value for report_type: text
    ```
    
    在此示例中，选择了文本报告。
    
    将显示可用数据库标识符和实例编号的列表：
    
    ```
    Instances in this Workload Repository schema
    ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
       DB Id    Inst Num DB Name      Instance     Host
    ----------- -------- ------------ ------------ ------------
     3309173529        1 MAIN         main         examp1690
     3309173529        1 TINT251      tint251      samp251
    ```
    
3.  输入数据库标识符（`dbid`）和实例编号（`inst_num`）的值：
    
    ```
    Enter value for dbid: 3309173529
    Using 3309173529 for database Id
    Enter value for inst_num: 1
    ```
    
    > 注：
    >
    > 对于 ADG 备用数据库，`dbid` 的值可以按如下方式确定：
    >
    > -   对于目标端（Destination）节点，请使用 `v$database.con_dbid` 的值。
    >     
    > -   对于源端（Source）节点，请使用 `dbms_umf.get_node_id_local()` 的值。
    
4.  指定您希望列出快照 ID 的天数。
    
    ```
    Enter value for num_days: 2
    ```
    
    将显示指定时间范围内现有快照的列表。在此示例中，将显示过去 2 天内捕获的快照。
    
5.  为工作负载仓库报告指定开始和结束快照 ID：
    
    ```
    Enter value for begin_snap: 150
    Enter value for end_snap: 160
    ```
    
    在此示例中，选择快照 ID 为 150 的快照作为开始快照，选择快照 ID 为 160 的快照作为结束快照。
    
6.  输入报告名称，或接受默认报告名称：
    
    ```
    Enter value for report_name: 
    Using the report name awrrpt_1_150_160
    ```
    
    在此示例中，接受默认名称，并在数据库 ID 值为 `3309173529` 的数据库实例上生成名为 `awrrpt_1_150_160` 的 AWR 报告。
    

### 在 Oracle RAC 中为本地数据库生成 AWR 报告

`awrgrpt.sql` SQL 脚本在 Oracle Real Application Clusters（Oracle RAC）环境中使用当前数据库实例生成 HTML 或文本报告，显示某个快照 ID 范围内的统计信息。

> 注：
>
> 在 Oracle RAC 环境中，Oracle 建议生成 HTML 报告（而不是文本报告），因为 HTML 报告更容易阅读。

要使用命令行界面在本地数据库实例上为 Oracle RAC 生成 AWR 报告：

1.  在 SQL 提示符下，输入：
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrgrpt.sql
    ```
    
2.  指定您需要 HTML 还是文本报告：
    
    ```
    Enter value for report_type: html
    ```
    
    在此示例中，选择了 HTML 报告。
    
3.  指定您希望列出快照 ID 的天数。
    
    ```
    Enter value for num_days: 2
    ```
    
    将显示指定时间范围内现有快照的列表。在此示例中，将显示过去 1 天内捕获的快照。
    
4.  为工作负载仓库报告指定开始和结束快照 ID：
    
    ```
    Enter value for begin_snap: 150
    Enter value for end_snap: 160
    ```
    
    在此示例中，选择快照 ID 为 150 的快照作为开始快照，选择快照 ID 为 160 的快照作为结束快照。
    
5.  输入报告名称，或接受默认报告名称：
    
    ```
    Enter value for report_name: 
    Using the report name awrrpt_rac_150_160.html
    ```
    
    在此示例中，接受默认名称并生成名为 `awrrpt_rac_150_160.html` 的 AWR 报告。
    

### 在 Oracle RAC 中为特定数据库生成 AWR 报告

`awrgrpti.sql` SQL 脚本使用在 Oracle RAC 环境中运行的特定数据库实例生成 HTML 或文本报告，显示某个快照 ID 范围内的统计信息。此脚本使您能够指定数据库标识符以及要为其生成 AWR 报告的数据库实例的逗号分隔列表。

> 注：
>
> 在 Oracle RAC 环境中，Oracle 建议生成 HTML 报告（而不是文本报告），因为 HTML 报告更容易阅读。

要使用命令行界面在特定数据库实例上为 Oracle RAC 生成 AWR 报告：

1.  在 SQL 提示符下，输入：
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrgrpti.sql
    ```
    
2.  指定您需要 HTML 还是文本报告：
    
    ```
    Enter value for report_type: html
    ```
    
    在此示例中，选择了 HTML 报告。
    
    将显示可用数据库标识符和实例编号的列表：
    
    ```
    Instances in this Workload Repository schema
    ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
       DB Id    Inst Num DB Name      Instance     Host
    ----------- -------- ------------ ------------ ------------
     3309173529        1 MAIN         main         examp1690
     3309173529        1 TINT251      tint251      samp251
     3309173529        2 TINT251      tint252      samp252
    ```
    
3.  输入数据库标识符（`dbid`）的值：
    
    ```
    Enter value for dbid: 3309173529
    Using 3309173529 for database Id
    ```
    
4.  输入您要包含在报告中的 Oracle RAC 实例的实例编号（`instance_numbers_or_all`）的值：
    
    ```
    Enter value for instance_numbers_or_all: 1,2
    ```
    
5.  指定您希望列出快照 ID 的天数。
    
    ```
    Enter value for num_days: 2
    ```
    
    将显示指定时间范围内现有快照的列表。在此示例中，将显示过去 2 天内捕获的快照。
    
6.  为工作负载仓库报告指定开始和结束快照 ID：
    
    ```
    Enter value for begin_snap: 150
    Enter value for end_snap: 160
    ```
    
    在此示例中，选择快照 ID 为 150 的快照作为开始快照，选择快照 ID 为 160 的快照作为结束快照。
    
7.  输入报告名称，或接受默认报告名称：
    
    ```
    Enter value for report_name: 
    Using the report name awrrpt_rac_150_160.html
    ```
    
    在此示例中，接受默认名称，并在数据库 ID 值为 `3309173529` 的数据库实例上生成名为 `awrrpt_rac_150_160.html` 的 AWR 报告。
    

### 为本地数据库上的 SQL 语句生成 AWR 报告

`awrsqrpt.sql` SQL 脚本生成 HTML 或文本报告，显示某个快照 ID 范围内特定 SQL 语句的统计信息。运行此报告以检查或调试 SQL 语句的性能。

要使用命令行界面在本地数据库实例上为 SQL 语句生成 AWR 报告：

1.  在 SQL 提示符下，输入：
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrsqrpt.sql
    ```
    
2.  指定您需要 HTML 还是文本报告：
    
    ```
    Enter value for report_type: html
    ```
    
    在此示例中，选择了 HTML 报告。
    
3.  指定您希望列出快照 ID 的天数。
    
    ```
    Enter value for num_days: 1
    ```
    
    将显示指定时间范围内现有快照的列表。在此示例中，将显示前一天捕获的快照。
    
4.  为工作负载仓库报告指定开始和结束快照 ID：
    
    ```
    Enter value for begin_snap: 146
    Enter value for end_snap: 147
    ```
    
    在此示例中，选择快照 ID 为 146 的快照作为开始快照，选择快照 ID 为 147 的快照作为结束快照。
    
5.  指定要显示统计信息的特定 SQL 语句的 SQL ID：
    
    ```
    Enter value for sql_id: 2b064ybzkwf1y
    ```
    
    在此示例中，选择 SQL ID 为 `2b064ybzkwf1y` 的 SQL 语句。
    
6.  输入报告名称，或接受默认报告名称：
    
    ```
    Enter value for report_name: 
    Using the report name awrrpt_1_146_147.html
    ```
    
    在此示例中，接受默认名称并生成名为 `awrrpt_1_146_147` 的 AWR 报告。

### 为特定数据库上的 SQL 语句生成 AWR 报告

`awrsqrpi.sql` SQL 脚本可生成一个 HTML 或文本报告，该报告使用特定数据库实例，显示来自一系列快照 ID 的某条特定 SQL 语句的统计信息。此脚本使您能够指定要为其生成 AWR 报告的数据库标识符和实例。运行此报告可检查或调试特定数据库和实例上 SQL 语句的性能。

要使用命令行界面为特定数据库实例上的 SQL 语句生成 AWR 报告：

1.  在 SQL 提示符下，输入：
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrsqrpi.sql
    ```
    
2.  指定您需要 HTML 报告还是文本报告：
    
    ```
    Enter value for report_type: html
    ```
    
    在此示例中，选择的是 HTML 报告。
    
    将显示可用数据库标识符和实例号的列表：
    
    ```
    Instances in this Workload Repository schema
    ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
       DB Id    Inst Num DB Name      Instance     Host
    ----------- -------- ------------ ------------ ------------
     3309173529        1 MAIN         main         examp1690
     3309173529        1 TINT251      tint251      samp251
    ```
    
3.  输入数据库标识符（`dbid`）和实例号（`inst_num`）的值：
    
    ```
    Enter value for dbid: 3309173529
    Using 3309173529 for database Id
    Enter value for inst_num: 1
    Using 1 for instance number
    ```
    
4.  指定要列出快照 ID 的天数。
    
    ```
    Enter value for num_days: 1
    ```
    
    将显示指定时间范围内现有快照的列表。在此示例中，显示的是前一天捕获的快照。
    
5.  为工作负载仓库报告指定开始和结束快照 ID：
    
    ```
    Enter value for begin_snap: 146
    Enter value for end_snap: 147
    ```
    
    在此示例中，快照 ID 为 146 的快照被选为开始快照，快照 ID 为 147 的快照被选为结束快照。
    
6.  指定要显示统计信息的某条特定 SQL 语句的 SQL ID：
    
    ```
    Enter value for sql_id: 2b064ybzkwf1y
    ```
    
    在此示例中，选择的是 SQL ID 为 `2b064ybzkwf1y` 的 SQL 语句。
    
7.  输入报告名称，或接受默认报告名称：
    
    ```
    Enter value for report_name: 
    Using the report name awrrpt_1_146_147.html
    ```
    
    在此示例中，接受默认名称，并在数据库 ID 值为 `3309173529` 的数据库实例上生成名为 `awrrpt_1_146_147` 的 AWR 报告。
    

# 生成 Performance Hub 活动报告

EM Express 的 Performance Hub 功能提供一个活动报告，其中包含指定时间段内所有性能数据的综合视图。该报告完全可交互；其内容保存于 HTML 文件中，您可以使用 Web 浏览器离线访问。

> 另请参阅：
> 
> [Oracle Database 2 Day DBA](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMQS12446)，了解有关 EM Express 的 Performance Hub 功能的更多信息

本节介绍如何生成 Performance Hub 活动报告，包含以下主题：

-   [Performance Hub 活动报告概述](gathering-database-statistics.zh.md)
    
-   [用于生成 Performance Hub 活动报告的命令行用户界面](gathering-database-statistics.zh.md)
    
-   [使用 SQL 脚本生成 Performance Hub 活动报告](gathering-database-statistics.zh.md)
    

## Performance Hub 活动报告概述

Performance Hub 活动报告使您能够查看指定时间段内可用的所有性能数据。Performance Hub 中提供了不同的选项卡，具体取决于该时间段选择的是实时数据还是历史数据。选择实时数据时，会显示更细粒度的数据，因为显示的是最近一小时的实时数据。选择历史数据时，会显示更详细的数据，但数据点会按所选时间段的自动工作负载仓库（AWR）间隔取平均值。

本节介绍 Performance Hub 活动报告，包含以下主题：

-   [关于 Performance Hub 活动报告选项卡](gathering-database-statistics.zh.md)
    
-   [关于 Performance Hub 活动报告类型](gathering-database-statistics.zh.md)
    

### 关于 Performance Hub 活动报告选项卡

Performance Hub 活动报告包含交互式选项卡，使您能够查看和浏览按不同性能领域分类的性能数据。

Performance Hub 活动报告中包含的选项卡包括以下各项：

-   摘要
    
    摘要选项卡提供系统性能概述，包括资源消耗、平均活动会话数和负载配置文件信息。此选项卡可用于实时数据以及历史数据。
    
-   活动
    
    活动选项卡显示活动会话历史（ASH）分析。此选项卡可用于实时数据以及历史数据。
    
-   工作负载
    
    工作负载选项卡显示有关工作负载配置文件的指标信息，例如调用率、登录率和 Top SQL。此选项卡可用于实时数据以及历史数据。
    
-   RAC
    
    RAC 选项卡显示特定于 Oracle RAC（真实应用集群）的指标，例如接收的全局缓存块数和平均块延迟。此选项卡仅在 Oracle RAC 环境中可用。此选项卡可用于实时数据以及历史数据。
    
-   受监视的 SQL
    
    受监视的 SQL 选项卡显示有关受监视 SQL 语句的信息。此选项卡可用于实时数据以及历史数据。
    
-   ADDM
    
    ADDM 选项卡显示有关自动数据库诊断监视器（ADDM）分析任务和实时 ADDM 分析报告的信息。此选项卡可用于实时数据以及历史数据。
    
-   当前 ADDM 发现
    
    当前 ADDM 发现选项卡显示过去 5 分钟内系统性能的实时分析。仅当 Performance Hub 活动报告指定的时间段在过去一小时内时，此选项卡才可用。此选项卡仅适用于实时数据。
    
-   数据库时间
    
    数据库时间选项卡按类别显示各种指标的等待事件。此选项卡仅适用于历史数据。
    
-   资源
    
    资源选项卡显示操作系统和 I/O（输入/输出）使用情况统计信息。此选项卡仅适用于历史数据。
    
-   系统统计信息
    
    系统统计信息选项卡显示数据库和系统统计信息。此选项卡仅适用于历史数据。
    

### 关于 Performance Hub 活动报告类型

您可以通过选择报告类型来确定 Performance Hub 活动报告中每个选项卡内显示的详细程度。

Performance Hub 活动报告可用的报告类型包括以下各项：

-   基本（Basic）
    
    仅将所有选项卡的基本信息保存到报告中。
    
-   典型（Typical）
    
    除基本报告类型中保存的信息之外，还将受监视的 SQL 选项卡中包含的 Top SQL 语句的 SQL Monitor 信息以及 ADDM 报告保存到报告中。
    
-   全部（All）
    
    除典型报告类型中保存的信息之外，还将受监视的 SQL 选项卡中包含的所有 SQL 语句的 SQL Monitor 信息以及所有选项卡的所有详细报告保存到报告中。
    

## 用于生成 Performance Hub 活动报告的命令行用户界面

您可以通过以下两种方式之一使用命令行界面生成 Performance Hub 活动报告：

-   使用 SQL 脚本，如"[使用 SQL 脚本生成 Performance Hub 活动报告](gathering-database-statistics.zh.md)"中所述。
    
-   使用 `DBMS_PERF` 包，如 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS75006) 中所述。
    

## 使用 SQL 脚本生成 Performance Hub 活动报告

本节介绍如何通过在命令行界面中运行 `perfhubrpt.sql` SQL 脚本生成 Performance Hub 活动报告。运行此脚本需要 DBA 角色。

要生成 Performance Hub 活动报告：

1.  在 SQL 提示符下，输入：
    
    ```
    @$ORACLE_HOME/rdbms/admin/perfhubrpt.sql
    ```
    
2.  指定所需的报告类型：
    
    ```
    Please enter report type: typical
    ```
    
    有关可用报告类型的信息，请参阅"[关于 Performance Hub 活动报告类型](gathering-database-statistics.zh.md)"。
    
3.  输入要使用的数据库的数据库标识符的值：
    
    ```
    Please enter database ID: 3309173529
    ```
    
    要使用本地数据库，请输入空值（默认值）。如果为本地数据库以外的数据库指定数据库标识符，则将从导入的 AWR 数据生成 Performance Hub 活动报告。
    
4.  输入要使用的数据库实例的实例号的值：
    
    ```
    Please enter instance number: all instances
    ```
    
    要指定所有实例，请输入 `all instances`（默认值）。
    
5.  通过以 `dd:mm:yyyy hh:mi:ss` 格式指定结束时间和开始时间来输入所需的时间段：
    
    ```
    Please enter end time in format of dd:mm:yyyy hh24:mi:ss: 03:04:2014 17:00:00
    Please enter start time in format of dd:mm:yyyy hh24:mi:ss: 03:04:2014 16:00:00
    ```
    
6.  输入报告名称，或接受默认报告名称：
    
    ```
    Enter value for report_name: my_perfhub_report.html
    ```
    
    在此示例中，将为数据库 ID 值为 `3309173529` 的所有数据库实例，在 2014 年 4 月 3 日下午 4:00 至下午 5:00 的指定时间段内生成名为 `my_perfhub_report` 的 Performance Hub 活动报告。
