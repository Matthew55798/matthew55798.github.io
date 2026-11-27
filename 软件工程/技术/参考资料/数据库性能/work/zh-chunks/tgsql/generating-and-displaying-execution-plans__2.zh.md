
```
EXPLAIN PLAN FOR 
  SELECT * 
  FROM   emp_comp 
  WHERE  hire_date = TO_DATE('15-FEB-1998', 'DD-MON-YYYY'); 

-----------------------------------------------------------------------
| Id | Operation              | Name    |Rows|Bytes |Cost|Pstart|Pstop|
-----------------------------------------------------------------------
|  0 | SELECT STATEMENT       |          | 20 | 2660 | 17 |     |     |
|  1 |  PARTITION RANGE SINGLE|          | 20 | 2660 | 17 |   5 |   5 |
|  2 |   PARTITION HASH ALL   |          | 20 | 2660 | 17 |   1 |   3 |
|* 3 |    TABLE ACCESS FULL   | EMP_COMP | 20 | 2660 | 17 |  13 |  15 |
-----------------------------------------------------------------------
```

在上一个示例中，仅访问了最后一个分区（分区 5）。该分区在编译时即可确定，因此数据库无需在计划中显示它。哈希分区行源（row source）显示了对该分区内所有子分区的访问；即子分区 1 到 3，这对应于 `emp_comp` 表的子分区 13 到 15。

现在考虑以下语句：

```
EXPLAIN PLAN FOR 
  SELECT * 
  FROM   emp_comp 
  WHERE  department_id = 20; 

------------------------------------------------------------------------
| Id | Operation              |Name    |Rows | Bytes |Cost|Pstart|Pstop|
------------------------------------------------------------------------
|  0 | SELECT STATEMENT       |          | 101 | 13433 | 78 |    |     |
|  1 |  PARTITION RANGE ALL   |          | 101 | 13433 | 78 |  1 |   5 |
|  2 |   PARTITION HASH SINGLE|          | 101 | 13433 | 78 |  3 |   3 |
|* 3 |    TABLE ACCESS FULL   | EMP_COMP | 101 | 13433 | 78 |    |     |
------------------------------------------------------------------------
```

在上一个示例中，谓词（predicate）`deptno=20` 使得可以在每个分区内对哈希维度进行裁剪（pruning）。因此，Oracle Database 只需访问单个子分区。该子分区的编号在编译时即可确定，因此不需要哈希分区行源。

最后，考虑以下语句：

```
VARIABLE dno NUMBER; 
EXPLAIN PLAN FOR 
  SELECT * 
  FROM   emp_comp 
  WHERE  department_id = :dno; 

-----------------------------------------------------------------------
| Id| Operation              | Name    |Rows| Bytes |Cost|Pstart|Pstop|
-----------------------------------------------------------------------
| 0 | SELECT STATEMENT       |          | 101| 13433 | 78 |     |     |
| 1 |  PARTITION RANGE ALL   |          | 101| 13433 | 78 |   1 |   5 |
| 2 |   PARTITION HASH SINGLE|          | 101| 13433 | 78 | KEY | KEY |
|*3 |    TABLE ACCESS FULL   | EMP_COMP | 101| 13433 | 78 |     |     |
-----------------------------------------------------------------------
```

最后两个示例相同，只是 `department_id` = :`dno` 取代了 `deptno=20`。在最后一种情况下，子分区的编号在编译时未知，因此分配了一个哈希分区行源。该行源的选项为 `SINGLE`，因为 Oracle Database 在每个分区内仅访问一个子分区。在第 2 步中，`PARTITION`\_`START` 和 `PARTITION`\_`STOP` 均设置为 `KEY`。该值表示 Oracle Database 在运行时确定子分区的数量。

##### 部分分区连接（Partial Partition-Wise Join）示例

在这些示例中，`PQ_DISTRIBUTE` 提示（hint）显式强制进行部分分区连接，因为查询优化器（query optimizer）本可以基于成本为此查询选择不同的计划。

示例 6-6 带范围分区（Range Partition）的部分分区连接

在以下示例中，数据库按分区列 `department_id` 连接 `emp_range_did` 并对其并行化。由于 `dept2` 表未分区，数据库可以使用部分分区连接。Oracle Database 在连接之前动态地对 `dept2` 表进行分区。

```
CREATE TABLE dept2 AS SELECT * FROM departments;
ALTER TABLE dept2 PARALLEL 2;

CREATE TABLE emp_range_did PARTITION BY RANGE(department_id)
   (PARTITION emp_p1 VALUES LESS THAN (150),
    PARTITION emp_p5 VALUES LESS THAN (MAXVALUE) )
  AS SELECT * FROM employees;

ALTER TABLE emp_range_did PARALLEL 2;

EXPLAIN PLAN FOR 
  SELECT /*+ PQ_DISTRIBUTE(d NONE PARTITION) ORDERED */ e.last_name, 
         d.department_name 
  FROM   emp_range_did e, dept2 d 
  WHERE  e.department_id = d.department_id;

-------------------------------------------------------------------------------------------
|Id| Operation                    |Name   |Row|Byte|Cost|Pstart|Pstop|TQ|IN-OUT|PQ Distrib|
-------------------------------------------------------------------------------------------
| 0| SELECT STATEMENT             |             |284 |16188|6|  | |       |    |          |
| 1|  PX COORDINATOR              |             |    |     | |  | |       |    |          |
| 2|   PX SEND QC (RANDOM)        |:TQ10001     |284 |16188|6|  | | Q1,01 |P->S|QC (RAND) |
|*3|    HASH JOIN                 |             |284 |16188|6|  | | Q1,01 |PCWP|          |
| 4|     PX PARTITION RANGE ALL   |             |284 |7668 |2|1 |2| Q1,01 |PCWC|          |
| 5|      TABLE ACCESS FULL       |EMP_RANGE_DID|284 |7668 |2|1 |2| Q1,01 |PCWP|          |
| 6|     BUFFER SORT              |             |    |     | |  | | Q1,01 |PCWC|          |
| 7|      PX RECEIVE              |             | 21 | 630 |2|  | | Q1,01 |PCWP|          |
| 8|       PX SEND PARTITION (KEY)|:TQ10000     | 21 | 630 |2|  | |       |S->P|PART (KEY)|
| 9|        TABLE ACCESS FULL     |DEPT2        | 21 | 630 |2|  | |       |    |          |
-------------------------------------------------------------------------------------------
```

执行计划显示，`dept2` 表被串行扫描，所有与 `emp_range_did (department_id)` 的分区列值相同的行，都通过 `PART (KEY)`（即分区键）表队列发送到执行部分分区连接的同一并行执行服务器。

示例 6-7 带复合分区（Composite Partition）的部分分区连接

在以下示例中，`emp_comp` 按分区列进行连接并被并行化，由于 `dept2` 未分区，因此可以使用部分分区连接。数据库在连接之前动态地对 `dept2` 表进行分区。

```
ALTER TABLE emp_comp PARALLEL 2; 

EXPLAIN PLAN FOR 
  SELECT /*+ PQ_DISTRIBUTE(d NONE PARTITION) ORDERED */ e.last_name, 
         d.department_name 
  FROM   emp_comp e, dept2 d 
  WHERE  e.department_id = d.department_id;

SELECT PLAN_TABLE_OUTPUT FROM TABLE(DBMS_XPLAN.DISPLAY());

-------------------------------------------------------------------------------------------
| Id| Operation              | Name  |Rows |Bytes |Cost|Pstart|Pstop|TQ |IN-OUT|PQ Distrib|
-------------------------------------------------------------------------------------------
| 0 | SELECT STATEMENT            |        | 445 |17800| 5 |  |   |       |    |          |
| 1 |  PX COORDINATOR             |        |     |     |   |  |   |       |    |          |
| 2 |   PX SEND QC (RANDOM)       |:TQ10001| 445 |17800| 5 |  |   | Q1,01 |P->S| QC (RAND)|
|*3 |    HASH JOIN                |        | 445 |17800| 5 |  |   | Q1,01 |PCWP|          |
| 4 |     PX PARTITION RANGE ALL  |        | 107 | 1070| 3 |1 | 5 | Q1,01 |PCWC|          |
| 5 |      PX PARTITION HASH ALL  |        | 107 | 1070| 3 |1 | 3 | Q1,01 |PCWC|          |
| 6 |       TABLE ACCESS FULL     |EMP_COMP| 107 | 1070| 3 |1 | 15| Q1,01 |PCWP|          |
| 7 |     PX RECEIVE              |        |  21 |  630| 1 |  |   | Q1,01 |PCWP|          |
| 8 |      PX SEND PARTITION (KEY)|:TQ10000|  21 |  630| 1 |  |   | Q1,00 |P->P|PART (KEY)|
| 9 |       PX BLOCK ITERATOR     |        |  21 |  630| 1 |  |   | Q1,00 |PCWC|          |
|10 |        TABLE ACCESS FULL    |DEPT2   |  21 |  630| 1 |  |   | Q1,00 |PCWP|          |
-------------------------------------------------------------------------------------------
```

该计划显示，优化器从两个列之一选择了部分分区连接。`PX SEND` 节点类型为 `PARTITION (KEY)`，`PQ Distrib` 列包含文本 `PART (KEY)`（即分区键）。这意味着 `dept2` 表基于连接列 `department_id` 被重新分区，以便发送到执行 `EMP_COMP` 扫描和连接操作的并行执行服务器。

##### 完全分区连接（Full Partition-Wise Join）示例

在此示例中，`emp_comp` 和 `dept_hash` 按各自的哈希分区列进行连接，从而可以使用完全分区连接。

在计划表输出中，`PARTITION HASH` 行源出现在连接行源之上。

```
CREATE TABLE dept_hash
   PARTITION BY HASH(department_id)
   PARTITIONS 3
   PARALLEL 2
   AS SELECT * FROM departments;

EXPLAIN PLAN FOR 
  SELECT /*+ PQ_DISTRIBUTE(e NONE NONE) ORDERED */ e.last_name,
         d.department_name
  FROM   emp_comp e, dept_hash d
  WHERE  e.department_id = d.department_id;

-------------------------------------------------------------------------------------------
|Id| Operation                  | Name |Rows|Bytes|Cost|Pstart|Pstop|TQ |IN-OUT|PQ Distrib|
-------------------------------------------------------------------------------------------
| 0| SELECT STATEMENT           |          | 106 | 2544 |8|  |   |       |      |         |
| 1|  PX COORDINATOR            |          |     |      | |  |   |       |      |         |
| 2|   PX SEND QC (RANDOM)      |:TQ10000  | 106 | 2544 |8|  |   | Q1,00 | P->S |QC (RAND)|
| 3|    PX PARTITION HASH ALL   |          | 106 | 2544 |8|1 | 3 | Q1,00 | PCWC |         |
|*4|     HASH JOIN              |          | 106 | 2544 |8|  |   | Q1,00 | PCWP |         |
| 5|      PX PARTITION RANGE ALL|          | 107 | 1070 |3|1 | 5 | Q1,00 | PCWC |         |
| 6|       TABLE ACCESS FULL    |EMP_COMP  | 107 | 1070 |3|1 |15 | Q1,00 | PCWP |         |
| 7|      TABLE ACCESS FULL     |DEPT_HASH |  27 |  378 |4|1 | 3 | Q1,00 | PCWP |         |
-------------------------------------------------------------------------------------------
```

在计划表输出中，`PX PARTITION HASH` 行源出现在连接行源之上，而 `PX PARTITION RANGE` 行源出现在对 `emp_comp` 的扫描之上。每个并行执行服务器执行 `emp_comp` 的整个哈希分区与 `dept_hash` 的整个分区之间的连接。

##### INLIST ITERATOR 与 EXPLAIN PLAN 示例

如果索引实现 `IN` 列表谓词，则 `EXPLAIN PLAN` 输出中会出现 `INLIST ITERATOR` 操作。

考虑以下语句：

```
SELECT * FROM emp WHERE empno IN (7876, 7900, 7902);
```

`EXPLAIN PLAN` 输出如下所示：

```
OPERATION          OPTIONS           OBJECT_NAME
----------------   ---------------   -------------- 
SELECT STATEMENT
INLIST ITERATOR
TABLE ACCESS       BY ROWID          EMP
INDEX              RANGE SCAN        EMP_EMPNO
```

`INLIST ITERATOR` 操作会针对 `IN` 列表谓词中的每个值，对计划中的下一个操作进行迭代。以下各节描述了分区表和索引的三种可能的 `IN` 列表列类型。

##### 当 IN 列表列为索引列时：示例

如果 `IN` 列表列 `empno` 是索引列但不是分区列，则 `IN` 列表运算符在计划中出现在表操作之前、分区操作之后。

```
OPERATION        OPTIONS              OBJECT_NAME PARTIT_START PARTITI_STOP
---------------- ------------         ----------- ------------ ------------ 
SELECT STATEMENT 
PARTITION RANGE  ALL                             KEY(INLIST)    KEY(INLIST)
INLIST ITERATOR
TABLE ACCESS     BY LOCAL INDEX ROWID EMP          KEY(INLIST)  KEY(INLIST)
INDEX            RANGE SCAN           EMP_EMPNO    KEY(INLIST)  KEY(INLIST)
```

分区起始键和停止键上的 `KEY(INLIST)` 标记指定 `IN` 列表谓词出现在索引起始键和停止键上。

##### 当 IN 列表列既是索引列又是分区列时：示例

如果 `empno` 既是索引列又是分区列，则计划在分区操作之前包含 `INLIST ITERATOR` 操作。

```
OPERATION        OPTIONS              OBJECT_NAME PARTITION_START PARTITION_STOP
---------------- ------------         ----------- --------------- --------------
SELECT STATEMENT
INLIST ITERATOR
PARTITION RANGE  ITERATOR                         KEY(INLIST)     KEY(INLIST)
TABLE ACCESS     BY LOCAL INDEX ROWID EMP         KEY(INLIST)     KEY(INLIST)
INDEX            RANGE SCAN           EMP_EMPNO   KEY(INLIST)     KEY(INLIST)
```

##### 当 IN 列表列为分区列时：示例

如果 `empno` 是分区列且不存在索引，则不会分配 `INLIST ITERATOR` 操作。

```
OPERATION         OPTIONS        OBJECT_NAME   PARTITION_START   PARTITION_STOP
----------------  ------------   -----------   ---------------   --------------
SELECT STATEMENT
PARTITION RANGE   INLIST                       KEY(INLIST)       KEY(INLIST)
TABLE ACCESS      FULL           EMP           KEY(INLIST)       KEY(INLIST)
```

如果 `emp_empno` 是位图索引（bitmap index），则计划如下：

```
OPERATION          OPTIONS           OBJECT_NAME
----------------   ---------------   -------------- 
SELECT STATEMENT
INLIST ITERATOR
TABLE ACCESS       BY INDEX ROWID    EMP
BITMAP CONVERSION  TO ROWIDS
BITMAP INDEX       SINGLE VALUE      EMP_EMPNO
```

##### 域索引（Domain Index）与 EXPLAIN PLAN 示例

可以使用 `EXPLAIN PLAN` 为域索引获取用户定义的 CPU 和 I/O 成本。

`EXPLAIN PLAN` 在 `PLAN_TABLE` 的 `OTHER` 列中显示域索引统计信息。例如，假设表 `emp` 具有用户定义的运算符 `CONTAINS`，并且在 `resume` 列上建有域索引 `emp_resume`，且 `emp_resume` 的索引类型支持运算符 `CONTAINS`。您可以对以下查询执行计划解释：

```
SELECT * FROM emp WHERE CONTAINS(resume, 'Oracle') = 1
```

数据库可能会显示以下计划：

```
OPERATION            OPTIONS      OBJECT_NAME     OTHER 
-----------------    -----------  ------------    ----------------
SELECT STATEMENT 
TABLE ACCESS         BY ROWID     EMP
DOMAIN INDEX                      EMP_RESUME      CPU: 300, I/O: 4
```

## 比较执行计划（Comparing Execution Plans）

计划比较工具接受一个参考计划（reference plan）和任意一组测试计划列表，并突出显示它们之间的差异。计划比较是逻辑层面的，而非逐行比较。

### 计划比较的目的

计划比较报告可识别差异的来源，帮助用户对计划可重现性问题进行分类排查。

计划比较报告在以下场景中尤其有用：

-   您想将性能正在回退的查询的当前计划与 AWR 中捕获的旧计划进行比较。
    
-   SQL 计划基线（SQL plan baseline）无法重现原本预期的计划，您想确定新计划与预期计划之间的差异。
    
-   您想确定添加提示、更改参数或创建索引将如何影响计划。
    
-   您想确定基于 SQL 配置文件（SQL profile）或由 SQL 性能分析器（SQL Performance Analyzer）生成的计划与原始计划有何不同。
    

### 计划比较的用户界面

可以使用 `DBMS_XPLAN.COMPARE_PLANS` 生成文本、XML 或 HTML 格式的报告。

比较计划报告格式

报告以摘要开始。`COMPARE PLANS REPORT` 部分包括运行报告的用户、所比较的计划数量等信息，如以下示例所示：

```
COMPARE PLANS REPORT
-------------------------------------------------------------------------
  Current user           : SH
  Total number of plans  : 2
  Number of findings     : 1
-------------------------------------------------------------------------
```

报告的 `COMPARISON DETAILS` 部分包含以下信息：

-   计划信息
    
    该信息包括计划编号、计划来源、计划属性（因来源而异）、解析模式（parsing schema）和 SQL 文本。
    
-   计划
    
    本部分显示计划行，包括谓词和注释。
    
-   比较结果
    
    本部分汇总比较发现，突出显示逻辑差异，如连接顺序、连接方法、访问路径（access path）和并行分发方法。发现从编号 `1` 开始。对于与特定查询块（query block）相关的发现，文本以查询块名称开头。对于与特定对象别名相关的发现，文本以查询块名称和对象别名开头。以下
    
    ```
    Comparison Results (1):
    -----------------------------
     1. Query block SEL$1, Alias PRODUCTS@SEL$1: Some columns (OPERATION,
        OPTIONS, OBJECT_NAME) do not match between the reference
        plan (id: 2) and the current plan (id: 2).
    ```
    

DBMS\_XPLAN.PLAN\_OBJECT\_LIST 表类型

`plan_object_list` 类型允许将通用对象列表作为 `DBMS_XPLAN.COMPARE_PLANS` 函数的输入。其语法如下：

```
TYPE plan_object_list IS TABLE OF generic_plan_object;
```

通用对象抽象了来自所有计划来源的计划共同属性。每个计划来源都是 `plan_object_list` 超类的子类。下表汇总了不同的计划来源。请注意，当可选参数为 null 时，它可能对应多个对象。例如，如果您未为 `cursor_cache_object` 指定子编号（child number），则它将匹配具有指定 SQL ID 的所有游标缓存（cursor cache）语句。

表 6-3 PLAN\_OBJECT\_LIST 的计划来源

| 计划来源 | 规格说明 | 描述 |
| ------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 计划表（Plan table）| ``` plan_table_object(owner, plan_table_name, statement_id, plan_id) ```   | 参数如下：-   `owner`—计划表的所有者 -   `plan_table_name`—计划表的名称 -   `statement_id`—语句的 ID（可选） -   `plan_id`—计划的 ID（可选）                                                                                      |
| 游标缓存（Cursor cache）| ``` cursor_cache_object(sql_id, child_number) ```                          | 参数如下：-   `sql_id`—计划的 SQL ID -   `child_number`—计划在游标缓存中的子编号（可选）                                                                                                                                          |
| AWR                 | ``` awr_object(sql_id, dbid, con_dbid, plan_hash_value) ```                | 参数如下：-   `sql_id`—计划的 SQL ID -   `dbid`—数据库 ID（可选） -   `con_dbid`—CDB ID（可选） -   `plan_hash_value`—计划的哈希值（可选）                                                                                        |
| SQL 调优集（SQL tuning set）| ``` sqlset_object (sqlset_owner, sqlset_name, sql_id, plan_hash_value) ``` | 参数如下：-   `sqlset_owner`—SQL 调优集的所有者 -   `sqlset_name`—SQL 调优集的名称 -   `sql_id`—计划的 SQL ID -   `plan_hash_value`—计划的哈希值（可选）                                                                          |
| SQL 计划管理（SQL plan management）| ``` spm_object (sql_handle, plan_name) ```                              | 参数如下：-   `sql_handle`—受 SQL 计划管理保护的计划的 SQL 句柄 -   `plan_name`—SQL 计划基线的名称（可选）                                                                                                                         |
| SQL 配置文件（SQL profile）| ``` sql_profile_object (profile_name) ```                                  | `profile_name` 参数指定 SQL 配置文件的名称。                                                                                                                                                                                       |
| 顾问（Advisor）     | ``` advisor_object (task_name, execution_name, sql_id, plan_id) ```        | 参数如下：-   `task_name`—顾问任务的名称 -   `execution_name`—任务执行的名称 -   `sql_id`—计划的 SQL ID -   `plan_id`—顾问计划 ID（可选）                                                                                          |

DBMS\_XPLAN.COMPARE\_PLANS 函数

计划比较工具的接口是以下函数：

```
DBMS_XPLAN.COMPARE_PLANS(
    reference_plan        IN generic_plan_object,
    compare_plan_list     IN plan_object_list,
    type                  IN VARCHAR2 := 'TEXT',
    level                 IN VARCHAR2 := 'TYPICAL',
    section               IN VARCHAR2 := 'ALL')
RETURN CLOB;
```

下表描述了用于指定待比较计划的参数。

表 6-4 COMPARE\_PLANS 函数的参数

| 参数                | 描述                                                                               |
| ------------------- | ---------------------------------------------------------------------------------- |
| `reference_plan`    | 指定类型为 `generic_plan_object` 的单个计划。                                      |
| `compare_plan_list` | 指定计划对象列表。一个对象可能对应一个或多个计划。                                 |

示例 6-8 比较子游标（Child Cursor）中的计划

此示例比较 SQL ID 为 `8mkxm7ur07za0` 的子游标 2 的计划与同一 SQL ID 的子游标 4 的计划。

```
VAR v_report CLOB;

BEGIN
  :v_report := DBMS_XPLAN.COMPARE_PLANS(
    reference_plan    => CURSOR_CACHE_OBJECT('8mkxm7ur07za0', 2),
    compare_plan_list => PLAN_OBJECT_LIST(CURSOR_CACHE_OBJECT('8mkxm7ur07za0', 4)));
END;
/

PRINT v_report
```

示例 6-9 将子游标中的计划与 SQL 计划基线中的计划进行比较

此示例比较 SQL ID 为 `8mkxm7ur07za0` 的子游标 2 的计划与 SQL 计划基线中的计划。该基线查询的 SQL 句柄（SQL handle）为 `SQL_024d0f7d21351f5d`，计划名称为 `SQL_PLAN_sdfjkd`。

```
VAR v_report CLOB;
BEGIN
  :v_report := DBMS_XPLAN.COMPARE_PLANS( -
    reference_plan    => CURSOR_CACHE_OBJECT('8mkxm7ur07za0', 2),
    compare_plan_list => PLAN_OBJECT_LIST(SPM_OBJECT('SQL_024d0f7d21351f5d', 'SQL_PLAN_sdfjkd')));
END;

PRINT v_report
```

示例 6-10 将一个计划与来自多个来源的计划进行比较

此示例仅输出摘要部分。程序将 SQL ID 为 `8mkxm7ur07za0` 的子游标 2 的计划与以下列表中的每个计划进行比较：

-   共享 SQL 区（shared SQL area）中为 SQL ID `8mkxm7ur07za0` 生成的所有计划
    
-   SQL 调优集 `SH. SQLT_WORKLOAD` 中为 SQL ID `6vfqvav0rgyad` 生成的所有计划
    
-   AWR 中为数据库 ID 5 和 SQL ID `6vfqvav0rgyad` 捕获的所有计划
    
-   句柄为 `SQL_024d0f7d21351f5d`、名称为 `SQL_PLAN_sdfjkd` 的查询的计划基线
    
-   存储在 `sh.plan_table` 中、由 `plan_id=38` 标识的计划
    
-   由 SQL 配置文件名称 `pe3r3ejsfd` 标识的计划
    
-   SQL 顾问中存储的、由任务名称 `TASK_1228`、执行名称 `EXEC_1928` 和 SQL ID `8mkxm7ur07za0` 标识的所有计划
    

```
VAR v_report CLOB
BEGIN
  :v_report := DBMS_XPLAN.COMPARE_PLANS(
    reference_plan    => CURSOR_CACHE_OBJECT('8mkxm7ur07za0', 2),
    compare_plan_list => plan_object_list(
         cursor_cache_object('8mkxm7ur07za0'),
         sqlset_object('SH', 'SQLT_WORKLOAD', '6vfqvav0rgyad'),
         awr_object('6vfqvav0rgyad', 5),
         spm_object('SQL_024d0f7d21351f5d', 'SQL_PLAN_sdfjkd'),
         plan_table_object('SH', 'plan_table', 38),
         sql_profile_object('pe3r3ejsfd'), 
         advisor_object('TASK_1228', 'EXEC_1928', '8mkxm7ur07za0')),
    type              => 'XML', 
    level             => 'ALL',
    section => 'SUMMARY');
END;
/

PRINT v_report
```

> 注：
> 
> 有关 `DBMS_XPLAN` 包的更多信息，请参阅 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-BAD480AA-351A-48FE-A8E7-F0D8EF643EBF)
