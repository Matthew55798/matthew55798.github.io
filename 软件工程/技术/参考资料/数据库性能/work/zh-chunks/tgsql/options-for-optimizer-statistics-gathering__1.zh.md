### 关于动态统计信息级别

**动态统计信息级别（dynamic statistics level）** 既控制数据库收集动态统计信息的时机，也控制优化器用于收集统计信息所用的样本大小。

可以使用 `OPTIMIZER_DYNAMIC_SAMPLING` 初始化参数或语句提示（hint）来设置动态统计信息级别。

> 说明：
> 
> 在早于 Oracle Database 12c 第 1 版（12.1）的版本中，动态统计信息被称为动态采样（dynamic sampling）。

下表说明了动态统计信息的各种级别。请注意以下事项：

-   如果启用了动态统计信息，则当 SQL 语句使用并行执行时，数据库可能会选择使用动态统计信息。
    
-   如果 `OPTIMIZER_ADAPTIVE_STATISTICS` 为 `TRUE`，则当存在相关的 SQL 计划指令（SQL plan directive）时，优化器会使用动态统计信息。数据库会将由此产生的统计信息保存在 SQL 计划指令存储区中，使其可供其他查询使用。
    

表 12-5 动态统计信息级别

| 级别 | 优化器使用动态统计信息的时机                                                                                                                                                                                                                                                                                                                                                                                                 | 样本大小（块） |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| 0     | 不使用动态统计信息。                                                                                                                                                                                                                                                                                                                                                                                                 | n/a                      |
| 1     | 对所有没有统计信息的表使用动态统计信息，但仅当满足以下条件时：-   查询中至少有一个非分区表没有统计信息。-   该表没有索引。-   该表的块数多于用于收集该表动态统计信息所使用的块数。                                                                                                                                                                                                              | 32                       |
| 2     | 如果语句中至少有一个表没有统计信息，则使用动态统计信息。这是默认值。                                                                                                                                                                                                                                                                                                                                          | 64                       |
| 3     | 如果满足以下任一条件，则使用动态统计信息：-   语句中至少有一个表没有统计信息。-   语句在 `WHERE` 子句谓词中使用了一个或多个表达式，例如 `WHERE SUBSTR(CUSTLASTNAME,1,3)`。                                                                                                                                                                                                                     | 64                       |
| 4     | 如果满足以下任一条件，则使用动态统计信息：-   语句中至少有一个表没有统计信息。-   语句在 `WHERE` 子句谓词中使用了一个或多个表达式，例如 `WHERE SUBSTR(CUSTLASTNAME,1,3)`。-   语句使用了复杂谓词（同一张表上的多个谓词之间使用了 `OR` 或 `AND` 运算符）。                                                                                                                            | 64                       |
| 5     | 条件与级别 4 相同，但数据库使用不同的样本大小。                                                                                                                                                                                                                                                                                                                                                                 | 128                      |
| 6     | 条件与级别 4 相同，但数据库使用不同的样本大小。                                                                                                                                                                                                                                                                                                                                                                 | 256                      |
| 7     | 条件与级别 4 相同，但数据库使用不同的样本大小。                                                                                                                                                                                                                                                                                                                                                                 | 512                      |
| 8     | 条件与级别 4 相同，但数据库使用不同的样本大小。                                                                                                                                                                                                                                                                                                                                                                 | 1024                     |
| 9     | 条件与级别 4 相同，但数据库使用不同的样本大小。                                                                                                                                                                                                                                                                                                                                                                 | 4086                     |
| 10    | 条件与级别 4 相同，但数据库使用不同的样本大小。                                                                                                                                                                                                                                                                                                                                                                 | 所有块               |
| 11    | 当优化器认为有必要时，数据库会自动使用自适应动态采样（adaptive dynamic sampling）。                                                                                                                                                                                                                                                                                                                                                             | 自动确定 |

> 另请参阅：
> 
> -   "[数据库何时对数据进行采样](optimizer-statistics-concepts.zh.md)"
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10140) 了解 `OPTIMIZER_DYNAMIC_SAMPLING` 初始化参数的相关信息

### 手动设置动态统计信息级别

要确定一个对所有 SQL 语句都有利的数据库级设置可能很困难。

在设置动态统计信息级别时，Oracle 建议在会话级别设置 `OPTIMIZER_DYNAMIC_SAMPLING` 初始化参数。

假设条件

本教程假设以下条件成立：

-   您希望以下查询获得正确的选择率（selectivity）估计，该查询在两个相关联的列上有 `WHERE` 子句谓词：
    
    ```
    SELECT *
      FROM   sh.customers
      WHERE  cust_city='Los Angeles'
      AND    cust_state_province='CA';
    ```
    
-   上述查询使用串行处理。
    
-   `sh.customers` 表包含 932 行满足查询条件的行。
    
-   您已经收集了 `sh.customers` 表的统计信息。
    
-   您已经在 `cust_city` 和 `cust_state_province` 列上创建了索引。
    
-   `OPTIMIZER_DYNAMIC_SAMPLING` 初始化参数设置为默认级别 `2`。
    

要手动设置动态统计信息级别：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  按如下方式解释执行计划（execution plan）：
    
    ```
    EXPLAIN PLAN FOR
      SELECT *
      FROM   sh.customers
      WHERE  cust_city='Los Angeles'
      AND    cust_state_province='CA';
    ```
    
3.  按如下方式查询计划：
    
    ```
    SET LINESIZE 130
    SET PAGESIZE 0
    SELECT * 
    FROM   TABLE(DBMS_XPLAN.DISPLAY);
    ```
    
    输出如下所示（示例已重新格式化以适合页面显示）：
    
    ```
    -------------------------------------------------------------------------------
    |Id| Operation                   | Name             |Rows|Bytes|Cost | Time   |
    -------------------------------------------------------------------------------
    | 0| SELECT STATEMENT            |                   | 53| 9593|53(0)|00:00:01|
    | 1|  TABLE ACCESS BY INDEX ROWID|CUSTOMERS          | 53| 9593|53(0)|00:00:01|
    |*2|   INDEX RANGE SCAN          |CUST_CITY_STATE_IND| 53| 9593| 3(0)|00:00:01|
    -------------------------------------------------------------------------------
     
    Predicate Information (identified by operation id):
    ---------------------------------------------------
     
       2 - access("CUST_CITY"='Los Angeles' AND "CUST_STATE_PROVINCE"='CA')
    ```
    
    `WHERE` 子句中的列存在现实世界中的相关性，但优化器并不知道洛杉矶（Los Angeles）位于加利福尼亚州（California），它假设两个谓词都会减少返回的行数。因此，该表包含 932 行满足条件的行，但优化器估计为 53，如粗体所示。
    
    如果数据库曾为此计划使用动态统计信息，则计划输出中的 `Note` 部分会指出这一事实。优化器没有使用动态统计信息，原因是该语句是串行执行的、存在标准统计信息，并且 `OPTIMIZER_DYNAMIC_SAMPLING` 参数设置为默认值 `2`。
    
4.  使用以下语句在会话中将动态统计信息级别设置为 `4`：
    
    ```
    ALTER SESSION SET OPTIMIZER_DYNAMIC_SAMPLING=4;
    ```
    
5.  再次解释计划：
    
    ```
    EXPLAIN PLAN FOR
      SELECT *
      FROM   sh.customers
      WHERE  cust_city='Los Angeles'
      AND    cust_state_province='CA';
    ```
    
    新计划显示了对行数更准确的估计，如粗体所示的值 932：
    
    ```
    PLAN_TABLE_OUTPUT
    ------------------------------------------------------------------------
    Plan hash value: 2008213504
     
    ------------------------------------------------------------------------
    | Id  | Operation         | Name      |Rows |Bytes |Cost (%CPU)|Time   |
    ------------------------------------------------------------------------
    |   0 | SELECT STATEMENT  |           | 932 | 271K|  406 (1)| 00:00:05 |
    |*  1 |  TABLE ACCESS FULL| CUSTOMERS | 932 | 271K|  406 (1)| 00:00:05 |
    ------------------------------------------------------------------------
     
    Predicate Information (identified by operation id):
    ---------------------------------------------------
     
       1 - filter("CUST_CITY"='Los Angeles' AND "CUST_STATE_PROVINCE"='CA')
     
    Note
    -----
       - dynamic statistics used for this statement (level=4)
    ```
    
    计划底部的注释表明采样级别为 `4`。额外的动态统计信息使优化器了解到 `cust_city` 和 `cust_state_province` 列之间的现实关系，从而使其能够对行数做出更准确的估计：932 而非 53。
    

> 另请参阅：
> 
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF50913) 了解如何使用 `DYNAMIC_SAMPLING` 提示设置采样级别
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10140) 了解 `OPTIMIZER_DYNAMIC_SAMPLING` 初始化参数的相关信息

### 禁用动态统计信息

通常，最佳实践是不为编译时间必须尽可能短的查询（例如不重复执行的 OLTP（联机事务处理）查询）承担动态统计信息的开销。

要在会话级别禁用动态统计信息：

1.  使用相应的权限将 SQL\*Plus 连接到数据库。
    
2.  将动态统计信息级别设置为 `0`。
    
    例如，运行以下语句：
    
    ```
    ALTER SESSION SET OPTIMIZER_DYNAMIC_SAMPLING=0;
    ```
    

> 另请参阅：
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10140) 了解 `OPTIMIZER_DYNAMIC_SAMPLING` 初始化参数的相关信息

## 管理 SQL 计划指令

SQL 计划指令（SQL plan directive）是优化器可以用来生成更优化的计划（plan）的补充信息和指令。

指令告知数据库：优化器正在错误估计（misestimate）某些类型谓词的基数（cardinality），并提醒 `DBMS_STATS` 将来收集额外的统计信息。因此，指令对统计信息收集有影响。

数据库会在系统全局区（SGA）中自动创建和管理 SQL 计划指令，然后定期将其写入数据字典。如果指令在 53 周内未被使用，数据库会自动清除它们。

您可以使用 `DBMS_SPD` 的过程和函数手动更改、保存、删除和传输指令。下表列出了一些较常用的过程和函数。

表 12-6 DBMS\_SPD 过程

| 过程                  | 说明                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `FLUSH_SQL_PLAN_DIRECTIVE` | 强制数据库将指令从内存写入 `SYSAUX` 表空间中的持久存储。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `DROP_SQL_PLAN_DIRECTIVE`  | 删除 SQL 计划指令。如果触发动态采样的指令造成了无法接受的性能开销，您可能希望手动将其删除。无论 SQL 计划指令是被手动删除还是被自动删除，数据库都可以重新创建它。为防止其被重新创建，您可以使用 `DBMS_SPM.ALTER_SQL_PLAN_DIRECTIVE` 执行以下操作：-   通过将 `ENABLED` 设置为 `NO` 来禁用该指令 -   通过将 `AUTO_DROP` 设置为 `NO` 来防止该指令被删除 要禁用 SQL 计划指令，请将 `OPTIMIZER_ADAPTIVE_STATISTICS` 设置为 `FALSE`。 |

前提条件

要执行 `DBMS_SPD` API，您必须具有 Administer SQL Management Object 权限。

假设条件

本教程假设您想要执行以下操作：

-   将 `sh` 模式的所有指令写入持久存储。
    
-   删除 `sh` 模式的所有指令。
    

要写入然后删除所有 sh 模式的计划指令：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  强制数据库将 SQL 计划指令写入磁盘。
    
    例如，执行以下 `DBMS_SPD` 程序：
    
    ```
    BEGIN 
      DBMS_SPD.FLUSH_SQL_PLAN_DIRECTIVE;
    END;
    /
    ```
    
3.  查询数据字典，以获取 `sh` 模式中现有指令的相关信息。
    
    [示例 12-3](options-for-optimizer-statistics-gathering.zh.md) 查询数据字典以获取有关该指令的信息。
    
4.  删除 `sh` 模式的现有 SQL 计划指令。
    
    以下 PL/SQL 程序单元删除 ID 为 `1484026771529551585` 的 SQL 计划指令：
    
    ```
    BEGIN
      DBMS_SPD.DROP_SQL_PLAN_DIRECTIVE ( directive_id => 1484026771529551585 );
    END;
    /
    ```
    

示例 12-3 显示 sh 模式的指令

此示例显示了 SQL 计划指令，以及 SQL 计划指令动态采样查询的结果。

```
SELECT TO_CHAR(d.DIRECTIVE_ID) dir_id, o.OWNER, o.OBJECT_NAME, 
       o.SUBOBJECT_NAME col_name, o.OBJECT_TYPE object, d.TYPE, 
       d.STATE, d.REASON
FROM   DBA_SQL_PLAN_DIRECTIVES d, DBA_SQL_PLAN_DIR_OBJECTS o
WHERE  d.DIRECTIVE_ID=o.DIRECTIVE_ID
AND    o.OWNER IN ('SH')
ORDER BY 1,2,3,4,5;
 
DIR_ID              OWN OBJECT_NA COL_NAME   OBJECT  TYPE     STATE      REASON
------------------- --- --------- ---------- ------- -------- ---------- ------------
1484026771529551585  SH CUSTOMERS COUNTRY_ID  COLUMN DYNAMIC_ SUPERSEDED SINGLE TABLE  
                                                     SAMPLING            CARDINALITY 
                                                                         MISESTIMATE
1484026771529551585  SH CUSTOMERS CUST_STATE_ COLUMN DYNAMIC_ SUPERSEDED SINGLE TABLE
                                  PROVINCE           SAMPLING            CARDINALITY 
                                                                         MISESTIMATE
1484026771529551585  SH CUSTOMERS              TABLE DYNAMIC_ SUPERSEDED SINGLE TABLE 
                                                     SAMPLING            CARDINALITY 
                                                                         MISESTIMATE
9781501826140511330  SH dyg4msnst5           SQL STA DYNAMIC_     USABLE VERIFY
                                             TEMENT  SAMPLING            CARDINALITY 
                                                     _RESULT             ESTIMATE
9872337207064898539  SH TIMES                  TABLE DYNAMIC_     USABLE VERIFY
                                                     SAMPLING            CARDINALITY 
                                                     _RESULT             ESTIMATE
9781501826140511330  SH 2nk1v0fdx0           SQL STA DYNAMIC_     USABLE VERIFY
                                             TEMENT  SAMPLING            CARDINALITY 
                                                     _RESULT             ESTIMATE
```

> 另请参阅：
> 
> -   "[SQL 计划指令](optimizer-statistics-concepts.zh.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS73856) 了解 `DBMS_SPD` 包的完整语法和语义。
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23823) 了解 `DBA_SQL_PLAN_DIRECTIVES` 的相关信息
