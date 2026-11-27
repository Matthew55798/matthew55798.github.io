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
