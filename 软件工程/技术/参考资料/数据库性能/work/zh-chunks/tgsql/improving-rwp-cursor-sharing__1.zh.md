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

