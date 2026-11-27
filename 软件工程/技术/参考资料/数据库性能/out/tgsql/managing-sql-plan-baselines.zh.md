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
    
    ![alt=图 29-1 的说明如下](../.img/tgsql_sql_plan_control.gif)  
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

![alt=图 29-2 的说明如下](../.img/tgsql_auto_spm.png)  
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

## 显示 SQL 计划基线中的计划

要查看特定语句的 SQL 计划基线中存储的计划，请使用 `DBMS_XPLAN.DISPLAY_SQL_PLAN_BASELINE` 函数。

该函数使用存储在计划历史（plan history）中的计划信息来显示计划。下表说明了 `DBMS_XPLAN.DISPLAY_SQL_PLAN_BASELINE` 的相关参数。

表 29-4 DBMS\_XPLAN.DISPLAY\_SQL\_PLAN\_BASELINE 参数

| 函数参数 | 说明 |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `sql_handle`       | 语句的 SQL 句柄。通过在 `PLAN_NAME` 列上连接 `V$SQL.SQL_PLAN_BASELINE` 和 `DBA_SQL_PLAN_BASELINES` 视图来检索 SQL 句柄。 |
| `plan_name`        | 语句的计划名称。 |

本节说明如何从命令行显示基线中的计划。如果使用 Cloud Control，则从 [图 29-1](managing-sql-plan-baselines.zh.md) 所示的 SQL 计划基线子页面显示计划基线。

要显示 SQL 计划基线中的计划：

1.  使用适当的权限将 SQL\*Plus 连接到数据库，然后获取要显示其计划的查询的 SQL ID。
    
    例如，假设存在一个针对 SQL ID 为 `31d96zzzpcys9` 的 `SELECT` 语句的 SQL 计划基线。
    
2.  按 SQL ID 查询计划。
    
    以下查询显示 SQL ID 为 `31d96zzzpcys9` 的语句的执行计划：
    
    ```
    SELECT PLAN_TABLE_OUTPUT
    FROM   V$SQL s, DBA_SQL_PLAN_BASELINES b, 
           TABLE(
           DBMS_XPLAN.DISPLAY_SQL_PLAN_BASELINE(b.sql_handle,b.plan_name,'basic') 
           ) t
    WHERE  s.EXACT_MATCHING_SIGNATURE=b.SIGNATURE
    AND    b.PLAN_NAME=s.SQL_PLAN_BASELINE
    AND    s.SQL_ID='31d96zzzpcys9';
    ```
    
    示例查询结果如下：
    
    ```
    PLAN_TABLE_OUTPUT
    ------------------------------------------------------------------------
     
    ------------------------------------------------------------------------
    SQL handle: SQL_513f7f8a91177b1a
    SQL text: select * from hr.employees where employee_id=100
    ------------------------------------------------------------------------

    ------------------------------------------------------------------------
    Plan name: SQL_PLAN_52gvzja8jfysuc0e983c6         Plan id: 3236529094
    Enabled: YES     Fixed: NO      Accepted: YES     Origin: AUTO-CAPTURE
    ------------------------------------------------------------------------
     
    Plan hash value: 3236529094
     
    -----------------------------------------------------
    | Id  | Operation                   | Name          |
    -----------------------------------------------------
    |   0 | SELECT STATEMENT            |               |
    |   1 |  TABLE ACCESS BY INDEX ROWID| EMPLOYEES     |
    |   2 |   INDEX UNIQUE SCAN         | EMP_EMP_ID_PK |
    -----------------------------------------------------
    ```
    
    结果显示，SQL ID 为 `31d96zzzpcys` 的计划名为 `SQL_PLAN_52gvzja8jfysuc0e983c6`，并且是自动捕获的。
    

> 另请参阅：
> 
> -   "[SQL 管理库（SMB）](overview-of-sql-plan-management.zh.md)"
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS378)，了解 `DISPLAY_SQL_PLAN_BASELINE` 函数使用的其他参数

## 加载 SQL 计划基线

使用 `DBMS_SPM`，您可以启动将一组现有计划批量加载到 SQL 计划基线中的操作。

### 关于加载 SQL 计划基线

`DBMS_SPM` 包使您能够从多个来源加载计划。

本任务的目标是从以下来源加载计划：

-   AWR
    
    从自动工作负载仓库（AWR）快照中加载计划。您必须指定快照范围的开始和结束。可选地，您可以应用过滤器，仅加载满足指定条件的计划。默认情况下，优化器会在数据库下次执行 SQL 语句时使用加载的计划。
    
-   共享 SQL 区
    
    直接从共享 SQL 区（shared SQL area）加载语句的计划，共享 SQL 区位于 SGA 的系统全局区（SGA）共享池（shared pool）中。通过对模块名称、模式（schema）或 SQL ID 应用过滤器，您可以确定要捕获的 SQL 语句或一组 SQL 语句。优化器会在数据库下次执行 SQL 语句时使用这些计划。
    
    当应用程序 SQL 已使用提示（hint）手工调优时，直接从共享 SQL 区加载计划非常有用。由于您可能无法修改 SQL 以加入提示，填充 SQL 计划基线可确保应用程序 SQL 使用最佳计划。
    
-   SQL 调优集（STS）
    
    将 SQL 工作负载的计划捕获到 STS 中，然后将计划加载到 SQL 计划基线中。优化器会在数据库下次执行 SQL 语句时使用这些计划。从 STS 批量加载执行计划是防止数据库升级后出现计划回归（plan regression）的有效方法。
    
-   暂存表
    
    使用 `DBMS_SPM` 包定义暂存表（staging table），使用 `DBMS_SPM.PACK_STGTAB_BASELINE` 将基线复制到暂存表中，并使用 Oracle 数据泵（Data Pump）将该表传输到另一数据库。在目标数据库上，使用 `DBMS_SPM.UNPACK_STGTAB_BASELINE` 从暂存表解包计划，并将基线放入 SMB 中。
    
    一个用例是：新应用程序模块将新的 SQL 语句引入数据库。供应商可以随应用程序软件附带针对新 SQL 的 SQL 计划基线。这样，新 SQL 将使用在标准测试配置下已知可提供最佳性能的计划。或者，如果您在内部开发或测试应用程序，则可以从测试数据库导出正确的计划，并将其导入生产数据库。
    
-   存储概要
    
    将存储概要（stored outline）迁移到 SQL 计划基线。迁移后，您可以在保持与使用存储概要时相同的计划稳定性（plan stability）的同时，使用 SQL 计划管理（SPM）提供的更高级功能，例如计划演进（plan evolution）。参见。
    

> 另请参阅：
> 
> -   "[将存储概要迁移到 SQL 计划基线](migrating-stored-outlines.zh.md)"
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68172)，了解 `DBMS_SPM.PACK_STGTAB_BASELINE` 函数

### 从 AWR 加载计划

本主题说明如何使用 PL/SQL 从 AWR 加载计划。

使用 `DBMS_SPM` 包的 `LOAD_PLANS_FROM_AWR` 函数加载计划。下表说明了该函数的部分参数。

表 29-5 LOAD\_PLANS\_FROM\_AWR 参数

| 函数参数 | 说明 |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `begin_snap`       | 范围内开始快照的编号。必填。 |
| `end_snap`         | 范围内结束快照的编号。必填。 |
| `basic_filter`     | 应用于 AWR 的过滤器，仅选择符合条件的计划进行加载。默认值为 null，表示选择 AWR 中的所有计划。该过滤器可以采用任何可针对 `DBA_HIST_SQLTEXT.SQL_TEXT` 列指定的 `WHERE` 子句谓词形式。示例为 `basic_filter => 'sql_text like ''SELECT /*LOAD_STS*/%'''`。 |
| `fixed`            | 默认值 `NO` 表示加载的计划用作非固定计划（nonfixed plan）。`YES` 表示加载的计划为固定计划（fixed plan）。[“计划选择”](overview-of-sql-plan-management.zh.md)说明，优化器会选择计划基线中的固定计划，而不是非固定计划。 |

本节说明如何使用命令行加载计划。在 Cloud Control 中，转到 SQL 计划基线子页面（如 [图 29-1](managing-sql-plan-baselines.zh.md) 所示），并单击 Load 以从 AWR 加载计划基线。

本教程假定以下条件：

-   您希望将以下查询的计划加载到 SMB 中：
    
    ```
    SELECT /*LOAD_AWR*/ *
    FROM   sh.sales
    WHERE  quantity_sold > 40
    ORDER BY prod_id;
    ```
    
-   您希望加载的计划为非固定计划。
    
-   用户 `sh` 具有查询 `DBA_HIST_SNAPSHOT` 和 `DBA_SQL_PLAN_BASELINES`、执行 `DBMS_WORKLOAD_REPOSITORY.CREATE_SNAPSHOT` 以及执行 `DBMS_SPM.LOAD_PLANS_FROM_AWR` 的权限。
    

要从共享 SQL 区加载计划：

1.  使用适当的权限登录数据库，然后查询最近的 3 个 AWR 快照。
    
    例如，按如下方式查询 `DBA_HIST_SNAPSHOT`：
    
    ```
    SELECT *
    FROM   (SELECT SNAP_ID, SNAP_LEVEL, 
                   TO_CHAR(BEGIN_INTERVAL_TIME, 'DD/MM/YY HH24:MI:SS') BEGIN
            FROM   DBA_HIST_SNAPSHOT
            ORDER BY SNAP_ID DESC)
    WHERE   ROWNUM <= 3;
    
       SNAP_ID SNAP_LEVEL BEGIN
    ---------- ---------- -----------------
           212	    1 10/12/15 06:00:02
           211	    1 10/12/15 05:00:11
           210	    1 10/12/15 04:00:59
    ```
    
2.  查询 `sh.sales`，使用 `LOAD_AWR` 标记来标识 SQL 语句。
    
    例如，使用以下查询：
    
    ```
    SELECT /*LOAD_AWR*/ *
    FROM   sh.sales
    WHERE  quantity_sold > 40
    ORDER BY prod_id;
    ```
    
3.  生成一个新的 AWR 快照。
    
    例如，使用以下程序：
    
    ```
    EXEC DBMS_WORKLOAD_REPOSITORY.CREATE_SNAPSHOT;
    ```
    
4.  查询最近的 3 个 AWR 快照，以确认已生成新的快照。
    
    例如，按如下方式查询 `DBA_HIST_SNAPSHOT`：
    
    ```
    SELECT *
    FROM   (SELECT SNAP_ID, SNAP_LEVEL, 
                   TO_CHAR(BEGIN_INTERVAL_TIME, 'DD/MM/YY HH24:MI:SS') BEGIN
            FROM   DBA_HIST_SNAPSHOT
            ORDER BY SNAP_ID DESC)
    WHERE   ROWNUM <= 3;
    
       SNAP_ID SNAP_LEVEL BEGIN
    ---------- ---------- -----------------
           213	    1 10/12/15 06:24:53
           212	    1 10/12/15 06:00:02
           211	    1 10/12/15 05:00:11
    ```
    
5.  从 AWR 加载最近 2 个快照的计划。
    
    例如，在 SQL\*Plus 中执行 `LOAD_PLANS_FROM_AWR` 函数，以加载从快照 `212` 到 `213` 的计划：
    
    ```
    VARIABLE v_plan_cnt NUMBER
    EXEC :v_plan_cnt := DBMS_SPM.LOAD_PLANS_FROM_AWR(begin_snap => 212, end_snap => 213);
    ```
    
    在前面的示例中，变量 `v_plan_cnt` 包含已加载的计划数。
    
6.  查询数据字典，以确保计划已加载到 `LOAD_AWR` 语句的基线中。
    
    以下语句查询 `DBA_SQL_PLAN_BASELINES`（包含示例输出）：
    
    ```
    COL SQL_HANDLE FORMAT a20
    COL SQL_TEXT FORMAT a20
    COL PLAN_NAME FORMAT a30
    COL ORIGIN FORMAT a20
    
    SELECT SQL_HANDLE, SQL_TEXT, PLAN_NAME,
           ORIGIN, ENABLED, ACCEPTED
    FROM   DBA_SQL_PLAN_BASELINES
    WHERE SQL_TEXT LIKE '%LOAD_AWR%';
    
    SQL_HANDLE           SQL_TEXT          PLAN_NAME                  ORIGIN       ENA ACC
    -------------------- ----------------- -------------------------- -----------  --- ---
    SQL_495d29c5f4612cda SELECT /*LOAD_AWR SQL_PLAN_4kr99sru62b6u54bc MANUAL-LOAD- YES YES
                         */ * FROM         8843                       FROM-AWR 
                         sh.sales WHERE  
                         quantity_sold 
                         > 40
                         ORDER BY prod_id
    ```
    
    输出显示该计划已被接受，这意味着它位于该语句的计划基线中。此外，来源（origin）为 `MANUAL-LOAD-FROM-AWR`，这意味着该语句是从 AWR 手动加载的，而不是自动捕获的。
    

> 另请参阅：
> 
> -   "[固定计划](overview-of-sql-plan-management.zh.md)"
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS150)，了解如何使用 `DBMS_SPM.LOAD_PLANS_FROM_AWR` 函数
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23714)，详细了解 `DBA_SQL_PLAN_BASELINES` 视图

### 从共享 SQL 区加载计划

本主题说明如何使用 PL/SQL 从共享 SQL 区（也称为游标缓存（cursor cache））加载计划。

使用 `DBMS_SPM` 包的 `LOAD_PLANS_FROM_CURSOR_CACHE` 函数加载计划。下表说明了该函数的部分参数。

表 29-6 LOAD\_PLANS\_FROM\_CURSOR\_CACHE 参数

| 函数参数 | 说明 |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sql_id`           | SQL 语句标识符。标识共享 SQL 区中的一条 SQL 语句。 |
| `fixed`            | 默认值 `NO` 表示加载的计划用作非固定计划。`YES` 表示加载的计划为固定计划。[“计划选择”](overview-of-sql-plan-management.zh.md)说明，优化器会选择计划基线中的固定计划，而不是非固定计划。 |

本节说明如何使用命令行加载计划。在 Cloud Control 中，转到 SQL 计划基线子页面（如 [图 29-1](managing-sql-plan-baselines.zh.md) 所示），并单击 Load 以从共享 SQL 区加载计划基线。

本教程假定以下条件：

-   您已执行以下查询：
    
    ```
    SELECT /*LOAD_CC*/ *
    FROM   sh.sales
    WHERE  quantity_sold > 40
    ORDER BY prod_id;
    ```
    
-   您希望加载的计划为非固定计划。
    

要从共享 SQL 区加载计划：

1.  使用适当的权限将 SQL\*Plus 连接到数据库，然后确定共享 SQL 区中相关语句的 SQL ID。
    
    例如，查询 `V$SQL` 以获取 `sh.sales` 查询的 SQL ID（包含示例输出）：
    
    ```
    SELECT   SQL_ID, CHILD_NUMBER AS "Child Num",
             PLAN_HASH_VALUE AS "Plan Hash",
             OPTIMIZER_ENV_HASH_VALUE AS "Opt Env Hash"
    FROM     V$SQL
    WHERE    SQL_TEXT LIKE 'SELECT /*LOAD_CC*/%';
     
    SQL_ID         Child Num  Plan Hash Opt Env Hash
    ------------- ---------- ---------- ------------
    27m0sdw9snw59          0 1421641795   3160571937
    ```
    
    前面的输出显示该语句的 SQL ID 为 `27m0sdw9snw59`。
    
2.  将指定语句的计划加载到 SQL 计划基线中。
    
    例如，在 SQL\*Plus 中执行 `LOAD_PLANS_FROM_CURSOR_CACHE` 函数，以加载 SQL ID 为 `27m0sdw9snw59` 的语句的计划：
    
    ```
    VARIABLE v_plan_cnt NUMBER
    BEGIN
      :v_plan_cnt:=DBMS_SPM.LOAD_PLANS_FROM_CURSOR_CACHE( 
        sql_id => '27m0sdw9snw59');
    END;
    ```
    
    在前面的示例中，变量 `v_plan_cnt` 包含已加载的计划数。
    
3.  查询数据字典，以确保计划已加载到该语句的基线中。
    
    以下语句查询 `DBA_SQL_PLAN_BASELINES`（包含示例输出）：
    
    ```
    SELECT SQL_HANDLE, SQL_TEXT, PLAN_NAME,
           ORIGIN, ENABLED, ACCEPTED
    FROM   DBA_SQL_PLAN_BASELINES;
     
    SQL_HANDLE            SQL_TEXT             PLAN_NAME      ORIGIN              ENA ACC
    --------------------- -------------------- -------------- ------------------- --- ---
    SQL_a8632bd857a4a25e  SELECT /*LOAD_CC*/   SQL_PLAN_gdkvz MANUAL-LOAD-FROM-CC YES YES
                          *                    fhrgkda71694fc
                          FROM sh.sales        6b
                          WHERE quantity_sold
                          > 40                           
                          ORDER BY prod_id
    ```
    
    输出显示该计划已被接受，这意味着它位于该语句的计划基线中。此外，来源为 `MANUAL-LOAD-FROM-CC`，这意味着该语句是从共享 SQL 区手动加载的，而不是自动捕获的。
    

> 另请参阅：
> 
> -   "[固定计划](overview-of-sql-plan-management.zh.md)"
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS150)，了解如何使用 `DBMS_SPM.LOAD_PLANS_FROM_CURSOR_CACHE` 函数
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23714)，详细了解 `DBA_SQL_PLAN_BASELINES` 视图

### 从 SQL 调优集加载计划

**SQL 调优集**（STS）是一种数据库对象，包含一条或多条 SQL 语句、执行统计信息和执行上下文。本主题说明如何从 STS 加载计划。

使用 `DBMS_SPM.LOAD_PLANS_FROM_SQLSET` 函数或 Cloud Control 加载计划。下表说明了该函数的部分参数。

表 29-7 LOAD\_PLANS\_FROM\_SQLSET 参数

| 函数参数 | 说明 |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sqlset_name`      | 将其中的计划加载到 SQL 计划基线的 STS 的名称。 |
| `basic_filter`     | 应用于 STS 的过滤器，仅选择符合条件的计划进行加载。该过滤器可以采用任何可针对视图 `DBA_SQLSET_STATEMENTS` 指定的 `WHERE` 子句谓词形式。示例为 `basic_filter => 'sql_text like ''SELECT /*LOAD_STS*/%'''`。 |
| `fixed`            | 默认值 `NO` 表示加载的计划用作非固定计划。`YES` 表示加载的计划为固定计划。[“计划选择”](overview-of-sql-plan-management.zh.md)说明，优化器会选择计划基线中的固定计划，而不是非固定计划。 |

本节说明如何从命令行加载计划。在 Cloud Control 中，转到 SQL 计划基线子页面（如 [图 29-1](managing-sql-plan-baselines.zh.md) 所示），并单击 Load 以从 SQL 调优集加载计划基线。

假设条件

本教程假定以下条件：

-   您希望加载的计划为非固定计划。
    
-   您已执行以下查询：
    
    ```
    SELECT /*LOAD_STS*/ *
    FROM   sh.sales
    WHERE  quantity_sold > 40
    ORDER BY prod_id;
    ```
    
-   您已将计划从共享 SQL 区加载到名为 `SPM_STS` 的 SQL 调优集中，该调优集由用户 `SPM` 所有。
    
-   操作完成后，您希望使用 `DBMS_SQLTUNE.DROP_SQLSET`（而不是等效的 D`BMS_SQLSET.DROP_SQLSET`）删除该 STS。
    

要从 SQL 调优集加载计划：

1.  使用适当的权限将 SQL\*Plus 连接到数据库，然后验证 SQL 调优集中有哪些计划。
    
    例如，按 STS 名称查询 `DBA_SQLSET_STATEMENTS`（包含示例输出）：
    
    ```
    SELECT SQL_TEXT
    FROM   DBA_SQLSET_STATEMENTS
    WHERE  SQLSET_NAME = 'SPM_STS';
     
    SQL_TEXT
    --------------------
    SELECT /*LOAD_STS*/
    *
    FROM sh.sales
    WHERE quantity_sold
    > 40
    ORDER BY prod_id
    ```
    
    输出显示 `select /*LOAD_STS*/` 语句的计划位于 STS 中。
    
2.  将计划从 STS 加载到 SQL 计划基线中。
    
    例如，在 SQL\*Plus 中按如下方式执行该函数：
    
    ```
    VARIABLE v_plan_cnt NUMBER
    EXECUTE :v_plan_cnt := DBMS_SPM.LOAD_PLANS_FROM_SQLSET( -
               sqlset_name  => 'SPM_STS', -
               basic_filter => 'sql_text like ''SELECT /*LOAD_STS*/%''' );
    ```
    
    `basic_filter` 参数指定一个 `WHERE` 子句，仅加载所关注查询的计划。变量 `v_plan_cnt` 存储从 STS 加载的计划数。
    
3.  查询数据字典，以确保计划已加载到该语句的基线中。
    
    以下语句查询 `DBA_SQL_PLAN_BASELINES` 视图（包含示例输出）。
    
    ```
    SQL> SELECT SQL_HANDLE, SQL_TEXT, PLAN_NAME,
      2         ORIGIN, ENABLED, ACCEPTED
      3  FROM   DBA_SQL_PLAN_BASELINES;
    
    SQL_HANDLE            SQL_TEXT        PLAN_NAME        ORIGIN               ENA ACC
    --------------------- --------------- ---------------- -------------------- --- ---
    SQL_a8632bd857a4a25e  SELECT          SQL_PLAN_ahstb   MANUAL-LOAD-FROM-STS YES YES
                          /*LOAD_STS*/*   v1bu98ky1694fc6b
                          FROM sh.sales
                          WHERE 
                          quantity_sold 
                          > 40 ORDER BY                    
                          prod_id
    ```
    
    输出显示该计划已被接受，这意味着它位于计划基线中。此外，来源为 `MANUAL-LOAD-FROM-STS`，这意味着该计划是从 SQL 调优集手动加载的，而不是自动捕获的。
    
4.  可选：删除 STS。
    
    例如，按如下方式执行 `DBMS_SQLTUNE.DROP_SQLSET` 以删除 `SPM_STS` 调优集：
    
    ```
    EXEC SYS.DBMS_SQLTUNE.DROP_SQLSET( sqlset_name  => 'SPM_STS', -
                                       sqlset_owner => 'SPM' );
    ```
    

> 另请参阅：
> 
> -   "[SQL 调优集的命令行界面](managing-sql-tuning-sets.zh.md)"
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23470)，了解 `DBA_SQL_PLAN_BASELINES` 视图
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68170)，了解 `DBMS_SPM.LOAD_PLANS_FROM_SQLSET` 函数

### 从暂存表加载计划

您可能希望将最佳计划从源数据库传输到另一目标数据库。

例如，您可能已在测试数据库上研究了一组计划，并确认它们运行良好。然后，您可能希望将这些计划加载到生产数据库中。

暂存表是一种表，在其存在期间存储计划，以便在您解包计划时计划不会从表中消失。使用 `DBMS_SPM.CREATE_STGTAB_BASELINE` 过程创建暂存表。要打包（pack，向其中插入行）和解包（unpack，从中提取行）暂存表，请使用 `DBMS_SPM` 包的 `PACK_STGTAB_BASELINE` 和 `UNPACK_STGTAB_BASELINE` 函数。Oracle 数据泵（Data Pump）导入和导出使您能够将暂存表复制到另一数据库。

图 29-3 从暂存表加载计划

![alt=下面是图 29-3 的说明](../.img/tgsql_tgsql_vm_006.png)  
[“图 29-3 从暂存表加载计划”的说明](img_text/tgsql_vm_006.zh.md)

使用 `DBMS_SPM` 包的 `PACK_STGTAB_BASELINE` 函数导出计划，然后使用 `UNPACK_STGTAB_BASELINE` 导入这些计划。下表说明了部分函数参数。

表 29-8 PACK\_STGTAB\_BASELINE 和 UNPACK\_STGTAB\_BASELINE 参数

| 函数参数 | 说明 |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `table_name`       | 指定要导入或导出的表。 |
| `origin`           | SQL 计划基线的来源。这些过程接受 `DBA_SQL_PLAN_BASELINES.ORIGIN` 的所有可能值作为 `origin` 参数。例如，`origin` 参数允许使用 `MANUAL-LOAD-FROM-STS`、`MANUAL-LOAD-FROM-AWR` 和 `MANUAL-LOAD-FROM-CC`。 |

本教程假定以下条件：

-   您希望在源数据库中创建名为 `stage1` 的暂存表。
    
-   您希望将用户 `spm` 拥有的所有计划加载到暂存表中。
    
-   您希望将暂存表传输到目标数据库。
    
-   您希望将 `stage1` 中的计划加载为固定计划。
    

要将一组 SQL 计划基线从一个数据库传输到另一个数据库：

1.  使用适当的权限将 SQL\*Plus 连接到源数据库，然后使用 `CREATE_STGTAB_BASELINE` 过程创建暂存表。
    
    以下示例创建名为 `stage1` 的暂存表：
    
    ```
    BEGIN
      DBMS_SPM.CREATE_STGTAB_BASELINE (
        table_name => 'stage1');
    END;
    /
    ```
    
2.  在源数据库上，将您要从 SQL 管理库导出的 SQL 计划基线打包到暂存表中。
    
    以下示例将用户 `spm` 创建的已启用计划基线打包到暂存表 `stage1` 中。使用计划名称（`plan_name`）、SQL 句柄（`sql_handle`）或任何其他计划条件选择 SQL 计划基线。`table_name` 参数是必填的。
    
    ```
    DECLARE
      v_plan_cnt NUMBER;
    BEGIN
      v_plan_cnt := DBMS_SPM.PACK_STGTAB_BASELINE (
        table_name => 'stage1'
    ,   enabled    => 'yes'
    ,   creator    => 'spm'
    );
    END;
    /
    ```
    
3.  使用 Oracle 数据泵（Data Pump）导出将暂存表 `stage1` 导出到转储文件中。
    
4.  将转储文件传输到目标数据库的主机。
    
5.  在目标数据库上，使用 Oracle 数据泵（Data Pump）导入实用程序从转储文件导入暂存表 `stage1`。
    
6.  在目标数据库上，将 SQL 计划基线从暂存表解包到 SQL 管理库中。
    
    以下示例解包存储在暂存表 `stage1` 中的所有固定计划基线：
    
    ```
    DECLARE
      v_plan_cnt NUMBER;
    BEGIN
      v_plan_cnt := DBMS_SPM.UNPACK_STGTAB_BASELINE (
        table_name => 'stage1'
    ,   fixed      => 'yes'
    );
    END;
    /
    ```
    

> 另请参阅：
> 
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS150)，获取有关使用 `DBMS_SPM` 包的详细信息
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23714)，详细了解 `DBA_SQL_PLAN_BASELINES` 视图
>     
> -   [Oracle Database 工具](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SUTIL100)，获取有关使用数据泵（Data Pump）导出和导入实用程序的详细信息

## 手动演进 SQL 计划基线

您可以使用 PL/SQL 或 Cloud Control 手动演进未接受的计划，以确定它是否比计划基线中当前的任何计划执行得更好。

> 另请参阅：
> 
> "[管理 SPM 演进顾问任务](managing-sql-plan-baselines.zh.md)"

### 关于 DBMS\_SPM 演进函数

本主题介绍用于管理计划演进的最相关的 `DBMS_SPM` 函数。您可以手动执行演进任务，也可以安排它们自动运行。

表 29-9 用于管理计划演进任务的 DBMS\_SPM 函数和过程

| 过程或函数                | 说明                                                                                                                                                                                                                                                                          |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ACCEPT_SQL_PLAN_BASELINE` | 此函数接受一条建议，将单个计划演进为 SQL 计划基线。                                                                                                                                                                                                                           |
| `CREATE_EVOLVE_TASK`      | 此函数创建一个顾问任务，为指定的 SQL 语句准备一个或多个计划的[计划演进](glossary.zh.md)。输入参数可以是 [SQL 句柄](glossary.zh.md)、计划名称或计划名称列表、时间限制、任务名称和说明。                                                                                          |
| `EXECUTE_EVOLVE_TASK`     | 此函数执行演进任务。输入参数可以是任务名称、执行名称和执行说明。如果未指定，顾问将生成名称，并由函数返回该名称。                                                                                                                                                              |
| `IMPLEMENT_EVOLVE_TASK`   | 此函数实现演进任务的所有建议。本质上，此函数等同于对所有建议的计划使用 `ACCEPT_SQL_PLAN_BASELINE`。输入参数包括任务名称、计划名称、所有者名称和执行名称。                                                                                                                    |
| `REPORT_EVOLVE_TASK`      | 此函数以 `CLOB` 形式显示演进任务的结果。输入参数包括任务名称和要包含在报告中的部分。                                                                                                                                                                                        |
| `SET_EVOLVE_TASK_PARAMETER` | 此函数更新演进任务参数的值。                                                                                                                                                                                                                                                  |

Oracle 建议您将 SPM 演进顾问（SPM Evolve Advisor）配置为自动运行。您也可以手动演进 SQL 计划基线。下图显示了管理 SQL 计划管理任务的基本工作流。

图 29-4 演进 SQL 计划基线

![alt=图 29-4 的说明如下](../.img/tgsql_tgsql_vm_022.png)  
[“图 29-4 演进 SQL 计划基线”的说明](img_text/tgsql_vm_022.md)

通常，您按以下顺序管理 SQL 计划演进任务：

1.  创建演进任务
    
2.  可选地设置演进任务参数
    
3.  执行演进任务
    
4.  实现任务中的建议
    
5.  报告任务结果
    

> 另请参阅：
> 
> -   "[配置自动 SPM 演进顾问任务](managing-sql-plan-baselines.zh.md)"，了解 `SET_EVOLVE_TASK_PARAMETER`
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS150)，了解有关 `DBMS_SPM` 包的更多信息

### 管理演进任务

本主题介绍一个典型的用例，在此用例中，您创建并执行任务，然后实现其建议。

下表说明了 `CREATE_EVOLVE_TASK` 函数的一些参数。

表 29-10 DBMS\_SPM.CREATE\_EVOLVE\_TASK 参数

| 函数参数        | 说明                                                                                                                                                                                                                                                                                                                                                                  |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sql_handle`    | 语句的 SQL 句柄。默认值 `NULL` 会考虑所有具有未接受计划的 SQL 语句。                                                                                                                                                                                                                                                                                                  |
| `plan_name`     | 计划标识符。默认值 `NULL` 表示考虑指定 SQL 句柄的所有未接受计划；如果 SQL 句柄为 `NULL`，则考虑所有 SQL 语句的未接受计划。                                                                                                                                                                                                                                            |
| `time_limit`    | 以分钟为单位的时间限制。第一个未接受计划的时间限制等于输入值。第二个未接受计划的时间限制等于输入值减去第一个计划验证所花费的时间，以此类推。默认值 `DBMS_SPM.AUTO_LIMIT` 表示让系统根据需要执行的计划验证次数选择适当的时间限制。                                                                                                                                |
| `task_name`     | 用户指定的演进任务名称。                                                                                                                                                                                                                                                                                                                                              |

本节说明如何从命令行演进计划基线。在 Cloud Control 中，从“SQL 计划基线”子页面选择一个计划，然后单击“演进”。

本教程假设以下情况：

-   您未启用自动演进任务。
    
-   您想为以下查询创建 SQL 计划基线：
    
    ```
    SELECT /* q1_group_by */ prod_name, sum(quantity_sold)
    FROM   products p, sales s
    WHERE  p.prod_id = s.prod_id
    AND    p.prod_category_id =203
    GROUP BY prod_name;
    ```
    
-   您想创建两个索引来提高查询性能，然后，如果使用这些索引的计划比计划基线中当前的计划执行得更好，则演进该计划。
    

要演进指定的计划：

1.  执行如下初始设置：
    
    1.  使用管理员权限将 SQL\*Plus 连接到数据库，然后通过刷新共享池（shared pool）和缓冲区缓存（buffer cache）来为教程做准备：
        
        ```
        ALTER SYSTEM FLUSH SHARED_POOL;
        ALTER SYSTEM FLUSH BUFFER_CACHE;
        ```
        
    2.  启用 SQL 计划基线的自动捕获。
        
        例如，输入以下语句：
        
        ```
        ALTER SYSTEM SET OPTIMIZER_CAPTURE_SQL_PLAN_BASELINES=true;
        ```
        
    3.  以用户 `sh` 身份连接到数据库，然后设置 SQL\*Plus 显示参数：
        
        ```
        CONNECT sh
        -- enter password
        SET PAGES 10000 LINES 140
        SET SERVEROUTPUT ON
        COL SQL_TEXT FORMAT A20
        COL SQL_HANDLE FORMAT A20
        COL PLAN_NAME FORMAT A30
        COL ORIGIN FORMAT A12
        SET LONGC 60535
        SET LONG 60535
        SET ECHO ON
        ```
        
2.  执行 `SELECT` 语句，以便 SQL 计划管理捕获它们：
    
    1.  第一次执行 `SELECT /* q1_group_by */` 语句。
        
        由于数据库只捕获可重复语句的计划，因此该语句的计划基线为空。
        
    2.  查询数据字典（data dictionary），以确认计划基线中不存在任何计划。
        
        例如，执行以下查询（包含示例输出）：
        
        ```
        SELECT SQL_HANDLE, SQL_TEXT, PLAN_NAME, ORIGIN, ENABLED, 
               ACCEPTED, FIXED, AUTOPURGE
        FROM   DBA_SQL_PLAN_BASELINES
        WHERE  SQL_TEXT LIKE '%q1_group%';
        
        no rows selected
        ```
        
        SQL 计划管理只捕获可重复语句，因此这一结果符合预期。
        
    3.  第二次执行 `SELECT /* q1_group_by */` 语句。
        
3.  查询数据字典，以确保这些计划已载入该语句的计划基线。
    
    以下语句查询 `DBA_SQL_PLAN_BASELINES`（包含示例输出）：
    
    ```
    SELECT SQL_HANDLE, SQL_TEXT, PLAN_NAME,
           ORIGIN, ENABLED, ACCEPTED, FIXED 
    FROM   DBA_SQL_PLAN_BASELINES
    WHERE  SQL_TEXT LIKE '%q1_group%';
    
    SQL_HANDLE           SQL_TEXT         PLAN_NAME              ORIGIN       ENA ACC FIX
    -------------------- ---------------- ---------------------- ------------ --- --- ---
    SQL_07f16c76ff893342 SELECT /* q1_gro SQL_PLAN_0gwbcfvzskcu2 AUTO-CAPTURE YES YES NO
                         up_by */ prod_na 42949306
                         me, sum(quantity
                         _sold) FROM 
                         products p, 
                         sales s WHERE 
                         p.prod_id = 
                         s.prod_id AND
                         p.prod_category
                         _id =203 GROUP
                         BY prod_name
    ```
    
    输出显示该计划是已接受的，这意味着它位于该语句的计划基线中。此外，来源为 `AUTO-CAPTURE`，这意味着该语句是自动捕获的，而不是手动载入的。
    
4.  解释该语句的计划，并验证优化器（optimizer）正在使用此计划。
    
    例如，按如下方式解释计划，然后显示它：
    
    ```
    EXPLAIN PLAN FOR  
      SELECT /* q1_group_by */ prod_name, sum(quantity_sold)
      FROM   products p, sales s
      WHERE  p.prod_id = s.prod_id
      AND    p.prod_category_id =203
      GROUP BY prod_name;
    
    SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(null, null, 'basic +note'));
    ```
    
    示例输出如下所示：
    
    ```
    Plan hash value: 1117033222
     
    ------------------------------------------
    | Id  | Operation             | Name     |
    ------------------------------------------
    |   0 | SELECT STATEMENT      |          |
    |   1 |  HASH GROUP BY        |          |
    |   2 |   HASH JOIN           |          |
    |   3 |    TABLE ACCESS FULL  | PRODUCTS |
    |   4 |    PARTITION RANGE ALL|          |
    |   5 |     TABLE ACCESS FULL | SALES    |
    ------------------------------------------
     
    Note
    -----
       - SQL plan baseline "SQL_PLAN_0gwbcfvzskcu242949306" used for this statement
    ```
    
    该注释表明优化器正在使用上一步骤中列出的计划名称所对应的计划。
    
5.  创建两个索引，以提高 `SELECT /* q1_group_by */` 语句的性能。
    
    例如，使用以下语句：
    
    ```
    CREATE INDEX ind_prod_cat_name 
      ON products(prod_category_id, prod_name, prod_id);
    CREATE INDEX ind_sales_prod_qty_sold 
      ON sales(prod_id, quantity_sold);
    ```
    
6.  再次执行 `select /* q1_group_by */` 语句。
    
    由于已启用自动捕获，该语句的计划基线将填充新计划。
    
7.  查询数据字典，以确保该计划已载入该语句的 SQL 计划基线。
    
    以下语句查询 `DBA_SQL_PLAN_BASELINES`（包含示例输出）。
    
    ```
    SELECT SQL_HANDLE, SQL_TEXT, PLAN_NAME, ORIGIN, ENABLED, ACCEPTED
    FROM   DBA_SQL_PLAN_BASELINES
    WHERE  SQL_HANDLE IN ('SQL_07f16c76ff893342')
    ORDER BY SQL_HANDLE, ACCEPTED;
    
    SQL_HANDLE           SQL_TEXT             PLAN_NAME              ORIGIN       ENA ACC
    -------------------- -------------------- ---------------------- ------------ --- ---
    SQL_07f16c76ff893342 SELECT /* q1_group_b SQL_PLAN_0gwbcfvzskcu2 AUTO-CAPTURE YES NO
                         y */ prod_name, sum( 0135fd6c
                         quantity_sold)
                         FROM   products p, s
                         ales s
                         WHERE  p.prod_id = s
                         .prod_id
                         AND    p.prod_catego
                         ry_id =203
                         GROUP BY prod_name
     
    SQL_07f16c76ff893342 SELECT /* q1_group_b SQL_PLAN_0gwbcfvzskcu2 AUTO-CAPTURE YES YES
                         y */ prod_name, sum( 42949306
                         quantity_sold)
                         FROM   products p, s
                         ales s
                         WHERE  p.prod_id = s
                         .prod_id
                         AND    p.prod_catego
                         ry_id =203
                         GROUP BY prod_name
    ```
    
    输出显示新计划是未接受的，这意味着它位于语句历史中，但不在 SQL 计划基线中。
    
8.  解释该语句的计划，并验证优化器正在使用原始的未建索引计划。
    
    例如，按如下方式解释计划，然后显示它：
    
    ```
    EXPLAIN PLAN FOR
      SELECT /* q1_group_by */ prod_name, sum(quantity_sold)
      FROM   products p, sales s
      WHERE  p.prod_id = s.prod_id
      AND    p.prod_category_id =203
      GROUP BY prod_name;
    SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(null, null, 'basic +note'));
    ```
    
    示例输出如下所示：
    
    ```
    Plan hash value: 1117033222
     
    ------------------------------------------
    | Id  | Operation             | Name     |
    ------------------------------------------
    |   0 | SELECT STATEMENT      |          |
    |   1 |  HASH GROUP BY        |          |
    |   2 |   HASH JOIN           |          |
    |   3 |    TABLE ACCESS FULL  | PRODUCTS |
    |   4 |    PARTITION RANGE ALL|          |
    |   5 |     TABLE ACCESS FULL | SALES    |
    ------------------------------------------
     
    Note
    -----
       - SQL plan baseline "SQL_PLAN_0gwbcfvzskcu242949306" used for this statement
    ```
    
    该注释表明优化器正在使用第 3 步中列出的计划名称所对应的计划。
    
9.  以管理员身份连接，然后创建一个演进任务，该任务考虑所有具有未接受计划的 SQL 语句。
    
    例如，执行 `DBMS_SPM.CREATE_EVOLVE_TASK` 函数，然后获取任务名称：
    
    ```
    CONNECT / AS SYSDBA
    VARIABLE cnt NUMBER
    VARIABLE tk_name VARCHAR2(50)
    VARIABLE exe_name VARCHAR2(50)
    VARIABLE evol_out CLOB
     
    EXECUTE :tk_name := DBMS_SPM.CREATE_EVOLVE_TASK( 
      sql_handle => 'SQL_07f16c76ff893342', 
      plan_name  => 'SQL_PLAN_0gwbcfvzskcu20135fd6c');
     
    SELECT :tk_name FROM DUAL;
    ```
    
    以下示例输出显示了任务名称：
    
    ```
    :EVOL_OUT
    ------------------------------------------------------------------------
    TASK_11
    ```
    
    现在任务已创建并具有唯一名称，接下来执行该任务。
    
10.  执行该任务。
     
     例如，执行 `DBMS_SPM.EXECUTE_EVOLVE_TASK` 函数（包含示例输出）：
     
     ```
     EXECUTE :exe_name :=DBMS_SPM.EXECUTE_EVOLVE_TASK(task_name=>:tk_name); 
     SELECT :exe_name FROM DUAL;
     
     :EXE_NAME
     ------------------------------------------------------------------------
     EXEC_1
     ```
     
11.  查看报告。
     
     例如，执行 `DBMS_SPM.REPORT_EVOLVE_TASK` 函数（包含示例输出）：
     
     ```
     EXECUTE :evol_out := DBMS_SPM.REPORT_EVOLVE_TASK( task_name=>:tk_name, execution_name=>:exe_name );
     SELECT :evol_out FROM DUAL;
     
     GENERAL INFORMATION SECTION
     ------------------------------------------------------------------------
      
      Task Information:
      ---------------------------------------------
      Task Name            : TASK_11
      Task Owner           : SYS
      Execution Name       : EXEC_1
      Execution Type       : SPM EVOLVE
      Scope                : COMPREHENSIVE
      Status               : COMPLETED
      Started              : 01/09/2012 12:21:27
      Finished             : 01/09/2012 12:21:29
      Last Updated         : 01/09/2012 12:21:29
      Global Time Limit    : 2147483646
      Per-Plan Time Limit  : UNUSED
      Number of Errors     : 0
     ------------------------------------------------------------------------
      
     SUMMARY SECTION
     ------------------------------------------------------------------------
       Number of plans processed  : 1
       Number of findings         : 1
       Number of recommendations  : 1
       Number of errors           : 0
     ------------------------------------------------------------------------
      
     DETAILS SECTION
     ------------------------------------------------------------------------
      Object ID         : 2
      Test Plan Name    : SQL_PLAN_0gwbcfvzskcu20135fd6c
      Base Plan Name    : SQL_PLAN_0gwbcfvzskcu242949306
      SQL Handle        : SQL_07f16c76ff893342
      Parsing Schema    : SH
      Test Plan Creator : SH
      SQL Text          : SELECT /*q1_group_by*/ prod_name, 
                          sum(quantity_sold) 
                          FROM products p, sales s 
                          WHERE p.prod_id=s.prod_id AND p.prod_category_id=203 
                          GROUP BY prod_name
     
     Execution Statistics:
     -----------------------------
                         Base Plan                     Test Plan
                         ----------------------------  ---------
      Elapsed Time (s):  .044336                       .012649
      CPU Time (s):      .044003                       .012445
      Buffer Gets:       360                           99
      Optimizer Cost:    924                           891
      Disk Reads:        341                           82
      Direct Writes:     0                             0
      Rows Processed:    4                             2
      Executions:        5                             9
     
     
     FINDINGS SECTION
     ------------------------------------------------------------------------
     
     Findings (1):
     -----------------------------
      1. The plan was verified in 2.18 seconds. It passed the benefit 
         criterion because its verified performance was 2.01 times 
         better than that of the baseline plan.
     
      Recommendation:
     -----------------------------
      Consider accepting the plan. Execute
      dbms_spm.accept_sql_plan_baseline(task_name => 'TASK_11', 
      object_id => 2, task_owner => 'SYS');
     
     EXPLAIN PLANS SECTION
     ------------------------------------------------------------------------
     
     Baseline Plan
     -----------------------------
      Plan Id          : 1
      Plan Hash Value  : 1117033222
     
     -----------------------------------------------------------------------
     | Id| Operation               | Name   | Rows | Bytes   |Cost | Time  |
     -----------------------------------------------------------------------
     | 0 | SELECT STATEMENT        |        |   21 |     861 |924| 00:00:12|
     | 1 |   HASH GROUP BY         |        |   21 |     861 |924| 00:00:12|
     | *2|    HASH JOIN            |        |267996|10987836 |742| 00:00:09|
     | *3|     TABLE ACCESS FULL   |PRODUCTS|   21 |     714 |  2| 00:00:01|
     | 4 |     PARTITION RANGE ALL |        |918843| 6431901 |662| 00:00:08|
     | 5 |      TABLE ACCESS FULL  |SALES   |918843| 6431901 |662| 00:00:08|
     -----------------------------------------------------------------------
     
     Predicate Information (identified by operation id):
     ------------------------------------------
     * 2 - access("P"."PROD_ID"="S"."PROD_ID")
     * 3 - filter("P"."PROD_CATEGORY_ID"=203)
       
     Test Plan
     -----------------------------
      Plan Id          : 2
      Plan Hash Value  : 20315500
     
     ------------------------------------------------------------------------
     |Id| Operation            | Name             | Rows |Bytes |Cost| Time |
     ------------------------------------------------------------------------
     | 0|SELECT STATEMENT      |                  |   21|   861|891|00:00:11|
     | 1|  SORT GROUP BY NOSORT|                  |   21|   861|891|00:00:11|
     | 2|   NESTED LOOPS       |                  |267K |10987K|891|00:00:11|
     |*3|    INDEX RANGE SCAN  |IND_PROD_CAT_NAME |   21|   714|  1|00:00:01|
     |*4|    INDEX RANGE SCAN  |IND_SALES_PROD_QTY|12762|  9334| 42|00:00:01|
     ------------------------------------------------------------------------
     
     Predicate Information (identified by operation id):
     ------------------------------------------
     * 3 - access("P"."PROD_CATEGORY_ID"=203)
     * 4 - access("P"."PROD_ID"="S"."PROD_ID")
     ```
     
     该报告表明，使用这两个新索引的新执行计划比原始计划执行得更好。
     
12.  实现演进任务的建议。
     
     例如，执行 `IMPLEMENT_EVOLVE_TASK` 函数：
     
     ```
     BEGIN 
       :cnt := DBMS_SPM.IMPLEMENT_EVOLVE_TASK( 
         task_name=>:tk_name, execution_name=>:exe_name );
     END;
     ```
     
13.  查询数据字典，以确保新计划是已接受的。
     
     该查询提供以下示例输出：
     
     ```
     SELECT SQL_HANDLE, SQL_TEXT, PLAN_NAME, ORIGIN, ENABLED, ACCEPTED
     FROM   DBA_SQL_PLAN_BASELINES
     WHERE  SQL_HANDLE IN ('SQL_07f16c76ff893342')
     ORDER BY SQL_HANDLE, ACCEPTED;
     
     SQL_HANDLE           SQL_TEXT             PLAN_NAME              ORIGIN       ENA ACC
     -------------------- -------------------- ---------------------- ------------ --- ---
     SQL_07f16c76ff893342 SELECT /* q1_group_b SQL_PLAN_0gwbcfvzskcu2 AUTO-CAPTURE YES YES
                          y */ prod_name, sum( 0135fd6c
                          quantity_sold)
                          FROM   products p, s
                          ales s
                          WHERE  p.prod_id = s
                          .prod_id
                          AND    p.prod_catego
                          ry_id =203
                          GROUP BY prod_name
     
     SQL_07f16c76ff893342 SELECT /* q1_group_b SQL_PLAN_0gwbcfvzskcu2 AUTO-CAPTURE YES YES
                          y */ prod_name, sum( 42949306
                          quantity_sold)
                          FROM   products p, s
                          ales s
                          WHERE  p.prod_id = s
                          .prod_id
                          AND    p.prod_catego
                          ry_id =203
                          GROUP BY prod_name
     ```
     
     输出显示新计划是已接受的。
     
14.  在示例之后进行清理。
     
     例如，输入以下语句：
     
     ```
     EXEC :cnt := DBMS_SPM.DROP_SQL_PLAN_BASELINE('SQL_07f16c76ff893342');
     EXEC :cnt := DBMS_SPM.DROP_SQL_PLAN_BASELINE('SQL_9049245213a986b3');
     EXEC :cnt := DBMS_SPM.DROP_SQL_PLAN_BASELINE('SQL_bb77077f5f90a36b');
     EXEC :cnt := DBMS_SPM.DROP_SQL_PLAN_BASELINE('SQL_02a86218930bbb20');
     DELETE FROM SQLLOG$;
     CONNECT sh
     -- enter password
     DROP INDEX IND_SALES_PROD_QTY_SOLD;
     DROP INDEX IND_PROD_CAT_NAME;
     ```
     

> 另请参阅：
> 
> -   "[管理 SPM 演进顾问任务](managing-sql-plan-baselines.zh.md)"
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS150)，了解有关 `DBMS_SPM` 演进函数的更多信息

## 删除 SQL 计划基线

您可以从 SQL 计划基线中删除部分或全部计划。在测试 SQL 计划管理时，此技术有时很有用。

使用 `DBMS_SPM.DROP_SQL_PLAN_BASELINE` 函数删除计划。此函数返回已删除计划的数量。下表说明了输入参数。

表 29-11 DROP\_SQL\_PLAN\_BASELINE 参数

| 函数参数     | 说明                                                                                                              |
| ------------ | ----------------------------------------------------------------------------------------------------------------- |
| `sql_handle` | SQL 语句标识符。                                                                                                  |
| `plan_name`  | 特定计划的名称。默认值 `NULL` 将删除与 `sql_handle` 标识的 SQL 语句关联的所有计划。                              |

本节说明如何从命令行删除基线。在 Cloud Control 中，从“SQL 计划基线”子页面选择一个计划，然后单击“删除”。

本教程假设您要删除以下 SQL 语句的所有计划，从而有效地删除 SQL 计划基线：

```
SELECT /* repeatable_sql */ COUNT(*) FROM hr.jobs;
```

要删除 SQL 计划基线：

1.  使用适当的权限将 SQL\*Plus 连接到数据库，然后查询数据字典以获取计划基线。
    
    以下语句查询 `DBA_SQL_PLAN_BASELINES`（包含示例输出）：
    
    ```
    SQL> SELECT SQL_HANDLE, SQL_TEXT, PLAN_NAME, ORIGIN,
      2         ENABLED, ACCEPTED
      3  FROM   DBA_SQL_PLAN_BASELINES
      4  WHERE  SQL_TEXT LIKE 'SELECT /* repeatable_sql%';
    
    SQL_HANDLE           SQL_TEXT             PLAN_NAME              ORIGIN       ENA ACC
    -------------------- -------------------- ---------------------- ------------ --- ---
    SQL_b6b0d1c71cd1807b SELECT /* repeatable SQL_PLAN_bdc6jswfd303v AUTO-CAPTURE YES YES
                         _sql */ count(*)     2f1e9c20
                         from hr.jobs
    ```
    
2.  删除该语句的 SQL 计划基线。
    
    以下示例删除 SQL 句柄为 `SQL_b6b0d1c71cd1807b` 的计划基线，并返回已删除计划的数量。使用计划名称（`plan_name`）、SQL 句柄（`sql_handle`）或任何其他计划条件来指定计划基线。`table_name` 参数是必填的。
    
    ```
    DECLARE
      v_dropped_plans number;
    BEGIN
      v_dropped_plans := DBMS_SPM.DROP_SQL_PLAN_BASELINE (
         sql_handle => 'SQL_b6b0d1c71cd1807b'
    );
      DBMS_OUTPUT.PUT_LINE('dropped ' || v_dropped_plans || ' plans');
    END;
    /
    ```
    
3.  确认这些计划已被删除。
    
    例如，执行以下查询：
    
    ```
    SELECT SQL_HANDLE, SQL_TEXT, PLAN_NAME, ORIGIN,
           ENABLED, ACCEPTED
    FROM   DBA_SQL_PLAN_BASELINES
    WHERE  SQL_TEXT LIKE 'SELECT /* repeatable_sql%';
     
    no rows selected
    ```
    

> 另请参阅：
> 
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68164)，了解 `DROP_SQL_PLAN_BASELINE` 函数

## 管理 SQL 管理库

SQL 管理库（SQL management base）是数据字典的一部分，驻留在 `SYSAUX` 表空间中。它存储语句日志、计划历史、SQL 计划基线和 SQL 配置文件（SQL profiles）。

### 关于管理 SMB

使用 `DBMS_SPM.CONFIGURE` 过程为 SMB 设置配置选项，并维护 SQL 计划基线。

`DBA_SQL_MANAGEMENT_CONFIG` 视图显示 SMB 的当前配置设置。下表说明了 `PARAMETER_NAME` 列中的参数。

表 29-12 DBA\_SQL\_MANAGEMENT\_CONFIG.PARAMETER\_NAME 中的参数

| 参数                                | 说明                                                                                                                                                                                                                                                          |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SPACE_BUDGET_PERCENT`              | SQL 管理库可以使用的 `SYSAUX` 空间的最大百分比。默认值为 10。此限制的允许范围为 1% 至 50%。                                                                                                                                                                      |
| `PLAN_RETENTION_WEEKS`              | 在清除未使用的计划之前将其保留的周数。默认值为 53。                                                                                                                                                                                                           |
| `AUTO_CAPTURE_PARSING_SCHEMA_NAME`  | 一个格式为 `(% LIKE a OR % LIKE b ...) AND (% NOT LIKE c AND % NOT LIKE d ...)` 的列表，它是解析模式名过滤器的内部表示形式。如果不存在解析模式过滤器，则外层合取的一侧将不存在。                                                                                  |
| `AUTO_CAPTURE_MODULE`               | 一个格式为 `(% LIKE a OR % LIKE b ...) AND (% NOT LIKE c AND % NOT LIKE d ...)` 的列表，它是模块过滤器的内部表示形式。如果不存在模块过滤器，则外层合取的一侧将不存在。                                                                                            |
| `AUTO_CAPTURE_ACTION`               | 一个格式为 `(% LIKE a OR % LIKE b ...) AND (% NOT LIKE c AND % NOT LIKE d ...)` 的列表，它是操作过滤器的内部表示形式。如果不存在操作过滤器，则外层合取的一侧将不存在。                                                                                            |
| `AUTO_CAPTURE_SQL_TEXT`             | 一个格式为 `(% LIKE a OR % LIKE b ...) AND (% NOT LIKE c AND % NOT LIKE d ...)` 的列表，它是 SQL 文本过滤器的内部表示形式。如果不存在 SQL 文本过滤器，则外层合取的一侧将不存在。                                                                                  |

> 另请参阅：
>
> -   "[自动初始计划捕获的资格](overview-of-sql-plan-management.zh.md)"
>
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-4E9C3D2A-93B8-49C5-9169-C54A9EB7431C)，了解有关 `DBA_SQL_MANAGEMENT_CONFIG` 的更多信息
>
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-D855D4B9-D071-4BB2-A554-38479867DE76)，了解有关 `DBMS_SPM.CONFIGURE` 的更多信息

### 更改 SMB 的磁盘空间限制

每周运行的后台进程会测量 SMB 占用的总空间。

当超出定义的限制时，该进程会向警报日志写入一条警告。数据库每周生成一次警报，直到提高 SMB 空间限制、增大 `SYSAUX` 表空间的大小，或通过清除 SQL 管理对象（SQL 计划基线或 SQL 配置文件）来减少 SMB 使用的磁盘空间为止。本任务说明如何使用 `DBMS_SPM.CONFIGURE` 过程更改此限制。

假设

本教程假定以下情况：

-   当前 SMB 空间限制为默认值 10%。
    
-   您希望将百分比限制更改为 30%。
    

要更改 SMB 的百分比限制：

1.  使用相应的权限将 SQL\*Plus 连接到数据库，然后查询数据字典以查看当前的空间预算百分比。
    
    例如，执行以下查询（含示例输出）：
    
    ```
    SELECT PARAMETER_NAME, PARAMETER_VALUE AS "%_LIMIT", 
           ( SELECT sum(bytes/1024/1024) FROM DBA_DATA_FILES 
             WHERE TABLESPACE_NAME = 'SYSAUX' ) AS SYSAUX_SIZE_IN_MB,
           PARAMETER_VALUE/100 * 
           ( SELECT sum(bytes/1024/1024) FROM DBA_DATA_FILES 
             WHERE TABLESPACE_NAME = 'SYSAUX' ) AS "CURRENT_LIMIT_IN_MB"
    FROM DBA_SQL_MANAGEMENT_CONFIG
    WHERE PARAMETER_NAME = 'SPACE_BUDGET_PERCENT';
    
    PARAMETER_NAME          %_LIMIT SYSAUX_SIZE_IN_MB CURRENT_LIMIT_IN_MB
    -------------------- ---------- ----------------- -------------------
    SPACE_BUDGET_PERCENT         10          211.4375            21.14375
    ```
    
2.  更改百分比设置。
    
    例如，执行以下命令将设置更改为 30%：
    
    ```
    EXECUTE DBMS_SPM.CONFIGURE('space_budget_percent',30);
    ```
    
3.  查询数据字典以确认更改。
    
    例如，执行以下联接查询（含示例输出）：
    
    ```
    SELECT PARAMETER_NAME, PARAMETER_VALUE AS "%_LIMIT", 
           ( SELECT sum(bytes/1024/1024) FROM DBA_DATA_FILES 
             WHERE TABLESPACE_NAME = 'SYSAUX' ) AS SYSAUX_SIZE_IN_MB,
           PARAMETER_VALUE/100 * 
           ( SELECT sum(bytes/1024/1024) FROM DBA_DATA_FILES 
             WHERE TABLESPACE_NAME = 'SYSAUX' ) AS "CURRENT_LIMIT_IN_MB"
    FROM   DBA_SQL_MANAGEMENT_CONFIG
    WHERE  PARAMETER_NAME = 'SPACE_BUDGET_PERCENT';
    
    PARAMETER_NAME          %_LIMIT SYSAUX_SIZE_IN_MB CURRENT_LIMIT_IN_MB
    -------------------- ---------- ----------------- -------------------
    SPACE_BUDGET_PERCENT         30          211.4375            63.43125
    ```
    

> 另请参阅：
>
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68159)，了解有关 `DBMS_SPM.CONFIGURE` 过程的更多信息

### 更改 SMB 中的计划保留策略

一个每周计划执行的清除任务管理着 SQL 计划管理所使用的磁盘空间。

该任务作为维护窗口中的自动任务运行。数据库会根据该计划存储在 SMB 中的 `LAST_EXECUTED` 时间戳，清除未被使用时间超过计划保留期的计划。默认保留期为 53 周。该期限的范围为 5 至 523 周。

本任务说明如何使用 `DBMS_SPM.CONFIGURE` 过程更改计划保留期。在 Cloud Control 中，可在 SQL 计划基线子页（见 [图 29-1](managing-sql-plan-baselines.zh.md)）设置计划保留策略。

要更改 SMB 的计划保留期：

1.  使用相应的权限将 SQL\*Plus 连接到数据库，然后查询数据字典以查看当前的计划保留期。
    
    例如，执行以下查询（含示例输出）：
    
    ```
    SQL> SELECT PARAMETER_NAME, PARAMETER_VALUE
      2  FROM   DBA_SQL_MANAGEMENT_CONFIG
      3  WHERE  PARAMETER_NAME = 'PLAN_RETENTION_WEEKS';
     
    PARAMETER_NAME                 PARAMETER_VALUE
    ------------------------------ ---------------
    PLAN_RETENTION_WEEKS                        53
    ```
    
2.  更改保留期。
    
    例如，执行 `CONFIGURE` 过程将期限更改为 105 周：
    
    ```
    EXECUTE DBMS_SPM.CONFIGURE('plan_retention_weeks',105);
    ```
    
3.  查询数据字典以确认更改。
    
    例如，执行以下查询：
    
    ```
    SQL> SELECT PARAMETER_NAME, PARAMETER_VALUE
      2  FROM   DBA_SQL_MANAGEMENT_CONFIG
      3  WHERE  PARAMETER_NAME = 'PLAN_RETENTION_WEEKS';
     
    PARAMETER_NAME                 PARAMETER_VALUE
    ------------------------------ ---------------
    PLAN_RETENTION_WEEKS                       105
    ```
    

> 另请参阅：
>
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68159)，了解有关 `CONFIGURE` 过程的更多信息
