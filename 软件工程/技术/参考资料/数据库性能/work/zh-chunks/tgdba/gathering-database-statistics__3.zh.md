### 管理 Active Data Guard 备用数据库的快照

ADG 备用数据库的 AWR 快照称为远程快照（remote snapshot）。与本地 AWR 快照类似，远程 AWR 快照可以按计划的时间间隔自动生成，也可以手动生成。远程快照的生成使用按需推送（Push-on-Demand）机制，该机制由目标端（destination）发起快照生成过程，然后指示源端（source）开始通过数据库链接（database link）将快照数据推送到目标端。目标端根据为每个源端配置的快照时间间隔定期发起自动快照。

> 注：
>
> 目标端负责根据各个源端的快照数据或 AWR 数据保留设置清除已过期的远程快照。本地生成的快照的清除作为定期安排的清除过程的一部分进行。默认情况下，Oracle Database 会自动清除已在 AWR 中存储超过 8 天的快照。远程快照的 AWR 表分区方式与本地快照相同。

创建、修改和删除远程快照

用于创建、修改和删除远程快照的 API 与用于本地快照的 API 相同。

> 注：
>
> 对于创建远程快照，您还可以使用 `DBMS_WORKLOAD_REPOSITORY.CREATE_REMOTE_SNAPSHOT` API。此 API 的工作方式与本地快照创建 API `DBMS_WORKLOAD_REPOSITORY.CREATE_SNAPSHOT` 类似，但它多接受一个 RMF（远程管理框架）拓扑名称参数。

> 另请参阅：
>
> -   "[创建快照](gathering-database-statistics.zh.md)"
>
> -   "[修改快照设置](gathering-database-statistics.zh.md)"
>
> -   "[删除快照](gathering-database-statistics.zh.md)"
>
> -   [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS-GUID-B58FD031-FF96-4569-B0C8-DECA33F364E6)，了解 `DBMS_WORKLOAD_REPOSITORY.CREATE_REMOTE_SNAPSHOT` API 的语法。

管理远程快照的基线

用于管理远程快照基线的 API 与用于本地快照的 API 相同。

> 另请参阅：
>
> "[管理基线](gathering-database-statistics.zh.md)"

导出和导入远程快照

> 注：
>
> 您不能在 ADG 备用数据库（即源端数据库）上执行与远程快照相关的 AWR 导出和导入脚本。始终在目标端数据库上执行这些脚本。

远程快照的 AWR 数据导出和导入过程与本地快照相同。从 Oracle Database 12c Release 2 (12.2) 开始，AWR 数据导出和导入脚本 `awrextr.sql` 和 `awrload.sql` 使用源名称标识符来区分源自特定源端的快照。在导出操作期间，源名称存储在转储文件（dump file）中，并在导入操作期间用作默认源名称。

> 另请参阅：
>
> "[将自动工作负载仓库数据传输到另一系统](gathering-database-statistics.zh.md)"，了解有关导出和导入本地快照 AWR 数据的信息。

使用 awrextr.sql 脚本导出远程快照

使用 `awrextr.sql` 脚本导出远程快照的过程与"[导出 AWR 数据](gathering-database-statistics.zh.md)"一节中所述的导出本地快照的过程类似，但存在以下差异：

-   默认导出日志文件目录与转储文件目录相同，但您也可以为导出日志文件指定任何其他目录。
    
-   可以为要导出的转储文件名称指定 `.dmp` 后缀。
    
-   在提示输入要导出的映射数据库 ID（Mapped Database ID）值之前，导出脚本会显示 AWR 表的 `SOURCE_DBID` 和 `SOURCE_NAME` 列的值。
    

使用 awrload.sql 脚本导入远程快照

使用 `awrload.sql` 脚本导入远程快照的过程与"[导入 AWR 数据](gathering-database-statistics.zh.md)"一节中所述的导入本地快照的过程类似，但存在以下差异：

-   默认导入日志文件目录与转储文件目录相同，但您也可以为导入日志文件指定任何其他目录。当转储文件位于只读目录中时，这一点尤其有用。
    
-   可以为要导入的转储文件名称指定 `.dmp` 后缀。
    
-   导入脚本使用转储文件中存在的 `SOURCE_DBID` 和 `SOURCE_NAME` 列的值来确定用于在 AWR 中存储快照数据的适当映射数据库 ID。
    

> 注：
>
> 快照导入操作不受生成快照转储的 Oracle 数据库版本的影响。

### 查看 Active Data Guard 备用数据库中的 AWR 数据

您可以使用 Oracle 提供的 AWR 视图和 AWR 报告查看存储在 ADG 备用数据库中的 AWR 数据。

使用 AWR 视图查看 AWR 数据

您可以使用"[使用自动工作负载仓库视图](gathering-database-statistics.zh.md)"一节中所述的 `DBA_HIST` 视图查看存储在 AWR 中的历史数据。

> 注：
>
> 从 Oracle Database 12c Release 2 (12.2) 开始，视图 `DBA_HIST_DATABASE_INSTANCE` 包含列 `DB_UNIQUE_NAME`，以支持 ADG 备用数据库的 AWR。列 `DB_UNIQUE_NAME` 存储源端的唯一标识符，目标端通过该标识符识别源端。

使用 AWR 报告查看 AWR 数据

您可以使用 AWR 报告查看与 ADG 备用数据库相关的性能统计信息。生成 AWR 报告的主要界面是 Oracle Enterprise Manager Cloud Control（Cloud Control）。只要可能，请使用 Cloud Control 生成 AWR 报告。如果 Cloud Control 不可用，则使用 Oracle 提供的 SQL 脚本生成 AWR 报告。运行这些脚本需要 DBA 角色。

可以使用源名称-映射数据库 ID 对来查询特定源端的 AWR 数据。映射数据库 ID 类似于 AWR 用于标识数据库实例的数据库标识符（DBID），并存储在 AWR 表的 `DBID` 列中。对于 ADG 备用数据库，AWR DBID 值的推导方式如下：

-   对于目标端，AWR DBID 值是 `V$DATABASE.CON_DBID` 的值。
    
-   对于源端，AWR DBID 值是 `DBMS_UMF.GET_NODE_ID_LOCAL()` 的值或 `DBA_UMF_REGISTRATION` 视图中 `NODE_ID` 列的值。
    

由于快照 ID 在源端之间并不唯一，因此快照 ID-映射数据库 ID 对可标识特定源端的快照。

> 另请参阅：
>
> "[为特定数据库生成 AWR 报告](gathering-database-statistics.zh.md)"，了解有关使用 Oracle 提供的 SQL 脚本生成 AWR 报告的信息。

# 生成自动工作负载仓库报告

AWR 报告显示在两个快照（或两个时间点）之间捕获的数据。AWR 报告分为多个部分。报告内容包含所选快照范围内系统的工作负载概要（workload profile）。HTML 报告包含可用于在各部分之间快速导航的链接。

> 注：
>
> 如果在指定快照范围内没有任何工作负载活动的数据库上运行报告，则某些报告统计信息的计算百分比可能小于 0 或大于 100。此结果意味着该统计信息没有有意义的数值。

本节介绍如何生成 AWR 报告，包含以下主题：

-   [生成 AWR 报告的用户界面](gathering-database-statistics.zh.md)
    
-   [使用命令行界面生成 AWR 报告](gathering-database-statistics.zh.md)
    

## 生成 AWR 报告的用户界面

生成 AWR 报告的主要界面是 Oracle Enterprise Manager Cloud Control（Cloud Control）。只要可能，请使用 Cloud Control 生成 AWR 报告。

如果 Cloud Control 不可用，则通过运行 SQL 脚本来生成 AWR 报告。运行这些脚本需要 DBA 角色。

> 另请参阅：
>
> [Oracle Database 2 Day + Performance Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT032)，了解有关使用 Cloud Control 生成 AWR 报告的更多信息

## 使用命令行界面生成 AWR 报告

本节介绍如何在命令行界面中通过运行 SQL 脚本来生成 AWR 报告。运行这些脚本需要 DBA 角色。单击下表中相应的任务链接，了解生成所需 AWR 报告的详细步骤。

表 6-4 用于生成 AWR 报告的 SQL 脚本

| 任务                                                                                                    | SQL 脚本      | 说明                                                                                                                                                          |
| ------------------------------------------------------------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [为本地数据库生成 AWR 报告](gathering-database-statistics.zh.md)                                        | `awrrpt.sql`  | 生成 HTML 或文本格式的 AWR 报告，显示本地数据库实例中某个快照 ID 范围内的统计信息。                                                                            |
| [为特定数据库生成 AWR 报告](gathering-database-statistics.zh.md)                                        | `awrrpti.sql` | 生成 HTML 或文本格式的 AWR 报告，显示特定数据库实例中某个快照 ID 范围内的统计信息。                                                                            |
| [在 Oracle RAC 中为本地数据库生成 AWR 报告](gathering-database-statistics.zh.md)                        | `awrgrpt.sql` | 生成 HTML 或文本格式的 AWR 报告，显示 Oracle RAC 环境中本地数据库实例的某个快照 ID 范围内的统计信息。                                                          |
| [在 Oracle RAC 中为特定数据库生成 AWR 报告](gathering-database-statistics.zh.md)                        | `awrgrpti.sql`| 生成 HTML 或文本格式的 AWR 报告，显示 Oracle RAC 环境中特定数据库实例的某个快照 ID 范围内的统计信息。                                                          |
| [为本地数据库上的 SQL 语句生成 AWR 报告](gathering-database-statistics.zh.md)                           | `awrsqrpt.sql`| 生成 HTML 或文本格式的 AWR 报告，显示本地数据库实例中某个快照 ID 范围内特定 SQL 语句的统计信息。                                                               |
| [为特定数据库上的 SQL 语句生成 AWR 报告](gathering-database-statistics.zh.md)                           | `awrsqrpi.sql`| 生成 HTML 或文本格式的 AWR 报告，显示特定数据库实例中某个快照 ID 范围内特定 SQL 语句的统计信息。                                                               |

### 为本地数据库生成 AWR 报告

`awrrpt.sql` SQL 脚本生成 HTML 或文本报告，显示某个快照 ID 范围内的统计信息。

要使用命令行界面在本地数据库实例上生成 AWR 报告：

1.  在 SQL 提示符下，输入：
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrrpt.sql
    ```
    
2.  指定您需要 HTML 还是文本报告：
    
    ```
    Enter value for report_type: text
    ```
    
    在此示例中，选择了文本报告。
    
3.  指定您希望列出快照 ID 的天数。
    
    ```
    Enter value for num_days: 2
    ```
    
    将显示指定时间范围内现有快照的列表。在此示例中，将显示过去 2 天内捕获的快照。
    
4.  为工作负载仓库报告指定开始和结束快照 ID：
    
    ```
    Enter value for begin_snap: 150
    Enter value for end_snap: 160
    ```
    
    在此示例中，选择快照 ID 为 150 的快照作为开始快照，选择快照 ID 为 160 的快照作为结束快照。
    
5.  输入报告名称，或接受默认报告名称：
    
    ```
    Enter value for report_name: 
    Using the report name awrrpt_1_150_160
    ```
    
    在此示例中，接受默认名称并生成名为 `awrrpt_1_150_160` 的 AWR 报告。
    

### 为特定数据库生成 AWR 报告

`awrrpti.sql` SQL 脚本使用特定数据库实例生成 HTML 或文本报告，显示某个快照 ID 范围内的统计信息。此脚本使您能够指定要为其生成 AWR 报告的数据库标识符和实例。

要使用命令行界面在特定数据库实例上生成 AWR 报告：

1.  在 SQL 提示符下，输入：
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrrpti.sql
    ```
    
2.  指定您需要 HTML 还是文本报告：
    
    ```
    Enter value for report_type: text
    ```
    
    在此示例中，选择了文本报告。
    
    将显示可用数据库标识符和实例编号的列表：
    
    ```
    Instances in this Workload Repository schema
    ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
       DB Id    Inst Num DB Name      Instance     Host
    ----------- -------- ------------ ------------ ------------
     3309173529        1 MAIN         main         examp1690
     3309173529        1 TINT251      tint251      samp251
    ```
    
3.  输入数据库标识符（`dbid`）和实例编号（`inst_num`）的值：
    
    ```
    Enter value for dbid: 3309173529
    Using 3309173529 for database Id
    Enter value for inst_num: 1
    ```
    
    > 注：
    >
    > 对于 ADG 备用数据库，`dbid` 的值可以按如下方式确定：
    >
    > -   对于目标端（Destination）节点，请使用 `v$database.con_dbid` 的值。
    >     
    > -   对于源端（Source）节点，请使用 `dbms_umf.get_node_id_local()` 的值。
    
4.  指定您希望列出快照 ID 的天数。
    
    ```
    Enter value for num_days: 2
    ```
    
    将显示指定时间范围内现有快照的列表。在此示例中，将显示过去 2 天内捕获的快照。
    
5.  为工作负载仓库报告指定开始和结束快照 ID：
    
    ```
    Enter value for begin_snap: 150
    Enter value for end_snap: 160
    ```
    
    在此示例中，选择快照 ID 为 150 的快照作为开始快照，选择快照 ID 为 160 的快照作为结束快照。
    
6.  输入报告名称，或接受默认报告名称：
    
    ```
    Enter value for report_name: 
    Using the report name awrrpt_1_150_160
    ```
    
    在此示例中，接受默认名称，并在数据库 ID 值为 `3309173529` 的数据库实例上生成名为 `awrrpt_1_150_160` 的 AWR 报告。
    

### 在 Oracle RAC 中为本地数据库生成 AWR 报告

`awrgrpt.sql` SQL 脚本在 Oracle Real Application Clusters（Oracle RAC）环境中使用当前数据库实例生成 HTML 或文本报告，显示某个快照 ID 范围内的统计信息。

> 注：
>
> 在 Oracle RAC 环境中，Oracle 建议生成 HTML 报告（而不是文本报告），因为 HTML 报告更容易阅读。

要使用命令行界面在本地数据库实例上为 Oracle RAC 生成 AWR 报告：

1.  在 SQL 提示符下，输入：
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrgrpt.sql
    ```
    
2.  指定您需要 HTML 还是文本报告：
    
    ```
    Enter value for report_type: html
    ```
    
    在此示例中，选择了 HTML 报告。
    
3.  指定您希望列出快照 ID 的天数。
    
    ```
    Enter value for num_days: 2
    ```
    
    将显示指定时间范围内现有快照的列表。在此示例中，将显示过去 1 天内捕获的快照。
    
4.  为工作负载仓库报告指定开始和结束快照 ID：
    
    ```
    Enter value for begin_snap: 150
    Enter value for end_snap: 160
    ```
    
    在此示例中，选择快照 ID 为 150 的快照作为开始快照，选择快照 ID 为 160 的快照作为结束快照。
    
5.  输入报告名称，或接受默认报告名称：
    
    ```
    Enter value for report_name: 
    Using the report name awrrpt_rac_150_160.html
    ```
    
    在此示例中，接受默认名称并生成名为 `awrrpt_rac_150_160.html` 的 AWR 报告。
    

### 在 Oracle RAC 中为特定数据库生成 AWR 报告

`awrgrpti.sql` SQL 脚本使用在 Oracle RAC 环境中运行的特定数据库实例生成 HTML 或文本报告，显示某个快照 ID 范围内的统计信息。此脚本使您能够指定数据库标识符以及要为其生成 AWR 报告的数据库实例的逗号分隔列表。

> 注：
>
> 在 Oracle RAC 环境中，Oracle 建议生成 HTML 报告（而不是文本报告），因为 HTML 报告更容易阅读。

要使用命令行界面在特定数据库实例上为 Oracle RAC 生成 AWR 报告：

1.  在 SQL 提示符下，输入：
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrgrpti.sql
    ```
    
2.  指定您需要 HTML 还是文本报告：
    
    ```
    Enter value for report_type: html
    ```
    
    在此示例中，选择了 HTML 报告。
    
    将显示可用数据库标识符和实例编号的列表：
    
    ```
    Instances in this Workload Repository schema
    ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
       DB Id    Inst Num DB Name      Instance     Host
    ----------- -------- ------------ ------------ ------------
     3309173529        1 MAIN         main         examp1690
     3309173529        1 TINT251      tint251      samp251
     3309173529        2 TINT251      tint252      samp252
    ```
    
3.  输入数据库标识符（`dbid`）的值：
    
    ```
    Enter value for dbid: 3309173529
    Using 3309173529 for database Id
    ```
    
4.  输入您要包含在报告中的 Oracle RAC 实例的实例编号（`instance_numbers_or_all`）的值：
    
    ```
    Enter value for instance_numbers_or_all: 1,2
    ```
    
5.  指定您希望列出快照 ID 的天数。
    
    ```
    Enter value for num_days: 2
    ```
    
    将显示指定时间范围内现有快照的列表。在此示例中，将显示过去 2 天内捕获的快照。
    
6.  为工作负载仓库报告指定开始和结束快照 ID：
    
    ```
    Enter value for begin_snap: 150
    Enter value for end_snap: 160
    ```
    
    在此示例中，选择快照 ID 为 150 的快照作为开始快照，选择快照 ID 为 160 的快照作为结束快照。
    
7.  输入报告名称，或接受默认报告名称：
    
    ```
    Enter value for report_name: 
    Using the report name awrrpt_rac_150_160.html
    ```
    
    在此示例中，接受默认名称，并在数据库 ID 值为 `3309173529` 的数据库实例上生成名为 `awrrpt_rac_150_160.html` 的 AWR 报告。
    

### 为本地数据库上的 SQL 语句生成 AWR 报告

`awrsqrpt.sql` SQL 脚本生成 HTML 或文本报告，显示某个快照 ID 范围内特定 SQL 语句的统计信息。运行此报告以检查或调试 SQL 语句的性能。

要使用命令行界面在本地数据库实例上为 SQL 语句生成 AWR 报告：

1.  在 SQL 提示符下，输入：
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrsqrpt.sql
    ```
    
2.  指定您需要 HTML 还是文本报告：
    
    ```
    Enter value for report_type: html
    ```
    
    在此示例中，选择了 HTML 报告。
    
3.  指定您希望列出快照 ID 的天数。
    
    ```
    Enter value for num_days: 1
    ```
    
    将显示指定时间范围内现有快照的列表。在此示例中，将显示前一天捕获的快照。
    
4.  为工作负载仓库报告指定开始和结束快照 ID：
    
    ```
    Enter value for begin_snap: 146
    Enter value for end_snap: 147
    ```
    
    在此示例中，选择快照 ID 为 146 的快照作为开始快照，选择快照 ID 为 147 的快照作为结束快照。
    
5.  指定要显示统计信息的特定 SQL 语句的 SQL ID：
    
    ```
    Enter value for sql_id: 2b064ybzkwf1y
    ```
    
    在此示例中，选择 SQL ID 为 `2b064ybzkwf1y` 的 SQL 语句。
    
6.  输入报告名称，或接受默认报告名称：
    
    ```
    Enter value for report_name: 
    Using the report name awrrpt_1_146_147.html
    ```
    
    在此示例中，接受默认名称并生成名为 `awrrpt_1_146_147` 的 AWR 报告。
    
