启用 IM 列存储后，内存快速启动（In-Memory FastStart，简称 IM FastStart）可通过将列式数据存储到磁盘上，使数据库能够更快地打开。

本章包含以下主题：

# 11.1 关于 IM FastStart

IM FastStart 通过将内存压缩单元（IMCU）直接存储在磁盘上，优化 IM 列存储中数据库对象的填充。

实例发生故障并恢复后，或在向不同的 Oracle RAC 实例复制期间，数据库可以从 IM FastStart 区域读取数据。

> 说明：
> 
> IM FastStart 不支持在备用数据库（只读）中使用。

本节包含以下主题：

## 11.1.1 IM FastStart 的用途

每当数据库实例重新启动时，IM 列存储都会被填充，这可能是既耗费 I/O 又耗费 CPU 的缓慢操作。

启用 IM FastStart 后，数据库会定期将列式数据副本保存到磁盘，以便在实例重新启动期间更快地重新填充。如果数据库在关闭后重新打开，则数据库会从 FastStart 区域读取列式数据，然后将其填充到 IM 列存储中，确保维持所有事务一致性。

IM FastStart 表空间在数据库打开并运行时需要间歇性 I/O。性能提升出现在数据库重新打开时，因为数据库避免了 CPU 密集型的压缩和数据格式化操作。

## 11.1.2 IM FastStart 的工作原理

FastStart 区域是指定的表空间，IM FastStart 在其中存储和管理 `INMEMORY` 对象的数据。Oracle Database 无需 DBA 干预即可管理 FastStart 表空间。

每个可插拔数据库（PDB）只允许有一个 FastStart 区域和一个指定的 FastStart 表空间。在表空间被指定为 IM FastStart 表空间期间，不能更改或删除该表空间。在 Oracle RAC 数据库中，所有节点共享 FastStart 数据。

使用 `DBMS_INMEMORY_ADMIN.FASTSTART_ENABLE` 过程启用 FastStart 表空间。空间管理工作进程（Wnnn）会创建一个名为 `SYSDBinstance_name_LOBSEG$` 的空 SecureFiles LOB。

> 说明：
> 
> 仅启用 IM FastStart 区域不足以创建 FastStart 区域。需要对数据进行[填充（population）](glossary.zh.md)或[重新填充（repopulation）](glossary.zh.md)。

> 另请参阅：
> 
> -   [空间管理工作进程（Wnnn）](in-memory-column-store-architecture.zh.md)
>     
> -   [关于 IM 列存储的重新填充](repopulation-and-dml.zh.md)
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-5432F0FD-525E-45D2-9C21-F09DFBB25A17)，了解 `DBMS_INMEMORY_ADMIN.FASTSTART_ENABLE` 过程

### 11.1.2.1 数据库如何管理 FastStart 区域

在启用 FastStart 区域后的首次填充或重新填充期间，数据库会创建 FastStart 区域。

数据库按如下方式自动管理 FastStart 区域：

-   只要发生对象的填充或重新填充，数据库就会将其列式数据写入 FastStart 区域。
    
    > 说明：
    > 
    > 仅当 FastStart 表空间也经过加密时，数据库才会将加密表空间中的段写入 FastStart 区域。
    
    空间管理工作进程（Wnnn）将 IMCU（而非内存表达式单元（IMEU）或快照元数据单元（SMU））写入名为 `SYSDBinstance_name_LOBSEG$` 的 SecureFiles LOB。数据库将 FastStart 元数据写入 `SYSAUX` 表空间，该表空间必须处于联机状态。
    
    根据某个压缩单元（CU）发生的 DML 活动量，FastStart 区域中的 CU 与 IM 列存储中的 CU 之间可能存在滞后。CU 越“热”，数据库在 IM 列存储中填充它并将其写入 FastStart 区域的频率就越低。如果数据库崩溃，则某些已在 IM 列存储中填充的 CU 可能不存在于 FastStart 区域中。
    
    > 说明：
    > 
    > 如果 FastStart 区域暂时无法访问，则内存填充不受影响。
    
-   如果在段上定义[自动数据优化（ADO）策略](glossary.zh.md)，则数据库会根据策略中的规则管理 FastStart 区域中的段。例如，如果 ADO 指定某个对象根据策略将其属性更改为 `NO INMEMORY`，则 IM 列存储会将其数据从 FastStart 区域中移除。
    
-   如果已填充对象的属性更改为 `NOINMEMORY`，则数据库会自动将其 IMCU 从 FastStart 区域中移除。
    
-   如果 FastStart 表空间空间不足，则数据库会使用内部算法删除最旧的段，并继续向 FastStart 区域写入。如果没有剩余空间，则数据库会停止向 FastStart 区域写入。
    

下图显示了在 IM 列存储中填充的 `products`、`customers` 和 `sales`。

图 11-1 FastStart 区域

![alt=图 11-1 的说明如下](../.img/inmem_cncpt_vm_385.png)  
[图 11-1 FastStart 区域的说明](img_text/cncpt_vm_385.zh.md)

启用 FastStart 区域后，数据库还会将这些段的 IMCU 写入 `fs_tbs` 中的 FastStart 区域。如果数据库重新打开或实例重新启动，则数据库可以验证 IMCU 的修改以确保事务一致性，并重用这些 IMCU。无论 FastStart 区域是否启用，数据库都会将数据块和段存储在磁盘上的 `users` 表空间中。

> 说明：
> 
> 您无法手动强制 IM 列存储将数据写入 FastStart 表空间。

> 另请参阅：
> 
> -   [为 IM 列存储启用 ADO](configuring-memory-management.zh.md)
>     
> -   [Oracle RAC 中的 FastStart 区域](deploying-in-memory-in-oracle-rac.zh.md)
>     
> -   [关于 IM 列存储的重新填充](repopulation-and-dml.zh.md)
>     
> -   [Oracle Database VLDB and Partitioning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=VLDBG-GUID-59C132D6-D36B-4B5E-B0CA-948C1B0E6836)，以了解有关 ADO 的更多信息

### 11.1.2.2 数据库如何从 FastStart 区域读取数据

FastStart 区域定义数据库重新打开时加载哪些数据，但不定义何时加载。填充由优先级设置控制。

当数据库重新打开时，标准 `PRIORITY` 规则决定填充。例如，数据库按需填充 `PRIORITY NONE` 的对象。优先级为 `CRITICAL` 的对象在自动填充队列中的位置高于优先级为 `LOW` 的对象。

例如，在单实例数据库中，`sales`、`customers` 和 `product` 表以 `PRIORITY NONE` 填充到 IM 列存储中。每次重新填充时，数据库都会将这些表的 IMCU 保存到 FastStart 区域。假设实例意外终止。当您重新打开数据库时，IM 列存储为空。如果查询扫描 `sales`、`customers` 或 `product` 表，则数据库会将该表的 IMCU 从 FastStart 区域加载到 IM 列存储中。

在大多数情况下，FastStart 区域会提高填充速度。但是，如果 FastStart 区域中存储的任何 CU 达到 DML 活动的内部阈值，则数据库会从数据文件（而非 FastStart 区域）填充行数据。

> 另请参阅：
> 
> -   [内存填充的优先级](populating-objects-in-memory.zh.md)
>     
> -   [Oracle RAC 中的 FastStart 区域](deploying-in-memory-in-oracle-rac.zh.md)
>     
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF-GUID-F9CE0CC3-13AE-4744-A43C-EAC7A71AAAB6__CEGIDFIC)，了解 `INMEMORY` 子句语义

# 11.2 为 IM 列存储启用 IM FastStart

使用 `DBMS_INMEMORY_ADMIN.FASTSTART_ENABLE` 过程为 FastStart 区域指定表空间。

还可以设置为 FastStart 区域创建的 LOB 的日志记录模式。如果将 `nologging` 参数设置为 `TRUE`（默认值），则数据库会使用 `NOLOGGING` 选项创建 LOB。如果将 `nologging` 设置为 `FALSE`，则数据库会使用 `LOGGING` 选项创建 FastStart LOB。

前提条件

要创建 FastStart 区域，必须满足以下前提条件：

-   将被指定为 FastStart 区域的表空间必须存在。
    
-   该表空间必须有足够的空间来存储 IM 列存储的数据，并且在将其指定为 FastStart 区域之前，它不得包含任何其他数据。Oracle 建议您创建大小两倍于 `INMEMORY_SIZE` 设置的 FastStart 表空间。
    
-   您必须具有管理员权限。
    

要创建 IM FastStart 区域：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有所需权限的用户身份登录数据库。
    
2.  使用 `DBMS_INMEMORY_ADMIN.FASTSTART_ENABLE` 过程。
    

示例 11-1 指定 IM FastStart 区域

此示例创建一个表空间并将其指定为 FastStart 区域。

1.  在 SQL\*Plus 或 SQL Developer 中，以具有管理员权限的用户身份登录数据库。
    
2.  创建名为 `fs_tbs` 的表空间：
    
    ```
    CREATE TABLESPACE fs_tbs
      DATAFILE 'fs_tbs.dbf' SIZE 500M REUSE
      AUTOEXTEND ON NEXT 500K MAXSIZE 1G;
    ```
    
3.  启用 IM FastStart，并使用 FastStart LOB 的默认 `NOLOGGING` 选项，将 `fs_tbs` 表空间指定为 FastStart 区域：
    
    ```
    EXEC DBMS_INMEMORY_ADMIN.FASTSTART_ENABLE('fs_tbs');
    ```
    
4.  查询 FastStart 区域的状态和大小：
    
    ```
    COL TABLESPACE_NAME FORMAT a15
    
    SELECT TABLESPACE_NAME, STATUS,
           ( (ALLOCATED_SIZE/1024) / 1024 ) AS ALLOC_MB,
           ( (USED_SIZE/1024) / 1024 ) AS USED_MB
    FROM   V$INMEMORY_FASTSTART_AREA;
    
    TABLESPACE_NAME STATUS                 ALLOC_MB    USED_MB
    --------------- -------------------- ---------- ----------
    FS_TBS          ENABLE                      500      .0625
    ```
    
    在此阶段，FastStart 区域中没有任何用户数据。
    
5.  查询 FastStart LOB 的日志记录模式：
    
    ```
    COL SEGMENT_NAME FORMAT a20
    SELECT SEGMENT_NAME, LOGGING 
    FROM   DBA_LOBS 
    WHERE  TABLESPACE_NAME = 'FS_TBS';
    
    SEGMENT_NAME         LOGGING
    -------------------- -------
    SYSDBIMFS_LOBSEG$    NO
    ```
    
6.  强制 IM 列存储重新填充当前已填充的任何对象。
    
    以下查询强制重新填充 `sales`、`products` 和 `customers` 表：
    
    ```
    SELECT /*+ FULL(s) NO_PARALLEL(s) */ COUNT(*) FROM sh.sales s;
    SELECT /*+ FULL(p) NO_PARALLEL(p) */ COUNT(*) FROM sh.products p;
    SELECT /*+ FULL(c) NO_PARALLEL(c) */ COUNT(*) FROM sh.customers c;
    ```
    
7.  查询 FastStart 区域的大小：
    
    ```
    COL TABLESPACE_NAME FORMAT a15
    
    SELECT TABLESPACE_NAME, STATUS,
           ( (ALLOCATED_SIZE/1024) / 1024 ) AS ALLOC_MB,
           ( (USED_SIZE/1024) / 1024 ) AS USED_MB
    FROM   V$INMEMORY_FASTSTART_AREA;
    
    TABLESPACE_NAME STATUS                 ALLOC_MB    USED_MB
    --------------- -------------------- ---------- ----------
    FS_TBS          ENABLE                      500       2.25
    ```
    
    现在，相同的查询显示 FastStart 区域中已填充 2.25 MB。
    

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-398720DF-7D8D-4418-B395-5F7C5FC85BC5)，了解 `DBMS_INMEMORY_ADMIN` 包

# 11.3 检索当前 IM FastStart 表空间的名称

通过查询 `V$INMEMORY_FASTSTART_AREA` 视图，获取当前被指定为 FastStart 区域的表空间的名称。

如果未启用任何 FastStart 表空间，则 `STATUS` 列显示 `NOT ENABLED`；否则，该列显示表空间名称。

前提条件

要检索 FastStart 表空间的名称，您必须具有管理员权限。

要检索 FastStart 表空间的名称：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有所需权限的用户身份登录数据库。
    
2.  查询 `V$INMEMORY_FASTSTART_AREA` 视图。
    

示例 11-2 获取当前 IM FastStart 表空间的名称

此示例查询 FastStart 表空间的名称和状态（包含示例输出）：

```
COL TABLESPACE_NAME FORMAT a20

SELECT TABLESPACE_NAME, STATUS 
FROM   V$INMEMORY_FASTSTART_AREA;

TABLESPACE_NAME      STATUS
-------------------- ----------
FS_TBS               ENABLE
```

> 另请参阅：
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-F50A1BC4-5C06-474F-8B53-D30593FE6343)，了解 `V$INMEMORY_FASTSTART_AREA` 视图

# 11.4 将 FastStart 区域迁移到其他表空间

您可以通过运行 `DBMS_INMEMORY_ADMIN` 包中的 `FASTSTART_MIGRATE_STORAGE` 过程，将 FastStart 区域迁移到其他表空间。

在非 CDB 或 PDB 中，一次只能将一个表空间指定为 FastStart 区域。

前提条件

要迁移 FastStart 区域，必须满足以下前提条件：

-   将被指定为新的 FastStart 区域的表空间必须存在。
    
-   该表空间必须有足够的空间来存储 IM 列存储的数据，并且在被指定为 FastStart 区域之前，它不得包含任何其他数据。
    
-   您必须具有管理员权限。
    

要迁移 IM FastStart 区域：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有所需权限的用户身份登录数据库。
    
2.  运行 `DBMS_INMEMORY_ADMIN.FASTSTART_MIGRATE_STORAGE` 过程。
    

示例 11-3 将 FastStart 区域迁移到其他表空间

此示例将 IM FastStart 区域迁移到 `new_fs_tbs` 表空间。

1.  在 SQL\*Plus 或 SQL Developer 中，以具有管理员权限的用户身份登录数据库。
    
2.  查询当前 FastStart 表空间的名称：
    
    ```
    COL TABLESPACE_NAME FORMAT a15
    
    SELECT TABLESPACE_NAME, STATUS
    FROM   V$INMEMORY_FASTSTART_AREA;
    
    TABLESPACE_NAME STATUS
    --------------- -----------
    FS_TBS          ENABLE
    ```
    
3.  创建名为 `new_fs_tbs` 的表空间：
    
    ```
    CREATE TABLESPACE new_fs_tbs
      DATAFILE 'new_fs_tbs.dbf' SIZE 500M REUSE
      AUTOEXTEND ON NEXT 500K MAXSIZE 1G;
    ```
    
4.  将 FastStart 区域迁移到新表空间：
    
    ```
    EXEC DBMS_INMEMORY_ADMIN.FASTSTART_MIGRATE_STORAGE('new_fs_tbs');
    ```
    
5.  查询当前 FastStart 表空间的名称：
    
    ```
    TABLESPACE_NAME      STATUS
    -------------------- --------------------
    NEW_FS_TBS           ENABLE
    ```
    

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-DE62E3C7-435D-472C-B11C-532D098D3A8D)，了解 `FASTSTART_MIGRATE_STORAGE` 过程

# 11.5 为 IM 列存储禁用 IM FastStart

禁用 IM FastStart 后，数据库不再维护 FastStart 区域。数据库重新打开时，不会使用 IM FastStart 来填充 IM 列存储。

前提条件

要禁用 FastStart 区域，必须满足以下条件：

-   FastStart 区域必须已启用。
    
-   您必须具有管理员权限。
    

要禁用 FastStart 表空间：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有所需权限的用户身份登录数据库。
    
2.  查询 `V$INMEMORY_FASTSTART_AREA`，确认 IM FastStart 区域已启用。
    
3.  执行 `DBMS_INMEMORY_ADMIN.FASTSTART_DISABLE` 过程。
    
4.  可选：删除 FastStart 表空间。
    

示例 11-4 禁用 IM FastStart

此示例禁用 IM FastStart 区域，然后删除 `fs_tbs` 表空间。

1.  在 SQL\*Plus 或 SQL Developer 中，以具有管理员权限的用户身份登录数据库。
    
2.  查询 FastStart 区域的状态：
    
    ```
    COL TABLESPACE_NAME FORMAT a15
    
    SELECT TABLESPACE_NAME, STATUS
    FROM   V$INMEMORY_FASTSTART_AREA;
    
    TABLESPACE_NAME STATUS
    --------------- -----------
    FS_TBS          ENABLE
    ```
    
3.  禁用 FastStart 区域：
    
    ```
    EXEC DBMS_INMEMORY_ADMIN.FASTSTART_DISABLE;
    ```
    
4.  查询 FastStart 区域的状态：
    
    ```
    SELECT TABLESPACE_NAME, STATUS
    FROM   V$INMEMORY_FASTSTART_AREA;
    
    TABLESPACE_NAME      STATUS
    -------------------- --------------------
    INVALID_TABLESPACE   DISABLE
    ```
    
    当 IM FastStart 未启用时，`TABLESPACE_NAME` 的值为 `INVALID_TABLESPACE`，`STATUS` 的值为 `DISABLE`。
    
5.  删除原来的 FastStart 表空间：
    
    ```
    DROP TABLESPACE fs_tbs INCLUDING CONTENTS AND DATAFILES;
    ```
    

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-842A21B6-0E9D-45DC-9699-61C73A916FB2)，了解 `FASTSTART_DISABLE` 过程
