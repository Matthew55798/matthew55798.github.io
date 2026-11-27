# 22 使用 SQL Test Case Builder 收集诊断数据

**SQL Test Case Builder（SQL 测试用例生成器）** 是一种工具，可自动收集在其他数据库实例中重现问题所需的信息。

**SQL 测试用例（SQL test case）** 是一组信息，使开发人员能够重现遇到性能问题的特定 SQL 语句的执行计划（execution plan）。

本章包含以下主题：

## SQL Test Case Builder 的用途

SQL Test Case Builder 自动完成收集和重现问题及其发生环境相关信息的过程。

对于大多数 SQL 组件而言，获得可重现的测试用例是决定缺陷解决速度的最重要因素，同时也是用户最耗时、最痛苦的一步。SQL Test Case Builder 的目标是尽可能多地收集与 SQL 事件（incident）相关的信息，然后以能够让 Oracle 员工在其他系统上重现问题的方式对其进行打包。

SQL Test Case Builder 的输出是预定义目录中的一组脚本。这些脚本包含在另一个数据库实例上重新创建所有必要对象和环境所需的命令。测试用例就绪后，您可以创建该目录的 zip 文件并将其移动到另一个数据库，或者将该文件上传到 Oracle 支持（Oracle Support）。

## SQL Test Case Builder 的概念

SQL Test Case Builder 的关键概念包括 SQL 事件、所记录信息的类型以及输出的形式。

本节包含以下主题：

### SQL 事件

在 Oracle Database 的故障可诊断性基础架构中，**事件（incident）** 是问题的一次单独发生。

SQL 事件是与 SQL 相关的问题。当问题（严重错误）多次发生时，数据库会为每一次发生创建一个事件。事件带有时间戳，并在自动诊断仓库（Automatic Diagnostic Repository，ADR）中进行跟踪。每个事件都有一个数字事件 ID，该 ID 在 ADR 内是唯一的。

SQL Test Case Builder 可随时通过命令行访问。在 Oracle Enterprise Manager Cloud Control（Cloud Control）中，只有在发现 SQL 事件后，SQL Test Case 页面才可用。

### SQL Test Case Builder 捕获的内容

SQL Test Case Builder 捕获有关 SQL 查询及其环境的永久信息。

这些信息包括正在执行的查询、表和索引定义（但不包括实际数据）、PL/SQL 包和程序单元、优化器统计信息（optimizer statistics）、SQL 计划基线（SQL plan baseline）以及初始化参数设置。从 Oracle Database 12c 开始，SQL Test Case Builder 还会捕获并重放瞬时信息，包括仅在语句执行过程中可用的信息。

SQL Test Case Builder 支持以下各项：

-   自适应计划（adaptive plans）
    
    SQL Test Case Builder 会捕获有关自适应计划决策的输入，并在每个决策点进行重放。对于自适应计划，每个缓冲统计信息收集器（buffering statistics collector）处的最终统计值足以决定最终计划。
    
-   自动内存管理
    
    数据库会自动处理每个 SQL 操作所需的内存。排序（sorting）等操作会显著影响性能。SQL Test Case Builder 会跟踪内存活动，例如数据库在何处分配了内存以及分配了多少内存。
    
-   动态统计（dynamic statistics）
    
    动态统计是一种优化技术，数据库通过该技术执行递归 SQL 语句，扫描表数据块的少量随机样本，以估计谓词选择率（selectivity）。在不同数据库上重新收集动态统计并不总能生成相同的结果，例如在数据缺失时。为了重现问题，SQL Test Case Builder 会从源数据库导出动态统计结果。在测试数据库中，SQL Test Case Builder 会重用从源数据库捕获的相同值，而不是重新收集动态统计。
    
-   多次执行支持
    
    SQL Test Case Builder 可以捕获查询多次执行期间累积的动态信息。此功能对于自动重新优化（automatic reoptimization）非常重要。
    
-   编译环境和绑定值重放
    
    编译环境设置是查询优化上下文的重要组成部分。SQL Test Case Builder 会捕获用户在源数据库中运行问题查询时修改的非默认设置。如果使用了任何非默认参数值，SQL Test Case Builder 会在运行查询之前重新建立相同的值。
    
-   对象统计信息历史
    
    对象的统计信息历史有助于确定计划变更是否由统计值的变化引起。`DBMS_STATS` 将历史记录存储在数据字典中。在导出期间，SQL Test Case Builder 会将这些统计信息数据存储到暂存表（staging table）中。在导入期间，SQL Test Case Builder 会自动将统计信息历史数据从暂存表重新加载到目标数据库。
    
-   语句历史
    
    语句历史对于诊断与自适应游标共享（adaptive cursor sharing）、统计信息反馈（statistics feedback）和游标共享缺陷相关的问题非常重要。历史记录包括执行计划以及编译和执行统计信息。
    

> 另请参阅：
> 
> -   [Oracle Database SQL Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TGSQL-GUID-B653E5F3-F078-4BBC-9516-B892960046A2) 中提供了有关自适应查询计划、补充动态统计、自动重新优化和 SQL 计划基线的更多信息
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS059) 介绍了 `DBMS_STATS` 包

### SQL Test Case Builder 的输出

SQL Test Case Builder 的输出是一组文件，其中包含重新创建环境和所有必要对象所需的命令。

默认情况下，SQL Test Case Builder 将文件存储在以下目录中，其中 incnum 指事件编号，runnum 指运行编号：

```
$ADR_HOME/incident/incdir_incnum/SQLTCB_runnum
```

例如，有效的输出文件名可以如下所示：

```
$ORACLE_HOME/log/diag/rdbms/dbsa/dbsa/incident/incdir_2657/SQLTCB_1
```

您还可以通过创建名为 `SQL_TCB_DIR` 的目录对象（directory object）并运行过程 `DBMS_SQLDIAG.EXPORT_SQL_TESTCASE` 来指定存储 SQL Test Case Builder 文件的特定目录，如下例所示：

```
CREATE OR REPLACE DIRECTORY SQL_TCB_DIR '/tmp';

DECLARE  
tc CLOB;
BEGIN 
  DBMS_SQLDIAG.EXPORT_SQL_TESTCASE (
    directory => 'SQL_TCB_DIR',   
    sql_text  => 'select * from hr_table',   
    testcase  => tc);
END;
```

> 注：
> 
> 数据库管理员必须对目录对象 `SQL_TCB_DIR` 中指定的操作系统目录具有读写访问权限。

您还可以使用 `DBMS_SQLDIAG.EXPORT_SQL_TESTCASE` 过程的 `testcase_name` 参数为测试用例指定名称。测试用例名称用作 SQL Test Case Builder 生成的所有文件的前缀。

如果未指定测试用例名称，则 SQL Test Case Builder 将使用具有以下格式的默认测试用例名称：

```
oratcb_connectionId_sqlId_sequenceNumber_sessionId
```

其中，connectionId 是数据库连接 ID，sqlId 是 SQL 语句 ID，sequenceNumber 是内部序列号，sessionId 是数据库会话 ID。

您还可以使用 `DBMS_SQLDIAG.EXPORT_SQL_TESTCASE` 过程的 `ctrlOptions` 参数指定要包含在 SQL Test Case Builder 输出中的任何附加信息。以下是在 `ctrlOptions` 参数中可以指定的部分选项：

-   `compress`：此选项用于将 SQL Test Case Builder 输出文件压缩为 zip 文件。
    
-   `diag_event`：此选项用于指定 SQL Test Case Builder 输出中包含的跟踪信息级别。
    
-   `problem_type`：此选项用于为 SQL Test Case Builder 测试用例分配问题类型。例如，如果测试用例与性能回退（performance regression）问题相关，则可以将值 `PERFORMANCE` 赋给 `problem_type` 选项。
    

您可以通过查询 `V$SQL_TESTCASES` 视图来查看 SQL Test Case Builder 生成的所有测试用例的信息，如下例所示：

```
select testcase_name, sql_text from v$sql_testcases;

TESTCASE_NAME                           SQL_TEXT
-------------------------------------   ----------------------
oratcb_0_am8q8kudm02v9_1_00244CC50001   select * from hr_table
```

> 注：
> 
> `V$SQL_TESTCASES` 视图要求存在名为 `SQL_TCB_DIR` 的 SQL Test Case Builder 根目录对象。在 Oracle Autonomous Database 环境中，此目录对象会在预配（provisioning）期间于每个 POD 上自动创建。对于本地（on-premises）数据库，您必须显式创建 SQL Test Case Builder 根目录对象 `SQL_TCB_DIR`，否则 `V$SQL_TESTCASES` 视图不会显示任何信息。数据库管理员必须对目录对象 `SQL_TCB_DIR` 中指定的操作系统目录具有读写访问权限。

> 另请参阅：
> 
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-A6751459-6F1D-44C4-BDBB-AE855D01BACA) 中提供了有关 `DBMS_SQLDIAG.EXPORT_SQL_TESTCASE` 过程的更多信息
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-BFF605B2-49FA-44B1-880D-8928F5395184) 中提供了有关 `V$SQL_TESTCASES` 视图的更多信息

## SQL Test Case Builder 的用户界面

您可以通过 Cloud Control 访问 SQL Test Case Builder，也可以在命令行中使用 PL/SQL 访问。

本节包含以下主题：

### SQL Test Case Builder 的图形界面

在 Cloud Control 中，您可以从 Incident Manager（事件管理器）页面或 Support Workbench（支持工作台）页面访问 SQL Test Case Builder。

本节包含以下主题：

#### 访问 Incident Manager

从 Database Home（数据库主页）页面的 Incidents and Problems（事件和问题）部分，您可以导航到 Incident Manager。

要访问 Incident Manager：

1.  使用适当的凭据登录 Cloud Control。
    
2.  在 Targets 菜单下，选择 Databases。
    
3.  在数据库目标列表中，选择要管理的 Oracle Database 实例的目标。
    
4.  如果系统提示输入数据库凭据，请输入执行您计划执行的任务所需的最少凭据。
    
5.  在 Incidents and Problems 部分中，找到要调查的 SQL 事件。
    
    在以下示例中，`ORA 600` 错误是 SQL 事件。
    
    ![alt=以下是 incidents_and_problems.gif 的说明](../.img/tgsql_incidents_and_problems.gif)  
    [图示 incidents\_and_problems.gif 的说明](img_text/incidents_and_problems.zh.md)
    
6.  单击事件的摘要。
    
    将出现 Incident Manager 的 Problem Details 页面。
    
    ![alt=以下是 problem_details.gif 的说明](../.img/tgsql_problem_details.gif)  
    [图示 problem\_details.gif 的说明](img_text/problem_details.zh.md)
    
    将出现 Support Workbench 页面，事件以表格形式列出。
    

#### 访问 Support Workbench

从 Oracle Database 菜单，您可以导航到 Support Workbench。

要访问 Support Workbench：

1.  使用适当的凭据登录 Cloud Control。
    
2.  在 Targets 菜单下，选择 Databases。
    
3.  在数据库目标列表中，选择要管理的 Oracle Database 实例的目标。
    
4.  如果系统提示输入数据库凭据，请输入执行您计划执行的任务所需的最少凭据。
    
5.  从 Oracle Database 菜单中，选择 Diagnostics，然后选择 Support Workbench。
    
    将出现 Support Workbench 页面，事件以表格形式列出。
    

### SQL Test Case Builder 的命令行界面

`DBMS_SQLDIAG` 包执行与 SQL Test Case Builder 相关的任务。

该包由 SQL Test Case Builder 的各个子程序组成，其中一部分列于下表中。

表 22-1 DBMS\_SQLDIAG 包中的 SQL Test Case 函数

| Procedure                        | Description                                                                    |
| -------------------------------- | ------------------------------------------------------------------------------ |
| `EXPORT_SQL_TESTCASE`            | Exports a SQL test case to a user-specified directory                          |
| `EXPORT_SQL_TESTCASE_DIR_BY_INC` | Exports a SQL test case corresponding to the incident ID passed as an argument |
| `EXPORT_SQL_TESTCASE_DIR_BY_TXT` | Exports a SQL test case corresponding to the SQL text passed as an argument    |
| `IMPORT_SQL_TESTCASE`            | Imports a SQL test case into a schema                                          |
| `REPLAY_SQL_TESTCASE`            | Automates reproduction of a SQL test case                                      |
| `EXPLAIN_SQL_TESTCASE`           | Explains a SQL test case                                                       |

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS203) 中介绍了有关 `DBMS_SQLDIAG` 包的更多信息

## 运行 SQL Test Case Builder

您可以使用 Cloud Control 运行 SQL Test Case Builder。

假设

本教程假定以下条件：

-   您以用户 `sh` 的身份运行了以下 `EXPLAIN PLAN` 语句，该语句会导致内部错误：
    
    ```
    EXPLAIN PLAN FOR
      SELECT unit_cost, sold
      FROM   costs c,
             ( SELECT /*+ merge */ p.prod_id, SUM(quantity_sold) AS sold
               FROM   products p, sales s
               WHERE  p.prod_id = s.prod_id
               GROUP BY p.prod_id ) v
      WHERE  c.prod_id = v.prod_id;
    ```
    
-   在 Database Home 页面的 Incidents and Problems 部分中，出现了由内部错误生成的 SQL 事件。
    
-   您访问 Incident Details 页面，如"[访问 Incident Manager](sql-test-case-builder.zh.md)"中所述。
    

要运行 SQL Test Case Builder：

1.  单击 Incidents 选项卡。
    
    将出现 Problem Details 页面。
    
    ![alt=以下是 problem_details_summary.gif 的说明](../.img/tgsql_problem_details_summary.gif)  
    [图示 problem\_details\_summary.gif 的说明](img_text/problem_details_summary.zh.md)
    
2.  单击事件的摘要。
    
    将出现 Incident Details 页面。
    
    ![alt=以下是 incident_details.gif 的说明](../.img/tgsql_incident_details.gif)  
    [图示 incident\_details.gif 的说明](img_text/incident_details.zh.md)
    
3.  在 Guided Resolution（引导式解决）中，单击 View Diagnostic Data。
    
    将出现 Incident Details: incident\_number 页面。
    
    ![alt=以下是 incident_details_num.gif 的说明](../.img/tgsql_incident_details_num.gif)  
    [图示 incident\_details\_num.gif 的说明](img_text/incident_details_num.zh.md)
    
4.  在 Application Information（应用程序信息）部分中，单击 Additional Diagnostics。
    
    将出现 Additional Diagnostics 子页面。
    
    ![alt=以下是 additional_diagnostics.gif 的说明](../.img/tgsql_additional_diagnostics.gif)  
    [图示 additional\_diagnostics.gif 的说明](img_text/additional_diagnostics.zh.md)
    
5.  选择 SQL Test Case Builder，然后单击 Run。
    
    将出现 Run User Action 页面。
    
    ![alt=以下是 run_user_action.gif 的说明](../.img/tgsql_run_user_action.gif)  
    [图示 run\_user\_action.gif 的说明](img_text/run_user_action.zh.md)
    
6.  选择采样百分比（可选），然后单击 Submit。
    
    处理完成后，将出现 Confirmation 页面。
    
    ![alt=以下是 sqltcb_confirmation.gif 的说明](../.img/tgsql_sqltcb_confirmation.gif)  
    [图示 sqltcb\_confirmation.gif 的说明](img_text/sqltcb_confirmation.zh.md)
    
7.  在"[SQL Test Case Builder 的输出](sql-test-case-builder.zh.md)"所述的位置访问 SQL Test Case 文件。
