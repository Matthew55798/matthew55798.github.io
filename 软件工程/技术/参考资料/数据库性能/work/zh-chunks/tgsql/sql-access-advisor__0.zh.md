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

![alt=图 26-1 的说明如下](.img/tgsql_tgsql_vm_067.png)  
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
    
    ![alt=图 26-2 的说明如下](.img/tgsql_sql_access_advisor_wiz.gif)  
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

![alt=图 26-3 的说明如下](.img/tgsql_mm-3198_tgsql_pb_001b.png)  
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