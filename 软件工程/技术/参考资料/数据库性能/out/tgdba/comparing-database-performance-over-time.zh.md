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

### 系统配置比较

系统配置比较部分比较两个快照集中使用的数据库配置。例如，报告会比较系统全局区（SGA）和日志缓冲区的大小。配置中的任何差异都以 %Diff 列中的差异百分比形式量化。

### 负载概况

负载概况部分比较两个快照集中使用的工作负载。工作负载中的任何差异都以 %Diff 列中的差异百分比形式量化。

### 前 5 个计时事件

前 5 个计时事件部分显示两个快照集中消耗总数据库时间（DB time）百分比最高的五个计时事件或操作。

## AWR 比较时间段报告的详细信息

详细信息部分位于 AWR 比较时间段报告的报告摘要之后，提供有关报告中使用的快照集和工作负载的大量信息。

报告详细信息包含以下部分：

-   [时间模型统计信息](comparing-database-performance-over-time.zh.md)
    
-   [操作系统统计信息](comparing-database-performance-over-time.zh.md)
    
-   [等待事件](comparing-database-performance-over-time.zh.md)
    
-   [服务统计信息](comparing-database-performance-over-time.zh.md)
    
-   [SQL 统计信息](comparing-database-performance-over-time.zh.md)
    
-   [实例活动统计信息](comparing-database-performance-over-time.zh.md)
    
-   [I/O 统计信息](comparing-database-performance-over-time.zh.md)
    
-   [顾问统计信息](comparing-database-performance-over-time.zh.md)
    
-   [等待统计信息](comparing-database-performance-over-time.zh.md)
    
-   [撤销段摘要](comparing-database-performance-over-time.zh.md)
    
-   [闩锁统计信息](comparing-database-performance-over-time.zh.md)
    
-   [段统计信息](comparing-database-performance-over-time.zh.md)
    
-   [In-Memory 段统计信息](comparing-database-performance-over-time.zh.md)
    
-   [字典缓存统计信息](comparing-database-performance-over-time.zh.md)
    
-   [库缓存统计信息](comparing-database-performance-over-time.zh.md)
    
-   [内存统计信息](comparing-database-performance-over-time.zh.md)
    
-   [流统计信息](comparing-database-performance-over-time.zh.md)
    

### 时间模型统计信息

时间模型统计信息部分比较两个快照集中的时间模型统计信息。时间模型统计信息按两个快照集之间在特定类型的操作上花费的总数据库时间（DB time）的差异进行排序，并按降序列出。位于此部分顶部的时间模型统计信息在两个快照集之间的差异最大，相关操作可能是性能随时间推移而下降的可能原因。

> 另请参阅：
> 
> "[时间模型统计信息](measuring-database-performance.zh.md)"，了解有关时间模型统计信息的信息

### 操作系统统计信息

操作系统统计信息部分比较两个快照集中的操作系统统计信息。此部分提供所比较的两个时间段中每个时间段的操作系统总体状态。

### 等待事件

等待事件部分比较两个快照集中的等待事件。

第一个子部分列出等待事件的类别，包括用户 I/O 和系统 I/O。这些类别按 % of DB time 列的绝对值的降序列出。

第二个子部分列出等待事件。等待事件按两个快照集之间在该等待事件上花费的总数据库时间（DB time）的差异进行排序，并按降序列出。位于此部分顶部的等待事件在两个快照集之间的差异最大，可能是性能随时间推移而下降的可能原因。

> 另请参阅：
> 
> "[等待事件统计信息](measuring-database-performance.zh.md)"，了解有关等待事件和等待类的信息

### 服务统计信息

服务统计信息部分比较两个快照集中的服务。服务按两个快照集之间在特定服务上花费的总数据库时间（DB time）的差异进行排序，并按降序列出。

### SQL 统计信息

SQL 统计信息部分比较两个快照集中排名靠前的 SQL 语句。SQL 语句根据不同的比较方法进行排序，但在所有情况下，都会显示两个快照集之间差异最大的前十名 SQL 语句。

此部分中显示的 SQL 语句可能是性能随时间推移而下降的可能原因，并根据以下类别进行排序：

-   [按执行时间进行的前 10 个 SQL 比较](comparing-database-performance-over-time.zh.md)
    
-   [按 CPU 时间进行的前 10 个 SQL 比较](comparing-database-performance-over-time.zh.md)
    
-   [按缓冲区获取次数进行的前 10 个 SQL 比较](comparing-database-performance-over-time.zh.md)
    
-   [按物理读取进行的前 10 个 SQL 比较](comparing-database-performance-over-time.zh.md)
    
-   [按执行次数进行的前 10 个 SQL 比较](comparing-database-performance-over-time.zh.md)
    
-   [按解析调用次数进行的前 10 个 SQL 比较](comparing-database-performance-over-time.zh.md)
    
-   [SQL 文本完整列表](comparing-database-performance-over-time.zh.md)
    

#### 按执行时间进行的前 10 个 SQL 比较

此子部分中的 SQL 语句按两个快照集之间处理 SQL 语句所花费的总数据库时间（DB time）的差异进行排序，并按降序列出。

此子部分中显示的 SQL 语句中，在某一个时间段内消耗了高百分比数据库时间（DB time）而在另一个时间段内没有消耗的，很可能是导致性能下降的高负载 SQL 语句，应予以调查。请查看报告的[SQL 文本完整列表](comparing-database-performance-over-time.zh.md)子部分中的 SQL 语句，并在必要时对其进行调优。

> 另请参阅：
> 
> 有关调优 SQL 语句的信息，请参阅 [Oracle Database SQL 调优指南](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TGSQL-GUID-B653E5F3-F078-4BBC-9516-B892960046A2)

#### 按 CPU 时间进行的前 10 个 SQL 比较

此子部分中的 SQL 语句按两个快照集之间处理 SQL 语句所花费的 CPU 时间的差异进行排序，并按降序列出。

#### 按缓冲区获取次数进行的前 10 个 SQL 比较

此子部分中的 SQL 语句按两个快照集之间处理 SQL 语句时进行的缓冲区缓存（buffer cache）读取总数或缓冲区获取次数（buffer gets）的差异进行排序，并按降序列出。

#### 按物理读取进行的前 10 个 SQL 比较

此子部分中的 SQL 语句按两个快照集之间处理 SQL 语句时进行的物理读取次数的差异进行排序，并按降序列出。

#### 按执行次数进行的前 10 个 SQL 比较

此子部分中的 SQL 语句按两个快照集之间处理 SQL 语句时每秒执行次数（基于 DB time）的差异进行排序，并按降序列出。

#### 按解析调用次数进行的前 10 个 SQL 比较

此子部分中的 SQL 语句按两个快照集之间处理 SQL 语句时进行的解析（parse）总数的差异进行排序，并按降序列出。解析是处理 SQL 语句的一个阶段。

当应用程序发出 SQL 语句时，应用程序会向 Oracle Database 发出解析调用（parse call）。进行解析调用会极大地影响数据库的性能，应尽可能将其减至最少。

> 另请参阅：
> 
> 有关解析的信息，请参阅 [Oracle Database 概念](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT116)

#### SQL 文本完整列表

此子部分显示 SQL 统计信息部分中列出的所有 SQL 语句的 SQL 文本。

### 实例活动统计信息

实例活动统计信息部分比较两个快照集之间的实例活动统计值。对于每个统计信息，都会显示该统计信息的值，以及按数据库时间（DB time）、经过时间（elapsed time）和每事务衡量的差异。

实例活动统计信息分为以下子部分：

-   [关键实例活动统计信息](comparing-database-performance-over-time.zh.md)
    
-   [其他实例活动统计信息](comparing-database-performance-over-time.zh.md)
    

#### 关键实例活动统计信息

此子部分显示两个快照集之间的关键实例活动统计值差异。

#### 其他实例活动统计信息

此子部分显示两个快照集之间所有其他统计信息的实例活动差异。

### I/O 统计信息

I/O 统计信息部分比较两个快照集之间对表空间和数据库文件执行的 I/O 操作。两个快照之间的 I/O 操作急剧增加可能是性能随时间推移而下降的原因。

对于每个表空间或数据库文件，读取、写入和缓冲区缓存等待（或缓冲区获取次数）次数的差异都以百分比形式量化。数据库文件根据不同的比较方法进行排序，但在所有情况下，都会显示两个快照集之间差异最大的前 10 个数据库文件。

I/O 统计信息分为以下类别：

-   [表空间 I/O 统计信息](comparing-database-performance-over-time.zh.md)
    
-   [按 I/O 进行的前 10 个文件比较](comparing-database-performance-over-time.zh.md)
    
-   [按读取时间进行的前 10 个文件比较](comparing-database-performance-over-time.zh.md)
    
-   [按缓冲区等待进行的前 10 个文件比较](comparing-database-performance-over-time.zh.md)
    

#### 表空间 I/O 统计信息

此子部分中显示的表空间按两个快照集之间对该表空间执行的规范化 I/O 次数的差异进行排序，并按降序列出。规范化 I/O 是每秒平均读取和写入次数之和。

#### 按 I/O 进行的前 10 个文件比较

此子部分中显示的数据库文件按两个快照集之间对该数据库文件执行的规范化 I/O 次数的差异进行排序，并按降序列出。规范化 I/O 是每秒平均读取和写入次数之和。

#### 按读取时间进行的前 10 个文件比较

此子部分中显示的数据库文件按两个快照集之间从该数据库文件读取数据所花费的 DB time 百分比的差异进行排序，并按降序列出。

#### 按缓冲区等待进行的前 10 个文件比较

此子部分中显示的数据库文件按两个快照集之间在该数据库文件上执行的缓冲区等待（在缓冲区缓存中查找空闲缓冲区期间引起的等待）次数的差异进行排序，并按降序列出。

### 顾问统计信息

顾问统计信息部分比较两个快照集之间的程序全局区（PGA）内存统计信息，并分为以下类别：

-   [PGA 聚合摘要](comparing-database-performance-over-time.zh.md)
    
-   [PGA 聚合目标统计信息](comparing-database-performance-over-time.zh.md)
    

#### PGA 聚合摘要

此子部分比较两个快照集之间的 PGA 缓存命中率。

#### PGA 聚合目标统计信息

此子部分比较两个快照集之间与自动 PGA 内存管理相关的关键统计信息。

### 等待统计信息

等待统计信息部分比较两个快照集之间的缓冲区等待和队列（enqueue）统计信息。

等待统计信息分为以下类别：

-   [缓冲区等待统计信息](comparing-database-performance-over-time.zh.md)
    
-   [队列活动](comparing-database-performance-over-time.zh.md)
    

#### 缓冲区等待统计信息

此子部分比较两个快照集之间的缓冲区等待。缓冲区等待发生在缓冲区缓存中查找空闲缓冲区期间。

#### 队列活动

此子部分比较两个快照集之间的队列活动。队列是共享内存结构（或锁），用于串行化对数据库资源的访问，并且可以与会话或事务相关联。

> 另请参阅：
> 
> 有关队列的信息，请参阅 [Oracle Database 参考](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-94B7C247-F152-43EB-9482-35B35EDBA934)

### 撤销段摘要

撤销段摘要部分比较两个时间段中撤销段的使用情况。图表比较两个时间段中的撤销块数量、使用这些块的事务数量以及查询的最大长度。STO/OOS 列指示快照过旧（snapshot too old）和空间不足（out of space）计数。

### 闩锁统计信息

闩锁统计信息部分按降序比较两个快照集之间的闩锁（latch）总睡眠次数。

闩锁是用于保护 SGA 中共享数据结构的简单、低层级的串行化机制。例如，闩锁保护当前正在访问数据库的用户列表，以及描述缓冲区缓存中块的数据结构。服务器进程或后台进程在操作或查找这些结构之一时，会在极短的时间内获取闩锁。闩锁的实现取决于操作系统，特别是在进程是否会等待闩锁以及等待多长时间方面。

### 段统计信息

段统计信息部分比较两个快照集之间的段，即数据库对象（如表和索引）。段根据不同的比较方法进行排序，但在所有情况下，都会显示两个快照集之间差异最大的前五个段。

此部分中显示的段可能是性能随时间推移而下降的原因，并根据以下类别进行排序：

-   [按逻辑读取进行的前 5 个段比较](comparing-database-performance-over-time.zh.md)
    
-   [按物理读取进行的前 5 个段比较](comparing-database-performance-over-time.zh.md)
    
-   [按行锁等待进行的前 5 个段比较](comparing-database-performance-over-time.zh.md)
    
-   [按 ITL 等待进行的前 5 个段比较](comparing-database-performance-over-time.zh.md)
    
-   [按缓冲区忙等待进行的前 5 个段比较](comparing-database-performance-over-time.zh.md)
    

#### 按逻辑读取进行的前 5 个段比较

此子部分中显示的段按两个快照集之间对该段执行的逻辑读取（从磁盘或内存读取的总次数）次数的差异进行排序，并按降序列出。

如果对某个数据库对象进行了极高百分比的逻辑读取，则应调查相关的 SQL 语句，以确定是否需要使用索引或物化视图对数据库对象的数据访问进行调优。

> 另请参阅：
> 
> 有关优化数据访问路径的信息，请参阅 [Oracle Database SQL 调优指南](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TGSQL591)

#### 按物理读取进行的前 5 个段比较

此子部分中显示的段按两个快照集之间对该段执行的物理读取（如磁盘读取）次数的差异进行排序，并按降序列出。

#### 按行锁等待进行的前 5 个段比较

此子部分中显示的段按两个快照集之间对该段的行锁等待次数的差异进行排序，并按降序列出。

行级锁主要用于防止两个事务修改同一行。当事务需要修改某一行时，会获取行锁。

> 另请参阅：
> 
> 有关行锁的信息，请参阅 [Oracle Database 概念](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT020)

#### 按 ITL 等待进行的前 5 个段比较

此子部分中显示的段按两个快照集之间对该段的感兴趣事务列表（ITL）等待次数的差异进行排序，并按降序列出。

#### 按缓冲区忙等待进行的前 5 个段比较

此子部分中显示的段按两个快照集之间对该段的缓冲区忙等待次数的差异进行排序，并按降序列出。

### In-Memory 段统计信息

In-Memory 段统计信息部分比较两个快照集之间的 In-Memory 段（in-memory segment）统计信息，并基于扫描次数、数据库块更改、填充 CU 活动和重新填充 CU 活动列出排名靠前的 In-Memory 段。这些统计信息有助于深入了解用户工作负载如何利用 In-Memory 段。仅当 Oracle Database 存在 In-Memory 活动时，AWR 比较时间段报告中才会显示 In-Memory 段统计信息部分。

### 字典缓存统计信息

字典缓存统计信息部分按降序比较两个快照集之间对字典缓存执行的获取请求次数。差异按总 DB time 和经过时间的每秒获取请求次数来衡量。

字典缓存是 SGA 的一部分，用于存储有关数据库、其结构及其用户的信息。字典缓存还存储有关模式对象的描述性信息（或元数据），Oracle Database 在解析 SQL 语句期间会访问这些信息。

> 另请参阅：
> 
> "[数据字典缓存概念](tuning-shared-pool-and-large-pool.zh.md)"，了解有关字典缓存的信息

### 库缓存统计信息

库缓存统计信息部分按降序比较两个快照集之间对库缓存执行的获取请求次数。差异按总 DB time 和经过时间的每秒获取请求次数来衡量。

库缓存是 SGA 的一部分，用于存储表信息、对象定义、SQL 语句和 PL/SQL 程序。

> 另请参阅：
> 
> "[库缓存概念](tuning-shared-pool-and-large-pool.zh.md)"，了解有关库缓存的信息

### 内存统计信息

内存统计信息部分比较两个快照集之间的进程和 SGA 内存统计信息，并分为以下类别：

-   [进程内存摘要](comparing-database-performance-over-time.zh.md)
    
-   [SGA 内存摘要](comparing-database-performance-over-time.zh.md)
    
-   [SGA 细分差异](comparing-database-performance-over-time.zh.md)
    

#### 进程内存摘要

此子部分汇总两个时间段中进程的内存使用情况。进程类别包括 SQL、PL/SQL 和其他。

#### SGA 内存摘要

此子部分汇总两个快照集的 SGA 内存配置。

#### SGA 细分差异

此子部分比较两个快照集之间 SGA 各子组件的内存使用情况。差异基于两个快照集之间内存使用情况开始值和结束值的更改百分比来衡量。

### 高级队列统计信息

高级队列（Advanced Queuing）统计信息部分比较 CPU 时间、I/O 时间和其他统计信息。

## AWR 比较时间段报告中的补充信息

补充信息位于 AWR 比较时间段报告的末尾，提供有关报告中使用的快照集和工作负载的有用但非必需的信息。

补充信息包含以下部分：

-   [init.ora 参数](comparing-database-performance-over-time.zh.md)
    
-   [SQL 文本完整列表](comparing-database-performance-over-time.zh.md)
    

### init.ora 参数

init.ora 参数部分列出第一个快照集的所有初始化参数值。两个快照集之间初始化参数值的任何更改都会针对第二个快照集列出，并显示更改后的值。

### SQL 文本完整列表

SQL 文本完整列表部分按 SQL ID 列出工作负载中包含的每条语句，并显示 SQL 语句的文本。
