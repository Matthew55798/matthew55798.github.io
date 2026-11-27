### 半连接（semijoin）

**半连接（semijoin）** 是两个数据集之间的连接，当子查询数据集中存在匹配行时，返回第一个数据集中的一行。

数据库在首次匹配时即停止处理第二个数据集。因此，当第二个数据集中的多行满足子查询条件时，优化不会重复返回第一个数据集中的行。

> 注：
> 
> 尽管导致半连接和反连接的 SQL 结构是子查询，但它们仍被视为连接类型。它们是优化器（optimizer）用来展平子查询结构的内部算法，以便能够以类似连接的方式解析这些结构。

#### 优化器何时考虑半连接

当查询只需要确定是否存在匹配时，半连接可以避免返回大量行。

对于大型数据集，与必须针对外层查询中的每一行循环遍历内层查询返回的每条记录的嵌套循环连接相比，此优化可以节省大量时间。优化器可以将半连接优化应用于嵌套循环连接、哈希连接和排序合并连接。

优化器可能在以下情况下选择半连接：

-   语句使用 `IN` 或 `EXISTS` 子句。
    
-   语句在 `IN` 或 `EXISTS` 子句中包含子查询。
    
-   `IN` 或 `EXISTS` 子句不包含在 `OR` 分支内。
    

#### 半连接的工作原理

半连接优化的实现方式取决于所使用的连接类型。

以下伪代码显示了嵌套循环连接的半连接：

```
FOR ds1_row IN ds1 LOOP
  match := false;
  FOR ds2_row IN ds2_subquery LOOP
    IF (ds1_row matches ds2_row) THEN
      match := true;
      EXIT -- stop processing second data set when a match is found
    END IF
  END LOOP
  IF (match = true) THEN 
    RETURN ds1_row
  END IF
END LOOP
```

在上述伪代码中，`ds1` 是第一个数据集，`ds2_subquery` 是子查询数据集。代码从第一个数据集中获取第一行，然后循环遍历子查询数据集以查找匹配。代码一旦找到匹配就退出内层循环，然后开始处理第一个数据集中的下一行。

示例 9-13 使用 WHERE EXISTS 的半连接

以下查询使用 `WHERE EXISTS` 子句仅列出包含员工的部门：

```
SELECT department_id, department_name 
FROM   departments
WHERE EXISTS (SELECT 1
              FROM   employees 
              WHERE  employees.department_id = departments.department_id)
```

执行计划（execution plan）显示第 1 步中存在 `NESTED LOOPS SEMI` 操作：

```
---------------------------------------------------------------------------
| Id| Operation          | Name              |Rows|Bytes|Cost (%CPU)|Time |
---------------------------------------------------------------------------
| 0 | SELECT STATEMENT   |                   |   |     | 2 (100)|         |
| 1 |  NESTED LOOPS SEMI |                   |11 | 209 | 2   (0)|00:00:01 |
| 2 |   TABLE ACCESS FULL| DEPARTMENTS       |27 | 432 | 2   (0)|00:00:01 |
|*3 |   INDEX RANGE SCAN | EMP_DEPARTMENT_IX |44 | 132 | 0   (0)|         |
---------------------------------------------------------------------------
```

对于构成外层循环的 `departments` 中的每一行，数据库获取部门 ID，然后探测 `employees.department_id` 索引以查找匹配条目。从概念上讲，该索引如下所示：

```
10,rowid
10,rowid
10,rowid
10,rowid
30,rowid
30,rowid
30,rowid
...
```

如果 `departments` 表中的第一个条目是部门 `30`，则数据库对索引执行范围扫描，直到找到第一个 `30` 条目，此时停止读取索引并从 `departments` 返回匹配行。如果外层循环中的下一行是部门 `20`，则数据库扫描索引以查找 `20` 条目，若未找到任何匹配，则执行外层循环的下一次迭代。数据库以这种方式继续，直到返回所有匹配行。

示例 9-14 使用 IN 的半连接

以下查询使用 `IN` 子句仅列出包含员工的部门：

```
SELECT department_id, department_name
FROM   departments
WHERE  department_id IN 
       (SELECT department_id 
        FROM   employees);
```

执行计划显示第 1 步中存在 `NESTED LOOPS SEMI` 操作：

```
---------------------------------------------------------------------------
| Id| Operation          | Name              |Rows|Bytes|Cost (%CPU)|Time |
---------------------------------------------------------------------------
| 0 | SELECT STATEMENT   |                   |   |     | 2 (100)|         |
| 1 |  NESTED LOOPS SEMI |                   |11 | 209 | 2   (0)|00:00:01 |
| 2 |   TABLE ACCESS FULL| DEPARTMENTS       |27 | 432 | 2   (0)|00:00:01 |
|*3 |   INDEX RANGE SCAN | EMP_DEPARTMENT_IX |44 | 132 | 0   (0)|         |
---------------------------------------------------------------------------
```

该计划与[示例 9-13](joins.zh.md)中的计划完全相同。

### 反连接（antijoin）

**反连接（antijoin）** 是两个数据集之间的连接，当子查询数据集中不存在匹配行时，返回第一个数据集中的一行。

与半连接一样，反连接在找到第一个匹配时即停止处理子查询数据集。与半连接不同，反连接仅在未找到匹配时才返回一行。

#### 优化器何时考虑反连接

当查询只需要在不存在匹配时才返回一行时，反连接可以避免不必要的处理。

对于大型数据集，与嵌套循环连接相比，此优化可以节省大量时间。后者必须针对外层查询中的每一行循环遍历内层查询返回的每条记录。优化器可以将反连接优化应用于嵌套循环连接、哈希连接和排序合并连接。

优化器可能在以下情况下选择反连接：

-   语句使用 `NOT IN` 或 `NOT EXISTS` 子句。
    
-   语句在 `NOT IN` 或 `NOT EXISTS` 子句中包含子查询。
    
-   `NOT IN` 或 `NOT EXISTS` 子句不包含在 `OR` 分支内。
    
-   语句执行外连接并对连接列应用 `IS NULL` 条件，如以下示例所示：
    
    ```
    SET AUTOTRACE TRACEONLY EXPLAIN
    SELECT emp.*
    FROM   emp, dept
    WHERE  emp.deptno = dept.deptno(+)
    AND    dept.deptno IS NULL
    
    Execution Plan
    ----------------------------------------------------------
    Plan hash value: 1543991079
     
    ------------------------------------------------------------------------
    | Id  | Operation          | Name | Rows  | Bytes |Cost (%CPU)|Time    |
    ------------------------------------------------------------------------
    |   0 | SELECT STATEMENT   |      |    14 |  1400 |  5  (20)| 00:00:01 |
    |*  1 |  HASH JOIN ANTI    |      |    14 |  1400 |  5  (20)| 00:00:01 |
    |   2 |   TABLE ACCESS FULL| EMP  |    14 |  1218 |  2   (0)| 00:00:01 |
    |   3 |   TABLE ACCESS FULL| DEPT |     4 |    52 |  2   (0)| 00:00:01 |
    ------------------------------------------------------------------------
     
    Predicate Information (identified by operation id):
    ---------------------------------------------------
     
       1 - access("EMP"."DEPTNO"="DEPT"."DEPTNO")
     
    Note
    -----
       - dynamic statistics used: dynamic sampling (level=2)
    ```
    

#### 反连接的工作原理

反连接优化的实现方式取决于所使用的连接类型。

以下伪代码显示了嵌套循环连接的反连接：

```
FOR ds1_row IN ds1 LOOP
  match := true;
  FOR ds2_row IN ds2 LOOP
    IF (ds1_row matches ds2_row) THEN
      match := false;
      EXIT -- stop processing second data set when a match is found
    END IF
  END LOOP
  IF (match = true) THEN 
    RETURN ds1_row
  END IF
END LOOP
```

在上述伪代码中，`ds1` 是第一个数据集，`ds2` 是第二个数据集。代码从第一个数据集中获取第一行，然后循环遍历第二个数据集以查找匹配。代码一旦找到匹配就退出内层循环，并开始处理第一个数据集中的下一行。

示例 9-15 使用 WHERE EXISTS 的半连接

以下查询使用 `WHERE EXISTS` 子句仅列出包含员工的部门：

```
SELECT department_id, department_name 
FROM   departments
WHERE EXISTS (SELECT 1
              FROM   employees 
              WHERE  employees.department_id = departments.department_id)
```

执行计划显示第 1 步中存在 `NESTED LOOPS SEMI` 操作：

```
---------------------------------------------------------------------------
| Id| Operation          | Name              |Rows|Bytes |Cost(%CPU)|Time |
---------------------------------------------------------------------------
| 0 | SELECT STATEMENT   |                   |   |     | 2 (100)|         |
| 1 |  NESTED LOOPS SEMI |                   |11 | 209 | 2   (0)|00:00:01 |
| 2 |   TABLE ACCESS FULL| DEPARTMENTS       |27 | 432 | 2   (0)|00:00:01 |
|*3 |   INDEX RANGE SCAN | EMP_DEPARTMENT_IX |44 | 132 | 0   (0)|         |
---------------------------------------------------------------------------
```

对于构成外层循环的 `departments` 中的每一行，数据库获取部门 ID，然后探测 `employees.department_id` 索引以查找匹配条目。从概念上讲，该索引如下所示：

```
10,rowid
10,rowid
10,rowid
10,rowid
30,rowid
30,rowid
30,rowid
...
```

如果 `departments` 表中的第一条记录是部门 `30`，则数据库对索引执行范围扫描，直到找到第一个 `30` 条目，此时停止读取索引并从 `departments` 返回匹配行。如果外层循环中的下一行是部门 `20`，则数据库扫描索引以查找 `20` 条目，若未找到任何匹配，则执行外层循环的下一次迭代。数据库以这种方式继续，直到返回所有匹配行。

#### 反连接如何处理空值

对于半连接，`IN` 和 `EXISTS` 在功能上是等效的。但是，由于空值（null）的存在，`NOT IN` 和 `NOT EXISTS` 在功能上并不等效。

如果将空值返回给 `NOT IN` 运算符，则该语句不会返回任何记录。要了解原因，请考虑以下 `WHERE` 子句：

```
WHERE department_id NOT IN (null, 10, 20)
```

数据库按如下方式测试上述表达式：

```
WHERE (department_id != null) 
AND   (department_id != 10) 
AND   (department_id != 20)
```

要使整个表达式为 `true`，每个单独的条件都必须为 `true`。但是，空值无法与另一个值进行比较，因此 `department_id !=null` 条件不可能为 `true`，因而整个表达式始终为 `false`。以下技术使语句即使向 `NOT IN` 运算符返回空值时也能返回记录：

-   对子查询返回的列应用 `NVL` 函数。
    
-   向子查询添加 `IS NOT NULL` 谓词。
    
-   实现 `NOT NULL` 约束。
    

与 `NOT IN` 相反，`NOT EXISTS` 子句只考虑返回匹配存在性的谓词，并忽略任何不匹配或由于空值而无法确定的行。如果子查询中至少有一行与外层查询中的行匹配，则 `NOT EXISTS` 返回 `false`。如果没有元组匹配，则 `NOT EXISTS` 返回 `true`。子查询中存在空值不会影响匹配记录的搜索。

在早于 Oracle Database 11g 的版本中，当子查询可能返回空值时，优化器无法使用反连接优化。但是，从 Oracle Database 11g 开始，以下各节所述的 `ANTI NA`（和 `ANTI SNA`）优化使优化器即使可能存在空值时也能使用反连接。

示例 9-16 使用 NOT IN 的反连接

假设用户发出以下使用 `NOT IN` 子句的查询，以列出不包含员工的部门：

```
SELECT department_id, department_name
FROM   departments
WHERE  department_id NOT IN 
       (SELECT department_id 
        FROM   employees);
```

尽管有多个部门不包含员工，但上述查询未返回任何行。这一并非用户预期的结果之所以出现，是因为 `employees.department_id` 列可以为空（nullable）。

执行计划显示第 2 步中存在 `NESTED LOOPS ANTI SNA` 操作：

```
---------------------------------------------------------------------------
| Id| Operation             | Name            |Rows|Bytes|Cost (%CPU)|Time|
---------------------------------------------------------------------------
| 0| SELECT STATEMENT       |                   |   |    | 4(100)|        |
|*1|  FILTER                |                   |   |    |       |        |
| 2|   NESTED LOOPS ANTI SNA|                   |17 |323 | 4 (50)|00:00:01|
| 3|    TABLE ACCESS FULL   | DEPARTMENTS       |27 |432 | 2  (0)|00:00:01|
|*4|    INDEX RANGE SCAN    | EMP_DEPARTMENT_IX |41 |123 | 0  (0)|        |
|*5|   TABLE ACCESS FULL    | EMPLOYEES         | 1 |  3 | 2  (0)|00:00:01|
---------------------------------------------------------------------------
 
PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
   1 - filter( IS NULL)
   4 - access("DEPARTMENT_ID"="DEPARTMENT_ID")
   5 - filter("DEPARTMENT_ID" IS NULL)
```

`ANTI SNA` 是"single null-aware antijoin"（单个空值感知反连接）的缩写。`ANTI NA` 是"null-aware antijoin"（空值感知反连接）的缩写。空值感知操作使优化器即使对可为空的列也能使用反连接优化。在早于 Oracle Database 11g 的版本中，当可能存在空值时，数据库无法对 `NOT IN` 查询执行反连接。

假设用户通过对子查询应用 `IS NOT NULL` 条件来重写查询：

```
SELECT department_id, department_name
FROM   departments
WHERE  department_id NOT IN 
       (SELECT department_id 
        FROM   employees
        WHERE  department_id IS NOT NULL);
```

上述查询返回 16 行，这是预期的结果。由于子查询不能返回空值，计划中的第 1 步显示的是标准的 `NESTED LOOPS ANTI` 连接，而不是 `ANTI NA` 或 `ANTI SNA` 连接：

```
---------------------------------------------------------------------------
|Id| Operation          | Name              |Rows|Bytes |Cost (%CPU)|Time |
---------------------------------------------------------------------------
| 0| SELECT STATEMENT   |                   |    |     | 2 (100)|         |
| 1|  NESTED LOOPS ANTI |                   | 17 | 323 | 2   (0)|00:00:01 |
| 2|   TABLE ACCESS FULL| DEPARTMENTS       | 27 | 432 | 2   (0)|00:00:01 |
|*3|   INDEX RANGE SCAN | EMP_DEPARTMENT_IX | 41 | 123 | 0   (0)|         |
---------------------------------------------------------------------------
 
PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------
Predicate Information (identified by operation id):
---------------------------------------------------
 
   3 - access("DEPARTMENT_ID"="DEPARTMENT_ID")
       filter("DEPARTMENT_ID" IS NOT NULL)
```

示例 9-17 使用 NOT EXISTS 的反连接

假设用户发出以下使用 `NOT EXISTS` 子句的查询，以列出不包含员工的部门：

```
SELECT department_id, department_name
FROM   departments d
WHERE  NOT EXISTS
       (SELECT null
        FROM   employees e
        WHERE  e.department_id = d.department_id)
```

上述查询避免了 `NOT IN` 子句的空值问题。因此，即使 `employees.department_id` 列可以为空，该语句也会返回所需的结果。

执行计划的第 1 步显示的是 `NESTED LOOPS ANTI` 操作，而不是 `ANTI NA` 变体，后者在可能存在空值的情况下对 `NOT IN` 是必需的：

```
---------------------------------------------------------------------------
| Id| Operation          | Name              |Rows|Bytes| Cost (%CPU)|Time|
---------------------------------------------------------------------------
| 0 | SELECT STATEMENT   |                   |    |     | 2 (100)|        |
| 1 |  NESTED LOOPS ANTI |                   | 17 | 323 | 2   (0)|00:00:01|
| 2 |   TABLE ACCESS FULL| DEPARTMENTS       | 27 | 432 | 2   (0)|00:00:01|
|*3 |   INDEX RANGE SCAN | EMP_DEPARTMENT_IX | 41 | 123 | 0   (0)|        |
---------------------------------------------------------------------------
 
PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------
Predicate Information (identified by operation id):
---------------------------------------------------
 
   3 - access("E"."DEPARTMENT_ID"="D"."DEPARTMENT_ID")
```

### 笛卡尔连接（Cartesian join）

当语句中的一个或多个表与任何其他表之间没有任何连接条件时，数据库将使用**笛卡尔连接（Cartesian join）**。

优化器将一个数据源中的每一行与另一个数据源中的每一行连接，从而生成两个集合的笛卡尔积。因此，连接产生的总行数使用以下公式计算，其中 `rs1` 是第一个行集中的行数，`rs2` 是第二个行集中的行数：

```
rs1 X rs2 = total rows in result set
```

#### 优化器何时考虑笛卡尔连接

优化器仅在特定情况下对两个行源使用笛卡尔连接。

通常，情况是以下之一：

-   不存在连接条件。
    
    在某些情况下，优化器可以将两个表之间的共同[过滤条件（filter condition）](glossary.zh.md)作为可能的连接条件。
    
    > 注：
    > 
    > 如果查询计划中出现笛卡尔连接，则可能是由于无意中省略了连接条件。一般来说，如果查询连接 n 个表，则需要 n\-1 个连接条件才能避免笛卡尔连接。
    
-   笛卡尔连接是一种高效的方法。
    
    例如，优化器可能决定对两个非常小的表生成笛卡尔积，而这两个表都连接到同一个大表。
    
-   `ORDERED` 提示（hint）在指定其连接表之前指定了某个表。
    

#### 笛卡尔连接的工作原理

笛卡尔连接使用嵌套的 `FOR` 循环。

从高层来看，笛卡尔连接的算法如下所示，其中 `ds1` 通常是较小的数据集，`ds2` 是较大的数据集：

```
FOR ds1_row IN ds1 LOOP
  FOR ds2_row IN ds2 LOOP
    output ds1_row and ds2_row
  END LOOP
END LOOP
```

示例 9-18 笛卡尔连接

在此示例中，用户打算对 `employees` 和 `departments` 表执行内连接，但意外地遗漏了连接条件：

```
SELECT e.last_name, d.department_name
FROM   employees e, departments d
```

执行计划如下：

```
---------------------------------------------------------------------------
| Id| Operation             | Name        | Rows | Bytes |Cost (%CPU)|Time|
---------------------------------------------------------------------------
| 0| SELECT STATEMENT       |             |      |      |11 (100)|        |
| 1|  MERGE JOIN CARTESIAN  |             | 2889 |57780 |11   (0)|00:00:01|
| 2|   TABLE ACCESS FULL    | DEPARTMENTS |   27 |  324 | 2   (0)|00:00:01|
| 3|   BUFFER SORT          |             |  107 |  856 | 9   (0)|00:00:01|
| 4|    INDEX FAST FULL SCAN| EMP_NAME_IX |  107 |  856 | 0   (0)|        |
---------------------------------------------------------------------------
```

在上述计划的第 1 步中，`CARTESIAN` 关键字表示存在笛卡尔连接。行数（2889）是 27 与 107 的乘积。

在第 3 步中，`BUFFER SORT` 操作表示数据库正在将通过扫描 `emp_name_ix` 获得的数据块从系统全局区（SGA）复制到程序全局区（PGA）。此策略可避免在数据库缓冲区缓存（buffer cache）中多次扫描相同的块，因为多次扫描会产生大量逻辑读，并可能导致资源争用。

#### 笛卡尔连接的控制

`ORDERED` 提示指示优化器按照表在 `FROM` 子句中出现的顺序连接这些表。通过强制连接两个没有直接关联的行源，优化器必须执行笛卡尔连接。

示例 9-19 ORDERED 提示

在以下示例中，`ORDERED` 提示指示优化器连接 `employees` 和 `locations`，但没有任何连接条件连接这两个行源：

```
SELECT /*+ORDERED*/ e.last_name, d.department_name, l.country_id, l.state_province
FROM   employees e, locations l, departments d
WHERE  e.department_id = d.department_id
AND    d.location_id = l.location_id
```

以下执行计划显示了 `locations`（第 6 步）与 `employees`（第 4 步）之间的笛卡尔积（第 3 步），该笛卡尔积随后与 `departments` 表（第 2 步）连接：

```
---------------------------------------------------------------------------
| Id| Operation             | Name        |Rows | Bytes |Cost (%CPU)|Time |
---------------------------------------------------------------------------
| 0 | SELECT STATEMENT      |             |     |      |37 (100)|         |
|*1 |  HASH JOIN            |             | 106 | 4664 |37   (6)|00:00:01 |
| 2 |   TABLE ACCESS FULL   | DEPARTMENTS |  27 |  513 | 2   (0)|00:00:01 |
| 3 |   MERGE JOIN CARTESIAN|             |2461 |61525 |34   (3)|00:00:01 |
| 4 |    TABLE ACCESS FULL  | EMPLOYEES   | 107 | 1177 | 2   (0)|00:00:01 |
| 5 |    BUFFER SORT        |             |  23 |  322 |32   (4)|00:00:01 |
| 6 |     TABLE ACCESS FULL | LOCATIONS   |  23 |  322 | 0   (0)|         |
---------------------------------------------------------------------------
```

> 另请参阅：
> 
> [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF50601)，了解有关 `ORDERED` 提示的信息
