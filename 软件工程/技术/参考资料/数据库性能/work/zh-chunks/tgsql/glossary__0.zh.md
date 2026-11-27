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
