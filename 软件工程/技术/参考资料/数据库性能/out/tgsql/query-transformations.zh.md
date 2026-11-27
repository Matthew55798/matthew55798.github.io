# 5 查询转换

本章介绍优化器（optimizer）用于转换查询的最重要技术。

优化器根据成本决定是否使用某项可用的转换。由于种种原因（包括提示（hint）或缺少约束），某些转换可能无法供优化器使用。例如，子查询展开（subquery unnesting）等转换不适用于混合分区表（hybrid partitioned table），因为混合分区表包含不支持约束的外部分区。

## OR 展开

在 `OR` 展开中，优化器将包含顶层析取的查询块（query block）转换为包含两个或更多分支的 `UNION ALL` 查询形式。

优化器通过将析取拆分为其组成部分，然后将每个组成部分与 `UNION ALL` 查询的一个分支相关联来实现这一目标。优化器可以出于多种原因选择 `OR` 展开。例如，它可以启用更高效的访问路径或可避免笛卡尔积的替代连接方法。与往常一样，只有当转换后语句的成本低于原始语句的成本时，优化器才会执行展开。

在以前的版本中，优化器使用 `CONCATENATION` 运算符执行 `OR` 展开。从 Oracle Database 12c 第 2 版（12.2）开始，优化器改用 `UNION-ALL` 运算符。该框架提供以下增强功能：

-   支持各种转换之间的交互
    
-   避免共享查询结构
    
-   支持探索各种搜索策略
    
-   提供成本标注的复用
    
-   支持标准 SQL 语法
    

示例 5-1 转换后的查询：UNION ALL 条件

为准备此示例，请以管理员身份登录数据库，执行以下语句以向 `hr.departments.department_name` 列添加唯一约束，然后向 `hr.employees` 表添加 100,000 行数据：

```
ALTER TABLE hr.departments ADD CONSTRAINT department_name_uk UNIQUE (department_name);
DELETE FROM hr.employees WHERE employee_id > 999;
DECLARE
v_counter NUMBER(7) := 1000;
BEGIN
 FOR i IN 1..100000 LOOP    
 INSERT INTO hr.employees
    VALUES (v_counter,null,'Doe','Doe' || v_counter || '@example.com',null,'07-JUN-02','AC_ACCOUNT',null,null,null,50);
 v_counter := v_counter + 1;
 END LOOP;
END;
/
COMMIT; 
EXEC DBMS_STATS.GATHER_TABLE_STATS ( ownname => 'hr', tabname => 'employees');
```

然后以用户 `hr` 身份连接，并执行以下查询，该查询连接 `employees` 和 `departments` 表：

```
SELECT *
FROM   employees e, departments d
WHERE  (e.email='SSTILES' OR d.department_name='Treasury')
AND    e.department_id = d.department_id;
```

如果不进行 `OR` 展开，优化器会将 `e.email='SSTILES' OR d.department_name='Treasury'` 视为一个整体。因此，优化器无法使用 `e.email` 或 `d.department_name` 列上的索引，从而会对 `employees` 和 `departments` 执行全表扫描（full table scan）。

进行 `OR` 展开时，优化器将析取谓词拆分为两个独立的谓词，如下例所示：

```
SELECT *
FROM   employees e, departments d
WHERE  e.email = 'SSTILES'
AND    e.department_id = d.department_id
UNION ALL
SELECT *
FROM   employees e, departments d
WHERE  d.department_name = 'Treasury'
AND    e.department_id = d.department_id;
```

此转换使 `e.email` 和 `d.department_name` 列能够作为索引键使用。性能之所以提高，是因为数据库使用两个唯一索引（unique index）而不是两次全表扫描来过滤数据，如下面的执行计划（execution plan）所示：

```
Plan hash value: 2512933241

-------------------------------------------------------------------------------------------
| Id| Operation                           | Name            |Rows|Bytes|Cost(%CPU)|Time   |
-------------------------------------------------------------------------------------------
| 0 |SELECT STATEMENT                     |                  |    |     |122(100)|        |
| 1 | VIEW                                |VW_ORE_19FF4E3E   |9102|1679K|122 (5) |00:00:01|
| 2 |  UNION-ALL                          |                  |    |     |        |        |
| 3 |   NESTED LOOPS                      |                  |  1 |  78 |  4 (0) |00:00:01|
| 4 |    TABLE ACCESS BY INDEX ROWID      | EMPLOYEES        |  1 |  57 |  3 (0) |00:00:01|
|*5 |     INDEX UNIQUE SCAN               | EMP_EMAIL_UK     |  1 |     |  2 (0) |00:00:01|
| 6 |    TABLE ACCESS BY INDEX ROWID      | DEPARTMENTS      |  1 |  21 |  1 (0) |00:00:01|
|*7 |     INDEX UNIQUE SCAN               | DEPT_ID_PK       |  1 |     |  0 (0) |        |
| 8 |   NESTED LOOPS                      |                  |9101| 693K|118 (5) |00:00:01|
| 9 |    TABLE ACCESS BY INDEX ROWID      | DEPARTMENTS      |  1 |  21 |  1 (0) |00:00:01|
|*10|     INDEX UNIQUE SCAN               |DEPARTMENT_NAME_UK|  1 |     |  0 (0) |        |
|*11|    TABLE ACCESS BY INDEX ROWID BATCH| EMPLOYEES        |9101| 506K|117 (5) |00:00:01|
|*12|     INDEX RANGE SCAN                |EMP_DEPARTMENT_IX |9101|     | 35 (6) |00:00:01|
-------------------------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------

   5 - access("E"."EMAIL"='SSTILES')
   7 - access("E"."DEPARTMENT_ID"="D"."DEPARTMENT_ID")
  10 - access("D"."DEPARTMENT_NAME"='Treasury')
  11 - filter(LNNVL("E"."EMAIL"='SSTILES'))
  12 - access("E"."DEPARTMENT_ID"="D"."DEPARTMENT_ID")

35 rows selected.
```

## 视图合并

在**视图合并（view merging）**中，优化器将表示视图的**查询块**合并到包含该视图的查询块中。

视图合并可以通过让优化器考虑更多的连接顺序、访问方法和其他转换来改进计划。例如，在视图被合并且多个表位于同一个查询块中之后，视图内部的表可能允许优化器使用[连接消除（join elimination）](glossary.zh.md)来移除视图外部的表。

对于某些合并后总能产生更优计划的简单视图，优化器会不考虑成本而自动合并该视图。否则，优化器会根据成本作出决定。优化器可能出于多种原因（包括成本或有效性限制）选择不合并视图。

如果 `OPTIMIZER_SECURE_VIEW_MERGING` 为 `true`（默认值），则 Oracle Database 会执行检查，以确保视图合并和谓词下推不会违反视图创建者的安全意图。若要针对特定视图禁用这些附加安全检查，可以向用户授予该视图的 `MERGE VIEW` 权限。若要针对特定用户禁用所有视图的附加安全检查，可以向该用户授予 `MERGE ANY VIEW` 权限。

> 说明：
> 
> 对于因成本或启发式规则而被拒绝的视图合并，可以使用提示来覆盖，但不能覆盖因有效性而被拒绝的合并。

> 另请参阅：
> 
> -   有关 `MERGE ANY VIEW` 和 `MERGE VIEW` 权限的详细信息，请参阅 [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF01603)
>     
> -   有关 `OPTIMIZER_SECURE_VIEW_MERGING` 初始化参数的详细信息，请参阅 [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10262)

### 视图合并中的查询块

优化器使用单独的查询块表示每个嵌套**子查询（subquery）**或未合并的视图。

数据库自下而上分别优化各个查询块。因此，数据库首先优化最内层的查询块，为其生成计划的一部分，然后为表示整个查询的外层查询块生成计划。

解析器将查询中引用的每个视图展开为单独的查询块。该查询块本质上表示视图定义，因而也表示视图的结果。优化器的一个可选方案是单独分析视图查询块，生成视图子计划，然后使用该视图子计划处理查询的其余部分，从而生成整体执行计划。但是，由于视图是单独优化的，此技术可能导致执行计划不是最优的。

视图合并有时可以改善性能。如"[示例 5-2](query-transformations.zh.md)"所示，视图合并将视图中的表合并到外层查询块中，从而移除内层查询块。因此，无需对视图进行单独优化。

### 简单视图合并

在**简单视图合并（simple view merging）**中，优化器合并选择-投影-连接视图（select-project-join view）。

例如，针对 `employees` 表的查询包含一个连接 `departments` 和 `locations` 表的子查询。

由于合并后可用的连接顺序和访问路径更多，简单视图合并通常会产生更优的计划。视图可能因以下原因而不适用于简单视图合并：

-   视图包含未包含在选择-投影-连接视图中的构造，包括：
    
    -   `GROUP BY`
        
    -   `DISTINCT`
        
    -   外连接（outer join）
        
    -   `MODEL`
        
    -   `CONNECT BY`
        
    -   集合运算符（set operator）
        
    -   聚合
        
-   视图位于[半连接（semijoin）](glossary.zh.md)或[反连接（antijoin）](glossary.zh.md)的右侧。
    
-   视图的 `SELECT` 列表中包含子查询。
    
-   外层查询块中包含 PL/SQL 函数。
    
-   视图参与外连接，但未满足决定视图是否可合并的若干附加有效性要求之一。
    

示例 5-2 简单视图合并

以下查询将 `hr.employees` 表与 `dept_locs_v` 视图连接，该视图返回每个部门的街道地址。`dept_locs_v` 是 `departments` 和 `locations` 表的连接。

```
SELECT e.first_name, e.last_name, dept_locs_v.street_address,
       dept_locs_v.postal_code
FROM   employees e,
      ( SELECT d.department_id, d.department_name, 
               l.street_address, l.postal_code
        FROM   departments d, locations l
        WHERE  d.location_id = l.location_id ) dept_locs_v
WHERE  dept_locs_v.department_id = e.department_id
AND    e.last_name = 'Smith';
```

数据库可以通过连接 `departments` 和 `locations` 来生成视图的行，然后将此结果与 `employees` 连接，从而执行上述查询。由于查询包含视图 `dept_locs_v`，且该视图包含两个表，因此优化器必须使用以下连接顺序之一：

-   `employees`, `dept_locs_v` (`departments`, `locations`)
    
-   `employees`, `dept_locs_v` (`locations`, `departments`)
    
-   `dept_locs_v` (`departments`, `locations`), `employees`
    
-   `dept_locs_v` (`locations`, `departments`), `employees`
    

连接方法也受到限制。对于以 `employees` 开头的连接顺序，基于索引的嵌套循环（nested loops）连接不可行，因为该视图中的列上没有索引。如果不进行视图合并，优化器将生成以下执行计划：

```
-----------------------------------------------------------------
| Id  | Operation                    | Name        | Cost (%CPU)|
-----------------------------------------------------------------
|   0 | SELECT STATEMENT             |             |     7  (15)|
|*  1 |  HASH JOIN                   |             |     7  (15)|
|   2 |   TABLE ACCESS BY INDEX ROWID| EMPLOYEES   |     2   (0)|
|*  3 |    INDEX RANGE SCAN          | EMP_NAME_IX |     1   (0)|
|   4 |   VIEW                       |             |     5  (20)|
|*  5 |    HASH JOIN                 |             |     5  (20)|
|   6 |     TABLE ACCESS FULL        | LOCATIONS   |     2   (0)|
|   7 |     TABLE ACCESS FULL        | DEPARTMENTS |     2   (0)|
-----------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
1 - access("DEPT_LOCS_V"."DEPARTMENT_ID"="E"."DEPARTMENT_ID")
3 - access("E"."LAST_NAME"='Smith')
5 - access("D"."LOCATION_ID"="L"."LOCATION_ID")
```

视图合并将视图中的表合并到外层查询块中，从而移除内层查询块。视图合并后，查询如下：

```
SELECT e.first_name, e.last_name, l.street_address, l.postal_code
FROM   employees e, departments d, locations l
WHERE  d.location_id = l.location_id
AND    d.department_id = e.department_id
AND    e.last_name = 'Smith';
```

由于三个表都出现在一个查询块中，优化器可以从以下六种连接顺序中进行选择：

-   `employees`, `departments`, `locations`
    
-   `employees`, `locations`, `departments`
    
-   `departments`, `employees`, `locations`
    
-   `departments`, `locations`, `employees`
    
-   `locations`, `employees`, `departments`
    
-   `locations`, `departments`, `employees`
    

与 `employees` 和 `departments` 的连接现在可以基于索引进行。视图合并后，优化器选择以下使用嵌套循环的更高效计划：

```
-------------------------------------------------------------------
| Id  | Operation                      | Name        | Cost (%CPU)|
-------------------------------------------------------------------
|   0 | SELECT STATEMENT               |             |     4   (0)|
|   1 |  NESTED LOOPS                  |             |            |
|   2 |   NESTED LOOPS                 |             |     4   (0)|
|   3 |    NESTED LOOPS                |             |     3   (0)|
|   4 |     TABLE ACCESS BY INDEX ROWID| EMPLOYEES   |     2   (0)|
|*  5 |      INDEX RANGE SCAN          | EMP_NAME_IX |     1   (0)|
|   6 |     TABLE ACCESS BY INDEX ROWID| DEPARTMENTS |     1   (0)|
|*  7 |      INDEX UNIQUE SCAN         | DEPT_ID_PK  |     0   (0)|
|*  8 |    INDEX UNIQUE SCAN           | LOC_ID_PK   |     0   (0)|
|   9 |   TABLE ACCESS BY INDEX ROWID  | LOCATIONS   |     1   (0)|
-------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
 5 - access("E"."LAST_NAME"='Smith')
 7 - access("E"."DEPARTMENT_ID"="D"."DEPARTMENT_ID")
 8 - access("D"."LOCATION_ID"="L"."LOCATION_ID")
```

> 另请参阅：
> 
> 有关外连接视图合并（outer join view merging，简单视图合并的一种特殊情况）的详细信息，请参阅 [`https://blogs.oracle.com/optimizer/`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=optimizer_blog) 上的 Oracle 优化器博客

### 复杂视图合并

在**复杂视图合并（complex view merging）**中，优化器合并包含 `GROUP BY` 和 `DISTINCT` 的视图。与简单视图合并一样，复杂视图合并使优化器能够考虑更多的连接顺序和访问路径。

优化器可以将 `GROUP BY` 或 `DISTINCT` 操作的求值推迟到连接求值完成之后。推迟这些操作可能会改善或恶化性能，具体取决于数据特征。如果连接使用了过滤条件，那么将操作推迟到连接之后可以减少需要执行该操作的数据集。提前求值该操作可以减少后续连接需要处理的数据量，而连接也可能增加该操作需要处理的数据量。优化器使用成本来评估视图合并，并且仅当视图合并是成本更低的选项时才合并视图。

除成本因素外，优化器还可能因以下原因而无法执行复杂视图合并：

-   外层查询表没有 rowid 或唯一列。
    
-   视图出现在 `CONNECT BY` 查询块中。
    
-   视图包含 `GROUPING SETS`、`ROLLUP` 或 `PIVOT` 子句。
    
-   视图或外层查询块包含 `MODEL` 子句。
    

示例 5-3 包含 GROUP BY 的复杂视图连接

以下视图使用 `GROUP BY` 子句：

```
CREATE VIEW cust_prod_totals_v AS
SELECT SUM(s.quantity_sold) total, s.cust_id, s.prod_id
FROM   sales s
GROUP BY s.cust_id, s.prod_id;
```

以下查询查找所有购买了至少 100 件毛皮饰边毛衣的美国客户：

```
SELECT c.cust_id, c.cust_first_name, c.cust_last_name, c.cust_email
FROM   customers c, products p, cust_prod_totals_v
WHERE  c.country_id = 52790
AND    c.cust_id = cust_prod_totals_v.cust_id
AND    cust_prod_totals_v.total > 100
AND    cust_prod_totals_v.prod_id = p.prod_id
AND    p.prod_name = 'T3 Faux Fur-Trimmed Sweater';
```

`cust_prod_totals_v` 视图符合复杂视图合并的条件。合并后，查询如下：

```
SELECT c.cust_id, cust_first_name, cust_last_name, cust_email
FROM   customers c, products p, sales s
WHERE  c.country_id = 52790
AND    c.cust_id = s.cust_id
AND    s.prod_id = p.prod_id
AND    p.prod_name = 'T3 Faux Fur-Trimmed Sweater'
GROUP BY s.cust_id, s.prod_id, p.rowid, c.rowid, c.cust_email, c.cust_last_name, 
         c.cust_first_name, c.cust_id
HAVING SUM(s.quantity_sold) > 100;
```

转换后的查询比未转换的查询成本更低，因此优化器选择合并该视图。在未转换的查询中，`GROUP BY` 运算符应用于视图中的整个 `sales` 表。在转换后的查询中，与 `products` 和 `customers` 的连接会过滤掉 `sales` 表中的大部分行，因此 `GROUP BY` 操作的成本更低。由于 `sales` 表没有被缩减，连接的成本更高，但不会高出太多，因为在原始查询中 `GROUP BY` 操作并不会大幅减小行集的大小。如果上述任一特征发生变化，合并视图可能不再成本更低。最终计划（不包含视图）如下：

```
--------------------------------------------------------
| Id  | Operation             | Name      | Cost (%CPU)|
--------------------------------------------------------
|   0 | SELECT STATEMENT      |           |  2101  (18)|
|*  1 |  FILTER               |           |            |
|   2 |   HASH GROUP BY       |           |  2101  (18)|
|*  3 |    HASH JOIN          |           |  2099  (18)|
|*  4 |     HASH JOIN         |           |  1801  (19)|
|*  5 |      TABLE ACCESS FULL| PRODUCTS  |    96   (5)|
|   6 |      TABLE ACCESS FULL| SALES     |  1620  (15)|
|*  7 |     TABLE ACCESS FULL | CUSTOMERS |   296  (11)|
--------------------------------------------------------
Predicate Information (identified by operation id):
---------------------------------------------------
1 - filter(SUM("QUANTITY_SOLD")>100)
3 - access("C"."CUST_ID"="CUST_ID")
4 - access("PROD_ID"="P"."PROD_ID")
5 - filter("P"."PROD_NAME"='T3 Faux Fur-Trimmed Sweater')
7 - filter("C"."COUNTRY_ID"='US')
```

示例 5-4 包含 DISTINCT 的复杂视图连接

以下针对 `cust_prod_v` 视图的查询使用 `DISTINCT` 运算符：

```
SELECT c.cust_id, c.cust_first_name, c.cust_last_name, c.cust_email
FROM   customers c, products p,
       ( SELECT DISTINCT s.cust_id, s.prod_id
         FROM   sales s) cust_prod_v
WHERE  c.country_id = 52790
AND    c.cust_id = cust_prod_v.cust_id
AND    cust_prod_v.prod_id = p.prod_id
AND    p.prod_name = 'T3 Faux Fur-Trimmed Sweater';
```

在确定视图合并能够产生成本更低的计划后，优化器将查询重写为以下等价查询：

```
SELECT nwvw.cust_id, nwvw.cust_first_name, nwvw.cust_last_name, nwvw.cust_email
FROM   ( SELECT DISTINCT(c.rowid), p.rowid, s.prod_id, s.cust_id,
                c.cust_first_name, c.cust_last_name, c.cust_email
         FROM   customers c, products p, sales s
         WHERE  c.country_id = 52790
         AND    c.cust_id = s.cust_id
         AND    s.prod_id = p.prod_id
         AND    p.prod_name = 'T3 Faux Fur-Trimmed Sweater' ) nwvw;
```

上述查询的计划如下：

```
-------------------------------------------
| Id  | Operation             | Name      |
-------------------------------------------
|   0 | SELECT STATEMENT      |           |
|   1 |  VIEW                 | VM_NWVW_1 |
|   2 |   HASH UNIQUE         |           |
|*  3 |    HASH JOIN          |           |
|*  4 |     HASH JOIN         |           |
|*  5 |      TABLE ACCESS FULL| PRODUCTS  |
|   6 |      TABLE ACCESS FULL| SALES     |
|*  7 |     TABLE ACCESS FULL | CUSTOMERS |
-------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
  3 - access("C"."CUST_ID"="S"."CUST_ID")
  4 - access("S"."PROD_ID"="P"."PROD_ID")
  5 - filter("P"."PROD_NAME"='T3 Faux Fur-Trimmed Sweater')
  7 - filter("C"."COUNTRY_ID"='US')
```

即使已经进行了视图合并，上述计划仍然包含名为 `vm_nwvw_1` 的视图，即所谓的[投影视图（projection view）](glossary.zh.md)。当 `DISTINCT` 视图被合并，或者 `GROUP BY` 视图被合并到同时包含 `GROUP BY`、`HAVING` 或聚合的外层查询块中时，查询中会出现投影视图。在后一种情况下，投影视图包含来自原始外层查询块的 `GROUP BY`、`HAVING` 和聚合。

在上述投影视图示例中，当优化器合并视图时，它会将 `DISTINCT` 运算符移至外层查询块，然后添加若干附加列以保持与原始查询的语义等价。之后，查询可以只在外层查询块的 `SELECT` 列表中选择所需的列。该优化保留了视图合并的所有优点：所有表位于一个查询块中，优化器可以根据需要在最终连接顺序中对它们进行排列，并且 `DISTINCT` 操作被推迟到所有连接完成之后。

## 谓词下推

在**谓词下推（predicate pushing）**中，优化器将相关谓词从包含视图的查询块"下推"到视图查询块中。

对于未合并的视图，此技术可以改进未合并视图的子计划。数据库可以使用下推的谓词来访问索引或用作过滤条件。

例如，假设您按如下方式创建表 `hr.contract_workers`：

```
DROP TABLE contract_workers;
CREATE TABLE contract_workers AS (SELECT * FROM employees where 1=2);
INSERT INTO contract_workers VALUES (306, 'Bill', 'Jones', 'BJONES',
  '555.555.2000', '07-JUN-02', 'AC_ACCOUNT', 8300, 0,205, 110);
INSERT INTO contract_workers VALUES (406, 'Jill', 'Ashworth', 'JASHWORTH', 
  '555.999.8181', '09-JUN-05', 'AC_ACCOUNT', 8300, 0,205, 50);
INSERT INTO contract_workers VALUES (506, 'Marcie', 'Lunsford', 
  'MLUNSFORD', '555.888.2233', '22-JUL-01', 'AC_ACCOUNT', 8300, 
  0, 205, 110);
COMMIT;
CREATE INDEX contract_workers_index ON contract_workers(department_id);
```

您创建一个引用 `employees` 和 `contract_workers` 的视图。该视图使用 `UNION` 集合运算符的查询定义，如下所示：

```
CREATE VIEW all_employees_vw AS
  ( SELECT employee_id, last_name, job_id, commission_pct, department_id
    FROM   employees )
  UNION
  ( SELECT employee_id, last_name, job_id, commission_pct, department_id
    FROM   contract_workers );
```

然后按如下方式查询该视图：

```
SELECT last_name
FROM   all_employees_vw
WHERE  department_id = 50;
```

由于视图是 `UNION` 集合查询，优化器无法将视图的查询合并到访问它的查询块中。相反，优化器可以通过将谓词（`WHERE` 子句条件 `department_id=50`）下推到视图的 `UNION` 集合查询中来转换访问语句。转换后的等价查询如下：

```
SELECT last_name
FROM   ( SELECT employee_id, last_name, job_id, commission_pct, department_id
         FROM   employees
         WHERE  department_id=50
         UNION
         SELECT employee_id, last_name, job_id, commission_pct, department_id
         FROM   contract_workers
         WHERE  department_id=50 );
```

转换后的查询现在可以在每个查询块中考虑索引访问。

## 子查询展开（subquery unnesting）

在**子查询展开（subquery unnesting）**中，优化器（optimizer）将嵌套查询转换为等效的连接语句，然后优化该连接。

该转换使优化器能够在访问路径（access path）、连接方法（join method）和连接顺序（join order）的选择过程中考虑子查询的表。只有当生成的连接语句保证返回与原始语句相同的行，并且子查询不包含诸如 `AVG` 之类的聚合函数时，优化器才能执行该转换。

例如，假设您以用户 `sh` 身份连接并执行以下查询：

```
SELECT * 
FROM   sales
WHERE  cust_id IN ( SELECT cust_id 
                    FROM   customers );
```

由于 `customers.cust_id` 列是主键，优化器可以将该复杂查询转换为以下保证返回相同数据的连接语句：

```
SELECT sales.* 
FROM   sales, customers
WHERE  sales.cust_id = customers.cust_id;
```

如果优化器无法将复杂语句转换为连接语句，它会像对待两个独立的语句一样，为父语句和子查询分别选择执行计划（execution plan）。然后，优化器执行子查询，并使用返回的行来执行父查询。为了提高整个执行计划的执行速度，优化器会对子计划进行高效排序。

## 使用物化视图的查询重写（query rewrite）

**物化视图（materialized view）**是将查询结果存储在表中的对象。

当优化器发现用户查询与某个物化视图关联的查询兼容时，数据库可以依据该物化视图重写查询。由于数据库已经预先计算出查询结果的大部分内容，因此该技术可以改善查询执行性能。

优化器会查找与用户查询兼容的物化视图，然后使用基于成本的算法选择用于重写查询的物化视图。除非物化视图计划的成本低于生成的计划，否则优化器不会重写查询。

> 另请参阅：
> 
> [Oracle Database Data Warehousing Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DWHSG-GUID-DB76286B-8557-446B-A6CC-BC987C378076)（Oracle 数据库数据仓库指南），了解有关查询重写的更多信息

### 关于查询重写与优化器

查询需要经过多项检查，以确定其是否为查询重写的候选对象。

如果查询未通过任何一项检查，则该查询将应用于明细表（detail table）而非物化视图。无法重写可能会在响应时间（response time）和处理能力方面代价高昂。

优化器使用两种不同的方法来确定何时依据物化视图重写查询。第一种方法将查询的 SQL 文本与物化视图定义的 SQL 文本进行匹配。如果第一种方法失败，优化器将使用更通用的方法，即比较查询与物化视图之间的连接、选择、数据列、分组列和聚合函数。

查询重写适用于以下类型的 SQL 语句中的查询和子查询：

-   `SELECT`
    
-   `CREATE TABLE … AS SELECT`
    
-   `INSERT INTO … SELECT`
    

它还适用于集合运算符 `UNION`、`UNION ALL`、`INTERSECT` 和 `MINUS` 中的子查询，以及 `INSERT`、`DELETE` 和 `UPDATE` 等 DML 语句中的子查询。

维度（dimension）、约束以及重写完整性级别会影响查询是否被重写为使用物化视图。此外，可以通过 `REWRITE` 和 `NOREWRITE` 提示（hint）以及 `QUERY_REWRITE_ENABLED` 会话参数来启用或禁用查询重写。

`DBMS_MVIEW.EXPLAIN_REWRITE` 过程会给出建议，说明查询重写是否适用于某个查询，如果适用，将使用哪些物化视图。它还会解释查询无法被重写的原因。

### 关于查询重写的初始化参数

查询重写行为由某些数据库初始化参数控制。

表 5-1 控制查询重写行为的初始化参数

| 初始化参数名称 | 初始化参数值                            | 查询重写的行为                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `OPTIMIZER_MODE`              | `ALL_ROWS`（默认值）、`FIRST_ROWS` 或 `FIRST_ROWS_``n`   | 当 `OPTIMIZER_MODE` 设置为 `FIRST_ROWS` 时，优化器使用成本与启发式方法的组合来寻找能够快速返回前几行的最佳计划。当设置为 `FIRST_ROWS_``n` 时，优化器采用基于成本的方法，并以最佳响应时间返回前 `n` 行为目标进行优化（其中 n = 1、10、100、1000）。                                                                                                                                                                                                                                                                    |
| `QUERY_REWRITE_ENABLED`       | `TRUE`（默认值）、`FALSE` 或 `FORCE`                     | 此选项启用优化器的查询重写功能，使优化器能够利用物化视图来提高性能。如果设置为 `FALSE`，此选项将禁用优化器的查询重写功能，并指示优化器即使未重写查询的估计查询成本更低，也不使用物化视图重写查询。如果设置为 `FORCE`，此选项将启用优化器的查询重写功能，并指示优化器即使未重写查询的估计查询成本更低，也使用物化视图重写查询。 |
| `QUERY_REWRITE_INTEGRITY`     | `STALE_TOLERATED`、`TRUSTED` 或 `ENFORCED`（默认值） | 此参数是可选的。但是，如果设置了该参数，其值必须是“初始化参数值”列中指定的值之一。默认情况下，完整性级别设置为 `ENFORCED`。在此模式下，所有约束都必须经过验证。因此，如果您使用 `ENABLE NOVALIDATE RELY`，某些类型的查询重写可能无法工作。要在这种环境（约束尚未验证）中启用查询重写，应将完整性级别设置为更低粒度级别，例如 `TRUSTED` 或 `STALE_TOLERATED`。                                                          |

**相关主题**

-   [关于查询重写的准确性](query-transformations.zh.md)

### 关于查询重写的准确性

查询重写提供三个级别的重写完整性，由初始化参数 `QUERY_REWRITE_INTEGRITY` 控制。

可以为 `QUERY_REWRITE_INTEGRITY` 参数设置的值如下：

-   `ENFORCED`
    
    这是默认模式。优化器仅使用物化视图中的新数据，并且仅使用那些基于 `ENABLED VALIDATED` 主键、唯一键或外键约束的关系。
    
-   `TRUSTED`
    
    在 `TRUSTED` 模式下，优化器信任维度中声明的关系以及 `RELY` 约束是正确的。在此模式下，优化器还会使用预构建的物化视图或基于视图的物化视图，并且既使用未强制实施的关系，也使用已强制实施的关系。它还信任已声明但未 `ENABLED VALIDATED` 的主键或唯一键约束，以及使用维度指定的数据关系。此模式提供更强的查询重写能力，但如果您声明的任何受信任关系不正确，也会带来结果错误的风险。
    
-   `STALE_TOLERATED`
    
    在 `STALE_TOLERATED` 模式下，优化器既使用有效但包含陈旧数据（stale data）的物化视图，也使用包含新数据的物化视图。此模式提供最大的重写能力，但存在生成不准确结果的风险。
    

如果将重写完整性设置为最安全的级别 `ENFORCED`，优化器仅使用已强制实施的主键约束和引用完整性约束，以确保查询结果与直接访问明细表时得到的结果相同。

如果将重写完整性设置为 `ENFORCED` 以外的级别，则存在几种情况下，启用重写后的输出可能与未启用重写时不同：

-   物化视图可能与数据的主副本失去同步。这通常是因为在对物化视图的一个或多个明细表执行批量加载（bulk load）或 DML 操作后，物化视图刷新过程处于挂起状态。在某些数据仓库站点中，这种情况是可接受的，因为一些物化视图按一定时间间隔刷新并不罕见。
    
-   维度对象所隐含的关系无效。例如，层次结构中某个级别上的值不会上卷（roll up）到恰好一个父值。
    
-   预构建物化视图表中存储的值可能不正确。
    
-   由于未强制实施的表或视图约束所定义的错误数据关系，可能会产生错误的结果。
    

您可以在初始化参数文件中设置 `QUERY_REWRITE_INTEGRITY`，也可以使用 `ALTER SYSTEM` 或 `ALTER SESSION` 语句进行设置。

### 查询重写示例

此示例说明了使用物化视图进行查询重写的强大功能。

请考虑以下物化视图 `cal_month_sales_mv`，它提供了每个月售出金额的聚合结果：

```
CREATE MATERIALIZED VIEW cal_month_sales_mv
ENABLE QUERY REWRITE AS
SELECT t.calendar_month_desc, SUM(s.amount_sold) AS dollars
FROM sales s, times t WHERE s.time_id = t.time_id
GROUP BY t.calendar_month_desc;
```

我们假设在典型的一个月中，商店的销售笔数约为一百万。因此，该物化聚合视图已经预先计算了每个月售出金额的聚合结果。

请考虑以下查询，该查询要求按日历月汇总商店售出的金额：

```
SELECT t.calendar_month_desc, SUM(s.amount_sold)
FROM sales s, times t WHERE s.time_id = t.time_id
GROUP BY t.calendar_month_desc;
```

在没有上述物化视图和查询重写功能的情况下，Oracle Database 必须直接访问 `sales` 表，并计算售出金额的总和来返回结果。这需要从 `sales` 表中读取数百万行，由于磁盘访问的原因，这必然会增加查询的响应时间。查询中的连接也会进一步减慢查询响应速度，因为需要在数百万行上计算连接。

在存在物化视图 `cal_month_sales_mv` 的情况下，查询重写会将上述查询透明地重写为以下查询：

```
SELECT calendar_month, dollars
FROM cal_month_sales_mv;
```

由于物化视图 `cal_month_sales_mv` 中只有几十行且没有连接，Oracle Database 会立即返回结果。

## 星型转换（star transformation）

星型转换（star transformation）是一种优化器转换，可避免对星型模式（star schema）中的事实表（fact table）进行全表扫描。

### 关于星型模式

星型模式将数据划分为事实（fact）和维度（dimension）。

事实是事件（例如销售）的度量值，通常是数字。维度是标识事实的类别，例如日期、地点和产品。

事实表具有由模式中维度表的主键构成的复合键。维度表充当查找表或参考表，使您能够选择用于约束查询的值。

示意图通常显示一个居中的事实表，其与维度表之间用线条相连，呈现出星型的外观。下图将 `sales` 显示为事实表，将 `products`、`times`、`customers` 和 `channels` 显示为维度表。

图 5-1 星型模式

![alt=图 5-1 的说明如下](../.img/tgsql_dwhsg007.gif)  
[“图 5-1 星型模式”的说明](img_text/dwhsg007.zh.md)

[雪花模式](glossary.zh.md)是一种维度表引用其他表的星型模式。[雪暴模式](glossary.zh.md)是多个雪花模式的组合。

> 另请参阅：
> 
> [Oracle Database Data Warehousing Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DWHSG9069)（Oracle 数据库数据仓库指南），了解有关星型模式的更多信息

### 星型转换的目的

在事实表和维度表的连接中，星型转换可以避免对事实表进行全扫描。

星型转换仅获取与约束维度行相连接的相关事实行，从而提高性能。在某些情况下，查询对维度表的其他列具有限制性过滤条件。过滤条件的组合可以大幅减少数据库从事实表处理的数据集。

### 星型转换的工作原理

星型转换会添加与约束维度对应的子查询谓词，称为位图半连接谓词（bitmap semijoin predicate）。

当事实连接列上存在索引时，优化器会执行该转换。通过对子查询提供的键值执行位图 `AND` 和 `OR` 操作，数据库只需从事实表中检索相关行。如果维度表上的谓词过滤掉了大量数据，那么该转换可能比对事实表进行全扫描更高效。

在数据库从事实表中检索到相关行之后，数据库可能需要使用原始谓词将这些行与维度表重新连接。当满足以下条件时，数据库可以省去与维度表的回连（join back）：

-   维度表上的所有谓词都是半连接子查询谓词的一部分。
    
-   从子查询中选择的列是唯一的。
    
-   维度列不在 `SELECT` 列表、`GROUP BY` 子句等中。
    

### 星型转换的控制

`STAR_TRANSFORMATION_ENABLED` 初始化参数控制星型转换。

此参数可以取以下值：

-   `true`
    
    优化器通过自动识别事实表和约束维度表来执行星型转换。只有当转换后计划的成本低于其他备选方案时，优化器才会执行星型转换。此外，只要物化（materialization）能够提高性能，优化器就会自动尝试临时表转换（请参阅“[临时表转换：场景](query-transformations.zh.md)”）。
    
-   `false`（默认值）
    
    优化器不执行星型转换。
    
-   `TEMP_DISABLE`
    
    此值与 `true` 相同，区别仅在于优化器不会尝试临时表转换。
    

> 另请参阅：
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10213)（Oracle 数据库参考），了解 `STAR_TRANSFORMATION_ENABLED` 初始化参数的相关信息

### 星型转换：场景

此场景演示了星型查询的星型转换。

示例 5-5 星型查询

以下查询查找 1999 年第一季度（Q1）和第二季度（Q2）加利福尼亚州所有城市的 Internet 销售总额：

```
SELECT c.cust_city, 
       t.calendar_quarter_desc, 
       SUM(s.amount_sold) sales_amount
FROM   sales s, 
       times t, 
       customers c, 
       channels ch
WHERE  s.time_id = t.time_id
AND    s.cust_id = c.cust_id
AND    s.channel_id = ch.channel_id
AND    c.cust_state_province = 'CA'
AND    ch.channel_desc = 'Internet'
AND    t.calendar_quarter_desc IN ('1999-01','1999-02')
GROUP BY c.cust_city, t.calendar_quarter_desc;
```

示例输出如下：

```
CUST_CITY                      CALENDA SALES_AMOUNT
----------------------------- ------- ------------
Montara                        1999-02      1618.01
Pala                           1999-01      3263.93
Cloverdale                     1999-01        52.64
Cloverdale                     1999-02       266.28
. . .
```

在此示例中，`sales` 是事实表，其他表是维度表。`sales` 表为每笔产品销售包含一行，因此它可能包含数十亿条销售记录。但是，在指定的季度中，只有少数产品通过 Internet 销售给加利福尼亚州的客户。

示例 5-6 星型转换

此示例显示了对 [示例 5-5](query-transformations.zh.md) 中查询的星型转换。该转换避免了对 `sales` 的全表扫描。

```
SELECT c.cust_city, t.calendar_quarter_desc, SUM(s.amount_sold) sales_amount
FROM   sales s, times t, customers c
WHERE  s.time_id = t.time_id
AND    s.cust_id = c.cust_id
AND    c.cust_state_province = 'CA'
AND    t.calendar_quarter_desc IN ('1999-01','1999-02')
AND    s.time_id IN ( SELECT time_id
                      FROM   times 
                      WHERE  calendar_quarter_desc IN('1999-01','1999-02') )
AND    s.cust_id IN ( SELECT cust_id
                      FROM   customers
                      WHERE  cust_state_province='CA' )
AND    s.channel_id IN ( SELECT channel_id  
                         FROM   channels 
                         WHERE  channel_desc = 'Internet' )
GROUP BY c.cust_city, t.calendar_quarter_desc;
```

示例 5-7 星型转换的部分执行计划

此示例显示 [示例 5-6](query-transformations.zh.md) 中星型转换的执行计划的编辑版本。

第 26 行显示 `sales` 表采用索引访问路径而非全表扫描。对于 `channels`（第 14 行）、`times`（第 19 行）和 `customers`（第 24 行）子查询产生的每个键值，数据库都会从 `sales` 事实表的索引中检索一个位图（第 15、20、25 行）。

位图中的每一位对应于事实表中的一行。当子查询中的键值与事实表行中的值相同时，该位被置位。例如，在位图 `101000...` 中（省略号表示其余行的值为 `0`），事实表的第 1 行和第 3 行具有与子查询匹配的键值。

第 12、17 和 22 行中的操作会遍历子查询中的键并检索相应的位图。在 [示例 5-6](query-transformations.zh.md) 中，`customers` 子查询查找州或省为 `CA` 的客户 ID。假设位图 `101000...` 对应于来自 `customers` 表子查询的客户 ID 键值 `103515`。同时假设 `customers` 子查询产生键值 `103516` 及其位图 `010000...`，这意味着 `sales` 中只有第 2 行具有与子查询匹配的键值。

数据库对每个子查询的位图执行合并（使用 `OR` 运算符）（第 11、16、21 行）。在我们的 `customers` 示例中，数据库合并两个位图后，为 `customers` 子查询生成一个位图 `111000...`：

```
101000...   # bitmap corresponding to key 103515
010000...   # bitmap corresponding to key 103516
---------
111000...   # result of OR operation
```

在第 10 行，数据库对合并后的位图应用 `AND` 运算符。假设数据库执行完所有 `OR` 操作后，`channels` 的结果位图为 `100000...`。如果数据库对该位图与 `customers` 子查询的位图执行 `AND` 操作，则结果如下：

```
100000...   # channels bitmap after all OR operations performed
111000...   # customers bitmap after all OR operations performed
---------
100000...   # bitmap result of AND operation for channels and customers
```

在第 9 行，数据库生成最终位图对应的 rowid。数据库使用 rowid 从 `sales` 事实表中检索行（第 26 行）。在我们的示例中，数据库只生成一个 rowid，它对应于第一行，因此只获取一行，而不是扫描整个 `sales` 表。

```
---------------------------------------------------------------------------
| Id  | Operation                         | Name
---------------------------------------------------------------------------
|   0 | SELECT STATEMENT                  |    
|   1 |  HASH GROUP BY                    | 
|*  2 |   HASH JOIN                       |
|*  3 |    TABLE ACCESS FULL              | CUSTOMERS
|*  4 |    HASH JOIN                      | 
|*  5 |     TABLE ACCESS FULL             | TIMES 
|   6 |     VIEW                          | VW_ST_B1772830 
|   7 |      NESTED LOOPS                 | 
|   8 |       PARTITION RANGE SUBQUERY    |  
|   9 |        BITMAP CONVERSION TO ROWIDS|  
|  10 |         BITMAP AND                |
|  11 |          BITMAP MERGE             | 
|  12 |           BITMAP KEY ITERATION    | 
|  13 |            BUFFER SORT            |
|* 14 |             TABLE ACCESS FULL     | CHANNELS 
|* 15 |            BITMAP INDEX RANGE SCAN| SALES_CHANNEL_BIX 
|  16 |          BITMAP MERGE             | 
|  17 |           BITMAP KEY ITERATION    |
|  18 |            BUFFER SORT            |
|* 19 |             TABLE ACCESS FULL     | TIMES 
|* 20 |            BITMAP INDEX RANGE SCAN| SALES_TIME_BIX
|  21 |          BITMAP MERGE             |
|  22 |           BITMAP KEY ITERATION    | 
|  23 |            BUFFER SORT            | 
|* 24 |             TABLE ACCESS FULL     | CUSTOMERS 
|* 25 |            BITMAP INDEX RANGE SCAN| SALES_CUST_BIX 
|  26 |       TABLE ACCESS BY USER ROWID  | SALES
---------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------

   2 - access("ITEM_1"="C"."CUST_ID")
   3 - filter("C"."CUST_STATE_PROVINCE"='CA')
   4 - access("ITEM_2"="T"."TIME_ID")
   5 - filter(("T"."CALENDAR_QUARTER_DESC"='1999-01' 
               OR "T"."CALENDAR_QUARTER_DESC"='1999-02'))
  14 - filter("CH"."CHANNEL_DESC"='Internet')
  15 - access("S"."CHANNEL_ID"="CH"."CHANNEL_ID")
  19 - filter(("T"."CALENDAR_QUARTER_DESC"='1999-01' 
               OR "T"."CALENDAR_QUARTER_DESC"='1999-02'))
  20 - access("S"."TIME_ID"="T"."TIME_ID")
  24 - filter("C"."CUST_STATE_PROVINCE"='CA')
  25 - access("S"."CUST_ID"="C"."CUST_ID")

Note
-----
   - star transformation used for this statement
```

### 临时表转换：场景

在前面场景中，优化器（optimizer）不会将 `channels` 表连接回 `sales` 表，因为该表在外部没有被引用，而且 `channel_id` 是唯一的。

但是，如果优化器无法消除连接回（join back），那么数据库会将子查询结果存储在临时表（temporary table）中，以避免为位图键（bitmap key）生成和连接回而重新扫描维度表（dimension table）。此外，如果查询以并行方式运行，那么数据库会物化（materialize）结果，这样每个并行执行服务器都可以从临时表中选择结果，而不必再次执行子查询。

示例 5-8 使用临时表的星型转换（Star Transformation）

在本示例中，数据库将 `customers` 上的子查询结果物化到临时表中：

```
SELECT t1.c1 cust_city, t.calendar_quarter_desc calendar_quarter_desc, 
       SUM(s.amount_sold) sales_amount
FROM   sales s, sh.times t, sys_temp_0fd9d6621_e7e24 t1 
WHERE  s.time_id=t.time_id
AND    s.cust_id=t1.c0
AND    (t.calendar_quarter_desc='1999-q1' OR t.calendar_quarter_desc='1999-q2')
AND    s.cust_id IN    ( SELECT t1.c0 
                         FROM   sys_temp_0fd9d6621_e7e24 t1 )
AND    s.channel_id IN ( SELECT ch.channel_id 
                         FROM   channels ch
                         WHERE  ch.channel_desc='internet' )
AND    s.time_id IN    ( SELECT t.time_id
                         FROM   times t
                         WHERE  t.calendar_quarter_desc='1999-q1'
                         OR     t.calendar_quarter_desc='1999-q2' )
GROUP BY t1.c1, t.calendar_quarter_desc
```

优化器用临时表 `sys_temp_0fd9d6621_e7e24` 替换 `customers` 表，并将对 `cust_id` 和 `cust_city` 列的引用替换为临时表中相应的列。数据库创建的临时表包含两列：`(c0 NUMBER, c1 VARCHAR2(30))`。这两列分别对应于 `customers` 表的 `cust_id` 和 `cust_city`。数据库在前一个查询执行开始时执行以下查询来填充（populate）临时表：

```
SELECT c.cust_id, c.cust_city FROM customers WHERE c.cust_state_province = 'CA'
```

示例 5-9 使用临时表的星型转换的部分执行计划

以下示例显示了 [示例 5-8](query-transformations.zh.md) 中查询的执行计划的编辑版本：

```
---------------------------------------------------------------------------
| Id  | Operation                          | Name
---------------------------------------------------------------------------
|   0 | SELECT STATEMENT                   |
|   1 |  TEMP TABLE TRANSFORMATION         |
|   2 |   LOAD AS SELECT                   |
|*  3 |    TABLE ACCESS FULL               | CUSTOMERS
|   4 |   HASH GROUP BY                    | 
|*  5 |    HASH JOIN                       | 
|   6 |     TABLE ACCESS FULL              | SYS_TEMP_0FD9D6613_C716F
|*  7 |     HASH JOIN                      | 
|*  8 |      TABLE ACCESS FULL             | TIMES 
|   9 |      VIEW                          | VW_ST_A3F94988 
|  10 |       NESTED LOOPS                 | 
|  11 |        PARTITION RANGE SUBQUERY    | 
|  12 |         BITMAP CONVERSION TO ROWIDS| 
|  13 |          BITMAP AND                | 
|  14 |           BITMAP MERGE             | 
|  15 |            BITMAP KEY ITERATION    |  
|  16 |             BUFFER SORT            |  
|* 17 |              TABLE ACCESS FULL     | CHANNELS 
|* 18 |             BITMAP INDEX RANGE SCAN| SALES_CHANNEL_BIX 
|  19 |           BITMAP MERGE             |  
|  20 |            BITMAP KEY ITERATION    | 
|  21 |             BUFFER SORT            |  
|* 22 |              TABLE ACCESS FULL     | TIMES 
|* 23 |             BITMAP INDEX RANGE SCAN| SALES_TIME_BIX 
|  24 |           BITMAP MERGE             |  
|  25 |            BITMAP KEY ITERATION    |  
|  26 |             BUFFER SORT            | 
|  27 |              TABLE ACCESS FULL     | SYS_TEMP_0FD9D6613_C716F 
|* 28 |             BITMAP INDEX RANGE SCAN| SALES_CUST_BIX 
|  29 |        TABLE ACCESS BY USER ROWID  | SALES 
---------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
 
   3 - filter("C"."CUST_STATE_PROVINCE"='CA')
   5 - access("ITEM_1"="C0")
   7 - access("ITEM_2"="T"."TIME_ID")
   8 - filter(("T"."CALENDAR_QUARTER_DESC"='1999-01' OR 
               "T"."CALENDAR_QUARTER_DESC"='1999-02'))
  17 - filter("CH"."CHANNEL_DESC"='Internet')
  18 - access("S"."CHANNEL_ID"="CH"."CHANNEL_ID")
  22 - filter(("T"."CALENDAR_QUARTER_DESC"='1999-01' OR 
               "T"."CALENDAR_QUARTER_DESC"='1999-02'))
  23 - access("S"."TIME_ID"="T"."TIME_ID")
  28 - access("S"."CUST_ID"="C0")
```

计划的第 1、2 和 3 行将 `customers` 子查询物化到临时表中。在第 6 行中，数据库扫描临时表（而不是子查询），以便从事实表（fact table）构建位图。第 27 行扫描临时表以进行连接回，而不是扫描 `customers` 表。数据库无需在临时表上应用针对 `customers` 的过滤条件，因为该过滤条件在物化临时表时已经应用。

## 内存聚合（In-Memory Aggregation，VECTOR GROUP BY）

内存聚合的关键优化在于在扫描的同时进行聚合。

为了优化涉及聚合以及从单个大表到多个小表的连接的查询块（例如典型的星型查询中），该转换使用 `KEY VECTOR` 和 `VECTOR GROUP BY` 操作。这些操作使用高效的内存数组进行连接和聚合，当底层表是内存列式表（in-memory columnar table）时尤其有效。

> 另请参阅：
> 
> [Oracle Database In-Memory 指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=INMEM-GUID-2C4FA6C6-3DA8-4CEA-9EF0-294396D15077)，了解有关内存聚合的更多信息

## 游标持续时间临时表（Cursor-Duration Temporary Tables）

为了物化查询的中间结果，Oracle Database 可能会在查询编译期间在内存中隐式创建**游标持续时间临时表（cursor-duration temporary table）**。

### 游标持续时间临时表的目的

复杂查询有时会多次处理同一个查询块，这会产生不必要的性能开销。

为避免这种情况，Oracle Database 可以自动为查询结果创建临时表，并在游标（cursor）的持续期间将其存储在内存中。对于诸如 `WITH` 子句查询、星型转换和分组集（grouping sets）等复杂操作，此优化增强了重复使用的子查询的中间结果的物化。通过这种方式，游标持续时间临时表提高了性能并优化了 I/O（输入/输出）。

### 游标持续时间临时表的工作原理

游标持续时间临时表的定义驻留在内存中。该表定义与游标相关联，并且仅对执行该游标的会话可见。

使用游标持续时间临时表时，数据库执行以下步骤：

1.  选择使用游标持续时间临时表的计划
    
2.  使用唯一名称创建临时表
    
3.  重写查询以引用临时表
    
4.  将数据加载到内存中，直到没有剩余内存为止，在这种情况下会在磁盘上创建临时段
    
5.  执行查询，从临时表返回数据
    
6.  截断该表，释放内存和磁盘上的所有临时段
    

> 注：
> 
> 只要游标在内存中，游标持续时间临时表的元数据（metadata）就保留在内存中。该元数据不存储在数据字典（data dictionary）中，这意味着无法通过数据字典视图查看它。您不能显式删除该元数据。

前面的场景依赖于内存的可用性。对于串行查询（serial query），临时表使用程序全局区（PGA）内存。

游标持续时间临时表的实现与排序类似。如果没有更多可用内存，那么数据库会将数据写入临时段。对于游标持续时间临时表，区别如下：

-   数据库在查询结束时释放内存和临时段，而不是在[行源（row source）](glossary.zh.md)不再活动时。
    
-   内存中的数据会保留在内存中，这与排序不同，排序中的数据可以在内存和临时段之间移动。
    

当数据库使用游标持续时间临时表时，执行计划中会出现关键字 `CURSOR DURATION MEMORY`。

### 游标持续时间临时表：示例

重复相同子查询的 `WITH` 查询有时可以从游标持续时间临时表中获益。

以下查询使用 `WITH` 子句创建三个子查询块：

```
WITH 
  q1 AS (SELECT department_id, SUM(salary) sum_sal FROM hr.employees GROUP BY department_id),
  q2 AS (SELECT * FROM q1),
  q3 AS (SELECT department_id, sum_sal FROM q1)
SELECT * FROM q1
UNION ALL
SELECT * FROM q2
UNION ALL
SELECT * FROM q3;
```

以下示例计划显示了该转换：

```
SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR(FORMAT=>'BASIC +ROWS +COST'));

PLAN_TABLE_OUTPUT
-------------------------------------------------------------------------------------------
| Id | Operation                                 | Name                 |Rows |Cost (%CPU)|
-------------------------------------------------------------------------------------------
|  0 | SELECT STATEMENT                          |                           |    |6 (100)|
|  1 |  TEMP TABLE TRANSFORMATION                |                           |    |       |
|  2 |   LOAD AS SELECT (CURSOR DURATION MEMORY) | SYS_TEMP_0FD9D6606_1AE004 |    |       |
|  3 |    HASH GROUP BY                          |                           | 11 | 3 (34)|
|  4 |     TABLE ACCESS FULL                     | EMPLOYEES                 |107 | 2 (0) |
|  5 |   UNION-ALL                               |                           |    |       |
|  6 |    VIEW                                   |                           | 11 | 2 (0) |
|  7 |     TABLE ACCESS FULL                     | SYS_TEMP_0FD9D6606_1AE004 | 11 | 2 (0) |
|  8 |    VIEW                                   |                           | 11 | 2 (0) |
|  9 |     TABLE ACCESS FULL                     | SYS_TEMP_0FD9D6606_1AE004 | 11 | 2 (0) |
| 10 |    VIEW                                   |                           | 11 | 2 (0) |
| 11 |     TABLE ACCESS FULL                     | SYS_TEMP_0FD9D6606_1AE004 | 11 | 2 (0) |
-------------------------------------------------------------------------------------------
```

在上述计划中，步骤 1 中的 `TEMP TABLE TRANSFORMATION` 表示数据库使用游标持续时间临时表来执行该查询。步骤 2 中的 `CURSOR DURATION MEMORY` 关键字表示数据库在内存可用的情况下使用内存存储 `SYS_TEMP_0FD9D6606_1AE004` 的结果。如果内存不可用，那么数据库会将临时数据写入磁盘。

## 表扩展（Table Expansion）

在**表扩展（table expansion）**中，优化器生成的计划对分区表中以读取为主（read-mostly）的部分使用索引，但不对表中活动的部分使用索引。

### 表扩展的目的

基于索引的计划可以提高性能，但索引维护会产生开销。在许多数据库中，DML（数据操纵语言）只影响一小部分数据。

表扩展对高更新率的表使用基于索引的计划。您可以只在以读取为主的数据上创建索引，从而消除活动数据上的索引开销。通过这种方式，表扩展在避免索引维护的同时提高了性能。

### 表扩展的工作原理

表分区（partitioning）使表扩展成为可能。

如果分区表上存在本地索引（local index），那么优化器可以将该索引标记为对特定分区不可用（unusable）。实际上，某些分区没有索引。

在表扩展中，优化器将查询转换为 `UNION ALL` 语句，其中一些子查询访问已索引的分区，而其他子查询访问未索引的分区。优化器可以为某个分区选择可用的最高效访问方法，而不管该方法是否对该查询访问的所有分区都存在。

优化器并不总是选择表扩展：

-   表扩展是基于成本（cost-based）的。
    
    虽然数据库在 `UNION ALL` 的所有分支中只访问扩展表的每个分区一次，但数据库与扩展表连接的任何表都会在每个分支中被访问。
    
-   语义问题可能会使扩展无效。
    
    例如，出现在外连接（outer join）右侧的表不适合进行表扩展。
    

您可以使用 `EXPAND_TABLE` 提示（hint）控制表扩展。该提示会覆盖基于成本的决策，但不会覆盖语义检查。

> 另请参阅：
> 
> -   "[使用提示影响优化器（Influencing the Optimizer with Hints）](influencing-the-optimizer.zh.md)"
>     
> -   [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF00219)，了解有关 SQL 提示的更多信息

### 表扩展：场景

优化器根据查询中出现的谓词（predicate）跟踪必须从每个表访问哪些分区。分区裁剪（partition pruning）使优化器能够使用表扩展生成更优的计划。

假设

本场景假设如下：

-   您希望对 `sh.sales` 表运行星型查询，该表按 `time_id` 列进行了范围分区（range-partitioned）。
    
-   您希望禁用特定分区上的索引，以查看表扩展的好处。
    

要使用表扩展：

1.  以 `sh` 用户身份登录数据库。
    
2.  运行以下查询：
    
    ```
    SELECT * 
    FROM   sales 
    WHERE  time_id >= TO_DATE('2000-01-01 00:00:00', 'SYYYY-MM-DD HH24:MI:SS') 
    AND    prod_id = 38;
    ```
    
3.  通过查询 `DBMS_XPLAN` 解释计划：
    
    ```
    SET LINESIZE 150
    SET PAGESIZE 0
    SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR(format => 'BASIC,PARTITION'));
    ```
    
    如下列计划中的 `Pstart` 和 `Pstop` 列所示，优化器根据过滤条件确定只需访问表中 28 个分区中的 16 个分区：
    
    ```
    Plan hash value: 3087065703
    
    ------------------------------------------------------------------------
    |Id| Operation                                  | Name    |Pstart|Pstop|
    ------------------------------------------------------------------------
    | 0| SELECT STATEMENT                           |              |  |    |
    | 1|  PARTITION RANGE ITERATOR                  |              |13| 28 |
    | 2|   TABLE ACCESS BY LOCAL INDEX ROWID BATCHED| SALES        |13| 28 |
    | 3|    BITMAP CONVERSION TO ROWIDS             |              |  |    |
    |*4|     BITMAP INDEX SINGLE VALUE              |SALES_PROD_BIX|13| 28 |
    ------------------------------------------------------------------------
     
    Predicate Information (identified by operation id):
    ---------------------------------------------------
     
       4 - access("PROD_ID"=38)
    ```
    
    在优化器确定要访问的分区之后，它会考虑在所有那些分区上均可用的任何索引。在上面的计划中，优化器选择使用 `sales_prod_bix` 位图索引（bitmap index）。
    
4.  禁用 `sales` 表的 `SALES_1995` 分区上的索引：
    
    ```
    ALTER INDEX sales_prod_bix MODIFY PARTITION sales_1995 UNUSABLE;
    ```
    
    上述 DDL（数据定义语言）禁用了分区 1 上的索引，该分区包含 1996 年之前的所有销售数据。
    
    > 注：
    > 
    > 您可以通过查询 `USER_IND_PARTITIONS` 视图获取分区信息。
    
5.  再次执行 sales 查询，然后查询 `DBMS_XPLAN` 以获取计划。
    
    输出显示计划没有变化：
    
    ```
    Plan hash value: 3087065703
    
    ------------------------------------------------------------------------
    |Id| Operation                                  | Name     |Pstart|Pstop
    ------------------------------------------------------------------------
    | 0| SELECT STATEMENT                           |               |  |   |
    | 1|  PARTITION RANGE ITERATOR                  |               |13|28 |
    | 2|   TABLE ACCESS BY LOCAL INDEX ROWID BATCHED| SALES         |13|28 |
    | 3|    BITMAP CONVERSION TO ROWIDS             |               |  |   |
    |*4|     BITMAP INDEX SINGLE VALUE              | SALES_PROD_BIX|13|28 |
    ------------------------------------------------------------------------
     
    Predicate Information (identified by operation id):
    ---------------------------------------------------
     
       4 - access("PROD_ID"=38)
    ```
    
    计划没有变化，因为被禁用的索引分区与查询无关。如果查询访问的所有分区都已建立索引，那么数据库就可以使用该索引来回答查询。由于查询只访问分区 16 到 28，因此禁用分区 1 上的索引不会影响该计划。
    
6.  禁用查询需要访问的分区 28（`SALES_Q4_2003`）上的索引：
    
    ```
    ALTER INDEX sales_prod_bix MODIFY PARTITION sales_q4_2003 UNUSABLE;
    ALTER INDEX sales_time_bix MODIFY PARTITION sales_q4_2003 UNUSABLE;
    ```
    
    通过禁用查询确实需要访问的分区上的索引，该查询将无法再使用此索引（在没有表扩展的情况下）。
    
7.  使用 `DBMS_XPLAN` 查询计划。
    
    如下列计划所示，优化器不使用该索引：
    
    ```
    Plan hash value: 3087065703
     
    ------------------------------------------------------------------------
    | Id| Operation                              | Name        |Pstart|Pstop
    ------------------------------------------------------------------------
    | 0 | SELECT STATEMENT                       |                |   |    |
    | 1 |  PARTITION RANGE ITERATOR              |                |13 | 28 |
    |*2 |   TABLE ACCESS FULL                    | SALES          |13 | 28 |
    ------------------------------------------------------------------------
     
    Predicate Information (identified by operation id):
    ---------------------------------------------------
       2 - access("PROD_ID"=38)
    ```
    
    在前面的示例中，查询访问 16 个分区。其中 15 个分区有可用索引，但最后一个分区没有可用索引。由于优化器必须选择其中一种访问路径（access path），因此优化器无法在任何分区上使用该索引。
    
8.  启用表扩展后，优化器将原始查询重写如下：
    
    ```
    SELECT * 
    FROM   sales 
    WHERE  time_id >= TO_DATE('2000-01-01 00:00:00', 'SYYYY-MM-DD HH24:MI:SS') 
    AND    time_id <  TO_DATE('2003-10-01 00:00:00', 'SYYYY-MM-DD HH24:MI:SS')
    AND    prod_id = 38
    UNION ALL
    SELECT * 
    FROM   sales 
    WHERE  time_id >= TO_DATE('2003-10-01 00:00:00', 'SYYYY-MM-DD HH24:MI:SS') 
    AND    time_id < TO_DATE('2004-01-01 00:00:00', 'SYYYY-MM-DD HH24:MI:SS')
    AND    prod_id = 38;
    ```
    
    在前面的查询中，`UNION ALL` 中的第一个查询块访问已索引的分区，而第二个查询块访问未索引的分区。这两个子查询使优化器能够在第一个查询块中选择使用索引，如果这比对所有被访问的分区进行表扫描（table scan）更优的话。
    
9.  使用 `DBMS_XPLAN` 查询计划。
    
    计划如下所示：
    
    ```
    Plan hash value: 2120767686
     
    ------------------------------------------------------------------------
    |Id| Operation                                   |Name    |Pstart|Pstop|
    ------------------------------------------------------------------------
    | 0|SELECT STATEMENT                             |              |  |   |
    | 1| VIEW                                        |VW_TE_2       |  |   |
    | 2|  UNION-ALL                                  |              |  |   |
    | 3|   PARTITION RANGE ITERATOR                  |              |13| 27|
    | 4|    TABLE ACCESS BY LOCAL INDEX ROWID BATCHED|SALES         |13| 27|
    | 5|     BITMAP CONVERSION TO ROWIDS             |              |  |   |
    |*6|      BITMAP INDEX SINGLE VALUE              |SALES_PROD_BIX|13| 27|
    | 7|   PARTITION RANGE SINGLE                    |              |28| 28|
    |*8|    TABLE ACCESS FULL                        |SALES         |28| 28|
    ------------------------------------------------------------------------
     
    Predicate Information (identified by operation id):
    ---------------------------------------------------
     
       6 - access("PROD_ID"=38)
       8 - filter("PROD_ID"=38)
    ```
    
    如上列计划所示，优化器为两个查询块使用 `UNION ALL`（步骤 2）。优化器选择使用索引来访问第一个查询块中的分区 13 至 27（步骤 6）。由于分区 28 没有可用索引，优化器在第二个查询块中选择全表扫描（full table scan）（步骤 8）。
    

### 表扩展与星型转换：场景

星型转换使特定类型的查询能够避免访问大型事实表的大部分数据。

星型转换需要定义多个索引，而在频繁更新的表中，这些索引可能会产生开销。借助表扩展，您可以只在非活动分区上定义索引，这样优化器就可以只考虑对表中已被索引的部分进行星型转换。

假设

本场景假设如下：

-   您查询的是 "[星型转换：场景（Star Transformation: Scenario）](query-transformations.zh.md)"中使用的同一模式。
    
-   `sales` 表的最后一个分区正在被频繁更新，这对于按时间分区的表来说很常见。
    
-   您希望优化器利用表扩展。
    

要在星型查询中利用表扩展：

1.  按如下方式禁用最后一个分区上的索引：
    
    ```
    ALTER INDEX sales_channel_bix MODIFY PARTITION sales_q4_2003 UNUSABLE;
    ALTER INDEX sales_cust_bix MODIFY PARTITION sales_q4_2003 UNUSABLE;
    ```
    
2.  执行以下星型查询：
    
    ```
    SELECT t.calendar_quarter_desc, SUM(s.amount_sold) sales_amount 
    FROM   sales s, times t, customers c, channels ch
    WHERE  s.time_id = t.time_id 
    AND    s.cust_id = c.cust_id 
    AND    s.channel_id = ch.channel_id 
    AND    c.cust_state_province = 'CA' 
    AND    ch.channel_desc = 'Internet'
    AND    t.calendar_quarter_desc IN ('1999-01','1999-02') 
    GROUP BY t.calendar_quarter_desc;
    ```
    
3.  使用 `DBMS_XPLAN` 查询游标，其显示如下计划：
    
    ```
    ---------------------------------------------------------------------------
    |Id| Operation                          | Name            | Pstart| Pstop |
    ---------------------------------------------------------------------------
    | 0| SELECT STATEMENT                   |                 |       |       |
    | 1|  HASH GROUP BY                     |                 |       |       |
    | 2|   VIEW                             |VW_TE_14         |       |       |
    | 3|    UNION-ALL                       |                 |       |       |
    | 4|     HASH JOIN                      |                 |       |       |
    | 5|      TABLE ACCESS FULL             |TIMES            |       |       |
    | 6|      VIEW                          |VW_ST_1319B6D8   |       |       |
    | 7|       NESTED LOOPS                 |                 |       |       |
    | 8|        PARTITION RANGE SUBQUERY    |                 |KEY(SQ)|KEY(SQ)|
    | 9|         BITMAP CONVERSION TO ROWIDS|                 |       |       |
    |10|          BITMAP AND                |                 |       |       |
    |11|           BITMAP MERGE             |                 |       |       |
    |12|            BITMAP KEY ITERATION    |                 |       |       |
    |13|             BUFFER SORT            |                 |       |       |
    |14|              TABLE ACCESS FULL     |CHANNELS         |       |       |
    |15|             BITMAP INDEX RANGE SCAN|SALES_CHANNEL_BIX|KEY(SQ)|KEY(SQ)|
    |16|           BITMAP MERGE             |                 |       |       |
    |17|            BITMAP KEY ITERATION    |                 |       |       |
    |18|             BUFFER SORT            |                 |       |       |
    |19|              TABLE ACCESS FULL     |TIMES            |       |       |
    |20|             BITMAP INDEX RANGE SCAN|SALES_TIME_BIX   |KEY(SQ)|KEY(SQ)|
    |21|           BITMAP MERGE             |                 |       |       |
    |22|            BITMAP KEY ITERATION    |                 |       |       |
    |23|             BUFFER SORT            |                 |       |       |
    |24|              TABLE ACCESS FULL     |CUSTOMERS        |       |       |
    |25|             BITMAP INDEX RANGE SCAN|SALES_CUST_BIX   |KEY(SQ)|KEY(SQ)|
    |26|        TABLE ACCESS BY USER ROWID  |SALES            | ROWID | ROWID |
    |27|     NESTED LOOPS                   |                 |       |       |
    |28|      NESTED LOOPS                  |                 |       |       |
    |29|       NESTED LOOPS                 |                 |       |       |
    |30|        NESTED LOOPS                |                 |       |       |
    |31|         PARTITION RANGE SINGLE     |                 |    28 |    28 |
    |32|          TABLE ACCESS FULL         |SALES            |    28 |    28 |
    |33|         TABLE ACCESS BY INDEX ROWID|CHANNELS         |       |       |
    |34|          INDEX UNIQUE SCAN         |CHANNELS_PK      |       |       |
    |35|        TABLE ACCESS BY INDEX ROWID |CUSTOMERS        |       |       |
    |36|         INDEX UNIQUE SCAN          |CUSTOMERS_PK     |       |       |
    |37|       INDEX UNIQUE SCAN            |TIMES_PK         |       |       |
    |38|      TABLE ACCESS BY INDEX ROWID   |TIMES            |       |       |
    ---------------------------------------------------------------------------
    ```
    
    上述计划使用了表扩展。访问除最后一个分区以外的所有分区的 `UNION ALL` 分支使用了星型转换。由于分区 28 上的索引已被禁用，因此数据库使用全表扫描来访问最后一个分区。

## 连接因式分解（Join Factorization）

在称为**连接因式分解（join factorization）**的基于成本的转换中，优化器（optimizer）可以对 `UNION ALL` 查询各分支中的公共计算进行因式分解。

### 连接因式分解的目的

`UNION ALL` 查询在数据库应用中很常见，尤其是在数据集成应用中。

通常，`UNION ALL` 查询中的各分支会引用相同的基础表。如果没有连接因式分解，优化器会独立评估 `UNION ALL` 查询的每个分支，这会导致重复处理，包括数据访问和连接。连接因式分解转换可以在 `UNION ALL` 各分支之间共享公共计算。避免对大型基础表进行额外扫描可以带来巨大的性能提升。

### 连接因式分解的工作原理

连接因式分解可以对多个表以及来自两个以上 `UNION ALL` 分支的表进行因式分解。

连接因式分解最好通过示例来说明。

示例 5-10 UNION ALL 查询

以下查询展示了涉及四个表（`t1`、`t2`、`t3` 和 `t4`）以及两个 `UNION ALL` 分支的查询：

```
SELECT t1.c1, t2.c2
FROM   t1, t2, t3
WHERE  t1.c1 = t2.c1 
AND    t1.c1 > 1
AND    t2.c2 = 2
AND    t2.c2 = t3.c2 
UNION ALL
SELECT t1.c1, t2.c2
FROM   t1, t2, t4
WHERE  t1.c1 = t2.c1 
AND    t1.c1 > 1
AND    t2.c3 = t4.c3
```

在上述查询中，表 `t1` 出现在两个 `UNION ALL` 分支中，过滤谓词 `t1.c1 > 1` 和连接谓词 `t1.c1 = t2.c1` 也是如此。如果不进行任何转换，数据库必须对表 `t1` 执行两次扫描和过滤，每个分支各一次。

示例 5-11 因式分解后的查询

以下查询使用连接因式分解来转换[示例 5-10](query-transformations.zh.md)中的查询。

```
SELECT t1.c1, VW_JF_1.item_2
FROM   t1, (SELECT t2.c1 item_1, t2.c2 item_2
            FROM   t2, t3
            WHERE  t2.c2 = t3.c2 
            AND    t2.c2 = 2                 
            UNION ALL
            SELECT t2.c1 item_1, t2.c2 item_2
            FROM   t2, t4 
            WHERE  t2.c3 = t4.c3) VW_JF_1
WHERE  t1.c1 = VW_JF_1.item_1 
AND    t1.c1 > 1
```

在此情况下，由于表 `t1` 被因式分解，数据库只对 `t1` 执行一次表扫描和过滤。如果 `t1` 很大，那么这种因式分解可以避免两次扫描和过滤 `t1` 所带来的巨大性能开销。

> 注：
> 
> 如果 `UNION ALL` 查询中的分支使用了 `DISTINCT` 函数的子句，则连接因式分解不适用。

### 因式分解与连接顺序：场景

连接因式分解可以为连接顺序创造更多可能性。

示例 5-12 涉及五个表的查询

在以下查询中，视图 `V` 与[示例 5-10](query-transformations.zh.md)中的查询相同：

```
SELECT *
FROM   t5, (SELECT t1.c1, t2.c2
            FROM   t1, t2, t3
            WHERE  t1.c1 = t2.c1 
            AND    t1.c1 > 1 
            AND    t2.c2 = 2 
            AND    t2.c2 = t3.c2 
            UNION ALL
            SELECT t1.c1, t2.c2
            FROM   t1, t2, t4
            WHERE  t1.c1 = t2.c1 
            AND    t1.c1 > 1 
            AND    t2.c3 = t4.c3) V
WHERE  t5.c1 = V.c1
```

在连接因式分解之前，数据库必须先连接 `t1`、`t2` 和 `t3`，然后再与 `t5` 连接。

示例 5-13 从视图 V 中对 t1 进行因式分解

如果连接因式分解将 `t1` 从视图 `V` 中因式分解出来，如下面的查询所示，则数据库可以将 `t1` 与 `t5` 连接。：

```
SELECT *
FROM   t5, ( SELECT t1.c1, VW_JF_1.item_2
             FROM   t1, (SELECT t2.c1 item_1, t2.c2 item_2
                         FROM   t2, t3
                         WHERE  t2.c2 = t3.c2
                         AND    t2.c2 = 2
                         UNION ALL
                         SELECT t2.c1 item_1, t2.c2 item_2
                         FROM   t2, t4
                         WHERE  t2.c3 = t4.c3) VW_JF_1 
             WHERE  t1.c1 = VW_JF_1.item_1 
             AND    t1.c1 > 1 )
WHERE  t5.c1 = V.c1
```

上述查询转换开启了新的连接顺序。然而，连接因式分解会施加特定的连接顺序。例如，在上述查询中，表 `t2` 和 `t3` 出现在视图 `VW_JF_1` 中 `UNION ALL` 查询的第一个分支中。数据库必须先连接 `t2` 与 `t3`，然后才能与 `t1` 连接，而 `t1` 并未在 `VW_JF_1` 视图中定义。所施加的连接顺序不一定是最佳连接顺序。因此，优化器使用基于成本的转换框架来执行连接因式分解。优化器计算有连接因式分解和无连接因式分解的计划成本，然后选择成本最低的计划。

示例 5-14 移除视图定义后从视图 V 中对 t1 进行因式分解

以下查询与[示例 5-13](query-transformations.zh.md)中的查询相同，但移除了视图定义，以便更容易看出因式分解：

```
SELECT *
FROM   t5, (SELECT t1.c1, VW_JF_1.item_2
            FROM   t1, VW_JF_1
            WHERE  t1.c1 = VW_JF_1.item_1
            AND    t1.c1 > 1)
WHERE  t5.c1 = V.c1
```

### 外连接的因式分解：场景

数据库支持对外连接、反连接（antijoin）和半连接（semijoin）进行连接因式分解，但仅限于此类连接中的右侧表。

例如，连接因式分解可以通过对 `t2` 进行因式分解来转换以下 `UNION ALL` 查询：

```
SELECT t1.c2, t2.c2
FROM   t1, t2
WHERE  t1.c1 = t2.c1(+) 
AND    t1.c1 = 1
UNION ALL
SELECT t1.c2, t2.c2
FROM   t1, t2
WHERE  t1.c1 = t2.c1(+) 
AND    t1.c1 = 2
```

以下示例展示了该转换。表 `t2` 现在不再出现在子查询的 `UNION ALL` 分支中。

```
SELECT VW_JF_1.item_2, t2.c2
FROM   t2, (SELECT t1.c1 item_1, t1.c2 item_2
            FROM   t1
            WHERE  t1.c1 = 1
            UNION ALL
            SELECT t1.c1 item_1, t1.c2 item_2
            FROM   t1
            WHERE  t1.c1 = 2) VW_JF_1
WHERE  VW_JF_1.item_1 = t2.c1(+)
```
