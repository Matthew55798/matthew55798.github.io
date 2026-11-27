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

![alt=图 14-2 的说明如下](.img/tgsql_tgsql_vm_068.png)  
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
