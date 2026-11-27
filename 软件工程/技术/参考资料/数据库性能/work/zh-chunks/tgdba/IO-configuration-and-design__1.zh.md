### 将重做日志移动到独立的磁盘

在高更新频率的 OLTP 系统中，重做日志是写入密集型的。将重做日志文件移动到与其他磁盘以及归档重做日志文件相分离的磁盘上，具有以下好处：

-   重做日志的写入以尽可能高的速率执行。因此，事务处理性能达到最佳状态。
    
-   重做日志的写入不会受到任何其他 I/O 的干扰。
    

重做日志所需的磁盘数量主要由重做日志大小决定，与当前技术的磁盘容量相比，重做日志通常很小。通常，两个磁盘的配置（为容错考虑可能镜像为四个磁盘）就足够了。特别是，通过让重做日志文件在两个磁盘上交替存放，将重做日志信息写入一个文件不会干扰读取已完成的用于归档的重做日志。

## Oracle 托管文件（Oracle Managed Files）

当文件系统可以容纳所有 Oracle 数据库数据时，使用 Oracle 托管文件（Oracle Managed Files）可以简化数据库管理。Oracle 数据库在内部使用标准的文件系统接口，根据需要为表空间、临时文件、联机日志和控制文件创建和删除文件。管理员只需指定用于特定类型文件的文件系统目录。您可以为数据文件指定一个默认位置，并为控制文件和联机重做日志文件指定最多五个多路复用（multiplexed）位置。

Oracle 数据库确保创建唯一的文件，并在不再需要时将其删除。这减少了因管理员指定错误文件而导致的损坏，减少了过时文件占用的磁盘空间浪费，并简化了测试和开发数据库的创建。它还使可移植第三方工具的开发更加容易，因为无需在 SQL 脚本中放置操作系统特定的文件名。

新文件可以作为 Oracle 托管文件创建，而旧文件则按旧方式管理。因此，一个数据库可以混合使用 Oracle 托管文件和用户管理的文件。

> 注意：
> 
> Oracle 托管文件不能与裸设备（raw device）一起使用。

在调优 Oracle 托管文件时，应考虑以下几点：

-   由于 Oracle 托管文件需要使用文件系统，DBA 将放弃对数据布局方式的控制。因此，正确配置文件系统非常重要。
    
-   在支持条带化（striping）的 LVM（逻辑卷管理器）之上为 Oracle 托管文件构建文件系统。为实现负载均衡和提高吞吐量，对文件系统中的磁盘进行条带化。
    
-   如果在支持动态扩展逻辑卷的 LVM 上使用，Oracle 托管文件效果最佳。否则，请尽可能配置大的逻辑卷。
    
-   如果文件系统提供大型可扩展文件，Oracle 托管文件效果最佳。
    
    > 另请参阅：
    > 
    > [Oracle Database Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN-GUID-4A3C4616-0D81-4BBA-8EAD-FCAA8AD5C15A) 以获取有关使用 Oracle 托管文件的详细信息
    

## 选择数据块大小

对于大多数系统而言，8 KB 的块大小是最佳选择。但是，OLTP 系统偶尔会使用较小的块大小，而决策支持系统（DSS）偶尔会使用较大的块大小。本节讨论为获得最佳性能而选择数据库块大小时的注意事项，并包含以下主题：

-   [读取](IO-configuration-and-design.zh.md)
    
-   [写入](IO-configuration-and-design.zh.md)
    
-   [块大小的优点和缺点](IO-configuration-and-design.zh.md)
    

> 注意：
> 
> 由于可管理性问题，不建议在单个数据库实例中使用多种块大小。

### 读取

无论数据的大小如何，目标都是尽量减少检索所需数据所需的读取次数。

-   如果行很小且访问以随机为主，则选择较小的块大小。
    
-   如果行很小且访问以顺序为主，则选择较大的块大小。
    
-   如果行很小且访问既包含随机又包含顺序，则选择较大的块大小可能更有效。
    
-   如果行较大，例如包含大对象（LOB）数据的行，则选择较大的块大小。
    

### 写入

对于高并发 OLTP 系统，在使用较大的块大小时，请考虑为 `INITRANS`、`MAXTRANS` 和 `FREELISTS` 设置适当的值。这些参数会影响块内允许的更新并发程度。但是，使用自动段空间管理（automatic segment-space management）时，您无需指定 `FREELISTS` 的值。

如果您不确定选择哪种块大小，那么对于大多数处理大量事务的系统，请尝试使用 8 KB 的数据库块大小。这是一个很好的折中方案，通常很有效。只有处理 LOB 数据的系统才需要超过 8 KB 的块大小。

> 另请参阅：
> 
> 有关您平台上最小和最大块大小的信息，请参阅适用于您操作系统的 Oracle Database 安装文档

### 块大小的优点和缺点

[表 17-3](IO-configuration-and-design.zh.md) 列出了不同块大小的优点和缺点。

表 17-3 块大小的优点和缺点

| 块大小 | 优点                                                                                                                                                                                                                              | 缺点                                                                                                                                                                                                                                                                                                                                                            |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 较小    | 适合大量随机访问的小行。可减少块争用（block contention）。                                                                                                                                                               | 由于元数据（即块头）的存在，空间开销相对较大。不建议用于大行。每个块中可能只能存储很少的行，或者更糟的是，如果单行无法放入一个块中，则会发生行链接（row chaining），                                                                                                                               |
| 较大     | 开销较低，因此有更多空间存储数据。允许通过单次 I/O 将多行读入缓冲区缓存（buffer cache）（取决于行大小和块大小）。适合顺序访问或非常大的行（如 LOB 数据）。 | 如果您对小块进行随机访问且块大小较大，则会浪费缓冲区缓存中的空间。例如，使用 8 KB 的块大小和 50 字节的行大小，在进行随机访问时，您会在缓冲区缓存中浪费 7,950 字节。不适用于 OLTP 环境中使用的索引块，因为它们会增加索引叶块（leaf block）上的块争用。 |

# 数据库内部的 I/O 校准

Oracle 数据库的 I/O 校准（I/O calibration）功能使您能够评估存储子系统的性能，并确定 I/O 性能问题是由数据库还是存储子系统引起的。与其他按顺序发出 I/O 的外部 I/O 校准工具不同，Oracle 数据库的 I/O 校准功能使用 Oracle 数据文件随机发出 I/O 来访问存储介质，产生的结果更接近数据库的实际性能。

本节介绍如何使用 Oracle 数据库的 I/O 校准功能，并包含以下主题：

-   [I/O 校准的先决条件](IO-configuration-and-design.zh.md)
    
-   [运行 I/O 校准](IO-configuration-and-design.zh.md)
    

Oracle 数据库还提供 Orion（一种 I/O 校准工具）。Orion 是一种无需安装 Oracle 或创建数据库即可预测 Oracle 数据库性能的工具。与其他 I/O 校准工具不同，Oracle Orion 是专门为使用与 Oracle 相同的 I/O 软件栈来模拟 Oracle 数据库 I/O 工作负载而设计的。Orion 还可以模拟由 Oracle 自动存储管理（Automatic Storage Management，ASM）执行的条带化的效果。有关详细信息，请参阅"[使用 Oracle Orion 校准工具进行 I/O 校准](IO-configuration-and-design.zh.md)"。

## I/O 校准的先决条件

在运行 I/O 校准之前，请确保满足以下要求：

-   必须授予用户 `SYSDBA` 权限
    
-   必须将 `timed_statistics` 设置为 `TRUE`
    
-   必须启用异步 I/O（asynchronous I/O）
    
    使用文件系统时，可以通过将 `FILESYSTEMIO_OPTIONS` 初始化参数设置为 `SETALL` 来启用异步 I/O。
    
-   通过运行以下查询，确保数据文件已启用异步 I/O：
    
    ```
    COL NAME FORMAT A50
    SELECT NAME,ASYNCH_IO FROM V$DATAFILE F,V$IOSTAT_FILE I
    WHERE  F.FILE#=I.FILE_NO
    AND    FILETYPE_NAME='Data File';
    ```
    

此外，一个数据库实例一次只能执行一次校准。

## 运行 I/O 校准

通过使用 `DBMS_RESOURCE_MANAGER`.`CALIBRATE_IO` 过程可以访问 Oracle 数据库的 I/O 校准功能。该过程向数据库文件发出由 1 MB 随机 I/O 组成的高强度只读 I/O 工作负载，以确定存储子系统可以维持的最大 IOPS（每秒 I/O 请求数）和 MBPS（每秒 I/O 兆字节数）。

I/O 校准分两个步骤进行：

-   在使用 `DBMS_RESOURCE_MANAGER`.`CALIBRATE_IO` 过程进行 I/O 校准的第一步中，该过程向所有数据库实例的所有数据文件发出随机数据库块大小的读取（默认 8 KB）。此步骤通过输出参数 `max_iops` 提供数据库可以维持的最大 IOPS。`max_iops` 值对于 OLTP 数据库是一个重要的指标。输出参数 `actual_latency` 提供此工作负载的平均延迟。当您需要特定的目标延迟时，可以通过输入参数 `max_latency`（指定数据库块大小 I/O 请求的最大可容忍延迟（以毫秒为单位））来指定目标延迟。
    
-   使用 `DBMS_RESOURCE_MANAGER`.`CALIBRATE_IO` 过程进行校准的第二步向所有数据库实例的所有数据文件发出随机的 1 MB 读取。第二步产生输出参数 `max_mbps`，该参数指定数据库可以维持的最大 I/O MBPS。此步骤为数据仓库提供了一个重要的指标。
    

如果用户提供 `num_physical_disks` 输入参数（该参数指定数据库存储系统中物理磁盘的大致数量），校准运行效率会更高。

由于运行 I/O 工作负载会产生开销，因此只应在数据库空闲时或在非高峰时段执行 I/O 校准，以尽量减少 I/O 工作负载对正常数据库工作负载的影响。

要运行 I/O 校准并评估 Oracle 数据库所用存储子系统的 I/O 能力，请使用 `DBMS_RESOURCE_MANAGER`.`CALIBRATE_IO` 过程：

```
SET SERVEROUTPUT ON
DECLARE
  lat  NUMBER;
  iops INTEGER;
  mbps INTEGER;
BEGIN
-- DBMS_RESOURCE_MANAGER.CALIBRATE_IO (<DISKS>, <MAX_LATENCY>, iops, mbps, lat);
   DBMS_RESOURCE_MANAGER.CALIBRATE_IO (2, 10, iops, mbps, lat);
 
end;
/
```

在运行 `DBMS_RESOURCE_MANAGER`.`CALIBRATE_IO` 过程时，请考虑以下事项：

-   在使用同一存储子系统的数据库上，一次只能运行一次校准。如果您在使用同一存储子系统的不同数据库上同时运行校准，校准将失败。
    
-   将数据库置于静默（quiesce）状态，以尽量减少实例上的 I/O。
    
-   对于 Oracle 真实应用集群（Oracle RAC）配置，请确保所有实例均已打开，以便跨节点校准存储子系统。
    
-   对于 Oracle 真实应用集群（Oracle RAC）数据库，工作负载由所有实例同时产生。
    
-   `num_physical_disks` 输入参数是可选的。通过将 `num_physical_disks` 参数设置为数据库存储系统中物理磁盘的大致数量，校准可以更快、更准确。
    
-   在某些情况下，数据文件允许使用异步 I/O，但用于提交异步 I/O 的 I/O 子系统可能已达到上限，I/O 校准无法继续。在这种情况下，请参阅特定于平台的文档，了解如何检查系统上异步 I/O 的最大限制。
    

在 I/O 校准过程中的任何时间，您都可以在 `V$IO_CALIBRATION_STATUS` 视图中查询校准状态。I/O 校准成功完成后，您可以在 `DBA_RSRC_IO_CALIBRATE` 表中查看结果。

> 另请参阅：
> 
> -   [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS-GUID-90D0674E-6A10-41A9-ABBD-783F908502C3) 以获取有关运行 `DBMS_RESOURCE_MANAGER`.`CALIBRATE_IO` 过程的更多信息
>     
> -   Oracle Database Reference 以获取有关 [`V$IO_CALIBRATION_STATUS`](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-E7D2C4C2-7EE6-4A7F-A4EE-01686C6CF576) 视图和 [`DBA_RSRC_IO_CALIBRATE`](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-A833CB61-D035-4786-B971-F5AB67C499ED) 表的更多信息

# 使用 Oracle Orion 校准工具进行 I/O 校准

本节介绍 Oracle Orion 校准工具，并包含以下小节：

-   [Oracle Orion 校准工具简介](IO-configuration-and-design.zh.md)
    
-   [Orion 入门](IO-configuration-and-design.zh.md)
    
-   [Orion 输入文件](IO-configuration-and-design.zh.md)
    
-   [Orion 参数](IO-configuration-and-design.zh.md)
    
-   [Orion 输出文件](IO-configuration-and-design.zh.md)
    
-   [Orion 故障排除](IO-configuration-and-design.zh.md)
    

## Oracle Orion 校准工具简介

Oracle Orion 是一种无需安装 Oracle 或创建数据库即可预测 Oracle 数据库性能的工具。与其他 I/O 校准工具不同，Oracle Orion 是专门为使用与 Oracle 相同的 I/O 软件栈来模拟 Oracle 数据库 I/O 工作负载而设计的。Orion 还可以模拟由 Oracle 自动存储管理（Automatic Storage Management，ASM）执行的条带化的效果。

[表 17-4](IO-configuration-and-design.zh.md) 列出了 Orion 支持的 I/O 工作负载类型。

对于 [表 17-4](IO-configuration-and-design.zh.md) 中显示的每种工作负载类型，Orion 可以使用不同的 I/O 负载运行测试，以衡量 MBPS、IOPS 和 I/O 延迟等性能指标。负载以未完成（outstanding）异步 I/O 的数量表示。在内部，对于每个这样的负载级别，Orion 软件会以完成速度持续发出 I/O 请求，以将 I/O 负载维持在该级别。对于随机工作负载，无论使用大尺寸还是小尺寸的 I/O，负载级别都是未完成 I/O 的数量。对于大型顺序工作负载，负载级别是顺序流数量与每个流中未完成 I/O 数量的组合。在一系列负载级别下测试给定的工作负载，可以帮助您了解性能如何受负载影响。

使用 Orion 时请注意以下事项：

-   在存储空闲（或接近空闲）时运行 Orion。Orion 根据其生成的 I/O 负载来校准存储的性能；如果同时运行非 Orion 的 I/O 工作负载，Orion 将无法正确评估性能。
    
-   如果已在存储上创建数据库，则也可以使用 PL/SQL 例程 `dbms_resource_manager.calibrate_io()` 来校准存储。
    

表 17-4 Orion I/O 工作负载支持

| 工作负载             | 说明                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 小随机 I/O     | OLTP 应用程序通常会产生大小相当于数据库块大小（通常为 8 KB）的随机读取和写入。此类应用程序通常关心每秒 I/O 数（IOPS）的吞吐量以及每个请求的平均延迟（I/O 周转时间）。这些参数转化为应用程序层的事务速率和事务周转时间。Orion 以给定的读写百分比、给定的 I/O 大小和给定的未完成 I/O 数量来模拟随机 I/O 工作负载。在此 Orion 工作负载模拟中，I/O 分布到所有磁盘上。 |
| 大顺序 I/O | 数据仓库应用程序、数据加载、备份和还原会产生由多个未完成的 1 MB I/O 组成的顺序读写流。此类应用程序处理大量数据（例如整个表或整个数据库），通常关心以每秒兆字节数（MBPS）为单位的整体数据吞吐量。Orion 可以模拟给定数量的具有给定 I/O 大小和给定未完成 I/O 数量的顺序读取或写入流。在测试顺序流时，Orion 可以选择模拟 Oracle 自动存储管理的条带化。                                   |
| 大随机 I/O     | 顺序流通常与其他数据库流量并发地访问磁盘。通过条带化，顺序流会分布到多个磁盘上。因此，在磁盘级别，多个顺序流被视为随机的 1 MB I/O。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 混合工作负载      | Orion 可以模拟两个同时进行的工作负载：小随机 I/O 以及大顺序 I/O 或大随机 I/O。此工作负载类型使您能够模拟例如由 8 KB 随机读写组成的 OLTP 工作负载与由四个 1 MB I/O 顺序读取流组成的备份工作负载同时运行的情况。                                                                                                                                                                                                                                                                                                                                                                                                                  |

每个 Orion 数据点都是针对特定大小 I/O 负载组合并持续一定时间的测试。一次 Orion 测试由多个数据点测试组成。这些数据点测试可以表示为二维矩阵。矩阵中的每一列表示具有相同小 I/O 负载但大 I/O 负载不同的数据点测试。每一行表示具有相同大 I/O 负载但小 I/O 负载不同的数据点测试。一次 Orion 测试可以针对单个点、单行、单列或整个矩阵。

### Orion 测试目标

您可以使用 Orion 测试任何支持异步 I/O 的基于磁盘的字符设备。Orion 已在以下类型的目标上进行了测试：

-   DAS（直接连接）存储：您可以使用 Orion 测试本地主机上一个或多个本地磁盘、卷或文件的性能。
    
-   SAN（存储区域网络）存储：Orion 可以在任何将全部或部分 SAN 存储映射为字符设备的主机上运行。这些设备可以对应于存储阵列导出的条带化或非条带化卷，或单独的磁盘，或一个或多个完整阵列。
    
-   NAS（网络附加存储）：您可以使用 Orion 测试 NAS 存储上数据文件的性能。一般来说，NAS 存储上的性能结果取决于创建和更新数据文件时的 I/O 模式。因此，在运行 Orion 之前，应适当初始化数据文件。
    

### 面向 Oracle 管理员的 Orion

Oracle 管理员可以使用 Orion 根据预期工作负载评估和比较不同的存储阵列。Oracle 管理员还可以使用 Orion 确定为预期峰值工作负载所需的最佳网络连接数、存储阵列数、存储阵列控制器数和磁盘数。

## Orion 入门

要开始使用 Orion，请执行以下操作：

1.  选择要与 Orion `–testname` 参数一起使用的测试名称。此参数为您的 Orion 运行指定唯一标识符。例如，使用测试名称 "mytest"。有关详细信息，请参阅"[Orion 参数](IO-configuration-and-design.zh.md)"。
2.  根据测试名称创建 Orion 输入文件。例如，创建一个名为 `mytest.lun` 的文件。在输入文件中列出要测试的原始卷或文件。每行添加一个卷名。不要在 `.lun` 文件中放置注释或任何其他内容。
    
    例如，Orion 输入文件可以包含以下内容：
    
    ```
    /dev/raw/raw1
    /dev/raw/raw2
    /dev/raw/raw3
    /dev/raw/raw4
    /dev/raw/raw5
    /dev/raw/raw6
    /dev/raw/raw7
    /dev/raw/raw8
    ```
    
    有关详细信息，请参阅"[Orion 输入文件](IO-configuration-and-design.zh.md)"。
    
3.  验证输入文件（例如 mytest.lun）中指定的所有卷都可以使用 `dd` 命令或其他等效的文件查看实用程序访问。例如，要进行典型的健全性检查，请在 Linux 系统上尝试以下命令：
    
    ```
    $ dd if=/dev/raw/raw1 of=/dev/null bs=32k count=1024
    ```
    
    根据您的平台，所使用的文件查看实用程序及其界面可能有所不同。
    
4.  验证您的平台是否安装了执行异步 I/O 所需的库。Orion 测试完全依赖于异步 I/O。在 Linux 和 Solaris 上，`libaio` 库必须位于标准 `lib` 目录中，或者可以通过 shell 环境的库路径变量（通常为 `LD_LIBRARY_PATH` 或 `LIBPATH`，具体取决于您的 shell）访问。Windows 具有内置的异步 I/O 库，因此此问题不适用。
5.  作为 Orion 的首次测试，使用带有 `oltp` 或 `dss` 选项的 `–run`。如果数据库主要用于 OLTP，则使用 `–run oltp`。如果数据库主要用于数据仓库或分析，则使用 `–run dss`。
    
    例如，使用以下命令以默认输入文件名 `orion.lun` 运行类似 OLTP 的工作负载：
    
    ```
    $ ./orion -run oltp
    ```
    
    Orion 生成的 I/O 负载级别会考虑正在测试（或通过 `–num_disks` 参数指定）的磁盘主轴数量。请注意，主轴数量可能与输入文件中指定的卷数量相关，也可能不相关，具体取决于这些卷的映射方式。
    
6.  小节"[Orion 输出文件](IO-configuration-and-design.zh.md)"提供了显示 Orion 输出文件的示例结果。使用示例文件 `mytest_summary.txt` 是验证输入参数和分析输出的良好起点。示例文件 `mytest_*.csv` 包含多项 I/O 性能指标的逗号分隔值。
