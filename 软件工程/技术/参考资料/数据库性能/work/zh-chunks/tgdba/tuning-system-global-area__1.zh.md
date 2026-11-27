### 快速数据摄取（Fast Ingest）表的先决条件

快速数据摄取（fast ingest）不支持具有某些特征、对象或分区的表。

如果自治数据库（Autonomous Database）支持某项功能且没有该限制，则会作出相应注明。

-   具有以下特征的表不能使用快速数据摄取：
    
    -   磁盘压缩（disk compression）
    -   内存压缩（in-memory compression）
    -   基于函数的索引（function-based indexes）
    -   域索引（domain indexes）
    -   位图索引（bitmap indexes）
    -   位图连接索引（bitmap join indexes）
    -   REF 类型（ref types）
    -   VARRAY 类型（varray types）
    -   OID$ 类型（OID$ types）
    -   未使用的列
    -   LOB
    -   触发器（triggers）
    -   二进制列（binary columns）
    -   外键（foreign keys）
    -   行归档（row archival）
    -   不可见列 \[Autonomous Database 支持虚拟列。\]
-   以下对象不能使用快速数据摄取。
    
    -   临时表（Temporary tables）
    -   嵌套表（Nested tables）
    -   索引组织表（Index organized tables）
    -   外部表（External tables）
    -   按需刷新的物化视图（Materialized views with on-demand refresh）
    -   不支持子分区。\[Autonomous Database 支持子分区。\]
-   以下分区类型不受支持。
    
    -   REFERENCE
    -   SYSTEM
    -   INTERVAL \[Autonomous Database 支持此项。\]
    -   AUTOLIST \[Autonomous Database 支持此项。\]

以下是一些有关快速数据摄取的补充注意事项：

-   假定（对于大多数应用程序而言，但并非全部）所有插入的数据都需要写入数据库，那么应用程序必须实现进程检查，以确认插入的数据在实际销毁之前已确实写入数据库。只有在获得该确认之后，才能从插入进程中删除这些数据。
    
-   由于快速数据摄取在大型池（large pool）中缓冲数据，因此系统发生故障时存在数据丢失的可能性。为避免数据丢失，客户端必须在执行插入后保留数据的本地副本，以便在数据写入磁盘之前发生系统故障时能够重放这些插入。客户端可以使用 `DBMS_MEMOPTIMIZE` 包子程序跟踪插入的持久性（durability）。插入写入磁盘后，客户端可以销毁其插入数据的本地副本。
    
-   查询不会从大型池读取数据，因此，使用快速数据摄取插入的数据在写入磁盘之前无法被查询。
    
-   快速数据摄取支持索引操作，与常规插入类似。但是，对于快速数据摄取，数据库在将数据写入磁盘时执行索引操作，而不是在将数据写入大型池时执行。
    
-   大型池中分配给快速数据摄取缓冲区的空间一旦创建即为固定大小。如果缓冲区已满，后续摄取将等待后台进程排空缓冲区。
    

> 注：
> 
> 一个表可以配置为同时使用快速数据摄取和快速查找。

### 启用表的快速数据摄取（Fast Ingest）

您可以通过在 `CREATE TABLE` 或 `ALTER TABLE` 语句中指定 `MEMOPTIMIZE FOR WRITE` 子句来启用表的快速数据摄取。

要启用表的快速数据摄取：

1.  在 SQL\*Plus 中，以具有 `ALTER TABLE` 权限的用户身份登录数据库。
    
2.  运行带有 `MEMOPTIMIZE FOR WRITE` 子句的 `CREATE TABLE` 或 `ALTER TABLE` 语句。
    
    以下示例创建一个新表 `test_fast_ingest` 并为其启用快速数据摄取：
    
    ```
    CREATE TABLE test_fast_ingest (
         id        NUMBER(5) PRIMARY KEY,
         test_col  VARCHAR2(15))
      SEGMENT CREATION IMMEDIATE
      MEMOPTIMIZE FOR WRITE;
    ```
    
    以下示例为现有表 `hr.employees` 启用快速数据摄取：
    
    ```
    ALTER TABLE hr.employees MEMOPTIMIZE FOR WRITE;
    ```
    

### 为数据插入指定使用快速数据摄取的提示（Hint）

您可以通过在 `INSERT` 语句中指定 `MEMOPTIMIZE_WRITE` 提示（hint）来对数据插入使用快速数据摄取。

先决条件

此任务假定：

-   表已启用快速数据摄取。
    
-   优化器（optimizer）允许使用提示，即 `optimizer_ignore_hints=FALSE`。
    

要对数据插入使用快速数据摄取：

1.  在 SQL\*Plus 中，以具有向表中插入数据权限的用户身份登录数据库。
    
2.  对已启用快速数据摄取的表运行带有 `MEMOPTIMIZE_WRITE` 提示的 `INSERT` 语句。
    
    例如：
    
    ```
    INSERT  /*+ MEMOPTIMIZE_WRITE */ INTO test_fast_ingest VALUES (1,'test');
    ```
    

> 另请参阅：
> 
> “[启用表的快速数据摄取](tuning-system-global-area.zh.md)”

### 禁用表的快速数据摄取

您可以通过在 `ALTER TABLE` 语句中指定 `NO MEMOPTIMIZE FOR WRITE` 子句来禁用表的快速数据摄取。

要禁用表的快速数据摄取：

1.  在 SQL\*Plus 中，以具有 `ALTER TABLE` 权限的用户身份登录数据库。
    
2.  运行带有 `NO MEMOPTIMIZE FOR WRITE` 子句的 `ALTER TABLE` 语句。
    
    以下示例禁用表 `hr.employees` 的快速数据摄取：
    
    ```
    ALTER TABLE hr.employees NO MEMOPTIMIZE FOR WRITE;
    ```
    

### 管理大型池中的快速数据摄取数据

您可以使用 `V$MEMOPTIMIZE_WRITE_AREA` 视图查看大型池中的快速数据摄取数据。您还可以使用 `DBMS_MEMOPTIMIZE` 和 `DBMS_MEMOPTIMIZE_ADMIN` 包的子程序查看和控制大型池中的快速数据摄取数据。

V$MEMOPTIMIZE\_WRITE\_AREA 视图概述

`V$MEMOPTIMIZE_WRITE_AREA` 视图提供有关快速数据摄取在大型池中的内存使用情况和数据插入的以下信息：

-   为大型池中的快速数据摄取数据分配的内存总量
    
-   大型池中的快速数据摄取数据当前使用的内存总量
    
-   大型池中当前可用于存储快速数据摄取数据的空闲内存总量
    
-   数据仍在大型池中且尚未写入磁盘的快速数据摄取插入操作数
    
-   当前使用快速数据摄取向数据库插入数据的客户端数
    

> 另请参阅：
> 
> 有关 `V$MEMOPTIMIZE_WRITE_AREA` 视图的信息，请参阅 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-C6904827-0F5B-436B-8C2D-0E487EB8BE70)

DBMS\_MEMOPTIMIZE 包子程序概述

您可以使用 `DBMS_MEMOPTIMIZE` 包的以下子程序查看和控制大型池中的快速数据摄取数据：

| 子程序                 | 说明                                                                                                  |
| ---------------------- | ----------------------------------------------------------------------------------------------------- |
| `GET_APPLY_HWM_SEQID`  | 返回所有会话成功写入磁盘的数据记录的序列号低高水位线（low HWM）。                                      |
| `GET_WRITE_HWM_SEQID`  | 返回当前会话写入大型池的数据记录的序列号高水位线（HWM）。                                             |
| `WRITE_END`            | 将当前会话的所有快速数据摄取数据从大型池刷新到磁盘。                                                  |

> 另请参阅：
> 
> 有关 `DBMS_MEMOPTIMIZE` 包的信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS-GUID-49F0E799-97F0-41E7-9CD3-24AE3CAA8105)

DBMS\_MEMOPTIMIZE\_ADMIN 包子程序概述

您可以使用 `DBMS_MEMOPTIMIZE_ADMIN` 包的以下子程序控制大型池中的快速数据摄取数据：

| 子程序          | 说明                                                                             |
| --------------- | -------------------------------------------------------------------------------- |
| `WRITES_FLUSH`  | 将所有会话的所有快速数据摄取数据从大型池刷新到磁盘。                              |

> 另请参阅：
> 
> 有关 `DBMS_MEMOPTIMIZE_ADMIN` 包的信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS-GUID-8D800B44-7360-4C8D-B91A-EBA7466D43B2)

## 使用快速查找（Fast Lookup）

快速查找可为应用程序（例如物联网（Internet of Things，IoT）应用程序）提供从数据库表快速检索数据的能力。

快速查找使用存储在名为 memoptimize 池的系统全局区（SGA）缓冲区区域中的哈希索引（hash index），以提供对永久固定在缓冲区缓存（buffer cache）中的表块的快速访问，从而避免磁盘 I/O（输入/输出）并提高查询性能。

对表使用快速查找的步骤

以下是对表使用快速查找的步骤：

1.  启用 memoptimize 池
    
    通过将 `MEMOPTIMIZE_POOL_SIZE` 初始化参数设置为非零值即可完成此任务。
    
    有关详细信息，请参阅“[启用 memoptimize 池](tuning-system-global-area.zh.md)”。
    
2.  启用表的快速查找
    
    通过在 `CREATE TABLE` 或 `ALTER TABLE` 语句中指定 `MEMOPTIMIZE FOR READ` 子句即可完成此任务。
    
    有关详细信息，请参阅“[启用表的快速查找](tuning-system-global-area.zh.md)”。
    

使用快速查找的限制

以下是使用快速查找的限制：

-   启用快速查找的表不能进行压缩（compression）。
    
-   启用快速查找的表必须启用主键约束。
    

> 注：
> 
> 一个表可以配置为同时使用快速数据摄取和快速查找。

> 另请参阅：
> 
> -   [启用 memoptimize 池](tuning-system-global-area.zh.md)
>     
> -   [启用表的快速查找](tuning-system-global-area.zh.md)
>     
> -   [禁用表的快速查找](tuning-system-global-area.zh.md)
>     
> -   [管理 memoptimize 池中的快速查找数据](tuning-system-global-area.zh.md)
>     
> -   有关 memoptimize 池内存体系结构的信息，请参阅 [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT-GUID-D58DC90F-0ABB-4B1E-96C1-6094A04A5E12)
>     
> -   有关 `MEMOPTIMIZE_POOL_SIZE` 初始化参数的信息，请参阅 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-D33BB2FE-94A7-475F-B8C8-CC9AC61B502F)

### 启用 memoptimize 池

必须先启用 memoptimize 池，然后才能使用快速查找。memoptimize 池驻留在 SGA 中，存储已启用快速查找的表的数据和哈希索引。

先决条件

此任务假定 `COMPATIBLE` 初始化参数设置为 `18.0.0` 或更高版本。

要启用 memoptimize 池：

1.  在 SQL\*Plus 中，以具有管理权限的用户身份登录数据库。
    
2.  将 `MEMOPTIMIZE_POOL_SIZE` 初始化参数设置为非零值。最小设置为 `100 MB`。使用 `ALTER SYSTEM` 语句在服务器参数文件（SPFILE）中设置此初始化参数时，必须指定 `SCOPE=SPFILE`。
    
    例如，以下语句将 memoptimize 池大小设置为 10 GB：
    
    ```
    ALTER SYSTEM SET MEMOPTIMIZE_POOL_SIZE = 10G SCOPE=SPFILE;
    ```
    
3.  重新启动数据库以使更改生效。
    

示例：启用 memoptimize 池

假定 `MEMOPTIMIZE_POOL_SIZE` 初始化参数最初设置为 0。以下示例通过将 `MEMOPTIMIZE_POOL_SIZE` 设置为 10 GB 来启用 memoptimize 池：

```
SQL> SHOW PARAMETER MEMOPTIMIZE_POOL_SIZE

NAME                   TYPE         VALUE
---------------------  -----------  -----
memoptimize_pool_size  big integer  0

SQL> ALTER SYSTEM SET MEMOPTIMIZE_POOL_SIZE=10G SCOPE=SPFILE;

System altered.

SQL> SHUTDOWN IMMEDIATE
Database closed.
Database dismounted.
ORACLE instance shut down.

SQL> STARTUP
ORACLE instance started.

Total System Global Area 1.1832E+10 bytes
Fixed Size                  9010864 bytes
Variable Size            1.1799E+10 bytes
Database Buffers           16777216 bytes
Redo Buffers                7766016 bytes
Database mounted.
Database opened.

SQL> SHOW PARAMETER MEMOPTIMIZE_POOL_SIZE

NAME                   TYPE         VALUE
---------------------  -----------  -----
memoptimize_pool_size  big integer  10G
```

> 注：
> 
> `MEMOPTIMIZE_POOL_SIZE` 值会计入 `SGA_TARGET`，但数据库不会自动增大或缩小 memoptimize 池。例如，如果 `SGA_TARGET` 为 10 GB，且 `MEMOPTIMIZE_POOL_SIZE` 为 1 GB，则除 memoptimize 池之外，SGA 内存共有 9 GB 可用。

> 另请参阅：
> 
> -   有关 memoptimize 池内存体系结构的信息，请参阅 [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT-GUID-D58DC90F-0ABB-4B1E-96C1-6094A04A5E12)
>     
> -   有关 `MEMOPTIMIZE_POOL_SIZE` 初始化参数的信息，请参阅 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-D33BB2FE-94A7-475F-B8C8-CC9AC61B502F)

### 启用表的快速查找

您可以通过在 `CREATE TABLE` 或 `ALTER TABLE` 语句中指定 `MEMOPTIMIZE FOR READ` 子句来启用表的快速查找。

先决条件

此任务假定已启用 memoptimize 池。

要启用表的快速查找：

1.  在 SQL\*Plus 中，以具有 `ALTER TABLE` 权限的用户身份登录数据库。
    
2.  对需要启用快速查找的表运行带有 `MEMOPTIMIZE FOR READ` 子句的 `CREATE TABLE` 或 `ALTER TABLE` 语句。
    
    以下示例创建一个新表 `test_fast_lookup` 并为其启用快速查找：
    
    ```
    CREATE TABLE test_fast_lookup (
         id        NUMBER(5) PRIMARY KEY,
         test_col  VARCHAR2(15))
      MEMOPTIMIZE FOR READ;
    ```
    
    以下示例为现有表 `hr.employees` 启用快速查找：
    
    ```
    ALTER TABLE hr.employees MEMOPTIMIZE FOR READ;
    ```
    

> 另请参阅：
> 
> -   [启用 memoptimize 池](tuning-system-global-area.zh.md)
>     
> -   [禁用表的快速查找](tuning-system-global-area.zh.md)
>     
> -   [管理 memoptimize 池中的快速查找数据](tuning-system-global-area.zh.md)

### 禁用表的快速查找

您可以通过在 `ALTER TABLE` 语句中指定 `NO MEMOPTIMIZE FOR READ` 子句来禁用表的快速查找。

先决条件

此任务假定表已启用快速查找。

要禁用表的快速查找：

1.  在 SQL\*Plus 中，以具有 `ALTER TABLE` 权限的用户身份登录数据库。
    
2.  对需要禁用快速查找的表运行带有 `NO MEMOPTIMIZE FOR READ` 子句的 `ALTER TABLE` 语句。
    
    以下示例禁用表 `hr.employees` 的快速查找：
    
    ```
    ALTER TABLE hr.employees NO MEMOPTIMIZE FOR READ;
    ```
    

> 另请参阅：
> 
> “[启用表的快速查找](tuning-system-global-area.zh.md)”

### 管理 memoptimize 池中的快速查找数据

memoptimize 池存储所有已启用快速查找的表的数据（快速查找数据）。您可以使用 `DBMS_MEMOPTIMIZE` 包子程序显式删除或填充（populate）memoptimize 池中表的快速查找数据。

DBMS\_MEMOPTIMIZE 包子程序概述

以下 `DBMS_MEMOPTIMIZE` 包子程序可用于删除或填充 memoptimize 池中表的快速查找数据：

| 子程序         | 说明                                                      |
| -------------- | --------------------------------------------------------- |
| `DROP_OBJECT`  | 从 memoptimize 池中删除表的快速查找数据。                 |
| `POPULATE`     | 填充 memoptimize 池中表的快速查找数据。                   |

> 另请参阅：
> 
> -   “[启用表的快速查找](tuning-system-global-area.zh.md)”
>     
> -   “[启用 memoptimize 池](tuning-system-global-area.zh.md)”
>     
> -   有关 `DBMS_MEMOPTIMIZE` 包的信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS-GUID-49F0E799-97F0-41E7-9CD3-24AE3CAA8105)
>     
> -   有关 memoptimize 池内存体系结构的信息，请参阅 [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT-GUID-D58DC90F-0ABB-4B1E-96C1-6094A04A5E12)
