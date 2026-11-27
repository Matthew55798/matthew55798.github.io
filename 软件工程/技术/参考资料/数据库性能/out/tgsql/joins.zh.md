# 9 连接

Oracle Database 提供了多种用于连接行集的优化。

## 关于连接

**连接（join）** 将恰好两个行源（例如表或视图）的输出合并，并返回一个行源。返回的行源即数据集。

连接的特征是 SQL 语句的 `WHERE`（非 ANSI）或 `FROM ... JOIN`（ANSI）子句中存在多个表。只要 `FROM` 子句中存在多个表，Oracle Database 就会执行连接。

[连接条件（join condition）](glossary.zh.md)使用表达式比较两个行源。连接条件定义了表之间的关系。如果语句未指定连接条件，则数据库将执行笛卡尔连接（Cartesian join），将一个表中的每一行与另一个表中的每一行进行匹配。

> 另请参阅：
> 
> -   "[笛卡尔连接](joins.zh.md)"
>     
> -   [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF30046)，其中简明讨论了 Oracle SQL 中的连接

### 连接树

通常，连接树表示为倒置的树结构。

如下面的图形所示，`table1` 是左表，`table2` 是右表。优化器（optimizer）从左到右处理连接。例如，如果此图形描绘的是嵌套循环连接（nested loops join），则 `table1` 是外循环，`table2` 是内循环。

图 9-1 连接树

![alt=图 9-1 的说明如下](../.img/tgsql_tgsql_vm_086.png)  
["图 9-1 连接树"的说明](img_text/tgsql_vm_086.zh.md)

连接的输入可以是先前连接的结果集。如果连接树的每个内部节点的右子节点都是表，则该树称为[左深连接树（left deep join tree）](glossary.zh.md)，如下面的示例所示。大多数连接树都是左深连接。

图 9-2 左深连接树

![alt=图 9-2 的说明如下](../.img/tgsql_tgsql_vm_087.png)  
["图 9-2 左深连接树"的说明](img_text/tgsql_vm_087.zh.md)

如果连接树的每个内部节点的左子节点都是表，则该树称为[右深连接树（right deep join tree）](glossary.zh.md)，如下面的示意图所示。

图 9-3 右深连接树

![alt=图 9-3 的说明如下](../.img/tgsql_tgsql_vm_088.png)  
["图 9-3 右深连接树"的说明](img_text/tgsql_vm_088.zh.md)

如果连接树的内部节点的左子节点或右子节点可以是连接节点，则该树称为[丛状连接树（bushy join tree）](glossary.zh.md)。在下面的示例中，`table4` 是连接节点的右子节点，`table1` 是连接节点的左子节点，`table2` 是连接节点的左子节点。

图 9-4 丛状连接树

![alt=图 9-4 的说明如下](../.img/tgsql_tgsql_vm_089.png)  
["图 9-4 丛状连接树"的说明](img_text/tgsql_vm_089.zh.md)

在另一种变体中，连接的两个输入都是先前连接的结果。

### 优化器如何执行连接语句

数据库对行源进行两两连接。当 `FROM` 子句中存在多个表时，优化器必须确定为每一对行源哪种连接操作最有效。

优化器必须做出下表所示的相关决策。

表 9-1 连接操作

| 操作     | 说明                                                                                                                                                                                                                                     | 更多信息                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| 访问路径 | 与简单语句一样，优化器必须选择[访问路径（access path）](glossary.zh.md)来检索连接语句中每个表的数据。例如，优化器可能在全表扫描或索引扫描之间进行选择。                                                                                          | "[优化器访问路径](optimizer-access-paths.zh.md)" |
| 连接方法 | 要连接每一对行源，Oracle Database 必须决定如何执行连接。这里的"如何"就是连接方法（join method）。可能的连接方法有嵌套循环连接（nested loop）、排序合并连接（sort merge）和哈希连接（hash join）。笛卡尔连接需要使用上述连接方法之一。每种连接方法都有各自比其他方法更适用的特定情形。                                     | "[连接方法](joins.zh.md)"                            |
| 连接类型   | 连接条件决定连接类型。例如，内连接（inner join）仅检索与连接条件匹配的行。外连接（outer join）检索与连接条件不匹配的行。                                                                                                                                                                            | "[连接类型](joins.zh.md)"                              |
| 连接顺序   | 要执行连接两个以上表的语句，Oracle Database 先连接两个表，然后将得到的行源连接到下一个表。此过程一直持续到所有表都连接进结果中。例如，数据库先连接两个表，然后将结果连接到第三个表，再将此结果连接到第四个表，依此类推。 | 不适用                                                   |

### 优化器如何为连接选择执行计划

在确定连接顺序和方法时，优化器的目标是尽早减少行数，以便在整个 SQL 语句执行过程中执行更少的工作。

优化器根据可能的连接顺序、连接方法和可用的访问路径生成一组执行计划（execution plan）。然后，优化器估算每个计划的成本，并选择成本最低的计划。选择执行计划时，优化器会考虑以下因素：

-   优化器首先确定连接两个或多个表是否会产生最多包含一行的行源。
    
    优化器根据表上的 `UNIQUE` 和 `PRIMARY KEY` 约束识别此类情形。如果存在此类情形，优化器会将这些表放在连接顺序的最前面。然后，优化器对剩余表集合的连接进行优化。
    
-   对于带有[外连接（outer join）](glossary.zh.md)条件的连接语句，带有外连接运算符的表在连接顺序中通常位于条件中另一张表之后。
    
    通常，优化器不考虑违反此准则的连接顺序，尽管优化器在某些情况下会覆盖此排序条件。类似地，当子查询被转换为[反连接（antijoin）](glossary.zh.md)或[半连接（semijoin）](glossary.zh.md)时，子查询中的表必须位于外部查询块中与其连接或关联的表之后。但是，哈希反连接和半连接在某些情况下能够覆盖此排序条件。
    

优化器通过计算估算的 I/O（输入/输出）和 CPU 来估算查询计划的成本。这些 I/O 具有与之关联的特定成本：单块 I/O 有一种成本，多块 I/O 有另一种成本。此外，不同的函数和表达式也具有与之关联的 CPU 成本。优化器使用这些指标确定查询计划的总成本。这些指标在编译时可能会受到许多初始化参数和会话设置的影响，例如 `DB_FILE_MULTI_BLOCK_READ_COUNT` 设置、系统统计信息等。

例如，优化器通过以下方式估算成本：

-   [嵌套循环连接](glossary.zh.md)的成本取决于将[外表（outer table）](glossary.zh.md)的每个选定行及其[内表（inner table）](glossary.zh.md)中每个匹配行读入内存的成本。优化器使用数据字典中的统计信息估算这些成本。
    
-   [排序合并连接](glossary.zh.md)的成本主要取决于将所有源读入内存并对其排序的成本。
    
-   [哈希连接](glossary.zh.md)的成本主要取决于在连接的一侧输入上构建哈希表以及使用连接另一侧的行来探测该哈希表的成本。
    

示例 9-1 估算连接顺序和方法的成本

从概念上讲，优化器会构建一个由连接顺序、方法以及与之关联的成本组成的矩阵。例如，优化器必须确定如何在查询中最优地连接 `date_dim` 和 `lineorder` 表。下表显示了方法和顺序的可能变化以及各自的成本。在此示例中，按 `date_dim`、`lineorder` 顺序进行的嵌套循环连接成本最低。

表 9-2 date\_dim 和 lineorder 表连接的示例成本

| 连接方法  | date\_dim、lineorder 的成本 | lineorder、date\_dim 的成本 |
| ------------ | ---------------------------- | ---------------------------- |
| 嵌套循环 | 39,480                       | 6,187,540                    |
| 哈希连接    | 187,528                      | 194,909                      |
| 排序合并   | 217,129                      | 217,129                      |

> 另请参阅：
> 
> -   "[优化器统计信息简介](optimizer-statistics-concepts.zh.md)"
>     
> -   "[影响优化器](influencing-the-optimizer.zh.md)"，了解有关优化器提示（hint）的更多信息
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10037)，了解有关 `DB_FILE_MULTIBLOCK_READ_COUNT` 的信息

## 连接方法

连接方法（join method）是连接两个行源的机制。

优化器根据统计信息选择估算成本最低的方法。如[图 9-5](joins.zh.md) 所示，每种连接方法都有两个子节点：驱动（也称为外）行源和被驱动（也称为内）行源。

图 9-5 连接方法

![alt=图 9-5 的说明如下](../.img/tgsql_tgsql_vm_080.png)  
["图 9-5 连接方法"的说明](img_text/tgsql_vm_080.zh.md)

### 嵌套循环连接

嵌套循环将外部数据集与内部数据集进行连接。

对于外部数据集中与单表谓词匹配的每一行，数据库都会检索内部数据集中满足连接谓词的所有行。如果存在可用的索引，则数据库可以使用该索引按 rowid 访问内部数据集。

#### 优化器何时考虑嵌套循环连接

当数据库连接较小的数据子集、数据库在优化器模式设置为 `FIRST_ROWS` 的情况下连接较大的数据集，或者连接条件是访问内表的有效方法时，嵌套循环连接非常有用。

> 注：
> 
> 驱动优化器决策的是连接预计返回的行数，而不是底层表的大小。例如，某个查询可能会连接两个各有十亿行的表，但由于过滤条件，优化器预计每个数据集只有 5 行。

通常，嵌套循环连接最适合连接条件上有索引的小表。如果某个行源只有一行（例如对主键值进行等值查找，如 `WHERE employee_id=101`），则该连接就是一次简单查找。优化器总是尝试将最小的行源放在最前面，使其成为驱动表。

有多种因素会影响优化器使用嵌套循环的决策。例如，数据库可能会批量读取外部行源的多行。根据检索到的行数，优化器可能会选择嵌套循环或哈希连接来连接内部行源。例如，如果某个查询将 `departments` 与驱动表 `employees` 连接，并且谓词指定了 `employees.last_name` 中的值，则数据库可能会读取 `last_name` 索引中足够多的条目，以确定是否超过了内部阈值。如果未超过阈值，则优化器会选择对 `departments` 进行嵌套循环连接；如果超过了阈值，则数据库会执行哈希连接，这意味着读取 `employees` 的其余部分、将其哈希到内存中，然后与 `departments` 连接。

如果内循环的访问路径不依赖于外循环，则结果可能是笛卡尔积：对于外循环的每次迭代，内循环都会产生相同的行集。为避免此问题，请使用其他连接方法来连接两个独立的行源。

> 另请参阅：
> 
> -   "[表 19-2](influencing-the-optimizer.zh.md)"
>     
> -   "[自适应查询计划](query-optimizer-concepts.zh.md)"

#### 嵌套循环连接的工作原理

从概念上讲，嵌套循环等效于两个嵌套的 `for` 循环。

例如，如果某个查询连接 `employees` 和 `departments`，则伪代码中的嵌套循环可能如下所示：

```
FOR erow IN (select * from employees where X=Y) LOOP
  FOR drow IN (select * from departments where erow is matched) LOOP
    output values from erow and drow
  END LOOP
END LOOP
```

内循环针对外循环的每一行执行。`employees` 表是"外部"数据集，因为它位于外部 `for` 循环中。外表有时也称为驱动表。`departments` 表是"内部"数据集，因为它位于内部 `for` 循环中。

嵌套循环连接涉及以下基本步骤：

1.  优化器确定驱动行源并将其指定为外循环。
    
    外循环产生一组用于驱动连接条件的行。该行源可以是通过索引扫描、全表扫描或任何其他生成行的操作访问的表。
    
    内循环的迭代次数取决于外循环检索到的行数。例如，如果从外表检索到 10 行，则数据库必须在内表中执行 10 次查找。如果从外表检索到 10,000,000 行，则数据库必须在内表中执行 10,000,000 次查找。
    
2.  优化器将另一个行源指定为内循环。
    
    在执行计划中，外循环出现在内循环之前，如下所示：
    
    ```
    NESTED LOOPS 
      outer_loop
      inner_loop
    ```
    
3.  对于来自客户端的每个提取请求，基本过程如下：
    
    1.  从外部行源提取一行
        
    2.  探测内部行源，以查找与谓词条件匹配的行
        
    3.  重复上述步骤，直到提取请求获得所有行
        
    
    有时，数据库会对 rowid 进行排序，以获得更高效的缓冲区访问模式。
    

#### 嵌套循环的嵌套

嵌套循环的外循环本身可以是由另一个嵌套循环生成的行源。

数据库可以嵌套两个或更多外循环，以根据需要连接尽可能多的表。每个循环都是一种数据访问方法。以下模板显示了数据库如何遍历三个嵌套循环：

```
SELECT STATEMENT
  NESTED LOOPS 3
    NESTED LOOPS 2          - Row source becomes OUTER LOOP 3.1
      NESTED LOOPS 1        - Row source becomes OUTER LOOP 2.1
        OUTER LOOP 1.1
        INNER LOOP 1.2  
      INNER LOOP 2.2
    INNER LOOP 3.2
```

数据库按以下方式对循环排序：

1.  数据库遍历 `NESTED LOOPS 1`：
    
    ```
    NESTED LOOPS 1 
      OUTER LOOP 1.1
      INNER LOOP 1.2
    ```
    
    `NESTED LOOP 1` 的输出是一个行源。
    
2.  数据库遍历 `NESTED LOOPS 2`，使用 `NESTED LOOPS 1` 生成的行源作为其外循环：
    
    ```
    NESTED LOOPS 2       
      OUTER LOOP 2.1         - Row source generated by NESTED LOOPS 1
      INNER LOOP 2.2
    ```
    
    `NESTED LOOPS 2` 的输出是另一个行源。
    
3.  数据库遍历 `NESTED LOOPS 3`，使用 `NESTED LOOPS 2` 生成的行源作为其外循环：
    
    ```
    NESTED LOOPS 3      
      OUTER LOOP 3.1         - Row source generated by NESTED LOOPS 2
      INNER LOOP 3.2
    ```
    

示例 9-2 嵌套循环的嵌套连接

假设您按如下方式连接 `employees` 和 `departments` 表：

```
SELECT /*+ ORDERED USE_NL(d) */ e.last_name, e.first_name, d.department_name
FROM   employees e, departments d
WHERE  e.department_id=d.department_id
AND    e.last_name like 'A%';
```

该计划显示优化器选择了两层嵌套循环（第 1 步和第 2 步）来访问数据：

```
SQL_ID  ahuavfcv4tnz4, child number 0
-------------------------------------
SELECT /*+ ORDERED USE_NL(d) */ e.last_name, d.department_name FROM
employees e, departments d WHERE  e.department_id=d.department_id AND
 e.last_name like 'A%'
 
Plan hash value: 1667998133
 
----------------------------------------------------------------------------------
|Id| Operation                             |Name      |Rows|Bytes|Cost(%CPU)|Time|
----------------------------------------------------------------------------------
| 0| SELECT STATEMENT                      |             |  |   |5 (100)|        |
| 1|  NESTED LOOPS                         |             |  |   |       |        |
| 2|   NESTED LOOPS                        |             | 3|102|5   (0)|00:00:01|
| 3|    TABLE ACCESS BY INDEX ROWID BATCHED| EMPLOYEES   | 3| 54|2   (0)|00:00:01|
|*4|     INDEX RANGE SCAN                  | EMP_NAME_IX | 3|   |1   (0)|00:00:01|
|*5|    INDEX UNIQUE SCAN                  | DEPT_ID_PK  | 1|   |0   (0)|        |
| 6|   TABLE ACCESS BY INDEX ROWID         | DEPARTMENTS | 1| 16|1   (0)|00:00:01|
----------------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
 
   4 - access("E"."LAST_NAME" LIKE 'A%')
       filter("E"."LAST_NAME" LIKE 'A%')
   5 - access("E"."DEPARTMENT_ID"="D"."DEPARTMENT_ID")
```

在此示例中，基本过程如下：

1.  数据库开始按如下方式遍历内层嵌套循环（第 2 步）：
    
    1.  数据库在 `emp_name_ix` 中搜索所有以 `A` 开头的姓氏的 rowid（第 4 步）。
        
        例如：
        
        ```
        Abel,employees_rowid
        Ande,employees_rowid
        Atkinson,employees_rowid
        Austin,employees_rowid
        ```
        
    2.  使用上一步中的 rowid，数据库从 `employees` 表中检索一批行（第 3 步）。例如：
        
        ```
        Abel,Ellen,80
        Abel,John,50
        ```
        
        这些行成为最内层嵌套循环的外部行源。
        
        批处理步骤通常是自适应执行计划的一部分。为了确定嵌套循环是否优于哈希连接，优化器需要确定行源会返回多少行。如果返回的行过多，优化器就会切换为另一种连接方法。
        
    3.  对于外部行源中的每一行，数据库都会扫描 `dept_id_pk` 索引，以获取匹配的部门 ID 在 `departments` 中的 rowid（第 5 步），并将其与 `employees` 行连接。例如：
        
        ```
        Abel,Ellen,80,departments_rowid
        Ande,Sundar,80,departments_rowid
        Atkinson,Mozhe,50,departments_rowid
        Austin,David,60,departments_rowid
        ```
        
        这些行成为外层嵌套循环（第 1 步）的外部行源。
        
2.  数据库按如下方式遍历外层嵌套循环：
    
    1.  数据库读取外部行源中的第一行。
        
        例如：
        
        ```
        Abel,Ellen,80,departments_rowid
        ```
        
    2.  数据库使用 `departments` 的 rowid 从 `departments` 中检索相应的行（第 6 步），然后连接结果以获得请求的值（第 1 步）。
        
        例如：
        
        ```
        Abel,Ellen,80,Sales
        ```
        
    3.  数据库读取外部行源中的下一行，使用 `departments` 的 rowid 从 `departments` 中检索相应的行（第 6 步），并遍历循环，直到检索到所有行。
        
        结果集具有以下形式：
        
        ```
        Abel,Ellen,80,Sales
        Ande,Sundar,80,Sales
        Atkinson,Mozhe,50,Shipping
        Austin,David,60,IT
        ```
        

#### 嵌套循环连接的当前实现

Oracle Database 11g 引入了嵌套循环的新实现，可降低物理 I/O 的整体延迟。

当索引或表块不在缓冲区缓存（buffer cache）中且处理连接需要它时，就需要进行物理 I/O。数据库可以批量处理多个物理 I/O 请求，并使用向量 I/O（数组）而不是一次一个地处理它们。数据库将 rowid 数组发送给操作系统，由操作系统执行读取。

作为新实现的一部分，在执行计划中可能会出现两个 `NESTED LOOPS` 连接行源，而在以前的版本中只会出现一个。在这种情况下，Oracle Database 会分配一个 `NESTED LOOPS` 连接行源，将连接外侧的表中的值与内侧的索引连接起来；再分配第二个行源，将第一次连接的结果（包括存储在索引中的 rowid）与连接内侧的表连接起来。

请考虑"[嵌套循环连接的原始实现](joins.zh.md)"中的查询。在当前实现中，此查询的执行计划可能如下所示：

```
-------------------------------------------------------------------------------------
| Id | Operation                    | Name              |Rows|Bytes|Cost%CPU| Time  |
-------------------------------------------------------------------------------------
|  0 | SELECT STATEMENT             |                   | 19 | 722 |  3 (0)|00:00:01|
|  1 |  NESTED LOOPS                |                   |    |     |       |        |
|  2 |   NESTED LOOPS               |                   | 19 | 722 |  3 (0)|00:00:01|
|* 3 |    TABLE ACCESS FULL         | DEPARTMENTS       |  2 |  32 |  2 (0)|00:00:01|
|* 4 |    INDEX RANGE SCAN          | EMP_DEPARTMENT_IX | 10 |     |  0 (0)|00:00:01|
|  5 |   TABLE ACCESS BY INDEX ROWID| EMPLOYEES         | 10 | 220 |  1 (0)|00:00:01|
-------------------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
   3 - filter("D"."DEPARTMENT_NAME"='Marketing' OR "D"."DEPARTMENT_NAME"='Sales')
   4 - access("E"."DEPARTMENT_ID"="D"."DEPARTMENT_ID")
```

在此情况下，`hr.departments` 表中的行构成内层嵌套循环（第 2 步）的外部行源（第 3 步）。索引 `emp_department_ix` 是内层嵌套循环的内部行源（第 4 步）。内层嵌套循环的结果构成外层嵌套循环（第 1 行）的外部行源（第 2 行）。`hr.employees` 表是外层嵌套循环的外部行源（第 5 行）。

对于每个提取请求，基本过程如下：

1.  数据库遍历内层嵌套循环（第 2 步），以获取提取请求所请求的行：
    
    1.  数据库读取 `departments` 的第一行，以获取名为 `Marketing` 或 `Sales` 的部门的部门 ID（第 3 步）。例如：
        
        ```
        Marketing,20
        ```
        
        此行集就是外循环。数据库将数据缓存在 PGA（程序全局区）中。
        
    2.  数据库扫描 `emp_department_ix`（这是 `employees` 表上的索引），以查找与此部门 ID 对应的 `employees` rowid（第 4 步），然后连接结果（第 2 步）。
        
        结果集具有以下形式：
        
        ```
        Marketing,20,employees_rowid
        Marketing,20,employees_rowid
        Marketing,20,employees_rowid
        ```
        
    3.  数据库读取 `departments` 的下一行，扫描 `emp_department_ix` 以查找与此部门 ID 对应的 `employees` rowid，然后遍历循环，直到满足客户端请求。
        
        在此示例中，数据库仅遍历外循环两次，因为 `departments` 中只有两行满足谓词过滤条件。从概念上讲，结果集具有以下形式：
        
        ```
        Marketing,20,employees_rowid
        Marketing,20,employees_rowid
        Marketing,20,employees_rowid
        .
        .
        .
        Sales,80,employees_rowid
        Sales,80,employees_rowid
        Sales,80,employees_rowid
        .
        .
        .
        ```
        
        这些行成为外层嵌套循环（第 1 步）的外部行源。此行集缓存在 PGA 中。
        
2.  数据库整理上一步获得的 rowid，以便在缓存中更高效地访问它们。
    
3.  数据库开始按如下方式遍历外层嵌套循环：
    
    1.  数据库从上一步获得的行集中检索第一行，如下面的示例所示：
        
        ```
        Marketing,20,employees_rowid
        ```
        
    2.  数据库使用该 rowid 从 `employees` 中检索一行，以获得请求的值（第 1 步），如下面的示例所示：
        
        ```
        Michael,Hartstein,13000,Marketing
        ```
        
    3.  数据库从行集中检索下一行，使用该 rowid 在 `employees` 中探测匹配的行，并遍历循环，直到检索到所有行。
        
        结果集具有以下形式：
        
        ```
        Michael,Hartstein,13000,Marketing
        Pat,Fay,6000,Marketing
        John,Russell,14000,Sales
        Karen,Partners,13500,Sales
        Alberto,Errazuriz,12000,Sales
        .
        .
        .
        ```
        

在某些情况下，不会分配第二个连接行源，执行计划与 Oracle Database 11g 之前的版本看起来相同。以下列表描述了此类情况：

-   连接内侧所需的所有列都存在于索引中，并且不需要访问表。在这种情况下，Oracle Database 只分配一个连接行源。
    
-   返回行的顺序可能与 Oracle Database 12c 之前版本中返回的顺序不同。因此，当 Oracle Database 试图保留行的特定顺序时（例如，为了消除对 `ORDER BY` 排序的需要），Oracle Database 可能会对嵌套循环连接使用原始实现。
    
-   `OPTIMIZER_FEATURES_ENABLE` 初始化参数设置为 Oracle Database 11g 之前的版本。在这种情况下，Oracle Database 会对嵌套循环连接使用原始实现。
    

#### 嵌套循环连接的原始实现

在当前版本中，嵌套循环的新实现和原始实现都有可能使用。

有关原始实现的示例，请考虑以下对 `hr.employees` 和 `hr.departments` 表的连接：

```
SELECT e.first_name, e.last_name, e.salary, d.department_name
FROM   hr.employees e, hr.departments d
WHERE  d.department_name IN ('Marketing', 'Sales')
AND    e.department_id = d.department_id;
```

在 Oracle Database 11g 之前的版本中，此查询的执行计划可能如下所示：

```
-------------------------------------------------------------------------------------------
| Id  | Operation                   | Name              | Rows | Bytes |Cost (%CPU)|Time  |
-------------------------------------------------------------------------------------------
|   0 | SELECT STATEMENT            |                   |   19 |   722 | 3  (0)| 00:00:01 |
|   1 |  TABLE ACCESS BY INDEX ROWID| EMPLOYEES         |   10 |   220 | 1  (0)| 00:00:01 |
|   2 |   NESTED LOOPS              |                   |   19 |   722 | 3  (0)| 00:00:01 |
|*  3 |    TABLE ACCESS FULL        | DEPARTMENTS       |    2 |    32 | 2  (0)| 00:00:01 |
|*  4 |    INDEX RANGE SCAN         | EMP_DEPARTMENT_IX |   10 |       | 0  (0)| 00:00:01 |
-------------------------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
   3 - filter("D"."DEPARTMENT_NAME"='Marketing' OR "D"."DEPARTMENT_NAME"='Sales')
   4 - access("E"."DEPARTMENT_ID"="D"."DEPARTMENT_ID")
```

对于每个提取请求，基本过程如下：

1.  数据库遍历循环，以获取提取请求所请求的行：
    
    1.  数据库读取 `departments` 的第一行，以获取名为 `Marketing` 或 `Sales` 的部门的部门 ID（第 3 步）。例如：
        
        ```
        Marketing,20
        ```
        
        此行集就是外循环。数据库将行缓存在 PGA 中。
        
    2.  数据库扫描 `emp_department_ix`（这是 `employees.department_id` 列上的索引），以查找与此部门 ID 对应的 `employees` rowid（第 4 步），然后连接结果（第 2 步）。
        
        从概念上讲，结果集具有以下形式：
        
        ```
        Marketing,20,employees_rowid
        Marketing,20,employees_rowid

Marketing,20,employees_rowid
        ```
        
3.  数据库读取 `departments` 的下一行，扫描 `emp_department_ix` 以查找与该部门 ID 对应的 `employees` 行 ID（rowid），并反复执行循环，直到满足客户端请求为止。

    在本示例中，由于 `departments` 中只有两行满足谓词过滤条件，因此数据库仅遍历外层循环两次。从概念上讲，结果集的形式如下：

    ```
    Marketing,20,employees_rowid
    Marketing,20,employees_rowid
    Marketing,20,employees_rowid
    .
    .
    .
    Sales,80,employees_rowid
    Sales,80,employees_rowid
    Sales,80,employees_rowid
    .
    .
    .
    ```
    
2.  根据具体情况，数据库可能会整理上一步获得的缓存的 rowid，以便更高效地访问它们。

3.  对于嵌套循环（nested loop）生成的结果集中的每个 `employees` rowid，数据库都会从 `employees` 中检索一行，以获取请求的值（第 1 步）。

    因此，基本过程是：读取一个 rowid 并检索匹配的 `employees` 行，读取下一个 rowid 并检索匹配的 `employees` 行，依此类推。从概念上讲，结果集的形式如下：

    ```
    Michael,Hartstein,13000,Marketing
    Pat,Fay,6000,Marketing
    John,Russell,14000,Sales
    Karen,Partners,13500,Sales
    Alberto,Errazuriz,12000,Sales
    .
    .
    .
    ```
    

#### 嵌套循环控制

您可以添加 `USE_NL` 提示（hint），指示优化器（optimizer）使用嵌套循环连接（nested loops join）将每个指定表与另一个行源连接，并将指定表用作内部表。

相关的 `USE_NL_WITH_INDEX(table index)` 提示指示优化器使用嵌套循环连接将指定表与另一个行源连接，并将指定表用作内部表。索引是可选的。如果未指定索引，则嵌套循环连接会使用至少有一个连接谓词作为索引键的索引。

示例 9-3 嵌套循环提示

假设优化器为以下查询选择了哈希连接（hash join）：

```
SELECT e.last_name, d.department_name
FROM   employees e, departments d
WHERE  e.department_id=d.department_id;
```

执行计划（execution plan）如下所示：

```
---------------------------------------------------------------------------
|Id | Operation          | Name        | Rows| Bytes |Cost(%CPU)| Time    |
---------------------------------------------------------------------------
| 0 | SELECT STATEMENT   |             |     |       |  5 (100)|          |
|*1 |  HASH JOIN         |             | 106 |  2862 |  5  (20)| 00:00:01 |
| 2 |   TABLE ACCESS FULL| DEPARTMENTS |  27 |   432 |  2   (0)| 00:00:01 |
| 3 |   TABLE ACCESS FULL| EMPLOYEES   | 107 |  1177 |  2   (0)| 00:00:01 |
---------------------------------------------------------------------------
```

要强制使用 `departments` 作为内部表的嵌套循环连接，请像以下查询一样添加 `USE_NL` 提示：

```
SELECT /*+ ORDERED USE_NL(d) */ e.last_name, d.department_name
FROM   employees e, departments d
WHERE  e.department_id=d.department_id;
```

执行计划如下所示：

```
---------------------------------------------------------------------------
| Id | Operation          | Name        | Rows |Bytes |Cost (%CPU)|Time   |
---------------------------------------------------------------------------
|  0 | SELECT STATEMENT   |             |     |      | 34 (100)|          |
|  1 |  NESTED LOOPS      |             | 106 | 2862 | 34   (3)| 00:00:01 |
|  2 |   TABLE ACCESS FULL| EMPLOYEES   | 107 | 1177 |  2   (0)| 00:00:01 |
|* 3 |   TABLE ACCESS FULL| DEPARTMENTS |   1 |   16 |  0   (0)|          |
---------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------
 
   3 - filter("E"."DEPARTMENT_ID"="D"."DEPARTMENT_ID")
```

数据库按如下方式获取结果集：

1.  在嵌套循环中，数据库读取 `employees` 以获取某个员工的姓氏和部门 ID（第 2 步）。例如：

    ```
    De Haan,90
    ```
    
2.  对于上一步获得的行，数据库扫描 `departments` 以查找与 `employees` 部门 ID 匹配的部门名称（第 3 步），并连接结果（第 1 步）。例如：

    ```
    De Haan,Executive
    ```
    
3.  数据库检索 `employees` 中的下一行，从 `departments` 中检索匹配的行，然后重复此过程，直到检索完所有行。

    结果集的形式如下：

    ```
    De Haan,Executive
    Kochnar,Executive
    Baer,Public Relations
    King,Executive
    .
    .
    .
    ```
    

> 另请参阅：
> 
> -   "[连接顺序提示指南](influencing-the-optimizer.zh.md)"，以了解有关 `USE_NL` 提示的更多信息
>     
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF50701)，以了解 `USE_NL` 提示

### 哈希连接

数据库使用**哈希连接（hash join）**连接较大的数据集。

优化器使用两个数据集中较小的一个，基于连接键在内存中构建哈希表（hash table），并使用确定性哈希函数指定哈希表中存储每一行的位置。然后，数据库扫描较大的数据集，探测哈希表以查找满足连接条件的行。

#### 优化器何时考虑使用哈希连接

通常，当必须连接相对大量的数据（或者必须连接小表的较大百分比）且连接为等值连接（equijoin）时，优化器会考虑使用哈希连接。

当较小的数据集能够放入内存时，哈希连接最具成本效益。在这种情况下，成本仅限于对两个数据集各执行一次读取。

由于哈希表位于程序全局区（PGA）中，Oracle Database 可以在不获取闩锁（latch）的情况下访问行。此技术通过避免在数据库缓冲区缓存（buffer cache）中反复获取闩锁和读取块的必要性，从而减少逻辑 I/O（输入/输出）。

如果数据集无法放入内存，则数据库会对行源进行分区，连接将逐分区进行。这可能会占用大量排序区内存，并产生对临时表空间的 I/O。此方法仍然可能是最具成本效益的，尤其是在数据库使用并行查询服务器时。

#### 哈希连接的工作原理

哈希算法接收一组输入，并应用确定性哈希函数生成随机的哈希值。

在哈希连接中，输入值是连接键。输出值是数组（即哈希表）中的索引（槽位，slot）。

##### 哈希表

为了说明哈希表，假设数据库在 `departments` 和 `employees` 的连接中对 `hr.departments` 进行哈希处理。连接键列为 `department_id`。

`departments` 的前 5 行如下所示：

```
SQL> select * from departments where rownum < 6;
 
DEPARTMENT_ID DEPARTMENT_NAME                MANAGER_ID LOCATION_ID
------------- ------------------------------ ---------- -----------
           10 Administration                        200        1700
           20 Marketing                             201        1800
           30 Purchasing                            114        1700
           40 Human Resources                       203        2400
           50 Shipping                              121        1500
```

数据库对表中的每个 `department_id` 应用哈希函数，为每个 ID 生成一个哈希值。出于说明目的，哈希表有 5 个槽位（实际可以有更多或更少）。由于 n 为 `5`，可能的哈希值范围为 `1` 到 `5`。哈希函数可能为这些部门 ID 生成以下值：

```
f(10) = 4
f(20) = 1
f(30) = 4
f(40) = 2
f(50) = 5
```

请注意，哈希函数恰好为部门 `10` 和 `30` 生成了相同的哈希值 `4`。这称为哈希冲突（hash collision）。在这种情况下，数据库使用链表将部门 `10` 和 `30` 的记录放入同一个槽位。从概念上讲，哈希表如下所示：

```
1    20,Marketing,201,1800
2    40,Human Resources,203,2400
3
4    10,Administration,200,1700 -> 30,Purchasing,114,1700
5    50,Shipping,121,1500
```

##### 哈希连接：基本步骤

优化器使用较小的数据源基于连接键在内存中构建哈希表，然后扫描较大的表以查找连接后的行。

基本步骤如下：

1.  数据库对较小的数据集（称为构建表（build table））执行全扫描，然后对每行中的连接键应用哈希函数，以在程序全局区（PGA）中构建哈希表。
    
    用伪代码表示，该算法可能如下所示：
    
    ```
    FOR small_table_row IN (SELECT * FROM small_table)
    LOOP
      slot_number := HASH(small_table_row.join_key);
      INSERT_HASH_TABLE(slot_number,small_table_row);
    END LOOP;
    ```
    
2.  数据库探测第二个数据集（称为探测表（probe table）），并使用成本最低的访问机制。
    
    通常，数据库会对较小和较大的数据集都执行全扫描。用伪代码表示，该算法可能如下所示：
    
    ```
    FOR large_table_row IN (SELECT * FROM large_table)
    LOOP
       slot_number := HASH(large_table_row.join_key);
       small_table_row = LOOKUP_HASH_TABLE(slot_number,large_table_row.join_key);
       IF small_table_row FOUND
       THEN
          output small_table_row + large_table_row;
       END IF;
    END LOOP;
    ```
    
    对于从较大数据集中检索到的每一行，数据库会执行以下操作：
    
    1.  对连接列应用相同的哈希函数，以计算哈希表中相关槽位的编号。
        
        例如，要探测部门 ID `30` 的哈希表，数据库会对 `30` 应用哈希函数，该函数生成哈希值 `4`。
        
    2.  探测哈希表，以确定槽位中是否存在行。
        
        如果不存在行，则数据库处理较大数据集中的下一行。如果存在行，则数据库继续执行下一步。
        
    3.  检查连接列是否匹配。如果发生匹配，则数据库报告这些行或将它们传递到计划中的下一步，然后处理较大数据集中的下一行。
        
        如果哈希表槽位中存在多行，则数据库会遍历行的链表并逐一检查。例如，如果部门 `30` 哈希到槽位 `4`，则数据库会检查每一行，直到找到 `30`。
        

示例 9-4 哈希连接

某个应用程序查询 `oe.orders` 和 `oe.order_items` 表，并使用 `order_id` 列进行连接。

```
SELECT o.customer_id, l.unit_price * l.quantity
FROM   orders o, order_items l
WHERE  l.order_id = o.order_id;
```

执行计划如下所示：

```
--------------------------------------------------------------------------
| Id  | Operation            |  Name        | Rows  | Bytes | Cost (%CPU)|
--------------------------------------------------------------------------
|   0 | SELECT STATEMENT     |              |   665 | 13300 |     8  (25)|
|*  1 |  HASH JOIN           |              |   665 | 13300 |     8  (25)|
|   2 |   TABLE ACCESS FULL  | ORDERS       |   105 |   840 |     4  (25)|
|   3 |   TABLE ACCESS FULL  | ORDER_ITEMS  |   665 |  7980 |     4  (25)|
--------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------
   1 - access("L"."ORDER_ID"="O"."ORDER_ID")
```

由于 `orders` 表相对于 `order_items` 表较小（后者是前者的 6 倍大），数据库会对 `orders` 进行哈希处理。在哈希连接中，构建表的数据集始终出现在操作列表的第一位（第 2 步）。在第 3 步中，数据库随后对较大的 `order_items` 表执行全表扫描，并逐行探测哈希表。

#### 哈希表无法放入 PGA 时哈希连接的工作原理

当哈希表无法完全放入程序全局区（PGA）时，数据库必须使用不同的技术。在这种情况下，数据库使用临时空间来保存哈希表的一部分（称为分区，partition），有时还保存探测哈希表的较大表的一部分。

基本过程如下：

1.  数据库对较小的数据集执行全扫描，然后在程序全局区（PGA）和磁盘上构建哈希桶（hash bucket）数组。
    
    当程序全局区（PGA）哈希区域已满时，数据库会查找哈希表中最大的分区，并将其写入磁盘上的临时空间。数据库将属于该磁盘分区的任何新行存储在磁盘上，而将所有其他行存储在程序全局区（PGA）中。因此，哈希表的一部分位于内存中，另一部分位于磁盘上。
    
2.  数据库对另一个数据集进行第一次读取。
    
    对于每一行，数据库会执行以下操作：
    
    1.  对连接列应用相同的哈希函数，以计算相关哈希桶的编号。
        
    2.  探测哈希表，以确定内存中的桶中是否存在行。
        
        如果哈希值指向内存中的行，则数据库完成连接并返回该行。但是，如果该值指向磁盘上的哈希分区，则数据库会使用与原始数据集相同的分区方案，将该行存储在临时表空间中。
        
3.  数据库逐个读取每个磁盘上的临时分区

4.  数据库将每个分区行与对应的磁盘上临时分区中的行连接。
    

#### 哈希连接控制

`USE_HASH` 提示指示优化器在连接两个表时使用哈希连接。

> 另请参阅：
> 
> -   "[连接顺序提示指南](influencing-the-optimizer.zh.md)"
>     
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF-GUID-FA1147B3-BCAA-41F9-B6A2-8DEDABF1C021)，以了解 `USE_HASH`

### 排序合并连接

排序合并连接（sort merge join）是嵌套循环连接的一种变体。

如果连接中的两个数据集尚未排序，则数据库会对它们进行排序。这些是 `SORT JOIN` 操作。对于第一个数据集中的每一行，数据库会在第二个数据集中探测匹配的行并将它们连接，其起始位置基于上一次迭代中建立的匹配。这就是 `MERGE JOIN` 操作。

图 9-6 排序合并连接

![alt=图 9-6 的说明如下](../.img/tgsql_tgsql_vm_081.png)  
[“图 9-6 排序合并连接”的说明](img_text/tgsql_vm_081.zh.md)

#### 优化器何时考虑使用排序合并连接

哈希连接需要一个哈希表并对该表进行一次探测，而排序合并连接则需要两次排序。

当满足以下任一条件时，优化器可能会选择排序合并连接而不是哈希连接来连接大量数据：

-   两个表之间的连接条件不是等值连接，即使用不等条件，例如 `<`、`<=`、`>` 或 `>=`。
    
    与排序合并相反，哈希连接要求等值条件。
    
-   由于其他操作所需的排序，优化器发现使用排序合并的成本更低。
    
    如果存在索引，则数据库可以避免对第一个数据集进行排序。但是，无论是否存在索引，数据库始终会对第二个数据集进行排序。
    

与哈希连接一样，排序合并相对于嵌套循环连接也有同样的优势：数据库在程序全局区（PGA）而不是系统全局区（SGA）中访问行，通过避免在数据库缓冲区缓存中反复获取闩锁和读取块的必要性，从而减少逻辑 I/O。通常，由于排序成本较高，哈希连接的性能优于排序合并连接。但是，排序合并连接相对于哈希连接具有以下优势：

-   在初始排序之后，合并阶段经过优化，从而可以更快地生成输出行。
    
-   当哈希表无法完全放入内存时，排序合并可能比哈希连接更具成本效益。
    
    内存不足的哈希连接需要将哈希表和另一个数据集都复制到磁盘。在这种情况下，数据库可能必须多次从磁盘读取。在排序合并中，如果内存无法容纳两个数据集，则数据库会将它们都写入磁盘，但每个数据集最多只读取一次。
    

#### 排序合并连接的工作原理

与嵌套循环连接一样，排序合并连接读取两个数据集，但如果它们尚未排序，则会对它们进行排序。

对于第一个数据集中的每一行，数据库在第二个数据集中找到起始行，然后读取第二个数据集，直到找到不匹配的行。用伪代码表示，排序合并的高级算法可能如下所示：

```
READ data_set_1 SORT BY JOIN KEY TO temp_ds1
READ data_set_2 SORT BY JOIN KEY TO temp_ds2
 
READ ds1_row FROM temp_ds1
READ ds2_row FROM temp_ds2

WHILE NOT eof ON temp_ds1,temp_ds2
LOOP
    IF ( temp_ds1.key = temp_ds2.key ) OUTPUT JOIN ds1_row,ds2_row
    ELSIF ( temp_ds1.key <= temp_ds2.key ) READ ds1_row FROM temp_ds1
    ELSIF ( temp_ds1.key => temp_ds2.key ) READ ds2_row FROM temp_ds2
END LOOP
```

例如，下表显示了两个数据集 `temp_ds1` 和 `temp_ds2` 中的排序值。

表 9-3 已排序的数据集

| temp\_ds1 | temp\_ds2 |
| --------- | --------- |
| 10        | 20        |
| 20        | 20        |
| 30        | 40        |
| 40        | 40        |
| 50        | 40        |
| 60        | 40        |
| 70        | 40        |
| .         | 60        |
| .         | 70        |
| .         | 70        |

如下表所示，数据库首先读取 `temp_ds1` 中的 `10`，然后读取 `temp_ds2` 中的第一个值。由于 `temp_ds2` 中的 `20` 高于 `temp_ds1` 中的 `10`，数据库停止读取 `temp_ds2`。

表 9-4 从 temp\_ds1 中的 10 开始

| temp\_ds1         | temp\_ds2                       | 操作                                                                                        |
| ----------------- | ------------------------------- | --------------------------------------------------------------------------------------------- |
| 10 \[从此处开始\] | 20 \[从此处开始\] \[在此处停止\] | temp\_ds2 中的 20 高于 temp\_ds1 中的 10。停止。从 temp\_ds1 中的下一行重新开始。 |
| 20                | 20                              | N/A                                                                                           |
| 30                | 40                              | N/A                                                                                           |
| 40                | 40                              | N/A                                                                                           |
| 50                | 40                              | N/A                                                                                           |
| 60                | 40                              | N/A                                                                                           |
| 70                | 40                              | N/A                                                                                           |
| .                 | 60                              | N/A                                                                                           |
| .                 | 70                              | N/A                                                                                           |
| .                 | 70                              | N/A                                                                                           |

数据库继续处理 `temp_ds1` 中的下一个值 `20`。如下表所示，数据库继续遍历 `temp_ds2`。

表 9-5 从 temp\_ds1 中的 20 开始

| temp\_ds1         | temp\_ds2         | 操作                                                                                        |
| ----------------- | ----------------- | --------------------------------------------------------------------------------------------- |
| 10                | 20 \[从此处开始\] | 匹配。继续处理 temp\_ds2 中的下一个值。                                                    |
| 20 \[从此处开始\] | 20                | 匹配。继续处理 temp\_ds2 中的下一个值。                                                    |
| 30                | 40 \[在此处停止\] | temp\_ds2 中的 40 高于 temp\_ds1 中的 20。停止。从 temp\_ds1 中的下一行重新开始。 |
| 40                | 40                | N/A                                                                                           |
| 50                | 40                | N/A                                                                                           |
| 60                | 40                | N/A                                                                                           |
| 70                | 40                | N/A                                                                                           |
| .                 | 60                | N/A                                                                                           |
| .                 | 70                | N/A                                                                                           |
| .                 | 70                | N/A                                                                                           |

数据库继续处理 `temp_ds1` 中的下一行 `30`。数据库从上次匹配的值 `20` 处开始，然后遍历 `temp_ds2` 查找匹配项，如下表所示。

表 9-6 从 temp\_ds1 中的 30 开始

| temp\_ds1         | temp\_ds2                  | 操作                                                                                        |
| ----------------- | -------------------------- | --------------------------------------------------------------------------------------------- |
| 10                | 20                         | N/A                                                                                           |
| 20                | 20 \[从上次匹配处开始\]    | temp\_ds2 中的 20 低于 temp\_ds1 中的 30。继续处理 temp\_ds2 中的下一个值。            |
| 30 \[从此处开始\] | 40 \[在此处停止\]          | temp\_ds2 中的 40 高于 temp\_ds1 中的 30。停止。从 temp\_ds1 中的下一行重新开始。 |
| 40                | 40                         | N/A                                                                                           |
| 50                | 40                         | N/A                                                                                           |
| 60                | 40                         | N/A                                                                                           |
| 70                | 40                         | N/A                                                                                           |
| .                 | 60                         | N/A                                                                                           |
| .                 | 70                         | N/A                                                                                           |
| .                 | 70                         | N/A                                                                                           |

数据库继续处理 `temp_ds1` 中的下一行 `40`。如下表所示，数据库从 `temp_ds2` 中上次匹配的值 `20` 处开始，然后遍历 `temp_ds2` 查找匹配项。

表 9-7 从 temp\_ds1 中的 40 开始

| temp\_ds1         | temp\_ds2                  | 操作                                                                                        |
| ----------------- | -------------------------- | --------------------------------------------------------------------------------------------- |
| 10                | 20                         | N/A                                                                                           |
| 20                | 20 \[从上次匹配处开始\]    | temp\_ds2 中的 20 低于 temp\_ds1 中的 40。继续处理 temp\_ds2 中的下一个值。            |
| 30                | 40                         | 匹配。继续处理 temp\_ds2 中的下一个值。                                                    |
| 40 \[从此处开始\] | 40                         | 匹配。继续处理 temp\_ds2 中的下一个值。                                                    |
| 50                | 40                         | 匹配。继续处理 temp\_ds2 中的下一个值。                                                    |
| 60                | 40                         | 匹配。继续处理 temp\_ds2 中的下一个值。                                                    |
| 70                | 40                         | 匹配。继续处理 temp\_ds2 中的下一个值。                                                    |
| .                 | 60 \[在此处停止\]          | temp\_ds2 中的 60 高于 temp\_ds1 中的 40。停止。从 temp\_ds1 中的下一行重新开始。 |
| .                 | 70                         | N/A                                                                                           |
| .                 | 70                         | N/A                                                                                           |

数据库以这种方式继续，直到匹配 `temp_ds2` 中最后的 `70`。此场景说明，数据库在读取 `temp_ds1` 时，无需读取 `temp_ds2` 中的每一行。这是相对于嵌套循环连接的一个优势。

示例 9-5 使用索引的排序合并连接

以下查询使用 `department_id` 列连接 `employees` 和 `departments` 表，并按 `department_id` 对行排序，如下所示：

```
SELECT e.employee_id, e.last_name, e.first_name, e.department_id, 
       d.department_name
FROM   employees e, departments d
WHERE  e.department_id = d.department_id
ORDER BY department_id;
```

对 `DBMS_XPLAN.DISPLAY_CURSOR` 的查询显示，该计划使用了排序合并连接：

```
---------------------------------------------------------------------------
|Id| Operation                    | Name      |Rows|Bytes|Cost (%CPU)|Time|
---------------------------------------------------------------------------
| 0| SELECT STATEMENT             |            |    |     |5(100)|        |
| 1|  MERGE JOIN                  |            |106 |4028 |5 (20)|00:00:01|
| 2|   TABLE ACCESS BY INDEX ROWID|DEPARTMENTS | 27 | 432 |2  (0)|00:00:01|
| 3|    INDEX FULL SCAN           |DEPT_ID_PK  | 27 |     |1  (0)|00:00:01|
|*4|   SORT JOIN                  |            |107 |2354 |3 (34)|00:00:01|
| 5|    TABLE ACCESS FULL         |EMPLOYEES   |107 |2354 |2  (0)|00:00:01|
---------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------

   4 - access("E"."DEPARTMENT_ID"="D"."DEPARTMENT_ID")
       filter("E"."DEPARTMENT_ID"="D"."DEPARTMENT_ID")
```

这两个数据集分别是 `departments` 表和 `employees` 表。由于索引按 `department_id` 对 `departments` 表排序，数据库可以读取该索引并避免排序（第 3 步）。数据库只需要对 `employees` 表进行排序（第 4 步），这是最耗费 CPU 的操作。

示例 9-6 不使用索引的排序合并连接

您使用 `department_id` 列连接 `employees` 和 `departments` 表，并按 `department_id` 对行排序，如下所示。在本示例中，您指定 `NO_INDEX` 和 `USE_MERGE`，以强制优化器选择排序合并：

```
SELECT /*+ USE_MERGE(d e) NO_INDEX(d) */ e.employee_id, e.last_name, e.first_name, 
       e.department_id, d.department_name
FROM   employees e, departments d
WHERE  e.department_id = d.department_id
ORDER BY department_id;
```

对 `DBMS_XPLAN.DISPLAY_CURSOR` 的查询显示，该计划使用了排序合并连接：

```
---------------------------------------------------------------------------
| Id| Operation           | Name        | Rows| Bytes|Cost (%CPU)|Time    |
---------------------------------------------------------------------------
| 0 | SELECT STATEMENT    |             |     |      |   6 (100)|         |
| 1 |  MERGE JOIN         |             | 106 | 9540 |   6  (34)| 00:00:01|
| 2 |   SORT JOIN         |             |  27 |  567 |   3  (34)| 00:00:01|
| 3 |    TABLE ACCESS FULL| DEPARTMENTS |  27 |  567 |   2   (0)| 00:00:01|
|*4 |   SORT JOIN         |             | 107 | 7383 |   3  (34)| 00:00:01|
| 5 |    TABLE ACCESS FULL| EMPLOYEES   | 107 | 7383 |   2   (0)| 00:00:01|
---------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------

   4 - access("E"."DEPARTMENT_ID"="D"."DEPARTMENT_ID")
       filter("E"."DEPARTMENT_ID"="D"."DEPARTMENT_ID")
```

由于忽略了 `departments.department_id` 索引，优化器执行了一次排序，这使第 2 步和第 3 步的合计成本增加了 67%（从 `3` 增加到 `5`）。

#### 排序合并连接控制

`USE_MERGE` 提示指示优化器使用排序合并连接。

在某些情况下，使用 `USE_MERGE` 提示覆盖优化器的决定可能是有意义的。例如，优化器可以在查询中选择对表执行全表扫描并避免排序操作。但是，由于大表是通过索引和单块读取来访问的，而不是通过更快的全表扫描来访问的，因此成本会增加。

> 另请参阅：
> 
> [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF50702)，以了解 `USE_MERGE` 提示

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

![alt=图 9-7 的说明如下](../.img/tgsql_tgsql_vm_097.png)  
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

## 连接优化（Join Optimizations）

连接优化使连接操作更加高效。

### 布隆过滤器（Bloom Filters）

**布隆过滤器（Bloom filter）**以其发明者 Burton Bloom 的名字命名，是一种用于测试集合成员资格的低内存数据结构。

布隆过滤器能正确判断元素不在集合中，但也可能错误地判断元素在集合中。因此，不可能出现假阴性（false negative），但可能出现假阳性（false positive）。

#### 布隆过滤器的用途

布隆过滤器测试一个值集合，以确定这些值是否是另一个集合的成员。

例如，一个集合是 (10,20,30,40)，第二个集合是 (10,30,60,70)。布隆过滤器可以确定 60 和 70 必定被排除在第一个集合之外，而 10 和 30 可能是其成员。当存储过滤器所需的内存量相对于数据集中的数据量较小，且大多数数据预计无法通过成员资格测试时，布隆过滤器尤为有用。

Oracle Database 将布隆过滤器用于多种特定目标，包括以下方面：

-   减少并行查询中传输给从属进程（slave process）的数据量，尤其是在数据库因行不满足连接条件而丢弃大部分行时
    
-   在连接中构建分区访问列表时消除不需要的分区，即分区修剪（partition pruning）
    
-   测试数据是否存在于服务器结果缓存（server result cache）中，从而避免磁盘读取
    
-   在 Exadata 存储单元（cell）中过滤成员，尤其是在星型模式（star schema）中连接大型事实表（fact table）和小型维度表（dimension table）时
    

布隆过滤器可同时用于并行处理和串行处理中。

#### 布隆过滤器的工作原理

布隆过滤器使用位数组（bit array）来指示集合的包含关系。

例如，数组中的 8 个元素（此示例中使用的任意数字）初始设置为 `0`：

```
e1 e2 e3 e4 e5 e6 e7 e8
 0  0  0  0  0  0  0  0
```

该数组表示一个集合。为了在此数组中表示输入值 i，对 i 应用三个独立的哈希函数（三个是任意选择的），每个函数生成一个介于 `1` 和 `8` 之间的哈希值：

```
f1(i) = h1
f2(i) = h2
f3(i) = h3
```

例如，要将值 `17` 存储在此数组中，哈希函数将 i 设置为 `17`，然后返回以下哈希值：

```
f1(17) = 5
f2(17) = 3
f3(17) = 5
```

在前面的示例中，两个哈希函数恰好返回了相同的值 `5`，这称为哈希冲突（hash collision）。由于不同的哈希值为 `5` 和 `3`，因此数组中的第 5 个和第 3 个元素被设置为 `1`：

```
e1 e2 e3 e4 e5 e6 e7 e8
 0  0  1  0  1  0  0  0
```

测试 `17` 是否为集合成员则逆转此过程。要测试集合是否排除值 `17`，元素 `3` 或元素 `5` 中必须有一个包含 `0`。如果任一元素中存在 `0`，则集合不可能包含 `17`。因此不可能出现假阴性。

要测试集合是否包含 `17`，元素 `3` 和元素 `5` 必须都包含 `1` 值。然而，如果测试显示两个元素都为 `1`，则集合仍有可能不包含 `17`。因此可能出现假阳性。例如，以下数组可能表示值 `22`，它在元素 `3` 和元素 `5` 上也都为 `1`：

```
e1 e2 e3 e4 e5 e6 e7 e8
 1  0  1  0  1  0  0  0
```

#### 布隆过滤器控制

优化器（optimizer）自动决定是否使用布隆过滤器。

若要覆盖优化器的决策，请使用提示（hint）`PX_JOIN_FILTER` 和 `NO_PX_JOIN_FILTER`。

> 另请参阅：
> 
> [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF50585)以了解有关布隆过滤器提示的更多信息

#### 布隆过滤器元数据

`V$` 视图中包含有关布隆过滤器的元数据。

您可以查询以下视图：

-   `V$SQL_JOIN_FILTER`
    
    该视图显示活动布隆过滤器过滤掉的行数（`FILTERED` 列）和测试的行数（`PROBED` 列）。
    
-   `V$PQ_TQSTAT`
    
    该视图显示在执行树的每个阶段中通过每个并行执行服务器（parallel execution server）处理的行数。您可以使用它来监视布隆过滤器在多大程度上减少了并行进程之间的数据传输。
    

在执行计划（execution plan）中，布隆过滤器由 `Operation` 列中的关键字 `JOIN FILTER` 和 `Name` 列中的前缀 `:BF` 表示，如下面计划片段中的第 9 步所示：

```
---------------------------------------------------------------------------
| Id  | Operation                 | Name     |    TQ  |IN-OUT| PQ Distrib |
---------------------------------------------------------------------------
...
|   9 |      JOIN FILTER CREATE   | :BF0000  |  Q1,03 | PCWP |            |
```

在计划的 `Predicate Information` 部分中，包含以字符串 `SYS_OP_BLOOM_FILTER` 开头的函数的过滤器表示使用了布隆过滤器。

#### 布隆过滤器：示例场景

在此示例中，并行查询将 `sales` 事实表与 `products` 和 `times` 维度表连接，并按财周（fiscal week）`18` 进行过滤。

```
SELECT /*+ parallel(s) */ p.prod_name, s.quantity_sold
FROM   sh.sales s, sh.products p, sh.times t 
WHERE  s.prod_id = p.prod_id
AND    s.time_id = t.time_id
AND    t.fiscal_week_number = 18;
```

查询 `DBMS_XPLAN.DISPLAY_CURSOR` 会提供以下输出：

```
SELECT * FROM
  TABLE(DBMS_XPLAN.DISPLAY_CURSOR(format => 'BASIC,+PARALLEL,+PREDICATE'));

EXPLAINED SQL STATEMENT:
------------------------
SELECT /*+ parallel(s) */ p.prod_name, s.quantity_sold FROM sh.sales s,
sh.products p, sh.times t WHERE s.prod_id = p.prod_id AND s.time_id =
t.time_id AND t.fiscal_week_number = 18
 
Plan hash value: 1183628457
 
---------------------------------------------------------------------------
| Id | Operation                  | Name     |    TQ  |IN-OUT| PQ Distrib |
---------------------------------------------------------------------------
|  0 | SELECT STATEMENT           |          |        |      |            |
|  1 |  PX COORDINATOR            |          |        |      |            |
|  2 |   PX SEND QC (RANDOM)      | :TQ10003 |  Q1,03 | P->S | QC (RAND)  |
|* 3 |    HASH JOIN BUFFERED      |          |  Q1,03 | PCWP |            |
|  4 |     PX RECEIVE             |          |  Q1,03 | PCWP |            |
|  5 |      PX SEND BROADCAST     | :TQ10001 |  Q1,01 | S->P | BROADCAST  |
|  6 |       PX SELECTOR          |          |  Q1,01 | SCWC |            |
|  7 |        TABLE ACCESS FULL   | PRODUCTS |  Q1,01 | SCWP |            |
|* 8 |     HASH JOIN              |          |  Q1,03 | PCWP |            |
|  9 |      JOIN FILTER CREATE    | :BF0000  |  Q1,03 | PCWP |            |
| 10 |       BUFFER SORT          |          |  Q1,03 | PCWC |            |
| 11 |        PX RECEIVE          |          |  Q1,03 | PCWP |            |
| 12 |         PX SEND HYBRID HASH| :TQ10000 |        | S->P | HYBRID HASH|
|*13 |          TABLE ACCESS FULL | TIMES    |        |      |            |
| 14 |      PX RECEIVE            |          |  Q1,03 | PCWP |            |
| 15 |       PX SEND HYBRID HASH  | :TQ10002 |  Q1,02 | P->P | HYBRID HASH|
| 16 |        JOIN FILTER USE     | :BF0000  |  Q1,02 | PCWP |            |
| 17 |         PX BLOCK ITERATOR  |          |  Q1,02 | PCWC |            |
|*18 |          TABLE ACCESS FULL | SALES    |  Q1,02 | PCWP |            |
---------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
 
   3 - access("S"."PROD_ID"="P"."PROD_ID")
   8 - access("S"."TIME_ID"="T"."TIME_ID")
  13 - filter("T"."FISCAL_WEEK_NUMBER"=18)
  18 - access(:Z>=:Z AND :Z<=:Z)
       filter(SYS_OP_BLOOM_FILTER(:BF0000,"S"."TIME_ID"))
```

单个服务器进程扫描 `times` 表（第 13 步），然后使用混合哈希（hybrid hash）分布方法将行发送到并行执行服务器（第 12 步）。集合 `Q1,03` 中的进程创建布隆过滤器（第 9 步）。集合 `Q1,02` 中的进程并行扫描 `sales`（第 18 步），然后在将行通过混合哈希分布发送到集合 `Q1,03`（第 15 步）之前，使用布隆过滤器丢弃 `sales` 中的行（第 16 步）。集合 `Q1,03` 中的进程将 `times` 的行与过滤后的 `sales` 行进行哈希连接（第 8 步）。集合 `Q1,01` 中的进程扫描 `products`（第 7 步），然后将行发送到 `Q1,03`（第 5 步）。最后，`Q1,03` 中的进程将 `products` 的行与上一个哈希连接生成的行进行连接（第 3 步）。

下图说明了基本过程。

图 9-8 布隆过滤器

![alt=图 9-8 的说明如下](../.img/tgsql_tgsql_vm_082.png)  
[“图 9-8 布隆过滤器”的说明](img_text/tgsql_vm_082.zh.md)

### 分区连接（Partition-Wise Joins）

**分区连接（partition-wise join）**是一种优化，它将两个表（其中一个表必须按连接键（join key）分区）之间的大型连接划分为多个较小的连接。

分区连接分为以下两种：

-   全分区连接（full partition-wise join）
    
    两个表必须按各自的连接键等分区（equipartitioned），或使用引用分区（reference partitioning）（即通过引用约束（referential constraint）相关联）。数据库将一个大型连接划分为多个较小的连接，这些较小连接分别在来自两个被连接表的两个分区之间进行。
    
-   部分分区连接（partial partition-wise join）
    
    只有一个表按连接键分区。另一个表可以分区，也可以不分区。
    

> 另请参阅：
> 
> [Oracle Database VLDB 和分区指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=VLDBG00402)详细说明了分区连接

#### 分区连接的用途

当连接并行执行时，分区连接通过最大限度地减少并行执行服务器之间交换的数据量来缩短查询响应时间。

此技术可显著缩短响应时间，并提高 CPU 和内存的利用率。在 Oracle 真实应用集群（Oracle RAC）环境中，分区连接还可避免或至少限制互连（interconnect）上的数据流量，这是大规模连接操作实现良好可扩展性（scalability）的关键。

#### 分区连接的工作原理

当数据库在不使用分区连接的情况下串行连接两个分区表时，由单个服务器进程执行连接。

在下面的图示中，该连接不是分区连接，因为服务器进程将表 `t1` 的每个分区与表 `t2` 的每个分区进行连接。

图 9-9 非分区连接

![alt=图 9-9 的说明如下](../.img/tgsql_tgsql_vm_085.png)  
[“图 9-9 非分区连接”的说明](img_text/tgsql_vm_085.zh.md)

##### 全分区连接的工作原理

数据库可以串行或并行执行全分区连接。

下图显示了并行执行的全分区连接。在这种情况下，并行粒度（granule of parallelism）是一个分区。每个并行执行服务器成对连接分区。例如，第一个并行执行服务器将 `t1` 的第一个分区与 `t2` 的第一个分区进行连接。然后，并行执行协调器（parallel execution coordinator）组装结果。

图 9-10 并行全分区连接

![alt=图 9-10 的说明如下](../.img/tgsql_tgsql_vm_084.png)  
[“图 9-10 并行全分区连接”的说明](img_text/tgsql_vm_084.zh.md)

全分区连接还可以将分区与子分区（subpartition）进行连接，这在两个表使用不同分区方法时非常有用。例如，`customers` 按哈希（hash）分区，而 `sales` 按范围（range）分区。如果按哈希对 `sales` 进行子分区，则数据库可以在 `customers` 的哈希分区与 `sales` 的哈希子分区之间执行全分区连接。

在执行计划中，连接之前出现分区操作即表示存在全分区连接，如下面的片段所示：

```
|   8 |         PX PARTITION HASH ALL|
|*  9 |          HASH JOIN           |
```

> 另请参阅：
> 
> [Oracle Database VLDB 和分区指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=VLDBG1241)详细说明了全分区连接，并包含多个示例

##### 部分分区连接的工作原理

部分分区连接与全分区连接不同，必须并行执行。

下图显示了已分区的 `t1` 与未分区的 `t2` 之间的部分分区连接。

图 9-11 部分分区连接

![alt=图 9-11 的说明如下](../.img/tgsql_tgsql_vm_083.png)  
[“图 9-11 部分分区连接”的说明](img_text/tgsql_vm_083.zh.md)

由于 `t2` 未分区，一组并行执行服务器必须根据需要从 `t2` 生成分区。然后，另一组并行执行服务器将 `t1` 的分区与动态生成的分区进行连接。并行执行协调器组装结果。

在执行计划中，操作 `PX SEND PARTITION (KEY)` 表示部分分区连接，如下面的片段所示：

```
|  11 |            PX SEND PARTITION (KEY)    |
```

> 另请参阅：
> 
> [Oracle Database VLDB 和分区指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=VLDBG1247)详细说明了全分区连接，并包含多个示例

### 内存连接组（In-Memory Join Groups）

连接组（join group）是用户创建的对象，它列出两个或更多可以进行有意义连接的列。

在某些查询中，连接组可消除解压列值和计算列值哈希所带来的性能开销。连接组需要内存列存储（In-Memory Column Store，即 IM 列存储）。

> 另请参阅：
> 
> [Oracle Database 内存指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=INMEM-GUID-3E5491C4-B345-4A8E-8B1B-8DC150C8A797)以了解如何使用连接组优化内存查询
