您可以使用自动数据优化（Automatic Data Optimization，ADO）和自动内存驻留（Automatic In-Memory）来动态管理内存列存储（IM 列存储）中的对象。

ADO 使用热图（Heat Map），后者跟踪块和段的数据访问模式。ADO 和 Heat Map 是信息生命周期管理（Information Lifecycle Management，ILM）的一部分，ILM 是一组用于管理数据从创建到归档或删除的流程和策略。本章假定您熟悉 ILM、ADO 和 Heat Map。

本章包含以下主题：

> 另请参阅：
>
> [Oracle Database VLDB and Partitioning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-59C132D6-D36B-4B5E-B0CA-948C1B0E6836)（了解 ILM、ADO 和 Heat Map 的背景知识）

# 6.1 为 IM 列存储启用 ADO

**自动数据优化（Automatic Data Optimization，ADO）** 创建策略，并根据这些策略自动执行操作，以实现您的 ILM 策略。

本节包含以下主题：

## 6.1.1 关于 ADO 策略和 IM 列存储

ADO 通过 **ADO 策略**管理 IM 列存储。您只能在段级别使用 `INMEMORY` 子句创建 ADO 策略。

数据库将 ADO 策略视为对象的属性。ADO 策略位于数据库级别，而非实例级别。Oracle Database 支持以下适用于 Database In-Memory 的 ADO 策略类型：

-   `INMEMORY` 策略

    此策略使用 `INMEMORY` 属性标记对象，使其能够在 IM 列存储中进行填充。当在表级别设置时，`INMEMORY` 属性仅应用于内部分区；因此，混合分区表的外部分区不受该策略管理。

-   重新压缩（recompression）策略

    此策略更改 `INMEMORY` 对象的压缩级别。

-   `NO INMEMORY` 策略

    此策略将对象从 IM 列存储中移除，并删除其 `INMEMORY` 属性。

Oracle Database 支持以下条件来确定策略何时适用：

-   自对象被修改以来经过的指定天数

    从 `DBA_HEAT_MAP_SEGMENT` 视图中的 `SEGMENT_WRITE_TIME` 列获取此值。

-   自对象被访问以来经过的指定天数

    此值为 `DBA_HEAT_MAP_SEGMENT` 视图中 `SEGMENT_WRITE_TIME`、`FULL_SCAN` 和 `LOOKUP_SCAN` 列中的较大值。

-   自对象被创建以来经过的指定天数

    从 `DBA_OBJECTS` 中的 `CREATED` 列获取此值。

-   用户定义的函数返回布尔值

> 另请参阅：
>
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-F580902E-B58B-4F37-9FA3-531BAC8A2B18)（了解 `DBA_HEAT_MAP_SEGMENT` 视图）
>
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF01001)（了解 `INMEMORY` 子句）

## 6.1.2 ADO 和 IM 列存储的用途

ADO 将 IM 列存储作为新的数据层（data tier）进行管理。

您可以创建策略，以便在对象访问频率降低时将其从 IM 列存储中逐出（evict），并在对象访问频率升高且可以提高查询性能时对其进行填充。ADO 使用热图统计信息管理 IM 列存储。

INMEMORY 策略的用途

在许多数据库中，段在创建后会经历大量修改。为了最大限度地提高性能，当写入活动减弱时，ADO 可以在 IM 列存储中填充这些段。例如，如果您每天向表添加一个分区，则可以创建一个在创建一天后填充 `sales_2016_d100` 分区的策略：

```
ALTER TABLE sales MODIFY PARTITION sales_2016_d100 
  ILM ADD POLICY SET INMEMORY MEMCOMPRESS FOR QUERY 
    PRIORITY HIGH
  AFTER 1 DAYS OF CREATION
```

同样，您可能知道表的写入活动在创建两个月后减弱，并且希望在满足此时间条件时填充该对象：

```
ALTER TABLE 2016_ski_sales
  ILM ADD POLICY SET INMEMORY MEMCOMPRESS FOR QUERY 
    PRIORITY CRITICAL
  AFTER 60 DAYS OF CREATION
```

上述策略使 `2016_ski_sales` 表的所有现有分区和新分区都继承该策略。当段符合策略条件时，数据库使用指定的 `INMEMORY` 子句独立标记每个分区。如果段已有 `INMEMORY` 策略，则数据库忽略新策略。

重新压缩策略的用途

您可能希望根据访问模式压缩 IM 列存储中的数据。例如，您可能希望在段的 DML 活动停止 2 天后，将段从 DML 压缩更改为查询压缩：

```
ALTER TABLE lineorders 
  ILM ADD POLICY MODIFY INMEMORY MEMCOMPRESS FOR QUERY HIGH 
  AFTER 2 DAYS OF NO MODIFICATION
```

如果对象未在 IM 列存储中填充，则此策略仅更改压缩属性。如果对象已在 IM 列存储中填充，则 ADO 使用新的压缩级别重新填充（repopulate）该对象。如果段尚未具有 `INMEMORY` 属性，则数据库忽略该策略。

NO INMEMORY 策略的用途

为了优化 IM 列存储中的空间，您可能希望使用 `NO INMEMORY` 策略逐出不活动段。此策略还可用于防止不频繁的查询填充不活动段。例如，如果针对特定销售分区的报表在一年中频繁运行，但通常不是每周运行，那么您可能希望在无访问一周后逐出此分区：

```
ALTER TABLE sales MODIFY PARTITION sales_2015_q1
  ILM ADD POLICY NO INMEMORY AFTER 7 DAYS OF NO ACCESS;
```

如果 1998 年的销售表很少被查询，那么您可能希望在无访问 1 天后将其逐出：

```
ALTER TABLE sales_1998
  ILM ADD POLICY NO INMEMORY AFTER 1 DAYS OF NO ACCESS;
```

对已逐出段的查询绝不会被阻塞。数据库始终可以通过传统的缓冲区缓存（buffer cache）机制访问数据。

> 另请参阅：
>
> -   "[数据库缓冲区缓存中的行数据](in-memory-column-store-architecture.zh.md)"
>
> -   [Oracle Database VLDB and Partitioning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-AC2B567F-14EF-4E7A-9992-076A2A820305)

## 6.1.3 ADO 与列式数据的协作方式

从 ADO 的角度来看，IM 列存储是另一个存储层。

### 6.1.3.1 热图（Heat Map）的工作原理

启用后，热图自动发现数据访问模式。ADO 使用热图数据在数据库级别实施用户定义的策略。

热图在行级别和段级别自动跟踪使用信息。在行级别，热图跟踪数据修改时间，然后将这些时间聚合到块级别。在段级别，热图跟踪修改、全表扫描和索引查找的时间。

当启用 IM 列存储时，热图跟踪列式数据的访问模式。例如，`sales` 表可能是“热”的，而 `locations` 表可能是“冷”的。ADO 算法对列式数据的工作方式与对基于行的数据相同。

数据库定期将热图数据写入数据字典（data dictionary）。数据库在数据字典视图中公开热图数据。例如，要获取 In-Memory 对象的读写时间，请查询 `ALL_HEAT_MAP_SEGMENT` 视图。

> 另请参阅：
>
> -   [Oracle Database VLDB and Partitioning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-FB83C140-B7E7-4EF8-959A-A990ECE20369)（了解有关热图的更多信息）
>
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-4DB68EA8-3F71-4A62-AA97-96F89522CC26)（了解 `ALL_HEAT_MAP_SEGMENT` 视图）

### 6.1.3.2 策略评估的工作方式

IM 列存储策略的评估使用与其他 ADO 策略评估相同的基础架构。数据库在维护窗口（maintenance window）期间自动评估和执行策略。

数据库使用存储在数据字典中的热图统计信息来评估策略。设置 `INMEMORY` 属性主要是一项元数据操作，因此对性能的影响很小。

ADO 使用作业调度程序（Job Scheduler）执行填充。内存协调器进程（In-Memory Coordinator Process，IMCO）执行填充。

**相关主题**

-   [内存协调器进程（In-Memory Coordinator Process，IMCO）](in-memory-column-store-architecture.zh.md)

## 6.1.4 ADO 和 IM 列存储的控制方式

使用 `HEAT_MAP` 初始化参数启用热图。通过 SQL 和 PL/SQL 界面控制 ADO。

DDL 语句中的 ILM 子句

创建 In-Memory 策略不需要新的 SQL 语句，但 ILM 子句具有新的选项。下表描述了适用于 ADO 和 IM 列存储的 SQL 选项。

> 注意：
>
> `INMEMORY` 属性仅适用于混合分区表的内部分区。

表 6-1 用于 ADO 和 IM 列存储的 ILM 子句

| 子句               | 说明                           | 示例                                                                                                                                                          |
| ------------------ | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SET INMEMORY`     | 为对象设置 `INMEMORY` 属性     | ``` ALTER TABLE sh.sales ILM ADD POLICY SET INMEMORY MEMCOMPRESS FOR QUERY LOW PRIORITY HIGH SEGMENT AFTER 30 DAYS OF CREATION; ```                           |
| `MODIFY INMEMORY`  | 修改对象的压缩级别             | ``` ALTER TABLE sh.customers ILM ADD POLICY MODIFY INMEMORY MEMCOMPRESS FOR QUERY HIGH PRIORITY CRITICAL SEGMENT AFTER 30 DAYS OF CREATION; ```               |
| `NO INMEMORY`      | 为对象设置 `NO INMEMORY` 属性  | ``` ALTER TABLE sh.products ILM ADD POLICY NO INMEMORY SEGMENT AFTER 30 DAYS OF CREATION; ```                                                                  |

> 另请参阅：
>
> [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF-GUID-F9CE0CC3-13AE-4744-A43C-EAC7A71AAAB6__ILM_INMEMORY_POLICY-43AD0556)（了解有关 `CREATE TABLE` 的 ilm\_policy\_clause 的更多信息）

初始化参数

下表描述了与 ADO 和 IM 列存储相关的初始化参数。

表 6-2 用于 ADO 和 IM 列存储的初始化参数

| 初始化参数        | 说明                                                                                                                                                         |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `COMPATIBLE`      | 指定数据库必须保持兼容的版本。要使 ADO 管理 IM 列存储，请将此参数设置为 `12.2.0` 或更高版本。                                                                |
| `HEAT_MAP`        | 同时启用热图和 ADO 功能。要使 ADO 管理 IM 列存储，请将此参数设置为 `ON`。                                                                                    |
| `INMEMORY_SIZE`   | 启用 IM 列存储。此参数必须设置为非零值。                                                                                                                     |

PL/SQL 包

下表描述了与 ADO 和 IM 列存储相关的 PL/SQL 包。

表 6-3 用于 ADO 和 IM 列存储的 PL/SQL 包

| 包                 | 说明                                                                                   |
| ------------------ | -------------------------------------------------------------------------------------- |
| `DBMS_HEAT_MAP`    | 在表空间、段、对象、区（extent）和块级别显示详细的热图数据。                           |
| `DBMS_ILM`         | 使用 ADO 策略实施 ILM 策略。                                                           |
| `DBMS_ILM_ADMIN`   | 自定义 ADO 策略执行。                                                                  |

> 另请参阅：
>
> 请参阅 Oracle Database PL/SQL Packages and Types Reference，了解有关 [`DBMS_HEAT_MAP`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ARPLS-GUID-1EC43785-1279-4EAF-8370-9FA1027886D8)、[`DBMS_ILM`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ARPLS-GUID-C4E7D45F-82DA-45AF-A652-FC9481A2C20F) 和 [`DBMS_ILM_ADMIN`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ARPLS-GUID-D1E74EDA-DCEA-4A38-8167-E9B210610064) 包的更多信息

V$ 和数据字典视图

下表描述了与 ADO 和 IM 列存储相关的视图。

表 6-4 用于 ADO 和 IM 列存储的视图

| 视图                                 | 说明                                                                                                                                                                                                                                          |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DBA_HEAT_MAP_SEG_HISTOGRAM`         | 显示用户可见的所有段的段访问信息。                                                                                                                                                                                                            |
| `DBA_HEAT_MAP_SEGMENT`               | 显示用户可见的所有段的最新段访问时间。                                                                                                                                                                                                        |
| `DBA_HEATMAP_TOP_OBJECTS`            | 默认显示前 10000 个对象的热图信息。                                                                                                                                                                                                           |
| `DBA_HEATMAP_TOP_TABLESPACES`        | 显示前 10000 个表空间的热图信息。                                                                                                                                                                                                             |
| `DBA_ILMDATAMOVEMENTPOLICIES`        | 显示数据库中 ADO 策略与数据移动相关的属性的特定信息。`action_type` 列描述与 IM 列存储相关的策略。可能的值包括 `COMPRESSION`、`STORAGE`、`EVICT` 和 `ANNOTATE`。                                                                                 |
| `V$HEAT_MAP_SEGMENT`                 | 显示实时的段访问信息。                                                                                                                                                                                                                        |

> 另请参阅：
>
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN002)（了解有关视图的更多信息）

## 6.1.5 为 IM 列存储创建 ADO 策略

您可以使用 ADO 策略根据热图统计信息设置、修改或删除对象的 `INMEMORY` 子句。

要创建 ADO IM 列存储策略，请在 `ALTER TABLE` 语句中指定 `ILM ADD POLICY` 子句，后跟以下子句之一：

-   `SET INMEMORY ... SEGMENT`

    当您只想在 DML 活动减弱时使用 `INMEMORY` 属性标记段时，此选项非常有用。

-   `MODIFY INMEMORY ... MEMCOMPRESS ... SEGMENT`

    当数据被频繁修改时，以未压缩方式或 `MEMCOMPRESS FOR DML` 级别存储数据是合适的。其他压缩级别更适合查询。如果段上的活动从以写为主转变为以读为主，则可以使用 `MODIFY` 子句应用不同的压缩方法。

-   `NO INMEMORY ... SEGMENT`

    当段的访问随时间减少（段变为“冷”段）时，此选项非常有用，并且可以防止因随机访问而填充此段。

先决条件

在使用 ADO IM 列存储策略之前，必须满足以下先决条件：

-   通过将 `INMEMORY_SIZE` 初始化参数设置为非零值并重新启动数据库来为数据库启用 IM 列存储。

-   `HEAT_MAP` 初始化参数必须设置为 `ON`。

    热图提供段级别的数据访问跟踪以及段和行级别的数据修改跟踪。

-   `COMPATIBLE` 初始化参数必须设置为 `12.2.0` 或更高版本。

要创建 ADO 策略：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。

2.  使用带有 `ILM ADD POLICY ... INMEMORY` 子句的 `ALTER TABLE` 语句。

示例 6-1 创建逐出策略

在此示例中，您创建一个策略，指定如果 `oe.order_items` 表在三天内未被访问，则将其从 IM 列存储中逐出。ADO IM 列存储策略必须是段级别策略。

```
ALTER TABLE oe.order_items ILM ADD POLICY
   NO INMEMORY SEGMENT
   AFTER 3 DAYS OF NO ACCESS;
```

示例 6-2 使用 DBMS_ILM 执行 ILM 策略

您也可以手动评估和执行策略。因此，您可以编程方式决定何时压缩对象或进行分层。以下示例为 `sh.sales` 手动执行 ADO 任务：

```
DECLARE
  v_executonid NUMBER;
BEGIN
  DBMS_ILM.EXECUTE_ILM ( owner           => 'SH', 
                         object_name     => 'SALES',
                         execution_mode  => DBMS_ILM.ILM_EXECUTION_OFFLINE,
                         task_id         => v_executionid);
END;
/
```

> 另请参阅：
>
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF-GUID-F9CE0CC3-13AE-4744-A43C-EAC7A71AAAB6)（了解 `CREATE TABLE` 的语法和语义）
>
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ARPLS-GUID-C4E7D45F-82DA-45AF-A652-FC9481A2C20F)（了解有关 `DBMS_ILM` 包的更多信息）

# 6.2 配置自动内存驻留（Automatic In-Memory）

自动内存驻留使用访问跟踪和列统计信息来管理 IM 列存储中的对象。

如果 IM 列存储已满，并且其他访问更频繁的段将从 IM 列存储中的填充中受益，则 IM 列存储会逐出不活动段。但是，如果 IM 列存储配置为容纳所有 `INMEMORY` 段，则自动内存驻留不采取任何操作。

> 注意：
>
> 如果 `INMEMORY_FORCE` 初始化参数设置为 `BASE_LEVEL`，则即使设置了 `INMEMORY_AUTOMATIC_LEVEL`，自动内存驻留也会被禁用。即使表的压缩级别为 `AUTO`，自动内存驻留后台操作也不会运行。

本章包含以下主题：

## 6.2.1 自动内存驻留的用途

为了确保工作数据集始终处于填充状态，自动内存驻留会自动逐出冷（不常访问的）段。

只有在段被删除或移动、`INMEMORY` 选项被移除或 IM ADO 策略对其执行操作时，IM 列存储才会移除已填充的段。当 `INMEMORY` 数据集的大小超过 IM 列存储的可用内存且某些已填充段变为不活动时，就会出现内存压力。为了获得最佳性能，IM 列存储应包含查询最频繁的段，即所谓的[工作数据集](glossary.zh.md)。

通常，对于许多应用程序来说，工作数据集会随时间变化。因此，优化需要 DBA 定期监控并手动干预，以逐出 IM 存储元素或创建 ADO IM 策略。这两项任务都需要充分了解工作负载。

通过自动逐出冷段，自动内存驻留提供以下好处：

-   性能提高

    通过逐出冷段来缓解内存压力，自动内存驻留提高了工作负载的性能，因为工作数据集驻留在 IM 列存储中。

-   易于管理

    通过逐出冷段来缓解内存压力的 IM 列存储管理涉及大量的用户干预。自动内存驻留以最少的用户干预解决这些问题。

## 6.2.2 自动内存驻留的工作方式

数据逐出的单位是一个 `INMEMORY` 段。

仅当 `INMEMORY` 段的优先级为 `NONE` 时，它才有资格被逐出。基本过程如下：

1.  填充作业失败，这意味着 IM 列存储空间已耗尽。

2.  数据库使用符合条件的已填充段的内部统计信息来确定要逐出的对象集。这些统计信息与热图使用的统计信息类似，但不需要启用热图。

3.  对于集合中的每个段，数据库检查该段是否启用了 ADO 策略：

    -   如果启用的策略要求该段保持填充状态，则 ADO 策略将覆盖自动内存驻留。数据库不执行任何操作。

    -   如果没有策略阻止逐出，则自动内存驻留提交逐出这些段的任务。

4.  Wnnn 进程逐出通过上述检查的所有段，从而释放 IM 列存储中的空间。

    对于已逐出的段，将保留 `INMEMORY` 属性。

例如，夜间批处理作业加载一个 `sales` 分区（优先级为 `NONE`），然后查询该分区以触发填充。由于 IM 列存储几乎达到最大容量，因此只填充了该分区一半的行。未能完全填充新分区会触发自动内存驻留，自动内存驻留会逐出一个冷段。随后针对新分区执行的按需填充作业将完全填充新的 `sales` 分区。

> 另请参阅：
>
> "[空间管理工作进程（Wnnn）](in-memory-column-store-architecture.zh.md)"

## 6.2.3 自动内存驻留的用户界面

使用初始化参数 `INMEMORY_AUTOMATIC_LEVEL` 启用和禁用自动内存驻留。

初始化参数

系统级初始化参数 `INMEMORY_AUTOMATIC_LEVEL` 具有以下可能的值：

-   `OFF`（默认值）

    此选项禁用自动内存驻留，使 IM 列存储恢复为其 Oracle Database 12c Release 2（12.2.0.1）行为。

-   `LOW`

    当处于内存压力下时，数据库会从 IM 列存储中逐出冷段。

-   `MEDIUM`

    此级别包含一项额外的优化，可确保因内存压力而未被填充的任何热段优先被填充。

> 注意：
>
> 自动内存驻留不需要启用 `HEAT_MAP` 初始化参数。

Oracle 建议您为工作数据集配置足够的内存，使其能够容纳在 IM 列存储中。作为确定附加自动内存驻留共享池（shared pool）需求的粗略经验法则，将 5 KB 乘以 `INMEMORY` 段的数量（以 SGA 内存计）。例如，如果 10,000 个段具有 `INMEMORY` 属性，则为自动内存驻留预留 50 MB 的共享池。

> 另请参阅：
>
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN-GUID-707EC2D3-4824-494A-96B3-FBE9F6FD4B89)（了解有关 `INMEMORY_AUTOMATIC_LEVEL` 的更多信息）

DBMS_INMEMORY_ADMIN

使用 `DBMS_INMEMORY_ADMIN` 包控制自动内存驻留考虑统计信息的时间窗口。例如，您可以指定自动内存驻留仅考虑过去一个月或过去一周。

使用 `DBMS_INMEMORY_ADMIN.AIM_SET_PARAMETER` 过程设置 `AIM_STATWINDOW_DAYS` 常量。例如，要将滑动统计窗口设置为 7 天，请执行以下程序：

```
EXEC DBMS_INMEMORY_ADMIN.AIM_SET_PARAMETER ( DBMS_INMEMORY_ADMIN.AIM_STATWINDOW_DAYS, 7 );
```

`AIM_STATWINDOW_DAYS` 的默认值为 `31` 天。

相应的 `DBMS_INMEMORY_ADMIN.AIM_GET_PARAMETER` 过程获取 `AIM_STATWINDOW_DAYS` 的当前设置。

> 另请参阅：
>
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ARPLS-GUID-74D95DFA-BB53-4B51-BECD-0D5310C95671)（了解有关 `DBMS_INMEMORY_ADMIN.AIM_SET_PARAMETER` 和 `DBMS_INMEMORY_ADMIN.AIM_GET_PARAMETER` 的更多信息）

V$ 视图

`V$IM_ADOTASKS` 和 `DBA_INMEMORY_AIMTASKS` 视图使您能够跟踪自动内存驻留任务所做的决策。`V$IM_ADOTASKDETAILS` 和 `DBA_INMEMORY_AIMTASKDETAILS` 视图描述与任务相关的详细信息。

> 另请参阅：
>
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-B200B2D6-08D4-49B0-9FD9-8AF6AED37202)（了解有关 `V$IM_ADOTASKS` 的更多信息）

## 6.2.4 控制自动内存（Automatic In-Memory）

使用 `INMEMORY_AUTOMATIC_LEVEL` 初始化参数控制自动内存（Automatic In-Memory）。

默认情况下，自动内存设置为 `OFF`。将 `INMEMORY_AUTOMATIC_LEVEL` 设置为 `MEDIUM` 或 `LOW` 即可启用自动内存。

先决条件

要使用 `ALTER SYSTEM` 设置此参数，您必须具有 `ALTER SYSTEM` 权限。

要更改 `INMEMORY_AUTOMATIC_LEVEL` 设置：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  使用 `ALTER SYSTEM` 语句指定 `INMEMORY_AUTOMATIC_LEVEL`。
    
    以下示例禁用自动内存：
    
    ```
    ALTER SYSTEM SET INMEMORY_AUTOMATIC_LEVEL = 'OFF' SCOPE=BOTH;
    ```
    

> 另请参阅：
> 
> [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN-GUID-707EC2D3-4824-494A-96B3-FBE9F6FD4B89) 了解有关 `INMEMORY_AUTOMATIC_LEVEL` 的更多信息

## 6.2.5 设置自动内存的时间间隔

使用 `DBMS_INMEMORY_ADMIN` 包设置自动内存所检查的使用情况统计信息的时间间隔。

默认情况下，自动内存会检查过去 31 天的使用情况统计信息。您可以通过向 `DBMS_INMEMORY_ADMIN.AIM_SET_PARAMETER` 提供 `AIM_STATWINDOW_DAYS` 参数来更改当前设置。

先决条件

您必须具有管理员权限才能执行 `DBMS_INMEMORY_ADMIN.AIM_SET_PARAMETER` 和 `DBMS_INMEMORY_ADMIN.AIM_GET_PARAMETER` 过程。

假设

您希望将时间间隔设置为 7 天。

要更改自动内存的时间间隔设置：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有管理员权限的用户身份登录数据库。
    
2.  （可选）检查 `aim_statwindow_days` 参数的当前设置。
    
    以下示例调用 `DBMS_INMEMORY_ADMIN.AIM_GET_PARAMETER` 过程：
    
    ```
    VARIABLE b_interval NUMBER
    
    BEGIN
      DBMS_INMEMORY_ADMIN.AIM_GET_PARAMETER(
        DBMS_INMEMORY_ADMIN.AIM_STATWINDOW_DAYS, :b_interval);
    END;
    /
    
    PRINT b_interval
    
    B_INTERVAL
    -----------------------------
    31
    ```
    
3.  使用 `DBMS_INMEMORY_ADMIN.AIM_SET_PARAMETER` 过程更改 `aim_statwindow_days` 设置。
    
    以下代码将设置更改为 7 天：
    
    ```
    BEGIN
      DBMS_INMEMORY_ADMIN.AIM_SET_PARAMETER( 
        DBMS_INMEMORY_ADMIN.AIM_STATWINDOW_DAYS, 7);
    END;
    /
    ```
    

> 另请参阅：
> 
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ARPLS-GUID-74D95DFA-BB53-4B51-BECD-0D5310C95671) 了解有关 `DBMS_INMEMORY_ADMIN.AIM_SET_PARAMETER` 和 `DBMS_INMEMORY_ADMIN.AIM_GET_PARAMETER` 过程的更多信息
