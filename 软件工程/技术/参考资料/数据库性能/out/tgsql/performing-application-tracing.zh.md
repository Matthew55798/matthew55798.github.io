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

### 步骤 1：设置跟踪文件管理的初始化参数

要启用跟踪文件，必须确保设置了特定的初始化参数。

当为某个会话启用 SQL 跟踪（SQL Trace）工具时，Oracle Database 会生成一个跟踪文件，其中包含该会话中被跟踪 SQL 语句的统计信息。当为某个实例启用 SQL 跟踪工具时，Oracle Database 会为每个进程分别创建一个跟踪文件。

要为跟踪文件管理设置初始化参数，请执行以下操作：

1.  按照"[表 23-1](performing-application-tracing.zh.md)"中所示，检查 `TIMED_STATISTICS`、`MAX_DUMP_FILE_SIZE` 和 `DIAGNOSTIC_DEST` 初始化参数的设置。
    
    表 23-1 启用 SQL 跟踪前要检查的初始化参数
    
    | 参数                 | 说明                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
    | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
    | `DIAGNOSTIC_DEST`    | 指定自动诊断仓库（Automatic Diagnostic Repository，ADR）主目录的位置。每个数据库实例的诊断文件都位于此专用目录中。                                                                                                                                                                                                                                                                                                                                                            |
    | `MAX_DUMP_FILE_SIZE` | 当在数据库实例级启用 SQL 跟踪工具时，对数据库的每次调用都会以操作系统的文件格式在文件中写入一行文本。这些文件的最大大小（以操作系统块为单位）由该初始化参数限制。默认值为 `UNLIMITED`。                                                                                                                                                                                                                     |
    | `TIMED_STATISTICS`   | 启用和禁用 SQL 跟踪工具对计时统计信息（如 CPU 时间和经过时间（elapsed time））的收集，以及 `V$` 视图中各种统计信息的收集。如果将 `STATISTICS_LEVEL` 设置为 `TYPICAL` 或 `ALL`，则 `TIMED_STATISTICS` 的默认值为 `true`。如果将 `STATISTICS_LEVEL` 设置为 `BASIC`，则 `TIMED_STATISTICS` 的默认值为 `false`。启用计时会为底层操作带来额外的计时调用。这是一个动态参数，同时也是一个会话参数。 |
    
2.  设计一种识别所生成跟踪文件的方法。
    
    务必知道如何按名称区分跟踪文件。您可以在程序中加入类似于 ``SELECT `program_name`' FROM DUAL`` 的语句来标记跟踪文件。然后，即可将每个文件追溯到创建它的进程。
    
    您还可以设置 `TRACEFILE_IDENTIFIER` 初始化参数来指定一个自定义标识符，该标识符将成为跟踪文件名的一部分。例如，您可以使用以下命令将 `my_trace_id` 添加到后续跟踪文件名中，以便于识别：
    
    ```
    ALTER SESSION SET TRACEFILE_IDENTIFIER = 'my_trace_id';
    ```
    
3.  如果操作系统保留多个版本的文件，则请确保版本限制足够高，以容纳您预计 SQL 跟踪工具会生成的跟踪文件数量。
    
4.  如果生成的跟踪文件可能由除您之外的操作系统用户拥有，则请确保您拥有使用 TKPROF 对其进行格式化所需的权限。
    

> 另请参阅：
> 
> -   有关 [`DIAGNOSTIC_DEST`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10280)、[`STATISTICS_LEVEL`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10214)、[`TIMED_STATISTICS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10218) 和 [`TRACEFILE_IDENTIFIER`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10220) 初始化参数的信息，请参见 Oracle Database 参考
>     
> -   有关如何控制跟踪文件大小的信息，请参见 [Oracle Database 管理员指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN11244)

### 步骤 2：启用 SQL 跟踪工具

您可以在实例级或会话级启用 SQL 跟踪工具。

要使用的包取决于级别：

-   数据库实例
    
    使用 `DBMS_MONITOR.DATABASE_TRACE_ENABLE` 过程启用跟踪，使用 `DBMS_MONITOR.DATABASE_TRACE_DISABLE` 过程禁用跟踪。
    
-   数据库会话
    
    使用 `DBMS_SESSION.SET_SQL_TRACE` 过程启用跟踪（`true`）或禁用跟踪（`false`）。
    
    > 注意：
    > 
    > 由于运行 SQL 跟踪工具会增加系统开销，因此请仅在调优 SQL 语句时启用它，并在完成后将其禁用。
    

要在数据库实例级启用和禁用跟踪，请执行以下操作：

1.  启动 SQL\*Plus，并以管理员权限连接到数据库。
    
2.  在数据库实例级启用跟踪。
    
    以下示例为 `orcl` 实例启用跟踪：
    
    ```
    EXEC DBMS_MONITOR.DATABASE_TRACE_ENABLE(INSTANCE_NAME => 'orcl');
    ```
    
3.  执行要跟踪的语句。
    
4.  禁用数据库实例的跟踪。
    
    以下示例禁用 `orcl` 实例的跟踪：
    
    ```
    EXEC DBMS_MONITOR.DATABASE_TRACE_DISABLE(INSTANCE_NAME => 'orcl');
    ```
    

要在会话级启用和禁用跟踪，请执行以下操作：

1.  启动 SQL\*Plus，并使用所需凭据连接到数据库。
    
2.  为当前会话启用跟踪。
    
    以下示例为当前会话启用跟踪：
    
    ```
    EXEC DBMS_SESSION.SET_SQL_TRACE(sql_trace => true);
    ```
    
3.  执行要跟踪的语句。
    
4.  禁用当前会话的跟踪。
    
    以下示例禁用当前会话的跟踪：
    
    ```
    EXEC DBMS_SESSION.SET_SQL_TRACE(sql_trace => false);
    ```
    

> 另请参阅：
> 
> 有关 `DBMS_MONITOR.DATABASE_TRACE_ENABLE` 的信息，请参见 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS67166)

### 步骤 3：使用 TKPROF 生成输出文件

TKPROF 接受 SQL 跟踪工具生成的跟踪文件作为输入，并生成格式化的输出文件。TKPROF 还可以生成执行计划（execution plan）。

在 SQL 跟踪工具生成跟踪文件之后，您可以：

-   对每个单独的跟踪文件运行 TKPROF，生成多个格式化输出文件，每个会话一个。
    
-   连接这些跟踪文件，然后对连接结果运行 TKPROF，为整个实例生成一个格式化输出文件。
    
-   运行 TRCSESS 命令行实用程序来合并多个跟踪文件中的跟踪信息，然后对结果运行 TKPROF。
    

TKPROF 不报告跟踪文件中记录的 `COMMIT` 和 `ROLLBACK` 语句。

> 注意：
> 
> 以下 SQL 语句在 SQL 跟踪文件中会被截断为 25 个字符：
> 
> ```
> SET ROLE
> GRANT
> ALTER USER
> ALTER ROLE
> CREATE USER
> CREATE ROLE
> ```

示例 23-1 TKPROF 输出

```
SELECT * FROM emp, dept 
WHERE emp.deptno = dept.deptno;

call   count      cpu    elapsed     disk    query current    rows
---- -------  -------  --------- -------- -------- -------  ------
Parse      1     0.16      0.29         3       13       0       0
Execute    1     0.00      0.00         0        0       0       0
Fetch      1     0.03      0.26         2        2       4      14 
 
Misses in library cache during parse: 1 
Parsing user id: (8) SCOTT 

Rows     Execution Plan
-------  --------------------------------------------------- 14  MERGE JOIN
 4   SORT JOIN
 4     TABLE ACCESS (FULL) OF 'DEPT'
14    SORT JOIN
14      TABLE ACCESS (FULL) OF 'EMP'
```

对于该语句，TKPROF 输出包括以下信息：

-   SQL 语句的文本
    
-   表格形式的 SQL 跟踪统计信息
    
-   解析（parse）和执行该语句期间的库缓存（library cache）未命中次数。
    
-   最初解析该语句的用户。
    
-   由 `EXPLAIN PLAN` 生成的执行计划。
    

TKPROF 还提供跟踪文件中用户级语句和递归 SQL（recursive SQL）调用的摘要。

### 步骤 4：存储 SQL 跟踪工具统计信息

您可能希望保留 SQL 跟踪工具为某个应用程序生成的统计信息历史，并随时间推移对它们进行比较。

`TKPROF` 可以生成一个 SQL 脚本，该脚本会创建一个表并向其中插入统计信息行。此脚本包含以下内容：

-   一条 `CREATE TABLE` 语句，用于创建一个名为 `TKPROF_TABLE` 的输出表。
    
-   `INSERT` 语句，用于向 `TKPROF_TABLE` 添加统计信息行，每个被跟踪的 SQL 语句对应一行。
    

运行 `TKPROF` 后，运行此脚本以将统计信息存储到数据库中。

#### 生成 TKPROF 输出 SQL 脚本

运行 `TKPROF` 时，使用 `INSERT` 参数指定所生成 SQL 脚本的名称。

如果省略 `INSERT` 参数，则 `TKPROF` 不会生成脚本。

#### 编辑 TKPROF 输出 SQL 脚本

在 `TKPROF` 创建 SQL 脚本之后，您可能希望在运行该脚本之前对其进行编辑。

如果您已经为之前收集的统计信息创建了输出表，并且希望向此表添加新的统计信息，则请从脚本中删除 `CREATE TABLE` 语句。这样脚本就会将新行插入到现有表中。如果您创建了多个输出表（例如，为了将不同数据库的统计信息存储在不同的表中），则可以编辑 `CREATE TABLE` 和 `INSERT` 语句来更改输出表的名称。

#### 查询输出表

创建输出表之后，使用 `SELECT` 语句进行查询。

以下 `CREATE TABLE` 语句创建 `TKPROF_TABLE`：

```
CREATE TABLE TKPROF_TABLE (

DATE_OF_INSERT    DATE,
CURSOR_NUM        NUMBER,
DEPTH             NUMBER,
USER_ID           NUMBER,
PARSE_CNT         NUMBER,
PARSE_CPU         NUMBER,
PARSE_ELAP        NUMBER,
PARSE_DISK        NUMBER,
PARSE_QUERY       NUMBER,
PARSE_CURRENT     NUMBER,
PARSE_MISS        NUMBER,
EXE_COUNT         NUMBER,
EXE_CPU           NUMBER,
EXE_ELAP          NUMBER,
EXE_DISK          NUMBER,
EXE_QUERY         NUMBER,
EXE_CURRENT       NUMBER,
EXE_MISS          NUMBER,
EXE_ROWS          NUMBER,
FETCH_COUNT       NUMBER,
FETCH_CPU         NUMBER,
FETCH_ELAP        NUMBER,
FETCH_DISK        NUMBER,
FETCH_QUERY       NUMBER,
FETCH_CURRENT     NUMBER,
FETCH_ROWS        NUMBER,
CLOCK_TICKS       NUMBER,
SQL_STATEMENT     LONG);
```

输出表中的大多数列直接对应于格式化输出文件中出现的统计信息。例如，`PARSE_CNT` 列值对应于输出文件中解析步骤的计数（count）统计信息。

下表中的列可帮助您标识一行统计信息。

表 23-2 用于标识统计信息行的 TKPROF\_TABLE 列

| 列                | 说明                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SQL_STATEMENT`   | 这是 SQL 跟踪工具为其收集统计信息行的 SQL 语句。由于此列的数据类型为 `LONG`，因此不能在表达式或 `WHERE` 子句条件中使用它。                                                                                                                                                                                                                                                                                                                                                                     |
| `DATE_OF_INSERT`  | 这是将行插入表中的日期和时间。此值与 SQL 跟踪工具收集统计信息的时间不同。                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `DEPTH`           | 这表示发出 SQL 语句时的递归级别。例如，值 0 表示用户发出了该语句。值 1 表示 Oracle Database 生成该语句作为递归调用，以处理值为 0 的语句（由用户发出的语句）。值 n 表示 Oracle Database 生成该语句作为递归调用，以处理值为 n\-1 的语句。                                                                                                                                                                                                                               |
| `USER_ID`         | 这用于标识发出语句的用户。此值也会出现在格式化输出文件中。                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `CURSOR_NUM`      | Oracle Database 使用此列值来跟踪每个 SQL 语句所分配到的游标（cursor）。                                                                                                                                                                                                                                                                                                                                                                                                                             |

输出表不存储语句的执行计划。以下查询返回输出表中的统计信息。这些统计信息对应于"[示例 23-7](performing-application-tracing.zh.md)"中显示的格式化输出。

```
SELECT * FROM TKPROF_TABLE;
```

示例输出如下所示：

```
DATE_OF_INSERT CURSOR_NUM DEPTH USER_ID PARSE_CNT PARSE_CPU PARSE_ELAP
-------------- ---------- ----- ------- --------- --------- ---------- 
21-DEC-2017          1      0     8         1        16         22

PARSE_DISK PARSE_QUERY PARSE_CURRENT PARSE_MISS EXE_COUNT EXE_CPU 
---------- ----------- ------------- ---------- --------- ------- 
    3          11           0            1           1         0 

EXE_ELAP EXE_DISK EXE_QUERY EXE_CURRENT EXE_MISS EXE_ROWS FETCH_COUNT 
-------- -------- --------- ----------- -------- -------- ----------- 
    0        0        0          0          0        0         1 

FETCH_CPU FETCH_ELAP FETCH_DISK FETCH_QUERY FETCH_CURRENT FETCH_ROWS 
--------- ---------- ---------- ----------- ------------- ---------- 
     2        20          2          2            4           10 

SQL_STATEMENT 
---------------------------------------------------------------------
SELECT * FROM EMP, DEPT WHERE EMP.DEPTNO = DEPT.DEPTNO
```

## 解读 TKPROF 输出的指导原则

尽管 `TKPROF` 提供了有用的分析，但效率最准确的衡量标准是应用程序的性能。在 `TKPROF` 输出的末尾，是对进程在跟踪运行期间所执行工作的摘要。

### 解读统计信息分辨率的指导原则

计时统计信息的分辨率为百分之一秒。因此，任何在游标上执行且耗时不超过百分之一秒的操作都可能无法被准确计时。

在解读统计信息时，请记住这一时间限制。尤其要注意，在解读执行速度非常快的简单查询的结果时要格外小心。

### 关于递归 SQL 语句的指导原则

递归 SQL 是 Oracle Database 为执行用户发出的 SQL 语句而必须发出的额外 SQL。

从概念上讲，递归 SQL 就是"副作用 SQL（side-effect SQL）"。例如，如果某个会话向一个没有足够空间容纳该行的表中插入一行，则数据库会发出递归 SQL 调用以动态分配空间。当数据字典（data dictionary）信息不在内存中而必须从磁盘检索时，数据库也会生成递归调用。

如果在启用 SQL 跟踪工具期间发生递归调用，则 `TKPROF` 会为递归 SQL 语句生成统计信息，并在输出文件中清楚地将它们标记为递归 SQL 语句。通过将 `SYS` 命令行参数设置为 `NO`，可以禁止在输出文件中列出 Oracle Database 内部递归调用（例如空间管理）。递归 SQL 语句的统计信息包含在该语句的列表项中，而不包含在导致该递归调用的 SQL 语句的列表项中。因此，在计算处理一条 SQL 语句所需的总资源时，请同时考虑该语句的统计信息以及由该语句引起的递归调用的统计信息。

> 注意：
> 
> SQL 级操作不包含递归 SQL 统计信息。

### 确定要调优哪些语句的指导原则

您必须确定哪些 SQL 语句使用了最多的 CPU 或磁盘资源。

如果启用了 `TIMED_STATISTICS` 参数，则可以在 `CPU` 列中查找高 CPU 活动。如果未启用 `TIMED_STATISTICS`，则请检查 `QUERY` 和 `CURRENT` 列。

除了锁定问题和低效的 PL/SQL 循环之外，查找问题语句既不需要 CPU 时间，也不需要经过时间。关键在于块访问次数，包括查询（query）模式（即受读一致性（read consistency）约束）和当前（current）模式（即不受读一致性约束）的块访问次数。段头（segment header）和将要被更新的块以当前模式获取，但所有查询和子查询处理都以查询模式请求数据。这些正是与实例统计信息 `CONSISTENT GETS` 和 `DB BLOCK GETS` 相同的度量。您可以在 `disk` 列中查找高磁盘活动。

以下列表显示了输出文件中某个 SQL 语句的 `TKPROF` 输出：

```
SELECT * 
FROM emp, dept 
WHERE emp.deptno = dept.deptno;

call   count      cpu    elapsed     disk    query current    rows
---- -------  -------  --------- -------- -------- -------  ------
Parse     11     0.08      0.18        0       0       0         0
Execute   11     0.23      0.66        0       3       6         0
Fetch     35     6.70      6.83      100   12326       2       824
------------------------------------------------------------------
total     57     7.01      7.67      100   12329       8       826

Misses in library cache during parse: 0
```

如果能够接受 7.01 秒的 CPU 时间和检索 824 行，则无需再进一步查看此跟踪输出。实际上，在调优工作中，`TKPROF` 报告的一个主要用途就是从详细的调优阶段中排除一些进程。

该输出表明进行了 10 次不必要的解析调用（因为该语句共存在 11 次解析调用），并且执行了数组提取（array fetch）操作。提取的行数多于执行的提取次数。`CPU` 与 `elapsed` 计时之间的较大差距表明存在物理 I/O（输入/输出）。

> 另请参阅：
> 
> "[示例 23-4](performing-application-tracing.zh.md)"

### 避免 TKPROF 解读误区的指导原则

在解读 `TKPROF` 输出时，了解常见的误区会有所帮助。

#### 避免参数陷阱的指导原则

如果您不了解运行时绑定的值，就可能会陷入参数陷阱（argument trap）。

`EXPLAIN PLAN` 无法根据 SQL 语句的文本确定绑定变量（bind variable）的类型，并且它总是假定类型为 `VARCHAR`。如果绑定变量实际上是数字或日期，则 `TKPROF` 可能会导致隐式数据类型转换（implicit data conversion），从而可能执行低效的计划。要避免这种情况，请在查询中尝试不同的数据类型，并自行执行转换。

#### 避免读一致性陷阱的指导原则

如果不知道某个未提交的事务对某一列进行了一系列更新，就很难理解为什么会发生如此多的块访问。

这种情况通常不可重现。如果再次运行该进程，其他事务不太可能以相同的方式与它交互。

```
SELECT name_id
FROM cq_names 
WHERE name = 'FLOOR';

call     count     cpu     elapsed     disk     query current     rows
----     -----     ---     -------     ----     ----- -------     ----
Parse        1    0.10        0.18        0         0       0        0
Execute      1    0.00        0.00        0         0       0        0
Fetch        1    0.11        0.21        2       101       0        1

Misses in library cache during parse: 1
Parsing user id: 01 (USER1)

Rows     Execution Plan
----     --------- ----
   0     SELECT STATEMENT
   1       TABLE ACCESS (BY ROWID) OF 'CQ_NAMES'
   2         INDEX (RANGE SCAN) OF 'CQ_NAMES_NAME' (NON_UNIQUE)
```

#### 避免模式陷阱的指导原则

在某些情况下，一个看起来简单明了的索引查询会查看许多数据库块并以当前模式访问它们。

以下示例显示了模式陷阱（schema trap）的一个极端（因而易于检测）示例：

```
SELECT name_id
FROM cq_names 
WHERE name = 'FLOOR';

call        count        cpu      elapsed     disk  query current rows
--------  -------   --------    ---------  ------- ------ ------- ----
Parse           1       0.06         0.10        0      0       0    0
Execute         1       0.02         0.02        0      0       0    0 
Fetch           1       0.23         0.30       31     31       3    1

Misses in library cache during parse: 0
Parsing user id: 02  (USER2)

Rows     Execution Plan
-------  ---------------------------------------------------
      0  SELECT STATEMENT
   2340    TABLE ACCESS (BY ROWID) OF 'CQ_NAMES'
      0      INDEX (RANGE SCAN) OF 'CQ_NAMES_NAME' (NON-UNIQUE)
```

有两项统计信息表明该查询可能是以全表扫描（full table scan）方式执行的：当前模式的块访问次数，以及计划中源自 TABLE ACCESS 行源（row source）的行数。对此的解释是：所需的索引是在跟踪文件生成之后、运行 `TKPROF` 之前建立的。生成新的跟踪文件后得到以下数据：

```
SELECT name_id
FROM cq_names 
WHERE name = 'FLOOR'; 

call    count    cpu   elapsed  disk  query current     rows
-----  ------ ------  -------- ----- ------ -------    -----
Parse       1   0.01      0.02     0      0       0        0
Execute     1   0.00      0.00     0      0       0        0
Fetch       1   0.00      0.00     0      2       0        1

Misses in library cache during parse: 0
Parsing user id: 02  (USER2)

Rows     Execution Plan
-------  ---------------------------------------------------
      0  SELECT STATEMENT
      1    TABLE ACCESS (BY ROWID) OF 'CQ_NAMES'
      2      INDEX (RANGE SCAN) OF 'CQ_NAMES_NAME' (NON-UNIQUE)
```

在正确的版本中，解析调用占用了 10 毫秒的 CPU 时间和 20 毫秒的经过时间，但该查询的执行和提取操作显然没有花费任何时间。之所以出现这些异常，是因为 10 毫秒的时钟滴答（clock tick）相对于执行和提取数据所花的时间来说太长。在这种情况下，重要的是获取语句的多次执行结果，以便获得统计上有效的数据。

#### 避免时间陷阱的指导原则

在某些情况下，查询会花费令人费解的长时间。

例如，下面这个更新 7 行的操作执行了 19 秒：

```
UPDATE cq_names 
  SET ATTRIBUTES = lower(ATTRIBUTES)
  WHERE ATTRIBUTES = :att 

call       count       cpu    elapsed     disk    query current        rows
-------- -------  --------  --------- -------- -------- -------  ----------
Parse          1      0.06       0.24        0        0       0           0
Execute        1      0.62      19.62       22      526      12           7
Fetch          0      0.00       0.00        0        0       0           0

Misses in library cache during parse: 1
Parsing user id: 02  (USER2)

Rows     Execution Plan
-------  ---------------------------------------------------
      0  UPDATE STATEMENT
   2519  TABLE ACCESS (FULL) OF 'CQ_NAMES'
```

对此的解释是来自其他事务的干扰。在这种情况下，另一个事务在发出该更新之前和之后，对表 `cq_names` 持有了几秒钟的共享锁（shared lock）。要诊断出正在发生干扰效应，需要经验。一方面，当干扰只造成短暂的延迟（或在上一示例中只造成块访问次数的少量增加）时，比较数据至关重要。但是，如果干扰只带来适度的开销，并且该语句本质上高效，那么其统计信息可能不需要分析。

## 应用程序跟踪实用工具

Oracle 跟踪实用工具包括 TKPROF 和 TRCSESS。

### TRCSESS

TRCSESS 实用工具根据用户指定的条件，将所选跟踪文件中的跟踪输出合并到一起。

TRCSESS 将跟踪信息合并到单个输出文件后，TKPROF 可以处理该输出文件。

#### 用途

出于性能或调试目的，TRCSESS 可用于合并特定会话的跟踪信息。

在专用服务器（dedicated server）模式下，跟踪特定会话通常不成问题，因为一个进程在其生存期内只为某个会话提供服务。您可以从属于服务器进程的跟踪文件中查看该会话的跟踪信息。但是，在共享服务器（shared server）配置中，用户会话会随时间由不同的进程提供服务。用户会话的跟踪信息分散在属于不同进程的不同跟踪文件中，因此很难完整了解会话的生命周期。

#### 准则

必须指定 `session`、`clientid`、`service`、`action` 或 `module` 选项之一。

如果指定了多个选项，则 TRCSESS 会将满足指定条件的所有跟踪文件合并到输出文件中。

#### 语法

```
trcsess  [output=output_file_name]
         [session=session_id]
         [clientid=client_id]
         [service=service_name]
         [action=action_name]
         [module=module_name]
         [trace_files]
```

#### 选项

TRCSESS 支持许多命令行选项。

| 参数          | 说明                                                                                                                                                                                                                                                                        |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `output`      | 指定生成输出的文件。如果未指定此选项，则该实用工具将写入标准输出。                                                                                                                                                                                                          |
| `session`     | 合并指定会话的跟踪信息。会话标识符是会话索引和会话序列号的组合，例如 `21.2371`。您可以在 `V$SESSION` 视图中找到这些值。                                                                                      |
| `clientid`    | 合并指定客户端 ID 的跟踪信息。                                                                                                                                                                                                                                               |
| `service`     | 合并指定服务名称的跟踪信息。                                                                                                                                                                                                                                                 |
| `action`      | 合并指定操作名称的跟踪信息。                                                                                                                                                                                                                                                 |
| `module`      | 合并指定模块名称的跟踪信息。                                                                                                                                                                                                                                                 |
| `trace_files` | 列出 TRCSESS 应从中查找跟踪信息的跟踪文件名称，各名称之间用空格分隔。您可以使用通配符（`*`）指定跟踪文件名称。如果未指定跟踪文件，则 TRCSESS 将当前目录中的所有文件作为输入。                                |

#### 示例

本节演示常见的 TRCSESS 使用场景。

示例 23-2 跟踪单个会话

此 TRCSESS 示例输出显示了特定会话的跟踪集合。在此示例中，会话索引和序列号等于 `21.2371`。当前目录中的所有文件均作为输入。

```
trcsess session=21.2371
```

示例 23-3 指定多个跟踪文件

以下示例指定了两个跟踪文件：

```
trcsess session=21.2371 main_12359.trc main_12995.trc
```

示例输出类似于以下内容：

```
[PROCESS ID = 12359] 
*** 2014-04-02 09:48:28.376 
PARSING IN CURSOR #1 len=17 dep=0 uid=27 oct=3 lid=27 tim=868373970961 hv=887450622 ad='22683fb4' 
select * from cat 
END OF STMT 
PARSE #1:c=0,e=339,p=0,cr=0,cu=0,mis=0,r=0,dep=0,og=4,tim=868373970944 
EXEC #1:c=0,e=221,p=0,cr=0,cu=0,mis=0,r=0,dep=0,og=4,tim=868373971411 
FETCH #1:c=0,e=791,p=0,cr=7,cu=0,mis=0,r=1,dep=0,og=4,tim=868373972435 
FETCH #1:c=0,e=1486,p=0,cr=20,cu=0,mis=0,r=6,dep=0,og=4,tim=868373986238 
*** 2014-04-02 10:03:58.058 
XCTEND rlbk=0, rd_only=1 
STAT #1 id=1 cnt=7 pid=0 pos=1 obj=0 op='FILTER  ' 
STAT #1 id=2 cnt=7 pid=1 pos=1 obj=18 op='TABLE ACCESS BY INDEX ROWID OBJ$ ' 
STAT #1 id=3 cnt=7 pid=2 pos=1 obj=37 op='INDEX RANGE SCAN I_OBJ2 ' 
STAT #1 id=4 cnt=0 pid=1 pos=2 obj=4 op='TABLE ACCESS CLUSTER TAB$J2 ' 
STAT #1 id=5 cnt=6 pid=4 pos=1 obj=3 op='INDEX UNIQUE SCAN I_OBJ# ' 
[PROCESS ID=12995] 
*** 2014-04-02 10:04:32.738 
Archiving is disabled
```

### TKPROF

TKPROF 程序对跟踪文件的内容进行格式化，并将输出写入一个可读的输出文件。

TKPROF 还可以执行以下操作：

-   创建一个将统计信息存储在数据库中的 SQL 脚本
    
-   确定 SQL 语句的执行计划
    
    > 注：
    > 
    > 如果 SQL 语句的游标未关闭，则 TKPROF 输出不会自动包含该 SQL 语句的实际执行计划。在这种情况下，请对 TKPROF 使用 `EXPLAIN` 选项来生成执行计划。
    

TKPROF 报告每条已执行语句所消耗的资源、被调用的次数以及处理的行数。

#### 用途

TKPROF 可以找出消耗资源最多的语句。

有了基线（baseline），您就可以评估相对于所执行的工作而言，所用资源是否合理。

#### 准则

输入文件和输出文件是仅有的必需参数。

如果在调用 TKPROF 时不带任何参数，则该工具会显示联机帮助。

#### 语法

```
tkprof input_file output_file
  [ waits=yes|no ] 
  [ sort=option ] 
  [ print=n ]
  [ aggregate=yes|no ] 
  [ insert=filename3 ] 
  [ sys=yes|no ]
  [ table=schema.table ]
  [ explain=user/password ] 
  [ record=filename4 ] 
  [ width=n ]
```

#### 选项

TKPROF 支持许多命令行选项。

表 23-3 TKPROF 参数

| 参数          | 说明                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `input_file`  | 指定输入文件，即包含 SQL 跟踪（SQL Trace）工具所生成统计信息的跟踪文件。该文件可以是针对单个会话生成的跟踪文件，也可以是通过连接多个会话的各个跟踪文件而生成的文件。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `output_file` | 指定 `TKPROF` 写入其格式化输出的文件。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `WAITS`       | 指定是否记录跟踪文件中发现的任何等待事件的汇总信息。有效值为 `YES`（默认值）和 `NO`。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `SORT`        | 在输出文件中列出跟踪的 SQL 语句之前，按指定排序选项的降序对其进行排序。如果指定了多个选项，则输出将按排序选项中指定的值之和的降序排序。如果省略此参数，则 `TKPROF` 按首次使用的顺序将语句列到输出文件中。排序选项如下所列：-   `PRSCNT` - 解析次数 -   `PRSCPU` - 解析所花费的 CPU 时间 -   `PRSELA` - 解析所花费的经过时间（耗时） -   `PRSDSK` - 解析期间从磁盘进行的物理读取次数 -   `PRSQRY` - 解析期间的一致性模式块读取次数 -   `PRSCU` - 解析期间的当前模式块读取次数 -   `PRSMIS` - 解析期间的库缓存未命中次数 -   `EXECNT` - 执行次数 -   `EXECPU` - 执行所花费的 CPU 时间 -   `EXEELA` - 执行所花费的经过时间（耗时） -   `EXEDSK` - 执行期间从磁盘进行的物理读取次数 -   `EXEQRY` - 执行期间的一致性模式块读取次数 -   `EXECU` - 执行期间的当前模式块读取次数 -   `EXEROW` - 执行期间处理的行数 -   `EXEMIS` - 执行期间的库缓存未命中次数 -   `FCHCNT` - 提取次数 -   `FCHCPU` - 提取所花费的 CPU 时间 -   `FCHELA` - 提取所花费的经过时间（耗时） -   `FCHDSK` - 提取期间从磁盘进行的物理读取次数 -   `FCHQRY` - 提取期间的一致性模式块读取次数 -   `FCHCU` - 提取期间的当前模式块读取次数 -   `FCHROW` - 提取的行数 -   `USERID` - 解析游标的用户 ID |
| `PRINT`       | 仅从输出文件中列出排序后的前 n 条 SQL 语句（n 为整数）。如果省略此参数，则 `TKPROF` 会列出所有跟踪的 SQL 语句。此参数不影响可选的 SQL 脚本。SQL 脚本始终为所有跟踪的 SQL 语句生成插入数据。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `AGGREGATE`   | 如果指定 `AGGREGATE` = `NO`，则 `TKPROF` 不会聚合相同 SQL 文本的多个用户。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `INSERT`      | 创建一个将跟踪文件统计信息存储在数据库中的 SQL 脚本。`TKPROF` 使用名称 `filename3` 创建此脚本。此脚本创建一个表，并为每个跟踪的 SQL 语句向该表中插入一行统计信息。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `SYS`         | 启用或禁用将用户 `SYS` 发出的 SQL 语句或递归 SQL 语句列到输出文件中。默认值 `YES` 使 `TKPROF` 列出这些语句。值 `NO` 使 `TKPROF` 省略这些语句。此参数不影响可选的 SQL 脚本。SQL 脚本始终为所有跟踪的 SQL 语句（包括递归 SQL 语句）插入统计信息。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `TABLE`       | 指定 `TKPROF` 在将执行计划写入输出文件之前临时存放执行计划的表的模式（schema）和名称。如果指定的表已存在，则 `TKPROF` 会删除该表中的所有行，将其用于 `EXPLAIN PLAN` 语句（该语句会向表中写入更多行），然后删除这些行。如果此表不存在，则 `TKPROF` 会创建该表，使用它，然后删除它。指定的用户必须能够对该表发出 `INSERT`、`SELECT` 和 `DELETE` 语句。如果该表不存在，则用户还必须能够发出 `CREATE TABLE` 和 `DROP TABLE` 语句。此选项允许多个用户使用 `EXPLAIN` 值中的同一数据库用户账户并发运行 `TKPROF`。这些用户可以指定不同的 `TABLE` 值，从而在处理临时计划表时避免相互干扰破坏。`TKPROF` 支持以下组合：-   不带 `TABLE` 参数的 `EXPLAIN` 参数：`TKPROF` 使用 `EXPLAIN` 参数指定的用户模式中的表 `PROF$PLAN_TABLE` -   不带 `EXPLAIN` 参数的 `TABLE` 参数：`TKPROF` 忽略 `TABLE` 参数。如果不存在计划表，则 `TKPROF` 会创建表 `PROF$PLAN_TABLE`，并在结束时删除它。                                                                                                                                                                                                                                                                                  |
| `EXPLAIN`     | 确定跟踪文件中每个 SQL 语句的执行计划，并将这些执行计划写入输出文件。`TKPROF` 还显示执行计划每一步处理的行数。`TKPROF` 使用此参数中指定的用户和密码连接到 Oracle 数据库后，通过发出 `EXPLAIN PLAN` 语句来确定执行计划。指定的用户必须具有 `CREATE SESSION` 系统权限。如果使用 `EXPLAIN` 选项，则 `TKPROF` 处理大型跟踪文件所需的时间会更长。注：实例启动后立即生成的跟踪文件包含反映启动过程活动的数据。特别是，它们反映了不成比例的大量 I/O（输入/输出）活动，因为系统全局区（SGA）中的缓存正在被填充。出于调优目的，应忽略此类跟踪文件。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `RECORD`      | 使用指定的 `filename` 创建一个 SQL 脚本，其中包含跟踪文件中的所有非递归 SQL。您可以使用此脚本重放跟踪文件中的用户事件。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `WIDTH`       | 一个整数，用于控制某些 `TKPROF` 输出的输出行宽，例如解释计划（explain plan）。此参数对于 `TKPROF` 输出的后处理非常有用。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

#### 输出

本节说明 TKPROF 输出。

##### 在 TKPROF 中标识发出 SQL 语句的用户

`TKPROF` 列出发出每条 SQL 语句的用户 ID。

如果 SQL 跟踪输入文件包含来自多个用户的统计信息，并且该语句由多个用户发出，则 `TKPROF` 会列出最后一个解析该语句的用户的 ID。所有数据库用户的用户 ID 显示在数据字典的 `ALL_USERS`.`USER_ID` 列中。

##### TKPROF 中的表格统计信息

TKPROF 以行和列的形式列出 SQL 跟踪工具为 SQL 语句返回的统计信息。

每行对应 SQL 语句处理的三个步骤之一。统计信息由 `CALL` 列的值标识。请参见[表 23-4](performing-application-tracing.zh.md)。

表 23-4 CALL 列的值

| CALL 值     | 含义                                                                                                                                                             |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PARSE`     | 将 SQL 语句转换为执行计划，包括检查正确的安全授权，以及检查表、列和其他被引用对象是否存在。                                                                     |
| `EXECUTE`   | Oracle 数据库实际执行语句。对于 `INSERT`、`UPDATE`、`DELETE` 和 `MERGE` 语句，这会修改数据。对于 `SELECT` 语句，这会标识所选的行。                               |
| `FETCH`     | 检索查询返回的行。仅对 `SELECT` 语句执行提取。                                                                                                                   |

SQL 跟踪工具输出的其他列是语句所有解析、执行和提取的组合统计信息。`query` 与 `current` 之和是访问的缓冲区总数，也称为逻辑 I/O（Logical I/O，LIO）。请参见[表 23-5](performing-application-tracing.zh.md)。

表 23-5 解析、执行和提取的 SQL 跟踪统计信息

| SQL 跟踪统计信息 | 含义                                                                                                                                                     |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `COUNT`           | 语句被解析、执行或提取的次数。                                                                                                                           |
| `CPU`             | 语句所有解析、执行或提取调用所花费的总 CPU 时间（秒）。如果未启用 `TIMED_STATISTICS`，则此值为零（0）。                                                  |
| `ELAPSED`         | 语句所有解析、执行或提取调用所花费的总经过时间（秒）。如果未启用 `TIMED_STATISTICS`，则此值为零（0）。                                                   |
| `DISK`            | 语句所有解析、执行或提取调用从磁盘上的数据文件物理读取的数据块总数。                                                                                     |
| `QUERY`           | 语句所有解析、执行或提取调用以一致性模式检索的缓冲区总数。通常，查询会以一致性模式检索缓冲区。                                                           |
| `CURRENT`         | 以当前模式检索的缓冲区总数。对于 `INSERT`、`UPDATE` 和 `DELETE` 等语句，会以当前模式检索缓冲区。                                                         |

有关已处理行的统计信息显示在 `ROWS` 列中。该列显示 SQL 语句处理的行数。此总数不包括 SQL 语句的子查询处理的行。对于 `SELECT` 语句，提取步骤显示返回的行数。对于 `UPDATE`、`DELETE` 和 `INSERT` 语句，执行步骤显示处理的行数。

> 注：
> 
> 游标关闭时会显示行源（row source）计数。在 SQL\*Plus 中，只有一个用户游标，因此每执行一条语句都会导致前一个游标关闭；因此会显示行源计数。PL/SQL 有自己的游标处理机制，在父游标关闭时不会关闭子游标。退出或重新连接会导致显示这些计数。

##### TKPROF 中的库缓存未命中

TKPROF 还会列出每条 SQL 语句因解析和执行步骤而产生的库缓存未命中次数。

这些统计信息显示在表格统计信息之后的行中。如果语句没有产生库缓存未命中，则 `TKPROF` 不会列出该统计信息。在"[示例](performing-application-tracing.zh.md)"中，该语句在解析步骤产生了一次库缓存未命中，在执行步骤没有产生未命中。

##### TKPROF 中的行源操作

在 TKPROF 输出中，行源操作显示对行执行的每个操作所处理的行数，以及其他行源信息，例如物理读取和写入。

表 23-6 行源操作

| 行源操作         | 含义                                            |
| ----------------- | ------------------------------------------------ |
| `cr`              | 行源执行的一致性读取次数。                       |
| `r`               | 行源执行的物理读取次数                          |
| `w`               | 行源执行的物理写入次数                          |
| `time`            | 时间（微秒）                                    |

在以下 `TKPROF` 示例输出中，请注意行源操作列下的 `cr`、`r`、`w` 和 `time` 值：

```
Rows     Row Source Operation
-------  ---------------------------------------------------
      0  DELETE  (cr=43141 r=266947 w=25854 time=60235565 us)
  28144   HASH JOIN ANTI (cr=43057 r=262332 w=25854 time=48830056 us)
  51427    TABLE ACCESS FULL STATS$SQLTEXT (cr=3465 r=3463 w=0 time=865083 us)
 647529    INDEX FAST FULL SCAN STATS$SQL_SUMMARY_PK 
                      (cr=39592 r=39325 w=0 time=10522877 us) (object id 7409)
```

##### TKPROF 中的等待事件信息

如果存在等待事件信息，则 `TKPROF` 输出会包含一个有关等待事件的部分。

输出类似于以下内容：

```
Elapsed times include waiting on following events:

  Event waited on                 Times Waited   Max. Wait  Total Waited
  ---------------------------     ------------   ---------  ------------
  db file sequential read                 8084        0.12          5.34
  direct path write                        834        0.00          0.00
  direct path write temp                   834        0.00          0.05
  db file parallel read                      8        1.53          5.51
  db file scattered read                  4180        0.07          1.45
  direct path read                        7082        0.00          0.05
  direct path read temp                   7082        0.00          0.44
  rdbms ipc reply                           20        0.00          0.01
  SQL*Net message to client                  1        0.00          0.00
  SQL*Net message from client                1        0.00          0.00
```

此外，在文件末尾会对整个跟踪文件的等待事件进行汇总。

为确保将会话的等待事件信息写入跟踪文件，请运行以下 SQL 语句：

```
ALTER SESSION SET EVENTS '10046 trace name context forever, level 8';
```

#### 示例

本节演示常见的 TKPROF 使用场景。

示例 23-4 输出资源消耗最多的语句

如果使用 `SORT` 参数和 `PRINT` 参数的组合处理大型跟踪文件，则可以生成一个仅包含资源消耗最高的语句的 `TKPROF` 输出文件。以下语句输出跟踪文件中产生最多物理 I/O 的 10 条语句：

```
TKPROF ora53269.trc ora53269.prf SORT = (PRSDSK, EXEDSK, FCHDSK) PRINT = 10
```

示例 23-5 生成 SQL 脚本

此示例运行 `TKPROF`，接受名为 `examp12_jane_fg_sqlplus_007.trc` 的跟踪文件，并写入名为 `outputa.prf` 的格式化输出文件：

```
TKPROF examp12_jane_fg_sqlplus_007.trc OUTPUTA.PRF EXPLAIN=hr 
  TABLE=hr.temp_plan_table_a INSERT=STOREA.SQL SYS=NO SORT=(EXECPU,FCHCPU)
```

此示例在屏幕上可能超过一行，根据操作系统的不同，您可能需要使用续行符。

请注意此示例中的其他参数：

-   `EXPLAIN` 值使 `TKPROF` 以用户 `hr` 身份连接，并使用 `EXPLAIN PLAN` 语句为每条跟踪的 SQL 语句生成执行计划。您可以使用它来获取访问路径和行源计数。
    
    > 注：
    > 
    > 如果 SQL 语句的游标未关闭，则 `TKPROF` 输出不会自动包含该 SQL 语句的实际执行计划。在这种情况下，您可以使用 `TKPROF` 的 `EXPLAIN` 选项来生成执行计划。
    
-   `TABLE` 值使 `TKPROF` 使用模式 `scott` 中的表 `temp_plan_table_a` 作为临时计划表。
    
-   `INSERT` 值使 `TKPROF` 生成一个名为 `STOREA`.`SQL` 的 SQL 脚本，该脚本将所有跟踪的 SQL 语句的统计信息存储在数据库中。
    
-   值为 `NO` 的 `SYS` 参数使 `TKPROF` 从输出文件中省略递归 SQL 语句。通过这种方式，您可以忽略 Oracle 数据库的内部语句，例如临时表操作。
    
-   `SORT` 值使 `TKPROF` 在将 SQL 语句写入输出文件之前，按执行所花费的 CPU 时间与提取行所花费的 CPU 时间之和的顺序对其进行排序。为了获得最高效率，请始终使用 `SORT` 参数。
    

示例 23-6 TKPROF 头部

此示例显示 TKPROF 报表的示例头部。

```
TKPROF: Release 12.1.0.0.2
 
Copyright (c) 1982, 2012, Oracle and/or its affiliates.  All rights reserved.
 
Trace file: /disk1/oracle/log/diag/rdbms/orcla/orcla/trace/orcla_ora_917.trc
Sort options: default
 
***************************************************************************
count    = number of times OCI procedure was executed
cpu      = cpu time in seconds executing
elapsed  = elapsed time in seconds executing
disk     = number of physical reads of buffers from disk
query    = number of buffers gotten for consistent read
current  = number of buffers gotten in current mode (usually for update)
rows     = number of rows processed by the fetch or execute call
***************************************************************************
```

示例 23-7 TKPROF 正文

此示例显示 TKPROF 报表的示例正文。

```
call     count       cpu    elapsed       disk      query    current        rows
------- ------  -------- ---------- ---------- ---------- ----------  ----------
Parse        1      0.01       0.00          0          0          0           0
Execute      1      0.00       0.00          0          0          0           0
Fetch        0      0.00       0.00          0          0          0           0
------- ------  -------- ---------- ---------- ---------- ----------  ----------
total        2      0.01       0.00          0          0          0           0

Misses in library cache during parse: 1
Optimizer mode: FIRST_ROWS
Parsing user id: 44  

Elapsed times include waiting on following events:
  Event waited on                             Times   Max. Wait  Total Waited
  ----------------------------------------   Waited  ----------  ------------
  SQL*Net message to client                       1        0.00          0.00
  SQL*Net message from client                     1       28.59         28.59
********************************************************************************

select condition 
from
 cdef$ where rowid=:1

call     count       cpu    elapsed       disk      query    current        rows
------- ------  -------- ---------- ---------- ---------- ----------  ----------
Parse        1      0.00       0.00          0          0          0           0
Execute      1      0.00       0.00          0          0          0           0
Fetch        1      0.00       0.00          0          2          0           1
------- ------  -------- ---------- ---------- ---------- ----------  ----------
total        3      0.00       0.00          0          2          0           1

Misses in library cache during parse: 1
Optimizer mode: CHOOSE
Parsing user id: SYS   (recursive depth: 1)

Rows     Row Source Operation
-------  ---------------------------------------------------
      1  TABLE ACCESS BY USER ROWID OBJ#(31) (cr=1 r=0 w=0 time=151 us)

********************************************************************************

SELECT last_name, job_id, salary
  FROM employees
WHERE salary =
  (SELECT max(salary) FROM employees)

call     count       cpu    elapsed       disk      query    current        rows
------- ------  -------- ---------- ---------- ---------- ----------  ----------
Parse        1      0.02       0.01          0          0          0           0
Execute      1      0.00       0.00          0          0          0           0
Fetch        2      0.00       0.00          0         15          0           1
------- ------  -------- ---------- ---------- ---------- ----------  ----------
total        4      0.02       0.01          0         15          0           1

Misses in library cache during parse: 1
Optimizer mode: FIRST_ROWS
Parsing user id: 44  

Rows     Row Source Operation
-------  ---------------------------------------------------
      1  TABLE ACCESS FULL EMPLOYEES (cr=15 r=0 w=0 time=1743 us)
      1   SORT AGGREGATE (cr=7 r=0 w=0 time=777 us)
    107    TABLE ACCESS FULL EMPLOYEES (cr=7 r=0 w=0 time=655 us)

Elapsed times include waiting on following events:
  Event waited on                             Times   Max. Wait  Total Waited
  ----------------------------------------   Waited  ----------  ------------
  SQL*Net message to client                       2        0.00          0.00
  SQL*Net message from client                     2        9.62          9.62
********************************************************************************

********************************************************************************
 delete
         from stats$sqltext st
        where (hash_value, text_subset) not in
             (select --+ hash_aj
                     hash_value, text_subset
                from stats$sql_summary ss
               where (   (   snap_id     < :lo_snap
                          or snap_id     > :hi_snap
                         )
                         and dbid            = :dbid
                         and instance_number = :inst_num
                     )
                  or (   dbid            != :dbid
                      or instance_number != :inst_num)
              )

call     count       cpu    elapsed       disk      query    current rows
------- ------  -------- ---------- ---------- ---------- ---------- ----------
Parse        1      0.00       0.00          0          0          0          0
Execute      1     29.60      60.68     266984      43776     131172      28144
Fetch        0      0.00       0.00          0          0          0          0
------- ------  -------- ---------- ---------- ---------- ---------- ----------
total        2     29.60      60.68     266984      43776     131172      28144

Misses in library cache during parse: 1
Misses in library cache during execute: 1
Optimizer mode: CHOOSE
Parsing user id: 22

Rows     Row Source Operation
-------  ---------------------------------------------------
      0  DELETE  (cr=43141 r=266947 w=25854 time=60235565 us)
  28144   HASH JOIN ANTI (cr=43057 r=262332 w=25854 time=48830056 us)
  51427    TABLE ACCESS FULL STATS$SQLTEXT (cr=3465 r=3463 w=0 time=865083 us)
 647529    INDEX FAST FULL SCAN STATS$SQL_SUMMARY_PK 
                      (cr=39592 r=39325 w=0 time=10522877 us) (object id 7409)

Elapsed times include waiting on following events:
  Event waited on                             Times   Max. Wait  Total Waited
  ----------------------------------------   Waited  ----------  ------------
  db file sequential read                      8084        0.12          5.34
  direct path write                             834        0.00          0.00
  direct path write temp                        834        0.00          0.05
  db file parallel read                           8        1.53          5.51
  db file scattered read                       4180        0.07          1.45
  direct path read                             7082        0.00          0.05
  direct path read temp                        7082        0.00          0.44
  rdbms ipc reply                                20        0.00          0.01
  SQL*Net message to client                       1        0.00          0.00
  SQL*Net message from client                     1        0.00          0.00
********************************************************************************
```

示例 23-8 TKPROF 汇总

此示例显示 TKPROF 报表的汇总。

```
OVERALL TOTALS FOR ALL NON-RECURSIVE STATEMENTS

call     count       cpu    elapsed       disk      query    current        rows
------- ------  -------- ---------- ---------- ---------- ----------  ----------
Parse        4      0.04       0.01          0          0          0           0
Execute      5      0.00       0.04          0          0          0           0
Fetch        2      0.00       0.00          0         15          0           1
------- ------  -------- ---------- ---------- ---------- ----------  ----------
total       11      0.04       0.06          0         15          0           1

Misses in library cache during parse: 4
Misses in library cache during execute: 1
Elapsed times include waiting on following events:
  Event waited on                             Times   Max. Wait  Total Waited
  ----------------------------------------   Waited  ----------  ------------
  SQL*Net message to client                       6        0.00          0.00
  SQL*Net message from client                     5       77.77        128.88

OVERALL TOTALS FOR ALL RECURSIVE STATEMENTS

call     count       cpu    elapsed       disk      query    current        rows
------- ------  -------- ---------- ---------- ---------- ----------  ----------
Parse        1      0.00       0.00          0          0          0           0
Execute      1      0.00       0.00          0          0          0           0
Fetch        1      0.00       0.00          0          2          0           1
------- ------  -------- ---------- ---------- ---------- ----------  ----------
total        3      0.00       0.00          0          2          0           1

Misses in library cache during parse: 1
    5  user  SQL statements in session.
    1  internal SQL statements in session.
    6  SQL statements in session.
********************************************************************************
Trace file: main_ora_27621.trc
Trace file compatibility: 9.00.01
Sort options: default
       1  session in tracefile.
       5  user  SQL statements in trace file.
       1  internal SQL statements in trace file.
       6  SQL statements in trace file.
       6  unique SQL statements in trace file.
      76  lines in trace file.
     128  elapsed seconds in trace file.
```

## 用于应用程序跟踪的视图

您可以使用数据字典（data dictionary）和 `V$` 视图来监视跟踪。

本节包括以下主题：

### 与跟踪统计信息相关的视图

您可以使用以下 `V$` 和 `DBA` 视图显示已收集的统计信息。

表 23-7 诊断视图

| 视图                               | 说明                                                                                                                                                |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DBA_ENABLED_AGGREGATIONS`         | 当前已启用统计信息的累计全局统计信息                                                                                                                |
| `V$CLIENT_STATS`                   | 指定客户端标识符的累计统计信息                                                                                                                      |
| `V$SERVICE_STATS`                  | 指定服务的累计统计信息                                                                                                                              |
| `V$SERV_MOD_ACT_STATS`             | 指定服务、模块和操作组合的累计统计信息                                                                                                              |
| `V$SERVICEMETRIC`                  | 数据库调用经过时间（elapsed time）和 CPU 使用情况的累计统计信息                                                                                     |
| `V$DIAG_TRACE_FILE`                | 当前容器中自动诊断信息库（ADR）内所有跟踪文件的相关信息                                                                                             |
| `V$DIAG_APP_TRACE_FILE`            | 当前容器中 ADR 内包含应用程序跟踪数据（`SQL_TRACE` 或 `OPTIMIZER_TRACE` 事件数据）的所有跟踪文件的相关信息                                          |
| `V$DIAG_TRACE_FILE_CONTENTS`       | ADR 中跟踪文件内的跟踪数据                                                                                                                          |
| `V$DIAG_SQL_TRACE_RECORDS`         | ADR 中跟踪文件内的 `SQL_TRACE` 数据                                                                                                                 |
| `V$DIAG_OPT_TRACE_RECORDS`         | ADR 中跟踪文件内的优化器（optimizer）跟踪事件数据                                                                                                   |
| `V$DIAG_SESS_SQL_TRACE_RECORDS`    | 当前用户会话在 ADR 中跟踪文件内的 `SQL_TRACE` 数据                                                                                                  |
| `V$DIAG_SESS_OPT_TRACE_RECORDS`    | 当前用户会话在 ADR 中跟踪文件内的优化器跟踪事件数据                                                                                                 |
| `V$DIAG_ALERT_EXT`                 | 当前容器中 ADR 内基于 XML 的告警日志内容                                                                                                            |

> 另请参阅：
>
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-B200B2D6-08D4-49B0-9FD9-8AF6AED37202) 中有关 `V$` 和数据字典视图的信息

### 与启用跟踪相关的视图

Cloud Control 报告或 `DBA_ENABLED_TRACES` 视图可以显示未处理的跟踪。

在 `DBA_ENABLED_TRACES` 视图中，您可以确定有关跟踪启用方式的详细信息，包括跟踪类型。跟踪类型指定跟踪是针对客户端标识符、会话、服务、数据库，还是服务、模块和操作的组合启用的。
