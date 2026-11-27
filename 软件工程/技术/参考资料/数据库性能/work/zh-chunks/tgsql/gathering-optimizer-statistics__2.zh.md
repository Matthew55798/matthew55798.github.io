
图 13-2 聚合统计信息

![alt=以下是对图 13-2 的说明](.img/tgsql_tgsql_vm_074.png)  
[“图 13-2 聚合统计信息”的说明](img_text/tgsql_vm_074.zh.md)

下图显示向 `sales` 表添加一个新分区（包含 5 月 24 日的数据）的情形。数据库为新添加的分区收集统计信息，检索其他分区的概要（synopsis），然后聚合概要以创建全局统计信息。

图 13-3 添加分区后聚合统计信息

![alt=以下是对图 13-3 的说明](.img/tgsql_tgsql_vm_075.png)  
[“图 13-3 添加分区后聚合统计信息”的说明](img_text/tgsql_vm_075.zh.md)

#### 为分区表收集统计信息：基本步骤

本节说明如何为分区表收集优化器统计信息（optimizer statistics）。

##### 增量统计信息维护注意事项

启用增量统计信息（incremental statistics）维护会产生若干影响。

具体来说，请注意以下几点：

-   如果表使用复合分区（composite partitioning），则数据库只收集已修改子分区的统计信息。数据库不会为未修改的子分区在子分区级别收集统计信息。通过这种方式，数据库跳过未修改的分区，从而减少工作量。
    
-   如果表使用增量统计信息，并且该表具有本地分区索引（locally partitioned index），则数据库会在全局级别以及为已修改（而非未修改）的索引分区收集索引统计信息。数据库不会根据分区级别的索引统计信息生成全局索引统计信息。相反，数据库通过执行全索引扫描来收集全局索引统计信息。
    
-   [混合分区表（hybrid partitioned table）](glossary.zh.md)同时包含内部分区和外部分区。仅对于内部分区，DDL 更改才会在单个分区以及表本身上调用增量统计信息维护。例如，如果 `june18` 是内部分区，则 `ALTER TABLE ... MODIFY PARTITION jun18 ...` 会在统计信息收集期间触发增量统计信息维护；但是，如果 `june18` 是外部分区，则不会发生增量维护。
    
-   `SYSAUX` 表空间会消耗额外空间来为分区表维护全局统计信息。
    

> 另请参阅：
> 
> -   [Oracle Database VLDB 和分区指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-09CFA3CD-66B7-4CDF-A086-6958D113BDD1)，了解如何创建混合分区表
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-01FAB8ED-E4A3-4C3E-8FE2-88717DCDDA06)，了解有关 `DBMS_STATS` 的详细信息

##### 使用 SET_TABLE_PREFS 启用增量统计信息

要为分区表启用增量统计信息维护，请使用 `DBMS_STATS.SET_TABLE_PREFS` 将 `INCREMENTAL` 值设置为 `true`。当 `INCREMENTAL` 设置为 `false`（默认值）时，数据库使用全表扫描来维护全局统计信息。

要让数据库仅通过扫描已更改的分区来增量更新全局统计信息，必须满足以下条件：

-   分区表的 `PUBLISH` 值为 `true`。
    
-   分区表的 `INCREMENTAL` 值为 `true`。
    
-   统计信息收集过程必须为 `ESTIMATE_PERCENT` 指定 `AUTO_SAMPLE_SIZE`，并为 `GRANULARITY` 指定 `AUTO`。
    

示例 13-3 启用增量统计信息

假定分区表 `sh.sales` 的 `PUBLISH` 值为 `true`。以下程序为该表启用增量统计信息：

```
EXEC DBMS_STATS.SET_TABLE_PREFS('sh', 'sales', 'INCREMENTAL', 'TRUE');
```

##### 关于 APPROXIMATE_NDV_ALGORITHM 设置

`DBMS_STATS.APPROXIMATE_NDV_ALGORITHM` 首选项指定概要生成算法，可以是 HyperLogLog 或自适应采样（adaptive sampling）。`INCREMENTAL_STALENESS` 首选项控制数据库在何时重新格式化使用自适应采样格式的概要。

`APPROXIMATE_NDV_ALGORITHM` 首选项具有以下可能的值：

-   `REPEAT OR HYPERLOGLOG`
    
    这是默认值。如果表上启用了 `INCREMENTAL`，则数据库会保留任何使用自适应采样算法的现有概要的格式。但是，数据库会以 HyperLogLog 格式创建任何新的概要。当现有性能可以接受，并且您不想承担重新格式化旧内容所带来的性能开销时，这种方法很有吸引力。
    
-   `ADAPTIVE SAMPLING`
    
    数据库对所有概要使用自适应采样算法。这是最保守的选项。
    
-   `HYPERLOGLOG`
    
    数据库对所有新的和陈旧的概要使用 HyperLogLog 算法。
    

`INCREMENTAL_STALENESS` 首选项控制概要何时被视为陈旧。当 `APPROXIMATE_NDV_ALGORITHM` 首选项设置为 `HYPERLOGLOG` 时，以下 `INCREMENTAL_STALENESS` 设置适用：

-   `ALLOW_MIXED_FORMAT`
    
    这是默认值。如果指定此值，并且满足以下条件，则数据库不会将现有的自适应采样概要视为陈旧：
    
    -   概要是最新的。
        
    -   您手动收集统计信息。
        
    
    因此，旧格式和 HyperLogLog 格式的概要可以共存。但是，随着时间推移，自动统计信息收集作业会重新收集使用旧格式的概要的统计信息，并将其替换为 HyperLogLog 格式的概要。通过这种方式，自动统计信息收集作业会逐步淘汰旧格式。手动统计信息收集作业不会重新格式化使用自适应采样格式的概要。
    
-   Null
    
    任何具有旧格式概要的分区都被视为陈旧，这会立即触发数据库重新收集陈旧概要的统计信息。优点是性能开销只发生一次。缺点是在大型表上重新收集所有统计信息可能会占用大量资源。
    

##### 配置概要生成：示例

这些示例展示了将概要切换到新的 HyperLogLog 格式的不同方法，既有保守的，也有激进的。

示例 13-4 采用保守方法重新格式化概要

在此示例中，您允许 `sh.sales` 表以混合格式共存概要。混合格式产生的统计信息准确性较低。但是，您不需要重新收集该表所有分区的统计信息。

要确保所有新的和陈旧的概要都使用 HyperLogLog 算法，请将 `APPROXIMATE_NDV_ALGORITHM` 首选项设置为 `HYPERLOGLOG`。要确保自动统计信息收集作业随时间逐步重新格式化陈旧的概要，请将 `INCREMENTAL_STALENESS` 首选项设置为 `ALLOW_MIXED_FORMAT`。

```
BEGIN
  DBMS_STATS.SET_TABLE_PREFS
    (   ownname => 'sh'
    ,   tabname => 'sales'
    ,   pname   => 'approximate_ndv_algorithm'
    ,   pvalue  => 'hyperloglog' );

  DBMS_STATS.SET_TABLE_PREFS
    (  ownname  => 'sh'
    ,  tabname  => 'sales'
    ,  pname    => 'incremental_staleness'
    ,  pvalue   => 'allow_mixed_format' );
END;
```

示例 13-5 采用激进方法重新格式化概要

在此示例中，您强制 `sh.sales` 表的所有概要使用 HyperLogLog 算法。在这种情况下，数据库必须重新收集该表所有分区的统计信息。

要确保所有新的和陈旧的概要都使用 HyperLogLog 算法，请将 `APPROXIMATE_NDV_ALGORITHM` 首选项设置为 `HYPERLOGLOG`。要强制数据库立即重新收集表中所有分区的统计信息并以新格式存储，请将 `INCREMENTAL_STALENESS` 首选项设置为 null。

```
BEGIN
  DBMS_STATS.SET_TABLE_PREFS
    (   ownname => 'sh'
    ,   tabname => 'sales'
    ,   pname   => 'approximate_ndv_algorithm'
    ,   pvalue  => 'hyperloglog' );

  DBMS_STATS.SET_TABLE_PREFS
    (  ownname  => 'sh'
    ,  tabname  => 'sales'
    ,  pname    => 'incremental_staleness'
    ,  pvalue   => 'null' );
END;
```

#### 针对分区维护操作维护增量统计信息

**分区维护操作（partition maintenance operation）** 是与分区相关的操作，例如添加、交换、合并或拆分表分区。

Oracle Database 为增量统计信息维护提供以下支持：

-   如果分区维护操作触发统计信息收集，则数据库可以重用以前会随旧段一起丢弃的概要。
    
-   `DBMS_STATS` 可以在非分区表上创建概要。该概要使数据库能够在分区交换（partition exchange）操作期间维护增量统计信息，而无需在交换后显式收集该分区的统计信息。
    

当表上的 `DBMS_STATS` 首选项 `INCREMENTAL` 设置为 `true` 时，`INCREMENTAL_LEVEL` 首选项控制收集哪些概要以及何时收集。此首选项采用以下值：

-   `TABLE`
    
    `DBMS_STATS` 在此表上收集表级概要。您只能在表级别将 `INCREMENTAL_LEVEL` 设置为 `TABLE`，而不能在模式（schema）、数据库或全局级别设置。
    
-   `PARTITION`（默认值）
    
    `DBMS_STATS` 仅在分区表的分区级别收集概要。
    

执行分区交换时，要使交换后为正在交换的分区保留概要，请在要与该分区交换的表上将 `INCREMENTAL` 设置为 `true`，并将 `INCREMENTAL_LEVEL` 设置为 `TABLE`。

假设

本教程假设以下条件：

-   您要在 `sales` 表中加载空分区 `p_sales_01_2010`。
    
-   您创建中转表（staging table）`t_sales_01_2010`，然后填充该表。
    
-   您希望数据库在分区交换操作期间维护增量统计信息，而无需在交换后显式收集该分区的统计信息。
    

要在分区交换操作期间维护增量统计信息：

1.  为中转表 `t_sales_01_2010` 设置增量统计信息首选项。
    
    例如，运行以下语句：
    
    ```
    BEGIN
      DBMS_STATS.SET_TABLE_PREFS (   
          ownname  =>  'sh'
    ,     tabname  =>  't_sales_01_2010'
    ,     pname    =>  'INCREMENTAL'
    ,     pvalue   =>  'true'
    ); 
      DBMS_STATS.SET_TABLE_PREFS (  
          ownname  =>  'sh'
    ,     tabname  =>  't_sales_01_2010'
    ,     pname    =>  'INCREMENTAL_LEVEL'
    ,     pvalue   =>  'table'
    );
    END;
    ```
    
2.  收集中转表 `t_sales_01_2010` 的统计信息。
    
    例如，运行以下 PL/SQL 代码：
    
    ```
    BEGIN
      DBMS_STATS.GATHER_TABLE_STATS ( 
          ownname  => 'SH'
    ,     tabname  => 'T_SALES_01_2010'
    );
    END;
    /
    ```
    
    `DBMS_STATS` 在 `t_sales_01_2010` 上收集表级概要。
    
3.  确保 `sh.sales` 表上的 `INCREMENTAL` 首选项为 `true`。
    
    例如，运行以下 PL/SQL 代码：
    
    ```
    BEGIN
      DBMS_STATS.SET_TABLE_PREFS (
          ownname  =>  'sh'
    ,     tabname  =>  'sales'
    ,     pname    =>  'INCREMENTAL'
    ,     pvalue   =>  'true'
    );
    END;
    /
    ```
    
4.  如果您以前从未在将 `INCREMENTAL` 设置为 `true` 的情况下收集过 `sh.sales` 的统计信息，则收集要交换的分区的统计信息。
    
    例如，运行以下 PL/SQL 代码：
    
    ```
    BEGIN
      DBMS_STATS.GATHER_TABLE_STATS (
          ownname  =>  'sh'
    ,     tabname  =>  'sales'
    ,     pname    =>  'p_sales_01_2010'
    ,     pvalue   =>  granularity=>'partition'
    );
    END;
    /
    ```
    
5.  执行分区交换。
    
    例如，使用以下 SQL 语句：
    
    ```
    ALTER TABLE sales EXCHANGE PARTITION p_sales_01_2010 WITH TABLE t_sales_01_2010;
    ```
    
    交换后，分区表同时具有分区 `p_sales_01_2010` 的统计信息和概要。
    
    在 Oracle Database 12c 之前的版本中，上述语句将 `p_sales_01_2010` 的段数据和统计信息与 `t_sales_01_2010` 交换。数据库不维护 `t_sales_01_2010` 等非分区表的概要。要在分区表上收集全局统计信息，您需要重新扫描 `p_sales_01_2010` 分区以获取其概要。
    

> 另请参阅：
> 
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-CDAA4742-5398-4A64-B871-E39F38D0021F)，了解有关 `DBMS_STATS.SET_TABLE_PREFS` 的详细信息

#### 为具有陈旧或锁定分区统计信息的表维护增量统计信息

从 Oracle Database 12c 开始，即使分区或子分区统计信息已陈旧并被锁定，增量统计信息也可以自动计算分区表的全局统计信息。

在 Oracle Database 12c 之前的版本中启用增量统计信息时，如果分区上发生任何 DML，优化器就会认为该分区上的统计信息已陈旧。因此，`DBMS_STATS` 必须重新收集统计信息，以便准确聚合全局统计信息。此外，如果在统计信息被锁定的分区上发生 DML，则 `DBMS_STATS` 无法重新收集该分区的统计信息，因此全表扫描是收集全局统计信息的唯一方法。重新收集统计信息会产生性能开销。

在 Oracle Database 12c 中，统计信息首选项 `INCREMENTAL_STALENESS` 控制数据库如何确定分区或子分区上的统计信息是否陈旧。此首选项采用以下值：

-   `USE_STALE_PERCENT`
    
    如果 DML 更改量小于为表指定的 `STALE_PERCENT` 首选项，则不认为分区或子分区陈旧。`STALE_PERCENT` 的默认值为 `10`，这意味着如果 DML 导致超过 10% 的行发生变化，则认为该表陈旧。
    
-   `USE_LOCKED_STATS`
    
    无论 DML 更改如何，被锁定的分区或子分区统计信息都不被视为陈旧。
    
-   `NULL`（默认值）
    
    如果分区或子分区有任何 DML 更改，则认为其陈旧。此行为与 Oracle Database 11g 的行为相同。使用默认值时，保证以增量模式收集的统计信息与以非增量模式收集的统计信息相同。使用非默认值时，以增量模式收集的统计信息可能不如以非增量模式收集的统计信息准确。
    

您可以同时指定 `USE_STALE_PERCENT` 和 `USE_LOCKED_STATS`。例如，可以编写以下匿名块：

```
BEGIN
  DBMS_STATS.SET_TABLE_PREFS (
    ownname     => null
,   table_name  => 't'
,   pname       => 'incremental_staleness'
,   pvalue      => 'use_stale_percent,use_locked_stats'
);
END;
```

假设

本教程假设以下条件：

-   分区表的 `STALE_PERCENT` 设置为 `10`。
    
-   `INCREMENTAL` 值设置为 `true`。
    
-   该表以前曾在 `INCREMENTAL` 模式下收集过统计信息。
    
-   您想了解统计信息收集如何根据 `INCREMENTAL_STALENESS` 的设置、统计信息是否被锁定以及 DML 更改的百分比而变化。
    

要测试具有陈旧或锁定分区统计信息的表：

1.  将 `INCREMENTAL_STALENESS` 设置为 `NULL`。
    
    随后，由于 DML 活动，某个分区中 5% 的行发生变化。
    
2.  使用 `DBMS_STATS` 收集该表的统计信息。
    
    `DBMS_STATS` 会重新收集发生 5% DML 活动的分区的统计信息，并增量维护全局统计信息。
    
3.  将 `INCREMENTAL_STALENESS` 设置为 `USE_STALE_PERCENT`。
    
    随后，由于 DML 活动，某个分区中 5% 的行发生变化。
    
4.  使用 `DBMS_STATS` 收集该表的统计信息。
    
    `DBMS_STATS` 不会重新收集发生 DML 活动的分区的统计信息（因为更改量低于 10% 的陈旧阈值），并增量维护全局统计信息。
    
5.  锁定分区统计信息。
    
    随后，由于 DML 活动，某个分区中 20% 的行发生变化。
    
6.  使用 `DBMS_STATS` 收集该表的统计信息。
    
    由于统计信息已被锁定，`DBMS_STATS` 不会重新收集该分区的统计信息。数据库通过全表扫描收集全局统计信息。
    
    随后，由于 DML 活动，某个分区中 5% 的行发生变化。
    
7.  使用 `DBMS_STATS` 收集该表的统计信息。
    
    当您收集此表的统计信息时，`DBMS_STATS` 不会重新收集该分区的统计信息，因为这些统计信息不被视为陈旧。数据库使用该分区的现有统计信息增量维护全局统计信息。
    
8.  将 `INCREMENTAL_STALENESS` 设置为 `USE_LOCKED_STATS` 和 `USE_STALE_PERCENT`。
    
    随后，由于 DML 活动，某个分区中 20% 的行发生变化。
    
9.  使用 `DBMS_STATS` 收集该表的统计信息。
    
    由于设置了 `USE_LOCKED_STATS`，`DBMS_STATS` 会忽略统计信息已陈旧这一事实并使用已锁定的统计信息。数据库使用该分区的现有统计信息增量维护全局统计信息。
    

> 另请参阅：
> 
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-CDAA4742-5398-4A64-B871-E39F38D0021F)，了解有关 `DBMS_STATS.SET_TABLE_PREFS` 的详细信息

## 手动收集系统统计信息

系统统计信息（system statistics）向优化器描述硬件特征，例如 I/O（输入/输出）和 CPU 的性能及利用率。

### 关于系统统计信息

系统统计信息衡量 CPU 和存储的性能，以便优化器在评估计划时可以使用这些输入。

查询执行时会消耗 CPU。在许多情况下，查询还会消耗存储子系统资源。典型查询中的每个计划可能消耗不同比例的 CPU 和 I/O。优化器使用[成本（cost）](glossary.zh.md)度量标准选择它估计执行最快的计划。如果优化器知道 CPU 和存储的速度，那么它就可以对每个备选计划的成本做出更精细的判断。

下图显示了一个具有三种可能计划的查询。每个计划使用不同数量的 CPU 和 I/O。在此示例中，优化器为计划 1 分配了最低成本。

![alt=以下是对 mm-3242_tgsql_pb_001b.eps 的说明](.img/tgsql_mm-3242_tgsql_pb_001b.png)  
[插图 mm-3242\_tgsql\_pb\_001b.eps 的说明](img_text/mm-3242_tgsql_pb_001b.zh.md)

数据库在第一次实例启动时自动收集基本的系统统计信息，称为非工作负载统计信息（noworkload statistics）。通常，只有当硬件配置的某个方面升级时，这些特征才会改变。

下图显示了添加高性能存储后的同一数据库。收集系统统计信息使优化器能够考虑存储性能。在此示例中，高性能存储显著降低了计划 2 和计划 3 的相对成本。计划 1 仅显示出微小的改进，因为它使用的 I/O 较少。现在，计划 3 已被分配最低成本。

![alt=以下是对 mm-3242_tgsql_pb_002b.eps 的说明](.img/tgsql_mm-3242_tgsql_pb_002b.png)  
[插图 mm-3242\_tgsql\_pb\_002b.eps 的说明](img_text/mm-3242_tgsql_pb_002b.zh.md)

在具有快速 I/O 基础架构的系统上，系统统计信息会增加查询选择表扫描而不是索引访问方法的可能性。

### 收集系统统计信息的准则

除非有充分的理由手动收集，否则 Oracle 建议对系统统计信息使用默认值。

系统统计信息对性能非常重要，因为它们会影响数据库中执行的每一条 SQL 语句。更改系统统计信息可能会改变 SQL 执行计划（execution plan），而且可能是以意外或不希望的方式改变。因此，Oracle 建议在更改系统统计信息之前仔细考虑这些选项。

何时考虑手动收集系统统计信息

如果您使用 Oracle Exadata，并且数据库正在运行纯粹的数据仓库负载，则在某些情况下，使用 `EXADATA` 选项收集系统统计信息有助于提高性能，因为表扫描更受青睐。但是，即使在 Exadata 上，默认值对于大多数工作负载也是最佳选择。

如果您未使用 Oracle Exadata，并且选择手动收集系统统计信息，则 Oracle 建议如下：

-   当环境中发生物理变化时收集系统统计信息，例如服务器获得更快的 CPU、更多内存或不同的磁盘存储。Oracle 建议您在未供任何其他表空间使用的存储上创建新表空间后，收集非工作负载统计信息。
    
-   在系统具有最常见的工作负载时捕获统计信息。收集工作负载统计信息（workload statistics）不会产生额外开销。
    

何时考虑使用默认统计信息

Oracle 建议在大多数情况下对系统统计信息使用默认值。要将系统统计信息重置为其默认值，请执行 `DBMS_STATS.DELETE_SYSTEM_STATS`，然后关闭并重新打开数据库。为确保使用适当的默认值，也建议在新创建的数据库上执行此步骤。

### 使用 DBMS_STATS 收集系统统计信息

要手动收集系统统计信息，请使用 `DBMS_STATS.GATHER_SYSTEM_STATS` 过程。

#### 关于 GATHER_SYSTEM_STATS 过程

`DBMS_STATS.GATHER_SYSTEM_STATS` 过程分析指定时间段内的活动（**工作负载统计信息**）或模拟工作负载（**非工作负载统计信息**）。

`DBMS_STATS.GATHER_SYSTEM_STATS` 的输入参数如下：

-   `NOWORKLOAD`
    
    优化器仅根据系统特征收集统计信息，而不考虑工作负载。
    
-   `INTERVAL`
    
    经过指定的分钟数后，优化器会在数据字典（data dictionary）或备用表（由 `stattab` 指定）中更新系统统计信息。统计信息基于指定时间段内的系统活动。
    
-   `START` 和 `STOP`
    
    `START` 启动统计信息收集。`STOP` 计算自 `START` 以来经过的时间段的统计信息，并刷新数据字典或备用表（由 `stattab` 指定）。优化器会忽略 `INTERVAL`。
    
-   `EXADATA`
    
    系统统计信息会考虑使用 Exadata 所提供的独特功能，例如大的 I/O 大小和高的 I/O 吞吐量。优化器会设置多块读取计数、I/O 吞吐量统计信息以及 CPU 速度。
    

下表列出了由 `DBMS_STATS` 收集的优化器系统统计信息，以及收集或手动设置特定系统统计信息的选项。

表 13-4 DBMS_STATS 包中的优化器系统统计信息

| 参数名 | 说明 | 初始化 | 收集或设置统计信息的选项 | 单位 |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- | --------------------------------------------------------------------------------------------- | ---------- |
| `cpuspeedNW` | 表示非工作负载 CPU 速度。CPU 速度是每秒的 CPU 周期平均数。 | 系统启动时 | 设置 `gathering_mode` = `NOWORKLOAD`，或手动设置统计信息。 | 百万/秒 |
| `ioseektim` | 表示将磁盘磁头定位到读取数据所需的时间。I/O 寻道时间等于寻道时间 + 延迟时间 + 操作系统开销时间。 | 系统启动时 10（默认值） | 设置 `gathering_mode` = `NOWORKLOAD`，或手动设置统计信息。 | 毫秒 |
| `iotfrspeed` | 表示 Oracle 数据库在单次读取请求中读取数据的速率。 | 系统启动时 4096（默认值） | 设置 `gathering_mode` = `NOWORKLOAD`，或手动设置统计信息。 | 字节/毫秒 |
| `cpuspeed` | 表示工作负载 CPU 速度。CPU 速度是每秒的 CPU 周期平均数。 | 无 | 设置 `gathering_mode` = `NOWORKLOAD`、`INTERVAL` 或 `START|STOP`，或手动设置统计信息。 | 百万/秒 |
| `maxthr` | 最大 I/O 吞吐量是指 I/O 子系统能够提供的最大吞吐量。 | 无 | 设置 `gathering_mode` = `NOWORKLOAD`、`INTERVAL` 或 `START|STOP`，或手动设置统计信息。 | 字节/秒 |
| `slavethr` | 从属进程 I/O 吞吐量是平均并行执行服务器 I/O 吞吐量。 | 无 | 设置 `gathering_mode` = `INTERVAL` 或 `START|STOP`，或手动设置统计信息。 | 字节/秒 |
| `sreadtim` | 单块读取时间是随机读取单个块的平均时间。 | 无 | 设置 `gathering_mode` = `INTERVAL` 或 `START|STOP`，或手动设置统计信息。 | 毫秒 |
| `mreadtim` | 多块读取是顺序读取多块的平均时间。 | 无 | 设置 `gathering_mode` = `INTERVAL` 或 `START|STOP`，或手动设置统计信息。 | 毫秒 |
| `mbrc` | 多块计数是顺序的平均多块读取计数。 | 无 | 设置 `gathering_mode` = `INTERVAL` 或 `START|STOP`，或手动设置统计信息。 | 块 |

> 另请参阅：
> 
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS059)，了解 `DBMS_STATS` 包中用于收集和删除系统统计信息的过程的详细信息

#### 收集工作负载统计信息

Oracle 建议您在数据库具有最典型的工作负载时，使用 `DBMS_STATS.GATHER_SYSTEM_STATS` 捕获统计信息。

例如，数据库应用程序可以在白天处理 OLTP 事务，并在夜间生成 OLAP 报表。

##### 关于工作负载统计信息

工作负载统计信息分析指定时间段内的活动。

工作负载统计信息包括[表 13-4](gathering-optimizer-statistics.zh.md) 中列出的以下统计信息：

-   单块（`sreadtim`）和多块（`mreadtim`）读取时间
    
-   多块读取计数（`mbrc`）
    
-   CPU 速度（`cpuspeed`）
    
-   最大系统吞吐量（`maxthr`）
    
-   平均并行执行吞吐量（`slavethr`）
    

数据库通过比较工作负载从开始到结束两个时间点之间的物理顺序读取和随机读取次数来计算 `sreadtim`、`mreadtim` 和 `mbrc`。数据库通过缓冲区缓存（buffer cache）完成同步读取请求时发生变化的计数器来实现这些值。

由于计数器位于缓冲区缓存中，因此它们不仅包括 I/O 延迟，还包括与闩锁（latch）竞争和任务切换相关的等待。因此，工作负载统计信息取决于工作负载窗口期间的系统活动。如果系统受 I/O 限制（包括闩锁竞争和 I/O 吞吐量），则在使用这些统计信息后，统计信息会促使选择 I/O 密集度较低的计划。

如[图 13-4](gathering-optimizer-statistics.zh.md) 所示，如果您收集工作负载统计信息，则优化器会使用为工作负载统计信息收集的 `mbrc` 值来估算全表扫描的成本。

图 13-4 工作负载统计信息计数器

![alt=以下是对图 13-4 的说明](.img/tgsql_tgsql_vm_019.png)  
[“图 13-4 工作负载统计信息计数器”的说明](img_text/tgsql_vm_019.zh.md)

收集工作负载统计信息时，如果串行工作负载期间没有发生表扫描（这在 OLTP 系统中很典型），则数据库可能不会收集 `mbrc` 和 `mreadtim` 值。但是，在决策支持系统（DSS）上会频繁发生全表扫描。这些扫描可能会并行运行并绕过缓冲区缓存。在这种情况下，数据库仍会收集 `sreadtim`，因为索引查找使用缓冲区缓存。

如果数据库无法收集或验证所收集的 `mbrc` 或 `mreadtim` 值，但已收集 `sreadtim` 和 `cpuspeed`，则数据库仅使用 `sreadtim` 和 `cpuspeed` 进行成本计算。在这种情况下，优化器使用初始化参数 `DB_FILE_MULTIBLOCK_READ_COUNT` 的值来计算全表扫描的成本。但是，如果 `DB_FILE_MULTIBLOCK_READ_COUNT` 为 `0` 或未设置，则优化器使用 `8` 这个值来计算成本。

使用 `DBMS_STATS.GATHER_SYSTEM_STATS` 过程收集工作负载统计信息。`GATHER_SYSTEM_STATS` 过程使用经过时间段的统计信息刷新数据字典或中转表。要设置收集的持续时间，请使用以下任一方法：

-   在工作负载窗口开始时指定 `START`，然后在工作负载窗口结束时指定 `STOP`。
    
-   指定 `INTERVAL` 以及在统计信息收集自动停止之前的分钟数。如果需要，您可以使用 `GATHER_SYSTEM_STATS (gathering_mode=>'STOP')` 提前结束收集。
    

> 另请参阅：
> 
> [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10037)，了解 `DB_FILE_MULTIBLOCK_READ_COUNT` 初始化参数

##### 启动和停止系统统计信息收集

本教程说明如何使用 `GATHER_SYSTEM_STATS` 的 `START` 和 `STOP` 参数设置工作负载时间段。

假设

本教程假设以下条件：

-   上午 10 点至 11 点之间的时段可代表日常工作负载。
    
-   您打算直接在数据字典中收集系统统计信息。
    

要使用 START 和 STOP 收集工作负载统计信息：

1.  启动 SQL\*Plus，并以管理员权限连接到数据库。
    
2.  开始收集统计信息。
    
    例如，在上午 10 点，执行以下过程开始收集：
    
    ```
    EXECUTE DBMS_STATS.GATHER_SYSTEM_STATS( gathering_mode => 'START' );
    ```
    
3.  生成工作负载。
    
4.  结束统计信息收集。
    
    例如，在上午 11 点，执行以下过程结束收集：
    
    ```
    EXECUTE DBMS_STATS.GATHER_SYSTEM_STATS( gathering_mode => 'STOP' );
    ```
    
    现在，优化器可以使用工作负载统计信息生成在正常日常工作负载期间有效的执行计划。
    
5.  可选：查询系统统计信息。
    
    例如，运行以下查询：
    
    ```
    COL PNAME FORMAT a15
    SELECT PNAME, PVAL1 
    FROM   SYS.AUX_STATS$ 
    WHERE  SNAME = 'SYSSTATS_MAIN';
