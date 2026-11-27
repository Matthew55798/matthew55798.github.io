# 8 优化器访问路径（Optimizer Access Paths）

**访问路径（access path）**是查询用于从行源（row source）中检索行的技术。

## 访问路径简介

**行源（row source）**是执行计划中某一步骤返回的一组行。行源可以是表、视图或连接（join）或分组操作的结果。

一元操作（如[访问路径](glossary.zh.md)——查询用于从行源中检索行的技术）接受单个行源作为输入。例如，全表扫描（full table scan）就是从单个行源中检索行。相比之下，连接是二元操作，恰好接收两个行源的输入。

数据库针对不同的关系数据结构使用不同的访问路径。下表概括了主要数据结构的常见访问路径。

表 8-1 数据结构与访问路径

| 访问路径                                                | 堆组织表 | B 树索引和 IOT | 位图索引 | 表簇 |
| ------------------------------------------------------- | -------- | -------------- | -------- | ---- |
| [全表扫描](optimizer-access-paths.zh.md)                 | x        |                |          |      |
| [按 Rowid 访问表](optimizer-access-paths.zh.md)          | x        |                |          |      |
| [采样表扫描](optimizer-access-paths.zh.md)               | x        |                |          |      |
| [索引唯一扫描](optimizer-access-paths.zh.md)             |          | x              |          |      |
| [索引范围扫描](optimizer-access-paths.zh.md)             |          | x              |          |      |
| [索引全扫描](optimizer-access-paths.zh.md)               |          | x              |          |      |
| [索引快速全扫描](optimizer-access-paths.zh.md)           |          | x              |          |      |
| [索引跳跃扫描](optimizer-access-paths.zh.md)             |          | x              |          |      |
| [索引连接扫描](optimizer-access-paths.zh.md)             |          | x              |          |      |
| [位图索引单值](optimizer-access-paths.zh.md)             |          |                | x        |      |
| [位图索引范围扫描](optimizer-access-paths.zh.md)         |          |                | x        |      |
| [位图合并](optimizer-access-paths.zh.md)                 |          |                | x        |      |
| 位图索引范围扫描                                          |          |                | x        |      |
| [簇扫描](optimizer-access-paths.zh.md)                   |          |                |          | x    |
| [哈希扫描](optimizer-access-paths.zh.md)                 |          |                |          | x    |

优化器会考虑各种可能的执行计划，然后为每个计划分配一个[成本](glossary.zh.md)。优化器选择成本最低的计划。通常，对于检索表行小子集的语句，索引访问路径更高效；而在访问表的大部分数据时，全表扫描更高效。

> 另请参阅：
>
> -   "[连接（Joins）](joins.zh.md)"
>     
> -   "[基于成本的优化](query-optimizer-concepts.zh.md)"
>     
> -   有关这些结构的概述，请参见 [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT88798)

## 表访问路径

表是 Oracle 数据库中最基本的数据组织单元。

关系表是最常见的表类型。关系表具有以下组织结构特征：

-   [堆组织表](glossary.zh.md)不以任何特定顺序存储行。
    
-   [索引组织表](glossary.zh.md)根据主键值对行进行排序。
    
-   [外部表](glossary.zh.md)是一种只读表，其元数据存储在数据库中，但数据存储在数据库之外。
    

> 另请参阅：
>
> -   有关表的概述，请参见 [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT211)
>     
> -   要了解如何管理表，请参见 [Oracle Database Administrator’s Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN015)

### 关于堆组织表的访问

默认情况下，表按堆（heap）方式组织，这意味着数据库会将行放置在最合适的位置，而不是按用户指定的顺序存放。

当用户添加行时，数据库会将行放置到数据段（data segment）中第一个可用的空闲空间。不保证行按插入顺序被检索。

#### 数据块和段中的行存储：入门

数据库将行存储在数据块（data block）中。在表中，数据库可以将行写入块的底部区域的任何位置。Oracle Database 使用块开销（block overhead）来管理块本身，块开销包含行目录（row directory）和表目录（table directory）。

一个区（extent）由逻辑上连续的数据块组成。这些块在磁盘上可能不是物理连续的。一个段（segment）是包含表空间（tablespace）内某个逻辑存储结构全部数据的一组区。例如，Oracle Database 会分配一个或多个区来构成表的数据段。数据库还会分配一个或多个区来构成表的索引段。

默认情况下，对于永久、本地管理的表空间，数据库使用自动段空间管理（automatic segment space management，ASSM）。当会话首次向表插入数据时，数据库会格式化一个位图块。该位图跟踪段中的块。数据库使用位图查找空闲块，然后在写入每个块之前对其进行格式化。ASSM 将插入操作分散到各块中，以避免并发问题。

高水位线（high water mark，HWM）是段中的一个位置点，超过该点的数据块是未格式化的，且从未被使用过。在 HWM 之下，块可能是已格式化并已写入、已格式化但为空、或未格式化的。低高水位线（low HWM）标记的位置点以下的所有块都已知是已格式化的，因为它们包含数据或曾经包含数据。

在全表扫描期间，数据库读取直到低 HWM 的所有块（这些块已知是已格式化的），然后读取段位图，以确定 HWM 与低 HWM 之间哪些块已格式化且可以安全读取。数据库知道不会读取 HWM 之后的块，因为这些块是未格式化的。

> 另请参阅：
>
> 要了解数据块存储，请参见 [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT302)

#### Rowid 对行访问的重要性

堆组织表中的每一行都有一个对该表唯一的 rowid，它对应于行片段（row piece）的物理地址。rowid 是行的 10 字节物理地址。

rowid 指向特定的文件、块和行号。例如，在 rowid `AAAPecAAFAAAABSAAA` 中，最后的 `AAA` 表示行号。行号是行目录条目（row directory entry）的索引。行目录条目包含指向行在块上位置的指针。

数据库有时可以在块的底部区域移动行。例如，如果启用了行移动（row movement），则行可能会因分区键更新、闪回表（Flashback Table）操作、收缩表操作等原因而移动。如果数据库在块内移动行，则数据库会更新行目录条目以修改指针。rowid 保持不变。

Oracle Database 在内部使用 rowid 来构建索引。例如，B 树索引（B-tree index）中的每个键都与一个指向关联行地址的 rowid 相关联。物理 rowid 提供了对表行尽可能快的访问，使数据库只需一次 I/O（输入/输出）即可检索一行。

> 另请参阅：
>
> 要了解 rowid，请参见 [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT1130)

#### 直接路径读取（direct path read）

在**直接路径读取（direct path read）**中，数据库将缓冲区从磁盘直接读入 PGA，完全绕过 SGA。

下图显示了分散读取（scattered read）和顺序读取（sequential read）（二者将缓冲区存储在 SGA 中）与直接路径读取之间的区别。

图 8-1 直接路径读取

![alt=图 8-1 的说明如下](../.img/tgsql_pfgrf210.png)  
["图 8-1 直接路径读取"的说明](img_text/pfgrf210.zh.md)

Oracle Database 可能执行直接路径读取的情形包括：

-   执行 `CREATE TABLE AS SELECT` 语句
    
-   执行 `ALTER REBUILD` 或 `ALTER MOVE` 语句
    
-   从临时表空间读取
    
-   并行查询
    
-   从 LOB 段读取
    

> 另请参阅：
>
> 要了解直接路径读取的等待事件，请参见 [Oracle Database Performance Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TGDBA-GUID-2833BD11-FDF6-4134-A0DD-62E8CB32AE2C)

### 全表扫描

**全表扫描（full table scan）**读取表中的所有行，然后过滤掉那些不满足选择条件的行。

#### 优化器何时考虑使用全表扫描

通常，当优化器无法使用其他访问路径，或另一个可用的访问路径成本更高时，优化器会选择全表扫描。

下表显示了选择全表扫描的典型原因。

表 8-2 选择全表扫描的典型原因

| 原因                                                                                             | 说明                                                                                                                                                                                                                                                                                                                                                                                                                                       | 了解更多                                                                                                                                                          |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 不存在索引。                                                                                     | 如果不存在索引，则优化器会使用全表扫描。                                                                                                                                                                                                                                                                                                                                                                                                   | [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT-GUID-DE7A95BC-6E4A-47EA-9FC5-B85B54F8CF41)                |
| 查询谓词对索引列应用了函数。                                                                     | 除非索引是基于函数的索引（function-based index），否则数据库对列的值进行索引，而不是对应用函数后的列值进行索引。一个典型的应用级错误是：对字符列（如 `char_col`）建立索引，然后使用 `WHERE char_col=1` 之类的语法查询该列。数据库会隐式地对常量数字 `1` 应用 `TO_NUMBER` 函数，这会阻止索引的使用。                                                                         | [Oracle Database Development Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-44AD4D28-A056-4977-B2F7-AC1BC50EDC87)             |
| 发出了 `SELECT COUNT(*)` 查询，且存在索引，但索引列包含空值（null）。                            | 优化器无法使用该索引统计表行数，因为索引不能包含空值条目。                                                                                                                                                                                                                                                                                                                                                                                 | "[B 树索引与空值](optimizer-access-paths.zh.md)"                                                                                                                  |
| 查询谓词未使用 B 树索引的前导列。                                                                | 例如，可能在 `employees(first_name,last_name)` 上存在索引。如果用户发出带谓词 `WHERE last_name='KING'` 的查询，则优化器可能不会选择索引，因为列 `first_name` 不在谓词中。但是，在这种情况下，优化器可能会选择使用索引跳跃扫描（index skip scan）。                                                                                                                          | "[索引跳跃扫描](optimizer-access-paths.zh.md)"                                                                                                                    |
| 查询是[非选择性的（unselective）](glossary.zh.md)。                                               | 如果优化器确定查询需要表中大部分块，则即使有可用索引，它也会使用全表扫描。全表扫描可以使用更大的 I/O 调用。较少的大的 I/O 调用比较多的小的调用成本更低。                                                                                                                                                                                                                     | "[选择率（Selectivity）](query-optimizer-concepts.zh.md)"                                                                                                         |
| 表统计信息已过期。                                                                               | 例如，某个表原先很小，但现在已变得很大。如果表统计信息已过期且不能反映表的当前大小，则优化器无法知道索引现在比全表扫描更高效。                                                                                                                                                                                                                                               | "[优化器统计信息简介](optimizer-statistics-concepts.zh.md)"                                                                                                       |
| 表很小。                                                                                         | 如果表中的高水位线以下包含的块数少于 n，其中 n 等于 `DB_FILE_MULTIBLOCK_READ_COUNT` 初始化参数的设置值，则全表扫描可能比索引范围扫描成本更低。无论访问的表所占比例如何，也不论是否存在索引，该扫描都可能成本更低。                                                                                             | [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-69E45087-14DF-492B-B55A-8F2E936947A5)               |
| 表的并行度较高。                                                                                 | 表的高并行度会使优化器偏向于选择全表扫描而非范围扫描。查询 `ALL_TABLES.DEGREE` 列中的值以确定并行度。                                                                                                                                                                                                                                                                      | [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-6823CD28-0681-468E-950B-966C6F71325D)               |
| 查询使用了全表扫描提示。                                                                         | 提示 ``FULL(`table` `alias`)`` 指示优化器使用全表扫描。                                                                                                                                                                                                                                                                                                                                                                                     | [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF-GUID-581F6C91-1395-4ED0-81DE-59AE168FE183)  |

#### 全表扫描的工作方式

在全表扫描中，数据库顺序读取高水位线以下的每个已格式化块。数据库只读取每个块一次。

下图描绘了对表段的扫描，显示了扫描如何跳过高水位线以下未格式化的块。

图 8-2 高水位线

![alt=图 8-2 的说明如下](../.img/tgsql_cncpt371.png)  
["图 8-2 高水位线"的说明](img_text/cncpt371.zh.md)

由于这些块是相邻的，数据库可以通过发出大于单个块的 I/O 调用来加快扫描速度，这称为[多块读取（multiblock read）](glossary.zh.md)。读取调用的大小范围从一个块到 `DB_FILE_MULTIBLOCK_READ_COUNT` 初始化参数指定的块数。例如，将该参数设置为 `4` 会指示数据库在单次调用中读取最多 4 个块。

全表扫描期间的块缓存算法很复杂。例如，数据库会根据表是小表还是大表而以不同方式缓存块。

> 另请参阅：
>
> -   "[表 19-2](influencing-the-optimizer.zh.md)"
>     
> -   有关默认缓存模式的概述，请参见 [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT1224)
>     
> -   要了解 `DB_FILE_MULTIBLOCK_READ_COUNT` 初始化参数，请参见 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10037)

#### 全表扫描：示例

此示例扫描 `hr.employees` 表。

以下语句查询月薪超过 4000 美元的记录：

```
SELECT salary 
FROM   hr.employees 
WHERE  salary > 4000;
```

示例 8-1 全表扫描

以下计划是使用 `DBMS_XPLAN.DISPLAY_CURSOR` 函数检索到的。由于 `salary` 列上不存在索引，优化器无法使用索引范围扫描，因此使用全表扫描。

```
SQL_ID  54c20f3udfnws, child number 0
-------------------------------------
select salary from hr.employees where salary > 4000
 
Plan hash value: 3476115102
 
---------------------------------------------------------------------------
| Id| Operation         | Name      | Rows | Bytes |Cost (%CPU)| Time     |
---------------------------------------------------------------------------
|  0| SELECT STATEMENT  |           |      |       |    3 (100)|          |
|* 1|  TABLE ACCESS FULL| EMPLOYEES |   98 |  6762 |    3   (0)| 00:00:01 |
---------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
 
   1 - filter("SALARY">4000)
```

### 按 Rowid 访问表

**rowid** 是数据存储位置的内部表示形式。

行的 rowid 指定包含该行的数据文件和数据块，以及该行在块中的位置。通过指定 rowid 来定位行是检索单行最快的方式，因为它指定了行在数据库中的确切位置。

> 注意：
>
> Rowid 在不同版本之间可能会发生变化。不建议基于位置访问数据，因为行可能会移动。

> 另请参阅：
>
> 要了解有关 rowid 的更多信息，请参见 [Oracle Database Development Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-E8E35A33-F4CF-49CB-B2F2-45754F1082DA)

#### 优化器何时选择按 Rowid 访问表

在大多数情况下，数据库会在扫描一个或多个索引之后按 rowid 访问表。

但是，按 rowid 访问表不一定跟在每次索引扫描之后。如果索引包含所有需要的列，则可能不会发生按 rowid 的访问。

#### 按 Rowid 访问表的工作方式

要按 rowid 访问表，数据库需要执行多个步骤。

数据库执行以下操作：

1.  获取所选行的 rowid，可以从语句的 `WHERE` 子句获取，也可以通过一个或多个索引的索引扫描获取
    
    对于语句中索引未包含的列，可能需要进行表访问。
    
2.  根据 rowid 在表中定位每个所选行
    

#### 按 Rowid 访问表：示例

此示例演示对 `hr.employees` 表的 rowid 访问。

假定您运行以下查询：

```
SELECT * 
FROM   employees 
WHERE  employee_id > 190;
```

以下计划的步骤 2 显示了对 `hr.employees` 表上 `emp_emp_id_pk` 索引的范围扫描。数据库使用从索引中获取的 rowid 来查找 `employees` 表中对应的行，然后检索这些行。步骤 1 中显示的 `BATCHED` 访问意味着数据库先从索引中检索少量 rowid，然后尝试按块顺序访问行，以提高聚簇性（clustering）并减少数据库必须访问块的次数。

```
--------------------------------------------------------------------------------
|Id| Operation                           | Name     |Rows|Bytes|Cost(%CPU)|Time|
--------------------------------------------------------------------------------
| 0| SELECT STATEMENT                    |             |  |    |2(100)|        |
| 1|  TABLE ACCESS BY INDEX ROWID BATCHED|EMPLOYEES    |16|1104|2  (0)|00:00:01|
|*2|   INDEX RANGE SCAN                  |EMP_EMP_ID_PK|16|    |1  (0)|00:00:01|
--------------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
 
   2 - access("EMPLOYEE_ID">190)
```

### 采样表扫描

**采样表扫描（sample table scan）**从简单表或复杂的 `SELECT` 语句（例如涉及连接和视图的语句）中检索数据的随机样本。

#### 优化器何时选择采样表扫描

当语句的 `FROM` 子句包含 `SAMPLE` 关键字时，数据库会使用采样表扫描。

`SAMPLE` 子句有以下形式：

-   `SAMPLE` `(``sample_percent``)`
    
    数据库读取表中指定百分比的行来执行采样表扫描。
    
-   `SAMPLE BLOCK` `(``sample_percent``)`
    
    数据库读取表中指定百分比的块来执行采样表扫描。
    

sample\_percent 指定要包含在样本中的总行数或总块数的百分比。该值必须介于 `.000001` 到 `100`（含 `.000001`，但不含 `100`）之间。此百分比表示在块采样中，每行或每簇行被选入样本的概率。这并不意味着数据库恰好检索 sample\_percent 的行。

> 注意：
>
> 块采样只能在全表扫描或索引快速全扫描期间进行。如果存在更高效的执行路径，则数据库不会对块进行采样。要确保对特定表或索引进行块采样，请使用 `FULL` 或 `INDEX_FFS` 提示。

> 另请参阅：
>
> -   "[使用提示影响优化器](influencing-the-optimizer.zh.md)"
>     
> -   要了解 `SAMPLE` 子句，请参见 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF55293)

#### 采样表扫描：示例

此示例使用采样表扫描来访问 `employees` 表中 1% 的数据，按块而不是按行进行采样。

示例 8-2 采样表扫描

```
SELECT * FROM hr.employees SAMPLE BLOCK (1);
```

此语句的 `EXPLAIN PLAN` 输出可能如下所示：

```
-------------------------------------------------------------------------
| Id  | Operation            |  Name       | Rows  | Bytes | Cost (%CPU)|
-------------------------------------------------------------------------
|   0 | SELECT STATEMENT     |             |     1 |    68 |     3  (34)|
|   1 |  TABLE ACCESS SAMPLE | EMPLOYEES   |     1 |    68 |     3  (34)|
-------------------------------------------------------------------------
```

### 内存表扫描

**内存扫描（In-Memory scan）**从内存列存储（In-Memory Column Store，IM 列存储）中检索行。

IM 列存储是 SGA 中的一个可选区域，它以针对快速扫描优化的特殊列格式（columnar format）存储表和分区的副本。

> 另请参阅：
>
> 有关 IM 列存储的介绍，请参见 [Oracle Database In-Memory Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=INMEM-GUID-BFA53515-7643-41E5-A296-654AB4A9F9E7)

#### 优化器何时选择内存表扫描

优化器成本模型（cost model）会感知 IM 列存储中的内容。

当用户执行引用 IM 列存储中表的查询时，优化器会计算所有可能的访问方法（包括内存表扫描）的成本，并选择成本最低的访问方法。

#### In-Memory 查询控制

您可以使用初始化参数控制 In-Memory 查询。

以下数据库初始化参数会影响 In-Memory 功能：

-   `INMEMORY_QUERY`
    
    此参数在会话或系统级别启用或禁用数据库的 In-Memory 查询。当您想要测试使用和不使用 IM 列存储的工作负载时，此参数很有用。
    
-   `OPTIMIZER_INMEMORY_AWARE`
    
    此参数启用（`TRUE`）或禁用（`FALSE`）对优化器成本模型、表扩展（table expansion）、布隆过滤器（bloom filter）等所做的所有 In-Memory 增强功能。将该参数设置为 `FALSE` 会使优化器在优化 SQL 语句期间忽略表的 In-Memory 属性。
    
-   `OPTIMIZER_FEATURES_ENABLE`
    
    当设置为低于 `12.1.0.2` 的值时，此参数的效果与将 `OPTIMIZER_INMEMORY_AWARE` 设置为 `FALSE` 相同。
    

要启用或禁用 In-Memory 查询，您可以指定 `INMEMORY` 或 `NO_INMEMORY` 提示，它们是 `INMEMORY_QUERY` 初始化参数在单查询级别的等效形式。如果 SQL 语句使用 `INMEMORY` 提示，但其引用的对象尚未加载到 IM 列存储中，则数据库在执行该语句前不会等待该对象在 IM 列存储中完成填充（populate）。但是，对该对象的首次访问会触发该对象在 IM 列存储中的填充。

> 另请参阅：
>
> -   要了解有关 `INMEMORY_QUERY`、`OPTIMIZER_INMEMORY_AWARE` 和 `OPTIMIZER_FEATURES_ENABLE` 初始化参数的更多信息，请参见 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10351)
>     
> -   要了解有关 `INMEMORY` 提示的更多信息，请参见 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF56788)

#### 内存表扫描：示例

此示例显示包含 `TABLE ACCESS INMEMORY` 操作的执行计划。

以下示例显示对 `oe.product_information` 表的查询，该表已使用 `INMEMORY HIGH` 选项进行了修改。

示例 8-3 内存表扫描

```
SELECT * 
FROM   oe.product_information
WHERE  list_price > 10 
ORDER BY product_id
```

此语句的计划可能如下所示，其中步骤 2 中的 `INMEMORY` 关键字表示该对象的部分或全部是从 IM 列存储访问的：

```
SQL> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR);

SQL_ID  2mb4h57x8pabw, child number 0
-------------------------------------
select * from oe.product_information where list_price > 10 order byproduct_id

Plan hash value: 2256295385
-------------------------------------------------------------------------------------------
|Id| Operation                   | Name                |Rows|Bytes|TempSpc|Cost(%CPU)|Time|
-------------------------------------------------------------------------------------------
| 0| SELECT STATEMENT            |                     |   |      |     |21 (100)|        |
| 1|  SORT ORDER BY              |                     |285| 62415|82000|21   (5)|00:00:01|
|*2|   TABLE ACCESS INMEMORY FULL| PRODUCT_INFORMATION |285| 62415|     | 5   (0)|00:00:01|
-------------------------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------
   2 - inmemory("LIST_PRICE">10)
       filter("LIST_PRICE">10)
```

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

![alt=以下是图 8-3 的说明](../.img/tgsql_cncpt244.gif)  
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

![alt=以下是图 8-4 的说明](../.img/tgsql_cncpt372.png)  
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

![alt=以下是图 8-5 的说明](../.img/tgsql_cncpt373.png)  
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

![alt=以下是图 8-6 的说明](../.img/tgsql_cncpt374.png)  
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
