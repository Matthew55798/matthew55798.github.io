## 使用提示（Hints）影响优化器

优化器提示（optimizer hints）是 SQL 语句中的特殊注释，用于向优化器传递指令。

除非受某种条件限制，否则优化器会使用提示为该语句选择执行计划（execution plan）。

> 注意：
> 
> [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF00219) 包含所有 SQL 提示的完整参考。

### 关于优化器提示

提示（hint）嵌入在 SQL 注释中。

提示注释必须紧跟在 SQL 语句块的第一个关键字之后。可以使用两种注释样式之一：斜杠星号（`/*`）或双破折号（`--`）。加号（`+`）提示分隔符必须紧跟在注释分隔符之后，加号前不允许有空格，如下面的片段所示：

```
SELECT /*+ hint_text */ ...
```

加号后面的空格是可选的。一个语句块只能有一个包含提示的注释，但该注释可以包含许多以空格分隔的提示。多个提示之间至少用一个空格分隔，如下面的语句所示：

```
SELECT /*+ FULL (hr_emp) CACHE(hr_emp) */ last_name FROM employees hr_emp;
```

#### 提示的用途

提示使您能够做出通常由优化器做出的决策。

您可以使用提示来影响优化器模式（optimizer mode）、查询转换（query transformation）、访问路径（access path）、连接顺序（join order）和连接方法（join method）。在测试环境中，提示对于测试特定访问路径的性能非常有用。例如，您可能知道某个索引对于某些查询更具选择性（selectivity），从而产生更好的计划。下图说明了如何使用提示告诉优化器为特定语句使用特定索引。

图 19-2 优化器提示

![alt=图 19-2 的说明如下](.img/tgsql_tgsql_vm_013.png)  
[“图 19-2 优化器提示”的说明](img_text/tgsql_vm_013.zh.md)

提示的缺点是需要额外的代码来管理、检查和维护。提示是在 Oracle7 中引入的，当时如果优化器生成了次优的计划，用户几乎没有其他办法。由于数据库和主机环境的变化可能使提示过时或产生负面后果，良好的做法是使用提示进行测试，但使用其他技术来管理执行计划。

Oracle 提供了多种工具（包括 SQL 调优顾问（SQL Tuning Advisor）、SQL 计划管理（SPM）和 SQL 性能分析器（SQL Performance Analyzer））来解决优化器无法解决的性能问题。Oracle 强烈建议您使用这些工具而不是提示，因为随着数据和数据库环境的变化，这些工具能够提供新的解决方案。

#### 提示的类型

您可以对表、查询块（query block）和语句使用提示。

提示分为以下类型：

-   单表（single-table）
    
    单表提示（single-table hints）指定在一张表或视图上。[`INDEX`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF50405) 和 [`USE_NL`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF50701) 是单表提示的示例。下面的语句使用了一个单表提示：
    
    ```
    SELECT /*+ INDEX (employees emp_department_ix)*/ employee_id, department_id
    FROM   employees 
    WHERE  department_id > 50;
    ```
    
-   多表（multitable）
    
    多表提示（multitable hints）与单表提示类似，区别在于该提示可以指定多张表或多个视图。[`LEADING`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF50705) 是多表提示的一个示例。下面的语句使用了一个多表提示：
    
    ```
    SELECT /*+ LEADING(e j) */ *
    FROM   employees e, departments d, job_history j
    WHERE  e.department_id = d.department_id
    AND    e.hire_date = j.start_date;
    ```
    
    > 注意：
    > 
    > [`USE_NL(table1 table2)`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF50701) 不被视为多表提示，因为它是 `USE_NL(table1)` 和 `USE_NL(table2)` 的简写形式。
    
-   查询块（query block）
    
    查询块提示（query block hints）作用于单个查询块。[`STAR_TRANSFORMATION`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF50508) 和 [`UNNEST`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF50905) 是查询块提示的示例。下面的语句使用查询块提示指定 `FULL` 提示仅应用于引用 `employees` 的查询块：
    
    ```
    SELECT /*+ INDEX(t1) FULL(@sel$2 t1) */ COUNT(*)
    FROM   jobs t1
    WHERE t1.job_id IN (SELECT job_id FROM employees t1);
    ```
    
-   语句（statement）
    
    语句提示（statement hints）应用于整个 SQL 语句。[`ALL_ROWS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF50301) 是语句提示的一个示例。下面的语句使用了一个语句提示：
    
    ```
    SELECT /*+ ALL_ROWS */ * FROM sales;
    ```
    

> 另请参阅：
> 
> 有关按功能类别划分的最常用提示，请参阅 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF51107)。

#### 提示的作用范围

当您在语句块中指定提示时，该提示将应用于语句块中相应的查询块、表或整个语句。提示会覆盖任何实例级或会话级参数。

**语句块（statement block）** 是以下内容之一：

-   简单的 `MERGE`、`SELECT`、`INSERT`、`UPDATE` 或 `DELETE` 语句
    
-   复杂语句的父语句或子查询
    
-   使用集合运算符（`UNION`、`MINUS`、`INTERSECT`）的查询的一部分
    

示例 19-1 使用集合运算符的查询

下面的查询由两个组件查询和 `UNION` 运算符组成：

```
SELECT /*+ FIRST_ROWS(10) */ prod_id, time_id FROM 2010_sales
UNION ALL
SELECT /*+ ALL_ROWS */ prod_id, time_id FROM current_year_sales;
```

上述语句有两个块，每个组件查询对应一个块。第一个组件查询中的提示仅应用于其自身的优化，而不应用于第二个组件查询的优化。例如，在 2015 年的第一周，您查询当年和去年的销售额。您对去年（2014 年）销售额的查询应用 `FIRST_ROWS(10)`，对今年（2015 年）销售额的查询应用 `ALL_ROWS` 提示。

> 另请参阅：
> 
> 有关提示的概述，请参阅 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF00219)。

### 连接顺序提示的使用准则

在某些情况下，您可以在 SQL 语句中指定连接顺序提示（join order hints），以便不访问对结果没有影响的行。

连接中的[驱动表（driving table）](glossary.zh.md)是其他表所连接的表。通常，驱动表包含可消除表中最高百分比行的[过滤条件（filter condition）](glossary.zh.md)。**连接顺序（join order）** 对 SQL 语句的性能有很大影响。

请考虑以下准则：

-   当索引能够更高效地检索所需行时，避免全表扫描（full table scan）。
    
-   当可以使用获取少量行的其他索引时，避免使用从驱动表获取大量行的索引。
    
-   选择连接顺序，使您在连接顺序中较靠后的表上连接较少的行。
    

下面的示例说明了如何有效地调整连接顺序：

```
SELECT *
FROM   taba a, 
       tabb b, 
       tabc c
WHERE  a.acol BETWEEN   100 AND   200
AND    b.bcol BETWEEN 10000 AND 20000
AND    c.ccol BETWEEN 10000 AND 20000
AND    a.key1 = b.key1
AND    a.key2 = c.key2;
```

1.  选择驱动表和驱动索引（如果有）。
    
    上一个示例中前三个条件中的每一个都是应用于单张表的过滤条件。最后两个条件是连接条件（join conditions）。
    
    过滤条件主导着驱动表和索引的选择。通常，驱动表包含可消除最高百分比行的过滤条件。由于 100 到 200 的范围与 `acol` 的范围相比很窄，而 10000 和 20000 的范围相对较大，因此在其他条件相同的情况下，`taba` 是驱动表。
    
    对于嵌套循环连接（nested loops join），连接通过连接索引（join indexes）进行，连接索引是用于将该表连接到连接树（join tree）中更早表的、基于主键或外键的索引。除驱动表外，您很少使用非连接条件上的索引。因此，在 `taba` 被选为驱动表之后，使用 `b.key1` 和 `c.key2` 上的索引分别驱动进入 `tabb` 和 `tabc`。
    
2.  选择最佳的连接顺序，尽早驱动到最佳的未使用过滤条件。
    
    您可以通过首先连接到具有最佳尚未使用过滤条件的表来减少后续连接的工作量。因此，如果 `bcol BETWEEN` 比 `ccol BETWEEN` 更具限制性（拒绝更高百分比的行），那么如果在 `tabc` 之前连接 `tabb`，最后的连接会更容易（行数更少）。
    
3.  您可以使用 `ORDERED` 或 `STAR` 提示强制连接顺序。
    

> 另请参阅：
> 
> 要了解 `OPTIMIZER_MODE`，请参阅 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10141)。

### 提示报告

已解释的计划（explained plan）包含一份报告，显示计划生成期间使用了哪些提示。

#### 提示使用情况报告的用途

在 Oracle Database 19c 之前的版本中，可能很难确定优化器为何未使用提示。提示使用情况报告（hint usage report）解决了这一问题。

除非有某种条件阻止优化器使用提示，否则优化器会使用提示中编码的指令为语句选择执行计划。对于被忽略的提示，数据库不会发出错误消息。提示报告显示哪些提示被使用、哪些被忽略，并通常会解释提示被忽略的原因。忽略提示的最常见原因如下：

-   语法错误（syntax errors）
    
    提示可能包含拼写错误或无效参数。如果同一提示块中出现多个提示，并且其中一个提示存在语法错误，那么优化器会遵循出错提示之前的所有提示，并忽略其后出现的提示。例如，在提示规范 `/*+ INDEX(t1) FULL(t2) MERG(v) USE_NL(t2) */` 中，`MERG(v)` 存在语法错误。优化器遵循 `INDEX(t1)` 和 `FULL(t2)`，但忽略 `MERG(v)` 和 `USE_NL(t2)`。提示使用情况报告将 `MERG(v)` 列为有错误，但未列出 `USE_NL(t2)`，因为它未被解析。
    
-   未解析的提示（unresolved hints）
    
    未解析的提示因语法错误以外的原因而无效。例如，语句指定了 `INDEX(employees emp_idx)`，其中 `emp_idx` 不是表 `employees` 的有效索引名。
    
-   相互冲突的提示（conflicting hints）
    
    数据库会忽略相互冲突的提示组合，即使这些提示指定正确。例如，语句指定了 `FULL(employees) INDEX(employees)`，但索引扫描和全表扫描是互斥的。在大多数情况下，优化器会忽略这两个相互冲突的提示。
    
-   受转换影响的提示
    
    转换（transformation）可能使某些提示无效。例如，语句指定了 `PUSH_PRED(some_view) MERGE(some_view)`。当 `some_view` 合并到其包含的查询块中时，优化器无法应用 `PUSH_PRED` 提示，因为 `some_view` 不可用。
    

> 另请参阅：
> 
> 要了解注释和提示的语法规则，请参阅 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF51098)。

#### 提示使用情况报告的用户界面

报告包含所有优化器提示的状态。其他提示中的一部分（包括 `PARALLEL` 和 `INMEMORY`）也会包含在内。

报告访问

提示跟踪（hint tracking）默认启用。您可以使用以下 `DBMS_XPLAN` 函数访问提示使用情况报告：

-   `DISPLAY`
    
-   `DISPLAY_CURSOR`
    
-   `DISPLAY_WORKLOAD_REPOSITORY`
    
-   `DISPLAY_SQL_PLAN_BASELINE`
    
-   `DISPLAY_SQLSET`
    

当您在 `format` 参数中指定值 `HINT_REPORT` 时，上述函数会生成报告。值 `TYPICAL` 仅显示最终计划中未使用的提示，而值 `ALL` 则同时显示已使用和未使用的提示。

报告格式

假设您解释以下带提示的查询：

```
SELECT /*+ INDEX(t1) FULL(@sel$2 t1) */ COUNT(*)
FROM   jobs t1
WHERE t1.job_id IN (SELECT /*+ FULL(t1) */ job_id FROM employees t1);
```

下面的 `DBMS_XPLAN.DISPLAY` 输出显示计划，包括提示报告：

```
---------------------------------------------------------------------------
| Id| Operation            | Name      | Rows  | Bytes | Cost (%CPU)| Time|
---------------------------------------------------------------------------
| 0 | SELECT STATEMENT     |           |   1 |    17 |  3  (34)| 00:00:01 |
| 1 |  SORT AGGREGATE      |           |   1 |    17 |         |          |
| 2 |   NESTED LOOPS       |           |  19 |   323 |  3  (34)| 00:00:01 |
| 3 |    SORT UNIQUE       |           | 107 |   963 |  2   (0)| 00:00:01 |
| 4 |     TABLE ACCESS FULL| EMPLOYEES | 107 |   963 |  2   (0)| 00:00:01 |
|*5 |    INDEX UNIQUE SCAN | JOB_ID_PK |   1 |     8 |  0   (0)| 00:00:01 |
---------------------------------------------------------------------------

Query Block Name / Object Alias (identified by operation id):
-------------------------------------------------------------

   1 - SEL$5DA710D3
   4 - SEL$5DA710D3 / "T1"@"SEL$2"
   5 - SEL$5DA710D3 / "T1"@"SEL$1"

Predicate Information (identified by operation id):
---------------------------------------------------

   5 - access("T1"."JOB_ID"="JOB_ID")

Column Projection Information (identified by operation id):
-----------------------------------------------------------

   1 - (#keys=0) COUNT(*)[22]
   2 - (#keys=0)
   3 - (#keys=1) "JOB_ID"[VARCHAR2,10]
   4 - (rowset=256) "JOB_ID"[VARCHAR2,10]

Hint Report (identified by operation id / Query Block Name / Object Alias):
Total hints for statement: 3 (U - Unused (1))
---------------------------------------------------------------------------

   4 -  SEL$5DA710D3 / "T1"@"SEL$2"
         U -  FULL(t1) / hint overridden by another in parent query block
           -  FULL(@sel$2 t1)

   5 -  SEL$5DA710D3 / "T1"@"SEL$1"
           -  INDEX(t1)
```

报告头显示报告中提示的总数。在本例中，语句总共包含 3 个提示。如果提示未使用、未解析或存在语法错误，则报告头会指定其数量。在本例中，只有 1 个提示未使用。

报告在计划中出现的对象（例如查询块和表）下方显示提示。每个对象前面都有一个数字，用于标识该对象在计划中首次出现的行。例如，上面的报告显示了应用于以下不同对象的提示：`T1@SEL$2` 和 `T1@SEL$1`。表 `T1@SEL$2` 出现在计划第 4 行的查询块 `SEL$5DA710D3` 中。表 `T1@SEL$1` 出现在同一查询块的第 5 行。

提示可能指定错误，或与最终计划中不存在的对象相关联。如果某个查询块未出现在最终计划中，则报告会为其分配行号 `0`。在上面的示例中，没有提示具有行号 0，因此所有查询块都出现在最终计划中。

报告显示提示的文本。提示还可能带有以下注释之一：

-   `E` 表示语法错误。
    
-   `N` 表示未解析的提示。
    
-   `U` 表示相应的提示未在最终计划中使用。
    

在上面的示例中，`U - FULL(t1)` 表示查询块 `SEL$5DA710D3` 出现在最终计划中，但未应用 `FULL(t1)` 提示。

在每个对象内，未使用的提示出现在开头，随后是已使用的提示。例如，报告首先显示未使用的 `FULL(t1)` 提示，然后显示已使用的 `FULL(@sel$2 t1)`。对于许多未使用的提示，报告会解释优化器为何未应用这些提示。在上面的示例中，报告指出 `FULL(t1)` 未使用的原因如下：`hint overridden by another in parent query block`（提示被父查询块中的另一个提示覆盖）。

> 另请参阅：
> 
> 要详细了解 `DBMS_XPLAN` 包，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-BAD480AA-351A-48FE-A8E7-F0D8EF643EBF)。

#### 提示使用情况报告：教程

您可以使用 `DBMS_XPLAN` 显示函数报告提示使用情况。

提示使用情况报告默认启用。显示带提示信息的计划的步骤与正常显示计划的步骤相同。

假设

本教程假定以下条件：

-   在 `employees.employee_id` 列上存在名为 `emp_emp_id_pk` 的索引。
    
-   您想要查询特定员工。
    
-   您想要使用 `INDEX` 提示强制优化器使用 `emp_emp_id_pk`。
    

要报告提示使用情况：

1.  启动 SQL\*Plus 或 SQL Developer，并以用户 `hr` 身份登录数据库。
    
2.  解释 `employees` 查询的计划。
    
    例如，输入以下语句：
    
    ```
    EXPLAIN PLAN FOR
      SELECT /*+ INDEX(e emp_emp_id_pk) */ COUNT(*) 
      FROM   employees e 
      WHERE  e.employee_id = 5;
    ```
    
3.  使用显示函数查询计划表。
    
    您可以在 `format` 参数中指定以下任一值：
    
    -   `ALL`
        
    -   `TYPICAL`
        
    
    下面的查询显示计划的所有部分，包括提示使用情况信息（包含示例输出）：
    
    ```
    SQL> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(format => 'ALL'));
    
    PLAN_TABLE_OUTPUT
    ----------------------------------------------------------------------
    
    Plan hash value: 2637910222
    ----------------------------------------------------------------------
    |Id | Operation          | Name       |Rows|Bytes | Cost (%CPU)| Time|
    ----------------------------------------------------------------------
    | 0 | SELECT STATEMENT   |               | 1 | 4 | 0   (0)| 00:00:01 |
    | 1 |  SORT AGGREGATE    |               | 1 | 4 |        |          |
    |*2 |   INDEX UNIQUE SCAN| EMP_EMP_ID_PK | 1 | 4 | 0   (0)| 00:00:01 |
    ----------------------------------------------------------------------
    
    Query Block Name / Object Alias (identified by operation id):
    ----------------------------------------------------------------------
    
       1 - SEL$1
       2 - SEL$1 / E@SEL$1
    
    Predicate Information (identified by operation id):
    ---------------------------------------------------
    
       2 - access("E"."EMPLOYEE_ID"=5)
    
    Column Projection Information (identified by operation id):
    ----------------------------------------------------------------------
    
       1 - (#keys=0) COUNT(*)[22]
    
    Hint Report (identified by operation id/Query Block Name/Object Alias)
    Total hints for statement: 1
    ----------------------------------------------------------------------
    
       2 -  SEL$1 / E@SEL$1
               -  INDEX(e emp_emp_id_pk)
    ```
    
    提示报告部分显示 `INDEX(e emp_emp_id_pk)` 提示的查询块是 `SEL$1`。表标识符是 `E@SEL$1`。计划行的行号为 `2`，对应于表 `E@SEL$1` 在计划表中首次出现的行。
    

> 另请参阅：
> 
> 要详细了解 `EXPLAIN PLAN`，请参阅 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-FD540872-4ED3-4936-96A2-362539931BA0)。

#### 提示使用情况报告：示例

这些示例展示了各种类型的提示使用情况报告。

以下示例均展示了 `hr` 模式中表的查询。

示例 19-2 语句级未使用的提示

下面的示例为 `emp_manager_ix` 索引指定了索引范围提示：

```
EXPLAIN PLAN FOR
  SELECT /*+ INDEX_RS(e emp_manager_ix) */ COUNT(*)
  FROM   employees e
  WHERE  e.job_id < 5;
```

下面的计划表查询指定 `format` 值为 `TYPICAL`，该值仅显示未使用的提示：

```
SQL> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(format => 'TYPICAL'));

PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------
Plan hash value: 2731009358

---------------------------------------------------------------------------
| Id  | Operation        | Name       | Rows  | Bytes| Cost (%CPU)| Time  |
---------------------------------------------------------------------------
|   0 | SELECT STATEMENT |            |    1 |   9  |   1   (0)| 00:00:01 |
|   1 |  SORT AGGREGATE  |            |    1 |    9 |          |          |
|*  2 |   INDEX FULL SCAN| EMP_JOB_IX |    5 |   45 |   1   (0)| 00:00:01 |
---------------------------------------------------------------------------

Predicate Information (identified by operation id):

PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------

   2 - filter(TO_NUMBER("E"."JOB_ID")<5)

Hint Report (identified by operation id / Query Block Name / Object Alias):
Total hints for statement: 1 (U - Unused (1))
---------------------------------------------------------------------------

   2 -  SEL$1 / E@SEL$1
         U -  INDEX_RS(e emp_manager_ix)
```

上面的提示使用情况报告中的 `U` 表示未使用 `INDEX_RS` 提示。报告显示未使用提示的总数：`U – Unused (1)`。

示例 19-3 相互冲突的提示

下面的示例指定了两个提示，一个用于跳跃扫描（skip scan），一个用于快速全扫描（fast full scan）：

```
EXPLAIN PLAN FOR
  SELECT /*+ INDEX_SS(e emp_manager_ix) INDEX_FFS(e) */ COUNT(*)
  FROM   employees e
  WHERE  e.manager_id < 5;
```

下面的计划表查询指定 `format` 值为 `TYPICAL`，该值仅显示未使用的提示：

```
SQL> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(format => 'TYPICAL'));

PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------
Plan hash value: 2262146496

---------------------------------------------------------------------------
| Id| Operation         | Name           |Rows  |Bytes |Cost (%CPU)|Time  |
---------------------------------------------------------------------------
| 0 | SELECT STATEMENT  |                | 1 |   4 |    1   (0)| 00:00:01 |
| 1 |  SORT AGGREGATE   |                | 1 |   4 |           |          |
|*2 |   INDEX RANGE SCAN| EMP_MANAGER_IX | 1 |   4 |    1   (0)| 00:00:01 |
---------------------------------------------------------------------------

Predicate Information (identified by operation id):

PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------

   2 - access("E"."MANAGER_ID"<5)

Hint Report (identified by operation id / Query Block Name / Object Alias):
Total hints for statement: 2 (U - Unused (2))
---------------------------------------------------------------------------

   2 -  SEL$1 / E@SEL$1
    U -  INDEX_FFS(e) / hint conflicts with another in sibling query block
    U -  INDEX_SS(e emp_manager_ix) / hint conflicts with another in 
         sibling query block
```

上面的报告显示 `INDEX_FFS(e)` 和 `INDEX_SS(e emp_manager_ix)` 提示相互冲突。索引跳跃扫描和索引快速全扫描是互斥的。如文本 `U — Unused (2)` 所示，优化器忽略了这两个提示。尽管优化器忽略了指定 `emp_manager_ix` 索引的提示，但优化器仍基于其基于成本的（cost-based）分析使用了该索引。

示例 19-4 多表提示

下面的示例指定了四个提示，其中一个提示指定了两张表：

```
EXPLAIN PLAN FOR
  SELECT /*+ ORDERED USE_NL(t1, t2) INDEX(t2) NLJ_PREFETCH(t2) */ COUNT(*)
  FROM   jobs t1, employees t2
  WHERE  t1.job_id = t2.employee_id;
```

下面的计划表查询指定 `format` 值为 `ALL`：

```
SQL> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(format => 'ALL'));

PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------
Plan hash value: 2668549896

---------------------------------------------------------------------------
| Id  | Operation           | Name          |Rows |Bytes |Cost (%CPU)|Time|
---------------------------------------------------------------------------
|   0 | SELECT STATEMENT    |               |  1 |  12 | 1  (0)| 00:00:01 |
|   1 |  SORT AGGREGATE     |               |  1 |  12 |       |          |
|   2 |   NESTED LOOPS      |               | 19 | 228 | 1  (0)| 00:00:01 |
|   3 |    INDEX FULL SCAN  | JOB_ID_PK     | 19 | 152 | 1  (0)| 00:00:01 |
|*  4 |    INDEX UNIQUE SCAN| EMP_EMP_ID_PK |  1 |   4 | 0  (0)| 00:00:01 |
---------------------------------------------------------------------------

PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------

Query Block Name / Object Alias (identified by operation id):
-------------------------------------------------------------

   1 - SEL$1
   3 - SEL$1 / T1@SEL$1
   4 - SEL$1 / T2@SEL$1

Predicate Information (identified by operation id):
---------------------------------------------------

   4 - access("T2"."EMPLOYEE_ID"=TO_NUMBER("T1"."JOB_ID"))

Column Projection Information (identified by operation id):
-----------------------------------------------------------

   1 - (#keys=0) COUNT(*)[22]
   2 - (#keys=0)
   3 - "T1"."JOB_ID"[VARCHAR2,10]

Hint Report (identified by operation id / Query Block Name / Object Alias):
Total hints for statement: 5 (U - Unused (2))
---------------------------------------------------------------------------

   1 -  SEL$1
           -  ORDERED

   3 -  SEL$1 / T1@SEL$1
         U -  USE_NL(t1, t2)

   4 -  SEL$1 / T2@SEL$1
         U -  NLJ_PREFETCH(t2)
           -  INDEX(t2)
           -  USE_NL(t1, t2)
```

上面的报告显示有两个提示未使用：`USE_NL(t1, t2)` 和 `NLJ_PREFETCH(t2)`。计划的步骤 3 是对 `jobs` 表的索引全扫描，该表使用别名 `t1`。报告显示优化器未对 `jobs` 的访问应用 `USE_NL(t1, t2)` 提示。步骤 4 是对 `employees` 表的索引唯一扫描，该表使用别名 `t2`。`USE_NL(t1, t2)` 没有 `U` 前缀，这意味着优化器确实对 `employees` 使用了该提示。

示例 19-5 用于未使用的查询块的提示

下面的示例在子查询上指定了两个提示 `UNNEST` 和 `SEMIJOIN`：

```
EXPLAIN PLAN FOR
  SELECT COUNT(*), manager_id
  FROM   departments
  WHERE  manager_id IN (SELECT /*+ UNNEST SEMIJOIN */ manager_id FROM employees)
  AND    ROWNUM <= 2
GROUP BY manager_id;
```

下面的计划表查询指定 `format` 值为 `ALL`：

```
SQL> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(format => 'ALL'));

PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------
Plan hash value: 173733304
---------------------------------------------------------------------------
| Id  |Operation           | Name          |Rows  |Bytes |Cost (%CPU)|Time|
---------------------------------------------------------------------------
| 0 | SELECT STATEMENT     |                |  2 | 14 | 3  (34)| 00:00:01 |
| 1 |  HASH GROUP BY       |                |  2 | 14 | 3  (34)| 00:00:01 |
|*2 |   COUNT STOPKEY      |                |    |    |        |          |
| 3 |    NESTED LOOPS SEMI |                |  2 | 14 | 2   (0)| 00:00:01 |
|*4 |     TABLE ACCESS FULL| DEPARTMENTS    |  2 |  6 | 2   (0)| 00:00:01 |
|*5 |     INDEX RANGE SCAN | EMP_MANAGER_IX | 107|428 | 0   (0)| 00:00:01 |
---------------------------------------------------------------------------

PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------

Query Block Name / Object Alias (identified by operation id):
-------------------------------------------------------------

   1 - SEL$5DA710D3
   4 - SEL$5DA710D3 / DEPARTMENTS@SEL$1
   5 - SEL$5DA710D3 / EMPLOYEES@SEL$2

Predicate Information (identified by operation id):
---------------------------------------------------

   2 - filter(ROWNUM<=2)
   4 - filter("MANAGER_ID" IS NOT NULL)
   5 - access("MANAGER_ID"="MANAGER_ID")

Column Projection Information (identified by operation id):
-----------------------------------------------------------

   1 - (#keys=1) "MANAGER_ID"[NUMBER,22], COUNT(*)[22]
   2 - "MANAGER_ID"[NUMBER,22]
   3 - (#keys=0) "MANAGER_ID"[NUMBER,22]
   4 - "MANAGER_ID"[NUMBER,22]

Hint Report (identified by operation id / Query Block Name / Object Alias):
Total hints for statement: 2
---------------------------------------------------------------------------

   0 -  SEL$2
           -  SEMIJOIN
           -  UNNEST
```

在此示例中，提示在查询块 `SEL$2` 中指定，但 `SEL$2` 未出现在最终计划中。报告在 `SEL$2` 下显示这些提示，并关联行号 `0`。

示例 19-6 被覆盖的提示

下面的示例在同一查询块中的同一张表上指定了两个 `FULL` 提示：

```
EXPLAIN PLAN FOR
  SELECT /*+ INDEX(t1) FULL(@sel$2 t1) */ COUNT(*)
  FROM   jobs t1
  WHERE t1.job_id IN (SELECT /*+ FULL(t1) NO_MERGE */ job_id FROM employees t1);
```

下面的计划表查询指定 `format` 值为 `ALL`：

```
SQL> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(format => 'ALL'));

PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------
Plan hash value: 3101158531

---------------------------------------------------------------------------
| Id  | Operation            | Name      |Rows  |Bytes |Cost (%CPU)|Time  |
---------------------------------------------------------------------------
|   0 | SELECT STATEMENT     |           |  1 |  17 |   3  (34)| 00:00:01 |
|   1 |  SORT AGGREGATE      |           |  1 |  17 |          |          |
|   2 |   NESTED LOOPS       |           | 19 | 323 |   3  (34)| 00:00:01 |
|   3 |    SORT UNIQUE       |           |107 | 963 |   2   (0)| 00:00:01 |
|   4 |     TABLE ACCESS FULL| EMPLOYEES |107 | 963 |   2   (0)| 00:00:01 |
|*  5 |    INDEX UNIQUE SCAN | JOB_ID_PK |  1 |   8 |   0   (0)| 00:00:01 |
---------------------------------------------------------------------------

Query Block Name / Object Alias (identified by operation id):
-------------------------------------------------------------

   1 - SEL$5DA710D3
   4 - SEL$5DA710D3 / T1@SEL$2
   5 - SEL$5DA710D3 / T1@SEL$1
