本章介绍如何使用采样数据来识别 Oracle Database 中的瞬态性能问题，并包含以下主题：

-   [关于活动会话历史（Active Session History）](analyzing-sampled-data.zh.md)
    
-   [生成活动会话历史报告](analyzing-sampled-data.zh.md)
    
-   [解读活动会话历史报告的结果](analyzing-sampled-data.zh.md)
    

# 关于活动会话历史（Active Session History）

活动会话历史（Active Session History，ASH）是一种诊断工具，用于记录 Oracle 数据库中所有活动会话的信息。

自动数据库诊断监视器（Automatic Database Diagnostics Monitor，ADDM）的分析可能无法显示瞬态性能问题，因为这些问题持续时间很短。ASH 诊断工具通过每秒对活动会话进行采样，并将采样数据存储在系统全局区（SGA）中的循环缓冲区中，从而捕获瞬态性能问题。任何已连接到数据库且正在等待不属于空闲（Idle）等待类的事件的会话都被视为活动会话。通过仅捕获活动会话，可以表示一组可管理的数据，其大小与正在执行的工作直接相关，而不是与系统上允许的会话数量直接相关。

借助 `V$ACTIVE_SESSION_HISTORY` 视图，ASH 使您能够检查采样的会话活动并对其执行详细分析。ASH 中的数据可以按其在指定持续时间内捕获的各种维度进行汇总，并收集到 ASH 报告中。

> 注意：
> 
> ADDM 试图根据对数据库时间（DB time）的影响，报告分析期间内最显著的性能问题。ADDM 是否捕获某个性能问题取决于该问题的持续时间与 AWR 快照之间的间隔的比较。
> 
> 如果某个性能问题的持续时间占快照之间时间间隔的很大一部分，则它将被 ADDM 捕获。例如，如果快照间隔设为一小时，那么持续 30 分钟的性能问题不应被视为瞬态性能问题，因为其持续时间占快照间隔的很大一部分，并且很可能被 ADDM 捕获。
> 
> 如果某个特定问题持续的时间很短，那么其严重性可能会被分析期间内的其他性能问题平均掉或最小化，该问题可能不会出现在 ADDM 发现中。沿用快照间隔设为一小时的同一示例，仅持续 2 分钟的性能问题可能属于瞬态性能问题，因为其持续时间只占快照间隔的一小部分，并且很可能不会出现在 ADDM 发现中。

> 另请参阅：
> 
> -   “[活动会话历史统计信息](measuring-database-performance.zh.md)”：有关 ASH 的信息
>     
> -   [Oracle Multitenant Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=MULTI-GUID-DF42C0D3-8968-4810-9327-9D176337D356)：有关可管理性功能（如 ASH）在多租户容器数据库中的工作方式的信息

# 生成活动会话历史报告

ASH 报告使您能够执行以下分析：

-   通常持续几分钟的瞬态性能问题
    
-   按各种维度或其组合（例如时间、会话、模块、操作或 SQL 标识符）进行的范围限定或定向性能分析
    

ASH 报告分为多个部分。HTML 报告包含可用于在各部分之间快速导航的链接。报告内容包含用于识别指定持续时间内阻塞者和等待者身份、其关联的事务标识符以及 SQL 语句的 ASH 信息。

本节介绍如何生成 ASH 报告，并包含以下主题：

-   [生成 ASH 报告的用户界面](analyzing-sampled-data.zh.md)
    
-   [使用命令行界面生成 ASH 报告](analyzing-sampled-data.zh.md)
    

## 生成 ASH 报告的用户界面

生成 ASH 报告的主要界面是 Oracle Enterprise Manager Cloud Control（Cloud Control）。只要可能，请使用 Cloud Control 生成 ASH 报告。

如果 Cloud Control 不可用，则可通过运行 SQL 脚本生成 ASH 报告。运行这些脚本需要 DBA 角色。

> 另请参阅：
> 
> [Oracle Database 2 Day + Performance Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT066)：有关使用 Cloud Control 生成 ASH 报告的信息

## 使用命令行界面生成 ASH 报告

本节介绍如何在命令行界面中通过运行 SQL 脚本生成 ASH 报告。

本节包含以下主题：

-   [在本地数据库实例上生成 ASH 报告](analyzing-sampled-data.zh.md)
    
-   [在特定数据库实例上生成 ASH 报告](analyzing-sampled-data.zh.md)
    
-   [为 Oracle RAC 生成 ASH 报告](analyzing-sampled-data.zh.md)
    

### 在本地数据库实例上生成 ASH 报告

`ashrpt.sql` SQL 脚本可生成 HTML 或文本报告，用于显示本地数据库实例上指定持续时间的 ASH 信息。

要使用命令行界面在本地数据库实例上生成 ASH 报告：

1.  在 SQL 提示符下输入：
    
    ```
    @$ORACLE_HOME/rdbms/admin/ashrpt.sql
    ```
    
2.  指定您需要的是 HTML 报告还是文本报告：
    
    ```
    Enter value for report_type: text
    ```
    
    在此示例中，选择的是文本报告。
    
3.  指定系统日期之前以分钟为单位的开始时间：
    
    ```
    Enter value for begin_time: -10
    ```
    
    在此示例中，选择的是当前时间前 10 分钟。
    
4.  指定从开始时间起以分钟为单位的 ASH 信息捕获持续时间。
    
    ```
    Enter value for duration:
    ```
    
    在此示例中，接受默认持续时间，即系统日期减去开始时间。
    
5.  输入报告名称，或接受默认报告名称：
    
    ```
    Enter value for report_name: 
    Using the report name ashrpt_1_0310_0131.txt
    ```
    
    在此示例中，接受默认名称，并生成名为 `ashrpt_1_0310_0131` 的 ASH 报告。该报告将收集从当前时间前 10 分钟开始到当前时间结束的 ASH 信息。
    

### 在特定数据库实例上生成 ASH 报告

`ashrpti.sql` SQL 脚本可生成 HTML 或文本报告，用于显示指定数据库和实例上指定持续时间的 ASH 信息。通过此脚本，您可以指定为其生成 ASH 报告的数据库和实例。

要使用命令行界面在特定数据库实例上生成 ASH 报告：

1.  在 SQL 提示符下输入：
    
    ```
    @$ORACLE_HOME/rdbms/admin/ashrpti.sql
    ```
    
2.  指定您需要的是 HTML 报告还是文本报告：
    
    ```
    Enter value for report_type: html
    ```
    
    在此示例中，选择的是 HTML 报告。
    
    系统会显示可用数据库 ID 和实例号的列表：
    
    ```
    Instances in this Workload Repository schema
    ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
       DB Id    Inst Num DB Name      Instance     Host
    ----------- -------- ------------ ------------ ------------
     3309173529        1 MAIN         main         examp1690
     3309173529        1 TINT251      tint251      samp251
    ```
    
3.  输入数据库标识符 (`dbid)` 和实例号 (`inst_num)` 的值：
    
    ```
    Enter value for dbid: 3309173529
    Using 3309173529 for database id
    Enter value for inst_num: 1
    ```
    
4.  要在物理备库实例上生成 ASH 报告，必须将备数据库以只读方式打开。磁盘上的 ASH 数据表示主数据库上的活动，内存中的 ASH 数据表示备数据库上的活动。
    
    > 注意：
    > 
    > 仅当您在 Active Data Guard 物理备库实例上生成 ASH 报告时，此步骤才适用。如果不是这种情况，请跳过此步骤。
    
    指定是使用从主数据库还是备数据库采样的数据来生成报告：
    
    ```
    You are running ASH report on a Standby database.
    To generate the report over data sampled on the Primary database, enter 'P'.
    Defaults to 'S' - data sampled in the Standby database.
    Enter value for stdbyflag:
    Using Primary (P) or Standby (S): S
    ```
    
    在此示例中，选择默认值 Standby（S）。
    
5.  指定系统日期之前以分钟为单位的开始时间：
    
    ```
    Enter value for begin_time: -10
    ```
    
    在此示例中，选择的是当前时间前 10 分钟。
    
6.  指定从开始时间起以分钟为单位的 ASH 信息捕获持续时间。
    
    ```
    Enter value for duration:
    ```
    
    在此示例中，接受默认持续时间，即系统日期减去开始时间。
    
7.  指定报告“随时间变化的活动（Activity Over Time）”部分将使用的以秒为单位的时隙宽度（slot width）：
    
    ```
    Enter value for slot_width:
    ```
    
    在此示例中，接受默认值。有关“随时间变化的活动（Activity Over Time）”部分以及如何指定时隙宽度的详细信息，请参阅“[随时间变化的活动（Activity Over Time）](analyzing-sampled-data.zh.md)”。
    
8.  按照后续提示中的说明，为以下报告目标输入值：
    
    -   `target_session_id`
        
    -   `target_sql_id`
        
    -   `target_wait_class`
        
    -   `target_service_hash`
        
    -   `target_module_name`
        
    -   `target_action_name`
        
    -   `target_client_id`
        
    -   `target_plsql_entry`
        
9.  输入报告名称，或接受默认报告名称：
    
    ```
    Enter value for report_name: 
    Using the report name ashrpt_1_0310_0131.txt
    ```
    
    在此示例中，接受默认名称，并生成名为 `ashrpt_1_0310_0131` 的 ASH 报告。该报告将收集数据库 ID 值为 `3309173529` 的数据库实例上的 ASH 信息，从当前时间前 10 分钟开始到当前时间结束。
    

### 为 Oracle RAC 生成 ASH 报告

`ashrpti.sql` SQL 脚本可生成 HTML 或文本报告，用于显示 Oracle 真实应用集群（Oracle Real Application Clusters，Oracle RAC）环境中指定数据库和实例在指定持续时间的 ASH 信息。生成报告时只会使用已写入磁盘的 ASH 数据。此报告仅使用在 `DBA_HIST_ACTIVE_SESS_HISTORY` 表中找到的最近 10 分钟的 ASH 采样。

要为 Oracle RAC 生成 ASH 报告：

1.  在 SQL 提示符下输入：
    
    ```
    @$ORACLE_HOME/rdbms/admin/ashrpti.sql
    ```
    
2.  指定您需要的是 HTML 报告还是文本报告：
    
    ```
    Enter value for report_type: html
    ```
    
    在此示例中，选择的是 HTML 报告。
    
    系统会显示可用数据库 ID 和实例号的列表：
    
    ```
    Instances in this Workload Repository schema
    ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
       DB Id    Inst Num DB Name      Instance     Host
    ----------- -------- ------------ ------------ ------------
     3309173529        1 MAIN         main         examp1690
     3309173529        1 TINT251      tint251      samp251
     3309173529        2 TINT251      tint252      samp252
     3309173529        3 TINT251      tint253      samp253
     3309173529        4 TINT251      tint254      samp254
    ```
    
3.  输入数据库标识符 (`dbid)` 和实例号 (`inst_num)` 的值：
    
    ```
    Enter value for dbid: 3309173529
    Using database id: 3309173529
    Enter instance numbers. Enter 'ALL' for all instances in an Oracle
    RAC cluster or explicitly specify list of instances (e.g., 1,2,3).
    Defaults to current instance.
    Enter value for inst_num: ALL
    Using instance number(s): ALL
    ```
    
4.  指定系统日期之前以分钟为单位的开始时间：
    
    ```
    Enter value for begin_time: -1:10
    ```
    
    在此示例中，选择的是当前时间前 1 小时 10 分钟。
    
5.  指定从开始时间起以分钟为单位的 ASH 信息捕获持续时间。
    
    ```
    Enter value for duration: 10
    ```
    
    在此示例中，持续时间设置为 10 分钟。
    
6.  指定报告“随时间变化的活动（Activity Over Time）”部分将使用的以秒为单位的时隙宽度：
    
    ```
    Enter value for slot_width:
    ```
    
    在此示例中，接受默认值。有关“随时间变化的活动（Activity Over Time）”部分以及如何指定时隙宽度的详细信息，请参阅“[随时间变化的活动（Activity Over Time）](analyzing-sampled-data.zh.md)”。
    
7.  按照后续提示中的说明，为以下报告目标输入值：
    
    -   `target_session_id`
        
    -   `target_sql_id`
        
    -   `target_wait_class`
        
    -   `target_service_hash`
        
    -   `target_module_name`
        
    -   `target_action_name`
        
    -   `target_client_id`
        
    -   `target_plsql_entry`
        
8.  输入报告名称，或接受默认报告名称：
    
    ```
    Enter value for report_name: 
    Using the report name ashrpt_rac_0310_0131.txt
    ```
    
    在此示例中，接受默认名称，并生成名为 `ashrpt_rac_0310_0131` 的 ASH 报告。该报告将收集数据库 ID 值为 `3309173529` 的数据库所拥有的所有实例上的 ASH 信息，从当前时间前 1 小时 10 分钟开始到当前时间前 1 小时结束。
    

# 解读活动会话历史报告的结果

生成 ASH 报告后，请检查其内容以识别瞬态性能问题的可能原因。

ASH 报告的内容分为以下几个部分：

-   [主要事件（Top Events）](analyzing-sampled-data.zh.md)
    
-   [负载概况（Load Profile）](analyzing-sampled-data.zh.md)
    
-   [主要 SQL（Top SQL）](analyzing-sampled-data.zh.md)
    
-   [主要 PL/SQL（Top PL/SQL）](analyzing-sampled-data.zh.md)
    
-   [主要 Java（Top Java）](analyzing-sampled-data.zh.md)
    
-   [主要会话（Top Sessions）](analyzing-sampled-data.zh.md)
    
-   [主要对象/文件/闩锁（Top Objects/Files/Latches）](analyzing-sampled-data.zh.md)
    
-   [随时间变化的活动（Activity Over Time）](analyzing-sampled-data.zh.md)
    

> 另请参阅：
> 
> [Oracle Real Application Clusters Administration and Deployment Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=RACAD987)：有关 ASH 报告中特定于 Oracle 真实应用集群（Oracle RAC）部分的信息

## 主要事件（Top Events）

主要事件（Top Events）部分按用户、后台和优先级分类描述了采样会话活动的主要等待事件。使用本节中的信息来识别可能导致瞬态性能问题的等待事件。

主要事件（Top Events）部分包含以下小节：

-   [主要用户事件（Top User Events）](analyzing-sampled-data.zh.md)
    
-   [主要后台事件（Top Background Events）](analyzing-sampled-data.zh.md)
    
-   [主要事件 P1/P2/P3（Top Event P1/P2/P3）](analyzing-sampled-data.zh.md)
    

### 主要用户事件（Top User Events）

主要用户事件（Top User Events）小节列出了来自用户进程且在采样会话活动中占比最高的主要等待事件。

### 主要后台事件（Top Background Events）

主要后台事件（Top Background Events）小节列出了来自后台进程且在采样会话活动中占比最高的主要等待事件。

### 主要事件 P1/P2/P3（Top Event P1/P2/P3）

主要事件 P1/P2/P3（Top Event P1/P2/P3）小节列出了在采样会话活动中占比最高的主要等待事件的等待事件参数值，按总等待时间百分比（% Event）排序。对于每个等待事件，P1 Value、P2 Value、P3 Value 列中的值分别对应于 Parameter 1、Parameter 2 和 Parameter 3 列中显示的等待事件参数。

## 负载概况（Load Profile）

负载概况（Load Profile）部分描述了在采样会话活动中分析的负载。使用本节中的信息来识别可能是瞬态性能问题原因的服务、客户端或 SQL 命令类型。

负载概况（Load Profile）部分包含以下小节：

-   [主要服务/模块（Top Service/Module）](analyzing-sampled-data.zh.md)
    
-   [主要客户端 ID（Top Client IDs）](analyzing-sampled-data.zh.md)
    
-   [主要 SQL 命令类型（Top SQL Command Types）](analyzing-sampled-data.zh.md)
    
-   [主要执行阶段（Top Phases of Execution）](analyzing-sampled-data.zh.md)
    

### 主要服务/模块（Top Service/Module）

主要服务/模块（Top Service/Module）小节列出了在采样会话活动中占比最高的服务和模块。

### 主要客户端 ID（Top Client IDs）

主要客户端 ID（Top Client IDs）小节根据客户端 ID（即数据库会话的应用程序特定标识符）列出在采样会话活动中占比最高的客户端。

### 主要 SQL 命令类型（Top SQL Command Types）

主要 SQL 命令类型（Top SQL Command Types）小节列出了在采样会话活动中占比最高的 SQL 命令类型，例如 `SELECT` 或 `UPDATE` 命令。

### 主要执行阶段（Top Phases of Execution）

主要执行阶段（Top Phases of Execution）小节列出了在采样会话活动中占比最高的执行阶段，例如 SQL、PL/SQL 和 Java 的编译与执行。

## 主要 SQL（Top SQL）

主要 SQL（Top SQL）部分描述了采样会话活动中的主要 SQL 语句。使用此信息来识别可能导致瞬态性能问题的高负载 SQL 语句。

主要 SQL（Top SQL）部分包含以下小节：

-   [带主要事件的主要 SQL（Top SQL with Top Events）](analyzing-sampled-data.zh.md)
    
-   [带主要行源的主要 SQL（Top SQL with Top Row Sources）](analyzing-sampled-data.zh.md)
    
-   [使用字面量的主要 SQL（Top SQL Using Literals）](analyzing-sampled-data.zh.md)
    
-   [主要解析模块/操作（Top Parsing Module/Action）](analyzing-sampled-data.zh.md)
    
-   [SQL 文本完整列表（Complete List of SQL Text）](analyzing-sampled-data.zh.md)
    

### 带主要事件的主要 SQL（Top SQL with Top Events）

带主要事件的主要 SQL（Top SQL with Top Events）小节列出了在采样会话活动中占比最高的 SQL 语句以及这些 SQL 语句遇到的主要等待事件。Sampled # of Executions 列显示特定 SQL 语句被采样的不同执行次数。

### 带主要行源的主要 SQL（Top SQL with Top Row Sources）

带主要行源的主要 SQL（Top SQL with Top Row Sources）小节列出了在采样会话活动中占比最高的 SQL 语句及其详细的执行计划信息。您可以使用此信息来识别 SQL 执行的哪一部分对 SQL 经过时间（elapsed time）贡献显著。

### 使用字面量的主要 SQL（Top SQL Using Literals）

使用字面量的主要 SQL（Top SQL Using Literals）小节列出了使用字面量且在采样会话活动中占比最高的 SQL 语句。您应检查此报告中列出的语句，以确定这些字面量是否可以用绑定变量替换。

### 主要解析模块/操作（Top Parsing Module/Action）

主要解析模块/操作（Top Parsing Module/Action）小节列出了在解析 SQL 语句时在采样会话活动中占比最高的模块和操作。

### SQL 文本完整列表（Complete List of SQL Text）

SQL 文本完整列表（Complete List of SQL Text）小节显示主要 SQL（Top SQL）部分中所示 SQL 语句的完整文本。

## 主要 PL/SQL（Top PL/SQL）

主要 PL/SQL（Top PL/SQL）部分列出了在采样会话活动中占比最高的 PL/SQL 过程。

PL/SQL Entry Subprogram 列列出应用程序进入 PL/SQL 的顶层入口点。PL/SQL Current Subprogram 列列出采样时正在执行的 PL/SQL 子程序。如果此列的值为 `SQL`，则 % Current 列显示此子程序执行 SQL 所花费的时间百分比。

## 主要 Java（Top Java）

主要 Java（Top Java）部分描述了采样会话活动中的主要 Java 程序。

## 主要会话（Top Sessions）

主要会话（Top Sessions）部分描述了正在等待特定等待事件的会话。使用此信息来识别在采样会话活动中占比最高的会话，这些会话可能是瞬态性能问题的原因。

主要会话（Top Sessions）部分包含以下小节：

-   [主要会话（Top Sessions）](analyzing-sampled-data.zh.md)
    
-   [主要阻塞会话（Top Blocking Sessions）](analyzing-sampled-data.zh.md)
    
-   [正在运行 PQ 的主要会话（Top Sessions Running PQs）](analyzing-sampled-data.zh.md)

### 主要会话（Top Sessions）

主要会话（Top Sessions）小节列出了等待某个特定等待事件、且占采样会话活动百分比最高的会话。

### 主要阻塞会话（Top Blocking Sessions）

主要阻塞会话（Top Blocking Sessions）小节列出了占采样会话活动百分比最高的阻塞会话。

### 运行 PQ 的主要会话（Top Sessions Running PQs）

运行 PQ 的主要会话（Top Sessions Running PQs）小节列出了正在运行并行查询（parallel query，PQ）、等待某个特定等待事件、且占采样会话活动百分比最高的会话。

## 主要对象/文件/闩锁（Top Objects/Files/Latches）

主要对象/文件/闩锁（Top Objects/Files/Latches）部分提供有关最常用数据库资源的其他信息，并包含以下小节：

-   [主要数据库对象（Top DB Objects）](analyzing-sampled-data.zh.md)
    
-   [主要数据库文件（Top DB Files）](analyzing-sampled-data.zh.md)
    
-   [主要闩锁（Top Latches）](analyzing-sampled-data.zh.md)
    

### 主要数据库对象（Top DB Objects）

主要数据库对象（Top DB Objects）小节列出了占采样会话活动百分比最高的数据库对象（如表和索引）。

### 主要数据库文件（Top DB Files）

主要数据库文件（Top DB Files）小节列出了占采样会话活动百分比最高的数据库文件。

### 主要闩锁（Top Latches）

主要闩锁（Top Latches）小节列出了占采样会话活动百分比最高的闩锁（latch）。

闩锁是用于保护系统全局区（System Global Area，SGA）中共享数据结构的简单、低层级的串行化机制。例如，闩锁保护当前正在访问数据库的用户列表，以及描述缓冲区缓存（buffer cache）中块的数据结构。服务器进程或后台进程在处理或查看这些结构之一时，会在极短的时间内获取闩锁。闩锁的实现依赖于操作系统，尤其是在进程是否等待闩锁以及等待多长时间方面。

## 活动随时间变化（Activity Over Time）

活动随时间变化（Activity Over Time）部分是 ASH 报告中信息量最大的部分之一。该部分对于分析较长的时段尤为有用，因为它提供了分析期间活动和负载特征（workload profile）的深入详细信息。

活动随时间变化部分划分为 10 个时间段（time slot）。每个时间段的大小根据分析期的持续时间而变化。第一个和最后一个时间段通常大小不规则。所有中间时间段大小相等，可以相互比较。例如，如果分析期持续 10 分钟，那么每个时间段都将为 1 分钟。但是，如果分析期持续 9 分 30 秒，那么外侧时间段可能各为 15 秒，中间时间段各为 1 分钟。

每个时间段都包含与该特定时间段相关的信息，如[表 9-1](analyzing-sampled-data.zh.md)所述。

表 9-1 活动随时间变化

| 列                          | 说明                                                                   |
| --------------------------- | ---------------------------------------------------------------------- |
| 时间段（持续时间）（Slot Time (Duration)） | 该时间段的持续时间                                                      |
| 时间段计数（Slot Count）    | 该时间段内采样的会话数                                                  |
| 事件（Event）               | 该时间段内排名前三的等待事件                                            |
| 事件计数（Event Count）     | 等待该等待事件的 ASH 样本数                                             |
| 事件百分比（% Event）       | 在整个分析期间内等待等待事件的 ASH 样本所占的百分比                     |

比较中间时间段时，可通过识别事件计数（Event Count）列和时段计数（Slot Count）列中的尖峰来执行偏斜分析（skew analysis）。事件计数列出现尖峰表明等待某个特定事件的采样会话数量增加。时段计数列出现尖峰表明活动会话数量增加（因为 ASH 数据仅从活动会话中采样）以及数据库工作负载相对增加。通常，当活动会话样本数以及与某个等待事件关联的会话数增加时，该时间段可能是瞬态性能问题的原因。

要使用用户自定义的时间段大小生成 ASH 报告，请运行 `ashrpti.sql` 脚本，如"[在特定数据库实例上生成 ASH 报告](analyzing-sampled-data.zh.md)"所述。
