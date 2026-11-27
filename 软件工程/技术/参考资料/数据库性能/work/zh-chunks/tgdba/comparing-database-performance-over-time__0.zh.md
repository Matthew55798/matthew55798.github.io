本章介绍如何使用自动工作负载仓库（Automatic Workload Repository，AWR）比较时段报告（AWR Compare Periods report）来比较数据库随时间推移的性能表现，并包含以下主题：

-   [关于自动工作负载仓库（AWR）比较时段报告](comparing-database-performance-over-time.zh.md)
    
-   [生成自动工作负载仓库（AWR）比较时段报告](comparing-database-performance-over-time.zh.md)
    
-   [解读自动工作负载仓库（AWR）比较时段报告](comparing-database-performance-over-time.zh.md)
    

# 关于自动工作负载仓库（AWR）比较时段报告

当您的数据库过去性能表现最佳，但随时间推移逐渐下降到用户能够察觉的程度时，就发生了数据库性能下降。AWR 比较时段报告使您能够比较数据库随时间推移的性能表现。

AWR 报告显示两个快照（或两个时间点）之间某个时间段内的 AWR 数据。而 AWR 比较时段报告则显示两个时间段（或两份 AWR 报告，相当于四个快照）之间的差异。使用 AWR 比较时段报告有助于您识别两个时间段之间不同的详细性能属性和配置设置。

例如，假设某个批处理工作负载每天在晚上 10:00 至午夜之间的维护窗口内运行，其性能表现不佳，现在要到凌晨 2:00 才能完成。您可以为性能良好的一天生成一份晚上 10:00 至午夜时间段的 AWR 比较时段报告，并为性能较差的一天生成另一份晚上 10:00 至凌晨 2:00 时间段的报告。然后您可以比较这些报告，以识别这两个时间段之间不同的配置设置、工作负载概要（workload profile）和统计信息。基于这些差异，您可以更容易地诊断性能下降的原因。

AWR 比较时段报告中选定的两个时间段可以具有不同的持续时间，因为该报告会根据每个时间段在数据库上花费的时间对统计信息进行归一化处理，并按时间段之间差异最大的顺序呈现统计数据。

> 注意：
> 
> 在可插拔数据库（PDB）中使用 AWR 功能时，数据可见性和权限要求可能有所不同。有关可管理性功能（包括 AWR 功能）如何在多租户容器数据库（CDB）中工作的信息，请参见 [Oracle 多租户管理员指南（Oracle Multitenant Administrator's Guide）](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=MULTI-GUID-DF42C0D3-8968-4810-9327-9D176337D356)。

> 另请参阅：
> 
> -   “[自动工作负载仓库](gathering-database-statistics.zh.md)”，了解 AWR 的相关信息
>     
> -   “[生成自动工作负载仓库报告](gathering-database-statistics.zh.md)”，了解 AWR 报告的相关信息

# 生成自动工作负载仓库（AWR）比较时段报告

如果数据库的性能随时间推移而下降，AWR 比较时段报告使您能够比较两个时间段，以识别有助于诊断性能下降原因的关键差异。

AWR 比较时段报告分为多个部分。HTML 报告包含可用于在各部分之间快速导航的链接。报告内容包含所选快照范围内系统的工作负载概要。

-   [用于生成 AWR 比较时段报告的用户界面](comparing-database-performance-over-time.zh.md)
    
-   [使用命令行界面生成 AWR 比较时段报告](comparing-database-performance-over-time.zh.md)
    

## 用于生成 AWR 比较时段报告的用户界面

生成 AWR 比较时段报告的主要界面是 Oracle Enterprise Manager Cloud Control（Cloud Control）。只要可能，请使用 Cloud Control 生成 AWR 比较时段报告。

如果 Cloud Control 不可用，则可以通过运行 SQL 脚本来生成 AWR 比较时段报告。运行这些脚本需要 DBA 角色。

> 另请参阅：
> 
> [Oracle Database 2 Day + Performance Tuning Guide（Oracle Database 2 天 + 性能调优指南）](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT091)，了解使用 Cloud Control 生成 AWR 比较时段报告的相关信息

## 使用命令行界面生成 AWR 比较时段报告

本主题介绍如何通过在命令行界面中运行 SQL 脚本来生成 AWR 比较时段报告。

-   [为本地数据库生成 AWR 比较时段报告](comparing-database-performance-over-time.zh.md)
    
-   [为特定数据库生成 AWR 比较时段报告](comparing-database-performance-over-time.zh.md)
    
-   [为本地数据库生成 Oracle RAC AWR 比较时段报告](comparing-database-performance-over-time.zh.md)
    
-   [为特定数据库生成 Oracle RAC AWR 比较时段报告](comparing-database-performance-over-time.zh.md)
    

### 为本地数据库生成 AWR 比较时段报告

`awrddrpt.sql` SQL 脚本会生成一份 HTML 或文本报告，用于比较本地数据库实例上两个所选时间段之间的详细性能属性和配置设置。

要使用命令行界面在本地数据库实例上生成 AWR 比较时段报告：

1.  在 SQL 提示符下输入：
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrddrpt.sql
    ```
    
2.  指定需要 HTML 报告还是文本报告：
    
    ```
    Enter value for report_type: html
    ```
    
    在本示例中，选择了 HTML 报告。
    
3.  指定要在第一个时间段中列出快照 ID 的天数。
    
    ```
    Enter value for num_days: 2
    ```
    
    将显示指定时间范围内现有快照的列表。在本示例中，将显示过去 2 天内捕获的快照。
    
4.  为第一个时间段指定开始和结束快照 ID：
    
    ```
    Enter value for begin_snap: 102
    Enter value for end_snap: 103
    ```
    
    在本示例中，选择快照 ID 为 102 的快照作为第一个时间段的开始快照，选择快照 ID 为 103 的快照作为第一个时间段的结束快照。
    
5.  指定要在第二个时间段中列出快照 ID 的天数。
    
    ```
    Enter value for num_days2: 1
    ```
    
    将显示指定时间范围内现有快照的列表。在本示例中，将显示前一天捕获的快照。
    
6.  为第二个时间段指定开始和结束快照 ID：
    
    ```
    Enter value for begin_snap2: 126
    Enter value for end_snap2: 127
    ```
    
    在本示例中，选择快照 ID 为 126 的快照作为第二个时间段的开始快照，选择快照 ID 为 127 的快照作为第二个时间段的结束快照。
    
7.  输入报告名称，或接受默认报告名称：
    
    ```
    Enter value for report_name: 
    Using the report name awrdiff_1_102_1_126.txt
    ```
    
    在本示例中，接受默认名称，并生成了名为 `awrdiff_1_102_126` 的 AWR 报告。
    

### 为特定数据库生成 AWR 比较时段报告

`awrddrpi.sql` SQL 脚本会生成一份 HTML 或文本报告，用于比较特定数据库和实例上两个所选时间段之间的详细性能属性和配置设置。此脚本使您能够指定要为其生成 AWR 比较时段报告的数据库标识符和实例。

要使用命令行界面在特定数据库实例上生成 AWR 比较时段报告：

1.  在 SQL 提示符下输入：
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrddrpi.sql
    ```
    
2.  指定需要 HTML 报告还是文本报告：
    
    ```
    Enter value for report_type: text
    ```
    
    在本示例中，选择了文本报告。
    
3.  将显示可用数据库标识符和实例编号的列表：
    
    ```
    Instances in this Workload Repository schema
    ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
       DB Id    Inst Num DB Name      Instance     Host
    ----------- -------- ------------ ------------ ------------
     3309173529        1 MAIN         main         examp1690
     3309173529        1 TINT251      tint251      samp251
    ```
    
    输入第一个时间段的数据库标识符（`dbid)` 和实例编号（`inst_num)` 的值：
    
    ```
    Enter value for dbid: 3309173529
    Using 3309173529 for Database Id for the first pair of snapshots
    Enter value for inst_num: 1
    Using 1 for Instance Number for the first pair of snapshots
    ```
    
4.  指定要在第一个时间段中列出快照 ID 的天数。
    
    ```
    Enter value for num_days: 2
    ```
    
    将显示指定时间范围内现有快照的列表。在本示例中，将显示过去 2 天内捕获的快照。
    
5.  为第一个时间段指定开始和结束快照 ID：
    
    ```
    Enter value for begin_snap: 102
    Enter value for end_snap: 103
    ```
    
    在本示例中，选择快照 ID 为 102 的快照作为第一个时间段的开始快照，选择快照 ID 为 103 的快照作为第一个时间段的结束快照。
    
6.  输入第二个时间段的数据库标识符（`dbid)` 和实例编号（`inst_num)` 的值：
    
    ```
    Enter value for dbid2: 3309173529
    Using 3309173529 for Database Id for the second pair of snapshots
    Enter value for inst_num2: 1
    Using 1 for Instance Number for the second pair of snapshots
    ```
    
7.  指定要在第二个时间段中列出快照 ID 的天数。
    
    ```
    Enter value for num_days2: 1
    ```
    
    将显示指定时间范围内现有快照的列表。在本示例中，将显示前一天捕获的快照。
    
8.  为第二个时间段指定开始和结束快照 ID：
    
    ```
    Enter value for begin_snap2: 126
    Enter value for end_snap2: 127
    ```
    
    在本示例中，选择快照 ID 为 126 的快照作为第二个时间段的开始快照，选择快照 ID 为 127 的快照作为第二个时间段的结束快照。
    
9.  输入报告名称，或接受默认报告名称：
    
    ```
    Enter value for report_name: 
    Using the report name awrdiff_1_102_1_126.txt
    ```
    
    在本示例中，接受默认名称，并在数据库 ID 值为 `3309173529` 的数据库实例上生成了名为 `awrdiff_1_102_126` 的 AWR 报告。
    

### 为本地数据库生成 Oracle RAC AWR 比较时段报告

`awrgdrpt.sql` SQL 脚本会生成一份 HTML 或文本报告，使用当前数据库标识符以及 Oracle 真实应用集群（Oracle Real Application Clusters，Oracle RAC）环境中所有可用的数据库实例，比较两个所选时间段之间的详细性能属性和配置设置。

> 注意：
> 
> 在 Oracle RAC 环境中，请生成 HTML 报告（而不是文本报告），因为 HTML 报告更易于阅读。

要使用命令行界面在本地数据库实例上为 Oracle RAC 生成 AWR 比较时段报告：

1.  在 SQL 提示符下输入：
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrgdrpt.sql
    ```
    
2.  指定需要 HTML 报告还是文本报告：
    
    ```
    Enter value for report_type: html
    ```
    
    在本示例中，选择了 HTML 报告。
    
3.  指定要在第一个时间段中列出快照 ID 的天数。
    
    ```
    Enter value for num_days: 2
    ```
    
    将显示指定时间范围内现有快照的列表。在本示例中，将显示过去 2 天内捕获的快照。
    
4.  为第一个时间段指定开始和结束快照 ID：
    
    ```
    Enter value for begin_snap: 102
    Enter value for end_snap: 103
    ```
    
    在本示例中，选择快照 ID 为 102 的快照作为第一个时间段的开始快照，选择快照 ID 为 103 的快照作为第一个时间段的结束快照。
    
5.  指定要在第二个时间段中列出快照 ID 的天数。
    
    ```
    Enter value for num_days2: 1
    ```
    
    将显示指定时间范围内现有快照的列表。在本示例中，将显示前一天捕获的快照。
    
6.  为第二个时间段指定开始和结束快照 ID：
    
    ```
    Enter value for begin_snap2: 126
    Enter value for end_snap2: 127
    ```
    
    在本示例中，选择快照 ID 为 126 的快照作为第二个时间段的开始快照，选择快照 ID 为 127 的快照作为第二个时间段的结束快照。
    
7.  输入报告名称，或接受默认报告名称：
    
    ```
    Enter value for report_name: 
    Using the report name awrracdiff_1st_1_2nd_1.html
    ```
    
    在本示例中，接受默认名称，并生成了名为 `awrrac_1st_1_2nd_1.html` 的 AWR 报告。
    

### 为特定数据库生成 Oracle RAC AWR 比较时段报告

`awrgdrpi.sql` SQL 脚本会生成一份 HTML 或文本报告，使用 Oracle RAC 环境中特定的数据库和实例，比较两个所选时间段之间的详细性能属性和配置设置。此脚本使您能够指定数据库标识符以及要为其生成 AWR 比较时段报告的数据库实例的逗号分隔列表。

> 注意：
> 
> 在 Oracle RAC 环境中，您应始终生成 HTML 报告（而不是文本报告），因为 HTML 报告更易于阅读。

要使用命令行界面在特定数据库上为 Oracle RAC 生成 AWR 比较时段报告：

1.  在 SQL 提示符下输入：
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrgdrpi.sql
    ```
    
2.  指定需要 HTML 报告还是文本报告：
    
    ```
    Enter value for report_type: html
    ```
    
    在本示例中，选择了 HTML 报告。
    
3.  将显示可用数据库标识符和实例编号的列表：
    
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
    
    输入第一个时间段的数据库标识符（`dbid)` 和实例编号（`instance_numbers_or_all)` 的值：
    
    ```
    Enter value for dbid: 3309173529
    Using 3309173529 for Database Id for the first pair of snapshots
    Enter value for inst_num: 1,2
    Using instances 1 for the first pair of snapshots
    ```
    
4.  指定要在第一个时间段中列出快照 ID 的天数。
    
    ```
    Enter value for num_days: 2
    ```
    
    将显示指定时间范围内现有快照的列表。在本示例中，将显示过去 2 天内捕获的快照。
    
5.  为第一个时间段指定开始和结束快照 ID：
    
    ```
    Enter value for begin_snap: 102
    Enter value for end_snap: 103
    ```
    
    在本示例中，选择快照 ID 为 102 的快照作为第一个时间段的开始快照，选择快照 ID 为 103 的快照作为第一个时间段的结束快照。
    
6.  将显示可用数据库标识符和实例编号的列表：
    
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
    INSTNUM1
    -----------------------------------------------------
    1,2
    ```
    
    输入第二个时间段的数据库标识符（`dbid2)` 和实例编号（`instance_numbers_or_all2`）的值：
    
    ```
    Enter value for dbid2: 3309173529
    Using 3309173529 for Database Id for the second pair of snapshots
    Enter value for instance_numbers_or_all2: 3,4
    ```
    
7.  指定要在第二个时间段中列出快照 ID 的天数。
    
    ```
    Enter value for num_days2: 1
    ```
    
    将显示指定时间范围内现有快照的列表。在本示例中，将显示前一天捕获的快照。
    
8.  为第二个时间段指定开始和结束快照 ID：
    
    ```
    Enter value for begin_snap2: 126
    Enter value for end_snap2: 127
    ```
    
    在本示例中，选择快照 ID 为 126 的快照作为第二个时间段的开始快照，选择快照 ID 为 127 的快照作为第二个时间段的结束快照。
    
9.  输入报告名称，或接受默认报告名称：
    
    ```
    Enter value for report_name: 
    Using the report name awrracdiff_1st_1_2nd_1.html
    ```
    
    在本示例中，接受默认名称，并生成了名为 `awrrac_1st_1_2nd_1.html` 的 AWR 报告。
    

# 解读自动工作负载仓库（AWR）比较时段报告

为要比较的时间段生成 AWR 比较时段报告后，请查看其内容，以识别数据库性能随时间下降的可能原因。

AWR 比较时段报告的内容分为以下部分：

-   [AWR 比较时段报告摘要](comparing-database-performance-over-time.zh.md)
    
-   [AWR 比较时段报告详细信息](comparing-database-performance-over-time.zh.md)
    
-   [AWR 比较时段报告中的补充信息](comparing-database-performance-over-time.zh.md)
    

## AWR 比较时段报告摘要

报告摘要在 AWR 比较时段报告的开头，概括了报告中使用的快照集和工作负载的相关信息。

报告摘要包含以下部分：

-   [快照集](comparing-database-performance-over-time.zh.md)
    
-   [主机配置比较](comparing-database-performance-over-time.zh.md)
    
-   [系统配置比较](comparing-database-performance-over-time.zh.md)
    
-   [负载概要（Load Profile）](comparing-database-performance-over-time.zh.md)
    
-   [前 5 个计时事件](comparing-database-performance-over-time.zh.md)
    

### 快照集

快照集部分显示用于此报告的快照集的相关信息，例如实例、主机和快照信息。

### 主机配置比较

主机配置比较部分比较两个快照集中使用的主机配置。例如，报告会比较物理内存和 CPU 数量。配置中的任何差异都会以 %Diff 列中的差异百分比进行量化。
