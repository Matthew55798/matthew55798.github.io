## 连接类型

连接类型（join type）由连接条件的类型决定。

### 内连接

**内连接（inner join）**（有时称为简单连接）是仅返回满足连接条件的行的连接。内连接分为等值连接（equijoin）或非等值连接（nonequijoin）。

#### 等值连接

等值连接是其连接条件包含等值运算符的内连接。

以下示例是等值连接，因为其连接条件仅包含等值运算符：

```
SELECT e.employee_id, e.last_name, d.department_name
FROM   employees e, departments d
WHERE  e.department_id=d.department_id;
```

在上述查询中，连接条件为 `e.department_id=d.department_id`。如果 `employees` 表中的某行具有与 `departments` 表中某行的值相匹配的部门 ID，则数据库返回连接结果；否则，数据库不返回结果。

#### 非等值连接

非等值连接是其连接条件包含非等值运算符的内连接。

以下查询列出所有在员工 176（因其在 2007 年更换工作而记录在 `job_history` 中）在公司任职期间入职的员工：

```
SELECT e.employee_id, e.first_name, e.last_name, e.hire_date
FROM   employees e, job_history h
WHERE  h.employee_id = 176
AND    e.hire_date BETWEEN h.start_date AND h.end_date;
```

在上述示例中，连接 `employees` 和 `job_history` 的条件不包含等值运算符，因此它是非等值连接。非等值连接相对较少见。

请注意，哈希连接（hash join）至少需要一个部分等值连接。以下 SQL 脚本包含一个等值连接条件（`e1.empno = e2.empno`）和一个非等值条件：

```
SET AUTOTRACE TRACEONLY EXPLAIN
SELECT *
FROM   scott.emp e1 JOIN scott.emp e2
ON     ( e1.empno = e2.empno
AND      e1.hiredate BETWEEN e2.hiredate-1 AND e2.hiredate+1 )
```

优化器（optimizer）为上述查询选择哈希连接，如下面的计划所示：

```
Execution Plan
----------------------------------------------------------
Plan hash value: 3638257876
 
---------------------------------------------------------------------------
| Id  | Operation          | Name | Rows  | Bytes | Cost (%CPU)| Time     |
---------------------------------------------------------------------------
|   0 | SELECT STATEMENT   |      |     1 |   174 |     5  (20)| 00:00:01 |
|*  1 |  HASH JOIN         |      |     1 |   174 |     5  (20)| 00:00:01 |
|   2 |   TABLE ACCESS FULL| EMP  |    14 |  1218 |     2   (0)| 00:00:01 |
|   3 |   TABLE ACCESS FULL| EMP  |    14 |  1218 |     2   (0)| 00:00:01 |
---------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
 
   1 - access("E1"."EMPNO"="E2"."EMPNO")
       filter("E1"."HIREDATE">=INTERNAL_FUNCTION("E2"."HIREDATE")-1 AND
              "E1"."HIREDATE"<=INTERNAL_FUNCTION("E2"."HIREDATE")+1)
```

#### 带连接

**带连接（band join）**是一种特殊的非等值连接，其中一个数据集中的键值必须落在第二个数据集的指定范围（“带”）内。同一个表可以同时充当第一个和第二个数据集。

从 Oracle Database 12c 第 2 版（12.2）开始，数据库可以更高效地评估带连接。该优化避免了不必要地扫描落在所定义的带之外的行。

优化器使用成本估算来选择连接方法（哈希、嵌套循环或排序合并）以及并行数据分布方法。在大多数情况下，优化后的性能可与等值连接相媲美。

以下示例查询工资在每位员工工资基础上少 $100 至多 $100 之间的员工。因此，该带的宽度为 $200。这些示例假定允许将每位员工的工资与其自身进行比较。以下查询包含部分示例输出：

```
SELECT  e1.last_name || 
        ' has salary between 100 less and 100 more than ' || 
        e2.last_name AS "SALARY COMPARISON"
FROM    employees e1, 
        employees e2
WHERE   e1.salary 
BETWEEN e2.salary - 100 
AND     e2.salary + 100;

SALARY COMPARISON
-------------------------------------------------------------
King has salary between 100 less and 100 more than King
Kochhar has salary between 100 less and 100 more than Kochhar
Kochhar has salary between 100 less and 100 more than De Haan
De Haan has salary between 100 less and 100 more than Kochhar
De Haan has salary between 100 less and 100 more than De Haan
Russell has salary between 100 less and 100 more than Russell
Partners has salary between 100 less and 100 more than Partners
...
```

示例 9-7 未启用带连接优化的查询

未启用带连接优化时，数据库使用以下查询计划：

```
------------------------------------------
PLAN_TABLE_OUTPUT
------------------------------------------
------------------------------------------
| Id  | Operation            | Name      |
------------------------------------------
|   0 | SELECT STATEMENT     |           |
|   1 |  MERGE JOIN          |           |
|   2 |   SORT JOIN          |           |
|   3 |    TABLE ACCESS FULL | EMPLOYEES |
|*  4 |   FILTER             |           |
|*  5 |    SORT JOIN         |           |
|   6 |     TABLE ACCESS FULL| EMPLOYEES |
------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------
   4 - filter("E1"."SAL"<="E2"."SAL"+100)
   5 - access(INTERNAL_FUNCTION("E1"."SAL")>="E2"."SAL"-100)
       filter(INTERNAL_FUNCTION("E1"."SAL")>="E2"."SAL"-100)
```

在此计划中，步骤 2 对 `e1` 行源（row source）进行排序，步骤 5 对 `e2` 行源进行排序。已排序的行源如下表所示。

表 9-8 已排序的行源

| e1 已排序（计划中的步骤 2） | e2 已排序（计划中的步骤 5） |
| -------------------------- | -------------------------- |
| 24000 (King)               | 24000 (King)               |
| 17000 (Kochhar)            | 17000 (Kochhar)            |
| 17000 (De Haan)            | 17000 (De Haan)            |
| 14000 (Russell)            | 14000 (Russell)            |
| 13500 (Partners)           | 13500 (Partners)           |

连接从遍历已排序的输入（`e1`）开始，该输入是连接的左分支，对应于计划中的步骤 2。原始查询包含两个谓词（predicate）：

-   `e1.sal >= e2.sal–100`，即步骤 5 的过滤条件
    
-   `e1.sal >= e2.sal+100`，即步骤 4 的过滤条件
    

对于已排序行源 `e1` 的每次迭代，数据库都会遍历行源 `e2`，并针对步骤 5 的过滤条件 `e1.sal >= e2.sal–100` 检查每一行。如果该行通过步骤 5 的过滤条件，则数据库将其发送到步骤 4 的过滤条件，然后继续针对步骤 5 的过滤条件测试 `e2` 中的下一行。但是，如果某行未通过步骤 5 的过滤条件，则对 `e2` 的扫描将停止，数据库将继续进行 `e1` 的下一次迭代。

下表显示 `e1` 的第一次迭代，该迭代从数据集 `e1` 中的 `24000 (King)` 开始。数据库确定 `e2` 中的第一行（即 `24000 (King)`）通过步骤 5 的过滤条件。然后，数据库将该行发送到步骤 4 的过滤条件 `e1.sal <= w2.sal+100`，该条件也通过。数据库将该行发送到 `MERGE` 行源。接下来，数据库针对步骤 5 的过滤条件检查 `17000 (Kochhar)`，该行也通过。但是，该行未通过步骤 4 的过滤条件，因此被丢弃。数据库继续针对步骤 5 的过滤条件测试 `17000 (De Haan)`。

表 9-9 e1 的第一次迭代：分离的 SORT JOIN 和 FILTER

| 扫描 e2          | 步骤 5 过滤条件（e1.sal >= e2.sal–100）            | 步骤 4 过滤条件（e1.sal <= e2.sal+100）                                |
| ---------------- | --------------------------------------------------- | ---------------------------------------------------------------------- |
| 24000 (King)     | 通过，因为 24000 >= 23900。发送到步骤 4 过滤条件。 | 通过，因为 24000 <= 24100。返回行以进行合并。                           |
| 17000 (Kochhar)  | 通过，因为 24000 >= 16900。发送到步骤 4 过滤条件。 | 未通过，因为 24000 <=17100 为假。丢弃该行。扫描 e2 中的下一行。         |
| 17000 (De Haan)  | 通过，因为 24000 >= 16900。发送到步骤 4 过滤条件。 | 未通过，因为 24000 <=17100 为假。丢弃该行。扫描 e2 中的下一行。         |
| 14000 (Russell)  | 通过，因为 24000 >= 13900。发送到步骤 4 过滤条件。 | 未通过，因为 24000 <=14100 为假。丢弃该行。扫描 e2 中的下一行。         |
| 13500 (Partners) | 通过，因为 24000 >= 13400。发送到步骤 4 过滤条件。 | 未通过，因为 24000 <=13600 为假。丢弃该行。扫描 e2 中的下一行。         |

如上表所示，`e2` 中的每一行都必然通过步骤 5 的过滤条件，因为 `e2` 的工资按降序排序。因此，步骤 5 的过滤条件总是将该行发送到步骤 4 的过滤条件。由于 `e2` 的工资按降序排序，步骤 4 的过滤条件必然使从 `17000 (Kochhar)` 开始的每一行都失败。效率低下的原因在于，数据库针对步骤 5 的过滤条件（必然通过）测试 `e2` 中的每一行，然后针对步骤 4 的过滤条件（必然失败）进行测试。

示例 9-8 启用带连接优化的查询

从 Oracle Database 12c 第 2 版（12.2）开始，数据库使用以下计划来优化带连接，该计划没有单独的 `FILTER` 操作：

```
------------------------------------------
PLAN_TABLE_OUTPUT
------------------------------------------
| Id  | Operation            | Name      |
------------------------------------------
|   0 | SELECT STATEMENT     |           |
|   1 |  MERGE JOIN          |           |
|   2 |   SORT JOIN          |           |
|   3 |    TABLE ACCESS FULL | EMPLOYEES |
|*  4 |   SORT JOIN          |           |
|   5 |    TABLE ACCESS FULL | EMPLOYEES |
------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------
   4 - access(INTERNAL_FUNCTION("E1"."SALARY")>="E2"."SALARY"-100)
       filter(("E1"."SALARY"<="E2"."SALARY"+100 AND
	      INTERNAL_FUNCTION("E1"."SALARY")>="E2"."SALARY"-100))
```

不同之处在于，步骤 4 对两个谓词使用布尔 `AND` 逻辑来创建单个过滤条件。数据库不是先针对一个过滤条件检查某行，然后将其发送到另一个行源以针对第二个过滤条件进行检查，而是只针对一个过滤条件执行一次检查。如果检查失败，则处理停止。

在此示例中，查询开始 `e1` 的第一次迭代，该迭代以 `24000 (King)` 开始。下图表示该范围。`e2` 中低于 23900 和高于 24100 的值落在该范围之外。

图 9-7 带连接

![alt=图 9-7 的说明如下](.img/tgsql_tgsql_vm_097.png)  
[“图 9-7 带连接”的说明](img_text/tgsql_vm_097.zh.md)

下表显示，数据库针对步骤 4 的过滤条件测试 `e2` 的第一行（即 `24000 (King)`）。该行通过测试，因此数据库将该行发送以进行合并。`e2` 中的下一行是 `17000 (Kochhar)`。该行落在范围（带）之外，因此不满足过滤谓词，数据库在此次迭代中停止测试 `e2` 的行。数据库停止测试，是因为 `e2` 的降序排序可确保 `e2` 中所有后续行都无法通过过滤测试。因此，数据库可以继续进行 `e1` 的第二次迭代。

表 9-10 e1 的第一次迭代：单个 SORT JOIN

| 扫描 e2          | 过滤条件 4（e1.sal >= e2.sal – 100）AND（e1.sal <= e2.sal + 100）                                                             |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| 24000 (King)     | 通过测试，因为 `(24000 >= 23900) AND (24000 <= 24100)` 为真。将行发送到 `MERGE`。测试下一行。                                  |
| 17000 (Kochhar)  | 未通过测试，因为 `(24000 >= 16900) AND (24000 <= 17100)` 为假。停止扫描 `e2`。开始 `e1` 的下一次迭代。                         |
| 17000 (De Haan)  | n/a                                                                                                                            |
| 14000 (Russell)  | n/a                                                                                                                            |
| 13500 (Partners) | n/a                                                                                                                            |

这样，带连接优化就消除了不必要的处理。与未优化情况下扫描 `e2` 中的每一行不同，数据库只扫描最少的两行。

### 外连接

**外连接（outer join）**返回满足连接条件的所有行，以及来自一个表、而另一个表中没有行满足该条件的那些行。因此，外连接的结果集是内连接结果集的超集。

在 ANSI 语法中，`OUTER JOIN` 子句用于指定外连接。在 `FROM` 子句中，[左表](glossary.zh.md) 出现在 `OUTER JOIN` 关键字的左侧，[右表](glossary.zh.md) 出现在这些关键字的右侧。左表也称为外表，右表也称为内表。例如，在以下语句中，`employees` 表是左表或外表：

```
SELECT employee_id, last_name, first_name
FROM   employees LEFT OUTER JOIN departments
ON     (employees.department_id=departments.departments_id);
```

外连接要求被外连接的表作为驱动表。在上述示例中，`employees` 是驱动表，`departments` 是被驱动表。

#### 嵌套循环外连接

数据库使用此操作在两个表之间循环执行外连接。即使内（可选）表中没有对应的行，外连接也会返回外（保留）表的行。

在标准嵌套循环（nested loop）中，优化器根据成本选择表的顺序——哪个是驱动表、哪个是被驱动表。但是，在嵌套循环外连接中，连接条件决定表的顺序。数据库使用外表（保留行的表）来驱动内表。

优化器在以下情况下使用嵌套循环连接（nested loop join）来处理外连接：

-   可以从外表驱动到内表。
    
-   数据量足够低，使嵌套循环方法高效。
    

有关嵌套循环外连接的示例，您可以在[示例 9-9](joins.zh.md) 中添加 `USE_NL` 提示（hint），以指示优化器使用嵌套循环。例如：

```
SELECT /*+ USE_NL(c o) */ cust_last_name,
       SUM(NVL2(o.customer_id,0,1)) "Count"
FROM   customers c, orders o
WHERE  c.credit_limit > 1000
AND    c.customer_id = o.customer_id(+)
GROUP BY cust_last_name;
```

#### 哈希连接外连接

当数据量足够大而使哈希连接高效，或者无法从外表驱动到内表时，优化器使用哈希连接来处理外连接。

成本决定表的顺序。外表（包括保留行）可用于构建哈希表，也可用于探测哈希表。

示例 9-9 哈希连接外连接

此示例显示一个典型的哈希连接外连接查询及其执行计划（execution plan）。在此示例中，查询信用额度大于 1000 的所有客户。需要外连接，以便查询能够捕获没有订单的客户。

-   外表是 `customers`。
    
-   内表是 `orders`。
    
-   该连接保留 `customers` 的行，包括在 `orders` 中没有对应行的那些行。
    

您可以使用 `NOT EXISTS` 子查询（subquery）来返回这些行。但是，由于您要查询表中的所有行，因此哈希连接的性能更好（除非 `NOT EXISTS` 子查询不是嵌套的）。

```
SELECT cust_last_name, SUM(NVL2(o.customer_id,0,1)) "Count"
FROM   customers c, orders o
WHERE  c.credit_limit > 1000
AND    c.customer_id = o.customer_id(+)
GROUP BY cust_last_name;

---------------------------------------------------------------------------
| Id  | Operation          | Name      |Rows  |Bytes|Cost (%CPU)|Time     |
---------------------------------------------------------------------------
|  0 | SELECT STATEMENT    |           |      |       | 7 (100)|          |
|  1 |  HASH GROUP BY      |           |  168 |  3192 | 7  (29)| 00:00:01 |
|* 2 |   HASH JOIN OUTER   |           |  318 |  6042 | 6  (17)| 00:00:01 |
|* 3 |    TABLE ACCESS FULL| CUSTOMERS |  260 |  3900 | 3   (0)| 00:00:01 |
|* 4 |    TABLE ACCESS FULL| ORDERS    |  105 |   420 | 2   (0)| 00:00:01 |
---------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
 
   2 - access("C"."CUSTOMER_ID"="O"."CUSTOMER_ID")
 
PLAN_TABLE_OUTPUT
--------------------------------------------------------------------------
   3 - filter("C"."CREDIT_LIMIT">1000)
   4 - filter("O"."CUSTOMER_ID">0)
```

该查询查找满足各种条件的客户。当在内表中找不到任何对应行时，外连接会为内表列返回 `NULL`，同时返回外（保留）表的行。此操作会查找所有没有对应 `orders` 行的 `customers` 行。

在此情况下，外连接条件如下：

```
customers.customer_id = orders.customer_id(+)
```

此条件的组成部分表示以下内容：

示例 9-10 与多表视图的外连接

在此示例中，外连接是与多表视图进行的外连接。优化器无法像普通连接那样驱动进入视图或下推谓词，因此它会构建视图的整个行集。

```
SELECT c.cust_last_name, sum(revenue)
FROM   customers c, v_orders o
WHERE  c.credit_limit > 2000
AND    o.customer_id(+) = c.customer_id
GROUP BY c.cust_last_name;

---------------------------------------------------------------------------
| Id  | Operation              |  Name        | Rows | Bytes | Cost (%CPU)|
---------------------------------------------------------------------------
|   0 | SELECT STATEMENT       |              |  144 |  4608 |    16  (32)|
|   1 |  HASH GROUP BY         |              |  144 |  4608 |    16  (32)|
|*  2 |   HASH JOIN OUTER      |              |  663 | 21216 |    15  (27)|
|*  3 |    TABLE ACCESS FULL   | CUSTOMERS    |  195 |  2925 |     6  (17)|
|   4 |    VIEW                | V_ORDERS     |  665 | 11305 |            |
|   5 |     HASH GROUP BY      |              |  665 | 15960 |     9  (34)|
|*  6 |      HASH JOIN         |              |  665 | 15960 |     8  (25)|
|*  7 |       TABLE ACCESS FULL| ORDERS       |  105 |   840 |     4  (25)|
|   8 |       TABLE ACCESS FULL| ORDER_ITEMS  |  665 | 10640 |     4  (25)|
---------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------
   2 - access("O"."CUSTOMER_ID"(+)="C"."CUSTOMER_ID")
   3 - filter("C"."CREDIT_LIMIT">2000)
   6 - access("O"."ORDER_ID"="L"."ORDER_ID")
   7 - filter("O"."CUSTOMER_ID">0)
```

视图定义如下：

```
CREATE OR REPLACE view v_orders AS
SELECT l.product_id, SUM(l.quantity*unit_price) revenue, 
       o.order_id, o.customer_id
FROM   orders o, order_items l
WHERE  o.order_id = l.order_id
GROUP BY l.product_id, o.order_id, o.customer_id;
```

#### 排序合并外连接

当外连接无法从外（保留）表驱动到内（可选）表时，它无法使用哈希连接或嵌套循环连接。

在这种情况下，它使用排序合并外连接。

优化器在以下情况下对外连接使用排序合并：

-   嵌套循环连接效率低下。由于数据量的原因，嵌套循环连接可能效率低下。
    
-   由于其他操作所需的排序，优化器认为使用排序合并比使用哈希连接成本更低。
    

#### 完全外连接

**完全外连接（full outer join）**是左外连接和右外连接的组合。

除内连接之外，两个表中未在内连接结果中返回的行也会被保留，并用 null 进行扩展。换句话说，完全外连接将表连接在一起，同时显示在被连接的表中没有对应行的行。

示例 9-11 完全外连接

以下查询检索所有部门以及每个部门中的所有员工，但还包括：

-   没有部门的任何员工
    
-   没有任何员工的部门
    

```
SELECT d.department_id, e.employee_id
FROM   employees e FULL OUTER JOIN departments d
ON     e.department_id = d.department_id
ORDER BY d.department_id;
```

该语句生成以下输出：

```
DEPARTMENT_ID EMPLOYEE_ID
------------- -----------
           10         200
           20         201
           20         202
           30         114
           30         115
           30         116
...
          270
          280
                      178
                      207

125 rows selected.
```

示例 9-12 完全外连接的执行计划

从 Oracle Database 11g 开始，只要可能，Oracle Database 就会自动使用基于哈希连接的原生执行方法来执行完全外连接。当数据库使用新方法执行完全外连接时，查询的执行计划中包含 `HASH JOIN FULL OUTER`。[示例 9-11](joins.zh.md) 中的查询使用以下执行计划：

```
---------------------------------------------------------------------------
| Id| Operation               | Name       |Rows|Bytes |Cost (%CPU)|Time  |
---------------------------------------------------------------------------
| 0 | SELECT STATEMENT        |            |122 | 4758 | 6  (34)|00:0 0:01|
| 1 |  SORT ORDER BY          |            |122 | 4758 | 6  (34)|00:0 0:01|
| 2 |   VIEW                  | VW_FOJ_0   |122 | 4758 | 5  (20)|00:0 0:01|
|*3 |    HASH JOIN FULL OUTER |            |122 | 1342 | 5  (20)|00:0 0:01|
| 4 |     INDEX FAST FULL SCAN| DEPT_ID_PK | 27 |  108 | 2   (0)|00:0 0:01|
| 5 |     TABLE ACCESS FULL   | EMPLOYEES  |107 |  749 | 2   (0)|00:0 0:01|
---------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
   3 - access("E"."DEPARTMENT_ID"="D"."DEPARTMENT_ID")
```

前面的计划（步骤 3）中包含 `HASH JOIN FULL OUTER`，表明该查询使用哈希完全外连接执行方法。通常，当两个表之间的完全外连接条件为等值连接时，可以使用哈希完全外连接执行方法，Oracle Database 会自动使用该方法。

要指示优化器考虑使用哈希完全外连接执行方法，请应用 `NATIVE_FULL_OUTER_JOIN` 提示。要指示优化器不考虑使用哈希完全外连接执行方法，请应用 `NO_NATIVE_FULL_OUTER_JOIN` 提示。`NO_NATIVE_FULL_OUTER_JOIN` 提示指示优化器在连接每个指定表时排除原生执行方法。相反，完全外连接将作为左外连接和反连接（antijoin）的并集来执行。

#### 外连接左侧的多个表

在 Oracle Database 12c 中，被外连接表的左侧可以存在多个表。

此增强功能使 Oracle Database 能够合并包含多个表并出现在外连接左侧的视图。在 Oracle Database 12c 之前的版本中，如下所示的查询是无效的，并且会触发 `ORA-01417` 错误消息：

```
SELECT t1.d, t3.c
FROM   t1, t2, t3
WHERE  t1.z = t2.z 
AND    t1.x = t3.x (+) 
AND    t2.y = t3.y (+);
```

从 Oracle Database 12c 开始，上述查询是有效的。
