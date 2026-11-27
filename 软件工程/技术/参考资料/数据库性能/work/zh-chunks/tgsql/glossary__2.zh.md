## 重新优化（reoptimization）

另请参见[自动重新优化](glossary.zh.md)。

## 可重复 SQL 语句（repeatable SQL statement）

数据库在识别出该语句已被记录在 [SQL 语句日志](glossary.zh.md)中之后，再对该语句进行解析或执行的语句。

## 响应时间（response time）

完成一个工作单元所需的时间。

另请参见[吞吐量](glossary.zh.md)。

## 结果集（result set）

在查询中，由游标执行所生成的行集。

## 右深连接树（right deep join tree）

一种连接树，其中每个连接的右输入都是先前连接的结果，且连接树中每个内部节点的左子节点都是表。

## 右表（right table）

在外连接中，位于 `OUTER JOIN` 关键字右侧（按 ANSI SQL 语法）的表。

## 行标识符（rowid）

表中某行的全局唯一地址。

## 行集（row set）

由[执行计划](glossary.zh.md)中某个步骤返回的一组行。

## 行源（row source）

一种迭代控制结构，它以迭代方式处理一组行并生成行集。

## 行源生成器（row source generator）

接收优化器生成的最优计划并为 SQL 语句输出执行计划的软件。

## 行源树（row source tree）

由行源生成器生成的行源集合。SQL 语句的行源树显示表顺序、访问方法、连接方法以及筛选（filter）和排序（sort）等数据操作信息。

## 规则筛选器（rule filter）

使用 `DBMS_STATS.CONFIGURE_ADVISOR_RULE_FILTER` 将优化器统计信息顾问（Optimizer Statistics Advisor）任务限制为用户指定的规则集。例如，您可以排除用于检查陈旧统计信息的规则。

## 样本表扫描（sample table scan）

从简单表或复杂的 `SELECT` 语句（如涉及连接和视图的语句）中检索随机数据样本的扫描。

## 抽样（sampling）

从表中的随机行子集收集统计信息。

## 选择率（selectivity）

表示谓词或谓词组合所检索的行集比例的值，例如 `WHERE last_name = 'Smith'`。选择率为 `0` 表示没有行通过谓词测试，而值为 `1` 表示所有行都通过测试。

形容词 selective（选择性的）的大致含义是"挑剔"。因此，高度选择性的查询返回较低比例的行（选择率接近 `0`），而[非选择性](glossary.zh.md)查询返回较高比例的行（选择率接近 `1`）。

## 半连接（semijoin）

当第二个表中至少存在一个匹配行时，从第一个表返回行的连接。例如，您列出至少有一名员工的部门。半连接与常规连接的区别在于，第一个表中的行最多只返回一次。半连接使用 `EXISTS` 或 `IN` 构造。

## 共享游标（shared cursor）

被多个 SQL 语句使用的共享 SQL 区域。

## 共享池（shared pool）

SGA 中用于容纳共享内存结构（如共享 SQL 区域）的部分。

## 共享 SQL 区域（shared SQL area）

共享池中的一个区域，其中包含 SQL 语句的解析树和[执行计划](glossary.zh.md)。每条唯一的语句只有一个共享 SQL 区域。共享 SQL 区域有时也称为游标缓存（cursor cache）。

## 简单数据库操作（simple database operation）

由单个 SQL 语句或 PL/SQL 过程或函数组成的数据库操作。

## 简单视图合并（simple view merging）

对选择-投影-连接（select-project-join）视图的合并。例如，某个查询将 `employees` 表与连接了 `departments` 表和 `locations` 表的子查询进行连接。

## SMB

另请参见 [SQL 管理库（SMB）](glossary.zh.md)。

## 雪花模式（snowflake schema）

一种[星型模式](glossary.zh.md)，其中维度表引用了其他表。

## 雪暴模式（snowstorm schema）

多个雪花模式的组合。

## 软解析（soft parse）

任何不属于[硬解析](glossary.zh.md)的解析。如果提交的 SQL 语句与共享池中可复用的 SQL 语句相同，则 Oracle Database 会重用现有代码。这种代码重用也称为库缓存命中（library cache hit）。

## 排序合并连接（sort merge join）

一种连接方法。该连接由排序连接（sort join，将两个输入都按连接键排序）和随后的合并连接（merge join，将排序后的列表合并）组成。

## SQL 访问顾问（SQL Access Advisor）

SQL 访问顾问是一种内部诊断软件，它推荐应创建、删除或保留哪些物化视图、索引和物化视图日志。

## SQL 编译（SQL compilation）

在 Oracle SQL 处理的上下文中，该术语统指解析、优化和计划生成各阶段。

## SQL 句柄（SQL handle）

由数字形式的 [SQL 签名](glossary.zh.md)派生而来的字符串值。与签名一样，句柄可唯一标识一条 SQL 语句。它在用户 API 中充当 SQL 搜索键。

## SQL ID

对于特定 SQL 语句，库缓存中父游标的唯一标识符。对 SQL 语句文本应用哈希函数即可生成 SQL ID。`V$SQL.SQL_ID` 列显示 SQL ID。

## SQL 事件（SQL incident）

在 Oracle Database 的故障诊断基础架构中，SQL 相关问题的一次具体发生。当某个问题（严重错误）多次发生时，数据库会为每次发生创建一个事件。事件带有时间戳，并在自动诊断信息库（Automatic Diagnostic Repository，ADR）中进行跟踪。

## SQL 管理库（SMB）

一种逻辑仓库，用于存储语句日志、计划历史、SQL 计划基线和 SQL 配置文件。SMB 是数据字典的一部分，驻留在 `SYSAUX` 表空间中。

## SQL 管理对象（SQL management object）

一种用于稳定单个 SQL 语句执行计划的功能。示例包括 SQL 配置文件、SQL 计划基线和 SQL 补丁（SQL patch）。

## SQL 计划基线（SQL plan baseline）

可重复 SQL 语句的一组一个或多个已接受计划。每个已接受计划都包含一组提示（hint）、一个计划哈希值以及其他与计划相关的信息。SQL 计划管理使用 SQL 计划基线来记录和评估 SQL 语句在一段时间内的执行计划。

## SQL 计划捕获（SQL plan capture）

针对一组 SQL 语句，在 [SQL 管理库（SMB）](glossary.zh.md)中捕获和存储有关计划的相关信息的技术。捕获计划意味着让 SQL 计划管理了解该计划。

## SQL 计划指令（SQL plan directive）

优化器可用于生成更优计划的附加信息和指令。例如，SQL 计划指令可能指示优化器收集缺失的统计信息或收集[动态统计信息](glossary.zh.md)。

## SQL 计划历史（SQL plan history）

已捕获执行计划的集合。该历史同时包含 SQL 计划基线和未接受计划。

## SQL 计划管理（SQL plan management）

SQL 计划管理是一种预防机制，用于在一段时间内记录和评估 SQL 语句的执行计划。SQL 计划管理可以防止因环境变化（如新的[优化器](glossary.zh.md)版本、[优化器统计信息](glossary.zh.md)的变化、系统设置等）而导致的 SQL 计划回归（SQL plan regression）。

## SQL 处理（SQL processing）

SQL 语句的解析、优化、行源生成和执行各阶段。

## SQL 配置文件（SQL profile）

在 SQL 语句自动调优期间构建的一组辅助信息。SQL 配置文件之于 SQL 语句，就如同统计信息之于表。优化器可以使用 SQL 配置文件来改进基数和选择率估计，这反过来又会引导优化器选择更好的计划。

## SQL 剖析（SQL profiling）

自动调优顾问（Automatic Tuning Advisor）对其自身估计值进行的验证和确认。

## SQL 签名（SQL signature）

使用经过大小写不敏感和空白字符规范化处理的 SQL 语句文本计算得出的数字哈希值。它可以唯一标识一条 SQL 语句。数据库使用此签名作为键来维护 SQL 管理对象，如 SQL 配置文件、SQL 计划基线和 SQL 补丁。

## SQL 语句日志（SQL statement log）

当启用自动 SQL 计划捕获时，包含优化器在一段时间内评估过的 SQL 语句的 [SQL ID](glossary.zh.md) 的日志。语句存在于日志中即表示其受到跟踪。

## SQL 测试用例（SQL test case）

一个有问题的 SQL 语句以及在不同环境中重现其执行计划所需的相关信息。SQL 测试用例存储在 Oracle Data Pump（数据泵）文件中。

## SQL 测试用例生成器（SQL test case builder）

一种数据库功能，它收集与 SQL 语句相关的信息并将其打包，使用户能够在另一个数据库上重现该问题。`DBMS_SQLDIAG` 包是 SQL 测试用例生成器的接口。

## SQL 跟踪文件（SQL trace file）

服务器生成的文件，提供有关单个 SQL 语句的性能信息。例如，跟踪文件包含解析、执行和提取计数，CPU 时间和经过时间，物理读取和逻辑读取，以及库缓存未命中次数。

## SQL 调优（SQL tuning）

提高 SQL 语句效率以达到可度量目标的过程。

## SQL 调优顾问（SQL Tuning Advisor）

内置的数据库诊断软件，用于优化高负载 SQL 语句。

另请参见[自动 SQL 调优顾问](glossary.zh.md)。

## SQL 调优集（STS）

一种数据库对象，包含一条或多条 SQL 语句及其执行统计信息和执行上下文。

## 星型模式（star schema）

一种关系模式，其设计表示维度数据模型。星型模式由一个或多个事实表以及一个或多个通过外键关联的维度表组成。

## 统计信息反馈（statistics feedback）

[自动重新优化](glossary.zh.md)的一种形式，可自动改进存在基数估计偏差的重复查询的计划。优化器可能因多种原因而错误估计基数，例如统计信息缺失、统计信息不准确或谓词复杂。

## 存储概要（stored outline）

SQL 语句的一组提示。存储概要中的提示会引导优化器为该语句选择特定计划。

## 子计划（subplan）

[自适应计划](glossary.zh.md)的一部分，优化器可以在运行时将其切换为备选方案。子计划可以由计划中的多个操作组成。例如，在决定是否在运行时更改计划时，优化器可以将连接方法及其对应的访问路径视为一个整体。

## 子计划组（subplan group）

[自适应查询计划](glossary.zh.md)中的一组子计划。

## 子查询（subquery）

嵌套在另一个 SQL 语句中的[查询](glossary.zh.md)。与隐式查询不同，子查询使用 `SELECT` 语句来检索数据。

## 子查询展开（subquery unnesting）

一种转换技术，优化器将嵌套查询转换为等效的连接语句，然后优化该连接。

## 摘要（synopsis）

当 `INCREMENTAL` 值设置为 `true` 时，在分区表上收集的一组辅助统计信息。

## 系统统计信息（system statistics）

使[优化器](glossary.zh.md)能够使用 CPU 和 I/O 特征的统计信息。索引统计信息包括 B-tree 级别、叶块数量、聚簇因子（clustering factor）、不同键的数量以及索引中的行数。

## 表簇（table cluster）

一种模式对象，包含来自一个或多个表的数据，这些表都具有一个或多个共同列。在表簇中，数据库将共享相同簇键（cluster key）的所有表中的所有行存储在一起。

## 表扩展（table expansion）

一种转换技术，使优化器能够生成一个计划，该计划在分区表的大多数读取部分使用索引，但在表的活跃部分不使用索引。

## 表统计信息（table statistics）

[优化器](glossary.zh.md)用来确定表访问成本、连接基数、连接顺序等的有关表的统计信息。表统计信息包括行数、块数、空块数、每块平均可用空间、链接行（chained row）数、平均行长以及表上统计信息的新旧程度。

## 吞吐量（throughput）

单位时间内完成的工作量。

另请参见[响应时间](glossary.zh.md)。

## 顶级频率直方图（top frequency histogram）

[频率直方图](glossary.zh.md)的一种变体，它忽略在统计上不重要的非流行值，从而为高度流行的值生成更好的直方图。

## 调优模式（tuning mode）

两种优化器模式之一。在调优模式下运行时，优化器被称为[自动调优优化器](glossary.zh.md)。在调优模式下，优化器会确定是否能够进一步改进在正常模式下生成的计划。优化器的输出不是执行计划，而是一系列操作及其理由和预期收益，用于生成明显更好的计划。

## 未接受计划（unaccepted plan）

位于 [SQL 计划历史](glossary.zh.md)中但尚未添加到 [SQL 计划管理](glossary.zh.md)中的语句计划。

## 非选择性（unselective）

行集中相对较大的行比例。随着[选择率](glossary.zh.md)接近 `1`，查询会变得更具非选择性。例如，从一百万行的表中返回 999,999 行的查询是非选择性的。对同一张表只返回一行的查询则具有选择性。

## 用户响应时间（user response time）

用户提交命令与收到响应之间的时间。

另请参见[吞吐量](glossary.zh.md)。

## V$ 视图（V$ view）

另请参见[动态性能视图](glossary.zh.md)。

## 向量 I/O（vector I/O）

一种 I/O 类型，数据库获取一组 rowid，将它们批量放入数组中发送给操作系统，由操作系统执行读取。

## 视图合并（view merging）

将表示视图的查询块合并到包含它的查询块中。视图合并可以通过让优化器考虑额外的连接顺序、访问方法和其他转换来改进计划。

## 工作负载统计信息（workload statistics）

指定时间段内系统活动的优化器统计信息。
