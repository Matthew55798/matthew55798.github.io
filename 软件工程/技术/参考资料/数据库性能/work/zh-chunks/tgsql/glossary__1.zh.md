## 哈希聚簇（hash cluster）

一种表聚簇（table cluster），与索引聚簇（indexed cluster）类似，不同之处在于索引键被替换为哈希函数（hash function）。不存在独立的聚簇索引。在哈希聚簇中，数据即索引。

## 哈希冲突（hash collision）

将多个输入值哈希到同一个输出值。

## 哈希函数（hash function）

一种对任意长度的输入值进行运算并返回固定长度哈希值的函数。

## 哈希连接（hash join）

一种用于连接大数据集的方法。数据库使用两个数据集中较小的一个，在内存中基于连接键（join key）构建哈希表（hash table）。然后扫描较大的数据集，探测哈希表以查找要连接的行。

## 哈希扫描（hash scan）

表聚簇的一种访问路径（access path）。数据库使用哈希扫描，根据哈希值在哈希聚簇中定位行。在哈希聚簇中，具有相同哈希值的所有行都存储在同一个数据块（data block）中。要执行哈希扫描，Oracle Database 首先将哈希函数应用于语句指定的聚簇键（cluster key）值，以获得哈希值，然后扫描包含具有该哈希值的行的数据块。

## 哈希表（hash table）

一种内存数据结构，在哈希连接中将连接键与行关联起来。例如，在 `employees` 表与 `departments` 表的连接中，连接键可能是部门 ID。哈希函数使用连接键生成哈希值。该哈希值用作数组（即哈希表）中的索引。

## 哈希值（hash value）

在哈希聚簇中，用于标识存储桶（bucket）的唯一数字 ID。Oracle Database 使用的哈希函数接受无限数量的哈希键值作为输入，并将它们归入有限数量的存储桶中。每个哈希值都映射到某个数据库块地址，该块存储与哈希键值（部门 10、20、30 等）对应的行。

## 哈希（hashing）

一种数学技术，将无限的输入值集合映射到有限的输出值集合（称为哈希值）。哈希对于在哈希表中快速查找数据非常有用。

## 堆组织表（heap-organized table）

一种数据行在磁盘上以无特定顺序存储的表。默认情况下，`CREATE TABLE` 创建的是堆组织表。

## 等高直方图（height-balanced histogram）

一种直方图，其中列值被划分到各个存储桶中，使每个存储桶包含大致相同数量的行。

## 提示（hint）

通过 SQL 语句中的注释传递给[优化器（optimizer）](glossary.zh.md)的指令。优化器使用提示为该语句选择执行计划（execution plan）。

## 直方图（histogram）

一种特殊的列统计信息（column statistic），提供有关表列中数据分布的更详细信息。

## 混合哈希分布技术（hybrid hash distribution technique）

一种自适应的并行数据分布技术，直到执行时才决定最终的数据分布方法。

## 混合直方图（hybrid histogram）

一种增强的基于高度的直方图，存储样本中每个端点（endpoint）的精确频率，并确保一个值永远不会存储在多个存储桶中。

## 混合分区表（hybrid partitioned table）

一种表，其中某些分区存储在数据文件段中，而某些分区存储在外部数据源中。

## 隐式查询（implicit query）

DML 语句的一个组成部分，用于在无[子查询（subquery）](glossary.zh.md)的情况下检索数据。未显式包含 `SELECT` 语句的 `UPDATE`、`DELETE` 或 `MERGE` 语句使用隐式查询来检索要修改的行。

## 内存扫描（In-Memory scan）

一种表扫描，从内存列存储（IM 列存储，In-Memory Column Store）中检索行。

## 增量统计信息维护（incremental statistics maintenance）

数据库通过聚合分区级统计信息来为分区表生成全局统计信息的能力。

## 索引（index）

与非聚簇表、表分区或表聚簇关联的可选模式对象。在某些情况下，索引可以加速数据访问。

## 索引聚簇（index cluster）

一种使用索引来定位数据的表聚簇。聚簇索引是基于聚簇键的 B 树（B-tree）索引。

## 索引聚簇因子（index clustering factor）

衡量行顺序与索引值（如员工姓氏）之间关系的一种度量。行在数据块之间分布得越分散，聚簇因子就越低。

## 索引快速全扫描（index fast full scan）

按索引块在磁盘上的存在顺序（未排序）对索引块进行的扫描。此扫描读取索引而不是表。

## 索引全扫描（index full scan）

按键顺序对整个索引进行的扫描。

## 索引组织表（index-organized table）

一种存储组织为主 B 树索引变体的表。与堆组织表不同，数据按主键顺序存储。

## 索引范围扫描（index range scan）

索引范围扫描是对索引进行的有序扫描，具有以下特征：

-   条件中指定了索引的一个或多个前导列。
    
-   索引键可能有 0 个、1 个或多个值。
    

## 索引范围扫描（降序）（index range scan descending）

一种索引范围扫描，数据库按降序返回行。

## 索引跳跃扫描（index skip scan）

一种索引扫描，其中复合索引的首列在查询中被“跳过”或未指定。例如，如果复合索引键是 `(cust_gender,cust_email)`，那么查询谓词不会引用 `cust_gender` 列。

## 索引统计信息（index statistics）

有关索引的统计信息，[优化器（optimizer）](glossary.zh.md)使用这些统计信息来确定是执行全表扫描（full table scan）还是索引扫描。索引统计信息包括 B 树级别、叶块数、索引聚簇因子、不同键数以及索引中的行数。

## 索引唯一扫描（index unique scan）

一种返回 0 个或 1 个 rowid 的索引扫描。

## 索引类型（indextype）

一种对象，用于指定管理域（应用程序专用）索引的例程。

## 内连接（inner join）

两个或多个表的连接，仅返回满足连接条件的行。

## 内表（inner table）

在嵌套循环连接中，不是[外表（outer table）](glossary.zh.md)（驱动表（driving table））的表。对于外表中的每一行，数据库都会访问内表中的所有行。外层循环针对外表中的每一行，内层循环针对内表中的每一行。

## 连接（join）

一种从 SQL 语句的 `FROM` 子句中指定的多个表检索数据的语句。连接类型包括内连接、外连接（outer join）和笛卡尔连接（Cartesian join）。

## 连接条件（join condition）

一种使用表达式比较两个行源（row source）的条件。对于连接条件计算结果为 `true` 的行对（每个行对包含来自每个行源的一行），数据库会将其组合起来。

## 连接消除（join elimination）

从查询中移除冗余表。当表的列仅在连接谓词中被引用，并且这些连接保证既不会过滤也不会扩展结果行时，该表就是冗余的。

## 连接因式分解（join factorization）

一种基于成本的转换，可以从 `UNION ALL` 查询的各个分支中分解出公共计算。如果没有连接因式分解，优化器会独立计算 `UNION ALL` 查询的每个分支，从而导致重复处理，包括数据访问和连接。避免对大型基表进行额外扫描可以带来巨大的性能提升。

## 连接组（join group）

用户创建的数据库对象，用于指定参与连接的一组列。连接组仅在内存列存储（In-Memory column store）中受支持。

## 连接方法（join method）

一种连接一对行源的方法。可能的连接方法包括嵌套循环连接、排序合并连接（sort merge join）和哈希连接。笛卡尔连接需要上述连接方法之一

## 连接顺序（join order）

多个表连接在一起的顺序。例如，对于 `employees` 表中的每一行，数据库可以读取 `departments` 表中的每一行。在另一种连接顺序中，对于 `departments` 表中的每一行，数据库读取 `employees` 表中的每一行。

要执行连接两个以上表的语句，Oracle Database 先连接其中两个表，然后将得到的行源连接到下一个表。此过程持续进行，直到所有表都连接成结果为止。

## 连接谓词（join predicate）

`WHERE` 或 `JOIN` 子句中的谓词，用于在连接中组合两个表的列。

## 键向量（key vector）

一种在密集连接键与密集分组键之间进行映射的数据结构。

## 闩锁（latch）

一种低级串行化控制机制，用于保护 SGA（系统全局区）中的共享数据结构免受同时访问。

## 左深连接树（left deep join tree）

一种连接树，其中每个连接的左输入都是先前连接的结果。

## 左表（left table）

在外连接中，位于 `OUTER JOIN` 关键字左侧的表（在 ANSI SQL 语法中）。

## 库缓存（library cache）

共享池（shared pool）中的一块内存区域。此缓存包括共享 SQL 区、私有 SQL 区（在共享服务器配置中）、PL/SQL 过程和包，以及锁和库缓存句柄等控制结构。

## 库缓存命中（library cache hit）

重用库缓存中找到的 SQL 语句代码。

## 库缓存未命中（library cache miss）

在 SQL 处理过程中，在库缓存中搜索可用计划但未找到的行为。

## 维护窗口（maintenance window）

自动化维护任务运行的连续时间段。维护窗口是 Oracle Scheduler（Oracle 调度程序）窗口，属于名为 `MAINTENANCE_WINDOW_GROUP` 的窗口组。

## 手动计划捕获（manual plan capture）

用户发起的将现有计划批量加载到 [SQL 计划基线（SQL plan baseline）](glossary.zh.md)中的操作。

## 物化视图（materialized view）

一种存储查询结果的模式对象。所有物化视图要么是只读的，要么是可更新的。

## 多块读（multiblock read）

一次读取多个数据库块的 I/O 调用。多块读可以显著加快全表扫描。例如，一个数据块可能是 8 KB，但操作系统可以在单次 I/O 中读取 1024 KB。对于某些查询，优化器可能会认为在一次 I/O 中读取 128 个数据块比进行 128 次顺序 I/O 更节省成本。

## NDV（不同值的数量）

不同值的数量（Number of distinct values）。NDV 在生成[基数（cardinality）](glossary.zh.md)估计值时非常重要。

## 嵌套循环连接（nested loops join）

连接方法的一种类型。嵌套循环连接确定驱动连接的外表，并对于外表中的每一行，探测内表中的每一行。外层循环针对外表中的每一行，内层循环针对内表中的每一行。编程中的一个类比是 `for` 循环嵌套在另一个 `for` 循环中。

## 非等值连接（nonequijoin）

连接条件不包含相等运算符的连接。

## 非连接列（nonjoin column）

`WHERE` 子句中仅引用一个表的谓词。

## 非高频值（nonpopular value）

在直方图中，不跨越两个或更多端点的任何值。任何不是非高频值的值都是[高频值（popular value）](glossary.zh.md)。

## 非工作负载统计信息（noworkload statistics）

数据库模拟工作负载时收集的优化器系统统计信息。

## 按需 SQL 调优（on-demand SQL tuning）

手动调用 SQL 调优顾问（SQL Tuning Advisor）。任何不是由自动 SQL 调优（Automatic SQL Tuning）任务产生的 SQL 调优顾问调用都属于按需调优。

## 优化（optimization）

选择执行 SQL 语句的最高效方式的全过程。

## 优化器（optimizer）

数据库内置软件，通过考虑与语句中引用的对象以及语句中指定的条件相关的因素，确定执行 SQL 语句的最高效方式。

## 优化器成本模型（optimizer cost model）

优化器用来选择执行计划的模型。优化器选择成本最低的执行计划，其中成本表示该计划的估计资源使用量。优化器成本模型考虑查询将使用的 I/O、CPU 和网络资源。

## 优化器环境（optimizer environment）

可能影响执行计划生成的会话设置的总和，例如工作区（work area）大小或优化器设置（例如优化器模式（optimizer mode））。

## 优化器目标（optimizer goal）

优化器对资源使用的优先级排序。使用 `OPTIMIZER_MODE` 初始化参数，可以将优化器目标设置为最佳吞吐量（throughput）或最佳响应时间（response time）。

## 优化器统计信息（optimizer statistics）

关于数据库及其对象的详细信息，优化器使用这些信息为每条 SQL 语句选择最佳[执行计划（execution plan）](glossary.zh.md)。类别包括[表统计信息（table statistics）](glossary.zh.md)（如行数）、[索引统计信息（index statistics）](glossary.zh.md)（如 B 树级别）、[系统统计信息（system statistics）](glossary.zh.md)（如 CPU 和 I/O 性能）以及[列统计信息（column statistics）](glossary.zh.md)（如空值数）。

## 优化器统计信息顾问（Optimizer Statistics Advisor）

一种工具，用于检查统计信息收集实践，自动诊断这些实践存在的问题，并生成包含发现和建议的报告。

## 优化器统计信息顾问规则（Optimizer Statistics Advisor rules）

系统提供的标准，[优化器统计信息顾问（Optimizer Statistics Advisor）](glossary.zh.md)依据这些标准执行其检查。

## 优化器统计信息收集（optimizer statistics collection）

为数据库对象收集优化器统计信息。数据库可以自动收集这些统计信息，也可以使用系统提供的 `DBMS_STATS` 包手动收集。

## 优化器统计信息收集器（optimizer statistics collector）

在执行计划的关键位置插入的一种行源，用于收集运行时统计信息，供自适应计划（adaptive plan）使用。

## 优化器统计信息首选项（optimizer statistics preferences）

自动统计信息收集和 `DBMS_STATS` 统计信息收集过程所使用的参数的默认值。

## 外连接（outer join）

一种连接条件，对其中一个表的一列或多列使用外连接运算符（`+`）。数据库返回满足连接条件的所有行。数据库还返回未带外连接运算符的表中的所有行，对于这些行，带外连接运算符的表中没有匹配的行。

## 外表（outer table）

参见[驱动表（driving table）](glossary.zh.md)

## 并行执行（parallel execution）

将多个 CPU 和 I/O 资源应用于单个数据库操作的执行。

## 并行查询（parallel query）

一种查询，其中多个进程同时协同工作来运行单个 SQL 查询。通过将工作分配给多个进程，Oracle Database 可以更快地运行该语句。例如，四个进程分别检索一年中四个不同季度的行，而不是由一个进程独自处理所有四个季度。

## 父游标（parent cursor）

为 SQL 语句存储 SQL 文本和其他最少信息的游标。[子游标（child cursor）](glossary.zh.md)包含计划、编译环境和其他信息。语句首次执行时，数据库会在共享池中同时创建父游标和子游标。

## 解析调用（parse call）

向 Oracle 发出的用于准备执行 SQL 语句的调用。该调用包括对 SQL 语句进行语法检查、优化该语句，然后构建或定位该语句的可执行形式。

## 解析（parsing）

[SQL 处理（SQL processing）](glossary.zh.md)的一个阶段，涉及将 SQL 语句的各个部分分离为可由其他例程处理的数据结构。

当要执行的 SQL 语句不在共享池中，或者它在共享池中但无法共享时，会发生硬解析（hard parse）。当会话尝试执行 SQL 语句，而该语句已在共享池中并且可以使用时，会发生软解析（soft parse）。

## 分区维护操作（partition maintenance operation）

与分区相关的操作，例如添加、交换、合并或拆分表分区。

## 分区连接（partition-wise join）

一种连接优化，将两个表（其中一个表必须按连接键分区）的大型连接划分为若干个较小的连接。

## 待发布统计信息（pending statistics）

未发布的优化器统计信息。默认情况下，优化器使用已发布的统计信息，而不使用待发布的统计信息。

## 性能反馈（performance feedback）

当 `PARALLEL_DEGREE_POLICY` 设置为 `ADAPTIVE` 时，这种形式的[自动重新优化（automatic reoptimization）](glossary.zh.md)有助于改进为重复执行的 SQL 语句自动选择的并行度。

## 流水线表函数（pipelined table function）

一种接受行集合作为输入的 PL/SQL 函数。在 `SELECT` 语句的 `FROM` 列表中，将该表函数作为 table 运算符的操作数来调用。

## 计划演进（plan evolution）

将 [SQL 计划历史（SQL plan history）](glossary.zh.md)中的[未接受计划（unaccepted plan）](glossary.zh.md)手动更改为 [SQL 计划基线（SQL plan baseline）](glossary.zh.md)中的[已接受计划（accepted plan）](glossary.zh.md)。

## 计划生成器（plan generator）

优化器的组成部分，针对给定的查询块尝试不同的访问路径、连接方法和连接顺序，以找到成本最低的计划。

## 计划选择（plan selection）

在执行硬解析后，尝试在 [SQL 计划基线（SQL plan baseline）](glossary.zh.md)中为语句查找匹配计划。

## 计划验证（plan verification）

将[未接受计划（unaccepted plan）](glossary.zh.md)的性能与 [SQL 计划基线（SQL plan baseline）](glossary.zh.md)中的计划进行比较，并确保其性能更好。

## 高频值（popular value）

在直方图中，跨越两个或更多端点的任何值。任何不是高频值的值都是[非高频值（nonpopular value）](glossary.zh.md)。

## 谓词下推（predicate pushing）

一种转换技术，优化器将相关谓词从包含它们的查询块“下推”到视图查询块中。对于未合并的视图，此技术可改进未合并视图的子计划，因为数据库可以使用下推的谓词来访问索引或将其用作过滤器。

## 私有 SQL 区（private SQL area）

内存中的一个区域，用于保存已解析的语句和用于处理的其他信息。私有 SQL 区包含[绑定变量（bind variable）](glossary.zh.md)值、查询执行状态信息和查询执行工作区等数据。

## 私有临时表（private temporary table）

一种仅存在于内存中的临时表，其数据和元数据是会话私有的。

## 主动式 SQL 调优（proactive SQL tuning）

在用户报告性能问题之前，使用 SQL 调优工具来识别可作为调优候选的 SQL 语句。

参见[反应式 SQL 调优（reactive SQL tuning）](glossary.zh.md)、[SQL 调优（SQL tuning）](glossary.zh.md)。

## 投影视图（projection view）

优化器生成的视图，出现在以下查询中：`DISTINCT` 视图已被合并，或者 `GROUP BY` 视图被合并到还包含 `GROUP BY`、`HAVING` 或聚合函数的外部查询块中。

参见[简单视图合并（simple view merging）](glossary.zh.md)、[复杂视图合并（complex view merging）](glossary.zh.md)。

## 查询（query）

从表或视图中检索数据的操作。例如，`SELECT * FROM employees` 就是一个查询。

## 查询块（query block）

顶层 `SELECT` 语句、[子查询（subquery）](glossary.zh.md)或未合并的视图

## 查询优化器（query optimizer）

参见[优化器（optimizer）](glossary.zh.md)。

## 反应式 SQL 调优（reactive SQL tuning）

在用户报告 SQL 相关性能问题后，对这些问题进行诊断和修复。

参见[主动式 SQL 调优（proactive SQL tuning）](glossary.zh.md)、[SQL 调优（SQL tuning）](glossary.zh.md)。

## 实时统计信息（real-time statistics）

在常规 DML 操作期间自动收集的补充统计信息。

## 递归 SQL（recursive SQL）

数据库为执行用户发出的 SQL 语句而必须发出的附加 SQL 语句。生成递归 SQL 的过程称为递归调用（recursive call）。例如，当数据字典（data dictionary）信息在内存中不可用而必须从磁盘检索时，数据库就会生成递归调用。
