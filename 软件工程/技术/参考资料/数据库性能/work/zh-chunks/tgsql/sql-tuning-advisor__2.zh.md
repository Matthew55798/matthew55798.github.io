### 查看自动 SQL 调优报告

在自动 SQL 调优任务运行期间或运行之后的任何时间，您都可以查看调优报告。

调优报告包含自动 SQL 调优任务所有执行的信息。根据报告中包含的部分，您可以在以下部分中查看信息：

-   常规信息（General information）
    
    本部分对自动 SQL 调优任务进行高级别描述，包括生成报告所提供的输入信息、维护期间调优的 SQL 语句数量以及创建的 SQL 配置文件（SQL profile）数量。
    
-   摘要（Summary）
    
    本部分列出在维护窗口期间调优的 SQL 语句（按 SQL 标识符标识），以及每个 SQL 配置文件的估计收益，或使用 SQL 配置文件对 SQL 语句执行测试执行（test execution）后的执行统计信息。
    
-   调优发现（Tuning findings）
    
    本部分包含 SQL 调优顾问（SQL Tuning Advisor）分析的每条 SQL 语句的以下信息：
    
    -   与每条 SQL 语句关联的所有发现
        
    -   配置文件是否已在数据库上实施，以及原因
        
    -   SQL 配置文件当前是否已在数据库上启用
        
    -   测试 SQL 配置文件时捕获的详细执行统计信息
        
-   解释计划（Explain plans）
    
    本部分显示 SQL 调优顾问分析的每条 SQL 语句使用的旧解释计划和新解释计划。
    
-   错误（Errors）
    
    本部分列出自动 SQL 调优任务遇到的所有错误。
    

#### 使用命令行查看自动 SQL 调优报告

要以 `CLOB` 形式生成 SQL 调优报告，请执行 `DBMS_SQLTUNE.REPORT_AUTO_TUNING_TASK` 函数。

您可以将 `CLOB` 存储在变量中，然后输出（print）该变量以查看报告。

假设

本部分假设您希望显示最近一次执行中分析的所有 SQL 语句，包括未实施的建议。

要创建并访问自动 SQL 调优顾问报告：

1.  使用管理员权限将 SQL\*Plus 连接到数据库，然后执行 `DBMS_SQLTUNE.REPORT_AUTO_TUNING_TASK` 函数。
    
    以下示例生成一个文本报告，用于显示最近一次执行中分析的所有 SQL 语句，包括未实施的建议：
    
    ```
    VARIABLE my_rept CLOB;
    BEGIN
      :my_rept :=DBMS_SQLTUNE.REPORT_AUTO_TUNING_TASK (
        begin_exec   => NULL
    ,   end_exec     => NULL
    ,   type         => 'TEXT'
    ,   level        => 'TYPICAL'
    ,   section      => 'ALL'
    ,   object_id    => NULL
    ,   result_limit => NULL
    );
    END;
    /
    
    PRINT :my_rept
    ```
    
2.  阅读常规信息部分，了解调优执行的概况。
    
    以下示例显示自动 SQL 调优任务在 7 分多钟内分析了 17 条 SQL 语句：
    
    ```
    MY_REPT
    ------------------------------------------------------------------------
    GENERAL INFORMATION SECTION
    ------------------------------------------------------------------------
    Tuning Task Name                     : SYS_AUTO_SQL_TUNING_TASK
    Tuning Task Owner                    : SYS
    Workload Type                        : Automatic High-Load SQL Workload
    Execution Count                      : 6
    Current Execution                    : EXEC_170
    Execution Type                       : TUNE SQL
    Scope                                : COMPREHENSIVE
    Global Time Limit(seconds)           : 3600
    Per-SQL Time Limit(seconds)          : 1200
    Completion Status                    : COMPLETED
    Started at                           : 04/16/2012 10:00:00
    Completed at                         : 04/16/2012 10:07:11
    Number of Candidate SQLs             : 17
    Cumulative Elapsed Time of SQL (s)   : 8
    ```
    
3.  查找发现和建议。
    
    如果 SQL 调优顾问给出建议，请权衡接受该建议的利弊。
    
    以下示例显示 SQL 调优顾问为一条语句找到了可能优于现有计划的计划。该顾问建议实施 SQL 配置文件。
    
    ```
    ------------------------------------------------------------------------
    SQLs with Findings Ordered by Maximum (Profile/Index) Benefit, Object ID
    ------------------------------------------------------------------------
    ob ID  SQL ID        stats profile(benefit) index(benefit) restructure
    ------ ------------- ----- ---------------- -------------- -----------
        82 dqjcc345dd4ak                 58.03%
        72 51bbkcd9zwsjw                                                 2
        81 03rxjf8gb18jg
    
    ------------------------------------------------------------------------
    DETAILS SECTION
    ------------------------------------------------------------------------
     Statements with Results Ordered by Max (Profile/Index) Benefit, Obj ID
    ------------------------------------------------------------------------
    Object ID  : 82
    Schema Name: DBA1
    SQL ID     : dqjcc345dd4ak
    SQL Text   : SELECT status FROM dba_autotask_client WHERE client_name=:1
     
    ------------------------------------------------------------------------
    FINDINGS SECTION (1 finding)
    ------------------------------------------------------------------------
     
    1- SQL Profile Finding (see explain plans section below)
    --------------------------------------------------------
      A potentially better execution plan was found for this statement.
      The SQL profile was not automatically created because the verified
      benefit was too low.
     
      Recommendation (estimated benefit: 58.03%)
      ------------------------------------------
      - Consider accepting the recommended SQL profile.
        execute dbms_sqltune.accept_sql_profile(task_name =>
             'SYS_AUTO_SQL_TUNING_TASK', object_id => 82, replace => TRUE);
     
      Validation results
      ------------------
      The SQL profile was tested by executing its plan and the original 
      plan and measuring their respective execution statistics. A plan 
      may have been only partially executed if the other could be run 
      to completion in less time.
     
                               Original Plan  With SQL Profile  % Improved
                               -------------  ----------------  ----------
      Completion Status:            COMPLETE          COMPLETE
      Elapsed Time(us):               26963              8829      67.25 %
      CPU Time(us):                   27000              9000      66.66 %
      User I/O Time(us):                 25                14         44 %
      Buffer Gets:                      905               380      58.01 %
      Physical Read Requests:             0                 0
      Physical Write Requests:            0                 0
      Physical Read Bytes:                0                 0
      Physical Write Bytes:            7372              7372          0 %
      Rows Processed:                     1                 1
      Fetches:                            1                 1
      Executions:                         1                 1
     
      Notes
      -----
      1. The original plan was first executed to warm the buffer cache.
      2. Statistics for original plan were averaged over next 9 executions.
      3. The SQL profile plan was first executed to warm the buffer cache.
      4. Statistics for the SQL profile plan were averaged over 
         next 9 executions.
    ```
    


> 另请参阅：
> 
> 有关完整的参考信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS73163)。

## 自动 SQL 调优集

自动 SQL 调优集（ASTS）是系统维护的记录，其中包含数据库所见的 SQL 执行计划和 SQL 语句性能指标。

自动索引（automatic indexing）和自动 SQL 计划管理等自动功能需要 ASTS。随着时间的推移，它会积累系统上执行的所有 SQL 语句的信息（包括所有执行计划的详细信息）。

ASTS 与 AWR

ASTS 与 AWR 互为补充。二者都是 Oracle Database 的核心可管理性基础结构组件。

与 AWR 一样，ASTS 也是 SQL 执行计划和 SQL 语句性能指标的历史记录。它与自动工作负载仓库（AWR）不同，因为它不限于消耗大量系统资源的语句。随着时间的推移，ASTS 将包含系统上所见的所有查询的实例。但是，它确实对不可重用语句（如即席查询（ad-hoc query）或使用字面量（literal）而非绑定变量的语句）的收集施加了限制。

ASTS 特别有助于诊断并潜在修正由计划更改引起的 SQL 性能回退（regression）。在这种情况下，更好的计划可能不存在于 AWR 中，但很可能存在于 ASTS 中。这一点很重要，因为例如可以使用 SQL 计划管理（SPM）来定位、测试并强制实施 ASTS 中包含的更好的 SQL 执行计划。自动 SQL 计划管理无需人工干预即可实现整个工作流。

示例 25-4 如何查看 ASTS 中捕获的 SQL 语句

```
CopySelect  sql_text
From  dba_sqlset_Statements
Where  sqlset_name = 'SYS_AUTO_STS';
```

示例 25-5 启用 ASTS 任务

```
CopyBegin
   DBMS_Auto_Task_Admin.Enable(
       Client_Name => 'Auto STS Capture Task',
       Operation => NULL,
       Window_name => NULL);
End;
/
```

示例 25-6 禁用 ASTS 任务

```
CopyBegin
   DBMS_Auto_Task_Admin.Disable(
       Client_Name => 'Auto STS Capture Task',
       Operation => NULL,
       Window_name => NULL);
End;
/
```

示例 25-7 查看任务状态

```
CopySelect Task_Name, Enabled
From   DBA_AutoTask_Schedule_Control
Where  Task_Name = 'Auto STS Capture Task';
```

> 另请参阅：
> 
> 有关以下视图，请参阅 Oracle Database Reference。
> 
> -   [DBA\_AUTOTASK\_SCHEDULE\_CONTROL](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-5DBD6FC0-FBCE-4903-9A96-922C5F269CB6)
> -   [DBA\_AUTOTASK\_SETTINGS](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-EBF23F07-BEC2-4152-8CF6-5A5664FBE0C5)

## 按需运行 SQL 调优顾问

您可以按需运行 SQL 调优顾问。

### 关于按需 SQL 调优

按需 SQL 调优定义为对 SQL 调优顾问的任何调用，只要该调用并非源于自动 SQL 调优任务。

#### 按需 SQL 调优的目的

通常，您调用 SQL 调优顾问来主动运行 ADDM，或者在用户抱怨性能欠佳时被动地调优 SQL 语句。

在主动和被动两种场景下，运行 SQL 调优顾问通常是解决意外 SQL 性能问题的最快方法。

#### 按需 SQL 调优的用户界面

手动运行 SQL 调优顾问的推荐用户界面是 Cloud Control。

##### 使用 Cloud Control 访问 SQL 调优顾问

自动数据库诊断监视器（ADDM）会自动识别高负载 SQL 语句。如果 ADDM 识别出此类语句，则在“建议详细信息”（Recommendation Detail）页面上单击 Schedule/Run SQL Tuning Advisor，以运行 SQL Tuning Advisor。

要使用 SQL 调优顾问手动调优 SQL 语句：

1.  使用适当的凭据登录 Cloud Control。
    
2.  在“目标”（Targets）菜单下，选择“数据库”（Databases）。
    
3.  在数据库目标列表中，选择要管理的 Oracle Database 实例对应的目标。
    
4.  如果提示输入数据库凭据，请输入执行您打算执行的任务所需的最少凭据。
    
5.  在“性能”（Performance）菜单中，单击 SQL，然后选择 SQL Tuning Advisor。
    
    将显示“计划 SQL Tuning Advisor”（Schedule SQL Tuning Advisor）页面。
    
    ![alt=随后是 sql_tuning_advisor_empty.gif 的说明](.img/tgsql_sql_tuning_advisor_empty.gif)  
    [插图 sql\_tuning\_advisor\_empty.gif 的说明](img_text/sql_tuning_advisor_empty.zh.md)
    


> 另请参阅：
> 
> 要了解如何使用 Cloud Control 配置和运行 SQL 调优顾问，请参阅 [Oracle Database 2 Day + Performance Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TDPPT161)。

##### 按需 SQL 调优的命令行界面

如果 Cloud Control 不可用，则可以使用 `DBMS_SQLTUNE` 包中的过程运行 SQL 调优顾问。

要使用这些 API，用户必须具有 `ADVISOR` 权限。

> 另请参阅：
> 
> 有关完整的参考信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS220)。

#### 按需 SQL 调优的基本任务

本部分介绍使用 `DBMS_SQLTUNE` 包运行 SQL 调优顾问的基本任务。

下图显示使用 PL/SQL API 时的基本工作流。

图 25-12 SQL Tuning Advisor API

![alt=随后是图 25-12 的说明](.img/tgsql_tgsql_vm_029.png)  
["图 25-12 SQL Tuning Advisor API" 的说明](img_text/tgsql_vm_029.zh.md)

如[图 25-12](sql-tuning-advisor.zh.md)所示，基本过程如下：

1.  准备或创建 SQL 调优顾问的输入。输入可以是以下任一形式：
    
    -   单条 SQL 语句的文本
        
    -   包含一条或多条语句的 SQL 调优集
        
2.  创建 SQL 调优任务。
    
    请参阅“[创建 SQL 调优任务](sql-tuning-advisor.zh.md)”。
    
3.  可选：配置您创建的 SQL 调优任务。
    
    请参阅“[配置 SQL 调优任务](sql-tuning-advisor.zh.md)”。
    
4.  执行 SQL 调优任务。
    
    请参阅“[执行 SQL 调优任务](sql-tuning-advisor.zh.md)”。
    
5.  可选：检查 SQL 调优任务的状态或进度。
    
    “[监视 SQL 调优任务](sql-tuning-advisor.zh.md)”。
    
6.  显示 SQL 调优任务的结果。
    
    “[显示 SQL 调优任务的结果](sql-tuning-advisor.zh.md)”。
    
7.  酌情实施建议。
    


> 另请参阅：
> 
> 要了解如何使用 Cloud Control 调优 SQL，请参阅 [Oracle Database 2 Day + Performance Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TDPPT161)。

### 创建 SQL 调优任务

要创建 SQL 调优任务，请执行 `DBMS_SQLTUNE.CREATE_TUNING_TASK` 函数。

您可以从以下任一来源创建调优任务：

-   单条 SQL 语句的文本
    
-   包含多条语句的 SQL 调优集
    
-   通过 SQL 标识符从共享 SQL 区（shared SQL area）中选择的 SQL 语句
    
-   通过 SQL 标识符从 AWR 中选择的 SQL 语句
    

`scope` 参数是该函数最重要的参数之一。您可以将此参数设置为以下值：

-   `LIMITED`
    
    SQL 调优顾问基于统计检查、访问路径分析和 SQL 结构分析生成建议。不生成 SQL 配置文件建议。
    
-   `COMPREHENSIVE`
    
    SQL 调优顾问执行其在 limited 范围内执行的所有分析，外加 SQL 配置文件分析（SQL profiling）。
    

假设

本教程假设以下条件：

-   您希望以用户 `hr` 的身份进行调优，该用户具有 `ADVISOR` 权限。
    
-   您希望调优以下查询：
    
    ```
    SELECT /*+ ORDERED */ * 
    FROM   employees e, locations l, departments d
    WHERE  e.department_id = d.department_id 
    AND    l.location_id = d.location_id 
    AND    e.employee_id < :bnd;
    ```
    
-   您希望将绑定变量 `100` 传递给上述查询。
    
-   您希望 SQL 调优顾问执行 SQL 配置文件分析。
    
-   您希望任务运行时间不超过 60 秒。
    

要创建 SQL 调优任务：

1.  使用适当的权限将 SQL\*Plus 连接到数据库，然后运行 `DBMS_SQLTUNE.CREATE_TUNING_TASK` 函数。
    
    例如，执行以下 PL/SQL 程序：
    
    ```
    DECLARE
      my_task_name VARCHAR2(30);
      my_sqltext   CLOB;
    BEGIN
      my_sqltext := 'SELECT /*+ ORDERED */ * '                      ||
                    'FROM employees e, locations l, departments d ' ||
                    'WHERE e.department_id = d.department_id AND '  ||
                          'l.location_id = d.location_id AND '      ||
                          'e.employee_id < :bnd';
    
      my_task_name := DBMS_SQLTUNE.CREATE_TUNING_TASK (
              sql_text    => my_sqltext
    ,         bind_list   => sql_binds(anydata.ConvertNumber(100))
    ,         user_name   => 'HR'
    ,         scope       => 'COMPREHENSIVE'
    ,         time_limit  => 60
    ,         task_name   => 'STA_SPECIFIC_EMP_TASK'
    ,         description => 'Task to tune a query on a specified employee'
    );
    END;
    /
    ```
    
2.  可选：查询任务的状态。
    
    以下示例查询当前用户（在此示例中为 `hr`）拥有的所有任务的状态：
    
    ```
    COL TASK_ID FORMAT 999999
    COL TASK_NAME FORMAT a25
    COL STATUS_MESSAGE FORMAT a33
    
    SELECT TASK_ID, TASK_NAME, STATUS, STATUS_MESSAGE
    FROM   USER_ADVISOR_LOG;
    ```
    
    示例输出如下：
    
    ```
    TASK_ID TASK_NAME                 STATUS      STATUS_MESSAGE
    ------- ------------------------- ----------- --------------
        884 STA_SPECIFIC_EMP_TASK     INITIAL
    ```
    
    在上述输出中，`INITIAL` 状态表示任务尚未开始执行。
    


> 另请参阅：
> 
> 要了解 `DBMS_SQLTUNE.CREATE_TUNING_TASK` 函数，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68414)。

### 配置 SQL 调优任务

要在创建调优任务后更改其参数，请执行 `DBMS_SQLTUNE.SET_TUNING_TASK_PARAMETER` 函数。

本教程假设以下条件：

-   您希望使用已授予 `ADVISOR` 权限的用户帐户 `hr` 进行调优。
    
-   您希望调优在“[创建 SQL 调优任务](sql-tuning-advisor.zh.md)”中创建的 `STA_SPECIFIC_EMP_TASK`。
    
-   您希望将 SQL 调优任务可运行的最长时间更改为 300 秒。
    

要配置 SQL 调优任务：

1.  使用适当的权限将 SQL\*Plus 连接到数据库，然后运行 `DBMS_SQLTUNE.SET_TUNING_TASK_PARAMETER` 函数。
    
    例如，执行以下 PL/SQL 程序，将调优任务的时间限制更改为 300 秒：
    
    ```
    BEGIN
      DBMS_SQLTUNE.SET_TUNING_TASK_PARAMETER (
        task_name => 'STA_SPECIFIC_EMP_TASK'
    ,   parameter => 'TIME_LIMIT'
    ,   value     => 300
    );
    END;
    /
    ```
    
2.  可选：验证任务参数是否已更改。
    
    以下示例查询任务 `STA_SPECIFIC_EMP_TASK` 中所有已使用参数的值：
    
    ```
    COL PARAMETER_NAME FORMAT a25 
    COL VALUE FORMAT a15   
    
    SELECT PARAMETER_NAME, PARAMETER_VALUE AS "VALUE"
    FROM   USER_ADVISOR_PARAMETERS
    WHERE  TASK_NAME = 'STA_SPECIFIC_EMP_TASK'
    AND    PARAMETER_VALUE != 'UNUSED'
    ORDER BY PARAMETER_NAME;
    ```
    
    示例输出如下：
    
    ```
    PARAMETER_NAME            VALUE
    ------------------------- ---------------
    DAYS_TO_EXPIRE            30
    DEFAULT_EXECUTION_TYPE    TUNE SQL
    EXECUTION_DAYS_TO_EXPIRE  UNLIMITED
    JOURNALING                INFORMATION
    MODE                      COMPREHENSIVE
    SQL_LIMIT                 -1
    SQL_PERCENTAGE            1
    TARGET_OBJECTS            1
    TEST_EXECUTE              AUTO
    TIME_LIMIT                300
    ```
    

示例 25-8 使用数据库链接调优备用数据库工作负载

从 Oracle Database 12c 第 2 版（12.2）开始，您可以通过在 `database_link_to` 参数中指定数据库链接来调优备用数据库（standby database）工作负载。出于安全原因，Oracle 建议使用私有数据库链接。该链接必须由 `SYS` 拥有，并由特权用户访问。Oracle Database 包含一个名为 `SYS$UMF` 的默认特权用户。

以下程序在备用数据库上发出，演示了针对 `table1` 查询的示例 SQL 调优会话。`database_link_to` 参数指定从备用数据库到主数据库的数据库链接名称。

```
VARIABLE tname VARCHAR2(30);
VARIABLE query VARCHAR2(500);

EXEC :tname := 'my_task';
EXEC :query := 'SELECT /*+ FULL(t)*/ col1 FROM table1 t WHERE col1=9000';

BEGIN 
:tname := DBMS_SQLTUNE.CREATE_TUNING_TASK(
            sql_text         => :query
          , task_name        => :tname
          , database_link_to => 'lnk_to_pri' );
END;
/

EXEC DBMS_SQLTUNE.EXECUTE_TUNING_TASK(:tname);

SELECT DBMS_SQLTUNE.REPORT_TUNING_TASK(:tname) FROM DUAL;

BEGIN
  DBMS_SQLTUNE.ACCEPT_SQL_PROFILE(
    task_name        => :tname
,   name             => 'prof'
,   task_owner       => 'SYS'
,   replace          => TRUE
,   database_link_to => 'lnk_to_pri' );
END;
/
```

请注意，备用数据库不支持 `CREATE_TUNING_TASK` 的 `bind_list` 参数。

> 另请参阅：
> 
> -   “[Active Data Guard 数据库上的 SQL 调优](sql-tuning-advisor.zh.md)”
>     
> -   要了解如何在 Data Guard（数据卫士）环境中执行远程调优，请参阅 [Oracle Data Guard Concepts and Administration](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SBYDB-GUID-07CB190C-C248-4FF5-AB64-EAA9C6D42677)。
>     
> -   有关 `DBMS_SQLTUNE.SET_TUNING_TASK_PARAMETER` 的语法和语义，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68462)。

### 执行 SQL 调优任务

要执行 SQL 调优任务，请使用 `DBMS_SQLTUNE.EXECUTE_TUNING_TASK` 函数。最重要的参数是 `task_name`。

> 注意：
> 
> 您还可以使用 `EXECUTE_TUNING_TASK` API 执行自动调优任务 `SYS_AUTO_SQL_TUNING_TASK`。SQL 调优顾问会执行与自动运行时相同的分析和操作。

假设

本教程假设以下条件：

-   您希望以用户 `hr` 的身份进行调优，该用户具有 `ADVISOR` 权限。
    
-   您希望执行在“[创建 SQL 调优任务](sql-tuning-advisor.zh.md)”中创建的 `STA_SPECIFIC_EMP_TASK`。
    

要执行 SQL 调优任务：

1.  使用适当的权限将 SQL\*Plus 连接到数据库，然后运行 `DBMS_SQLTUNE.EXECUTE_TUNING_TASK` 函数。
    
    例如，执行以下 PL/SQL 程序：
    
    ```
    BEGIN
      DBMS_SQLTUNE.EXECUTE_TUNING_TASK(task_name=>'STA_SPECIFIC_EMP_TASK');
    END;
    /
    ```
    
2.  可选：查询任务的状态。
    
    以下示例查询当前用户（在此示例中为 `hr`）拥有的所有任务的状态：
    
    ```
    COL TASK_ID FORMAT 999999
    COL TASK_NAME FORMAT a25
    COL STATUS_MESSAGE FORMAT a33
    
    SELECT TASK_ID, TASK_NAME, STATUS, STATUS_MESSAGE
    FROM   USER_ADVISOR_LOG;
    ```
    
    示例输出如下：
    
    ```
    TASK_ID TASK_NAME                 STATUS      STATUS_MESSAGE
    ------- ------------------------- ----------- --------------
        884 STA_SPECIFIC_EMP_TASK     COMPLETED
    ```
    


> 另请参阅：
> 
> 有关 `DBMS_SQLTUNE.EXECUTE_TUNING_TASK` 函数的完整参考信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68424)。