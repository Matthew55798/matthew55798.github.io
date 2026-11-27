### SQL Tuning Advisor 操作

您可以自动或按需运行 SQL 调优顾问（SQL Tuning Advisor）。您也可以在本地或远程数据库上运行该顾问。

#### 自动与按需 SQL 调优

使用 `DBMS_AUTO_SQLTUNE` 将 SQL 调优顾问配置为自动运行，或使用 `DBMS_SQLTUNE` 按需运行。

调用方法的不同之处如下：

-   自动
    
    您可以配置 SQL 调优顾问在夜间系统维护窗口期间运行。当由 `AUTOTASK` 运行时，该顾问称为[自动 SQL 调优顾问](glossary.zh.md)，并执行[自动 SQL 调优](glossary.zh.md)。
    
-   按需
    
    在[按需 SQL 调优](glossary.zh.md)中，您在发现与 SQL 相关的性能问题后手动调用 SQL 调优顾问来诊断和修复这些问题。Oracle Enterprise Manager Cloud Control（Cloud Control）是按需调优 SQL 的首选界面，但您也可以使用 `DBMS_SQLTUNE` PL/SQL 包。
    

SQL 调优顾问使用自动调优优化器（Automatic Tuning Optimizer）执行其分析。这种优化之所以是"自动"的，是因为由优化器（optimizer）而非用户来分析 SQL。请勿将自动调优优化器与自动 SQL 调优混淆，在本文档中，自动 SQL 调优仅指由自动 SQL 调优任务所执行的工作。

> 另请参阅：
> 
> -   "[按需运行 SQL 调优顾问](sql-tuning-advisor.zh.md)"
>     
> -   "[管理自动 SQL 调优任务](sql-tuning-advisor.zh.md)"
>     
> -   有关 `DBMS_SQLTUNE` 的信息，请参阅 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS220)

#### 在 Active Data Guard 数据库上进行 SQL 调优

您既可以在主数据库中运行 SQL 调优顾问，也可以在 Data Guard 活动备用数据库（Data Guard Active Standby Database）中运行。在备用数据库中，被调优的 SQL 语句必须是在备用数据库中创建的，并且您需要使用数据库链接（database link）将调优详细信息和结果写入主数据库。

在最简单的情况下，SQL 调优顾问在单个数据库内接受输入、执行并存储结果。本地模式适用于可以接受 SQL 调优顾问执行所带来的性能开销的数据库。

在远程调优中，您在备用数据库上发出 SQL 调优顾问任务，以调优单个 SQL 语句。被调优的 SQL 语句必须是在主数据库上创建的。使用专用、安全的从备用数据库到主数据库的数据库链接来向主数据库写入数据和从主数据库读取数据。该链接是必需的，因为只读的备用数据库无法在本地写入 SQL 调优数据。

您可以通过在命令行上手动运行 `DBMS_SQLTUNE` 语句在备用数据库上进行远程调优。从 Oracle Database 19c 开始，您还可以在备用数据库上使用 Oracle Enterprise Manager Cloud Control 来创建和执行调优任务，并实施 SQL 配置文件（SQL profile）建议。

以下内容概述了在主数据库上调优备用数据库工作负载的一般设置。该技术需要从备用数据库到主数据库的数据库链接。

图 25-10 在主数据库上调优备用工作负载

![alt=图 25-10 的说明如下](.img/tgsql_tgsql_vm_098.png)  
["图 25-10 在主数据库上调优备用工作负载"的说明](img_text/tgsql_vm_098.md)

> 另请参阅：
> 
> -   "[配置 SQL 调优任务](sql-tuning-advisor.zh.md)"
>     
> -   有关如何在 Data Guard 环境中执行远程调优，请参阅 [Oracle Data Guard 概念和管理](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SBYDB-GUID-07CB190C-C248-4FF5-AB64-EAA9C6D42677)
>     
> -   有关 `DBMS_SQLTUNE` 的详细信息，请参阅 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-02C23DDE-6304-49E4-9DFC-EA39D44F943C)。

##### 使用 DBMS\_SQLTUNE 远程调优主数据库

如果您想在备用数据库上调优写在主数据库上的 SQL 语句，那么在备用数据库上，请在 `DBMS_SQLTUNE` 过程中指定 `database_link_to` 参数。默认情况下，`database_link_to` 参数为 null，这意味着调优是本地进行的。

`database_link_to` 参数必须指定专用数据库链接。该链接必须由 `SYS` 拥有，并由默认特权用户 `SYS$UMF` 访问。以下示例语句创建名为 `lnk_to_pri` 的链接：

```
CREATE DATABASE LINK lnk_to_pri CONNECT TO SYS$UMF IDENTIFIED BY password USING 'inst1';
```

下表说明了一次典型的远程调优会话。您在备用数据库上发出 SQL 调优语句。`DBMS_SQLTUNE` 使用数据库链接从主数据库获取数据，并将数据存储在主数据库中。

表 25-1 在备用数据库上使用 DBMS\_SQLTUNE 远程调优主数据库

| 步骤 | 在备用数据库上发出的语句 | 结果                                                                                                                                                                                                                                       |
| ---- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1    | `CREATE_TUNING_TASK`     | `DBMS_SQLTUNE` 使用从备用数据库到主数据库的数据库链接在主数据库中创建任务数据。                                                                                                                                                           |
| 2    | `EXECUTE_TUNING_TASK`    | `DBMS_SQLTUNE` 使用数据库链接读取存储在主数据库中的 SQL 调优顾问任务数据。调优分析在备用数据库上进行，但 `DBMS_SQLTUNE` 将结果远程写入主数据库。                                                                                            |
| 3    | `REPORT_TUNING_TASK`     | `DBMS_SQLTUNE` 使用数据库链接从主数据库读取 SQL 调优顾问报告数据，然后在备用数据库本地生成报告。                                                                                                                                          |
| 4    | `ACCEPT_SQL_PROFILE`     | `DBMS_SQLTUNE` 使用数据库链接将 SQL 配置文件数据远程写入主数据库。                                                                                                                                                                        |

##### 使用 Enterprise Manager Cloud Control 调优活动备用查询工作负载

先决条件

-   Enterprise Manager 必须被发现，并且必须连接到 Active Data Guard 备用数据库。
-   所使用的 SQL 调优语句必须是在主数据库上创建的。
-   必须在主数据库上为用户 `SYS$UMF` 创建指向主数据库的非公共数据库链接。在各种情况下，为了从 PDB 中的 Active Data Guard 备用数据库执行调优任务，必须为该 PDB 创建单独的数据库链接。例如：
    
    ```
    CREATE DATABASE LINK lnk_to_pri CONNECT TO SYS$UMF IDENTIFIED BY <password> USING \
    '(DESCRIPTION=(ADDRESS=(PROTOCOL=TCP)(HOST=<fully_qualified_hostname>)(PORT=<port_number>)) \
    (CONNECT_DATA=(SERVICE_NAME=<fully_qualified_service_name>)))';
    ```
    
    您在备用数据库上的 SQL 调优顾问中选择此数据库链接。
    
-   `SYS$UMF` 帐户必须解锁，且其密码必须设置为与数据库链接相同的密码。

> 注意：
> 
> 在本节的所有情况下，"备用"（standby）指的是 Active Data Guard 备用数据库。

> 另请参阅：
> 
> [Oracle Data Guard 概念和管理](https://docs.oracle.com/en/database/oracle/oracle-database/19/sbydb/introduction-to-oracle-data-guard-concepts.md)。

步骤

1.  以具有执行 `DBMS_SQLTUNE` 过程权限的用户（例如 `SYS` 用户）身份登录备用数据库。
2.  有多种不同的方式可以选择要调优的查询。从 Performance（性能）菜单中，其中一种方式是单击 Performance Hub（性能中心），然后选择 ASH Analytics（ASH 分析）。找到并选择该查询，然后单击 Tune SQL（调优 SQL）将该查询带入 SQL 调优顾问。![alt=sql_advisor_from_standbyem.png 的说明如下](.img/tgsql_sql_advisor_from_standbyem.png)  
    [插图 sql\_advisor\_from\_standbyem.png 的说明](img_text/sql_advisor_from_standbyem.md)
    
    > 注意：
    > 
    > 上面显示的 Database Link（数据库链接）字段仅出现在备用数据库上的 SQL 调优顾问中。在主数据库上看不到该字段。
    
3.  您可以接受默认的调优任务名称，也可以更改它。默认名称中包含一个 " `_STDBY_`" 片段，以便您区分在备用数据库上创建的任务与在主数据库上创建的任务。如果更改名称，请务必为其指定一个能表明该任务是从备用数据库创建的名称。
4.  在 Database Link（数据库链接）字段中，选择指向主数据库的数据库链接。该链接必须是 `SYS$UMF` 链接。
5.  单击 Submit（提交）。
6.  任务完成后，将显示 SQL Tuning Result Summary（SQL 调优结果摘要）页面。查看结果后，单击 SQL Profile（SQL 配置文件）。（请参阅本主题末尾的"查看 SQL 调优任务的结果"，其中显示了一个结果摘要示例。）
7.  在 SQL Result Details（SQL 结果详细信息）页面上，单击 View Recommendations（查看建议）。
8.  在 Recommendation for SQL <ID name\>（针对 SQL <ID name\> 的建议）页面上，单击 Implement（实施）。
9.  在 Confirmation（确认）页面上，单击 Yes（是）。（如果您希望这影响到具有不同值的相同 SQL，则可以选择使用强制匹配（forced matching）来实施新的配置文件）。

> 注意：
> 
> 您可以通过导航到 Advisors Home（顾问主页）访问之前创建的 SQL 调优任务。在那里，您可以查看在主数据库和备用数据库上创建的所有任务。您可以为从备用数据库创建的调优任务选择并实施 SQL Profile（SQL 配置文件）建议。

从 Active Data Guard 备用数据库使用 SQL 调优顾问的限制

-   您只能为在备用数据库上创建的任务实施 SQL Profile（SQL 配置文件）建议。（这就是为什么任务名称中包含某种表明其是在备用数据库上创建的标识非常重要。）
-   您不能为 `SYS_AUTO_SQL_TUNING_TASK` 或任何其他从主数据库创建的任务实施建议。
-   您不能收集优化器统计信息（optimizer statistics）。
-   您不能实施索引建议。
-   一个调优任务只能调优单个 SQL 语句（不能调优 SQL 调优集（SQL tuning set））。

下图显示了 Advisors Home（顾问主页）的 Advisor Tasks（顾问任务）部分。默认情况下，用户创建的任务名称中包含"\_STDBY\_"，如该列表所示。名称中不包含该片段的任务被假定为从主数据库创建的任务。不能从备用数据库实施这些任务的 SQL Profile（SQL 配置文件）建议。SYS\_AUTO\_SQL\_TUNING\_TASK 也不能从备用数据库实施。

![alt=sql_advisor_home2.png 的说明如下](.img/tgsql_sql_advisor_home2.png)  
[插图 sql\_advisor\_home2.png 的说明](img_text/sql_advisor_home2.md)

查看 SQL 调优任务的结果

SQL 调优任务完成后，以及当您从 Advisor Central（顾问中心）页面选择调优任务时，都会显示 SQL Tuning Task Result Summary（SQL 调优任务结果摘要）。

在 Active Data Guard 备用数据库上，您可以查看在同一备用数据库上执行的已完成 SQL 调优任务的结果摘要。您可以单击 SQL Profiles（SQL 配置文件）视图并实施推荐的 SQL 配置文件。Index（索引）和 Statistics（统计信息）链接只能查看。

## 管理自动 SQL 调优任务

当您的目标是主动识别 SQL 性能问题时，将 SQL 调优顾问配置为自动化任务是一种简单的解决方案。该任务处理来自 AWR 的符合调优候选条件的选定高负载 SQL 语句。

> 另请参阅：
> 
> 有关自动化维护任务的更多信息，请参阅 [Oracle Database 管理员指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN12331)

### 关于自动 SQL 调优任务

默认情况下，自动 SQL 调优任务在夜间维护窗口中运行。

> 另请参阅：
> 
> 有关自动维护任务的更多信息，请参阅 [Oracle Database 管理员指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-7F7C805E-BA64-43A5-9A09-FC259FFA9AA8)

#### 自动 SQL 调优的目的

配置自动 SQL 调优而不是手动调优可以降低成本并提高可管理性。

许多 DBA 没有时间进行 SQL 调优所需的密集分析。即使有时间，SQL 调优也涉及多个手动步骤。由于在任意一天都可能有多个不同的 SQL 语句处于高负载状态，DBA 可能需要花费大量精力来监控和调优它们。

自动 SQL 调优任务不处理以下类型的 SQL：

-   临时（ad hoc）SQL 语句或一周内不重复的 SQL 语句
    
-   并行查询
    
-   应用 SQL 配置文件后运行时间过长的查询，以至于 SQL 调优顾问无法实际测试其执行
    
-   递归 SQL
    

您可以按需运行 SQL 调优顾问来调优上述类型的 SQL 语句。

#### 自动 SQL 调优概念

Oracle 调度程序（Oracle Scheduler）使用自动化维护任务基础设施（称为 AutoTask）来调度任务自动运行。

默认情况下，自动 SQL 调优任务在夜间维护窗口中最多运行一小时。您可以自定义维护窗口的属性，包括开始和结束时间、频率以及一周中的某些天。

> 另请参阅：
> 
> -   有关 Oracle 调度程序的信息，请参阅 [Oracle Database 管理员指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN033)
>     
> -   有关 `DBMS_AUTO_TASK_ADMIN` 的信息，请参阅 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS032)

#### SQL 调优顾问的命令行界面

在命令行上，您可以使用 PL/SQL 包来执行 SQL 调优任务。

下表描述了最相关的包。

表 25-2 SQL 调优顾问包

| 包                      | 说明                                                                                                                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `DBMS_AUTO_SQLTUNE`    | 使您能够运行 SQL 调优顾问、管理 SQL 配置文件、管理 SQL 调优集（SQL tuning set），并执行实时 SQL 性能监控。要使用此 API，您必须具有 `ADVISOR` 权限。                                      |
| `DBMS_AUTO_TASK_ADMIN` | 提供 `AUTOTASK` 的接口。您可以使用此接口启用和禁用自动 SQL 调优任务。                                                                                                                     |

> 另请参阅：
> 
> 有关 `DBMS_SQLTUNE` 和 `DBMS_AUTO_TASK_ADMIN` 的信息，请参阅 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS150)

#### 自动 SQL 调优的基本任务

本节介绍将 SQL 调优顾问作为自动任务运行的基本任务。

下图显示了基本工作流程。

图 25-11 自动 SQL 调优 API

![alt=图 25-11 的说明如下](.img/tgsql_tgsql_vm_026.png)  
["图 25-11 自动 SQL 调优 API"的说明](img_text/tgsql_vm_026.md)

如[图 25-12](sql-tuning-advisor.zh.md)所示，基本过程如下：

1.  启用自动 SQL 调优任务。
    
    请参阅"[启用和禁用自动 SQL 调优任务](sql-tuning-advisor.zh.md)"。
    
2.  可选地，配置自动 SQL 调优任务。
    
    请参阅"[配置自动 SQL 调优任务](sql-tuning-advisor.zh.md)"。
    
3.  显示自动 SQL 调优任务的结果。
    
    请参阅"[查看自动 SQL 调优报告](sql-tuning-advisor.zh.md)"。
    
4.  禁用自动 SQL 调优任务。
    
    请参阅"[启用和禁用自动 SQL 调优任务](sql-tuning-advisor.zh.md)"。
    

### 启用和禁用自动 SQL 调优任务

您可以使用 Cloud Control（首选）或命令行界面启用或禁用自动 SQL 调优任务。

#### 使用 Cloud Control 启用和禁用自动 SQL 调优任务

您可以使用 Cloud Control 启用和禁用所有自动维护任务，包括自动 SQL 调优任务。

要使用 Cloud Control 启用或禁用自动 SQL 调优任务：

1.  使用相应的凭据登录 Cloud Control。
    
2.  在 Targets（目标）菜单下，选择 Databases（数据库）。
    
3.  在数据库目标列表中，选择要管理的 Oracle Database 实例的目标。
    
4.  如果提示输入数据库凭据，请输入执行您要执行的任务所需的最少凭据。
    
5.  从 Administration（管理）菜单中选择 Oracle Scheduler（Oracle 调度程序），然后选择 Automated Maintenance Tasks（自动维护任务）。
    
    将显示 Automated Maintenance Tasks（自动维护任务）页面。
    
    此页面显示预定义的任务。您可以通过单击相应的链接访问每个任务，以获取有关该任务的更多信息。
    
6.  单击 Automatic SQL Tuning（自动 SQL 调优）。
    
    将显示 Automatic SQL Tuning Result Summary（自动 SQL 调优结果摘要）页面。
    
    Task Status（任务状态）部分显示自动 SQL 调优任务是已启用还是已禁用。在下图中，该任务处于禁用状态：
    
    ![alt=sta_task_status_disabled.gif 的说明如下](.img/tgsql_sta_task_status_disabled.gif)  
    [插图 sta\_task\_status\_disabled.gif 的说明](img_text/sta_task_status_disabled.md)
    
7.  在 Automatic SQL Tuning（自动 SQL 调优）中，单击 Configure（配置）。
    
    将显示 Automated Maintenance Tasks Configuration（自动维护任务配置）页面。
    
    ![alt=sta_maint_task_config.gif 的说明如下](.img/tgsql_sta_maint_task_config.gif)  
    [插图 sta\_maint\_task\_config.gif 的说明](img_text/sta_maint_task_config.md)
    
    默认情况下，自动 SQL 调优在 `MAINTENANCE_WINDOW_GROUP` 中的所有预定义维护窗口中执行。
    
8.  执行以下步骤：
    
    1.  在 Automatic SQL Tuning（自动 SQL 调优）的 Task Settings（任务设置）中，选择 Enabled（已启用）或 Disabled（已禁用）来启用或禁用自动任务。
        
    2.  要在一周中的特定天数禁用自动 SQL 调优，请选中窗口名称旁边相应的复选框。
        
    3.  要更改窗口的特征，请单击 Edit Window Group（编辑窗口组）。
        
    4.  单击 Apply（应用）。
        

#### 从命令行启用和禁用自动 SQL 调优任务

如果您不使用 Cloud Control 来启用和禁用自动 SQL 调优任务，则必须使用命令行。

您有以下选项：

-   在 `DBMS_AUTO_TASK_ADMIN` PL/SQL 包中运行 `ENABLE` 或 `DISABLE` 过程。
    
    该包是推荐使用的命令行技术。对于 `ENABLE` 和 `DISABLE` 过程，您都可以使用 `window_name` 参数指定特定的维护窗口。
    
-   将 `STATISTICS_LEVEL` 初始化参数设置为 `BASIC`，以禁用所有顾问（advisor）和统计信息的收集，包括自动 SQL 调优顾问。
    
    由于监控和许多自动功能将被禁用，Oracle 强烈建议您不要将 `STATISTICS_LEVEL` 设置为 `BASIC`。
    

要使用 DBMS\_AUTO\_TASK\_ADMIN 启用或禁用自动 SQL 调优：

1.  使用管理员权限将 SQL\*Plus 连接到数据库，然后执行以下操作之一：
    
    -   要启用自动任务，请执行以下 PL/SQL 块：
        
        ```
        BEGIN
          DBMS_AUTO_TASK_ADMIN.ENABLE (
            client_name => 'sql tuning advisor'
        ,   operation   => NULL
        ,   window_name => NULL
        );
        END;
        /
        ```
        
    -   要禁用自动任务，请执行以下 PL/SQL 块：
        
        ```
        BEGIN
          DBMS_AUTO_TASK_ADMIN.DISABLE (
            client_name => 'sql tuning advisor'
        ,   operation   => NULL
        ,   window_name => NULL
        );
        END;
        /
        ```
        
2.  查询数据字典以确认更改。
    
    例如，如下所示查询 `DBA_AUTOTASK_CLIENT`（包含示例输出）：
    
    ```
    COL CLIENT_NAME FORMAT a20
    
    SELECT CLIENT_NAME, STATUS
    FROM   DBA_AUTOTASK_CLIENT
    WHERE  CLIENT_NAME = 'sql tuning advisor';
     
    CLIENT_NAME          STATUS
    -------------------- --------
    sql tuning advisor   ENABLED
    ```
    

要禁用所有顾问和统计信息的收集：

1.  使用管理员权限将 SQL\*Plus 连接到数据库，然后查询当前的统计信息级别设置。
    
    以下 SQL\*Plus 命令显示 `STATISTICS_LEVEL` 设置为 `ALL`：
    
    ```
    sys@PROD> SHOW PARAMETER statistics_level
     
    NAME                                 TYPE        VALUE
    ------------------------------------ ----------- -----
    statistics_level                     string      ALL
    ```
    
2.  如下所示将 `STATISTICS_LEVEL` 设置为 `BASIC`：
    
    ```
    sys@PROD> ALTER SYSTEM SET STATISTICS_LEVEL ='BASIC';
     
    System altered.
    ```
    

> 另请参阅：
> 
> 有关完整的参考信息，请参阅 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS032)

### 配置自动 SQL 调优任务

您可以使用 Cloud Control 或命令行配置自动 SQL 调优任务。

#### 使用 Cloud Control 配置自动 SQL 调优任务

您可以使用 Cloud Control 启用和禁用所有自动维护任务，包括自动 SQL 调优任务。您必须以 `SYS` 身份执行该操作，或对 PL/SQL 包 `DBMS_AUTO_SQLTUNE` 具有 `EXECUTE` 权限。

要使用 Cloud Control 配置自动 SQL 调优任务：

1.  使用相应的凭据登录 Cloud Control。
    
2.  在 Targets（目标）菜单下，选择 Databases（数据库）。
    
3.  在数据库目标列表中，选择要管理的 Oracle Database 实例的目标。
    
4.  如果提示输入数据库凭据，请输入执行您要执行的任务所需的最少凭据。
    
5.  从 Administration（管理）菜单中，单击 Oracle Scheduler（Oracle 调度程序），然后选择 Automated Maintenance Tasks（自动维护任务）。
    
    将显示 Automated Maintenance Tasks（自动维护任务）页面。
    
    此页面显示预定义的任务。您可以通过单击相应的链接访问每个任务，以获取有关任务本身的更多信息。
    
6.  单击 Automatic SQL Tuning（自动 SQL 调优）。
    
    将显示 Automatic SQL Tuning Result Summary（自动 SQL 调优结果摘要）页面。
    
7.  在 Task Settings（任务设置）下，单击 Automatic SQL Tuning（自动 SQL 调优）（`SYS_AUTO_SQL_TUNING_TASK`）旁边的 Configure（配置）。
    
    将显示 Automated Maintenance Tasks Configuration（自动维护任务配置）页面。
    
8.  在 Task Settings（任务设置）下，单击 Automatic SQL Tuning（自动 SQL 调优）旁边的 Configure（配置）。
    
    将显示 Automatic SQL Tuning Settings（自动 SQL 调优设置）页面。
    
    ![alt=auto_sql_tuning_settings.gif 的说明如下](.img/tgsql_auto_sql_tuning_settings.gif)  
    [插图 auto\_sql\_tuning\_settings.gif 的说明](img_text/auto_sql_tuning_settings.md)
    
9.  进行所需的更改，然后单击 Apply（应用）。
    

#### 使用命令行配置自动 SQL 调优任务

`DBMS_AUTO_SQLTUNE` 包使您能够通过使用 `SET_AUTO_TUNING_TASK_PARAMETER` 过程指定任务参数来配置自动 SQL 调优。

由于该任务归 `SYS` 所有，因此只有 `SYS` 可以设置任务参数。

`ACCEPT_SQL_PROFILE` 调优任务参数指定是自动实施 SQL 配置文件（`true`）还是需要用户干预（`false`）。默认值为 `AUTO`，表示如果至少存在一个带 SQL 配置文件的 SQL 语句，则为 `true`；如果不满足此条件，则为 `false`。

> 注意：
> 
> 当启用自动实施时，顾问仅实施创建 SQL 配置文件的建议。诸如创建新索引、收集优化器统计信息和创建 SQL 计划基线（SQL plan baseline）之类的建议不会自动实施。

假设

本教程假设如下：

-   您希望数据库自动实施 SQL 配置文件，但每次执行实施不超过 50 个 SQL 配置文件，且数据库中总共不超过 50 个配置文件。
    
-   您希望任务在每次执行 1200 秒后超时。
    

要设置自动 SQL 调优任务参数：

1.  使用相应的权限将 SQL\*Plus 连接到数据库，然后可选地查询当前的任务设置。
    
    例如，使用管理员权限将 SQL\*Plus 连接到数据库并执行以下查询：
    
    ```
    COL PARAMETER_NAME FORMAT a25 
    COL VALUE FORMAT a10   
    
    SELECT PARAMETER_NAME, PARAMETER_VALUE AS "VALUE"
    FROM   DBA_ADVISOR_PARAMETERS
    WHERE  ( (TASK_NAME = 'SYS_AUTO_SQL_TUNING_TASK') AND
             ( (PARAMETER_NAME LIKE '%PROFILE%') OR 
               (PARAMETER_NAME = 'LOCAL_TIME_LIMIT') OR
               (PARAMETER_NAME = 'EXECUTION_DAYS_TO_EXPIRE') ) );
    ```
    
    示例输出如下所示：
    
    ```
    PARAMETER_NAME            VALUE
    ------------------------- ----------
    EXECUTION_DAYS_TO_EXPIRE  30
    LOCAL_TIME_LIMIT          1000
    ACCEPT_SQL_PROFILES       FALSE
    MAX_SQL_PROFILES_PER_EXEC 20
    MAX_AUTO_SQL_PROFILES     10000
    ```
    
2.  使用以下形式的 PL/SQL 代码设置参数：
    
    ```
    BEGIN
      DBMS_SQLTUNE.SET_TUNING_TASK_PARAMETER (
        task_name => 'SYS_AUTO_SQL_TUNING_TASK'
    ,   parameter => parameter_name
    ,   value     => value
    );
    END;
    /
    ```
    

示例 25-3 设置 SQL 调优任务参数

以下 PL/SQL 块将时间限制设置为 20 分钟，同时自动实施 SQL 配置文件并为这些配置文件设置限制：

```
BEGIN
  DBMS_SQLTUNE.SET_TUNING_TASK_PARAMETER('SYS_AUTO_SQL_TUNING_TASK',
    'LOCAL_TIME_LIMIT', 1200);
  DBMS_SQLTUNE.SET_TUNING_TASK_PARAMETER('SYS_AUTO_SQL_TUNING_TASK',
    'ACCEPT_SQL_PROFILES', 'true');
  DBMS_SQLTUNE.SET_TUNING_TASK_PARAMETER('SYS_AUTO_SQL_TUNING_TASK',
    'MAX_SQL_PROFILES_PER_EXEC', 50);
  DBMS_SQLTUNE.SET_TUNING_TASK_PARAMETER('SYS_AUTO_SQL_TUNING_TASK',
    'MAX_AUTO_SQL_PROFILES', 10002);
END;
/
```

> 另请参阅：
> 
> 有关 `DBMS_AUTO_SQLTUNE` 的完整参考信息，请参阅 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68398)