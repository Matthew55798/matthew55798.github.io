## 12.1.4 Oracle RAC 中的快速启动（FastStart）区域

FastStart 区域在所有 Oracle RAC 节点之间共享。此特性可在整个集群中实现最大程度的共享和重用。

FastStart 区域中只驻留一个 IMCU（内存压缩单元）副本。例如，如果在四节点集群中为某个对象指定了 `DUPLICATE ALL`，则内存列存储（IM 列存储）中将存在该对象的四个副本。但是，数据库只将其中一个副本保存到 FastStart 区域。

Oracle RAC 集群中的任何数据库实例都可以使用 FastStart 区域中的 IMCU。此特性可改善 Oracle RAC 环境中实例重启的性能。

例如，`sales` 表可能包含三个分区：`sales_2014`、`sales_2015` 和 `sales_2016`，每个分区在不同的实例中填充。如果发生实例故障，导致其中一个实例无法重启，则只要 IM 列存储中有足够的可用空间，幸存的实例就可以读取之前在无法访问的实例中填充的 IMCU。因此，`sales` 表的全部分区都可供应用程序使用。

> 另请参阅：
> 
> -   "[Oracle RAC 中的快速启动（FastStart）区域](deploying-in-memory-in-oracle-rac.zh.md)"
>     
> -   要详细了解 `DUPLICATE ALL` 子句，请参阅 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF56953)

# 12.2 在 Oracle RAC 中配置内存服务（In-Memory Services）

服务（service）表示一组实例。在 Oracle RAC 中，您可以使用服务将连接或应用程序定向到集群中的部分节点。

> 另请参阅：
> 
> 要详细了解 Oracle RAC 中的服务，请参阅 [Oracle Real Application Clusters Administration and Deployment Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-4CC2D344-02D6-40E7-85B6-BB3AA7D6461A)

## 12.2.1 实例级服务控制

在 Oracle RAC 中，IM 列存储的填充和访问必须并行进行，以便任何数据库实例都可以访问所有 IM 列存储。

`PARALLEL_INSTANCE_GROUP` 初始化参数将并行查询操作限制在指定的服务内。例如，如果集群中四个数据库实例中的三个拥有 IM 列存储，则可以创建一个名为 `dbmperf` 的服务，并使用 `PARALLEL_INSTANCE_GROUP` 将这三个实例分配给该服务。然后，您可以将所有客户端连接限制为使用 `dbmperf` 服务。并行操作只会在服务中定义的实例上生成并行执行进程。

图 12-8 将部分实例分配给服务

![alt=图 12-8 的说明如下](.img/inmem_inmem_3v_018.png)  
[“图 12-8 将部分实例分配给服务”的说明](img_text/inmem_3v_018.zh.md)

> 另请参阅：
> 
> 要详细了解 `PARALLEL_INSTANCE_GROUP` 初始化参数，请参阅 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-F568ECFA-1796-494A-8F45-F888F69032E4)

## 12.2.2 对象级服务控制

对于单个对象，`INMEMORY ... DISTRIBUTE` 子句包含一个 `FOR SERVICE` 子子句，可将填充限制在此服务可以运行的数据库实例上。

`PARALLEL_INSTANCE_GROUP` 初始化参数在服务级别控制段，其中服务表示一个或多个实例。相比之下，`INMEMORY ... DISTRIBUTE FOR SERVICE` 在段级别控制分布。例如，您可以将某个 `INMEMORY` 对象配置为仅在实例 1 的 IM 列存储中填充，或仅在实例 2 的 IM 列存储中填充，或在两个实例中都填充。

`DISTRIBUTE FOR SERVICE` 的选项包括：

-   `DEFAULT` - 如果设置了 `PARALLEL_INSTANCE_GROUP`，则该对象将在 `PARALLEL_INSTANCE_GROUP` 中指定的所有拥有 IM 列存储的数据库实例中填充。如果未设置 `PARALLEL_INSTANCE_GROUP`，则该对象将在所有拥有 IM 列存储的实例中填充。
    
    指定 `FOR SERVICE` 等同于指定 `FOR SERVICE DEFAULT`。
    
-   `ALL` - 数据库将在所有拥有 IM 列存储的实例中填充该对象。
    
    > 注：
    > 
    > 如果未设置 `PARALLEL_INSTANCE_GROUP`，则 `DEFAULT` 和 `ALL` 在功能上是等效的。
    
-   service\_name - 作为其职责的一部分，IMCO（内存协调器）会触发将该对象从分配给先前服务的数据库实例中移除，并将其填充到分配给新服务的实例中。
    
    在重新分布段时，数据库只执行必要的最少工作。例如，服务 `dbmperf` 分配给实例 1 和实例 2。`sales` 分区在实例 1 和实例 2 之间均匀分布。您将实例 3 添加到此服务中。数据库只在实例 3 中填充 IMCU，然后在需要均匀分布时将其从实例 1 或实例 2 中移除。某些 IMCU 保留在其原始位置。
    
-   `NONE` - IMCO 将从当前指定的服务的 IM 列存储中移除该对象。
    

如果对象的 `PRIORITY` 值不是 `NONE`，则在 DDL 执行或服务启动后的下一个 IMCO 周期中，Wnnn 进程将填充该对象。但是，如果对象的 `PRIORITY` 设置为 `NONE`，则该对象只会在全表扫描期间被填充。该扫描会在表所指定服务处于活动状态且未被阻塞的所有数据库实例上触发内存填充（In-Memory population）。请注意，此服务可能与发出扫描的服务不同。

如果用于内存填充的服务停止，则数据库将从此服务所表示的 IM 列存储中移除该段。在这方面，停止服务就像关闭实例一样。此对象的 `INMEMORY` 属性不会改变。如果服务重新启动，则数据库将根据其 `INMEMORY` 属性填充该对象。要从 IM 列存储中移除对象，请在 DDL 语句中指定 `NO INMEMORY`。

您可以将 `DUPLICATE` 与 `DISTRIBUTE FOR SERVICE` 结合使用。例如，您可以为服务 `dbmperf` 指定对象使用 `DUPLICATE ALL`，该服务被分配给四个节点中的三个。在这种情况下，这三个节点中每个节点上的 IM 列存储都拥有该对象的一个副本。

> 另请参阅：
> 
> -   "[内存填充的优先级](populating-objects-in-memory.zh.md)"
>     
> -   要详细了解 `DISTRIBUTE FOR SERVICE` 子子句，请参阅 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF-GUID-F9CE0CC3-13AE-4744-A43C-EAC7A71AAAB6)

## 12.2.3 服务对 Oracle RAC 中数据库内存（Database In-Memory）的益处

服务与 `DUPLICATE` 的组合使您能够控制节点访问和内存填充。

服务的益处包括以下各项：

-   滚动补丁和升级
    
    假设您设置了一个 Oracle RAC 服务，用于将客户端查询定向到包含 IM 列存储的实例。如果使用 `DUPLICATE` 子句，则可以有选择地移除实例而不影响查询响应时间。此方法假定服务中的其他实例上存在足够的资源来处理被移除实例的工作负载。
    
    例如，在四节点集群中，您可以依次移除每个节点、为其打补丁，然后使其重新可用。根据您使用的是 `DUPLICATE` 还是 `DUPLICATE ALL` 子句，临时不可访问节点的 IMCU 至少可以在另一个节点上获得。因此，应用程序对列式数据的访问不会中断。
    
-   应用程序亲和性
    
    您可以根据服务名称将应用程序访问限制到单个节点。例如，服务 `dbmperf1` 限制为节点 1，服务 `dbmperf2` 限制为节点 2，依此类推。当应用程序连接到特定服务并提交并行查询时，该查询使用属于同一服务的节点上的进程。例如，连接到服务 `dbmperf1` 的应用程序只使用节点 1 上的进程。
    
    应用程序可以在 Oracle RAC 数据库中独立共存并访问列式数据。每个节点中可以填充完全不同的对象。例如，您可以将 HR 应用程序定向到服务 `dbmperf1`，将销售历史应用程序定向到服务 `dbmperf2`。
    

> 另请参阅：
> 
> -   "[关于手动启用对象进行内存填充](populating-objects-in-memory.zh.md)"
>     
> -   有关 `DUPLICATE` 的语义，请参阅 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF-GUID-F9CE0CC3-13AE-4744-A43C-EAC7A71AAAB6)

## 12.2.4 为部分节点配置内存服务：示例

本任务说明如何将内存服务分配给 Oracle RAC 数据库中的部分节点。

目标如下：

-   在 RAC 数据库的部分节点上创建 IM 列存储
    
-   定义一个服务，只允许访问拥有 IM 列存储的节点
    

假设

本任务假定以下条件：

-   名为 `dbmm` 的 Oracle RAC 数据库有四个实例：`dbm1`、`dbm2`、`dbm3` 和 `dbm4`。请参阅“[图 12-8](deploying-in-memory-in-oracle-rac.zh.md)”。
    
-   除 `dbm4` 之外的所有实例都将 `INMEMORY_SIZE` 设置为非零值。
    
-   您想要添加一个名为 `dbmperf` 的服务，并将其分配给拥有 IM 列存储的三个节点。
    
-   您想要在附加到该服务的 IM 列存储中填充 `sales` 表。
    

要为部分节点配置内存服务，请执行以下步骤：

1.  创建表示运行 IM 列存储的三个节点的服务。
    
    在操作系统命令行上，使用 `srvctl` 命令，格式如下：
    
    ```
    srvctl add service -db db_name –s service_name
      -preferred "instance_names"
    ```
    
    例如，输入以下命令：
    
    ```
    srvctl add service –db dbmm –s dbmperf –preferred "dbm1, dbm2, dbm3"
    ```
    
2.  启动服务。
    
    例如，要启动 `dbmperf` 服务，请使用以下命令：
    
    ```
    srvctl start service -db dbmm -service "dbmperf"
    ```
    
3.  为到该服务的连接创建网络服务名。
    
    例如，按如下方式更新 `tnsnames.ora` 文件：
    
    ```
    DBMPERF = 
      (DESCRIPTION = 
         (ADDRESS = 
           (PROTOCOL = TCP)
           (HOST = host_name)
           (PORT = listener_port))
         (CONNECT_DATA =
           (SERVER = DEDICATED)
           (SERVICE_NAME = DBMPERF)
         ) 
      )
    ```
    
4.  使用 `DISTRIBUTE FOR SERVICE` 子子句，将 `INMEMORY` 属性分配给您打算填充的表。
    
    例如，按如下方式更改 `sales`：
    
    ```
    ALTER TABLE sales INMEMORY DISTRIBUTE FOR SERVICE "dbmperf";
    ```
    
    前面的语句为 `sales` 表使用了默认的 `PRIORITY` 设置 `NONE`。因此，此表的填充是按需进行的，而不是自动进行的。
    
5.  要填充 `sales` 表，请连接到 `dbmperf` 服务，然后对该表发起全表扫描。
    
    例如，通过按如下方式查询 `sales` 来强制进行全表扫描：
    
    ```
    SELECT /*+ FULL(s) */ COUNT(*) FROM sales s;
    ```
    

> 另请参阅：
> 
> -   要详细了解 `ALTER TABLE` 的 `INMEMORY DISTRIBUTE FOR SERVICE` 子句，请参阅 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF56768)
>     
> -   要详细了解 `srvctl` 实用程序，请参阅 [Oracle Database Administrator's Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-5832E064-85C6-453C-B932-99700B1732A9)
>     
> -   要详细了解网络服务名，请参阅 [Oracle Database Net Services Administrator's Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-4A41F877-7839-4241-B13E-0A3839A102C5)
