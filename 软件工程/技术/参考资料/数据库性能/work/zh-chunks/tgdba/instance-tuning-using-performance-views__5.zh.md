### 确定 FAST_START_MTTR_TARGET 的实际范围

校准之后，您可以执行测试来确定数据库的 `FAST_START_MTTR_TARGET` 的实际范围。

#### 确定 FAST_START_MTTR_TARGET 的下限：场景

要确定实际范围的下限，请将 `FAST_START_MTTR_TARGET` 设置为 1，然后启动数据库。接着检查 `V$INSTANCE_RECOVERY.TARGET_MTTR` 的值，并将此值用作 `FAST_START_MTTR_TARGET` 的良好下限。决定该下限的主要因素通常是数据库启动时间，而不是缓存恢复时间。

例如，将 `FAST_START_MTTR_TARGET` 设置为 1：

```
SQL> ALTER SYSTEM SET FAST_START_MTTR_TARGET=1;
```

然后，在打开数据库后立即执行以下查询：

```
SQL> SELECT TARGET_MTTR, ESTIMATED_MTTR 
    FROM V$INSTANCE_RECOVERY;
```

Oracle Database 将作出如下响应：

```
TARGET_MTTR ESTIMATED_MTTR 
18          15
```

`TARGET_MTTR` 值 18 秒是系统能够实现的最小 MTTR 目标，即 `FAST_START_MTTR_TARGET` 的最低实际值。该最小值是根据平均数据库启动时间计算得出的。

`ESTIMATED_MTTR` 字段包含基于正在运行的数据库当前状态估计的平均恢复时间（mean time to recovery）。由于数据库刚刚打开，系统中包含较少的脏缓冲区（dirty buffer），因此如果此时实例发生故障，所需的缓存恢复工作量不大。这就是为什么 `ESTIMATED_MTTR` 暂时可能低于可能的最小 `TARGET_MTTR`。

短期内，`ESTIMATED_MTTR` 可能会受到近期数据库活动的影响。假设您在数据库中经历了一段频繁的更新活动后立即查询 `V$INSTANCE_RECOVERY`，Oracle Database 将作出如下响应：

```
TARGET_MTTR ESTIMATED_MTTR 
18          30
```

此时有效的 MTTR 目标仍然是 18 秒，而估计的 MTTR（如果当时发生崩溃）为 30 秒。这是一个可接受的结果。这意味着某些检查点（checkpoint）写入可能尚未完成，因此缓冲区缓存（buffer cache）中包含的脏缓冲区多于目标数量。

现在等待六十秒，然后重新对 `V$INSTANCE_RECOVERY` 发出查询。Oracle Database 将作出如下响应：

```
TARGET_MTTR ESTIMATED_MTTR 
18          25
```

此时估计的 MTTR 已降至 25 秒，因为在此期间部分脏缓冲区已被写出。

#### 确定 FAST_START_MTTR_TARGET 的上限

要确定实际范围的上限，请将 `FAST_START_MTTR_TARGET` 设置为 3600，并在典型工作负载下运行数据库一段时间。然后检查 `V$INSTANCE_RECOVERY.TARGET_MTTR` 的值。该值是 `FAST_START_MTTR_TARGET` 的良好上限。

该过程与“[确定 FAST_START_MTTR_TARGET 的下限：场景](instance-tuning-using-performance-views.zh.md)”中的过程基本类似。

#### 为 FAST_START_MTTR_TARGET 选择初步值

在确定了 `FAST_START_MTTR_TARGET` 参数的实际边界之后，请为该参数选择一个初步值。如果您关注的是数据库性能，请在实际范围内选择较高的值；如果您的优先考虑是更短的恢复时间，则在实际范围内选择较低的值。当然，实际范围越窄，选择就越容易。

例如，如果您发现实际范围在 17 到 19 秒之间，那么选择 19 将非常简单，因为它在恢复时间上的差异相对较小，同时可以最大限度地减少检查点操作（checkpointing）对系统性能的影响。但是，如果您发现实际范围在 18 到 40 秒之间，则可以选择折中值 30，并相应地设置该参数：

```
SQL> ALTER SYSTEM SET FAST_START_MTTR_TARGET=30;
```

然后，您可以继续使用 MTTR 顾问（MTTR Advisor）来确定最佳值。

### 使用 MTTR 顾问评估不同的目标值

为 `FAST_START_MTTR_TARGET` 选择了初步值之后，您可以使用 MTTR 顾问评估不同的 `FAST_START_MTTR_TARGET` 设置对系统性能的影响，并与您选择的设置进行比较。

#### 启用 MTTR 顾问

要启用 MTTR 顾问，请设置 `STATISTICS_LEVEL` 和 `FAST_START_MTTR_TARGET` 这两个初始化参数。

`STATISTICS_LEVEL` 控制是否启用所有顾问，并非 MTTR 顾问所特有。请确保将其设置为 `TYPICAL` 或 `ALL`。然后，当 `FAST_START_MTTR_TARGET` 设置为非零值时，MTTR 顾问即被启用。

#### 使用 MTTR 顾问

启用 MTTR 顾问后，请运行一段时间的典型数据库工作负载。当 MTTR 顾问处于 ON 状态时，数据库会在当前 `FAST_START_MTTR_TARGET` 值下模拟检查点队列（checkpoint queue）行为，并在有效的 `FAST_START_MTTR_TARGET` 值范围内模拟最多四个其他不同的 MTTR 设置。（在这种情况下，数据库会在测试范围内的不同值之前自行确定 `FAST_START_MTTR_TARGET` 的有效范围。）

#### 查看 MTTR 顾问结果：V$MTTR_TARGET_ADVICE

动态性能视图 `V$MTTR_TARGET_ADVICE` 使您可以查看 MTTR 顾问收集的统计信息或建议。

数据库会在 `V$MTTR_TARGET_ADVICE` 中填充有关每个 `FAST_START_MTTR_TARGET` 设置对您的数据库所产生影响的建议。对于 `FAST_START_MTTR_TARGET` 的每个可能值，每一行都包含在针对该 FAST\_START\_MTTR\_TARGET 值测试的工作负载下将执行多少次缓存写入的详细信息。

具体来说，每一行都包含针对该 `FAST_START_MTTR_TARGET` 值的缓存写入、物理写入总数（包括直接写入）以及 I/O 总数（包括读取）的信息，这些信息既表示为操作总数，也表示为与您选择的 `FAST_START_MTTR_TARGET` 值下的操作相比的比率。例如，比率为 1.2 表示缓存写入量多出 20%。

了解不同的 `FAST_START_MTTR_TARGET` 设置对缓存写入活动和其他 I/O 的影响，可以使您更好地决定哪个 `FAST_START_MTTR_TARGET` 值最符合您的恢复和性能需求。

如果 MTTR 顾问当前处于打开状态，则 `V$MTTR_TARGET_ADVICE` 将显示所收集的顾问信息。如果 MTTR 顾问当前处于 `OFF` 状态，则该视图将显示自数据库启动以来 MTTR 顾问上次处于 `ON` 状态时所收集的信息（如果有）。如果自上次使用 MTTR 顾问以来数据库已重新启动，或者从未使用过 MTTR 顾问，则该视图将不显示任何行。

> 另请参阅：
> 
> [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-9B817E47-F636-4626-9486-67EB97987C28) 了解 `V$MTTR_TARGET_ADVICE` 视图的列详细信息

### 确定重做日志的最佳大小

您可以使用 `V$INSTANCE_RECOVERY` 视图的 `OPTIMAL_LOGFILE_SIZE` 列来确定联机重做日志（online redo log）的大小。该字段以兆字节为单位显示基于 `FAST_START_MTTR_TARGET` 当前设置被认为最佳的联机重做日志文件大小。如果该字段始终显示的值大于您最小的联机日志的大小，则应将所有联机日志配置为至少达到该大小。

但是请注意，重做日志文件大小会影响 MTTR。在某些情况下，您可以使用建议的最佳日志文件大小重新运行 MTTR 顾问，从而进一步完善最佳 `FAST_START_MTTR_TARGET` 值的选择。
