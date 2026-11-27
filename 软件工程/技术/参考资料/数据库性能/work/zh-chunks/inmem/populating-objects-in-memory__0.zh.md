本章介绍如何在 IM 列存储中启用和禁用对象以进行填充（population），包括设置压缩和优先级选项。

本章包含以下主题：

# 4.1 关于手动启用对象以进行内存填充

只有带有 `INMEMORY` 子句的对象才有资格填充到 IM 列存储中。要手动应用此子句，必须使用诸如 `CREATE TABLE` 或 `ALTER TABLE` 之类的 DDL 语句。

## 4.1.1 启用对象以进行内存填充的目的

默认情况下，对象隐式具有 `NO INMEMORY` 属性，这意味着它们没有资格填充到 IM 列存储中。

只有使用 DDL 将对象指定为 `INMEMORY` 时，它们才有资格进行填充。将对象启用为 `INMEMORY` 是指定该对象可以驻留在 IM 列存储中。内存填充（In-Memory population）是一个单独的步骤，发生在数据库从磁盘读取现有行格式数据、将其转换为列格式，然后将其存储在 IM 列存储中时。

填充（population）将磁盘上的现有数据转换为列格式，这与重新填充（repopulation）不同，后者将新数据转换为列格式。由于 IMCU 是只读结构，Oracle Database 不会在行发生变化时填充它们。相反，数据库会在事务日志（transaction journal）中记录行变化，然后作为重新填充的一部分创建新的 IMCU。

**相关主题**

-   [优化 IM 列存储的重新填充](repopulation-and-dml.zh.md)
-   [内存压缩单元（IMCU）](in-memory-column-store-architecture.zh.md)

## 4.1.2 内存填充的工作原理

您可以指定数据库在数据库实例启动时或访问 `INMEMORY` 对象时填充 IM 列存储中的对象。

填充算法也因您使用单实例还是 Oracle RAC 而异。

本节包含以下主题：

### 4.1.2.1 内存填充的优先级

DDL 语句包含一个 `INMEMORY PRIORITY` 子句，可对填充队列提供更多控制。

> 注意：
> 
> `INMEMORY PRIORITY` 子句控制填充的优先级，但不控制填充的速度。

优先级级别设置适用于整个表、分区或子分区，而不适用于不同的列子集。在对象上设置 `INMEMORY` 属性意味着该对象是填充到 IM 列存储中的候选对象。这并不表示数据库会立即填充该对象。

> 注意：
> 
> 如果磁盘上的段为 64 KB 或更小，则不会将其填充到 IM 列存储中。因此，某些已为 IM 列存储启用的小型数据库对象可能不会被填充。

Oracle Database 按如下方式管理优先级：

-   按需填充（On-demand population）
    
    默认情况下，`INMEMORY PRIORITY` 参数设置为 `NONE`。在这种情况下，数据库仅在通过全表扫描访问对象时才填充该对象。如果对象从未被访问，或者仅通过索引扫描或按 rowid 获取的方式被访问，则永远不会发生填充。
    
-   基于优先级的填充（Priority-based population）
    
    当 `PRIORITY` 设置为 `NONE` 以外的值时，Oracle Database 使用内部管理的优先级队列自动填充对象。在这种情况下，全扫描不是填充的必要条件。数据库会执行以下操作：
    
    -   在数据库实例重新启动后自动将列式数据填充到 IM 列存储中
        
    -   根据指定的优先级级别对 `INMEMORY` 对象的填充进行排队
        
        例如，使用 `INMEMORY PRIORITY CRITICAL` 修改的表优先于使用 `INMEMORY PRIORITY HIGH` 修改的表，后者又优先于使用 `INMEMORY PRIORITY LOW` 修改的表。如果 IM 列存储空间不足，则 Oracle Database 在空间可用之前不会填充其他对象。
        
    -   等待 `ALTER TABLE` 或 `ALTER MATERIALIZED VIEW` 语句返回，直到对象的更改记录在 IM 列存储中
        

在段填充到 IM 列存储之后，数据库仅在该段被删除或移动，或该段以 `NO INMEMORY` 属性更新时才会将其逐出。您可以手动或通过 ADO 策略逐出段。

示例 4-1 在 IM 列存储中填充对象

在完成此示例之前，必须为数据库启用 IM 列存储。

1.  以管理员身份登录数据库，然后按如下方式查询 `customers` 表：
    
    ```
    SELECT cust_id, cust_last_name, cust_first_name 
    FROM   sh.customers 
    WHERE  cust_city = 'Hyderabad' 
    AND    cust_income_level LIKE 'C%' 
    AND    cust_year_of_birth > 1960;
    ```
    
2.  显示查询的执行计划：
    
    ```
    SQL> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR(FORMAT=>'+ALLSTATS'));
    SQL_ID  frgk9dbaftmm9, child number 0
    -------------------------------------
    SELECT cust_id, cust_last_name, cust_first_name FROM   sh.customers
    WHERE  cust_city = 'Hyderabad' AND    cust_income_level LIKE 'C%' AND
     cust_year_of_birth > 1960
    
    Plan hash value: 2008213504
    
    -------------------------------------------------------------------------------
    | Id| Operation         | Name      |Starts|E-Rows|A-Rows|   A-Time   |Buffers|
    -------------------------------------------------------------------------------
    |  0| SELECT STATEMENT  |           |     1|      |    6 |00:00:00.01 |   1523|
    |* 1|  TABLE ACCESS FULL| CUSTOMERS |     1|    6 |    6 |00:00:00.01 |   1523|
    -------------------------------------------------------------------------------
    
    Predicate Information (identified by operation id):
    ---------------------------------------------------
    
       1 - filter(("CUST_CITY"='Hyderabad' AND "CUST_YEAR_OF_BIRTH">1960 AND
                  "CUST_INCOME_LEVEL" LIKE 'C%'))
    ```
    
3.  启用 `sh.customers` 表以填充到 IM 列存储中：
    
    ```
    ALTER TABLE sh.customers INMEMORY;
    ```
    
    上述语句使用默认优先级 `NONE`。要填充没有优先级的对象，需要进行全扫描。
    
4.  要确定 `sh.customers` 表中的数据是否已填充到 IM 列存储中，请执行以下查询（包含示例输出）：
    
    ```
    SELECT SEGMENT_NAME, POPULATE_STATUS 
    FROM   V$IM_SEGMENTS 
    WHERE  SEGMENT_NAME = 'CUSTOMERS';
    
    no rows selected
    ```
    
    在这种情况下，IM 列存储中没有填充任何段，因为 `sh.customers` 表尚未被扫描。
    
5.  使用与第 1 步相同的语句查询 `sh.customers`：
    
    ```
    SELECT cust_id, cust_last_name, cust_first_name 
    FROM   sh.customers 
    WHERE  cust_city = 'Hyderabad' 
    AND    cust_income_level LIKE 'C%' 
    AND    cust_year_of_birth > 1960;
    ```
    
6.  查询游标显示数据库执行了全扫描并访问了 IM 列存储：
    
    ```
    SQL> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR(FORMAT=>'+ALLSTATS'));
    SQL_ID  frgk9dbaftmm9, child number 0
    -------------------------------------
    SELECT cust_id, cust_last_name, cust_first_name FROM   sh.customers
    WHERE  cust_city = 'Hyderabad' AND    cust_income_level LIKE 'C%' AND
     cust_year_of_birth > 1960
    
    Plan hash value: 2008213504
    
    ---------------------------------------------------------------------------------
    | Id| Operation           | Name            |Starts|E-Rows|A-Rows|A-Time|Buffers|
    ---------------------------------------------------------------------------------
    |  0| SELECT STATEMENT           |           |    1|     | 6 |00:00:00.02| 1523 |
    |* 1|  TABLE ACCESS INMEMORY FULL| CUSTOMERS |    1|    6| 6 |00:00:00.02| 1523 |
    ---------------------------------------------------------------------------------
    
    Predicate Information (identified by operation id):
    ---------------------------------------------------
    
       1 - inmemory(("CUST_CITY"='Hyderabad' AND "CUST_YEAR_OF_BIRTH">1960 AND
                  "CUST_INCOME_LEVEL" LIKE 'C%'))
           filter(("CUST_CITY"='Hyderabad' AND "CUST_YEAR_OF_BIRTH">1960 AND
                  "CUST_INCOME_LEVEL" LIKE 'C%'))
    ```
    
7.  再次查询 `V$IM_SEGMENTS`（包含示例输出）：
    
    ```
    COL SEGMENT_NAME FORMAT a20
    
    SELECT SEGMENT_NAME, POPULATE_STATUS 
    FROM   V$IM_SEGMENTS 
    WHERE  SEGMENT_NAME = 'CUSTOMERS';
    
    SEGMENT_NAME         POPULATE_STATUS
    -------------------- ---------------
    CUSTOMERS            COMPLETED
    ```
    
    `POPULATE_STATUS` 中的值 `COMPLETED` 表示该表已填充到 IM 列存储中。
    
8.  `DBA_FEATURE_USAGE_STATISTICS` 视图确认数据库使用 IM 列存储来检索结果：
    
    ```
    COL NAME FORMAT a25
    SELECT ul.NAME, ul.DETECTED_USAGES 
    FROM   DBA_FEATURE_USAGE_STATISTICS ul 
    WHERE  ul.VERSION= (SELECT MAX(u2.VERSION) 
                        FROM   DBA_FEATURE_USAGE_STATISTICS u2 
                        WHERE  u2.NAME = ul.NAME 
                        AND    ul.NAME LIKE '%Column Store%');
    
    NAME                      DETECTED_USAGES
    ------------------------- ---------------
    In-Memory Column Store    1
    ```
    


> 另请参阅：
> 
> "[内存对象填充的优先级选项](populating-objects-in-memory.zh.md)"
> 
> 有关 `INMEMORY PRIORITY` 子句的信息，请参阅 [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF01001)

### 4.1.2.2 后台进程如何填充 IMCU

在填充期间，数据库以行格式从磁盘读取数据，旋转（pivot）行以创建列，然后将数据压缩为内存压缩单元（IMCU）。

工作进程（Wnnn）填充 IM 列存储中的数据。每个工作进程处理对象中数据库块的一个子集。填充是一种流式机制，同时压缩数据并将其转换为列格式。

`INMEMORY_MAX_POPULATE_SERVERS` 初始化参数指定用于 IM 列存储填充的工作进程的最大数量。默认情况下，该设置为 `CPU_COUNT` 的一半。请将此参数设置为适合您的环境的值。更多的工作进程会导致更快的填充，但它们会使用更多的 CPU 资源。更少的工作进程会导致更慢的填充，从而降低 CPU 开销。

> 注意：
> 
> 如果 `INMEMORY_MAX_POPULATE_SERVERS` 设置为 `0`，则禁用填充。

> 另请参阅：
> 
> 有关 `INMEMORY_MAX_POPULATE_SERVERS` 初始化参数的更多信息，请参阅 [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN-GUID-3428C0FF-5AA9-491C-908E-F0BD88095A5A)

## 4.1.3 内存对象的控制

使用 DDL 语句中的 `INMEMORY` 子句来指定哪些对象有资格填充到 IM 列存储中。您可以启用表空间、表（内部表和外部表）、分区和物化视图。

本节包含以下主题：

### 4.1.3.1 INMEMORY 子句

`INMEMORY` 是段级属性，而不是列级属性。但是，您可以将 `INMEMORY` 属性应用于特定对象中的列子集。

要启用或禁用对象以用于 IM 列存储，请在针对表空间、表和物化视图的 DDL 语句中指定 `INMEMORY` 子句。`DBA_TABLES` 视图中的 `INMEMORY` 列指示哪些表已设置 `INMEMORY` 属性（`ENABLED`）或未设置（`DISABLED`）。

以下对象没有资格填充到 IM 列存储中：

-   索引
    
-   索引组织表
    
-   哈希簇
    
-   由 `SYS` 用户拥有并存储在 `SYSTEM` 或 `SYSAUX` 表空间中的对象
    

#### 4.1.3.1.1 内存表

要使堆组织表有资格进行填充，请在 `CREATE TABLE` 或 `ALTER TABLE` 语句上指定 `INMEMORY`。

默认情况下，IM 列存储会填充表中的所有非虚拟列。您可以指定内部表的所有列或部分列。例如，您可以将 `oe.product_information` 中的 `weight_class` 和 `catalog_url` 列排除在资格之外。

对于分区表，您可以在 IM 列存储中填充所有分区或部分分区。默认情况下，分区表中的所有分区都继承 `INMEMORY` 属性。对于同时包含内部分区和外部分区的混合分区表，只有内部分区继承 `INMEMORY` 属性。

在 Oracle Exadata 存储服务器上，`CELLMEMORY` 关键字（默认值）使闪存缓存能够以内存格式存储数据。您可以使用 `ALTER TABLE` 选择 `FOR QUERY` 或 `FOR CAPACITY` 压缩。指定 `NO CELLMEMORY` 会禁用闪存缓存中的列式存储。

如果您为 IM 列存储启用了某张表，并且该表包含以下任何类型的列，则这些列将不会填充到 IM 列存储中：

-   行外列（变长数组（varray）、嵌套表列和行外 LOB）
    
    > 注意：
    > 
    > 对于行内 LOB 列，IM 列存储最多分配 4 KB 的连续缓冲区存储空间；当行内 LOB 包含 OSON（二进制 JSON）数据时，最多分配 32 KB。对于行外 LOB，IM 列存储为定位器（locator）最多分配 40 字节，但不存储 LOB 本身。
    
-   使用 `LONG` 或 `LONG RAW` 数据类型的列
    
-   扩展数据类型列
    

示例 4-2 将表指定为 INMEMORY

假设您以用户 `sh` 身份连接到数据库。您使用默认压缩级别 `FOR QUERY LOW` 启用 `customers` 表以填充到 IM 列存储中：

```
SQL> SELECT TABLE_NAME, INMEMORY FROM USER_TABLES WHERE TABLE_NAME = 'CUSTOMERS';

TABLE_NAME INMEMORY
---------- --------
CUSTOMERS  DISABLED

SQL> ALTER TABLE customers INMEMORY;

Table altered.

SQL> SELECT TABLE_NAME, INMEMORY, INMEMORY_COMPRESSION FROM USER_TABLES WHERE TABLE_NAME='CUSTOMERS';

TABLE_NAME INMEMORY INMEMORY_COMPRESS
---------- -------- -----------------
CUSTOMERS  ENABLED  FOR QUERY LOW
```

> 另请参阅：
> 
> -   "[内存压缩](in-memory-column-store-architecture.zh.md)"
>     
> -   "[为数据库启用 IM 列存储](enabling-the-im-column-store.zh.md)"
>     
> -   要了解有关 `ALTER TABLE ... CELLMEMORY` 的更多信息，请参阅 [Oracle Exadata 系统软件用户指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SAGUG-GUID-76E92D13-C65B-4B74-B92D-2AA01D923902)
>     
> -   有关 `CREATE TABLE` 语句的 `INMEMORY` 子句的信息，请参阅 [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF01402)

#### 4.1.3.1.2 内存外部表

要使外部表有资格进行填充，请在 `CREATE TABLE` 或 `ALTER TABLE` 中指定 `EXTERNAL ... INMEMORY` 子句。

内存外部表的用途

内存外部表在以下情况下很有用：

-   必须在短时间内重复扫描且无需在 Oracle Database 中保留的短期数据
    
-   必须与关系数据连接以进行快速分析处理的外部数据
    
-   由 Oracle Database 和外部工具中的分析查询访问、且无需在数据库存储中物化的数据
    

内存外部表的限制

IM 列存储管理与堆组织表相同的外部表数据。例如，全表扫描会将内部表和外部表都填充到 IM 列存储中。外部表支持的所有驱动程序都受内存外部表支持。但是，请注意以下差异：

-   外部表的某些 `INMEMORY` 子句无效，包括列子句、分布子句和优先级子句。
    
-   内存优化算术（In-Memory Optimized Arithmetic）不支持外部表。
    
-   内存外部表不支持分区。对于同时包含内部分区和外部分区的混合分区表，只有内部分区（而不是外部分区）支持 `INMEMORY` 属性。
    
-   内存外部表不支持连接组（join group）。
    
-   内存外部表不支持 IM 表达式。
    
-   内存外部表不支持用于 Oracle Active Data Guard 实例的 `DISTRIBUTE ... FOR SERVICE` 子句。
    

> 注意：
> 
> 查询内存外部表的会话必须将初始化参数 `QUERY_REWRITE_INTEGRITY` 设置为 `stale_tolerated`。
> 
> 务必牢记，如果外部表被修改，则 IM 列存储返回的结果是不确定的。如果分区被更改（通过删除或添加值），结果也是不确定的。这可能导致基于 IM 的扫描与非 IM 的扫描之间的结果存在差异。您可以运行 `DBMS_INMEMORY.REPOPULATE` 来刷新 IM 存储，使其与表数据重新同步。

> 另请参阅：
> 
> -   "[使用 DBMS_INMEMORY.POPULATE 填充内存外部表：示例](populating-the-imcs-manually.zh.md)"
>     
> -   有关 `CREATE TABLE ... EXTERNAL` 语句的 `INMEMORY` 子句的信息，请参阅 [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF01402)
>     
> -   有关不同版本和服务支持哪些功能的详细信息，请参阅 [Oracle Database 许可信息用户手册](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=DBLIC-GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87)

#### 4.1.3.1.3 内存物化视图

您可以通过在 `CREATE MATERIALIZED VIEW` 或 `ALTER MATERIALIZED VIEW` 语句上指定 `INMEMORY` 来使物化视图有资格进行填充。

对于分区物化视图，您可以在 IM 列存储中填充所有分区或部分分区。

> 另请参阅：
> 
> 有关 `ALTER MATERIALIZED VIEW` 的语法和语义，请参阅 [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-29EE5682-AE42-4879-ABAD-E34E66ADD233)

#### 4.1.3.1.4 内存表空间

您可以通过在 `CREATE TABLESPACE` 或 `ALTER TABLESPACE` 语句上指定 `INMEMORY` 来使永久表空间有资格进行填充。

默认情况下，表空间中的所有表和物化视图都为 IM 列存储启用。表空间中的各个表和物化视图可能具有不同的 `INMEMORY` 属性。各个数据库对象的属性会覆盖表空间的属性。

> 注意：
> 
> 临时表空间没有资格进行内存填充。

> 另请参阅：
> 
> 有关 `ALTER TABLESPACE` 的语法和语义，请参阅 [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-CA074861-55D3-4768-8995-43D4DA26365D)

### 4.1.3.2 内存对象填充的优先级选项

当您为 IM 列存储启用对象时，您可以允许 Oracle Database 控制对象何时被填充（默认），也可以指定一个级别来确定对象在填充队列中的优先级。

Oracle SQL 包含一个 `INMEMORY PRIORITY` 子句，可对填充队列提供更多控制。例如，在填充其他数据库对象的数据之前，填充某个数据库对象的数据可能更重要或更不重要。

> 视频：

下表介绍了受支持的优先级级别。

表 4-1 在 IM 列存储中填充数据库对象的优先级级别

| CREATE/ALTER 语法 | 说明                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PRIORITY NONE`     | 数据库仅按需填充该对象。对数据库对象进行全扫描会触发将该对象填充到 IM 列存储中。当 `INMEMORY` 子句中未包含 `PRIORITY` 时，这是默认级别。                                                                                                                                                                                                                                     |
| `PRIORITY LOW`      | 数据库为该对象分配低优先级，并在启动后根据其在队列中的位置填充它。填充不依赖于对象是否被访问。该对象在具有以下优先级级别的数据库对象之前填充到 IM 列存储中：`NONE`。该数据库对象的数据在具有以下优先级级别的数据库对象之后填充到 IM 列存储中：`MEDIUM`、`HIGH` 或 `CRITICAL`。                                                                                 |
| `PRIORITY MEDIUM`   | 数据库为该对象分配中优先级，并在启动后根据其在队列中的位置填充它。填充不依赖于对象是否被访问。该数据库对象在具有以下优先级级别的数据库对象之前填充到 IM 列存储中：`NONE` 或 `LOW`。该数据库对象的数据在具有以下优先级级别的数据库对象之后填充到 IM 列存储中：`HIGH` 或 `CRITICAL`。                                                                      |
| `PRIORITY HIGH`     | 数据库为该对象分配高优先级，并在启动后根据其在队列中的位置填充它。填充不依赖于对象是否被访问。该数据库对象的数据在具有以下优先级级别的数据库对象之前填充到 IM 列存储中：`NONE`、`LOW` 或 `MEDIUM`。该数据库对象的数据在具有以下优先级级别的数据库对象之后填充到 IM 列存储中：`CRITICAL`。                                                                 |
| `PRIORITY CRITICAL` | 数据库为该对象分配低优先级，并在启动后根据其在队列中的位置填充它。填充不依赖于对象是否被访问。该数据库对象的数据在具有以下优先级级别的数据库对象之前填充到 IM 列存储中：`NONE`、`LOW`、`MEDIUM` 或 `HIGH`。                                                                                                                                                                                               |

当多个数据库对象的优先级级别不是 `NONE` 时，Oracle Database 会根据优先级级别对要填充的对象数据进行排队。优先级级别为 `CRITICAL` 的数据库对象首先被填充；优先级级别为 `HIGH` 的数据库对象接下来被填充，依此类推。如果 IM 列存储中没有剩余空间，则在空间可用之前不会在其中填充其他对象。

> 注意：
> 
> 如果您将所有对象都指定为 `CRITICAL`，则数据库不会认为任何对象比其他对象更关键。

当数据库重新启动时，优先级级别不是 `NONE` 的数据库对象的所有数据都会在启动期间填充到 IM 列存储中。对于优先级级别不是 `NONE` 的数据库对象，涉及该数据库对象的 `ALTER TABLE` 或 `ALTER MATERIALIZED VIEW` DDL 语句在 DDL 更改记录到 IM 列存储中之前不会返回。

> 注意：
> 
> -   优先级级别设置必须适用于整个表或表分区。不允许为表中的不同列子集指定不同的 IM 列存储优先级级别。
>     
> -   如果磁盘上的段为 64 KB 或更小，则不会将其填充到 IM 列存储中。因此，某些已为 IM 列存储启用的小型数据库对象可能不会被填充。

> 另请参阅：
> 
> -   "[内存填充的优先级](populating-objects-in-memory.zh.md)"
>     
> -   有关 `CREATE TABLE ... INMEMORY PRIORITY` 的语法和语义，请参阅 [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-F9CE0CC3-13AE-4744-A43C-EAC7A71AAAB6)
