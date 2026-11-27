## 数据库何时收集优化器统计信息

数据库会在不同时间、从不同来源收集优化器统计信息。

### 优化器统计信息的来源

优化器使用多个不同的来源获取优化器统计信息。

这些来源如下：

-   `DBMS_STATS` 执行（自动或手动）
    
    该 PL/SQL 包是收集优化器统计信息的主要手段。
    
-   SQL 编译
    
    在 [SQL 编译](glossary.zh.md)期间，数据库可以扩充之前由 `DBMS_STATS` 收集的统计信息。在此阶段，数据库会运行额外的查询，以获取关于表中多少行满足 SQL 语句中 `WHERE` 子句谓词的更准确信息。
    
-   SQL 执行
    
    在执行期间，数据库可以进一步扩充之前收集的统计信息。在此阶段，Oracle Database 会收集 SQL 语句执行过程中每个行源（row source）产生的行数。执行结束时，优化器会判断估计的行数是否不准确到足以在下一次语句执行时触发重新解析（reparse）。如果游标被标记为需要重新解析，则优化器会使用上一次执行的实际行数而不是估计值。
    
-   SQL 配置文件（SQL profile）
    
    SQL 配置文件是查询的一组辅助统计信息集合。配置文件会将这些补充统计信息存储在数据字典中。优化器在优化过程中使用 SQL 配置文件来确定最优计划。
    

数据库将优化器统计信息存储在数据字典中，并根据需要更新或替换它们。您可以在数据字典视图中查询统计信息。

> 另请参阅：
> 
> -   "[数据库何时对数据采样](optimizer-statistics-concepts.zh.md)"
>     
> -   "[关于 SQL 配置文件](managing-sql-profiles.zh.md)"
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-CA6A56B9-0540-45E9-B1D7-D78769B7714C) 以了解 `DBMS_STATS.GATHER_TABLE_STATS` 过程

### SQL 计划指令（SQL plan directives）

**SQL 计划指令**是优化器可以用来生成更优执行计划的附加信息和指令。

该指令是优化器的“自我提示”，表明它正在错误估计（misestimate）某类谓词的基数（cardinality），同时也是对 `DBMS_STATS` 的提醒，要求其收集将来纠正这些错误估计所需的统计信息。例如，当连接两个在其连接列上存在数据偏斜（data skew）的表时，SQL 计划指令可以指示优化器使用动态统计信息（dynamic statistics）以获得更准确的连接基数估计。

#### 数据库何时创建 SQL 计划指令

数据库会根据在自动重新优化（automatic reoptimization）期间学到的信息自动创建 SQL 计划指令。如果在 SQL 执行期间发生基数错误估计，则数据库会创建 SQL 计划指令。

对于每条新指令，`DBA_SQL_PLAN_DIRECTIVES.STATE` 列显示的值均为 `USABLE`。该值表示数据库可以使用该指令来纠正错误估计。

优化器针对查询表达式定义 SQL 计划指令，例如，两个列上的过滤谓词被一起使用的情况。指令不与特定的 SQL 语句或 SQL ID 绑定。因此，优化器可以将指令用于不完全相同的语句。例如，指令可以帮助优化器处理使用类似模式的查询，例如除选择列表项（select list item）之外完全相同的查询。

执行计划的“备注”（Notes）部分会指明一条语句使用了多少条 SQL 计划指令。通过查询 `DBA_SQL_PLAN_DIRECTIVES` 和 `DBA_SQL_PLAN_DIR_OBJECTS` 视图可以获取有关这些指令的更多信息。

> 另请参阅：
> 
> [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-70035A22-E031-4975-A51C-871AE1F2F260) 以了解有关 `DBA_SQL_PLAN_DIRECTIVES` 的更多信息

#### 数据库如何使用 SQL 计划指令

在编译 SQL 语句时，如果优化器看到指令，则它会通过收集附加信息来遵循该指令。

优化器通过以下方式使用指令：

-   动态统计信息
    
    每当优化器没有与指令对应的足够统计信息时，它就会使用动态统计信息。例如，谓词中包含特定列对的查询，其基数估计可能严重错误。SQL 计划指令表明，每当包含这些列的查询被解析时，优化器都需要使用动态采样（dynamic sampling）来避免严重的基数错误估计。
    
    动态统计信息会带来一定的性能开销。每当优化器对适用动态统计信息指令的查询进行硬解析（hard parse）时，数据库都必须执行额外的采样。
    
    从 Oracle Database 12c 第 2 版（12.2）开始，数据库会将[自适应动态采样](glossary.zh.md)产生的统计信息写入 SQL 计划指令存储区，使其可供其他查询使用。
    
-   列组（column group）
    
    优化器会检查与指令对应的查询。如果缺少列组，并且受影响表的 `DBMS_STATS` 首选项 `AUTO_STAT_EXTENSIONS` 设置为 `ON`（默认值为 `OFF`），则优化器会在下次 `DBMS_STATS` 收集该表的统计信息时自动创建此列组。否则，优化器不会自动创建列组。
    
    如果列组已存在，则在下次执行此语句时，优化器会在可能的情况下（相等谓词、`GROUP BY` 等）使用[列组统计信息](glossary.zh.md)来代替 SQL 计划指令。在后续执行中，优化器可能会创建其他 SQL 计划指令来解决计划中的其他问题，例如连接或 `GROUP BY` 基数错误估计。
    
    > 注意：
    > 
    > 目前，优化器仅监视列组。优化器不会在表达式上创建扩展。
    

当引发指令的问题得到解决时（或者因为存在更好的指令，或者因为存在直方图（histogram）或扩展），`DBA_SQL_PLAN_DIRECTIVES.STATE` 值会从 `USABLE` 变为 `SUPERSEDED`。有关指令状态的更多信息显示在 `DBA_SQL_PLAN_DIRECTIVES.NOTES` 列中。

> 另请参阅：
> 
> -   "[管理扩展统计信息](managing-extended-statistics.zh.md)"
>     
> -   "[关于列组统计信息](managing-extended-statistics.zh.md)"
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-F993ADFE-85A9-4939-84D1-CC7A6E5C56D2) 以了解有关 `DBMS_STATS.SET_TABLE_STATS` 的 `AUTO_STAT_EXTENSIONS` 首选项的更多信息

#### SQL 计划指令维护

数据库会自动创建 SQL 计划指令。您无法手动创建它们。

数据库最初在共享池（shared pool）中创建指令。数据库会定期将指令写入 `SYSAUX` 表空间。数据库会自动清除在指定周数（`SPD_RETENTION_WEEKS`）内未被使用的任何 SQL 计划指令，该周数默认为 53。

您可以使用 `DBMS_SPD` 包来管理指令。例如，您可以：

-   启用和禁用 SQL 计划指令（`ALTER_SQL_PLAN_DIRECTIVE`）
    
-   更改 SQL 计划指令的保留期（`SET_PREFS`）
    
-   将指令导出到暂存表（`PACK_STGTAB_DIRECTIVE`）
    
-   删除指令（`DROP_SQL_PLAN_DIRECTIVE`）
    
-   强制数据库将指令写入磁盘（`FLUSH_SQL_PLAN_DIRECTIVE`）
    

> 另请参阅：
> 
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS73856) 以了解 `DBMS_SPD` 包

#### 优化器如何使用 SQL 计划指令：示例

本示例说明数据库如何为 SQL 语句自动创建和使用 SQL 计划指令。

前提条件

您计划对 `sh` 模式运行查询，并且您拥有此模式以及数据字典和 `V$` 视图的相应权限。

要查看数据库如何使用 SQL 计划指令，请执行以下操作：

1.  查询 `sh.customers` 表。
    
    ```
    SELECT /*+gather_plan_statistics*/ * 
    FROM   customers 
    WHERE  cust_state_province='CA' 
    AND    country_id='US';
    ```
    
    `gather_plan_statistics` 提示（hint）会显示计划中每个操作实际返回的行数。因此，您可以将优化器的估计值与实际返回的行数进行比较。
    
2.  查询前述查询的计划。
    
    以下示例显示了执行计划（包含示例输出）：
    
    ```
    SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR(FORMAT=>'ALLSTATS LAST'));
     
    PLAN_TABLE_OUTPUT
    -------------------------------------
    SQL_ID  b74nw722wjvy3, child number 0
    -------------------------------------
    select /*+gather_plan_statistics*/ * from customers where
    CUST_STATE_PROVINCE='CA' and country_id='US'
     
    Plan hash value: 1683234692
    ---------------------------------------------------------------------------------------
    | Id| Operation         | Name     |Starts|E-Rows|A-Rows| Time       | Buffers| Reads |
    ---------------------------------------------------------------------------------------
    | 0 | SELECT STATEMENT  |           |  1 |     |     29 |00:00:00.01 |     17 |    14 |
    |*1 |  TABLE ACCESS FULL| CUSTOMERS |  1 |   8 |     29 |00:00:00.01 |     17 |    14 |
    ---------------------------------------------------------------------------------------
     
    Predicate Information (identified by operation id):
    ---------------------------------------------------
     
       1 - filter(("CUST_STATE_PROVINCE"='CA' AND "COUNTRY_ID"='US'))
    ```
    
    计划中每个操作实际返回的行数（`A-Rows`）与估计值（`E-Rows`）相差很大。此语句是[自动重新优化](glossary.zh.md)的候选对象。
    
3.  检查 `customers` 查询是否可以被重新优化。
    
    以下语句查询 `V$SQL.IS_REOPTIMIZABLE` 值（包含示例输出）：
    
    ```
    SELECT SQL_ID, CHILD_NUMBER, SQL_TEXT, IS_REOPTIMIZABLE
    FROM   V$SQL
    WHERE  SQL_TEXT LIKE 'SELECT /*+gather_plan_statistics*/%';
     
    SQL_ID        CHILD_NUMBER SQL_TEXT    I
    ------------- ------------ ----------- -
    b74nw722wjvy3            0 select /*+g Y
                               ather_plan_
                               statistics*
                               / * from cu
                               stomers whe
                               re CUST_STA
                               TE_PROVINCE
                               ='CA' and c
                               ountry_id='
                               US'
    ```
    
    `IS_REOPTIMIZABLE` 列被标记为 `Y`，因此数据库将在下次执行时对 `customers` 查询执行硬解析。优化器使用此次初始执行的执行统计信息来确定计划。数据库会将从重新优化中学到的信息以 SQL 计划指令的形式持久化。
    
4.  显示 `sh` 模式的指令。
    
    以下示例使用 `DBMS_SPD` 将 SQL 计划指令写入磁盘，然后仅显示 `sh` 模式的指令：
    
    ```
    EXEC DBMS_SPD.FLUSH_SQL_PLAN_DIRECTIVE;
     
    SELECT TO_CHAR(d.DIRECTIVE_ID) dir_id, o.OWNER AS "OWN", o.OBJECT_NAME AS "OBJECT", 
           o.SUBOBJECT_NAME col_name, o.OBJECT_TYPE, d.TYPE, d.STATE, d.REASON
    FROM   DBA_SQL_PLAN_DIRECTIVES d, DBA_SQL_PLAN_DIR_OBJECTS o
    WHERE  d.DIRECTIVE_ID=o.DIRECTIVE_ID
    AND    o.OWNER IN ('SH')
    ORDER BY 1,2,3,4,5;
    
    DIR_ID              OW OBJECT    COL_NAME   OBJECT TYPE          STATE  REASON
    ------------------- -- --------- ---------- ------ ------------- ------ ------------
    1484026771529551585 SH CUSTOMERS COUNTRY_ID COLUMN DYNAMIC_SAMPL USABLE SINGLE TABLE
                                                                            CARDINALITY
                                                                            MISESTIMATE
    1484026771529551585 SH CUSTOMERS CUST_STATE COLUMN DYNAMIC_SAMPL USABLE SINGLE TABLE
                                    _PROVINCE                              CARDINALITY
                                                                            MISESTIMATE       
    1484026771529551585 SH CUSTOMERS            TABLE  DYNAMIC_SAMPL USABLE SINGLE TABLE
                                                                            CARDINALITY
                                                                            MISESTIMATE
    ```
    
    最初，数据库将 SQL 计划指令存储在内存中，然后每 15 分钟将其写入磁盘。因此，前面的示例调用了 `DBMS_SPD.FLUSH_SQL_PLAN_DIRECTIVE` 来强制数据库将指令写入 `SYSAUX` 表空间。
    
    使用视图 `DBA_SQL_PLAN_DIRECTIVES` 和 `DBA_SQL_PLAN_DIR_OBJECTS` 监视指令。视图中会出现三个条目，一个针对 `customers` 表本身，另外两个分别针对两个相关列。由于 `customers` 查询的 `IS_REOPTIMIZABLE` 值为 `Y`，如果您重新执行该语句，则数据库将再次对其进行硬解析，然后根据上一次的执行统计信息生成计划。
    
5.  再次查询 `customers` 表。
    
    例如，输入以下语句：
    
    ```
    SELECT /*+gather_plan_statistics*/ * 
    FROM   customers 
    WHERE  cust_state_province='CA' 
    AND    country_id='US';
    ```
    
6.  查询游标中的计划。
    
    以下示例显示了执行计划（包含示例输出）：
    
    ```
    SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR(FORMAT=>'ALLSTATS LAST'));
    
    PLAN_TABLE_OUTPUT
    -------------------------------------
    SQL_ID  b74nw722wjvy3, child number 1
    -------------------------------------
    select /*+gather_plan_statistics*/ * from customers where
    CUST_STATE_PROVINCE='CA' and country_id='US'
     
    Plan hash value: 1683234692
    ------------------------------------------------------------------------
    |Id| Operation         |Name    |Start|E-Rows|A-Rows|  A-Time  |Buffers|
    ------------------------------------------------------------------------
    | 0| SELECT STATEMENT  |         |  1|      |    29|00:00:00.01|     17|
    |*1|  TABLE ACCESS FULL|CUSTOMERS|  1|    29|    29|00:00:00.01|     17|
    ------------------------------------------------------------------------
    
    Predicate Information (identified by operation id):
    ---------------------------------------------------
     
       1 - filter(("CUST_STATE_PROVINCE"='CA' AND "COUNTRY_ID"='US'))
     
    Note
    -----
       - cardinality feedback used for this statement
    ```
    
    `Note`（备注）部分表明数据库对此语句使用了重新优化。估计行数（`E-Rows`）现在是正确的。SQL 计划指令尚未被使用。
    
7.  查询 `customers` 查询的游标。
    
    例如，运行以下查询（包含示例输出）：
    
    ```
    SELECT SQL_ID, CHILD_NUMBER, SQL_TEXT, IS_REOPTIMIZABLE
    FROM   V$SQL
    WHERE  SQL_TEXT LIKE 'SELECT /*+gather_plan_statistics*/%';
     
    SQL_ID        CHILD_NUMBER SQL_TEXT    I
    ------------- ------------ ----------- -
    b74nw722wjvy3            0 select /*+g Y
                               ather_plan_
                               statistics*
                               / * from cu
                               stomers whe
                               re CUST_STA
                               TE_PROVINCE
                               ='CA' and c
                               ountry_id='
                               US'
     
    b74nw722wjvy3            1 select /*+g N
                               ather_plan_
                               statistics*
                               / * from cu
                               stomers whe
                               re CUST_STA
                               TE_PROVINCE
                               ='CA' and c
                               ountry_id='
                               US'
    ```
    
    `customers` 查询现在有了新的计划，也有了新的子游标（child cursor）。
    
8.  确认 SQL 计划指令存在且可用于其他语句。
    
    例如，运行以下查询，该查询与原始 `customers` 查询类似但不完全相同（州为 `MA` 而不是 `CA`）：
    
    ```
    SELECT /*+gather_plan_statistics*/ CUST_EMAIL
    FROM   CUSTOMERS
    WHERE  CUST_STATE_PROVINCE='MA'
    AND    COUNTRY_ID='US';
    ```
    
9.  查询游标中的计划。
    
    以下语句查询游标（包含示例输出）：
    
    ```
    SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR(FORMAT=>'ALLSTATS LAST'));
    
    PLAN_TABLE_OUTPUT
    -------------------------------------
    SQL_ID  3tk6hj3nkcs2u, child number 0
    -------------------------------------
    Select /*+gather_plan_statistics*/ cust_email From   customers Where
    cust_state_province='MA' And    country_id='US'
     
    Plan hash value: 1683234692
    
    ----------------------------------------------------------------------
    |Id | Operation         | Name   |Starts|E-Rows|A-Rows|A-Time|Buffers|
    ----------------------------------------------------------------------
    | 0 | SELECT STATEMENT  |           |  1 |   |  2 |00:00:00.01|   16 |
    |*1 |  TABLE ACCESS FULL| CUSTOMERS |  1 | 2 |  2 |00:00:00.01|   16 |
    ----------------------------------------------------------------------
     
    Predicate Information (identified by operation id):
    ---------------------------------------------------
     
       1 - filter(("CUST_STATE_PROVINCE"='MA' AND "COUNTRY_ID"='US'))
     
    Note
    -----
       - dynamic sampling used for this statement (level=2)
       - 1 Sql Plan Directive used for this statement
    ```
    
    计划的 `Note` 部分显示，优化器对此语句使用了 SQL 指令，并且还使用了动态统计信息。
    

> 另请参阅：
> 
> -   "[自动重新优化](query-optimizer-concepts.zh.md)"
>     
> -   "[管理 SQL 计划指令](options-for-optimizer-statistics-gathering.zh.md)"
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23823) 以了解 `DBA_SQL_PLAN_DIRECTIVES`、`V$SQL` 和其他数据库视图
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS73856) 以了解 `DBMS_SPD`

#### 优化器如何使用扩展和 SQL 计划指令：示例

本示例说明数据库如何使用 SQL 计划指令，直到优化器确认扩展存在且统计信息适用为止。

此时，指令的状态将变为 `SUPERSEDED`。后续编译将使用统计信息而不是指令。

前提条件

本示例假定您已经按照“[优化器如何使用 SQL 计划指令：示例](optimizer-statistics-concepts.zh.md)”中的步骤进行了操作。

要查看优化器如何使用扩展和 SQL 计划指令，请执行以下操作：

1.  收集 `sh.customers` 表的统计信息。
    
    例如，执行以下 PL/SQL 程序：
    
    ```
    BEGIN
      DBMS_STATS.GATHER_TABLE_STATS('SH','CUSTOMERS');
    END;
    /
    ```
    
2.  检查 `customers` 表上是否存在扩展。
    
    例如，执行以下查询（包含示例输出）：
    
    ```
    SELECT TABLE_NAME, EXTENSION_NAME, EXTENSION 
    FROM   DBA_STAT_EXTENSIONS
    WHERE  OWNER='SH' 
    AND    TABLE_NAME='CUSTOMERS';
     
    TABLE_NAM EXTENSION_NAME                 EXTENSION
    --------- ------------------------------ -----------------------
    CUSTOMERS SYS_STU#S#WF25Z#QAHIHE#MOFFMM_ ("CUST_STATE_PROVINCE",
                                             "COUNTRY_ID")
    ```
    
    上述输出表明，`cust_state_province` 和 `country_id` 列上存在列组扩展。
    
3.  查询 SQL 计划指令的状态。
    
    [示例 10-6](optimizer-statistics-concepts.zh.md) 查询数据字典以获取有关指令的信息。
    
    尽管列组统计信息已经存在，但由于数据库尚未重新编译该语句，指令的状态仍为 `USABLE`。在下一次编译期间，优化器会验证统计信息是否适用。如果适用，则指令的状态将变为 `SUPERSEDED`。后续编译将使用统计信息而不是指令。
    
4.  查询 `sh.customers` 表。
    
    ```
    SELECT /*+gather_plan_statistics*/ * 
    FROM   customers 
    WHERE  cust_state_province='CA' 
    AND    country_id='US';
    ```
    
5.  查询游标中的计划。
    
    [示例 10-7](optimizer-statistics-concepts.zh.md) 显示了执行计划（包含示例输出）。
    
    `Note` 部分显示，优化器使用了指令而不是扩展统计信息。在编译期间，数据库验证了扩展统计信息。
    
6.  查询 SQL 计划指令的状态。
    
    [示例 10-8](optimizer-statistics-concepts.zh.md) 查询数据字典以获取有关指令的信息。
    
    指令的状态已变为 `SUPERSEDED`，这表明相应的列或组已具有扩展或直方图，或者存在可用于该指令的其他 SQL 计划指令。
    
7.  使用略微不同的语句形式再次查询 `sh.customers` 表。
    
    例如，运行以下查询：
    
    ```
    SELECT /*+gather_plan_statistics*/ /* force reparse */ * 
    FROM   customers 
    WHERE  cust_state_province='CA' 
    AND    country_id='US';
    ```
    
    如果游标位于共享 SQL 区域（shared SQL area）中，则数据库通常会共享该游标。为了强制重新解析，此步骤通过添加注释来略微更改 SQL 文本。
    
8.  查询游标中的计划。
    
    [示例 10-9](optimizer-statistics-concepts.zh.md) 显示了执行计划（包含示例输出）。
    
    没有 `Note` 部分表明优化器使用了扩展统计信息而不是 SQL 计划指令。如果该指令在 53 周内未被使用，则数据库会自动清除它。
    

> 另请参阅：
> 
> -   "[管理 SQL 计划指令](options-for-optimizer-statistics-gathering.zh.md)"
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23823) 以了解 `DBA_SQL_PLAN_DIRECTIVES`、`V$SQL` 和其他数据库视图
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS73856) 以了解 `DBMS_SPD`

示例 10-6 显示 sh 模式的指令

```
EXEC DBMS_SPD.FLUSH_SQL_PLAN_DIRECTIVE;
 
SELECT TO_CHAR(d.DIRECTIVE_ID) dir_id, o.OWNER, o.OBJECT_NAME, 
       o.SUBOBJECT_NAME col_name, o.OBJECT_TYPE, d.TYPE, d.STATE, d.REASON
FROM   DBA_SQL_PLAN_DIRECTIVES d, DBA_SQL_PLAN_DIR_OBJECTS o
WHERE  d.DIRECTIVE_ID=o.DIRECTIVE_ID
AND    o.OWNER IN ('SH')
ORDER BY 1,2,3,4,5;
 
DIR_ID              OWN OBJECT_NA COL_NAME   OBJECT  TYPE             STATE  REASON
------------------- --- --------- ---------- ------- ---------------- ------ ------------
1484026771529551585  SH CUSTOMERS COUNTRY_ID  COLUMN DYNAMIC_SAMPLING USABLE SINGLE TABLE 
                                                                             CARDINALITY 
                                                                             MISESTIMATE
1484026771529551585  SH CUSTOMERS CUST_STATE_ COLUMN DYNAMIC_SAMPLING USABLE SINGLE TABLE 
                                  PROVINCE                                   CARDINALITY
                                                                             MISESTIMATE
1484026771529551585  SH CUSTOMERS              TABLE DYNAMIC_SAMPLING USABLE SINGLE TABLE 
                                                                             CARDINALITY
                                                                             MISESTIMATE
```

示例 10-7 执行计划

```
SQL> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR(FORMAT=>'ALLSTATS LAST'));
 
PLAN_TABLE_OUTPUT
-------------------------------------
SQL_ID  b74nw722wjvy3, child number 0
-------------------------------------
select /*+gather_plan_statistics*/ * from customers where
CUST_STATE_PROVINCE='CA' and country_id='US'
 
Plan hash value: 1683234692
 
-----------------------------------------------------------------------------------------
| Id  | Operation         | Name      | Starts | E-Rows | A-Rows |   A-Time   | Buffers |
-----------------------------------------------------------------------------------------
|   0 | SELECT STATEMENT  |           |      1 |        |     29 |00:00:00.01 |      16 |
|*  1 |  TABLE ACCESS FULL| CUSTOMERS |      1 |     29 |     29 |00:00:00.01 |      16 |
-----------------------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
 
   1 - filter(("CUST_STATE_PROVINCE"='CA' AND "COUNTRY_ID"='US'))
 
Note
-----
   - dynamic sampling used for this statement (level=2)
   - 1 Sql Plan Directive used for this statement
```

示例 10-8 显示 sh 模式的指令

```
EXEC DBMS_SPD.FLUSH_SQL_PLAN_DIRECTIVE;
 
SELECT TO_CHAR(d.DIRECTIVE_ID) dir_id, o.OWNER, o.OBJECT_NAME, 
       o.SUBOBJECT_NAME col_name, o.OBJECT_TYPE, d.TYPE, d.STATE, d.REASON
FROM   DBA_SQL_PLAN_DIRECTIVES d, DBA_SQL_PLAN_DIR_OBJECTS o
WHERE  d.DIRECTIVE_ID=o.DIRECTIVE_ID
AND    o.OWNER IN ('SH')
ORDER BY 1,2,3,4,5;
 
DIR_ID              OWN OBJECT_NA  COL_NAME    OBJECT TYPE     STATE      REASON
------------------- --- ---------  ----------  ------ -------- ---------  ------------
1484026771529551585  SH CUSTOMERS  COUNTRY_ID  COLUMN DYNAMIC_ SUPERSEDED SINGLE TABLE  
                                                      SAMPLING            CARDINALITY 
                                                                          MISESTIMATE
1484026771529551585  SH CUSTOMERS  CUST_STATE_ COLUMN DYNAMIC_ SUPERSEDED SINGLE TABLE 
                                   PROVINCE           SAMPLING            CARDINALITY 
                                                                          MISESTIMATE
1484026771529551585  SH CUSTOMERS               TABLE DYNAMIC_ SUPERSEDED SINGLE TABLE
                                                      SAMPLING            CARDINALITY
                                                                          MISESTIMATE
```

示例 10-9 执行计划

```
SQL> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR(FORMAT=>'ALLSTATS LAST'));
 
PLAN_TABLE_OUTPUT
-------------------------------------
SQL_ID  b74nw722wjvy3, child number 0
-------------------------------------
select /*+gather_plan_statistics*/ * from customers where
CUST_STATE_PROVINCE='CA' and country_id='US'
 
Plan hash value: 1683234692
 
-----------------------------------------------------------------------------------------
| Id  | Operation         | Name      | Starts | E-Rows | A-Rows |   A-Time   | Buffers |
-----------------------------------------------------------------------------------------
|   0 | SELECT STATEMENT  |           |      1 |        |     29 |00:00:00.01 |      17 |
|*  1 |  TABLE ACCESS FULL| CUSTOMERS |      1 |     29 |     29 |00:00:00.01 |      17 |
-----------------------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
 
   1 - filter(("CUST_STATE_PROVINCE"='CA' AND "COUNTRY_ID"='US'))
 
19 rows selected.
```
