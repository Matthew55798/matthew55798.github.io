要启用或禁用 IM 列存储，请为 `INMEMORY_SIZE` 初始化参数指定一个值。

# 3.1 启用 IM 列存储概述

通过设置 `INMEMORY_SIZE` 初始化参数来启用 IM 列存储大小。

默认情况下，`INMEMORY_SIZE` 设置为 `0`，这意味着 IM 列存储已禁用。要启用 IM 列存储，请在重新启动数据库实例之前，将初始化参数 `INMEMORY_SIZE` 设置为大于零的值。您可以使用 `ALTER SYSTEM` 语句动态增大 `INMEMORY_SIZE` 大小设置。

仅对于 Database In-Memory 基础级别（Base Level），您可以在任何 CDB 或 Oracle RAC 数据库的任何实例上分配最多 16 GB。

默认情况下，您必须使用针对表、表空间或物化视图的 `CREATE` 或 `ALTER` 语句中的 `INMEMORY` 子句，来指定要填充到 IM 列存储中的候选对象。

> 另请参阅：
> 
> -   [In-Memory 初始化参数](init-parameters-for-im-column-store.zh.md)
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN10348)，以了解更多有关 `INMEMORY_SIZE` 初始化参数的信息
>     
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF56871)，以获取有关 `INMEMORY` 子句的更多信息
>     
> -   [Oracle Database Licensing Information User Manual](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=DBLIC-GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87)，了解不同版本和服务支持哪些功能的详细信息

# 3.2 估算 IM 列存储所需的大小

根据您的需求估算 IM 列存储的大小，然后调整 IM 列存储的大小以满足这些需求。应用压缩（compression）可以减小内存大小。

IM 列存储所需的内存量取决于存储其中的数据库对象以及应用于每个对象的压缩方法。在为 `INMEMORY` 对象选择压缩方法时，您需要在性能收益与可用内存量之间进行权衡：

-   要最大限度地减小内存大小，请选择 `FOR CAPACITY HIGH` 或 `FOR CAPACITY LOW` 压缩方法。但是，这些选项在查询执行期间需要额外的 CPU 来解压数据。
    
-   要获得最佳查询性能，请选择 `FOR QUERY HIGH` 或 `FOR QUERY LOW` 压缩方法。但是，这些选项会消耗更多内存。
    

在确定 IM 列存储的大小时，请考虑以下指导原则：

1.  对于要填充到 IM 列存储中的每个对象，估算其消耗的内存量。
    
    Oracle 压缩顾问（Compression Advisor）会估算您可以使用 `MEMCOMPRESS` 子句实现的压缩率。该顾问使用 `DBMS_COMPRESSION` 接口。
    
2.  将各个数量加在一起。
    
    > 注意：
    > 
    > 填充之后，`V$IM_SEGMENTS` 会显示对象在磁盘上的实际大小以及它们在 IM 列存储中的大小。您可以使用此信息来计算已填充对象的压缩率。但是，如果对象在磁盘上已经压缩，则此查询不会显示正确的压缩率。
    
3.  如果您配置了内存优化算术（In-Memory Optimized Arithmetic），并且 In-Memory 表使用 `FOR QUERY LOW` 压缩，那么请额外增加约 15%，以计入 `NUMBER` 列的双重存储。
    
4.  额外增加空间，以计入数据库对象的增长，并存储数据操作语言（DML）操作之后行的更新版本。
    
    动态调整大小的最小量为 128 MB。
    

> 另请参阅：
> 
> -   [IM 列存储压缩方法](populating-objects-in-memory.zh.md)
>     
> -   [为数据库启用 IM 列存储](enabling-the-im-column-store.zh.md)
>     
> -   [动态增加 IM 列存储的大小](enabling-the-im-column-store.zh.md)
>     
> -   [关于内存优化算术](optimizing-in-memory-aggregation.zh.md)
>     
> -   [Oracle Database Administrator's Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ADMIN14300)，了解如何使用压缩顾问估算压缩率
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN-GUID-1CD070FD-2864-452D-B2AA-50E977C4885A)，了解有关 `V$IM_SEGMENTS` 的信息

# 3.3 为数据库启用 IM 列存储

在表或物化视图可以填充到 IM 列存储之前，您必须为数据库启用 IM 列存储。

在此上下文中，"数据库（database）"指非 CDB、CDB（容器数据库，Container Database）或 PDB（可插拔数据库，Pluggable Database）。在 CDB 中，CDB 根（root）中的 `INMEMORY_SIZE` 设置决定 IM 列存储的整体大小。默认情况下，所有 PDB 都可以访问 IM 列存储。

在单个 PDB 中，您可以通过将 `INMEMORY_SIZE` 设置为不同的值来限制对共享内存区（In-Memory Area）的访问。例如，在包含 100 个 PDB 的 CDB 中，您可以在 CDB 级别将 `INMEMORY_SIZE` 设置为 `16G`，然后在某个 PDB 中将 `INMEMORY_SIZE` 设置为 `10G`，在另一个 PDB 中设置为 `6G`，并在其余 PDB 中设置为 `0`。

前提条件

此任务假定满足以下条件：

-   数据库处于打开状态。
    
-   `COMPATIBLE` 初始化参数设置为 `12.1.0` 或更高版本。
    
-   `INMEMORY_SIZE` 初始化参数设置为 `0`（默认值）。
    
-   您希望使用 Database In-Memory 基础级别（Base Level）。
    

要启用 IM 列存储，请执行以下操作：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有管理权限的用户身份登录数据库。
    
2.  将 `INMEMORY_SIZE` 初始化参数设置为非零值。
    
    当您使用 `ALTER SYSTEM` 语句在服务器参数文件（SPFILE）中设置此初始化参数时，必须指定 `SCOPE=SPFILE`。
    
    例如，以下语句将内存区（In-Memory Area）大小设置为 16 GB：
    
    ```
    ALTER SYSTEM SET INMEMORY_SIZE = 16G SCOPE=SPFILE;
    ```
    
3.  对于 Database In-Memory 基础级别（Base Level），请将 `INMEMORY_FORCE` 初始化参数设置为 `BASE_LEVEL`。
    
    例如，以下语句指定基础级别：
    
    ```
    ALTER SYSTEM SET INMEMORY_FORCE=BASE_LEVEL SCOPE=SPFILE;
    ```
    
    您不能在 PDB 级别设置 `INMEMORY_FORCE=BASE_LEVEL`。此外，您不能动态设置此参数。
    
4.  关闭数据库，然后重新打开它。
    
    您必须重新打开数据库，才能在系统全局区（SGA）中初始化 IM 列存储。
    
5.  （可选）检查当前为 IM 列存储分配的内存量：
    
    ```
    SHOW PARAMETER INMEMORY_SIZE
    ```
    
    > 注意：
    > 
    > 启用 IM 列存储后，您可以在不重新打开数据库的情况下动态增加其大小。
    

示例 3-1 启用 IM 列存储

假定 `INMEMORY_SIZE` 初始化参数设置为 `0`。以下 SQL\*Plus 示例将 `INMEMORY_SIZE` 设置为 16 GB，关闭数据库实例，然后重新打开数据库，以便更改生效：

```
SQL> SHOW PARAMETER INMEMORY_SIZE

NAME                                 TYPE        VALUE
------------------------------------ ----------- -----
inmemory_size                        big integer 0

SQL> ALTER SYSTEM SET INMEMORY_SIZE=16G SCOPE=SPFILE;

System altered.

SQL> SHUTDOWN IMMEDIATE
Database closed.
Database dismounted.
ORACLE instance shut down.

SQL> STARTUP
ORACLE instance started.

Total System Global Area   11525947392 bytes
Fixed Size                     8213456 bytes
Variable Size                754977840 bytes
Database Buffers              16777216 bytes
Redo Buffers                   8560640 bytes
In-Memory Area             10737418240 bytes
Database mounted.
Database opened.

SQL> SHOW PARAMETER INMEMORY_SIZE

NAME                                 TYPE        VALUE
------------------------------------ ----------- -----
inmemory_size                        big integer 16G
```

> 另请参阅：
> 
> -   [多个 IM 列存储](deploying-in-memory-in-oracle-rac.zh.md)
>     
> -   [Oracle Database Upgrade Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=UPGRD52707)，了解有关设置数据库兼容级别的信息
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN10348)，以获取有关 `INMEMORY_SIZE` 初始化参数的更多信息

# 3.4 动态增加 IM 列存储的大小

您可以在数据库运行时使用 SQL 重置 `INMEMORY_SIZE`，从而增加 IM 列存储的大小。

> 注意：
> 
> 如果启用了 ASMM（自动共享内存管理，Automatic Shared Memory Management），它会根据需要自动动态减小或增大 IM 列存储的大小。如果您希望将 `INMEMORY_SIZE` 设置为小于其当前设置的值，请检查此处列出的前提条件，然后按如下所述发出带有 `SCOPE=SPFILE` 的 `ALTER SYSTEM` 语句。然后重新启动数据库以使更改生效。

前提条件

要使用 `ALTER SYSTEM` 动态增加 IM 列存储的大小，实例必须满足以下前提条件：

-   IM 列存储必须已启用。
    
-   兼容级别必须为 `12.2.0` 或更高版本。
    
-   数据库实例必须使用 SPFILE 启动。
    
-   IM 列存储的新大小必须至少为 1 个粒度（granule）。
    

步骤

1.  在 SQL\*Plus 或 SQL Developer 中，以管理权限登录数据库。
2.  （可选）检查当前为 IM 列存储分配的内存量：
    
    ```
    SHOW PARAMETER INMEMORY_SIZE
    ```
    
3.  使用指定 `SCOPE=BOTH` 或 `SCOPE=MEMORY` 的 `ALTER SYSTEM` 语句，将 `INMEMORY_SIZE` 初始化参数设置为大于 IM 列存储当前大小的值。
    
    当您动态设置此参数时，必须将其设置为高于其当前值的值，并且系统全局区（SGA）中必须有足够的内存，以便将 IM 列存储的大小动态增加到新值。
    
    例如，以下语句动态将 `INMEMORY_SIZE` 设置为 `500M`：
    
    ```
    ALTER SYSTEM SET INMEMORY_SIZE = 500M SCOPE=BOTH;
    ```
    

> 另请参阅：
> 
> -   [为数据库启用 IM 列存储](enabling-the-im-column-store.zh.md)
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN10348)，以获取有关 `INMEMORY_SIZE` 初始化参数的更多信息

# 3.5 禁用 IM 列存储

您可以通过将 `INMEMORY_SIZE` 初始化参数设置为零，然后重新打开数据库来禁用 IM 列存储。

假设

此任务假定 IM 列存储已在打开的数据库中启用。

要禁用 IM 列存储，请执行以下操作：

1.  在服务器参数文件（SPFILE）中将 `INMEMORY_SIZE` 初始化参数设置为 `0`。
    
2.  关闭数据库。
    
3.  启动数据库实例，然后打开数据库。
    

> 另请参阅：
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN10348)，获取有关 `INMEMORY_SIZE` 初始化参数的信息
