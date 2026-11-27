# 3 SQL 处理

本章介绍数据库如何处理 DDL 语句以创建对象、处理 DML 语句以修改数据，以及处理查询以检索数据。

## 关于 SQL 处理

**SQL 处理（SQL processing）** 是指 SQL 语句的解析（parsing）、优化（optimization）、行源生成（row source generation）和执行（execution）。

下图描述了 SQL 处理的一般阶段。根据语句的不同，数据库可能会省略其中某些阶段。

图 3-1 SQL 处理的各个阶段

![alt=图 3-1 的说明如下](../.img/tgsql_cncpt250.gif)  
[“图 3-1 SQL 处理的各个阶段”的说明](img_text/cncpt250.zh.md)

### SQL 解析

SQL 处理的第一阶段是**解析（parsing）**。

解析阶段涉及将 SQL 语句的各个组成部分分隔为其他例程可以处理的数据结构。数据库在收到应用程序的指令时解析语句，这意味着只有应用程序（而不是数据库本身）才能减少解析次数。

当应用程序发出 SQL 语句时，应用程序会向数据库发出[解析调用（parse call）](glossary.zh.md)以准备语句的执行。解析调用会打开或创建[游标（cursor）](glossary.zh.md)，游标是会话特定的[私有 SQL 区（private SQL area）](glossary.zh.md)的句柄，其中保存已解析的 SQL 语句和其他处理信息。游标和私有 SQL 区位于程序全局区（PGA）中。

在解析调用期间，数据库会执行检查，以识别在语句执行之前可以发现的错误。有些错误无法通过解析捕获。例如，数据库只能在语句执行期间遇到死锁或数据转换错误。

> 另请参阅：
> 
> [《Oracle Database 概念》](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT1336)，了解死锁的相关信息

#### 语法检查

Oracle Database 必须检查每条 SQL 语句的语法有效性。

违反格式良好的 SQL 语法规则的语句将无法通过检查。例如，以下语句因关键字 `FROM` 被拼写为 `FORM` 而失败：

```
SQL> SELECT * FORM employees;
SELECT * FORM employees
         *
ERROR at line 1:
ORA-00923: FROM keyword not found where expected
```

#### 语义检查

语句的语义就是其含义。语义检查用于确定语句是否有意义，例如，语句中的对象和列是否存在。

语法正确的语句也可能无法通过语义检查，如下面的查询不存在的表的示例所示：

```
SQL> SELECT * FROM nonexistent_table;
SELECT * FROM nonexistent_table
              *
ERROR at line 1:
ORA-00942: table or view does not exist
```

#### 共享池检查

在解析过程中，数据库会执行共享池检查，以确定是否可以跳过语句处理中资源密集型的步骤。

为此，数据库使用哈希算法为每条 SQL 语句生成哈希值。语句的哈希值即 `V$SQL.SQL_ID` 中显示的 [SQL ID](glossary.zh.md)。此哈希值在某个 Oracle Database 版本内是确定性的，因此同一语句在单个实例或不同实例中具有相同的 SQL ID。

当用户提交 SQL 语句时，数据库会搜索[共享 SQL 区（shared SQL area）](glossary.zh.md)，查看是否存在具有相同哈希值的已解析语句。SQL 语句的哈希值不同于以下值：

-   语句的内存地址
    
    Oracle Database 使用 SQL ID 在查找表中执行按键读取。通过这种方式，数据库可获得该语句可能的内存地址。
    
-   语句的[执行计划（execution plan）](glossary.zh.md)的哈希值
    
    一条 SQL 语句在共享池中可以有多个计划。通常，每个计划具有不同的哈希值。如果同一 SQL ID 具有多个计划哈希值，则数据库会知道该 SQL ID 存在多个计划。
    

根据提交的语句类型和哈希检查的结果，解析操作分为以下几类：

-   硬解析（hard parse）
    
    如果 Oracle Database 无法重用现有代码，则必须构建应用程序代码的新的可执行版本。此操作称为[硬解析（hard parse）](glossary.zh.md)或[库缓存未命中（library cache miss）](glossary.zh.md)。
    
    > 注意：
    > 
    > 数据库始终对 DDL 执行硬解析。
    
    在硬解析期间，数据库会多次访问库缓存（library cache）和数据字典缓存（data dictionary cache）以检查数据字典。当数据库访问这些区域时，它会对所需对象使用一种称为[闩锁（latch）](glossary.zh.md)的串行化设备，以确保它们的定义不会更改。闩锁争用会增加语句执行时间并降低并发性。
    
-   软解析（soft parse）
    
    凡不是硬解析的解析都是[软解析（soft parse）](glossary.zh.md)。如果提交的语句与共享池中可重用的 SQL 语句相同，则 Oracle Database 会重用现有代码。这种代码重用也称为[库缓存命中（library cache hit）](glossary.zh.md)。
    
    软解析所执行的工作量可能有所不同。例如，配置会话共享 SQL 区有时可以减少软解析中的闩锁使用量，使其“更软”。
    
    通常，软解析比硬解析更可取，因为数据库会跳过优化和行源生成步骤，直接进入执行。
    

下图是专用服务器（dedicated server）体系结构中 `UPDATE` 语句的共享池检查的简化表示。

图 3-2 共享池检查

![alt=图 3-2 的说明如下](../.img/tgsql_cncpt251.gif)  
[“图 3-2 共享池检查”的说明](img_text/cncpt251.zh.md)

如果检查确定共享池中存在具有相同哈希值的语句，则数据库会执行语义和环境检查，以确定这些语句是否具有相同的含义。语法完全相同是不够的。例如，假设两个不同的用户登录数据库并发出以下 SQL 语句：

```
CREATE TABLE my_table ( some_col INTEGER );
SELECT * FROM my_table;
```

这两个用户的 `SELECT` 语句在语法上完全相同，但有两个不同的模式对象都名为 `my_table`。这种语义差异意味着第二个语句无法重用第一个语句的代码。

即使两个语句在语义上完全相同，环境差异也会强制进行硬解析。在此上下文中，[优化器环境（optimizer environment）](glossary.zh.md)是指可能影响执行计划生成的会话设置的总和，例如工作区大小或优化器设置（例如优化器模式）。请考虑由单个用户执行的以下一系列 SQL 语句：

```
ALTER SESSION SET OPTIMIZER_MODE=ALL_ROWS;
ALTER SYSTEM FLUSH SHARED_POOL;               # optimizer environment 1
SELECT * FROM sh.sales;

ALTER SESSION SET OPTIMIZER_MODE=FIRST_ROWS;  # optimizer environment 2
SELECT * FROM sh.sales;

ALTER SESSION SET SQL_TRACE=true;             # optimizer environment 3
SELECT * FROM sh.sales;
```

在上面的示例中，相同的 `SELECT` 语句在三种不同的优化器环境中执行。因此，数据库为这些语句创建了三个独立的共享 SQL 区，并对每条语句强制进行硬解析。

> 另请参阅：
> 
> -   [《Oracle Database 概念》](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT007)，了解私有 SQL 区和共享 SQL 区的相关信息
>     
> -   [《Oracle Database 性能调优指南》](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TGDBA558)，了解如何配置共享池
>     
> -   [《Oracle Database 概念》](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT1358)，了解闩锁的相关信息

### SQL 优化

在优化期间，Oracle Database 必须对每条唯一的 DML 语句至少执行一次硬解析，并在该次解析期间执行优化。

数据库不优化 DDL。唯一的例外是当 DDL 包含需要优化的 DML 成分（例如子查询）时。

### SQL 行源生成

**行源生成器（row source generator）** 是一种软件，它从优化器接收最优执行计划，并生成数据库其余部分可以使用的迭代式执行计划。

该迭代计划是一种二进制程序，由 SQL 引擎执行后生成结果集。该计划采用一系列步骤组合的形式。每个步骤返回一个[行集（row set）](glossary.zh.md)。下一步骤要么使用该集合中的行，要么由最后一步将行返回给发出 SQL 语句的应用程序。

[行源（row source）](glossary.zh.md)是执行计划中某个步骤返回的行集，以及可以迭代处理这些行的控制结构。行源可以是表、视图，或者是连接或分组操作的结果。

行源生成器会生成[行源树（row source tree）](glossary.zh.md)，行源树是行源的集合。行源树显示以下信息：

-   语句所引用的表的顺序
    
-   语句中提到的每个表的访问方法
    
-   受语句中连接操作影响的表的连接方法
    
-   数据操作，例如过滤、排序或聚合
    

示例 3-1 执行计划

本示例显示了启用 `AUTOTRACE` 时 `SELECT` 语句的执行计划。该语句选择姓氏以字母 `A` 开头的所有员工的姓氏、职位和部门名称。该语句的执行计划就是行源生成器的输出。

```
SELECT e.last_name, j.job_title, d.department_name 
FROM   hr.employees e, hr.departments d, hr.jobs j
WHERE  e.department_id = d.department_id
AND    e.job_id = j.job_id
AND    e.last_name LIKE 'A%';
 
Execution Plan
----------------------------------------------------------
Plan hash value: 975837011

---------------------------------------------------------------------------
| Id| Operation                    | Name      |Rows|Bytes|Cost(%CPU)|Time|
---------------------------------------------------------------------------
| 0| SELECT STATEMENT              |             | 3 |189 |7(15)|00:00:01 |
|*1|  HASH JOIN                    |             | 3 |189 |7(15)|00:00:01 |
|*2|   HASH JOIN                   |             | 3 |141 |5(20)|00:00:01 |
| 3|    TABLE ACCESS BY INDEX ROWID| EMPLOYEES   | 3 | 60 |2 (0)|00:00:01 |
|*4|     INDEX RANGE SCAN          | EMP_NAME_IX | 3 |    |1 (0)|00:00:01 |
| 5|    TABLE ACCESS FULL          | JOBS        |19 |513 |2 (0)|00:00:01 |
| 6|   TABLE ACCESS FULL           | DEPARTMENTS |27 |432 |2 (0)|00:00:01 |
---------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------

   1 - access("E"."DEPARTMENT_ID"="D"."DEPARTMENT_ID")
   2 - access("E"."JOB_ID"="J"."JOB_ID")
   4 - access("E"."LAST_NAME" LIKE 'A%')
       filter("E"."LAST_NAME" LIKE 'A%')
```

### SQL 执行

在执行期间，SQL 引擎执行行源生成器生成的树中的每个行源。此步骤是 DML 处理中唯一必需的步骤。

[图 3-3](sql-processing.zh.md) 是一个[执行树（execution tree）](glossary.zh.md)（也称为解析树），它显示 [示例 3-1](sql-processing.zh.md) 的计划中行源从一个步骤流向另一个步骤的情况。通常，执行的步骤顺序与计划中的顺序相反，因此您应从下往上阅读计划。

执行计划中的每个步骤都有一个 ID 编号。[图 3-3](sql-processing.zh.md) 中的编号与 [示例 3-1](sql-processing.zh.md) 所示计划中的 `Id` 列相对应。计划中 `Operation` 列开头的空格表示层次关系。例如，如果某个操作的名称前面有两个空格，则该操作是前面有一个空格的操作的子操作。前面有一个空格的操作是 `SELECT` 语句本身的子操作。

图 3-3 行源树

![alt=图 3-3 的说明如下](../.img/tgsql_cncpt001.gif)  
[“图 3-3 行源树”的说明](img_text/cncpt001.zh.md)

在 [图 3-3](sql-processing.zh.md) 中，树的每个节点都充当行源，这意味着 [示例 3-1](sql-processing.zh.md) 中执行计划的每个步骤要么从数据库检索行，要么接受一个或多个行源的行作为输入。SQL 引擎按如下方式执行每个行源：

-   黑框指示的步骤从数据库中的对象物理检索数据。这些步骤就是访问路径，即从数据库检索数据的技术。
    
    -   步骤 6 使用全表扫描从 `departments` 表检索所有行。
        
    -   步骤 5 使用全表扫描从 `jobs` 表检索所有行。
        
    -   步骤 4 按顺序扫描 `emp_name_ix` 索引，查找以字母 `A` 开头的每个键，并检索相应的 rowid。例如，与 `Atkinson` 对应的 rowid 是 `AAAPzRAAFAAAABSAAe`。
        
    -   步骤 3 从 `employees` 表检索其 rowid 由步骤 4 返回的行。例如，数据库使用 rowid `AAAPzRAAFAAAABSAAe` 检索 `Atkinson` 的行。
        
-   白框指示的步骤对行源进行操作。
    
    -   步骤 2 执行[哈希连接（hash join）](glossary.zh.md)，接受来自步骤 3 和步骤 5 的行源，将步骤 5 行源中的每一行与步骤 3 中相应的行连接，并将得到的行返回给步骤 1。
        
        例如，员工 `Atkinson` 的行与职位名称 `Stock Clerk` 相关联。
        
    -   步骤 1 执行另一个哈希连接，接受来自步骤 2 和步骤 6 的行源，将步骤 6 源中的每一行与步骤 2 中相应的行连接，并将结果返回给客户端。
        
        例如，员工 `Atkinson` 的行与名为 `Shipping` 的部门相关联。
        

在某些执行计划中，步骤是迭代式的，而在其他执行计划中则是顺序式的。[示例 3-1](sql-processing.zh.md) 中所示的哈希连接是顺序式的。数据库根据连接顺序完整地执行各个步骤。数据库从对 `emp_name_ix` 的索引范围扫描开始。数据库使用从索引检索到的 rowid 读取 `employees` 表中匹配的行，然后扫描 `jobs` 表。从 `jobs` 表检索到行之后，数据库执行哈希连接。

在执行期间，如果数据不在内存中，数据库会将数据从磁盘读入内存。数据库还会取得确保数据完整性所需的任何锁和闩锁，并记录 SQL 执行期间所做的任何更改。处理 SQL 语句的最后阶段是关闭游标。

## Oracle Database 如何处理 DML

大多数 DML 语句都具有查询成分。在查询中，执行游标会将查询结果放入一个称为**结果集（result set）**的行集中。

### 行集如何被提取

结果集的行可以一次提取一行，也可以成组提取。

在提取阶段，数据库选择行，并在查询要求时对行排序。每次连续的提取都会检索结果中的下一行，直到提取完最后一行。

通常，在提取最后一行之前，数据库无法确定查询要检索的行数。Oracle Database 响应提取调用而检索数据，因此数据库读取的行越多，执行的工作就越多。对于某些查询，数据库会尽快返回第一行，而对于其他查询，数据库则会在返回第一行之前创建完整的结果集。

### 读一致性

通常，查询使用 Oracle Database 的读一致性（read consistency）机制检索数据，该机制保证查询读取的所有数据块都一致于单个时间点。

读一致性使用撤销数据（undo data）来显示数据的过去版本。例如，假设一个查询必须通过全表扫描读取 100 个数据块。当该查询处理前 10 个块时，另一个会话中的 DML 修改了块 75。当第一个会话到达块 75 时，它会意识到这一更改，并使用撤销数据检索数据的旧的、未修改的版本，在内存中构造块 75 的非当前版本。

> 另请参阅：
> 
> [《Oracle Database 概念》](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT020)，了解多版本读一致性的相关信息

### 数据更改

必须更改数据的 DML 语句使用读一致性仅检索在修改开始时与搜索条件匹配的数据。

之后，这些语句检索数据块当前状态下的内容并进行所需的修改。数据库还必须执行与数据修改相关的其他操作，例如生成重做数据（redo data）和撤销数据（undo data）。

## Oracle Database 如何处理 DDL

Oracle Database 处理 DDL 的方式与处理 DML 不同。

例如，创建表时，数据库不会优化 `CREATE TABLE` 语句。相反，Oracle Database 会解析 DDL 语句并执行该命令。

数据库处理 DDL 的方式之所以不同，是因为 DDL 是在数据字典中定义对象的一种手段。通常，Oracle Database 必须解析并执行许多[递归 SQL（recursive SQL）](glossary.zh.md)语句才能执行一条 DDL 语句。假设您按如下方式创建表：

```
CREATE TABLE mytable (mycolumn INTEGER);
```

通常，数据库会运行数十条递归语句来执行前面的语句。递归 SQL 会执行如下操作：

-   在执行 `CREATE TABLE` 语句之前发出 `COMMIT`
    
-   验证用户权限是否足以创建表
    
-   确定表应位于哪个表空间中
    
-   确保未超过表空间配额
    
-   确保模式中没有任何对象具有相同的名称
    
-   将定义表的行插入数据字典
    
-   如果 DDL 语句成功则发出 `COMMIT`，如果失败则发出 `ROLLBACK`
    

> 另请参阅：
> 
> [《Oracle Database 开发指南》](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADFNS134)，了解处理 DDL、事务控制和其他类型语句的相关信息
