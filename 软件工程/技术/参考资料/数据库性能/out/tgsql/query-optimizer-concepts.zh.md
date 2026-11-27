# 4 查询优化器概念

本章介绍与查询优化器（query optimizer）相关的最重要概念，包括其主要组件。

## 查询优化器简介

**查询优化器**（query optimizer，通常简称为**优化器**（optimizer））是数据库内置软件，用于确定 SQL 语句访问所请求数据的最有效方法。

### 查询优化器的用途

优化器尝试为 SQL 语句生成最有效的执行计划（execution plan）。

优化器在所有考虑的候选计划中选择成本（cost）最低的计划。优化器使用可用的统计信息来计算成本。对于给定环境中的特定查询，成本计算会考虑查询执行的各个因素，如 I/O（输入/输出）、CPU 和通信。

例如，某个查询可能请求有关经理员工的信息。如果优化器统计信息表明 80% 的员工是经理，则优化器可能决定全表扫描（full table scan）最有效。但是，如果统计信息表明经理员工很少，则先读取索引再按 rowid 访问表可能比全表扫描更有效。

由于数据库拥有许多内部统计信息和工具可供使用，因此优化器通常比用户更能确定语句执行的最佳方法。因此，所有 SQL 语句都使用优化器。

### 基于成本的优化

**查询优化**（query optimization）是选择执行 SQL 语句最有效方法的过程。

SQL 是一种非过程化语言，因此优化器可以自由地以任何顺序合并、重组和处理。数据库根据所访问数据的统计信息来优化每条 SQL 语句。优化器通过检查多种访问方法（如全表扫描或索引扫描）、不同的连接方法（如嵌套循环连接（nested loop join）和哈希连接（hash join））、不同的连接顺序以及可能的转换，来确定 SQL 语句的最优计划。

对于给定的查询和环境，优化器为可能计划的每个步骤分配一个相对的数值成本，然后将这些值综合起来，以生成该计划的总体成本估算。在计算了备选计划的成本之后，优化器选择成本估算最低的计划。因此，优化器有时被称为[基于成本的优化器（CBO）](glossary.zh.md)，以区别于传统的基于规则的优化器（rule-based optimizer，RBO）。

> 注：
> 
> 优化器在 Oracle Database 的不同版本中可能不会做出相同的决策。在最近的版本中，优化器可能会做出不同的决策，因为可以获得更好的信息，并且可以进行更多的优化器转换。

### 执行计划

**执行计划**（execution plan）描述 SQL 语句的一种推荐的执行方法。

该计划显示了 Oracle Database 执行 SQL 语句所用步骤的组合。每个步骤要么从数据库中物理检索数据行，要么为发出语句的用户准备这些行。

执行计划显示整个计划的成本（在第 0 行中指明）以及每个单独操作的成本。成本是内部单位，执行计划仅显示该单位以便进行计划比较。因此，您无法调优或更改成本值。

在下图中，优化器为输入 SQL 语句生成两个可能的执行计划，使用统计信息估算其成本，比较其成本，然后选择成本最低的计划。

图 4-1 执行计划

![alt=图 4-1 的说明如下](../.img/tgsql_tgsql_vm_040.png)  
[“图 4-1 执行计划”的说明](img_text/tgsql_vm_040.md)

#### 查询块

优化器的输入是 SQL 语句的已解析表示形式。

原始 SQL 语句中的每个 `SELECT` 块在内部由一个[查询块（query block）](glossary.zh.md)表示。查询块可以是顶层语句、子查询或未合并的视图。

示例 4-1 查询块

以下 SQL 语句由两个查询块组成。括号中的子查询是内部查询块。外部查询块（即 SQL 语句的其余部分）检索其 ID 由子查询提供的部门中员工的姓名。查询形式决定查询块之间的相互关系。

```
SELECT first_name, last_name
FROM   hr.employees
WHERE  department_id 
IN     (SELECT department_id 
        FROM   hr.departments 
        WHERE  location_id = 1800);
```

> 另请参阅：
> 
> -   "[视图合并](query-transformations.zh.md)"
>     
> -   有关 SQL 处理概述，请参阅 [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT015)

#### 查询子计划

对于每个查询块，优化器都会生成一个查询子计划（query subplan）。

数据库自下而上地分别优化查询块。因此，数据库首先优化最内层的查询块并为其生成子计划，然后生成代表整个查询的外部查询块。

查询块可能计划的数目与 `FROM` 子句中对象的数目成正比。该数目随对象数目呈指数级增长。例如，五个表连接的可能计划数目明显高于两个表连接的可能计划数目。

#### 优化器的类比

优化器的一个类比是在线旅行顾问。

一名骑行者想知道从 A 点到 B 点的最有效的自行车路线。查询就像指令“我需要从 A 点到 B 点的最有效路线”或“我需要经 C 点从 A 点到 B 点的最有效路线”。旅行顾问使用内部算法，该算法依赖于速度和难度等因素来确定最有效的路线。骑行者可以通过诸如“我想尽快到达”或“我想要最轻松的骑行”之类的指令来影响旅行顾问的决策。

在这个类比中，执行计划是旅行顾问生成的一条可能路线。在内部，顾问可以将整个路线划分为若干子路线（子计划），并分别计算每条子路线的效率。例如，旅行顾问可能估计一条子路线需要 15 分钟且难度中等，另一条备选子路线需要 22 分钟且难度极低，等等。

顾问根据用户指定的目标和有关道路及交通状况的可用统计信息，选择最有效（成本最低）的整体路线。统计信息越准确，建议就越好。例如，如果顾问不经常收到交通堵塞、道路封闭和路况不佳的通知，那么推荐的路线可能会被证明是低效的（高成本）。

## 关于优化器组件

优化器包含三个组件：转换器（transformer）、估算器（estimator）和计划生成器（plan generator）。

下图说明了这些组件。

图 4-2 优化器组件

![alt=图 4-2 的说明如下](../.img/tgsql_cncpt287.gif)  
[“图 4-2 优化器组件”的说明](img_text/cncpt287.md)

一组查询块表示已解析的查询，即优化器的输入。下表描述了优化器的操作。

表 4-1 优化器操作

| 阶段 | 操作         | 描述                                                                                                                                   | 了解更多                                      |
| ----- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| 1     | 查询转换器 | 优化器确定更改查询的形式是否有助于优化器生成更好的执行计划。    | "[查询转换器](query-optimizer-concepts.zh.md)" |
| 2     | 估算器         | 优化器根据数据字典中的统计信息估算每个计划的成本。                                                     | "[估算器](query-optimizer-concepts.zh.md)"         |
| 3     | 计划生成器    | 优化器比较各计划的成本并选择成本最低的计划（即执行计划）传递给行源生成器。 | "[计划生成器](query-optimizer-concepts.zh.md)"    |

### 查询转换器

对于某些语句，查询转换器确定将原始 SQL 语句重写为语义等价且成本更低的 SQL 语句是否有利。

当存在可行的备选方案时，数据库会分别计算备选方案的成本并选择成本最低的备选方案。下图显示查询转换器将使用 `OR` 的输入查询重写为使用 `UNION ALL` 的输出查询。

图 4-3 查询转换器

![alt=图 4-3 的说明如下](../.img/tgsql_tgsql_vm_042.png)  
[“图 4-3 查询转换器”的说明](img_text/tgsql_vm_042.md)

### 估算器

**估算器**（estimator）是优化器的组件，用于确定给定执行计划的总体成本。

估算器使用三种不同的度量来确定成本：

-   [选择率](query-optimizer-concepts.zh.md)
    
    查询从行集中选择的行所占的百分比，`0` 表示没有行，`1` 表示所有行。选择率与查询谓词（如 `WHERE last_name LIKE 'A%'`）或谓词组合相关联。随着选择率值接近 `0`，谓词的选择性变得更强；随着该值接近 `1`，谓词的选择性变得更弱（或更不具有选择性）。
    
    > 注：
    > 
    > 选择率是内部计算，在执行计划中不可见。
    
-   [基数](query-optimizer-concepts.zh.md)
    
    基数（cardinality）是执行计划中每个操作返回的行数。此输入对于获得最优计划至关重要，是所有成本函数共有的。估算器可以从 `DBMS_STATS` 收集的表统计信息中推导出基数，或在考虑谓词（过滤、连接等）、`DISTINCT` 或 `GROUP BY` 操作等的影响后推导出基数。执行计划中的 `Rows` 列显示估算的基数。
    
-   [成本](query-optimizer-concepts.zh.md)
    
    此度量表示使用的工作或资源单位。查询优化器使用磁盘 I/O、CPU 使用率和内存使用率作为工作单位。
    

如下图所示，如果统计信息可用，则估算器会使用它们来计算这些度量。统计信息提高了这些度量的准确度。

图 4-4 估算器

![alt=图 4-4 的说明如下](../.img/tgsql_tgsql_vm_043.png)  
[“图 4-4 估算器”的说明](img_text/tgsql_vm_043.md)

对于[示例 4-1](query-optimizer-concepts.zh.md)中显示的查询，估算器使用选择率、估算的基数（总共返回 10 行）和成本度量来产生其总成本估算值 3：

```
---------------------------------------------------------------------------
|Id| Operation                    |Name         |Rows|Bytes|Cost %CPU|Time|
---------------------------------------------------------------------------
| 0| SELECT STATEMENT             |                 |10|250|3 (0)|00:00:01|
| 1|  NESTED LOOPS                |                 |  |   |     |        |
| 2|   NESTED LOOPS               |                 |10|250|3 (0)|00:00:01|
|*3|    TABLE ACCESS FULL         |DEPARTMENTS      | 1|  7|2 (0)|00:00:01|
|*4|    INDEX RANGE SCAN          |EMP_DEPARTMENT_IX|10|   |0 (0)|00:00:01|
| 5|   TABLE ACCESS BY INDEX ROWID|EMPLOYEES        |10|180|1 (0)|00:00:01|
---------------------------------------------------------------------------
```

#### 选择率

选择率表示来自行集的行所占的比例。

行集可以是基表、视图或连接的结果。选择率与查询谓词（如 `last_name` = `'Smith'`）或谓词组合（如 `last_name = 'Smith' AND job_id = 'SH_CLERK'`）相关联。

> 注：
> 
> 选择率是内部计算，在执行计划中不可见。

谓词从行集中过滤出特定数量的行。因此，谓词的选择率表示有多少行通过谓词测试。选择率的范围从 0.0 到 1.0。选择率为 0.0 表示没有从行集中选择任何行，而选择率为 1.0 表示选择了所有行。随着该值接近 0.0，谓词的选择性变得更强；随着该值接近 1.0，谓词的选择性变得更弱（或更不具有选择性）。

优化器根据统计信息是否可用（available）来估算选择率：

-   统计信息不可用
    
    根据 `OPTIMIZER_DYNAMIC_SAMPLING` 初始化参数的值，优化器使用[动态统计信息（dynamic statistics）](glossary.zh.md)或内部默认值。数据库根据谓词类型使用不同的内部默认值。例如，相等谓词（`last_name = 'Smith'`）的内部默认值低于范围谓词（`last_name > 'Smith'`）的内部默认值，因为相等谓词预期返回更小比例的行。
    
-   统计信息可用
    
    当统计信息可用时，估算器使用它们来估算选择率。假设 `last_name` 有 150 个不同的值。对于相等谓词 `last_name = 'Smith'`，选择率是 `last_name` 的不同值数目 `n` 的倒数，在本示例中为 .006，因为查询选择的行包含 150 个不同值中的 1 个。
    
    如果 `last_name` 列上存在直方图（histogram），则估算器使用直方图而不是不同值的数目。直方图捕获列中不同值的分布，因此能产生更好的选择率估算，尤其是对于存在[数据倾斜（data skew）](glossary.zh.md)的列。
    

> 另请参阅：
> 
> -   "[直方图](histograms.zh.md)"
>     
> -   有关 `OPTIMIZER_DYNAMIC_SAMPLING` 的更多信息，请参阅 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-43655FC3-3C32-486B-8B11-8C20C152618D)

#### 基数

基数（cardinality）是执行计划中每个操作返回的行数。

例如，如果优化器对全表扫描返回的行数估算为 100，则该操作的基数估算值为 100。基数估算值显示在执行计划的 `Rows` 列中。

优化器基于一组复杂的公式来确定每个操作的基数，这些公式使用表和列级别的统计信息或动态统计信息作为输入。当单表查询中出现单个相等谓词且没有直方图时，优化器使用最简单的公式之一。在这种情况下，优化器假设均匀分布，并通过将表中的总行数除以 `WHERE` 子句谓词所用列的不同值数目来计算查询的基数。

例如，用户 `hr` 查询 `employees` 表，如下所示：

```
SELECT first_name, last_name
FROM   employees
WHERE  salary='10200';
```

`employees` 表包含 107 行。当前数据库统计信息表明 `salary` 列中不同值的数目为 `58`。因此，优化器使用公式 `107/58=1.84` 将结果集的基数估算为 `2`。

基数估算必须尽可能准确，因为它们会影响执行计划的各个方面。基数在优化器确定连接成本时非常重要。例如，在 `employees` 表和 `departments` 表的嵌套循环连接中，`employees` 中的行数决定了数据库必须探测 `departments` 表的次数。基数对于确定排序成本也很重要。

#### 成本

优化器成本模型考虑了查询预计使用的机器资源。

[成本（cost）](glossary.zh.md)是表示计划预计资源使用情况的内部数值度量。成本特定于优化器环境中的查询。为了估算成本，优化器会考虑以下因素：

-   系统资源，包括估算的 I/O、CPU 和内存
    
-   估算的返回行数（基数）
    
-   初始数据集的大小
    
-   数据的分布
    
-   访问结构
    

> 注：
> 
> 成本是优化器用来比较同一查询的不同计划的内部度量。您无法调优或更改成本。

执行时间是成本的函数，但成本并不直接等同于时间。例如，如果查询 A 的计划成本低于查询 B 的计划成本，则可能出现以下结果：

-   A 比 B 执行得快。
    
-   A 比 B 执行得慢。
    
-   A 与 B 执行时间相同。
    

因此，您不能将不同查询的成本相互比较。此外，您也不能比较使用不同优化器模式的语义等价查询的成本。

### 计划生成器

**计划生成器**（plan generator）通过尝试不同的访问路径、连接方法和连接顺序来探索查询块的各种计划。

由于数据库可以使用各种组合来产生相同的结果，因此可能存在许多计划。优化器选择成本最低的计划。

下图显示优化器为输入查询测试不同的计划。

图 4-5 计划生成器

![alt=图 4-5 的说明如下](../.img/tgsql_tgsql_vm_045.png)  
[“图 4-5 计划生成器”的说明](img_text/tgsql_vm_045.md)

以下优化器跟踪文件片段显示了优化器执行的某些计算：

```
GENERAL PLANS
***************************************
Considering cardinality-based initial join order.
Permutations for Starting Table :0
Join order[1]:  DEPARTMENTS[D]#0  EMPLOYEES[E]#1
 
***************
Now joining: EMPLOYEES[E]#1
***************
NL Join
  Outer table: Card: 27.00  Cost: 2.01  Resp: 2.01  Degree: 1  Bytes: 16
Access path analysis for EMPLOYEES
. . .
  Best NL cost: 13.17
. . .
SM Join
  SM cost: 6.08
     resc: 6.08 resc_io: 4.00 resc_cpu: 2501688
     resp: 6.08 resp_io: 4.00 resp_cpu: 2501688
. . .
SM Join (with index on outer)
  Access Path: index (FullScan)
. . .
HA Join
  HA cost: 4.57
     resc: 4.57 resc_io: 4.00 resc_cpu: 678154
     resp: 4.57 resp_io: 4.00 resp_cpu: 678154
Best:: JoinMethod: Hash
       Cost: 4.57  Degree: 1  Resp: 4.57  Card: 106.00 Bytes: 27
. . .

***********************
Join order[2]:  EMPLOYEES[E]#1  DEPARTMENTS[D]#0
. . .
 
***************
Now joining: DEPARTMENTS[D]#0
***************
. . .
HA Join
  HA cost: 4.58
     resc: 4.58 resc_io: 4.00 resc_cpu: 690054
     resp: 4.58 resp_io: 4.00 resp_cpu: 690054
Join order aborted: cost > best plan cost
***********************
```

跟踪文件显示优化器首先尝试将 `departments` 表作为连接中的外表。优化器计算三种不同连接方法的成本：嵌套循环连接（NL）、排序合并连接（SM）和哈希连接（HA）。优化器选择哈希连接作为最有效的方法：

```
Best:: JoinMethod: Hash
       Cost: 4.57  Degree: 1  Resp: 4.57  Card: 106.00 Bytes: 27
```

然后，优化器尝试使用 `employees` 作为外表的另一种连接顺序。此连接顺序的成本高于先前的连接顺序，因此被放弃。

优化器使用内部截止值来减少在寻找最低成本计划时尝试的计划数目。该截止值基于当前最佳计划的成本。如果当前最佳成本较大，则优化器会探索备选计划以找到成本更低的计划。如果当前最佳成本较小，则优化器会迅速结束搜索，因为进一步的成本改进意义不大。

## 关于自动调优优化器

优化器根据其调用方式执行不同的操作。

数据库提供以下类型的优化：

-   正常优化
    
    优化器编译 SQL 并生成执行计划。正常模式为大多数 SQL 语句生成合理的计划。在正常模式下，优化器在严格的时间限制内运行，通常为几分之一秒，在此期间它必须找到最优计划。
    
-   SQL 调优顾问优化
    
    当 SQL 调优顾问（SQL Tuning Advisor）调用优化器时，优化器称为[自动调优优化器（Automatic Tuning Optimizer）](glossary.zh.md)。在这种情况下，优化器会执行额外分析以进一步改进正常模式下生成的计划。优化器的输出不是执行计划，而是一系列操作及其原理，以及为生成明显更好的计划所带来的预期收益。
    

> 另请参阅：
> 
> -   "[使用 SQL 调优顾问分析 SQL](sql-tuning-advisor.zh.md)"
>     
> -   有关 SQL 调优顾问的更多信息，请参阅 [Oracle Database 2 Day + Performance Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TDPPT-GUID-6B386EC1-A58F-4CFC-AEFB-9F787A112396)

## 关于自适应查询优化

在 Oracle 数据库中，**自适应查询优化（adaptive query optimization）**使优化器（optimizer）能够在运行时对执行计划（execution plan）进行调整，并发现可带来更好统计信息的附加信息。

当现有统计信息不足以生成最优计划时，自适应优化（adaptive optimization）很有帮助。下图显示了自适应查询优化的功能集。

图 4-6 自适应查询优化

![alt=图 4-6 的说明如下](../.img/tgsql_tgsql_vm_069.png)  
[描述“图 4-6 自适应查询优化”](img_text/tgsql_vm_069.zh.md)

### 自适应查询计划

**自适应查询计划（adaptive query plan）**使优化器能够在语句执行期间做出计划决策。

自适应查询计划使优化器能够在运行时修复某些类别的问题。自适应计划默认启用。

#### 关于自适应查询计划

自适应查询计划包含多个预先确定的子计划以及一个优化器统计信息收集器（optimizer statistics collector）。动态计划协调器（dynamic plan coordinator）根据执行期间收集的统计信息，在运行时选择最佳计划。

动态计划

为了在运行时更改计划，自适应查询计划使用[动态计划（dynamic plan）](glossary.zh.md)，它表示为一组子计划组。[子计划组（subplan group）](glossary.zh.md)是一组子计划。[子计划（subplan）](glossary.zh.md)是计划的一部分，优化器可以在运行时切换到该部分作为备选方案。例如，嵌套循环连接（nested loops join）可以在执行期间切换到哈希连接（hash join）。

优化器在运行时决定使用哪个子计划。当收到与某个子计划组相关的新统计值时，协调器会将其分派给该子组的处理函数。

图 4-7 动态计划协调器

![alt=图 4-7 的说明如下](../.img/tgsql_tgsql_vm_095.png)  
[描述“图 4-7 动态计划协调器”](img_text/tgsql_vm_095.zh.md)

优化器统计信息收集器

[优化器统计信息收集器（optimizer statistics collector）](glossary.zh.md)是一种行源（row source），在关键点插入到计划中，用于收集与基数（cardinality）和直方图（histogram）相关的运行时统计信息。这些统计信息帮助优化器在多个子计划之间做出最终决策。该收集器还支持可选的缓冲（buffering），缓冲量最多可达内部阈值。

对于并行缓冲统计信息收集器，每个并行执行服务器（parallel execution server）收集统计信息，并行查询协调器（parallel query coordinator）对这些统计信息进行汇总，然后发送给客户端。在此上下文中，客户端是所收集统计信息的消费者，例如动态计划。每个客户端都指定一个回调函数，该函数将在每个并行服务器或查询协调器上执行。

#### 自适应查询计划的目的

优化器根据执行期间获得的统计信息调整计划的能力，可以极大地提高查询性能。

自适应查询计划之所以有用，是因为优化器有时会由于基数估计错误而选择次优的[默认计划（default plan）](glossary.zh.md)。优化器根据实际执行统计信息在运行时选择最佳计划的能力，会带来更优化的[最终计划（final plan）](glossary.zh.md)。选择最终计划后，优化器会在后续执行中继续使用该计划，从而确保不会重用次优计划。

#### 自适应查询计划的工作原理

对于语句的第一次执行，优化器使用默认计划，然后存储自适应计划。除非满足特定条件，否则数据库会在后续执行中使用自适应计划。

在语句的第一次执行期间，数据库执行以下步骤：

1.  数据库使用默认计划开始执行语句。
    
2.  统计信息收集器收集正在进行的执行的相关信息，并缓冲子计划收到的一些行。
    
    对于并行缓冲统计信息收集器，每个从属进程（slave process）收集统计信息，查询协调器在发送给客户端之前对这些统计信息进行汇总。
    
3.  根据收集器收集的统计信息，优化器选择一个子计划。
    
    动态计划协调器决定在运行时为所有此类子计划组使用哪个子计划。当收到与某个子计划组相关的新统计值时，协调器会将其分派给该子组的处理函数。
    
4.  收集器停止收集统计信息和缓冲行，转而允许行直接通过。
    
5.  数据库将自适应计划存储在子游标（child cursor）中，以便语句的下一次执行可以使用该计划。
    

在子游标的后续执行中，优化器继续使用相同的自适应计划，除非满足以下条件之一，在这种情况下，它会为当前执行选择新计划：

-   当前计划从共享池（shared pool）中老化淘汰。
    
-   另一个优化器功能（例如自适应游标共享（adaptive cursor sharing）或统计信息反馈（statistics feedback））使当前计划失效。
    

##### 自适应查询计划：连接方法示例

此示例说明优化器如何根据运行时收集的信息选择不同的计划。

以下查询显示了 `order_items` 表和 `prod_info` 表的连接。

```
SELECT product_name  
FROM   order_items o, prod_info p  
WHERE  o.unit_price = 15 
AND    quantity > 1  
AND    p.product_id = o.product_id
```

该语句的自适应查询计划显示了两个可能的计划，一个使用嵌套循环连接，另一个使用哈希连接：

```
SELECT * FROM TABLE(DBMS_XPLAN.display_cursor(FORMAT => 'ADAPTIVE'));

SQL_ID	7hj8dwwy6gm7p, child number 0
-------------------------------------
SELECT product_name FROM   order_items o, prod_info p WHERE
o.unit_price = 15 AND	 quantity > 1 AND    p.product_id = o.product_id

Plan hash value: 1553478007

-----------------------------------------------------------------------------
| Id | Operation                     | Name     |Rows|Bytes|Cost (%CPU)|Time|
-----------------------------------------------------------------------------
|   0| SELECT STATEMENT              |              | |     |7(100)|        |
| * 1|  HASH JOIN                    |              |4| 128 | 7 (0)|00:00:01|
|-  2|   NESTED LOOPS                |              |4| 128 | 7 (0)|00:00:01|
|-  3|    NESTED LOOPS               |              |4| 128 | 7 (0)|00:00:01|
|-  4|     STATISTICS COLLECTOR      |              | |     |      |        |
| * 5|      TABLE ACCESS FULL        | ORDER_ITEMS  |4|  48 | 3 (0)|00:00:01|
|-* 6|     INDEX UNIQUE SCAN         | PROD_INFO_PK |1|     | 0 (0)|        |
|-  7|    TABLE ACCESS BY INDEX ROWID| PROD_INFO    |1|  20 | 1 (0)|00:00:01|
|   8|   TABLE ACCESS FULL           | PROD_INFO    |1|  20 | 1 (0)|00:00:01|
-----------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------

   1 - access("P"."PRODUCT_ID"="O"."PRODUCT_ID")
   5 - filter(("O"."UNIT_PRICE"=15 AND "QUANTITY">1))
   6 - access("P"."PRODUCT_ID"="O"."PRODUCT_ID")

Note
-----
   - this is an adaptive plan (rows marked '-' are inactive)
```

如果数据库可以避免扫描 `prod_info` 的大部分数据（因为其行由连接谓词过滤），则嵌套循环连接更可取。但是，如果过滤掉的行很少，则在哈希连接中扫描右侧表更可取。

下图显示了自适应过程。对于前面示例中的查询，默认计划的自适应部分包含两个子计划，每个子计划使用不同的连接方法。优化器会根据连接左侧的基数自动确定每种连接方法何时是最优的。

统计信息收集器缓冲来自 `order_items` 表的足够多的行，以确定使用哪种连接方法。如果行数低于优化器确定的阈值，则优化器选择嵌套循环连接；否则，优化器选择哈希连接。在本例中，来自 `order_items` 表的行数高于阈值，因此优化器为最终计划选择哈希连接，并禁用缓冲。

图 4-8 自适应连接方法

![alt=图 4-8 的说明如下](../.img/tgsql_tgsql_vm_076.png)  
[描述“图 4-8 自适应连接方法”](img_text/tgsql_vm_076.zh.md)

执行计划的 `Note`（备注）部分指示计划是否为自适应计划，以及计划中的哪些行处于非活动状态。

> 另请参阅：
> 
> -   "[控制自适应优化](influencing-the-optimizer.zh.md)"
>     
> -   "[显示自适应查询计划：教程](generating-and-displaying-execution-plans.zh.md)"，其中包含显示自适应查询计划的扩展示例

##### 自适应查询计划：并行分发方法

通常，并行执行需要数据重新分发（data redistribution）来执行并行排序、聚合和连接等操作。

Oracle 数据库可以使用许多不同的数据分发方法。数据库根据要分发的行数和操作中的并行服务器进程数来选择方法。

例如，请考虑以下备选情形：

-   许多并行服务器进程分发少量行。
    
    数据库可能会选择广播（broadcast）分发方法。在这种情况下，每个并行服务器进程都会收到结果集中的每一行。
    
-   少数并行服务器进程分发大量行。
    
    如果在数据重新分发期间遇到数据倾斜（data skew），则可能会对语句的性能产生不利影响。数据库更有可能选择哈希（hash）分发，以确保每个并行服务器进程收到相等数量的行。
    

[混合哈希分发技术（hybrid hash distribution technique）](glossary.zh.md)是一种自适应并行数据分发方式，它直到执行时才决定最终的数据分发方法。优化器在操作的生产者端的并行服务器进程之前插入统计信息收集器。如果行数小于阈值（定义为[并行度（DOP）](glossary.zh.md)的两倍），则数据分发方法从哈希切换为广播。否则，分发方法为哈希。

广播分发

下图描绘了 `departments` 表和 `employees` 表之间的混合哈希连接，查询协调器指挥 8 个并行服务器进程：P5-P8 是生产者，而 P1-P4 是消费者。每个生产者都有自己对应的消费者。

图 4-9 并行度为 4 的自适应查询

![alt=图 4-9 的说明如下](../.img/tgsql_tgsql_vm_077.png)  
[描述“图 4-9 并行度为 4 的自适应查询”](img_text/tgsql_vm_077.zh.md)

数据库在每个扫描 `departments` 表的生产者进程之前插入一个统计信息收集器。查询协调器汇总收集到的统计信息。分发方法基于运行时统计信息。在[图 4-9](query-optimizer-concepts.zh.md)中，行数低于阈值（8），即 DOP（4）的两倍，因此优化器为 `departments` 表选择广播技术。

混合哈希分发

考虑一个返回更多行的示例。在下面的计划中，阈值是 8，即指定 DOP 4 的两倍。但是，由于统计信息收集器（步骤 10）发现行数（27）大于阈值（8），因此优化器选择混合哈希分发而不是广播分发。

> 注意：
> 
> 为了使各行能在一页内显示，以下计划中 `Name` 和 `Time` 的值被截断了。

```
EXPLAIN PLAN FOR 
  SELECT /*+ parallel(4) full(e) full(d) */ department_name, sum(salary)
  FROM   employees e, departments d
  WHERE  d.department_id=e.department_id
  GROUP BY department_name;

-------------------------------------------------------------------------------------------
Plan hash value: 2940813933
-------------------------------------------------------------------------------------------
|Id|Operation                          |Name  |Rows|Bytes|Cost|Time| TQ |IN-OUT|PQ Distrib|
-------------------------------------------------------------------------------------------
| 0|SELECT STATEMENT                   |DEPARTME| 27|621 |6(34)|:01|     |    |           |
| 1| PX COORDINATOR                    |        |   |    |     |   |     |    |           |
| 2|  PX SEND QC (RANDOM)              |:TQ10003| 27|621 |6(34)|:01|Q1,03|P->S| QC (RAND) |
| 3|   HASH GROUP BY                   |        | 27|621 |6(34)|:01|Q1,03|PCWP|           |
| 4|    PX RECEIVE                     |        | 27|621 |6(34)|:01|Q1,03|PCWP|           |
| 5|     PX SEND HASH                  |:TQ10002| 27|621 |6(34)|:01|Q1,02|P->P| HASH      |
| 6|      HASH GROUP BY                |        | 27|621 |6(34)|:01|Q1,02|PCWP|           |
|*7|       HASH JOIN                   |        |106|2438|5(20)|:01|Q1,02|PCWP|           |
| 8|        PX RECEIVE                 |        | 27|432 |2 (0)|:01|Q1,02|PCWP|           |
| 9|         PX SEND HYBRID HASH       |:TQ10000| 27|432 |2 (0)|:01|Q1,00|P->P|HYBRID HASH|
|10|          STATISTICS COLLECTOR     |        |   |    |     |   |Q1,00|PCWC|           |
|11|           PX BLOCK ITERATOR       |        | 27|432 |2 (0)|:01|Q1,00|PCWC|           |
|12|            TABLE ACCESS FULL      |DEPARTME| 27|432 |2 (0)|:01|Q1,00|PCWP|           |
|13|        PX RECEIVE                 |        |107|749 |2 (0)|:01|Q1,02|PCWP|           |
|14|         PX SEND HYBRID HASH (SKEW)|:TQ10001|107|749 |2 (0)|:01|Q1,01|P->P|HYBRID HASH|
|15|          PX BLOCK ITERATOR        |        |107|749 |2 (0)|:01|Q1,01|PCWC|           |
|16|           TABLE ACCESS FULL       |EMPLOYEE|107|749 |2 (0)|:01|Q1,01|PCWP|           |
-------------------------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------

   7 - access("D"."DEPARTMENT_ID"="E"."DEPARTMENT_ID")

Note
-----
   - Degree of Parallelism is 4 because of hint

32 rows selected.
```

> 另请参阅：
> 
> [Oracle Database VLDB and Partitioning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=VLDBG1382)，以了解更多有关并行数据重新分发技术的信息

##### 自适应查询计划：位图索引裁剪

自适应计划会裁剪（prune）那些不能显著减少匹配行数的索引。

当优化器生成星型转换（star transformation）计划时，它必须选择正确的位图索引（bitmap index）组合，以尽可能高效地缩减相关的 rowid 集合。如果存在许多索引，某些索引可能无法大幅缩减 rowid 集合，但会在查询执行期间引入显著的处理开销。自适应计划可以通过不使用会降低性能的索引来解决此问题。

示例 4-2 位图索引裁剪

在此示例中，您发出以下星型查询，该查询将 `cars` 事实表（fact table）与多个维表（dimension table）连接（包含示例输出）：

```
SELECT /*+ star_transformation(r) */ l.color_name, k.make_name, 
       h.filter_col, count(*)
FROM   cars r, colors l, makes k, models d, hcc_tab h
WHERE  r.make_id = k.make_id
AND    r.color_id = l.color_id
AND    r.model_id = d.model_id
AND    r.high_card_col = h.high_card_col
AND    d.model_name = 'RAV4'
AND    k.make_name = 'Toyota'
AND    l.color_name = 'Burgundy'
AND    h.filter_col = 100
GROUP BY l.color_name, k.make_name, h.filter_col;

COLOR_NA MAKE_N FILTER_COL   COUNT(*)
-------- ------ ---------- ----------
Burgundy Toyota        100      15000
```

以下示例执行计划显示，该查询在步骤 12 和步骤 17 中未为位图节点生成任何行。自适应优化器确定使用 `CAR_MODEL_IDX` 和 `CAR_MAKE_IDX` 索引过滤行效率低下。该查询未使用计划中以短横线（`-`）开头的步骤。

```
-----------------------------------------------------------
| Id  | Operation                         | Name           |
-----------------------------------------------------------
|   0 | SELECT STATEMENT                  |                |
|   1 |  SORT GROUP BY NOSORT             |                |
|   2 |   HASH JOIN                       |                |
|   3 |    VIEW                           | VW_ST_5497B905 |
|   4 |     NESTED LOOPS                  |                |
|   5 |      BITMAP CONVERSION TO ROWIDS  |                |
|   6 |       BITMAP AND                  |                |
|   7 |        BITMAP MERGE               |                |
|   8 |         BITMAP KEY ITERATION      |                |
|   9 |          TABLE ACCESS FULL        | COLORS         |
|  10 |          BITMAP INDEX RANGE SCAN  | CAR_COLOR_IDX  |
|- 11 |        STATISTICS COLLECTOR       |                |
|- 12 |         BITMAP MERGE              |                |
|- 13 |          BITMAP KEY ITERATION     |                |
|- 14 |           TABLE ACCESS FULL       | MODELS         |
|- 15 |           BITMAP INDEX RANGE SCAN | CAR_MODEL_IDX  |
|- 16 |        STATISTICS COLLECTOR       |                |
|- 17 |         BITMAP MERGE              |                |
|- 18 |          BITMAP KEY ITERATION     |                |
|- 19 |           TABLE ACCESS FULL       | MAKES          |
|- 20 |           BITMAP INDEX RANGE SCAN | CAR_MAKE_IDX   |
|  21 |      TABLE ACCESS BY USER ROWID   | CARS           |
|  22 |    MERGE JOIN CARTESIAN           |                |
|  23 |     MERGE JOIN CARTESIAN          |                |
|  24 |      MERGE JOIN CARTESIAN         |                |
|  25 |       TABLE ACCESS FULL           | MAKES          |
|  26 |       BUFFER SORT                 |                |
|  27 |        TABLE ACCESS FULL          | MODELS         |
|  28 |      BUFFER SORT                  |                |
|  29 |       TABLE ACCESS FULL           | COLORS         |
|  30 |     BUFFER SORT                   |                |
|  31 |      TABLE ACCESS FULL            | HCC_TAB        |
-----------------------------------------------------------

Note
-----
   - dynamic statistics used: dynamic sampling (level=2)
   - star transformation used for this statement
   - this is an adaptive plan (rows marked '-' are inactive)
```

#### 自适应查询计划的启用条件

自适应查询计划默认启用。

当设置以下初始化参数时，会启用自适应计划：

-   `OPTIMIZER_ADAPTIVE_PLANS` 为 `TRUE`（默认值）
    
-   `OPTIMIZER_FEATURES_ENABLE` 为 `12.1.0.1` 或更高版本
    
-   `OPTIMIZER_ADAPTIVE_REPORTING_ONLY` 为 `FALSE`（默认值）
    

自适应计划控制以下优化：

-   嵌套循环连接和哈希连接的选择
    
-   星型转换位图裁剪
    
-   自适应并行分发方法
    

> 另请参阅：
> 
> -   "[控制自适应优化](influencing-the-optimizer.zh.md)"
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-58C3E867-36BA-449A-B452-4E90FE6DCF05)，以了解更多有关 `OPTIMIZER_ADAPTIVE_PLANS` 的信息

### 自适应统计信息

当查询谓词过于复杂、无法仅依赖基表统计信息时，优化器可以使用**自适应统计信息（adaptive statistics）**。默认情况下，自适应统计信息处于禁用状态（`OPTIMIZER_ADAPTIVE_STATISTICS` 为 `false`）。

#### 动态统计信息

动态统计信息（dynamic statistics）是一种优化技术，数据库通过执行递归 SQL 语句来扫描表块的一小部分随机样本，以估计谓词的基数。

在 SQL 编译期间，优化器通过考虑现有统计信息是否足以生成最优计划来决定是否使用动态统计信息。如果现有统计信息不足，则优化器使用动态统计信息来补充统计信息。为了提高优化器决策的质量，优化器可以对表扫描、索引访问、连接和 `GROUP BY` 操作使用动态统计信息。

#### 自动重新优化

在**自动重新优化（automatic reoptimization）**中，优化器在初次执行之后，于后续执行时更改计划。

自适应查询计划并非适用于所有类型的计划更改。例如，连接顺序不佳的查询可能性能欠佳，但自适应查询计划不支持在执行期间调整连接顺序。在 SQL 语句第一次执行结束时，优化器使用执行期间收集的信息来确定自动重新优化是否具有成本效益。如果执行信息与优化器的估计存在显著差异，则优化器会在下一次执行时寻找替代计划。

优化器使用上一次执行期间收集的信息来帮助确定备选计划。优化器可以对查询进行多次重新优化，每次都收集额外的数据并进一步改进计划。

##### 重新优化：统计信息反馈

一种称为**统计信息反馈（statistics feedback）**（以前称为**基数反馈（cardinality feedback）**）的重新优化形式会自动改进存在基数估计错误的重复查询的计划。

由于多种原因（例如统计信息缺失、统计信息不准确或谓词复杂），优化器可能会错误地估计基数。使用统计信息反馈进行重新优化的基本过程如下：

1.  在 SQL 语句的第一次执行期间，优化器生成执行计划。
    
    在以下情况下，优化器可能会为共享 SQL 区域启用统计信息反馈监控：
    
    -   没有统计信息的表
        
    -   表上的多个合取或析取过滤谓词
        
    -   包含复杂运算符的谓词，优化器无法准确计算这些谓词的选择率（selectivity）估计值
        
2.  在第一次执行结束时，优化器将其初始基数估计与执行期间计划中每个操作返回的实际行数进行比较。
    
    如果估计值与实际基数存在显著差异，则优化器会存储正确的估计值以供后续使用。优化器还会创建 SQL 计划指令（SQL plan directive），以便其他 SQL 语句也能从此次初始执行期间获得的信息中受益。
    
3.  如果再次执行该查询，则优化器将使用修正后的基数估计值，而不是其通常的估计值。
    

`OPTIMIZER_ADAPTIVE_STATISTICS` 初始化参数并不控制自动重新优化的所有功能。具体来说，该参数仅在自动重新优化的上下文中控制连接基数方面的统计信息反馈。例如，将 `OPTIMIZER_ADAPTIVE_STATISTICS` 设置为 `FALSE` 会禁用针对连接基数估计错误的统计信息反馈，但不会禁用针对单表基数估计错误的统计信息反馈。

示例 4-3 统计信息反馈

此示例说明数据库如何使用统计信息反馈来调整错误的估计值。

1.  用户 `oe` 运行以下针对 `orders`、`order_items` 和 `product_information` 表的查询：
    
    ```
    SELECT o.order_id, v.product_name
    FROM   orders o,
           ( SELECT order_id, product_name
             FROM   order_items o, product_information p
             WHERE  p.product_id = o.product_id
             AND    list_price < 50
             AND    min_price < 40 ) v
    WHERE  o.order_id = v.order_id
    ```
    
2.  查询游标中的计划显示，估计行数（`E-Rows`）远少于实际行数（`A-Rows`）。
    
    ```
    --------------------------------------------------------------------------------------------------
    | Id | Operation             | Name          |Starts|E-Rows|A-Rows|A-Time|Buffers|OMem|1Mem|O/1/M|
    --------------------------------------------------------------------------------------------------
    | 0| SELECT STATEMENT      |                   |   1|     | 269 |00:00:00.14|1338|    |    |     |
    | 1|  NESTED LOOPS         |                   |   1|   1 | 269 |00:00:00.14|1338|    |    |     |
    | 2|   MERGE JOIN CARTESIAN|                   |   1|   4 |9135 |00:00:00.05|  33|    |    |     |
    |*3|    TABLE ACCESS FULL  |PRODUCT_INFORMATION|   1|   1 |  87 |00:00:00.01|  32|    |    |     |
    | 4|    BUFFER SORT        |                   |  87| 105 |9135 |00:00:00.02|   1|4096|4096|1/0/0|
    | 5|     INDEX FULL SCAN   |ORDER_PK           |   1| 105 | 105 |00:00:00.01|   1|    |    |     |
    |*6|   INDEX UNIQUE SCAN   |ORDER_ITEMS_UK     |9135|   1 | 269 |00:00:00.04|1305|    |    |     |
    --------------------------------------------------------------------------------------------------
    
    Predicate Information (identified by operation id):
    ---------------------------------------------------
    
       3 - filter(("MIN_PRICE"<40 AND "LIST_PRICE"<50))
       6 - access("O"."ORDER_ID"="ORDER_ID" AND "P"."PRODUCT_ID"="O"."PRODUCT_ID")
    ```
    
3.  用户 `oe` 重新运行步骤 1 中的查询。
    
4.  查询游标中的计划显示，优化器在第二次执行时使用了统计信息反馈（如 `Note` 所示），并且选择了不同的计划。
    
    ```
    --------------------------------------------------------------------------------------------------
    |Id | Operation             | Name   | Starts |E-Rows|A-Rows|A-Time|Buffers|Reads|OMem|1Mem|O/1/M|
    --------------------------------------------------------------------------------------------------
    | 0| SELECT STATEMENT       |                   |  1|   | 269 |00:00:00.05|60|1|     |     |     |
    | 1|  NESTED LOOPS          |                   |  1|269| 269 |00:00:00.05|60|1|     |     |     |
    |*2|   HASH JOIN            |                   |  1|313| 269 |00:00:00.05|39|1|1398K|1398K|1/0/0|
    |*3|    TABLE ACCESS FULL   |PRODUCT_INFORMATION|  1| 87|  87 |00:00:00.01|15|0|     |     |     |
    | 4|    INDEX FAST FULL SCAN|ORDER_ITEMS_UK     |  1|665| 665 |00:00:00.01|24|1|     |     |     |
    |*5|   INDEX UNIQUE SCAN    |ORDER_PK           |269|  1| 269 |00:00:00.01|21|0|     |     |     |
    --------------------------------------------------------------------------------------------------
    
    Predicate Information (identified by operation id):
    ---------------------------------------------------
    
       2 - access("P"."PRODUCT_ID"="O"."PRODUCT_ID")
       3 - filter(("MIN_PRICE"<40 AND "LIST_PRICE"<50))
       5 - access("O"."ORDER_ID"="ORDER_ID")
    
    Note
    -----
       - statistics feedback used for this statement
    ```
    
    在前面的输出中，步骤 1 中的估计行数（`269`）与实际行数一致。
    

##### 重新优化：性能反馈

重新优化的另一种形式是性能反馈（performance feedback）。当 `PARALLEL_DEGREE_POLICY` 设置为 `ADAPTIVE` 时，这种重新优化有助于改进为重复杂 SQL 语句自动选择的并行度。

使用性能反馈进行重新优化的基本过程如下：

1.  在 SQL 语句的第一次执行期间，当 `PARALLEL_DEGREE_POLICY` 设置为 `ADAPTIVE` 时，优化器确定是否并行执行该语句，如果是，则确定使用多大的并行度。
    
    优化器根据语句的估计性能选择并行度。所有语句都会启用额外的性能监控。
    
2.  在初始执行结束时，优化器比较以下内容：
    
    -   优化器选择的并行度
        
    -   根据语句实际执行期间收集的性能统计信息（例如 CPU 时间）计算出的并行度
        
    
    如果这两个值差异显著，则数据库将该语句标记为需要重新解析（reparse），并将初始执行统计信息存储为反馈。此反馈有助于更好地计算后续执行的并行度。
    
3.  如果再次执行该查询，则优化器会使用初始执行期间收集的性能统计信息，以便更好地确定语句的并行度。
    

> 注意：
> 
> 即使 `PARALLEL_DEGREE_POLICY` 未设置为 `ADAPTIVE`，统计信息反馈也可能会影响为语句选择的并行度。

#### SQL 计划指令

SQL 计划指令（SQL plan directive）是优化器用来生成更优化计划的附加信息。

该指令是优化器给自己的“自我提示”，提醒它正在错误估计某些类型谓词的基数，同时也是一个提醒，提示 `DBMS_STATS` 收集将来纠正这些估计错误所需的统计信息。

例如，在查询优化期间，在决定该表是否是动态统计信息的候选表时，数据库会查询统计信息仓库中关于该表的指令。如果查询连接的两个表在其连接列上存在数据倾斜，则 SQL 计划指令可以指示优化器使用动态统计信息来获得准确的基数估计。

优化器在查询表达式级别而非语句级别收集 SQL 计划指令，以便将指令应用于多个 SQL 语句。优化器不仅纠正自身，还会记录有关错误的信息，这样即使在查询（以及任何类似查询）从共享池中被刷新之后，数据库也能继续纠正其估计值。

数据库会自动创建指令，并将其存储在 `SYSAUX` 表空间中。您可以使用 PL/SQL 包 `DBMS_SPD` 修改指令、将指令保存到磁盘以及传输指令。

> 另请参阅：
> 
> -   "[SQL 计划指令](optimizer-statistics-concepts.zh.md)"
>     
> -   "[管理 SQL 计划指令](options-for-optimizer-statistics-gathering.zh.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS73856)，以了解 `DBMS_SPD` 包

#### 自适应统计信息的启用条件

自适应统计信息默认处于禁用状态。

当设置以下初始化参数时，会启用自适应统计信息：

-   `OPTIMIZER_ADAPTIVE_STATISTICS` 为 `TRUE`（默认值为 `FALSE`）
    
-   `OPTIMIZER_FEATURES_ENABLE` 为 `12.1.0.1` 或更高版本
    

将 `OPTIMIZER_ADAPTIVE_STATISTICS` 设置为 `TRUE` 会启用以下功能：

-   SQL 计划指令
    
-   针对连接基数的统计信息反馈
    
-   自适应动态采样（adaptive dynamic sampling）
    

> 注意：
> 
> 将 `OPTIMIZER_ADAPTIVE_STATISTICS` 设置为 `FALSE` 会保留针对单表基数估计错误的统计信息反馈。

> 另请参阅：
> 
> -   "[控制自适应优化](influencing-the-optimizer.zh.md)"
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-D52B4342-3887-4054-A65C-5AEA83F69E35)，以了解更多有关 `OPTIMIZER_ADAPTIVE_STATISTICS` 的信息

## 关于近似查询处理

**近似查询处理（approximate query processing）** 是一组优化技术，通过在可接受的误差范围内计算结果来加速分析查询。

商业智能（BI）查询严重依赖涉及聚合函数（如 `COUNT DISTINCT`、`SUM`、`RANK` 和 `MEDIAN`）的排序。例如，应用程序生成的报告显示当前登录的不同客户数量，或上周最受欢迎的产品。BI 应用程序提出以下要求的情况并不少见：

-   查询必须能够处理比传统数据仓库大数个数量级的数据集。
    
    例如，热门网站每天的网络日志量可达数十或数百 TB。
    
-   查询必须提供近实时响应。
    
    例如，公司需要快速检测并响应信用卡欺诈。
    
-   对大数据集的探索性查询必须快速。
    
    例如，用户可能想要找出销售额大致达到特定阈值的部门列表。用户会针对这些部门构建有针对性的查询，以查找更详细的信息，例如确切的销售额、这些部门的位置等。
    

对于大型数据集，精确聚合查询会消耗大量内存，经常溢出到临时空间，并且速度可能慢得令人无法接受。应用程序通常更关心总体模式而非精确结果，因此客户愿意为了速度而牺牲精确性。例如，如果目标是显示描述最受欢迎产品的条形图，那么某产品售出 100 万件还是 99.9 万件在统计上是无关紧要的。

Oracle Database 通过近似查询处理来实现其解决方案。通常，近似聚合的准确率超过 97%（置信度为 95%），但处理时间要快数个数量级。数据库使用更少的 CPU，并避免了写入临时文件的 I/O 开销。

> 另请参阅：
> 
> "[NDV 算法：自适应采样与 HyperLogLog](gathering-optimizer-statistics.zh.md)"

### 近似查询初始化参数

通过使用 `APPROX_FOR_*` 初始化参数，您可以在不更改现有代码的情况下实现近似查询处理。

在数据库或会话级别设置这些参数。下表说明了与近似技术相关的初始化参数和 SQL 函数。

表 4-2 近似查询初始化参数

| 初始化参数    | 默认值 | 说明                                                                                                                                                                          | 另请参阅                                                                                                                                    |
| --------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `APPROX_FOR_AGGREGATION`    | `FALSE` | 启用（`TRUE`）或禁用（`FALSE`）近似查询处理。此参数作为总控参数，用于启用返回近似结果的函数的使用。 | [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-46853DF9-7688-46C7-A5BA-308B9B2DAF67) |
| `APPROX_FOR_COUNT_DISTINCT` | `FALSE` | 将 `COUNT(DISTINCT)` 转换为 `APPROX_COUNT_DISTINCT`。                                                                                                                               | [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-D2A8A53F-113A-4E6F-AC2E-37139460EF8D) |
| `APPROX_FOR_PERCENTILE`     | `none`  | 将符合条件的精确百分位函数转换为其对应的 `APPROX_PERCENTILE_*` 函数。                                                                                            | [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-3872A78C-9B3F-457C-AD28-4E86F71AE74D) |

> 另请参阅：
> 
> -   "[关于优化器初始化参数](influencing-the-optimizer.zh.md)"
>     
> -   有关近似查询处理的更多信息，请参阅 [Oracle Database 数据仓库指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DWHSG-GUID-F7E7DEA6-B225-43E6-97ED-CB3DBE86CD54)

### 近似查询 SQL 函数

近似查询处理使用 SQL 函数，为可接受近似结果的探索性查询提供实时响应。

下表说明了返回近似结果的 SQL 函数。

表 4-3 近似查询用户界面

| SQL 函数                   | 说明                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | 另请参阅                                                                                                                                                       |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `APPROX_COUNT`                 | 与 `APPROX_RANK` 函数一起使用时，计算近似最常见的 n 个值。返回表达式的近似计数。如果提供 `MAX_ERROR` 作为第二个参数，则该函数返回实际计数与近似计数之间的最大误差。必须在 `HAVING` 子句中将此函数与相应的 `APPROX_RANK` 函数一起使用。如果查询使用 `APPROX_COUNT`、`APPROX_SUM` 或 `APPROX_RANK`，则该查询不得使用任何其他非近似聚合函数。以下查询返回每个部门中最常见的 10 种工作： ``` SELECT department_id, job_id, APPROX_COUNT(*) FROM   employees GROUP BY department_id, job_id HAVING APPROX_RANK ( PARTITION BY department_id ORDER BY APPROX_COUNT(*) DESC ) <= 10; ```                                                                  | [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF56901)                                      |
| `APPROX_COUNT_DISTINCT`        | 返回包含表达式非重复值的行的近似数量。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF56901)                                      |
| `APPROX_COUNT_DISTINCT_AGG`    | 将预先计算的近似非重复计数概要（synopses）聚合到更高层级。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF-GUID-EEDA9388-A066-422A-B5C0-639A3076A10B) |
| `APPROX_COUNT_DISTINCT_DETAIL` | 以 BLOB 形式返回 `APPROX_COUNT_DISTINCT` 函数的概要。数据库可以将返回的结果持久化到磁盘，以便进一步聚合。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF-GUID-8FBD2881-743D-425E-A104-472A720DEF50) |
| `APPROX_MEDIAN`                | 接受数值或日期时间值，并返回近似中间值或近似插值，该值在值排序后将成为中间值。此函数提供了 `MEDIAN` 函数的替代方案。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF-GUID-F6A11DF2-121A-4057-9D0B-BF1A221B5622) |
| `APPROX_PERCENTILE`            | 接受百分位值和排序规范，并返回相对于该排序规范落入该百分位值的近似插值。此函数提供了 `PERCENTILE_CONT` 函数的替代方案。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF-GUID-70D54091-EE2F-4283-A10B-1AB5A1242FE2) |
| `APPROX_RANK`                  | 返回一组值中的近似值。此函数采用可选的 `PARTITION BY` 子句，后跟必需的 `ORDER BY ... DESC` 子句。`PARTITION BY` 键必须是 `GROUP BY` 键的子集。`ORDER BY` 子句必须包含 `APPROX_COUNT` 或 `APPROX_SUM`。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF56901)                                      |
| `APPROX_SUM`                   | 与 `APPROX_RANK` 函数一起使用时，计算近似累计值最高的前 n 个值。如果提供 `MAX_ERROR` 作为第二个参数，则该函数返回实际总和与近似总和之间的最大误差。必须在 `HAVING` 子句中将此函数与相应的 `APPROX_RANK` 函数一起使用。如果查询使用 `APPROX_COUNT`、`APPROX_SUM` 或 `APPROX_RANK`，则该查询不得使用任何其他非近似聚合函数。以下查询返回每个部门中聚合薪资最高的 10 种工作类型： ``` SELECT department_id, job_id, APPROX_SUM(salary) FROM   employees GROUP BY department_id, job_id HAVING APPROX_RANK ( PARTITION BY department_id ORDER BY APPROX_SUM(salary) DESC ) <= 10; ``` 请注意，当输入为负数时，`APPROX_SUM` 会返回错误。 | [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF56901)                                      |

> 另请参阅：
> 
> 有关近似查询处理的更多信息，请参阅 [Oracle Database 数据仓库指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DWHSG-GUID-F7E7DEA6-B225-43E6-97ED-CB3DBE86CD54)

## 关于 SQL 计划管理

SQL 计划管理（SQL plan management）使优化器（optimizer）能够自动管理执行计划，确保数据库只使用已知或经过验证的计划。

SQL 计划管理可以构建 [SQL 计划基线](glossary.zh.md)，其中包含每条 SQL 语句的一个或多个已接受计划。优化器可以访问和管理 SQL 语句的计划历史和 SQL 计划基线。主要目标如下：

-   识别可重复的 SQL 语句
    
-   维护一组 SQL 语句的计划历史，以及可能的 SQL 计划基线
    
-   检测不在计划历史中的计划
    
-   检测不在 SQL 计划基线中但可能更优的计划
    

优化器使用常规的基于代价的搜索方法。

> 另请参阅：
> 
> -   "[管理 SQL 计划基线](managing-sql-plan-baselines.zh.md)"
>     
> -   有关 `DBMS_SPM` 包的更多信息，请参阅 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-D6EC284C-053D-417D-B887-94422BCB4E3A)

## 关于被隔离的 SQL 计划

Oracle Database 会自动隔离（quarantine）因超出资源限制而被 Oracle Database 资源管理器（Resource Manager）终止的 SQL 语句的计划。

资源管理器可以为 SQL 语句设置最大估计执行时间，例如 20 分钟。如果语句执行超过此限制，则资源管理器会终止该语句。但是，该语句在被终止前可能会反复运行，每次执行都会浪费 20 分钟的资源。

从 Oracle Database 19c 开始，如果语句超出指定的资源限制，则资源管理器会终止执行并“隔离”该计划。隔离计划意味着将其列入数据库不会执行的计划黑名单。请注意，被隔离的是计划，而不是语句本身。

在我们的示例中，该查询只运行一次 20 分钟，之后不会再运行——除非资源限制提高或计划发生变化。如果将限制提高到 25 分钟，则资源管理器允许该语句使用被隔离的计划再次运行。如果该语句运行了 23 分钟（低于新阈值），则资源管理器会将计划从隔离中移除。如果该语句运行了 26 分钟（高于新阈值），则除非提高限制，否则该计划将继续处于隔离状态。

`V$SQL.SQL_QUARANTINE` 列指示在资源管理器取消执行后，某个语句的计划是否被隔离。`AVOIDED_EXECUTIONS` 列指示 Oracle Database 阻止该语句使用被隔离计划运行的次数。

`DBMS_SQLQ` PL/SQL 包包含一些程序单元，使您能够立即将隔离信息保存到磁盘、为被隔离的计划设置配置选项（或强制隔离某个计划），以及删除配置选项。例如，对于单个 SQL 语句，您可以指定隔离单个计划或所有计划。您可以为被隔离的计划配置特定阈值，例如，为 CPU 时间启用 10 秒的阈值，或删除 I/O 请求的阈值。

> 另请参阅：
> 
> -   有关资源管理器如何隔离计划的更多信息，请参阅 [Oracle Database 管理员指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-4206F2EE-E897-4F60-BDE0-3623C1BDBB12)
>     
> -   有关 `DBMS_SQLQ` 的更多信息，请参阅 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-37E72B14-17BB-47E1-9EA4-1EA1DE823867)
>     
> -   有关 `V$SQL` 的更多信息，请参阅 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-2B9340D7-4AA8-4894-94C0-D5990F67BE75)
>     
> -   有关不同版本和服务支持哪些功能的详细信息，请参阅 [Oracle Database 许可信息用户手册](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DBLIC-GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87)

## 关于表达式统计信息存储库（ESS）

表达式统计信息存储库（Expression Statistics Store，ESS）是优化器维护的一个存储库，用于存储有关表达式求值的统计信息。

启用 IM 列存储后，数据库会利用 ESS 来实现其内存表达式（IM 表达式）功能。但是，ESS 独立于 IM 列存储。ESS 是数据库的永久组件，无法禁用。

数据库使用 ESS 来确定表达式是否为“热”表达式（频繁访问），从而成为 IM 表达式的候选。在查询的硬解析过程中，ESS 会在 `SELECT` 列表、`WHERE` 子句、`GROUP BY` 子句等中查找活动表达式。

对于每个段，ESS 维护如下表达式统计信息：

-   执行频率
    
-   求值代价
    
-   求值时间戳
    

优化器根据代价和表达式被求值的次数为每个表达式分配加权得分。这些值是近似的，而非精确的。越活跃的表达式得分越高。ESS 维护一个最常访问表达式的内部列表。

ESS 驻留在 SGA 中，同时也会持久化到磁盘。数据库每 15 分钟将统计信息保存到磁盘一次，或者使用 `DBMS_STATS.FLUSH_DATABASE_MONITORING_INFO` 过程立即保存。ESS 统计信息可在 `DBA_EXPRESSION_STATISTICS` 视图中查看。

> 另请参阅：
> 
> -   有关 ESS 的更多信息，请参阅 [Oracle Database In-Memory 指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-BF90E4D7-DA7B-4B2B-A0BB-AE88E0C39757)
>     
> -   有关 `DBMS_STATS.FLUSH_DATABASE_MONITORING_INFO` 的更多信息，请参阅 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-CA79C291-B7B4-4B35-8507-454366D83A03)
