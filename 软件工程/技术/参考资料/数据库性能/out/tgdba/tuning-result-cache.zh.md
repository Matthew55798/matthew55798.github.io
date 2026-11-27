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

![alt=图 15-1 的说明如下](../.img/tgdba_figure_151_client_result_cache.gif)  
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

### 读一致性要求

快照若要可重用，必须具有读一致性（read consistency）。结果集若要符合缓存条件，必须满足以下条件之一：

-   用于构建结果的读一致性快照必须检索数据最新、已提交的状态。
    
-   查询使用闪回查询（flashback query）指向明确的某个时间点。
    

如果当前会话存在引用查询中对象的活动事务，则该查询的结果不符合缓存条件。

### 查询参数要求

如果查询等价且参数值相同，则使用变量值进行参数化的缓存结果可以被重用。不同的值或绑定变量（bind variable）名称可能导致缓存未命中（cache miss）。如果查询中使用了以下任一构造，则结果会被参数化：

-   绑定变量
    
-   SQL 函数 `DBTIMEZONE`、`SESSIONTIMEZONE`、`USERENV/SYS_CONTEXT`（使用常量变量）、`UID` 和 `USER`
    
-   NLS 参数
    

### 结果缓存的限制

当查询中出现以下对象或函数时，无法缓存结果：

-   临时表以及 `SYS` 或 `SYSTEM` 模式（schema）中的表
    
-   序列（sequence）的 `CURRVAL` 和 `NEXTVAL` 伪列
    
-   SQL 函数 `CURRENT_DATE`、`CURRENT_TIMESTAMP`、`LOCAL_TIMESTAMP`、`USERENV/SYS_CONTEXT`（使用非常量变量）、`SYS_GUID`、`SYSDATE` 和 `SYSTIMESTAMP`
    

客户端结果缓存（client result cache）对结果缓存还有其他额外限制。

> 说明：
> 
> 结果缓存不适用于以只读模式打开的 Active Data Guard 备用数据库。

> 另请参阅：
> 
> 有关客户端结果缓存的其他限制的信息，请参阅 [Oracle Call Interface 程序员指南](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=LNOCI10103)

# 指定用于结果缓存的查询

本节介绍如何指定用于结果缓存的查询，包含以下主题：

-   [使用 SQL 结果缓存提示（hint）](tuning-result-cache.zh.md)
    
-   [使用结果缓存表注释](tuning-result-cache.zh.md)
    

## 使用 SQL 结果缓存提示

在应用程序级别使用结果缓存提示来控制缓存行为。SQL 结果缓存提示优先于结果缓存模式（result cache mode）和结果缓存表注释。

本节介绍如何使用 SQL 结果缓存提示，包含以下主题：

-   [使用 RESULT\_CACHE 提示](tuning-result-cache.zh.md)
    
-   [使用 NO\_RESULT\_CACHE 提示](tuning-result-cache.zh.md)
    
-   [在视图中使用 RESULT\_CACHE 提示](tuning-result-cache.zh.md)
    

> 另请参阅：
> 
> 有关 `RESULT_CACHE` 和 `NO_RESULT_CACHE` 提示的信息，请参阅 [Oracle Database SQL 语言参考](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=SQLRF-GUID-06C047B1-133B-4211-9949-5FE9C0659D44)

### 使用 RESULT\_CACHE 提示

当结果缓存模式为 `MANUAL` 时，`/*+ RESULT_CACHE */` 提示指示数据库缓存查询块的结果，并在将来的执行中使用缓存的结果。

[示例 15-3](tuning-result-cache.zh.md) 显示了一个使用 `RESULT_CACHE` 提示的查询。

示例 15-3 使用 RESULT\_CACHE 提示

```
SELECT /*+ RESULT_CACHE */ prod_id, SUM(amount_sold)
  FROM sales 
 GROUP BY prod_id
 ORDER BY prod_id;
```

在此示例中，该查询指示数据库缓存对 `sales` 表查询的行。

### 使用 NO\_RESULT\_CACHE 提示

`/*+ NO_RESULT_CACHE */` 提示指示数据库不要将结果缓存在服务器或客户端结果缓存中。

[示例 15-4](tuning-result-cache.zh.md) 显示了一个使用 `NO_RESULT_CACHE` 提示的查询。

示例 15-4 使用 NO\_RESULT\_CACHE 提示

```
SELECT /*+ NO_RESULT_CACHE */ prod_id, SUM(amount_sold) 
  FROM sales 
 GROUP BY prod_id
 ORDER BY prod_id;
```

在此示例中，该查询指示数据库不要缓存对 `sales` 表查询的行。

### 在视图中使用 RESULT\_CACHE 提示

`RESULT_CACHE` 提示仅适用于指定该提示的查询块。如果提示仅在视图中指定，则只缓存这些结果。视图缓存具有以下特征：

-   视图必须是以下类型之一：
    
    -   标准视图（使用 `CREATE ... VIEW` 语句创建的视图）
        
    -   在 `SELECT` 语句的 `FROM` 子句中指定的内联视图（inline view）
        
    -   使用 `WITH` 子句创建的内联视图
        
-   带有相关列（对外部查询块的引用）的视图查询结果不能被缓存。
    
-   查询结果存储在服务器结果缓存（server result cache）中，而不是客户端结果缓存中。
    
-   缓存视图不会与其外部（或引用它的）查询块合并。
    
    向内联视图添加 `RESULT_CACHE` 提示会禁用外部查询与内联视图之间的优化，以最大限度地提高缓存结果的可重用性。
    

以下示例显示了对内联视图 `view1` 的查询。

```
SELECT *
  FROM ( SELECT /*+ RESULT_CACHE */ department_id, manager_id, count(*) count
           FROM hr.employees 
          GROUP BY department_id, manager_id ) view1
 WHERE department_id = 30;
```

在此示例中，对 `view1` 的 `SELECT` 语句是外部块，而对 `employees` 的 `SELECT` 语句是内部块。由于 `RESULT_CACHE` 提示仅在内部块中指定，因此内部查询的结果存储在服务器结果缓存中，而外部查询的结果不会被缓存。

假设同一会话运行对视图 `view2` 的查询，如下例所示。

```
WITH view2 AS
( SELECT /*+ RESULT_CACHE */ department_id, manager_id, count(*) count
    FROM hr.employees 
   GROUP BY department_id, manager_id ) 
SELECT *
  FROM view2 
 WHERE count BETWEEN 1 and 5;
```

在此示例中，由于 `RESULT_CACHE` 提示仅在 `WITH` 子句的查询块中指定，因此对 `employees` 查询的结果符合缓存条件。由于第一个示例中的查询已缓存这些结果，因此第二个示例中 `WITH` 子句中的 `SELECT` 语句可以检索缓存的行。

## 使用结果缓存表注释

您还可以使用表注释来控制结果缓存。表注释影响整个查询，而不是查询的片段。使用表注释的主要好处是无需在应用程序级别向查询添加结果缓存提示。由于表注释的优先级低于 SQL 结果缓存提示，您可以在查询级别使用提示来覆盖表和会话设置。

[表 15-4](tuning-result-cache.zh.md) 描述了 `RESULT_CACHE` 表注释的有效值。

表 15-4 RESULT\_CACHE 表注释的值

| 值         | 说明                                                                                                                                                                                                                                                                                                                                    |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DEFAULT` | 如果查询中至少有一个表设置为 `DEFAULT`，则不会在表级别为此查询启用结果缓存，除非 `RESULT_CACHE_MODE` 初始化参数设置为 `FORCE` 或指定了 `RESULT_CACHE` 提示。这是默认值。                                                                                             |
| `FORCE`   | 如果查询的所有表都标记为 `FORCE`，则该查询的结果将被考虑用于缓存。表注释 `FORCE` 优先于在会话级别设置的 `RESULT_CACHE_MODE` 参数值 `MANUAL`。                                                                                                                             |

本节介绍如何使用 `RESULT_CACHE` 表注释，包含以下主题：

-   [使用 DEFAULT 表注释](tuning-result-cache.zh.md)
    
-   [使用 FORCE 表注释](tuning-result-cache.zh.md)
    

### 使用 DEFAULT 表注释

`DEFAULT` 表注释可阻止数据库在表级别缓存结果。

[示例 15-5](tuning-result-cache.zh.md) 显示了一条使用 `DEFAULT` 表注释创建表 `sales` 的 `CREATE` `TABLE` 语句，以及对该表的查询。

示例 15-5 使用 DEFAULT 表注释

```
CREATE TABLE sales (...) RESULT_CACHE (MODE DEFAULT);

SELECT prod_id, SUM(amount_sold)
  FROM sales 
 GROUP BY prod_id 
 ORDER BY prod_id;
```

在此示例中，创建 `sales` 表时使用了禁用结果缓存的表注释。该示例还显示了对 `sales` 表的查询，由于该表注释，其结果不会被考虑用于缓存。

> 另请参阅：
> 
> 有关 `CREATE` `TABLE` 语句及其语法的信息，请参阅 [Oracle Database SQL 语言参考](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=SQLRF01402)

### 使用 FORCE 表注释

FORCE 表注释强制数据库在表级别缓存结果。

对于在 [示例 15-5](tuning-result-cache.zh.md) 中创建的 `sales` 表，假设您决定对该表强制进行结果缓存，则可以使用 `FORCE` 表注释来实现。

[示例 15-6](tuning-result-cache.zh.md) 显示了一条在 `sales` 表上使用 `FORCE` 表注释的 `ALTER` `TABLE` 语句。

示例 15-6 使用 FORCE 表注释

```
ALTER TABLE sales RESULT_CACHE (MODE FORCE);

SELECT prod_id, SUM(amount_sold)
  FROM sales 
 GROUP BY prod_id 
HAVING prod_id=136;

SELECT /*+ NO_RESULT_CACHE */ * 
  FROM sales
 ORDER BY time_id DESC;
```

此示例包含对 `sales` 表的两个查询。第一个查询使用频繁且返回的行数较少，由于表注释而符合缓存条件。第二个查询是一次性查询，返回的行数较多，使用提示来阻止结果缓存。

# 监视结果缓存

要查看有关服务器和客户端结果缓存的信息，请查询相关的数据库视图和表。

[表 15-5](tuning-result-cache.zh.md) 描述了用于监视结果缓存的最有用的视图和表。

表 15-5 包含结果缓存相关信息的视图和表

| 视图/表                                   | 说明                                                                                                                                                                                                                                                                                                                                                                                                               |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `V$RESULT_CACHE_STATISTICS`               | 列出各种服务器结果缓存设置和内存使用统计信息。                                                                                                                                                                                                                                                                                                                                                                    |
| `V$RESULT_CACHE_MEMORY`                   | 列出服务器结果缓存中的所有内存块及其相应的统计信息。                                                                                                                                                                                                                                                                                                                                                              |
| `V$RESULT_CACHE_OBJECTS`                  | 列出其结果位于服务器结果缓存中的所有对象及其属性。                                                                                                                                                                                                                                                                                                                                                                |
| `V$RESULT_CACHE_DEPENDENCY`               | 列出服务器结果缓存中结果之间的依赖关系详细信息以及这些结果之间的依赖。                                                                                                                                                                                                                                                                                                                                          |
| `CLIENT_RESULT_CACHE_STATS$`              | 存储从 OCI 客户端进程获得的客户端结果缓存的缓存设置和内存使用统计信息。此统计表包含每个使用结果缓存的客户端进程的条目。客户端进程终止后，数据库会从该表中删除它们的条目。客户端表包含与 `V$RESULT_CACHE_STATISTICS` 类似的信息。                                                                                                                                                         |
| `DBA_TABLES`, `USER_TABLES`, `ALL_TABLES` | 包含一个 `RESULT_CACHE` 列，该列显示表的 结果缓存模式注释。如果表没有注释，则此列显示 `DEFAULT`。此列同时适用于服务器和客户端结果缓存。                                                                                                                                                                                                                                                                    |

> 另请参阅：
> 
> 有关这些视图和表的更多信息，请参阅 [Oracle Database 参考](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN)

以下示例显示了对 `V$RESULT_CACHE_STATISTICS` 视图的查询，用于监视服务器结果缓存统计信息。

```
COLUMN name FORMAT a20
SELECT name, value
  FROM V$RESULT_CACHE_STATISTICS;
```

此查询的输出可能如下所示：

```
NAME                          VALUE
--------------------     ----------
Block Size (Bytes)             1024
Block Count Maximum            3136
Block Count Current              32
Result Size Maximum (Blocks)    156
Create Count Success              2
Create Count Failure              0
Find Count                        0
Invalidation Count                0
Delete Count Invalid              0
Delete Count Valid                0
```

以下示例显示了对 `CLIENT_RESULT_CACHE_STATS$` 表的查询，用于监视客户端结果缓存统计信息。

```
SELECT stat_id, SUBSTR(name,1,20), value, cache_id
  FROM CLIENT_RESULT_CACHE_STATS$
 ORDER BY cache_id, stat_id;
```

此查询的输出可能如下所示：

```
STAT_ID    NAME OF STATISTICS      VALUE   CACHE_ID
=======    ==================      =====   ========
    1      Block Size               256         124
    2      Block Count Max          256         124
    3      Block Count Current      128         124
    4      Hash Bucket Count       1024         124
    5      Create Count Success      10         124
    6      Create Count Failure       0         124
    7      Find Count                12         124
    8      Invalidation Count         8         124
    9      Delete Count Invalid       0         124
   10      Delete Count Valid         0         124
```

`CLIENT_RESULT_CACHE_STATS$` 表包含执行客户端结果缓存的每个活动客户端进程的统计条目。每个客户端进程都有一个唯一的缓存 ID。

要查找执行客户端缓存的会话的客户端连接信息：

1.  从 `GV$SESSION_CONNECT_INFO` 视图中与 `CLIENT_RESULT_CACHE_STATS$` 表中的 `CACHE_ID` 列对应的 `CLIENT_REGID` 列获取会话 ID。
    
2.  查询 `GV$SESSION_CONNECT_INFO` 和 `GV$SESSION` 视图中的相关列。
    

对于服务器和客户端结果缓存统计信息，针对结果缓存进行优化的数据库，其 `Create Count Failure` 和 `Delete Count Valid` 统计信息应显示相对较低的值，而 `Find Count` 统计信息应显示相对较高的值。
