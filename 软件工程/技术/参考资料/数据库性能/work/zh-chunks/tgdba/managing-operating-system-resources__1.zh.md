### 检查内存管理

检查以下内存管理方面：

-   [分页与交换](managing-operating-system-resources.zh.md)
    
-   [过大的页表](managing-operating-system-resources.zh.md)
    

#### 分页与交换（Paging and Swapping）

使用 `V$OSSTAT` 视图、UNIX 上诸如 `sar` 或 `vmstat` 之类的实用程序，或 Windows 上的管理性能工具，来调查分页和交换的原因。

#### 过大的页表（Oversize Page Tables）

在 UNIX 上，如果处理空间变得过大，则可能导致页表变得过大。这在 Windows 系统上不是问题。

### 检查 I/O 管理

抖动（thrashing）是一个 I/O 管理问题。请确保您的工作负载能够装入内存，从而使计算机不会发生抖动（将进程换入换出内存的交换和分页）。操作系统会分配固定的时间段，在这些时间段内 CPU 资源可供您的进程使用。如果进程在每个时间段内浪费大部分时间进行检查，以确保它可以运行并确保所有必要组件都在计算机中，那么该进程可能只使用了所分配时间的 50% 来实际执行工作。

### 检查网络管理

检查客户端/服务器往返（round trip）。处理消息存在开销。当应用程序生成许多需要通过网络发送的消息时，发送消息的延迟可能导致 CPU 过载。为缓解此问题，请捆绑多条消息，而不是执行大量往返。例如，您可以使用数组插入（array insert）、数组提取（array fetch）等。

### 检查进程管理

应检查本节中讨论的几个进程管理问题。

-   调度与切换（Scheduling and Switching）
    
-   上下文切换（Context Switching）
    
-   启动新的操作系统进程
    

#### 调度与切换（Scheduling and Switching）

操作系统可能会花费过多时间调度和切换进程。请检查您使用操作系统的方式，因为可能存在使用过多进程的情况。在 Windows 系统上，不要用过多的非数据库进程使服务器过载。

#### 上下文切换（Context Switching）

由于操作系统特有的特性，您的系统可能会在上下文切换上花费大量时间。上下文切换可能代价高昂，尤其是在 SGA 很大的情况下。上下文切换在 Windows 上不是问题，因为 Windows 上每个实例只有一个进程。所有线程共享同一个页表。

Oracle Database 具有以下几个针对上下文切换的特性：

-   通知等待驱动程序（Post-wait driver）
    
    Oracle 进程必须能够通知另一个 Oracle 进程（向其发送消息），并且还必须能够等待被通知。例如，前台进程可能需要通知 LGWR，让它写出截至某个给定点的所有块，以便它可以确认提交。
    
    这种通知等待机制通常通过 UNIX 信号量（Semaphore）实现，但信号量可能占用大量资源。因此，某些平台提供了通知等待驱动程序（post-wait driver），通常是内核设备驱动程序，这是一种实现通知等待接口的轻量级方法。
    
-   内存映射系统定时器（memory-mapped system timer）
    
    Oracle Database 通常需要查询系统时间以获取计时信息。这可能会涉及操作系统调用，从而产生相对昂贵的上下文切换。某些平台实现了内存映射定时器，它使用进程虚拟地址空间内的一个地址来保存当前时间信息。从该内存映射定时器读取时间的开销低于系统调用引发上下文切换的开销。
    
-   列表 I/O（List I/O）接口：在单次调用中提交多个异步 I/O
    
    列表 I/O 是一个应用程序编程接口，它允许在单个系统调用中提交多个异步 I/O 请求，而不是通过单独的系统调用提交多个 I/O 请求。该特性的主要好处是减少所需的上下文切换次数。
    

#### 启动新的操作系统进程

启动新的操作系统进程成本很高。开发人员常常创建一个单一用途的进程，退出该进程，然后再创建一个新的进程。这种技术每次都重新创建和销毁进程，会消耗过多的 CPU，尤其是在具有较大 SGA 的应用程序中。每次都需要 CPU 来构建页表。当您钉住（pin）或锁定共享内存时，问题会更加严重，因为您必须访问每一个页。

例如，如果您有一个 1 GB 的 SGA，那么每 4 KB 可能就有一个页表项，而每个页表项可能是 8 字节。您最终可能会得到 (1 GB / 4 KB) \* 8 字节的页表项。这会变得代价高昂，因为您需要持续确保页表已加载。

## 使用 Oracle 数据库资源管理器（Oracle Database Resource Manager）管理 CPU 资源

Oracle 数据库资源管理器通过以下方式在数据库用户和应用程序之间分配和管理 CPU 资源：

-   防止 CPU 饱和
    
    如果 CPU 以 100% 运行，则可以使用 Oracle 数据库资源管理器为每个使用者组（consumer group）中的会话分配最大 CPU 量。此特性可以确保高优先级会话能够立即运行，并降低低优先级会话的 CPU 消耗。
    
-   限制使用者组的 CPU 使用
    
    您可以使用资源管理器指令 `max_utilization_limit` 对使用者组可以使用的 CPU 百分比设置硬性限制。此特性可限制低优先级会话的 CPU 消耗，并有助于为使用者组中的工作负载提供更一致的性能。
    
-   限制失控查询（runaway query）造成的损害
    
    从 Oracle Database 11g Release 2 (11.2.0.2) 开始，Oracle 数据库资源管理器可以通过限制调用的最大执行时间，或将长时间运行的查询移至较低优先级的使用者组，来限制失控查询造成的损害。
    
-   限制使用者组的并行语句活动
    
    从 Oracle Database 11g Release 2 (11.2.0.2) 开始，您可以使用资源管理器指令 `parallel_target_percentage` 来防止一个使用者组独占所有并行服务器。如果并行语句会导致超出此限制，数据库会将其排队。
    
    例如，假设并行服务器的目标数量为 64，而使用者组 `ETL` 将此指令设置为 50%。如果使用者组 `ETL` 正在使用 30 个并行服务器，并且新的并行语句需要 4 个并行服务器，则数据库将对此语句进行排队。
    

> 另请参阅：
> 
> -   [Oracle Database 管理员指南](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN027) 了解如何使用 Oracle 数据库资源管理器
>     
> -   [Oracle Database VLDB 和分区指南](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=VLDBG010) 了解如何使用并行查询

## 使用实例笼（Instance Caging）管理 CPU 资源

在单个系统上运行多个数据库实例时，这些实例会竞争 CPU 资源。一个资源密集型数据库实例可能会显著降低其他实例的性能。为避免此问题，您可以使用实例笼（instance caging）来限制每个实例可以使用的 CPU 数量。然后，Oracle 数据库资源管理器会根据您为实例设置的资源计划在各数据库会话之间分配 CPU，从而最大限度地降低实例受 CPU 限制的可能性。

> 另请参阅：
> 
> [Oracle Database 管理员指南](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN13333) 了解有关使用实例笼的信息
