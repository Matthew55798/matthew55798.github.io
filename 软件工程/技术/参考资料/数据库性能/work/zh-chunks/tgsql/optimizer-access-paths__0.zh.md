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

![alt=图 8-1 的说明如下](.img/tgsql_pfgrf210.png)  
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

![alt=图 8-2 的说明如下](.img/tgsql_cncpt371.png)  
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
