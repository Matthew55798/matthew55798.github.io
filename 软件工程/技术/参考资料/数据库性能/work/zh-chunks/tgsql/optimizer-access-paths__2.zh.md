### 索引快速全扫描（Index Fast Full Scans）

**索引快速全扫描（index fast full scan）** 按索引块在磁盘上的存储顺序（而非排序顺序）读取这些索引块。此类扫描不使用索引来探测表，而是读取索引本身而不是表，本质上是将索引当作表来使用。

#### 优化器何时考虑索引快速全扫描

当查询只访问索引中的属性时，优化器会考虑使用此类扫描。

> 说明：
> 
> 与全扫描不同，快速全扫描无法消除排序操作，因为它不是按顺序读取索引的。

`INDEX_FFS(table_name index_name)` 提示（hint）可强制使用快速全索引扫描。

> 另请参阅：
> 
> 有关 `INDEX` 提示的更多信息，请参见 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF50409)

#### 索引快速全扫描的工作原理

数据库使用多块 I/O（multiblock I/O）读取根块以及所有的叶块和分支块。数据库忽略分支块和根块，只读取叶块上的索引条目。

#### 索引快速全扫描：示例

本示例在优化器提示（hint）的作用下使用了快速全索引扫描。

以下语句按部门 ID 的顺序查询部门的 ID 和名称：

```
SELECT /*+ INDEX_FFS(departments dept_id_pk) */ COUNT(*)
FROM   departments;
```

以下计划显示优化器选择了快速全索引扫描：

```
SQL_ID  fu0k5nvx7sftm, child number 0
-------------------------------------
select /*+ index_ffs(departments dept_id_pk) */ count(*) from departments

Plan hash value: 3940160378
--------------------------------------------------------------------------
| Id | Operation             | Name       | Rows  |Cost (%CPU)| Time     |
--------------------------------------------------------------------------
|  0 | SELECT STATEMENT      |            |       |    2 (100)|          |
|  1 |  SORT AGGREGATE       |            |     1 |           |          |
|  2 |   INDEX FAST FULL SCAN| DEPT_ID_PK |    27 |    2   (0)| 00:00:01 |
--------------------------------------------------------------------------
```

### 索引跳跃扫描（Index Skip Scans）

当复合索引（composite index）的首列被“跳过”或未在查询中指定时，就会发生**索引跳跃扫描（index skip scan）**。

> 另请参阅：
> 
> [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT88842)

#### 优化器何时考虑索引跳跃扫描

通常，跳跃扫描索引块比扫描表块更快，也比执行全索引扫描更快。

当满足以下条件时，优化器会考虑使用跳跃扫描：

-   复合索引的前导列（leading column）未在查询谓词中指定。
    
    例如，查询谓词未引用 `cust_gender` 列，而复合索引键为 `(cust_gender,cust_email)`。
    
-   索引的非前导键（nonleading key）中存在许多非重复值（distinct value），而前导键中的非重复值相对较少。
    
    例如，如果复合索引键为 `(cust_gender,cust_email)`，那么 `cust_gender` 列只有两个非重复值，而 `cust_email` 列则有数千个。
    

#### 索引跳跃扫描的工作原理

索引跳跃扫描在逻辑上将复合索引拆分为更小的子索引。

索引前导列中非重复值的数量决定了逻辑子索引的数量。该数量越低，优化器必须创建的逻辑子索引就越少，扫描也就越高效。扫描会分别读取每个逻辑索引，并“跳过”不满足非前导列过滤条件的索引块。

#### 索引跳跃扫描：示例

本示例使用索引跳跃扫描来满足对 `sh.customers` 表的查询。

`customers` 表包含一个 `cust_gender` 列，其值为 `M` 或 `F`。以用户 `sh` 身份登录数据库后，按如下方式在列（`cust_gender, cust_email`）上创建复合索引：

```
CREATE INDEX cust_gender_email_ix
  ON sh.customers (cust_gender, cust_email);
```

从概念上讲，索引的一部分可能如下所示，其中性别值 `F` 或 `M` 位于索引的前导边（leading edge）。

```
F,Wolf@company.example.com,rowid
F,Wolsey@company.example.com,rowid
F,Wood@company.example.com,rowid
F,Woodman@company.example.com,rowid
F,Yang@company.example.com,rowid
F,Zimmerman@company.example.com,rowid
M,Abbassi@company.example.com,rowid
M,Abbey@company.example.com,rowid
```

你针对 `sh.customers` 表中的某个客户运行以下查询：

```
SELECT * 
FROM   sh.customers 
WHERE  cust_email = 'Abbey@company.example.com';
```

即使 `WHERE` 子句中未指定 `cust_gender`，数据库也可以对 `customers_gender_email` 索引使用跳跃扫描。在示例索引中，前导列 `cust_gender` 有两个可能的值：`F` 和 `M`。数据库在逻辑上将索引拆分为两个。其中一个子索引的键为 `F`，条目形式如下：

```
F,Wolf@company.example.com,rowid
F,Wolsey@company.example.com,rowid
F,Wood@company.example.com,rowid
F,Woodman@company.example.com,rowid
F,Yang@company.example.com,rowid
F,Zimmerman@company.example.com,rowid
```

第二个子索引的键为 `M`，条目形式如下：

```
M,Abbassi@company.example.com,rowid
M,Abbey@company.example.com,rowid
```

在搜索电子邮件为 `Abbey@company.example.com` 的客户记录时，数据库首先搜索前导值为 `F` 的子索引，然后搜索前导值为 `M` 的子索引。从概念上讲，数据库按如下方式处理该查询：

```
( SELECT * 
  FROM   sh.customers 
  WHERE  cust_gender = 'F' 
  AND    cust_email = 'Abbey@company.example.com' )
UNION ALL
( SELECT * 
  FROM   sh.customers 
  WHERE  cust_gender = 'M'
  AND    cust_email = 'Abbey@company.example.com' )
```

该查询的计划如下：

```
SQL_ID  d7a6xurcnx2dj, child number 0
-------------------------------------
SELECT * FROM   sh.customers WHERE  cust_email = 'Abbey@company.example.com'
 
Plan hash value: 797907791
 
-----------------------------------------------------------------------------------------
|Id| Operation                          | Name               |Rows|Bytes|Cost(%CPU)|Time|
-----------------------------------------------------------------------------------------
| 0|SELECT STATEMENT                    |                      |  |    |10(100)|        |
| 1| TABLE ACCESS BY INDEX ROWID BATCHED| CUSTOMERS            |33|6237|  10(0)|00:00:01|
|*2|  INDEX SKIP SCAN                   | CUST_GENDER_EMAIL_IX |33|    |   4(0)|00:00:01|
-----------------------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
 
   2 - access("CUST_EMAIL"='Abbey@company.example.com')
       filter("CUST_EMAIL"='Abbey@company.example.com')
```

> 另请参阅：
> 
> 有关跳跃扫描的更多信息，请参见 [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT88842)

### 索引连接扫描（Index Join Scans）

索引连接扫描（index join scan）是对多个索引进行哈希连接，这些索引共同返回查询所请求的所有列。由于所有数据都从索引中检索，因此数据库无需访问表。

#### 优化器何时考虑索引连接扫描

在某些情况下，避免访问表是最具成本效益的选择。

在以下情况下，优化器会考虑使用索引连接：

-   对多个索引进行哈希连接即可检索查询所请求的所有数据，而无需访问表。
    
-   从表中检索行的成本高于不检索表行而只读取索引的成本。索引连接通常代价较高。例如，在扫描两个索引并将它们连接时，通常选择选择性最高的索引，然后探测表，成本会更低。
    

可以使用 `INDEX_JOIN(table_name)` 提示（hint）来指定索引连接。

> 另请参阅：
> 
> [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF50408)

#### 索引连接扫描的工作原理

索引连接涉及扫描多个索引，然后对这些扫描所获得的 rowid 执行哈希连接，以返回相应的行。

在索引连接扫描中，始终避免访问表。例如，对单个表上的两个索引进行连接的过程如下：

1.  扫描第一个索引以检索 rowid。
    
2.  扫描第二个索引以检索 rowid。
    
3.  按 rowid 执行哈希连接以获取行。
    

#### 索引连接扫描：示例

本示例查询姓氏以 `A` 开头的员工的姓氏和电子邮件，并指定使用索引连接。

```
SELECT /*+ INDEX_JOIN(employees) */ last_name, email
FROM   employees
WHERE  last_name like 'A%';
```

在 `(last_name,first_name)` 和 `email` 列上分别存在索引。`emp_name_ix` 索引的一部分可能如下所示：

```
Banda,Amit,AAAVgdAALAAAABSABD
Bates,Elizabeth,AAAVgdAALAAAABSABI
Bell,Sarah,AAAVgdAALAAAABSABc
Bernstein,David,AAAVgdAALAAAABSAAz
Bissot,Laura,AAAVgdAALAAAABSAAd
Bloom,Harrison,AAAVgdAALAAAABSABF
Bull,Alexis,AAAVgdAALAAAABSABV
```

`emp_email_uk` 索引的前一部分可能如下所示：

```
ABANDA,AAAVgdAALAAAABSABD
ABULL,AAAVgdAALAAAABSABV
ACABRIO,AAAVgdAALAAAABSABX
AERRAZUR,AAAVgdAALAAAABSAAv
AFRIPP,AAAVgdAALAAAABSAAV
AHUNOLD,AAAVgdAALAAAABSAAD
AHUTTON,AAAVgdAALAAAABSABL
```

以下示例使用 `DBMS_XPLAN.DISPLAY_CURSOR` 函数检索计划。数据库检索 `emp_email_uk` 索引中的所有 rowid，然后检索 `emp_name_ix` 索引中姓氏以 `A` 开头的行的 rowid。数据库使用哈希连接在这两组 rowid 中查找匹配项。例如，rowid `AAAVgdAALAAAABSABD` 同时出现在两组 rowid 中，因此数据库会探测 `employees` 表以查找与此 rowid 对应的记录。

示例 8-4 索引连接扫描

```
SQL_ID  d2djchyc9hmrz, child number 0
-------------------------------------
SELECT /*+ INDEX_JOIN(employees) */ last_name, email FROM   employees
WHERE  last_name like 'A%'

Plan hash value: 3719800892
-------------------------------------------------------------------------------------------
| Id  | Operation              | Name             | Rows  | Bytes | Cost (%CPU)| Time     |
-------------------------------------------------------------------------------------------
|   0 | SELECT STATEMENT       |                  |       |       |     3 (100)|          |
|*  1 |  VIEW                  | index$_join$_001 |     3 |    48 |     3  (34)| 00:00:01 |
|*  2 |   HASH JOIN            |                  |       |       |            |          |
|*  3 |    INDEX RANGE SCAN    | EMP_NAME_IX      |     3 |    48 |     1   (0)| 00:00:01 |
|   4 |    INDEX FAST FULL SCAN| EMP_EMAIL_UK     |     3 |    48 |     1   (0)| 00:00:01 |
-------------------------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------
   1 - filter("LAST_NAME" LIKE 'A%')
   2 - access(ROWID=ROWID)
   3 - access("LAST_NAME" LIKE 'A%')
```

## 位图索引访问路径（Bitmap Index Access Paths）

位图索引（bitmap index）将索引数据与 rowid 范围（rowid range）组合在一起。

### 关于位图索引访问

在传统的 B 树（B-tree）索引中，一个索引条目指向一行。而在位图索引中，键是索引数据与 rowid 范围的组合。

数据库为每个索引键至少存储一个位图（bitmap）。位图中的每个值（一系列 `1` 和 `0` 值）指向 rowid 范围内的某一行。因此，在位图索引中，一个索引条目指向一组行，而不是单一行。

#### 位图索引与 B 树索引之间的差异

位图索引使用的键与 B 树索引不同，但以 B 树结构存储。

下表显示了不同类型索引条目之间的差异。

表 8-3 B 树和位图的索引条目

| 索引条目      | 键                                    | 数据   | 示例                                                                                                                                                                                                           |
| ---------------- | -------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 唯一 B 树    | 仅索引数据                      | Rowid  | 在 `employees.employee_id` 列上的索引条目中，员工 ID `101` 是键，rowid `AAAPvCAAFAAAAFaAAa` 是数据：``` 101,AAAPvCAAFAAAAFaAAa ```                                      |
| 非唯一 B 树 | 索引数据与 rowid 的组合       | 无   | 在 `employees.last_name` 列上的索引条目中，姓名与 rowid 的组合 `Smith,AAAPvCAAFAAAAFaAAa` 是键，没有数据：``` Smith,AAAPvCAAFAAAAFaAAa ```                        |
| 位图           | 索引数据与 rowid 范围的组合 | 位图 | 在 `customers.cust_gender` 列上的索引条目中，`M,``low-rowid,high-rowid` 部分是键，一系列 `1` 和 `0` 值是数据：``` M,low-rowid,high-rowid,1000101010101010 ``` |

数据库以 B 树结构存储位图索引。数据库可以基于键的第一部分（即定义索引所依据的属性集）快速搜索 B 树，然后获取相应的 rowid 范围和位图。

> 另请参阅：
> 
> -   “[位图存储](optimizer-access-paths.zh.md)”
>     
> -   有关位图索引的概述，请参见 [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT1182)
>     
> -   有关位图索引的更多信息，请参见 [Oracle Database Data Warehousing Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-76BAA645-A219-4FF5-AFD4-B6FA8C1473FB)

#### 位图索引的用途

位图索引通常适用于不经常修改且非重复值（distinct values，NDV）数量较低或中等的数据。

一般来说，B 树索引适用于 NDV 较高且 DML 活动频繁的列。例如，对于查询 `sales.amount` 列且返回行数较少的查询，优化器可能会选择 B 树索引。相比之下，`customers.state` 和 `customers.county` 列是位图索引的候选对象，因为它们非重复值较少、更新不频繁，并且可以从高效的 `AND` 和 `OR` 运算中受益。

位图索引是加快数据仓库中临时查询（ad hoc query）速度的有效方法。它们是星型转换（star transformation）的基础。具体而言，位图索引对于包含以下内容的查询非常有用：

-   `WHERE` 子句中的多个条件
    
    在访问表本身之前，数据库会过滤掉满足部分条件（但并非全部条件）的行。
    
-   对 NDV 较低或中等的列执行 `AND`、`OR` 和 `NOT` 运算
    
    组合位图索引可使这些运算更加高效。数据库可以非常快速地合并来自位图索引的位图。例如，如果在 `customers.state` 和 `customers.county` 列上存在位图索引，那么这些索引可以极大地提高以下查询的性能：
    
    ```
    SELECT * 
    FROM   customers 
    WHERE  state = 'CA' 
    AND    county = 'San Mateo'
    ```
    
    数据库可以高效地将合并位图中的 `1` 值转换为 rowid。
    
-   `COUNT` 函数
    
    数据库可以扫描位图索引，而无需扫描表。
    
-   选择 null 值的谓词
    
    与 B 树索引不同，位图索引可以包含 null 值。统计列中 null 值数量的查询可以使用位图索引，而无需扫描表。
    
-   DML 操作不频繁的列
    
    原因在于一个索引键指向多行。如果某个会话修改了索引数据，那么数据库无法锁定位图中的单个位：相反，数据库会锁定整个索引条目，这实际上会锁定位图所指向的行。例如，如果某个特定客户的居住县从 `San Mateo` 更改为 `Alameda`，那么数据库必须获得位图中 `San Mateo` 索引条目和 `Alameda` 索引条目的独占访问权。在 `COMMIT` 之前，包含这两个值的行都无法被修改。
    

> 另请参阅：
> 
> -   “[星型转换](query-transformations.zh.md)”
>     
> -   有关 `COUNT` 函数的信息，请参见 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF00624)

#### 位图与 rowid

对于位图中的特定值，如果行值与位图条件匹配，则该值为 `1`，否则为 `0`。基于这些值，数据库使用内部算法将位图映射到 rowid。

位图条目包含索引值、rowid 范围（起始和结束 rowid）以及一个位图。位图中的每个 `0` 或 `1` 值都是 rowid 范围内的一个偏移量，并映射到表中的潜在行（即使该行不存在）。由于块中可能存在的行数是预先确定的，因此数据库可以使用范围端点来确定范围内任意一行的 rowid。

> 说明：
> 
> Hakan 因子（Hakan factor）是位图索引算法使用的一种优化手段，用于限制 Oracle Database 假定可存储在单个块中的行数。通过人为限制行数，数据库可以减小位图的大小。

[表 8-4](optimizer-access-paths.zh.md) 显示了 `sh.customers.cust_marital_status` 列（该列可为空（nullable））的示例位图的一部分。实际索引有 12 个非重复值。示例中仅显示了 3 个：null、`married` 和 `single`。

表 8-4 位图索引条目

| cust\_marital\_status 的列值 | 范围内的起始 Rowid | 范围内的结束 Rowid | 范围内第 1 行 | 范围内第 2 行 | 范围内第 3 行 | 范围内第 4 行 | 范围内第 5 行 | 范围内第 6 行 |
| -------------------------------------- | -------------------- | ------------------ | ---------------- | ---------------- | ---------------- | ---------------- | ---------------- | ---------------- |
| (null)                                 | `AAA ...`            | `CCC ...`          | 0                | 0                | 0                | 0                | 0                | 1                |
| `married`                              | `AAA ...`            | `CCC ...`          | 1                | 0                | 1                | 1                | 1                | 0                |
| `single`                               | `AAA ...`            | `CCC ...`          | 0                | 1                | 0                | 0                | 0                | 0                |
| `single`                               | `DDD ...`            | `EEE ...`          | 1                | 0                | 1                | 0                | 1                | 1                |

如 [表 8-4](optimizer-access-paths.zh.md) 所示，与 B 树索引不同，位图索引可以包含完全由 null 值组成的键。在 [表 8-4](optimizer-access-paths.zh.md) 中，范围内第 6 行的 null 值为 `1`，这意味着范围内第 6 行的 `cust_marital_status` 值为 null。为 null 值建立索引对某些 SQL 语句很有用，例如使用聚合函数 `COUNT` 的查询。

> 另请参阅：
> 
> 有关 rowid 格式的信息，请参见 [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT89008)

#### 位图连接索引（Bitmap Join Index）

位图连接索引（bitmap join index）是用于两个或多个表之间连接的位图索引。

优化器可以使用位图连接索引来减少或消除计划执行期间必须连接的数据量。与物化连接视图（materialized join view）相比，位图连接索引在存储方面可以高效得多。

以下示例在 `sh.sales` 和 `sh.customers` 表上创建位图索引：

```
CREATE BITMAP INDEX cust_sales_bji ON sales(c.cust_city) 
  FROM sales s, customers c 
  WHERE c.cust_id = s.cust_id LOCAL;
```

上述 `CREATE` 语句中的 `FROM` 和 `WHERE` 子句表示表之间的连接条件。`customers.cust_city` 列是索引键。

索引中的每个键值代表 `customers` 表中一个可能的城市。从概念上讲，索引的键值可能如下所示，每个键值关联一个位图：

```
San Francisco   0 0 0 1 0 1 0 0 0 1 0 0 0 0 0 . . .
San Mateo       0 1 0 0 0 0 0 0 1 0 0 0 0 0 1 . . .
Smithville      1 0 0 0 1 0 0 1 0 0 1 0 1 0 0 . . .
.
.
.
```

位图中的每个位对应于 `sales` 表中的一行。在 `Smithville` 键中，值 `1` 表示 `sales` 表中的第一行对应于销售给 Smithville 客户的产品，而值 `0` 表示第二行对应于未销售给 Smithville 客户的产品。

请考虑以下查询，该查询统计向 Smithville 客户进行的独立销售次数：

```
SELECT COUNT (*)
FROM   sales s, customers c
WHERE  c.cust_id = s.cust_id
AND    c.cust_city = 'Smithville';
```

以下计划显示，数据库读取 `Smithville` 位图以得出 Smithville 销售的次数（步骤 4），从而避免了 `customers` 表与 `sales` 表之间的连接。

```
SQL_ID  57s100mh142wy, child number 0
-------------------------------------
SELECT COUNT (*) FROM sales s, customers c WHERE c.cust_id = s.cust_id 
AND c.cust_city = 'Smithville'
 
Plan hash value: 3663491772
 
------------------------------------------------------------------------------------
|Id| Operation                    | Name |Rows|Bytes|Cost (%CPU)| Time|Pstart|Pstop|
------------------------------------------------------------------------------------
| 0| SELECT STATEMENT             |              |     |    |29 (100)|        | |  |
| 1|  SORT AGGREGATE              |              |   1 |   5|        |        | |  |
| 2|   PARTITION RANGE ALL        |              | 1708|8540|29   (0)|00:00:01|1|28|
| 3|    BITMAP CONVERSION COUNT   |              | 1708|8540|29   (0)|00:00:01| |  |
|*4|     BITMAP INDEX SINGLE VALUE|CUST_SALES_BJI|     |    |        |        |1|28|
------------------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
 
   4 - access("S"."SYS_NC00008$"='Smithville')
```

> 另请参阅：
> 
> 有关 `CREATE INDEX` 语句的信息，请参见 [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF01209)

#### 位图存储

位图索引驻留在 B 树结构中，使用分支块和叶块，与 B 树中的情况相同。

例如，如果 `customers.cust_marital_status` 列有 12 个非重复值，那么一个分支块可能指向键 `married,rowid-range` 和 `single,rowid-range`，另一个分支块可能指向键 `widowed,rowid-range`，依此类推。或者，单个分支块也可以指向一个包含全部 12 个非重复键的叶块。

每个被索引的列值可能有一个或多个位图片段（bitmap piece），每个片段都有自己的 rowid 范围，占据一个或多个区（extent）中一组连续的行。数据库可以使用[位图片段](glossary.zh.md)来拆分相对于块大小而言过大的索引条目。例如，数据库可以将单个索引条目拆分为三个片段，其中前两个片段位于同一区中的不同块中，最后一个片段位于不同区中的单独块中。

为节省空间，Oracle Database 可以压缩连续的 `0` 值范围。
