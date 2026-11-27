## 在多租户环境中管理自动工作负载仓库

在多租户环境中，集中的自动工作负载仓库（Automatic Workload Repository，AWR）存储与 CDB 和 PDB 相关的性能数据。

CDB 和各个 PDB 可以存储、查看和管理 AWR 数据。您可以在 CDB 级别或 PDB 级别获取 AWR 快照。

本节包含以下主题：

-   [多租户环境中 AWR 数据的分类](gathering-database-statistics.zh.md)
    
-   [多租户环境中 AWR 数据的存储和检索](gathering-database-statistics.zh.md)
    
-   [多租户环境中查看 AWR 数据](gathering-database-statistics.zh.md)
    

### 多租户环境中 AWR 数据的分类

在多租户环境中，AWR 数据分为不同的类别。

类别如下：

-   常规 AWR 数据
    
    此类数据没有安全影响，可以在 CDB 中的所有租户之间安全共享。所有 PDB 都可以访问此类数据，并且此类数据会在 CDB 级别和 PDB 级别的快照中捕获。常规 AWR 数据的示例包括统计信息、闩锁（latch）和参数的名称。
    
-   针对 CDB 的 AWR 数据
    
    此类别汇总了 CDB 中所有租户的数据。此类数据包含整个数据库的状态，仅对 CDB 管理员有用。此类数据仅在 CDB 级别的快照中捕获。
    
-   针对各个 PDB 的 AWR 数据
    
    此类数据描述 CDB 中的各个 PDB。它显示特定于容器的数据，这些数据表示每个 PDB 对整个数据库实例的贡献。因此，此类数据对 CDB 管理员和 PDB 管理员都有用。此类数据在 CDB 级别和 PDB 级别的快照中都会捕获。
    

### 多租户环境中 AWR 数据的存储和检索

本节介绍在多租户环境中管理快照以及导出和导入 AWR 数据的过程。

管理快照

从 Oracle Database 12c Release 2 (12.2) 开始，您可以在 CDB 级别（即在 CDB 根上）以及 PDB 级别（即在各个 PDB 上）获取 AWR 快照。默认情况下，CDB 级别的快照数据存储在 CDB 根的 `SYSAUX` 表空间中，PDB 级别的快照数据存储在 PDB 的 `SYSAUX` 表空间中。

CDB 级别的快照包含有关 CDB 统计信息以及所有 PDB 统计信息（例如 ASH、SQL 统计信息和文件统计信息）的信息。CDB 管理员可以执行特定于 CDB 的管理操作，例如为 CDB 根设置 AWR 数据保留期、设置快照计划、获取手动快照以及清除快照数据。

PDB 级别的快照包含 PDB 统计信息，以及一些可用于诊断与该 PDB 相关的性能问题的全局统计信息。PDB 管理员可以执行特定于 PDB 的管理操作，例如为 PDB 设置 AWR 数据保留期、设置快照计划、获取手动快照以及清除快照数据。

CDB 级别和 PDB 级别的快照操作（例如创建快照和清除快照）可以在自动模式或手动模式下执行。

自动快照操作是计划执行的，以便在特定时间自动执行。`AWR_PDB_AUTOFLUSH_ENABLED` 初始化参数使您能够指定是为 CDB 中的所有 PDB 还是为 CDB 中的各个 PDB 启用或禁用自动快照。对于 CDB，自动快照操作在默认情况下是启用的，但对于 PDB，在默认情况下是禁用的。要为 PDB 启用自动快照，PDB 管理员必须连接到该 PDB，将 `AWR_PDB_AUTOFLUSH_ENABLED` 参数的值设置为 `true`，并将快照生成间隔设置为大于 0 的值。

> 另请参阅：
> 
> 有关 `AWR_PDB_AUTOFLUSH_ENABLED` 初始化参数的更多信息，请参阅 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-08FA21BC-8FB1-4C51-BEEA-139C734D17A7)

手动快照操作由用户显式发起。自动快照和手动快照捕获相同的 AWR 信息。Oracle 建议通常对 PDB 使用手动快照。出于性能原因，您只应对 PDB 有选择地启用自动快照。

管理快照的主要界面是 Oracle Enterprise Manager Cloud Control（Cloud Control）。如果 Cloud Control 不可用，则可以使用 `DBMS_WORKLOAD_REPOSITORY` 包中的过程来管理快照。使用 `DBMS_WORKLOAD_REPOSITORY` 包中的过程需要 Oracle DBA 角色。为 CDB 根和 PDB 创建、删除和修改快照的 SQL 过程与非 CDB 的相同。如果在过程调用中未提供目标数据库信息，则这些 SQL 过程默认在本地数据库上执行其操作。

> 注意：
> 
> -   PDB 级别的快照具有唯一的快照 ID，与 CDB 级别的快照无关。
>     
> -   CDB 中 PDB 的插入（plugging）和拔出（unplugging）操作不会影响存储在 PDB 上的 AWR 数据。
>     
> -   CDB 管理员可以通过在该 PDB 上执行以下 SQL 语句，使用 PDB 锁定配置文件（lockdown profile）禁用某个 PDB 的 AWR 功能：
>     
>     ```
>     SQL> alter lockdown profile profile_name disable feature=('AWR_ACCESS');
>     ```
>     
>     一旦在某个 PDB 上禁用了 AWR 功能，就无法在该 PDB 上执行快照操作。
>     
>     可以通过在该 PDB 上执行以下 SQL 语句，重新为该 PDB 启用 AWR 功能：
>     
>     ```
>     SQL> alter lockdown profile profile_name enable feature=('AWR_ACCESS');
>     ```
>     
> -   默认情况下，快照数据存储在 CDB 和 PDB 的 `SYSAUX` 表空间中。从 Oracle Database 19c 开始，您可以通过修改快照设置，为 CDB 和 PDB 指定任何其他表空间来存储快照数据。

> 另请参阅：
> 
> -   "[创建快照](gathering-database-statistics.zh.md)"
>     
> -   "[删除快照](gathering-database-statistics.zh.md)"
>     
> -   "[修改快照设置](gathering-database-statistics.zh.md)"
>     
> -   有关 PDB 锁定配置文件的更多信息，请参阅 [Oracle Database Security Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=DBSEG-GUID-AB5E62DB-7E2A-4B5A-BA96-A2BD2DF15275)

导出和导入 AWR 数据

在多租户环境中，为 CDB 根和 PDB 导出和导入 AWR 数据的过程与为非 CDB 导出和导入 AWR 数据的过程类似。

> 另请参阅：
> 
> -   "[导出 AWR 数据](gathering-database-statistics.zh.md)" 有关从 Oracle 数据库导出 AWR 数据的信息
>     
> -   "[导入 AWR 数据](gathering-database-statistics.zh.md)" 有关将 AWR 数据导入 Oracle 数据库的信息

### 多租户环境中查看 AWR 数据

您可以使用各种 Oracle Database 报告和视图查看多租户环境中的 AWR 数据。

AWR 报告

生成 AWR 报告的主要界面是 Oracle Enterprise Manager Cloud Control（Cloud Control）。只要有可能，请使用 Cloud Control 生成 AWR 报告。

> 另请参阅：
> 
> 有关使用 Cloud Control 生成 AWR 报告的更多信息，请参阅 [Oracle Database 2 Day + Performance Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT-GUID-71C2B1BD-6906-47B0-9FF5-BD3268F0C7C8)

如果 Cloud Control 不可用，则可以按下面所述运行 SQL 脚本生成 AWR 报告。运行这些脚本需要 DBA 角色。

-   您可以从 CDB 根生成特定于 CDB 的 AWR 报告，该报告显示整个多租户环境的全局系统数据统计信息。您可以使用"[为本地数据库生成 AWR 报告](gathering-database-statistics.zh.md)"一节中所述的 SQL 脚本生成此 AWR 报告。
    
-   您可以从 PDB 生成特定于 PDB 的 AWR 报告，该报告显示与该 PDB 相关的统计信息。您可以使用"[为本地数据库生成 AWR 报告](gathering-database-statistics.zh.md)"一节中所述的 SQL 脚本生成此 AWR 报告。
    
-   您可以从 CDB 根生成特定于 PDB 的 AWR 报告，该报告显示与特定 PDB 相关的统计信息。您可以使用"[为特定数据库生成 AWR 报告](gathering-database-statistics.zh.md)"一节中所述的 SQL 脚本生成此 AWR 报告。
    

AWR 视图

下表列出了用于访问多租户环境中存储在 CDB 根和各个 PDB 上的 AWR 数据的 Oracle Database 视图。

> 另请参阅：
> 
> 有关这些 AWR 视图的更多信息，请参阅"[使用自动工作负载仓库视图](gathering-database-statistics.zh.md)"

表 6-2 用于在多租户环境中访问 AWR 数据的视图

| Views                | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DBA_HIST` 视图     | -   `DBA_HIST` 视图仅显示 CDB 根上存在的 AWR 数据。-   从 CDB 根访问 `DBA_HIST` 视图时，它们显示存储在 CDB 根上的所有 AWR 数据。-   从 PDB 访问 `DBA_HIST` 视图时，它们显示 CDB 根 AWR 数据中特定于该 PDB 的子集。                                                                                                                                                                                                                                                                                   |
| `DBA_HIST_CON` 视图 | -   `DBA_HIST_CON` 视图与 `DBA_HIST` 视图类似，但它们提供有关每个容器的更细粒度信息，因此它们拥有的数据比 `DBA_HIST` 视图更多。-   `DBA_HIST_CON` 视图仅显示 CDB 根上存在的 AWR 数据。-   从 CDB 根访问 `DBA_HIST_CON` 视图时，它们显示存储在 CDB 根上的所有 AWR 数据。-   从 PDB 访问 `DBA_HIST_CON` 视图时，它们显示 CDB 根 AWR 数据中特定于该 PDB 的子集。       |
| `AWR_ROOT` 视图     | -   `AWR_ROOT` 视图从 Oracle Database 12c Release 2 (12.2) 开始可用，并且仅在多租户环境中可用。-   `AWR_ROOT` 视图与 `DBA_HIST` 视图等效。-   `AWR_ROOT` 视图仅显示 CDB 根上存在的 AWR 数据。-   从 CDB 根访问 `AWR_ROOT` 视图时，它们显示存储在 CDB 根上的所有 AWR 数据。-   从 PDB 访问 `AWR_ROOT` 视图时，它们显示 CDB 根 AWR 数据中特定于该 PDB 的子集。 |
| `AWR_PDB` 视图      | -   `AWR_PDB` 视图从 Oracle Database 12c Release 2 (12.2) 开始可用。-   `AWR_PDB` 视图显示 CDB 根或 PDB 上存在的本地 AWR 数据。-   从 CDB 根访问 `AWR_PDB` 视图时，它们显示存储在 CDB 根上的 AWR 数据。-   从 PDB 访问 `AWR_PDB` 视图时，它们显示存储在该 PDB 上的 AWR 数据。                                                                                                                                                           |
| `CDB_HIST` 视图     | -   `CDB_HIST` 视图显示存储在 PDB 上的 AWR 数据。-   从 CDB 根访问 `CDB_HIST` 视图时，它们显示存储在所有制 PDB 上的 AWR 数据的并集。-   从 PDB 访问 `CDB_HIST` 视图时，它们显示存储在该 PDB 上的 AWR 数据。                                                                                                                                                                                                                                                       |

## 在 Active Data Guard 备用数据库中管理自动工作负载仓库

从 Oracle Database 12c Release 2 (12.2) 开始，可以为 Active Data Guard（ADG）备用数据库捕获自动工作负载仓库（AWR）数据。此功能支持分析 ADG 备用数据库的任何与性能相关的问题。

针对 ADG 备用数据库的 AWR 快照称为远程快照（remote snapshot）。一个称为目标（destination）的数据库节点负责存储从称为源（source）的远程 ADG 备用数据库节点收集的快照。

目标可以是 ADG 主数据库，也可以是非 ADG 数据库。如果目标是 ADG 主数据库，那么它也是源数据库，其快照就是本地快照（local snapshot）。

源通过一个唯一名称或源名称（source name）来标识，目标以此名称识别该源。

您可以在配置期间为目标节点或源节点指定名称。否则，初始化参数 `DB_UNIQUE_NAME` 的值将作为节点的名称。

每个源必须具有两个数据库链接：一个目标到源的数据库链接和一个源到目标的数据库链接。这些数据库链接在 ADG 部署期间为每个源配置。在发生某些 ADG 事件（例如故障转移（failover）、切换（switchover）以及添加和删除主机）之后，您必须手动重新配置这些数据库链接，以便在这些事件之后数据库应用程序继续正常运行。

您可以按计划的时间间隔自动获取远程快照，也可以手动获取。远程快照始终由目标节点启动。在目标启动快照创建过程后，源使用数据库链接将其快照数据推送到目标。可以使用 AWR 报告、Oracle Database 导入和导出功能以及用户定义的查询来访问存储在目标上的快照数据或 AWR 数据。自动数据库诊断监视器（Automatic Database Diagnostic Monitor，ADDM）应用程序可以使用 AWR 数据分析任何与数据库性能相关的问题。

目标数据库的职责

目标数据库管理以下任务：

-   注册源
    
-   为每个源分配唯一标识符
    
-   在目标与源之间创建数据库链接
    
-   为源计划并启动自动快照
    
-   通过在源之间协调快照来管理目标工作负载
    
-   管理每个源的快照设置
    
-   为新生成的快照分配标识符
    
-   对 AWR 表进行分区
    
-   将性能数据存储在本地 AWR 中
    
-   清除目标和源的 AWR 数据
    

源数据库的职责

源数据库管理以下任务：

-   将其性能数据存储在本地 AWR 中
    
-   将其 AWR 数据发送到目标
    
-   响应来自目标的服务请求
    
-   从目标提取 AWR 数据
    

在 ADG 备用数据库中管理 AWR 的主要步骤

以下是在 ADG 备用数据库中管理 AWR 的主要步骤：

1.  [配置远程管理框架（RMF）](gathering-database-statistics.zh.md)
    
2.  [管理 Active Data Guard 备用数据库的快照](gathering-database-statistics.zh.md)
    
3.  [在 Active Data Guard 备用数据库中查看 AWR 数据](gathering-database-statistics.zh.md)
    

> 注意：
> 
> 在开始为 ADG 环境配置 AWR 之前，请确保所有 ADG 备用数据库的数据库链接已在 ADG 部署期间配置完成。

### 配置远程管理框架（RMF）

远程管理框架（Remote Management Framework，RMF）是一种用于在 Oracle 数据库中捕获性能统计信息（AWR 数据）的体系结构。

> 注意：
> 
> RMF 只能用于 ADG 备用数据库和独立数据库（standalone database）。

RMF 拓扑是一种集中式体系结构，由所有参与的数据库节点及其元数据和连接信息组成。RMF 拓扑有一个称为目标（destination）的数据库节点，负责存储和管理从称为源（source）的数据库节点收集的性能数据（AWR 数据）。候选目标（candidate destination）是一个源，可以将其配置为在原始目标不可用或降级时替换原始目标。一个拓扑只能有一个目标，并且可以有一个或多个候选目标。

拓扑中的每个数据库节点都必须分配一个唯一名称。可以在配置节点期间使用过程 `DBMS_UMF.configure_node()` 来完成此操作。如果在此过程中未提供节点的名称，则初始化参数 `DB_UNIQUE_NAME` 的值将用作节点的名称。

拓扑中的数据库节点使用数据库链接相互通信。必须在 ADG 部署期间为每个 ADG 备用数据库创建目标到源以及源到目标之间的数据库链接。

服务（service）是在拓扑上运行的应用程序。例如，在拓扑上运行的 AWR 服务可为该拓扑中的所有数据库节点启用远程 AWR 快照。

RMF API 是可用于配置 RMF 拓扑的 PL/SQL 过程和函数。RMF API 在 PL/SQL 包 `DBMS_UMF` 中声明。

> 注意：
> 
> -   `SYS$UMF` 用户是默认数据库用户，拥有访问系统级 RMF 视图和表的所有权限。RMF 中所有与 AWR 相关的操作只能由 `SYS$UMF` 用户执行。`SYS$UMF` 用户在默认情况下处于锁定状态，在部署 RMF 拓扑之前必须将其解锁。
>     
> -   在 RMF 拓扑中创建数据库链接时，需要为 `SYS$UMF` 用户提供密码。如果更改了 `SYS$UMF` 用户的密码，则必须重新创建 RMF 拓扑中的所有数据库链接。

> 另请参阅：
> 
> 有关 `DBMS_UMF` 包的更多信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS-GUID-9B44C2DE-512A-4B55-B91E-9828FCF04BFD)

设置 RMF 拓扑

您需要设置 RMF 拓扑以收集 Oracle 数据库的性能统计信息。

以下是设置 RMF 拓扑的先决条件：

-   必须为要注册到 RMF 拓扑中的所有数据库节点创建目标到源以及源到目标的数据库链接。此设置应在 ADG 部署期间完成。
    

以下是设置 RMF 拓扑的步骤：

1.  配置要添加到拓扑中的数据库节点。
    
2.  创建拓扑。
    
3.  向拓扑注册数据库节点。
    
4.  （可选）注册拓扑中各节点之间的数据库链接。当目标变得不可用并且候选目标需要使用数据库链接连接到拓扑中的其余节点时，需要此配置。
    

设置 RMF 拓扑的示例

在此示例中，三个数据库节点 `T`、`S0` 和 `S1` 被添加到拓扑 `Topology_1` 中。节点 `T` 是目标节点，节点 `S0` 和 `S1` 是源节点。节点 `S1` 是候选目标，即当原始目标 `T` 不可用时，节点 `S1` 成为新的目标。AWR 服务在拓扑中的所有源上启用。

假设以下数据库链接已在 ADG 部署期间创建：

-   `DBLINK_T_to_S0`：从 `T` 到 `S0` 的数据库链接。
    
-   `DBLINK_T_to_S1`：从 `T` 到 `S1` 的数据库链接。
    
-   `DBLINK_S0_to_T`：从 `S0` 到 `T` 的数据库链接。
    
-   `DBLINK_S0_to_S1`：从 `S0` 到 `S1` 的数据库链接。
    
-   `DBLINK_S1_to_T`：从 `S1` 到 `T` 的数据库链接。
    
-   `DBLINK_S1_to_S0`：从 `S1` 到 `S0` 的数据库链接。
    

以下是设置 RMF 拓扑的示例代码：

```
/* Configure the nodes T, S0, and S1 by executing these procedures */

/* Execute this procedure on node T */
SQL> exec DBMS_UMF.configure_node ('T');

/* Execute this procedure on node S0 */
SQL> exec DBMS_UMF.configure_node ('S0', 'DBLINK_S0_to_T');

/* Execute this procedure on node S1 */
SQL> exec DBMS_UMF.configure_node ('S1', 'DBLINK_S1_to_T');

/* Execute all the following procedures on the destination node T */

/* Create the topology 'Topology_1' */
SQL> exec DBMS_UMF.create_topology ('Topology_1');

/* Register the node S0 with the topology 'Topology_1' */
SQL> exec DBMS_UMF.register_node ('Topology_1',
                                  'S0',
                                  'DBLINK_T_to_S0',
                                  'DBLINK_S0_to_T',
                                  'TRUE'  /* Set it as a source */,
                                  'FALSE' /* Set it as not a candidate destination */);

/* Register the node S1 with the topology 'Topology_1' */
SQL> exec DBMS_UMF.register_node ('Topology_1',
                                  'S1',
                                  'DBLINK_T_to_S1',
                                  'DBLINK_S1_to_T', 
                                  'TRUE'  /* Set it as a source */,
                                  'TRUE'  /* Set it as a candidate destination */);

/* Register the database links between the nodes S0 and S1 in the topology 'Topology_1'. 
 * When destination T is unavailable at the time of failover, the source S0 can connect
 * to the candidate destination S1 using this database link.
 */
SQL> exec DBMS_UMF.create_link ('Topology_1',
                                'S0',
                                'S1',
                                'DBLINK_S0_to_S1',
                                'DBLINK_S1_to_S0');

/* Enable the AWR service on the node S0 in the topology 'Topology_1' */
SQL> exec DBMS_WORKLOAD_REPOSITORY.register_remote_database(node_name=>'S0');

/* Enable the AWR service on the node S1 in the topology 'Topology_1' */
SQL> exec DBMS_WORKLOAD_REPOSITORY.register_remote_database(node_name=>'S1');
```

> 注意：
> 
> 可以使用以下过程禁用节点的 AWR 服务：
> 
> ```
> SQL> exec DBMS_WORKLOAD_REPOSITORY.unregister_remote_database(node_name)
> ```

管理 ADG 角色转换

当 ADG 主数据库或原始目标发生故障（故障转移事件）时，或者当 ADG 备用数据库或候选目标在维护阶段接管 ADG 主数据库的角色（切换事件）时，就会发生 ADG 角色转换。

Oracle 建议您在做出角色更改之前执行以下配置步骤，即在因故障转移或切换事件将候选目标作为新目标之前：

1.  在源与候选目标之间创建数据库链接。必须通过在每个源上执行以下过程来为所有源完成此配置：
    
    ```
    SQL> EXEC DBMS_UMF.CREATE_LINK (topology name, 
                                    source name, 
                                    candidate destination name,
                                    source to candidate destination database link,
                                    candidate destination to source database link);
    ```
    
    > 注意：
    > 
    > Oracle 建议您在拓扑中的所有节点之间创建数据库链接，以避免在角色更改时可能出现任何意外问题。
    
2.  在候选目标上获取 AWR 快照。
    
    > 注意：
    > 
    > 要在角色更改后为候选目标生成 AWR 报告，请在角色更改之前至少为候选目标获取一个快照。
    
3.  重新启动候选目标以及所有源。
    

完成上述配置步骤后，可以通过在候选目标上执行以下过程来进行角色更改：

```
SQL> EXEC DBMS_UMF.SWITCH_DESTINATION(topology name, force_switch=>FALSE);
```

> 注意：
> 
> Oracle 建议您在角色转换期间不要为源获取任何快照。执行 `DBMS_UMF.SWITCH_DESTINATION` 过程完成角色更改过程后，您可以为源获取快照。如果要在角色更改后为源生成 AWR 报告，则必须只选择角色更改后获取的快照。

获取已注册 RMF 拓扑的详细信息

下面所述的 RMF 视图显示多数据库环境中所有已注册 RMF 拓扑的配置信息。

表 6-3 RMF 视图

| RMF View               | Description                                                                                                                                                                                                                  |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DBA_UMF_TOPOLOGY`     | 显示多数据库环境中所有已注册的拓扑。每个拓扑都有拓扑名称、目标 ID 和拓扑状态。要启用 RMF，至少一个拓扑的拓扑状态应为 `ACTIVE`。 |
| `DBA_UMF_REGISTRATION` | 显示多数据库环境中所有拓扑中所有已注册的节点。                                                                                                                                        |
| `DBA_UMF_LINK`         | 显示多数据库环境中所有拓扑中所有已注册的数据库链接。                                                                                                                               |
| `DBA_UMF_SERVICE`      | 显示多数据库环境中所有拓扑中所有已注册的服务。                                                                                                                                     |

> 另请参阅：
> 
> 有关这些 RMF 视图的更多信息，请参阅 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN)
