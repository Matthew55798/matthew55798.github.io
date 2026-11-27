# 26 使用 SQL Access Advisor 优化访问路径

**SQL 访问顾问（SQL Access Advisor）**是一种诊断软件，通过推荐要创建、删除或保留的索引、物化视图、物化视图日志或分区，来识别并帮助解决 SQL 性能问题。

## 关于 SQL Access Advisor

SQL Access Advisor 接收来自多种来源（包括 SQL 调优集）的输入，然后给出建议。

> 注意：
> 
> 在使用 SQL Access Advisor 处理可插拔数据库（pluggable database）时，数据可见性和权限要求可能会有所不同。

> 另请参阅：
> 
> [Oracle Database Administrator’s Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN13885)（Oracle Database 管理员指南），其中包含一个汇总可管理性功能在容器数据库（CDB）中工作方式的表。

### SQL Access Advisor 的用途

SQL Access Advisor 会针对指定的工作负载（workload）推荐合适的物化视图、物化视图日志、分区和索引集合。

在调优数据库以实现复杂、数据密集型查询的最佳性能时，物化视图、分区和索引至关重要。SQL Access Advisor 将实际工作负载作为输入，或从某个模式（schema）派生假设工作负载（hypothetical workload）。随后，该顾问会为更快的执行路径推荐访问结构。该顾问具有以下优点：

-   无需您具备专家知识
    
-   基于优化器（optimizer）中的规则进行决策
    
-   在单个顾问中涵盖 SQL 访问的所有方面
    
-   在 Cloud Control 中提供简单、用户友好的 GUI 向导
    
-   生成用于实施建议的脚本
    

> 另请参阅：
> 
> -   [Oracle Database 2 Day + Performance Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TDPPT170)（Oracle Database 2 天 + 性能调优指南），了解如何将 SQL Access Advisor 与 Cloud Control 配合使用
>     
> -   [Oracle Database Administrator’s Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-E4149397-FF37-4367-A12F-675433715904)（Oracle Database 管理员指南），了解有关自动索引（automated indexing）的更多信息
>     
> -   [Oracle Database Licensing Information User Manual](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DBLIC-GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87)（Oracle Database 许可信息用户手册），了解不同版本和服务是否支持自动索引的详细信息

### SQL Access Advisor 体系结构

自动调优优化器（Automatic Tuning Optimizer）是 SQL Access Advisor 使用的核心工具。

该顾问可以接收来自[图 26-1](sql-access-advisor.zh.md)所示来源的 SQL 语句作为输入，使用优化器分析这些语句，然后提出建议。

[图 26-1](sql-access-advisor.zh.md)显示了 SQL Access Advisor 的基本体系结构。

图 26-1 SQL Access Advisor 体系结构

![alt=图 26-1 的说明如下](../.img/tgsql_tgsql_vm_067.png)  
[“图 26-1 SQL Access Advisor 体系结构”的说明](img_text/tgsql_vm_067.zh.md)

> 另请参阅：
> 
> “[关于自动调优优化器](query-optimizer-concepts.zh.md)”

#### SQL Access Advisor 的输入

SQL Access Advisor 需要一个工作负载，该工作负载由一个或多个 SQL 语句以及完整描述每条语句的统计信息和属性组成。

完整工作负载包含来自目标业务应用程序的所有 SQL 语句。部分工作负载包含 SQL 语句的子集。

如[图 26-1](sql-access-advisor.zh.md)所示，SQL Access Advisor 的输入可以来自以下来源：

-   共享 SQL 区（shared SQL area）
    
    数据库使用[共享 SQL 区](glossary.zh.md)分析当前位于 `V$SQL` 中的近期 SQL 语句。
    
-   SQL 调优集
    
    [SQL 调优集（STS）](glossary.zh.md)是一种数据库对象，用于存储 SQL 语句及其执行上下文。当一组 SQL 语句作为输入时，数据库必须首先构造并使用 STS。
    
    > 注意：
    > 
    > 为获得最佳结果，请以 SQL 调优集的形式提供工作负载。`DBMS_SQLTUNE` 包提供了辅助函数，可以从常见的工作负载来源（如 SQL 缓存、存储在表中的用户自定义工作负载以及假设工作负载）创建 SQL 调优集。
    
-   假设工作负载
    
    您可以通过分析维度（dimension）和约束（constraint），从某个模式创建假设工作负载。在最初设计应用程序时，此选项非常有用。
    

> 另请参阅：
> 
> -   “[关于 SQL 调优集](managing-sql-tuning-sets.zh.md)”
>     
> -   [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT1228)（Oracle Database 概念），了解共享 SQL 区

#### SQL Access Advisor 的筛选选项

您可以将筛选器应用于工作负载，以限制要分析的内容。

例如，指定顾问仅查看工作负载中基于优化器成本（optimizer cost）计算得出的 30 条资源消耗最大的语句。此限制可以根据不同的工作负载场景生成不同的建议集。

SQL Access Advisor 参数控制建议过程以及工作负载的自定义。这些参数控制过程的各个方面，例如所需的建议类型以及所建议内容的命名约定。

要设置这些参数，请使用 `DBMS_ADVISOR.SET_TASK_PARAMETER` 过程。参数是持久的，即在任务的整个生命周期内始终保持设置状态。使用 `DBMS_ADVISOR.SET_TASK_PARAMETER` 设置参数值后，该值将保持不变，直到您再次调用此过程。

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65151)（Oracle Database PL/SQL 包和类型参考），了解 `DBMS_ADVISOR.SET_TASK_PARAMETER` 过程

#### SQL Access Advisor 的建议

任务建议可以是从简单到复杂的解决方案。

该顾问可以建议您创建如下数据库对象：

-   索引
    
    SQL Access Advisor 的索引建议包括位图（bitmap）、基于函数的（function-based）和 B 树（B-tree）索引。与其他索引技术相比，位图索引可以缩短许多类型的临时（ad hoc）查询的响应时间，并减少存储需求。B 树索引在数据仓库中最常用于为唯一或接近唯一的键建立索引。SQL Access Advisor 的物化视图建议包括快速可刷新（fast refreshable）和完全可刷新（full refreshable）的物化视图，可用于通用重写（general rewrite）或精确文本匹配重写（exact text match rewrite）。
    
-   物化视图
    
    SQL Access Advisor 还使用 `TUNE_MVIEW` 过程建议如何优化物化视图，使其能够快速刷新并利用通用查询重写（general query rewrite）。
    
-   物化视图日志
    
    物化视图日志（materialized view log）是位于物化视图主站点（master site）或主物化视图（master materialized view）站点上的表，用于记录对主表或主物化视图的所有 DML 更改。只有当物化视图的主对象具有物化视图日志时，才能对物化视图进行快速刷新。
    
-   分区
    
    SQL Access Advisor 可以建议对现有未分区基表（base table）进行分区，以提高性能。此外，它还可能建议创建本身已分区的新索引和物化视图。
    
    虽然创建新的分区索引和物化视图与未分区的情况没有什么不同，但请谨慎地分区现有基表。当表上定义了索引、视图、约束或触发器时尤其如此。
    

为了提出建议，SQL Access Advisor 依赖于有关维度级别列、`JOIN KEY` 列和事实表（fact table）键列的基数（cardinality）的表和索引结构统计信息。您可以使用 `DBMS_STATS` 包收集精确或估计的统计信息。

由于收集统计信息非常耗时，且不需要完全的统计准确性，因此通常最好采用估计统计信息。如果没有对指定表收集统计信息，则引用该表的查询会在工作负载中被标记为无效，从而导致这些查询得不到任何建议。还建议对所有现有索引和物化视图进行分析。

> 另请参阅：
> 
> -   “[关于使用 DBMS\_STATS 手动收集统计信息](gathering-optimizer-statistics.zh.md)”
>     
> -   [Oracle Database Data Warehousing Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DWHSG0081)（Oracle Database 数据仓库指南），了解有关物化视图的更多信息
>     
> -   [Oracle Database VLDB and Partitioning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=VLDBG00101)（Oracle Database VLDB 和分区指南），了解有关分区的更多信息

#### SQL Access Advisor 的操作

通常，每条建议都会为一组查询带来益处。

要获得全部益处，必须将一条建议中的所有单独操作一起实施。建议之间可以共享操作。

例如，一条 `CREATE INDEX` 语句可以为多个查询带来益处，但某些查询可能会受益于额外的 `CREATE MATERIALIZED VIEW` 语句。在这种情况下，顾问将生成两条建议：一条针对只需要索引的查询集，另一条针对既需要索引又需要物化视图的查询集。

##### 操作类型

SQL Access Advisor 会提出几种不同类型的建议。

建议包括以下类型的操作：

-   `PARTITION BASE TABLE`
    
    此操作对现有未分区基表进行分区。
    
-   `CREATE|DROP|RETAIN {MATERIALIZED VIEW|MATERIALIZED VIEW LOG|INDEX}`
    
    `CREATE` 操作对应于新的访问结构。`RETAIN` 建议保留现有的访问结构。仅当 `WORKLOAD_SCOPE` 参数设置为 `FULL` 时，SQL Access Advisor 才会建议 `DROP`。
    
-   `GATHER STATS`
    
    此操作生成对 `DBMS_STATS` 过程的调用，以在新建的访问结构上收集统计信息。
    

多条建议可能引用同一个操作。但是，在为建议生成脚本时，每个操作只会出现一次。

> 另请参阅：
> 
> -   “[关于使用 DBMS\_STATS 手动收集统计信息](gathering-optimizer-statistics.zh.md)”
>     
> -   “[查看 SQL Access Advisor 任务结果](sql-access-advisor.zh.md)”，了解如何查看操作和建议

##### 解读分区建议的准则

当 SQL Access Advisor 确定对基表进行分区可以提高性能时，该顾问会将分区操作添加到包含引用该表的查询的每条建议中。通过这种方式，索引和物化视图建议将在正确分区的表上实施。

SQL Access Advisor 可能会建议对现有未分区基表进行分区。当顾问实施脚本包含分区建议时，请注意以下问题：

-   对现有表进行分区是一项复杂而繁重的操作，所花时间可能比实施新索引或物化视图长得多。应为实施此建议预留足够的时间。
    
-   虽然索引和物化视图建议很容易通过删除索引或视图来撤销，但表在分区后很难恢复到其原始状态。因此，请确保在执行包含分区建议的脚本之前备份数据库。
    
-   在对基表重新分区时，SQL Access Advisor 脚本会创建原始表的临时副本，该副本占用的空间与原始表相同。因此，重新分区过程需要足够的可用磁盘空间来容纳要重新分区的最大表的另一份副本。请确保在运行实施脚本之前具备此类空间。
    
    分区实施脚本会尝试迁移从属对象，如索引、物化视图和约束。但某些对象无法自动迁移。例如，针对重新分区后的基表定义的 PL/SQL 存储过程通常会变为无效，必须重新编译。
    
-   如果您决定不实施分区建议，那么同一脚本中对同一表的所有其他建议（如 `CREATE INDEX` 和 `CREATE MATERIALIZED VIEW` 建议）都依赖于分区建议。要获得准确的建议，请勿简单地从脚本中删除分区建议。而应在禁用分区的情况下重新运行顾问，例如，将参数 `ANALYSIS_SCOPE` 设置为不包含关键字 `TABLE` 的值。
    

> 另请参阅：
> 
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF01207)（Oracle Database SQL 语言参考），了解 `CREATE DIRECTORY` 语法
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65121)（Oracle Database PL/SQL 包和类型参考），了解有关 `DBMS_ADVISOR.GET_TASK_SCRIPT` 函数的详细信息

#### SQL Access Advisor 知识库

SQL Access Advisor 所需和生成的信息驻留在顾问知识库（repository）中，该知识库位于数据字典（data dictionary）中。

SQL Access Advisor 知识库具有以下优点：

-   为 SQL Access Advisor 收集完整的工作负载
    
-   支持历史数据
    
-   由数据库管理
    

### SQL Access Advisor 的用户界面

Oracle 建议您通过 SQL Access Advisor 的 GUI 向导使用它，该向导在 Cloud Control 中可用。

您还可以通过 `DBMS_ADVISOR` 包调用 SQL Access Advisor。本章说明如何使用该 API。

> 另请参阅：
> 
> -   [Oracle Database 2 Day + Performance Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TDPPT170)（Oracle Database 2 天 + 性能调优指南）说明了如何使用 SQL Access Advisor 向导。
>     
> -   有关完整的语义和语法，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS350)（Oracle Database PL/SQL 包和类型参考）。

#### 使用 Cloud Control 访问 SQL Access Advisor：“初始选项”页

Cloud Control 中的 SQL Access Advisor：“初始选项”（Initial Options）页是向导的起始页，该向导将引导您完成获取建议的过程。

要访问 SQL Access Advisor：“初始选项”页：

1.  使用适当的凭据登录 Cloud Control。
    
2.  在“目标”（Targets）菜单下，选择“数据库”（Databases）。
    
3.  在数据库目标列表中，选择要管理的 Oracle Database 实例对应的目标。
    
4.  如果系统提示输入数据库凭据，请输入您计划执行的任务所需的最低凭据。
    
5.  从“性能”（Performance）菜单中，选择“SQL”，然后选择“SQL Access Advisor”。
    
    随后会显示 SQL Access Advisor：“初始选项”页，如[图 26-2](sql-access-advisor.zh.md)所示。
    
    图 26-2 SQL Access Advisor：“初始选项”
    
    ![alt=图 26-2 的说明如下](../.img/tgsql_sql_access_advisor_wiz.gif)  
    [“图 26-2 SQL Access Advisor：初始选项”的说明](img_text/sql_access_advisor_wiz.zh.md)
    
    您可以在此页面或通过此页面访问的页面中执行大多数 SQL 计划管理（SQL plan management）任务。
    

> 另请参阅：
> 
> -   请参阅 Cloud Control 的上下文相关联机帮助，了解 SQL Access Advisor：“初始选项”页上的选项
>     
> -   [Oracle Database 2 Day + Performance Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-4DF1C69C-0363-44AE-A760-7C6B66EA2746)（Oracle Database 2 天 + 性能调优指南），了解如何使用 Cloud Control 配置和运行 SQL 调优顾问（SQL Tuning Advisor）

#### SQL 调优集的命令行界面

在命令行中，您可以使用 `DBMS_ADVISOR` 包管理 SQL 调优顾问。

`DBMS_ADVISOR` 包由一组可从任何 PL/SQL 程序调用的分析与顾问函数和过程组成。您必须具有 `ADVISOR` 权限才能使用 `DBMS_ADVISOR`。

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS350)（Oracle Database PL/SQL 包和类型参考），了解 `DBMS_ADVISOR`

## 使用 SQL Access Advisor 执行基本任务

基本任务包括创建 STS、加载 STS、创建 SQL Access Advisor 任务，然后执行该任务。

下图显示了 SQL Access Advisor 的基本工作流。

图 26-3 使用 SQL Access Advisor

![alt=图 26-3 的说明如下](../.img/tgsql_mm-3198_tgsql_pb_001b.png)  
[“图 26-3 使用 SQL Access Advisor”的说明](img_text/mm-3198_tgsql_pb_001b.zh.md)

通常，您通过执行以下步骤来使用 SQL Access Advisor：

1.  创建 SQL 调优集
    
    SQL Access Advisor 的输入工作负载来源是 SQL 调优集（STS）。使用 `DBMS_SQLTUNE.CREATE_SQLSET` 或 `DBMS_SQLSET.CREATE_SQLSET` 创建 SQL 调优集。
    
    “[创建 SQL 调优集作为 SQL Access Advisor 的输入](sql-access-advisor.zh.md)”说明了此任务。
    
2.  加载 SQL 调优集
    
    当存在基于实际使用情况的工作负载时，SQL Access Advisor 的性能最佳。使用 `DBMS_SQLTUNE.LOAD_SQLSET` 或 `DBMS_SQLSET.LOAD_SQLSET` 用您的工作负载填充 SQL 调优集。
    
    “[使用用户自定义工作负载填充 SQL 调优集](sql-access-advisor.zh.md)”说明了此任务。
    
3.  创建并配置任务
    
    在任务中，您可以定义 SQL Access Advisor 必须分析的内容以及分析结果的存储位置。使用 `DBMS_ADVISOR.CREATE_TASK` 过程创建任务。然后，您可以使用 `SET_TASK_PARAMETER` 过程定义任务的参数，并使用 `DBMS_ADVISOR.ADD_STS_REF` 过程将任务链接到 STS。
    
    “[创建并配置 SQL Access Advisor 任务](sql-access-advisor.zh.md)”说明了此任务。
    
4.  执行任务
    
    运行 `DBMS_ADVISOR.EXECUTE_TASK` 过程以生成建议。每条建议指定一个或多个操作。例如，建议可以是创建多个物化视图日志、创建一个物化视图，然后对其进行分析以收集统计信息。
    
    “[执行 SQL Access Advisor 任务](sql-access-advisor.zh.md)”说明了此任务。
    
5.  查看建议
    
    您可以通过查询数据字典视图来查看建议。
    
    “[查看 SQL Access Advisor 任务结果](sql-access-advisor.zh.md)”说明了此任务。
    
6.  （可选）生成并执行用于实施建议的 SQL 脚本。
    
    “[生成并执行任务脚本](sql-access-advisor.zh.md)”说明了此任务。
    

### 创建 SQL 调优集作为 SQL Access Advisor 的输入

SQL Access Advisor 的输入工作负载来源是 STS。

由于 STS 作为独立的实体存储，多个顾问任务可以共享它。使用 `DBMS_SQLTUNE.CREATE_SQLSET` 或 `DBMS_SQLSET.CREATE_SQLSET` 过程创建 STS。

在顾问任务引用 STS 之后，除非所有顾问任务都已移除对它的依赖，否则您不能删除或修改该 STS。当父顾问任务被删除时，或当您手动从顾问任务中移除工作负载引用时，该工作负载引用即被移除。

前提条件

创建 STS 的用户必须已被授予 `ADMINISTER SQL TUNING SET` 权限。要针对其他用户拥有的 SQL 调优集运行 SQL Access Advisor，用户必须具有 `ADMINISTER ANY SQL TUNING SET` 权限。

假设条件

本教程假设以下情况：

-   您要创建一个名为 `MY_STS_WORKLOAD` 的 STS。
    
-   您要将此 STS 用作派生自 `sh` 模式的工作负载的输入。
    
-   您使用 `DBMS_SQLTUNE` 而不是 `DBMS_SQLSET`。
    

要创建 STS：

1.  在 SQL\*Plus 中，以用户 `sh` 身份登录数据库。
    
2.  设置 SQL\*Plus 变量。
    
    例如，输入以下命令：
    
    ```
    SET SERVEROUTPUT ON;
    VARIABLE task_id NUMBER;
    VARIABLE task_name VARCHAR2(255);
    VARIABLE workload_name VARCHAR2(255);
    ```
    
3.  创建 SQL 调优集。
    
    例如，为 `workload_name` 变量赋值并创建 STS，如下所示：
    
    ```
    EXECUTE :workload_name := 'MY_STS_WORKLOAD';
    EXECUTE DBMS_SQLTUNE.CREATE_SQLSET(:workload_name, 'test purpose');
    ```
    

> 另请参阅：
> 
> -   “[关于 SQL 调优集](managing-sql-tuning-sets.zh.md)”
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68408)（Oracle Database PL/SQL 包和类型参考），了解 `CREATE_SQLSET`

### 使用用户自定义工作负载填充 SQL 调优集

工作负载由一个或多个 SQL 语句以及完整描述每条语句的统计信息和属性组成。

完整工作负载包含来自目标业务应用程序的所有 SQL 语句。部分工作负载包含 SQL 语句的子集。区别在于，对于完整工作负载，SQL Access Advisor 可能会建议删除未使用的物化视图和索引。

没有工作负载，您就无法使用 SQL Access Advisor。SQL Access Advisor 根据特定统计信息、业务重要性或两者的组合对条目进行排名，从而使顾问能够首先处理最重要的 SQL 语句。

当工作负载基于实际使用情况时，SQL Access Advisor 的性能最佳。您可以将多个工作负载以 SQL 调优集的形式存储，从而可以在较长时间以及数据库实例启动和关闭的整个生命周期内，查看真实数据仓库或 OLTP 环境的不同用途。

下表描述了可用于使用用户自定义工作负载填充 STS 的过程。

表 26-1 用于加载 STS 的过程

| 过程 | 说明 | 了解更多信息 |
| --- | --- | --- |
| `DBMS_SQLTUNE.LOAD_SQLSET` 或 `DBMS_SQLSET.LOAD_SQLSET` | 使用一组选定的 SQL 填充 SQL 调优集。您可以多次调用该过程，以添加新的 SQL 语句或替换现有语句的属性。 | [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68430)（Oracle Database PL/SQL 包和类型参考） |
| `DBMS_ADVISOR.COPY_SQLWKLD_TO_STS` | 将 SQL 工作负载数据复制到用户指定的 SQL 调优集。用户必须具有所需的 SQL 调优集权限以及所需的 `ADVISOR` 权限。 | [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65095)（Oracle Database PL/SQL 包和类型参考） |

假设条件

本教程假设您要执行以下操作：

-   创建一个名为 `sh.user_workload` 的表，用于存储有关 SQL 语句的信息
    
-   使用有关 `sh` 模式中三个表查询的信息加载 `sh.user_workload` 表
    
-   使用 `sh.user_workload` 中包含的工作负载填充在“[创建 SQL 调优集作为 SQL Access Advisor 的输入](sql-access-advisor.zh.md)”中创建的 STS
    
-   使用 `DBMS_SQLTUNE.LOAD_SQLSET` 而不是 `DBMS_SQLSET.LOAD_SQLSET`
    

要使用用户自定义工作负载填充 STS：

1.  在 SQL\*Plus 中，以用户 `sh` 身份登录数据库。
    
2.  创建 `user_workload` 表。
    
    例如，输入以下命令：
    
    ```
    DROP TABLE user_workload;
    CREATE TABLE user_workload
    (
      username             varchar2(128),  /* User who executes statement */
      module               varchar2(64),       /* Application module name */
      action               varchar2(64),       /* Application action name */
      elapsed_time         number,              /* Elapsed time for query */
      cpu_time             number,                  /* CPU time for query */
      buffer_gets          number,       /* Buffer gets consumed by query */
      disk_reads           number,        /* Disk reads consumed by query */
      rows_processed       number,        /* # of rows processed by query */
      executions           number,           /* # of times query executed */
      optimizer_cost       number,            /* Optimizer cost for query */
      priority             number,            /* User-priority (1,2 or 3) */
      last_execution_date  date,              /* Last time query executed */
      stat_period          number,         /* Window exec time in seconds */
      sql_text             clob                          /* Full SQL Text */
    );
    ```
    
3.  使用有关查询的信息加载 `user_workload` 表。
    
    例如，执行以下语句：
    
    ```
    -- aggregation with selection
    INSERT INTO user_workload (username, module, action, priority, sql_text)
    VALUES ('SH', 'Example1', 'Action', 2,
    'SELECT   t.week_ending_day, p.prod_subcategory, 
              SUM(s.amount_sold) AS dollars, s.channel_id, s.promo_id
     FROM     sales s, times t, products p 
     WHERE    s.time_id = t.time_id
     AND      s.prod_id = p.prod_id 
     AND      s.prod_id > 10 
     AND      s.prod_id < 50
     GROUP BY t.week_ending_day, p.prod_subcategory, s.channel_id, s.promo_id')
    /
     
    -- aggregation with selection
    INSERT INTO user_workload (username, module, action, priority, sql_text)
    VALUES ('SH', 'Example1', 'Action', 2,
     'SELECT   t.calendar_month_desc, SUM(s.amount_sold) AS dollars
      FROM     sales s , times t
      WHERE    s.time_id = t.time_id
      AND      s.time_id BETWEEN TO_DATE(''01-JAN-2000'', ''DD-MON-YYYY'')
      AND      TO_DATE(''01-JUL-2000'', ''DD-MON-YYYY'')
      GROUP BY t.calendar_month_desc')
    /
     
    -- order by
    INSERT INTO user_workload (username, module, action, priority, sql_text)
    VALUES ('SH', 'Example1', 'Action', 2,
     'SELECT   c.country_id, c.cust_city, c.cust_last_name
      FROM     customers c
      WHERE    c.country_id IN (52790, 52789)
      ORDER BY c.country_id, c.cust_city, c.cust_last_name')
    /
    COMMIT;
    ```
    
4.  执行一个 PL/SQL 程序，该程序用 `user_workload` 表中的行填充一个游标，然后将此游标的内容加载到名为 `MY_STS_WORKLOAD` 的 STS 中。
    
    例如，执行以下 PL/SQL 程序：
    
    ```
    DECLARE
      sqlset_cur DBMS_SQLTUNE.SQLSET_CURSOR;
    BEGIN
      OPEN sqlset_cur FOR
        SELECT SQLSET_ROW(null,null, SQL_TEXT, null, null, 'SH', module,
                         'Action', 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, null, 2, 3,
                         sysdate, 0, 0, null, 0, null, null)
        FROM USER_WORKLOAD;
      DBMS_SQLTUNE.LOAD_SQLSET('MY_STS_WORKLOAD', sqlset_cur);
    END;
    /
    ```

### 创建和配置 SQL 访问顾问（SQL Access Advisor）任务

使用 `DBMS_ADVISOR.CREATE_TASK` 过程创建 SQL 访问顾问（SQL Access Advisor）任务。

在 SQL 访问顾问（SQL Access Advisor）任务中，您可以定义顾问必须分析的内容以及结果的位置。您可以创建多个任务，每个任务各有其专门用途。所有这些任务都基于相同的顾问（Advisor）任务模型，并共享同一个存储库（repository）。

配置任务涉及以下步骤：

-   定义任务参数
    
    在生成建议时，您可以对工作负载（workload）应用过滤器，以限制所分析的内容。这种限制提供了根据不同的工作负载场景生成不同建议集的能力。
    
    SQL 访问顾问（SQL Access Advisor）参数控制建议过程和工作负载的定制。这些参数控制过程的各个方面，例如所需建议的类型以及所建议对象的命名约定。
    
    如果未定义参数，则数据库使用默认值。您可以使用 `DBMS_ADVISOR.SET_TASK_PARAMETER` 过程设置任务参数。参数是持久的，即在任务的整个生命周期内保持已设置状态。使用 `SET_TASK_PARAMETER` 设置参数值后，该值在您再次调用此过程之前不会改变。
    
-   将任务链接到工作负载
    
    由于工作负载是独立的，您必须使用 `DBMS_ADVISOR.ADD_STS_REF` 过程将其链接到任务。建立此链接后，在所有顾问（advisor）任务移除对工作负载的依赖之前，您不能删除或修改该工作负载。当用户删除父顾问（advisor）任务，或使用 `DBMS_ADVISOR.DELETE_STS_REF` 过程手动从任务中移除工作负载引用时，工作负载引用即被移除。
    

先决条件

创建任务的用户必须已被授予 `ADVISOR` 权限。

假设

本教程假定以下条件：

-   您要创建一个名为 `MYTASK` 的任务。
    
-   您要使用此任务分析您在"[使用用户定义的工作负载填充 SQL 优化集（SQL Tuning Set）](sql-access-advisor.zh.md)"中定义的工作负载。
    
-   如果任务执行时间超过 30 分钟，您希望终止该任务。
    
-   您希望 SQL 访问顾问（SQL Access Advisor）仅考虑索引（index）。
    

创建和配置 SQL 访问顾问（SQL Access Advisor）任务：

1.  以用户 `sh` 身份将 SQL\*Plus 连接到数据库，然后创建任务。
    
    例如，输入以下命令：
    
    ```
    EXEC :task_name := 'MYTASK';
    EXEC DBMS_ADVISOR.CREATE_TASK('SQL Access Advisor', :task_id, :task_name);
    ```
    
2.  设置任务参数。
    
    例如，执行以下语句：
    
    ```
    EXEC DBMS_ADVISOR.SET_TASK_PARAMETER(:task_name, 'TIME_LIMIT', 30);
    EXEC DBMS_ADVISOR.SET_TASK_PARAMETER(:task_name, 'ANALYSIS_SCOPE', 'ALL');
    ```
    
3.  将任务链接到工作负载。
    
    例如，执行以下语句：
    
    ```
    EXECUTE DBMS_ADVISOR.ADD_STS_REF(:task_name, 'SH', :workload_name);
    ```
    

> 另请参阅：
> 
> -   "[SQL 访问顾问（SQL Access Advisor）任务参数分类](sql-access-advisor.zh.md)"
>     
> -   "[删除 SQL 访问顾问（SQL Access Advisor）任务](sql-access-advisor.zh.md)"
>     
> -   有关 [`DBMS_ADVISOR.CREATE_TASK`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65103)、[`DBMS_ADVISOR.SET_TASK_PARAMETER`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65151) 和 [`DBMS_ADVISOR.ADD_STS_REF`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65091) 过程，请参阅 *Oracle Database PL/SQL Packages and Types Reference*（Oracle 数据库 PL/SQL 包和类型参考）

### 执行 SQL 访问顾问（SQL Access Advisor）任务

`DBMS_ADVISOR.EXECUTE_TASK` 过程针对指定任务执行 SQL 访问顾问（SQL Access Advisor）分析或评估。

任务执行是同步操作，因此在操作完成或数据库检测到用户中断之前，数据库不会将控制权返回给用户。任务返回或执行完毕后，您可以检查 `DBA_ADVISOR_LOG` 表以了解执行状态。

运行 `EXECUTE_TASK` 会生成建议。一条建议包含一个或多个操作，例如创建物化视图日志（materialized view log）或物化视图（materialized view）。

先决条件

在处理工作负载时，SQL 访问顾问（SQL Access Advisor）会尝试验证每条语句，以识别表和列引用。数据库通过按语句的原始用户执行每条语句的方式来达成验证。

如果用户对某特定表没有 `SELECT` 权限，则 SQL 访问顾问（SQL Access Advisor）会绕过引用该表的语句。此行为可能导致许多语句被排除在分析之外。如果 SQL 访问顾问（SQL Access Advisor）排除了工作负载中的全部语句，则该工作负载无效。SQL 访问顾问（SQL Access Advisor）返回以下消息：

```
QSM-00774, there are no SQL statements to process for task TASK_NAME
```

为避免遗漏关键的工作负载查询，当前数据库用户必须对物化视图分析所针对的表具有 `SELECT` 权限。对于这些表，不能通过角色（role）获得这些 `SELECT` 权限。

假设

本教程假定您要执行在"[创建和配置 SQL 访问顾问（SQL Access Advisor）任务](sql-access-advisor.zh.md)"中配置的任务。

创建和配置 SQL 访问顾问（SQL Access Advisor）任务：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  执行任务。
    
    例如，执行以下语句：
    
    ```
    EXECUTE DBMS_ADVISOR.EXECUTE_TASK(:task_name);
    ```
    
3.  可选：查询 `USER_ADVISOR_LOG` 以检查任务的状态。
    
    例如，执行以下语句（包含示例输出）：
    
    ```
    COL TASK_ID FORMAT 999
    COL TASK_NAME FORMAT a25
    COL STATUS_MESSAGE FORMAT a25
    
    SELECT TASK_ID, TASK_NAME, STATUS, STATUS_MESSAGE 
    FROM   USER_ADVISOR_LOG;
    
    TASK_ID TASK_NAME                 STATUS      STATUS_MESSAGE
    ------- ------------------------- ----------- -------------------------
        103 MYTASK                    COMPLETED   Access advisor execution
                                                  completed
    ```
    

> 另请参阅：
> 
> 有关 `EXECUTE_TASK` 过程及其参数的更多信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS350)

### 查看 SQL 访问顾问（SQL Access Advisor）任务结果

您可以使用多个数据字典（data dictionary）视图查看 SQL 访问顾问（SQL Access Advisor）生成的每条建议。

这些视图汇总在[表 26-2](sql-access-advisor.zh.md) 中。不过，使用 `DBMS_ADVISOR.GET_TASK_SCRIPT` 过程或 Cloud Control 更为简便，后者以图形方式显示建议，并提供超链接以便快速查看哪些 SQL 语句可从某条建议中获益。

SQL 访问顾问（SQL Access Advisor）生成的每条建议都与其所惠及的 SQL 语句相关联。每条建议对应一个或多个操作。每个操作具有一个或多个属性。

每个操作都具有与访问结构属性相关的属性。每个适用访问结构的名称和表空间（tablespace）位于 `USER_ADVISOR_ATTRIBUTES` 的 `ATTR1` 和 `ATTR2` 列中。每个新访问结构所占用的空间位于 `NUM_ATTR1` 列中。其他属性因操作而异。

表 26-2 显示任务结果的视图

| 数据字典视图（DBA、USER） | 说明                                                                                                                                                                                                                                                                                                                                                                                                    |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DBA_ADVISOR_TASKS`         | 显示有关顾问（advisor）任务的信息。要查看 SQL 访问顾问（SQL Access Advisor）任务，请选择 `ADVISOR_NAME = 'SQL Access Advisor'` 的条件。                                                                                                                                                                                                                                                                |
| `DBA_ADVISOR_RECOMMENDATIONS` | 显示数据库中所有建议的分析结果。一条建议可能关联多个操作。`DBA_ADVISOR_ACTIONS` 视图描述这些操作。一条建议还指向一组理由（rationale），它们为该建议提供合理性证明/依据。`DBA_ADVISOR_RATIONALE` 视图描述这些理由。                                                                                                                         |
| `DBA_ADVISOR_ACTIONS`       | 显示与数据库中所有建议相关联的操作的信息。每个操作由 `COMMAND` 列和 `ATTR1` 至 `ATTR6` 列指定。每个命令定义如何使用属性列。                                                                                                                                                                                                                                                                    |
| `DBA_ADVISOR_RATIONALE`     | 显示数据库中所有建议的理由的信息。                                                                                                                                                                                                                                                                                                                                                                      |
| `DBA_ADVISOR_SQLA_WK_STMTS` | 在 SQL 访问顾问（SQL Access Advisor）分析之后，显示数据库中所有工作负载对象的信息。precost 和 postcost 数字分别表示在未采用和建议采用访问结构情况下的估计优化器（optimizer）代价（显示在 `EXPLAIN PLAN` 中）。                                                                                                                                                       |

假设

本教程假定您要查看在"[执行 SQL 访问顾问（SQL Access Advisor）任务](sql-access-advisor.zh.md)"中执行的任务的结果。

查看 SQL 访问顾问（SQL Access Advisor）任务的结果：

1.  以适当的权限将 SQL\*Plus 连接到数据库，然后查询顾问（advisor）建议。
    
    例如，执行以下语句（包含示例输出）：
    
    ```
    VARIABLE workload_name VARCHAR2(255); 
    VARIABLE task_name VARCHAR2(255);
    EXECUTE :task_name := 'MYTASK';
    EXECUTE :workload_name := 'MY_STS_WORKLOAD'; 
    
    SELECT REC_ID, RANK, BENEFIT
    FROM   USER_ADVISOR_RECOMMENDATIONS 
    WHERE  TASK_NAME = :task_name
    ORDER BY RANK;
    
        REC_ID       RANK    BENEFIT
    ---------- ---------- ----------
             1          1        236
             2          2        356
    ```
    
    上面的输出显示了 SQL 访问顾问（SQL Access Advisor）一次运行所产生的建议（`rec_id`）及其排名（rank）和总收益（benefit）。排名是衡量该建议所帮助查询的重要性的指标。收益是所有使用该建议的查询在执行代价（按优化器（optimizer）代价计）方面的总改进。
    
2.  确定哪个查询从哪条建议中获益。
    
    例如，执行以下对 `USER_ADVISOR_SQLA_WK_STMTS` 的查询（包含示例输出）：
    
    ```
    SELECT SQL_ID, REC_ID, PRECOST, POSTCOST,
           (PRECOST-POSTCOST)*100/PRECOST AS PERCENT_BENEFIT
    FROM   USER_ADVISOR_SQLA_WK_STMTS
    WHERE  TASK_NAME = :task_name
    AND    WORKLOAD_NAME = :workload_name
    ORDER BY percent_benefit DESC;
    
    SQL_ID            REC_ID    PRECOST   POSTCOST PERCENT_BENEFIT
    ------------- ---------- ---------- ---------- ---------------
    fn4bsxdm98w3u          2        578        222      61.5916955
    29bbju72rv3t2          1       5750       5514      4.10434783
    133ym38r6gbar          0        772        772               0
    ```
    
    precost 和 postcost 数字分别表示在未采用和建议采用访问结构变更情况下的估计优化器（optimizer）代价（显示在 `EXPLAIN` `PLAN` 中）。
    
3.  显示这组建议的不同操作的数量。
    
    例如，使用以下查询（包含示例输出）：
    
    ```
    SELECT 'Action Count', COUNT(DISTINCT action_id) cnt
    FROM   USER_ADVISOR_ACTIONS 
    WHERE  TASK_NAME = :task_name;
    
    'ACTIONCOUNT        CNT
    ------------ ----------
    Action Count          4
    ```
    
4.  显示这组建议的操作。
    
    例如，使用以下查询（包含示例输出）：
    
    ```
    SELECT REC_ID, ACTION_ID, SUBSTR(COMMAND,1,30) AS command
    FROM   USER_ADVISOR_ACTIONS 
    WHERE  TASK_NAME = :task_name
    ORDER BY rec_id, action_id;
    
        REC_ID  ACTION_ID COMMAND
    ---------- ---------- ------------------------------
             1          1 PARTITION TABLE
             1          2 RETAIN INDEX
             2          1 PARTITION TABLE
             2          3 RETAIN INDEX
             2          4 RETAIN INDEX
    ```
    
5.  显示建议的属性。
    
    例如，创建以下 PL/SQL 过程 `show_recm`，然后执行它以查看操作的属性：
    
    ```
    CREATE OR REPLACE PROCEDURE show_recm (in_task_name IN VARCHAR2) IS 
    CURSOR curs IS
      SELECT DISTINCT action_id, command, attr1, attr2, attr3, attr4
      FROM user_advisor_actions
      WHERE task_name = in_task_name
      ORDER BY action_id;
      v_action        number;
      v_command     VARCHAR2(32);
      v_attr1       VARCHAR2(4000);
      v_attr2       VARCHAR2(4000);
      v_attr3       VARCHAR2(4000);
      v_attr4       VARCHAR2(4000);
      v_attr5       VARCHAR2(4000);
    BEGIN
      OPEN curs;
      DBMS_OUTPUT.PUT_LINE('=========================================');
      DBMS_OUTPUT.PUT_LINE('Task_name = ' || in_task_name);
      LOOP
         FETCH curs INTO  
           v_action, v_command, v_attr1, v_attr2, v_attr3, v_attr4 ;
       EXIT when curs%NOTFOUND;
       DBMS_OUTPUT.PUT_LINE('Action ID: ' || v_action);
       DBMS_OUTPUT.PUT_LINE('Command : ' || v_command);
       DBMS_OUTPUT.PUT_LINE('Attr1 (name)      : ' || SUBSTR(v_attr1,1,30));
       DBMS_OUTPUT.PUT_LINE('Attr2 (tablespace): ' || SUBSTR(v_attr2,1,30));
       DBMS_OUTPUT.PUT_LINE('Attr3             : ' || SUBSTR(v_attr3,1,30));
       DBMS_OUTPUT.PUT_LINE('Attr4             : ' || v_attr4);
       DBMS_OUTPUT.PUT_LINE('Attr5             : ' || v_attr5);
       DBMS_OUTPUT.PUT_LINE('----------------------------------------');  
       END LOOP;   
       CLOSE curs;      
       DBMS_OUTPUT.PUT_LINE('=========END RECOMMENDATIONS============');
    END show_recm;
    /
    
    SET SERVEROUTPUT ON SIZE 99999
    EXECUTE show_recm(:task_name);
    ```
    
    以下输出显示了建议中操作的属性：
    
    ```
    =========================================
    Task_name = MYTASK
    Action ID: 1
    Command : PARTITION TABLE
    Attr1 (name)      : "SH"."SALES"
    Attr2 (tablespace):
    Attr3             : ("TIME_ID")
    Attr4             : INTERVAL
    Attr5             :
    ----------------------------------------
    Action ID: 2
    Command : RETAIN INDEX
    Attr1 (name)      : "SH"."PRODUCTS_PK"
    Attr2 (tablespace):
    Attr3             : "SH"."PRODUCTS"
    Attr4             : BTREE
    Attr5             :
    ----------------------------------------
    Action ID: 3
    Command : RETAIN INDEX
    Attr1 (name)      : "SH"."TIMES_PK"
    Attr2 (tablespace):
    Attr3             : "SH"."TIMES"
    Attr4             : BTREE
    Attr5             :
    ----------------------------------------
    Action ID: 4
    Command : RETAIN INDEX
    Attr1 (name)      : "SH"."SALES_TIME_BIX"
    Attr2 (tablespace):
    Attr3             : "SH"."SALES"
    Attr4             : BITMAP
    Attr5             :
    ----------------------------------------
    =========END RECOMMENDATIONS============
    ```
    

> 另请参阅：
> 
> -   "[DBA\_ADVISOR\_ACTIONS 视图中的操作属性](sql-access-advisor.zh.md)"
>     
> -   有关 `Attr5` 和 `Attr6` 的详细信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS020)

### 生成和执行任务脚本

您可以使用 `DBMS_ADVISOR.GET_TASK_SCRIPT` 过程为 SQL 访问顾问（SQL Access Advisor）建议创建 SQL 语句脚本。该脚本是一个可执行的 SQL 文件，可以包含 `DROP`、`CREATE` 和 `ALTER` 语句。

对于新对象，物化视图（materialized view）、物化视图日志（materialized view log）和索引（index）的名称使用用户指定的名称模板自动生成。在执行生成的 SQL 脚本之前，请先对其进行审查。

假设

本教程假定您要保存并执行一个脚本，该脚本包含在"[执行 SQL 访问顾问（SQL Access Advisor）任务](sql-access-advisor.zh.md)"中生成的建议。

保存并执行 SQL 脚本：

1.  以管理员身份将 SQL\*Plus 连接到数据库。
    
2.  创建目录对象（directory object）并授予对其读写（READ/WRITE）的权限。
    
    例如，使用以下语句：
    
    ```
    CREATE DIRECTORY ADVISOR_RESULTS AS '/tmp';
    GRANT READ ON DIRECTORY ADVISOR_RESULTS TO PUBLIC;
    GRANT WRITE ON DIRECTORY ADVISOR_RESULTS TO PUBLIC;
    ```
    
3.  以 `sh` 身份连接到数据库，然后将脚本保存到文件。
    
    例如，使用以下语句：
    
    ```
    EXECUTE DBMS_ADVISOR.CREATE_FILE(DBMS_ADVISOR.GET_TASK_SCRIPT('MYTASK'),
    'ADVISOR_RESULTS', 'advscript.sql');
    ```
    
4.  使用文本编辑器查看脚本的内容。
    
    以下是由此过程生成的脚本的一个片段：
    
    ```
    Rem  Username:        SH
    Rem  Task:            MYTASK
    Rem  Execution date:
    Rem
    
    Rem
    Rem  Repartitioning table "SH"."SALES"
    Rem
    
    SET SERVEROUTPUT ON
    SET ECHO ON
    
    Rem
    Rem Creating new partitioned table
    Rem
      CREATE TABLE "SH"."SALES1"
       (    "PROD_ID" NUMBER,
            "CUST_ID" NUMBER,
            "TIME_ID" DATE,
            "CHANNEL_ID" NUMBER,
            "PROMO_ID" NUMBER,
            "QUANTITY_SOLD" NUMBER(10,2),
            "AMOUNT_SOLD" NUMBER(10,2)
       ) PCTFREE 5 PCTUSED 40 INITRANS 1 MAXTRANS 255
     NOCOMPRESS  NOLOGGING
      TABLESPACE "EXAMPLE"
    PARTITION BY RANGE ("TIME_ID") INTERVAL( NUMTOYMINTERVAL( 1, 'MONTH')) 
    ( PARTITION VALUES LESS THAN (TO_DATE(' 1998-02-01 00:00:00', 
    'SYYYY-MM-DD HH24:MI:SS', 'NLS_CALENDAR=GREGORIAN')) );
    .
    .
    .
    ```
    
5.  可选：在 SQL\*Plus 中运行该 SQL 脚本。
    
    例如，输入以下命令：
    
    ```
    @/tmp/advscript.sql
    ```
    

> 另请参阅：
> 
> -   有关 `CREATE DIRECTORY` 语法，请参阅 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF01207)
>     
> -   有关 `GET_TASK_SCRIPT` 函数的更多信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65121)

## 执行 SQL 访问顾问（SQL Access Advisor）快速调优（Quick Tune）

要调优单个 SQL 语句，`DBMS_ADVISOR.QUICK_TUNE` 过程接受一个 `task_name` 和一条 SQL 语句作为输入。

`DBMS_ADVISOR.QUICK_TUNE` 过程会创建任务和工作负载，并执行该任务。`EXECUTE_TASK` 和 `QUICK_TUNE` 产生相同的结果。不过，在调优单个 SQL 语句时，`QUICK_TUNE` 更为简便。

假设

本教程假定以下条件：

-   您要调优单个 SQL 语句。
    
-   您要将任务命名为 `MY_QUICKTUNE_TASK`。
    

创建模板并基于该模板创建任务：

1.  以用户 `sh` 身份将 SQL\*Plus 连接到数据库，然后为 SQL 语句和任务名称初始化 SQL\*Plus 变量。
    
    例如，输入以下命令：
    
    ```
    VARIABLE t_name VARCHAR2(255);
    VARIABLE sq VARCHAR2(4000);
    EXEC :sq := 'SELECT COUNT(*) FROM customers WHERE cust_state_province =''CA''';
    EXECUTE :t_name := 'MY_QUICKTUNE_TASK';
    ```
    
2.  执行快速调优（quick tune）。
    
    例如，以下语句执行 `MY_QUICKTUNE_TASK`：
    
    ```
    EXEC DBMS_ADVISOR.QUICK_TUNE(DBMS_ADVISOR.SQLACCESS_ADVISOR,:t_name,:sq);
    ```
    

> 另请参阅：
> 
> 有关 `QUICK_TUNE` 过程及其参数的更多信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS350)

## 使用 SQL 访问顾问（SQL Access Advisor）：高级任务

本节介绍涉及 SQL 访问顾问（SQL Access Advisor）的高级任务。

### 评估现有访问结构

SQL 访问顾问（SQL Access Advisor）以两种模式运行：问题解决（problem-solving）模式和评估（evaluation）模式。

默认情况下，SQL 访问顾问（SQL Access Advisor）尝试通过寻找索引（index）结构、分区（partition）、物化视图（materialized view）和物化视图日志（materialized view log）的增强方式来解决问题。例如，一次问题解决模式的运行可能建议创建新索引、向物化视图日志（materialized view log）添加新列等。

当您将 `ANALYSIS_SCOPE` 参数设置为 `EVALUATION` 时，SQL 访问顾问（SQL Access Advisor）仅就所提供的工作负载使用了哪些访问结构发表意见。仅评估模式的运行可能只会产生诸如保留索引（index）、保留物化视图（materialized view）之类的建议。评估模式可用于确切查看工作负载使用了哪些索引（index）和物化视图（materialized view）。SQL 访问顾问（SQL Access Advisor）不评估现有基表分区（partitioning）的性能影响。

创建任务并将其设置为评估模式：

1.  以适当的权限将 SQL\*Plus 连接到数据库，然后创建任务。
    
    例如，输入以下语句，其中 `t_name` 是设置为任务名称的 SQL\*Plus 变量：
    
    ```
    EXECUTE DBMS_ADVISOR.EXECUTE_TASK(:t_name);
    ```
    
2.  执行快速调优（quick tune）。
    
    例如，以下语句将之前的任务设置为评估模式：
    
    ```
    EXECUTE DBMS_ADVISOR.SET_TASK_PARAMETER(:t_name,'ANALYSIS_SCOPE','EVALUATION');
    ```
    

> 另请参阅：
> 
> 有关 `SET_TASK_PARAMETER` 过程及其参数的更多信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS350)

### 更新 SQL 访问顾问（SQL Access Advisor）任务属性

您可以使用 `DBMS_ADVISOR.UPDATE_TASK_ATTRIBUTES` 过程设置任务属性。

您可以设置以下属性：

-   更改任务的名称。
    
-   为任务提供描述。
    
-   将任务设置为只读，使其无法被更改。
    
-   将任务设为模板，您可以基于该模板定义其他任务。
    
-   更改任务或任务模板的各种属性。
    

假设

本教程假定以下条件：

-   您要将现有任务 `MYTASK` 的名称更改为 `TUNING1`。
    
-   您要将任务 `TUNING1` 设为只读。
    

更新任务属性：

1.  以用户 `sh` 身份将 SQL\*Plus 连接到数据库，然后更改任务的名称。
    
    例如，使用以下语句：
    
    ```
    EXECUTE DBMS_ADVISOR.UPDATE_TASK_ATTRIBUTES('MYTASK', 'TUNING1');
    ```
    
2.  将任务设置为只读。
    
    例如，使用以下语句：
    
    ```
    EXECUTE DBMS_ADVISOR.UPDATE_TASK_ATTRIBUTES('TUNING1', 
      read_only => 'true');
    ```
    

> 另请参阅：
> 
> -   "[创建和使用 SQL 访问顾问（SQL Access Advisor）任务模板](sql-access-advisor.zh.md)"
>     
> -   有关 `UPDATE_TASK_ATTRIBUTES` 过程及其参数的更多信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS350)

### 创建和使用 SQL 访问顾问任务模板

**任务模板（task template）**是一种已保存的配置，可基于它创建未来的任务和工作负载。

模板使您能够设置任意数量的任务或工作负载，这些任务或工作负载可作为未来任务创建的起点或模板。通过设置模板，您可以在执行调优分析时节省时间。这种方法还使您能够针对业务操作定制调优分析。

从物理上看，任务与模板之间没有区别。但是，模板不能执行。要从模板创建任务，您可以在创建新任务时指定要使用的模板。此时，SQL 访问顾问会将模板中的数据和参数设置复制到新创建的任务中。您还可以通过设置模板属性（在创建任务时或稍后使用 `UPDATE_TASK_ATTRIBUTE` 过程）将现有任务设置为模板。

下表描述了可用于管理任务模板的过程。

表 26-3 用于任务模板的 DBMS_ADVISOR 过程

| 过程                | 说明                                                                                                                                                                                                                                                                                                                                                    |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CREATE_TASK`            | `template` 参数是现有任务或任务模板的可选任务名。要指定内置的 SQL 访问顾问模板，请按[表 26-6](sql-access-advisor.zh.md)中所述使用模板名。`is_template` 是一个可选参数，使您能够将新创建的任务设置为模板。有效值为 `true` 和 `false`。 |
| `SET_TASK_PARAMETER`     | `INDEX_NAME_TEMPLATE` 参数指定新索引名称的构成方式。`MVIEW_NAME_TEMPLATE` 参数指定新物化视图名称的构成方式。`PARTITION_NAME_TEMPLATE` 参数指定新分区名称的构成方式。                                                  |
| `UPDATE_TASK_ATTRIBUTES` | `is_template` 将任务标记为模板。从物理上看，任务与模板之间没有区别；但是，模板不能执行。可能的值有：`true` 和 `false`。如果值为 `NULL` 或包含值 `ADVISOR_UNUSED`，则不更改该设置。                                                                 |

前提条件

本教程假定满足以下条件：

-   您希望创建一个名为 `MY_TEMPLATE` 的模板。
    
-   您希望为基于 `MY_TEMPLATE` 的任务所建议的索引和物化视图设置命名约定。
    
-   您希望基于 `MY_TEMPLATE` 创建任务 `NEWTASK`。
    

要创建模板并基于该模板创建任务：

1.  以用户 `sh` 身份使用 SQL\*Plus 连接到数据库，然后创建一个任务作为模板。
    
    例如，按如下方式创建一个名为 `MY_TEMPLATE` 的模板：
    
    ```
    VARIABLE template_id NUMBER;
    VARIABLE template_name VARCHAR2(255);
    EXECUTE :template_name := 'MY_TEMPLATE';
    BEGIN 
      DBMS_ADVISOR.CREATE_TASK (
        'SQL Access Advisor'
    ,   :template_id
    ,   :template_name
    ,   is_template => 'true'
    );
    END;
    ```
    
2.  设置模板参数。
    
    例如，以下语句为建议的索引和物化视图设置命名约定：
    
    ```
    -- set naming conventions for recommended indexes/mvs
    BEGIN 
      DBMS_ADVISOR.SET_TASK_PARAMETER ( 
        :template_name
    ,   'INDEX_NAME_TEMPLATE'
    ,   'SH_IDX$$_<SEQ>'
    );
    END;
    
    BEGIN 
      DBMS_ADVISOR.SET_TASK_PARAMETER (
        :template_name
    ,   'MVIEW_NAME_TEMPLATE'
    ,   'SH_MV$$_<SEQ>'
    );
    END;
    ```
    
3.  基于预先存在的模板创建任务。
    
    例如，输入以下命令基于 `MY_TEMPLATE` 创建 `NEWTASK`：
    
    ```
    VARIABLE task_id NUMBER;
    VARIABLE task_name VARCHAR2(255);
    EXECUTE :task_name := 'NEWTASK';
    BEGIN 
      DBMS_ADVISOR.CREATE_TASK (
        'SQL Access Advisor'
    ,   :task_id
    ,   :task_name
    ,   template=>'MY_TEMPLATE'
    );
    END;
    ```
    

> 另请参阅：
> 
> 有关 [`CREATE_TASK`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS350) 和 [`SET_TASK_PARAMETER`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS350) 过程，请参阅 Oracle Database PL/SQL 包和类型参考（Oracle Database PL/SQL Packages and Types Reference）

### 终止 SQL 访问顾问任务执行

SQL 访问顾问使您能够中断建议过程或让其完成。

中断会通知 SQL 访问顾问停止处理，并将任务标记为 `INTERRUPTED`。此时，您可以更新建议属性并生成脚本。

中间结果表示截至该时间点的工作负载内容的建议。如果建议必须考虑整个工作负载，则 Oracle 建议您让任务完成。此外，顾问在建议过程早期提出的建议不包含基表分区建议。分区分析需要处理工作负载的很大一部分，然后才能确定分区是否有益。因此，如果 SQL 访问顾问检测到有收益，则只有较晚的中间结果才包含基表分区建议。

#### 中断 SQL 访问顾问任务

`DBMS_ADVISOR.INTERRUPT_TASK` 过程会使 SQL 访问顾问任务执行终止，就像它已正常结束一样。

因此，您可以看到截至中断点已形成的所有建议。已中断的任务无法重新启动。语法如下：

```
DBMS_ADVISOR.INTERRUPT_TASK (task_name IN VARCHAR2);
```

前提条件

本教程假定满足以下条件：

-   长时间运行的任务 `MYTASK` 当前正在执行。
    
-   您希望中断此任务，然后查看建议。
    

要中断当前正在执行的任务：

1.  以 `sh` 身份使用 SQL\*Plus 连接到数据库，然后中断任务。
    
    例如，按如下方式创建一个名为 `MY_TEMPLATE` 的模板：
    
    ```
    EXECUTE DBMS_ADVISOR.INTERRUPT_TASK ('MYTASK');
    ```
    

> 另请参阅：
> 
> 有关 `INTERRUPT_TASK` 过程，请参阅 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65135)

#### 取消 SQL 访问顾问任务

您可以通过调用 `DBMS_ADVISOR.CANCEL_TASK` 过程并传入此建议过程的任务名来停止任务执行。

SQL 访问顾问可能需要几秒钟才能响应此请求。由于所有顾问任务过程都是同步的，要取消操作，您必须使用单独的数据库会话。如果使用 `CANCEL_TASK`，则 SQL 访问顾问不会提出任何建议。

取消命令实际上会将任务恢复到被取消操作开始之前的状态。因此，已取消的任务或数据对象无法重新启动。但是，您可以使用 `DBMS_ADVISOR.RESET_TASK` 重置任务，然后再次执行。`CANCEL_TASK` 语法如下：

```
DBMS_ADVISOR.CANCEL_TASK (task_name   IN  VARCHAR2);
```

`RESET_TASK` 过程将任务重置为其初始起点，其效果是从任务中删除所有建议和中间数据。任务状态设置为 `INITIAL`。语法如下：

```
DBMS_ADVISOR.RESET_TASK (task_name     IN VARCHAR2);
```

前提条件

本教程假定满足以下条件：

-   长时间运行的任务 `MYTASK` 当前正在执行。此任务设置为提出分区建议。
    
-   您希望取消此任务，然后将其重置，使该任务仅提出索引建议。
    

要取消当前正在执行的任务：

1.  以用户 `sh` 身份使用 SQL\*Plus 连接到数据库，然后取消任务。
    
    例如，按如下方式创建一个名为 `MY_TEMPLATE` 的模板：
    
    ```
    EXECUTE DBMS_ADVISOR.CANCEL_TASK ('MYTASK');
    ```
    
2.  重置任务。
    
    例如，按如下方式执行 `RESET_TASK` 过程：
    
    ```
    EXECUTE DBMS_ADVISOR.RESET_TASK('MYTASK');
    ```
    
3.  设置任务参数。
    
    例如，按如下方式将分析范围更改为 `INDEX`：
    
    ```
    EXECUTE DBMS_ADVISOR.SET_TASK_PARAMETER(:task_name, 'ANALYSIS_SCOPE', 'INDEX');
    ```
    
4.  执行任务。
    
    例如，按如下方式执行 `MYTASK`：
    
    ```
    EXECUTE DBMS_ADVISOR.EXECUTE_TASK ('MYTASK');
    ```
    

> 另请参阅：
> 
> 有关 [`RESET_TASK`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65143) 和 [`CANCEL_TASK`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS350) 过程的更多信息，请参阅 Oracle Database PL/SQL 包和类型参考（Oracle Database PL/SQL Packages and Types Reference）

### 删除 SQL 访问顾问任务

`DBMS_ADVISOR.DELETE_TASK` 过程会从资料档案库（repository）中删除现有的 SQL 访问顾问任务。

SQL 访问顾问任务删除的语法如下：

```
DBMS_ADVISOR.DELETE_TASK (task_name  IN VARCHAR2);
```

如果任务链接到 SQL 调优集（STS）工作负载，并且您希望删除任务或工作负载，则必须使用 `DELETE_STS_REF` 过程删除任务与工作负载之间的链接。以下示例删除任务 `MYTASK` 与当前用户的 SQL 调优集 `MY_STS_WORKLOAD` 之间的链接：

```
EXECUTE DBMS_ADVISOR.DELETE_STS_REF('MYTASK', null, 'MY_STS_WORKLOAD');
```

前提条件

本教程假定满足以下条件：

-   用户 `sh` 当前拥有多个 SQL 访问顾问任务。
    
-   您希望删除 `MYTASK`。
    
-   任务 `MYTASK` 当前链接到工作负载 `MY_STS_WORKLOAD`。
    

要删除 SQL 访问顾问任务：

1.  以用户 `sh` 身份使用 SQL\*Plus 连接到数据库，然后查询现有的 SQL 访问顾问任务。
    
    例如，按如下方式查询数据字典（包括示例输出）：
    
    ```
    SELECT TASK_NAME 
    FROM   USER_ADVISOR_TASKS 
    WHERE  ADVISOR_NAME = 'SQL Access Advisor';
     
    TASK_NAME
    -------------------------
    MYTASK
    NEWTASK
    ```
    
2.  删除 `MYTASK` 与 `MY_STS_WORKLOAD` 之间的链接。
    
    例如，按如下方式删除该引用：
    
    ```
    EXECUTE DBMS_ADVISOR.DELETE_STS_REF('MYTASK', null, 'MY_STS_WORKLOAD');
    ```
    
3.  删除所需的任务。
    
    例如，按如下方式删除 `MYTASK`：
    
    ```
    EXECUTE DBMS_ADVISOR.DELETE_TASK('MYTASK');
    ```
    

> 另请参阅：
> 
> 有关 `DELETE_TASK` 过程及其参数的更多信息，请参阅 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65113)

### 标记 SQL 访问顾问建议

默认情况下，所有 SQL 访问顾问建议都已准备好实施。但是，您可以选择通过使用 `DBMS_ADVISOR.MARK_RECOMMENDATION` 过程跳过或排除选定的建议。

使用 `MARK_RECOMMENDATION`，您可以使用 `REJECT` 或 `IGNORE` 设置标注建议，这会使得 `GET_TASK_SCRIPT` 在生成实施过程时跳过该建议。

如果 SQL 访问顾问建议对一个或多个先前未分区的基表进行分区，则在跳过此建议之前请仔细考虑。更改表的分区方案会影响在该表上定义的所有查询、索引和物化视图的成本。因此，如果跳过分区建议，则顾问针对该表的其余建议将不再是最优的。要查看工作负载中不包含分区的建议，请重置顾问任务并重新运行，同时更改 `ANALYSIS_SCOPE` 参数以排除分区建议。

语法如下：

```
DBMS_ADVISOR.MARK_RECOMMENDATION (
   task_name          IN VARCHAR2
   id                 IN NUMBER,
   action             IN VARCHAR2);
```

前提条件

本教程假定满足以下条件：

-   您正在按照教程"[查看 SQL 访问顾问任务结果](sql-access-advisor.zh.md)"中所述查看建议。
    
-   您希望拒绝第一个建议（该建议对表进行分区）。
    

要标记建议：

1.  以用户 `sh` 身份使用 SQL\*Plus 连接到数据库，然后标记该建议。
    
    例如，按如下方式拒绝建议 `1`：
    
    ```
    EXECUTE DBMS_ADVISOR.MARK_RECOMMENDATION('MYTASK', 1, 'REJECT');
    ```
    
    此建议及任何依赖的建议都不会出现在脚本中。
    
2.  按"[生成并执行任务脚本](sql-access-advisor.zh.md)"中所述生成脚本。
    

> 另请参阅：
> 
> 有关 `MARK_RECOMMENDATIONS` 过程及其参数的更多信息，请参阅 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS350)

### 修改 SQL 访问顾问建议

在分析期间，SQL 访问顾问使用 `UPDATE_REC_ATTRIBUTES` 过程为索引和物化视图等新对象命名并分配所有者。

SQL 访问顾问不一定会选择适当的名称。在这种情况下，您可以选择手动为新对象设置所有者、名称和表空间值。对于引用现有数据库对象的建议，无法更改所有者名称和名称值。语法如下：

```
DBMS_ADVISOR.UPDATE_REC_ATTRIBUTES (
   task_name            IN VARCHAR2
   rec_id               IN NUMBER,
   action_id            IN NUMBER,
   attribute_name       IN VARCHAR2,
   value                IN VARCHAR2);
```

`attribute_name` 参数可以采用以下值：

-   `OWNER`
    
    指定建议对象的所有者名称。
    
-   `NAME`
    
    指定建议对象的名称。
    
-   `TABLESPACE`
    
    指定建议对象的表空间。
    

前提条件

本教程假定满足以下条件：

-   您正在按照教程"[查看 SQL 访问顾问任务结果](sql-access-advisor.zh.md)"中所述查看建议。
    
-   您希望将建议 1、操作 1 的表空间更改为 `SH_MVIEWS`。
    

要标记建议：

1.  以用户 `sh` 身份使用 SQL\*Plus 连接到数据库，然后更新建议属性。
    
    例如，按如下方式将表空间名称更改为 `SH_MVIEWS`：
    
    ```
    BEGIN 
      DBMS_ADVISOR.UPDATE_REC_ATTRIBUTES (
        'MYTASK'
    ,   1
    ,   1
    ,   'TABLESPACE'
    ,   'SH_MVIEWS'
    );
    END;
    ```
    
2.  按"[生成并执行任务脚本](sql-access-advisor.zh.md)"中所述生成脚本。
    

> 另请参阅：
> 
> 有关 `UPDATE_REC_ATTRIBUTES` 过程及其参数的更多信息，请参阅 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65163)

## SQL 访问顾问示例

Oracle Database 提供了一个脚本，其中包含多个可在测试数据库上运行的 SQL 访问顾问示例。

该脚本名为 `ORACLE_HOME/rdbms/demo/aadvdemo.sql`。

## SQL 访问顾问参考

您可以使用数据字典视图访问有关 SQL 访问顾问的元数据。

### DBA_ADVISOR_ACTIONS 视图中的操作属性

DBA_ADVISOR_ACTIONS 视图显示与数据库中所有建议相关联的操作信息。每个操作由 `COMMAND` 列和 `ATTR1` 至 `ATTR6` 列指定。

下表将 SQL 访问顾问操作映射到 `DBA_ADVISOR_ACTIONS` 视图中的属性列。在表中，`MV` 指物化视图。

表 26-4 SQL 访问顾问操作属性

| 操作                           | ATTR1 列        | ATTR2 列                                                    | ATTR3 列                                                         | ATTR4 列                                                            | ATTR5 列                   | ATTR6 列              | NUM_ATTR1 列                   |
| -------------------------------- | ------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------ | ------------------------- | ----------------------------------- |
| `CREATE INDEX`                   | 索引名          | 索引表空间                                                | 目标表                                                         | `BITMAP` 或 `BTREE`                                                      | 索引列列表 / 表达式 | 未使用                    | 索引的存储大小（字节） |
| `CREATE MATERIALIZED VIEW`       | MV 名称             | MV 表空间                                                   | `REFRESH COMPLETE`、`REFRESH FAST`、`REFRESH FORCE`、`NEVER REFRESH`  | `ENABLE QUERY REWRITE`、`DISABLE QUERY REWRITE`                         | SQL `SELECT` 语句         | 未使用                    | MV 的存储大小（字节）    |
| `CREATE MATERIALIZED VIEW LOG`   | 目标表名   | MV 日志表空间                                               | `ROWID PRIMARY KEY`、`SEQUENCE OBJECT ID`                             | `INCLUDING NEW VALUES`、`EXCLUDING NEW VALUES`                          | 表列列表              | 分区子句   | 未使用                              |
| `CREATE REWRITE EQUIVALENCE`     | 等价关系的名称 | 校验和值                                                  | 未使用                                                               | 未使用                                                                  | 源 SQL 语句           | 等价 SQL 语句  | 未使用                              |
| `DROP INDEX`                     | 索引名          | 未使用                                                          | 未使用                                                               | 未使用                                                                  | 索引列                  | 未使用                    | 索引的存储大小（字节） |
| `DROP MATERIALIZED VIEW`         | MV 名称             | 未使用                                                          | 未使用                                                               | 未使用                                                                  | 未使用                         | 未使用                    | MV 的存储大小（字节）    |
| `DROP MATERIALIZED VIEW LOG`     | 目标表名   | 未使用                                                          | 未使用                                                               | 未使用                                                                  | 未使用                         | 未使用                    | 未使用                              |
| `PARTITION TABLE`                | 表名          | `RANGE`、`INTERVAL`、`LIST`、`HASH`、`RANGE-HASH`、`RANGE-LIST` | 用于分区的分区键（列名或列名列表） | 用于子分区的分区键（列名或列名列表） | SQL `PARTITION` 子句         | SQL `SUBPARTITION` 子句 | 未使用                              |
| `PARTITION INDEX`                | 索引名          | `LOCAL`、`RANGE`、`HASH`                                        | 用于分区的分区键（列名列表）                | 未使用                                                                  | SQL `PARTITION` 子句         | 未使用                    | 未使用                              |
| `PARTITION ON MATERIALIZED VIEW` | MV 名称             | `RANGE`、`INTERVAL`、`LIST`、`HASH`、`RANGE-HASH`、`RANGE-LIST` | 用于分区的分区键（列名或列名列表） | 用于子分区的分区键（列名或列名列表） | SQL `SUBPARTITION` 子句      | SQL `SUBPARTITION` 子句 | 未使用                              |
| `RETAIN INDEX`                   | 索引名          | 未使用                                                          | 目标表                                                         | `BITMAP` 或 `BTREE`                                                     | 索引列                  | 未使用                    | 索引的存储大小（字节） |
| `RETAIN MATERIALIZED VIEW`       | MV 名称             | 未使用                                                          | `REFRESH COMPLETE` 或 `REFRESH FAST`                                 | 未使用                                                                  | SQL `SELECT` 语句         | 未使用                    | MV 的存储大小（字节）    |
| `RETAIN MATERIALIZED VIEW LOG`   | 目标表名   | 未使用                                                          | 未使用                                                               | 未使用                                                                  | 未使用                         | 未使用                    | 未使用                              |

### SQL 访问顾问任务参数类别

SQL 访问顾问任务参数分为以下几类：工作负载筛选、任务配置、模式属性和建议选项。

下表将最相关的 SQL 访问顾问任务参数按类别分组。所有用于工作负载筛选的任务参数均已弃用。

表 26-5 顾问任务参数的类型及其用途

| 工作负载筛选        | 任务配置   | 模式属性          | 建议选项     |
| ------------------------- | -------------------- | -------------------------- | -------------------------- |
| `END_TIME`                | `DAYS_TO_EXPIRE`     | `DEF_INDEX_OWNER`          | `ANALYSIS_SCOPE`           |
| `INVALID_ACTION_LIST`     | `JOURNALING`         | `DEF_INDEX_TABLESPACE`     | `COMPATIBILITY`            |
| `INVALID_MODULE_LIST`     | `REPORT_DATE_FORMAT` | `DEF_MVIEW_OWNER`          | `CREATION_COST`            |
| `INVALID_SQLSTRING_LIMIT` |                      | `DEF_MVIEW_TABLESPACE`     | `DML_VOLATILITY`           |
| `INVALID_TABLE_LIST`      |                      | `DEF_MVLOG_TABLESPACE`     | `LIMIT_PARTITION_SCHEMES`  |
| `INVALID_USERNAME_LIST`   |                      | `DEF_PARTITION_TABLESPACE` | `MODE`                     |
| `RANKING_MEASURE`         |                      | `INDEX_NAME_TEMPLATE`      | `PARTITIONING_TYPES`       |
| `SQL_LIMIT`               |                      | `MVIEW_NAME_TEMPLATE`      | `REFRESH_MODE`             |
| `START_TIME`              |                      |                            | `STORAGE_CHANGE`           |
| `TIME_LIMIT`              |                      |                            | `USE_SEPARATE_TABLESPACES` |
| `VALID_ACTION_LIST`       |                      |                            | `WORKLOAD_SCOPE`           |
| `VALID_MODULE_LIST`       |                      |                            |                            |
| `VALID_SQLSTRING_LIST`    |                      |                            |                            |
| `VALID_TABLE_LIST`        |                      |                            |                            |
| `VALID_USERNAME_LIST`     |                      |                            |                            |

### SQL 访问顾问常量

`DBMS_ADVISOR` 提供了许多常量。

您可以将下表中显示的常量与 SQL 访问顾问一起使用。

表 26-6 SQL 访问顾问常量

| 常量              | 说明                                                                                                                                                                                                                     |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ADVISOR_ALL`         | 表示所有可能取值的值。对于字符串参数，此值相当于通配符（`%`）字符。                                                                                                    |
| `ADVISOR_CURRENT`     | 表示当前时间或活动元素集。通常用于时间参数。                                                                                                                               |
| `ADVISOR_DEFAULT`     | 表示默认值。通常在设置任务或工作负载参数时使用。                                                                                                                                           |
| `ADVISOR_UNLIMITED`   | 表示不受限制的数值的值。                                                                                                                                                                             |
| `ADVISOR_UNUSED`      | 表示未使用实体的值。当参数设置为 `ADVISOR_UNUSED` 时，它不会对当前操作产生任何影响。此常量的一种典型用法是将参数设置为对其依赖的操作未使用。 |
| `SQLACCESS_GENERAL`   | 指定默认 SQL Access 通用任务模板的名称。此模板将 `DML_VOLATILITY` 任务参数设置为 `true`，并将 `ANALYSIS_SCOPE` 设置为 `INDEX`、`MVIEW`。                                            |
| `SQLACCESS_OLTP`      | 指定默认 SQL Access OLTP 任务模板的名称。此模板将 `DML_VOLATILITY` 任务参数设置为 `true`，并将 `ANALYSIS_SCOPE` 设置为 `INDEX`。                                                                |
| `SQLACCESS_WAREHOUSE` | 指定默认 SQL Access 仓库任务模板的名称。此模板将 `DML_VOLATILITY` 任务参数设置为 `false`，并将 `EXECUTION_TYPE` 设置为 `INDEX`、`MVIEW`。                                                 |
| `SQLACCESS_ADVISOR`   | 包含 SQL 访问顾问的正式名称。当过程需要将顾问名称作为参数时，您可以指定此名称。                                                                                              |
