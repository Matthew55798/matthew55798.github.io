# 29 SQL 计划基线管理

本章介绍使用 `DBMS_SPM` 包进行 SQL 计划管理（SQL plan management）的相关概念和任务。

> 另请参阅：
> 
> -   "[将存储大纲迁移到 SQL 计划基线](migrating-stored-outlines.zh.md)"
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-D6EC284C-053D-417D-B887-94422BCB4E3A)，以了解有关 `DBMS_SPM` 的更多信息

## 关于 SQL 计划基线管理

本主题介绍 SQL 计划管理可用的界面和基本任务。

### SQL 计划管理的用户界面

您可以通过 Cloud Control 或命令行访问 `DBMS_SPM` 包。

#### 在 Cloud Control 中访问 SQL 计划基线页面

Cloud Control 中的 SQL Plan Control（SQL 计划控制）页面是一个图形用户界面（GUI），用于显示有关 SQL 配置文件（SQL profile）、SQL 补丁（SQL patch）和 SQL 计划基线的信息。

要访问 SQL 计划基线页面：

1.  使用适当的凭据登录 Cloud Control。
    
2.  在 Targets（目标）菜单下，选择 Databases（数据库）。
    
3.  在数据库目标列表中，选择要管理的 Oracle Database 实例对应的目标。
    
4.  如果系统提示输入数据库凭据，则输入要执行的任务所需的最少凭据。
    
5.  在 Performance（性能）菜单中，选择 SQL，然后选择 SQL Plan Control（SQL 计划控制）。
    
    SQL Plan Control 页面随即出现。
    
6.  单击 Files（文件）以查看 SQL Plan Baseline（SQL 计划基线）子页面，如[图 29-1](managing-sql-plan-baselines.zh.md)所示。
    
    图 29-1 SQL 计划基线子页面
    
    ![alt=图 29-1 的说明如下](.img/tgsql_sql_plan_control.gif)  
    [“图 29-1 SQL 计划基线子页面”的说明](img_text/sql_plan_control.zh.md)
    
    您可以在该页面或通过该页面访问的页面中执行大多数 SQL 计划管理任务。
    

> 另请参阅：
> 
> -   Cloud Control 上下文相关联机帮助，了解 SQL Plan Baseline 子页面上的选项
>     
> -   "[管理 SPM 演进顾问任务](managing-sql-plan-baselines.zh.md)"

#### DBMS\_SPM 包

在命令行中，使用 `DBMS_SPM` 和 `DBMS_XPLAN` PL/SQL 包来执行大多数 SQL 计划管理任务。

下表描述了用于创建、删除和加载 SQL 计划基线的最相关的 `DBMS_SPM` 过程和函数。

表 29-1 DBMS\_SPM 过程和函数

| 过程或函数                  | 说明                                                                                                                        |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `CONFIGURE`                 | 此过程以名称/值格式更改 SMB（SQL 管理库）的配置选项。                                                                        |
| `CREATE_STGTAB_BASELINE`    | 此过程创建一个中转表（staging table），使您能够将 SQL 计划基线从一个数据库传输到另一个数据库。                               |
| `DROP_SQL_PLAN_BASELINE`    | 此函数删除计划基线中的部分或全部计划。                                                                                      |
| `LOAD_PLANS_FROM_CURSOR_CACHE` | 此函数将共享 SQL 区（shared SQL area，也称为游标缓存）中的计划加载到 SQL 计划基线中。                                      |
| `LOAD_PLANS_FROM_SQLSET`    | 此函数将 SQL 调优集（STS）中的计划加载到 SQL 计划基线中。                                                                   |
| `LOAD_PLANS_FROM_AWR`       | 此函数将自动工作负载仓库（AWR）中的计划加载到 SQL 计划基线中。                                                              |
| `PACK_STGTAB_BASELINE`      | 此函数打包 SQL 计划基线，即将其从 SMB 复制到中转表中。                                                                      |
| `UNPACK_STGTAB_BASELINE`    | 此函数解包 SQL 计划基线，即将 SQL 计划基线从中转表复制到 SMB 中。                                                           |

此外，您可以使用 `DBMS_XPLAN.DISPLAY_SQL_PLAN_BASELINE` 显示由 SQL 句柄标识的 SQL 语句的一个或多个执行计划。

> 另请参阅：
> 
> -   "[关于 DBMS\_SPM 演进函数](managing-sql-plan-baselines.zh.md)"介绍了与 SQL 计划演进相关的函数。
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS150)，了解 `DBMS_SPM` 和 `DBMS_XPLAN` 包

### SQL 计划管理中的基本任务

本主题介绍使用 SQL 计划管理防止性能回退并让优化器（optimizer）考虑新执行计划的基本任务。

任务如下：

-   设置初始化参数，以控制数据库是否捕获和使用 SQL 计划基线，以及是否演进新计划。
    
    请参阅"[配置 SQL 计划管理](managing-sql-plan-baselines.zh.md)"。
    
-   显示 SQL 计划基线中的计划。
    
    请参阅"[显示 SQL 计划基线中的计划](managing-sql-plan-baselines.zh.md)"。
    
-   手动将计划加载到 SQL 计划基线中。
    
    从 AWR、SQL 调优集、共享 SQL 区、中转表或存储大纲中加载计划。
    
    请参阅"[加载 SQL 计划基线](managing-sql-plan-baselines.zh.md)"。
    
-   手动将计划演进到 SQL 计划基线中。
    
    使用 PL/SQL 验证指定计划的性能并将其添加到计划基线中。
    
    请参阅"[手动演进 SQL 计划基线](managing-sql-plan-baselines.zh.md)"。
    
-   删除 SQL 计划基线中的全部或部分计划。
    
    请参阅"[删除 SQL 计划基线](managing-sql-plan-baselines.zh.md)"。
    
-   管理 SMB。
    
    修改磁盘空间限制并更改计划保留策略的期限。
    
    请参阅"[管理 SQL 管理库](managing-sql-plan-baselines.zh.md)"。
    
-   将存储大纲迁移到 SQL 计划基线。
    
    请参阅"[将存储大纲迁移到 SQL 计划基线](migrating-stored-outlines.zh.md)"。
    

## 配置 SQL 计划管理

您可以配置 SQL 计划基线的捕获和使用，以及 SPM 演进顾问（SPM Evolve Advisor）任务。

### 配置 SQL 计划基线的捕获和使用

您可以使用初始化参数 `OPTIMIZER_CAPTURE_SQL_PLAN_BASELINES` 和 `OPTIMIZER_USE_SQL_PLAN_BASELINES` 控制 SQL 计划管理。

默认值如下：

-   `OPTIMIZER_CAPTURE_SQL_PLAN_BASELINES=false`
    
    对于计划历史中尚不存在的任何可重复 SQL 语句，数据库不会自动为该语句创建初始 SQL 计划基线。
    
    如果 `OPTIMIZER_CAPTURE_SQL_PLAN_BASELINES=true`，则可以使用 `DBMS_SPM.CONFIGURE` 过程配置过滤器，以确定哪些语句符合计划捕获条件。默认情况下，未配置任何过滤器，这意味着所有可重复语句都符合计划捕获条件。
    
-   `OPTIMIZER_USE_SQL_PLAN_BASELINES=true`
    
    对于任何具有现有 SQL 计划基线的 SQL 语句，数据库会自动将新计划作为未接受的计划添加到 SQL 计划基线中。
    

> 说明：
> 
> 上述参数的设置彼此独立。例如，如果 `OPTIMIZER_CAPTURE_SQL_PLAN_BASELINES` 为 `true`，则即使 `OPTIMIZER_USE_SQL_PLAN_BASELINES` 为 `false`，数据库也会为新语句创建初始计划基线。

如果默认行为符合您的预期，则可以跳过本节。

以下各节介绍如何从命令行更改默认参数设置。如果使用 Cloud Control，则可以在 SQL 计划基线子页面中设置这些参数。

> 另请参阅：
> 
> -   "[图 29-1](managing-sql-plan-baselines.zh.md)"
>     
> -   "[自动初始计划捕获](overview-of-sql-plan-management.zh.md)"
>     
> -   "[计划选择](overview-of-sql-plan-management.zh.md)"

#### 为 SQL 计划管理启用自动初始计划捕获

将初始化参数 `OPTIMIZER_CAPTURE_SQL_PLAN_BASELINES` 设置为 `true` 后，数据库即会自动为计划历史中尚不存在的任何符合条件的 SQL 语句创建初始 SQL 计划基线，无需其他操作。

默认情况下，数据库认为所有可重复 SQL 语句都符合捕获条件，但以下情况除外：

-   未指定 `AS SELECT` 子句的 `CREATE TABLE`
    
-   `DROP TABLE`
    
-   `INSERT INTO ... VALUES`
    

> 注意：
> 
> 默认情况下，启用自动基线捕获后，数据库会为每个符合条件的可重复语句创建 SQL 计划基线，包括所有递归 SQL 和监控 SQL。因此，自动捕获可能会导致创建极其大量的计划基线。要限制符合计划基线条件的语句，请使用 `DBMS_SPM.CONFIGURE` 过程配置过滤器。

`OPTIMIZER_CAPTURE_SQL_PLAN_BASELINES` 参数不控制将新发现的计划自动添加到先前创建的 SQL 计划基线。

要为 SQL 计划管理启用自动初始计划捕获：

1.  在 SQL\*Plus 中，使用必要的权限登录数据库。
    
2.  显示 SQL 计划管理的当前设置。
    
    例如，使用管理员权限将 SQL\*Plus 连接到数据库并执行以下命令（包含示例输出）：
    
    ```
    SHOW PARAMETER SQL_PLAN
    ```
    
    以下示例输出显示自动初始计划捕获已禁用：
    
    ```
    NAME                                 TYPE        VALUE
    ------------------------------------ ----------- -----
    optimizer_capture_sql_plan_baselines boolean     FALSE
    optimizer_use_sql_plan_baselines     boolean     TRUE
    ```
    
    如果参数的设置符合您的预期，则可以跳过其余步骤。
    
3.  要启用对可重复 SQL 语句的自动识别并为这些语句生成 SQL 计划基线，请输入以下语句：
    
    ```
    ALTER SYSTEM SET OPTIMIZER_CAPTURE_SQL_PLAN_BASELINES=true;
    ```
    

> 另请参阅：
> 
> [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-A562069E-BD44-4ABB-A987-0A13078F4E90)，了解有关 `OPTIMIZER_CAPTURE_SQL_PLAN_BASELINES` 的更多信息

#### 配置自动计划捕获的过滤器

如果 `OPTIMIZER_CAPTURE_SQL_PLAN_BASELINES=true`，则可以使用 `DBMS_SPM.CONFIGURE` 过程为可重复语句创建**自动捕获过滤器**。

自动过滤器使您能够只捕获所需的语句，并排除非关键语句。此技术可节省 `SYSAUX` 表空间中的空间。

下表描述了 `DBMS_SPM.CONFIGURE` 过程的相关参数。

表 29-2 DBMS\_SPM.CONFIGURE 参数

| 参数               | 说明                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `parameter_name`   | 自动捕获的过滤器类型。可能的值有 `AUTO_CAPTURE_SQL_TEXT`、`AUTO_CAPTURE_PARSING_SCHEMA_NAME`、`AUTO_CAPTURE_MODULE` 和 `AUTO_CAPTURE_ACTION`。                                                                                                                                                                                                                                                                                                                                            |
| `parameter_value`  | 自动捕获过滤器的搜索条件。当 `parameter_name` 设置为 `AUTO_CAPTURE_SQL_TEXT` 时，搜索模式取决于 `allow` 设置：-   `LIKE` 当 `allow=>true` 时，参数使用此模式。-   `NOT LIKE` 当 `allow=>false` 时，参数使用此模式。对于所有其他非空的 `parameter_name` 值，搜索模式取决于 `allow` 设置：-   `=` 当 `allow=>true` 时，参数使用此模式。-   `<>` 当 `allow=>false` 时，参数使用此模式。空值会完全删除 `parameter_name` 的过滤器。 |
| `allow`            | 是包含（`true`）还是排除（`false`）匹配的 SQL 语句和计划。如果为 null，则过程会忽略指定的参数。                                                                                                                                                                                                                                                                                                                                                                                        |

您可以配置多个不同类型的参数。此外，还可以在单独的语句中为同一参数指定多个值，数据库会将这些值合并。这些设置是累加的：一个参数设置不会覆盖先前的设置。例如，以下过滤器会捕获解析模式 `SYS` 或 `SYSTEM` 中的 SQL：

```
EXEC DBMS_SPM.CONFIGURE('AUTO_CAPTURE_PARSING_SCHEMA_NAME','SYS',true);
EXEC DBMS_SPM.CONFIGURE('AUTO_CAPTURE_PARSING_SCHEMA_NAME','SYSTEM',true);
```

但是，不能在同一个过程中为同一参数配置多个值。例如，不能为 `AUTO_CAPTURE_SQL_TEXT` 指定多个 SQL 文本字符串。

`DBA_SQL_MANAGEMENT_CONFIG` 视图显示当前的参数值。

本教程假定以下情况：

-   初始化参数 `OPTIMIZER_CAPTURE_SQL_PLAN_BASELINES` 设置为 `true`。
    
-   您希望只有 `sh` 模式中解析的语句符合基线条件。
    
-   您希望排除包含文本 `TEST_ONLY` 的语句。
    

要过滤掉除 sh 模式中解析的语句之外的所有语句：

1.  使用适当的权限将 SQL\*Plus 连接到数据库。
    
2.  要删除解析模式和 SQL 文本的任何现有过滤器，请执行以下 PL/SQL 程序：
    
    ```
    EXEC DBMS_SPM.CONFIGURE('AUTO_CAPTURE_PARSING_SCHEMA_NAME',null,true);
    EXEC DBMS_SPM.CONFIGURE('AUTO_CAPTURE_SQL_TEXT',null,true);
    ```
    
3.  仅将 `sh` 模式中解析的语句纳入自动捕获的考虑范围：
    
    ```
    EXEC DBMS_SPM.CONFIGURE('AUTO_CAPTURE_PARSING_SCHEMA_NAME','sh',true);
    ```
    
4.  将包含文本 `TEST_ONLY` 的任何语句排除在自动捕获的考虑范围之外：
    
    ```
    EXEC DBMS_SPM.CONFIGURE('AUTO_CAPTURE_SQL_TEXT','%TEST_ONLY%',false);
    ```
    
5.  可选：要确认过滤器，请查询 `DBA_SQL_MANAGEMENT_CONFIG`。
    
    例如，使用以下查询（包含示例输出）：
    
    ```
    COL PARAMETER_NAME FORMAT a32
    COL PARAMETER_VALUE FORMAT a32
    
    SELECT PARAMETER_NAME, PARAMETER_VALUE 
    FROM   DBA_SQL_MANAGEMENT_CONFIG 
    WHERE  PARAMETER_NAME LIKE '%AUTO%';
    
    PARAMETER_NAME                   PARAMETER_VALUE
    -------------------------------- --------------------------------
    AUTO_CAPTURE_PARSING_SCHEMA_NAME parsing_schema IN (SH)
    AUTO_CAPTURE_MODULE
    AUTO_CAPTURE_ACTION
    AUTO_CAPTURE_SQL_TEXT            (sql_text NOT LIKE %TEST_ONLY%)
    ```
    

> 另请参阅：
> 
> -   "[自动初始计划捕获](overview-of-sql-plan-management.zh.md)"
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-D855D4B9-D071-4BB2-A554-38479867DE76)，了解有关 `DBMS_SPM.CONFIGURE` 过程的更多信息
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-4E9C3D2A-93B8-49C5-9169-C54A9EB7431C)，了解有关 `DBA_SQL_MANAGEMENT_CONFIG` 视图的更多信息

#### 禁用所有 SQL 计划基线

当将初始化参数 `OPTIMIZER_USE_SQL_PLAN_BASELINES` 设置为 `false` 时，数据库将不使用数据库中的任何计划基线。

通常，您可能希望禁用一两个计划基线，而不是全部禁用。一个可能的用例是测试 SQL 计划管理的优势。

要禁用数据库中的所有 SQL 计划基线：

1.  使用适当的权限将 SQL\*Plus 连接到数据库，然后显示 SQL 计划管理的当前设置。
    
    例如，使用管理员权限将 SQL\*Plus 连接到数据库并执行以下命令（包含示例输出）：
    
    ```
    SQL> SHOW PARAMETER SQL_PLAN
     
    NAME                                 TYPE        VALUE
    ------------------------------------ ----------- -----
    optimizer_capture_sql_plan_baselines boolean     FALSE
    optimizer_use_sql_plan_baselines     boolean     TRUE
    ```
    
    如果参数的设置符合您的预期，则可以跳过其余步骤。
    
2.  要忽略所有现有计划基线，请输入以下语句：
    
    ```
    SQL> ALTER SYSTEM SET OPTIMIZER_USE_SQL_PLAN_BASELINES=false
    ```
    

> 另请参阅：
> 
> [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10292)，了解 SQL 计划基线初始化参数

### 管理 SPM 演进顾问任务

SPM 演进顾问是一种 SQL 顾问，用于演进最近添加到 SQL 计划基线中的计划。该顾问通过省去手动演进的要求来简化计划演进。

#### 自动 SQL 计划管理

SQL 计划基线可防止因次优计划而导致的性能回退。

可以配置高频 SPM 演进顾问任务（High Frequency SPM Evolve Advisor Task），以识别执行计划变更，并将新计划的性能与先前在自动 SQL 调优集（automatic SQL tuning set）中捕获的计划进行比较

如果某个 SQL 语句没有 SQL 计划基线，则高频 SPM 演进顾问任务有时可以自动解决此类性能回退。该顾问会比较所有可用计划，并选择性能最佳的计划作为基线。

SPM 配置参数 `AUTO_SPM_EVOLVE_TASK` 控制自动 SQL 计划管理（Automatic SQL Plan Management）。设置为 `ON` 可在后台启用此任务。也可以将其设置为 `OFF`。

下图显示了高频 SPM 演进顾问任务的工作流：

图 29-2 高频 SPM 演进顾问任务

![alt=图 29-2 的说明如下](.img/tgsql_auto_spm.png)  
[“图 29-2 高频 SPM 演进顾问任务”的说明](img_text/auto_spm.zh.md)

高频 SPM 演进顾问任务每次运行时都会执行以下任务：

1.  在 AWR 和 ASTS 中搜索资源密集型 SQL 语句。
    
2.  在自动 SQL 调优集中查找备用计划。
    
3.  如果识别出多个计划，则将其添加到 SQL 计划历史中。
    
4.  测试执行并衡量备用计划的性能。
    
    数据库测试执行该语句并记录性能统计信息。
    
5.  根据备用计划是否比当前计划性能更好，执行以下操作之一：
    
    -   如果性能更好，则高频 SPM 演进顾问会接受该计划。备用计划现在位于基线中。
        
    -   如果性能更差，则计划仍保留在语句历史中，但不会进入基线。
        

> 另请参阅：
> 
> -   [自动 SQL 调优集](sql-tuning-advisor.zh.md)，即数据库看到的 SQL 执行计划和 SQL 语句性能指标的系统维护记录。高频 SPM 演进顾问任务会将新计划的性能与先前在自动 SQL 调优集中捕获的计划进行比较。
> -   [Oracle Database 许可信息用户手册](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DBLIC-GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87)，了解不同版本和服务支持哪些功能的详细信息
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-E95C833E-9352-457A-A360-8D7E567EF2F5)，了解有关 `DBMS_SPM.SET_EVOLVE_TASK_PARAMETER` 过程的更多信息

#### 启用和禁用自动 SPM 演进顾问任务

自动 SPM 演进顾问任务没有单独的调度程序客户端。

一个客户端同时控制自动 SQL 调优顾问和自动 SPM 演进顾问。因此，同一任务会同时启用或禁用两者。您也可以使用 `DBMS_SPM.SET_EVOLVE_TASK_PARAMETER` 将其禁用。

要禁用自动 SPM 演进顾问任务：

1.  使用适当的权限登录数据库。
    
2.  将 `ALTERNATE_PLAN_BASELINE` 参数设置为 null：
    
    ```
    BEGIN
       DBMS_SPM.SET_EVOLVE_TASK_PARAMETER(
          task_name => 'SYS_AUTO_SPM_EVOLVE_TASK',
          parameter => 'ALTERNATE_PLAN_BASELINE',
          value => '');
    END;
    /
    ```
    
3.  将 `ALTERNATE_PLAN_SOURCE` 参数设置为空字符串：
    
    ```
    BEGIN
       DBMS_SPM.SET_EVOLVE_TASK_PARAMETER(
          task_name => 'SYS_AUTO_SPM_EVOLVE_TASK',
          parameter => 'ALTERNATE_PLAN_SOURCE',
          value => '');
    END;
    /
    ```
    

> 另请参阅：
> 
> "[启用和禁用自动 SQL 调优任务](sql-tuning-advisor.zh.md)"，了解如何启用和禁用自动 SPM 演进顾问

#### 配置自动 SPM 演进顾问任务

使用 `DBMS_SPM` 包配置自动计划演进。

自动 SPM 演进顾问任务概述

使用 `SET_EVOLVE_TASK_PARAMETER` 过程指定自动任务参数。下表描述了部分过程参数。

表 29-3 DBMS\_SPM.SET\_EVOLVE\_TASK\_PARAMETER 参数

| 参数                     | 说明                                                                                                                                                                                                                                                                                                                                                                                                                       | 默认值                                                                                                                                                                                               |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `alternate_plan_source`  | 确定在哪些来源中搜索其他计划：-   `AUTO`（数据库自动选择来源）-   `AUTOMATIC_WORKLOAD_REPOSITORY` -   `CURSOR_CACHE` -   `SQL_TUNING_SET` 可以使用加号（`+`）组合多个值。                                                                                                                                                                                     | 默认值取决于 SPM 演进顾问任务是自动还是手动：-   如果是自动，则默认值为 `AUTO`。-   如果是手动，则默认值为 `CURSOR_CACHE+AUTOMATIC_WORKLOAD_REPOSITORY`。                                             |
| `alternate_plan_baseline` | 确定应加载哪些备用计划：-   `AUTO` 让 Autonomous Database（自治数据库）选择是否为有或没有基线的语句加载计划。-   `EXISTING` 为具有现有基线的语句加载备用计划。-   `NEW` 为没有基线的语句加载备用计划，在这种情况下会创建新的基线。可以使用加号（`+`）组合多个值，如 `EXISTING+NEW`。                                                                               | `EXISTING`                                                                                                                                                                                            |
| `alternate_plan_limit`   | 指定要加载的计划总数的上限（即不是每个 SQL 语句的上限）。                                                                                                                                                                                                                                                                                                                                                                  | 默认值取决于 SPM 演进顾问任务是自动还是手动：-   如果是自动，则默认值为 `UNLIMITED`。-   如果是手动，则默认值为 `10`。                                                                                 |
| `accept_plans`           | 指定是否自动接受建议的计划。当 `ACCEPT_PLANS` 为 `true` 时，SQL 计划管理会自动接受任务建议的所有计划。当 `ACCEPT_PLANS` 为 `false` 时，任务会验证计划并生成结果报告，但不会自动演进计划。您可以使用报告识别新的 SQL 计划基线并手动接受它们。                                                                                                                   | `true`（无论顾问是自动运行还是手动运行）                                                                                                                                                              |
| `time_limit`             | 以秒为单位的全局时间限制。这是允许任务执行的总时间。                                                                                                                                                                                                                                                                                                                                                                        | 默认值取决于 SPM 演进顾问任务是自动还是手动：-   如果是自动，则默认值为 `3600`。-   如果是手动，则默认值为 `2147483646`。                                                                               |

假设

本节中的教程假定以下情况：

-   您可以以 `SYS` 身份登录数据库。由于 `SYS_AUTO_SPM_EVOLVE_TASK` 任务归 `SYS` 所有，因此只有 `SYS` 可以设置任务参数。
    
-   您希望数据库自动接受计划。
    
-   您希望任务在每次执行 1200 秒后超时。
    
-   您希望演进任务在共享 SQL 区和 AWR 存储库中最多查找 500 个计划
    

要设置自动演进任务参数：

1.  启动 SQL\*Plus，然后以 `SYS` 身份登录数据库。
    
2.  查询 `SYS_AUTO_SPM_EVOLVE_TASK` 的当前参数设置。
    
    例如，使用管理员权限将 SQL\*Plus 连接到数据库并执行以下查询：
    
    ```
    COL PARAMETER_NAME FORMAT a25
    COL VALUE FORMAT a42
    SELECT PARAMETER_NAME, PARAMETER_VALUE AS "VALUE"
    FROM   DBA_ADVISOR_PARAMETERS
    WHERE  ( (TASK_NAME = 'SYS_AUTO_SPM_EVOLVE_TASK') AND
             ( (PARAMETER_NAME = 'ACCEPT_PLANS') OR
               (PARAMETER_NAME LIKE '%ALT%') OR
               (PARAMETER_NAME = 'TIME_LIMIT') ) );
    ```
    
    示例输出如下：
    
    ```
    PARAMETER_NAME            VALUE
    ------------------------- ------------------------------------------
    ALTERNATE_PLAN_LIMIT      0
    ALTERNATE_PLAN_SOURCE     CURSOR_CACHE+AUTOMATIC_WORKLOAD_REPOSITORY
    ALTERNATE_PLAN_BASELINE   EXISTING
    ACCEPT_PLANS              true
    TIME_LIMIT                3600
    ```
    
3.  使用以下形式的 PL/SQL 代码设置参数：
    
    ```
    BEGIN
      DBMS_SPM.SET_EVOLVE_TASK_PARAMETER(
        task_name => 'SYS_AUTO_SPM_EVOLVE_TASK'
    ,   parameter => parameter_name
    ,   value     => value
    );
    END;
    /
    ```
    
    例如，以下 PL/SQL 块将 `SYS_AUTO_SPM_EVOLVE_TASK` 任务配置为自动接受计划，在共享 SQL 区和 AWR 存储库中最多查找 500 个计划，并在 20 分钟后超时：
    
    ```
    BEGIN
      DBMS_SPM.SET_EVOLVE_TASK_PARAMETER(
        task_name => 'SYS_AUTO_SPM_EVOLVE_TASK'
    ,   parameter => 'TIME_LIMIT'
    ,   value     => '1200'
    );
      DBMS_SPM.SET_EVOLVE_TASK_PARAMETER(
        task_name => 'SYS_AUTO_SPM_EVOLVE_TASK'
    ,   parameter => 'ACCEPT_PLANS'
    ,   value     => 'true'
    );
      DBMS_SPM.SET_EVOLVE_TASK_PARAMETER(
        task_name => 'SYS_AUTO_SPM_EVOLVE_TASK'
    ,   parameter => 'ALTERNATE_PLAN_LIMIT'
    ,   value     => '500'
    );
    END;
    /
    ```
    
4.  可选：通过查询 `SYS_AUTO_SPM_EVOLVE_TASK` 的当前参数设置来确认您的更改。
    
    例如，执行以下查询：
    
    ```
    SELECT PARAMETER_NAME, PARAMETER_VALUE AS "VALUE"
    FROM   DBA_ADVISOR_PARAMETERS
    WHERE  ( (TASK_NAME = 'SYS_AUTO_SPM_EVOLVE_TASK') AND
             ( (PARAMETER_NAME = 'ACCEPT_PLANS') OR
               (PARAMETER_NAME LIKE '%ALT%') OR
               (PARAMETER_NAME = 'TIME_LIMIT') ) );
    ```
    
    示例输出如下：
    
    ```
    PARAMETER_NAME            VALUE
    ------------------------- ------------------------------------------
    ALTERNATE_PLAN_LIMIT      500
    ALTERNATE_PLAN_SOURCE     CURSOR_CACHE+AUTOMATIC_WORKLOAD_REPOSITORY
    ALTERNATE_PLAN_BASELINE   EXISTING
    ACCEPT_PLANS              true
    TIME_LIMIT                1200
    ```
    

> 另请参阅：
> 
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68398)，获取 `DBMS_SPM.SET_EVOLVE_TASK_PARAMETER` 的完整参考信息
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-B1D969D7-E8B6-4DEE-9B6D-0B9E9E66D764)，了解有关 `DBA_ADVISOR_PARAMETERS` 视图的更多信息

#### 配置高频自动 SPM 演进顾问任务

您可以配置自动计划演进，使其更频繁地发生。

##### 关于高频自动 SPM 演进顾问任务

高频 SPM 演进顾问任务是对标准自动 SPM 演进顾问任务的补充。

默认情况下，`SYS_AUTO_SPM_EVOLVE_TASK` 会在计划的自动任务（AutoTask）维护窗口中每天运行。如果数据在两次连续任务执行之间频繁变化，则优化器可能会选择次优计划。例如，如果产品标价的变更频率高于 `SYS_AUTO_SPM_EVOLVE_TASK` 的执行频率，则可能会出现更多范围外查询，从而导致次优计划。

当您启用高频自动 SPM 演进顾问任务时，`SYS_AUTO_SPM_EVOLVE_TASK` 会运行得更频繁，并在每次执行期间执行相同的操作。高频任务每小时运行一次，每次运行时间不超过 30 分钟。这些设置不可配置。频繁执行意味着优化器有更多机会发现和演进性能更佳的计划。

标准自动 SPM 演进顾问任务和高频任务具有相同的名称：`SYS_AUTO_SPM_EVOLVE_TASK`。在 `DBA_ADVISOR_EXECUTIONS` 中，这两个任务通过执行名称加以区分。标准任务执行的名称形式为 `EXEC_number`，而高频执行的名称形式为 `SYS_SPM_timestamp`。

`DBMS_SPM.CONFIGURE` 启用高频任务，但与 SPM 演进顾问没有依赖关系。标准任务和高频任务彼此独立，并通过两个不同的框架进行调度。

> 另请参阅：
> 
> -   [Oracle Database 许可信息用户手册](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DBLIC-GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87)，了解不同版本和服务支持哪些功能的详细信息
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-D855D4B9-D071-4BB2-A554-38479867DE76)，了解有关 `DBMS_SPM.CONFIGURE` 过程的更多信息

##### 启用高频自动 SPM 演进顾问任务：教程

要启用和禁用高频自动 SPM 演进顾问任务，请使用 `DBMS_SPM.CONFIGURE` 过程。

您可以将 `auto_spm_evolve_task` 设置为以下任一值：

-   `ON` — 启用高频 SPM 演进顾问任务。
    
-   `OFF` — 禁用高频 SPM 演进顾问任务。这是默认值。
    
-   `AUTO` — 允许数据库决定何时执行高频 SPM 演进顾问任务。在此版本中，`AUTO` 等同于 `OFF`。
    

请注意，任务间隔和运行时间是固定的，用户无法调整。

要启用高频 SPM 演进顾问任务：

1.  以 `SYS` 身份登录数据库。
    
2.  查询 `DBMS_SPM.CONFIGURE` 的当前设置（包含示例输出）：
    
    ```
    COL PARAMETER_NAME FORMAT a32 
    COL PARAMETER_VALUE FORMAT a32 
    SELECT PARAMETER_NAME, PARAMETER_VALUE 
    FROM   DBA_SQL_MANAGEMENT_CONFIG 
    WHERE  PARAMETER_NAME LIKE '%SPM%';
    
    PARAMETER_NAME                   PARAMETER_VALUE
    -------------------------------- --------------------------------
    AUTO_SPM_EVOLVE_TASK             OFF
    AUTO_SPM_EVOLVE_TASK_INTERVAL    3600
    AUTO_SPM_EVOLVE_TASK_MAX_RUNTIME 1800
    ```
    
3.  启用任务。
    
    执行以下 PL/SQL 代码：
    
    ```
    EXEC DBMS_SPM.CONFIGURE('AUTO_SPM_EVOLVE_TASK', 'ON');
    ```
    
4.  要确认任务已启用，请查询 `AUTO_SPM_EVOLVE_TASK` 的当前设置（包含示例输出）：
    
    ```
    COL PARAMETER_NAME FORMAT a32 
    COL PARAMETER_VALUE FORMAT a32 
    SELECT PARAMETER_NAME, PARAMETER_VALUE 
    FROM   DBA_SQL_MANAGEMENT_CONFIG 
    WHERE  PARAMETER_NAME = 'AUTO_SPM_EVOLVE_TASK';
    
    PARAMETER_NAME                   PARAMETER_VALUE
    -------------------------------- --------------------------------
    AUTO_SPM_EVOLVE_TASK             ON
    ```
    
5.  可选：等待几个小时，然后查询任务执行的状态：
    
    ```
    SET LINESIZE 150
    COL TASK_NAME FORMAT a30
    COL EXECUTION_NAME FORMAT a30
    
    SELECT TASK_NAME, EXECUTION_NAME, STATUS 
    FROM   DBA_ADVISOR_EXECUTIONS 
    WHERE  TASK_NAME LIKE '%SPM%' 
    AND    (EXECUTION_NAME LIKE 'SYS_SPM%' OR EXECUTION_NAME LIKE 'EXEC_%') 
    ORDER BY EXECUTION_END;
    
    TASK_NAME                      EXECUTION_NAME                 STATUS
    ------------------------------ ------------------------------ ---------
    SYS_AUTO_SPM_EVOLVE_TASK       SYS_SPM_2019-06-03/13:15:26    COMPLETED
    SYS_AUTO_SPM_EVOLVE_TASK       SYS_SPM_2019-06-03/14:16:04    COMPLETED
    SYS_AUTO_SPM_EVOLVE_TASK       EXEC_6                         COMPLETED
    SYS_AUTO_SPM_EVOLVE_TASK       SYS_SPM_2019-06-03/15:16:32    COMPLETED
    SYS_AUTO_SPM_EVOLVE_TASK       SYS_SPM_2019-06-03/16:17:00    COMPLETED
    ...
    ```
    
    在上面的输出中，`EXEC_6` 是标准 SPM 自动顾问任务的执行名称。其他执行属于高频任务。
    
