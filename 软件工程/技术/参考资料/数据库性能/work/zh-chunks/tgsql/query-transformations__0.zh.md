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
