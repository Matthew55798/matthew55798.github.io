# 11 直方图（Histograms）

**直方图（histogram）**是一种特殊类型的列统计信息，提供有关表列中数据分布的更详细信息。直方图将值分入"桶（bucket）"中，就像您可以将硬币分入桶中一样。

根据 [NDV](glossary.zh.md) 和数据分布，数据库选择要创建的直方图类型。（在某些情况下，创建直方图时，数据库会对内部预先确定数量的行进行采样。）直方图的类型如下：

-   频率直方图（frequency histogram）和最高频率直方图（top frequency histogram）
    
-   高度平衡直方图（Height-Balanced histogram）（旧版）
    
-   混合直方图（hybrid histogram）
    

## 直方图的用途

默认情况下，优化器假定行在列的不同值之间呈均匀分布。

对于包含[数据偏斜](glossary.zh.md)（列内数据的非均匀分布）的列，直方图使优化器能够为涉及这些列的过滤谓词和连接谓词生成准确的[基数](glossary.zh.md)估计。

例如，一家位于加利福尼亚的书店将 95% 的图书运往加利福尼亚，4% 运往俄勒冈，1% 运往内华达。图书订单表有 300,000 行。表中的一个列存储订单发往的州。用户查询运往俄勒冈的图书数量。如果没有直方图，优化器会假定均匀分布，即 300000/3（NDV 为 3），将基数估计为 100,000 行。根据此估计，优化器选择[全表扫描](glossary.zh.md)。有了直方图，优化器会计算出 4% 的图书运往俄勒冈，并选择索引扫描。

## Oracle Database 创建直方图的时机

如果 `DBMS_STATS` 为表收集了统计信息，并且查询引用了此表中的列，那么 Oracle Database 会根据之前的查询工作负载按需自动创建直方图。

基本过程如下：

1.  对表运行 `DBMS_STATS`，并将 `METHOD_OPT` 参数设置为默认值 `SIZE AUTO`。
    
2.  用户查询该表。
    
3.  数据库记录上述查询中的谓词，并更新数据字典表 `SYS.COL_USAGE$`。
    
4.  再次运行 `DBMS_STATS`，使 `DBMS_STATS` 查询 `SYS.COL_USAGE$`，以根据之前的查询工作负载确定哪些列需要直方图。
    

`AUTO` 功能的后果包括以下各项：

-   随着查询随时间变化，`DBMS_STATS` 可能会更改其收集的统计信息。例如，即使表中的数据没有变化，查询和 `DBMS_STATS` 操作也可能导致引用这些表的查询计划发生变化。
    
-   如果为表收集统计信息但不查询该表，则数据库不会为此表中的列创建直方图。为了让数据库自动创建直方图，您必须运行一个或多个查询来填充 `SYS.COL_USAGE$` 中的列使用情况信息。
    

示例 11-1 自动创建直方图

假设 `sh.sh_ext` 是一个外部表，其中包含与 `sh.sales` 表相同的行。您创建新表 `sales2`，并使用 `sh_ext` 作为数据源执行批量加载，这将自动为 `sales2` 创建统计信息。您还创建如下索引：

```
SQL> CREATE TABLE sales2 AS SELECT * FROM sh_ext;
SQL> CREATE INDEX sh_12c_idx1 ON sales2(prod_id);
SQL> CREATE INDEX sh_12c_idx2 ON sales2(cust_id,time_id);
```

您查询数据字典以确定 `sales2` 的列是否存在直方图。由于尚未查询 `sales2`，数据库尚未创建直方图：

```
SQL> SELECT COLUMN_NAME, NOTES, HISTOGRAM 
  2  FROM   USER_TAB_COL_STATISTICS 
  3  WHERE  TABLE_NAME = 'SALES2';

COLUMN_NAME   NOTES          HISTOGRAM
------------- -------------- ---------
AMOUNT_SOLD   STATS_ON_LOAD  NONE
QUANTITY_SOLD STATS_ON_LOAD  NONE
PROMO_ID      STATS_ON_LOAD  NONE
CHANNEL_ID    STATS_ON_LOAD  NONE
TIME_ID       STATS_ON_LOAD  NONE
CUST_ID       STATS_ON_LOAD  NONE
PROD_ID       STATS_ON_LOAD  NONE
```

您查询 `sales2` 中产品 `42` 的行数，然后使用 `GATHER AUTO` 选项收集表统计信息：

```
SQL> SELECT COUNT(*) FROM sales2 WHERE prod_id = 42;

  COUNT(*)
----------
     12116

SQL> EXEC DBMS_STATS.GATHER_TABLE_STATS(USER,'SALES2',OPTIONS=>'GATHER AUTO');
```

现在，查询数据字典将显示数据库根据先前查询期间收集的信息在 `prod_id` 列上创建了直方图：

```
SQL> SELECT COLUMN_NAME, NOTES, HISTOGRAM 
  2  FROM   USER_TAB_COL_STATISTICS 
  3  WHERE  TABLE_NAME = 'SALES2';

COLUMN_NAME   NOTES          HISTOGRAM
------------- -------------- ---------
AMOUNT_SOLD   STATS_ON_LOAD  NONE
QUANTITY_SOLD STATS_ON_LOAD  NONE
PROMO_ID      STATS_ON_LOAD  NONE
CHANNEL_ID    STATS_ON_LOAD  NONE
TIME_ID       STATS_ON_LOAD  NONE
CUST_ID       STATS_ON_LOAD  NONE
PROD_ID       HISTOGRAM_ONLY FREQUENCY
```

## Oracle Database 如何选择直方图类型

Oracle Database 使用多个条件来确定要创建的直方图类型：频率、最高频率、高度平衡或混合直方图。

直方图公式使用以下变量：

-   NDV
    
    这表示列中不同值的数量。例如，如果某个列只包含值 `100`、`200` 和 `300`，则该列的 NDV 为 3。
    
-   n
    
    此变量表示直方图桶的数量。默认值为 254。
    
-   p
    
    此变量表示内部百分比阈值，等于 (1–(1/n)) \* 100。例如，如果 n = 254，则 p 为 99.6。
    

另一个条件是 `DBMS_STATS` 统计信息收集过程中的 `estimate_percent` 参数是否设置为 `AUTO_SAMPLE_SIZE`（默认值）。

下图显示了直方图创建的决策树。

图 11-1 直方图创建的决策树

![alt=图 11-1 的说明如下](.img/tgsql_tgsql_vm_090.png)  
[“图 11-1 直方图创建的决策树”的说明](img_text/tgsql_vm_090.zh.md)

## 使用直方图时的基数算法

对于直方图，基数算法取决于端点编号和端点值等因素，以及列值是常见值（popular value）还是非常见值（nonpopular value）。

### 端点编号和端点值

**端点编号（endpoint number）**是唯一标识一个桶的数字。在频率直方图和混合直方图中，端点编号是当前桶及之前所有桶中所包含值的累积频率。

例如，端点编号为 `100` 的桶表示当前桶及之前所有桶中值的总频率为 100。在高度平衡直方图中，优化器从 `0` 或 `1` 开始按顺序对桶进行编号。在所有情况下，端点编号即为桶编号。

[端点值](glossary.zh.md)是桶中值范围内最高的值。例如，如果桶只包含值 `52794` 和 `52795`，则端点值为 `52795`。

### 常见值和非常见值

直方图中值的常见程度会影响基数估计算法。

具体来说，基数估计受以下因素影响：

-   常见值
    
    [常见值](glossary.zh.md)会作为多个桶的端点值出现。优化器首先检查某个值是否为桶的端点值，以确定该值是否为常见值。如果是，那么对于频率直方图，优化器将当前桶的端点编号减去前一个桶的端点编号。混合直方图已经单独存储了每个端点的此信息。如果此值大于 1，则该值为常见值。
    
    优化器使用以下公式计算常见值的基数估计：
    
    ```
    cardinality of popular value = 
      (num of rows in table) * 
      (num of endpoints spanned by this value / total num of endpoints)
    ```
    
-   非常见值
    
    任何不是常见值的值都是[非常见值](glossary.zh.md)。优化器使用以下公式计算非常见值的基数估计：
    
    ```
    cardinality of nonpopular value = 
      (num of rows in table) * density
    ```
    
    优化器使用基于桶数量和 NDV 等因素的内部算法计算[密度](glossary.zh.md)。密度表示为介于 `0` 和 `1` 之间的十进制数。接近 `1` 的值表示优化器预期在谓词列表中引用此列的查询将返回许多行。接近 `0` 的值表示优化器预期返回的行数很少。
    

> 另请参阅：
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23275) 了解有关 `DBA_TAB_COL_STATISTICS.DENSITY` 列的信息

### 桶压缩

在某些情况下，为了减少桶的总数，优化器会将多个桶压缩为一个桶。

例如，以下频率直方图表明第一个桶编号为 `1`，最后一个桶编号为 `23`：

```
ENDPOINT_NUMBER ENDPOINT_VALUE
--------------- --------------
              1          52792
              6          52793
              8          52794 
              9          52795
             10          52796
             12          52797
             14          52798
             23          52799
```

有几个桶"缺失"了。最初，桶 `2` 到 `6` 各包含一个值 `52793` 的实例。优化器将所有这类桶压缩到端点编号最高的桶（桶 `6`）中，该桶现在包含 5 个值 `52793` 的实例。由于当前桶（`6`）与前一个桶（`1`）的端点编号之差为 5，因此该值为常见值。因此，在压缩之前，值 `52793` 是 5 个桶的端点。

以下注释显示了哪些桶被压缩，以及哪些值是常见值：

```
ENDPOINT_NUMBER ENDPOINT_VALUE
--------------- --------------
              1          52792 -> nonpopular
              6          52793 -> buckets 2-6 compressed into 6; popular
              8          52794 -> buckets 7-8 compressed into 8; popular
              9          52795 -> nonpopular
             10          52796 -> nonpopular
             12          52797 -> buckets 11-12 compressed into 12; popular
             14          52798 -> buckets 13-14 compressed into 14; popular
             23          52799 -> buckets 15-23 compressed into 23; popular
```

## 频率直方图

在**频率直方图（frequency histogram）**中，每个不同的列值对应直方图中的一个桶。由于每个值都有自己专用的桶，因此有些桶可能包含许多值，而另一些桶则包含很少的值。

频率直方图的一个类比是整理硬币，使每枚硬币最初都有自己的桶。例如，第一枚便士币在桶 1 中，第二枚便士币在桶 2 中，第一枚镍币在桶 3 中，依此类推。然后，您将所有便士币合并到一个便士币桶中，将所有镍币合并到一个镍币桶中，其余硬币也依此类推。

### 频率直方图的条件

频率直方图取决于所请求的直方图桶数量。

如"[Oracle Database 如何选择直方图类型](histograms.zh.md)"中的逻辑图所示，当满足以下条件时，数据库会创建频率直方图：

-   NDV 小于或等于 n，其中 n 是直方图桶的数量（默认 `254`）。
    
    例如，`sh.countries.country_subregion_id` 列有 8 个不同的值，从 `52792` 到 `52799` 依次排列。如果 n 为默认值 `254`，则优化器会创建频率直方图，因为 `8 <= 254`。
    
-   `DBMS_STATS` 统计信息收集过程中的 `estimate_percent` 参数设置为用户指定的值或 `AUTO_SAMPLE_SIZE`。
    

从 Oracle Database 12c 开始，如果采样大小为默认的 `AUTO_SAMPLE_SIZE`，则数据库会基于全表扫描创建频率直方图。对于所有其他采样百分比设置，数据库会基于样本生成频率直方图。在早于 Oracle Database 12c 的版本中，数据库基于小样本收集直方图，这意味着低频率值通常不会出现在样本中。在这种情况下使用密度有时会导致优化器高估选择率（selectivity）。

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68490) 了解有关 `AUTO_SAMPLE_SIZE` 的信息

### 生成频率直方图

此场景演示如何使用示例模式生成频率直方图。

假设

此场景假设您要在 `sh.countries.country_subregion_id` 列上生成频率直方图。此表有 23 行。

以下查询表明 `country_subregion_id` 列包含 8 个分布不均的不同值（包含示例输出）：

```
SELECT country_subregion_id, count(*)
FROM   sh.countries
GROUP BY country_subregion_id
ORDER BY 1;
 
COUNTRY_SUBREGION_ID   COUNT(*)
-------------------- ----------
               52792          1
               52793          5
               52794          2
               52795          1
               52796          1
               52797          2
               52798          2
               52799          9
```

要生成频率直方图：

1.  为 `sh.countries` 和 `country_subregion_id` 列收集统计信息，让桶数量默认为 254。
    
    例如，执行以下 PL/SQL 匿名块：
    
    ```
    BEGIN
      DBMS_STATS.GATHER_TABLE_STATS ( 
        ownname    => 'SH'
    ,   tabname    => 'COUNTRIES'
    ,   method_opt => 'FOR COLUMNS COUNTRY_SUBREGION_ID'
    );
    END;
    ```
    
2.  查询 `country_subregion_id` 列的直方图信息。
    
    例如，使用以下查询（包含示例输出）：
    
    ```
    SELECT TABLE_NAME, COLUMN_NAME, NUM_DISTINCT, HISTOGRAM
    FROM   USER_TAB_COL_STATISTICS
    WHERE  TABLE_NAME='COUNTRIES'
    AND    COLUMN_NAME='COUNTRY_SUBREGION_ID';
     
    TABLE_NAME COLUMN_NAME          NUM_DISTINCT HISTOGRAM
    ---------- -------------------- ------------ ---------------
    COUNTRIES  COUNTRY_SUBREGION_ID            8 FREQUENCY
    ```
    
    优化器选择频率直方图，因为列中存在 n 个或更少的不同值，其中 n 默认为 `254`。
    
3.  查询 `country_subregion_id` 列的端点编号和端点值。
    
    例如，使用以下查询（包含示例输出）：
    
    ```
    SELECT ENDPOINT_NUMBER, ENDPOINT_VALUE
    FROM   USER_HISTOGRAMS
    WHERE  TABLE_NAME='COUNTRIES'
    AND    COLUMN_NAME='COUNTRY_SUBREGION_ID';
     
    ENDPOINT_NUMBER ENDPOINT_VALUE
    --------------- --------------
                  1          52792
                  6          52793
                  8          52794
                  9          52795
                 10          52796
                 12          52797
                 14          52798
                 23          52799
    ```
    
    [图 11-2](histograms.zh.md) 是直方图中 8 个桶的图形化说明。每个值表示为投入桶中的一枚硬币。
    
    图 11-2 频率直方图
    
    ![alt=图 11-2 的说明如下](.img/tgsql_tgsql_vm_072.png)  
    [“图 11-2 频率直方图”的说明](img_text/tgsql_vm_072.zh.md)
    
    如[图 11-2](histograms.zh.md)所示，每个不同的值都有自己的桶。由于这是频率直方图，端点编号是端点的累积频率。对于 `52793`，端点编号 `6` 表示该值出现 5 次（6 - 1）。对于 `52794`，端点编号 `8` 表示该值出现 2 次（8 - 6）。
    
    每个端点比前一个端点至少大 2 的桶都包含常见值。因此，桶 `6`、`8`、`12`、`14` 和 `23` 包含常见值。优化器基于端点编号计算它们的基数。例如，优化器使用以下公式计算值 `52799` 的基数（`C`），其中表中的行数为 23：
    
    ```
    C = 23 * ( 9 / 23 )
    ```
    
    桶 `1`、`9` 和 `10` 包含非常见值。优化器基于密度估计它们的基数。
    

> 另请参阅：
> 
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-CA6A56B9-0540-45E9-B1D7-D78769B7714C) 了解有关 `DBMS_STATS.GATHER_TABLE_STATS` 过程的信息
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-4FF4364B-29D0-4365-AA0F-ABD17CE298EC) 了解有关 `USER_TAB_COL_STATISTICS` 视图的信息
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-582FAF05-FA3B-45D6-BDD3-B35C5E209368) 了解有关 `USER_HISTOGRAMS` 视图的信息

## 最高频率直方图

**最高频率直方图（top frequency histogram）**是频率直方图的一种变体，它忽略统计上不显著的非常见值。

例如，如果一堆 1000 枚硬币中只有一枚便士币，那么在将硬币分入桶中时您可以忽略这枚便士币。对于高度常见的值，最高频率直方图可以生成更好的直方图。

### 最高频率直方图的条件

如果少数值占据了大部分行，那么即使 NDV 大于所请求的直方图桶数量，对此少数值创建频率直方图也是有用的。为了为常见值创建更高质量的直方图，优化器会忽略非常见值并创建最高频率直方图。

如"[Oracle Database 如何选择直方图类型](histograms.zh.md)"中的逻辑图所示，当满足以下条件时，数据库会创建最高频率直方图：

-   NDV 大于 n，其中 n 是直方图桶的数量（默认 `254`）。
    
-   出现频率最高的 n 个值所占行的百分比等于或大于阈值 p，其中 p 为 `(1-(1/``n``))*100`。
    
-   `DBMS_STATS` 统计信息收集过程中的 `estimate_percent` 参数设置为 `AUTO_SAMPLE_SIZE`。
    

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68490) 了解有关 `AUTO_SAMPLE_SIZE` 的信息

### 生成最高频率直方图

此场景演示如何使用示例模式生成最高频率直方图。

假设

此场景假设您要在 `sh.countries.country_subregion_id` 列上生成最高频率直方图。此表有 23 行。

以下查询表明 `country_subregion_id` 列包含 8 个分布不均的不同值（包含示例输出）：

```
SELECT country_subregion_id, count(*)
FROM   sh.countries
GROUP BY country_subregion_id
ORDER BY 1;
 
COUNTRY_SUBREGION_ID   COUNT(*)
-------------------- ----------
               52792          1
               52793          5
               52794          2
               52795          1
               52796          1
               52797          2
               52798          2
               52799          9
```

要生成最高频率直方图：

1.  为 `sh.countries` 和 `country_subregion_id` 列收集统计信息，指定的桶数量少于不同值的数量。
    
    例如，输入以下命令以指定 7 个桶：
    
    ```
    BEGIN
      DBMS_STATS.GATHER_TABLE_STATS (
        ownname    => 'SH'
    ,   tabname    => 'COUNTRIES'
    ,   method_opt => 'FOR COLUMNS COUNTRY_SUBREGION_ID SIZE 7'
    );
    END;
    ```
    
2.  查询 `country_subregion_id` 列的直方图信息。
    
    例如，使用以下查询（包含示例输出）：
    
    ```
    SELECT TABLE_NAME, COLUMN_NAME, NUM_DISTINCT, HISTOGRAM
    FROM   USER_TAB_COL_STATISTICS
    WHERE  TABLE_NAME='COUNTRIES'
    AND    COLUMN_NAME='COUNTRY_SUBREGION_ID';
     
    TABLE_NAME COLUMN_NAME          NUM_DISTINCT HISTOGRAM
    ---------- -------------------- ------------ ---------------
    COUNTRIES  COUNTRY_SUBREGION_ID            7 TOP-FREQUENCY
    ```
    
    `sh.countries.country_subregion_id` 列包含 8 个不同的值，但直方图仅包含 7 个桶，因此 n`=7`。在这种情况下，数据库只能创建最高频率直方图或混合直方图。在 `country_subregion_id` 列中，出现频率最高的 7 个值占据了 95.6% 的行，超过了 85.7% 的阈值，从而生成最高频率直方图。
    
3.  查询该列的端点编号和端点值。
    
    例如，使用以下查询（包含示例输出）：
    
    ```
    SELECT ENDPOINT_NUMBER, ENDPOINT_VALUE
    FROM   USER_HISTOGRAMS
    WHERE  TABLE_NAME='COUNTRIES'
    AND    COLUMN_NAME='COUNTRY_SUBREGION_ID';
     
    ENDPOINT_NUMBER ENDPOINT_VALUE
    --------------- --------------
                  1          52792
                  6          52793
                  8          52794
                  9          52796
                 11          52797
                 13          52798
                 22          52799
    ```
    
    [图 11-3](histograms.zh.md) 是最高频率直方图中 7 个桶的图形化说明。图中的值以硬币表示。
    
    图 11-3 最高频率直方图
    
    ![alt=图 11-3 的说明如下](.img/tgsql_tgsql_vm_073.png)  
    [“图 11-3 最高频率直方图”的说明](img_text/tgsql_vm_073.zh.md)
    
    如[图 11-3](histograms.zh.md)所示，每个不同的值都有自己的桶，但 `52795` 除外，它因非常见且统计上不显著而被排除在直方图之外。与标准频率直方图一样，端点编号表示值的累积频率。
    

> 另请参阅：
> 
> -   "[频率直方图的条件](histograms.zh.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-CA6A56B9-0540-45E9-B1D7-D78769B7714C) 了解有关 `DBMS_STATS.GATHER_TABLE_STATS` 过程的信息
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-4FF4364B-29D0-4365-AA0F-ABD17CE298EC) 了解有关 `USER_TAB_COL_STATISTICS` 视图的信息
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-582FAF05-FA3B-45D6-BDD3-B35C5E209368) 了解有关 `USER_HISTOGRAMS` 视图的信息
