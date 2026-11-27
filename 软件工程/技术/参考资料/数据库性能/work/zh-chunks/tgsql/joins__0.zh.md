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

![alt=图 9-1 的说明如下](.img/tgsql_tgsql_vm_086.png)  
["图 9-1 连接树"的说明](img_text/tgsql_vm_086.zh.md)

连接的输入可以是先前连接的结果集。如果连接树的每个内部节点的右子节点都是表，则该树称为[左深连接树（left deep join tree）](glossary.zh.md)，如下面的示例所示。大多数连接树都是左深连接。

图 9-2 左深连接树

![alt=图 9-2 的说明如下](.img/tgsql_tgsql_vm_087.png)  
["图 9-2 左深连接树"的说明](img_text/tgsql_vm_087.zh.md)

如果连接树的每个内部节点的左子节点都是表，则该树称为[右深连接树（right deep join tree）](glossary.zh.md)，如下面的示意图所示。

图 9-3 右深连接树

![alt=图 9-3 的说明如下](.img/tgsql_tgsql_vm_088.png)  
["图 9-3 右深连接树"的说明](img_text/tgsql_vm_088.zh.md)

如果连接树的内部节点的左子节点或右子节点可以是连接节点，则该树称为[丛状连接树（bushy join tree）](glossary.zh.md)。在下面的示例中，`table4` 是连接节点的右子节点，`table1` 是连接节点的左子节点，`table2` 是连接节点的左子节点。

图 9-4 丛状连接树

![alt=图 9-4 的说明如下](.img/tgsql_tgsql_vm_089.png)  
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

![alt=图 9-5 的说明如下](.img/tgsql_tgsql_vm_080.png)  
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
