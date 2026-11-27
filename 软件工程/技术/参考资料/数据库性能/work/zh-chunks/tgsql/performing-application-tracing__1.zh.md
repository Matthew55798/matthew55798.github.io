### 步骤 1：设置跟踪文件管理的初始化参数

要启用跟踪文件，必须确保设置了特定的初始化参数。

当为某个会话启用 SQL 跟踪（SQL Trace）工具时，Oracle Database 会生成一个跟踪文件，其中包含该会话中被跟踪 SQL 语句的统计信息。当为某个实例启用 SQL 跟踪工具时，Oracle Database 会为每个进程分别创建一个跟踪文件。

要为跟踪文件管理设置初始化参数，请执行以下操作：

1.  按照"[表 23-1](performing-application-tracing.zh.md)"中所示，检查 `TIMED_STATISTICS`、`MAX_DUMP_FILE_SIZE` 和 `DIAGNOSTIC_DEST` 初始化参数的设置。
    
    表 23-1 启用 SQL 跟踪前要检查的初始化参数
    
    | 参数                 | 说明                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
    | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
    | `DIAGNOSTIC_DEST`    | 指定自动诊断仓库（Automatic Diagnostic Repository，ADR）主目录的位置。每个数据库实例的诊断文件都位于此专用目录中。                                                                                                                                                                                                                                                                                                                                                            |
    | `MAX_DUMP_FILE_SIZE` | 当在数据库实例级启用 SQL 跟踪工具时，对数据库的每次调用都会以操作系统的文件格式在文件中写入一行文本。这些文件的最大大小（以操作系统块为单位）由该初始化参数限制。默认值为 `UNLIMITED`。                                                                                                                                                                                                                     |
    | `TIMED_STATISTICS`   | 启用和禁用 SQL 跟踪工具对计时统计信息（如 CPU 时间和经过时间（elapsed time））的收集，以及 `V$` 视图中各种统计信息的收集。如果将 `STATISTICS_LEVEL` 设置为 `TYPICAL` 或 `ALL`，则 `TIMED_STATISTICS` 的默认值为 `true`。如果将 `STATISTICS_LEVEL` 设置为 `BASIC`，则 `TIMED_STATISTICS` 的默认值为 `false`。启用计时会为底层操作带来额外的计时调用。这是一个动态参数，同时也是一个会话参数。 |
    
2.  设计一种识别所生成跟踪文件的方法。
    
    务必知道如何按名称区分跟踪文件。您可以在程序中加入类似于 ``SELECT `program_name`' FROM DUAL`` 的语句来标记跟踪文件。然后，即可将每个文件追溯到创建它的进程。
    
    您还可以设置 `TRACEFILE_IDENTIFIER` 初始化参数来指定一个自定义标识符，该标识符将成为跟踪文件名的一部分。例如，您可以使用以下命令将 `my_trace_id` 添加到后续跟踪文件名中，以便于识别：
    
    ```
    ALTER SESSION SET TRACEFILE_IDENTIFIER = 'my_trace_id';
    ```
    
3.  如果操作系统保留多个版本的文件，则请确保版本限制足够高，以容纳您预计 SQL 跟踪工具会生成的跟踪文件数量。
    
4.  如果生成的跟踪文件可能由除您之外的操作系统用户拥有，则请确保您拥有使用 TKPROF 对其进行格式化所需的权限。
    

> 另请参阅：
> 
> -   有关 [`DIAGNOSTIC_DEST`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10280)、[`STATISTICS_LEVEL`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10214)、[`TIMED_STATISTICS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10218) 和 [`TRACEFILE_IDENTIFIER`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10220) 初始化参数的信息，请参见 Oracle Database 参考
>     
> -   有关如何控制跟踪文件大小的信息，请参见 [Oracle Database 管理员指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN11244)

### 步骤 2：启用 SQL 跟踪工具

您可以在实例级或会话级启用 SQL 跟踪工具。

要使用的包取决于级别：

-   数据库实例
    
    使用 `DBMS_MONITOR.DATABASE_TRACE_ENABLE` 过程启用跟踪，使用 `DBMS_MONITOR.DATABASE_TRACE_DISABLE` 过程禁用跟踪。
    
-   数据库会话
    
    使用 `DBMS_SESSION.SET_SQL_TRACE` 过程启用跟踪（`true`）或禁用跟踪（`false`）。
    
    > 注意：
    > 
    > 由于运行 SQL 跟踪工具会增加系统开销，因此请仅在调优 SQL 语句时启用它，并在完成后将其禁用。
    

要在数据库实例级启用和禁用跟踪，请执行以下操作：

1.  启动 SQL\*Plus，并以管理员权限连接到数据库。
    
2.  在数据库实例级启用跟踪。
    
    以下示例为 `orcl` 实例启用跟踪：
    
    ```
    EXEC DBMS_MONITOR.DATABASE_TRACE_ENABLE(INSTANCE_NAME => 'orcl');
    ```
    
3.  执行要跟踪的语句。
    
4.  禁用数据库实例的跟踪。
    
    以下示例禁用 `orcl` 实例的跟踪：
    
    ```
    EXEC DBMS_MONITOR.DATABASE_TRACE_DISABLE(INSTANCE_NAME => 'orcl');
    ```
    

要在会话级启用和禁用跟踪，请执行以下操作：

1.  启动 SQL\*Plus，并使用所需凭据连接到数据库。
    
2.  为当前会话启用跟踪。
    
    以下示例为当前会话启用跟踪：
    
    ```
    EXEC DBMS_SESSION.SET_SQL_TRACE(sql_trace => true);
    ```
    
3.  执行要跟踪的语句。
    
4.  禁用当前会话的跟踪。
    
    以下示例禁用当前会话的跟踪：
    
    ```
    EXEC DBMS_SESSION.SET_SQL_TRACE(sql_trace => false);
    ```
    

> 另请参阅：
> 
> 有关 `DBMS_MONITOR.DATABASE_TRACE_ENABLE` 的信息，请参见 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS67166)

### 步骤 3：使用 TKPROF 生成输出文件

TKPROF 接受 SQL 跟踪工具生成的跟踪文件作为输入，并生成格式化的输出文件。TKPROF 还可以生成执行计划（execution plan）。

在 SQL 跟踪工具生成跟踪文件之后，您可以：

-   对每个单独的跟踪文件运行 TKPROF，生成多个格式化输出文件，每个会话一个。
    
-   连接这些跟踪文件，然后对连接结果运行 TKPROF，为整个实例生成一个格式化输出文件。
    
-   运行 TRCSESS 命令行实用程序来合并多个跟踪文件中的跟踪信息，然后对结果运行 TKPROF。
    

TKPROF 不报告跟踪文件中记录的 `COMMIT` 和 `ROLLBACK` 语句。

> 注意：
> 
> 以下 SQL 语句在 SQL 跟踪文件中会被截断为 25 个字符：
> 
> ```
> SET ROLE
> GRANT
> ALTER USER
> ALTER ROLE
> CREATE USER
> CREATE ROLE
> ```

示例 23-1 TKPROF 输出

```
SELECT * FROM emp, dept 
WHERE emp.deptno = dept.deptno;

call   count      cpu    elapsed     disk    query current    rows
---- -------  -------  --------- -------- -------- -------  ------
Parse      1     0.16      0.29         3       13       0       0
Execute    1     0.00      0.00         0        0       0       0
Fetch      1     0.03      0.26         2        2       4      14 
 
Misses in library cache during parse: 1 
Parsing user id: (8) SCOTT 

Rows     Execution Plan
-------  --------------------------------------------------- 14  MERGE JOIN
 4   SORT JOIN
 4     TABLE ACCESS (FULL) OF 'DEPT'
14    SORT JOIN
14      TABLE ACCESS (FULL) OF 'EMP'
```

对于该语句，TKPROF 输出包括以下信息：

-   SQL 语句的文本
    
-   表格形式的 SQL 跟踪统计信息
    
-   解析（parse）和执行该语句期间的库缓存（library cache）未命中次数。
    
-   最初解析该语句的用户。
    
-   由 `EXPLAIN PLAN` 生成的执行计划。
    

TKPROF 还提供跟踪文件中用户级语句和递归 SQL（recursive SQL）调用的摘要。

### 步骤 4：存储 SQL 跟踪工具统计信息

您可能希望保留 SQL 跟踪工具为某个应用程序生成的统计信息历史，并随时间推移对它们进行比较。

`TKPROF` 可以生成一个 SQL 脚本，该脚本会创建一个表并向其中插入统计信息行。此脚本包含以下内容：

-   一条 `CREATE TABLE` 语句，用于创建一个名为 `TKPROF_TABLE` 的输出表。
    
-   `INSERT` 语句，用于向 `TKPROF_TABLE` 添加统计信息行，每个被跟踪的 SQL 语句对应一行。
    

运行 `TKPROF` 后，运行此脚本以将统计信息存储到数据库中。

#### 生成 TKPROF 输出 SQL 脚本

运行 `TKPROF` 时，使用 `INSERT` 参数指定所生成 SQL 脚本的名称。

如果省略 `INSERT` 参数，则 `TKPROF` 不会生成脚本。

#### 编辑 TKPROF 输出 SQL 脚本

在 `TKPROF` 创建 SQL 脚本之后，您可能希望在运行该脚本之前对其进行编辑。

如果您已经为之前收集的统计信息创建了输出表，并且希望向此表添加新的统计信息，则请从脚本中删除 `CREATE TABLE` 语句。这样脚本就会将新行插入到现有表中。如果您创建了多个输出表（例如，为了将不同数据库的统计信息存储在不同的表中），则可以编辑 `CREATE TABLE` 和 `INSERT` 语句来更改输出表的名称。

#### 查询输出表

创建输出表之后，使用 `SELECT` 语句进行查询。

以下 `CREATE TABLE` 语句创建 `TKPROF_TABLE`：

```
CREATE TABLE TKPROF_TABLE (

DATE_OF_INSERT    DATE,
CURSOR_NUM        NUMBER,
DEPTH             NUMBER,
USER_ID           NUMBER,
PARSE_CNT         NUMBER,
PARSE_CPU         NUMBER,
PARSE_ELAP        NUMBER,
PARSE_DISK        NUMBER,
PARSE_QUERY       NUMBER,
PARSE_CURRENT     NUMBER,
PARSE_MISS        NUMBER,
EXE_COUNT         NUMBER,
EXE_CPU           NUMBER,
EXE_ELAP          NUMBER,
EXE_DISK          NUMBER,
EXE_QUERY         NUMBER,
EXE_CURRENT       NUMBER,
EXE_MISS          NUMBER,
EXE_ROWS          NUMBER,
FETCH_COUNT       NUMBER,
FETCH_CPU         NUMBER,
FETCH_ELAP        NUMBER,
FETCH_DISK        NUMBER,
FETCH_QUERY       NUMBER,
FETCH_CURRENT     NUMBER,
FETCH_ROWS        NUMBER,
CLOCK_TICKS       NUMBER,
SQL_STATEMENT     LONG);
```

输出表中的大多数列直接对应于格式化输出文件中出现的统计信息。例如，`PARSE_CNT` 列值对应于输出文件中解析步骤的计数（count）统计信息。

下表中的列可帮助您标识一行统计信息。

表 23-2 用于标识统计信息行的 TKPROF\_TABLE 列

| 列                | 说明                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SQL_STATEMENT`   | 这是 SQL 跟踪工具为其收集统计信息行的 SQL 语句。由于此列的数据类型为 `LONG`，因此不能在表达式或 `WHERE` 子句条件中使用它。                                                                                                                                                                                                                                                                                                                                                                     |
| `DATE_OF_INSERT`  | 这是将行插入表中的日期和时间。此值与 SQL 跟踪工具收集统计信息的时间不同。                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `DEPTH`           | 这表示发出 SQL 语句时的递归级别。例如，值 0 表示用户发出了该语句。值 1 表示 Oracle Database 生成该语句作为递归调用，以处理值为 0 的语句（由用户发出的语句）。值 n 表示 Oracle Database 生成该语句作为递归调用，以处理值为 n\-1 的语句。                                                                                                                                                                                                                               |
| `USER_ID`         | 这用于标识发出语句的用户。此值也会出现在格式化输出文件中。                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `CURSOR_NUM`      | Oracle Database 使用此列值来跟踪每个 SQL 语句所分配到的游标（cursor）。                                                                                                                                                                                                                                                                                                                                                                                                                             |

输出表不存储语句的执行计划。以下查询返回输出表中的统计信息。这些统计信息对应于"[示例 23-7](performing-application-tracing.zh.md)"中显示的格式化输出。

```
SELECT * FROM TKPROF_TABLE;
```

示例输出如下所示：

```
DATE_OF_INSERT CURSOR_NUM DEPTH USER_ID PARSE_CNT PARSE_CPU PARSE_ELAP
-------------- ---------- ----- ------- --------- --------- ---------- 
21-DEC-2017          1      0     8         1        16         22

PARSE_DISK PARSE_QUERY PARSE_CURRENT PARSE_MISS EXE_COUNT EXE_CPU 
---------- ----------- ------------- ---------- --------- ------- 
    3          11           0            1           1         0 

EXE_ELAP EXE_DISK EXE_QUERY EXE_CURRENT EXE_MISS EXE_ROWS FETCH_COUNT 
-------- -------- --------- ----------- -------- -------- ----------- 
    0        0        0          0          0        0         1 

FETCH_CPU FETCH_ELAP FETCH_DISK FETCH_QUERY FETCH_CURRENT FETCH_ROWS 
--------- ---------- ---------- ----------- ------------- ---------- 
     2        20          2          2            4           10 

SQL_STATEMENT 
---------------------------------------------------------------------
SELECT * FROM EMP, DEPT WHERE EMP.DEPTNO = DEPT.DEPTNO
```

## 解读 TKPROF 输出的指导原则

尽管 `TKPROF` 提供了有用的分析，但效率最准确的衡量标准是应用程序的性能。在 `TKPROF` 输出的末尾，是对进程在跟踪运行期间所执行工作的摘要。

### 解读统计信息分辨率的指导原则

计时统计信息的分辨率为百分之一秒。因此，任何在游标上执行且耗时不超过百分之一秒的操作都可能无法被准确计时。

在解读统计信息时，请记住这一时间限制。尤其要注意，在解读执行速度非常快的简单查询的结果时要格外小心。

### 关于递归 SQL 语句的指导原则

递归 SQL 是 Oracle Database 为执行用户发出的 SQL 语句而必须发出的额外 SQL。

从概念上讲，递归 SQL 就是"副作用 SQL（side-effect SQL）"。例如，如果某个会话向一个没有足够空间容纳该行的表中插入一行，则数据库会发出递归 SQL 调用以动态分配空间。当数据字典（data dictionary）信息不在内存中而必须从磁盘检索时，数据库也会生成递归调用。

如果在启用 SQL 跟踪工具期间发生递归调用，则 `TKPROF` 会为递归 SQL 语句生成统计信息，并在输出文件中清楚地将它们标记为递归 SQL 语句。通过将 `SYS` 命令行参数设置为 `NO`，可以禁止在输出文件中列出 Oracle Database 内部递归调用（例如空间管理）。递归 SQL 语句的统计信息包含在该语句的列表项中，而不包含在导致该递归调用的 SQL 语句的列表项中。因此，在计算处理一条 SQL 语句所需的总资源时，请同时考虑该语句的统计信息以及由该语句引起的递归调用的统计信息。

> 注意：
> 
> SQL 级操作不包含递归 SQL 统计信息。

### 确定要调优哪些语句的指导原则

您必须确定哪些 SQL 语句使用了最多的 CPU 或磁盘资源。

如果启用了 `TIMED_STATISTICS` 参数，则可以在 `CPU` 列中查找高 CPU 活动。如果未启用 `TIMED_STATISTICS`，则请检查 `QUERY` 和 `CURRENT` 列。

除了锁定问题和低效的 PL/SQL 循环之外，查找问题语句既不需要 CPU 时间，也不需要经过时间。关键在于块访问次数，包括查询（query）模式（即受读一致性（read consistency）约束）和当前（current）模式（即不受读一致性约束）的块访问次数。段头（segment header）和将要被更新的块以当前模式获取，但所有查询和子查询处理都以查询模式请求数据。这些正是与实例统计信息 `CONSISTENT GETS` 和 `DB BLOCK GETS` 相同的度量。您可以在 `disk` 列中查找高磁盘活动。

以下列表显示了输出文件中某个 SQL 语句的 `TKPROF` 输出：

```
SELECT * 
FROM emp, dept 
WHERE emp.deptno = dept.deptno;

call   count      cpu    elapsed     disk    query current    rows
---- -------  -------  --------- -------- -------- -------  ------
Parse     11     0.08      0.18        0       0       0         0
Execute   11     0.23      0.66        0       3       6         0
Fetch     35     6.70      6.83      100   12326       2       824
------------------------------------------------------------------
total     57     7.01      7.67      100   12329       8       826

Misses in library cache during parse: 0
```

如果能够接受 7.01 秒的 CPU 时间和检索 824 行，则无需再进一步查看此跟踪输出。实际上，在调优工作中，`TKPROF` 报告的一个主要用途就是从详细的调优阶段中排除一些进程。

该输出表明进行了 10 次不必要的解析调用（因为该语句共存在 11 次解析调用），并且执行了数组提取（array fetch）操作。提取的行数多于执行的提取次数。`CPU` 与 `elapsed` 计时之间的较大差距表明存在物理 I/O（输入/输出）。

> 另请参阅：
> 
> "[示例 23-4](performing-application-tracing.zh.md)"

### 避免 TKPROF 解读误区的指导原则

在解读 `TKPROF` 输出时，了解常见的误区会有所帮助。

#### 避免参数陷阱的指导原则

如果您不了解运行时绑定的值，就可能会陷入参数陷阱（argument trap）。

`EXPLAIN PLAN` 无法根据 SQL 语句的文本确定绑定变量（bind variable）的类型，并且它总是假定类型为 `VARCHAR`。如果绑定变量实际上是数字或日期，则 `TKPROF` 可能会导致隐式数据类型转换（implicit data conversion），从而可能执行低效的计划。要避免这种情况，请在查询中尝试不同的数据类型，并自行执行转换。

#### 避免读一致性陷阱的指导原则

如果不知道某个未提交的事务对某一列进行了一系列更新，就很难理解为什么会发生如此多的块访问。

这种情况通常不可重现。如果再次运行该进程，其他事务不太可能以相同的方式与它交互。

```
SELECT name_id
FROM cq_names 
WHERE name = 'FLOOR';

call     count     cpu     elapsed     disk     query current     rows
----     -----     ---     -------     ----     ----- -------     ----
Parse        1    0.10        0.18        0         0       0        0
Execute      1    0.00        0.00        0         0       0        0
Fetch        1    0.11        0.21        2       101       0        1

Misses in library cache during parse: 1
Parsing user id: 01 (USER1)

Rows     Execution Plan
----     --------- ----
   0     SELECT STATEMENT
   1       TABLE ACCESS (BY ROWID) OF 'CQ_NAMES'
   2         INDEX (RANGE SCAN) OF 'CQ_NAMES_NAME' (NON_UNIQUE)
```

#### 避免模式陷阱的指导原则

在某些情况下，一个看起来简单明了的索引查询会查看许多数据库块并以当前模式访问它们。

以下示例显示了模式陷阱（schema trap）的一个极端（因而易于检测）示例：

```
SELECT name_id
FROM cq_names 
WHERE name = 'FLOOR';

call        count        cpu      elapsed     disk  query current rows
--------  -------   --------    ---------  ------- ------ ------- ----
Parse           1       0.06         0.10        0      0       0    0
Execute         1       0.02         0.02        0      0       0    0 
Fetch           1       0.23         0.30       31     31       3    1

Misses in library cache during parse: 0
Parsing user id: 02  (USER2)

Rows     Execution Plan
-------  ---------------------------------------------------
      0  SELECT STATEMENT
   2340    TABLE ACCESS (BY ROWID) OF 'CQ_NAMES'
      0      INDEX (RANGE SCAN) OF 'CQ_NAMES_NAME' (NON-UNIQUE)
```

有两项统计信息表明该查询可能是以全表扫描（full table scan）方式执行的：当前模式的块访问次数，以及计划中源自 TABLE ACCESS 行源（row source）的行数。对此的解释是：所需的索引是在跟踪文件生成之后、运行 `TKPROF` 之前建立的。生成新的跟踪文件后得到以下数据：

```
SELECT name_id
FROM cq_names 
WHERE name = 'FLOOR'; 

call    count    cpu   elapsed  disk  query current     rows
-----  ------ ------  -------- ----- ------ -------    -----
Parse       1   0.01      0.02     0      0       0        0
Execute     1   0.00      0.00     0      0       0        0
Fetch       1   0.00      0.00     0      2       0        1

Misses in library cache during parse: 0
Parsing user id: 02  (USER2)

Rows     Execution Plan
-------  ---------------------------------------------------
      0  SELECT STATEMENT
      1    TABLE ACCESS (BY ROWID) OF 'CQ_NAMES'
      2      INDEX (RANGE SCAN) OF 'CQ_NAMES_NAME' (NON-UNIQUE)
```

在正确的版本中，解析调用占用了 10 毫秒的 CPU 时间和 20 毫秒的经过时间，但该查询的执行和提取操作显然没有花费任何时间。之所以出现这些异常，是因为 10 毫秒的时钟滴答（clock tick）相对于执行和提取数据所花的时间来说太长。在这种情况下，重要的是获取语句的多次执行结果，以便获得统计上有效的数据。

#### 避免时间陷阱的指导原则

在某些情况下，查询会花费令人费解的长时间。

例如，下面这个更新 7 行的操作执行了 19 秒：

```
UPDATE cq_names 
  SET ATTRIBUTES = lower(ATTRIBUTES)
  WHERE ATTRIBUTES = :att 

call       count       cpu    elapsed     disk    query current        rows
-------- -------  --------  --------- -------- -------- -------  ----------
Parse          1      0.06       0.24        0        0       0           0
Execute        1      0.62      19.62       22      526      12           7
Fetch          0      0.00       0.00        0        0       0           0

Misses in library cache during parse: 1
Parsing user id: 02  (USER2)

Rows     Execution Plan
-------  ---------------------------------------------------
      0  UPDATE STATEMENT
   2519  TABLE ACCESS (FULL) OF 'CQ_NAMES'
```

对此的解释是来自其他事务的干扰。在这种情况下，另一个事务在发出该更新之前和之后，对表 `cq_names` 持有了几秒钟的共享锁（shared lock）。要诊断出正在发生干扰效应，需要经验。一方面，当干扰只造成短暂的延迟（或在上一示例中只造成块访问次数的少量增加）时，比较数据至关重要。但是，如果干扰只带来适度的开销，并且该语句本质上高效，那么其统计信息可能不需要分析。
