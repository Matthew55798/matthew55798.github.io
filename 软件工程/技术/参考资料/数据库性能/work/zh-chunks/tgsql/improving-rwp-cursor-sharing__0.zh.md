# 20 通过游标共享改进真实世界性能

游标共享（cursor sharing）可以将数据库应用程序的性能提高几个数量级。

## 游标共享概述

Oracle Database 可以共享游标（cursor），游标是指向共享池（shared pool）中私有 SQL 区（private SQL area）的指针。

### 关于游标

**私有 SQL 区**保存有关已解析 SQL 语句的信息以及用于处理的其他会话特定信息。

当服务器进程执行 SQL 或 PL/SQL 代码时，该进程使用私有 SQL 区来存储绑定变量（bind variable）值、查询执行状态信息和查询执行工作区。语句每次执行的私有 SQL 区不共享，可能包含不同的值和数据。

[游标](glossary.zh.md)是特定私有 SQL 区的名称或句柄。游标包含会话特定的状态信息，例如绑定变量值和结果集。

如下图所示，您可以将游标视为客户端上的指针和服务器端上的状态。由于游标与私有 SQL 区密切相关，这两个术语有时可以互换使用。

图 20-1 游标

![alt=图 20-1 的说明如下](.img/tgsql_cncpt324.gif)  
[“图 20-1 游标”的说明](img_text/cncpt324.zh.md)

#### 私有 SQL 区和共享 SQL 区

私有 SQL 区中的游标指向库缓存（library cache）中的**共享 SQL 区（shared SQL area）**。

与包含会话状态信息的私有 SQL 区不同，共享 SQL 区包含语句的解析树（parse tree）和执行计划。例如，执行 `SELECT * FROM employees` 时，其计划和解析树存储在一个共享 SQL 区中。执行 `SELECT * FROM departments`（在语法和语义上均不同）时，其计划和解析树存储在另一个共享 SQL 区中。

同一会话或不同会话中的多个私有 SQL 区可以引用同一个共享 SQL 区，这种现象称为**游标共享**。例如，一个会话中执行 `SELECT * FROM employees` 与另一个会话中执行 `SELECT * FROM employees`（访问相同的表）可以使用相同的解析树和计划。被多个语句访问的共享 SQL 区称为[共享游标](glossary.zh.md)。

图 20-2 游标共享

![alt=图 20-2 的说明如下](.img/tgsql_cncpt252.gif)  
[“图 20-2 游标共享”的说明](img_text/cncpt252.zh.md)

Oracle Database 自动确定所发出的 SQL 语句或 PL/SQL 块是否与当前位于库缓存中的另一条语句在文本上相同，具体步骤如下：

1.  对语句的文本进行哈希处理。
    
2.  数据库在共享池中查找与现有 SQL 语句匹配的哈希值。可能出现以下情况：
    
    -   不存在匹配的哈希值。
        
        在这种情况下，该 SQL 语句当前不存在于共享池中，因此数据库执行硬解析（hard parse）。共享池检查到此结束。
        
    -   存在匹配的哈希值。
        
        在这种情况下，数据库进入下一步，即文本匹配。
        
3.  数据库将匹配语句的文本与已哈希语句的文本进行比较，以确定它们是否相同。可能出现以下情况：
    
    -   文本匹配失败。
        
        在这种情况下，文本匹配过程停止，导致硬解析。
        
    -   文本匹配成功。
        
        在这种情况下，数据库进入下一步：确定该 SQL 是否可以共享现有的父游标（parent cursor）。
        
        要进行文本匹配，SQL 语句或 PL/SQL 块的文本必须逐字符完全相同，包括空格、大小写和注释。例如，以下语句不能使用相同的共享 SQL 区：
        
        ```
        SELECT * FROM employees;
        SELECT * FROM Employees;
        SELECT *  FROM employees;
        ```
        
        通常，仅在字面量（literal）上有所不同的 SQL 语句不能使用相同的共享 SQL 区。例如，以下语句不会解析到相同的 SQL 区：
        
        ```
        SELECT count(1) FROM employees WHERE manager_id = 121;
        SELECT count(1) FROM employees WHERE manager_id = 247;
        ```
        
        此规则的唯一例外是参数 `CURSOR_SHARING` 设置为 `FORCE` 时，在这种情况下，相似的语句可以共享 SQL 区。
        

> 另请参阅：
> 
> -   “[父游标和子游标](improving-rwp-cursor-sharing.zh.md)”
>     
> -   “[不要将 CURSOR\_SHARING = FORCE 用作永久解决方案](improving-rwp-cursor-sharing.zh.md)”以了解使用 `CURSOR_SHARING` 所涉及的成本
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-455358F8-D657-49A2-B32B-13A1DC53E7D2)以了解有关 `CURSOR_SHARING` 初始化参数的更多信息

#### 父游标和子游标

每条已解析的 SQL 语句都有一个父游标和一个或多个子游标（child cursor）。

父游标存储 SQL 语句的文本。如果两条语句的文本相同，则这两条语句共享同一个父游标。但是，如果文本不同，则数据库会创建一个单独的父游标。

示例 20-1 父游标

在此示例中，前两条语句在语法上不同（第一条语句中的字母 “c” 为小写，第二条语句中为大写），但在语义上相同。由于语法差异，这两条语句具有不同的父游标。第三条语句在语法上与第一条语句相同（小写 “c”），但在语义上不同，因为它引用的是不同模式（schema）中的 `customers` 表。由于语法相同，第三条语句可以与第一条语句共享父游标。

```
SQL> CONNECT oe@inst1
Enter password: *******
Connected.
SQL> SELECT COUNT(*) FROM customers;

  COUNT(*)
----------
       319

SQL> SELECT COUNT(*) FROM Customers;

  COUNT(*)
----------
       319

SQL> CONNECT sh@inst1
Enter password:  *******
Connected.
SQL> SELECT COUNT(*) FROM customers;

  COUNT(*)
----------
    155500
```

以下对 `V$SQL` 的查询显示了这两个父游标。SQL ID 为 `8h916vv2yw400` 的语句是小写 “c” 版本的语句，它有一个父游标和两个子游标：子游标 0 和子游标 1。SQL ID 为 `5rn2uxjtpz0wd` 的语句是大写 “c” 版本的语句，它具有不同的父游标，并且只有一个子游标：子游标 0。

```
SQL> CONNECT SYSTEM@inst1
Enter password:  *******
Connected.

SQL> COL SQL_TEXT FORMAT a30
SQL> COL CHILD# FORMAT 99999
SQL> COL EXEC FORMAT 9999
SQL> COL SCHEMA FORMAT a6
SQL> SELECT SQL_ID, PARSING_SCHEMA_NAME AS SCHEMA, SQL_TEXT, 
  2  CHILD_NUMBER AS CHILD#, EXECUTIONS AS EXEC FROM V$SQL 
  3  WHERE SQL_TEXT LIKE '%ustom%' AND SQL_TEXT NOT LIKE '%SQL_TEXT%' ORDER BY SQL_ID;

SQL_ID        SCHEMA SQL_TEXT                       CHILD# EXEC
------------- ------ ------------------------------ ------ -----
5rn2uxjtpz0wd OE     SELECT COUNT(*) FROM Customers	 0     1
8h916vv2yw400 OE     SELECT COUNT(*) FROM customers	 0     1
8h916vv2yw400 SH     SELECT COUNT(*) FROM customers	 1     1
```

##### 父游标与 V$SQLAREA

`V$SQLAREA` 视图为每个父游标包含一行。

在以下示例中，对 `V$SQLAREA` 的查询显示了两个父游标，每个父游标用不同的 `SQL_ID` 标识。`VERSION_COUNT` 指示子游标的数量。

```
COL SQL_TEXT FORMAT a30
SELECT SQL_TEXT, SQL_ID, VERSION_COUNT, HASH_VALUE
FROM   V$SQLAREA
WHERE  SQL_TEXT LIKE '%mployee%'
AND    SQL_TEXT NOT LIKE '%SQL_TEXT%';
 
SQL_TEXT                       SQL_ID        VERSION_COUNT HASH_VALUE
------------------------------ ------------- ------------- ----------
SELECT * FROM Employees        5bzhzpaa0wy9m             1 2483976499
SELECT * FROM employees        4959aapufrm1k             2 1961610290
```

在上述输出中，`SELECT * FROM employees` 的 `VERSION_COUNT` 为 `2`，表示存在多个子游标，这是必需的，因为该语句是针对两个不同的对象执行的。相比之下，语句 `SELECT * FROM Employees`（请注意大写的 “E”）只执行了一次，因此只有一个父游标和一个子游标（`VERSION_COUNT` 为 `1`）。

##### 子游标与 V$SQL

每个父游标都有一个或多个子游标。

**子游标**包含执行计划、绑定变量、查询中引用对象的元数据、优化器环境以及其他信息。与父游标不同，子游标不存储 SQL 语句的文本。

如果语句能够重用父游标，则数据库会检查该语句是否可以重用现有的子游标。数据库会执行多项检查，包括以下各项：

-   数据库将所发出语句中引用的对象与池中语句引用的对象进行比较，以确保它们完全相同。
    
    SQL 语句或 PL/SQL 块中对模式对象的引用必须解析为同一模式中的同一对象。例如，如果两个用户发出以下 SQL 语句，并且每个用户都有自己的 `employees` 表，则以下语句不相同，因为该语句对每个用户引用了不同的 `employees` 表：
    
    ```
    SELECT * FROM employees;
    ```
    
    > 注：
    > 
    > 数据库可以共享私有临时表（private temporary table）的游标，但仅限于同一会话内。数据库将会话标识符作为游标上下文的一部分进行关联。在软解析（soft parse）期间，仅当当前会话 ID 与游标上下文中的会话 ID 匹配时，数据库才能共享子游标。
    
-   数据库确定优化器模式是否相同。
    
    例如，必须使用相同的[优化器目标](glossary.zh.md)来优化 SQL 语句。
    

示例 20-2 多个子游标

`V$SQL` 描述当前位于库缓存中的语句。如以下示例所示，它为每个子游标包含一行：

```
SELECT SQL_TEXT, SQL_ID, USERNAME AS USR, CHILD_NUMBER AS CHILD#, 
       HASH_VALUE, PLAN_HASH_VALUE AS PLAN_HASHV
FROM   V$SQL s, DBA_USERS d
WHERE  SQL_TEXT LIKE '%mployee%'
AND    SQL_TEXT NOT LIKE '%SQL_TEXT%'
AND    d.USER_ID = s.PARSING_USER_ID;

SQL_TEXT                SQL_ID        USR CHILD# HASH_VALUE PLAN_HASHV
----------------------- ------------- --- ------ ---------- ----------
SELECT * FROM Employees 5bzhzpaa0wy9m  HR      0 2483976499 1445457117
SELECT * FROM employees 4959aapufrm1k  HR      0 1961610290 1445457117
SELECT * FROM employees 4959aapufrm1k  SH      1 1961610290 1445457117
```

在上述结果中，底部两条语句的 `CHILD#` 不同（`0` 和 `1`），即使 `SQL_ID` 相同。这意味着这两条语句具有相同的父游标，但子游标不同。相比之下，`SQL_ID` 为 `5bzhzpaa0wy9m` 的语句有一个父游标和一个子游标（`CHILD#` 为 `0`）。所有三条 SQL 语句使用相同的执行计划，这由 `PLAN_HASH_VALUE` 列中的相同值指示。

**相关主题**

-   [临时表的类型](optimizer-statistics-concepts.zh.md)
-   [选择优化器目标](influencing-the-optimizer.zh.md)

##### 游标不匹配与 V$SQL\_SHARED\_CURSOR

如果父游标有多个子游标，则 `V$SQL_SHARED_CURSOR` 视图提供有关游标为何未共享的信息。对于几种类型的不兼容，`TRANSLATION_MISMATCH` 列以值 `Y` 或 `N` 指示不匹配。

示例 20-3 转换不匹配

在此示例中，`TRANSLATION_MISMATCH` 列显示两条语句（`SELECT * FROM employees`）引用了不同的对象，导致最后一条语句的 `TRANSLATION_MISMATCH` 值为 `Y`。由于无法共享，每条语句都有单独的子游标，如 `CHILD_NUMBER` 为 `0` 和 `1` 所示。

```
SELECT S.SQL_TEXT, S.CHILD_NUMBER, s.CHILD_ADDRESS, 
       C.TRANSLATION_MISMATCH
FROM   V$SQL S, V$SQL_SHARED_CURSOR C
WHERE  SQL_TEXT LIKE '%employee%'
AND    SQL_TEXT NOT LIKE '%SQL_TEXT%'
AND S.CHILD_ADDRESS = C.CHILD_ADDRESS;

SQL_TEXT                       CHILD_NUMBER    CHILD_ADDRESS T
------------------------------ ------------ ---------------- -
SELECT * FROM employees                   0 0000000081EE8690 N
SELECT * FROM employees                   1 0000000081F22508 Y
```

### 关于游标与解析

如果应用程序发出语句，并且 Oracle Database 无法重用游标，则它必须构建应用程序代码的新可执行版本。此操作称为**硬解析**。

[软解析](glossary.zh.md)是任何不属于硬解析的解析，发生在数据库可以重用现有代码时。某些软解析比其他软解析消耗的资源更少。例如，如果语句的父游标已存在，则 Oracle Database 可以执行各种优化，然后将子游标存储在共享 SQL 区中。但是，如果父游标不存在，则 Oracle Database 还必须将父游标存储在共享 SQL 区中，这会产生额外的内存开销。

实际上，硬解析会在运行语句之前重新编译该语句。在每次执行之前对 SQL 语句进行硬解析，类似于在每次执行之前重新编译 C 程序。硬解析会执行如下操作：

-   检查 SQL 语句的语法
    
-   检查 SQL 语句的语义
    
-   检查发出语句的用户的访问权限
    
-   创建执行计划
    
-   多次访问库缓存和数据字典缓存以检查数据字典（data dictionary）
    

硬解析尤其消耗资源的一个方面是多次访问库缓存和数据字典缓存以检查数据字典。当数据库访问这些区域时，它会对所需对象使用一种称为[闩锁](glossary.zh.md)的串行化设备，以确保其定义在检查期间不会改变。闩锁争用会增加语句执行时间并降低并发性。

由于上述所有原因，硬解析的 CPU 和内存开销可能会造成严重的性能问题。这些问题在从表单接受用户输入然后动态生成 SQL 语句的 Web 应用程序中尤其明显。Real-World Performance 小组强烈建议尽可能减少硬解析。

> 视频：

示例 20-4 使用 V$SQL 查找解析信息

您可以使用各种技术来监视硬解析和软解析。此示例查询会话统计信息，以确定重复执行 `DBA_JOBS` 查询是否会增加硬解析计数。语句的第一次执行将硬解析计数增加到 `49`，但第二次执行不会改变硬解析计数，这意味着 Oracle Database 重用了应用程序代码。

```
SQL> ALTER SYSTEM FLUSH SHARED_POOL;

System altered.

SQL> COL NAME FORMAT a18

SQL> SELECT s.NAME, m.VALUE
  2  FROM   V$STATNAME s, V$MYSTAT m
  3  WHERE  s.STATISTIC# = m.STATISTIC#
  4  AND    s.NAME LIKE '%(hard%';

NAME                    VALUE
------------------ ----------
parse count (hard)         48

SQL> SELECT COUNT(*) FROM DBA_JOBS;

  COUNT(*)
----------
	 0

SQL> SELECT s.NAME, m.VALUE
  2  FROM   V$STATNAME s, V$MYSTAT m
  3  WHERE  s.STATISTIC# = m.STATISTIC#
  4  AND    s.NAME LIKE '%(hard%';

NAME                    VALUE
------------------ ----------
parse count (hard)         49

SQL> SELECT COUNT(*) FROM DBA_JOBS;

  COUNT(*)
----------
	 0

SQL> SELECT s.NAME, m.VALUE
  2  FROM   V$STATNAME s, V$MYSTAT m
  3  WHERE  s.STATISTIC# = m.STATISTIC#
  4  AND    s.NAME LIKE '%(hard%';

NAME                    VALUE
------------------ ----------
parse count (hard)         49
```

示例 20-5 使用跟踪文件查找解析信息

此示例使用 SQL 跟踪（SQL Trace）和 TKPROF 实用程序来查找解析信息。您使用管理员权限登录数据库，然后查询跟踪文件的目录位置（包含示例输出）：

```
SET LINESIZE 120
COLUMN value FORMAT A80

SELECT value
FROM   v$diag_info
WHERE  name = 'Default Trace File';

VALUE
---------------------------------------------------------------------------
/disk1/oracle/log/diag/rdbms/orcl/orcl/trace/orcl_ora_23054.trc
```

您启用跟踪，使用 `TRACEFILE_IDENTIFIER` 初始化参数为跟踪文件指定有意义的名称，然后查询 `hr.employees`：

```
EXEC DBMS_MONITOR.SESSION_TRACE_ENABLE(waits=>TRUE, binds=>TRUE); 
ALTER SESSION SET TRACEFILE_IDENTIFIER = "emp_stmt";
SELECT * FROM hr.employees;
EXIT;
```

在默认跟踪文件目录中搜索您生成的跟踪文件：

```
% ls *emp_stmt.trc
orcl_ora_17950_emp_stmt.trc
```

使用 TKPROF 格式化跟踪文件，然后打开格式化后的文件：

```
% tkprof orcl_ora_17950_emp_stmt.trc emp.out; vi emp.out
```

格式化后的跟踪文件包含 `hr.employees` 查询的解析信息。

```
SQL ID: brmjpfs7dcnub Plan Hash: 1445457117

SELECT *
FROM
 hr.employees

call    count       cpu    lapsed    disk    query  current      rows
------- -----  -------- --------- ------- -------- --------  --------
Parse       1     0.07      0.08        0        0        0         0
Execute     1     0.00      0.00        0        0        0         0
Fetch       9     0.00      0.00        3       12        0       107
------- -----  ------- --------- -------- -------- --------  --------
total      11     0.07      0.08        3       12        0       107

Misses in library cache during parse: 1
Optimizer mode: ALL_ROWS
Parsing user id: SYSTEM
Number of plan statistics captured: 1

Rows (1st) Rows (avg) Rows (max)  Row Source Operation
---------- ---------- ----------  ---------------------------------------
       107        107        107  TABLE ACCESS FULL EMPLOYEES (cr=12 pr=3 
                                  pw=0 time=497 us starts=1 cost=2 
                                  size=7383 card=107)
```

库缓存未命中表示硬解析。对同一语句的第二次执行执行相同的步骤会产生以下跟踪输出，该输出显示没有库缓存未命中：

```
SQL ID: brmjpfs7dcnub Plan Hash: 1445457117

SELECT *
FROM
 hr.employees

call     count     cpu   elapsed     disk    query   current      rows
------- ------  ------ --------- -------- -------- ---------  --------
Parse        1    0.00      0.00        0        0         0         0
Execute      1    0.00      0.00        0        0         0         0
Fetch        9    0.00      0.00        3       12         0       107
------- ------  ------ --------- -------- -------- ---------  --------
total       11    0.00      0.00        3       12         0       107

Misses in library cache during parse: 0
Optimizer mode: ALL_ROWS
Parsing user id: SYSTEM
Number of plan statistics captured: 1

Rows (1st) Rows (avg) Rows (max)  Row Source Operation
---------- ---------- ----------  ---------------------------------------
       107        107        107  TABLE ACCESS FULL EMPLOYEES (cr=12 pr=3
                                  pw=0 time=961 us starts=1 cost=2
                                  size=7383 card=107)
```

> 另请参阅：
> 
> “[共享池检查](sql-processing.zh.md)”

### 关于字面量与绑定变量

绑定变量对于 Oracle 数据库应用程序中的游标共享至关重要。

#### 字面量与游标

在构造 SQL 语句时，某些 Oracle 应用程序使用字面量而不是绑定变量。

例如，语句 `SELECT SUM(salary) FROM hr.employees WHERE employee_id < 101` 使用字面量值 `101` 作为员工 ID。默认情况下，当相似的语句不使用绑定变量时，Oracle Database 无法利用游标共享。因此，Oracle Database 将除了值 `102` 或任何其他随机值之外完全相同的语句视为全新的语句，需要硬解析。

Real-World Performance 小组已确定，使用字面量的应用程序是性能、可扩展性和安全性问题的常见原因。在现实世界中，应用程序在编写时往往很快，而没有考虑游标共享，这种情况并不少见。一个典型的例子是“屏幕抓取”（screen scraping）应用程序，它从 Web 表单中复制内容，然后连接字符串以动态构造 SQL 语句。

使用字面量值导致的主要问题包括以下各项：

-   连接最终用户输入的字面量的应用程序容易受到 SQL 注入（SQL injection）攻击。只有将应用程序改写为使用绑定变量才能消除这种威胁。
    
-   如果对每条语句都进行硬解析，则游标不会被共享，因此数据库必须消耗更多内存来创建游标。
    
-   Oracle Database 在硬解析时必须闩锁共享池和库缓存。随着硬解析次数的增加，等待闩锁共享池的进程数也会增加。这种情况会降低并发性并增加争用。
    

> 视频：

示例 20-6 字面量与游标共享

假设一个应用程序执行以下仅在字面量上有所不同的语句：

```
SELECT SUM(salary) FROM hr.employees WHERE employee_id < 101;
SELECT SUM(salary) FROM hr.employees WHERE employee_id < 120;
SELECT SUM(salary) FROM hr.employees WHERE employee_id < 165;
```

以下对 `V$SQLAREA` 的查询显示，这三条语句需要三个不同的父游标。如 `VERSION_COUNT` 所示，每个父游标都需要自己的子游标。

```
COL SQL_TEXT FORMAT a30
SELECT SQL_TEXT, SQL_ID, VERSION_COUNT, HASH_VALUE
FROM   V$SQLAREA
WHERE  SQL_TEXT LIKE '%mployee%'
AND    SQL_TEXT NOT LIKE '%SQL_TEXT%';

SQL_TEXT                              SQL_ID VERSION_COUNT HASH_VALUE
------------------------------ ------------- ------------- ----------
SELECT SUM(salary) FROM hr.emp b1tvfcc5qnczb             1  191509483
loyees WHERE employee_id < 165
SELECT SUM(salary) FROM hr.emp cn5250y0nqpym             1 2169198547
loyees WHERE employee_id < 101
SELECT SUM(salary) FROM hr.emp au8nag2vnfw67             1 3074912455
loyees WHERE employee_id < 120
```

> 另请参阅：
> 
> “[不要将 CURSOR\_SHARING = FORCE 用作永久解决方案](improving-rwp-cursor-sharing.zh.md)”以了解 SQL 注入

#### 绑定变量与游标

您可以开发使用绑定变量而不是字面量的 Oracle 应用程序。

[绑定变量](glossary.zh.md)是查询中的占位符。例如，语句 `SELECT SUM(salary) FROM hr.employees WHERE employee_id < :emp_id` 使用绑定变量`:emp_id`作为员工 ID。

Real-World Performance 小组发现，使用绑定变量的应用程序性能更好、可扩展性更好、安全性更高。使用绑定变量带来的主要好处包括以下各项：

-   使用绑定变量的应用程序不会像使用字面量的应用程序那样容易受到 SQL 注入攻击。
    
-   当相同的语句使用绑定变量时，Oracle Database 可以利用游标共享，并在将不同的值绑定到同一语句时共享计划和其他信息。
    
-   Oracle Database 避免了硬解析所需的闩锁共享池和库缓存的开销。
    

> 注：
> 
> 一个查询中不能使用超过 65535 个绑定变量。

> 视频：

示例 20-7 绑定变量与共享游标

以下示例使用 SQL\*Plus 中的 `VARIABLE` 命令创建 `emp_id` 绑定变量，然后使用三个不同的绑定值（`101`、`120` 和 `165`）执行查询：

```
VARIABLE emp_id NUMBER

EXEC :emp_id := 101;
SELECT SUM(salary) FROM hr.employees WHERE employee_id < :emp_id;
EXEC :emp_id := 120;
SELECT SUM(salary) FROM hr.employees WHERE employee_id < :emp_id;
EXEC :emp_id := 165;
SELECT SUM(salary) FROM hr.employees WHERE employee_id < :emp_id;
```

以下对 `V$SQLAREA` 的查询显示一条唯一的 SQL 语句：

```
COL SQL_TEXT FORMAT a34
SELECT SQL_TEXT, SQL_ID, VERSION_COUNT, HASH_VALUE
FROM   V$SQLAREA
WHERE  SQL_TEXT LIKE '%mployee%'
AND    SQL_TEXT NOT LIKE '%SQL_TEXT%';

SQL_TEXT                           SQL_ID        VERSION_COUNT HASH_VALUE
---------------------------------- ------------- ------------- ----------
SELECT SUM(salary) FROM hr.employe 4318cbskba8yh             1 615850960
es WHERE employee_id < :emp_id
```

`VERSION_COUNT` 值为 `1` 表示数据库重用了相同的子游标，而不是创建三个单独的子游标。使用绑定变量实现了这种重用。

> 注：
> 
> 一个查询中最多可以使用 65535 个绑定变量。另请注意，在某些情况下不使用绑定敏感度（bind sensitivity）：
> 
> -   绑定用于等值或范围谓词。
> -   优化器已窥视绑定值以生成基数（cardinality）估计。
> -   绑定变量的数量不超过内部定义的阈值。

#### 绑定变量窥视

在**绑定变量窥视**（bind variable peeking，也称为**绑定窥视**（bind peeking））中，当数据库对语句执行硬解析时，优化器会查看绑定变量中的值。

优化器不会在每次解析之前都查看绑定变量值。相反，优化器仅在首次调用优化器时（即硬解析期间）进行窥视。

当查询使用字面量时，优化器可以使用字面量值来找到最佳计划。但是，当查询使用绑定变量时，优化器必须在 SQL 文本中不存在字面量的情况下选择最佳计划。这项任务可能极其困难。通过在初始硬解析期间窥视绑定值，优化器可以确定 `WHERE` 子句条件的基数，就像使用了字面量一样，从而改进计划。

由于优化器仅在硬解析期间窥视绑定值，因此计划可能并非对所有可能的绑定值都是最优的。以下示例说明了这一原则。

示例 20-8 字面量导致不同的执行计划

假设您执行以下语句，这些语句使用不同的字面量（`101`、`120` 和 `165`）执行三条不同的语句，然后显示每条语句的执行计划：

```
SET LINESIZE 167
SET PAGESIZE 0
SELECT SUM(salary) FROM hr.employees WHERE employee_id < 101;
SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR());
SELECT SUM(salary) FROM hr.employees WHERE employee_id < 120;
SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR());
SELECT SUM(salary) FROM hr.employees WHERE employee_id < 165;
SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR());
```

数据库对这三条不相同的语句都进行了硬解析。为清晰起见经过编辑的 `DISPLAY_CURSOR` 输出显示，优化器为前两条语句选择了相同的索引范围扫描（index range scan）计划，但为使用字面量 `165` 的语句选择了全表扫描（full table scan）计划：

```
SQL_ID	cn5250y0nqpym, child number 0
-------------------------------------
SELECT SUM(salary) FROM hr.employees WHERE employee_id < 101

Plan hash value: 2410354593

-------------------------------------------------------------------------------------
|Id| Operation                            | Name         |Rows|Bytes|Cost(%CPU)|Time|
-------------------------------------------------------------------------------------
| 0| SELECT STATEMENT                     |               |  |   |2 (100)|          |
| 1|  SORT AGGREGATE                      |               |1 | 8 |       |          |
| 2|   TABLE ACCESS BY INDEX ROWID BATCHED| EMPLOYEES     |1 | 8 |2 (0)  | 00:00:01 |
|*3|    INDEX RANGE SCAN                  | EMP_EMP_ID_PK |1 |   |1 (0)  | 00:00:01 |
-------------------------------------------------------------------------------------
Predicate Information (identified by operation id):
---------------------------------------------------

   3 - access("EMPLOYEE_ID"<101)

SQL_ID	au8nag2vnfw67, child number 0
-------------------------------------
SELECT SUM(salary) FROM hr.employees WHERE employee_id < 120

Plan hash value: 2410354593

-------------------------------------------------------------------------------------
|Id| Operation                            | Name         |Rows|Bytes|Cost(%CPU)|Time|
-------------------------------------------------------------------------------------
| 0| SELECT STATEMENT                     |               |  |   |2 (100)|          |
| 1|  SORT AGGREGATE                      |               |1 | 8 |       |          |
| 2|   TABLE ACCESS BY INDEX ROWID BATCHED| EMPLOYEES     |20|160|2 (0)  | 00:00:01 |
|*3|    INDEX RANGE SCAN                  | EMP_EMP_ID_PK |20|   |1 (0)  | 00:00:01 |
-------------------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------

   3 - access("EMPLOYEE_ID"<120)

SQL_ID	b1tvfcc5qnczb, child number 0
-------------------------------------
SELECT SUM(salary) FROM hr.employees WHERE employee_id < 165

Plan hash value: 1756381138

-------------------------------------------------------------------------
| Id  | Operation          | Name      |Rows| Bytes |Cost(%CPU)| Time   |
-------------------------------------------------------------------------
|   0 | SELECT STATEMENT   |           |    |       | 2 (100)|          |
|   1 |  SORT AGGREGATE    |           |  1 |     8 |        |          |
|*  2 |   TABLE ACCESS FULL| EMPLOYEES | 66 |   528 | 2   (0)| 00:00:01 |
-------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------

   2 - filter("EMPLOYEE_ID"<165)
```

上述输出显示，对于返回更多行的查询，优化器认为全表扫描比索引扫描更高效。

示例 20-9 绑定变量实现游标重用

此示例改写[示例 20-8](improving-rwp-cursor-sharing.zh.md) 中执行的查询，以使用绑定变量而不是字面量。您将相同的值（`101`、`120` 和 `165`）绑定到绑定变量 `:emp_id`，然后显示每条语句的执行计划：

```
VAR emp_id NUMBER

EXEC :emp_id := 101;
SELECT SUM(salary) FROM hr.employees WHERE employee_id < :emp_id;
