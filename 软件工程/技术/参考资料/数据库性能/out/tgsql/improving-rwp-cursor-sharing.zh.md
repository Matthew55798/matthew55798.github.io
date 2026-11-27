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

![alt=图 20-1 的说明如下](../.img/tgsql_cncpt324.gif)  
[“图 20-1 游标”的说明](img_text/cncpt324.zh.md)

#### 私有 SQL 区和共享 SQL 区

私有 SQL 区中的游标指向库缓存（library cache）中的**共享 SQL 区（shared SQL area）**。

与包含会话状态信息的私有 SQL 区不同，共享 SQL 区包含语句的解析树（parse tree）和执行计划。例如，执行 `SELECT * FROM employees` 时，其计划和解析树存储在一个共享 SQL 区中。执行 `SELECT * FROM departments`（在语法和语义上均不同）时，其计划和解析树存储在另一个共享 SQL 区中。

同一会话或不同会话中的多个私有 SQL 区可以引用同一个共享 SQL 区，这种现象称为**游标共享**。例如，一个会话中执行 `SELECT * FROM employees` 与另一个会话中执行 `SELECT * FROM employees`（访问相同的表）可以使用相同的解析树和计划。被多个语句访问的共享 SQL 区称为[共享游标](glossary.zh.md)。

图 20-2 游标共享

![alt=图 20-2 的说明如下](../.img/tgsql_cncpt252.gif)  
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

SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR());
EXEC :emp_id := 120;
SELECT SUM(salary) FROM hr.employees WHERE employee_id < :emp_id;
SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR());
EXEC :emp_id := 165;
SELECT SUM(salary) FROM hr.employees WHERE employee_id < :emp_id;
SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR());
```

`DISPLAY_CURSOR` 输出显示，优化器为这三个语句选择了完全相同的计划：

```
SELECT SUM(salary) FROM hr.employees WHERE employee_id < :emp_id

Plan hash value: 2410354593

-------------------------------------------------------------------------------------
| Id | Operation                            | Name      |Rows|Bytes|Cost (%CPU)|Time|
-------------------------------------------------------------------------------------
|  0 | SELECT STATEMENT                     |               | |  |2 (100)|          |
|  1 |  SORT AGGREGATE                      |               |1|8 |       |          |
|  2 |   TABLE ACCESS BY INDEX ROWID BATCHED| EMPLOYEES     |1|8 |  2 (0)| 00:00:01 |
|* 3 |    INDEX RANGE SCAN                  | EMP_EMP_ID_PK |1|  |  1 (0)| 00:00:01 |
-------------------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------

   3 - access("EMPLOYEE_ID"<:EMP_ID)
```

相比之下，当先前的语句使用字面量执行时，优化器在员工 ID 值为 `165` 时选择了成本更低的全表扫描。这正是自适应游标共享要解决的问题。

> 另请参阅：
> 
> "[自适应游标共享](improving-rwp-cursor-sharing.zh.md)"

### 关于共享游标的生命周期

当优化器解析一个新的非 DDL SQL 语句时，数据库会分配一个新的共享 SQL 区域。所需内存量取决于语句的复杂性。

即使某个共享 SQL 区域对应于一个长期未使用的打开游标，数据库也可以将其从共享池中移除。如果稍后使用该打开的游标来运行其语句，则数据库会重新解析该语句并分配一个新的共享 SQL 区域。数据库不会移除其语句正在执行或行尚未完全提取的游标。

共享 SQL 区域可能因为依赖的模式对象或优化器统计信息发生更改而失效。Oracle 数据库使用两种技术来管理游标生命周期：失效（invalidation）和滚动失效（rolling invalidation）。

> 另请参阅：
> 
> 有关共享池中内存分配的概述，请参见 [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-F41EF3AF-42D7-4445-A2DD-E800A5E54E3F)

#### 标记为无效的游标

当共享 SQL 区域被标记为无效时，数据库可以将其从共享池中移除，同时也会移除那些已有一段时间未使用的有效游标。

在某些情况下，数据库必须执行与共享池中无效共享 SQL 区域相关联的语句。在这种情况下，数据库会在执行前对该语句执行硬解析。

当满足以下条件时，数据库会立即将依赖的共享 SQL 区域标记为无效：

-   当 `NO_INVALIDATE` 参数为 `FALSE` 时，`DBMS_STATS` 为表、表簇或索引收集统计信息。
    
-   SQL 语句引用了某个模式对象，该对象随后被使用立即游标失效（默认）的 DDL 语句修改。
    
    您可以手动在 `ALTER TABLE ... IMMEDIATE VALIDATION` 和 `ALTER INDEX ... IMMEDIATE VALIDATION` 等语句上指定立即失效，也可以在会话级或系统级将 `CURSOR_INVALIDATION` 初始化参数设置为 `IMMEDIATE`。
    
    > 注：
    > 
    > 使用 `DEFERRED VALIDATION` 子句的 DDL 语句会覆盖 `CURSOR_INVALIDATION` 初始化参数的 `IMMEDIATE` 设置。
    

当满足上述条件时，数据库会在下次执行时重新解析受影响的语句。

当数据库使游标失效时，`V$SQL.INVALIDATIONS` 的值会增加（例如，从 `0` 增加到 `1`），并且 `V$SQL.OBJECT_STATUS` 会显示 `INVALID_UNAUTH`。

示例 20-10 通过设置 NO\_INVALIDATE=FALSE 强制游标失效

本示例以用户 `sh` 的身份登录，该用户已被授予管理员权限。该示例查询 `sales` 表，然后使用 `NO_INVALIDATE=FALSE` 为该表收集统计信息。之后，该游标的 `V$SQL.INVALIDATIONS` 值从 `0` 变为 `1`，表明数据库已将该游标标记为无效。

```
SQL> SELECT COUNT(*) FROM sales;

  COUNT(*)
----------
    918843

SQL> SELECT PREV_SQL_ID SQL_ID FROM V$SESSION WHERE SID = SYS_CONTEXT('userenv', 'SID');

SQL_ID
-------------
1y17j786c7jbh

SQL> SELECT CHILD_NUMBER, EXECUTIONS,
  2  PARSE_CALLS, INVALIDATIONS, OBJECT_STATUS 
  3  FROM V$SQL WHERE SQL_ID = '1y17j786c7jbh';

CHILD_NUMBER EXECUTIONS PARSE_CALLS INVALIDATIONS OBJECT_STATUS
------------ ---------- ----------- ------------- -------------
           0          1           1             0 VALID

SQL> EXEC DBMS_STATS.GATHER_TABLE_STATS(null,'sales',no_invalidate => FALSE);

PL/SQL procedure successfully completed.

SQL> SELECT CHILD_NUMBER, EXECUTIONS,
  2  PARSE_CALLS, INVALIDATIONS, OBJECT_STATUS
  3  FROM V$SQL WHERE SQL_ID = '1y17j786c7jbh';

CHILD_NUMBER EXECUTIONS PARSE_CALLS INVALIDATIONS OBJECT_STATUS
------------ ---------- ----------- ------------- --------------
           0          1           1             1 INVALID_UNAUTH
```

> 另请参阅：
> 
> -   "[关于优化器初始化参数](influencing-the-optimizer.zh.md)"
>     
> -   要了解有关 `ALTER TABLE ... IMMEDIATE VALIDATION` 以及其他允许立即验证的 DDL 语句的更多信息，请参见 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF01001)
>     
> -   要了解有关 `V$SQL` 和 `V$SQLAREA` 动态视图的更多信息，请参见 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN30246)
>     
> -   要了解有关 `CURSOR_INVALIDATION` 初始化参数的更多信息，请参见 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-6BAB61E7-FABA-41D3-B73A-EB828A6767E5)

#### 标记为滚动失效的游标

当游标被标记为滚动失效（`V$SQL.IS_ROLLING_INVALID` 为 `Y`）时，数据库会在较长的时间内逐渐执行硬解析。

> 注：
> 
> 当 `V$SQL.IS_ROLLING_REFRESH_INVALID` 为 `Y` 时，底层对象已发生更改，但不需要重新编译游标。数据库会更新游标中的元数据。

滚动失效的目的

由于硬解析数量的急剧增加会显著降低性能，因此滚动失效（也称为延迟失效）对于同时使大量游标失效的工作负载非常有用。数据库为每个失效游标分配一个随机生成的时间段。同时失效的 SQL 区域通常具有不同的时间段。

只有在时间段到期后执行访问该游标的查询时，才会发生硬解析。通过这种方式，数据库将硬解析的开销分散到一段时间内。

> 注：
> 
> 如果将并行 SQL 语句标记为滚动失效，那么无论时间段是否到期，数据库都会在下次执行时执行硬解析。在 Oracle Real Application Clusters（Oracle RAC）环境中，此技术可确保并行执行服务器与查询协调器之间的执行计划保持一致。

滚动失效的一个类比可能是逐步更换磨损的办公家具。公司不是一次性更换所有家具（这会带来巨大的财务支出），而是为每件家具指定不同的到期日期。在一年中，每件家具一直使用到被更换为止，届时才产生成本。

延迟失效的规范

默认情况下，DDL 规定访问该对象的语句使用立即游标失效。例如，如果您创建表或索引，则引用该表或索引的游标将使用立即失效。

如果 DDL 语句支持延迟游标失效，则您可以使用 `ALTER TABLE ... DEFERRED INVALIDATION` 等语句覆盖默认行为。选项取决于 DDL 语句。例如，只有在同时指定 `UNUSABLE` 或 `REBUILD` 选项时，`ALTER INDEX` 才支持 `DEFERRED INVALIDATION`。

DDL 的替代方案是在会话级或系统级将 `CURSOR_INVALIDATION` 初始化参数设置为 `DEFERRED`。使用 `IMMEDIATE INVALIDATION` 子句的 DDL 语句会覆盖 `CURSOR_INVALIDATION` 初始化参数的 `DEFERRED` 设置。

何时发生滚动失效

如果 `DEFERRED INVALIDATION` 属性适用于某个对象（无论是由于 DDL 还是初始化参数设置），那么访问该对象的语句可能会受到延迟失效的影响。在以下任一情况下，数据库会将共享 SQL 区域标记为滚动失效：

-   当 `NO_INVALIDATE` 参数设置为 `DBMS_STATS.AUTO_INVALIDATE` 时，`DBMS_STATS` 为表、表簇或索引收集统计信息。这是默认设置。
    
-   在不阻止使用延迟失效的情况下，发出以下语句之一并带有 `DEFERRED INVALIDATION`：
    
    -   对分区表执行 [`ALTER TABLE`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-552E7373-BF93-477D-9DA3-B2C9386F2877)
        
    -   [`ALTER TABLE ... PARALLEL`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-552E7373-BF93-477D-9DA3-B2C9386F2877)
        
    -   [`ALTER INDEX ... UNUSABLE`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-D8F648E7-8C07-4C89-BB71-862512536558)
        
    -   [`ALTER INDEX ... REBUILD`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-D8F648E7-8C07-4C89-BB71-862512536558)
        
    -   [`CREATE INDEX`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-1F89BBC0-825F-4215-AF71-7588E31D8BFE)
        
    -   [`DROP INDEX`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-F60F75DF-2866-4F93-BB7F-8FCE64BF67B6)
        
    -   对分区表执行 [`TRUNCATE TABLE`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-B76E5846-75B5-4876-98EC-439E15E4D8A4)
        
    
    一部分 DDL 语句要求对 DML（`INSERT`、`UPDATE`、`DELETE` 或 `MERGE`）立即进行游标失效，但不要求对 `SELECT` 语句立即失效。与特定 DDL 语句及受影响游标相关的许多因素决定了 Oracle 数据库是否使用延迟失效。
    

> 另请参阅：
> 
> -   "[关于优化器初始化参数](influencing-the-optimizer.zh.md)"
>     
> -   要了解有关 `ALTER TABLE ... DEFERRED INVALIDATION` 以及其他允许延迟失效的 DDL 语句的更多信息，请参见 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF01001)
>     
> -   要了解有关 `V$SQL` 和 `V$SQLAREA` 动态视图的更多信息，请参见 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN30246)
>     
> -   要了解有关 `CURSOR_INVALIDATION` 初始化参数的更多信息，请参见 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-6BAB61E7-FABA-41D3-B73A-EB828A6767E5)

## CURSOR\_SHARING 与绑定变量替换

本主题介绍 `CURSOR_SHARING` 初始化参数是什么，以及将其设置为不同值会如何影响 Oracle 数据库使用绑定变量的方式。

### CURSOR\_SHARING 初始化参数

`CURSOR_SHARING` 初始化参数控制数据库如何处理包含绑定变量的语句。

在 Oracle Database 12c 中，该参数支持以下值：

-   `EXACT`
    
    这是默认值。数据库只允许文本完全相同的语句共享游标。数据库不会尝试用系统生成的绑定变量替换字面量值。在这种情况下，优化器会根据字面量值为每个语句生成计划。
    
-   `FORCE`
    
    数据库用系统生成的绑定变量替换所有字面量。对于在绑定变量替换字面量后相同的语句，优化器使用相同的计划。
    

> 注：
> 
> `CURSOR_SHARING` 的 `SIMILAR` 值已弃用。

您可以在系统级或会话级设置 `CURSOR_SHARING`，也可以在语句级使用 `CURSOR_SHARING_EXACT` 提示（hint）。

> 另请参阅：
> 
> "[不要将 CURSOR\_SHARING = FORCE 用作永久解决方案](improving-rwp-cursor-sharing.zh.md)"

### CURSOR\_SHARING = FORCE 时的解析行为

当 SQL 语句使用字面量而不是绑定变量时，将 `CURSOR_SHARING` 初始化参数设置为 `FORCE` 可使数据库用系统生成的绑定变量替换字面量。利用此技术，数据库有时可以减少共享 SQL 区域中父游标的数量。

> 注：
> 
> 如果语句使用 `ORDER BY` 子句，则数据库不会在该子句中执行字面量替换，因为将常量列号视为字面量在语义上是不正确的。`ORDER BY` 子句中的列号会影响查询计划和执行，因此数据库无法共享具有不同列号的两个游标。

当 `CURSOR_SHARING` 设置为 `FORCE` 时，数据库在解析期间执行以下步骤：

1.  将语句中的所有字面量复制到 PGA，并用系统生成的绑定变量替换它们
    
    例如，应用程序可以处理以下语句：
    
    ```
    SELECT SUBSTR(last_name, 1, 4), SUM(salary) 
    FROM   hr.employees 
    WHERE  employee_id < 101 GROUP BY last_name
    ```
    
    优化器替换字面量（包括 `SUBSTR` 函数中的字面量），如下所示：
    
    ```
    SELECT SUBSTR(last_name, :"SYS_B_0", :"SYS_B_1"), SUM(salary) 
    FROM   hr.employees 
    WHERE  employee_id < :"SYS_B_2" GROUP BY last_name
    ```
    
2.  在共享池中搜索相同的语句（相同的 SQL 哈希值）
    
    如果未找到相同的语句，则数据库执行硬解析。否则，数据库继续执行下一步。
    
3.  对该语句执行软解析
    

如前述步骤所示，将 `CURSOR_SHARING` 初始化参数设置为 `FORCE` 并不会减少解析次数。相反，在某些情况下，`FORCE` 使数据库能够执行软解析而不是硬解析。此外，`FORCE` 并不能防止 SQL 注入攻击，因为 Oracle 数据库是在任何注入已经发生之后才绑定这些值的。

示例 20-11 用系统绑定变量替换字面量

本示例在会话级将 `CURSOR_SHARING` 设置为 `FORCE`，执行三个包含字面量的语句，并显示每个语句的计划：

```
ALTER SESSION SET CURSOR_SHARING=FORCE;
SET LINESIZE 170
SET PAGESIZE 0
SELECT SUM(salary) FROM hr.employees WHERE employee_id < 101;
SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR());
SELECT SUM(salary) FROM hr.employees WHERE employee_id < 120;
SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR());
SELECT SUM(salary) FROM hr.employees WHERE employee_id < 165;
SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR());
```

为便于阅读而编辑的以下 `DISPLAY_CURSOR` 输出显示，这三个语句都使用了相同的计划。优化器选择了索引范围扫描这一计划，因为它偷窥了绑定到系统绑定变量的第一个值（`101`），并认为该计划对所有值都是最佳的。事实上，这个计划并非对所有值都是最佳计划。当值为 `165` 时，全表扫描更高效。

```
SQL_ID	cxx8n1cxr9khn, child number 0
-------------------------------------
SELECT SUM(salary) FROM hr.employees WHERE employee_id < :"SYS_B_0"

Plan hash value: 2410354593

-------------------------------------------------------------------------------------
| Id  | Operation                           | Name       |Rows|Bytes|Cost(%CPU)|Time|
-------------------------------------------------------------------------------------
|  0 | SELECT STATEMENT                     |               |  |   |2 (100)|        |
|  1 |  SORT AGGREGATE                      |               |1 | 8 |       |        |
|  2 |   TABLE ACCESS BY INDEX ROWID BATCHED| EMPLOYEES     |1 | 8 |2 (0)  |00:00:01|
|* 3 |    INDEX RANGE SCAN                  | EMP_EMP_ID_PK |1 |   |1 (0)  |00:00:01|
-------------------------------------------------------------------------------------
Predicate Information (identified by operation id):
---------------------------------------------------

   3 - access("EMPLOYEE_ID"<101)
```

对 `V$SQLAREA` 的查询确认，Oracle 数据库用系统绑定变量 `:”SYS_B_0”` 替换了字面量，并为这三个语句创建了一个父游标和一个子游标（`VERSION_COUNT=1`），这意味着所有执行都共享同一个计划。

```
COL SQL_TEXT FORMAT a36
SELECT SQL_TEXT, SQL_ID, VERSION_COUNT, HASH_VALUE
FROM   V$SQLAREA
WHERE  SQL_TEXT LIKE '%mployee%'
AND    SQL_TEXT NOT LIKE '%SQL_TEXT%';

SQL_TEXT                             SQL_ID        VERSION_COUNT HASH_VALUE
------------------------------------ ------------- ------------- ----------
SELECT SUM(salary) FROM hr.employees cxx8n1cxr9khn             1  997509652
 WHERE employee_id < :"SYS_B_0"
```

> 另请参阅：
> 
> -   有关所执行的各种检查的更多详细信息，请参见"[私有和共享 SQL 区域](improving-rwp-cursor-sharing.zh.md)"
>     
> -   要了解 `CURSOR_SHARING` 初始化参数，请参见 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10025)

## 自适应游标共享

**自适应游标共享（adaptive cursor sharing）** 功能使包含绑定变量的单个语句能够使用多个执行计划。

游标共享之所以是“自适应”的，是因为游标会调整其行为，使数据库不会对每次执行或每个绑定变量值都使用相同的计划。

### 自适应游标共享的目的

借助绑定变量偷窥（bind peeking），优化器会在游标第一次调用时偷窥用户自定义绑定变量的值。

优化器会像使用字面量而不是绑定变量那样，确定任何 `WHERE` 子句条件的基数（cardinality）。但是，如果 `WHERE` 子句中的列具有偏斜数据，则该列上可能存在直方图（histogram）。当优化器偷窥用户自定义绑定变量的值并选择计划时，该计划可能并不适合所有值。

在自适应游标共享中，数据库会持续监控针对不同绑定值访问的数据，确保为特定绑定值选择最佳游标。例如，优化器可能会为绑定值 `10` 选择一个计划，而为绑定值 `50` 选择不同的计划。游标共享之所以是“自适应”的，是因为游标会调整其行为，使优化器不会对每次执行或每个绑定变量值都选择相同的计划。因此，优化器会自动检测语句的不同执行何时会受益于不同的执行计划。

> 注：
> 
> 自适应游标共享与 `CURSOR_SHARING` 初始化参数无关。自适应游标共享同样适用于包含用户自定义和系统生成的绑定变量的语句。自适应游标共享不适用于只包含字面量的语句。

### 自适应游标共享的工作原理：示例

自适应游标共享会监控使用绑定变量的语句，以确定新计划是否更高效。

假设某个应用程序执行以下语句五次，每次绑定不同的值：

```
SELECT * FROM employees WHERE salary = :sal AND department_id = :dept
```

另外，本示例还假设谓词中的至少一个列上存在直方图。数据库按如下方式处理此语句：

1.  应用程序第一次发出该语句，这会导致硬解析。在解析期间，数据库会执行以下任务：
    
    -   偷窥绑定变量以生成初始计划。
        
    -   将游标标记为对绑定值敏感（bind-sensitive）。[对绑定值敏感的游标（bind-sensitive cursor）](glossary.zh.md)是一种最佳计划可能取决于绑定变量值的游标。为了确定不同的计划是否有益，数据库会监控使用不同绑定值的对绑定值敏感的游标的行为。
        
    -   存储有关谓词的元数据，包括绑定值的基数（在本示例中，假设只返回了 5 行）。
        
    -   根据偷窥到的值创建执行计划（在本示例中为索引访问）。
        
2.  数据库执行游标，将绑定值和执行统计信息存储在游标中。
    
3.  应用程序第二次发出该语句，使用不同的绑定变量，使数据库执行软解析，并在库缓存（library cache）中找到匹配的游标。
    
4.  数据库执行游标。
    
5.  数据库执行以下执行后任务：
    
    1.  数据库将第二次执行的执行统计信息与第一次执行的统计信息进行比较。
        
    2.  数据库观察所有先前执行的统计信息模式，然后决定是否将游标标记为[识别绑定值的游标（bind-aware cursor）](glossary.zh.md)。在本示例中，假设数据库决定将该游标标记为识别绑定值的游标。
        
6.  应用程序第三次发出该语句，使用不同的绑定变量，这会导致软解析。由于游标是识别绑定值的，数据库会执行以下操作：
    
    -   确定新值的基数是否与存储的基数落在相同范围内。在本示例中，基数相近：8 行而不是 5 行。
        
    -   重用现有子游标中的执行计划。
        
7.  数据库执行游标。
    
8.  应用程序第四次发出该语句，使用不同的绑定变量，导致软解析。由于游标是识别绑定值的，数据库会执行以下操作：
    
    -   确定新值的基数是否与存储的基数落在相同范围内。在本示例中，基数差异巨大：102 行（在一个有 107 行的表中）而不是 5 行。
        
    -   未找到匹配的子游标。
        
9.  数据库执行硬解析。因此，数据库会执行以下操作：
    
    -   创建带有第二个执行计划（在本示例中为全表扫描）的新子游标
        
    -   在游标中存储有关谓词的元数据，包括绑定值的基数
        
10.  数据库执行新的游标。
     
11.  数据库将新的绑定值和执行统计信息存储在新的子游标中。
     
12.  应用程序第五次发出该语句，使用不同的绑定变量，这会导致软解析。由于游标是识别绑定值的，数据库会执行以下操作：
     
     -   确定新值的基数是否与存储的基数落在相同范围内。在本示例中，基数为 20。
         
     -   未找到匹配的子游标。
         
13.  数据库执行硬解析。因此，数据库会执行以下操作：
     
     1.  创建带有第三个执行计划（在本示例中为索引访问）的新子游标
         
     2.  确定此索引访问执行计划与语句第一次执行时使用的索引访问执行计划相同
         
     3.  合并包含索引访问计划的两个子游标，这涉及将合并后的基数统计信息存储到一个子游标中，并删除另一个子游标
         
14.  数据库使用索引访问执行计划执行游标。

### 绑定敏感游标（Bind-Sensitive Cursors）

**绑定敏感游标（bind-sensitive cursor）**是指其最优执行计划可能取决于绑定变量（bind variable）取值的游标。

数据库在计算基数（cardinality）时已检查过绑定值，并认为该查询对基于不同绑定值而产生的计划变化是“敏感的”。数据库会监视使用不同绑定值的绑定敏感游标的行为，以确定不同的计划是否更有益。

优化器（optimizer）使用以下标准来决定游标是否为绑定敏感的：

-   优化器已窥视（peek）绑定值以生成基数估计。
    
-   该绑定用于相等或范围谓词中。
    

对于每次使用新绑定值执行查询，数据库都会记录该新值的执行统计信息，并将其与先前值的执行统计信息进行比较。如果执行统计信息差异很大，则数据库将该游标标记为绑定感知（bind-aware）。

示例 20-12 存在显著数据偏斜的列

本示例假定 `hr.employees.department_id` 列存在显著的数据偏斜。`SYSTEM` 执行以下设置代码，向示例模式（sample schema）中的 `employees` 表添加部门 50 中的 100,000 名员工，总计 100,107 行，然后收集表统计信息：

```
DELETE FROM hr.employees WHERE employee_id > 999;

ALTER TABLE hr.employees DISABLE NOVALIDATE CONSTRAINT emp_email_uk;

DECLARE
v_counter NUMBER(7) := 1000;
BEGIN
 FOR i IN 1..100000 LOOP    
 INSERT INTO hr.employees 
   VALUES (v_counter, null, 'Doe', 'Doe@example.com', null,'07-JUN-02',
     'AC_ACCOUNT', null, null, null, 50);
 v_counter := v_counter + 1;
 END LOOP;
END;
/
COMMIT; 

BEGIN
  DBMS_STATS.GATHER_TABLE_STATS (ownname = 'hr',tabname => 'employees');
END;
/

ALTER SYSTEM FLUSH SHARED_POOL;
```

以下查询显示 `employees.department_id` 列上的直方图（histogram）：

```
COL TABLE_NAME FORMAT a15
COL COLUMN_NAME FORMAT a20
COL HISTOGRAM FORMAT a9

SELECT TABLE_NAME, COLUMN_NAME, HISTOGRAM
FROM   DBA_TAB_COLS
WHERE  OWNER = 'HR'
AND    TABLE_NAME = 'EMPLOYEES'
AND    COLUMN_NAME = 'DEPARTMENT_ID';

TABLE_NAME      COLUMN_NAME          HISTOGRAM
--------------- -------------------- ---------
EMPLOYEES       DEPARTMENT_ID        FREQUENCY
```

示例 20-13 低基数查询

本示例继续[示例 20-12](improving-rwp-cursor-sharing.zh.md)中的示例。以下查询表明，对于 `department_id` 列而言，值 `10` 的基数极低，仅占行的 .00099%：

```
VARIABLE dept_id NUMBER
EXEC :dept_id := 10;
SELECT COUNT(*), MAX(employee_id) FROM hr.employees WHERE department_id = :dept_id;

  COUNT(*) MAX(EMPLOYEE_ID)
---------- ----------------
         1              200
```

优化器选择了[索引范围扫描](glossary.zh.md)，这与这类低基数查询的预期一致：

```
SQL> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR);

PLAN_TABLE_OUTPUT
-------------------------------------
SQL_ID	a9upgaqqj7bn5, child number 0
-------------------------------------
select COUNT(*), MAX(employee_id) FROM hr.employees WHERE department_id = :dept_id

Plan hash value: 1642965905

-------------------------------------------------------------------------------------
| Id| Operation                           | Name       |Rows|Bytes|Cost (%CPU)|Time |
-------------------------------------------------------------------------------------
| 0| SELECT STATEMENT                     |                   |  |  |2(100)|        |
| 1|  SORT AGGREGATE                      |                   |1 |8 |      |        |
| 2|   TABLE ACCESS BY INDEX ROWID BATCHED| EMPLOYEES         |1 |8 |2  (0)|00:00:01|
|*3|    INDEX RANGE SCAN                  | EMP_DEPARTMENT_IX |1 |  |1  (0)|00:00:01|
-------------------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------

   3 - access("DEPARTMENT_ID"=:DEPT_ID)
```

以下对 `V$SQL` 的查询获取有关该游标的信息：

```
COL BIND_AWARE FORMAT a10
COL SQL_TEXT FORMAT a22
COL CHILD# FORMAT 99999
COL EXEC FORMAT 9999
COL BUFF_GETS FORMAT 999999999
COL BIND_SENS FORMAT a9
COL SHARABLE FORMAT a9

SELECT SQL_TEXT, CHILD_NUMBER AS CHILD#, EXECUTIONS AS EXEC, 
       BUFFER_GETS AS BUFF_GETS, IS_BIND_SENSITIVE AS BIND_SENS, 
       IS_BIND_AWARE AS BIND_AWARE, IS_SHAREABLE AS SHARABLE
FROM   V$SQL
WHERE  SQL_TEXT LIKE '%mployee%'
AND    SQL_TEXT NOT LIKE '%SQL_TEXT%';

SQL_TEXT               CHILD#  EXEC  BUFF_GETS BIND_SENS BIND_AWARE SHARABLE
---------------------- ------ ----- ---------- --------- ---------- --------
SELECT COUNT(*), MAX(e      0     1        196         Y          N        Y
mployee_id) FROM hr.em
ployees WHERE departme
nt_id = :dept_id
```

上述输出显示一个[子游标](glossary.zh.md)已针对低基数查询执行一次。该游标已被标记为绑定敏感，因为优化器认为最优计划可能取决于绑定变量的取值。

当游标被标记为绑定敏感时，Oracle Database 会监视该游标使用不同绑定值时的行为，以确定针对不同绑定值采用不同计划是否更高效。数据库将此游标标记为绑定敏感，是因为优化器使用了 `department_id` 列上的直方图来计算谓词 `WHERE department_id = :dept_id` 的选择率（selectivity）。由于直方图的存在表明该列存在偏斜，因此绑定变量的不同取值可能需要不同的计划。

示例 20-14 高基数查询

本示例继续[示例 20-13](improving-rwp-cursor-sharing.zh.md)中的示例。以下代码使用值 `50` 重新执行同一查询，该值占据 99.9% 的行：

```
EXEC :dept_id := 50;
SELECT COUNT(*), MAX(employee_id) FROM hr.employees WHERE department_id = :dept_id;

  COUNT(*) MAX(EMPLOYEE_ID)
---------- ----------------
    100045	     100999
```

尽管对于这种非选择性的查询，使用全表扫描（full table scan）会更高效，但优化器仍选择了与 `department_id=10` 相同的索引范围扫描。原因是数据库假定游标中的现有计划可以共享：

```
SQL> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR);

PLAN_TABLE_OUTPUT
-------------------------------------
SQL_ID	a9upgaqqj7bn5, child number 0
-------------------------------------
SELECT COUNT(*), MAX(employee_id) FROM hr.employees WHERE department_id = :dept_id

Plan hash value: 1642965905

-------------------------------------------------------------------------------------
| Id| Operation                           | Name       |Rows|Bytes|Cost (%CPU)|Time |
-------------------------------------------------------------------------------------
| 0| SELECT STATEMENT                     |                   |  |  |2(100)|        |
| 1|  SORT AGGREGATE                      |                   |1 |8 |      |        |
| 2|   TABLE ACCESS BY INDEX ROWID BATCHED| EMPLOYEES         |1 |8 |2  (0)|00:00:01|
|*3|    INDEX RANGE SCAN                  | EMP_DEPARTMENT_IX |1 |  |1  (0)|00:00:01|
-------------------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------

   3 - access("DEPARTMENT_ID"=:DEPT_ID)
```

对 `V$SQL` 的查询显示该子游标现已执行两次：

```
SELECT SQL_TEXT, CHILD_NUMBER AS CHILD#, EXECUTIONS AS EXEC, 
       BUFFER_GETS AS BUFF_GETS, IS_BIND_SENSITIVE AS BIND_SENS, 
       IS_BIND_AWARE AS BIND_AWARE, IS_SHAREABLE AS SHARABLE
FROM   V$SQL
WHERE  SQL_TEXT LIKE '%mployee%'
AND    SQL_TEXT NOT LIKE '%SQL_TEXT%';

SQL_TEXT               CHILD#  EXEC  BUFF_GETS BIND_SENS BIND_AWARE SHARABLE
---------------------- ------ ----- ---------- --------- ---------- --------
SELECT COUNT(*), MAX(e      0     2       1329         Y          N        Y
mployee_id) FROM hr.em
ployees WHERE departme
nt_id = :dept_id
```

在此阶段，优化器尚未将该游标标记为绑定感知。

> 注意：
> 
> 在某些情况下不会使用绑定敏感特性。具体而言：
> 
> -   如果使用了集合绑定变量（collection bind variable），例如 PL/SQL 数组。
> -   当绑定变量的数量超过内部限制时。

> 另请参阅：
> 
> 要了解 `V$SQL`，请参阅 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN30246)

### 绑定感知游标（Bind-Aware Cursors）

**绑定感知游标（bind-aware cursor）**是有资格针对不同绑定值使用不同计划的绑定敏感游标。

游标被设为绑定感知后，优化器会根据绑定值及其基数估计为将来的执行选择计划。因此，“绑定感知”本质上意味着“针对当前绑定值的最佳计划”。

当带有绑定敏感游标的语句执行时，优化器会使用内部算法来确定是否将该游标标记为绑定感知。该决定取决于游标是否针对不同的绑定值产生显著不同的数据访问模式，从而导致与预期不同的性能开销。

如果数据库将该游标标记为绑定感知，那么下次该游标执行时，数据库将执行以下操作：

-   根据绑定值生成新计划
    
-   将为该语句生成的原始游标标记为不可共享（`V$SQL.IS_SHAREABLE` 为 `N`）。原始游标不再可用，并可以从库缓存（library cache）中老化移出
    

当同一查询使用不同的绑定值重复执行时，数据库会将新的绑定值添加到 SQL 语句的“签名”（signature，其中包括优化器环境、NLS 设置等）中，并对这些值进行分类。数据库会检查绑定值，并考虑当前绑定值是否会导致显著不同的数据量，或者现有计划是否已经足够。数据库无需为每个新值创建新计划。

考虑这样一种场景：您使用 12 个不同的绑定值执行一条语句（每个不同值执行两次），这会使数据库触发 5 次硬解析，并创建 2 个额外的计划。由于数据库执行了 5 次硬解析，因此它会创建 5 个新的子游标，即使其中某些游标的执行计划与现有游标相同。数据库将多余的游标标记为不可用，这意味着这些游标最终会从库缓存中老化移出。

在最初的硬解析期间，优化器实质上是在绘制绑定值与适当执行计划之间的关系图。经过这段初始时期后，数据库最终会达到稳定状态。使用新的绑定值执行时，会直接从缓存中挑选最佳子游标，而无需进行硬解析。因此，解析次数不会随不同绑定值的数量而扩展。

示例 20-15 绑定感知游标

本示例继续“[绑定敏感游标](improving-rwp-cursor-sharing.zh.md)”中的示例。以下代码在绑定变量设置为 `50` 的情况下，第二次发出 `employees` 查询：

```
EXEC :dept_id := 50;
SELECT COUNT(*), MAX(employee_id) FROM hr.employees WHERE department_id = :dept_id;

  COUNT(*) MAX(EMPLOYEE_ID)
---------- ----------------
    100045           100999
```

在最初两次执行期间，数据库一直在监视查询的行为，并确定不同的绑定值导致查询的基数存在显著差异。基于这种差异，数据库调整其行为，使该查询不再始终共享相同的计划。因此，优化器根据当前绑定值 `50` 生成一个新计划：

```
SQL> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR);

PLAN_TABLE_OUTPUT
-------------------------------------
SQL_ID	a9upgaqqj7bn5, child number 1
-------------------------------------
SELECT COUNT(*), MAX(employee_id) FROM hr.employees WHERE department_id = :dept_id

Plan hash value: 1756381138

---------------------------------------------------------------------------
| Id  | Operation         | Name      | Rows  | Bytes | Cost(%CPU)| Time  |
---------------------------------------------------------------------------
|  0 | SELECT STATEMENT   |           |       |      |254 (100)|          |
|  1 |  SORT AGGREGATE    |           |     1 |    8 |         |          |
|* 2 |   TABLE ACCESS FULL| EMPLOYEES |  100K | 781K |254  (15)| 00:00:01 |
---------------------------------------------------------------------------
Predicate Information (identified by operation id):
---------------------------------------------------

   2 - filter("DEPARTMENT_ID"=:DEPT_ID)
```

以下对 `V$SQL` 的查询获取有关该游标的信息：

```
SELECT SQL_TEXT, CHILD_NUMBER AS CHILD#, EXECUTIONS AS EXEC, 
       BUFFER_GETS AS BUFF_GETS, IS_BIND_SENSITIVE AS BIND_SENS, 
       IS_BIND_AWARE AS BIND_AWARE, IS_SHAREABLE AS SHAREABLE
FROM   V$SQL
WHERE  SQL_TEXT LIKE '%mployee%'
AND    SQL_TEXT NOT LIKE '%SQL_TEXT%';

SQL_TEXT               CHILD#  EXEC  BUFF_GETS BIND_SENS BIND_AWARE SHAREABLE
---------------------- ------ ----- ---------- --------- ---------- ---------
SELECT COUNT(*), MAX(e      0     2       1329         Y          N         N
mployee_id) FROM hr.em
ployees WHERE departme
nt_id = :dept_id

SELECT COUNT(*), MAX(e      1     1        800         Y          Y         Y
mployee_id) FROM hr.em
ployees WHERE departme
nt_id = :dept_id
```

上述输出显示数据库创建了一个额外的子游标（`CHILD#` 为 `1`）。游标 `0` 现已被标记为不可共享。游标 `1` 显示的缓冲区获取（buffer gets）次数低于游标 `0`，并且同时被标记为绑定敏感和绑定感知。绑定感知游标可以根据包含绑定变量的谓词的选择率，针对不同的绑定值使用不同的计划。

示例 20-16 绑定感知游标：选择最优计划

本示例继续“[示例 20-15](improving-rwp-cursor-sharing.zh.md)”中的示例。以下代码使用值 `10` 执行相同的 `employees` 查询，该值的基数极低（仅一行）：

```
EXEC :dept_id := 10;
SELECT COUNT(*), MAX(employee_id) FROM hr.employees WHERE department_id = :dept_id;

  COUNT(*) MAX(EMPLOYEE_ID)
---------- ----------------
         1              200
```

以下输出显示，基于当前绑定值 `10` 的低基数估计，优化器选择了最佳计划，即索引扫描：

```
SQL> SELECT * from TABLE(DBMS_XPLAN.DISPLAY_CURSOR);

PLAN_TABLE_OUTPUT
-------------------------------------
SQL_ID	a9upgaqqj7bn5, child number 2
-------------------------------------
select COUNT(*), MAX(employee_id) FROM hr.employees WHERE department_id = :dept_id

Plan hash value: 1642965905

-------------------------------------------------------------------------------------
| Id| Operation                           | Name       |Rows|Bytes|Cost (%CPU)|Time |
-------------------------------------------------------------------------------------
| 0| SELECT STATEMENT                     |                   |  |  |2(100)|        |
| 1|  SORT AGGREGATE                      |                   |1 |8 |      |        |
| 2|   TABLE ACCESS BY INDEX ROWID BATCHED| EMPLOYEES         |1 |8 |2  (0)|00:00:01|
|*3|    INDEX RANGE SCAN                  | EMP_DEPARTMENT_IX | 1|  |1  (0)|00:00:01|
-------------------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------

   3 - access("DEPARTMENT_ID"=:DEPT_ID)
```

`V$SQL` 输出现在显示存在三个子游标：

```
SELECT SQL_TEXT, CHILD_NUMBER AS CHILD#, EXECUTIONS AS EXEC, 
       BUFFER_GETS AS BUFF_GETS, IS_BIND_SENSITIVE AS BIND_SENS, 
       IS_BIND_AWARE AS BIND_AWARE, IS_SHAREABLE AS SHAREABLE
FROM   V$SQL
WHERE  SQL_TEXT LIKE '%mployee%'
AND    SQL_TEXT NOT LIKE '%SQL_TEXT%';

SQL_TEXT               CHILD#  EXEC  BUFF_GETS BIND_SENS BIND_AWARE SHAREABLE
---------------------- ------ ----- ---------- --------- ---------- ---------
SELECT COUNT(*), MAX(e      0     2       1329         Y          N         N
mployee_id) FROM hr.em
ployees WHERE departme
nt_id = :dept_id

SELECT COUNT(*), MAX(e      1     1        800         Y          Y         Y
mployee_id) FROM hr.em
ployees WHERE departme
nt_id = :dept_id

SELECT COUNT(*), MAX(e      2     1          3         Y          Y         Y
mployee_id) FROM hr.em
ployees WHERE departme
nt_id = :dept_id
```

当游标切换到绑定感知模式时，数据库丢弃了原始游标（`CHILD#` 为 `0`）。这是一次性开销。数据库将游标 `0` 标记为不可共享（`SHAREABLE` 为 `N`），这意味着该游标不可用，并且将最先从游标缓存中老化移出。

> 另请参阅：
> 
> 要了解 `V$SQL`，请参阅 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN30246)

### 游标合并（Cursor Merging）

如果优化器为绑定感知游标创建的计划与现有游标的计划相同，则优化器可以执行**游标合并（cursor merging）**。

在这种情况下，数据库会合并游标以节省库缓存中的空间。数据库会扩大游标的选择率范围，以纳入新绑定值的选择率。

当查询使用新的绑定变量时，优化器会根据绑定值选择率的相似性，尝试找到一个它认为合适的游标。如果数据库找不到这样的游标，则会创建一个新游标。如果新游标的计划与某个现有游标的计划相同，则数据库会合并这两个游标以节省库缓存中的空间。合并后，数据库会将其中一个游标标记为不可共享。如果库缓存面临空间压力，则数据库会先老化移出不可共享的游标。

> 另请参阅：
> 
> “[示例 20-12](improving-rwp-cursor-sharing.zh.md)”

### 自适应游标共享视图

您可以使用用于自适应游标共享（adaptive cursor sharing）的 `V$` 视图来查看选择率范围、游标信息（例如游标是绑定感知还是绑定敏感）以及执行统计信息。

具体而言，请使用以下视图：

-   `V$SQL` 显示游标是绑定敏感还是绑定感知。
    
-   `V$SQL_CS_HISTOGRAM` 显示跨三个存储桶（bucket）的执行历史直方图中执行次数的分布情况。
    
-   `V$SQL_CS_SELECTIVITY` 显示为每个包含绑定变量的谓词存储的选择率范围（前提是使用选择率来检查游标共享）。该视图包含谓词文本以及选择率范围的低值和高值。
    
-   `V$SQL_CS_STATISTICS` 汇总优化器用来确定是否将游标标记为绑定感知的信息。对于执行样本，数据库会跟踪处理的行数、缓冲区获取次数和 CPU 时间。当绑定集（bind set）用于构建游标时，`PEEKED` 列显示 `YES`；否则，该值为 `NO`。
    

> 另请参阅：
> 
> 要了解 `V$SQL` 及其相关视图，请参阅 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN30246)

## 游标共享的真实世界性能（Real-World Performance）准则

真实世界性能小组制定了如何在 Oracle 数据库应用程序中优化游标共享的准则。

### 使用绑定变量开发应用程序以确保安全性和性能

真实世界性能小组强烈建议所有企业应用程序都使用绑定变量。

Oracle Database 应用程序本应使用绑定变量编写。应避免导致大量用户发出动态、不可共享 SQL 语句的应用程序设计。

每当 Oracle Database 无法在库缓存中找到语句的匹配项时，它就必须执行硬解析。尽管使用字面量（literal）开发应用程序存在风险，但并非所有实际应用程序都使用绑定变量。开发人员有时会发现编写使用字面量的程序更快、更容易。然而，缩短开发时间并不会在部署后带来更好的性能和安全性。

> 视频：

使用绑定变量的主要好处如下：

-   资源效率
    
    每次执行前都编译程序并不能高效地利用资源，但这正是 Oracle Database 执行硬解析时所做的。数据库服务器必须耗费大量 CPU 和内存来创建游标、生成并评估执行计划等。通过让数据库共享游标，软解析消耗的资源要少得多。如果应用程序使用字面量而不是绑定变量，但每天只执行少量查询，那么 DBA 可能不会将额外的开销视为性能问题。然而，如果应用程序每秒执行成百上千次查询，那么额外的资源开销很容易将性能降低到无法接受的水平。使用绑定变量可使数据库只执行一次硬解析，无论该语句执行多少次。
    
-   可扩展性
    
    当数据库执行硬解析时，数据库会花费更多时间获取并持有共享池（shared pool）和库缓存中的闩锁（latch）。闩锁是低级别的串行化设备。数据库对共享内存中的结构加闩锁的时间越长、频率越高，这些闩锁的等待队列就越长。当多个语句共享相同的执行计划时，对闩锁的请求次数和闩锁持续时间都会减少。这种行为可以提高可扩展性。
    
-   吞吐量和响应时间
    
    当数据库避免不断地重新解析和创建游标时，其更多时间会花在用户空间。真实世界性能小组发现，将字面量改为使用绑定变量通常会使吞吐量和用户响应时间得到数量级的改善。
    
    > 视频：
    
-   安全性
    
    防止 SQL 注入攻击的唯一方法是使用绑定变量。恶意用户可以通过向应用程序“注入”代码来利用拼接字符串的应用程序。
    

> 另请参阅：
> 
> 有关修复由字面量造成的安全漏洞的应用程序示例，请参阅 [Oracle Database PL/SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=LNPLS647)

### 不要将 CURSOR\_SHARING = FORCE 用作永久解决方案

最佳实践是编写可共享的 SQL，并对 `CURSOR_SHARING` 使用默认值 `EXACT`。

但是，对于包含许多相似语句的应用程序，将 `CURSOR_SHARING` 设置为 `FORCE` 有时可以显著改善游标共享。用系统生成的绑定值替换字面量可以降低内存使用量、加快解析速度并减少闩锁争用。但是，`FORCE` 并非旨在作为永久性的开发解决方案。

作为一般准则，真实世界性能小组建议不要将 `CURSOR_SHARING` 设置为 `FORCE`，除非在极少数情况下，并且仅在满足以下所有条件时才这样做：

-   共享池中的语句仅在字面量值上有所不同。
    
-   由于库缓存未命中（library cache miss）次数非常高，响应时间不理想。
    
-   您的现有代码存在严重的安全性和可扩展性缺陷——缺少绑定变量——并且您需要在源代码修复之前采取临时补救措施。
    
-   您在会话级别而不是实例级别设置此初始化参数。
    

将 `CURSOR_SHARING` 设置为 `FORCE` 有以下缺点：

-   它表明应用程序未使用用户定义的绑定变量，这意味着应用程序容易受到 SQL 注入攻击。将 `CURSOR_SHARING` 设置为 `FORCE` 并不能修复 SQL 注入缺陷，也不能让代码更安全。数据库只会在任何恶意 SQL 文本被注入之后才绑定值。
    
    > 视频：
    
-   在软解析期间，数据库必须执行额外的工作才能在共享池中找到相似的语句。
    
-   数据库会移除所有字面量，这意味着它可能移除有用的信息。例如，数据库会剥离 `SUBSTR` 和 `TO_DATE` 函数中的字面量值。在字面量更优的情况下使用系统生成的绑定变量可能对执行计划产生负面影响。
    
-   在 `SELECT` 语句中，任何包含字面量的所选表达式的最大长度（由 `DESCRIBE` 返回）都会增加。但是，返回的数据的实际长度不会改变。
    
-   不支持星型转换（star transformation）。
    

> 另请参阅：
> 
> -   “[CURSOR\_SHARING 与绑定变量替换](improving-rwp-cursor-sharing.zh.md)”
>     
> -   要了解 `CURSOR_SHARING` 初始化参数，请参阅 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10025)

### 建立编码约定以提高游标复用（cursor reuse）

默认情况下，两条 SQL 语句文本的任何差异都会阻止数据库共享游标（cursor），包括绑定变量名称的差异。此外，绑定变量大小的变化也可能导致游标不匹配（cursor mismatch）。因此，在应用程序代码中使用绑定变量并不足以保证游标共享（cursor sharing）。

真实世界性能（Real-World Performance）工作组建议您为 SQL 语句和 PL/SQL 块标准化空格与大小写约定。同时，还应为绑定变量的命名和定义建立约定。如果数据库未按预期共享游标，请从查询 `V$SQL_SHARED_CURSOR` 开始诊断。

示例 20-17 SQL 文本的差异

在本示例中，一个使用绑定变量的应用程序使用相同的绑定变量值执行了 7 条语句，但这些语句在文本上并不相同：

```
VARIABLE emp_id NUMBER
EXEC :emp_id := 101;

SELECT SUM(salary) FROM hr.employees WHERE employee_id < :emp_id;
SELECT SUM(salary) FROM hr.employees WHERE employee_id < :EMP_ID;
SELECT SUM(salary) FROM hr.employees WHERE employee_id < :Emp_Id;
SELECT SUM(salary)  FROM hr.employees WHERE employee_id < :emp_id;
select sum(salary) from hr.employees where employee_id < :emp_id;
Select sum(salary) From hr.employees Where employee_id < :emp_id;
Select sum(salary) From hr.employees Where employee_id< :emp_id;
```

对 `V$SQLAREA` 的查询显示没有发生游标共享：

```
COL SQL_TEXT FORMAT a35
SELECT SQL_TEXT, SQL_ID, VERSION_COUNT, HASH_VALUE
FROM   V$SQLAREA
WHERE  SQL_TEXT LIKE '%mployee%'
AND    SQL_TEXT NOT LIKE '%SQL_TEXT%';

SQL_TEXT                            SQL_ID        VERSION_COUNT HASH_VALUE
----------------------------------- ------------- ------------- ----------
SELECT SUM(salary) FROM hr.employee bkrfu3ggu5315             1 3751971877
s WHERE employee_id < :EMP_ID
SELECT SUM(salary) FROM hr.employee 70mdtwh7xj9gv             1  265856507
s WHERE employee_id < :Emp_Id
Select sum(salary) From hr.employee 18tt4ny9u5wkt             1 2476929625
s Where employee_id< :emp_id
SELECT SUM(salary)  FROM hr.employe b6b21tbyaf8aq             1 4238811478
es WHERE employee_id < :emp_id
SELECT SUM(salary) FROM hr.employee 4318cbskba8yh             1  615850960
s WHERE employee_id < :emp_id
select sum(salary) from hr.employee 633zpx3xm71kj             1 4214457937
s where employee_id < :emp_id
Select sum(salary) From hr.employee 1mqbbbnsrrw08             1  830205960
s Where employee_id < :emp_id

7 rows selected.
```

示例 20-18 绑定长度不匹配

以下代码定义了一个长度不同的绑定变量，然后使用相同的绑定值执行文本相同的语句：

```
VARIABLE lname VARCHAR2(20)
EXEC :lname := 'Taylor';
SELECT SUM(salary) FROM hr.employees WHERE last_name = :lname;
VARIABLE lname VARCHAR2(100)
EXEC :lname := 'Taylor';
SELECT SUM(salary) FROM hr.employees WHERE last_name = :lname;
```

以下查询显示数据库未共享该游标：

```
COL SQL_TEXT FORMAT a35
SELECT SQL_TEXT, SQL_ID, VERSION_COUNT, HASH_VALUE
FROM   V$SQLAREA
WHERE  SQL_TEXT LIKE '%mployee%'
AND    SQL_TEXT NOT LIKE '%SQL_TEXT%';

SQL_TEXT                            SQL_ID	       VERSION_COUNT HASH_VALUE
----------------------------------- ------------- ------------- ----------
SELECT SUM(salary) FROM hr.employee buh8j4557r0h1             2 1249608193
s WHERE last_name = :lname
```

原因在于绑定变量的长度：

```
COL BIND_LENGTH_UPGRADEABLE FORMAT a15
SELECT s.SQL_TEXT, s.CHILD_NUMBER, 
       c.BIND_LENGTH_UPGRADEABLE
FROM   V$SQL s, V$SQL_SHARED_CURSOR c
WHERE  SQL_TEXT LIKE '%employee%'
AND    SQL_TEXT NOT LIKE '%SQL_TEXT%'
AND    s.CHILD_ADDRESS = c.CHILD_ADDRESS;

SQL_TEXT                            CHILD_NUMBER BIND_LENGTH_UPG
----------------------------------- ------------ ---------------
SELECT SUM(salary) FROM hr.employee            0 N
s WHERE last_name = :lname
SELECT SUM(salary) FROM hr.employee            1 Y
s WHERE last_name = :lname
```

### 尽量减少对优化器（optimizer）环境的会话级更改

最佳实践是防止应用程序用户在其各自会话中更改优化方法和优化目标。对优化器环境的任何更改都可能导致原本相同的语句无法共享游标。

示例 20-19 环境不匹配

本示例展示了两个文本相同但未共享游标的语句：

```
VARIABLE emp_id NUMBER

EXEC :emp_id := 110;

ALTER SESSION SET OPTIMIZER_MODE = FIRST_ROWS;
SELECT salary FROM hr.employees WHERE employee_id < :emp_id;
ALTER SESSION SET OPTIMIZER_MODE = ALL_ROWS;
SELECT salary FROM hr.employees WHERE employee_id < :emp_id;
```

对 `V$SQL_SHARED_CURSOR` 的查询显示优化器模式不匹配：

```
SELECT S.SQL_TEXT, S.CHILD_NUMBER, s.CHILD_ADDRESS, 
       C.OPTIMIZER_MODE_MISMATCH
FROM   V$SQL S, V$SQL_SHARED_CURSOR C
WHERE  SQL_TEXT LIKE '%employee%'
AND    SQL_TEXT NOT LIKE '%SQL_TEXT%'
AND S.CHILD_ADDRESS = C.CHILD_ADDRESS;

SQL_TEXT                            CHILD_NUMBER CHILD_ADDRESS    O
----------------------------------- ------------ ---------------- -
SELECT salary FROM hr.employees WHE            0 0000000080293040 N
RE employee_id < :emp_id
SELECT salary FROM hr.employees WHE            1 000000008644E888 Y
RE employee_id < :emp_id
```
