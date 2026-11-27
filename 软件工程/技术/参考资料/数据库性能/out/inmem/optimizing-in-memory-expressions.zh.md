在 IM 列存储（In-Memory Column Store）的上下文中，表达式（expression）是一个或多个值、运算符以及可解析为某个值的 SQL 或 PL/SQL 函数（仅限 `DETERMINISTIC`）的组合。

[表达式统计信息存储（Expression Statistics Store，ESS）](glossary.zh.md)会自动跟踪频繁求值（"热"）表达式的结果。您可以使用 `DBMS_INMEMORY_ADMIN` 包来捕获热表达式，将它们作为隐藏虚拟列（virtual column）进行填充，或者删除其中的部分或全部。

# 7.1 关于 IM 表达式

默认情况下，`DBMS_INMEMORY_ADMIN.IME_CAPTURE_EXPRESSIONS` 过程会识别并填充"热"表达式，这些表达式称为**内存表达式（In-Memory Expression，IM 表达式）**。

IM 表达式在堆组织表（heap-organized table）中物化为隐藏的[虚拟列](glossary.zh.md)，但其访问方式与非虚拟列相同。为了存储物化后的表达式，IM 列存储使用特殊的压缩格式，例如定宽向量（fixed-width vector）和带定宽代码的字典编码（dictionary encoding）。

> 说明：
> 
> IM 表达式不支持用于外部表（external table）。

Oracle Database 会自动识别适合在 IM 列存储中填充的候选表达式。在 `DBA_IM_EXPRESSIONS.COLUMN_NAME` 中，IM 表达式列具有前缀 `SYS_IME`。您不能直接创建 `SYS_IME` 列。例如，请考虑以下查询，该查询指定了两个表达式，别名分别为 `weekly_sal` 和 `ann_comp`：

```
SELECT employee_id, last_name, salary, commission_pct,
       ROUND(salary*12/52,2) as "weekly_sal",
       12*(salary*NVL(commission_pct,0)+salary) as "ann_comp"
FROM   employees
ORDER BY ann_comp;
```

算术表达式 `ROUND(salary*12/52,2)` 和 `12*(salary*NVL(commission_pct,0)+salary)` 计算密集且被频繁访问，因此它们是隐藏 IM 表达式列的候选。

`DBMS_INMEMORY_ADMIN` 包是管理 IM 表达式的主要接口：

-   要促使数据库识别 IM 表达式，并在下一次[重新填充（repopulation）](glossary.zh.md)期间将其添加到各自的表中，请使用 `IME_CAPTURE_EXPRESSIONS`。
    
-   要强制立即填充 IM 表达式，请使用 `IME_POPULATE_EXPRESSIONS`。
    
-   要删除 `SYS_IME` 列，请使用 `DBMS_INMEMORY_ADMIN.IME_DROP_ALL_EXPRESSIONS` 或 `DBMS_INMEMORY.IME_DROP_EXPRESSIONS`。
    

> 另请参阅：
> 
> -   "[内存外部表（In-Memory External Tables）](populating-objects-in-memory.zh.md)"
>     
> -   有关表达式的更多信息，请参阅 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF004)
>     
> -   有关 `DBMS_INMEMORY_ADMIN` 的更多信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ARPLS-GUID-94B7C99C-BB9D-46E4-9E16-5E466D99FAA6)
>     
> -   有关 `DBA_IM_EXPRESSIONS` 视图的更多信息，请参阅 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-44900E64-09C8-40AD-BC7A-A59DC70E0EDA)

## 7.1.1 IM 表达式的用途

IM 表达式通过预先计算计算密集的表达式来加速大型数据集的查询。

IM 表达式尤其有利于频繁执行的表连接（join）、投影（projection）和谓词求值。IM 表达式的主要优势如下：

-   查询无需每次都重新计算表达式。如果 IM 列存储未填充表达式结果，则数据库必须为每一行计算这些表达式，这可能非常耗费资源。数据库在填充期间会承担 CPU 开销。
    
-   IM 表达式的物化使数据库能够利用性能增强功能，例如 SIMD 向量处理和 [IMCU 修剪（IMCU pruning）](glossary.zh.md)。
    
-   数据库（而非用户）跟踪在用户指定的表达式捕获窗口内哪些表达式最活跃。
    

IM 表达式和物化视图（materialized view）解决的是同一个问题：如何避免重复求值表达式。但是，与物化视图相比，IM 表达式具有以下优势：

-   IM 表达式可以捕获未持久存储的数据。
    
    例如，IM 列存储可以根据查询中的表达式自动缓存内部计算。
    
-   要有效使用物化视图，查询中必须列出视图的所有列，或者查询必须将视图与基表连接。相比之下，任何包含 IM 表达式的查询都可以受益。
    
-   数据库会自动识别并创建 IM 表达式，这与由用户创建对象的物化视图不同。
    

> 另请参阅：
> 
> -   "[内存存储索引（In-Memory Storage Indexes）](in-memory-column-store-architecture.zh.md)"
>     
> -   "[表达式统计信息存储（Expression Statistics Store，ESS）](in-memory-column-store-architecture.zh.md)"
>     
> -   有关物化视图的更多信息，请参阅 [Oracle Database Data Warehousing Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-A7AE8E5D-68A5-4519-81EB-252EAAF0ADFF)

## 7.1.2 IM 表达式的工作原理

为了识别可作为 IM 表达式的候选表达式，数据库会查询 ESS。优化器（optimizer）使用 ESS 来维护堆组织表的表达式求值统计信息。

### 7.1.2.1 IM 表达式基础架构

IM 表达式基础架构负责计算并填充 IM 列存储中 IM 表达式、IM 虚拟列以及任何其他有用的内部计算的结果。这些优化主要使分析查询受益。

填充的结果可以包括对投影、扫描或连接表达式中使用的列进行的函数求值。IM 列存储可以根据 SQL 运行时引擎在查询求值期间计算的表达式自动缓存内部计算。

虚拟列

除了填充 IM 表达式之外，IM 列存储还可以填充[内存虚拟列（In-Memory virtual column）](glossary.zh.md)。其底层机制相同：IM 表达式就是虚拟列。但是，IM 虚拟列由用户创建并公开可见，而 IM 表达式由数据库创建且隐藏。

> 另请参阅：
> 
> "[为内存表启用和禁用列](populating-objects-in-memory.zh.md)"

静态表达式：二进制 JSON 列

IM 表达式基础架构同时支持动态表达式（IM 表达式和虚拟列）和静态表达式。

从 Oracle Database 12c 第 2 版（12.2）开始，IM 列存储支持 [OSON](glossary.zh.md)，这是一种二进制 JSON 格式，其性能优于面向行的 JSON 文本存储。查询访问实际的 JSON 数据，但使用优化的虚拟列来加速访问。

数据库使用 IM 表达式基础架构将 JSON 文本列的高效二进制表示作为虚拟列加载。如果 `MAX_STRING_SIZE` 初始化参数针对 `VARCHAR2` 数据类型设置为 `EXTENDED`，则 IM 列存储可以存储最大 32 KB 的 OSON 虚拟列。

Oracle Database 支持多个 JSON 函数：`JSON_TABLE`、`JSON_VALUE` 和 `JSON_EXISTS`。`INMEMORY_EXPRESSIONS_USAGE` 初始化参数控制动态表达式和静态表达式的行为。

> 另请参阅：
> 
> -   有关将 JSON 与 Database In-Memory 结合使用的更多信息，请参阅 [Oracle Database JSON Developer's Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ADJSN-GUID-857A2E95-28AB-4314-B654-4CB05C50D9CF)
>     
> -   有关 [`INMEMORY_EXPRESSIONS_USAGE`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN-GUID-9B926459-CA8A-4843-B9A1-4DE6F630EB45)、[`ALL_JSON_COLUMNS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-0FEC03C4-8F07-47C0-8FC0-A771EBF5D057) 和 [`MAX_STRING_SIZE`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-D424D23B-0933-425F-BC69-9C0E6724693C)，请参阅 Oracle Database Reference

### 7.1.2.2 IM 表达式的捕获

当您调用 `IME_CAPTURE_EXPRESSIONS` 过程时，数据库会查询 ESS，并识别指定时间范围内访问频率最高的 20 个（"最热"）表达式。

时间范围可以是用户指定的时间窗口、过去 24 小时或自数据库创建以来。数据库只考虑在 IM 列存储中至少已部分填充的表上的表达式。

#### 7.1.2.2.1 表达式捕获间隔

**表达式捕获间隔（expression capture interval）**是数据库对可能捕获的表达式进行求值的时间段。

从 Oracle Database 18c 开始，`DBMS_INMEMORY_ADMIN.IME_CAPTURE_EXPRESSIONS` 过程的 `snapshot` 参数接受以下定义表达式捕获间隔的值：

-   `CUMULATIVE`
    
    数据库考虑自数据库创建以来的所有表达式统计信息。
    
-   `CURRENT`
    
    数据库只考虑过去 24 小时的表达式统计信息。
    
-   `WINDOW`
    
    数据库为最近用户指定的表达式捕获窗口内跟踪的表达式添加隐藏虚拟列。该窗口通过手动调用 `IME_OPEN_CAPTURE_WINDOW` 过程打开，然后通过手动调用 `IME_CLOSE_CAPTURE_WINDOW` 过程关闭。
    
    如果捕获窗口当前处于打开状态，则数据库会考虑截至此时在当前窗口中跟踪的所有表达式，然后物化最热的表达式。要列出当前窗口中已跟踪的表达式，请使用 `SNAPSHOT = 'WINDOW'` 查询 `DBA_EXPRESSION_STATISTICS`。
    

用户定义的时间间隔（`snapshot='WINDOW'`）有助于确保只考虑在此窗口内出现的表达式进行物化。当较短的时间间隔能够代表整个工作负载时，此机制尤其有用。例如，在交易窗口期间，经纪公司可以收集表达式集合，并在 IM 列存储中将其物化，以加速整个工作负载未来的查询处理。

> 另请参阅：
> 
> 有关 [`IME_OPEN_CAPTURE_WINDOW`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ARPLS-GUID-C75097B2-961E-4824-A6F3-319AB0CC513B)、[`IME_CLOSE_CAPTURE_WINDOW`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ARPLS-GUID-2809E03B-5367-4C18-97E4-16C62F77C343) 和 [`IME_CAPTURE_EXPRESSIONS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ARPLS-GUID-70CDDB1F-A928-4AD5-9632-5F1C5DEF5DC9) 的更多信息，请参阅 Oracle Database PL/SQL Packages and Types Reference

#### 7.1.2.2.2 隐藏的 SYS\_IME 虚拟列

在捕获期间，数据库会将 20 个最热的表达式作为隐藏的 `SYS_IME` 虚拟列添加到各自的表中，并应用默认的 `INMEMORY` 列压缩子句。

如果在先前调用期间添加的 `SYS_IME` 列不再出现在最新的表达式列表中，则其属性将更改为 `NO INMEMORY`。

图 7-1 定义隐藏的 SYS\_IME 虚拟列

![alt=图 7-1 的说明如下](../.img/inmem_inmem_3v_031.png)  
[图 7-1 "定义隐藏的 SYS\_IME 虚拟列" 的说明](img_text/inmem_3v_031.zh.md)

表的 `SYS_IME` 列数上限为 50，无论属性是否为 `INMEMORY`。当表达到 50 个表达式的上限后，数据库不会添加新的 `SYS_IME` 列。要允许新的表达式，您必须使用 `DBMS_INMEMORY.IME_DROP_EXPRESSIONS` 或 `DBMS_INMEMORY_ADMIN.IME_DROP_ALL_EXPRESSIONS` 过程删除 `SYS_IME` 列。

`SYS_IME` 虚拟列和用户定义的虚拟列都计入表的 1000 列上限。例如，如果表包含 980 个非虚拟（磁盘上）列，则只能添加 20 个虚拟列。

> 另请参阅：
> 
> 有关 `DBMS_INMEMORY_ADMIN` 的更多信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ARPLS-GUID-70CDDB1F-A928-4AD5-9632-5F1C5DEF5DC9)

### 7.1.2.3 ESS 的工作原理

ESS 是优化器维护的一个存储库，用于存储表达式求值的统计信息。

对于每个表，ESS 都维护表达式统计信息，例如执行频率和求值成本。在求值谓词时，Oracle Database 会跟踪求值次数和表达式的动态成本，并提供运行时反馈。根据 ESS 统计信息，数据库可能会决定，如果某个特定表达式成为 IM 表达式，查询性能会更好。

> 说明：
> 
> 在 ESS 中为特定表缓存的表达式只涉及该表的列。当 Oracle Database 将确定性 PL/SQL 函数识别为 IM 表达式的候选时，此规则尤为重要。

图 7-2 ESS 与 IM 表达式

在此图中，ESS 已确定 `employees` 表上的两个常用表达式：`ROUND(salary*12/52,2)` 和 `12*(salary*NVL(commission_pct,0)+salary)`。当数据库在 IM 列存储中填充 `employees` 时，两个 IMCU 存储列式数据。每个 IMCU 与其唯一的 IMEU 相关联，该 IMEU 包含该 IMCU 中行的两个常用表达式的派生值。

![alt=图 7-2 的说明如下](../.img/inmem_cncpt_vm_381.png)  
[图 7-2 "ESS 与 IM 表达式" 的说明](img_text/cncpt_vm_381.zh.md)

并非每个表达式都是 IM 表达式的候选。数据库只考虑将被频繁访问的表达式。由于 IM 表达式是作为隐藏虚拟列实现的，因此它们还必须满足虚拟列的限制。

尽管 IM 列存储是 ESS 的客户端，但 ESS 独立于 Database In-Memory 功能。其他客户端（包括优化器本身）也可以使用 ESS 统计信息。

> 另请参阅：
> 
> -   "[表达式统计信息存储（Expression Statistics Store，ESS）](in-memory-column-store-architecture.zh.md)"
>     
> -   有关虚拟列的更多信息，请参阅 [Oracle Database Administrator's Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-38DBFC2E-FC6C-46E2-A7A1-6FA703F9DC01)

### 7.1.2.4 数据库如何填充 IM 表达式

在内存协调器进程（In-Memory Coordinator Process，IMCO）的指导下，空间管理工作进程（Space Management Worker Process，Wnnn）会自动将 IM 表达式加载到 IMEU 中。

数据库会在每个[内存压缩单元（In-Memory Compression Unit，IMCU）](glossary.zh.md)填充或重新填充任务中补充有关要填充哪些虚拟列（用户定义的或 IM 表达式）的信息。该决定取决于 `INMEMORY_EXPRESSION_USAGE` 和 `INMEMORY_VIRTUAL_COLUMNS` 初始化参数的设置。

> 说明：
> 
> `DBMS_INMEMORY.IME_CAPTURE_EXPRESSIONS` 过程会自动将检测到的表达式添加为隐藏虚拟列。

Wnnn 进程创建 IMCU。要创建 IMEU，这些进程会执行以下附加步骤：

1.  创建表达式值
    
2.  将值转换为列式格式，并将其压缩到内存表达式单元（In-Memory Expression Unit，IMEU）中
    
3.  将每个 IMEU 链接到其关联的 IMCU
    

> 说明：
> 
> 随着要存储在 IMEU 中的表达式数量增加，工作进程可能会消耗略多的 CPU 来计算表达式值。这种开销可能会增加填充时间。

> 另请参阅：
> 
> -   "[表达式统计信息存储（Expression Statistics Store，ESS）](in-memory-column-store-architecture.zh.md)"
>     
> -   "[空间管理工作进程（Space Management Worker Process，Wnnn）](in-memory-column-store-architecture.zh.md)"
>     
> -   "[内存表达式单元（In-Memory Expression Unit，IMEU）](in-memory-column-store-architecture.zh.md)"
>     
> -   有关 `DBMS_INMEMORY.IME_CAPTURE_EXPRESSIONS` 过程的更多信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-70CDDB1F-A928-4AD5-9632-5F1C5DEF5DC9)

### 7.1.2.5 IMEU 与 IMCU 的关系

对于任何行，物理列位于 IMCU 中，虚拟列位于关联的 IMEU 中。与 IMCU 一样，IMEU 是只读且按列组织的。

由于 IMEU 是为特定 `INMEMORY` 段创建的 IMCU 的逻辑扩展，因此默认情况下它们继承 `INMEMORY` 子句以及 Oracle RAC（真实应用集群）属性，例如 `DISTRIBUTE` 和 `DUPLICATE`。一个 IMEU 与且仅与一个 IMCU 相关联。数据库将 IMEU 作为独立结构进行管理，从而更易于添加和删除。

> 说明：
> 
> IMEU 还包含用户创建的 IM 虚拟列。

如果源数据发生更改，则数据库会在[重新填充](glossary.zh.md)期间更改 IM 表达式中的派生数据。例如，如果事务更新了表中的 100 个薪金值，则空间管理工作进程（Wnnn）会自动更新由这 100 个已更改值派生的所有 IM 表达式值。数据库会一起重新填充 IMCU 及其关联的 IMEU，而不是先重新填充所有 IMCU，然后再重新填充所有 IMEU。在 IMCU 重新填充期间，IMEU 仍可供查询使用。

## 7.1.3 IM 表达式的用户界面

`DBMS_INMEMORY_ADMIN` 包、`DBMS_INMEMORY` 包和 `INMEMORY_EXPRESSIONS_USAGE` 初始化参数控制 IM 表达式的行为。

### 7.1.3.1 INMEMORY\_EXPRESSIONS\_USAGE

`INMEMORY_EXPRESSIONS_USAGE` 初始化参数决定填充哪种类型的 IM 表达式。`INMEMORY_VIRTUAL_COLUMNS` 初始化参数控制普通（非隐藏）虚拟列的填充。

当启用 IM 列存储（`INMEMORY_SIZE` 非零）时，`INMEMORY_EXPRESSIONS_USAGE` 控制数据库填充的 IM 表达式类型。`INMEMORY_EXPRESSIONS_USAGE` 初始化参数具有以下选项：

-   `ENABLE`
    
    数据库会将静态和动态 IM 表达式都填充到 IM 列存储中。设置此值会增加某些表的 In-Memory 占用空间。这是默认值。
    
-   `STATIC_ONLY`
    
    静态配置使 IM 列存储能够缓存 OSON（二进制 JSON）列，这些列以 `IS_JSON` 检查约束进行标记。在内部，OSON 列是一个名为 `SYS_IME_OSON` 的隐藏虚拟列。
    
-   `DYNAMIC_ONLY`
    
    数据库只填充已作为 `SYS_IME` 隐藏虚拟列添加到表中的频繁使用或"热"表达式。设置此值会增加某些表的 In-Memory 占用空间。
    
-   `DISABLE`
    
    数据库不会将任何 IM 表达式（无论是静态还是动态）填充到 IM 列存储中。
    

更改 `INMEMORY_EXPRESSIONS_USAGE` 的值不会立即影响当前已填充在 IM 列存储中的 IM 表达式。例如，如果将 `INMEMORY_EXPRESSIONS_USAGE` 从 `DYNAMIC_ONLY` 更改为 `DISABLE`，则数据库不会立即删除已存储的 IM 表达式。相反，下一次重新填充会排除已禁用的 IM 表达式，从而有效地删除它们。

> 另请参阅：
> 
> -   有关将 JSON 与 Database In-Memory 结合使用的更多信息，请参阅 [Oracle Database JSON Developer's Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ADJSN-GUID-857A2E95-28AB-4314-B654-4CB05C50D9CF)
>     
> -   有关 [`INMEMORY_EXPRESSIONS_USAGE`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN-GUID-9B926459-CA8A-4843-B9A1-4DE6F630EB45) 和 [`ALL_JSON_COLUMNS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-0FEC03C4-8F07-47C0-8FC0-A771EBF5D057)，请参阅 Oracle Database Reference

### 7.1.3.2 DBMS\_INMEMORY\_ADMIN 与 DBMS\_INMEMORY

要管理 IM 表达式，请使用 `DBMS_INMEMORY_ADMIN` 和 `DBMS_INMEMORY` 包。

用于管理 IM 表达式的 PL/SQL 过程

| 包                     | 过程                          | 说明                                                                                                                             |
| --------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `DBMS_INMEMORY_ADMIN` | `IME_OPEN_CAPTURE_WINDOW`  | 此过程指示表达式捕获窗口的开始。                                                                                               |
| `DBMS_INMEMORY_ADMIN` | `IME_CLOSE_CAPTURE_WINDOW` | 此过程指示当前表达式捕获窗口的结束。                                                                                            |
| `DBMS_INMEMORY_ADMIN` | `IME_GET_CAPTURE_STATE`    | 此过程返回表达式捕获窗口的当前捕获状态以及最近一次修改的时间戳。 |
| `DBMS_INMEMORY_ADMIN` | `IME_CAPTURE_EXPRESSIONS`  | 此过程捕获指定时间范围内数据库中访问频率最高的 20 个（"最热"）表达式。         |
| `DBMS_INMEMORY_ADMIN` | `IME_POPULATE_EXPRESSIONS` | 此过程强制填充在最近一次调用 `IME_CAPTURE_EXPRESSIONS` 过程时捕获的 IM 表达式。 |
| `DBMS_INMEMORY_ADMIN` | `IME_DROP_ALL_EXPRESSIONS` | 此过程删除数据库中的所有 `SYS_IME` 虚拟列。                                                                  |
| `DBMS_INMEMORY`       | `IME_DROP_EXPRESSIONS`     | 此过程从表中删除指定的一组 `SYS_IME` 虚拟列。                                                      |

> 另请参阅：
> 
> 有关 [`DBMS_INMEMORY`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ARPLS-GUID-2333DC40-794B-434B-9B1F-9A0AF8356515) 和 [`DBMS_INMEMORY_ADMIN`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ARPLS-GUID-398720DF-7D8D-4418-B395-5F7C5FC85BC5) 包的更多信息，请参阅 Oracle Database PL/SQL Packages and Types Reference

## 7.1.4 IM 表达式的基本任务

`INMEMORY_EXPRESSIONS_USAGE` 的默认设置使数据库能够同时使用动态和静态 IM 表达式。您必须使用 `DBMS_INMEMORY_ADMIN` 在 IM 列存储中填充表达式。

通常，您按以下顺序执行 IM 表达式任务：

1.  可选：更改数据库可以使用的 IM 表达式类型。
    
    请参阅"[配置 IM 表达式使用](optimizing-in-memory-expressions.zh.md)"。
    
2.  捕获并填充 IM 表达式。
    
    请参阅"[捕获并填充 IM 表达式](optimizing-in-memory-expressions.zh.md)"。
    
3.  可选：删除部分或全部 IM 表达式。
    
    请参阅"[删除 IM 表达式](optimizing-in-memory-expressions.zh.md)"。
    

# 7.2 配置 IM 表达式使用

可选：使用 `INMEMORY_EXPRESSIONS_USAGE` 选择哪些类型的 IM 表达式有资格进行填充，或禁用所有 IM 表达式的填充。

前提条件

要使数据库能够使用 IM 表达式，必须满足以下条件：

-   `INMEMORY_SIZE` 初始化参数设置为非零值。
    
-   `COMPATIBLE` 初始化参数的值设置为 12.2.0 或更高。
    

> 说明：
> 
> 在 Oracle RAC（真实应用集群）数据库中，`INMEMORY_EXPRESSIONS_USAGE` 初始化参数不要求在每个数据库实例上具有相同的值。每个 IMCU 都独立列出虚拟列。根据初始化参数值以及填充或重新填充 IMCU 时存在的虚拟列，每个 IMCU 可能物化不同的表达式。

要配置 IM 表达式使用：

1.  以具有相应权限的用户身份登录数据库。
    
2.  要配置 IM 表达式使用，请使用 `ALTER SYSTEM` 语句将 `INMEMORY_EXPRESSIONS_USAGE` 设置为以下任一值：
    
    -   `ENABLE`（默认值）— 启用动态和静态 IM 表达式
        
    -   `STATIC_ONLY` — 仅启用静态 IM 表达式
        
    -   `DYNAMIC_ONLY` — 仅启用动态 IM 表达式
        
    -   `DISABLE` — 禁用所有 IM 表达式
        

示例 7-1 禁用 IM 表达式

以下语句禁用 IM 列存储中 IM 表达式的存储：

```
ALTER SYSTEM SET INMEMORY_EXPRESSIONS_USAGE='DISABLE' SCOPE=BOTH;
```

> 另请参阅：
> 
> 有关 `INMEMORY_EXPRESSIONS_USAGE` 的更多信息，请参阅 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-9B926459-CA8A-4843-B9A1-4DE6F630EB45)

# 7.3 捕获并填充 IM 表达式

`IME_CAPTURE_EXPRESSIONS` 过程捕获指定时间间隔内数据库中访问频率最高的 20 个（"最热"）表达式。`IME_POPULATE_EXPRESSIONS` 过程强制填充在最近一次调用 `DBMS_INMEMORY_ADMIN.IME_CAPTURE_EXPRESSIONS` 时捕获的表达式。

每当您调用 `IME_CAPTURE_EXPRESSIONS` 过程时，数据库都会查询表达式统计信息存储（Expression Statistics Store，ESS），并且只考虑在 IM 列存储中至少已部分填充的堆组织表上的表达式。数据库将 20 个最热的表达式作为隐藏虚拟列添加到各自的表中，并以字符串 `SYS_IME` 作为前缀，同时应用默认的 `INMEMORY` 列压缩子句。如果在先前调用期间添加的 `SYS_IME` 列不再位于最新的前 20 列表中，则其属性将更改为 `NO INMEMORY`。

如果您不调用 `IME_POPULATE_EXPRESSIONS`，则数据库会在其父 IMCU 重新填充时逐步重新填充 `SYS_IME` 列。如果表未被重新填充，则数据库不会重新填充由 `IME_CAPTURE_EXPRESSIONS` 过程捕获的新 `SYS_IME` 列。`IME_POPULATE_EXPRESSIONS` 通过强制重新填充来解决此问题。

在内部，`IME_POPULATE_EXPRESSIONS` 过程会对所有具有 `INMEMORY` 属性 `SYS_IME` 列的表调用 `DBMS_INMEMORY.REPOPULATE`。要在指定的表子集中填充 `SYS_IME` 列，请使用 `DBMS_INMEMORY.REPOPULATE`，而不是 `DBMS_INMEMORY_ADMIN.IME_POPULATE_EXPRESSIONS`。

前提条件

要使数据库能够捕获 IM 表达式，必须满足以下条件：

-   `INMEMORY_EXPRESSIONS_USAGE` 初始化参数必须设置为 `DISABLE` 以外的值。
    
-   `INMEMORY_SIZE` 初始化参数设置为非零值。
    
-   `COMPATIBLE` 初始化参数的值必须设置为 12.2.0 或更高。
    
-   要指定任意长度的表达式捕获窗口（而不是预定的 24 小时或永久时间跨度），您必须使用 `DBMS_INMEMORY_ADMIN.IME_OPEN_CAPTURE_WINDOW` 打开窗口，并使用 `IME_CLOSE_CAPTURE_WINDOW` 关闭窗口。该窗口在 Oracle RAC 数据库的所有实例中是全局的。
    

要捕获并填充 IM 表达式：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  如果要指定窗口的长度（而不是预定的时间跨度），请按如下方式执行 `DBMS_INMEMORY_ADMIN.IME_OPEN_CAPTURE_WINDOW`：
    
    ```
    EXEC DBMS_INMEMORY_ADMIN.IME_OPEN_CAPTURE_WINDOW();
    ```
    
    > 说明：
    > 
    > 要检查当前是否有任何表达式捕获窗口处于打开状态，请执行 `DBMS_INMEMORY_ADMIN.IME_GET_CAPTURE_STATE`。
    
3.  如果您在上一步中使用 `IME_OPEN_CAPTURE_WINDOW` 打开了窗口，请按如下方式使用 `IME_CLOSE_CAPTURE_WINDOW` 关闭它：
    
    ```
    EXEC DBMS_INMEMORY_ADMIN.IME_CLOSE_CAPTURE_WINDOW();
    ```
    
4.  执行 `DBMS_INMEMORY_ADMIN.IME_CAPTURE_EXPRESSIONS`，将 `interval` 参数设置为以下任一值：
    
    -   `CUMULATIVE`
        
        数据库考虑自数据库创建以来的所有表达式统计信息。
        
    -   `CURRENT`
        
        数据库只考虑过去 24 小时的表达式统计信息。
        
    -   `WINDOW`
        
        数据库为最近用户指定的表达式捕获窗口内跟踪的表达式添加隐藏虚拟列。该窗口通过手动调用 `IME_OPEN_CAPTURE_WINDOW` 过程打开，然后通过手动调用 `IME_CLOSE_CAPTURE_WINDOW` 过程关闭。
        
        如果捕获窗口当前处于打开状态，则数据库会考虑截至此时在当前窗口中跟踪的所有表达式，然后物化最热的表达式。要列出当前窗口中已跟踪的表达式，请使用 `SNAPSHOT = 'WINDOW'` 查询 `DBA_EXPRESSION_STATISTICS`。
        
5.  可选：要强制立即填充所有捕获的 IM 表达式，请按如下方式执行 `DBMS_INMEMORY_ADMIN.IME_POPULATE_EXPRESSIONS`：
    
    ```
    EXEC DBMS_INMEMORY_ADMIN.IME_POPULATE_EXPRESSIONS();
    ```
    

示例 7-2 在用户定义的窗口中捕获表达式

此示例演示 `WINDOW` 捕获模式的使用。您的目标是打开和关闭表达式捕获窗口，然后捕获数据库在此窗口期间跟踪的所有表达式。您执行以下步骤：

1.  打开表达式捕获窗口，生成表达式，然后关闭窗口：
    
    ```
    EXEC DBMS_INMEMORY_ADMIN.IME_OPEN_CAPTURE_WINDOW();
    -- Generate expressions for the database to track
    EXEC DBMS_INMEMORY_ADMIN.IME_CLOSE_CAPTURE_WINDOW();
    ```
    
2.  查询 `DBA_EXPRESSION_STATICS`（包含示例输出）：
    
    ```
    COL OWNER FORMAT A6
    COL TABLE_NAME FORMAT A9
    COL COUNT FORMAT 99999
    COL CREATED FORMAT A10
    COL EXPRESSION_TEXT FORMAT A29
    
    SELECT OWNER, TABLE_NAME, EVALUATION_COUNT AS COUNT, 
           CREATED, EXPRESSION_TEXT 
    FROM   DBA_EXPRESSION_STATISTICS 
    WHERE  SNAPSHOT = 'WINDOW'
    AND    OWNER = 'SH';
    
    OWNER  TABLE_NAM  COUNT CREATED    EXPRESSION_TEXT
    ------ --------- ------ ---------- -------------------------
    SH     SALES       4702 09-OCT-17  "QUANTITY_SOLD"
    SH     SALES       4702 09-OCT-17  "QUANTITY_SOLD"*"AMOUNT_SOLD"
    SH     SALES       4702 09-OCT-17  "PROD_ID"
    SH     SALES       4702 09-OCT-17  "CUST_ID"
    SH     SALES       4702 09-OCT-17  "CHANNEL_ID"
    SH     SALES       4702 09-OCT-17  "AMOUNT_SOLD"
    ```
    
    上述查询显示了 ESS 中跟踪的列以及在窗口期间为 `sh` 架构中的查询捕获的表达式。在最近的窗口期间，数据库捕获了一个表达式：`QUANTITY_SOLD*AMOUNT_SOLD`。
    
3.  使用 `IME_CAPTURE_EXPRESSIONS` 使数据库考虑当前窗口中的所有表达式进行物化：
    
    ```
    EXEC DBMS_INMEMORY_ADMIN.IME_CAPTURE_EXPRESSIONS('WINDOW');
    ```
    
4.  查询 `DBA_IM_EXPRESSIONS`（包含示例输出）：
    
    ```
    COL OWNER FORMAT a6
    COL TABLE_NAME FORMAT a9
    COL COLUMN_NAME FORMAT a25
    SET LONG 50
    SET LINESIZE 150
    
    SELECT OWNER, TABLE_NAME, COLUMN_NAME, SQL_EXPRESSION
    FROM   DBA_IM_EXPRESSIONS;
    
    OWNER  TABLE_NAM COLUMN_NAME               SQL_EXPRESSION
    ------ --------- ------------------------- -----------------------------
    SH     SALES     SYS_IME000100000025201B   "QUANTITY_SOLD"*"AMOUNT_SOLD"
    ```
    
    上述输出显示了在最近一次 `IME_CAPTURE_EXPRESSIONS` 调用中添加到表并标记为 `INMEMORY` 的所有虚拟列。数据库在重新填充表的不同 IMCU 时，会将捕获的表达式逐步填充到 IM 列存储中。
    
5.  执行以下过程以显式强制填充所有捕获的 IM 表达式：
    
    ```
    EXEC DBMS_INMEMORY_ADMIN.IME_POPULATE_EXPRESSIONS();
    ```
    
    请注意，您可以通过执行 `force` 参数设置为 `TRUE` 的 `DBMS_INMEMORY.REPOPULATE` 过程来填充特定表中的 IM 表达式。
    

示例 7-3 确定表达式捕获窗口的状态

此示例打开表达式捕获窗口，然后确定其捕获状态。

```
EXEC DBMS_INMEMORY_ADMIN.IME_OPEN_CAPTURE_WINDOW();

VARIABLE b_state VARCHAR2(25)
VARIABLE b_time  VARCHAR2(10)
EXECUTE DBMS_INMEMORY_ADMIN.IME_GET_CAPTURE_STATE(:b_state, :b_time)
PRINT b_state b_time
```

以下示例输出表明表达式捕获窗口当前处于打开状态：

```
B_STATE
--------------------------------------------------
OPEN

B_TIME
--------------------------------------------------
09-OCT-17
```

示例 7-4 捕获过去 24 小时内排名前 20 的 IM 表达式

此示例仅使用过去一天内收集的统计信息捕获 IM 表达式，然后强制立即填充：

```
EXEC DBMS_INMEMORY_ADMIN.IME_CAPTURE_EXPRESSIONS('CURRENT');
EXEC DBMS_INMEMORY_ADMIN.IME_POPULATE_EXPRESSIONS();
```

以下对 `DBA_IM_EXPRESSIONS` 的查询显示了所有标记为 `INMEMORY` 的 IME 虚拟列（提供了示例输出）：

```
COL OWNER FORMAT a6 
COL TABLE_NAME FORMAT a9 
COL COLUMN_NAME FORMAT a25
SET LONG 50
SET LINESIZE 150

SELECT OWNER, TABLE_NAME, 
       COLUMN_NAME, SQL_EXPRESSION
FROM   DBA_IM_EXPRESSIONS;

OWNER  TABLE_NAM COLUMN_NAME               SQL_EXPRESSION
------ --------- ------------------------- ---------------------------------------------
HR     EMPLOYEES SYS_IME00010000001746FD   12*("SALARY"*NVL("COMMISSION_PCT",0)+"SALARY")
HR     EMPLOYEES SYS_IME00010000001746FE   ROUND("SALARY"*12/52,2)
```

> 另请参阅：
> 
> -   有关 [`IME_CAPTURE_EXPRESSIONS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ARPLS-GUID-70CDDB1F-A928-4AD5-9632-5F1C5DEF5DC9) 和 [`IME_POPULATE_EXPRESSIONS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-ED6D684C-39B3-449F-ADE3-4D6FA4294A28) 的更多信息，请参阅 Oracle Database PL/SQL Packages and Types Reference
>     
> -   有关 `DBA_IM_EXPRESSIONS` 视图的更多信息，请参阅 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-44900E64-09C8-40AD-BC7A-A59DC70E0EDA)

# 7.4 删除 IM 表达式

`DBMS_INMEMORY_ADMIN.IME_DROP_ALL_EXPRESSIONS` 过程（procedure）会删除数据库中所有的 `SYS_IME` 表达式虚拟列（expression virtual column）。`DBMS_INMEMORY.IME_DROP_EXPRESSIONS` 过程会从表中删除一组指定的 `SYS_IME` 虚拟列。

删除 `SYS_IME` 列的典型原因是空间和性能。一个表的 `SYS_IME` 列数量上限为 50，无论其属性是 `INMEMORY` 还是 `NO INMEMORY`。当某个表达到 50 个表达式的上限后，数据库将不再添加新的 `SYS_IME` 列。要为新的表达式腾出空间，您必须使用 `DBMS_INMEMORY.IME_DROP_EXPRESSIONS` 或 `DBMS_INMEMORY_ADMIN.IME_DROP_ALL_EXPRESSIONS` 过程手动删除 `SYS_IME` 列。

`IME_DROP_ALL_EXPRESSIONS` 过程会删除所有表中全部的 `SYS_IME` 列，无论这些表是否具有 `INMEMORY` 属性。实际上，该过程相当于一个全数据库范围的复位按钮。

使用 `IME_DROP_ALL_EXPRESSIONS` 会触发删除所有包含 `SYS_IME` 列的段的全部 IMEU（内存表达式单元，In-Memory Expression Unit）和 IMCU（内存压缩单元，In-Memory Compression Unit）。例如，如果 50 个已填充的表各有一个 `SYS_IME` 列，那么 `IME_DROP_ALL_EXPRESSIONS` 会将这 50 个表全部从 IM 列存储中移除。要再次填充（populate）这些段，您必须使用 `DBMS_INMEMORY.POPULATE` 过程或执行全表扫描。

前提条件（Prerequisites）

要删除 IM 表达式，必须满足以下条件：

-   `INMEMORY_EXPRESSIONS_USAGE` 初始化参数设置为 `DISABLE` 以外的值。
    
-   `INMEMORY_SIZE` 初始化参数设置为非零值。
    
-   `COMPATIBLE` 初始化参数设置为 12.2.0 或更高版本。
    

要删除 IM 表达式：

1.  在 SQL\*Plus 或 SQL Developer 中，以拥有必要权限的用户身份登录数据库。
    
2.  执行 `DBMS_INMEMORY_ADMIN.IME_DROP_ALL_EXPRESSIONS` 或 `DBMS_INMEMORY.IME_DROP_EXPRESSIONS`。
    
    如果执行 `IME_DROP_EXPRESSIONS`，请指定以下参数：
    
    -   `schema_name` — 包含内存表（In-Memory table）的模式的名称
        
    -   `table_name` — 内存表的名称
        
    -   `column_name` — `SYS_IME` 列的名称。默认情况下，此值为 null，表示该表中的所有 `SYS_IME` 列。
        

示例 7-5 删除表中的所有 IM 表达式

此示例删除 `hr.employees` 表中的所有 IM 表达式：

```
EXEC DBMS_INMEMORY.IME_DROP_EXPRESSIONS('hr', 'employees');
```

> 另请参阅：
> 
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-9B926459-CA8A-4843-B9A1-4DE6F630EB45)（Oracle 数据库参考），以了解有关 `INMEMORY_EXPRESSIONS_USAGE` 初始化参数的更多信息
>     
> -   Oracle Database PL/SQL 包和类型参考（Oracle Database PL/SQL Packages and Types Reference），以了解有关 [`DBMS_INMEMORY.IME_DROP_EXPRESSIONS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ARPLS-GUID-F6699783-90CD-4411-AD54-1DADBD8E2BFD) 和 [`DBMS_INMEMORY_ADMIN.IME_DROP_ALL_EXPRESSIONS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ARPLS-GUID-68438F17-9806-418A-B92A-E029284D3D73) 的更多信息
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-44900E64-09C8-40AD-BC7A-A59DC70E0EDA)（Oracle 数据库参考），以了解有关 `DBA_IM_EXPRESSIONS` 数据字典视图的更多信息
