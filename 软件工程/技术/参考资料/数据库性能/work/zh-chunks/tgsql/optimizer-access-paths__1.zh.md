## B-Tree 索引访问路径

**索引（index）**是一种可选结构，与表或表簇相关联，有时可以加快数据访问速度。

通过在表的一个或多个列上创建索引，在某些情况下您可以检索表中少量随机分布的行。索引是减少磁盘 I/O（输入/输出）的多种手段之一。

> 另请参阅：
> 
> -   [《Oracle Database Concepts》](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT1170)，了解索引概述
>     
> -   [《Oracle Database Administrator's Guide》](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN016)，详细了解自动和手动索引创建

### 关于 B-Tree 索引访问

B-tree（平衡树，balanced trees 的简称）是最常见的数据库索引类型。

[B-tree 索引](glossary.zh.md)是一种按值排序并划分为多个范围的列表。通过将键与一行或一个行范围相关联，B-tree 可以为范围广泛的查询（包括精确匹配和范围搜索）提供出色的检索性能。

#### B-Tree 索引结构

B-tree 索引包含两种类型的块：用于搜索的分支块和存储值的叶块。

下图说明了 B-tree 索引的逻辑结构。分支块存储在两个键之间做出分支决策所需的最小键前缀。叶块包含每个已索引的数据值以及用于定位实际行的相应 rowid。每个索引条目按 (key, rowid) 排序。叶块是双向链接的。

图 8-3 B-Tree 索引结构

![alt=以下是图 8-3 的说明](.img/tgsql_cncpt244.gif)  
[“图 8-3 B-Tree 索引结构”的说明](img_text/cncpt244.zh.md)

#### 索引存储方式对索引扫描的影响

位图索引块（bitmap index block）可以出现在索引段中的任意位置。

[图 8-3](optimizer-access-paths.zh.md) 显示了彼此相邻的叶块。例如，`1-10` 块紧邻 `11-19` 块之前。这种顺序说明了连接索引条目的链接列表。但是，索引块在索引段内不必按顺序存储。例如，`246-250` 块可以出现在段中的任意位置，包括直接位于 `1-10` 块之前。因此，有序索引扫描必须执行单块 I/O。数据库必须先读取一个索引块，以确定接下来必须读取哪个索引块。

索引块主体以堆（heap）的形式存储索引条目，就像表行一样。例如，如果值 `10` 首先插入表中，则键为 `10` 的索引条目可能会插入到索引块的底部。如果接下来将 `0` 插入表中，则键为 `0` 的索引条目可能会插入到条目 `10` 的上方。因此，块主体中的索引条目不是按键顺序存储的。但是，在索引块内，行头按键顺序存储记录。例如，行头中的第一条记录指向键为 `0` 的索引条目，依此类推，直到指向键为 `10` 的索引条目的记录。因此，索引扫描可以读取行头以确定范围扫描的开始和结束位置，从而无需读取块中的每个条目。

> 另请参阅：
> 
> [《Oracle Database Concepts》](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT89223)，了解索引块

#### 唯一索引和非唯一索引

在非唯一索引中，数据库将 rowid 作为额外列追加到键中，从而存储 rowid。该条目会添加一个长度字节，以使键唯一。

例如，[图 8-3](optimizer-access-paths.zh.md) 所示的非唯一索引中的第一个索引键是 `0,rowid` 对，而不只是 `0`。数据库先按索引键值对数据进行排序，然后按 rowid 升序排序。例如，条目按如下方式排序：

```
0,AAAPvCAAFAAAAFaAAa
0,AAAPvCAAFAAAAFaAAg
0,AAAPvCAAFAAAAFaAAl
2,AAAPvCAAFAAAAFaAAm
```

在唯一索引中，索引键不包含 rowid。数据库仅按索引键值对数据进行排序，例如 `0`、`1`、`2` 等。

> 另请参阅：
> 
> [《Oracle Database Concepts》](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT1157)，了解唯一索引和非唯一索引概述

#### B-Tree 索引与 Null 值

B-tree 索引从不存储完全为 null 的键，这一点对于优化器（optimizer）如何选择访问路径非常重要。此规则的一个后果是，单列 B-tree 索引从不存储 null 值。

下面通过一个示例来说明。`hr.employees` 表在 `employee_id` 列上有主键索引，在 `department_id` 列上有唯一索引。`department_id` 列可以包含 null 值，因此它是可为 null 的列，但 `employee_id` 列不能包含 null 值。

```
SQL> SELECT COUNT(*) FROM employees WHERE department_id IS NULL;
 
  COUNT(*)
----------
         1
 
SQL> SELECT COUNT(*) FROM employees WHERE employee_id IS NULL;
 
  COUNT(*)
----------
         0
```

以下示例显示，优化器为查询 `hr.employees` 中所有部门 ID 选择了全表扫描。优化器无法使用 `employees.department_id` 上的索引，因为无法保证该索引包含表中每一行的条目。

```
SQL> EXPLAIN PLAN FOR SELECT department_id FROM employees;
 
Explained.
 
SQL> SELECT PLAN_TABLE_OUTPUT FROM TABLE(DBMS_XPLAN.DISPLAY());
 
PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------
Plan hash value: 3476115102
 
---------------------------------------------------------------------------
|Id | Operation         | Name      | Rows| Bytes | Cost (%CPU)| Time     |
---------------------------------------------------------------------------
| 0 | SELECT STATEMENT  |           | 107 |   321 |     2   (0)| 00:00:01 |
| 1 |  TABLE ACCESS FULL| EMPLOYEES | 107 |   321 |     2   (0)| 00:00:01 |
---------------------------------------------------------------------------
```

以下示例显示，优化器可以对特定部门 ID 的查询使用 `department_id` 上的索引，因为所有非 null 行都已建立索引。

```
SQL> EXPLAIN PLAN FOR SELECT department_id FROM employees WHERE department_id=10;
 
Explained.
 
SQL> SELECT PLAN_TABLE_OUTPUT FROM TABLE(DBMS_XPLAN.DISPLAY());
 
PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------
Plan hash value: 67425611
 
---------------------------------------------------------------------------
|Id| Operation        | Name              |Rows|Bytes|Cost (%CPU)| Time   |
---------------------------------------------------------------------------
| 0| SELECT STATEMENT |                   | 1 |   3 |   1   (0)| 00:0 0:01|
|*1|  INDEX RANGE SCAN| EMP_DEPARTMENT_IX | 1 |   3 |   1   (0)| 00:0 0:01|
---------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
   1 - access("DEPARTMENT_ID"=10)
```

以下示例显示，当谓词排除 null 值时，优化器会选择索引扫描：

```
SQL> EXPLAIN PLAN FOR SELECT department_id FROM employees 
WHERE department_id IS NOT NULL;

Explained.

SQL> SELECT PLAN_TABLE_OUTPUT FROM TABLE(DBMS_XPLAN.DISPLAY());
 
PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------
Plan hash value: 1590637672
 
---------------------------------------------------------------------------
| Id| Operation        | Name              |Rows|Bytes| Cost (%CPU)| Time |
---------------------------------------------------------------------------
| 0| SELECT STATEMENT |                   |106| 318 |   1   (0)| 00:0 0:01|
|*1|  INDEX FULL SCAN | EMP_DEPARTMENT_IX |106| 318 |   1   (0)| 00:0 0:01|
---------------------------------------------------------------------------

Predicate Information (identified by operation id): 
   1 - filter("DEPARTMENT_ID" IS NOT NULL)
```

### 索引唯一扫描（Index Unique Scan）

**索引唯一扫描（index unique scan）**最多返回 1 个 rowid。

#### 优化器何时考虑索引唯一扫描

索引唯一扫描需要等值谓词。

具体而言，仅当查询谓词使用等值运算符（例如 `WHERE prod_id=10`）引用唯一索引键中的所有列时，数据库才会执行唯一扫描。

仅凭唯一约束或主键约束本身不足以产生索引唯一扫描，因为该列上可能已存在非唯一索引。请考虑以下示例，该示例创建了 `t_table` 表，然后在 `numcol` 上创建非唯一索引：

```
SQL> CREATE TABLE t_table(numcol INT);
SQL> CREATE INDEX t_table_idx ON t_table(numcol);
SQL> SELECT UNIQUENESS FROM USER_INDEXES WHERE INDEX_NAME = 'T_TABLE_IDX';

UNIQUENES
---------
NONUNIQUE
```

以下代码在带有非唯一索引的列上创建主键约束，结果是执行索引范围扫描而不是索引唯一扫描：

```
SQL> ALTER TABLE t_table ADD CONSTRAINT t_table_pk PRIMARY KEY(numcol);
SQL> SET AUTOTRACE TRACEONLY EXPLAIN
SQL> SELECT * FROM t_table WHERE numcol = 1;
 
Execution Plan
----------------------------------------------------------
Plan hash value: 868081059
 
---------------------------------------------------------------------------
| Id | Operation        | Name        |Rows  |Bytes |Cost (%CPU)|Time     |
---------------------------------------------------------------------------
|  0 | SELECT STATEMENT |             |    1 |   13 |    1   (0)|00:00:01 |
|* 1 |  INDEX RANGE SCAN| T_TABLE_IDX |    1 |   13 |    1   (0)|00:00:01 |
---------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
    1 - access("NUMCOL"=1)
```

您可以使用 `INDEX(``alias index_name``)` 提示（hint）指定要使用的索引，但不能指定特定类型的索引访问路径。

> 另请参阅：
> 
> -   [《Oracle Database Concepts》](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT010)，了解有关索引结构的更多详细信息，以及 B-tree 搜索方式的详细信息
>     
> -   [《Oracle Database SQL Language Reference》](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF50409)，详细了解 `INDEX` 提示

#### 索引唯一扫描的工作原理

该扫描按顺序在索引中搜索指定的键。索引唯一扫描在找到第一条记录后立即停止处理，因为不可能存在第二条记录。数据库从索引条目中获取 rowid，然后检索该 rowid 所指定的行。

下图说明了索引唯一扫描。该语句请求 `prod_id` 列中产品 ID 为 `19` 的记录，该列具有主键索引。

图 8-4 索引唯一扫描

![alt=以下是图 8-4 的说明](.img/tgsql_cncpt372.png)  
[“图 8-4 索引唯一扫描”的说明](img_text/cncpt372.zh.md)

#### 索引唯一扫描：示例

此示例使用唯一扫描从 `products` 表中检索一行。

以下语句查询 `sh.products` 表中产品 `19` 的记录：

```
SELECT * 
FROM   sh.products 
WHERE  prod_id = 19;
```

由于 `products.prod_id` 列上存在主键索引，并且 `WHERE` 子句使用等值运算符引用了所有列，因此优化器选择唯一扫描：

```
SQL_ID  3ptq5tsd5vb3d, child number 0
-------------------------------------
select * from sh.products where prod_id = 19
 
Plan hash value: 4047888317
 
---------------------------------------------------------------------------
| Id| Operation                   | Name   |Rows|Bytes|Cost (%CPU)|Time   |
---------------------------------------------------------------------------
|  0| SELECT STATEMENT            |             |  |     |1 (100)|        |
|  1|  TABLE ACCESS BY INDEX ROWID| PRODUCTS    |1 | 173 |1   (0)|00:00:01|
|* 2|   INDEX UNIQUE SCAN         | PRODUCTS_PK |1 |     |0   (0)|        |
---------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
 
   2 - access("PROD_ID"=19)
```

### 索引范围扫描（Index Range Scan）

**索引范围扫描（index range scan）**是对值进行的有序扫描。

扫描中的范围可以两侧都有边界，也可以一侧或两侧无边界。对于具有高[选择率（selectivity）](glossary.zh.md)的查询，优化器通常会选择范围扫描。

默认情况下，数据库按升序存储索引，并按相同顺序扫描索引。例如，谓词为 `department_id >= 20` 的查询使用范围扫描返回按索引键 `20`、`30`、`40` 等排序的行。如果多个索引条目具有相同的键，则数据库按 rowid 升序返回这些条目，因此 `0,AAAPvCAAFAAAAFaAAa` 后面是 `0,AAAPvCAAFAAAAFaAAg`，依此类推。

[索引范围扫描降序（index range scan descending）](glossary.zh.md)与索引范围扫描相同，只是数据库按降序返回行。通常，当按降序对数据进行排序，或查找小于指定值的值时，数据库会使用降序扫描。

#### 优化器何时考虑索引范围扫描

对于索引范围扫描，索引键必须可能有多个值。

具体而言，优化器在以下情况下会考虑索引范围扫描：

-   在条件中指定了索引的一个或多个前导列。
    
    条件指定一个或多个表达式与逻辑（布尔）运算符的组合，并返回 `TRUE`、`FALSE` 或 `UNKNOWN` 值。条件的示例包括：
    
    -   `department_id = :id`
        
    -   `department_id < :id`
        
    -   `department_id > :id`
        
    -   上述用于索引前导列的条件进行 `AND` 组合，例如 `department_id > :low AND department_id < :hi`。
        
        > 注：
        > 
        > 要让优化器考虑范围扫描，`col1 LIKE '%ASD'` 形式的通配符搜索不得处于前导位置。
        
-   索引键可能有 0 个、1 个或多个值。
    

> 提示：
> 
> 如果您需要已排序的数据，请使用 `ORDER` `BY` 子句，而不要依赖索引。如果索引可以满足 `ORDER` `BY` 子句，则优化器会使用此选项，从而避免排序。

当索引可以满足 `ORDER BY DESCENDING` 子句时，优化器会考虑索引范围扫描降序。

如果优化器选择了全表扫描或另一个索引，则可能需要使用提示来强制采用此访问路径。`INDEX(``tbl_alias` `ix_name``)` 和 `INDEX_DESC(``tbl_alias` `ix_name``)` 提示指示优化器使用特定索引。

> 另请参阅：
> 
> [《Oracle Database SQL Language Reference》](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF50405)，详细了解 `INDEX` 和 `INDEX_DESC` 提示

#### 索引范围扫描的工作原理

在索引范围扫描期间，Oracle Database 从根（root）到分支（branch）推进。

通常，扫描算法如下：

1.  读取根块。
    
2.  读取分支块。
    
3.  交替执行以下步骤，直到检索完所有数据：
    
    1.  读取叶块以获取 rowid。
        
    2.  读取表块以检索行。
        
    
    > 注：
    > 
    > 在某些情况下，索引扫描会读取一组索引块，对 rowid 进行排序，然后读取一组表块。
    

因此，为了扫描索引，数据库会在叶块之间向后或向前移动。例如，扫描 20 到 40 之间的 ID 时，会定位第一个叶块，该叶块具有最低的键值且键值大于或等于 20。扫描沿叶节点的链接列表水平进行，直到找到大于 40 的值，然后停止。

下图说明了使用升序的索引范围扫描。某条语句请求 `department_id` 列中值为 `20` 的 `employees` 记录，该列具有非唯一索引。在此示例中，部门 `20` 存在 2 个索引条目。

图 8-5 索引范围扫描

![alt=以下是图 8-5 的说明](.img/tgsql_cncpt373.png)  
[“图 8-5 索引范围扫描”的说明](img_text/cncpt373.zh.md)

#### 索引范围扫描：示例

此示例使用索引范围扫描从 `employees` 表中检索一组值。

以下语句查询部门 `20` 中工资大于 `1000` 的员工的记录：

```
SELECT * 
FROM   employees 
WHERE  department_id = 20
AND    salary > 1000;
```

上述查询的基数（cardinality）较低（返回的行数很少），因此该查询使用 `department_id` 列上的索引。数据库扫描索引，从 employees 表中获取记录，然后对这些获取的记录应用 `salary > 1000` 过滤器以生成结果。

```
SQL_ID  brt5abvbxw9tq, child number 0
-------------------------------------
SELECT * FROM   employees WHERE  department_id = 20 AND    salary > 1000
 
Plan hash value: 2799965532
 
-------------------------------------------------------------------------------------------
|Id | Operation                           | Name             |Rows|Bytes|Cost(%CPU)| Time |
-------------------------------------------------------------------------------------------
| 0 | SELECT STATEMENT                    |                  |    |     | 2 (100)|        |
|*1 |  TABLE ACCESS BY INDEX ROWID BATCHED| EMPLOYEES        |  2 | 138 | 2   (0)|00:00:01|
|*2 |   INDEX RANGE SCAN                  | EMP_DEPARTMENT_IX|  2 |     | 1   (0)|00:00:01|
-------------------------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
 
   1 - filter("SALARY">1000)
   2 - access("DEPARTMENT_ID"=20)
```

#### 索引范围扫描降序：示例

此示例使用索引按排序顺序从 `employees` 表中检索行。

以下语句按降序查询部门 `20` 中员工的记录：

```
SELECT *
FROM   employees
WHERE  department_id < 20
ORDER BY department_id DESC;
```

上述查询的基数较低，因此该查询使用 `department_id` 列上的索引。

```
SQL_ID  8182ndfj1ttj6, child number 0
-------------------------------------
SELECT * FROM employees WHERE department_id<20 ORDER BY department_id DESC
 
Plan hash value: 1681890450
---------------------------------------------------------------------------
|Id| Operation                    | Name      |Rows|Bytes|Cost(%CPU)|Time |
---------------------------------------------------------------------------
| 0| SELECT STATEMENT             |                 | |   |2(100)|        |
| 1|  TABLE ACCESS BY INDEX ROWID |EMPLOYEES        |2|138|2  (0)|00:00:01|
|*2|   INDEX RANGE SCAN DESCENDING|EMP_DEPARTMENT_IX|2|   |1  (0)|00:00:01|
---------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
 
   2 - access("DEPARTMENT_ID"<20)
```

数据库定位第一个包含最高键值（小于或等于 `20`）的索引叶块。然后，扫描沿叶节点的链接列表水平向左进行。数据库从每个索引条目中获取 rowid，然后检索该 rowid 所指定的行。

### 索引全扫描（Index Full Scan）

**索引全扫描（index full scan）**按顺序读取整个索引。由于索引中的数据按索引键排序，因此索引全扫描可以省去单独的排序操作。

#### 优化器何时考虑索引全扫描

优化器会在多种情况下考虑索引全扫描。

这些情况包括：

-   谓词引用了索引中的某一列。此列不必是前导列。
    
-   未指定谓词，但满足以下所有条件：
    
    -   表中的所有列以及查询中的所有列都在索引中。
        
    -   至少有一个已索引的列不为 null。
        
-   查询包含对已索引的非空列执行 `ORDER BY`。
    

#### 索引全扫描的工作原理

数据库读取根块，然后沿索引的左侧向下导航（如果执行降序全扫描，则为右侧），直到到达叶块。

数据库到达叶块后，扫描按排序顺序在索引底部逐块进行。数据库使用单块 I/O 而不是多块 I/O。

下图说明了索引全扫描。某条语句请求按 `department_id` 排序的 `departments` 记录。

图 8-6 索引全扫描

![alt=以下是图 8-6 的说明](.img/tgsql_cncpt374.png)  
[“图 8-6 索引全扫描”的说明](img_text/cncpt374.zh.md)

#### 索引全扫描：示例

此示例使用索引全扫描来满足带 `ORDER BY` 子句的查询。

以下语句按部门 ID 的顺序查询部门的 ID 和名称：

```
SELECT department_id, department_name
FROM   departments
ORDER BY department_id;
```

以下计划显示优化器选择了索引全扫描：

```
SQL_ID  94t4a20h8what, child number 0
-------------------------------------
select department_id, department_name from departments order by department_id

Plan hash value: 4179022242

------------------------------------------------------------------------
|Id | Operation                 | Name     |Rows|Bytes|Cost(%CPU)|Time |
------------------------------------------------------------------------
|0| SELECT STATEMENT            |            |   |   |2 (100)|         |
|1|  TABLE ACCESS BY INDEX ROWID|DEPARTMENTS |27 |432|2   (0)|00:00:01 |
|2|   INDEX FULL SCAN           |DEPT_ID_PK  |27 |   |1   (0)|00:00:01 |
------------------------------------------------------------------------
```

数据库定位第一个索引叶块，然后沿叶节点的链接列表水平向右进行。对于每个索引条目，数据库从条目中获取 rowid，然后检索该 rowid 所指定的表行。由于索引按 `department_id` 排序，数据库省去了对检索到的行进行排序的单独操作。
