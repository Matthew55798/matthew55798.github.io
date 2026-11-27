本章介绍数据库内存（Database In-Memory）功能如何在 Oracle Active Data Guard（活动数据卫士）环境中工作。

# 13.1 关于数据库内存（Database In-Memory）与 Active Data Guard（活动数据卫士）

从 Oracle Database 12c 第 2 版（12.2.0.1）开始，使用 Oracle 工程系统（Oracle Engineered Systems）或 Oracle 云平台即服务（Oracle Cloud Platform as a Service）的 Oracle Active Data Guard 环境支持 Oracle Database In-Memory。

> 另请参阅：
> 
> [Oracle Data Guard 概念与管理](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-5E73667D-4A56-445E-911F-1E99092DD8D7) 以了解 Oracle Active Data Guard 的简介

## 13.1.1 IM 列存储在 Oracle Active Data Guard 中的用途

您可以在主数据库上、仅在备用数据库上、或同时在主数据库和备用数据库上配置内存列存储（IM 列存储）。

如果为两个数据库都配置了 IM 列存储，那么您可以在两个实例上填充（populate）相同或不同的对象集。这种技术可以有效地增大 IM 列存储的大小。

### 13.1.1.1 主数据库和备用数据库中的相同 IM 列存储

在最简单的情形下，主数据库和备用数据库都包含大小相同（并非必需）的 IM 列存储。这两个 IM 列存储包含相同的对象。

这种情形的优点是，分析型查询可以访问任一数据库上的 IM 列存储。因此，您可以将分析型查询定向到备用数据库，而不消耗主数据库上的资源。这样一来，主数据库可以支持事务型工作负载，而备用数据库则支持分析型工作负载。

主要任务如下：

-   在主数据库和备用数据库实例上都设置 `INMEMORY_SIZE` 初始化参数。
    
-   确保备用数据库实例上的 `INMEMORY_ADG_ENABLED` 初始化参数设置为 `TRUE`（默认值）。
    
-   在所有要在两个 IM 列存储中填充的对象上设置 `INMEMORY` 属性。
    

如果更改对象的 `INMEMORY` 属性，则主数据库会将该更改传播到备用数据库。例如，如果在 `sales` 表上设置 `NO INMEMORY` 属性，那么两个 IM 列存储都会逐出 `sales`。

在主数据库上，您可以启用表的列子集以填充到 IM 列存储中。您还可以为不同列指定不同的压缩级别。启用特定列涉及数据字典更改。主数据库上的 DDL（数据定义语言）会传播到 Oracle Active Data Guard 数据库。

> 另请参阅：
> 
> -   “[为数据库启用 IM 列存储](enabling-the-im-column-store.zh.md)”
>     
> -   [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF01402) 以了解 `CREATE TABLE` 语句的相关信息
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN10348) 以了解有关 `INMEMORY_SIZE` 和 `INMEMORY_ADG_ENABLED` 初始化参数的更多信息

### 13.1.1.2 仅备用数据库中的 IM 列存储

在这种情形下，备用数据库中存在 IM 列存储，而主数据库中不存在。

在这种情形下，主数据库可以充当纯 OLTP 数据库。主数据库中不需要为 IM 列存储额外分配内存。您可以将分析型报表应用程序定向到备用数据库，而不会牺牲性能或消耗主数据库上的资源。

主要任务如下：

-   在备用数据库实例中将 `INMEMORY_SIZE` 初始化参数设置为非零值，并在主数据库实例中将其设置为 `0`。
    
-   确保备用数据库实例上的 `INMEMORY_ADG_ENABLED` 初始化参数设置为 `TRUE`（默认值）。
    
-   在备用数据库中所有要在 IM 列存储中填充的对象上，使用 `DISTRIBUTE FOR SERVICE` 子句设置 `INMEMORY` 属性。
    
    例如，如果您登录主数据库，并在 `sh.sales` 表上设置 `INMEMORY` 属性，那么该表将不会在主数据库上的 IM 列存储中填充——因为该数据库上不存在 IM 列存储。但是，备用数据库将继承 `sh.sales` 表上的 `INMEMORY` 属性。该表将在备用数据库的 IM 列存储中填充。
    

### 13.1.1.3 主数据库与备用数据库 IM 列存储中的不同对象

最灵活的情形是分别为主数据库和备用数据库配置 IM 列存储。

这种情形的优点是，您可以在每个数据库中运行不同的工作负载。例如，HR 应用程序在主数据库中运行报表，而销售历史应用程序在备用数据库中运行报表。这样，两个数据库都不会承担分析型报表的全部负担。

主要任务如下：

-   在备用数据库和主数据库实例上将 `INMEMORY_SIZE` 初始化参数设置为非零值。这些值不必相同。
    
-   确保备用数据库实例上的 `INMEMORY_ADG_ENABLED` 初始化参数设置为 `TRUE`（默认值）。
    
-   在所有要在两个 IM 列存储中填充的对象上，设置 `INMEMORY ... DISTRIBUTE FOR SERVICE` 子句。[服务（service）](glossary.zh.md) 指定对象填充到其中的实例。
    

三服务配置

在典型的配置中，您需要创建三个服务：仅备用（standby-only）、仅主（primary-only）以及主备共用（primary-and-standby）。例如，您可能希望在主实例中存放最近一个月的 `sales` 事实表数据，而在备用实例中存放之前的 `sales` 数据。您希望维度表在两个实例中都填充。对于每个 `sales` 分区，您使用 `INMEMORY ... DISTRIBUTE FOR SERVICE` 指定备用服务或主服务。对于每个维度表，您指定同时包含主数据库和备用数据库实例的服务。

> 注：
> 
> 只要该服务名称同时为主实例和备用实例所定义，您就可以在 `DISTRIBUTE FOR SERVICE` 中指定相同的服务名称，以在主数据库和备用数据库中填充相同的表。

Oracle RAC 与 Oracle Active Data Guard

在 Oracle RAC 中，您可以将指定填充实例的 `FOR SERVICE` 子句与控制 IMCU（内存压缩单元）分布的 `DISTRIBUTE AUTO` 或 `DISTRIBUTE BY` 子句结合使用。但是，在 Oracle Active Data Guard 中，`FOR SERVICE` 子句指定在其中填充指定对象的主实例或备用实例：您不能使用 `DISTRIBUTE AUTO` 或 `DISTRIBUTE BY` 在主实例和备用实例之间分布 IMCU。例如，您不能将 `sales` 表的填充划分到主实例和备用实例之间，使一半 IMCU 位于主实例、一半 IMCU 位于备用实例。

> 另请参阅：
> 
> -   “[对象级服务控制](deploying-in-memory-in-oracle-rac.zh.md)”
> -   [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF-GUID-F9CE0CC3-13AE-4744-A43C-EAC7A71AAAB6) 以进一步了解 `DISTRIBUTE FOR SERVICE` 子句

## 13.1.2 IM 列存储在 Oracle Active Data Guard 中的工作原理

在 Oracle Active Data Guard 环境中，对象级 `PRIORITY`（优先级）属性控制填充过程。对象只会在服务处于活动状态的数据库实例中被填充。

根据 `PRIORITY` 值，填充可以是按需（on-demand）填充或基于优先级（priority-based）填充。当发生角色更改或切换（switchover）时，数据库会根据服务新映射到的数据库实例集重新填充这些表。

下图说明了使用来自主数据库的重做（redo）更新备用数据库的内部机制。

图 13-1 更新备用数据库

![alt=以下是图 13-1 的说明](../.img/inmem_inmem_3v_019.png)  
[“图 13-1 更新备用数据库”的说明](img_text/inmem_3v_019.zh.md)

过程如下：

1.  主数据库生成重做（redo），然后将重做传输到备用数据库。
    
    主数据库为所有 DML（数据操纵语言）语句生成的重做包含元数据，用于指示更改是否针对 `INMEMORY` 对象。
    
2.  备用数据库将重做应用到磁盘上存储的数据块。
    
    备用数据库在应用主数据库上持续操作生成的重做时，会保持数据的事务一致性。
    
3.  如果 `INMEMORY` 对象被修改，那么备用数据库会像在主数据库上一样，使被修改的行失效，并使用[事务日志（transaction journal）](glossary.zh.md)和[快照元数据单元（SMU）](glossary.zh.md)跟踪这些更改。
    

重新填充（repopulation）机制在备用数据库中的工作方式与在主数据库中相同。当对象上发生的 DML 达到内部阈值时，备用数据库会重新填充 IM 列存储中的该对象。

> 另请参阅：
> 
> -   “[关于 IM 列存储的重新填充](repopulation-and-dml.zh.md)”
>     
> -   “[关于连接组（join group）](optimizing-queries-with-join-groups.zh.md)”
>     
> -   [Oracle Data Guard 概念与管理](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-00B72AF1-0453-4FBD-901F-A3764631BE1F) 以进一步了解多实例重做应用（multi-instance redo apply）

## 13.1.3 Active Data Guard 中的 In-Memory 限制

大多数 In-Memory 功能在 Active Data Guard 中都受支持。

备用数据库不支持以下 In-Memory 功能：

-   IM 快速启动（FastStart）
    
-   连接组（join group）
    
-   IM 表达式捕获
    
-   热图（Heat Map）（仅反映主数据库的情况）
    

对于 Active Data Guard 备用数据库上的 IM 列存储，支持 Data Guard 多实例重做应用（Multi-Instance Redo Apply），但仅当初始化参数 `ENABLE_IMC_WITH_MIRA` 设置为 `TRUE` 时才支持。默认情况下，`ENABLE_IMC_WITH_MIRA` 为 `FALSE`。

> 另请参阅：
> 
> [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN-GUID-124E6841-C552-4DA8-96D4-83CE16B6B6AB) 以进一步了解 `ENABLE_IMC_WITH_MIRA`

# 13.2 在 Oracle Active Data Guard 环境中配置 IM 列存储

在 Oracle Active Data Guard 中配置 IM 列存储需要设置 `INMEMORY_SIZE`，并为要填充的对象适当设置 `INMEMORY` 属性。

本任务假定您已了解 Oracle Active Data Guard 的概念和操作过程。

前提条件

您必须满足以下要求：

-   备用数据库必须运行在 Oracle 工程系统上或 Oracle 云平台即服务中。
    
-   `COMPATIBLE` 初始化参数必须为 `12.2.0` 或更高版本。
    
-   要在每个数据库中填充不同的对象，请配置相应的服务。
    

要在 Oracle Active Data Guard 环境中配置 IM 列存储：

1.  在将包含 IM 列存储的数据库实例上设置 `INMEMORY_SIZE` 初始化参数。
    
    请遵循以下准则：
    
    -   要在主数据库和备用数据库上配置 IM 列存储，请在这两个数据库实例上都设置 `INMEMORY_SIZE`。
        
    -   要仅在备用数据库上配置 IM 列存储，请在备用数据库实例上设置 `INMEMORY_SIZE`。
        
2.  确保备用数据库实例上的 `INMEMORY_ADG_ENABLED` 初始化参数设置为 `TRUE`（默认值）。
    
3.  （可选）如果要在使用 IM 列存储时启用多实例重做应用，请将 `ENABLE_IMC_WITH_MIRA` 初始化参数设置为 `TRUE`。
4.  在主数据库上执行带 `INMEMORY` 属性的 DDL 语句。
    
    该任务取决于 IM 列存储所在的位置，以及您希望对象填充到哪些 IM 列存储中：
    
    -   要仅在备用数据库上填充对象，请使用指定仅在备用数据库上运行的有效的服务的 `DISTRIBUTE FOR SERVICE` 子句来设置 `INMEMORY` 属性。
        
        在重做传输期间，备用数据库会从主数据库接收此 DDL 语句。填充会以正常方式在备用数据库上发生。例如，如果 `sales` 具有 `INMEMORY` 属性且优先级为 `NONE`，那么该表必须经过全表扫描才会发生填充。
        
    -   要仅在主数据库上填充对象，请使用指定仅在主数据库上运行的有效的服务的 `DISTRIBUTE FOR SERVICE` 子句来设置 `INMEMORY` 属性。
        
    -   要在主数据库和备用数据库上都填充对象，请执行以下操作之一：
        
        -   不设置 `DISTRIBUTE FOR SERVICE` 子句。
            
        -   设置 `DISTRIBUTE FOR SERVICE servicename`，其中 `servicename` 是同时运行在主数据库和备用数据库上的服务。
            
        -   设置 `DISTRIBUTE FOR SERVICE DEFAULT`，使对象有资格在通过 `PARALLEL_INSTANCE_GROUP` 初始化参数指定的所有实例上进行填充。
            
        -   设置 `DISTRIBUTE FOR SERVICE ALL`，使对象有资格在所有实例上进行填充，而不论 `PARALLEL_INSTANCE_GROUP` 初始化参数的设置如何。
            
        
        对象的填充会根据优先级设置发生在主数据库或备用数据库上。例如，如果备用数据库上的 `sales` 的优先级为 `NONE`，那么触发对 `sales` 进行全表扫描的备用数据库查询会在备用 IM 列存储中填充该表。
        
        > 注：
        > 
        > 在备用数据库上对 `sales` 进行全表扫描不会在主数据库的 IM 列存储中填充该表。
        

> 另请参阅：
> 
> -   “[内存填充的优先级](populating-objects-in-memory.zh.md)”
>     
> -   [Oracle Data Guard 概念与管理](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SBYDB-GUID-9796284E-DF94-4F88-8CF6-7F966830D3AA)
>     
> -   [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF-GUID-F9CE0CC3-13AE-4744-A43C-EAC7A71AAAB6) 以进一步了解 `DISTRIBUTE FOR SERVICE` 子句
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN10348) 以了解有关 `INMEMORY_SIZE`、`INMEMORY_ADG_ENABLED` 和 `ENABLE_IMC_WITH_MIRA` 初始化参数的更多信息
