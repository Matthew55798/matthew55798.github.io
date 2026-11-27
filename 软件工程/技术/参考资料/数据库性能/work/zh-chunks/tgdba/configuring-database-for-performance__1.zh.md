## 使用调度器专用视图识别并减少争用

以下视图提供调度器（dispatcher）性能统计信息：

-   `V$DISPATCHER`：有关调度器进程的常规信息
    
-   `V$DISPATCHER_RATE`：调度器处理统计信息
    

`V$DISPATCHER_RATE` 视图包含若干类别的当前、平均和最大调度器统计信息。前缀为 `CUR_` 的统计信息是当前样本的统计信息。前缀为 `AVG_` 的统计信息是统计信息收集期开始后的平均值。前缀为 `MAX_` 的统计信息是统计信息收集开始后这些类别的最大值。

要评估调度器性能，请查询 `V$DISPATCHER_RATE` 视图，并将当前值与最大值进行比较。如果您当前系统的吞吐量提供了足够的响应时间，并且该视图中的当前值接近平均值且小于最大值，那么您的共享服务器（shared server）环境可能已得到最优调整。

如果当前值和平均值明显小于最大值，则考虑减少调度器数量。反之，如果当前值和平均值接近最大值，则可能需要添加更多调度器。一般原则是在系统使用高峰和低谷时段都检查 `V$DISPATCHER_RATE` 统计信息。确定共享服务器负载模式后，相应地调整参数。

如有必要，您还可以通过运行系统压力测试并定期轮询 `V$DISPATCHER_RATE` 统计信息来模拟处理负载。对这些统计信息的正确解读因平台而异。不同类型的应用程序也可能导致 `V$DISPATCHER_RATE` 中记录的统计值出现显著变化。

> 另请参阅：
> 
> -   [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN30063) 了解有关 `V$DISPATCHER` 和 `V$DISPATCHER_RATE` 视图的详细信息

减少调度器进程的争用

为减少争用，请考虑以下几点：

-   添加调度器进程
    
    调度器进程的总数受初始化参数 `MAX_DISPATCHERS` 值的限制。在添加调度器进程之前，您可能需要增大此值。
    
-   启用连接池（connection pooling）
    
    当系统负载增加且调度器吞吐量达到最大化时，立即添加更多调度器不一定是个好主意。相反，请考虑配置调度器，通过连接池支持更多用户。
    
-   启用会话多路复用（Session Multiplexing）
    
    连接管理器进程使用多路复用（multiplexing）来建立和维护从多个用户到各个调度器的网络会话。例如，多个用户进程可以通过连接管理器进程的单个连接连接到同一个调度器。会话多路复用很有用，因为它可以最大化利用调度器进程的连接。多路复用还可用于在调度器之间复用数据库链接（database link）会话。
    
    > 另请参阅：
    > 
    > -   [Oracle Database Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN005) 了解如何配置调度器进程
    >     
    > -   [Oracle Database Net Services Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=NETAG012) 了解如何配置连接池
    >     
    > -   [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN10049) 了解有关 `DISPATCHERS` 和 `MAX_DISPATCHERS` 初始化参数的信息
    

## 识别共享服务器的争用

请求队列中持续增长的等待时间表明共享服务器存在争用。要检查等待时间数据，请使用动态性能视图（dynamic performance view）`V$QUEUE`。该视图包含显示共享服务器请求队列活动的统计信息。默认情况下，此视图仅对用户 `SYS` 以及具有 `SELECT` `ANY` `TABLE` 系统权限的其他用户（如 `SYSTEM`）可用。[表 4-3](configuring-database-for-performance.zh.md) 列出了显示请求等待时间和队列中请求数的列。

表 4-3 V$QUEUE 中的等待时间和请求列

| 列       | 说明                                                                             |
| -------- | -------------------------------------------------------------------------------- |
| `WAIT`   | 显示所有曾经在队列中的请求的总等待时间（以百分之一秒为单位）                     |
| `TOTALQ` | 显示所有曾经在队列中的请求的总数                                                 |

在应用程序运行期间，偶尔发出以下 SQL 语句来监视这些统计信息：

```
SELECT DECODE(TOTALQ, 0, 'No Requests',
   WAIT/TOTALQ || ' HUNDREDTHS OF SECONDS') "AVERAGE WAIT TIME PER REQUESTS"
  FROM V$QUEUE
 WHERE TYPE = 'COMMON';
```

此查询返回的计算结果显示以下内容：

```
AVERAGE WAIT TIME PER REQUEST
-----------------------------
.090909 HUNDREDTHS OF SECONDS
```

从结果可以看出，请求在处理之前平均在队列中等待 0.09 百分之一秒。

您还可以通过发出以下查询来确定当前正在运行的共享服务器数量：

```
SELECT COUNT(*) "Shared Server Processes"
  FROM V$SHARED_SERVER
 WHERE STATUS != 'QUIT';
```

此查询的结果可能如下所示：

```
Shared Server Processes
-----------------------
10
```

如果您检测到共享服务器存在资源争用，那么首先通过检查共享池（shared pool）和大型池（large pool）来确认这不是内存争用问题。如果性能仍然不佳，那么您可能需要创建更多资源以减少共享服务器进程争用。为此，您可以修改可选的服务器进程初始化参数：

-   `MAX_DISPATCHERS`
    
-   `MAX_SHARED_SERVERS`
    
-   `DISPATCHERS`
    
-   `SHARED_SERVERS`
    
    > 另请参阅：
    > 
    > [Oracle Database Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN005) 了解如何设置共享服务器进程初始化参数
    

# 预派生进程（Prespawned Processes）改善客户端连接性能

当启用专用代理连接模式（dedicated broker connection mode）或线程执行模式（threaded execution mode）时，Oracle Database 会预派生（prespawn）服务器进程池。在这种情况下，每当客户端请求数据库连接时，它都会从进程池中获得与现有服务器进程的专用连接，从而提高了客户端连接的效率。

`V$PROCESS_POOL` 视图显示有关这些服务器进程池的信息，您可以使用 `DBMS_PROCESS` 包管理这些池。

> 另请参阅：
> 
> -   [Oracle Database Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN-GUID-22936BCB-87C5-492C-A533-EDC165B88B9A) 了解有关在 Oracle Database 中管理预派生进程的更多信息
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS-GUID-3D1BA173-E9E8-4177-998A-A10D76B5BCAE) 了解有关 `DBMS_PROCESS` 包的信息
