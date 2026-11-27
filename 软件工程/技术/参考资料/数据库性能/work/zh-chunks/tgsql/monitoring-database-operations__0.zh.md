# 21 监视数据库操作

本章介绍如何监视 SQL 和 PL/SQL。

## 关于监视数据库操作

当 `STATISTICS_LEVEL` 初始化参数设置为 `TYPICAL`（默认值）或 `ALL` 时，SQL 监视（SQL monitoring）功能默认处于启用状态。

> 另请参阅：
> 
> [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT89228)，以了解数据库操作的概念性概述

### 关于数据库操作

数据库操作（database operation）是一组数据库任务。典型的任务可能是批处理作业或提取、转换和加载（Extraction, Transformation, and Loading，ETL）处理作业。

数据库操作分为简单操作和复合操作两类。

简单数据库操作

**简单数据库操作（simple database operation）** 是单个 SQL 语句或 PL/SQL 子程序。当 SQL 监视器（SQL Monitor）功能启用时，只要满足以下任一条件，数据库便会自动监视简单数据库操作：

-   SQL 语句或 PL/SQL 子程序在单次执行中消耗了至少 5 秒的 CPU 或 I/O 时间。
    
-   SQL 语句以并行方式执行。
    
-   SQL 语句指定了 `/*+ MONITOR */` 提示（hint）。
    
-   事件 `sql_monitor` 指定了要监视的语句的 SQL ID 列表。例如，以下语句强制对 SQL ID `5hc07qvt8v737` 和 `9ht3ba3arrzt3` 进行实例级监视：
    
    ```
    ALTER SYSTEM SET EVENTS 'sql_monitor [sql: 5hc07qvt8v737|sql: 9ht3ba3arrzt3] force=true'
    ```
    

在 SQL 执行计划（execution plan）的每一步，数据库都会按性能指标跟踪统计信息，例如经过时间（耗时）、CPU 时间、读写次数和 I/O 等待时间。这些指标可在名为“SQL 监视器活动报告（SQL monitor active report）”的图形化和交互式报告中查看。

复合数据库操作

**复合数据库操作（composite database operation）** 由用户定义。它包含在数据库会话内执行的所有 SQL 语句或 PL/SQL 子程序，其起点和终点使用过程 `DBMS_SQL_MONITOR.BEGIN_OPERATION` 和 `DBMS_SQL_MONITOR.END_OPERATION` 定义。复合数据库操作通过其名称和执行 ID 唯一标识，并且可以执行多次。

> 注意：
> 
> 一个数据库会话一次最多只能参与一个数据库操作。

当满足以下任一条件时，Oracle Database 会自动监视复合操作：

-   操作已消耗至少 5 秒的 CPU 或 I/O 时间。
    
-   通过在 `DBMS_SQL_MONITOR.BEGIN_OPERATION` 中将 `FORCED_TRACKING` 设置为 `Y` 来强制对操作进行跟踪。
    

> 注意：
> 
> 有关 SQL 监视器的简要概述，请参阅“[Getting the Most Out of SQL Monitor](https://sqlmaria.com/2017/08/01/getting-the-most-out-of-oracle-sql-monitor/)”

### 监视数据库操作的目的

对于简单操作，实时 SQL 监视（Real-Time SQL Monitoring）有助于确定语句的时间花费在何处。

您还可以查看最近完成的语句的时间和资源使用明细。这样，您可以更好地确定特定操作代价高昂的原因。实时 SQL 监视的用例包括以下情形：

-   经常执行的 SQL 语句比正常情况执行得更慢。您必须找出此问题的根本原因。
    
-   数据库会话的性能变慢。
    
-   并行 SQL 语句耗时很长。您希望确定服务器进程如何分配工作。
    

在 OLTP 和数据仓库环境中，作业通常在逻辑上将相关的 SQL 语句分组。作业可能跨越多个并发会话。数据库操作扩展了实时 SQL 监视，使您可以将一组语句或过程视为一个命名、唯一标识且可重新执行的单元。监视操作的用例包括以下情形：

-   包含许多 SQL 语句的定期批处理作业必须在若干小时内完成，但实际耗时超出了预期。
    
-   数据库升级后，重要批处理作业的执行时间增加了。要解决此问题，您必须收集升级前后批处理作业的足够相关统计数据，比较两组数据，然后确定变化。
    
-   打包 [SQL 调优集（SQL tuning set，STS）](glossary.zh.md) 所用的时间远超预期。要诊断此问题，您需要了解一段时间内正在执行的操作。由于此问题不易重现，您需要在进程运行时对其进行监视。
    

**相关主题**

-   [生成和访问 SQL 监视器报告](monitoring-database-operations.zh.md)
-   [Oracle Database Administrator’s Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN-GUID-2BEF5482-CF97-4A85-BD90-9195E41E74EF)

> 另请参阅：
> 
> 有关演示 SQL 监视器部分用途的视频，请参阅 [Why Use SQL Monitor](https://www.youtube.com/watch?v=pEC5GdtzpRs)

### 数据库监视的工作原理

实时 SQL 监视是一种内置的数据库基础设施，可帮助您识别长时间运行和并行的 SQL 语句的性能问题。

下图概述了实时 SQL 监视的体系结构。

图 21-1 数据库操作监视的体系结构

![alt=下面是图 21-1 的说明](.img/tgsql_tgsql_vm_033.png)  
[“图 21-1 数据库操作监视的体系结构”的说明](img_text/tgsql_vm_033.zh.md)

如上图所示，`DBMS_SQL_MONITOR` 包定义数据库操作。启动监视后，数据库将有关数据库操作的元数据存储在自动工作负载仓库（AWR）中，并将数据存储在 AWR 和活动会话历史（ASH）中。随着每个受监视语句的执行，数据库近乎实时地刷新监视统计信息，通常每秒一次。数据库将操作数据（语句和元数据）存储在 SGA 中。操作完成后，数据库将 SQL 监视器报告写入磁盘，可以使用 `DBA_HIST_REPORTS` 视图查询该报告。

每个受监视的数据库操作在 `V$SQL_MONITOR` 视图中都有一个条目。此条目跟踪为执行收集的关键性能指标，包括经过时间、CPU 时间、读写次数、I/O 等待时间以及其他各种等待时间。`V$SQL_PLAN_MONITOR` 视图包含所监视 SQL 语句的执行计划中每个操作的监视统计信息。您可以使用 `DBMS_SQL_MONITOR.REPORT_SQL_MONITOR`、Oracle Enterprise Manager Cloud Control（Cloud Control）或 EM Express 访问报告。

> 另请参阅：
> 
> -   “[生成和访问 SQL 监视器报告](monitoring-database-operations.zh.md)”
>     
> -   有关 `V$SQL_MONITOR`、`V$SQL_PLAN_MONITOR` 和 `CONTROL_MANAGEMENT_PACK_ACCESS` 的详细信息，请参阅 Oracle Database Reference：[`V$SQL_MONITOR`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-79E97A84-9C27-4A5E-AC0D-C12CB3E748E6)、[`V$SQL_PLAN_MONITOR`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-85354ECB-7E2E-4D4B-AE78-243A4BB6E523) 和 [`CONTROL_MANAGEMENT_PACK_ACCESS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-A5CA11BA-AE1F-4A2E-9C59-A98BA1F4E5C2)
>     
> -   有关 `DBMS_SQL_MONITOR` 包的详细信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-13874A73-369E-42CD-9C43-A12F1B3BDEC6)
>     

### 数据库操作监视的用户界面

实时 SQL 监视是 Oracle Database 调优包（Tuning Pack）的一项功能。当 `CONTROL_MANAGEMENT_PACK_ACCESS` 初始化参数设置为 `DIAGNOSTIC+TUNING`（默认值）时，数据库操作处于启用状态。

#### Cloud Control 中的受监视的 SQL 执行页

Cloud Control 中的“受监视的 SQL 执行”页（也称为 SQL 监视器）显示 SQL 执行的详细信息。SQL 监视器是报告数据库操作的首选界面。

执行计划每一步的统计信息均按关键性能指标跟踪，包括经过时间、CPU 时间、读写次数、I/O 等待时间以及其他各种等待时间。这些指标使 DBA 能够深入分析 SQL 执行，并为受监视的 SQL 语句决定最合适的调优策略。

SQL 监视器活动报告提供基于 Flash 的交互式报告，使您可以将数据保存在 HTML 文件中。您可以保存此文件并离线查看。

##### 访问“受监视的 SQL 执行”页

“受监视的 SQL 执行”显示 SQL ID、数据库时间和 I/O 请求等信息。

要访问“受监视的 SQL 执行”页：

1.  使用适当的凭据登录 Cloud Control。
    
2.  在“目标（Targets）”菜单下，选择“数据库（Databases）”。
    
3.  在数据库目标列表中，选择要管理的 Oracle Database 实例对应的目标。
    
4.  如果提示输入数据库凭据，请输入执行计划执行的任务所必需的最低凭据。
    
5.  在“性能（Performance）”菜单中，选择“SQL 监视（SQL Monitoring）”。
    
    将显示“受监视的 SQL 执行”页。
    
    图 21-2 受监视的 SQL 执行
    
    ![alt=下面是图 21-2 的说明](.img/tgsql_mon_sql_exec.jpg)  
    [“图 21-2 受监视的 SQL 执行”的说明](img_text/mon_sql_exec.zh.md)
    

#### DBMS\_SQL\_MONITOR 包

`DBMS_SQL_MONITOR` 包定义复合数据库操作的开始和结束，并生成数据库操作报告。

表 21-1 DBMS\_SQL\_MONITOR

| Subprogram                    | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BEGIN_OPERATION`             | 此函数在当前会话中启动数据库操作。此函数将会话与数据库操作关联。从 Oracle Database 12c 第 2 版（12.2）开始，您可以使用 `session_id` 和 `session_num` 指定要在其中启动监视的会话。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `END_OPERATION`               | 此函数结束当前会话中的数据库操作。如果指定的数据库操作不存在，则此函数不起作用。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `REPORT_SQL_MONITOR`          | 此函数为 SQL 语句、PL/SQL 块或数据库操作生成包含监视信息的详细报告。对于每个操作，它提供关键信息和相关的全局统计信息。使用此函数可获取数据库操作的详细监视信息。此报告的目标数据库操作可以是：-   由 Oracle Database 监视的最后一个数据库操作（默认，无参数）。 -   在指定会话中执行并由 Oracle Database 监视的最后一个数据库操作。会话由其会话 ID 标识，也可以由其序列号标识（`-1` 表示当前会话）。 -   由其 `sql_id` 标识的特定数据库操作的最后一次执行。 -   由 `sql_id`、`sql_exec_start` 和 `sql_exec_id` 组合标识的数据库操作的特定执行。 -   由 `dbop_name` 标识的特定数据库操作的最后一次执行。 -   由 `dbop_name`、`dbop_exec_id` 组合标识的数据库操作的特定执行。使用 `type` 参数指定输出类型：`TEXT`（默认）、`HTML`、`ACTIVE` 或 `XML`。 |
| `REPORT_SQL_MONITOR_XML`      | 此函数与 `REPORT_SQL_MONITOR` 函数相同，只是返回类型为 `XMLType`。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `REPORT_SQL_MONITOR_LIST`     | 此函数为 Oracle Database 已监视的全部或部分数据库操作生成报告。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `REPORT_SQL_MONITOR_LIST_XML` | 此函数与 `REPORT_SQL_MONITOR_LIST` 函数相同，只是它返回 `XMLType`。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

> 另请参阅：
> 
> 有关 `DBMS_SQL_MONITOR` 包的详细信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS74779)

#### 复合数据库操作的属性

`DBMS_SQL_MONITOR.BEGIN_OPERATION` 函数定义数据库操作。

复合数据库操作由以下信息唯一标识：

-   数据库操作名称
    
    这是用户创建的名称，例如 `daily_sales_report`。即使作业由不同会话并发执行或在不同数据库上执行，其操作名称也相同。数据库操作名称不位于不同的命名空间中。
    
-   数据库操作执行 ID
    
    同一数据库操作的两次或多次执行可以同时运行，名称相同但执行 ID 不同。此数字 ID 唯一标识同一数据库操作的不同执行。
    
    当您开始数据库操作时，数据库会自动创建执行 ID。您也可以指定用户创建的执行 ID。
    

您还可以选择指定在其中启动数据库操作的会话 ID 和会话序列号。因此，一个数据库会话可以启动在另一个数据库会话中定义的数据库操作。

无论语句是否包含在数据库操作中，数据库都使用以下三元组值来标识在 `V$SQL_MONITOR` 视图中监视的每个 SQL 和 PL/SQL 语句：

-   用于标识 SQL 语句的 SQL 标识符（`SQL_ID`）
    
-   开始执行时间戳（`SQL_EXEC_START`）
    
-   内部生成的标识符，用于确保此主键真正唯一（`SQL_EXEC_ID`）
    

您可以使用零个或多个附加属性来描述和标识复合数据库操作的特征。每个属性都有名称和值。例如，对于数据库操作 `daily_sales_report`，您可以定义属性 `db_name` 并为其赋值 `prod`。

**相关主题**

-   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-79E97A84-9C27-4A5E-AC0D-C12CB3E748E6)
-   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-25BE0E79-3A19-4303-9F66-2CFDB87C7F82)

#### MONITOR 和 NO\_MONITOR 提示

您可以使用 MONITOR 和 NO\_MONITOR 提示来控制单个语句的跟踪。

`MONITOR` 提示强制对查询进行实时 SQL 监视，即使语句不是长时间运行的也是如此。仅当参数 `CONTROL_MANAGEMENT_PACK_ACCESS` 设置为 `DIAGNOSTIC+TUNING` 时，此提示才有效。以下查询强制 SQL 监视器启用跟踪：

```
SELECT /*+ MONITOR */  prod_id, AVG(amount_sold), AVG(quantity_sold) 
FROM   sales
GROUP BY prod_id
ORDER BY prod_id;
```

`NO_MONITOR` 提示禁用对查询的实时 SQL 监视，即使查询长时间运行也是如此。以下查询强制 SQL 监视器禁用跟踪：

```
SELECT /*+ NO_MONITOR */  prod_id, AVG(amount_sold), AVG(quantity_sold) 
FROM   sales
GROUP BY prod_id
ORDER BY prod_id;
```

> 注意：
> 
> 有关 `MONITOR` 和 `NO_MONITOR` 提示的详细信息，请参阅 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-CD628749-C7E0-4EBB-A989-E9C10325EDF7)

#### 用于监视和报告数据库操作的视图

您可以使用 `V$` 视图和数据字典视图获取数据库操作的统计信息。

下表汇总了这些视图。

表 21-2 数据库操作监视视图

| View                                                                                                                                      | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`DBA_HIST_REPORTS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23881)                                     | 此视图显示有关在自动工作负载仓库（AWR）中捕获的 XML 报告的元数据。每个 XML 报告都包含某个组件某活动的详细信息。例如，SQL 监视器报告包含有关特定数据库操作的详细报告。重要列包括：-   `REPORT_SUMMARY` 列包含报告的摘要。 -   `COMPONENT_NAME` 列接受值 `sqlmonitor`。 -   `REPORT_ID` 列提供报告的 ID，在生成报告时，您可以在 `DBMS_AUTO_REPORT.REPORT_REPOSITORY_DETAIL` 的 `RID` 参数中指定该 ID。 -   `KEY1` 列是语句的 SQL ID。 -   `KEY2` 列是语句的 SQL 执行 ID。AWR 控制 SQL 监视器报告的保留期。`DBA_HIST_REPORTS` 中的每个 SQL 监视器报告都与一个 AWR `SNAP_ID` 相关联。请注意，当您导出或导入相应的 AWR 数据时，SQL 监视器报告不会被导出或导入。                                                     |
| [`DBA_HIST_REPORTS_DETAILS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23882)                             | 此视图显示在 AWR 中捕获的每个报告的详细信息。每个报告的元数据显示在 `DBA_HIST_REPORTS` 视图中，而实际报告则在 `DBA_HIST_REPORTS_DETAILS` 视图中提供。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| [`V$SQL_MONITOR`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-79E97A84-9C27-4A5E-AC0D-C12CB3E748E6)         | 此视图包含有关简单和复合数据库操作的全局、高级信息。对于简单数据库操作，监视统计信息不会在多次执行之间累积。在这种情况下，`V$SQL_MONITOR` 中的一个条目专门用于 SQL 语句的单次执行。如果数据库监视同一 SQL 语句的两次执行，则每次执行在 `V$SQL_MONITOR` 中都有单独的条目。对于简单数据库操作，`V$SQL_MONITOR` 为并行执行协调进程提供一个条目，并为每个并行执行服务器进程提供一个条目。每个条目在 `V$SQL_PLAN_MONITOR` 中都有对应的条目。由于为 SQL 语句的并行执行分配的进程在同一执行中协同工作，因此这些条目共享相同的执行键（`SQL_ID`、`SQL_EXEC_START` 和 `SQL_EXEC_ID` 的组合）。对于复合数据库操作，每行包含一个操作，其统计信息累积自作为操作一部分在同一会话中运行的 SQL 语句和 PL/SQL 子程序。主键是列 `DBOP_NAME` 和 `DBOP_EXEC_ID` 的组合。 |
| [`V$SQL_MONITOR_SESSTAT`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-F1C68683-4048-44FD-8B7A-F30FDCB751CA) | 此视图包含参与数据库操作的所有会话的统计信息。大多数统计信息是累积的。数据库以 XML 格式存储统计信息，而不是为每个统计信息使用单独的列。此视图主要用于报告生成器。Oracle 建议您使用 `V$SESSTAT` 而不是 `V$SQL_MONITOR_SESSTAT`。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| [`V$SQL_PLAN_MONITOR`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-85354ECB-7E2E-4D4B-AE78-243A4BB6E523)    | 此视图包含受监视 SQL 语句的执行计划中每个步骤的监视统计信息。在 SQL 语句执行期间，数据库每秒更新一次 `V$SQL_PLAN_MONITOR` 中的统计信息。每个受监视的 SQL 语句在 `V$SQL_PLAN_MONITOR` 中都有多个条目。每个条目对应语句执行计划中的一个步骤。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |

您可以将上述 `V$` 视图与以下视图结合使用，以获取有关受监视执行的附加信息：

-   `V$ACTIVE_SESSION_HISTORY`
    
-   `V$SESSION`
    
-   `V$SESSION_LONGOPS`
    
-   `V$SQL`
    
-   `V$SQL_PLAN`
    

> 另请参阅：
> 
> 有关用于数据库操作监视的 `V$` 视图的详细信息，请参阅 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-8C5690B0-DE10-4460-86DF-80111869CF4C)

### 数据库操作监视的基本任务

本节介绍数据库操作监视的基本任务。

基本任务如下：

-   “[启用和禁用数据库操作的监视](monitoring-database-operations.zh.md)”
    
    此任务介绍如何在系统级别和语句级别启用数据库操作的自动监视。
    
-   “[定义复合数据库操作](monitoring-database-operations.zh.md)”
    
    本节介绍如何使用 PL/SQL 定义数据库操作的开始和结束。
    
-   “[生成和访问 SQL 监视器报告](monitoring-database-operations.zh.md)”
    
    本节介绍如何生成和解读数据库操作报告。
    

## 启用和禁用数据库操作的监视

使用初始化参数启用或禁用监视。

### 在系统级别启用数据库操作的监视

当 `STATISTICS_LEVEL` 初始化参数设置为 `TYPICAL`（默认值）或 `ALL` 时，SQL 监视功能默认处于启用状态。SQL 监视会自动对所有长时间运行的查询启动。

先决条件

由于 SQL 监视是 Oracle Database 调优包（Tuning Pack）的一项功能，因此 `CONTROL_MANAGEMENT_PACK_ACCESS` 初始化参数必须设置为 `DIAGNOSTIC+TUNING`（默认值）。

假设

本教程假定以下条件成立：

-   `STATISTICS_LEVEL` 初始化参数设置为 `BASIC`。
    
-   您希望启用数据库操作的自动监视。
    

要启用数据库操作的监视：

1.  使用适当的权限将 SQL\*Plus 连接到数据库，然后查询当前数据库操作设置。
    
    例如，运行以下 SQL\*Plus 命令：
    
    ```
    SQL> SHOW PARAMETER statistics_level
     
    NAME                                TYPE        VALUE
    ----------------------------------- ----------- -----
    statistics_level                    string      BASIC
    ```
    
2.  将统计信息级别设置为 `TYPICAL`。
    
    例如，运行以下 SQL 语句：
    
    ```
    SQL> ALTER SYSTEM SET STATISTICS_LEVEL='TYPICAL';
    ```
    

> 另请参阅：
> 
> 有关 `STATISTICS_LEVEL` 和 `CONTROL_MANAGEMENT_PACK_ACCESS` 初始化参数的详细信息，请参阅 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10141)

### 在语句级别启用和禁用数据库操作的监视

当 `CONTROL_MANAGEMENT_PACK_ACCESS` 初始化参数设置为 `DIAGNOSTIC+TUNING` 时，您可以使用提示（hint）启用或禁用对特定 SQL 语句的监视。

当 SQL 语句或 PL/SQL 子程序在单次执行中消耗了至少 5 秒的 CPU 或 I/O 时间时，数据库会自动监视它们。`MONITOR` 提示对于强制监视不满足时间标准的语句或子程序非常有用。

有两个语句级提示可用于强制或阻止数据库监视 SQL 语句。要强制进行 SQL 监视，请使用 `MONITOR` 提示：

```
SELECT /*+ MONITOR */ SYSDATE FROM DUAL;
```

仅当 `CONTROL_MANAGEMENT_PACK_ACCESS` 参数设置为 `DIAGNOSTIC+TUNING` 时，此提示才有效。要防止带有提示的 SQL 语句被监视，请使用反向提示 `NO_MONITOR`。

假设

本教程假定以下条件成立：

-   当前已在系统级别启用数据库监视。
    
-   您希望禁用对语句 `SELECT * FROM sales ORDER BY time_id` 的自动监视。
    

要禁用对 SQL 语句的数据库操作监视：

1.  使用 `NO_MONITOR` 提示执行查询。
    
    例如，运行以下语句：
    
    ```
    SQL> SELECT * /*+NO_MONITOR*/ FROM sales ORDER BY time_id;
    ```
    

> 另请参阅：
> 
> 有关使用 `MONITOR` 和 `NO_MONITOR` 提示的信息，请参阅 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF00219)
