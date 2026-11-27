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

### 4.1.3.3 IM 列存储压缩方法

根据您的需求，可以在不同级别压缩内存（In-Memory）对象。

通常，压缩（compression）是一种节省空间的机制。然而，IM 列存储（In-Memory Column Store）可以使用一套新的算法来压缩数据，这些算法还能提高查询性能。如果使用 `FOR DML` 或 `FOR QUERY` 选项压缩列式数据，则 SQL 查询将直接对压缩数据执行。因此，扫描和过滤操作将在数量少得多的数据上执行。数据库仅在结果集需要时才解压数据。

> 视频：

`V$IM_SEGMENTS` 和 `V$IM_COLUMN_LEVEL` 视图显示当前的压缩级别。您可以使用相应的 `ALTER` 命令更改压缩级别。如果某个表当前已填充（populate）到 IM 列存储中，并且您更改了该表的除 `PRIORITY` 之外的任何 `INMEMORY` 属性，则数据库会将该表从 IM 列存储中逐出。重新填充（repopulation）行为取决于 `PRIORITY` 设置。

下表总结了 IM 列存储支持的数据压缩方法。

表 4-2 IM 列存储压缩方法

| CREATE/ALTER 语法 | 说明 |
| --- | --- |
| `NO MEMCOMPRESS` | 数据不进行压缩。 |
| `MEMCOMPRESS FOR DML` | 此方法可带来最佳的 DML 性能。除 `NO MEMCOMPRESS` 之外，此方法对 IM 列存储数据的压缩程度最低。> 注：> > Exadata 闪存缓存上的 `CELLMEMORY` 存储不支持此压缩方法。 |
| `MEMCOMPRESS FOR QUERY LOW` | 此方法可带来最佳的查询性能。此方法对 IM 列存储数据的压缩程度高于 `MEMCOMPRESS FOR DML`，但低于 `MEMCOMPRESS FOR QUERY HIGH`。当在 `CREATE` 或 `ALTER` SQL 语句中指定 `INMEMORY` 子句而未指定压缩方法时，或者指定 `MEMCOMPRESS FOR QUERY` 而未包含 `LOW` 或 `HIGH` 时，此方法是默认方法。注：如果 `INMEMORY_FORCE` 初始化参数设置为 `BASE_LEVEL`，则 `INMEMORY` 对象和列会自动使用 `QUERY LOW` 压缩。数据字典视图可能会继续显示原有的压缩设置，但 Base Level 始终以 `QUERY LOW` 级别透明地压缩对象和列。 |
| `MEMCOMPRESS FOR QUERY HIGH` | 此方法可带来良好的查询性能，并节省空间。此方法对 IM 列存储数据的压缩程度高于 `MEMCOMPRESS FOR QUERY LOW`，但低于 `MEMCOMPRESS FOR CAPACITY LOW`。 |
| `MEMCOMPRESS FOR CAPACITY LOW` | 此方法在节省空间和查询性能之间取得平衡，并偏向于节省空间。此方法对 IM 列存储数据的压缩程度高于 `MEMCOMPRESS FOR QUERY HIGH`，但低于 `MEMCOMPRESS FOR CAPACITY HIGH`。此方法应用一种称为 Oracle Zip（OZIP）的专有压缩技术，该技术提供专门针对 Oracle Database 调优的极速解压。数据必须先解压才能被扫描。当指定 `MEMCOMPRESS FOR CAPACITY` 而未包含 `LOW` 或 `HIGH` 时，此方法是默认方法。 |
| `MEMCOMPRESS FOR CAPACITY HIGH` | 此方法可带来最佳的节省空间效果。此方法对 IM 列存储数据的压缩程度最高。 |

在 SQL 语句中，`MEMCOMPRESS` 关键字前必须带有 `INMEMORY` 关键字。

> 另请参阅：
> 
> -   "[关于 IM 列存储的重新填充](repopulation-and-dml.zh.md)"
>     
> -   [Oracle Exadata System Software 用户指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SAGUG-GUID-76E92D13-C65B-4B74-B92D-2AA01D923902) 以了解更多关于 `ALTER TABLE ... CELLMEMORY` 的信息
>     
> -   [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-F9CE0CC3-13AE-4744-A43C-EAC7A71AAAB6) 以了解 `CREATE TABLE ... INMEMORY PRIORITY` 的语法和语义

### 4.1.3.4 Oracle 压缩顾问（Compression Advisor）

Oracle 压缩顾问（Compression Advisor）可以估算使用 `MEMCOMPRESS` 子句所能实现的压缩率。该顾问使用 `DBMS_COMPRESSION` 接口。

当您为某个表运行 `DBMS_COMPRESSION.GET_COMPRESSION_RATIO` 时，Oracle Database 会分析一部分行的样本。因此，Oracle 压缩顾问可以较好地估算某个表在填充到 IM 列存储之后所能达到的压缩结果。

> 另请参阅：
> 
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ARPLS65605) 以了解 `DBMS_COMPRESSION.GET_COMPRESSION_RATIO`

# 4.2 为 IM 列存储启用和禁用表

通过在 `CREATE TABLE` 或 `ALTER TABLE` 语句中包含 `INMEMORY` 子句，可以为 IM 列存储启用表。通过在 `CREATE TABLE` 或 `ALTER TABLE` 语句中包含 `NO INMEMORY` 子句，可以为 IM 列存储禁用表。

## 4.2.1 为内存列存储（In-Memory Column Store）启用新表

通过在 `CREATE TABLE` 语句中包含 `INMEMORY` 子句，可以为 IM 列存储启用新表。

您可以为 IM 列存储启用内部表或外部表。某些 `INMEMORY` 子子句（包括 COLUMNS 和 PRIORITY 子子句）对外部表无效。

前提条件

确保已为数据库启用 IM 列存储。请参阅“[为数据库启用 IM 列存储](enabling-the-im-column-store.zh.md)”。

要为 IM 列存储启用新表：

1.  以具有创建表所需权限的用户身份登录数据库。
    
2.  运行包含 `INMEMORY` 子句的 `CREATE TABLE` 语句。
    

> 另请参阅：
> 
> -   "[为 IM 列存储启用和禁用表](populating-objects-in-memory.zh.md)"
>     
> -   "[为 IM 列存储启用部分列：示例](populating-objects-in-memory.zh.md)"
>     
> -   [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF01402) 以获取有关 `CREATE TABLE` 语句的 `INMEMORY` 子句的信息

## 4.2.2 为 IM 列存储启用和禁用现有表

通过在 `ALTER TABLE` 语句中包含 `INMEMORY` 或 `NO INMEMORY` 子句，可以为 IM 列存储启用或禁用现有表。

前提条件

确保已为数据库启用 IM 列存储。请参阅“[为数据库启用 IM 列存储](enabling-the-im-column-store.zh.md)”。

要为 IM 列存储启用或禁用现有表：

1.  以具有 `ALTER TABLE` 权限的用户身份登录数据库。
    
2.  运行包含 `INMEMORY` 子句或 `NO INMEMORY` 子句的 `ALTER TABLE` 语句。
    
3.  可选：要查看有关内存段（In-Memory segment）的元数据（大小、优先级、压缩级别），请查询 `V$IM_SEGMENTS`。
    

> 另请参阅：
> 
> -   "[为 IM 列存储启用和禁用表](populating-objects-in-memory.zh.md)"
>     
> -   "[为 IM 列存储启用部分列：示例](populating-objects-in-memory.zh.md)"
>     
> -   [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF01001) 以获取有关 `ALTER TABLE` 语句的信息
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-1CD070FD-2864-452D-B2AA-50E977C4885A) 以获取有关 `V$IM_SEGMENTS` 视图的信息

## 4.2.3 为 IM 列存储启用和禁用表

以下示例说明了如何为 IM 列存储启用或禁用表。

### 4.2.3.1 创建内存表（In-Memory Table）：示例

此示例创建 `test_inmem` 表并为其启用 IM 列存储。

此示例创建 test\_inmem 表并为其启用 IM 列存储。在 SQL\*Plus 中，以将要拥有该表的用户身份登录数据库，然后执行以下 SQL 语句：

```
CREATE TABLE test_inmem ( id NUMBER(5) PRIMARY KEY, test_col VARCHAR2(15)) INMEMORY;
```

上述语句使用 `INMEMORY` 子句的默认值：`MEMCOMPRESS FOR QUERY` 和 `PRIORITY NONE`。由于 `PRIORITY` 为 `NONE`，数据库不会自动填充该表。

您可以使用 CTAS（`CREATE TABLE AS SELECT`）语句创建新表来预先填充（prepopulate）该表，同时通过该语句为新表启用内存（In-Memory）功能，该语句从 Oracle 提供的 sh 示例模式中提取数据：

```
CREATE TABLE test_inmem INMEMORY AS SELECT * FROM sh.sales;
```

您还可以包含 `INMEMORY` 子子句：

```
CREATE TABLE test_inmem INMEMORY MEMCOMPRESS for capacity high AS SELECT * FROM sh.sales;
```

请注意，以下语句格式不正确。`INMEMORY` 子句及相关子子句必须位于 `SELECT` 之前。此处它被添加在 `SELECT` 之后：

```
CREATE TABLE test_inmem AS SELECT * from sh.sales INMEMORY MEMCOMPRESS for capacity high;
```

在这种不正确的用法中，INMEMORY 被解释为关键字（keyword），而不是保留字（reserved word）。它会被静默忽略，INMEMORY 仍处于禁用状态。而 `MEMCOMPRESS` 虽然同样被解释为关键字，却会引发错误。

### 4.2.3.2 创建带内存分区（In-Memory Partitions）的表：示例

此示例创建一个名为 `range_sales` 的分区表，并将一部分分区指定为 `INMEMORY`。

以将要拥有新表的用户身份登录 SQL\*Plus，然后执行以下 DDL 语句：

```
CREATE TABLE range_sales
    ( prod_id        NUMBER(6)
    , cust_id        NUMBER
    , time_id        DATE
    , channel_id     CHAR(1)
    , promo_id       NUMBER(6)
    , quantity_sold  NUMBER(3)
    , amount_sold    NUMBER(10,2)
    ) 
PARTITION BY RANGE (time_id)
  (PARTITION SALES_Q4_1999 
      VALUES LESS THAN (TO_DATE('01-JAN-2015','DD-MON-YYYY'))
      INMEMORY MEMCOMPRESS FOR DML,
   PARTITION SALES_Q1_2000 
      VALUES LESS THAN (TO_DATE('01-APR-2015','DD-MON-YYYY'))
      INMEMORY MEMCOMPRESS FOR QUERY,
   PARTITION SALES_Q2_2000 
      VALUES LESS THAN (TO_DATE('01-JUL-2015','DD-MON-YYYY'))
      INMEMORY MEMCOMPRESS FOR CAPACITY,
   PARTITION SALES_Q3_2000 
      VALUES LESS THAN (TO_DATE('01-OCT-2015','DD-MON-YYYY'))
      NO INMEMORY,
   PARTITION SALES_Q4_2000 
      VALUES LESS THAN (MAXVALUE));
```

上述 SQL 为 IM 列存储中的前三个分区指定了不同的压缩级别。最后两个分区不符合在 IM 列存储中填充（population）的条件。

### 4.2.3.3 创建内存外部表（In-Memory External Table）：示例

此示例创建带 `INMEMORY` 选项的外部表。

此示例假定主机具有目录 `/tmp/data/`、`/tmp/log/` 和 `/tmp/bad/`。

以下 SQL 脚本根据 `sh.sales` 表创建逗号分隔的平面文件 `/tmp/data/sh_sales.csv`。以用户 `sh` 身份执行该脚本。

```
SET HEAD OFF
SET TRIMSPOOL ON
SET PAGES 0
SET FEEDBACK OFF
SET TERMOUT OFF
SPOOL /tmp/data/sh_sales.csv
SELECT prod_id       || ',' || cust_id  || ',' || time_id || ',' || 
       channel_id    || ',' || promo_id || ',' || 
       quantity_sold || ',' || amount_sold 
FROM   sales;
SPOOL OFF
```

使用 `sh_sales.csv` 文件，以下 SQL 脚本创建带 `INMEMORY` 选项的外部表 `sh.admin_ext_sales`：

```
CONNECT  /  AS SYSDBA;
-- Set up directories and grant access to sh 
CREATE OR REPLACE DIRECTORY admin_dat_dir
    AS '/tmp/data'; 
CREATE OR REPLACE DIRECTORY admin_log_dir 
    AS '/tmp/log'; 
CREATE OR REPLACE DIRECTORY admin_bad_dir 
    AS '/tmp/bad'; 
GRANT READ ON DIRECTORY admin_dat_dir TO sh; 
GRANT WRITE ON DIRECTORY admin_log_dir TO sh; 
GRANT WRITE ON DIRECTORY admin_bad_dir TO sh;
-- sh connects. Provide the user password (sh) when prompted.
CONNECT sh
-- create the external table
DROP TABLE admin_ext_sales;
CREATE TABLE admin_ext_sales
     (  prod_id           NUMBER, 
        cust_id           NUMBER,
        time_id           DATE, 
        channel_id        NUMBER,
        promo_id          NUMBER,
        quantity_sold     NUMBER(10,2),
        amount_sold       NUMBER(10,2)
     ) 
     ORGANIZATION EXTERNAL 
     ( TYPE ORACLE_LOADER 
       DEFAULT DIRECTORY admin_dat_dir 
       ACCESS PARAMETERS 
       ( records delimited by newline 
         badfile admin_bad_dir:'empxt%a_%p.bad' 
         logfile admin_log_dir:'empxt%a_%p.log' 
         fields terminated by ',' 
         missing field values are null 
         ( prod_id, cust_id,
           time_id char date_format date mask "dd-mon-yy", 
           channel_id, promo_id, quantity_sold, amount_sold 
         ) 
       ) 
       LOCATION ('sh_sales.csv') 
     ) 
     REJECT LIMIT UNLIMITED
     INMEMORY;
```

对 `ALL_EXTERNAL_TABLES` 的以下查询显示 `admin_ext_sales` 表已为 `INMEMORY` 启用：

```
COL OWNER FORMAT A10
COL TABLE_NAME FORMAT A15

SELECT OWNER, TABLE_NAME, 
       INMEMORY, INMEMORY_COMPRESSION 
FROM   ALL_EXTERNAL_TABLES 
WHERE  TABLE_NAME = 'ADMIN_EXT_SALES';

OWNER      TABLE_NAME      INMEMORY INMEMORY_COMPRESS
---------- --------------- -------- -----------------
SH         ADMIN_EXT_SALES ENABLED  FOR QUERY LOW
```

相关视图包括 `ALL_XTERNAL_PART_TABLES`、`ALL_XTERNAL_TAB_PARTITIONS` 和 `ALL_XTERNAL_TAB_SUBPARTITIONS`。

> 另请参阅：
> 
> -   "[使用 DBMS\_INMEMORY.POPULATE 填充内存外部表：示例](populating-the-imcs-manually.zh.md)"
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-23655494-DF65-4F0E-A89F-8333222297F5) 以了解 `ALL_EXTERNAL_TABLES` 及相关的外部表视图

### 4.2.3.4 创建并填充混合外部表（Hybrid External Table）：示例

此示例创建带 `INMEMORY` 选项的混合外部表，然后填充内部分区和外部分区。

此示例假定 `sh.sales` 表存在。目标是创建一个具有两个内部分区的混合分区表 `sales_hpt`，其中一个分区使用 `sh.sales` 中的数据，然后添加一个外部分区。当您对 `sales_hpt` 应用 `INMEMORY` 属性时，该属性将应用于所有分区。

1.  在 Linux 中，创建一个临时目录，然后创建一个包含一行销售数据的文本文件。
    
    ```
    rm -rf /tmp/sales_data
    mkdir /tmp/sales_data
    echo "1002,110,19-MAR-2016,12,18,150,4800" > /tmp/sales_data/sales2016_data.txt
    ```
    
2.  在 SQL\*Plus 中，以管理员权限登录，然后为销售数据创建目录对象：
    
    ```
    CONNECT / AS SYSDBA
    CREATE DIRECTORY sales_data AS '/tmp/sales_data';
    GRANT READ,WRITE ON DIRECTORY sales_data TO sh;
    ```
    
3.  以用户 `sh` 身份登录，然后创建 `sales_hpt` 表：
    
    ```
    CONNECT sh
    
    DROP TABLE sales_hpt;
    CREATE TABLE sales_hpt
      ( prod_id       NUMBER        NOT NULL,
        cust_id       NUMBER        NOT NULL,
        time_id       DATE          NOT NULL,
        channel_id    NUMBER        NOT NULL,
        promo_id      NUMBER        NOT NULL,
        quantity_sold NUMBER(10,2)  NOT NULL,
        amount_sold   NUMBER(10,2)  NOT NULL
      )
        EXTERNAL PARTITION ATTRIBUTES (
          TYPE ORACLE_LOADER 
          DEFAULT DIRECTORY sales_data
           ACCESS PARAMETERS(
             FIELDS TERMINATED BY ','
             (prod_id,cust_id,time_id DATE 'dd-mm-yyyy',channel_id,promo_id,quantity_sold,amount_sold)
           ) 
          REJECT LIMIT UNLIMITED
         ) 
        PARTITION BY RANGE (time_id)
        (
         PARTITION sales_2014 VALUES LESS THAN (TO_DATE('01-01-2015','dd-mm-yyyy')),
         PARTITION sales_2015 VALUES LESS THAN (TO_DATE('01-01-2016','dd-mm-yyyy')),
         PARTITION sales_2016 VALUES LESS THAN (TO_DATE('01-01-2017','dd-mm-yyyy')) 
           EXTERNAL LOCATION ('sales2016_data.txt')
    );
    ```
    
    上述语句显示该表有三个分区：`sales_2014`、`sales_2015` 和 `sales_2016`。只有 `sales_2016` 被指定为外部分区。
    
4.  查询数据字典以确认该表是混合表（包含示例输出）：
    
    ```
    COL TABLE_NAME FORMAT a25
    SELECT TABLE_NAME, HYBRID FROM USER_TABLES WHERE HYBRID = 'YES';
    
    TABLE_NAME                HYB
    ------------------------- ---
    SALES_HPT                 YES
    ```
    
5.  将行插入内部分区 `sales_2014` 和 `sales_2015`：
    
    ```
    INSERT INTO sh.sales_hpt (SELECT * FROM sales);
    INSERT INTO sh.sales_hpt 
      VALUES (30, 21086, TO_DATE('2015-12-30','SYYYY-MM-DD'), 2, 999, 1, 10.19);
    COMMIT;
    ```
    
    上述第一条语句插入 `sales` 表中的所有行。`sales` 中的所有日期都在 2002 年之前，因此 `sales` 中的所有行都会插入到 `sales_2014` 分区中。第二条语句向 `sales_2015` 分区插入一行。
    
6.  查询各个分区以确认存在正确的数据：
    
    ```
    SQL> SELECT COUNT(*) FROM sales_hpt PARTITION(sales_2014);
    
      COUNT(*)
    ----------
        918843
    
    SQL> SELECT COUNT(*) FROM sales_hpt PARTITION(sales_2015);
    
      COUNT(*)
    ----------
             1
    
    SQL> SELECT COUNT(*) FROM sales_hpt PARTITION(sales_2016);
    
      COUNT(*)
    ----------
             1
    ```
    
7.  在表级别应用 `INMEMORY` 属性，然后强制数据库将该表填充到 IM 列存储中：
    
    ```
    ALTER TABLE sales_hpt INMEMORY;
    EXEC DBMS_INMEMORY.POPULATE('SH', 'SALES_HPT');
    ```
    
8.  查询 `sales_hpt` 各分区的填充状态：
    
    ```
    COL OWNER FORMAT a3
    COL SEGMENT FORMAT a18
    COL PARTITION FORMAT a13
    COL STATUS FORMAT a9
    COL BNP FORMAT 99999
    
    SELECT OWNER, SEGMENT_NAME SEGMENT, PARTITION_NAME PARTITION,
           IS_EXTERNAL AS EXT, POPULATE_STATUS STATUS, 
           BYTES_NOT_POPULATED AS "BNP"
    FROM   V$IM_SEGMENTS
    WHERE  SEGMENT_NAME = 'SALES_HPT'
    ORDER BY PARTITION;
    
    OWN SEGMENT            PARTITION     EXT   STATUS       BNP
    --- ------------------ ------------- ----- --------- ------
    SH  SALES_HPT          SALES_2014    FALSE COMPLETED      0
    SH  SALES_HPT          SALES_2015    FALSE COMPLETED      0
    SH  SALES_HPT          SALES_2016    TRUE  COMPLETED      0
    ```
    
    该查询显示所有分区（包括内部和外部）均已填充。
    

### 4.2.3.5 为 IM 列存储启用现有表：示例

此示例为 IM 列存储启用现有的 `sh.sales` 表。

在 SQL\*Plus 中，以 `sh` 用户身份登录数据库，然后执行以下 DDL 语句：

```
ALTER TABLE sales INMEMORY;
```

上述语句使用 `INMEMORY` 子句的默认值：`MEMCOMPRESS FOR QUERY` 和 `PRIORITY NONE`。

### 4.2.3.6 将内存压缩（In-Memory Compression）设置为 FOR CAPACITY LOW：示例

此示例为 IM 列存储启用现有的 `oe.product_information` 表，并指定压缩方法 `FOR CAPACITY LOW`。

在 SQL\*Plus 中，以 `oe` 用户身份登录数据库，然后执行以下 DDL 语句：

```
ALTER TABLE product_information 
  INMEMORY 
  MEMCOMPRESS FOR CAPACITY LOW;
```

上述语句使用 `PRIORITY` 子句的默认值 `NONE`。通过强制执行全表扫描来填充该表，如下所示（包含示例输出）：

```
SELECT /*+ FULL(p) NO_PARALLEL(p) */ COUNT(*) 
FROM   product_information p;

  COUNT(*)
----------
       288
```

在另一个会话中，以具有管理员权限的用户身份登录，然后通过执行以下查询来计算压缩率（包含示例输出）：

```
COL OWNER FORMAT a5
COL SEGMENT_NAME FORMAT a19
SET PAGESIZE 50000

SELECT OWNER, SEGMENT_NAME, BYTES ORIG_SIZE,
       INMEMORY_SIZE IN_MEM_SIZE,
       ROUND (BYTES / INMEMORY_SIZE, 2) COMP_RATIO
FROM   V$IM_SEGMENTS
WHERE  SEGMENT_NAME LIKE 'P%'
ORDER BY 4;

OWNER SEGMENT_NAME         ORIG_SIZE IN_MEM_SIZE COMP_RATIO
----- ------------------- ---------- ----------- ----------
OE    PRODUCT_INFORMATION      98304     1310720        .08
```

### 4.2.3.7 将内存优先级（In-Memory Priority）设置为 HIGH：示例

此示例为 IM 列存储启用 `oe.product_information` 表，并指定 `PRIORITY HIGH`，用于将表数据填充到 IM 列存储中。

在 SQL\*Plus 中，以 `oe` 用户身份登录数据库，然后执行以下 DDL 语句：

```
ALTER TABLE 
  product_information 
  INMEMORY 
  PRIORITY HIGH;
```

### 4.2.3.8 更改内存表的压缩和优先级设置：示例

此示例更改 `oe.product_information` 表，以使用 `FOR CAPACITY HIGH` 表压缩和 `LOW` 优先级设置。

在 SQL\*Plus 中，以管理员用户身份登录数据库，然后执行以下查询以显示 `oe.product_information` 表当前的优先级和压缩设置：

```
COL OWNER FORMAT a5
COL SEGMENT_NAME FORMAT a19
SET PAGESIZE 50000

SELECT v.OWNER, v.SEGMENT_NAME, v.INMEMORY_PRIORITY,
       v.INMEMORY_COMPRESSION
FROM   V$IM_SEGMENTS v
WHERE  SEGMENT_NAME LIKE 'P%';

OWNER SEGMENT_NAME        INMEMORY INMEMORY_COMPRESS
----- ------------------- -------- -----------------
OE    PRODUCT_INFORMATION HIGH     FOR CAPACITY LOW
```

以下 DDL 语句将 `oe.product_information` 更改为使用 `FOR CAPACITY HIGH` 表压缩和 `PRIORITY LOW`：

```
ALTER TABLE oe.product_information 
  INMEMORY 
  MEMCOMPRESS FOR CAPACITY HIGH 
  PRIORITY LOW;
```

### 4.2.3.9 为 IM 列存储禁用表：示例

要为 IM 列存储禁用表，请指定 `NO INMEMORY` 子句。

以用户 `oe` 身份登录数据库，然后执行以下语句，为 IM 列存储禁用 `product_information` 表：

```
ALTER TABLE oe.product_information NO INMEMORY;
```

`V$IM_SEGMENTS` 视图列出已填充到 IM 列存储中的数据库对象。

### 4.2.3.10 在 Exadata 智能闪存缓存（Exadata Smart Flash Cache）上禁用列格式：示例

本示例在 Exadata 智能闪存缓存（Exadata Smart Flash Cache）存储上禁用 `oe.product_information` 的列格式（columnar format）。

默认情况下，Exadata 智能闪存缓存使用 `MEMCOMPRESS FOR CAPACITY LOW` 级别压缩数据。要更改压缩级别或完全禁用列格式，请使用 `ALTER TABLE ... NO CELLMEMORY` 语句。

以用户 `oe` 身份登录数据库，并执行以下 DDL 语句：

```
ALTER TABLE product_information NO CELLMEMORY;
```

# 4.3 启用和禁用内存表的列

您可以为内部表中的单个列指定 `INMEMORY` 子句。外部表不支持在列级别指定 `INMEMORY`。

## 4.3.1 关于启用 INMEMORY 列

对于内部表，内存虚拟列（IM 虚拟列，IM virtual column）和非虚拟列都符合 IM 填充条件。对于外部表，只有非虚拟列符合条件。

INMEMORY 对象中的 NO INMEMORY 列

> 注：
> 
> 被排除的列只能在表级别指定。您不能为分区或子分区指定它们。

默认情况下，如果内部对象具有 `INMEMORY` 属性，则该对象中的所有列都符合填充到 IM 列存储（IM column store）的条件。但是，您可以指定 `INMEMORY` 表中的某些列应具有 `NO INMEMORY` 属性，在这种情况下，只有 `INMEMORY` 列符合填充条件。

要将 `INMEMORY` 属性应用于一部分列，请指定 `ALTER TABLE table_name INMEMORY ... NO INMEMORY excluded_columns`，其中 excluded\_columns 列出要指定为 `NO INMEMORY` 的列。只有未指定为 `NO INMEMORY` 的列，即不在被排除列列表中的列，才继承段级别的 `INMEMORY` 属性。

在 `INMEMORY` 表中指定 `NO INMEMORY` 列会产生一个重要影响。引用 `NO INMEMORY` 列的查询将仅使用行存储（row store）。例如，如果 `sales` 是一个包含 7 列的 `INMEMORY` 表，并且只有 `promo_id` 列具有 `NO INMEMORY` 属性，那么任何 `SELECT` 列表包含 `promo_id` 的查询都将从行存储而非 IM 列存储中检索数据。同样，任何谓词引用 `promo_id` 的查询，无论 `promo_id` 是否在 `SELECT` 列表中，都只从行存储中检索数据。

虚拟列

IM 虚拟列与其他任何列一样，不同之处在于其值是通过对表达式求值而派生的。将预先计算好的 IM 虚拟列值存储在 IM 列存储中可以改善查询性能。该表达式可以包含同一表中的列、常量、SQL 函数和用户定义的 PL/SQL 函数（仅限 `DETERMINISTIC`）。您不能显式写入 IM 虚拟列。

> 注：
> 
> 虚拟列或 [IM 表达式](glossary.zh.md)计入每个已填充对象 1000 列的上限。

要在 IM 列存储中填充 IM 虚拟列，请将 `INMEMORY_VIRTUAL_COLUMNS` 初始化参数设置为以下值之一：

-   `MANUAL`（默认值）：如果某个表已为 IM 列存储启用，则除非显式将该表上定义的 IM 虚拟列设置为 `INMEMORY`，否则这些 IM 虚拟列都不符合填充条件。
    
-   `ENABLE`：如果某个表已为 IM 列存储启用，则该表上定义的所有 IM 虚拟列都符合填充条件，除非将它们显式设置为 `NO INMEMORY`。
    
    默认情况下，IM 列存储中列的压缩级别与其所在表或分区的压缩级别相同。但是，当为 IM 虚拟列指定了不同的压缩级别时，它将按指定的压缩级别进行填充。
    

要将此初始化参数设置为 `DISABLE`，以指定不在 IM 列存储中填充任何 IM 虚拟列。

IM 虚拟列和 IM 表达式的底层存储结构相同。但是，控制 IM 表达式和 IM 虚拟列的机制不同。

> 注：
> 
> -   IM 列存储仅为标记为 `INMEMORY` 的表填充虚拟列。
>     
> -   要在 IM 列存储中填充 IM 虚拟列，初始化参数 `COMPATIBLE` 的值必须设置为 12.1.0 或更高。

> 另请参阅：
> 
> -   "[为 IM 列存储启用和禁用表](populating-objects-in-memory.zh.md)"
>     
> -   "[IM 表达式基础架构](optimizing-in-memory-expressions.zh.md)"
>     
> -   "[内存中初始化参数](init-parameters-for-im-column-store.zh.md)"
>     
> -   [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF004)了解 `INMEMORY` 子句的语法和语义
>     
> -   [https://blogs.oracle.com/in-memory/what-happens-if-a-column-is-not-populated](https://blogs.oracle.com/in-memory/what-happens-if-a-column-is-not-populated)查看关于访问未填充列的博客文章

## 4.3.2 启用 IM 虚拟列

IM 虚拟列通过避免重复计算来改善查询性能。此外，数据库可以使用 SIMD 向量处理等技术来扫描和过滤 IM 虚拟列。

前提条件

要启用 IM 虚拟列，必须满足以下条件：

-   已为数据库启用 IM 列存储。
    
    请参阅"[为数据库启用 IM 列存储](enabling-the-im-column-store.zh.md)"。
    
-   包含虚拟列的表是内部表，并且具有 `INMEMORY` 属性。
    
    请参阅"[为 IM 列存储启用和禁用表](populating-objects-in-memory.zh.md)"。
    
-   `INMEMORY_VIRTUAL_COLUMNS` 初始化参数未设置为 `DISABLE`。
    
-   初始化参数 `COMPATIBLE` 的值设置为 `12.1.0` 或更高。
    

要启用 IM 虚拟列：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  将 `INMEMORY_VIRTUAL_COLUMNS` 初始化参数设置为 `ENABLE`，或者为 IM 列存储启用特定的虚拟列。
    

示例 4-3 为 IM 列存储启用虚拟列

在本示例中，您以 `SYSTEM` 身份登录数据库。IM 列存储已启用，但虚拟列的填充当前被禁用：

```
SQL> SHOW PARAMETER INMEMORY_SIZE

NAME                                 TYPE        VALUE
------------------------------------ ----------- -----
inmemory_size                        big integer 200M

SQL> SHOW PARAMETER INMEMORY_VIRTUAL_COLUMNS

NAME                                 TYPE        VALUE
------------------------------------ ----------- -------
inmemory_virtual_columns             string      DISABLE
```

您向 `hr.employees` 表添加一个虚拟列，然后指定该表为 `INMEMORY`：

```
SQL> ALTER TABLE hr.employees ADD (weekly_sal AS (ROUND(salary*12/52,2)));

Table altered.

SQL> ALTER TABLE hr.employees INMEMORY;

Table altered.
```

在此阶段，`weekly_sal` 不符合填充条件，尽管 `hr.employees` 中的非虚拟列符合填充条件。以下语句启用 `weekly_sal` 以及 `hr.employees` 中的任何其他虚拟列的填充：

```
SQL> ALTER SYSTEM SET INMEMORY_VIRTUAL_COLUMNS=ENABLE SCOPE=BOTH;

System altered.
```

请注意，您也可以使用 `SCOPE=SPFILE`，但在这种情况下，更改要到下次数据库重新启动时才会生效。使用 `SCOPE=BOTH` 时，更改会立即生效，无需重新启动。

示例 4-4 为 IM 列存储启用特定的 IM 虚拟列

本示例假定 `INMEMORY_VIRTUAL_COLUMNS` 初始化参数设置为 `MANUAL`，这意味着必须显式地将 IM 虚拟列添加到 IM 列存储中。本示例首先创建 `hr.admin_emp` 表：

```
CREATE TABLE hr.admin_emp (
      empno      NUMBER(5) PRIMARY KEY,
      ename      VARCHAR2(15) NOT NULL,
      job        VARCHAR2(10),
      sal        NUMBER(7,2),
      hrly_rate  NUMBER(7,2) GENERATED ALWAYS AS (sal/2080),
      deptno     NUMBER(3) NOT NULL)
   INMEMORY;
```

在此阶段，`hrly_rate` 虚拟列不符合填充条件。以下语句将虚拟列显式指定为 `INMEMORY`：

```
ALTER TABLE hr.admin_emp INMEMORY(hrly_rate);
```

## 4.3.3 为 IM 列存储启用部分列：示例

本示例为 IM 列存储启用 `oe.product_information` 表中的所有列，但 `weight_class` 和 `catalog_url` 除外。

以下语句还为为 IM 列存储启用的列指定了不同的 IM 列存储压缩方法：

```
ALTER TABLE oe.product_information  
   INMEMORY MEMCOMPRESS FOR QUERY (
      product_id, product_name, category_id, supplier_id, min_price)
   INMEMORY MEMCOMPRESS FOR CAPACITY HIGH (
      product_description, warranty_period, product_status, list_price)
   NO INMEMORY (
      weight_class, catalog_url);
```

请注意以下几点：

-   列 `product_id`、`product_name`、`category_id`、`supplier_id` 和 `min_price` 已使用 `MEMCOMPRESS FOR QUERY` 压缩方法为 IM 列存储启用。
    
-   列 `product_description`、`warranty_period`、`product_status` 和 `list_price` 已使用 `MEMCOMPRESS FOR CAPACITY HIGH` 压缩方法为 IM 列存储启用。
    
-   列 `weight_class` 和 `catalog_url` 未为 IM 列存储启用。因此，任何在 `SELECT` 列表或谓词中引用这两列的查询都必须使用行存储，而非 IM 列存储。
    
-   该表对 `PRIORITY` 子句使用默认值，即 `PRIORITY NONE`。
    

> 注：
> 
> 优先级级别设置必须应用于整个表或分区。不允许为表中不同列子集指定不同的 IM 列存储优先级级别。

要确定为数据库对象定义的选择性列压缩级别，请查询 `V$IM_COLUMN_LEVEL` 视图，如以下示例所示：

```
COL TABLE_NAME FORMAT a20
COL COLUMN_NAME FORMAT a20

SELECT TABLE_NAME, COLUMN_NAME, INMEMORY_COMPRESSION 
FROM   V$IM_COLUMN_LEVEL 
WHERE  TABLE_NAME = 'PRODUCT_INFORMATION'
ORDER BY COLUMN_NAME;

TABLE_NAME           COLUMN_NAME          INMEMORY_COMPRESSION
-------------------- -------------------- --------------------------
PRODUCT_INFORMATION  CATALOG_URL          NO INMEMORY
PRODUCT_INFORMATION  CATEGORY_ID          FOR QUERY LOW
PRODUCT_INFORMATION  LIST_PRICE           FOR CAPACITY HIGH
PRODUCT_INFORMATION  MIN_PRICE            FOR QUERY LOW
PRODUCT_INFORMATION  PRODUCT_DESCRIPTION  FOR CAPACITY HIGH
PRODUCT_INFORMATION  PRODUCT_ID           FOR QUERY LOW
PRODUCT_INFORMATION  PRODUCT_NAME         FOR QUERY LOW
PRODUCT_INFORMATION  PRODUCT_STATUS       FOR CAPACITY HIGH
PRODUCT_INFORMATION  SUPPLIER_ID          FOR QUERY LOW
PRODUCT_INFORMATION  WARRANTY_PERIOD      FOR CAPACITY HIGH
PRODUCT_INFORMATION  WEIGHT_CLASS         NO INMEMORY
```

> 另请参阅：
> 
> -   "[内存压缩（In-Memory Compression）](in-memory-column-store-architecture.zh.md)"
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN30742)了解有关 `V$IM_COLUMN_LEVEL` 视图的更多信息

## 4.3.4 在 NO INMEMORY 表上指定 INMEMORY 列属性：示例

从 Oracle Database 12c 第 2 版（12.2）开始，您可以在尚未指定为 `INMEMORY` 的对象上于列级别指定 `INMEMORY` 子句。

在之前的版本中，列级别的 `INMEMORY` 子句仅在 `INMEMORY` 表或分区上指定时才有效。此限制意味着在表或分区与 `INMEMORY` 子句关联之前，列不能与 `INMEMORY` 子句关联。

从 Oracle Database 12c 第 2 版（12.2）开始，如果您在列级别指定 `INMEMORY` 子句，则数据库会记录指定列的属性。如果表为 `NO INMEMORY`（默认值），则列级别属性不会影响表的查询方式，直到表或分区被指定为 `INMEMORY`。如果您将表本身标记为 `NO INMEMORY`，则数据库会删除所有现有的列级别属性。

在本示例中，您的目标是确保分区表中列 `c3` 永远不会被填充到 IM 列存储中。请执行以下步骤：

1.  按如下方式创建分区表 `t`：
    
    ```
    CREATE TABLE t (c1 NUMBER, c2 NUMBER, c3 NUMBER) 
      NO INMEMORY -- this clause specifies the table itself as NO INMEMORY
      PARTITION BY LIST (c1) 
        ( PARTITION p1 VALUES (0), 
          PARTITION p2 VALUES (1), 
          PARTITION p3 VALUES (2) );
    ```
    
    表 `t` 为 `NO INMEMORY`。该表按列 `c1` 进行列表分区，并具有三个分区：`p1`、`p2` 和 `p3`。
    
2.  查询表中列的压缩情况（包含示例输出）：
    
    ```
    COL TABLE_NAME FORMAT a20
    COL COLUMN_NAME FORMAT a20
    
    SELECT TABLE_NAME, COLUMN_NAME, INMEMORY_COMPRESSION
    FROM   V$IM_COLUMN_LEVEL
    WHERE  TABLE_NAME = 'T'
    ORDER BY COLUMN_NAME;
    
    no rows selected
    ```
    
    如输出所示，未设置任何列级别的 `INMEMORY` 属性。
    
3.  为确保列 `c3` 永远不会被填充，请对列 `c3` 应用 `NO INMEMORY` 属性：
    
    ```
    ALTER TABLE t NO INMEMORY (c3);
    ```
    
4.  查询表中列的压缩情况（包含示例输出）：
    
    ```
    SELECT TABLE_NAME, COLUMN_NAME, INMEMORY_COMPRESSION
    FROM   V$IM_COLUMN_LEVEL
    WHERE  TABLE_NAME = 'T'
    ORDER BY COLUMN_NAME;
    
    TABLE_NAME           COLUMN_NAME          INMEMORY_COMPRESSION
    -------------------- -------------------- --------------------
    T                    C1                   DEFAULT
    T                    C2                   DEFAULT
    T                    C3                   NO INMEMORY
    ```
    
    数据库已记录 `c3` 的 `NO INMEMORY` 属性。其他列使用默认压缩。
    
5.  将分区 `p3` 指定为 `INMEMORY`：
    
    ```
    ALTER TABLE t 
      MODIFY PARTITION p3 
        INMEMORY PRIORITY CRITICAL;
    ```
    
    由于列 `c3` 之前被指定为 `NO INMEMORY`，分区 `p3` 的初始填充将不包括列 `c3`。
    
6.  将整个表指定为 `INMEMORY`：
    
    ```
    ALTER TABLE t INMEMORY;
    ```
    
7.  查询表中列的压缩情况（包含示例输出）：
    
    ```
    SELECT TABLE_NAME, COLUMN_NAME, INMEMORY_COMPRESSION
    FROM   V$IM_COLUMN_LEVEL
    WHERE  TABLE_NAME = 'T'
    ORDER BY COLUMN_NAME;
    
    TABLE_NAME           COLUMN_NAME          INMEMORY_COMPRESSION
    -------------------- -------------------- --------------------------
    T                    C1                   DEFAULT
    T                    C2                   DEFAULT
    T                    C3                   NO INMEMORY
    ```
    
    数据库保留了列 `c3` 的 `NO INMEMORY` 设置。其他列使用默认压缩。
    
8.  对列 `c1` 和 `c2` 应用不同的压缩级别：
    
    ```
    ALTER TABLE t 
      INMEMORY MEMCOMPRESS FOR CAPACITY HIGH (c1) 
      INMEMORY MEMCOMPRESS FOR CAPACITY LOW (c2);
    ```
    
9.  查询表中列的压缩情况（包含示例输出）：
    
    ```
    SELECT TABLE_NAME, COLUMN_NAME, INMEMORY_COMPRESSION
    FROM   V$IM_COLUMN_LEVEL
    WHERE  TABLE_NAME = 'T'
    ORDER BY COLUMN_NAME;
    
    TABLE_NAME           COLUMN_NAME          INMEMORY_COMPRESSION
    -------------------- -------------------- --------------------------
    T                    C1                   FOR CAPACITY HIGH
    T                    C2                   FOR CAPACITY LOW
    T                    C3                   NO INMEMORY
    ```
    
    现在每列都有不同的压缩级别。
    
10.  将整个表指定为 `NO INMEMORY`：
    
    ```
    ALTER TABLE t NO INMEMORY;
    ```
    
11.  查询表中列的压缩情况（包含示例输出）：
    
    ```
    SELECT TABLE_NAME, COLUMN_NAME, INMEMORY_COMPRESSION
    FROM   V$IM_COLUMN_LEVEL
    WHERE  TABLE_NAME = 'T'
    ORDER BY COLUMN_NAME;
    
    no rows selected
    ```
    
    由于整个表被指定为 `NO INMEMORY`，数据库删除了所有列级别的 `INMEMORY` 属性。
    

> 另请参阅：
> 
> [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-552E7373-BF93-477D-9DA3-B2C9386F2877)了解 `ALTER TABLE` 的语法和语义

# 4.4 启用和禁用 IM 列存储的表空间

您可以为 IM 列存储启用或禁用表空间。

在创建表空间时，使用包含 `INMEMORY` 子句的 `CREATE TABLESPACE` 语句为 IM 列存储启用表空间。您也可以使用包含 `INMEMORY` 子句的 `ALTER TABLESPACE` 语句更改表空间以将其为 IM 列存储启用。

通过在 `CREATE TABLESPACE` 或 `ALTER TABLESPACE` 语句中包含 `NO INMEMORY` 子句，可以为 IM 列存储禁用表空间。

当表空间为 IM 列存储启用时，表空间中的所有表和物化视图默认都为 IM 列存储启用。`INMEMORY` 子句对于表、物化视图和表空间是相同的。在为 IM 列存储启用表空间时，必须在 `INMEMORY` 子句之前使用 `DEFAULT` 存储子句；在为 IM 列存储禁用表空间时，必须在 `NO INMEMORY` 子句之前使用 `DEFAULT` 存储子句。

当表空间为 IM 列存储启用时，表空间中的各个表和物化视图可以具有不同的内存设置，并且各个数据库对象的设置会覆盖表空间的设置。例如，如果表空间设置为 `PRIORITY LOW` 以在内存中填充数据，并且表空间中的某个表设置为 `PRIORITY HIGH`，则该表使用 `PRIORITY HIGH`。

前提条件

确保已为数据库启用 IM 列存储。请参阅"[为数据库启用 IM 列存储](enabling-the-im-column-store.zh.md)"。

要为 IM 列存储启用或禁用表空间：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  运行包含 `INMEMORY` 子句或 `NO INMEMORY` 子句的 `CREATE TABLESPACE` 或 `ALTER TABLESPACE` 语句。
    

示例 4-5 创建表空间并为其启用 IM 列存储

以下示例创建 `users01` 表空间并为其启用 IM 列存储：

```
CREATE TABLESPACE users01 
   DATAFILE 'users01.dbf' SIZE 40M 
   ONLINE
   DEFAULT INMEMORY;
```

本示例使用 `INMEMORY` 子句的默认值。因此，使用 `MEMCOMPRESS FOR QUERY` 和 `PRIORITY NONE`。

示例 4-6 更改表空间以为其启用 IM 列存储

以下示例更改 `users01` 表空间以为其启用 IM 列存储，并为表空间中的数据库对象指定 `FOR CAPACITY HIGH` 压缩，以及为在内存中填充数据指定 `PRIORITY LOW`：

```
ALTER TABLESPACE users01 DEFAULT INMEMORY 
   MEMCOMPRESS FOR CAPACITY HIGH 
   PRIORITY LOW;
```

# 4.5 启用和禁用 IM 列存储的物化视图

您可以为 IM 列存储启用和禁用物化视图。

通过在 `CREATE MATERIALIZED VIEW` 或 `ALTER MATERIALIZED VIEW` 语句中包含 `INMEMORY` 子句，可以为 IM 列存储启用物化视图。通过在 `CREATE MATERIALIZED VIEW` 或 `ALTER MATERIALIZED VIEW` 语句中包含 `NO INMEMORY` 子句，可以为 IM 列存储禁用物化视图。

前提条件

确保已为数据库启用 IM 列存储。请参阅"[为数据库启用 IM 列存储](enabling-the-im-column-store.zh.md)"。

要为 IM 列存储启用或禁用物化视图：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  运行包含 `INMEMORY` 子句或 `NO INMEMORY` 子句的 `CREATE MATERIALIZED VIEW` 或 `ALTER MATERIALIZED VIEW` 语句。
    

示例 4-7 创建物化视图并为其启用 IM 列存储

以下语句创建 `oe.prod_info_mv` 物化视图并为其启用 IM 列存储：

```
CREATE MATERIALIZED VIEW oe.prod_info_mv INMEMORY 
  AS SELECT * FROM oe.product_information;
```

本示例使用 `INMEMORY` 子句的默认值：`MEMCOMPRESS FOR QUERY LOW` 和 `PRIORITY` `NONE`。

示例 4-8 以高数据填充优先级启用 IM 列存储的物化视图

以下语句为 IM 列存储启用 `oe.prod_info_mv` 物化视图：

```
ALTER MATERIALIZED VIEW oe.prod_info_mv INMEMORY PRIORITY HIGH;
```

本示例使用默认压缩：`MEMCOMPRESS FOR QUERY LOW`。

> 另请参阅：
> 
> [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-EE262CA4-01E5-4618-B659-6165D993CA1B)了解有关 `CREATE` 或 `ALTER MATERIALIZED VIEW` 语句的更多信息
