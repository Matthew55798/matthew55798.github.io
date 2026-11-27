本章介绍如何调优结果缓存（result cache），包含以下主题：

-   [结果缓存简介](tuning-result-cache.zh.md)
    
-   [配置结果缓存](tuning-result-cache.zh.md)
    
-   [指定用于结果缓存的查询](tuning-result-cache.zh.md)
    
-   [监视结果缓存](tuning-result-cache.zh.md)
    

# 结果缓存简介

结果缓存是内存中的一个区域，位于共享全局区（SGA）或客户端应用程序内存中，用于存储数据库查询或查询块的结果以供重用。除非缓存行变得过时，否则这些缓存行将在 SQL 语句和会话之间共享。

本节介绍两种类型的结果缓存，包含以下主题：

-   [服务器结果缓存概念](tuning-result-cache.zh.md)
    
-   [客户端结果缓存概念](tuning-result-cache.zh.md)
    

## 服务器结果缓存概念

服务器结果缓存是共享池（shared pool）内的一个内存池。该内存池由 SQL 查询结果缓存（存储 SQL 查询的结果）和 PL/SQL 函数结果缓存（存储 PL/SQL 函数返回的值）组成。

本节介绍服务器结果缓存，包含以下主题：

-   [使用服务器结果缓存的好处](tuning-result-cache.zh.md)
    
-   [了解服务器结果缓存的工作原理](tuning-result-cache.zh.md)
    

> 另请参阅：
> 
> -   [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT1919) 了解有关服务器结果缓存的信息
>     
> -   [Oracle Database PL/SQL Language Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=LNPLS00817) 了解有关 PL/SQL 函数结果缓存的信息

### 使用服务器结果缓存的好处

使用服务器结果缓存的好处取决于应用程序。OLAP 应用程序可从中获得显著收益。适合缓存的候选对象是访问大量行但只返回少量行的查询，例如数据仓库中的查询。例如，可以使用基于等价的增强查询重写（advanced query rewrite with equivalences）创建物化视图（materialized view），将查询物化在结果缓存中，而不是使用表。

> 另请参阅：
> 
> [Oracle Database Data Warehousing Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=DWHSG0807) 了解有关使用结果缓存和基于等价的增强查询重写的信息

### 了解服务器结果缓存的工作原理

当查询执行时，数据库会搜索缓存内存，以确定结果是否存在于结果缓存中。如果结果存在，则数据库从内存中检索结果，而不执行查询。如果结果未被缓存，则数据库执行查询，将结果作为输出返回，并将结果存储在结果缓存中。

当用户重复执行查询和函数时，数据库会从缓存中检索行，从而缩短响应时间。当依赖的数据库对象中的数据被修改时，缓存的结果将变为无效。

以下各节包含有关如何从服务器结果缓存中检索结果的示例：

-   [如何在查询中检索结果](tuning-result-cache.zh.md)
    
-   [如何在视图中检索结果](tuning-result-cache.zh.md)
    

#### 如何在查询中检索结果

以下示例显示了一个对 `hr.employees` 的查询，该查询使用 `RESULT_CACHE` 提示（hint）从服务器结果缓存中检索行。

```
SELECT /*+ RESULT_CACHE */ department_id, AVG(salary)
  FROM hr.employees
 GROUP BY department_id;
```

该查询的执行计划（execution plan）的一部分可能如下所示：

```
--------------------------------------------------------------
| Id | Operation          | Name                       |Rows
--------------------------------------------------------------
| 0 | SELECT STATEMENT    |                            | 11
| 1 |  RESULT CACHE       | 8fpza04gtwsfr6n595au15yj4y |
| 2 |   HASH GROUP BY     |                            | 11
| 3 |    TABLE ACCESS FULL| EMPLOYEES                  | 107
--------------------------------------------------------------
```

在此示例中，结果直接从缓存中检索，如执行计划中的步骤 1 所示。`Name` 列中的值就是该结果的缓存 ID（cache ID）。

以下示例显示了对 `V$RESULT_CACHE_OBJECTS` 视图的查询，用于检索有关缓存结果的详细统计信息。

```
SELECT id, type, creation_timestamp, block_count,
       column_count, pin_count, row_count
  FROM V$RESULT_CACHE_OBJECTS
 WHERE cache_id = '8fpza04gtwsfr6n595au15yj4y';
```

在此示例中，`CACHE_ID` 的值是前面示例中从解释计划（explain plan）获得的缓存 ID。此查询的输出可能如下所示：

```
ID TYPE       CREATION_ BLOCK_COUNT COLUMN_COUNT  PIN_COUNT  ROW_COUNT
---------- ---------- --------- ----------- ------------ ---------- ----------
         2 Result     06-NOV-11           1            2          0         12
```

#### 如何在视图中检索结果

[示例 15-1](tuning-result-cache.zh.md) 显示了一个在 `WITH` 子句视图中使用 `RESULT_CACHE` 提示的查询。

示例 15-1 在 WITH 视图中指定的 RESULT\_CACHE 提示

```
WITH summary AS
( SELECT /*+ RESULT_CACHE */ department_id, avg(salary) avg_sal
    FROM hr.employees
   GROUP BY department_id )
SELECT d.*, avg_sal
  FROM hr.departments d, summary s
 WHERE d.department_id = s.department_id;
```

该查询的执行计划的一部分可能如下所示：

```
------------------------------------------------------------------------------------------------
| Id| Operation             | Name                      | Rows | Bytes | Cost (%CPU)| Time     |
------------------------------------------------------------------------------------------------
|  0| SELECT STATEMENT      |                           |   11 |   517 |     7  (29)| 00:00:01 |
|* 1|  HASH JOIN            |                           |   11 |   517 |     7  (29)| 00:00:01 |
|  2|   VIEW                |                           |   11 |   286 |     4  (25)| 00:00:01 |
|  3|    RESULT CACHE       | 8nknkh64ctmz94a5muf2tyb8r |      |       |            |          |
|  4|     HASH GROUP BY     |                           |   11 |    77 |     4  (25)| 00:00:01 |
|  5|      TABLE ACCESS FULL| EMPLOYEES                 |  107 |   749 |     3   (0)| 00:00:01 |
|  6|   TABLE ACCESS FULL   | DEPARTMENTS               |   27 |   567 |     2   (0)| 00:00:01 |
------------------------------------------------------------------------------------------------
```

在此示例中，`summary` 视图的结果直接从缓存中检索，如执行计划中的步骤 3 所示。`Name` 列中的值就是该结果的缓存 ID。

## 客户端结果缓存概念

Oracle 调用接口（OCI）客户端结果缓存是客户端进程内的一个内存区域，用于为 OCI 应用程序缓存 SQL 查询结果集。该客户端缓存针对每个客户端进程而存在，并由进程内的所有会话共享。Oracle 建议对只读或以读取为主（read-mostly）的表的查询使用客户端结果缓存。

> 注意：
> 
> 客户端结果缓存不同于驻留在 SGA 中的服务器结果缓存。启用客户端结果缓存后，查询结果集可以缓存在客户端、服务器或两者上。即使服务器结果缓存被禁用，也可以启用客户端缓存。

本节介绍客户端结果缓存，包含以下主题：

-   [使用客户端结果缓存的好处](tuning-result-cache.zh.md)
    
-   [了解客户端结果缓存的工作原理](tuning-result-cache.zh.md)
    

### 使用客户端结果缓存的好处

OCI 驱动程序（如 OCCI、JDBC OCI 驱动程序和 ODP.NET）支持客户端结果缓存。使用客户端结果缓存的性能优势包括：

-   缩短查询响应时间
    
    当查询被重复执行时，应用程序直接从客户端缓存内存中检索结果，从而加快查询响应时间。
    
-   更高效地使用数据库资源
    
    服务器往返（round trip）次数的减少可以为服务器资源（如服务器 CPU 和 I/O）带来可观的性能节省。这些资源被释放出来用于其他任务，从而使服务器更具可扩展性。
    
-   降低内存成本
    
    结果缓存使用客户端内存，其成本可能低于服务器内存。
    

### 了解客户端结果缓存的工作原理

客户端结果缓存存储最外层查询的结果，即 OCI 应用程序定义的列。子查询和查询块不会被缓存。

下图说明了具有数据库登录会话的客户端进程。该客户端进程有一个客户端结果缓存，在客户端进程中运行的多个应用程序会话之间共享。如果第一个应用程序会话运行查询，则它会从数据库检索行并将其缓存在客户端结果缓存中。如果其他应用程序会话运行相同的查询，则它们也会从客户端结果缓存中检索行。

图 15-1 客户端结果缓存

![alt=图 15-1 的说明如下](.img/tgdba_figure_151_client_result_cache.gif)  
[“图 15-1 客户端结果缓存”的说明](img_text/figure_151_client_result_cache.zh.md)

客户端结果缓存透明地保持结果集与影响它的会话状态或数据库更改保持一致。当事务更改用于构建缓存结果的数据库对象的数据或元数据时，数据库会在 OCI 客户端下一次与服务器往返时向其发送失效通知。

> 另请参阅：
> 
> [Oracle Call Interface Programmer's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=LNOCI10103) 了解有关客户端结果缓存的详细信息

# 配置结果缓存

本节介绍如何配置服务器和客户端结果缓存，包含以下主题：

-   [配置服务器结果缓存](tuning-result-cache.zh.md)
    
-   [配置客户端结果缓存](tuning-result-cache.zh.md)
    
-   [设置结果缓存模式](tuning-result-cache.zh.md)
    
-   [结果缓存的要求](tuning-result-cache.zh.md)
    

## 配置服务器结果缓存

默认情况下，在数据库启动时，Oracle Database 会在共享池中为服务器结果缓存分配内存。分配的内存大小取决于共享池的内存大小和所选的内存管理系统：

-   自动共享内存管理
    
    如果使用 `SGA_TARGET` 初始化参数（initialization parameter）管理共享池的大小，则 Oracle Database 会将 `SGA_TARGET` 参数值的 0.50% 分配给结果缓存。
    
-   手动共享内存管理
    
    如果使用 `SHARED_POOL_SIZE` 初始化参数管理共享池的大小，则 Oracle Database 会将共享池大小的 1% 分配给结果缓存。
    

> 注意：
> 
> Oracle Database 不会将超过共享池 75% 的内存分配给服务器结果缓存。

服务器结果缓存的大小会不断增长，直到达到最大大小。大于缓存中可用空间的查询结果不会被缓存。数据库采用最近最少使用（LRU）算法使缓存结果老化淘汰，但除此之外不会自动释放服务器结果缓存的内存。

本节介绍如何配置服务器结果缓存，包含以下主题：

-   [使用初始化参数设置服务器结果缓存的大小](tuning-result-cache.zh.md)
    
-   [使用 DBMS\_RESULT\_CACHE 管理服务器结果缓存](tuning-result-cache.zh.md)
    

### 使用初始化参数设置服务器结果缓存的大小

[表 15-1](tuning-result-cache.zh.md) 列出了控制服务器结果缓存的数据库初始化参数。

表 15-1 服务器结果缓存初始化参数

| 参数 | 说明 |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `RESULT_CACHE_MAX_SIZE`          | 指定分配给服务器结果缓存的内存。要禁用服务器结果缓存，请将此参数设置为 0。                                                                                                                                                                                                                                                                          |
| `RESULT_CACHE_MAX_RESULT`        | 指定单个结果可使用的服务器结果缓存内存的最大百分比。有效值为 1 到 100。默认值为 5%。可以在系统级或会话级设置此参数。                                                                                                                                                                  |
| `RESULT_CACHE_REMOTE_EXPIRATION` | 指定依赖于远程数据库对象的服务器结果缓存中结果的过期时间（以分钟为单位）。默认值为 0，表示使用远程对象的结果将不会被缓存。如果为此参数设置了非零值，则远程数据库上的 DML 不会使服务器结果缓存失效。                                                                                   |

> 另请参阅：
> 
> [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN) 了解有关这些初始化参数的详细信息

要更改分配给服务器结果缓存的内存：

-   将 `RESULT_CACHE_MAX_SIZE` 初始化参数的值设置为所需的大小。
    
    在 Oracle 真实应用集群（Oracle RAC）环境中，结果缓存特定于每个数据库实例，并且可以在每个实例上设置不同的大小。但是，失效可以在实例之间生效。要在集群中禁用服务器结果缓存，必须在每次实例启动时显式将此参数设置为 0。
    

### 使用 DBMS\_RESULT\_CACHE 管理服务器结果缓存

`DBMS_RESULT_CACHE` 包提供统计信息、信息和运算符，使您能够管理服务器结果缓存的内存分配。使用 `DBMS_RESULT_CACHE` 包可以执行诸如检索缓存内存使用情况的统计信息和刷新缓存之类的操作。

本节介绍如何使用 `DBMS_RESULT_CACHE` 包管理服务器结果缓存，包含以下主题：

-   [查看服务器结果缓存的内存使用统计信息](tuning-result-cache.zh.md)
    
-   [刷新服务器结果缓存](tuning-result-cache.zh.md)
    

#### 查看服务器结果缓存的内存使用统计信息

本节介绍如何使用 `DBMS_RESULT_CACHE` 包查看结果缓存的内存分配统计信息。

要查看结果缓存的内存使用统计信息：

-   执行 `DBMS_RESULT_CACHE`.`MEMORY_REPORT` 过程。
    
    [示例 15-2](tuning-result-cache.zh.md) 显示了此过程的一次执行。
    

示例 15-2 使用 DBMS\_RESULT\_CACHE 包

```
SQL> SET SERVEROUTPUT ON
SQL> EXECUTE DBMS_RESULT_CACHE.MEMORY_REPORT
```

此命令的输出可能如下所示：

```
R e s u l t  C a c h e  M e m o r y  R e p o r t
[Parameters]
Block Size = 1024 bytes
Maximum Cache Size = 950272 bytes (928 blocks)
Maximum Result Size = 47104 bytes (46 blocks)
[Memory]
Total Memory = 46340 bytes [0.048% of the Shared Pool]
... Fixed Memory = 10696 bytes [0.011% of the Shared Pool]
... State Object Pool = 2852 bytes [0.003% of the Shared Pool]
... Cache Memory = 32792 bytes (32 blocks) [0.034% of the Shared Pool]
....... Unused Memory = 30 blocks
....... Used Memory = 2 blocks
........... Dependencies = 1 blocks
........... Results = 1 blocks
............... SQL = 1 blocks

PL/SQL procedure successfully completed.
```

#### 刷新服务器结果缓存

本节介绍如何使用 `DBMS_RESULT_CACHE` 包删除所有现有结果并清除结果缓存内存。

要刷新服务器结果缓存：

-   执行 `DBMS_RESULT_CACHE.FLUSH` 过程。
    

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS-GUID-A9E6A34A-A277-41F2-AF0B-54E5DE624299) 了解有关 `DBMS_RESULT_CACHE` 包的信息

## 配置客户端结果缓存

[表 15-2](tuning-result-cache.zh.md) 列出了启用或影响客户端结果缓存行为的数据库初始化参数。

表 15-2 客户端结果缓存初始化参数

| 参数 | 说明 |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CLIENT_RESULT_CACHE_SIZE` | 指定每个客户端进程的客户端结果缓存的最大大小。要启用客户端结果缓存，请将大小设置为 32768 字节或更大。较小的值（包括默认值 0）会禁用客户端结果缓存。注意：如果 `CLIENT_RESULT_CACHE_SIZE` 设置禁用了客户端缓存，则客户端节点无法启用它。但是，如果 `CLIENT_RESULT_CACHE_SIZE` 设置启用了客户端缓存，则客户端节点可以覆盖该设置。例如，客户端节点可以禁用客户端结果缓存或增大其缓存的大小。 |
| `CLIENT_RESULT_CACHE_LAG`  | 指定客户端结果缓存的滞后时间（以毫秒为单位）。默认值为 3000（3 秒）。如果 OCI 应用程序在一段时间内未执行任何数据库调用，则此设置会强制下一次语句执行调用检查有效性。如果 OCI 应用程序不经常访问数据库，则将此参数设置为较低的值会导致 OCI 客户端与数据库之间进行更多往返，以保持客户端结果缓存与数据库同步。                                                                              |
| `COMPATIBLE`               | 指定 Oracle Database 必须保持兼容的版本。要启用客户端结果缓存，必须将此参数设置为 11.0.0.0 或更高版本。对于视图上的客户端缓存，必须将此参数设置为 11.2.0.0.0 或更高版本。                                                                                                                                                                                                          |

可选的客户端配置文件会覆盖服务器参数文件中设置的客户端结果缓存初始化参数。

> 注意：
> 
> 客户端结果缓存滞后只能通过 `CLIENT_RESULT_CACHE_LAG` 初始化参数设置。

> 另请参阅：
> 
> -   [Oracle Call Interface Programmer's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=LNOCI10103) 了解有关可以在客户端配置文件中设置的参数的信息
>     
> -   [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN) 了解有关这些客户端结果缓存初始化参数的详细信息

## 设置结果缓存模式

结果缓存模式是一种数据库设置，用于确定哪些查询有资格在服务器和客户端结果缓存中存储结果集。如果查询有资格进行缓存，则应用程序会检查结果缓存，以确定查询结果集是否存在于缓存中。如果存在，则直接从结果缓存中检索结果。否则，数据库将执行查询，将结果作为输出返回，并将其存储在结果缓存中。Oracle 建议对只读或以读取为主的数据库对象的查询使用结果缓存。

启用结果缓存后，数据库还会缓存调用非确定性 PL/SQL 函数的查询。在缓存调用此类函数的 `SELECT` 语句时，结果缓存会跟踪 PL/SQL 函数和数据库对象的数据依赖关系。但是，如果该函数使用了未被跟踪的数据（例如序列、`SYSDATE`、`SYS_CONTEXT` 和包变量），则对调用此函数的查询使用结果缓存可能会产生过时结果。在这方面，结果缓存的行为与缓存 PL/SQL 函数相同。因此，在选择启用结果缓存时，始终要考虑数据准确性以及性能。

要设置结果缓存模式：

-   设置 `RESULT_CACHE_MODE` 初始化参数的值，以确定结果缓存的行为。
    
    可以在实例（`ALTER SYSTEM`）、会话（`ALTER SESSION`）级别设置此参数，也可以在服务器参数文件中设置。
    
    [表 15-3](tuning-result-cache.zh.md) 描述了此参数的值。
    

表 15-3 RESULT\_CACHE\_MODE 参数的值

| 值 | 说明 |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `MANUAL` | 查询结果只能通过使用查询提示或表注释（table annotation）存储在结果缓存中。这是默认值，也是推荐值。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `FORCE`  | 所有结果都存储在结果缓存中。如果查询结果不在缓存中，则数据库会执行查询并将结果存储在缓存中。随后对同一 SQL 语句的执行（包括结果缓存提示）将从缓存中检索数据。会话将尽可能使用这些结果。要将查询结果排除在缓存之外，必须使用 `/*+ NO_RESULT_CACHE */` 查询提示。注意：不建议使用 `FORCE` 模式，因为数据库和客户端将尝试缓存所有查询，这可能会产生显著的性能和闩锁（latching）开销。此外，由于调用非确定性 PL/SQL 函数的查询也会被缓存，因此以这种广泛的方式启用结果缓存可能会导致结果发生实质性变化。 |

> 另请参阅：
> 
> [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN10270) 了解有关 `RESULT_CACHE_MODE` 初始化参数的信息

## 结果缓存的要求

启用结果缓存并不能保证特定结果集会被包含在服务器或客户端结果缓存中。要使结果被缓存，必须满足以下要求：

-   [读一致性要求](tuning-result-cache.zh.md)
    
-   [查询参数要求](tuning-result-cache.zh.md)
    
-   [结果缓存的限制](tuning-result-cache.zh.md)
    
