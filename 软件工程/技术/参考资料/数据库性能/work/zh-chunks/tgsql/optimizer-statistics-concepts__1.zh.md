### 系统统计信息（System Statistics）

系统统计信息（system statistics）描述硬件特性，如 I/O（输入/输出）和 CPU 的性能及利用率。

系统统计信息使查询优化器（query optimizer）在选择执行计划（execution plan）时能够更准确地估算 I/O 和 CPU 成本。更新系统统计信息时，数据库不会使先前已解析（parse）的 SQL 语句失效。数据库使用新的统计信息解析所有新的 SQL 语句。

> 另请参阅：
> 
> -   "[手动收集系统统计信息](gathering-optimizer-statistics.zh.md)"
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TGDBA-GUID-3FEB7C53-D5B3-4540-BD67-8FCBB2917695)

### 用户自定义优化器统计信息（User-Defined Optimizer Statistics）

可扩展优化器（extensible optimizer）使自定义函数和索引的编写者能够创建统计信息收集、选择率（selectivity）和成本函数。

优化器成本模型经过扩展，可集成用户提供的信息来评估 CPU 和 I/O 成本。统计信息类型（statistics type）充当影响执行计划选择的自定义函数的接口。然而，要使用统计信息类型，优化器需要一种机制将该类型绑定到数据库对象（如列、独立函数、对象类型、索引、索引类型（indextype）或包）。SQL 语句 [`ASSOCIATE STATISTICS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF01106) 允许进行这种绑定。

用户自定义统计信息的函数适用于使用标准 SQL 数据类型和对象类型的列，以及域索引（domain index）。当您将统计信息类型与列或域索引关联时，每当 `DBMS_STATS` 收集统计信息时，数据库都会调用统计信息类型中的统计信息收集方法。

> 另请参阅：
> 
> "[收集模式和表统计信息](gathering-optimizer-statistics.zh.md)"

## 数据库如何收集优化器统计信息

Oracle Database 提供了多种收集统计信息的机制。

### DBMS\_STATS 包

`DBMS_STATS` PL/SQL 包负责收集和管理优化器统计信息。

使用此包，您可以控制收集统计信息的内容和方式，包括并行度（degree of parallelism）、采样方法以及分区表（partitioned table）中统计信息收集的粒度。

> 注意：
> 
> 请勿使用 `ANALYZE` 语句的 `COMPUTE` 和 `ESTIMATE` 子句来收集优化器统计信息。这些子句已被弃用。请改用 `DBMS_STATS`。

使用 `DBMS_STATS` 包收集的统计信息是生成准确执行计划所必需的。例如，由 `DBMS_STATS` 收集的表统计信息包括行数、块数和平均行长。

默认情况下，Oracle Database 使用[自动优化器统计信息收集](glossary.zh.md)。在这种情况下，数据库会自动运行 `DBMS_STATS`，为所有统计信息缺失或过期的模式对象（schema objects）收集优化器统计信息。该过程消除了许多与管理优化器相关的手动任务，并显著降低了因统计信息缺失或过期而生成次优执行计划的风险。您还可以通过手动执行 `DBMS_STATS` 来更新和管理优化器统计信息。

Oracle Database 19c 引入了高频自动优化器统计信息收集。此轻量级任务会定期为过期对象收集统计信息。默认间隔为 15 分钟。与自动统计信息收集作业不同，高频任务不执行诸如清除不存在对象的统计信息或调用优化器统计信息顾问（Optimizer Statistics Advisor）等操作。您可以使用 `DBMS_STATS.SET_GLOBAL_PREFS` 过程为高频任务设置首选项，并使用 `DBA_AUTO_STAT_EXECUTIONS` 查看元数据。

> 另请参阅：
> 
> -   "[配置自动优化器统计信息收集](gathering-optimizer-statistics.zh.md)"
>     
> -   "[手动收集优化器统计信息](gathering-optimizer-statistics.zh.md)"
>     
> -   [Oracle Database Administrator's Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN12331) 以了解有关自动维护任务的更多信息
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS059) 以了解 `DBMS_STATS`

### 补充动态统计信息（Supplemental Dynamic Statistics）

默认情况下，当优化器统计信息缺失、过期或不足时，数据库会在解析期间自动收集动态统计信息（dynamic statistics）。数据库使用递归 SQL（recursive SQL）扫描表块的一小部分随机样本。

> 注意：
> 
> 动态统计信息是对统计信息的补充，而非替代。

动态统计信息补充优化器统计信息，如表和索引的块数、表和连接的基数（cardinality，估算的行数）、连接列统计信息以及 `GROUP BY` 统计信息。这些信息通过更好地估算谓词基数（predicate cardinality）帮助优化器改进执行计划。

在以下情况下，动态统计信息非常有用：

-   由于复杂谓词导致执行计划次优。
    
-   采样时间仅占查询总执行时间的一小部分。
    
-   查询执行多次，因此采样时间被分摊。
    

### 联机统计信息收集（Online Statistics Gathering）

在某些情况下，DDL 和 DML 操作会自动触发联机统计信息收集（online statistics gathering）。

#### 批量加载的联机统计信息收集

在以下类型的批量加载（bulk load）期间，数据库可以自动收集表统计信息：使用直接路径插入（direct path insert）的 `INSERT INTO ... SELECT`，以及 `CREATE TABLE AS SELECT`。

默认情况下，并行插入使用直接路径插入。您可以使用 `/*+APPEND*/` 提示（hint）强制进行直接路径插入。

> 另请参阅：
> 
> [Oracle Database Data Warehousing Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DWHSG8382) 以了解有关批量加载的更多信息

##### 批量加载的联机统计信息收集的目的

数据仓库（data warehouse）应用程序通常会将大量数据加载到数据库中。例如，销售数据仓库可能每天、每周或每月加载数据。

在早于 Oracle Database 12c 的版本中，最佳实践是在批量加载后手动收集统计信息。然而，由于疏忽，或由于等待维护窗口（maintenance window）启动收集，许多应用程序在加载后并未收集统计信息。统计信息缺失是导致次优执行计划的主要原因。

批量加载期间的自动统计信息收集具有以下优点：

-   性能提升
    
    在加载期间收集统计信息可避免为收集表统计信息而额外进行表扫描。
    
-   可管理性提升
    
    批量加载后无需用户干预即可收集统计信息。
    

##### 向分区表插入期间的全局统计信息

向分区表插入行时，数据库会在插入期间收集全局统计信息（global statistics）。

例如，如果 `sales` 是分区表，并且您运行 `INSERT INTO sales SELECT`，则数据库会收集全局统计信息。但是，数据库不会收集分区级统计信息。

假设另一种情况：您使用分区扩展语法（partition-extended syntax）将行插入特定的分区或子分区。数据库会在插入期间收集该分区的统计信息。但是，数据库不会收集全局统计信息。

假设您运行 `INSERT INTO sales PARTITION (sales_q4_2000) SELECT`。数据库会在插入期间收集统计信息。如果为 `sales` 启用了 `INCREMENTAL` 首选项，则数据库还会为 `sales_q4_2000` 收集[概要（synopsis）](glossary.zh.md)。插入后统计信息立即可用。但是，如果您回滚事务，则数据库会自动删除在批量加载期间收集的统计信息。

> 另请参阅：
> 
> -   "[增量统计信息维护注意事项](gathering-optimizer-statistics.zh.md)"
>     
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF01604) 了解 `INSERT` 的语法和语义

##### 批量加载后的直方图创建

收集联机统计信息后，数据库不会自动创建直方图（histogram）。

如果需要直方图，则 Oracle 建议在批量加载后运行带有 `options=>GATHER AUTO` 的 `DBMS_STATS.GATHER_TABLE_STATS`。例如，以下程序为 `myt` 表收集统计信息：

```
EXEC DBMS_STATS.GATHER_TABLE_STATS(user, 'MYT', options=>'GATHER AUTO');
```

前面的 PL/SQL 程序仅收集缺失或过期的统计信息。数据库不会收集在批量加载期间已收集的表和基本列统计信息。

> 注意：
> 
> 您可以在计划批量加载的表上将表首选项 `options` 设置为 `GATHER AUTO`。这样，在运行 `GATHER_TABLE_STATS` 时就无需显式设置 `options` 参数。

> 另请参阅：
> 
> -   "[收集模式和表统计信息](gathering-optimizer-statistics.zh.md)"
>     
> -   [Oracle Database Data Warehousing Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DWHSG-GUID-0C48B004-54C8-48A3-BBF8-6C69BB19F15E) 以了解有关批量加载的更多信息

##### 批量加载的联机统计信息收集限制

在某些情况下，批量加载不会自动收集优化器统计信息。

具体而言，当目标表、分区或子分区满足以下任一条件时，批量加载不会自动收集统计信息：

-   对象包含数据。仅当对象为空时，批量加载才会自动收集联机统计信息。
    
-   对象位于 Oracle 拥有的模式（如 `SYS`）中。
    
-   对象是以下类型的表之一：嵌套表（nested table）、索引组织表（index-organized table，IOT）、外部表（external table）或定义为 `ON COMMIT DELETE ROWS` 的全局临时表（global temporary table）。
    
    > 注意：
    > 
    > 数据库确实会为[混合分区表](glossary.zh.md)的内部分区自动收集联机统计信息。
    
-   对象的 `PUBLISH` 首选项设置为 `FALSE`。
    
-   对象的统计信息被锁定。
    
-   对象是使用多表 `INSERT` 语句加载的。
    

> 另请参阅：
> 
> -   "[收集模式和表统计信息](gathering-optimizer-statistics.zh.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-CDAA4742-5398-4A64-B871-E39F38D0021F) 以了解有关 `DBMS_STATS.SET_TABLE_PREFS` 的更多信息

##### 批量加载的联机统计信息收集的用户界面

默认情况下，数据库在批量加载期间收集统计信息。

您可以使用 `GATHER_OPTIMIZER_STATISTICS` 提示在语句级别启用此功能。您可以使用 `NO_GATHER_OPTIMIZER_STATISTICS` 提示在语句级别禁用此功能。例如，以下语句禁用批量加载的联机统计信息收集：

```
CREATE TABLE employees2 AS
  SELECT /*+NO_GATHER_OPTIMIZER_STATISTICS*/ * FROM employees
```

> 另请参阅：
> 
> [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF56406) 以了解 `GATHER_OPTIMIZER_STATISTICS` 和 `NO_GATHER_OPTIMIZER_STATISTICS` 提示

#### 分区维护操作的联机统计信息收集

Oracle Database 在特定分区维护操作（partition maintenance operations）期间提供类似的联机统计信息支持。

对于 `MOVE`、`COALESCE` 和 `MERGE`，数据库按如下方式维护全局和分区级统计信息：

-   如果分区使用增量或非增量统计信息，则数据库会直接更新全局表统计信息中的 `BLOCKS` 值。请注意，此更新不是统计信息收集操作。
    
-   数据库为生成的分区生成新的统计信息。如果启用了增量统计信息，则数据库会维护分区概要（synopses）。
    

对于 `TRUNCATE` 或 `DROP PARTITION`，数据库会更新全局表统计信息中的 `BLOCKS` 和 `NUM_ROWS` 值。此更新不需要执行统计信息收集操作。无论使用增量还是非增量统计信息，都会进行统计信息更新。

> 注意：
> 
> 对于具有多个目标段的维护操作，数据库不会维护分区级统计信息。

> 另请参阅：
> 
> [Oracle Database VLDB and Partitioning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-A226B597-BCF1-49E2-8284-739A99D3F9ED) 以了解有关分区维护操作的更多信息

#### 实时统计信息（Real-Time Statistics）

Oracle Database 可以在常规 DML（conventional DML）操作期间自动收集实时统计信息（real-time statistics）。

> 另请参阅：
> 
> [Oracle Database Licensing Information User Manual](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DBLIC-GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87) 了解不同版本和服务支持哪些功能的详细信息

##### 实时统计信息的目的

联机统计信息（无论是针对批量加载还是常规 DML）旨在降低优化器被过期统计信息误导的可能性。

Oracle Database 12c 引入了针对 `CREATE TABLE AS SELECT` 语句和直接路径插入的联机统计信息收集。Oracle Database 19c 引入了实时统计信息，将联机支持扩展到常规 DML 语句。由于统计信息可能会在两次 `DBMS_STATS` 作业之间过期，实时统计信息有助于优化器生成更优的执行计划。

批量加载操作会收集所有必要的统计信息，而实时统计信息是对传统统计信息的补充而非替代。因此，您必须继续使用 `DBMS_STATS` 定期收集统计信息，最好使用 AutoTask 作业。

##### 实时统计信息的工作原理

当 DML 操作正在修改某个表时，Oracle Database 会动态计算最关键统计信息的值。

考虑这样一种场景：某个事务正在向 `oe.orders` 表添加数万行数据。实时统计信息会在行插入过程中跟踪不断增长的行数。如果优化器对新查询执行硬解析（hard parse），则优化器可以使用实时统计信息获得更准确的成本估算。

##### 实时统计信息的用户界面

您可以通过 PL/SQL 包、数据字典（data dictionary）视图和提示来管理和访问实时统计信息。

OPTIMIZER\_REAL\_TIME\_STATISTICS 初始化参数

当 `OPTIMIZER_REAL_TIME_STATISTICS` 初始化参数设置为 `TRUE` 时，Oracle Database 会在常规 DML 操作期间自动收集实时统计信息。默认设置为 `FALSE`，表示禁用实时统计信息。

DBMS\_STATS

默认情况下，`DBMS_STATS` 子程序包含实时统计信息。您也可以指定参数以仅包含这些统计信息。

表 10-3 实时统计信息子程序

| 子程序 | 说明 |
| --- | --- |
| `EXPORT_TABLE_STATS` 和 `EXPORT_SCHEMA_STATS` | 这些子程序使您能够导出统计信息。默认情况下，`stat_category` 参数包含实时统计信息。`REALTIME_STATS` 值仅指定实时统计信息。 |
| `IMPORT_TABLE_STATS` 和 `IMPORT_SCHEMA_STATS` | 这些子程序使您能够导入统计信息。默认情况下，`stat_category` 参数包含实时统计信息。`REALTIME_STATS` 值仅指定实时统计信息。 |
| `DELETE_TABLE_STATS` 和 `DELETE_SCHEMA_STATS` | 这些子程序使您能够删除统计信息。默认情况下，`stat_category` 参数包含实时统计信息。`REALTIME_STATS` 值仅指定实时统计信息。 |
| `DIFF_TABLE_STATS_IN_STATTAB` | 此函数比较来自两个来源的表统计信息。统计信息始终包含实时统计信息。 |
| `DIFF_TABLE_STATS_IN_HISTORY` | 此函数比较某个表在两个指定时间点的统计信息。统计信息始终包含实时统计信息。 |

视图

如果实时统计信息可用，则您可以使用下表中的视图访问它们。请注意，不支持分区级统计信息，因此只有表级视图会显示实时统计信息。`DBA_*` 视图具有对应的 `ALL_*` 和 `USER_*` 版本。

表 10-4 实时统计信息视图

| 视图 | 说明 |
| --- | --- |
| `DBA_TAB_COL_STATISTICS` | 此视图显示从 `DBA_TAB_COLUMNS` 提取的列统计信息和直方图信息。实时统计信息通过 `NOTES` 列中的 `STATS_ON_CONVENTIONAL_DML` 和 `SCOPE` 列中的 `SHARED` 表示。 |
| `DBA_TAB_STATISTICS` | 此视图显示当前用户可访问的表的优化器统计信息。实时统计信息通过 `NOTES` 列中的 `STATS_ON_CONVENTIONAL_DML` 和 `SCOPE` 列中的 `SHARED` 表示。 |

提示

`NO_GATHER_OPTIMIZER_STATISTICS` 提示可阻止收集实时统计信息。

> 另请参阅：
> 
> -   "[导入和导出优化器统计信息](transporting-optimizer-statistics.zh.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-B930CE9B-7461-4691-8AA9-7E424C3C2C8C) 以了解 `DBMS_STATS` 子程序
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-40AC6263-089D-4471-B2E2-EBCA15BC4C65) 以了解 `ALL_TAB_COL_STATISTICS` 视图
>     
> -   [Oracle Database Licensing Information User Manual](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DBLIC-GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87) 了解不同版本和服务是否支持实时统计信息功能的详细信息

##### 实时统计信息：示例

在此示例中，常规 `INSERT` 语句触发实时统计信息的收集。

此示例假定已向 `sh` 用户授予 DBA 角色，并且您已以 `sh` 身份登录数据库。请执行以下步骤：

1.  为 `sales` 表收集统计信息：
    
    ```
    BEGIN
     DBMS_STATS.GATHER_TABLE_STATS('SH', 'SALES', METHOD_OPT=>'FOR ALL COLUMNS SIZE 2');
    END;
    /
    ```
    
2.  查询 `sales` 的列级统计信息：
    
    ```
    SET PAGESIZE 5000
    SET LINESIZE 200
    COL COLUMN_NAME FORMAT a13 
    COL LOW_VALUE FORMAT a14
    COL HIGH_VALUE FORMAT a14
    COL NOTES FORMAT a5
    COL PARTITION_NAME FORMAT a13
    
    SELECT COLUMN_NAME, LOW_VALUE, HIGH_VALUE, SAMPLE_SIZE, NOTES
    FROM   USER_TAB_COL_STATISTICS
    WHERE  TABLE_NAME = 'SALES'
    ORDER BY 1, 5;
    ```
    
    `Notes` 字段为空，表示尚未收集实时统计信息：
    
    ```
    COLUMN_NAME   LOW_VALUE      HIGH_VALUE     SAMPLE_SIZE NOTES
    ------------- -------------- -------------- ----------- -----
    AMOUNT_SOLD   C10729         C2125349              5594
    CHANNEL_ID    C103           C10A                918843
    CUST_ID       C103           C30B0B                5595
    PROD_ID       C10E           C20231                5593
    PROMO_ID      C122           C20A64              918843
    QUANTITY_SOLD C102           C102                  5593
    TIME_ID       77C60101010101 78650C1F010101        5593
    
    7 rows selected.
    ```
    
3.  查询 `sales` 的表级统计信息：
    
    ```
    SELECT NVL(PARTITION_NAME, 'GLOBAL') PARTITION_NAME, NUM_ROWS, BLOCKS, NOTES 
    FROM   USER_TAB_STATISTICS
    WHERE  TABLE_NAME = 'SALES'
    ORDER BY 1, 4;
    ```
    
    `Notes` 字段为空，表示尚未收集实时统计信息：
    
    ```
    PARTITION_NAM   NUM_ROWS     BLOCKS NOTES
    ------------- ---------- ---------- -----
    GLOBAL            918843       3315
    SALES_1995             0          0
    SALES_1996             0          0
    SALES_H1_1997          0          0
    SALES_H2_1997          0          0
    SALES_Q1_1998      43687        162
    SALES_Q1_1999      64186        227
    SALES_Q1_2000      62197        222
    SALES_Q1_2001      60608        222
    SALES_Q1_2002          0          0
    SALES_Q1_2003          0          0
    SALES_Q2_1998      35758        132
    SALES_Q2_1999      54233        187
    SALES_Q2_2000      55515        197
    SALES_Q2_2001      63292        227
    SALES_Q2_2002          0          0
    SALES_Q2_2003          0          0
    SALES_Q3_1998      50515        182
    SALES_Q3_1999      67138        232
    SALES_Q3_2000      58950        212
    SALES_Q3_2001      65769        242
    SALES_Q3_2002          0          0
    SALES_Q3_2003          0          0
    SALES_Q4_1998      48874        192
    SALES_Q4_1999      62388        217
    SALES_Q4_2000      55984        202
    SALES_Q4_2001      69749        260
    SALES_Q4_2002          0          0
    SALES_Q4_2003          0          0
    
    29 rows selected.
    ```
    
4.  使用常规 `INSERT` 语句将 918,843 行加载到 `sales` 中：
    
    ```
    INSERT INTO sales(prod_id, cust_id, time_id, channel_id, promo_id, 
                      quantity_sold, amount_sold)
      SELECT prod_id, cust_id, time_id, channel_id, promo_id, 
             quantity_sold * 2, amount_sold * 2 
      FROM   sales;
    COMMIT;
    ```
    
5.  从游标获取执行计划：
    
    ```
    SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR(format=>'TYPICAL'));
    ```
    
    该计划在第 1 步显示 `LOAD TABLE CONVENTIONAL`，在第 2 步显示 `OPTIMIZER STATISTICS GATHERING`，这意味着数据库在常规插入期间收集了实时统计信息：
    
    ```
    ---------------------------------------------------------------------------------------
    |Id| Operation                        | Name|Rows|Bytes|Cost (%CPU)|Time| Pstart|Pstop|
    ---------------------------------------------------------------------------------------
    | 0| INSERT STATEMENT                 |     |    |     |910 (100)|        |     |     |
    | 1|  LOAD TABLE CONVENTIONAL         |SALES|    |     |         |        |     |     |
    | 2|   OPTIMIZER STATISTICS GATHERING |     |918K|  25M|910   (2)|00:00:01|     |     |
    | 3|    PARTITION RANGE ALL           |     |918K|  25M|910   (2)|00:00:01|   1 |  28 |
    | 4|     TABLE ACCESS FULL            |SALES|918K|  25M|910   (2)|00:00:01|   1 |  28 |
    ---------------------------------------------------------------------------------------
    ```
    
6.  查询 `sales` 的列级统计信息。
    
    ```
    SET PAGESIZE 5000
    SET LINESIZE 200
    COL COLUMN_NAME FORMAT a13 
    COL LOW_VALUE FORMAT a14
    COL HIGH_VALUE FORMAT a14
    COL NOTES FORMAT a25
    COL PARTITION_NAME FORMAT a13
    
    SELECT COLUMN_NAME, LOW_VALUE, HIGH_VALUE, SAMPLE_SIZE, NOTES
    FROM   USER_TAB_COL_STATISTICS
    WHERE  TABLE_NAME = 'SALES'
    ORDER BY 1, 5;
    ```
    
    现在 `Notes` 字段显示 `STATS_ON_CONVENTIONAL_DML`，表示数据库在插入期间收集了实时统计信息：
    
    ```
    COLUMN_NAME   LOW_VALUE      HIGH_VALUE     SAMPLE_SIZE NOTES
    ------------- -------------- -------------- ----------- -------------------------
    AMOUNT_SOLD   C10729         C224422D              9073 STATS_ON_CONVENTIONAL_DML
    AMOUNT_SOLD   C10729         C2125349              5702
    CHANNEL_ID    C103           C10A                  9073 STATS_ON_CONVENTIONAL_DML
    CHANNEL_ID    C103           C10A                918843
    CUST_ID       C103           C30B0B                9073 STATS_ON_CONVENTIONAL_DML
    CUST_ID       C103           C30B0B                5702
    PROD_ID       C10E           C20231                9073 STATS_ON_CONVENTIONAL_DML
    PROD_ID       C10E           C20231                5701
    PROMO_ID      C122           C20A64                9073 STATS_ON_CONVENTIONAL_DML
    PROMO_ID      C122           C20A64              918843
    QUANTITY_SOLD C102           C103                  9073 STATS_ON_CONVENTIONAL_DML
    QUANTITY_SOLD C102           C102                  5701
    TIME_ID       77C60101010101 78650C1F010101        9073 STATS_ON_CONVENTIONAL_DML
    TIME_ID       77C60101010101 78650C1F010101        5701
    ```
    
    样本大小为 9073，约占所插入 918,843 行的 1%。在 `QUANTITY_SOLD` 和 `AMOUNT_SOLD` 中，高值和低值结合了手动收集的统计信息和实时统计信息。
    
7.  强制数据库将优化器统计信息写入数据字典。
    
    ```
    EXEC DBMS_STATS.FLUSH_DATABASE_MONITORING_INFO;
    ```
    
8.  查询 `sales` 的表级统计信息。
    
    ```
    SELECT NVL(PARTITION_NAME, 'GLOBAL') PARTITION_NAME, NUM_ROWS, BLOCKS, NOTES 
    FROM   USER_TAB_STATISTICS
    WHERE  TABLE_NAME = 'SALES'
    ORDER BY 1, 4;
    ```
    
    `Notes` 字段显示已在全局级别收集实时统计信息，行数显示为 1,837,686：
    
    ```
    PARTITION_NAM   NUM_ROWS     BLOCKS NOTES
    ------------- ---------- ---------- -------------------------
    GLOBAL           1837686       3315 STATS_ON_CONVENTIONAL_DML
    GLOBAL            918843       3315
    SALES_1995             0          0
    SALES_1996             0          0
    SALES_H1_1997          0          0
    SALES_H2_1997          0          0
    SALES_Q1_1998      43687        162
    SALES_Q1_1999      64186        227
    SALES_Q1_2000      62197        222
    SALES_Q1_2001      60608        222
    SALES_Q1_2002          0          0
    SALES_Q1_2003          0          0
    SALES_Q2_1998      35758        132
    SALES_Q2_1999      54233        187
    SALES_Q2_2000      55515        197
    SALES_Q2_2001      63292        227
    SALES_Q2_2002          0          0
    SALES_Q2_2003          0          0
    SALES_Q3_1998      50515        182
    SALES_Q3_1999      67138        232
    SALES_Q3_2000      58950        212
    SALES_Q3_2001      65769        242
    SALES_Q3_2002          0          0
    SALES_Q3_2003          0          0
    SALES_Q4_1998      48874        192
    SALES_Q4_1999      62388        217
    SALES_Q4_2000      55984        202
    SALES_Q4_2001      69749        260
    SALES_Q4_2002          0          0
    SALES_Q4_2003          0          0
    ```
    
9.  查询 `quantity_sold` 列：
    
    ```
    SELECT COUNT(*) FROM sales WHERE quantity_sold > 50;
    ```
    
10.  从游标获取执行计划：
     
     ```
     SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR(format=>'TYPICAL'));
     ```
     
     `Note` 字段显示该查询使用了实时统计信息。
     
     ```
     Plan hash value: 3519235612
     
     ------------------------------------------------------------------------
     |Id| Operation           |Name|Rows|Bytes|Cost (%CPU)|Time|Pstart|Pstop|
     ------------------------------------------------------------------------
     | 0| SELECT STATEMENT     |       |    |   |921 (100)|        |   |    |
     | 1|  SORT AGGREGATE      |       |   1|  3|         |        |   |    |
     | 2|   PARTITION RANGE ALL|       |   1|  3|921   (3)|00:00:01| 1 | 28 |
     |*3|    TABLE ACCESS FULL | SALES |   1|  3|921   (3)|00:00:01| 1 | 28 |
     ------------------------------------------------------------------------
     
     Predicate Information (identified by operation id):
     ---------------------------------------------------
     
        3 - filter("QUANTITY_SOLD">50)
     
     Note
     -----
        - dynamic statistics used: stats for conventional DML
     ```
     

> 另请参阅：
> 
> Oracle Database Reference，了解 [`USER_TAB_COL_STATISTICS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-4FF4364B-29D0-4365-AA0F-ABD17CE298EC) 和 [`USER_TAB_STATISTICS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-736A4F76-14F0-4CDD-93A0-33B59B103A0B)。
