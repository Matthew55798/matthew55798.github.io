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
