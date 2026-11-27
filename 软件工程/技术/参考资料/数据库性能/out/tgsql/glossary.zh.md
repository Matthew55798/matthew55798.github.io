# 术语表

## 已接受计划（accepted plan）

在 SQL 计划管理（SQL plan management）的上下文中，指位于某个 SQL 语句的 [SQL 计划基线（SQL plan baseline）](glossary.zh.md) 中、因而可供优化器（optimizer）使用的计划。已接受计划包含一组提示（hint）、计划哈希值（plan hash value）以及其他与计划相关的信息。

## 访问路径（access path）

数据库从数据库中检索数据的方式。例如，使用索引的查询与使用[全表扫描（full table scan）](glossary.zh.md)的查询使用不同的访问路径。

## 自适应游标共享（adaptive cursor sharing）

一项功能，使包含绑定变量（bind variable）的单个语句能够使用多个执行计划（execution plan）。游标共享是“自适应”的，因为[游标（cursor）](glossary.zh.md)会调整其行为，使数据库不会在每次执行或每个绑定变量值上都始终使用相同的计划。

## 自适应动态采样（adaptive dynamic sampling）

[自适应优化器（adaptive optimizer）](glossary.zh.md)的一项功能，支持自动调整[动态统计信息级别（dynamic statistics level）](glossary.zh.md)。

## 自适应优化器（adaptive optimizer）

优化器的一项功能，使其能够根据运行时统计信息调整计划。

## 自适应查询计划（adaptive query plan）

一种在优化之后发生变化的执行计划，因为运行时条件表明优化器的估算不准确。自适应查询计划内置了不同的计划选项。在首次执行期间，在特定子计划变为活动状态之前，优化器会就使用哪个选项做出最终决定。优化器根据截至此时执行期间所做的观察结果来做出选择。因此，自适应查询计划使语句的[最终计划（final plan）](glossary.zh.md)可能与[默认计划（default plan）](glossary.zh.md)不同。

## 自适应查询优化（adaptive query optimization）

一组功能，使[自适应优化器（adaptive optimizer）](glossary.zh.md)能够对执行计划进行运行时调整，并发现有助于获得更好统计信息的额外信息。当现有统计信息不足以生成最佳计划时，自适应优化很有帮助。

## ADDM（自动数据库诊断监视器）

参见 [自动数据库诊断监视器（ADDM）](glossary.zh.md)。

## 反连接（antijoin）

一种返回右侧子查询未能匹配的行的连接。例如，反连接可以列出没有员工的部门。反连接使用 `NOT EXISTS` 或 `NOT IN` 构造。

## 近似查询处理（approximate query processing）

一组优化技术，通过在可接受的误差范围内计算结果来加速分析查询。

## 自动捕获筛选器（automatic capture filter）

SQL 计划管理的一项功能，使您能够为[自动初始计划捕获（automatic initial plan capture）](glossary.zh.md)指定资格标准。

## 自动数据库诊断监视器（ADDM）

ADDM 是内置于 Oracle 数据库的自诊断软件。ADDM 检查并分析[自动工作负载仓库（AWR）](glossary.zh.md)中捕获的数据，以确定可能存在的数据库性能问题。

## 自动优化器统计信息收集（automatic optimizer statistics collection）

自动运行 `DBMS_STATS` 包，为所有统计信息缺失或过期的模式对象收集优化器统计信息。

## 自动初始计划捕获（automatic initial plan capture）

数据库为在数据库上执行的任何可重复 SQL 语句自动创建 SQL 计划基线的机制。通过将 `OPTIMIZER_CAPTURE_SQL_PLAN_BASELINES` 初始化参数设置为 `true`（默认值为 `false`）来启用自动初始计划捕获。

参见 [可重复 SQL 语句（repeatable SQL statement）](glossary.zh.md)。

## 自动重新优化（automatic reoptimization）

优化器在 SQL 语句后续执行时自动更改计划的能力。自动重新优化可以修复因优化器估算不正确而选择的任何次优计划，从次优的分布方法（distribution method）到并行度（degree of parallelism）的错误选择。

## 自动 SQL 调优（automatic SQL tuning）

由 [自动 SQL 调优顾问（Automatic SQL Tuning Advisor）](glossary.zh.md)执行的工作，它作为系统维护窗口内的自动化任务运行。

## 自动 SQL 调优顾问（Automatic SQL Tuning Advisor）

作为自动化维护任务运行的 SQL 调优顾问。自动 SQL 调优在系统维护窗口期间作为自动化维护任务运行，寻找改进高负载 SQL 语句执行计划的方法。

参见 [SQL 调优顾问（SQL Tuning Advisor）](glossary.zh.md)。

## 自动调优优化器（Automatic Tuning Optimizer）

由 SQL 调优顾问调用时的优化器。在 SQL 调优模式下，优化器会执行额外分析，以检查它是否可以进一步改进在正常模式下生成的计划。优化器的输出不是执行计划，而是一系列操作，以及这些操作的理由和预期收益，用于生成明显更好的计划。

## 自动工作负载仓库（AWR）

为 Oracle 数据库组件提供服务的基础设施，用于收集、维护和使用统计信息，以进行问题检测和自我调优（self-tuning）。

## AWR（自动工作负载仓库）

参见 [自动工作负载仓库（AWR）](glossary.zh.md)。

## AWR 快照（AWR snapshot）

特定时间点的一组数据，用于性能比较。快照捕获的增量值表示每个统计信息在该时间段内的变化。由收集的统计信息从内存中查询。您可以在报告和视图中显示所收集的数据。

## 带状连接（band join）

一种特殊的非等值连接（nonequijoin），其中一个数据集中的键值必须落在第二个数据集的指定范围（“带”）内。

## 基础基数（base cardinality）

对于表，指表中的总行数。

## 基线（baseline）

在 [AWR](glossary.zh.md) 的上下文中，指代表数据库在最佳水平运行的两个 AWR 快照之间的时间间隔。

## 绑定感知游标（bind-aware cursor）

有资格为不同绑定值使用不同计划的绑定敏感游标（bind-sensitive cursor）。在游标被设置为绑定感知之后，优化器会根据绑定值及其[基数（cardinality）](glossary.zh.md)估算来为后续执行选择计划。

## 绑定敏感游标（bind-sensitive cursor）

一种游标，其最佳计划可能取决于绑定变量的值。数据库会监控使用不同绑定值的绑定敏感游标的行为，以确定不同的计划是否有益。

## 绑定变量（bind variable）

SQL 语句中的占位符，必须替换为有效的值或值地址，语句才能成功执行。通过使用绑定变量，您可以编写在运行时接受输入或参数的 SQL 语句。以下查询使用 `v_empid` 作为绑定变量：

```
SELECT * FROM employees WHERE employee_id = :v_empid;
```

## 绑定变量窥视（bind variable peeking）

优化器在[硬解析（hard parse）](glossary.zh.md)期间查看绑定变量值的能力。通过窥视绑定值，优化器可以像使用了字面量（literal）一样确定 `WHERE` 子句条件的选择率（selectivity），从而改进计划。

## 位图连接索引（bitmap join index）

用于两个或多个表的连接的位图索引（bitmap index）。

## 位图片段（bitmap piece）

单个位图索引项的子组件。每个被索引的列值可能有一个或多个位图片段。数据库使用位图片段来拆分相对于块大小而言过大的索引项。

## B 树索引（B-tree index）

一种像倒置树一样组织的索引。B 树索引有两种类型的块：用于搜索的分支块（branch block）和存储值的叶块（leaf block）。叶块包含每个被索引的数据值以及用于定位实际行的相应 rowid。“B” 代表 “balanced”（平衡），因为所有叶块都会自动保持在同一深度。

## 批量加载（bulk load）

`CREATE TABLE AS SELECT` 或 `INSERT INTO ... SELECT` 操作。

## 浓密连接树（bushy join tree）

一种连接树（join tree），其中内部节点的左子节点或右子节点可以是连接节点（join node）。浓密连接树中的节点在其两个后代中可能都具有递归结构。

## 基数（cardinality）

执行计划中的操作预期返回或实际返回的行数。

## 笛卡尔连接（Cartesian join）

一种连接，其中一个或多个表与语句中的任何其他表都没有连接条件。[优化器](glossary.zh.md)将一个数据源中的每一行与另一个数据源中的每一行连接，从而创建两个集合的笛卡尔积（Cartesian product）。

## 子游标（child cursor）

包含计划、编译环境以及其他信息的游标，用于其文本存储在[父游标（parent cursor）](glossary.zh.md)中的语句。父游标编号为 `0`，第一个子游标编号为 `1`，依此类推。子游标引用与父游标相同的 SQL 文本，但彼此不同。例如，当两个文本为 `SELECT * FROM t` 的查询引用两个都名为 `t` 的不同表时，它们使用不同的游标。

## 簇扫描（cluster scan）

表簇（table cluster）的一种访问路径。在索引表簇（indexed table cluster）中，Oracle 数据库首先通过扫描簇索引（cluster index）获取所选行中某一行的 rowid。然后，Oracle 数据库根据此 rowid 定位这些行。

## 列组（column group）

作为一个单元处理的一组列。

## 列组统计信息（column group statistics）

对作为一个单元处理的一组列收集的扩展统计信息（extended statistics）。

## 列统计信息（column statistics）

[优化器](glossary.zh.md)用于确定最佳执行计划的关于列的统计信息。列统计信息包括不同列值的数量、最小值、最大值和空值数量。

## 复杂视图合并（complex view merging）

包含 `GROUP BY` 或 `DISTINCT` 关键字的视图的合并。

## 复合数据库操作（composite database operation）

在[数据库操作（database operation）](glossary.zh.md)中，指数据库会话中两个时间点之间的活动，每个会话定义自己的起点和终点。一个会话一次最多可以参与一个复合数据库操作。

## 并发性（concurrency）

许多用户同时访问同一数据。多用户数据库管理系统必须提供充分的并发控制（concurrency control），以免数据被不当更新或更改，从而损害数据完整性。

## 并发统计信息收集模式（concurrent statistics gathering mode）

一种模式，使数据库能够同时为模式中的多个表或表中的多个分区（partition）或子分区（subpartition）收集优化器统计信息。并发性可以通过使数据库充分利用多个 CPU 来减少收集统计信息所需的总时间。

## 条件（condition）

一个或多个表达式与逻辑运算符的组合，返回 `TRUE`、`FALSE` 或 `UNKNOWN` 值。

## 成本（cost）

一种内部数值度量，表示[执行计划](glossary.zh.md)的估计资源使用量。成本越低，计划越高效。

## 基于成本的优化器（CBO）

优化器的旧称。在早期版本中，基于成本的优化器是基于规则的优化器（RBO）的替代方案。

## 成本模型（cost model）

优化器的内部模型，用于核算查询预计使用的 I/O、CPU 和网络资源的[成本](glossary.zh.md)。

## 累计统计信息（cumulative statistics）

一种计数，例如块读取次数。Oracle 数据库为系统、会话和单个 SQL 语句生成多种类型的累计统计信息。

## 游标（cursor）

PGA 中[私有 SQL 区（private SQL area）](glossary.zh.md)的句柄或名称。由于游标与私有 SQL 区密切相关，这两个术语有时可以互换使用。

## 游标缓存（cursor cache）

参见 [共享 SQL 区（shared SQL area）](glossary.zh.md)。

## 游标合并（cursor merging）

合并游标以节省共享 SQL 区中的空间。如果优化器为[绑定感知游标](glossary.zh.md)创建的计划与现有游标相同，则优化器可以合并这些游标。

## 游标生存期临时表（cursor-duration temporary table）

一种临时的内存表，用于在游标生存期内存储查询结果。对于复杂操作（例如 `WITH` 子句查询和星型转换（star transformation）），此优化增强了重复使用的子查询的中间结果的物化（materialization）。通过这种方式，游标生存期临时表可以提高性能并优化 I/O。

## 数据流运算符（DFO）

并行查询中数据重新分布阶段之间的工作单元。

## 数据偏斜（data skew）

列中重复值数量的巨大变化。

## 数据库操作（database operation）

由最终用户或应用程序代码定义的一组数据库任务，例如批处理作业或 ETL 处理。

## 默认计划（default plan）

对于[自适应计划（adaptive plan）](glossary.zh.md)，指优化器使用数据字典中的统计信息最初选择的执行计划。默认计划可能与[最终计划（final plan）](glossary.zh.md)不同。

## 禁用计划（disabled plan）

数据库管理员手动标记为不适合优化器使用的计划。

## 并行度（DOP）

与单个操作关联的并行执行服务器（parallel execution server）的数量。并行执行（parallel execution）旨在有效利用多个 CPU。Oracle 数据库并行执行框架使您既可以显式选择特定的并行度，也可以依赖 Oracle 数据库自动控制并行度。

## 密集键（dense key）

一种以本机整数形式存储且具有值范围的数值键。

## 密集分组键（dense grouping key）

一种键，表示所有分组列来自特定事实表（fact table）或维（dimension）的分组键（grouping key）。

## 密集连接键（dense join key）

一种键，表示所有连接列来自特定事实表或维的连接键（join key）。

## 密度（density）

介于 `0` 和 `1` 之间的小数，用于衡量列的选择率。接近 `1` 的值表示该列[无选择性（unselective）](glossary.zh.md)，而接近 `0` 的值表示该列更具选择性。

## 直接路径读取（direct path read）

绕过 SGA 直接读入 PGA 的单块或多块读取。

## 驱动表（driving table）

其他表与之连接的表。编程中的一个类比是包含另一个 for 循环的 for 循环。外层 for 循环相当于驱动表，驱动表也称为外表（outer table）。

## 动态性能视图（dynamic performance view）

在动态性能表（dynamic performance table）上创建的视图，动态性能表是记录当前数据库活动的虚拟表。动态性能视图被称为固定视图（fixed view），因为数据库管理员无法更改或删除它们。它们也被称为 `V$` 视图，因为它们以字符串 `V$` 开头（在 Oracle RAC 中为 `GV$`）。

## 动态计划（dynamic plan）

一组子计划组（subplan group）。子计划组是一组子计划（subplan）。在[自适应查询计划](glossary.zh.md)中，优化器根据统计信息收集器（statistics collector）获得的统计信息在运行时选择子计划。

## 动态统计信息（dynamic statistics）

一种优化技术，数据库在其中执行[递归 SQL（recursive SQL）](glossary.zh.md)语句，扫描表块的少量随机样本，以估算谓词（predicate）选择率。

## 动态统计信息级别（dynamic statistics level）

控制数据库何时收集动态统计信息以及优化器用于收集统计信息的样本大小的级别。使用 `OPTIMIZER_DYNAMIC_SAMPLING` 初始化参数或语句[提示（hint）](glossary.zh.md)来设置动态统计信息级别。

## 已启用计划（enabled plan）

在 [SQL 计划管理](glossary.zh.md)中，指有资格供优化器使用的计划。

## 端点编号（endpoint number）

唯一标识[直方图（histogram）](glossary.zh.md)中一个存储桶（bucket）的编号。在频率直方图（frequency histogram）和混合直方图（hybrid histogram）中，端点编号是端点的累计频率。在高度平衡直方图（height-balanced histogram）中，端点编号是存储桶编号。

## 端点重复次数（endpoint repeat count）

在混合直方图中，对于直方图中的每个端点（存储桶），[端点值（endpoint value）](glossary.zh.md)重复的次数。通过使用重复次数，优化器可以获得对近似流行值（almost popular value）的准确估算。

## 端点值（endpoint value）

端点值是[直方图](glossary.zh.md)存储桶中值范围内的最高值。

## 等值连接（equijoin）

连接条件包含等值运算符的连接。

## 估算器（estimator）

优化器中确定给定[执行计划](glossary.zh.md)总成本的组件。

## 执行计划（execution plan）

数据库用于执行 SQL 语句的步骤组合。每个步骤要么从数据库物理检索数据行，要么为发出语句的会话准备这些行。您可以通过使用[提示（hint）](glossary.zh.md)覆盖执行计划。

## 执行树（execution tree）

一种树形图，显示[执行计划](glossary.zh.md)中行源（row source）从一个步骤到另一个步骤的流向。

## 预期基数（expected cardinality）

对于表，指在将所有筛选谓词应用于表之后，表预计拥有的行数。

## 表达式（expression）

一个或多个值、运算符和 SQL 函数的组合，其计算结果为一个值。例如，表达式 `2*2` 的计算结果为 `4`。通常，表达式采用其组成部分的数据类型。

## 表达式统计信息（expression statistics）

一种扩展统计信息，当 `WHERE` 子句包含使用表达式的谓词时，可改进优化器估算。

## 扩展统计信息（extended statistics）

一种[优化器统计信息（optimizer statistics）](glossary.zh.md)，当存在多个谓词或谓词包含[表达式](glossary.zh.md)时，可改进对[基数](glossary.zh.md)的估算。

## 可扩展优化器（extensible optimizer）

优化器的一项功能，使用户定义的函数和索引的创建者能够创建统计信息收集函数、选择率函数和成本函数，优化器在选择执行计划时会使用这些函数。优化器成本模型得到扩展，以整合用户提供的信息来评估 CPU 和 I/O 成本。

## 扩展（extension）

列组或表达式。为列组和表达式收集的统计信息称为[扩展统计信息](glossary.zh.md)。

## 外部表（external table）

一种只读表，其元数据存储在数据库中，但其数据存储在数据库外部的文件中。数据库使用描述外部表的元数据来公开其数据，就像它们是关系表（relational table）一样。

## 筛选条件（filter condition）

`WHERE` 子句的一个组成部分，用于从 SQL 语句中引用的单个对象中消除行。

## 最终计划（final plan）

在[自适应计划](glossary.zh.md)中，指执行直至完成的计划。[默认计划](glossary.zh.md)可能与最终计划不同。

## 固定对象（fixed object）

动态性能表或其索引。固定对象由 `SYS` 拥有。固定对象表（fixed object table）的名称以 `X$` 开头，并且是 `V$` 视图的基础表。

## 固定计划（fixed plan）

被标记为首选的[已接受计划](glossary.zh.md)，以便优化器只考虑 [SQL 计划基线](glossary.zh.md)中的固定计划。您可以使用固定计划来影响优化器的计划选择过程。

## 频率直方图（frequency histogram）

一种直方图，其中每个不同的列值对应一个存储桶。类比是给硬币分类：所有便士放入存储桶 1，所有五分硬币放入存储桶 2，依此类推。

## 全外连接（full outer join）

左外连接（left outer join）和右外连接（right outer join）的组合。除内连接（inner join）之外，数据库还使用空值来保留内连接结果中未返回的两个表中的行。换句话说，全外连接将表连接在一起，但会显示在连接表中没有对应行的行。

## 全表扫描（full table scan）

一种表数据扫描，数据库按顺序读取表中的所有行，并筛选掉不符合选择条件的行。将扫描高水位标记（high water mark）以下的所有数据块。

## 全局临时表（global temporary table）

一种特殊的临时表，用于在特定持续时间内存储会话私有的中间数据。

## 硬解析（hard parse）

数据库为构建应用程序代码的新可执行版本而执行的步骤。如果所提交语句的已解析表示形式在[共享 SQL 区](glossary.zh.md)中不存在，则数据库必须执行硬解析而不是软解析（soft parse）。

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
