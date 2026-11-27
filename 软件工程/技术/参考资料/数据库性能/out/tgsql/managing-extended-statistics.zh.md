# 14 管理扩展统计信息

`DBMS_STATS` 使您能够收集**扩展统计信息（extended statistics）**，当同一表的不同列上存在多个谓词，或谓词使用表达式时，此类统计信息可以改进基数估计（cardinality estimate）。

**扩展（extension）**要么是列组（column group），要么是表达式（expression）。当同一表中的多个列同时出现在一条 SQL 语句中时，列组统计信息可以改进基数估计。当谓词使用表达式（例如内置函数或用户自定义函数）时，表达式统计信息可以改进优化器（optimizer）的估计。

> 注意：
>
> 您无法在虚拟列（virtual column）上创建扩展统计信息。

> 另请参阅：
>
> [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF54467)，了解虚拟列上的限制列表

## 管理列组统计信息

**列组（column group）**是被视为一个单元的一组列。

本质上，列组是一个虚拟列。通过收集列组上的统计信息，当查询将这些列组合在一起时，优化器可以更准确地确定基数估计。

以下各节概述了[列组统计信息](glossary.zh.md)，并说明如何手动管理它们。

> 另请参阅：
>
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS059)，了解 `DBMS_STATS` 包

### 关于列组统计信息

单个列的统计信息对于确定 `WHERE` 子句中单个谓词的选择率（selectivity）非常有用。

当 `WHERE` 子句包含针对同一表不同列的多个谓词时，单个列的统计信息无法显示这些列之间的关系。这正是列组要解决的问题。

优化器分别计算各谓词的选择率，然后再将它们组合。但是，如果各列之间存在相关性，那么优化器在确定基数估计时无法将其考虑在内——它通过将每个表谓词的选择率乘以行数来得出基数估计。

下图对比了在 `sh.customers` 表的 `cust_state_province` 和 `country_id` 列上收集统计信息的两种方式。该图展示了 `DBMS_STATS` 分别在各列上以及在列组上收集统计信息。该列组具有系统生成的名称。

图 14-1 列组统计信息

![alt=图 14-1 的说明如下](../.img/tgsql_tgsql_vm_016.png)  
[“图 14-1 列组统计信息”的说明](img_text/tgsql_vm_016.zh.md)

> 注意：
>
> 优化器将列组统计信息用于等值谓词（equality predicate）、IN 列表谓词（inlist predicate），以及估计 `GROUP BY` 基数。

#### 为何需要列组统计信息：示例

本示例演示列组统计信息如何使优化器给出更准确的基数估计。

以下对 `DBA_TAB_COL_STATISTICS` 表的查询显示了在 `sh.customers` 表的 `cust_state_province` 和 `country_id` 列上收集到的统计信息：

```
COL COLUMN_NAME FORMAT a20
COL NDV FORMAT 999

SELECT COLUMN_NAME, NUM_DISTINCT AS "NDV", HISTOGRAM
FROM   DBA_TAB_COL_STATISTICS
WHERE  OWNER = 'SH'
AND    TABLE_NAME = 'CUSTOMERS'
AND    COLUMN_NAME IN ('CUST_STATE_PROVINCE', 'COUNTRY_ID');
```

示例输出如下：

```
COLUMN_NAME                 NDV HISTOGRAM
-------------------- ---------- ---------------
CUST_STATE_PROVINCE         145 FREQUENCY
COUNTRY_ID                   19 FREQUENCY
```

如下面的查询所示，有 3341 位客户居住在加利福尼亚州：

```
SELECT COUNT(*)
FROM   sh.customers 
WHERE  cust_state_province = 'CA';

 COUNT(*)
----------
    3341
```

考虑对位于 `CA` 州且国家/地区 ID 为 `52790`（美国）的客户执行查询的解释计划（explain plan）：

```
EXPLAIN PLAN FOR
  SELECT *
  FROM   sh.customers
  WHERE  cust_state_province = 'CA'
  AND    country_id=52790;
 
Explained.
 
sys@PROD> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY);
 
PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------
Plan hash value: 1683234692
 
--------------------------------------------------------------------------
| Id  | Operation         | Name      | Rows | Bytes |Cost (%CPU)| Time  |
--------------------------------------------------------------------------
|   0 | SELECT STATEMENT  |           |  128 | 24192 | 442 (7)| 00:00:06 |
|*  1 |  TABLE ACCESS FULL| CUSTOMERS |  128 | 24192 | 442 (7)| 00:00:06 |
--------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
 
PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------
 
   1 - filter("CUST_STATE_PROVINCE"='CA' AND "COUNTRY_ID"=52790)
 
13 rows selected.
```

基于 `country_id` 和 `cust_state_province` 列的单列统计信息，优化器估计对美国加利福尼亚州客户的查询将返回 128 行。实际上有 3341 位客户居住在加利福尼亚州，但优化器并不知道加利福尼亚州位于美国境内，因此它假定两个谓词都会减少返回的行数，从而严重低估了基数。

您可以通过收集列组统计信息，使优化器了解 `country_id` 与 `cust_state_province` 中值之间的真实世界关系。这些统计信息使优化器能够给出更准确的基数估计。

> 另请参阅：
>
> -   “[为特定工作负载检测有用的列组](managing-extended-statistics.zh.md)”
>     
> -   “[创建工作负载监控期间检测到的列组](managing-extended-statistics.zh.md)”
>     
> -   “[手动创建列组并收集列组统计信息](managing-extended-statistics.zh.md)”

#### 自动和手动列组统计信息

Oracle Database 可以自动或手动创建列组统计信息。

优化器可以使用 SQL 计划指令（SQL plan directive）生成更优的计划。如果 `DBMS_STATS` 首选项 `AUTO_STAT_EXTENSIONS` 设置为 `ON`（默认值为 `OFF`），则[SQL 计划指令](glossary.zh.md)可以根据工作负载中谓词的使用情况自动触发列组统计信息的创建。您可以使用 `SET_TABLE_PREFS`、`SET_GLOBAL_PREFS` 或 `SET_SCHEMA_PREFS` 过程设置 `AUTO_STAT_EXTENSIONS`。

当您希望手动管理列组统计信息时，请按如下方式使用 `DBMS_STATS`：

-   检测列组
-   创建之前检测到的列组
-   手动创建列组并收集列组统计信息

> 另请参阅：
>
> -   “[为特定工作负载检测有用的列组](managing-extended-statistics.zh.md)”
>     
> -   “[创建工作负载监控期间检测到的列组](managing-extended-statistics.zh.md)”
>     
> -   “[手动创建列组并收集列组统计信息](managing-extended-statistics.zh.md)”
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68491)，了解用于设置优化器统计信息的 `DBMS_STATS` 过程

#### 列组统计信息的用户界面

多个 `DBMS_STATS` 程序单元具有与列组相关的首选项。

表 14-1 与列组相关的 DBMS\_STATS API

| 程序单元或首选项        | 说明                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SEED_COL_USAGE` 过程        | 遍历指定工作负载中的 SQL 语句，编译这些语句，然后为这些语句中出现的列填充列使用情况信息。要确定适当的列组，数据库必须观察具有代表性的工作负载。您在监控期间无需亲自运行这些查询。相反，您可以对工作负载中一些耗时较长的查询执行 `EXPLAIN PLAN`，以确保数据库正在为这些查询记录列组信息。                                                                                                                                                            |
| `REPORT_COL_USAGE` 函数       | 生成一份报告，列出工作负载中过滤谓词（filter predicate）、连接谓词（join predicate）和 `GROUP BY` 子句中出现的列。您可以使用此函数查看为特定表记录的列使用情况信息。                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `CREATE_EXTENDED_STATS` 函数  | 创建扩展，即列组或表达式。当用户生成的或自动的统计信息收集作业为该表收集统计信息时，数据库会为扩展收集统计信息。                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `AUTO_STAT_EXTENSIONS` 首选项 | 控制收集优化器统计信息时扩展（包括列组）的自动创建。使用 `SET_TABLE_PREFS`、`SET_SCHEMA_PREFS` 或 `SET_GLOBAL_PREFS` 设置此首选项。当 `AUTO_STAT_EXTENSIONS` 设置为 `OFF`（默认值）时，数据库不会自动创建列组统计信息。要创建扩展，您必须执行 `CREATE_EXTENDED_STATS` 函数，或在 `DBMS_STATS` API 的 `METHOD_OPT` 参数中显式指定扩展统计信息。当设置为 `ON` 时，SQL 计划指令可以根据工作负载中谓词对列的使用情况自动触发列组统计信息的创建。 |

> 另请参阅：
>
> -   “[为表设置人工优化器统计信息](controlling-the-use-of-optimizer-statistics.zh.md)”
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS059)，了解 `DBMS_STATS` 包

### 为特定工作负载检测有用的列组

您可以使用 `DBMS_STATS.SEED_COL_USAGE` 和 `REPORT_COL_USAGE`，根据指定的工作负载确定某个表需要哪些列组。

当您不知道要创建哪些扩展统计信息时，此方法非常有用。此方法不适用于表达式统计信息。

假设

本教程假设以下条件：

-   对 `sh.customers_test` 表（由 `customers` 表创建而来）的查询（使用引用 `country_id` 和 `cust_state_province` 列的谓词）的基数估计一直不正确。
-   您希望数据库监控您的工作负载 5 分钟（300 秒）。
-   您希望数据库自动确定需要哪些列组。

检测列组的步骤：

1.  启动 SQL\*Plus 或 SQL Developer，并以用户 `sh` 身份登录数据库。
2.  创建 `customers_test` 表并为其收集统计信息：
    
    ```
    DROP TABLE customers_test;
    CREATE TABLE customers_test AS SELECT * FROM customer;
    EXEC DBMS_STATS.GATHER_TABLE_STATS(user, 'customers_test');
    ```
    
3.  启用工作负载监控。
    
    在另一个 SQL\*Plus 会话中，以 `SYS` 身份连接，并运行以下 PL/SQL 程序以启用 300 秒的监控：
    
    ```
    BEGIN
      DBMS_STATS.SEED_COL_USAGE(null,null,300);
    END;
    /
    ```
    
4.  以用户 `sh` 身份，对工作负载中的两个查询运行解释计划。
    
    以下示例展示了针对 `customers_test` 表的两个查询的解释计划：
    
    ```
    EXPLAIN PLAN FOR
      SELECT *
      FROM   customers_test
      WHERE  cust_city = 'Los Angeles'
      AND    cust_state_province = 'CA'
      AND    country_id = 52790;
     
    SELECT PLAN_TABLE_OUTPUT 
    FROM   TABLE(DBMS_XPLAN.DISPLAY('plan_table', null,'basic rows'));
     
    EXPLAIN PLAN FOR
      SELECT   country_id, cust_state_province, count(cust_city)
      FROM     customers_test
      GROUP BY country_id, cust_state_province;
     
    SELECT PLAN_TABLE_OUTPUT 
    FROM   TABLE(DBMS_XPLAN.DISPLAY('plan_table', null,'basic rows'));
    ```
    
    示例输出如下：
    
    ```
    PLAN_TABLE_OUTPUT
    ------------------------------------------------------------------------
    Plan hash value: 4115398853
     
    ----------------------------------------------------
    | Id  | Operation         | Name           | Rows  |
    ----------------------------------------------------
    |   0 | SELECT STATEMENT  |                |     1 |
    |   1 |  TABLE ACCESS FULL| CUSTOMERS_TEST |     1 |
    ----------------------------------------------------
     
    8 rows selected.
     
    PLAN_TABLE_OUTPUT
    ------------------------------------------------------------------------
    Plan hash value: 3050654408
     
    -----------------------------------------------------
    | Id  | Operation          | Name           | Rows  |
    -----------------------------------------------------
    |   0 | SELECT STATEMENT   |                |  1949 |
    |   1 |  HASH GROUP BY     |                |  1949 |
    |   2 |   TABLE ACCESS FULL| CUSTOMERS_TEST | 55500 |
    -----------------------------------------------------
     
    9 rows selected.
    ```
    
    第一个计划对返回 932 行的查询显示基数为 1 行。第二个计划对返回 145 行的查询显示基数为 1949 行。
    
5.  可选：查看为该表记录的列使用情况信息。
    
    调用 `DBMS_STATS.REPORT_COL_USAGE` 函数生成报告：
    
    ```
    SET LONG 100000
    SET LINES 120
    SET PAGES 0
    SELECT DBMS_STATS.REPORT_COL_USAGE(user, 'customers_test')
    FROM   DUAL;
    ```
    
    报告如下：
    
    ```
    LEGEND:
    .......
     
    EQ         : Used in single table EQuality predicate
    RANGE      : Used in single table RANGE predicate
    LIKE       : Used in single table LIKE predicate
    NULL       : Used in single table is (not) NULL predicate
    EQ_JOIN    : Used in EQuality JOIN predicate
    NONEQ_JOIN : Used in NON EQuality JOIN predicate
    FILTER     : Used in single table FILTER predicate
    JOIN       : Used in JOIN predicate
    GROUP_BY   : Used in GROUP BY expression
    ........................................................................
     
    ########################################################################
     
    COLUMN USAGE REPORT FOR SH.CUSTOMERS_TEST
    .........................................
     
    1. COUNTRY_ID                          : EQ
    2. CUST_CITY                           : EQ
    3. CUST_STATE_PROVINCE                 : EQ
    4. (CUST_CITY, CUST_STATE_PROVINCE,
        COUNTRY_ID)                        : FILTER
    5. (CUST_STATE_PROVINCE, COUNTRY_ID)   : GROUP_BY
    ########################################################################
    ```
    
    在上面的报告中，前三个列在第一个被监控的查询中用于等值谓词：
    
    ```
    ...
    WHERE  cust_city = 'Los Angeles'
    AND    cust_state_province = 'CA'
    AND    country_id = 52790;
    ```
    
    这三个列全部出现在同一个 `WHERE` 子句中，因此报告将它们显示为一个组过滤条件。在第二个查询中，两个列出现在 `GROUP BY` 子句中，因此报告将它们标记为 `GROUP_BY`。报告中 `FILTER` 和 `GROUP_BY` 的列组是列组的候选对象。
    

> 另请参阅：
>
> -   “[管理 SQL 调优集](managing-sql-tuning-sets.zh.md)”
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS059)，了解 `DBMS_STATS` 包

### 创建工作负载监控期间检测到的列组

您可以使用 `DBMS_STATS.CREATE_EXTENDED_STATS` 函数创建之前通过执行 `DBMS_STATS.SEED_COL_USAGE` 检测到的列组。

假设

本教程假设您已经完成了“[为特定工作负载检测有用的列组](managing-extended-statistics.zh.md)”中的步骤。

创建列组的步骤：

1.  根据监控窗口期间捕获的使用情况信息，为 `customers_test` 表创建列组。
    
    例如，运行以下查询：
    
    ```
    SELECT DBMS_STATS.CREATE_EXTENDED_STATS(user, 'customers_test') FROM DUAL;
    ```
    
    示例输出如下：
    
    ```
    ########################################################################
    EXTENSIONS FOR SH.CUSTOMERS_TEST
    ................................
    1. (CUST_CITY, CUST_STATE_PROVINCE,
        COUNTRY_ID)                     :SYS_STUMZ$C3AIHLPBROI#SKA58H_N created
    2. (CUST_STATE_PROVINCE, COUNTRY_ID):SYS_STU#S#WF25Z#QAHIHE#MOFFMM_ created
    ########################################################################
    ```
    
    数据库为 `customers_test` 创建了两个列组：一个用于过滤谓词的列组，一个用于 `GROUP BY` 操作的列组。
    
2.  重新收集表统计信息。
    
    运行 `GATHER_TABLE_STATS` 以重新收集 `customers_test` 的统计信息：
    
    ```
    EXEC DBMS_STATS.GATHER_TABLE_STATS(user,'customers_test');
    ```
    
3.  以用户 `sh` 身份，对工作负载中的两个查询运行解释计划。
    
    检查 `USER_TAB_COL_STATISTICS` 视图，以确定数据库创建了哪些额外的统计信息：
    
    ```
    SELECT COLUMN_NAME, NUM_DISTINCT, HISTOGRAM
    FROM   USER_TAB_COL_STATISTICS
    WHERE  TABLE_NAME = 'CUSTOMERS_TEST'
    ORDER BY 1;
    ```
    
    部分示例输出如下：
    
    ```
    CUST_CITY                               620 HEIGHT BALANCED
    ...
    SYS_STU#S#WF25Z#QAHIHE#MOFFMM_          145 NONE
    SYS_STUMZ$C3AIHLPBROI#SKA58H_N          620 HEIGHT BALANCED
    ```
    
    此示例显示了 `DBMS_STATS.CREATE_EXTENDED_STATS` 函数返回的两个列组名称。在 `CUST_CITY`、`CUST_STATE_PROVINCE` 和 `COUNTRY_ID` 上创建的列组具有等高直方图（height-balanced histogram）。
    
4.  再次解释计划。
    
    以下示例展示了针对 `customers_test` 表的两个查询的解释计划：
    
    ```
    EXPLAIN PLAN FOR
      SELECT *
      FROM   customers_test
      WHERE  cust_city = 'Los Angeles'
      AND    cust_state_province = 'CA'
      AND    country_id = 52790;
     
    SELECT PLAN_TABLE_OUTPUT 
    FROM   TABLE(DBMS_XPLAN.DISPLAY('plan_table', null,'basic rows'));
     
    EXPLAIN PLAN FOR
      SELECT   country_id, cust_state_province, count(cust_city)
      FROM     customers_test
      GROUP BY country_id, cust_state_province;
     
    SELECT PLAN_TABLE_OUTPUT 
    FROM   TABLE(DBMS_XPLAN.DISPLAY('plan_table', null,'basic rows'));
    ```
    
    新计划显示了更准确的基数估计：
    
    ```
    ----------------------------------------------------
    | Id  | Operation         | Name           | Rows  |
    ----------------------------------------------------
    |   0 | SELECT STATEMENT  |                |  1093 |
    |   1 |  TABLE ACCESS FULL| CUSTOMERS_TEST |  1093 |
    ----------------------------------------------------
     
    8 rows selected.
     
    Plan hash value: 3050654408
     
    -----------------------------------------------------
    | Id  | Operation          | Name           | Rows  |
    -----------------------------------------------------
    |   0 | SELECT STATEMENT   |                |   145 |
    |   1 |  HASH GROUP BY     |                |   145 |
    |   2 |   TABLE ACCESS FULL| CUSTOMERS_TEST | 55500 |
    -----------------------------------------------------
    9 rows selected.
    ```
    

> 另请参阅：
>
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS059)，了解 `DBMS_STATS` 包

### 手动创建列组并收集列组统计信息

在某些情况下，您可能已经知道要创建的列组。

`DBMS_STATS.GATHER_TABLE_STATS` 函数的 `METHOD_OPT` 参数可以自动创建列组并收集列组统计信息。您可以通过使用 `FOR COLUMNS` 指定列组来创建新的列组。

假设

本教程假设以下条件：

-   您希望为 `sh` 模式中 `customers` 表的 `cust_state_province` 和 `country_id` 列创建一个列组。
-   您希望收集整个表以及新列组的统计信息（包括直方图（histogram））。

创建列组并收集该组统计信息的步骤：

1.  在 SQL\*Plus 中，以 `sh` 用户身份登录数据库。
2.  创建列组并收集统计信息。
    
    例如，执行以下 PL/SQL 程序：
    
    ```
    BEGIN
      DBMS_STATS.GATHER_TABLE_STATS( 'sh','customers',
      METHOD_OPT => 'FOR ALL COLUMNS SIZE SKEWONLY ' ||
                    'FOR COLUMNS SIZE SKEWONLY (cust_state_province,country_id)' );
    END;
    /
    ```
    

> 另请参阅：
>
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-CA6A56B9-0540-45E9-B1D7-D78769B7714C)，了解 `DBMS_STATS.GATHER_TABLE_STATS` 过程

### 显示列组信息

要获取列组的名称，请使用 `DBMS_STATS.SHOW_EXTENDED_STATS_NAME` 函数或数据库视图。

您还可以使用视图获取信息，例如不同值的数量，以及列组是否具有直方图。

假设

本教程假设以下条件：

-   您已为 `sh` 模式中 `customers` 表的 `cust_state_province` 和 `country_id` 列创建了一个列组。
-   您希望确定列组名称、不同值的数量，以及是否已为列组创建直方图。

监控列组的步骤：

1.  启动 SQL\*Plus，并以 `sh` 用户身份连接到数据库。
2.  要确定列组名称，请执行以下任一操作。
    
    -   执行 `SHOW_EXTENDED_STATS_NAME` 函数。
        
        例如，运行以下 PL/SQL 程序：
        
        ```
        SELECT SYS.DBMS_STATS.SHOW_EXTENDED_STATS_NAME( 'sh','customers',
               '(cust_state_province,country_id)' ) col_group_name 
        FROM   DUAL;
        ```
        
        输出类似于以下内容：
        
        ```
        COL_GROUP_NAME
        ----------------
        SYS_STU#S#WF25Z#QAHIHE#MOFFMM_
        ```
        
    -   查询 `USER_STAT_EXTENSIONS` 视图。
        
        例如，运行以下查询：
        
        ```
        SELECT EXTENSION_NAME, EXTENSION 
        FROM   USER_STAT_EXTENSIONS 
        WHERE  TABLE_NAME='CUSTOMERS';
        
        EXTENSION_NAME                     EXTENSION
        --------------------------------------------------------------------
        SYS_STU#S#WF25Z#QAHIHE#MOFFMM_  ("CUST_STATE_PROVINCE","COUNTRY_ID")
        ```
        
3.  查询不同值的数量，并查看是否已为列组创建直方图。
    
    例如，运行以下查询：
    
    ```
    SELECT e.EXTENSION col_group, t.NUM_DISTINCT, t.HISTOGRAM
    FROM   USER_STAT_EXTENSIONS e, USER_TAB_COL_STATISTICS t
    WHERE  e.EXTENSION_NAME=t.COLUMN_NAME
    AND    e.TABLE_NAME=t.TABLE_NAME
    AND    t.TABLE_NAME='CUSTOMERS';
    
    COL_GROUP                             NUM_DISTINCT        HISTOGRAM
    -------------------------------------------------------------------
    ("COUNTRY_ID","CUST_STATE_PROVINCE")  145                 FREQUENCY
    ```
    

> 另请参阅：
>
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS059)，了解 `DBMS_STATS.SHOW_EXTENDED_STATS_NAME` 函数

### 删除列组（column group）

使用 `DBMS_STATS.DROP_EXTENDED_STATS` 函数从表中删除列组。

前提条件

本教程假定以下条件成立：

-   您已在 `sh` 模式下的 `customers` 表中为 `cust_state_province` 和 `country_id` 列创建了列组。
    
-   您想要删除该列组。
    

要删除列组：

1.  启动 SQL\*Plus 并以 `sh` 用户身份连接到数据库。
    
2.  删除列组。
    
    例如，以下 PL/SQL 程序将从 `customers` 表中删除一个列组：
    
    ```
    BEGIN
      DBMS_STATS.DROP_EXTENDED_STATS( 'sh', 'customers', 
                                      '(cust_state_province, country_id)' );
    END;
    /
    ```
    

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS059)，了解 `DBMS_STATS.DROP_EXTENDED_STATS` 函数的相关信息。

## 管理表达式统计信息（Expression Statistics）

当 `WHERE` 子句中的谓词使用表达式时，称为**表达式统计信息（expression statistics）**的这类扩展统计信息可改进优化器（optimizer）的估算结果。

### 关于表达式统计信息

对于应用于 `WHERE` 子句列的形如 `(function(col)=constant)` 的**表达式（expression）**，除非存在基于函数的索引（function-based index），否则优化器无法得知该函数如何影响谓词基数（cardinality）。不过，您可以针对表达式 `(function(col)` 本身收集表达式统计信息。

下图显示了优化器使用统计信息为使用函数的查询生成计划的过程。图的上部显示优化器检查列的统计信息。图的下部显示优化器检查与查询中所用表达式相对应的统计信息。表达式统计信息可产生更精确的估算结果。

图 14-2 表达式统计信息

![alt=图 14-2 的说明如下](../.img/tgsql_tgsql_vm_068.png)  
[“图 14-2 表达式统计信息”的说明](img_text/tgsql_vm_068.zh.md)

如[图 14-2](managing-extended-statistics.zh.md)所示，当没有可用的表达式统计信息时，优化器可能会生成次优的计划。

> 另请参阅：
> 
> [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF51173)，了解 SQL 函数的相关信息。

#### 表达式统计信息何时有用：示例

以下针对 `sh.customers` 表的查询显示，加利福尼亚州有 3341 位客户：

```
sys@PROD> SELECT COUNT(*) FROM sh.customers WHERE cust_state_province='CA';
 
  COUNT(*)
----------
      3341
```

考虑对同一查询应用 `LOWER()` 函数后的计划：

```
sys@PROD> EXPLAIN PLAN FOR
  2  SELECT * FROM sh.customers WHERE LOWER(cust_state_province)='ca';
Explained.

sys@PROD> select * from table(dbms_xplan.display);

PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------
Plan hash value: 2008213504

---------------------------------------------------------------------------
|Id | Operation         | Name      | Rows | Bytes | Cost (%CPU)| Time    |
---------------------------------------------------------------------------
| 0 | SELECT STATEMENT  |           |  555 |  108K |  406   (1)| 00:00:05 |
|*1 |  TABLE ACCESS FULL| CUSTOMERS |  555 |  108K |  406   (1)| 00:00:05 |
---------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------

   1 - filter(LOWER("CUST_STATE_PROVINCE")='ca')
```

由于不存在针对 `LOWER(cust_state_province)='ca'` 的表达式统计信息，优化器的估算结果与实际值相差甚远。您可以使用 `DBMS_STATS` 过程来纠正这些估算结果。

### 创建表达式统计信息

您可以使用 `DBMS_STATS` 为用户指定的表达式创建统计信息。

您可以使用以下任一程序单元（program unit）：

-   `GATHER_TABLE_STATS` 过程
    
-   `CREATE_EXTENDED_STATISTICS` 函数，后跟 `GATHER_TABLE_STATS` 过程
    

前提条件

本教程假定以下条件成立：

-   针对使用 `UPPER(cust_state_province)` 函数的 `sh.customers` 查询，选择率（selectivity）估算不准确。
    
-   您想要收集 `UPPER(cust_state_province)` 表达式的统计信息。
    

要创建表达式统计信息：

1.  启动 SQL\*Plus 并以 `sh` 用户身份连接到数据库。
    
2.  收集表统计信息。
    
    例如，运行以下命令，在 `method_opt` 参数中指定该函数：
    
    ```
    BEGIN
      DBMS_STATS.GATHER_TABLE_STATS( 
        'sh'
    ,   'customers'
    ,   method_opt => 'FOR ALL COLUMNS SIZE SKEWONLY ' || 
                      'FOR COLUMNS (LOWER(cust_state_province)) SIZE SKEWONLY' 
    );
    END;
    ```
    

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-CA6A56B9-0540-45E9-B1D7-D78769B7714C)，了解 `DBMS_STATS.GATHER_TABLE_STATS` 过程的相关信息。

### 显示表达式统计信息

要获取有关表达式统计信息的信息，请使用数据库视图 `DBA_STAT_EXTENSIONS` 和 `DBMS_STATS.SHOW_EXTENDED_STATS_NAME` 函数。

您还可以使用视图获取相关信息，例如不同值（distinct values）的数量，以及列组是否具有直方图（histogram）。

前提条件

本教程假定以下条件成立：

-   您已为 `LOWER(cust_state_province)` 表达式创建了扩展统计信息。
    
-   您想要确定列组的名称、不同值的数量，以及是否已为列组创建直方图。
    

要监视表达式统计信息：

1.  启动 SQL\*Plus 并以 `sh` 用户身份连接到数据库。
    
2.  查询统计信息扩展的名称和定义。
    
    例如，运行以下查询：
    
    ```
    COL EXTENSION_NAME FORMAT a30
    COL EXTENSION FORMAT a35
    
    SELECT EXTENSION_NAME, EXTENSION
    FROM   USER_STAT_EXTENSIONS
    WHERE  TABLE_NAME='CUSTOMERS';
    ```
    
    示例输出如下所示：
    
    ```
    EXTENSION_NAME                 EXTENSION
    ------------------------------ ------------------------------
    SYS_STUBPHJSBRKOIK9O2YV3W8HOUE (LOWER("CUST_STATE_PROVINCE"))
    ```
    
3.  查询不同值的数量，并查看是否已为该表达式创建直方图。
    
    例如，运行以下查询：
    
    ```
    SELECT e.EXTENSION expression, t.NUM_DISTINCT, t.HISTOGRAM
    FROM   USER_STAT_EXTENSIONS e, USER_TAB_COL_STATISTICS t
    WHERE  e.EXTENSION_NAME=t.COLUMN_NAME
    AND    e.TABLE_NAME=t.TABLE_NAME
    AND    t.TABLE_NAME='CUSTOMERS';
    
    EXPRESSION                            NUM_DISTINCT        HISTOGRAM
    -------------------------------------------------------------------
    (LOWER("CUST_STATE_PROVINCE"))        145                 FREQUENCY
    ```
    

> 另请参阅：
> 
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-45029036-3FFC-4B7E-BFDC-A624D42C0988)，了解 `DBMS_STATS.SHOW_EXTENDED_STATS_NAME` 过程的相关信息。
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-1677F9C2-1EC4-4FA5-876D-2F6B5EAB6CC6)，了解 `DBA_STAT_EXTENSIONS` 视图的相关信息。

### 删除表达式统计信息

要从表中删除列组，请使用 `DBMS_STATS.DROP_EXTENDED_STATS` 函数。

前提条件

本教程假定以下条件成立：

-   您已为 `LOWER(cust_state_province)` 表达式创建了扩展统计信息。
    
-   您想要删除表达式统计信息。
    

要删除表达式统计信息：

1.  启动 SQL\*Plus 并以 `sh` 用户身份连接到数据库。
    
2.  删除列组。
    
    例如，以下 PL/SQL 程序将从 `customers` 表中删除一个列组：
    
    ```
    BEGIN
      DBMS_STATS.DROP_EXTENDED_STATS(
        'sh'
    ,   'customers'
    ,   '(LOWER(cust_state_province))'
    );
    END;
    /
    ```
    

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-64714B2B-E5CE-4C10-9F1E-25A9F254F6B1)，了解 `DBMS_STATS.DROP_EXTENDED_STATS` 过程的相关信息。
