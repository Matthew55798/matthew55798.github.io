### 位图转换为 ROWID（Bitmap Conversion to Rowid）

位图转换（bitmap conversion）在位图中的条目与表中的行之间进行转换。转换可以是从条目到行（`TO ROWID`），也可以是从行到条目（`FROM ROWID`）。

#### 优化器何时选择位图转换为 ROWID

每当优化器使用位图索引条目从表中检索行时，都会使用转换。

#### 位图转换为 ROWID 的工作原理

从概念上讲，位图可以表示为一张表。

例如，[表 8-4](optimizer-access-paths.zh.md) 将位图表示为一张以 `customers` 行号作为列、以 `cust_marital_status` 值作为行的表。[表 8-4](optimizer-access-paths.zh.md) 中的每个字段的值为 `1` 或 `0`，表示行中的一个列值。从概念上讲，位图转换使用一种内部算法，该算法表明："位图中的字段 F 对应于表中第 M 个块的第 N 行"，或"表中第 M 个块的第 N 行对应于位图中的字段 F"。

#### 位图转换为 ROWID：示例

在本示例中，优化器选择位图转换操作来满足使用范围谓词（range predicate）的查询。

对 `sh.customers` 表的查询选择所有出生于 1918 年之前的客户的姓名：

```
SELECT cust_last_name, cust_first_name
FROM   customers
WHERE  cust_year_of_birth < 1918;
```

以下计划表明，数据库使用范围扫描来查找所有小于 `1918` 的键值（步骤 3），将位图中的 `1` 值转换为 rowid（步骤 2），然后使用这些 rowid 从 `customers` 表中获取行（步骤 1）：

```
-------------------------------------------------------------------------------------------
|Id| Operation                           | Name             |Rows|Bytes|Cost(%CPU)| Time  |
-------------------------------------------------------------------------------------------
| 0| SELECT STATEMENT                    |                  |    |     |421 (100)|        |
| 1|  TABLE ACCESS BY INDEX ROWID BATCHED| CUSTOMERS        |3604|68476|421   (1)|00:00:01|
| 2|   BITMAP CONVERSION TO ROWIDS       |                  |    |     |         |        |
|*3|    BITMAP INDEX RANGE SCAN          | CUSTOMERS_YOB_BIX|    |     |         |        |
-------------------------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------
   3 - access("CUST_YEAR_OF_BIRTH"<1918)
       filter("CUST_YEAR_OF_BIRTH"<1918)
```

### 位图索引单值（Bitmap Index Single Value）

此类访问路径使用位图索引（bitmap index）查找单个键值。

#### 优化器何时考虑位图索引单值

当谓词包含等值运算符（equality operator）时，优化器会考虑此访问路径。

#### 位图索引单值的工作原理

查询扫描单个位图，查找包含 `1` 值的位置。数据库将 `1` 值转换为 rowid，然后使用这些 rowid 查找行。

数据库只需处理单个位图。例如，下表表示 `sh.customers.cust_marital_status` 列中 `widowed` 值的位图索引（分为两个位图片段）。为了满足对状态为 `widowed` 的客户的查询，数据库可以在 `widowed` 位图中搜索每个 `1` 值，并找到对应行的 rowid。

表 8-5 位图索引条目

| 列值 | 范围内起始 ROWID | 范围内结束 ROWID | 范围内第 1 行 | 范围内第 2 行 | 范围内第 3 行 | 范围内第 4 行 | 范围内第 5 行 | 范围内第 6 行 |
| ------------ | -------------------- | ------------------ | ---------------- | ---------------- | ---------------- | ---------------- | ---------------- | ---------------- |
| `widowed`    | `AAA ...`            | `CCC ...`          | 0                | 1                | 0                | 0                | 0                | 0                |
| `widowed`    | `DDD ...`            | `EEE ...`          | 1                | 0                | 1                | 0                | 1                | 1                |

#### 位图索引单值：示例

在本示例中，优化器选择位图索引单值操作来满足使用等值谓词的查询。

对 `sh.customers` 表的查询选择所有丧偶的客户：

```
SELECT * 
FROM   customers 
WHERE  cust_marital_status = 'Widowed';
```

以下计划表明，数据库读取 `customers` 位图索引中 `Widowed` 键的条目（步骤 3），将位图中的 `1` 值转换为 rowid（步骤 2），然后使用这些 rowid 从 `customers` 表中获取行（步骤 1）：

```
SQL_ID  ff5an2xsn086h, child number 0
-------------------------------------
SELECT * FROM customers WHERE cust_marital_status = 'Widowed'
 
Plan hash value: 2579015045
-------------------------------------------------------------------------------------------
|Id| Operation                          | Name               |Rows|Bytes|Cost (%CPU)| Time|
-------------------------------------------------------------------------------------------
| 0|SELECT STATEMENT                    |                     |    |    |412(100)|        |
| 1| TABLE ACCESS BY INDEX ROWID BATCHED|CUSTOMERS            |3461|638K|412  (2)|00:00:01|
| 2|  BITMAP CONVERSION TO ROWIDS       |                     |    |    |        |        |
|*3|   BITMAP INDEX SINGLE VALUE        |CUSTOMERS_MARITAL_BIX|    |    |        |        |
-------------------------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
 
   3 - access("CUST_MARITAL_STATUS"='Widowed')
```

### 位图索引范围扫描（Bitmap Index Range Scans）

此类访问路径使用位图索引查找一个值范围。

#### 优化器何时考虑位图索引范围扫描

当谓词选择一个值范围时，优化器会考虑此访问路径。

扫描中的范围可以在两侧都有边界，也可以在一侧或两侧无边界。优化器通常为选择性查询（selective queries）选择范围扫描。

> 另请参阅：
> 
> "[索引范围扫描（Index Range Scans）](optimizer-access-paths.zh.md)"

#### 位图索引范围扫描的工作原理

此扫描的工作原理与 B 树范围扫描（B-tree range scan）类似。

例如，下表表示 `sh.customers.cust_year_of_birth` 列的位图索引中的三个值。如果查询请求所有出生于 1917 年之前的客户，则数据库可以扫描此索引中低于 `1917` 的值，然后获取值为 `1` 的行的 rowid。

表 8-6 位图索引条目

| 列值 | 范围内起始 ROWID | 范围内结束 ROWID | 范围内第 1 行 | 范围内第 2 行 | 范围内第 3 行 | 范围内第 4 行 | 范围内第 5 行 | 范围内第 6 行 |
| ------------ | -------------------- | ------------------ | ---------------- | ---------------- | ---------------- | ---------------- | ---------------- | ---------------- |
| `1913`       | `AAA ...`            | `CCC ...`          | 0                | 0                | 0                | 0                | 0                | 1                |
| `1917`       | `AAA ...`            | `CCC ...`          | 1                | 0                | 1                | 1                | 1                | 0                |
| `1918`       | `AAA ...`            | `CCC ...`          | 0                | 1                | 0                | 0                | 0                | 0                |
| `1918`       | `DDD ...`            | `EEE ...`          | 1                | 0                | 1                | 0                | 1                | 1                |

> 另请参阅：
> 
> "[索引范围扫描（Index Range Scans）](optimizer-access-paths.zh.md)"

#### 位图索引范围扫描：示例

本示例使用范围扫描选择出生于某一年之前的客户。

对 `sh.customers` 表的查询选择出生于 1918 年之前的客户的姓名：

```
SELECT cust_last_name, cust_first_name
FROM   customers
WHERE  cust_year_of_birth < 1918
```

以下计划表明，数据库获取所有低于 `1918` 的 `cust_year_of_birth` 键的位图（步骤 3），将位图转换为 rowid（步骤 2），然后获取行（步骤 1）：

```
SQL_ID  672z2h9rawyjg, child number 0
-------------------------------------
SELECT cust_last_name, cust_first_name FROM   customers WHERE
cust_year_of_birth < 1918

Plan hash value: 4198466611
-------------------------------------------------------------------------------------------
|Id| Operation                           | Name             |Rows|Bytes|Cost(%CPU)|Time   |
-------------------------------------------------------------------------------------------
| 0| SELECT STATEMENT                    |                  |    |     |421 (100)|        |
| 1|  TABLE ACCESS BY INDEX ROWID BATCHED|CUSTOMERS         |3604|68476|421   (1)|00:00:01|
| 2|   BITMAP CONVERSION TO ROWIDS       |                  |    |     |         |        |
|*3|    BITMAP INDEX RANGE SCAN          |CUSTOMERS_YOB_BIX |    |     |         |        |
-------------------------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------
   3 - access("CUST_YEAR_OF_BIRTH"<1918)
       filter("CUST_YEAR_OF_BIRTH"<1918)
```

### 位图合并（Bitmap Merge）

此访问路径合并多个位图，并返回单个位图作为结果。

位图合并由执行计划中的 `BITMAP MERGE` 操作指示。

#### 优化器何时考虑位图合并

优化器通常使用位图合并来组合由位图索引范围扫描生成的位图。

#### 位图合并的工作原理

合并使用两个位图之间的布尔 `OR` 运算。生成的位图选择第一个位图中的所有行，以及后续每个位图中的所有行。

查询可能会选择所有出生于 1918 年之前的客户。以下示例显示了三个 `customers.cust_year_of_birth` 键（`1917`、`1916` 和 `1915`）的示例位图。如果任何位图中的任何位置为 `1`，则合并后的位图在同一位置为 `1`。否则，合并后的位图为 `0`。

```
1917     1 0 1 0 0 0 0 0 0 0 0 0 0 1
1916     0 1 0 0 0 0 0 0 0 0 0 0 0 0
1915     0 0 0 0 0 0 0 0 1 0 0 0 0 0
------------------------------------
merged:  1 1 1 0 0 0 0 0 1 0 0 0 0 1
```

合并后位图中的 `1` 值对应于包含值 `1915`、`1916` 或 `1917` 的行。

#### 位图合并：示例

本示例说明数据库如何合并位图以优化使用范围谓词的查询。

对 `sh.customers` 表的查询选择出生于 1918 年之前的女性客户的姓名：

```
SELECT cust_last_name, cust_first_name
FROM   customers
WHERE  cust_gender = 'F'
AND    cust_year_of_birth < 1918
```

以下计划表明，数据库获取所有低于 `1918` 的 `cust_year_of_birth` 键的位图（步骤 6），然后使用 `OR` 逻辑合并这些位图以创建单个位图（步骤 5）。数据库获取 `cust_gender` 键 `F` 的单个位图（步骤 4），然后对这两个位图执行 `AND` 运算。结果是包含所请求行 `1` 值的单个位图（步骤 3）。

```
SQL_ID  1xf59h179zdg2, child number 0
-------------------------------------
select cust_last_name, cust_first_name from customers where cust_gender
= 'F' and cust_year_of_birth < 1918

Plan hash value: 49820847
-------------------------------------------------------------------------------------------
|Id| Operation                          | Name               |Rows|Bytes|Cost(%CPU)|Time  |
-------------------------------------------------------------------------------------------
| 0|SELECT STATEMENT                    |                    |    |     |288(100)|        |
| 1| TABLE ACCESS BY INDEX ROWID BATCHED|CUSTOMERS           |1802|37842|288  (1)|00:00:01|
| 2|  BITMAP CONVERSION TO ROWIDS       |                    |    |     |        |        |
| 3|   BITMAP AND                       |                    |    |     |        |        |
|*4|    BITMAP INDEX SINGLE VALUE       |CUSTOMERS_GENDER_BIX|    |     |        |        |
| 5|    BITMAP MERGE                    |                    |    |     |        |        |
|*6|     BITMAP INDEX RANGE SCAN        |CUSTOMERS_YOB_BIX   |    |     |        |        |
-------------------------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------
   4 - access("CUST_GENDER"='F')
   6 - access("CUST_YEAR_OF_BIRTH"<1918)
       filter("CUST_YEAR_OF_BIRTH"<1918)
```

## 表簇访问路径（Table Cluster Access Paths）

**表簇（table cluster）** 是一组共享公共列并在相同块中存储相关数据的表。当表被聚簇时，单个数据块可以包含来自多个表的行。

> 另请参阅：
> 
> [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT608) 以获取表簇的概述

### 簇扫描（Cluster Scans）

**索引簇（index cluster）** 是使用索引定位数据的表簇。

簇索引（cluster index）是建立在簇键上的 B 树索引。[簇扫描（cluster scan）](glossary.zh.md) 从存储在索引簇中的表中检索具有相同簇键值的所有行。

#### 优化器何时考虑簇扫描

当查询访问索引簇中的表时，数据库会考虑簇扫描。

#### 簇扫描的工作原理

在索引簇中，数据库将具有相同簇键值的所有行存储在同一个数据块中。

例如，如果 `hr.employees2` 和 `hr.departments2` 表被聚簇在 `emp_dept_cluster` 中，并且簇键为 `department_id`，则数据库会将部门 `10` 的所有员工存储在同一个块中，将部门 `20` 的所有员工存储在同一个块中，依此类推。

B 树簇索引将簇键值与包含数据的块的数据库块地址（DBA）关联起来。例如，键 `30` 的索引条目显示包含部门 `30` 员工行的块的地址：

```
30,AADAAAA9d
```

当用户请求簇中的行时，数据库会扫描索引以获取包含这些行的块的 DBA。然后，Oracle Database 根据这些 DBA 定位行。

#### 簇扫描：示例

本示例将 `employees` 和 `departments` 表按 `department_id` 列聚簇，然后查询簇中单个部门的数据。

以用户 `hr` 身份，您可以按如下方式创建表簇、簇索引以及簇中的表：

```
CREATE CLUSTER employees_departments_cluster
   (department_id NUMBER(4)) SIZE 512;

CREATE INDEX idx_emp_dept_cluster
   ON CLUSTER employees_departments_cluster;

CREATE TABLE employees2
   CLUSTER employees_departments_cluster (department_id)
   AS SELECT * FROM employees;
 CREATE TABLE departments2
   CLUSTER employees_departments_cluster (department_id)
   AS SELECT * FROM departments;
```

您可以按如下方式查询部门 `30` 的员工：

```
SELECT * 
FROM   employees2 
WHERE  department_id = 30;
```

为了执行扫描，Oracle Database 首先通过扫描簇索引获取描述部门 30 的行的 rowid（步骤 2）。然后，Oracle Database 使用此 rowid 定位 `employees2` 中的行（步骤 1）。

```
SQL_ID  b7xk1jzuwdc6t, child number 0
-------------------------------------
SELECT * FROM employees2 WHERE department_id = 30

Plan hash value: 49826199

---------------------------------------------------------------------------
|Id| Operation            | Name               |Rows|Bytes|Cost(%CPU)|Time|
---------------------------------------------------------------------------
| 0| SELECT STATEMENT     |                    |   |    | 2 (100)|        |
| 1|  TABLE ACCESS CLUSTER| EMPLOYEES2         | 6 |798 | 2   (0)|00:00:01|
|*2|   INDEX UNIQUE SCAN  |IDX_EMP_DEPT_CLUSTER| 1 |    | 1   (0)|00:00:01|
---------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------

   2 - access("DEPARTMENT_ID"=30)
```

> 另请参阅：
> 
> [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT-GUID-CC31365B-83B0-4E09-A047-BF1B79AC887A) 以了解索引簇

### 哈希扫描（Hash Scans）

**哈希簇（hash cluster）** 类似于索引簇，不同之处在于索引键被替换为哈希函数（hash function）。不存在单独的簇索引。

在哈希簇中，数据即索引。数据库使用[哈希扫描（hash scan）](glossary.zh.md) 基于哈希值在哈希簇中定位行。

#### 优化器何时考虑哈希扫描

当查询访问哈希簇中的表时，数据库会考虑哈希扫描。

#### 哈希扫描的工作原理

在哈希簇中，具有相同哈希值的所有行存储在同一个数据块中。

为了对簇执行哈希扫描，Oracle Database 首先将哈希函数应用于语句指定的簇键值，从而获得哈希值。然后，Oracle Database 扫描包含具有此哈希值的行的数据块。

#### 哈希扫描：示例

本示例将 `employees` 和 `departments` 表按 `department_id` 列进行哈希，然后查询簇中单个部门的数据。

您可以按如下方式创建哈希簇以及簇中的表：

```
CREATE CLUSTER employees_departments_cluster
   (department_id NUMBER(4)) SIZE 8192 HASHKEYS 100;
 
CREATE TABLE employees2
   CLUSTER employees_departments_cluster (department_id) 
   AS SELECT * FROM employees;
 
CREATE TABLE departments2 
   CLUSTER employees_departments_cluster (department_id) 
   AS SELECT * FROM departments;
```

您可以按如下方式查询部门 `30` 的员工：

```
SELECT *
FROM   employees2
WHERE  department_id = 30
```

为了执行哈希扫描，Oracle Database 首先将哈希函数应用于键值 `30` 以获得哈希值，然后使用此哈希值扫描数据块并检索行（步骤 1）。

```
SQL_ID  919x7hyyxr6p4, child number 0
-------------------------------------
SELECT * FROM employees2 WHERE department_id = 30

Plan hash value: 2399378016

----------------------------------------------------------------
| Id  | Operation         | Name       | Rows  | Bytes | Cost  |
----------------------------------------------------------------
|   0 | SELECT STATEMENT  |            |       |       |     1 |
|*  1 |  TABLE ACCESS HASH| EMPLOYEES2 |    10 |  1330 |       |
----------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------

   1 - access("DEPARTMENT_ID"=30)
```

> 另请参阅：
> 
> [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT609) 以了解哈希簇
