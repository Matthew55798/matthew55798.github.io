# 18 使用优化器统计信息顾问（Optimizer Statistics Advisor）分析统计信息

优化器统计信息顾问分析优化器统计信息（optimizer statistics）的收集方式，然后提出建议。

## 关于优化器统计信息顾问

优化器统计信息顾问是内置诊断软件，用于分析统计信息及统计信息相关任务的质量。

该顾问任务在维护窗口（maintenance window）中自动运行，但您也可以按需运行。之后您可以查看顾问报告。如果顾问提出了建议，在某些情况下，您可以运行系统生成的脚本来实施这些建议。

下图提供了优化器统计信息顾问的概念性概述。

图 18-1 优化器统计信息顾问

![alt=下面是图 18-1 的说明](../.img/tgsql_tgsql_vm_093.png)  
["图 18-1 优化器统计信息顾问"的说明](img_text/tgsql_vm_093.zh.md)

### 优化器统计信息顾问的用途

优化器统计信息顾问检查优化器统计信息的收集方式。

该顾问会自动诊断现有统计信息收集实践中的问题。该顾问不会收集一组新的或替代性的优化器统计信息。顾问的输出是一份包含发现和建议的报告，可帮助您遵循统计信息收集的最佳实践。

优化器统计信息在确定查询的执行计划（execution plan）方面起着重要作用。因此，优化器（optimizer）收集并维护准确且最新的统计信息至关重要。为此，优化器提供了 `DBMS_STATS` 包，该包随版本不断演进。通常，用户根据特定工作负载制定自己的统计信息收集策略，然后使用自行开发的脚本实施这些策略。

#### 传统基于脚本的方法存在的问题

脚本化方法的优势在于这些脚本通常经过测试和审查。然而，欠优的旧脚本的所有者可能因担心引起计划变更而不更改这些脚本。

传统方法存在以下问题：

-   旧脚本可能无法跟上新的最佳实践，而这些最佳实践可能随版本而变化。
    
    通常，后续版本会为直方图（histogram）、采样、工作负载监视、并发以及其他与优化器相关的功能增加增强功能。例如，从 Oracle Database 12c 开始，Oracle 建议设置 `AUTO_SAMPLE_SIZE` 而不是百分比。然而，旧脚本通常指定采样百分比，这可能导致次优的执行计划。
    
-   在不必要的统计信息收集上浪费资源。
    
    一个脚本可能每天多次收集同一张表的统计信息。
    
-   自动统计信息收集作业无法保证统计信息准确且最新。
    
    例如，有时自动统计信息收集作业未运行，因为某个初始化参数组合禁用了该作业，或者该作业被终止。此外，有时由于资源限制，或由于需要收集统计信息的对象过多，自动作业的维护窗口不足。在收集完所有统计信息之前停止运行的作业会导致某些对象没有统计信息或统计信息陈旧（stale），这反过来又可能导致次优计划。
    
-   统计信息有时可能缺失、陈旧或不正确。
    
    例如，表与其索引之间的统计信息可能不一致，或具有主键-外键关系的表之间的统计信息可能不一致。或者，统计信息收集作业可能被意外禁用，或者您可能不知道某个脚本已失败。
    
-   对问题缺乏了解可能既费时又耗费资源。
    
    例如，服务请求可能寻求问题的解决方案，却不知道问题是由次优统计信息引起的。诊断可能需要花费大量时间通过电子邮件发送有问题的查询脚本、启用跟踪以及调查跟踪。
    
-   建议的修复措施可能不可行。
    
    性能工程师可能建议更改维护统计信息的应用程序代码。在某些组织中，这一要求可能难以满足甚至无法满足。
    

#### 优化器统计信息顾问的优势

基于顾问的方法比传统方法具有更好的可扩展性和可维护性。

如果新版本中的最佳实践发生变化，优化器统计信息顾问会将这些实践编码到其规则中。这样，该顾问始终提供最新的建议。

该顾问分析您当前收集统计信息的方式（使用手动脚本、显式设置参数等）、现有统计信息收集作业的有效性以及所收集统计信息的质量。优化器统计信息顾问不会收集一组新的或替代性的优化器统计信息，因此不会影响工作负载。相反，优化器统计信息顾问分析存储在数据字典（data dictionary）中的信息，然后将发现和建议存储在数据库中。

与传统方法相比，优化器统计信息顾问具有以下优势：

-   提供易于理解的报告
    
    该顾问应用规则生成发现、建议和操作。
    
-   提供实施必要修复的脚本，而无需更改应用程序代码
    
    当您实施建议的操作时，每次执行改进后的语句都会从中受益。例如，如果您设置一个全局首选项，使采样大小（sample size）为 `AUTO_SAMPLE_SIZE` 而不是次优的百分比，那么每个基于改进后统计信息的计划都可以从这一更改中受益。
    
-   每天在维护窗口中运行一次名为 `AUTO_STATS_ADVISOR_TASK` 的预定义任务
    
    要使该自动化作业运行，必须将 `STATISTICS_LEVEL` 初始化参数设置为 `TYPICAL` 或 `ALL`。
    
-   在 `DBMS_STATS` 包中提供一个 API，使您能够手动创建和运行任务、将发现和建议存储在数据字典视图中、为任务生成报告以及在必要时实施修正
    
-   与现有工具集成
    
    该顾问与 SQL 调优顾问（SQL Tuning Advisor）和自动工作负载仓库（AWR）集成，二者会汇总优化器统计信息顾问的结果。
    

### 优化器统计信息顾问的概念

优化器统计信息顾问使用与自动数据库诊断监视器（ADDM）、SQL 性能分析器（SQL Performance Analyzer）以及其他顾问相同的顾问框架。

#### 优化器统计信息顾问的组件

优化器统计信息顾问框架将其元数据存储在数据字典和动态性能视图中。

下面的维恩图（Venn diagram）显示了优化器统计信息顾问的规则、发现、建议和操作之间的关系。例如，所有发现都源自规则，但并非所有规则都会生成发现。

图 18-2 优化器统计信息顾问组件

![alt=下面是图 18-2 的说明](../.img/tgsql_tgsql_vm_091.png)  
["图 18-2 优化器统计信息顾问组件"的说明](img_text/tgsql_vm_091.zh.md)

##### 优化器统计信息顾问的规则

**优化器统计信息顾问规则**是 Oracle 提供的标准，优化器统计信息顾问据此执行其检查。

这些规则体现了基于当前功能集的 Oracle 最佳实践。如果最佳实践随版本变化，优化器统计信息顾问的规则也会随之变化。

该顾问将规则组织为以下类别：

-   系统（System）
    
    此类检查统计信息收集的首选项、自动统计信息收集作业的状态、SQL 计划指令（SQL plan directive）的使用等。此类中的规则在 `V$STATS_ADVISOR_RULES.RULE_TYPE` 中具有值 `SYSTEM`。
    
-   操作（Operation）
    
    此类检查统计信息收集是否使用默认值、是否使用 `SET_*_STATS` 过程创建测试统计信息等。此类中的规则在 `V$STATS_ADVISOR_RULES.RULE_TYPE` 中具有值 `OPERATION`。
    
-   对象（Object）
    
    此类检查统计信息的质量、统计信息的陈旧程度、不必要的统计信息收集等。此类中的规则在 `V$STATS_ADVISOR_RULES.RULE_TYPE` 中具有值 `OBJECT`。
    

这些规则检查以下问题：

-   如何收集统计信息
    
    例如，一条规则可能指定初始化参数的推荐设置。另一条规则可能指定应在架构级别收集统计信息。
    
-   何时收集统计信息
    
    例如，该顾问可能建议启用自动统计信息收集作业的维护窗口，或建议延长该窗口。
    
-   如何提高统计信息收集的效率
    
    例如，一条规则可能指定应在 `DBMS_STATS` 中使用默认参数，或不应手动设置统计信息。
    

在 `V$STATS_ADVISOR_RULES` 中，每条规则都有一个唯一的字符串 ID，可用于 `DBMS_STATS` 过程和报告。您可以使用[规则过滤器](glossary.zh.md)指定优化器统计信息顾问应检查的规则。但是，您不能编写新规则。

示例 18-1 列出 V$STATS\_ADVISOR\_RULES 中的规则

以下查询及其示例输出列出了 `V$STATS_ADVISOR_RULES` 中的部分规则。这些规则可能随版本而变化。

```
SET LINESIZE 208
SET PAGESIZE 100
COL ID FORMAT 99
COL NAME FORMAT a33
COL DESCRIPTION FORMAT a62

SELECT RULE_ID AS ID, NAME, RULE_TYPE, DESCRIPTION 
FROM   V$STATS_ADVISOR_RULES 
WHERE  RULE_ID BETWEEN 1 AND 12
ORDER BY RULE_ID;

ID NAME                            RULE_TYPE DESCRIPTION
-- ------------------------------- --------- ------------------------------------------
 1 UseAutoJob                      SYSTEM    Use Auto Job for Statistics Collection
 2 CompleteAutoJob                 SYSTEM    Auto Statistics Gather Job should complete 
                                             successfully
 3 MaintainStatsHistory            SYSTEM    Maintain Statistics History
 4 UseConcurrent                   SYSTEM    Use Concurrent preference for Statistics
                                             Collection
 5 UseDefaultPreference            SYSTEM    Use Default Preference for Stats Collection
 6 TurnOnSQLPlanDirective          SYSTEM    SQL Plan Directives should not be disabled
 7 AvoidSetProcedures              OPERATION Avoid Set Statistics Procedures
 8 UseDefaultParams                OPERATION Use Default Parameters in Statistics 
                                             Collection Proc.
 9 UseGatherSchemaStats            OPERATION Use gather_schema_stats procedure
10 AvoidInefficientStatsOprSeq     OPERATION Avoid inefficient statistics operation
                                             sequences
11 AvoidUnnecessaryStatsCollection OBJECT    Avoid unnecessary statistics collection
12 AvoidStaleStats                 OBJECT    Avoid objects with stale or no statistics

12 rows selected.
```

> 另请参阅：
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-C19D0FE4-3D40-45E3-B695-F5862CBF42C4) 以了解有关 `V$STATS_ADVISOR_RULES` 的更多信息

##### 优化器统计信息顾问的发现

当优化器统计信息顾问检查存储在数据库中的证据并得出结论认为规则未被遵循时，就会产生发现（finding）。

为了生成发现，优化器统计信息顾问会执行一个任务，该任务由系统自动调用或由用户手动调用。此任务分析存储在数据字典中的统计信息历史、统计信息操作日志以及 `SYSAUX` 中存在的当前统计信息足迹。例如，该顾问查询 `DBA_TAB_STATISTICS` 和 `DBA_IND_STATISTICS` 以确定统计信息是否陈旧，或者行数之间是否存在差异。

通常，当特定规则未被遵循或被违反时，优化器统计信息顾问会生成发现，尽管某些发现（例如对象陈旧）仅提供信息。例如，一条发现可能表明 `DBMS_STATS.GATHER_TABLE_STATS` 使用了 `ESTIMATE_PERCENT=>0.01`，这违反了 `ESTIMATE_PERCENT=>AUTO_SAMPLE_SIZE` 规则。

一条发现恰好对应一条规则。但是，一条规则可以生成多条发现。

> 另请参阅：
> 
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-01FAB8ED-E4A3-4C3E-8FE2-88717DCDDA06) 以了解有关 `DBMS_STATS` 的更多信息
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-C567F729-3748-4DFE-A22C-115CB7575D63) 以了解有关 `ALL_TAB_STATISTICS` 的更多信息

##### 优化器统计信息顾问的建议

基于每条发现，优化器统计信息顾问就如何获得更好的统计信息提出建议（recommendation）。

例如，该顾问可能发现违反了在收集统计信息时不使用采样的规则，并建议指定 `AUTO_SAMPLE_SIZE` 来替代。该顾问将建议存储在 `DBA_ADVISOR_RECOMMENDATIONS` 中。

一条发现可能对应多条建议。在这种情况下，您必须进行调查以确定应遵循哪条建议。每条建议都包含一个或多个理由，说明优化器统计信息顾问为何提出该建议。在某些情况下，发现可能不会生成建议。

> 另请参阅：
> 
> -   “[设置采样大小的准则](gathering-optimizer-statistics.zh.md)”以了解采样大小的准则
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-A6E04D5A-5F3E-4DB7-AD7C-AB109439A80A) 以了解 `DBA_ADVISOR_RECOMMENDATIONS`

##### 优化器统计信息顾问的操作

优化器统计信息顾问操作（action）是实施建议的 SQL 或 PL/SQL 脚本。在可行的情况下，建议具有相应的操作。该顾问将操作存储在 `DBA_ADVISOR_ACTIONS` 中。

例如，优化器统计信息顾问执行一个执行以下步骤的任务：

1.  检查规则
    
    该顾问检查是否遵循应避免统计信息陈旧的规则。
    
2.  生成发现
    
    该顾问发现许多对象没有统计信息。
    
3.  生成建议
    
    该顾问建议为没有统计信息的对象收集统计信息。
    
4.  生成操作
    
    该顾问生成一个 PL/SQL 脚本，该脚本执行 `DBMS_STATS.GATHER_DATABASE_STATS`，并提供需要收集统计信息的对象列表。
    

> 另请参阅：
> 
> -   “[统计信息首选项覆盖](options-for-optimizer-statistics-gathering.zh.md)”以了解如何覆盖统计信息收集首选项
>     
> -   “[设置采样大小的准则](gathering-optimizer-statistics.zh.md)”以了解有关 `AUTO_SAMPLE_SIZE` 的更多信息
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-1D63E30C-4B9B-44A6-B03A-8D983906CB3F) 以了解 `DBA_ADVISOR_ACTIONS`

#### 优化器统计信息顾问的运行模式

优化器统计信息顾问支持自动化模式和手动模式。

-   自动化（Automated）
    
    预定义任务 `AUTO_STATS_ADVISOR_TASK` 每天在维护窗口中自动运行一次。该任务作为自动优化器统计信息收集客户端的一部分运行。自动化任务生成发现和建议，但不会自动实施操作。
    
    与任何其他任务一样，您可以配置自动化任务并生成报告。如果报告建议操作，您可以手动实施这些操作。
    
-   手动（Manual）
    
    您可以使用 `DBMS_STATS.CREATE_ADVISOR_TASK` 函数创建自己的任务，然后随时使用 `EXECUTE_ADVISOR_TASK` 过程运行该任务。
    
    与自动化任务不同，手动任务可以自动实施操作。或者，您可以配置任务以生成 PL/SQL 脚本，然后手动运行该脚本。
    

> 另请参阅：
> 
> -   “[配置自动优化器统计信息收集](gathering-optimizer-statistics.zh.md)”
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-FD355A10-E6FA-47A3-9228-A269905A156D) 以了解有关 `DBMS_STATS.CREATE_ADVISOR_TASK` 的更多信息

### 优化器统计信息顾问的命令行界面

使用 `DBMS_STATS` PL/SQL 包执行优化器统计信息顾问任务。

表 18-1 用于任务创建和删除的 DBMS\_STATS API

| PL/SQL 过程或函数 | 说明                                                                                                                                                                                                         |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CREATE_ADVISOR_TASK` | 为优化器统计信息顾问创建顾问任务。如果已指定任务名称，则顾问使用指定的任务名称；否则，顾问自动生成新的任务名称。                                                                                     |
| `DROP_ADVISOR_TASK` | 删除优化器统计信息顾问任务及其所有结果数据。                                                                                                                                                                 |

表 18-2 用于任务执行的 DBMS\_STATS API

| PL/SQL 过程或函数 | 说明                                                                                                                                                                                                |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `EXECUTE_ADVISOR_TASK` | 执行先前创建的优化器统计信息顾问任务。                                                                                                                                                             |
| `INTERRUPT_ADVISOR_TASK` | 中断当前正在执行的优化器统计信息顾问任务。该任务像正常退出一样结束其操作，使您能够访问中间结果。您可以稍后恢复该任务。                                                                     |
| `CANCEL_ADVISOR_TASK` | 取消优化器统计信息顾问任务的执行，并删除当前执行的所有中间结果。                                                                                                                                   |
| `RESET_ADVISOR_TASK` | 将优化器统计信息顾问任务的执行重置为其初始状态。对当前未执行的任务调用此过程。                                                                                                                   |
| `RESUME_ADVISOR_TASK` | 恢复最近被中断的优化器统计信息顾问任务的执行。                                                                                                                                                      |

表 18-3 用于顾问报告的 DBMS\_STATS API

| PL/SQL 过程或函数 | 说明                                              |
| ----------------- | ------------------------------------------------- |
| `REPORT_STATS_ADVISOR_TASK` | 报告优化器统计信息顾问任务的结果。                |
| `GET_ADVISOR_RECS` | 为给定项目生成建议报告。                          |

表 18-4 用于任务和过滤器配置的 DBMS\_STATS API

| PL/SQL 过程或函数 | 说明                                                                                                                               |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `CONFIGURE_ADVISOR_TASK` | 为顾问任务的执行、报告、脚本生成和实施配置优化器统计信息顾问列表。                                                         |
| `GET_ADVISOR_OPR_FILTER` | 为统计信息操作创建操作过滤器。                                                                                                     |
| `CONFIGURE_ADVISOR_RULE_FILTER` | 为优化器统计信息顾问任务配置规则过滤器。                                                                                     |
| `CONFIGURE_ADVISOR_OPR_FILTER` | 为优化器统计信息顾问任务配置操作过滤器。                                                                                     |
| `CONFIGURE_ADVISOR_OBJ_FILTER` | 为优化器统计信息顾问任务配置对象过滤器。                                                                                     |
| `SET_ADVISOR_TASK_PARAMETER` | 更新优化器统计信息顾问任务参数的值。有效参数为 `TIME_LIMIT` 和 `OP_START_TIME`。                                               |

表 18-5 用于实施建议操作的 DBMS\_STATS API

| PL/SQL 过程或函数 | 说明                                                                                                                                                         |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SCRIPT_ADVISOR_TASK` | 获取实施顾问发现的问题的建议操作的脚本。您可以检查此脚本，然后选择要执行的操作。                                                                         |
| `IMPLEMENT_ADVISOR_TASK` | 根据指定的优化器统计信息顾问执行的结果，实施顾问建议的操作。                                                                                             |

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS150) 以了解 `DBMS_STATS` 包

## 优化器统计信息顾问的基本任务

本节介绍使用优化器统计信息顾问的基本工作流。所有过程和函数都在 `DBMS_STATS` 包中。

下图显示了工作流中的自动路径和手动路径。如果 `AUTO_STATS_ADVISOR_TASK` 在维护窗口中自动运行，则您的工作流从查询报告开始。在手动工作流中，您必须使用 PL/SQL 创建和执行任务。

图 18-3 优化器统计信息顾问的基本任务

![alt=下面是图 18-3 的说明](../.img/tgsql_tgsql_vm_092.png)  
["图 18-3 优化器统计信息顾问的基本任务"的说明](img_text/tgsql_vm_092.zh.md)

通常，您按照下表所示的顺序执行优化器统计信息顾问的步骤。

表 18-6 优化器统计信息顾问工作流

| 步骤 | 说明                                                                                                                                                                                                                                                                                          | 了解更多                                                                                                                                                                                          |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | 使用 `DBMS_STATS.CREATE_ADVISOR_TASK` 创建优化器统计信息顾问任务（仅限手动工作流）。                                                                                                                                                                                                        | “[创建优化器统计信息顾问任务](optimizer-statistics-advisor.zh.md)”                                                                                                                                |
| 2    | 可选：通过查询 `DBA_ADVISOR_EXECUTIONS` 列出顾问任务的执行情况。                                                                                                                                                                                                                             | “[列出优化器统计信息顾问任务](optimizer-statistics-advisor.zh.md)”                                                                                                                                |
| 3    | 可选：使用 `DBMS_STATS.CONFIGURE_ADVISOR_*_FILTER` 过程为任务配置过滤器。                                                                                                                                                                                                                     | “[为优化器统计信息顾问任务创建过滤器](optimizer-statistics-advisor.zh.md)”                                                                                                                        |
| 4    | 使用 `DBMS_STATS.EXECUTE_ADVISOR_TASK` 执行顾问任务（仅限手动工作流）。                                                                                                                                                                                                                       | “[执行优化器统计信息顾问任务](optimizer-statistics-advisor.zh.md)”                                                                                                                                |
| 5    | 生成顾问报告。                                                                                                                                                                                                                                                                                 | “[为优化器统计信息顾问任务生成报告](optimizer-statistics-advisor.zh.md)”                                                                                                                          |
| 6    | 通过以下任一方式实施建议： -   使用 `DBMS_STATS.IMPLEMENT_ADVISOR_TASK` 自动实施所有建议。 -   使用 `DBMS_STATS.SCRIPT_ADVISOR_TASK` 生成实施建议的 PL/SQL 脚本，编辑此脚本，然后手动运行它。                                                                                              | “[实施优化器统计信息顾问建议的操作](optimizer-statistics-advisor.zh.md)”和“[使用优化器统计信息顾问生成脚本](optimizer-statistics-advisor.zh.md)”                                                |

示例 18-2 手动工作流中优化器统计信息顾问的基本脚本

此脚本演示了基本的优化器统计信息顾问会话。它创建任务、执行任务、生成报告，然后实施建议。

```
DECLARE
  v_tname   VARCHAR2(128) := 'my_task';
  v_ename   VARCHAR2(128) := NULL;
  v_report  CLOB := null;
  v_script  CLOB := null;
  v_implementation_result CLOB;
BEGIN
  -- create a task
  v_tname := DBMS_STATS.CREATE_ADVISOR_TASK(v_tname);

  -- execute the task
  v_ename := DBMS_STATS.EXECUTE_ADVISOR_TASK(v_tname);

  -- view the task report
  v_report := DBMS_STATS.REPORT_ADVISOR_TASK(v_tname);
  DBMS_OUTPUT.PUT_LINE(v_report);

  -- implement all recommendations
  v_implementation_result := DBMS_STATS.IMPLEMENT_ADVISOR_TASK(v_tname);
END;
```

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS150) 以了解 `DBMS_STATS` 包

### 创建优化器统计信息顾问任务

`DBMS_STATS.CREATE_ADVISOR_TASK` 函数为优化器统计信息顾问创建任务。如果您未指定任务名称，则优化器统计信息顾问会自动生成一个任务名称。

前提条件

要执行此子程序，您必须具有 `ADVISOR` 权限。

> 注意：
> 
> 此子程序使用调用者权限执行。

要创建优化器统计信息顾问任务，请执行以下操作：

1.  在 SQL\*Plus 中，以具有必要权限的用户身份登录数据库。
    
2.  按以下形式执行 `DBMS_STATS.CREATE_ADVISOR_TASK` 函数，其中 `tname` 是任务的名称，`ret` 是包含返回输出的变量：
    
    ```
    EXECUTE ret := DBMS_STATS.CREATE_ADVISOR_TASK('tname');
    ```
    
    例如，要创建任务 `opt_adv_task1`，请使用以下代码：
    
    ```
    DECLARE
      v_tname VARCHAR2(32767);
      v_ret   VARCHAR2(32767);
    BEGIN
      v_tname := 'opt_adv_task1';
      v_ret := DBMS_STATS.CREATE_ADVISOR_TASK(v_tname);
    END;
    /
    ```
    
3.  可选：查询 `USER_ADVISOR_TASKS`：
    
    ```
    SELECT TASK_NAME, ADVISOR_NAME, CREATED, STATUS FROM USER_ADVISOR_TASKS;
    ```
    
    示例输出如下所示：
    
    ```
    TASK_NAME       ADVISOR_NAME         CREATED   STATUS
    --------------- -------------------- --------- -----------
    OPT_ADV_TASK1   Statistics Advisor   05-SEP-16 INITIAL
    ```
    

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-B930CE9B-7461-4691-8AA9-7E424C3C2C8C) 以了解有关 `CREATE_ADVISOR_TASK` 的更多信息

### 列出优化器统计信息顾问任务

`DBA_ADVISOR_EXECUTIONS` 视图列出优化器统计信息顾问（Optimizer Statistics Advisor）任务的执行情况。

要列出优化器统计信息顾问任务：

1.  在 SQL\*Plus 中，以具有管理员权限的用户身份登录数据库。
    
2.  如下所示查询 `DBA_ADVISOR_EXECUTIONS`：
    
    ```
    COL EXECUTION_NAME FORMAT a14
    
    SELECT EXECUTION_NAME, EXECUTION_END, STATUS
    FROM   DBA_ADVISOR_EXECUTIONS
    WHERE  TASK_NAME = 'AUTO_STATS_ADVISOR_TASK'
    ORDER BY 2;
    ```
    
    以下示例输出显示了 8 次执行：
    
    ```
    EXECUTION_NAME EXECUTION STATUS
    -------------- --------- -----------
    EXEC_1         27-AUG-16 COMPLETED
    EXEC_17        28-AUG-16 COMPLETED
    EXEC_42        29-AUG-16 COMPLETED
    EXEC_67        30-AUG-16 COMPLETED
    EXEC_92        01-SEP-16 COMPLETED
    EXEC_117       02-SEP-16 COMPLETED
    EXEC_142       03-SEP-16 COMPLETED
    EXEC_167       04-SEP-16 COMPLETED
    
    8 rows selected.
    ```
    

> 另请参阅：
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-7DFD27C0-C995-4C6F-A56E-706C90DE74D7) 了解有关 `DBA_ADVISOR_EXECUTIONS` 的更多信息

### 为优化器顾问任务创建筛选器

筛选器（filter）使您能够在优化器统计信息顾问任务中包括或排除对象、规则和操作。

#### 关于优化器统计信息顾问的筛选器

筛选器是指使用 `DBMS_STATS` 将优化器统计信息顾问任务限制为用户指定的规则、模式或操作集。

筛选器对于包括或排除特定的结果集非常有用。例如，您可以将顾问任务配置为仅包括 `sh` 模式的建议。此外，您还可以排除所有违反陈旧统计信息规则的情况。筛选器的主要优势在于能够忽略您不感兴趣的建议，并降低顾问任务的开销。

创建筛选器的最简单方法是单独或组合使用以下 `DBMS_STATS` 过程：

-   `CONFIGURE_ADVISOR_OBJ_FILTER`
    
    使用此过程可以包括或排除指定的数据库模式或对象。对象筛选器接受所有者名称和对象名称，并支持通配符（`%`）。
    
-   `CONFIGURE_ADVISOR_RULE_FILTER`
    
    使用此过程可以包括或排除指定的规则。通过查询 `V$STATS_ADVISOR_RULES` 获取规则的名称。
    
-   `CONFIGURE_ADVISOR_OPR_FILTER`
    
    使用此过程可以包括或排除指定的 `DBMS_STATS` 操作。通过查询 `DBA_OPTSTAT_OPERATIONS` 获取操作的 ID 和名称。
    

对于上述函数，您可以指定筛选器所适用的操作类型：`EXECUTE`、`REPORT`、`SCRIPT` 和 `IMPLEMENT`。您还可以组合类型，如 `EXECUTE + REPORT`。Null 表示该筛选器适用于所有类型的顾问操作。

> 另请参阅：
> 
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-C19D0FE4-3D40-45E3-B695-F5862CBF42C4) 了解有关 `V$STATS_ADVISOR_RULES` 的更多信息
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-01FAB8ED-E4A3-4C3E-8FE2-88717DCDDA06) 了解有关 `DBMS_STATS` 的更多信息

#### 为优化器顾问任务创建对象筛选器

`DBMS_STATS.CONFIGURE_ADVISOR_OBJ_FILTER` 函数为指定的优化器统计信息顾问任务创建对象筛选器。该函数返回一个包含筛选器更新值的 CLOB。

您可以使用以下任一基本策略：

-   包括所有对象的发现结果（默认情况下，会考虑所有对象），然后排除指定对象的发现结果。
    
-   排除所有对象的发现结果，然后仅包括指定对象的发现结果。
    

前提条件

要使用 `DBMS_STATS.CONFIGURE_ADVISOR_OBJ_FILTER` 函数，您必须满足以下前提条件：

-   要执行此子程序，您必须具有 `ADVISOR` 权限。
    
-   您必须是任务的所有者。
    

> 注：
> 
> 此子程序使用调用者权限（invoker's rights）执行。

要创建对象筛选器：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  使用 `DBMS_STATS.CONFIGURE_ADVISOR_OBJ_FILTER` 函数为指定任务排除或包括对象。
    
    按以下形式调用该函数，其中占位符定义如下：
    
    -   `report` 是包含返回的 XML 的 CLOB 变量。
        
    -   `tname` 是任务的名称。
        
    -   `opr_type` 是要执行的操作类型。
        
    -   `rule` 是规则的名称。
        
    -   `owner` 是对象的模式。
        
    -   `table` 是表的名称。
        
    -   `action` 是操作的名称：`ENABLE`、`DISABLE`、`DELETE` 或 `SHOW`。
        
    
    ```
    BEGIN
      report := DBMS_STATS.CONFIGURE_ADVISOR_OBJ_FILTER(
        task_name          => 'tname'
      , stats_adv_opr_type => 'opr_type'
      , rule_name          => 'rule'
      , ownname            => 'owner'
      , tabname            => 'table'
      , action             => 'action' );
    END;
    ```
    

示例 18-3 仅包括单个模式中的对象

在此示例中，对于名为 `opt_adv_task1` 的任务，您的目标是禁用除 `sh` 模式中的对象之外的所有对象的建议。用户账户 `sh` 已被授予 `ADVISOR` 和 `READ ANY TABLE` 权限。您执行以下步骤：

1.  以 `sh` 身份登录数据库。
    
2.  删除任何现有的名为 `opt_adv_task1` 的任务。
    
    ```
    DECLARE
      v_tname VARCHAR2(32767);
    BEGIN
      v_tname := 'opt_adv_task1';
      DBMS_STATS.DROP_ADVISOR_TASK(v_tname);
    END;
    /
    ```
    
3.  创建一个名为 `sh_obj_filter` 的过程，将指定任务限制为 `sh` 模式中的对象。
    
    ```
    CREATE OR REPLACE PROCEDURE sh_obj_filter(p_tname IN VARCHAR2) IS
       v_retc CLOB;
    BEGIN
       -- Filter out all objects that are not in the sh schema
       v_retc := DBMS_STATS.CONFIGURE_ADVISOR_OBJ_FILTER(
                   task_name          => p_tname
                 , stats_adv_opr_type => 'EXECUTE'
                 , rule_name          => NULL
                 , ownname            => NULL
                 , tabname            => NULL
                 , action             => 'DISABLE' );
    
       v_retc := DBMS_STATS.CONFIGURE_ADVISOR_OBJ_FILTER(
                   task_name          => p_tname
                 , stats_adv_opr_type => 'EXECUTE'
                 , rule_name          => NULL
                 , ownname            => 'SH'
                 , tabname            => NULL
                 , action             => 'ENABLE' );
    END;
    /
    SHOW ERRORS
    ```
    
4.  创建一个名为 `opt_adv_task1` 的任务，然后针对此任务执行 `sh_obj_filter` 过程。
    
    ```
    DECLARE
      v_tname VARCHAR2(32767);
      v_ret VARCHAR2(32767);
    BEGIN
      v_tname := 'opt_adv_task1';
      v_ret   := DBMS_STATS.CREATE_ADVISOR_TASK(v_tname);
      sh_obj_filter(v_tname);
    END;
    /
    ```
    
5.  执行任务 `opt_adv_task1`。
    
    ```
    DECLARE
      v_tname VARCHAR2(32767);
      v_ret   VARCHAR2(32767);
    begin
      v_tname := 'opt_adv_task1';
      v_ret   := DBMS_STATS.EXECUTE_ADVISOR_TASK(v_tname);
    END;
    /
    ```
    

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-01FAB8ED-E4A3-4C3E-8FE2-88717DCDDA06) 了解有关 `DBMS_STATS.CONFIGURE_ADVISOR_OBJ_FILTER` 的更多信息

#### 为优化器顾问任务创建规则筛选器

`DBMS_STATS.CONFIGURE_ADVISOR_RULE_FILTER` 函数为指定的优化器统计信息顾问任务创建规则筛选器。该函数返回一个包含筛选器更新值的 CLOB。

您可以使用以下任一基本策略：

-   启用所有规则（默认情况下，所有规则均处于启用状态），然后禁用指定的规则。
    
-   禁用所有规则，然后仅启用指定的规则。
    

前提条件

要使用 `DBMS_STATS.CONFIGURE_ADVISOR_RULE_FILTER` 函数，您必须满足以下前提条件：

-   要执行此子程序，您必须具有 `ADVISOR` 权限。
    
-   您必须是任务的所有者。
    

> 注：
> 
> 此子程序使用调用者权限执行。

要创建规则筛选器：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  通过查询 `V$STATS_ADVISOR_RULES` 获取顾问规则的名称。
    
    例如，按如下方式查询该视图（包含部分示例输出）：
    
    ```
    SET LINESIZE 200
    SET PAGESIZE 100
    COL ID FORMAT 99
    COL NAME FORMAT a27
    COL DESCRIPTION FORMAT a54
    
    SELECT RULE_ID AS ID, NAME, RULE_TYPE, DESCRIPTION 
    FROM   V$STATS_ADVISOR_RULES
    ORDER BY RULE_ID;
    
    ID NAME                        RULE_TYPE DESCRIPTION
    -- --------------------------- --------- ------------------------------------------
     1 UseAutoJob                  SYSTEM    Use Auto Job for Statistics Collection
     2 CompleteAutoJob             SYSTEM    Auto Statistics Gather Job should complete
                                             successfully
     3 MaintainStatsHistory        SYSTEM    Maintain Statistics History
     4 UseConcurrent               SYSTEM    Use Concurrent preference for Statistics
                                             Collection
    ...
    ```
    
3.  使用 `DBMS_STATS.CONFIGURE_ADVISOR_RULE_FILTER` 函数为指定任务排除或包括规则。
    
    按以下形式调用该函数，其中占位符定义如下：
    
    -   `tname` 是任务的名称。
        
    -   `report` 是包含返回的 XML 的 CLOB 变量。
        
    -   `opr_type` 是要执行的操作类型。
        
    -   `rule` 是规则的名称。
        
    -   `action` 是操作的名称：`ENABLE`、`DISABLE`、`DELETE` 或 `SHOW`。
        
    
    ```
    BEGIN
      report := DBMS_STATS.DBMS_STATS.CONFIGURE_ADVISOR_RULE_FILTER(
        task_name          => 'tname'
      , stats_adv_opr_type => 'opr_type'
      , rule_name          => 'rule'
      , action             => 'action' );
    END;
    ```
    

示例 18-4 排除针对陈旧统计信息的规则

在此示例中，您知道统计信息是陈旧的，因为自动统计信息作业未运行。您希望为名为 `opt_adv_task1` 的任务生成报告，但不希望报告中充斥着关于陈旧统计信息的建议。

1.  您查询 `V$STATS_ADVISOR_RULES` 以查找与陈旧统计信息相关的规则（包含示例输出）：
    
    ```
    COL NAME FORMAT a15
    SELECT RULE_ID AS ID, NAME, RULE_TYPE, DESCRIPTION 
    FROM   V$STATS_ADVISOR_RULES
    WHERE  DESCRIPTION LIKE '%tale%'
    ORDER BY RULE_ID;
    
     ID NAME            RULE_TYPE DESCRIPTION
    --- --------------- --------- -----------------------------------------
     12 AvoidStaleStats OBJECT    Avoid objects with stale or no statistics
    ```
    
2.  您使用 `CONFIGURE_ADVISOR_RULE_FILTER` 配置一个筛选器，指定任务执行应排除规则 `AvoidStaleStats`，但遵循所有其他规则：
    
    ```
    VARIABLE b_ret CLOB
    BEGIN
       :b_ret := DBMS_STATS.CONFIGURE_ADVISOR_RULE_FILTER(
         task_name          => 'opt_adv_task1'
    ,    stats_adv_opr_type => 'EXECUTE'
    ,    rule_name          => 'AvoidStaleStats'
    ,    action             => 'DISABLE' );
    END;
    /
    ```
    

示例 18-5 仅包括用于避免陈旧统计信息的规则

此示例是前述示例的逆操作。您希望为名为 `opt_adv_task1` 的任务生成报告，但希望仅查看关于陈旧统计信息的建议。

1.  查询 `V$STATS_ADVISOR_RULES` 以查找与陈旧统计信息相关的规则（包含示例输出）：
    
    ```
    COL NAME FORMAT a15
    
    SELECT RULE_ID AS ID, NAME, RULE_TYPE, DESCRIPTION 
    FROM   V$STATS_ADVISOR_RULES
    WHERE  DESCRIPTION LIKE '%tale%'
    ORDER BY RULE_ID;
    
     ID NAME            RULE_TYPE DESCRIPTION
    --- --------------- --------- -----------------------------------------
     12 AvoidStaleStats OBJECT    Avoid objects with stale or no statistics
    ```
    
2.  使用 `CONFIGURE_ADVISOR_RULE_FILTER` 配置一个筛选器，指定任务执行应排除所有规则：
    
    ```
    VARIABLE b_ret CLOB
    BEGIN
       :b_ret := DBMS_STATS.CONFIGURE_ADVISOR_RULE_FILTER(
         task_name          => 'opt_adv_task1'
    ,    stats_adv_opr_type => 'EXECUTE'
    ,    rule_name          => null
    ,    action             => 'DISABLE' );
    END;
    /
    ```
    
3.  配置一个仅启用 `AvoidStaleStats` 规则的筛选器：
    
    ```
    BEGIN
       :b_ret := DBMS_STATS.CONFIGURE_ADVISOR_RULE_FILTER(
         task_name          => 'opt_adv_task1'
    ,    stats_adv_opr_type => 'EXECUTE'
    ,    rule_name          => 'AvoidStaleStats'
    ,    action             => 'ENABLE' );
    END;
    /
    ```
    

> 另请参阅：
> 
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-C19D0FE4-3D40-45E3-B695-F5862CBF42C4) 了解有关 `V$STATS_ADVISOR_RULES` 的更多信息
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-B930CE9B-7461-4691-8AA9-7E424C3C2C8C) 了解有关 `CONFIGURE_ADVISOR_RULE_FILTER` 的更多信息

#### 为优化器顾问任务创建操作筛选器

`DBMS_STATS.CONFIGURE_ADVISOR_OPR_FILTER` 函数为指定的优化器统计信息顾问任务创建操作筛选器。该函数返回一个包含筛选器更新值的 CLOB。

您可以使用以下任一基本策略：

-   禁用所有操作，然后仅启用指定的操作。
    
-   启用所有操作（默认情况下，所有操作均处于启用状态），然后禁用指定的操作。
    

`DBA_OPTSTAT_OPERATIONS` 视图包含与统计信息相关的操作的 ID。

前提条件

要使用 `DBMS_STATS.CONFIGURE_ADVISOR_OPR_FILTER` 函数，您必须满足以下前提条件：

-   要执行此子程序，您必须具有 `ADVISOR` 权限。
    
    > 注：
    > 
    > 此子程序使用调用者权限执行。
    
-   您必须是任务的所有者。
    
-   要查询 `DBA_OPTSTAT_OPERATIONS` 视图，您必须具有 `SELECT ANY TABLE` 权限。
    

要创建操作筛选器：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  查询操作的类型。
    
    例如，列出 `DBA_OPTSTAT_OPERATIONS` 中所有不同的操作（包含示例输出）：
    
    ```
    SQL> SELECT DISTINCT(OPERATION) FROM DBA_OPTSTAT_OPERATIONS ORDER BY OPERATION;
    
    OPERATION
    -----------------------
    gather_dictionary_stats
    gather_index_stats
    gather_schema_stats
    gather_table_stats
    purge_stats
    set_system_stats
    ```
    
3.  通过查询 `DBA_OPTSTAT_OPERATIONS` 获取要筛选的操作的 ID。
    
    例如，要获取 `SYS` 和 `sh` 模式中表和索引的所有统计信息收集操作的 ID，请使用以下查询：
    
    ```
    SELECT ID 
    FROM   DBA_OPTSTAT_OPERATIONS
    WHERE  (  OPERATION = 'gather_table_stats'
              OR OPERATION = 'gather_index_stats')
    AND    (  TARGET LIKE 'SH.%'
              OR TARGET LIKE 'SYS.%');
    ```
    
4.  使用 `DBMS_STATS.CONFIGURE_ADVISOR_OPR_FILTER` 函数为指定任务排除或包括规则，并指定在上一步骤中获取的 ID。
    
    按以下形式调用该函数，其中占位符定义如下：
    
    -   `report` 是包含返回的 XML 的 CLOB 变量。
        
    -   `tname` 是任务的名称。
        
    -   `opr_type` 是要执行的操作类型。此值不能为 null。
        
    -   `rule` 是规则的名称。
        
    -   `opr_id` 是要执行的操作的 ID（来自 `DBA_OPTSTAT_OPERATIONS.ID`）。此值不能为 null。
        
    -   `action` 是操作的名称：`ENABLE`、`DISABLE`、`DELETE` 或 `SHOW`。
        
    
    ```
    BEGIN
      report := DBMS_STATS.CONFIGURE_ADVISOR_OPR_FILTER(
        task_name          => 'tname'
      , stats_adv_opr_type => 'opr_type'
      , rule_name          => 'rule'
      , operation_id       => 'op_id'
      , action             => 'action' );
    END;
    ```
    

示例 18-6 排除用于收集表统计信息的操作

在此示例中，您的目标是排除在 `hr` 模式中收集表统计信息的操作。用户账户 `stats` 已被授予 `DBA` 角色、`ADVISOR` 权限和 `SELECT ON DBA_OPTSTAT_OPERATIONS` 权限。您执行以下步骤：

1.  以 `stats` 身份登录数据库。
    
2.  删除任何现有的名为 `opt_adv_task1` 的任务。
    
    ```
    DECLARE
      v_tname VARCHAR2(32767);
    BEGIN
      v_tname := 'opt_adv_task1';
      DBMS_STATS.DROP_ADVISOR_TASK(v_tname);
    END;
    /
    ```
    
3.  创建一个名为 `opr_filter` 的过程，将任务配置为针对除 `hr` 模式中收集表统计信息的操作之外的所有操作提供建议。
    
    ```
    CREATE OR REPLACE PROCEDURE opr_filter(p_tname IN VARCHAR2) IS
       v_retc CLOB;
    BEGIN
       -- For all rules, prevent the advisor from operating 
       -- on the operations selected in the following query
       FOR rec IN 
         (SELECT ID FROM DBA_OPTSTAT_OPERATIONS WHERE OPERATION = 'gather_table_stats' AND TARGET LIKE 'HR.%')
       LOOP
         v_retc := DBMS_STATS.CONFIGURE_ADVISOR_OPR_FILTER(
                     task_name          => p_tname
                   , stats_adv_opr_type => NULL
                   , rule_name          => NULL
                   , operation_id       => rec.id
                   , action             => 'DISABLE');
       END LOOP;
    END;
    /
    SHOW ERRORS
    ```
    
4.  创建一个名为 `opt_adv_task1` 的任务，然后针对此任务执行 `opr_filter` 过程。
    
    ```
    DECLARE
      v_tname VARCHAR2(32767);
      v_ret VARCHAR2(32767);
    BEGIN
      v_tname := 'opt_adv_task1';
      v_ret   := DBMS_STATS.CREATE_ADVISOR_TASK(v_tname);
      opr_filter(v_tname);
    END;
    /
    ```
    
5.  执行任务 `opt_adv_task1`。
    
    ```
    DECLARE
      v_tname VARCHAR2(32767);
      v_ret   VARCHAR2(32767);
    begin
      v_tname := 'opt_adv_task1';
      v_ret   := DBMS_STATS.EXECUTE_ADVISOR_TASK(v_tname);
    END;
    /
    ```
    
6.  输出报告。
    
    ```
    SPOOL /tmp/rep.txt
    SET LONG 1000000
    COLUMN report FORMAT A200
    SET LINESIZE 250
    SET PAGESIZE 1000
    
    SELECT DBMS_STATS.REPORT_ADVISOR_TASK(
             task_name      => 'opt_adv_task1'
           , execution_name => NULL
           , type           => 'TEXT'
           , section        => 'ALL' 
           ) AS report
    FROM   DUAL;
    SPOOL OFF
    ```
    

> 另请参阅：
> 
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-3D13B3C5-C1D1-47E7-B852-CD1563719402) 了解有关 `DBA_OPTSTAT_OPERATIONS` 的更多信息
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-0BD07210-825E-4971-87B5-EE453B354EC7) 了解有关 `CONFIGURE_ADVISOR_OPR_FILTER` 的更多信息

### 执行优化器统计信息顾问任务

`DBMS_STATS.EXECUTE_ADVISOR_TASK` 函数为优化器统计信息顾问执行任务。如果您未指定执行名称，则优化器统计信息顾问会自动生成一个名称。

执行此任务的结果取决于执行用户的权限：

-   `SYSTEM` 级别
    
    只有同时具有 `ANALYZE ANY` 和 `ANALYZE ANY DICTIONARY` 权限的用户才能对系统级规则执行此任务。
    
-   操作级别
    
    结果取决于以下权限：
    
    -   同时具有 `ANALYZE ANY` 和 `ANALYZE ANY DICTIONARY` 权限的用户可以对所有统计信息操作执行此任务。
        
    -   具有 `ANALYZE ANY` 权限但不具有 `ANALYZE ANY DICTIONARY` 权限的用户可以对除 `SYS` 之外的任何模式相关的统计信息操作执行此任务。
        
    -   具有 `ANALYZE ANY DICTIONARY` 权限但不具有 `ANALYZE ANY` 权限的用户可以对自己模式和 `SYS` 模式相关的统计信息操作执行此任务。
        
    -   既不具有 `ANALYZE ANY` 权限也不具有 `ANALYZE ANY DICTIONARY` 权限的用户只能对自己模式相关的统计信息操作执行此操作。
        
-   对象级别
    
    用户可以对拥有统计信息收集权限的任何对象执行此任务。
    

前提条件

此任务具有以下前提条件：

-   要执行此子程序，您必须具有 `ADVISOR` 权限。
    
-   您必须是任务的所有者。
    
-   如果您指定了执行名称，则该名称不得与现有执行冲突。
    

> 注：
> 
> 此子程序使用调用者权限执行。

要执行优化器统计信息顾问任务：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  按以下形式执行 `DBMS_STATS.EXECUTE_ADVISOR_TASK` 函数，其中 `tname` 是任务的名称，`execname` 是可选的执行名称，`ret` 是包含返回输出的变量：
    
    ```
    EXECUTE ret := DBMS_STATS.EXECUTE_ADVISOR_TASK('tname','execname');
    ```
    
    例如，要执行任务 `opt_adv_task1`，请使用以下代码：
    
    ```
    DECLARE
      v_tname VARCHAR2(32767);
      v_ret   VARCHAR2(32767);
    BEGIN
      v_tname := 'opt_adv_task1';
      v_ret := DBMS_STATS.EXECUTE_ADVISOR_TASK(v_tname);
    END;
    /
    ```
    
3.  可选：通过查询 `USER_ADVISOR_EXECUTIONS` 获取有关执行的详细信息：
    
    ```
    SELECT TASK_NAME, EXECUTION_NAME,
           EXECUTION_END, EXECUTION_TYPE AS TYPE, STATUS 
    FROM   USER_ADVISOR_EXECUTIONS;
    ```
    
    示例输出如下所示：
    
    ```
    TASK_NAME       EXECUTION_NAME       EXECUTION TYPE       STATUS
    --------------- -------------------- --------- ---------- -----------
    OPT_ADV_TASK1   EXEC_136             23-NOV-15 STATISTICS COMPLETED
    ```
    

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-B930CE9B-7461-4691-8AA9-7E424C3C2C8C) 了解有关 `EXECUTE_ADVISOR_TASK` 的更多信息

### 为优化器统计信息顾问任务生成报告

`DBMS_STATS.REPORT_ADVISOR_TASK` 函数为优化器统计信息顾问（Optimizer Statistics Advisor）任务生成报告。

该报告包含以下部分：

-   常规信息（General information）

    此部分介绍任务名称、执行名称、创建日期和修改日期。

-   摘要（Summary）

    此部分汇总发现的问题（findings）以及这些问题违反的规则。

-   发现的问题（Findings）

    每个发现部分列出相关规则和发现的问题。如果顾问提供了建议（recommendation），则会对该建议进行说明。在某些情况下，建议还附带理由（rationale）。

自动优化器统计信息顾问任务的名称是 `AUTO_STATS_ADVISOR_TASK`。如果您遵循自动工作流，则只需查询自动生成的报告即可。

前提条件（Prerequisites）

要使用 `DBMS_STATS.REPORT_ADVISOR_TASK` 函数生成报告，您必须满足以下前提条件：

-   要执行此子程序，您必须具有 `ADVISOR` 权限。

-   您必须是该任务的所有者。

> 注（Note）：
>
> 此子程序使用调用者权限（invoker's rights）执行。

执行此任务的结果取决于执行用户的权限：

-   `SYSTEM` 级别

    只有同时具有 `ANALYZE ANY` 和 `ANALYZE ANY DICTIONARY` 权限的用户才能对系统级规则执行此任务。

-   操作级别

    结果取决于以下权限：

    -   同时具有 `ANALYZE ANY` 和 `ANALYZE ANY DICTIONARY` 权限的用户可以对所有统计信息操作执行此任务。

    -   具有 `ANALYZE ANY` 权限但不具有 `ANALYZE ANY DICTIONARY` 权限的用户可以对除 `SYS` 之外的任何方案（schema）相关的统计信息操作执行此任务。

    -   具有 `ANALYZE ANY DICTIONARY` 权限但不具有 `ANALYZE ANY` 权限的用户可以对与自身方案和 `SYS` 方案相关的统计信息操作执行此任务。

    -   既不具有 `ANALYZE ANY` 权限也不具有 `ANALYZE ANY DICTIONARY` 权限的用户只能对与自身方案相关的统计信息操作执行此操作。

-   对象级别

    用户可以对其拥有统计信息收集权限的任何对象执行此任务。

要生成优化器统计信息顾问报告：

1.  在 SQL\*Plus 中，以具有 `ADVISOR` 权限的用户身份登录数据库。

2.  查询 `DBMS_STATS.REPORT_ADVISOR_TASK` 函数输出。

    使用以下查询，其中占位符具有以下定义：

    -   `tname` 是任务的名称。

    -   `exec` 是执行的名称。

    -   `type` 是输出的类型：`TEXT`、`HTML` 或 `XML`。

    -   `sect` 是报告的部分：`SUMMARY`、`FINDINGS`、`ERRORS` 和 `ALL`。

    -   `lvl` 是报告的格式：`BASIC`、`TYPICAL`、`ALL` 或 `SHOW_HIDDEN`。

    ```
    SET LINESIZE 3000
    SET LONG 500000
    SET PAGESIZE 0
    SET LONGCHUNKSIZE 100000
    
    SELECT DBMS_STATS.REPORT_ADVISOR_TASK('tname', 'exec', 'type', 
           'sect', 'lvl') AS REPORT
    FROM   DUAL;
    ```

    例如，要打印 `AUTO_STATS_ADVISOR_TASK` 的报告，请使用以下查询：

    ```
    SELECT DBMS_STATS.REPORT_ADVISOR_TASK('AUTO_STATS_ADVISOR_TASK', NULL,
           'TEXT', 'ALL', 'ALL') AS REPORT 
    FROM   DUAL;
    ```

    以下示例报告显示了四个发现的问题：

    ```
    GENERAL INFORMATION
    -------------------------------------------------------------------------------
     Task Name        : AUTO_STATS_ADVISOR_TASK
     Execution Name   : EXEC_136	
     Created          : 09-05-16 02:52:34 
     Last Modified    : 09-05-16 12:31:24 
    -------------------------------------------------------------------------------
    SUMMARY
    -------------------------------------------------------------------------------
     For execution EXEC_136 of task AUTO_STATS_ADVISOR_TASK, the Statistics Advisor
     has 4 findings. The findings are related to the following rules: 
     AVOIDSETPROCEDURES, USEDEFAULTPARAMS, USEGATHERSCHEMASTATS, NOTUSEINCREMENTAL. 
    Please refer to the finding section for detailed information.
    
    -------------------------------------------------------------------------------
    FINDINGS
    -------------------------------------------------------------------------------
     Rule Name:	    AvoidSetProcedures
     Rule Description:  Avoid Set Statistics Procedures				
     Finding:  There are 5 SET_[COLUMN|INDEX|TABLE|SYSTEM]_STATS procedures being	
               used for statistics gathering.
     Recommendation:  Do not use SET_[COLUMN|INDEX|TABLE|SYSTEM]_STATS procedures.
                      Gather statistics instead of setting them.			
     Rationale:  SET_[COLUMN|INDEX|TABLE|SYSTEM]_STATS will cause bad plans due to
                 wrong or inconsistent statistics.				   
    ----------------------------------------------------
     Rule Name:	    UseDefaultParams						
     Rule Description:  Use Default Parameters in Statistics Collection Procedures
     Finding:  There are 367 statistics operations using nondefault parameters.
     Recommendation:  Use default parameters for statistics operations.
     Example:
    
     -- Gathering statistics for 'SH' schema using all default parameter values:
     BEGIN dbms_stats.gather_schema_stats('SH'); END;
     Rationale:  Using default parameter values for statistics gathering operations
                 is more efficient.	
    ----------------------------------------------------
     Rule Name:	    UseGatherSchemaStats
     Rule Description:  Use gather_schema_stats procedure
     Finding:  There are 318 uses of GATHER_TABLE_STATS.
     Recommendation:  Use GATHER_SCHEMA_STATS instead of GATHER_TABLE_STATS.
     Example:
    
     -- Gather statistics for 'SH' schema:
     BEGIN dbms_stats.gather_schema_stats('SH'); END;
     Rationale:  GATHER_SCHEMA_STATS has more options available, including checking
                 for staleness and gathering statistics concurrently. Also it is
                 more maintainable for new tables added to the schema. If you only
                 want to gather statistics for certain tables in the schema, specify
                 them in the obj_filter_list parameter of GATHER_SCHEMA_STATS.						
    ----------------------------------------------------
     Rule Name:	    NotUseIncremental
    
     Rule Description:  Statistics should not be maintained incrementally when it is not
     Finding:  Incremental option has been turned on for 10 tables, which will not benefit
               from using the incremental option.
     Schema:
     SH
     Objects:
     CAL_MONTH_SALES_MV    
     CAL_MONTH_SALES_MV    
     CHANNELS
     COUNTRIES   
     CUSTOMERS    
     DIMENSION_EXCEPTIONS    
     FWEEK_PSCAT_SALES_MV    
     FWEEK_PSCAT_SALES_MV    
     PRODUCTS
     PROMOTIONS
     SUPPLEMENTARY_DEMOGRAPHICS 
     TIMES
    
     Recommendation:  Do not use the incremental option for statistics gathering on these 
                      objects.						
     Example:									
     --
     Turn off the incremental option for 'SH.SALES':
     dbms_stats.set_table_prefs('SH', 'SALES', 'INCREMENTAL', 'FALSE');
     Rationale:  The overhead of using the incremental option on these tables
                 outweighs the benefit of using the incremental option.
    ```

> 另请参阅（See Also）：
>
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-B930CE9B-7461-4691-8AA9-7E424C3C2C8C) 以了解有关 `REPORT_ADVISOR_TASK` 的更多信息

### 实施优化器统计信息顾问的建议

您既可以使用 `DBMS_STATS.IMPLEMENT_ADVISOR_TASK` 自动实施所有建议，也可以使用 `DBMS_STATS.SCRIPT_ADVISOR_TASK` 生成可编辑的脚本。

#### 实施优化器统计信息顾问建议的操作

`DBMS_STATS.IMPLEMENT_ADVISOR_TASK` 函数为指定的优化器统计信息顾问任务实施建议。如果您未指定执行名称，则优化器统计信息顾问将使用最近一次执行。

实施建议的最简单方法是使用 `DBMS_STATS.IMPLEMENT_ADVISOR_TASK`。在这种情况下，无需生成脚本。您可以指定顾问忽略现有过滤器 `(level=>'ALL')`，或使用默认设置，即遵循现有过滤器 `(level=>'TYPICAL')`。

前提条件

要使用 `DBMS_STATS.IMPLEMENT_ADVISOR_TASK`，您必须满足以下前提条件：

-   要执行此子程序，您必须具有 `ADVISOR` 权限。

-   您必须是该任务的所有者。

> 注：
>
> 此子程序使用调用者权限执行。

执行此任务的结果取决于执行用户的权限：

-   `SYSTEM` 级别

    只有同时具有 `ANALYZE ANY` 和 `ANALYZE ANY DICTIONARY` 权限的用户才能对系统级规则执行此任务。

-   操作级别

    结果取决于以下权限：

    -   同时具有 `ANALYZE ANY` 和 `ANALYZE ANY DICTIONARY` 权限的用户可以对所有统计信息操作执行此任务。

    -   具有 `ANALYZE ANY` 权限但不具有 `ANALYZE ANY DICTIONARY` 权限的用户可以对除 `SYS` 之外的任何方案相关的统计信息操作执行此任务。

    -   具有 `ANALYZE ANY DICTIONARY` 权限但不具有 `ANALYZE ANY` 权限的用户可以对与自身方案和 `SYS` 方案相关的统计信息操作执行此任务。

    -   既不具有 `ANALYZE ANY` 权限也不具有 `ANALYZE ANY DICTIONARY` 权限的用户只能对与自身方案相关的统计信息操作执行此操作。

-   对象级别

    用户可以对其拥有统计信息收集权限的任何对象执行此任务。

要实施顾问操作：

1.  在 SQL\*Plus 中，以具有必要权限的用户身份登录数据库。

2.  按以下形式执行 `DBMS_STATS.IMPLEMENT_ADVISOR_TASK` 函数，其中占位符具有以下定义：

    -   `tname` 是任务的名称。

    -   `result` 是 CLOB 变量，其中包含已成功实施的建议列表。

    -   `fltr_lvl` 是实施级别：`TYPICAL`（遵循现有过滤器）或 `ALL`（忽略过滤器）。

    ```
    BEGIN
      result := DBMS_STATS.IMPLEMENT_ADVISOR_TASK('tname', level => fltr_lvl);
    END;
    ```

    例如，要为任务 `opt_adv_task1` 实施所有建议，请使用以下代码：

    ```
    VARIABLE b_ret CLOB
    DECLARE
      v_tname VARCHAR2(32767);
    BEGIN
      v_tname := 'opt_adv_task1';
      :b_ret := DBMS_STATS.IMPLEMENT_ADVISOR_TASK(v_tname);
    END;
    /
    ```

3.  可选地，打印 XML 输出以确认已实施的操作。

    例如，要打印上一步中返回的 XML，请使用以下代码（包含示例输出）：

    ```
    SET LONG 10000
    SELECT XMLType(:b_ret) AS imp_results FROM DUAL;
    ```

    ```
    IMP_RESULTS
    ------------------------------------
    <implementation_results>
      <rule NAME="AVOIDSETPROCEDURES">
        <implemented>yes</implemented>
      </rule>
      <rule NAME="USEGATHERSCHEMASTATS">
        <implemented>yes</implemented>
      </rule>
      <rule NAME="AVOIDSETPROCEDURES">
        <implemented>yes</implemented>
      </rule>
      <rule NAME="USEGATHERSCHEMASTATS">
        <implemented>yes</implemented>
      </rule>
      <rule NAME="USEDEFAULTPARAMS">
        <implemented>no</implemented>
      </rule>
      <rule NAME="USEDEFAULTPARAMS">
        <implemented>yes</implemented>
      </rule>
      <rule NAME="NOTUSEINCREMENTAL">
        <implemented>yes</implemented>
      </rule>
    </implementation_results>
    ```

> 另请参阅：
>
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-B930CE9B-7461-4691-8AA9-7E424C3C2C8C) 以了解有关 `DBMS_STATS.IMPLEMENT_ADVISOR_TASK` 的更多信息

#### 使用优化器统计信息顾问生成脚本

`DBMS_STATS.SCRIPT_ADVISOR_TASK` 函数为指定的优化器统计信息顾问任务生成包含建议的可编辑脚本。

与 `IMPLEMENT_ADVISOR_TASK` 不同，`SCRIPT_ADVISOR_TASK` 生成的脚本可以在执行前进行编辑。输出脚本同时包含注释和可执行代码。与 `IMPLEMENT_ADVISOR_TASK` 一样，您可以指定顾问忽略现有过滤器 `(level=>'ALL')`，或使用默认设置，即遵循现有过滤器 `(level=>'TYPICAL')`。您可以指定该函数以 CLOB 和文件形式返回脚本，或仅以 CLOB 形式返回。

前提条件

要使用 `DBMS_STATS.SCRIPT_ADVISOR_TASK` 函数，您必须满足以下前提条件：

-   要执行此子程序，您必须具有 `ADVISOR` 权限。

-   您必须是该任务的所有者。

> 注：
>
> 此子程序使用调用者权限执行。

执行此任务的结果取决于执行用户的权限：

-   `SYSTEM` 级别

    只有同时具有 `ANALYZE ANY` 和 `ANALYZE ANY DICTIONARY` 权限的用户才能对系统级规则执行此任务。

-   操作级别

    结果取决于以下权限：

    -   同时具有 `ANALYZE ANY` 和 `ANALYZE ANY DICTIONARY` 权限的用户可以对所有统计信息操作执行此任务。

    -   具有 `ANALYZE ANY` 权限但不具有 `ANALYZE ANY DICTIONARY` 权限的用户可以对除 `SYS` 之外的任何方案相关的统计信息操作执行此任务。

    -   具有 `ANALYZE ANY DICTIONARY` 权限但不具有 `ANALYZE ANY` 权限的用户可以对与自身方案和 `SYS` 方案相关的统计信息操作执行此任务。

    -   既不具有 `ANALYZE ANY` 权限也不具有 `ANALYZE ANY DICTIONARY` 权限的用户只能对与自身方案相关的统计信息操作执行此操作。

-   对象级别

    用户可以对其拥有统计信息收集权限的任何对象执行此任务。

要生成顾问脚本：

1.  在 SQL\*Plus 中，以具有 `ADVISOR` 权限的用户身份登录数据库。

2.  按以下形式执行 `DBMS_STATS.SCRIPT_ADVISOR_TASK` 函数，其中占位符具有以下定义：

    -   `tname` 是任务的名称。

    -   `exec` 是执行的名称（默认为 null）。

    -   `dir` 是目录的名称（默认为 null）。

    -   `result` 是 CLOB 变量，其中包含已成功实施的建议列表。

    -   `filter_lvl` 是实施级别：`TYPICAL`（遵循现有过滤器）或 `ALL`（忽略过滤器）。

    ```
    BEGIN
      result := DBMS_STATS.SCRIPT_ADVISOR_TASK('tname', 
                execution_name => 'exec', dir_name => 'dir', 
                level => 'filter_lvl');
    END;
    ```

    例如，要生成包含任务 `opt_adv_task1` 建议的脚本，请使用以下代码：

    ```
    VARIABLE b_script CLOB
    DECLARE
      v_tname VARCHAR2(32767);
    BEGIN
      v_tname := 'opt_adv_task1';
      :b_script := DBMS_STATS.SCRIPT_ADVISOR_TASK(v_tname);
    END;
    /
    ```

    > 注：
    >
    > 如果您未指定执行名称，则优化器统计信息顾问将使用最近一次执行。

3.  打印脚本。

    例如，要打印上一步中返回的脚本，请使用以下代码（包含示例输出）：

    ```
    DECLARE
      v_len    NUMBER(10);
      v_offset NUMBER(10) :=1;
      v_amount NUMBER(10) :=10000;
    BEGIN
      v_len := DBMS_LOB.getlength(:b_script);
      WHILE (v_offset < v_len)
      LOOP
        DBMS_OUTPUT.PUT_LINE(DBMS_LOB.SUBSTR(:b_script,v_amount,v_offset));
        v_offset := v_offset + v_amount;
      END LOOP;
    END;
    /
    ```

    以下示例显示了一个示例脚本：

    ```
    -- Script generated for the recommendations from execution EXEC_23
    -- in the statistics advisor task OPT_ADV_TASK1
    -- Script version 12.2
    
    -- No scripts will be provided for the rule AVOIDSETPROCEDURES.  Please check the 
    -- report for more details.
    -- No scripts will be provided for the rule USEGATHERSCHEMASTATS. Please check the 
    -- report for more details.
    -- No scripts will be provided for the rule AVOIDINEFFICIENTSTATSOPRSEQ. Please check 
    -- the report for more details.
    -- No scripts will be provided for the rule AVOIDUNNECESSARYSTATSCOLLECTION. Please
    -- check the report for more details.
    -- No scripts will be provided for the rule GATHERSTATSAFTERBULKDML. Please check the 
    -- report for more details.
    -- No scripts will be provided for the rule AVOIDDROPRECREATE. Please check the report 
    -- for more details.
    -- No scripts will be provided for the rule AVOIDOUTOFRANGE. Please check the report 
    -- for more details.
    -- No scripts will be provided for the rule AVOIDANALYZETABLE. Please check the report 
    -- for more details.
    -- No scripts will be provided for the rule AVOIDSETPROCEDURES. Please check the 
    -- report for more details.
    -- No scripts will be provided for the rule USEGATHERSCHEMASTATS. Please check the 
    -- report for more details.
    -- No scripts will be provided for the rule AVOIDINEFFICIENTSTATSOPRSEQ. Please 
    -- check the report for more details.
    -- No scripts will be provided for the rule AVOIDUNNECESSARYSTATSCOLLECTION. Please check 
    -- the report for more details.
    -- No scripts will be provided for the rule GATHERSTATSAFTERBULKDML. Please check the 
    -- report for more details.
    -- No scripts will be provided for the rule AVOIDDROPRECREATE. Please check the report 
    -- for more details.
    -- No scripts will be provided for the rule AVOIDOUTOFRANGE. Please check the report 
    -- for more details.
    -- No scripts will be provided for the rule AVOIDANALYZETABLE. Please check the report 
    -- for more details.
    
    -- Scripts for rule USEDEFAULTPARAMS
    -- Rule Description: Use Default Parameters in Statistics Collection Procedures
    -- Use the default preference value for parameters
    
    begin dbms_stats.set_global_prefs('PREFERENCE_OVERRIDES_PARAMETER', 'TRUE'); end;
    /
    
    -- Scripts for rule USEDEFAULTOBJECTPREFERENCE
    -- Rule Description: Use Default Object Preference for statistics collection
    -- Setting object-level preferences to default values
    -- setting CASCADE to default value for object level preference
    -- setting ESTIMATE_PERCENT to default value for object level preference
    -- setting METHOD_OPT to default value for object level preference
    -- setting GRANULARITY to default value for object level preference
    -- setting NO_INVALIDATE to default value for object levelpreference
    
    -- Scripts for rule USEINCREMENTAL
    -- Rule Description: Statistics should be maintained incrementally when it is
    -- beneficial.
    -- Turn on the incremental option for those objects for which using incremental is
    -- helpful.
    
    -- Scripts for rule UNLOCKNONVOLATILETABLE
    -- Rule Description: Statistics for objects with non-volatile should not be locked
    -- Unlock statistics for objects that are not volatile.
    
    -- Scripts for rule LOCKVOLATILETABLE
    -- Rule Description: Statistics for objects with volatile data should be locked
    -- Lock statistics for volatile objects.
    
    -- Scripts for rule NOTUSEINCREMENTAL
    -- Rule Description: Statistics should not be maintained incrementally when it is not
       beneficial
    -- Turn off incremental option for those objects for which using incremental is not
    -- helpful.
    
    begin dbms_stats.set_table_prefs('SH', 'CAL_MONTH_SALES_MV', 'INCREMENTAL', 'FALSE'); end;
    /
    begin dbms_stats.set_table_prefs('SH', 'CHANNELS', 'INCREMENTAL', 'FALSE'); end;
    /
    begin dbms_stats.set_table_prefs('SH', 'COUNTRIES', 'INCREMENTAL', 'FALSE'); end;
    /
    begin dbms_stats.set_table_prefs('SH', 'CUSTOMERS', 'INCREMENTAL', 'FALSE'); end;
    /
    begin dbms_stats.set_table_prefs('SH', 'DIMENSION_EXCEPTIONS', 'INCREMENTAL', 'FALSE'); end;
    /
    begin dbms_stats.set_table_prefs('SH', 'FWEEK_PSCAT_SALES_MV', 'INCREMENTAL', 'FALSE'); end;
    /
    begin dbms_stats.set_table_prefs('SH', 'PRODUCTS', 'INCREMENTAL', 'FALSE'); end;
    /
    begin dbms_stats.set_table_prefs('SH', 'PROMOTIONS', 'INCREMENTAL', 'FALSE'); end;
    /
    begin dbms_stats.set_table_prefs('SH', 'SUPPLEMENTARY_DEMOGRAPHICS', 'INCREMENTAL', 'FALSE'); end;
    /
    begin dbms_stats.set_table_prefs('SH', 'TIMES', 'INCREMENTAL', 'FALSE'); end;
    /
    
    -- Scripts for rule USEAUTODEGREE
    -- Rule Description: Use Auto Degree for statistics collection
    -- Turn on auto degree for those objects for which using auto degree is helpful.
    
    -- Scripts for rule AVOIDSTALESTATS
    -- Rule Description: Avoid objects with stale or no statistics
    -- Gather statistics for those objcts that are missing or have no statistics.
    
    -- Scripts for rule MAINTAINSTATSCONSISTENCY
    -- Rule Description: Statistics of dependent objects should be consistent
    -- Gather statistics for those objcts that are missing or have no statistics.
    ```

> 另请参阅：
>
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-B930CE9B-7461-4691-8AA9-7E424C3C2C8C) 以了解有关 `DBMS_STATS.SCRIPT_ADVISOR_TASK` 的更多信息
