本章介绍如何调优共享池（shared pool）和大型池（large pool）。如果您正在使用自动内存管理（automatic memory management）来管理系统上的数据库内存，或者使用自动共享内存管理（automatic shared memory management）来配置系统全局区（SGA），则无需按本章所述手动调优共享池和大型池。

本章包含以下主题：

-   [关于共享池](tuning-shared-pool-and-large-pool.zh.md)
    
-   [使用共享池](tuning-shared-pool-and-large-pool.zh.md)
    
-   [配置共享池](tuning-shared-pool-and-large-pool.zh.md)
    
-   [配置大型池](tuning-shared-pool-and-large-pool.zh.md)
    

# 关于共享池

Oracle Database 使用共享池缓存多种不同类型的数据。缓存的数据包括 PL/SQL 块和 SQL 语句的文本形式与可执行形式、字典缓存数据、结果缓存数据以及其他数据。

本节介绍共享池，并包含以下主题：

-   [使用共享池的益处](tuning-shared-pool-and-large-pool.zh.md)
    
-   [共享池概念](tuning-shared-pool-and-large-pool.zh.md)
    

## 使用共享池的益处

正确使用共享池并合理确定其大小，可在以下至少四个方面减少资源消耗：

-   如果 SQL 语句位于共享池中，则可避免解析（parse）开销，从而减少系统 CPU 资源的消耗，并缩短最终用户的经过时间（elapsed time）。
    
-   闩锁（latch）资源的使用显著减少，从而提高可扩展性（scalability）。
    
-   共享池内存需求降低，因为所有应用程序都使用同一批 SQL 语句和字典资源。
    
-   I/O 减少，因为共享池中的字典元素无需访问磁盘。
    

## 共享池概念

共享池的主要组件包括：

-   库缓存（library cache）
    
    库缓存存储最近引用的 SQL 和 PL/SQL 代码的可执行（已解析或已编译）形式。
    
-   数据字典缓存（data dictionary cache）
    
    数据字典缓存存储从数据字典引用的数据。
    
-   服务器结果缓存（server result cache）（取决于配置）
    
    服务器结果缓存是一个可选的缓存，用于在共享池内存储查询和 PL/SQL 函数结果。有关服务器结果缓存的信息，请参见"[关于结果缓存](tuning-result-cache.zh.md)"。
    

共享池中的许多缓存（包括库缓存和字典缓存）会根据需要自动增大或减小。当共享池空间不足时，旧条目会被老化淘汰，以便容纳新条目。

库缓存或数据字典缓存上的缓存未命中（cache miss）比缓冲区缓存（buffer cache）上的未命中代价更高。因此，共享池的大小应确保常用数据得以缓存。

某些功能需要在共享池中进行大量内存分配，例如共享服务器（shared server）、并行查询（parallel query）或 Recovery Manager。Oracle 建议使用独立的内存区域——大型池（large pool）——来隔离这些功能所使用的系统全局区（SGA）内存。

共享池的内存分配以块（chunk）为单位进行。这种分块方式使大型对象（超过 5 KB）无需单个连续区域即可载入缓存。通过这种方式，数据库降低了因碎片化而导致连续内存耗尽的可能性。

Java、PL/SQL 或 SQL 游标有时可能会从共享池中分配大于 5 KB 的内存。为使这些分配更高效地进行，Oracle Database 会从共享池中划出一小部分。这部分被划出的内存称为保留池（reserved pool），在共享池空间不足时使用。

以下各节更详细地介绍共享池的主要组件：

-   [库缓存概念](tuning-shared-pool-and-large-pool.zh.md)
    
-   [数据字典缓存概念](tuning-shared-pool-and-large-pool.zh.md)
    
-   [SQL 共享条件](tuning-shared-pool-and-large-pool.zh.md)
    

### 库缓存概念

库缓存存储 SQL 游标、PL/SQL 程序和 Java 类的可执行形式，这些统称为应用程序代码（application code）。本节重点讨论与应用程序代码相关的调优。

当执行应用程序代码时，如果该代码先前已执行过且可以共享，Oracle Database 会尝试重用现有代码。如果 SQL 语句的已解析表示存在于库缓存中且可以共享，则数据库会重用现有代码。这称为软解析（soft parse），即库缓存命中（library cache hit）。如果 Oracle Database 无法使用现有代码，则数据库必须构建应用程序代码的新可执行版本。这称为硬解析（hard parse），即库缓存未命中（library cache miss）。有关 SQL 和 PL/SQL 语句何时可以共享的信息，请参见"[SQL 共享条件](tuning-shared-pool-and-large-pool.zh.md)"。

执行硬解析时，Oracle Database 消耗的资源比软解析时更多。软解析所使用的资源包括 CPU 和库缓存闩锁获取（latch gets）。硬解析所需的资源包括额外的 CPU、库缓存闩锁获取和共享池闩锁获取。在处理 SQL 语句时，硬解析可能发生在解析步骤或执行步骤。

当应用程序对 SQL 语句发出解析调用时，如果该语句的已解析表示不存在于库缓存中，则 Oracle Database 会解析该语句并将其解析形式存储在共享池中。为减少解析调用时的库缓存未命中，应尽可能确保所有可共享的 SQL 语句都存储在共享池中。

当应用程序对 SQL 语句发出执行调用时，如果该 SQL 语句的可执行部分已从库缓存中老化淘汰（或释放），以便为另一条语句腾出空间，则 Oracle Database 会隐式地重新解析该语句，为其创建新的共享 SQL 区（shared SQL area），然后执行该语句。这同样会导致硬解析。为减少执行调用时的库缓存未命中，请为库缓存分配更多内存。

有关硬解析和软解析的更多信息，请参见"[SQL 执行效率](designing-and-developing-for-performance.zh.md)"。

### 数据字典缓存概念

存储在数据字典缓存中的信息包括：

-   用户名
    
-   段信息
    
-   配置文件数据
    
-   表空间信息
    
-   序列号
    

数据字典缓存还存储有关模式（schema）对象的描述性信息，即元数据（metadata）。Oracle Database 在解析 SQL 游标或编译 PL/SQL 程序时使用这些元数据。

### SQL 共享条件

Oracle Database 会自动确定所发出的 SQL 语句或 PL/SQL 块是否与当前共享池中的另一条语句完全相同。

为将 SQL 语句的文本与共享池中现有的 SQL 语句进行比较，Oracle Database 会执行以下步骤：

1.  对 SQL 语句的文本进行哈希（hash）处理。
    
    如果没有匹配的哈希值，则该 SQL 语句当前不存在于共享池中，将执行硬解析。
    
2.  如果共享池中现有 SQL 语句存在匹配的哈希值，则将匹配语句的文本与经过哈希处理的语句文本进行比较，以验证它们是否完全相同。
    
    SQL 语句或 PL/SQL 块的文本必须逐字符完全相同，包括空格、大小写和注释。例如，以下语句无法使用同一个共享 SQL 区：
    
    ```
    SELECT * FROM employees;
    SELECT * FROM Employees;
    SELECT *  FROM employees;
    ```
    
    此外，仅在字面量（literal）上有所不同的 SQL 语句也不能使用同一个共享 SQL 区。例如，以下语句不会解析到同一个 SQL 区：
    
    ```
    SELECT count(1) FROM employees WHERE manager_id = 121;
    SELECT count(1) FROM employees WHERE manager_id = 247;
    ```
    
    此规则的唯一例外是当 `CURSOR_SHARING` 参数设置为 `FORCE` 时，在这种情况下，相似的语句可以共享 SQL 区。有关游标共享所涉及的代价和益处的信息，请参见"[共享游标](tuning-shared-pool-and-large-pool.zh.md)"。
    
3.  将所发出语句中引用的对象与共享池中所有现有语句引用的对象进行比较，以确保它们完全相同。
    
    SQL 语句或 PL/SQL 块中对模式对象的引用必须解析到同一模式中的同一对象。例如，如果两个用户各自发出以下 SQL 语句，但各自拥有自己的 `employees` 表，则该语句不被视为完全相同，因为该语句对每个用户引用的是不同的表：
    
    ```
    SELECT * FROM employees;
    ```
    
4.  SQL 语句中的绑定变量（bind variable）必须在名称、数据类型和长度上匹配。
    
    例如，由于绑定变量名称不同，以下语句无法使用同一个共享 SQL 区：
    
    ```
    SELECT * FROM employees WHERE department_id = :department_id;
    SELECT * FROM employees WHERE department_id = :dept_id;
    ```
    
    许多 Oracle 产品（如 Oracle Forms 和预编译器）会在将语句传递给数据库之前转换 SQL。字符统一转换为大写，空白被压缩，绑定变量被重命名，从而生成一组一致的 SQL 语句。
    
5.  会话的环境必须完全相同。
    
    例如，SQL 语句必须使用相同的优化目标进行优化。
    

> 另请参见：
> 
> [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-455358F8-D657-49A2-B32B-13A1DC53E7D2) 了解有关 `CURSOR_SHARING` 初始化参数的信息

# 使用共享池

共享池的一个重要用途是缓存 SQL 和 PL/SQL 语句的可执行版本。这样，多次执行相同的 SQL 或 PL/SQL 代码就无需硬解析所需的资源，从而显著减少 CPU、内存和闩锁的使用。

共享池还能够支持数据仓库（data warehousing）应用程序中的非共享 SQL，这些应用程序执行的是低并发、高资源消耗的 SQL 语句。在这种情况下，建议使用带字面量值的非共享 SQL。使用字面量值而非绑定变量，可以使优化器（optimizer）做出良好的列选择率（selectivity）估计，从而提供最佳的数据访问计划。

在高并发联机事务处理（OLTP）系统中，高效使用共享池可显著降低与解析相关的应用程序可扩展性问题的可能性。在 OLTP 系统中，可通过以下几种方式确保高效使用共享池及相关资源：

-   [使用共享游标](tuning-shared-pool-and-large-pool.zh.md)
    
-   [使用单用户登录和限定表引用](tuning-shared-pool-and-large-pool.zh.md)
    
-   [使用 PL/SQL](tuning-shared-pool-and-large-pool.zh.md)
    
-   [避免执行 DDL 操作](tuning-shared-pool-and-large-pool.zh.md)
    
-   [缓存序列号](tuning-shared-pool-and-large-pool.zh.md)
    
-   [控制游标访问](tuning-shared-pool-and-large-pool.zh.md)
    
-   [保持持久连接](tuning-shared-pool-and-large-pool.zh.md)
    

> 另请参见：
> 
> [Oracle Database VLDB and Partitioning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=VLDBG-GUID-8189FBCD-0A9D-4B4D-ACE9-864B2778EE07) 了解有关并行查询执行对共享池影响的信息

## 使用共享游标

对于运行同一应用程序的多个用户，重用共享 SQL 可避免硬解析。软解析可显著减少共享池和库缓存闩锁等资源的使用。

要使用共享游标：

-   尽可能在 SQL 语句中使用绑定变量而不是字面量。
    
    例如，以下两条 SQL 语句无法使用同一个共享区，因为它们无法逐字符匹配：
    
    ```
    SELECT employee_id FROM employees WHERE department_id = 10;
    SELECT employee_id FROM employees WHERE department_id = 20;
    ```
    
    用绑定变量替换字面量后，仅需一条 SQL 语句即可执行两次：
    
    ```
    SELECT employee_id FROM employees WHERE department_id = :dept_id;
    ```
    
    对于无法重写代码以使用绑定变量的现有应用程序，可使用 `CURSOR_SHARING` 初始化参数来避免部分硬解析开销，如"[共享游标](tuning-shared-pool-and-large-pool.zh.md)"中所述。
    
-   避免采用会导致大量用户发出动态、非共享 SQL 语句的应用程序设计。
    
    通常，大多数用户所需的大部分数据都可以通过预设查询来满足。仅在需要此类功能时才使用动态 SQL。
    
-   确保应用程序的用户不会更改其个人会话的优化方法和目标。
    
-   为应用程序开发人员制定以下策略：
    
    -   规范绑定变量的命名约定以及 SQL 语句和 PL/SQL 块的间距约定。
        
    -   尽可能考虑使用存储过程。
        
        多个用户发出同一个存储过程时，会自动使用同一个共享 PL/SQL 区。由于存储过程以已解析形式存储，使用它们可减少运行时解析。
        
-   对于完全相同但未被共享的 SQL 语句，请查询 `V$SQL_SHARED_CURSOR` 视图以确定游标未被共享的原因。
    
    这包括优化器设置和绑定变量不匹配。
    

> 另请参见：
> 
> [Oracle Database SQL Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TGSQL-GUID-971F4652-3950-4662-82DE-713DDEED317C) 了解有关游标共享的更多信息

## 使用单用户登录和限定表引用

在用户使用各自用户登录名登录数据库的大型 OLTP 系统中，显式限定段所有者（segment owner）而不是使用公用同义词（public synonym），可显著减少字典缓存中的条目数量。

限定表名的替代方案是通过单一用户登录名而不是各自的用户登录名连接到数据库。用户级验证可以在中间层（middle tier）本地进行。

## 使用 PL/SQL

对于拥有数千名用户、且每个用户都有自己的用户登录名和公用同义词的系统，使用存储的 PL/SQL 包可以克服许多可扩展性问题。这是因为包以所有者（owner）身份而非调用者（caller）身份执行，从而大幅减少字典缓存负载。

> 注意：
> 
> Oracle 鼓励使用定义者权限（definer's rights）包来克服可扩展性问题。使用调用者权限（invoker's rights）包时，减少字典缓存负载的益处没有那么大。

## 避免执行 DDL 操作

避免在高峰时段对高使用率段执行 DDL 操作。对这些段执行 DDL 操作通常会导致依赖的 SQL 失效，并在后续执行中重新解析。

## 缓存序列号

为频繁更新的序列号分配足够的缓存空间，可显著降低字典缓存锁的频率，从而提高可扩展性。

要为每个序列配置缓存条目数：

-   在 `CREATE` `SEQUENCE` 或 `ALTER` `SEQUENCE` 语句中使用 `CACHE` 关键字。
    

## 控制游标访问

根据应用程序工具的不同，您可以通过控制游标访问来控制应用程序执行解析调用的频率。

应用程序关闭游标或将现有游标重用于新 SQL 语句的频率，会影响会话所使用的内存量，并且往往也会影响该会话执行的解析量。与保持游标打开的应用程序相比，关闭游标或重用游标（用于不同的 SQL 语句）的应用程序所需的会话内存较少。相反，同一应用程序可能需要执行更多的解析调用，从而消耗更多的 CPU 和数据库资源

与不频繁执行的 SQL 语句关联的游标可以被关闭或重用于其他语句，因为重新执行（并重新解析）该语句的可能性较低。当包含将要重新执行的 SQL 语句的游标被关闭或重用于另一条语句时，需要进行额外的解析调用。如果该游标保持打开状态，则无需发出解析调用的开销即可重用。

控制游标访问的方式取决于您的应用程序开发工具。本节介绍用于 Oracle Database 工具的方法：

-   [使用 OCI 控制游标访问](tuning-shared-pool-and-large-pool.zh.md)
    
-   [使用 Oracle 预编译器控制游标访问](tuning-shared-pool-and-large-pool.zh.md)
    
-   [使用 SQLJ 控制游标访问](tuning-shared-pool-and-large-pool.zh.md)
    
-   [使用 JDBC 控制游标访问](tuning-shared-pool-and-large-pool.zh.md)
    
-   [使用 Oracle Forms 控制游标访问](tuning-shared-pool-and-large-pool.zh.md)
    

> 另请参见：
> 
> 各工具的相关文档，以了解有关每种工具的信息

### 使用 OCI 控制游标访问

使用 Oracle 调用接口（OCI）时，不要关闭并重新打开将要重新执行的游标。相反，应保持游标打开，并在执行前更改绑定变量中的字面量值。

当现有 SQL 语句将来会重新执行时，请避免将语句句柄（statement handle）重用于新的 SQL 语句。

### 使用 Oracle 预编译器控制游标访问

使用 Oracle 预编译器时，您可以通过设置预编译器子句（clause）来控制游标何时关闭。在 Oracle 模式下，这些子句如下：

-   `HOLD_CURSOR = YES`
    
-   `RELEASE_CURSOR = NO`
    
-   `MAXOPENCURSORS =` `desired_value`
    

预编译器子句可以在预编译器命令行或预编译器程序中指定。Oracle 建议您不要使用 ANSI 模式，在 ANSI 模式下，`HOLD_CURSOR` 和 `RELEASE_CURSOR` 的值会被互换。

> 另请参见：
> 
> 您所用语言的预编译器手册，以了解有关这些子句的信息

### 使用 SQLJ 控制游标访问

先准备 SQL 语句，然后使用绑定变量的新值重新执行该语句。游标在会话期间保持打开状态。

> 注意：
> 
> 从 Oracle Database 12c Release 2 (12.2) 开始，不再支持服务器端 SQLJ 代码，也就是说，您不能在存储过程、函数和触发器中使用 SQLJ 代码。

### 使用 JDBC 控制游标访问

如果游标将被重新执行，请避免关闭它们，因为可以将新的字面量值绑定到游标以供重新执行。另外，JDBC 通过 `setStmtCacheSize()` 方法在 JDBC 客户端内提供 SQL 语句缓存。使用此方法时，JDBC 会创建一个 JDBC 程序本地的 SQL 语句缓存。

> 另请参见：
> 
> [Oracle Database JDBC Developer's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=JJDBC-GUID-F3F4BB63-356A-4F65-81B1-5C84FC35A16D) 了解有关使用 JDBC SQL 语句缓存的信息

### 使用 Oracle Forms 控制游标访问

使用 Oracle Forms，可以在运行时、触发器级别或表单级别控制游标访问的某些方面。

## 保持持久连接

带有中间层的大型 OLTP 应用程序应保持连接，而不是为每个数据库请求进行连接和断开连接。保持持久连接可以节省 CPU 资源和数据库资源，例如闩锁。

# 配置共享池

本节介绍如何配置共享池，并包含以下主题：

-   [确定共享池大小](tuning-shared-pool-and-large-pool.zh.md)
    
-   [释放游标](tuning-shared-pool-and-large-pool.zh.md)
    
-   [缓存会话游标](tuning-shared-pool-and-large-pool.zh.md)
    
-   [共享游标](tuning-shared-pool-and-large-pool.zh.md)
    
-   [保留大型对象以防止老化淘汰](tuning-shared-pool-and-large-pool.zh.md)
    
-   [配置保留池](tuning-shared-pool-and-large-pool.zh.md)
    

## 确定共享池大小

在配置新的数据库实例时，很难确定共享池缓存的正确大小。通常，DBA 会先对缓存大小进行初步估计，然后在实例上运行具有代表性的工作负载，并检查相关统计信息，以了解缓存配置不足还是配置过度。

对于大多数 OLTP 应用程序而言，共享池大小是影响应用程序性能的重要因素。对于发出非常有限数量的独立 SQL 语句的应用程序（如决策支持系统（DSS）），共享池大小则不那么重要。

如果共享池过小，则需要使用额外资源来管理有限的可用空间。这会消耗 CPU 和闩锁资源，并导致争用（contention）。理想情况下，共享池的大小应刚好足以缓存频繁访问的对象。共享池中有大量空闲内存是对内存的浪费。在数据库运行后检查统计信息时，请确保工作负载中不存在上述任何一种错误。

本节介绍如何确定共享池大小，并包含以下主题：

-   [使用库缓存统计信息](tuning-shared-pool-and-large-pool.zh.md)
    
-   [使用共享池顾问统计信息](tuning-shared-pool-and-large-pool.zh.md)
    
-   [使用字典缓存统计信息](tuning-shared-pool-and-large-pool.zh.md)
    
-   [增加分配给共享池的内存](tuning-shared-pool-and-large-pool.zh.md)
    
-   [减少分配给共享池的内存](tuning-shared-pool-and-large-pool.zh.md)

### 使用库缓存统计信息

在调整共享池（shared pool）大小时，目标是在不过度分配内存的情况下，将多次执行的 SQL 语句缓存在库缓存（library cache）中。为实现此目标，请检查以下库缓存统计信息：

-   `RELOADS`
    
    `V$LIBRARYCACHE` 视图中的 `RELOADS` 列显示因老化（aged out）而退出缓存的已缓存 SQL 语句的重新加载（或重新解析）次数。如果应用程序有效地重用 SQL，并且在共享池大小最优的系统上运行，则该统计信息的值应接近于零。
    
-   `INVALIDATIONS`
    
    `V$LIBRARYCACHE` 视图中的 `INVALIDATIONS` 列显示库缓存数据被失效（invalidated）并不得不重新解析的次数。该统计信息的值应接近于零，尤其是在高峰负载期间的 OLTP（联机事务处理）系统上。这意味着可共享的 SQL 语句被某些操作（例如数据定义语言 DDL）失效了。
    
-   库缓存命中率（library cache hit ratio）
    
    库缓存命中率是库缓存健康状况的一个总体指标。该值应与其他统计信息一起考虑，例如硬解析（hard parse）率，以及是否存在共享池或库缓存闩锁（latch）争用。
    
-   共享池中的可用内存量
    
    要查看共享池中的可用内存量，请查询 `V$SGASTAT` 性能视图。理想情况下，可用内存应尽可能低，同时不会导致系统上发生任何重新解析。
    

以下各节介绍如何查看和检查这些库缓存统计信息：

-   [使用 V$LIBRARYCACHE 视图](tuning-shared-pool-and-large-pool.zh.md)
    
-   [计算库缓存命中率](tuning-shared-pool-and-large-pool.zh.md)
    
-   [查看共享池中的可用内存量](tuning-shared-pool-and-large-pool.zh.md)
    

#### 使用 V$LIBRARYCACHE 视图

使用 `V$LIBRARYCACHE` 视图监视反映库缓存活动的统计信息。这些统计信息反映最近一次数据库实例启动后的所有库缓存活动。

此视图中的每一行包含库缓存中保存的一种类型项的统计信息。每行所描述的项由 `NAMESPACE` 列的值标识。具有以下 `NAMESPACE` 值的行反映 SQL 语句和 PL/SQL 块的库缓存活动：

-   `SQL` `AREA`
    
-   `TABLE/PROCEDURE`
    
-   `BODY`
    
-   `TRIGGER`
    

具有其他 `NAMESPACE` 值的行反映 Oracle Database 用于依赖关系维护的对象定义的库缓存活动。

[示例 14-1](tuning-shared-pool-and-large-pool.zh.md) 显示了查询此视图以分别检查每个命名空间的查询语句。

示例 14-1 查询 V$LIBRARYCACHE 视图

```
SELECT namespace, pins, pinhits, reloads, invalidations
  FROM V$LIBRARYCACHE
 ORDER BY namespace;
```

此查询的输出可能如下所示：

```
NAMESPACE             PINS    PINHITS    RELOADS INVALIDATIONS
--------------- ---------- ---------- ---------- -------------
BODY                  8870       8819          0             0
CLUSTER                393        380          0             0
INDEX                   29          0          0             0
OBJECT                   0          0          0             0
PIPE                 55265      55263          0             0
SQL AREA          21536413   21520516      11204             2
TABLE/PROCEDURE   10775684   10774401          0             0
TRIGGER               1852       1844          0             0
```

在此示例中，输出显示：

-   对于 `SQL AREA` 命名空间，共有 21,536,413 次执行。
    
-   其中 11,204 次执行导致库缓存未命中（library cache miss），要求数据库隐式地重新解析语句或块，或者重新加载因老化而退出库缓存的对象定义。
    
-   SQL 语句被失效了两次，再次导致库缓存未命中。
    

> 注：
> 
> 此查询返回的是自实例启动以来的数据。改用在一段时间间隔内收集的统计信息可能更能识别问题。有关在一段时间间隔内收集信息的信息，请参见[自动性能诊断](automatic-performance-diagnostics.zh.md)。

> 另请参阅：
> 
> 有关 `V$LIBRARYCACHE` 视图的信息，请参见 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-3BE0F434-A392-42C9-BD77-FD2A7B72D6DB)

#### 计算库缓存命中率

要计算库缓存命中率，请使用以下公式：

```
Library Cache Hit Ratio = sum(pinhits) / sum(pins)
```

将库缓存命中率公式应用于[示例 14-1](tuning-shared-pool-and-large-pool.zh.md)可得出以下库缓存命中率：

```
SUM(PINHITS)/SUM(PINS)
----------------------
            .999466248
```

在此示例中，命中率约为 99.94%，这意味着只有 .06% 的执行导致了重新解析。

#### 查看共享池中的可用内存量

共享池中的可用内存量在 `V$SGASTAT` 视图中报告。

[示例 14-2](tuning-shared-pool-and-large-pool.zh.md) 显示了对此视图的查询。

示例 14-2 查询 V$SGASTAT 视图

```
SELECT *
  FROM V$SGASTAT
 WHERE name = 'free memory'
   AND pool = 'shared pool';
```

此查询的输出可能如下所示：

```
POOL        NAME                            BYTES
----------- -------------------------- ----------
shared pool free memory                   4928280
```

如果共享池中始终有可用内存，那么增大其大小几乎或完全没有益处。然而，仅仅因为共享池已满并不一定意味着存在问题。这可能表明系统配置良好。

### 使用共享池顾问统计信息

可用于库缓存的内存量会极大地影响 Oracle Database 的解析（parse）率。为帮助您正确调整库缓存的大小，Oracle Database 提供了以下共享池顾问视图：

-   `V$SHARED_POOL_ADVICE`
    
-   `V$LIBRARY_CACHE_MEMORY`
    
-   `V$JAVA_POOL_ADVICE`
    
-   `V$JAVA_LIBRARY_CACHE_MEMORY`
    

这些共享池顾问视图提供有关库缓存内存的信息，使您能够预测更改共享池大小会如何影响共享池中对象的老化。这些视图中的共享池顾问统计信息跟踪库缓存对共享池内存的使用情况，并预测库缓存在不同大小的共享池中的行为。使用这些视图可以确定：

-   库缓存正在使用多少内存
    
-   当前固定（pinned）了多少内存
    
-   共享池的最近最少使用（LRU）列表上有多少内存
    
-   更改共享池大小可能会损失或节省多少时间
    

当启用共享池顾问时，这些视图会显示共享池顾问统计信息。当禁用该顾问时，统计信息会重置。

以下各节将更详细地介绍这些视图：

-   [关于 V$SHARED\_POOL\_ADVICE 视图](tuning-shared-pool-and-large-pool.zh.md)
    
-   [关于 V$LIBRARY\_CACHE\_MEMORY 视图](tuning-shared-pool-and-large-pool.zh.md)
    
-   [关于 V$JAVA\_POOL\_ADVICE 和 V$JAVA\_LIBRARY\_CACHE\_MEMORY 视图](tuning-shared-pool-and-large-pool.zh.md)
    

#### 关于 V$SHARED\_POOL\_ADVICE 视图

`V$SHARED_POOL_ADVICE` 视图显示不同共享池大小下共享池中估计解析时间的信息。大小范围从当前共享池大小的 10% 或固定的库缓存内存量（取两者中较高者）到当前共享池大小的 200%，以相等间隔递增。间隔的值取决于共享池的当前大小。

> 另请参阅：
> 
> 有关 `V$SHARED_POOL_ADVICE` 视图的更多信息，请参见 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-A88630F5-B271-48B5-B863-32A58F22E2C1)

#### 关于 V$LIBRARY\_CACHE\_MEMORY 视图

`V$LIBRARY_CACHE_MEMORY` 视图显示分配给不同命名空间中库缓存内存对象的内存的有关信息。内存对象（memory object）是为了高效管理而对内存进行的内部分组。库缓存对象可能由一个或多个内存对象组成。

> 另请参阅：
> 
> 有关 `V$LIBRARY_CACHE_MEMORY` 视图的更多信息，请参见 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-BCA78008-713C-46F2-9E15-A068A2199841)

#### 关于 V$JAVA\_POOL\_ADVICE 和 V$JAVA\_LIBRARY\_CACHE\_MEMORY 视图

`V$JAVA_POOL_ADVICE` 和 `V$JAVA_LIBRARY_CACHE_MEMORY` 视图包含 Java 池顾问统计信息，这些统计信息跟踪用于 Java 的库缓存内存的相关信息，并预测更改 Java 池大小会如何影响解析率。

`V$JAVA_POOL_ADVICE` 视图显示不同 Java 池大小下 Java 池中估计解析时间的信息。大小范围从当前 Java 池大小的 10% 或固定的 Java 库缓存内存量（取两者中较高者）到当前 Java 池大小的 200%，以相等间隔递增。间隔的值取决于 Java 池的当前大小。

> 另请参阅：
> 
> 有关“[V$JAVA\_POOL\_ADVICE](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-5F080CE2-96F7-41FB-8731-82C892E6EB18)”和“[V$JAVA\_LIBRARY\_CACHE\_MEMORY](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-349DD31C-A425-4015-9827-D49F64273B00)”视图的更多信息，请参见 Oracle Database Reference

### 使用字典缓存统计信息

通常，如果共享池的大小足以满足库缓存的需求，那么它也将足以容纳字典缓存（dictionary cache）数据。

在某些情况下，数据字典缓存的未命中是意料之中的。当数据库实例启动时，数据字典缓存不包含任何数据。因此，发出的任何 SQL 语句都很可能导致缓存未命中。随着更多数据读入缓存，缓存未命中的可能性会降低。最终，数据库达到稳定状态，此时最常用的字典数据位于缓存中。在这一点上，很少发生缓存未命中。

`V$ROWCACHE` 视图中的每一行包含单一类型数据字典项的统计信息。这些统计信息反映自最近一次实例启动以来的所有数据字典活动。

[表 14-1](tuning-shared-pool-and-large-pool.zh.md) 列出了 `V$ROWCACHE` 视图中反映数据字典缓存使用情况和有效性的列。

表 14-1 V$ROWCACHE 视图中的数据字典列

| Column          | Description                                                                                                                                                                                                                            |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PARAMETER`     | 标识特定的数据字典项。对于每一行，此列中的值是带有 `dc_` 前缀的项。例如，在包含文件描述统计信息的行中，此列包含值 `dc_files`。                                                                                                        |
| `GETS`          | 显示对相应项信息的请求总数。例如，在包含文件描述统计信息的行中，此列包含对文件描述数据的请求总数。                                                                                                    |
| `GETMISSES`     | 显示未由缓存满足且需要 I/O 的数据请求数。                                                                                                                                             |
| `MODIFICATIONS` | 显示字典缓存中数据被更新的次数。                                                                                                                                                                    |

[示例 14-3](tuning-shared-pool-and-large-pool.zh.md) 显示了在应用程序运行期间查询此视图以在一段时间内监视统计信息的查询语句。派生列 `PCT_SUCC_GETS` 可视为特定项的命中率。

示例 14-3 查询 V$ROWCACHE 视图

```
column parameter format a21
column pct_succ_gets format 999.9
column updates format 999,999,999

SELECT parameter,
       sum(gets),
       sum(getmisses),
       100*sum(gets - getmisses) / sum(gets) pct_succ_gets,
       sum(modifications) updates
  FROM V$ROWCACHE
 WHERE gets > 0
 GROUP BY parameter;
```

此查询的输出可能如下所示：

```
PARAMETER              SUM(GETS) SUM(GETMISSES) PCT_SUCC_GETS      UPDATES
--------------------- ---------- -------------- ------------- ------------
dc_database_links             81              1          98.8            0
dc_free_extents            44876          20301          54.8       40,453
dc_global_oids                42              9          78.6            0
dc_histogram_defs           9419            651          93.1            0
dc_object_ids              29854            239          99.2           52
dc_objects                 33600            590          98.2           53
dc_profiles                19001              1         100.0            0
dc_rollback_segments       47244             16         100.0           19
dc_segments               100467          19042          81.0       40,272
dc_sequence_grants           119             16          86.6            0
dc_sequences               26973             16          99.9       26,811
dc_synonyms                 6617            168          97.5            0
dc_tablespace_quotas         120              7          94.2           51
dc_tablespaces            581248             10         100.0            0
dc_used_extents            51418          20249          60.6       42,811
dc_user_grants             76082             18         100.0            0
dc_usernames              216860             12         100.0            0
dc_users                  376895             22         100.0            0
```

在此示例中，输出显示以下内容：

-   已用区（used extents）、空闲区（free extents）和段（segments）存在大量的未命中和更新。这暗示数据库实例进行了大量的动态空间扩展。
    
-   将成功获取（gets）的百分比与实际获取次数进行比较，表明共享池足够大，可以充分存储字典缓存数据。
    

您还可以使用以下查询计算总体字典缓存命中率；但是，对所有缓存的数据求和会失去更细粒度的数据：

```
SELECT (SUM(gets - getmisses - fixed)) / SUM(gets) "row cache"
  FROM V$ROWCACHE;
```

### 增加分配给共享池的内存

增加共享池的内存量会增加库缓存、字典缓存和结果缓存（result cache）可用的内存量。在此之前，请查看共享池统计信息并检查：

-   `V$LIBRARYCACHE`.`RELOADS` 列的值是否接近于零
    
-   对于频繁访问的字典缓存，`V$ROWCACHE`.`GETMISSES` 列的总值与 `V$ROWCACHE`.`GETS` 的总值之比是否小于 10% 或 15%（具体取决于应用程序）
    

如果这两个条件都满足，则说明共享池的大小已足够，增加其内存很可能不会提高性能。另一方面，如果这两个条件中有任何一个未满足，并且应用程序正在有效地使用共享池，如“[使用共享池](tuning-shared-pool-and-large-pool.zh.md)”中所述，那么请考虑增加共享池的内存。

要增大共享池的大小：

-   增大 `SHARED_POOL_SIZE` 初始化参数的值，直到满足条件。
    
    此参数的最大值取决于您的操作系统。此项措施可减少执行时对 SQL 语句和 PL/SQL 块的隐式重新解析。
    

IC - 需要指向“使用初始化参数管理服务器结果缓存内存”的链接

### 减少分配给共享池的内存

如果 `V$LIBRARYCACHE`.`RELOADS` 列的值接近于零，并且共享池中的可用内存量很少，则说明共享池的大小足以存储最常访问的数据。如果共享池中始终有大量可用内存，并且您希望将这些内存分配到他处，那么请考虑减小共享池的大小。

要减小共享池的大小

-   减小 `SHARED_POOL_SIZE` 初始化参数的值，同时确保保持良好的性能。
    

## 释放游标

如果没有库缓存未命中，那么请考虑将 `CURSOR_SPACE_FOR_TIME` 初始化参数的值设置为 `TRUE`，以加快执行调用（execution call）。此参数指定是否可以从库缓存中释放游标，以便为新 SQL 语句腾出空间。

如果 `CURSOR_SPACE_FOR_TIME` 参数设置为：

-   `FALSE`（默认值），则无论与其 SQL 语句关联的应用程序游标是否处于打开状态，都可以从库缓存中释放游标。
    
    在这种情况下，Oracle Database 必须验证包含该 SQL 语句的游标位于库缓存中。
    
-   `TRUE`，则仅当与其语句关联的所有应用程序游标都已关闭时，才能释放游标。
    
    在这种情况下，Oracle Database 无需验证游标是否位于库缓存中，因为只要与其关联的应用程序游标处于打开状态，就不能释放该游标。
    

将该参数的值设置为 `TRUE` 可为 Oracle Database 节省少量时间，并可能略微提高执行调用的性能。此值还会阻止释放游标，直到关联的应用程序游标关闭为止。

在以下情况下，请勿将 `CURSOR_SPACE_FOR_TIME` 参数的值设置为 `TRUE`：

-   在执行调用中发现库缓存未命中
    
    库缓存未命中表明共享池不够大，无法容纳所有并发打开游标的共享 SQL 区（shared SQL area）。如果共享池没有足够的空间容纳新的 SQL 语句，并且此参数的值设置为 `TRUE`，则无法解析该语句，Oracle Database 会返回一个错误，指示共享内存不足。
    
-   每个用户可用于私有 SQL 区（private SQL area）的内存量不足
    
    此值还会阻止释放与打开的游标关联的私有 SQL 区。如果所有并发打开游标的私有 SQL 区填满了可用内存，以至于没有空间容纳新的 SQL 语句，则无法解析该语句，Oracle Database 会返回一个错误，指示内存不足。
    

如果共享池没有足够的空间容纳新的 SQL 语句，并且此参数的值设置为 `FALSE`，则 Oracle Database 会释放一个现有游标。尽管释放游标可能会导致后续的库缓存未命中（如果该游标被重新执行），但这比因无法解析 SQL 语句而导致应用程序停止的错误要好。

## 缓存会话游标

会话游标缓存（session cursor cache）包含 SQL 和 PL/SQL（包括递归 SQL）的已关闭会话游标。此缓存对使用 Oracle Forms 的应用程序很有用，因为从一个表单切换到另一个表单会关闭与第一个表单关联的所有会话游标。如果应用程序反复对同一组 SQL 语句发出解析调用，则重新打开会话游标可能会降低性能。通过重用游标，数据库可缩短解析时间，从而加快总体执行时间。

本节介绍会话游标缓存，并包含以下主题：

-   [关于会话游标缓存](tuning-shared-pool-and-large-pool.zh.md)
    
-   [启用会话游标缓存](tuning-shared-pool-and-large-pool.zh.md)
    
-   [调整会话游标缓存的大小](tuning-shared-pool-and-large-pool.zh.md)
    

### 关于会话游标缓存

会话游标（session cursor）表示存储在共享池中的共享子游标（child cursor）在特定会话中的实例化。每个会话游标都存储对它所实例化的子游标的引用。

Oracle Database 会检查库缓存，以确定是否已对给定语句发出了三次以上的解析请求。如果游标已被关闭三次，则 Oracle Database 会假定与该语句关联的会话游标应被缓存，并将该游标移入会话游标缓存。

同一会话随后对 SQL 语句的解析请求会在数组中搜索指向共享游标的指针。如果找到该指针，则数据库会解引用该指针，以确定共享游标是否存在。要从缓存中重用游标，缓存管理器会检查游标的缓存状态是否与当前会话和系统环境匹配。

> 注：
> 
> 重用已缓存的游标仍会计为一次解析，即使它不是硬解析。

LRU 算法会在需要时删除会话游标缓存中的条目，以便为新条目腾出空间。该缓存还使用内部基于时间的算法，使空闲一定时间的游标老化。

### 启用会话游标缓存

以下初始化参数与会话游标缓存相关：

-   `SESSION_CACHED_CURSORS`
    
    此参数设置每个会话缓存的已关闭游标的最大数量。默认值为 50。使用此参数可在同一会话中重复执行的语句重用缓存中的游标。
    
-   `OPEN_CURSORS`
    
    此参数指定一个会话可以同时打开的游标的最大数量。例如，如果其值设置为 1000，则每个会话一次最多可以打开 1000 个游标。
    

这些参数彼此独立。例如，您可以将 `SESSION_CACHED_CURSORS` 参数的值设置得高于 `OPEN_CURSORS` 参数的值，因为会话游标不会以打开状态被缓存。

要启用会话游标缓存：

1.  确定要在缓存中保留的会话游标的最大数量。
    
2.  执行以下操作之一：
    
    -   要启用静态缓存，请将 `SESSION_CACHED_CURSORS` 参数的值设置为上一步中确定的数字。
        
    -   要启用动态缓存，请执行以下语句：
        
        ```
        ALTER SESSION SET SESSION_CACHED_CURSORS = value;
        ```

### 调整会话游标缓存的大小

使用 `V$SESSTAT` 视图来确定会话游标缓存（session cursor cache）对于数据库实例而言是否大小合适。

要调整会话游标缓存的大小：

1.  查询 `V$SESSTAT` 视图，确定特定会话当前缓存的游标数量。
    
2.  查询 `V$SESSTAT` 视图，找出在会话游标缓存中找到游标的解析调用所占的百分比。
    
3.  如果以下条件成立，请考虑增大 `SESSION_CACHED_CURSORS` 参数的值：
    
    -   会话游标缓存计数接近最大值
        
    -   相对于总解析次数，会话游标缓存命中率较低
        
    -   应用程序反复对相同的查询执行解析调用
        

[示例 14-4](tuning-shared-pool-and-large-pool.zh.md) 显示了对此视图的两次查询。

示例 14-4 查询 V$SESSTAT 视图

以下查询用于找出特定会话当前缓存的游标数量：

```
SELECT a.value curr_cached, p.value max_cached,
       s.username, s.sid, s.serial#
  FROM v$sesstat a, v$statname b, v$session s, v$parameter2 p
 WHERE a.statistic# = b.statistic#  and s.sid=a.sid and a.sid=&sid
   AND p.name='session_cached_cursors'
   AND b.name = 'session cursor cache count';
```

该查询的输出可能如下所示：

```
CURR_CACHED MAX_CACHED USERNAME   SID    SERIAL#
----------- ---------- -------- ----- ----------
        49 50         APP         35        263
```

该输出显示，会话 35 当前缓存的游标数量已接近最大值。

以下查询用于找出在会话游标缓存中找到游标的解析调用所占的百分比：

```
SELECT cach.value cache_hits, prs.value all_parses,
       round((cach.value/prs.value)*100,2) as "% found in cache"
  FROM v$sesstat cach, v$sesstat prs, v$statname nm1, v$statname nm2
 WHERE cach.statistic# = nm1.statistic#
   AND nm1.name = 'session cursor cache hits'
   AND prs.statistic#=nm2.statistic#
   AND nm2.name= 'parse count (total)'
   AND cach.sid= &sid and prs.sid= cach.sid;
```

该查询的输出可能如下所示：

```
CACHE_HITS ALL_PARSES % found in cache
---------- ---------- ----------------
       34        700             4.57
```

该输出显示，与解析总次数相比，会话 35 在会话游标缓存中的命中次数较低。

在本示例中，将 `SESSION_CACHED_CURSORS` 参数的值设置为 100 可能有助于提升性能。

## 共享游标

在 SQL 解析的上下文中，完全相同语句（identical statement）是指文本与另一条语句逐字符完全相同（包括空格、大小写和注释）的 SQL 语句。相似语句（similar statement）除了某些字面量（literal）的值不同外，其余完全相同。

解析阶段会将语句文本与共享池（shared pool）中的语句进行比较，以确定该语句是否可以共享。如果 `CURSOR_SHARING` 初始化参数的值设置为 `EXACT`（默认值），并且共享池中没有完全相同的语句，则数据库不会共享 SQL 区（SQL area）。相反，每条 SQL 语句都有自己的父游标（parent cursor），并基于语句中的字面量拥有自己的执行计划。

本节介绍游标如何共享，包含以下主题：

-   [关于游标共享](tuning-shared-pool-and-large-pool.zh.md)
    
-   [强制游标共享](tuning-shared-pool-and-large-pool.zh.md)
    

### 关于游标共享

当 SQL 语句使用字面量而不是绑定变量（bind variable）时，将 `CURSOR_SHARING` 初始化参数的值设置为 `FORCE`，可使数据库用系统生成的绑定变量替换字面量。使用此技术，数据库可以减少共享 SQL 区中父游标的数量。

当 `CURSOR_SHARING` 参数的值设置为 `FORCE` 时，数据库在解析阶段执行以下步骤：

1.  在共享池中搜索完全相同的语句。
    
    如果找到完全相同的语句，则数据库跳过下一步并继续执行第 3 步。否则，数据库继续执行下一步。
    
2.  在共享池中搜索相似语句。
    
    如果未找到相似语句，则数据库执行硬解析（hard parse）。如果找到相似语句，则数据库继续执行下一步。
    
3.  继续执行解析阶段的其余步骤，以确保现有语句的执行计划适用于新语句。
    
    如果该执行计划不适用，则数据库执行硬解析。如果该执行计划适用，则数据库继续执行下一步。
    
4.  共享该语句的 SQL 区。
    

有关数据库执行的各种检查的详细信息，请参阅“[SQL 共享标准](tuning-shared-pool-and-large-pool.zh.md)”。

### 强制游标共享

最佳实践是编写可共享的 SQL，并将 `CURSOR_SHARING` 初始化参数的值设置为默认值 `EXACT`。默认情况下，Oracle Database 使用自适应游标共享（adaptive cursor sharing），使包含绑定变量的单个 SQL 语句可以使用多个执行计划。但是，对于存在大量使用字面量而非绑定变量的相似语句的应用程序，将 `CURSOR_SHARING` 参数的值设置为 `FORCE` 可以改善游标共享，从而减少内存使用、加快解析速度并减少闩锁（latch）争用。当共享池中的语句仅在字面量值上存在差异，并且由于库缓存（library cache）未命中次数过多而导致响应时间不佳时，请考虑采用此方法。在这种情况下，将 `CURSOR_SHARING` 参数的值设置为 `FORCE` 可最大限度地实现游标共享，并利用自适应游标共享根据不同的字面量取值范围生成多个执行计划。

如果存储大纲（stored outline）是在 `CURSOR_SHARING` 参数的值设置为 `EXACT` 的情况下生成的，则数据库不会使用基于字面量生成的存储大纲。为避免此问题，请在 `CURSOR_SHARING` 设置为 `FORCE` 的情况下生成大纲，并使用 `CREATE_STORED_OUTLINES` 参数。

将 `CURSOR_SHARING` 参数的值设置为 `FORCE` 存在以下缺点：

-   在软解析（soft parse）期间，数据库必须执行额外的工作才能在共享池中找到相似语句。
    
-   `SELECT` 语句中包含字面量的任何所选表达式的最大长度（由 `DESCRIBE` 返回）都会增大。但是，返回数据的实际长度不会改变。
    
-   不支持星型转换（star transformation）。
    

当 `CURSOR_SHARING` 参数的值设置为 `FORCE` 时，对于每条不同的 SQL 语句，数据库使用一个父游标和一个子游标（child cursor）。同一语句的每次执行都使用相同的执行计划。例如，考虑以下 SQL 语句：

```
SELECT *
  FROM hr.employees
 WHERE employee_id = 101;
```

如果 `CURSOR_SHARING` 参数的值设置为 `FORCE`，则数据库会像该语句包含绑定变量一样对其进行优化，并使用绑定变量窥视（bind peeking）来估算基数（cardinality）。

> 说明：
> 
> 从 Oracle Database 11g 第 2 版（11g Release 2）开始，将 `CURSOR_SHARING` 参数的值设置为 `SIMILAR` 已过时。请考虑改用自适应游标共享。

> 另请参阅：
> 
> -   有关 `CURSOR_SHARING` 初始化参数的信息，请参阅 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN10025)
>     
> -   有关自适应游标共享的信息，请参阅 [Oracle Database SQL Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TGSQL848)

## 保留大型对象以防止老化

条目加载到共享池后便无法移动。有时，随着条目的加载和老化移出（aging out），空闲内存可能会变得碎片化。共享 SQL 区和 PL/SQL 区根据与数据库缓冲区类似的 LRU 算法从共享池中老化移出。为了提高性能并避免重新解析，请防止大型 SQL 区或 PL/SQL 区从共享池中老化移出。

`DBMS_SHARED_POOL` 包使您能够将对象保留在共享内存中，这样它们就不会随正常的 LRU 机制老化移出。通过在内存碎片化发生之前使用 `DBMS_SHARED_POOL` 包加载 SQL 区和 PL/SQL 区，可以将这些对象保留在内存中。这可以确保内存可用，并防止在 SQL 区和 PL/SQL 区老化移出后被访问时出现的用户响应时间突然变慢。

请考虑使用 `DBMS_SHARED_POOL` 包：

-   在加载大型 PL/SQL 对象（例如 `STANDARD` 和 `DIUTIL` 包）时。
    
    加载大型 PL/SQL 对象时，如果较小的对象必须从共享池中老化移出以为较大的对象腾出空间，则可能会影响用户响应时间。在某些情况下，可能没有足够的内存来加载大型对象。
    
-   将常用表上已编译的触发器保留在共享池中。
    
-   支持序列。
    
    当序列从共享池中老化移出时，序列号会丢失。`DBMS_SHARED_POOL` 包将序列保留在共享池中，从而防止序列号丢失。
    

要将 SQL 区或 PL/SQL 区保留在共享内存中：

1.  确定要在内存中保留哪些包或游标。
    
2.  启动数据库。
    
3.  调用 `DBMS_SHARED_POOL`.`KEEP` 包过程来固定（pin）这些对象。
    
    此过程可确保在固定对象加载之前系统不会耗尽共享内存。在数据库实例生命周期的早期固定这些对象，可防止因在共享池中间保留一大块内存而可能导致的内存碎片化。
    

> 另请参阅：
> 
> 有关使用 `DBMS_SHARED_POOL` 过程的信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS-GUID-AF8E502A-F2C6-4015-9742-DC19AEA92E1C)

## 配置保留池

尽管 Oracle Database 会将非常大的内存请求分解为较小的块，但在某些系统上，可能仍然需要找到一块连续的内存（例如超过 5 KB；保留池分配的默认最小值是 4,400 字节）。

如果共享池中没有足够的空闲空间，则 Oracle Database 必须搜索并释放足够的内存来满足此请求。此操作可能会长时间占用闩锁资源，对并发尝试进行内存分配的其他操作造成轻微干扰。

为避免这种情况，Oracle Database 默认在共享池内部保留一小块内存区域，当共享池空间不足时数据库可以使用该区域。这个保留池使大块内存的分配更加高效。数据库可以将此内存用于 PL/SQL 和触发器编译等操作，或用于加载 Java 对象时的临时空间。从保留池分配的内存释放后，会返回到保留池。

对于大型分配，Oracle Database 按以下顺序尝试在共享池中分配空间：

1.  从共享池的未保留部分。
    
2.  从保留池。
    
    如果共享池的未保留部分空间不足，则 Oracle Database 会检查保留池是否有足够的空间。
    
3.  从内存中。
    
    如果共享池的未保留部分和保留部分空间都不足，则 Oracle Database 会尝试释放足够的内存以供分配。然后数据库会重试共享池的未保留部分和保留部分。
    

本节介绍如何配置保留池，包含以下主题：

-   [调整保留池的大小](tuning-shared-pool-and-large-pool.zh.md)
    
-   [增加分配给保留池的内存](tuning-shared-pool-and-large-pool.zh.md)
    
-   [减少分配给保留池的内存](tuning-shared-pool-and-large-pool.zh.md)
    

### 调整保留池的大小

通常，没有必要更改 Oracle Database 为保留池保留的默认空间量。但是，在某些情况下，您可能需要在共享池中为异常大的内存分配预留空间。

您可以通过设置 `SHARED_POOL_RESERVED_SIZE` 初始化参数的值来设置保留池大小。`SHARED_POOL_RESERVED_SIZE` 参数的默认值是 `SHARED_POOL_SIZE` 参数的 5%。

如果将 `SHARED_POOL_RESERVED_SIZE` 参数的值设置为超过 `SHARED_POOL_SIZE` 参数值的一半，则 Oracle Database 会返回错误，因为数据库不允许您为保留池预留过多内存。操作系统可用的内存量也可能限制共享池的大小。通常，请将 `SHARED_POOL_RESERVED_SIZE` 参数的值设置为不超过 `SHARED_POOL_SIZE` 参数值的 10%。在大多数系统上，如果共享池经过适当调整，此值就足够了。如果增大此值，则数据库会从共享池中占用更多内存，从而减少可供较小分配使用的未保留共享池内存量。

在调整这些参数时，请使用 `V$SHARED_POOL_RESERVED` 视图中的统计信息。在具有充足空闲内存可以增大 SGA 大小的系统上，`REQUEST_MISSES` 统计信息的值应等于零。如果系统受操作系统内存限制，则目标是使 `REQUEST_FAILURES` 统计信息等于零，或者至少防止其值增大。如果无法达到这些目标值，请增大 `SHARED_POOL_RESERVED_SIZE` 参数的值。同时，将 `SHARED_POOL_SIZE` 参数的值增大相同的量，因为保留列表（reserved list）取自共享池。

`V$SHARED_POOL_RESERVED` 固定视图还可以指示 `SHARED_POOL_SIZE` 参数的值何时过小。如果 `REQUEST_FAILURES` 统计信息大于零且不断增大，则可能属于这种情况。如果启用了保留列表，则减小 `SHARED_POOL_RESERVED_SIZE` 参数的值。如果未启用保留列表，则增大 `SHARED_POOL_SIZE` 参数的值，如“[增加分配给共享池的内存](tuning-shared-pool-and-large-pool.zh.md)”中所述。

### 增加分配给保留池的内存

如果 `REQUEST_FAILURES` 统计信息的值大于零且不断增大，则说明保留池过小。在这种情况下，请增加保留池可用的内存量。

> 说明：
> 
> 增加保留列表上的可用内存量不会影响不从保留列表分配内存的用户。

要增大保留池的大小：

-   相应地增大 `SHARED_POOL_RESERVED_SIZE` 和 `SHARED_POOL_SIZE` 初始化参数的值。
    
    您为这些参数选择的值取决于系统的 SGA 大小限制，如“[调整保留池的大小](tuning-shared-pool-and-large-pool.zh.md)”中所述。
    

### 减少分配给保留池的内存

如果出现以下情况，则说明保留池过大：

-   `REQUEST_MISSES` 统计信息为零或没有增大
    
-   `FREE_SPACE` 统计信息大于或等于 `SHARED_POOL_RESERVED_SIZE` 最小值的 50%
    

如果这两个条件中的任何一个成立，请减少保留池可用的内存量。

要减小保留池的大小：

-   减小 `SHARED_POOL_RESERVED_SIZE` 初始化参数的值。
    

# 配置大型池

与共享池不同，大型池（large pool）没有 LRU 列表。Oracle Database 不会尝试将对象从大型池中老化移出。如果数据库实例使用以下任何 Oracle Database 功能，请考虑配置大型池：

-   共享服务器（shared server）
    
    在共享服务器架构中，每个客户端进程的会话内存包含在共享池中。
    
-   并行查询
    
    并行查询使用共享池内存来缓存并行执行消息缓冲区。
    
-   恢复管理器
    
    恢复管理器（Recovery Manager，RMAN）在备份和恢复操作期间使用共享池来缓存 I/O 缓冲区。对于 I/O 服务器进程、备份和恢复操作，Oracle Database 会分配大小为几百 KB 的缓冲区。
    

本节介绍如何为共享服务器架构配置大型池，包含以下主题：

-   [为共享服务器架构配置大型池](tuning-shared-pool-and-large-pool.zh.md)
    
-   [为并行查询配置大型池](tuning-shared-pool-and-large-pool.zh.md)
    
-   [调整大型池的大小](tuning-shared-pool-and-large-pool.zh.md)
    
-   [限制用户会话的内存使用](tuning-shared-pool-and-large-pool.zh.md)
    
-   [使用三层连接减少内存使用](tuning-shared-pool-and-large-pool.zh.md)
    

> 另请参阅：
> 
> -   有关大型池的信息，请参阅 [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT-GUID-1ECB5213-AC4E-4BB4-9113-91C761676B34)
>     
> -   有关使用恢复管理器调整大型池大小的信息，请参阅 [Oracle Database Backup and Recovery User's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=BRADV89857)

## 为共享服务器架构配置大型池

由于 Oracle Database 会将共享池内存分配给共享服务器会话，因此可供库缓存和数据字典缓存（data dictionary cache）使用的共享池内存量会减少。如果从不同的池分配共享服务器会话内存，则可以将共享池保留用于缓存共享 SQL。

Oracle 建议使用大型池为共享服务器架构分配用户全局区（User Global Area，UGA）。使用大型池而非共享池可以减少共享池的碎片化，并消除因共享 SQL 缓存缩小而产生的性能开销。

默认情况下，不会配置大型池。如果不配置大型池，则 Oracle Database 会使用共享池来存放共享服务器用户会话内存。如果确实配置了大型池，则在采用共享服务器架构时，Oracle Database 仍会从共享池为每个配置的会话分配固定数量的内存（约 10K）。无论哪种情况，都请考虑相应地增大共享池的大小。

> 说明：
> 
> 尽管使用共享服务器会增加共享内存的使用，但内存使用的总量会减少。这是因为进程数量较少；因此，与专用服务器（dedicated server）环境相比，Oracle Database 在使用共享服务器时使用的 PGA 内存较少。

> 提示：
> 
> 要指定数据库允许的最大并发共享服务器会话数，请使用 `CIRCUITS` 初始化参数。

> 提示：
> 
> 为在使用共享服务器时获得最佳的排序操作性能，请将 `SORT_AREA_SIZE` 和 `SORT_AREA_RETAINED_SIZE` 初始化参数的值设置为相同值。这样可以将排序结果保留在大型池中，而不是写入磁盘。

## 为并行查询配置大型池

在未启用自动内存管理（Automatic Memory Management）或自动共享内存管理（Automatic Shared Memory Management）时，并行查询会使用共享池内存来缓存并行执行消息缓冲区。在共享池中缓存并行执行消息缓冲区会增加其工作负载，并可能导致碎片化。

为避免对性能产生可能的负面影响，Oracle 建议在使用并行查询时不要手动管理 SGA 内存。相反，您应该启用自动内存管理或自动共享内存管理，以确保使用大型池来缓存并行执行内存缓冲区。

> 另请参阅：
> 
> -   “[自动内存管理](database-memory-allocation.zh.md)”
>     
> -   “[自动共享内存管理](database-memory-allocation.zh.md)”
>     
> -   [Oracle Database VLDB and Partitioning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=VLDBG-GUID-7ED3242C-D2FF-4279-AF8A-C7CFB7ED5F2A)

## 调整大型池的大小

在大型池中存储与共享服务器相关的 UGA 时，Oracle Database 使用的 UGA 确切数量取决于应用程序。每个应用程序为会话信息所需的内存量不同，大型池的配置应反映内存需求。

Oracle Database 收集会话使用的内存统计信息，并将其存储在 `V$SESSTAT` 视图中。[表 14-2](tuning-shared-pool-and-large-pool.zh.md) 列出了此视图中反映会话 UGA 内存的统计信息。

表 14-2 V$SESSTAT 视图中的内存统计信息

| 统计信息                | 说明                                                                |
| ------------------------ | -------------------------------------------------------------------------- |
| `session UGA memory`     | 显示分配给会话的内存量（以字节为单位）。              |
| `session UGA memory max` | 显示曾经分配给会话的最大内存量（以字节为单位）。 |

使用此视图确定大型池的正确大小有两种方法。一种方法是根据同时处于活动状态的会话数来配置大型池的大小。为此，请观察典型用户的 UGA 内存使用量，并将该数量乘以估计的用户会话数。例如，如果共享服务器为典型用户会话存储会话信息需要 200K 到 300K，并且您预计同时有 100 个活动用户会话，则将大型池配置为 30 MB。

另一种方法是计算所有用户会话正在使用的内存总量和最大内存量。[示例 14-5](tuning-shared-pool-and-large-pool.zh.md) 显示了为完成此操作而对 `V$SESSTAT` 和 `V$STATNAME` 视图进行的两次查询。

示例 14-5 查询 V$SESSTAT 和 V$STATNAME 视图

在应用程序运行期间，发出以下查询：

```
SELECT SUM(value) || ' bytes' "total memory for all sessions"
  FROM V$SESSTAT, V$STATNAME
 WHERE name = 'session uga memory'
   AND V$SESSTAT.STATISTIC# = V$STATNAME.STATISTIC#;
```

```
SELECT SUM(value) || ' bytes' "total max mem for all sessions"
  FROM V$SESSTAT, V$STATNAME
 WHERE name = 'session uga memory max'
   AND V$SESSTAT.STATISTIC# = V$STATNAME.STATISTIC#;
```

这些查询还从 `V$STATNAME` 视图中进行选择，以获取 `session memory` 和 `max session memory` 的内部标识符。

这些查询的输出可能如下所示：

```
TOTAL MEMORY FOR ALL SESSIONS
-----------------------------
157125 BYTES
```

```
TOTAL MAX MEM FOR ALL SESSIONS
------------------------------
417381 BYTES
```

第一次查询的结果显示，当前分配给所有会话的内存为 157,125 字节。该值是内存总量，其位置取决于会话连接到数据库的方式。如果会话连接到专用服务器进程，则此内存属于用户进程内存的一部分。如果会话连接到共享服务器进程，则此内存属于共享池的一部分。

第二次查询的结果显示，所有会话的最大内存大小之和为 417,381 字节。第二次结果大于第一次结果，因为某些会话在分配了最大内存量之后已释放了部分内存。

使用任一查询的结果来确定共享池的正确大小。第一个值可能比第二个值更准确，除非您预计所有会话会同时达到其最大分配量。

要调整大型池的大小：

1.  通过检查 `V$SGASTAT` 视图中的 `POOL` 列，验证对象内存所在的池（共享池或大型池）。
    
2.  为 `LARGE_POOL_SIZE` 初始化参数设置一个值。
    
    此参数的最小值为 300K。

## 限制用户会话的内存使用

要限制每个客户端会话从 SGA 使用的内存，请使用 `PRIVATE_SGA` 设置资源限制。

`PRIVATE_SGA` 定义会话从 SGA 使用的内存字节数。不过，该参数很少使用，因为大多数 DBA 不会按用户限制 SGA 消耗。

> 另请参阅：
> 
> 有关设置 `PRIVATE_SGA` 资源限制的信息，请参阅 [Oracle Database SQL Language Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=SQLRF00814)

## 使用三层连接减少内存使用

如果连接用户数量较多，可考虑通过实施三层连接来减少内存使用。使用事务处理（TP）监视器仅适用于纯事务模型，因为锁和未提交的 DML（数据操作语言）操作无法在调用之间保持。

使用共享服务器环境：

-   与 TP 监视器相比，对应用程序设计的限制要少得多。

-   通过使用户共享服务器池，大幅减少操作系统进程数量和上下文切换。

-   尽管共享服务器模式会使用更多 SGA，但能显著降低总体内存使用量。
