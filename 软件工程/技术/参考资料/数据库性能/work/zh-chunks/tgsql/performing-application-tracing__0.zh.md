# 23 执行应用程序跟踪

本章说明端到端应用程序跟踪（end-to-end application tracing）是什么，以及如何生成和读取跟踪文件（trace file）。

> 另请参阅：
>
> [SQL\*Plus User's Guide and Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQPUG534)，了解如何使用 Autotrace 跟踪和调优 SQL\*Plus 语句

## 端到端应用程序跟踪概述

端到端应用程序跟踪可以按客户端标识符（client identifier）、服务（service）、模块（module）、操作（action）、会话（session）、实例（instance）或整个数据库来识别过高数据库工作负载的来源，例如高负载 SQL 语句。

在多级（multitier）环境中，中间层会将来自终端客户端的请求路由到不同的数据库会话，因此很难跨数据库会话跟踪某个客户端。端到端应用程序跟踪是一种基础设施，它使用客户端 ID 唯一地跟踪某个终端客户端从所有级层到数据库的路径，并提供该终端客户端在数据库中正在执行的操作的相关信息。

### 端到端应用程序跟踪的用途

端到端应用程序跟踪简化了多级环境中性能问题的诊断。

例如，您可以识别过高数据库工作负载（例如高负载 SQL 语句）的来源，并联系负责的用户。同样，遇到问题的用户也可以联系您。然后，您可以识别该用户会话在非 CDB（容器数据库，Container Database）或 PDB（可插拔数据库，Pluggable Database）级别正在执行的操作

端到端应用程序跟踪还通过跟踪服务中的特定模块和操作来简化应用程序工作负载的管理。模块和操作名称由应用程序开发人员设置。例如，您可以使用 `DBMS_APPLICATION_INFO` 包中的 `SET_MODULE` 和 `SET_ACTION` 过程在 PL/SQL 程序中设置这些值。

端到端应用程序跟踪可以按以下条件识别数据库中的工作负载问题：

-   客户端标识符

    根据登录 ID 指定最终用户，例如 `HR.HR`

-   服务

    指定一组具有共同属性、服务级别阈值和优先级的应用程序；或者指定单个应用程序，例如会计应用程序的 `ACCTG`

-   模块

    指定应用程序的功能块，例如应收账款（Accounts Receivable）或总账（General Ledger）

-   操作

    指定模块中的某个操作，例如 `INSERT` 或 `UPDATE` 操作

-   会话

    根据本地实例上给定的数据库会话标识符（SID）指定一个会话

-   实例

    根据实例名称指定给定的数据库实例

-   容器

    指定 CDB 中的容器

### 多租户环境中的端到端应用程序跟踪

从 Oracle Database 12c 第 2 版（12.2）开始，当您连接到 CDB 中的某个容器时，新的 `V$` 视图允许对特定于该容器的跟踪文件进行读取访问。

主要用例包括：

-   CDB 管理员必须查看来自特定 PDB 的跟踪信息。

    `V$DIAG_TRACE_FILE` 视图列出 ADR（自动诊断仓库，Automatic Diagnostic Repository）跟踪目录中包含来自特定 PDB 的跟踪数据的所有跟踪文件。`V$DIAG_TRACE_FILE_CONTENTS` 显示这些跟踪文件的内容。

-   PDB 管理员必须查看来自特定 PDB 的跟踪信息。

    您可以使用 SQL 跟踪（SQL Trace）为在 PDB 应用程序中执行的 SQL 语句收集诊断数据。跟踪数据包括 SQL 跟踪（事件 10046）和优化器跟踪（事件 10053）。使用 `V$` 视图，开发人员无需访问整个跟踪文件即可仅访问 SQL 或优化器跟踪记录。

为了使用户和工具能够确定哪个 PDB 与某个文件或文件的某一部分相关联，跟踪文件、事件转储（incident dump）和日志文件中存在 PDB 注释。PDB 信息是存储在每个跟踪文件的 `.trm` 文件中的结构化元数据的一部分。每条记录捕获以下属性：

-   `CON_ID`，即与数据关联的容器的 ID

-   `CON_UID`，即容器的唯一 ID

-   `NAME`，即容器的名称

> 另请参阅：
>
> [用于应用程序跟踪的视图](performing-application-tracing.zh.md)

### 端到端应用程序跟踪的工具

SQL 跟踪工具（SQL Trace facility）和 TKPROF 是两种基本的性能诊断工具，可以帮助您准确评估应用程序所运行的 SQL 语句的效率。

为获得最佳结果，请将这些工具与 `EXPLAIN PLAN` 结合使用，而不是单独使用 `EXPLAIN PLAN`。跟踪信息写入文件后，您可以使用 TRCSESS 实用程序合并这些数据，然后使用 TKPROF 或 SQL 跟踪进行诊断。

端到端应用程序跟踪的推荐界面是 Oracle Enterprise Manager Cloud Control（Cloud Control）。使用 Cloud Control，您可以查看每种使用者（consumer）类型的使用量最高的使用者，并为特定的使用者启用或禁用统计信息收集和 SQL 跟踪。如果 Cloud Control 不可用，则可以使用 `DBMS_MONITOR` API 管理此功能。

> 另请参阅：
>
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-951568BF-D798-4456-8478-15FEEBA0C78E)，了解有关 `DBMS_MONITOR`、`DBMS_SESSION`、`DBMS_SERVICE` 和 `DBMS_APPLICATION_INFO` 包的信息

#### SQL 跟踪工具概述

SQL 跟踪工具提供有关单个 SQL 语句的性能信息。

SQL 跟踪为每条语句生成以下统计信息：

-   解析（parse）、执行（execute）和提取（fetch）计数

-   CPU 时间和经过时间（耗时）

-   物理读取和逻辑读取

-   处理的行数

-   库缓存（library cache）未命中次数

-   每次解析发生时的用户名

-   每次提交（commit）和回滚（rollback）

-   每条 SQL 语句的等待事件（wait event）数据，以及每个跟踪文件的摘要

如果 SQL 语句的游标（cursor）已关闭，则 SQL 跟踪还会提供行源（row source）信息，包括：

-   显示每条 SQL 语句实际执行计划（execution plan）的行操作

-   每一行操作的行数、一致性读取次数、物理读取次数、物理写入次数以及经过的时间

虽然您可以为会话或实例启用 SQL 跟踪工具，但 Oracle 建议您改用 `DBMS_SESSION` 或 `DBMS_MONITOR` 包。当为会话或实例启用 SQL 跟踪工具时，在用户会话或实例中执行的所有 SQL 语句的性能统计信息都会放入跟踪文件中。使用 SQL 跟踪工具可能会影响性能，并可能导致系统开销增加、CPU 使用过多以及磁盘空间不足。

TRCSESS 命令行实用程序根据特定条件（例如会话或客户端 ID）合并来自多个跟踪文件的跟踪信息。

> 另请参阅：
>
> -   [TRCSESS](performing-application-tracing.zh.md)
>
> -   [启用端到端应用程序跟踪](performing-application-tracing.zh.md)，了解如何使用 `DBMS_SESSION` 或 `DBMS_MONITOR` 包为会话或实例启用 SQL 跟踪

#### TKPROF 概述

要格式化跟踪文件的内容，并将输出放入可读的输出文件中，请运行 TKPROF 程序。

TKPROF 还可以执行以下操作：

-   创建将统计信息存储在数据库中的 SQL 脚本

-   确定 SQL 语句的执行计划

TKPROF 报告执行的每条语句及其消耗的资源、被调用的次数以及处理的行数。利用此信息，您可以定位使用资源最多的语句。在具备基线（baseline）的情况下，您可以评估在完成相应工作的前提下所使用的资源是否合理。

## 为端到端跟踪启用统计信息收集

要使用 PL/SQL 收集适当的统计信息，您必须使用 `DBMS_MONITOR` 中的过程为客户端标识符、服务、模块或操作启用统计信息收集。

默认级别是会话级统计信息收集。统计信息收集对数据库是全局的，并且在数据库实例重新启动后仍会继续。

### 为客户端 ID 启用统计信息收集

`CLIENT_ID_STAT_ENABLE` 过程为给定的客户端 ID 启用统计信息收集，而 `CLIENT_ID_STAT_DISABLE` 过程则禁用它。

您可以在 `V$SESSION` 的 `CLIENT_IDENTIFIER` 列中查看客户端标识符。

假设

本教程假设您要为 ID 为 `oe.oe` 的客户端启用然后禁用统计信息收集。

要为客户端标识符启用和禁用统计信息收集：

1.  启动 SQL\*Plus，然后使用相应的权限连接到数据库。

2.  为 `oe.oe` 启用统计信息收集。

    例如，运行以下命令：

    ```
    EXECUTE DBMS_MONITOR.CLIENT_ID_STAT_ENABLE(client_id => 'OE.OE');
    ```

3.  为 `oe.oe` 禁用统计信息收集。

    例如，运行以下命令：

    ```
    EXECUTE DBMS_MONITOR.CLIENT_ID_STAT_DISABLE(client_id => 'OE.OE');
    ```

### 为服务、模块和操作启用统计信息收集

`SERV_MOD_ACT_STAT_ENABLE` 过程为服务、模块和操作的组合启用统计信息收集，而 `SERV_MOD_ACT_STAT_DISABLE` 过程则为服务、模块和操作的组合禁用统计信息收集。

当您使用前面的 `DBMS_MONITOR` 过程更改模块或操作时，更改将在会话中执行下一次用户调用（user call）时生效。例如，如果某个会话中的模块设置为 `module1`，并且在该会话的一次用户调用中将模块重置为 `module2`，则在此次用户调用期间模块仍为 `module1`。模块会在会话中的下一次用户调用时更改为 `module2`。

假设

本教程假设您要按如下方式收集统计信息：

-   针对 `ACCTG` 服务

-   针对 `PAYROLL` 模块中的所有操作

-   针对 `GLEDGER` 模块中的 `INSERT ITEM` 操作

要为服务、模块和操作启用和禁用统计信息收集：

1.  启动 SQL\*Plus，然后使用相应的权限连接到数据库。

2.  为所需的服务、模块和操作启用统计信息收集。

    例如，运行以下命令：

    ```
    BEGIN 
      DBMS_MONITOR.SERV_MOD_ACT_STAT_ENABLE(
        service_name => 'ACCTG'   
    ,   module_name  => 'PAYROLL' );
    END;
    
    BEGIN 
      DBMS_MONITOR.SERV_MOD_ACT_STAT_ENABLE(
        service_name => 'ACCTG'      
    ,   module_name  => 'GLEDGER'     
    ,   action_name  => 'INSERT ITEM' );
    END;
    ```

3.  为先前指定的服务、模块和操作组合禁用统计信息收集。

    例如，运行以下命令：

    ```
    BEGIN 
      DBMS_MONITOR.SERV_MOD_ACT_STAT_DISABLE(
        service_name => 'ACCTG'       
    ,   module_name  => 'GLEDGER'     
    ,   action_name  => 'INSERT ITEM' );
    END;
    ```

## 启用端到端应用程序跟踪

要为客户端标识符、服务、模块、操作、会话、实例或数据库启用跟踪，请执行 `DBMS_MONITOR` 包中的相应过程。

根据您提供的条件，特定的跟踪信息会被捕获到一组跟踪文件中，并合并为一个输出跟踪文件。您可以按以下条件为特定的诊断和工作负载管理启用跟踪：

> 另请参阅：
>
> [Oracle Database Administrator's Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN-GUID-34137402-19A6-4134-93AE-D6DD02242F61)，了解有关如何定位跟踪文件的信息

### 为客户端标识符启用跟踪

要为指定的客户端标识符在数据库范围内全局启用跟踪，请使用 `DBMS_MONITOR.CLIENT_ID_TRACE_ENABLE` 过程。

`CLIENT_ID_TRACE_DISABLE` 过程为给定的客户端标识符在数据库范围内全局禁用跟踪。

假设

本教程假设如下：

-   `OE.OE` 是要为其启用 SQL 跟踪的客户端标识符。

-   您希望在跟踪中包含等待信息。

-   您希望从跟踪中排除绑定（bind）信息。

要为客户端标识符启用和禁用跟踪：

1.  启动 SQL\*Plus，然后使用相应的权限连接到数据库。

2.  为客户端启用跟踪。

    例如，执行以下程序：

    ```
    BEGIN 
      DBMS_MONITOR.CLIENT_ID_TRACE_ENABLE(
        client_id => 'OE.OE' ,      
        waits     => true    ,      
        binds     => false   );
    END;
    ```

3.  为客户端禁用跟踪。

    例如，执行以下命令：

    ```
    EXECUTE DBMS_MONITOR.CLIENT_ID_TRACE_DISABLE(client_id => 'OE.OE');
    ```

### 为服务、模块和操作启用跟踪

`DBMS_MONITOR.SERV_MOD_ACT_TRACE_ENABLE` 过程为数据库全局启用针对服务名称、模块和操作的指定组合的 SQL 跟踪，除非该过程指定了数据库实例名称。

`SERV_MOD_ACT_TRACE_DISABLE` 过程在所有已启用的实例上为给定的服务名称、模块和操作名称组合全局禁用跟踪。

假设

本教程假设如下：

-   您希望为 `ACCTG` 服务启用跟踪。

-   您希望为 `ACCTG` 服务和 `PAYROLL` 模块的组合中的所有操作启用跟踪。

-   您希望在跟踪中包含等待信息。

-   您希望从跟踪中排除绑定信息。

-   您希望仅为 `inst1` 实例启用跟踪。

要为服务、模块和操作启用和禁用跟踪：

1.  启动 SQL\*Plus，然后使用相应的权限连接到数据库。

2.  为服务、模块和操作启用跟踪。

    例如，执行以下命令：

    ```
    BEGIN 
      DBMS_MONITOR.SERV_MOD_ACT_TRACE_ENABLE(
        service_name  => 'ACCTG'   ,
        module_name   => 'PAYROLL' ,
        waits         =>  true     ,
        binds         =>  false    ,
        instance_name => 'inst1'   );
    END;
    ```

3.  为服务、模块和操作禁用跟踪。

    例如，执行以下命令：

    ```
    BEGIN 
      DBMS_MONITOR.SERV_MOD_ACT_TRACE_DISABLE(
        service_name  => 'ACCTG'   ,
        module_name   => 'PAYROLL' ,
        instance_name => 'inst1'   );
    END;
    ```

### 为会话启用跟踪

`SESSION_TRACE_ENABLE` 过程为本地实例上给定的数据库会话标识符（SID）启用跟踪。

`DBMS_MONITOR` 包只能由具有 DBA 角色的用户调用，而用户也可以通过调用 `DBMS_SESSION.SESSION_TRACE_ENABLE` 过程为自己的会话启用 SQL 跟踪，如下例所示：

```
BEGIN 
  DBMS_SESSION.SESSION_TRACE_ENABLE(
    waits => true
  , binds => false);
END;
```

假设

本教程假设如下：

-   您希望使用管理员权限登录数据库。

-   用户 `OE` 有一个活动会话。

-   您希望临时为 `OE` 会话启用跟踪。

-   您希望在跟踪中包含等待信息。

-   您希望从跟踪中排除绑定信息。

要为会话启用和禁用跟踪：

1.  启动 SQL\*Plus，然后使用管理员权限登录数据库。

2.  确定要跟踪的会话的会话 ID 和序列号（serial number）值。

    例如，按如下方式查询 `V$SESSION`：

    ```
    SELECT SID, SERIAL#, USERNAME 
    FROM   V$SESSION
    WHERE  USERNAME = 'OE';
    
           SID    SERIAL# USERNAME
    ---------- ---------- ------------------------------
            27         60 OE
    ```

3.  使用上一步中的值为特定会话启用跟踪。

    例如，执行以下程序为 `OE` 会话启用跟踪，其中 `true` 参数在跟踪中包含等待信息，`false` 参数从跟踪中排除绑定信息：

    ```
    BEGIN 
      DBMS_MONITOR.SESSION_TRACE_ENABLE(
        session_id => 27 
      , serial_num => 60
      , waits      => true
      , binds      => false);
    END;
    ```

4.  为会话禁用跟踪。

    `SESSION_TRACE_DISABLE` 过程为给定的数据库会话标识符（SID）和序列号禁用跟踪。例如：

    ```
    BEGIN
      DBMS_MONITOR.SESSION_TRACE_DISABLE(
        session_id => 27
      , serial_num => 60);
    END;
    ```

### 为实例或数据库启用跟踪

`DBMS_MONITOR.DATABASE_TRACE_ENABLE` 过程会覆盖所有其他会话级跟踪，但与客户端标识符、服务、模块和操作跟踪互补。所有当前和将来的会话都会启用跟踪。

在您调用 `DATABASE_TRACE_DISABLE` 过程之前，所有新会话都会继承此过程指定的等待和绑定信息。当您使用 `instance_name` 参数调用此过程时，该过程会重置指定实例的会话级 SQL 跟踪。如果您在不带 `instance_name` 参数的情况下调用此过程，则该过程会重置整个数据库的会话级 SQL 跟踪。

先决条件

您必须具有管理员权限才能执行 `DATABASE_TRACE_ENABLE` 过程。

假设

本教程假设如下：

-   您希望为 `inst1` 实例中的所有 SQL 启用跟踪。

-   您希望跟踪中包含等待信息。

-   您不希望跟踪中包含绑定信息。

要为实例或数据库启用和禁用跟踪：

1.  启动 SQL\*Plus，然后使用必要的权限登录数据库。

2.  调用 `DATABASE_TRACE_ENABLE` 过程为给定的实例或整个数据库启用 SQL 跟踪。

    例如，执行以下程序，其中 `true` 参数指定跟踪中包含等待信息，`false` 参数指定跟踪中不包含绑定信息：

    ```
    BEGIN 
      DBMS_MONITOR.DATABASE_TRACE_ENABLE(
        waits         => true
      , binds         => false
      , instance_name => 'inst1' );
    END;
    ```

3.  禁用跟踪。

    `DATABASE_TRACE_DISABLE` 过程会禁用跟踪。例如，以下程序为 `inst1` 禁用跟踪：

    ```
    EXECUTE DBMS_MONITOR.DATABASE_TRACE_DISABLE(instance_name => 'inst1');
    ```

    要为整个数据库禁用 SQL 跟踪，请在不指定 `instance_name` 参数的情况下调用 `DATABASE_TRACE_DISABLE` 过程：

    ```
    EXECUTE DBMS_MONITOR.DATABASE_TRACE_DISABLE();
    ```

## 使用 SQL 跟踪和 TKPROF 生成输出文件

本节说明使用 SQL 跟踪和 TKPROF 的基本过程。

生成输出文件的过程如下：

1.  为跟踪文件管理设置初始化参数。

    请参阅"[第 1 步：设置用于跟踪文件管理的初始化参数](performing-application-tracing.zh.md)"。

2.  为目标会话启用 SQL 跟踪工具，然后运行应用程序。此步骤将生成一个跟踪文件，其中包含应用程序发出的 SQL 语句的统计信息。

    请参阅"[第 2 步：启用 SQL 跟踪工具](performing-application-tracing.zh.md)"。

3.  运行 TKPROF，将第 2 步中创建的跟踪文件转换为可读的输出文件。此步骤可以选择创建一个 SQL 脚本，您可以使用该脚本将统计信息存储在数据库中。

    请参阅"[第 3 步：使用 TKPROF 生成输出文件](performing-application-tracing.zh.md)"。

4.  （可选）运行第 3 步生成的 SQL 脚本，将统计信息存储在数据库中。

    请参阅"[第 4 步：存储 SQL 跟踪工具统计信息](performing-application-tracing.zh.md)"。
