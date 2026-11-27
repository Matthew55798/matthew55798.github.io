### 为特定数据库上的 SQL 语句生成 AWR 报告

`awrsqrpi.sql` SQL 脚本可生成一个 HTML 或文本报告，该报告使用特定数据库实例，显示来自一系列快照 ID 的某条特定 SQL 语句的统计信息。此脚本使您能够指定要为其生成 AWR 报告的数据库标识符和实例。运行此报告可检查或调试特定数据库和实例上 SQL 语句的性能。

要使用命令行界面为特定数据库实例上的 SQL 语句生成 AWR 报告：

1.  在 SQL 提示符下，输入：
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrsqrpi.sql
    ```
    
2.  指定您需要 HTML 报告还是文本报告：
    
    ```
    Enter value for report_type: html
    ```
    
    在此示例中，选择的是 HTML 报告。
    
    将显示可用数据库标识符和实例号的列表：
    
    ```
    Instances in this Workload Repository schema
    ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
       DB Id    Inst Num DB Name      Instance     Host
    ----------- -------- ------------ ------------ ------------
     3309173529        1 MAIN         main         examp1690
     3309173529        1 TINT251      tint251      samp251
    ```
    
3.  输入数据库标识符（`dbid`）和实例号（`inst_num`）的值：
    
    ```
    Enter value for dbid: 3309173529
    Using 3309173529 for database Id
    Enter value for inst_num: 1
    Using 1 for instance number
    ```
    
4.  指定要列出快照 ID 的天数。
    
    ```
    Enter value for num_days: 1
    ```
    
    将显示指定时间范围内现有快照的列表。在此示例中，显示的是前一天捕获的快照。
    
5.  为工作负载仓库报告指定开始和结束快照 ID：
    
    ```
    Enter value for begin_snap: 146
    Enter value for end_snap: 147
    ```
    
    在此示例中，快照 ID 为 146 的快照被选为开始快照，快照 ID 为 147 的快照被选为结束快照。
    
6.  指定要显示统计信息的某条特定 SQL 语句的 SQL ID：
    
    ```
    Enter value for sql_id: 2b064ybzkwf1y
    ```
    
    在此示例中，选择的是 SQL ID 为 `2b064ybzkwf1y` 的 SQL 语句。
    
7.  输入报告名称，或接受默认报告名称：
    
    ```
    Enter value for report_name: 
    Using the report name awrrpt_1_146_147.html
    ```
    
    在此示例中，接受默认名称，并在数据库 ID 值为 `3309173529` 的数据库实例上生成名为 `awrrpt_1_146_147` 的 AWR 报告。
    

# 生成 Performance Hub 活动报告

EM Express 的 Performance Hub 功能提供一个活动报告，其中包含指定时间段内所有性能数据的综合视图。该报告完全可交互；其内容保存于 HTML 文件中，您可以使用 Web 浏览器离线访问。

> 另请参阅：
> 
> [Oracle Database 2 Day DBA](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMQS12446)，了解有关 EM Express 的 Performance Hub 功能的更多信息

本节介绍如何生成 Performance Hub 活动报告，包含以下主题：

-   [Performance Hub 活动报告概述](gathering-database-statistics.zh.md)
    
-   [用于生成 Performance Hub 活动报告的命令行用户界面](gathering-database-statistics.zh.md)
    
-   [使用 SQL 脚本生成 Performance Hub 活动报告](gathering-database-statistics.zh.md)
    

## Performance Hub 活动报告概述

Performance Hub 活动报告使您能够查看指定时间段内可用的所有性能数据。Performance Hub 中提供了不同的选项卡，具体取决于该时间段选择的是实时数据还是历史数据。选择实时数据时，会显示更细粒度的数据，因为显示的是最近一小时的实时数据。选择历史数据时，会显示更详细的数据，但数据点会按所选时间段的自动工作负载仓库（AWR）间隔取平均值。

本节介绍 Performance Hub 活动报告，包含以下主题：

-   [关于 Performance Hub 活动报告选项卡](gathering-database-statistics.zh.md)
    
-   [关于 Performance Hub 活动报告类型](gathering-database-statistics.zh.md)
    

### 关于 Performance Hub 活动报告选项卡

Performance Hub 活动报告包含交互式选项卡，使您能够查看和浏览按不同性能领域分类的性能数据。

Performance Hub 活动报告中包含的选项卡包括以下各项：

-   摘要
    
    摘要选项卡提供系统性能概述，包括资源消耗、平均活动会话数和负载配置文件信息。此选项卡可用于实时数据以及历史数据。
    
-   活动
    
    活动选项卡显示活动会话历史（ASH）分析。此选项卡可用于实时数据以及历史数据。
    
-   工作负载
    
    工作负载选项卡显示有关工作负载配置文件的指标信息，例如调用率、登录率和 Top SQL。此选项卡可用于实时数据以及历史数据。
    
-   RAC
    
    RAC 选项卡显示特定于 Oracle RAC（真实应用集群）的指标，例如接收的全局缓存块数和平均块延迟。此选项卡仅在 Oracle RAC 环境中可用。此选项卡可用于实时数据以及历史数据。
    
-   受监视的 SQL
    
    受监视的 SQL 选项卡显示有关受监视 SQL 语句的信息。此选项卡可用于实时数据以及历史数据。
    
-   ADDM
    
    ADDM 选项卡显示有关自动数据库诊断监视器（ADDM）分析任务和实时 ADDM 分析报告的信息。此选项卡可用于实时数据以及历史数据。
    
-   当前 ADDM 发现
    
    当前 ADDM 发现选项卡显示过去 5 分钟内系统性能的实时分析。仅当 Performance Hub 活动报告指定的时间段在过去一小时内时，此选项卡才可用。此选项卡仅适用于实时数据。
    
-   数据库时间
    
    数据库时间选项卡按类别显示各种指标的等待事件。此选项卡仅适用于历史数据。
    
-   资源
    
    资源选项卡显示操作系统和 I/O（输入/输出）使用情况统计信息。此选项卡仅适用于历史数据。
    
-   系统统计信息
    
    系统统计信息选项卡显示数据库和系统统计信息。此选项卡仅适用于历史数据。
    

### 关于 Performance Hub 活动报告类型

您可以通过选择报告类型来确定 Performance Hub 活动报告中每个选项卡内显示的详细程度。

Performance Hub 活动报告可用的报告类型包括以下各项：

-   基本（Basic）
    
    仅将所有选项卡的基本信息保存到报告中。
    
-   典型（Typical）
    
    除基本报告类型中保存的信息之外，还将受监视的 SQL 选项卡中包含的 Top SQL 语句的 SQL Monitor 信息以及 ADDM 报告保存到报告中。
    
-   全部（All）
    
    除典型报告类型中保存的信息之外，还将受监视的 SQL 选项卡中包含的所有 SQL 语句的 SQL Monitor 信息以及所有选项卡的所有详细报告保存到报告中。
    

## 用于生成 Performance Hub 活动报告的命令行用户界面

您可以通过以下两种方式之一使用命令行界面生成 Performance Hub 活动报告：

-   使用 SQL 脚本，如"[使用 SQL 脚本生成 Performance Hub 活动报告](gathering-database-statistics.zh.md)"中所述。
    
-   使用 `DBMS_PERF` 包，如 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS75006) 中所述。
    

## 使用 SQL 脚本生成 Performance Hub 活动报告

本节介绍如何通过在命令行界面中运行 `perfhubrpt.sql` SQL 脚本生成 Performance Hub 活动报告。运行此脚本需要 DBA 角色。

要生成 Performance Hub 活动报告：

1.  在 SQL 提示符下，输入：
    
    ```
    @$ORACLE_HOME/rdbms/admin/perfhubrpt.sql
    ```
    
2.  指定所需的报告类型：
    
    ```
    Please enter report type: typical
    ```
    
    有关可用报告类型的信息，请参阅"[关于 Performance Hub 活动报告类型](gathering-database-statistics.zh.md)"。
    
3.  输入要使用的数据库的数据库标识符的值：
    
    ```
    Please enter database ID: 3309173529
    ```
    
    要使用本地数据库，请输入空值（默认值）。如果为本地数据库以外的数据库指定数据库标识符，则将从导入的 AWR 数据生成 Performance Hub 活动报告。
    
4.  输入要使用的数据库实例的实例号的值：
    
    ```
    Please enter instance number: all instances
    ```
    
    要指定所有实例，请输入 `all instances`（默认值）。
    
5.  通过以 `dd:mm:yyyy hh:mi:ss` 格式指定结束时间和开始时间来输入所需的时间段：
    
    ```
    Please enter end time in format of dd:mm:yyyy hh24:mi:ss: 03:04:2014 17:00:00
    Please enter start time in format of dd:mm:yyyy hh24:mi:ss: 03:04:2014 16:00:00
    ```
    
6.  输入报告名称，或接受默认报告名称：
    
    ```
    Enter value for report_name: my_perfhub_report.html
    ```
    
    在此示例中，将为数据库 ID 值为 `3309173529` 的所有数据库实例，在 2014 年 4 月 3 日下午 4:00 至下午 5:00 的指定时间段内生成名为 `my_perfhub_report` 的 Performance Hub 活动报告。
