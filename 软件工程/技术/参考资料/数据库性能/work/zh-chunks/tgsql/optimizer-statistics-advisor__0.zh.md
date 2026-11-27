# 18 使用优化器统计信息顾问（Optimizer Statistics Advisor）分析统计信息

优化器统计信息顾问分析优化器统计信息（optimizer statistics）的收集方式，然后提出建议。

## 关于优化器统计信息顾问

优化器统计信息顾问是内置诊断软件，用于分析统计信息及统计信息相关任务的质量。

该顾问任务在维护窗口（maintenance window）中自动运行，但您也可以按需运行。之后您可以查看顾问报告。如果顾问提出了建议，在某些情况下，您可以运行系统生成的脚本来实施这些建议。

下图提供了优化器统计信息顾问的概念性概述。

图 18-1 优化器统计信息顾问

![alt=下面是图 18-1 的说明](.img/tgsql_tgsql_vm_093.png)  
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

![alt=下面是图 18-2 的说明](.img/tgsql_tgsql_vm_091.png)  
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

![alt=下面是图 18-3 的说明](.img/tgsql_tgsql_vm_092.png)  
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
