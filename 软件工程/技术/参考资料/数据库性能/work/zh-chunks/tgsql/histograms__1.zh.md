## 高度平衡直方图（旧版）

在旧版高度平衡直方图（height-balanced histogram）中，列值被划分到各个桶（bucket）中，使每个桶包含大约相同数量的行。

例如，如果您有 99 枚硬币要分配到 4 个桶中，那么每个桶大约包含 25 枚硬币。直方图显示端点（endpoint）落在值范围中的位置。

### 高度平衡直方图的条件

在 Oracle Database 12c 之前，当 NDV（不同值个数）大于 n 时，数据库会创建高度平衡直方图。这种类型的直方图适用于范围谓词（range predicate），以及对至少作为两个桶端点出现的值执行的等值谓词（equality predicate）。

如"[Oracle Database 如何选择直方图类型](histograms.zh.md)"中的逻辑示意图所示，当满足以下条件时，数据库会创建高度平衡直方图：

-   NDV 大于 n，其中 n 是直方图桶数（默认值为 `254`）。
    
-   `DBMS_STATS` 统计信息收集过程中的 `estimate_percent` 参数未设置为 `AUTO_SAMPLE_SIZE`。
    

由此可见，如果 Oracle Database 12c 创建新的直方图，并且采样百分比为 `AUTO_SAMPLE_SIZE`，那么这些直方图将是最高频率直方图（top frequency histogram）或混合直方图，而不会是高度平衡直方图。

如果您将 Oracle Database 11g 升级到 Oracle Database 12c，那么在升级之前创建的任何基于高度的直方图仍会继续使用。但是，如果您刷新创建了直方图的表上的统计信息，那么数据库将替换此表上现有的高度平衡直方图。替换直方图的类型取决于 NDV 和以下条件：

-   如果采样百分比为 `AUTO_SAMPLE_SIZE`，那么数据库将创建混合直方图或频率直方图（frequency histogram）。
    
-   如果采样百分比不是 `AUTO_SAMPLE_SIZE`，那么数据库将创建高度平衡直方图或频率直方图。
    

### 生成高度平衡直方图

此场景说明了如何使用示例模式（sample schemas）生成高度平衡直方图。

假设

此场景假定您希望在 `sh.countries.country_subregion_id` 列上生成高度平衡直方图。此表有 23 行。

以下查询显示 `country_subregion_id` 列包含 8 个分布不均匀的不同值（包括示例输出）：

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

要生成高度平衡直方图：

1.  为 `sh.countries` 和 `country_subregion_id` 列收集统计信息，指定的桶数要少于不同值数。
    
    > 注：
    > 
    > 要模拟 Oracle Database 11g 的行为（这是创建基于高度的直方图所必需的），请将 `estimate_percent` 设置为非默认值。如果您指定非默认百分比，那么数据库将创建频率直方图或高度平衡直方图。
    
    例如，输入以下命令：
    
    ```
    BEGIN  DBMS_STATS.GATHER_TABLE_STATS ( 
        ownname          => 'SH'
    ,   tabname          => 'COUNTRIES'
    ,   method_opt       => 'FOR COLUMNS COUNTRY_SUBREGION_ID SIZE 7'
    ,   estimate_percent => 100 
    );
    END;
    ```
    
2.  查询 `country_subregion_id` 列的直方图信息。
    
    例如，使用以下查询（包括示例输出）：
    
    ```
    SELECT TABLE_NAME, COLUMN_NAME, NUM_DISTINCT, HISTOGRAM
    FROM   USER_TAB_COL_STATISTICS
    WHERE  TABLE_NAME='COUNTRIES'
    AND    COLUMN_NAME='COUNTRY_SUBREGION_ID';
     
    TABLE_NAME COLUMN_NAME          NUM_DISTINCT HISTOGRAM
    ---------- -------------------- ------------ ---------------
    COUNTRIES  COUNTRY_SUBREGION_ID            8 HEIGHT BALANCED
    ```
    
    优化器（optimizer）选择高度平衡直方图，因为不同值数（8）大于桶数（7），并且 `estimate_percent` 值为非默认值。
    
3.  查询每个不同值占用的行数。
    
    例如，使用以下查询（包括示例输出）：
    
    ```
    SELECT COUNT(country_subregion_id) AS NUM_OF_ROWS, country_subregion_id 
    FROM   countries 
    GROUP BY country_subregion_id 
    ORDER BY 2;
     
    NUM_OF_ROWS COUNTRY_SUBREGION_ID
    ----------- --------------------
              1                52792
              5                52793
              2                52794
              1                52795
              1                52796
              2                52797
              2                52798
              9                52799
    ```
    
4.  查询 `country_subregion_id` 列的端点编号和端点值。
    
    例如，使用以下查询（包括示例输出）：
    
    ```
    SELECT ENDPOINT_NUMBER, ENDPOINT_VALUE
    FROM   USER_HISTOGRAMS
    WHERE  TABLE_NAME='COUNTRIES'
    AND    COLUMN_NAME='COUNTRY_SUBREGION_ID';
     
    ENDPOINT_NUMBER ENDPOINT_VALUE
    --------------- --------------
                  0          52792
                  2          52793
                  3          52795
                  4          52798
                  7          52799
    ```
    
    下图表示高度平衡直方图。图中的值以硬币表示。
    
    图 11-4 高度平衡直方图
    
    ![alt=图 11-4 的说明如下](.img/tgsql_tgsql_vm_071.png)  
    ["图 11-4 高度平衡直方图"的说明](img_text/tgsql_vm_071.zh.md)
    
    桶编号与端点编号相同。优化器将每个桶中最后一行的值记录为端点值，然后进行检查，以确保最小值是第一个桶的端点值，最大值是最后一个桶的端点值。在本示例中，优化器添加桶 `0`，以便最小值 `52792` 成为某个桶的端点。
    
    优化器必须将 23 行均匀分布到指定的 7 个直方图桶中，因此每个桶大约包含 3 行。但是，优化器会压缩具有相同端点的桶。因此，优化器不是让桶 `1` 包含值 `52793` 的 2 个实例、桶 `2` 包含值 `52793` 的 3 个实例，而是将值 `52793` 的所有 5 个实例放入桶 `2`。同样，优化器不是让桶 `5`、`6` 和 `7` 各包含 3 个值（每个桶的端点均为 `52799`），而是将值 `52799` 的所有 9 个实例放入桶 `7`。
    
    在本示例中，桶 `3` 和 `4` 包含非常见值，因为当前端点编号与前一个端点编号之间的差值为 1。优化器基于密度（density）计算这些值的基数（cardinality）。其余桶包含常见值。优化器基于端点编号计算这些值的基数。
    

> 另请参阅：
> 
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-CA6A56B9-0540-45E9-B1D7-D78769B7714C) 以了解 `DBMS_STATS.GATHER_TABLE_STATS` 过程
>     
> -   Oracle Database 参考 以了解 [`USER_TAB_COL_STATISTICS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-4FF4364B-29D0-4365-AA0F-ABD17CE298EC) 和 [`USER_HISTOGRAMS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-582FAF05-FA3B-45D6-BDD3-B35C5E209368) 视图

## 混合直方图

**混合直方图（hybrid histogram）** 结合了基于高度的直方图和频率直方图的特性。这种"两全其美"的方法使优化器能够在某些情况下获得更好的选择率（selectivity）估计。

基于高度的直方图有时会对几乎常见的值产生不准确的估计。例如，一个值仅作为一个桶的端点值出现，但几乎占据两个桶，这样的值不被视为常见值。

为了解决此问题，混合直方图对值进行分布，使任何值都不占用超过一个桶，然后在直方图中为每个端点（桶）存储[端点重复次数](glossary.zh.md)（endpoint repeat count）值，该值表示端点值重复的次数。通过使用重复次数，优化器可以获得对几乎常见值的准确估计。

### 端点重复次数的工作原理

将硬币分布到桶中的类比可说明端点重复次数的工作原理。

下图说明了按从低到高排序值的 `coins` 列。

图 11-5 硬币

![alt=图 11-5 的说明如下](.img/tgsql_tgsql_vm_053.png)  
["图 11-5 硬币"的说明](img_text/tgsql_vm_053.zh.md)

您为此表收集统计信息，将 `DBMS_STATS.GATHER_TABLE_STATS` 的 `method_opt` 参数设置为 `FOR ALL COLUMNS SIZE 3`。在这种情况下，优化器首先将 `coins` 列中的值分组到三个桶中，如下图中所示。

图 11-6 值的初始分布

![alt=图 11-6 的说明如下](.img/tgsql_tgsql_vm_054.png)  
["图 11-6 值的初始分布"的说明](img_text/tgsql_vm_054.zh.md)

如果桶边界将一个值拆分，使该值的一些实例位于一个桶中，而另一些实例位于另一个桶中，那么优化器会将桶边界（以及其后所有其他桶边界）向前移动，以包含该值的所有实例。例如，优化器移动值 `5`，使其现在完全位于第一个桶中，而值 `25` 现在完全位于第二个桶中。

图 11-7 值的重新分布

![alt=图 11-7 的说明如下](.img/tgsql_tgsql_vm_055.png)  
["图 11-7 值的重新分布"的说明](img_text/tgsql_vm_055.zh.md)

端点重复次数度量相应桶端点（即右桶边界处的值）重复自身的次数。例如，在第一个桶中，值 `5` 重复了 3 次，因此端点重复次数为 `3`。

图 11-8 端点重复次数

![alt=图 11-8 的说明如下](.img/tgsql_tgsql_vm_056.png)  
["图 11-8 端点重复次数"的说明](img_text/tgsql_vm_056.zh.md)

高度平衡直方图存储的信息不如混合直方图多。通过使用重复次数，优化器可以准确确定端点值存在的实例数。例如，优化器知道值 `5` 出现 3 次、值 `25` 出现 4 次、值 `100` 出现 2 次。此频率信息有助于优化器生成更好的基数估计。

### 混合直方图的条件

与最高频率直方图相比，混合直方图的唯一区分条件是：前 n 个最频繁值小于内部阈值 p。

如"[Oracle Database 如何选择直方图类型](histograms.zh.md)"中的逻辑示意图所示，当满足以下条件时，数据库会创建混合直方图：

-   NDV 大于 n，其中 n 是直方图桶数（默认值为 `254`）。
    
-   最高频率直方图的条件不适用。
    
    换一种说法，即前 n 个最频繁值所占行的百分比小于阈值 p，其中 p 为 `(1-(1/``n``))*100`。
    
-   `DBMS_STATS` 统计信息收集过程中的 `estimate_percent` 参数设置为 `AUTO_SAMPLE_SIZE`。
    
    如果用户指定自己的百分比，那么数据库将创建频率直方图或高度平衡直方图。
    

> 另请参阅：
> 
> -   "[最高频率直方图的条件](histograms.zh.md)。"
>     
> -   "[高度平衡直方图（旧版）](histograms.zh.md)"
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-CA6A56B9-0540-45E9-B1D7-D78769B7714C) 以了解有关 `estimate_percent` 参数的更多信息

### 生成混合直方图

此场景说明了如何使用示例模式生成混合直方图。

假设

此场景假定您希望在 `sh.products.prod_subcategory_id` 列上生成混合直方图。此表有 72 行。`prod_subcategory_id` 列包含 22 个不同值。

要生成混合直方图：

1.  为 `sh.products` 和 `prod_subcategory_id` 列收集统计信息，指定 10 个桶。
    
    例如，输入以下命令：
    
    ```
    BEGIN  DBMS_STATS.GATHER_TABLE_STATS ( 
        ownname     => 'SH'
    ,   tabname     => 'PRODUCTS'
    ,   method_opt  => 'FOR COLUMNS PROD_SUBCATEGORY_ID SIZE 10'
    );
    END;
    ```
    
2.  查询每个不同值占用的行数。
    
    例如，使用以下查询（包括示例输出）：
    
    ```
    SELECT COUNT(prod_subcategory_id) AS NUM_OF_ROWS, prod_subcategory_id
    FROM   products
    GROUP BY prod_subcategory_id
    ORDER BY 1 DESC;
     
    NUM_OF_ROWS PROD_SUBCATEGORY_ID
    ----------- -------------------
              8                2014
              7                2055
              6                2032
              6                2054
              5                2056
              5                2031
              5                2042
              5                2051
              4                2036
              3                2043
              2                2033
              2                2034
              2                2013
              2                2012
              2                2053
              2                2035
              1                2022
              1                2041
              1                2044
              1                2011
              1                2021
              1                2052
     
    22 rows selected.
    ```
    
    该列包含 22 个不同值。由于桶数（10）小于 22，优化器无法创建频率直方图。优化器会同时考虑混合直方图和最高频率直方图。要符合最高频率直方图的条件，前 10 个最频繁值所占行的百分比必须等于或大于阈值 p，其中 p 为 (1-(1/10))\*100，即 90%。但是，在本例中，前 10 个最频繁值占用了 72 行中的 54 行，仅占总数的 75%。因此，由于最高频率直方图的条件不适用，优化器选择混合直方图。
    
3.  查询 `country_subregion_id` 列的直方图信息。
    
    例如，使用以下查询（包括示例输出）：
    
    ```
    SELECT TABLE_NAME, COLUMN_NAME, NUM_DISTINCT, HISTOGRAM
    FROM   USER_TAB_COL_STATISTICS
    WHERE  TABLE_NAME='PRODUCTS'
    AND    COLUMN_NAME='PROD_SUBCATEGORY_ID';

    TABLE_NAME COLUMN_NAME         NUM_DISTINCT HISTOGRAM
    ---------- ------------------- ------------ ---------
    PRODUCTS   PROD_SUBCATEGORY_ID 22           HYBRID
    ```
    
4.  查询 `country_subregion_id` 列的端点编号、端点值和端点重复次数。
    
    例如，使用以下查询（包括示例输出）：
    
    ```
    SELECT ENDPOINT_NUMBER, ENDPOINT_VALUE, ENDPOINT_REPEAT_COUNT
    FROM   USER_HISTOGRAMS
    WHERE  TABLE_NAME='PRODUCTS'
    AND    COLUMN_NAME='PROD_SUBCATEGORY_ID'
    ORDER BY 1;
     
    ENDPOINT_NUMBER ENDPOINT_VALUE ENDPOINT_REPEAT_COUNT
    --------------- -------------- ---------------------
                  1           2011                     1
                 13           2014                     8
                 26           2032                     6
                 36           2036                     4
                 45           2043                     3
                 51           2051                     5
                 52           2052                     1
                 54           2053                     2
                 60           2054                     6
                 72           2056                     5
     
    10 rows selected.
    ```
    
    在基于高度的直方图中，优化器会将 72 行均匀分布到指定的 10 个直方图桶中，使每个桶大约包含 7 行。由于这是混合直方图，优化器对值进行分布，使任何值都不占用超过一个桶。例如，优化器不会将值 `2036` 的一些实例放入一个桶、而将该值的另一些实例放入另一个桶：所有实例都在桶 `36` 中。
    
    端点重复次数显示桶中最高值重复的次数。通过使用这些值的端点编号和重复次数，优化器可以估计基数。例如，桶 `36` 包含值 `2033`、`2034`、`2035` 和 `2036` 的实例。端点值 `2036` 的端点重复次数为 `4`，因此优化器知道该值存在 4 个实例。对于 `2033` 等不是端点的值，优化器使用密度估计基数。
    

> 另请参阅：
> 
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-CA6A56B9-0540-45E9-B1D7-D78769B7714C) 以了解 `DBMS_STATS.GATHER_TABLE_STATS` 过程
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-4FF4364B-29D0-4365-AA0F-ABD17CE298EC) 以了解 `USER_TAB_COL_STATISTICS` 视图
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-582FAF05-FA3B-45D6-BDD3-B35C5E209368) 以了解 `USER_HISTOGRAMS` 视图
