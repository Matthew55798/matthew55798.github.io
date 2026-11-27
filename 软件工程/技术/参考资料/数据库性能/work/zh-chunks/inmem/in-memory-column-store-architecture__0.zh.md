内存列存储（IM 列存储）使用针对快速扫描优化的列式格式将表和分区存储在内存中。Oracle 数据库采用精密的架构，同时以列式格式和行格式管理数据。

# 2.1 双格式：列与行

启用 IM 列存储后，系统全局区（SGA）在独立的位置管理数据：内存区（In-Memory Area）和数据库缓冲区缓存（buffer cache）。

IM 列存储以列式格式对数据进行编码：每一列都是一个独立的结构。各列连续存储，从而针对分析型查询进行优化。数据库缓冲区缓存可以修改也在 IM 列存储中填充的对象。不过，缓冲区缓存以传统的行格式存储数据。数据块将行连续存储，从而针对事务进行优化。

下图说明了基于行的存储与列式存储之间的差异。

图 2-1 列式存储与基于行的存储

![alt=图 2-1 的说明如下](.img/inmem_inmem_3v_012.png)  
[“图 2-1 列式存储与基于行的存储”的说明](img_text/inmem_3v_012.zh.md)

## 2.1.1 内存区中的列式数据

**内存区（In-Memory Area）** 是一个可选的 SGA 组件，其中包含 IM 列存储。

### 2.1.1.1 内存区的大小

内存区由 `INMEMORY_SIZE` 初始化参数控制。默认情况下，内存区的大小为 0，这意味着 IM 列存储处于禁用状态。

要启用 IM 列存储，请将内存区设置为至少 100 MB。该大小显示在 `V$SGA` 中。

内存区与 SGA\_TARGET

内存区从 `SGA_TARGET` 初始化参数设置中扣除。例如，如果将 `SGA_TARGET` 设置为 10 GB，并将 `INMEMORY_SIZE` 设置为 4 GB，则 `SGA_TARGET` 设置的 40% 将分配给内存区。下图说明了这一关系。

图 2-2 INMEMORY\_SIZE 与 SGA\_TARGET

![alt=图 2-2 的说明如下](.img/inmem_inmem_3v_017.png)  
[“图 2-2 INMEMORY\_SIZE 与 SGA\_TARGET”的说明](img_text/inmem_3v_017.zh.md)

与 SGA 的其他组件（包括缓冲区缓存和共享池（shared pool））不同，内存区的大小不受自动内存管理控制。当缓冲区缓存或共享池需要更多内存时，数据库不会自动缩小内存区；当内存区空间不足时，也不会自动增大内存区。

内存区的动态调整大小

从 Oracle Database 12c 第 2 版（12.2）开始，您可以使用 `ALTER SYSTEM` 语句动态增大 `INMEMORY_SIZE`。当满足以下条件时，数据库会分配增加的内存：

-   SGA 中有可用的空闲内存。
    
-   `INMEMORY_SIZE` 的新大小至少比当前设置大 128 MB。
    
    > 注：
    > 
    > 不能使用 `ALTER SYSTEM` 来减小 `INMEMORY_SIZE`。
    

`V$INMEMORY_AREA` 和 `V$SGA` 视图会立即反映此更改。

多租户环境中的内存区

在 CDB 中，IM 列存储的大小由 CDB 根中的 `INMEMORY_SIZE` 参数设置。默认情况下，IM 列存储由各 PDB 共享。因此，某个 PDB 可能会耗尽可用内存，从而使其他 PDB “挨饿”（starve）。

在 PDB 内部，您可以使用 `ALTER SYSTEM SET INMEMORY_SIZE` 来限制内存消耗。例如，在 CDB 级别，您可以将 `INMEMORY_SIZE` 设置为 `20G`，然后按如下方式配置各 PDB：

-   在 `hrpdb` 中，将 `INMEMORY_SIZE` 设置为 `0`
    
-   在 `salespdb` 中，将 `INMEMORY_SIZE` 设置为 `10G`
    
-   在 `oepdb` 中，将 `INMEMORY_SIZE` 设置为 `11G`
    

在前面的示例中，PDB 级别的 `INMEMORY_SIZE` 设置合计为 `21G`，尽管 CDB 级别的 `INMEMORY_SIZE` 仅为 `20G`。超额订阅（oversubscription）可确保在某个 PDB 关闭或拔出时，IM 列存储中的宝贵空间不会被浪费。

> 另请参阅：
> 
> -   “[动态增大 IM 列存储的大小](enabling-the-im-column-store.zh.md)”
>     
> -   [Oracle Database Administrator's Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-8F54391B-D42A-4FDA-9D12-E1F81FD113EA)，以了解有关自动内存管理的更多信息
>     
> -   Oracle Database Reference，以了解 [`INMEMORY_SIZE`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-B5BEB6BF-5308-485F-920D-CBB584DDDE8F)、[`V$INMEMORY_AREA`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-EDC517A6-FF55-4294-B348-032A3FC498EB) 和 [`V$SGA`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-4E216A4C-5C7E-43F6-8E2C-CDE442A1CEEC)

### 2.1.1.2 内存区中的内存池

内存区被划分为用于列式数据和元数据的子池。

内存区细分为以下子池：

-   [列式数据池（columnar data pool）](glossary.zh.md)
    
    该子池存储包含列式数据的 IMCU。如 [示例 2-1](in-memory-column-store-architecture.zh.md) 所示，`V$INMEMORY_AREA.POOL` 列将该子池标识为 `1MB POOL`。
    
-   [元数据池（metadata pool）](glossary.zh.md)
    
    该子池存储关于驻留在 IM 列存储中的对象的元数据。如 [示例 2-1](in-memory-column-store-architecture.zh.md) 所示，`V$INMEMORY_AREA.POOL` 列将该子池标识为 `64KB POOL`。
    

图 2-3 内存区中的子池

![alt=图 2-3 的说明如下](.img/inmem_cncpt_vm_380.png)  
[“图 2-3 内存区中的子池”的说明](img_text/cncpt_vm_380.zh.md)

数据库使用内部启发式算法确定两个子池的相对大小。数据库将内存区中的大部分空间分配给列式数据池（1 MB 池）。

> 注：
> 
> Oracle 数据库自动确定子池的大小。您无法更改空间分配。

示例 2-1 V$INMEMORY\_AREA 视图

本示例查询 `V$INMEMORY_AREA` 视图，以确定每个子池中的可用内存量（包含示例输出）：

```
COL POOL FORMAT a9
COL POPULATE_STATUS FORMAT a15
SSELECT POOL, TRUNC(ALLOC_BYTES/(1024*1024*1024),2) "ALLOC_GB",
        TRUNC(USED_BYTES/(1024*1024*1024),2) "USED_GB",
        POPULATE_STATUS
FROM    V$INMEMORY_AREA;

POOL      ALLOC_GB   USED_GB    POPULATE_STATUS
--------- ---------- ---------- ---------------
1MB POOL  7.99       0          DONE
64KB POOL 1.98       0          DONE
```

内存区的当前大小可在 `V$SGA` 中查看：

```
SELECT NAME, VALUE/(1024*1024*1024) "SIZE_IN_GB"
FROM   V$SGA 
WHERE  NAME LIKE '%Mem%';

NAME                 SIZE_IN_GB
-------------------- ----------
In-Memory Area       10
```

在此示例中，分配给子池的内存为 9.97 GB，而内存区的大小为 10 GB。数据库将一小部分内存用于内部管理结构。

> 另请参阅：
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-EDC517A6-FF55-4294-B348-032A3FC498EB)，以了解 `V$INMEMORY_AREA`

## 2.1.2 数据库缓冲区缓存中的行数据

无论 IM 列存储处于启用还是禁用状态，数据库缓冲区缓存都以相同的方式存储和处理数据块。缓冲区 I/O 和缓冲池的功能相同。

IM 列存储使数据能够同时以传统行格式（缓冲区缓存）和列式格式填充到 SGA 中。数据库透明地将 OLTP 查询（如主键查找）发送到缓冲区缓存，而将分析型和报表查询发送到 IM 列存储。在提取数据时，Oracle 数据库还可以在同一查询中从两个内存区域读取数据。

> 注：
> 
> 在执行计划（execution plan）中，操作 `TABLE ACCESS IN MEMORY FULL` 表示部分或全部数据是在 IM 列存储中访问的。

双格式架构不会使内存需求翻倍。缓冲区缓存的运行大小经过优化，远小于数据库的大小。

下图显示了一个示例 IM 列存储。数据库以传统行格式将 `sh.sales` 表存储在磁盘上。SGA 以列式格式将数据存储在 IM 列存储中，并以行格式存储在数据库缓冲区缓存中。

图 2-4 IM 列存储

![alt=图 2-4 的说明如下](.img/inmem_cncpt_vm_379.png)  
[“图 2-4 IM 列存储”的说明](img_text/cncpt_vm_379.zh.md)

IM 列存储支持永久堆组织表（heap-organized table）的所有磁盘数据格式。列式格式不影响存储在数据文件或缓冲区缓存中的数据格式，也不影响撤销数据和联机重做日志记录。

无论 IM 列存储是否启用，数据库都以相同的方式处理 DML 修改，即更新缓冲区缓存、联机重做日志和撤销表空间。不过，数据库使用一种内部机制来跟踪更改，并确保 IM 列存储与数据库其余部分保持一致。例如，如果 `sales` 表已填充到 IM 列存储中，并且应用程序更新了 `sales` 中的一行，则数据库会自动使 IM 列存储中的 `sales` 表副本保持事务一致性。访问 IM 列存储的查询与访问缓冲区缓存的查询始终返回相同的结果。

> 另请参阅：
> 
> [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-4FF66585-E469-4631-9225-29D75594CD14)，以了解有关数据库缓冲区缓存的更多信息

# 2.2 内存存储单元

IM 列存储以优化的存储单元管理数据和元数据，而不是使用传统的 Oracle 数据块。

Oracle 数据库在内存区中维护存储单元。下图概述了内存区以及与其交互的数据库进程。本章其余部分介绍各种内存组件。

图 2-5 IM 列存储：内存与进程架构

![alt=图 2-5 的说明如下](.img/inmem_inmem_3v_013.png)  
[“图 2-5 IM 列存储：内存与进程架构”的说明](img_text/inmem_3v_013.zh.md)

## 2.2.1 内存压缩单元（IMCU）

**内存压缩单元（In-Memory Compression Unit，IMCU）** 是一种压缩的只读存储单元，包含一个或多个列的数据。

IMCU 类似于表空间区（extent）。IMCU 由两部分组成：一组列压缩单元（Column Compression Unit，CU），以及一个包含元数据（如 [IM 存储索引（IM storage index）](glossary.zh.md)）的标头。

### 2.2.1.1 IMCU 与模式对象

IM 列存储将单个对象（表、分区、物化视图）的数据存储在一组 IMCU 中。一个 IMCU 仅存储且只存储一个对象的列式数据。

#### 2.2.1.1.1 IMCU 与 INMEMORY 列

对于指定为 `INMEMORY` 的对象，`INMEMORY` 子句中列出的每一列都包含在每个 IMCU 中。

例如，`sh.sales` 表有 7 列。以下 DDL 语句将表指定为 `INMEMORY`，这意味着 `sales` 的每个 IMCU 都包含这 7 列的列式数据：

```
ALTER TABLE sh.sales INMEMORY MEMCOMPRESS FOR QUERY LOW;
```

INMEMORY 对象中的 NO INMEMORY 列

您可以指定 `INMEMORY` 表中的部分（而非全部）列具有 `INMEMORY` 属性。例如，`sh.customers` 表有 23 列。以下 DDL 语句指定 `sh.customers` 中的 15 列具有 `NO INMEMORY` 属性，这意味着表中的其他 8 列具有 `INMEMORY` 属性：

```
ALTER TABLE sh.customers INMEMORY 
  MEMCOMPRESS FOR QUERY LOW
  NO INMEMORY ( cust_gender, cust_year_of_birth, cust_marital_status,
                cust_postal_code, cust_city, cust_state_province,
                cust_main_phone_number, cust_income_level, cust_credit_limit,
                cust_email, cust_total, cust_total_id, cust_eff_from,
                cust_eff_to, cust_valid );
```

以下查询显示 `sh.customers` 中各列的压缩级别，并指出哪些列是 `NO INMEMORY`：

```
SET LINESIZE 200
COL TABLE_NAME FORMAT a25
COL SEG_COL_ID FORMAT 999
COL COLUMN_NAME FORMAT a25
COL INMEMORY_COMPRESSION FORMAT a11
SELECT SEGMENT_COLUMN_ID AS "SEG_COL_ID", COLUMN_NAME, INMEMORY_COMPRESSION 
FROM   V$IM_COLUMN_LEVEL WHERE TABLE_NAME = 'CUSTOMERS'
ORDER BY SEG_COL_ID;

SEG_COL_ID COLUMN_NAME               INMEMORY_CO
---------- ------------------------- -----------
         1 CUST_ID                   DEFAULT
         2 CUST_FIRST_NAME           DEFAULT
         3 CUST_LAST_NAME            DEFAULT
         4 CUST_GENDER               NO INMEMORY
         5 CUST_YEAR_OF_BIRTH        NO INMEMORY
         6 CUST_MARITAL_STATUS       NO INMEMORY
         7 CUST_STREET_ADDRESS       DEFAULT
         8 CUST_POSTAL_CODE          NO INMEMORY
         9 CUST_CITY                 NO INMEMORY
        10 CUST_CITY_ID              DEFAULT
        11 CUST_STATE_PROVINCE       NO INMEMORY
        12 CUST_STATE_PROVINCE_ID    DEFAULT
        13 COUNTRY_ID                DEFAULT
        14 CUST_MAIN_PHONE_NUMBER    NO INMEMORY
        15 CUST_INCOME_LEVEL         NO INMEMORY
        16 CUST_CREDIT_LIMIT         NO INMEMORY
        17 CUST_EMAIL                NO INMEMORY
        18 CUST_TOTAL                NO INMEMORY
        19 CUST_TOTAL_ID             NO INMEMORY
        20 CUST_SRC_ID               DEFAULT
        21 CUST_EFF_FROM             NO INMEMORY
        22 CUST_EFF_TO               NO INMEMORY
        23 CUST_VALID                NO INMEMORY
```

下图表示填充到 IM 列存储中的 `sh` 模式中的三个表：`customers`、`products` 和 `sales`。在此示例中，每个表指定为 `INMEMORY` 的列数不同。每个表的 IMCU 仅包含 `INMEMORY` 列的数据。

图 2-6 列与 IMCU

![alt=图 2-6 的说明如下](.img/inmem_cncpt_vm_378.png)  
[“图 2-6 列与 IMCU”的说明](img_text/cncpt_vm_378.zh.md)

引用 NO INMEMORY 列的查询

当查询引用 `NO INMEMORY` 列时，表扫描从行存储（row store）而不是 IM 列存储中的 IMCU 检索数据。即使查询中引用的所有其他列都是已填充的 `INMEMORY` 列，也会发生行存储访问。

例如，假设 `customers` 表已填充到 IM 列存储中。`cust_id` 和 `cust_last_name` 列指定为 `INMEMORY`，但 `cust_postal_code` 列指定为 `NO INMEMORY`。您发出以下查询：

```
SELECT cust_id, cust_last_name, cust_postal_code 
FROM   customers 
WHERE  cust_id < 5001
ORDER BY cust_id;
```

在这种情况下，数据库访问行存储，而不是 IM 列存储，即使 `cust_postal_code` 是查询中引用的唯一 `NO INMEMORY` 列。以下查询在谓词中包含 `cust_postal_code`，但在 `SELECT` 列表中不包含，也必须访问行存储：

```
SELECT cust_id, cust_last_name 
FROM   customers 
WHERE  cust_postal_code = 77501
ORDER BY cust_id;
```

> 另请参阅：
> 
> -   “[关于启用 INMEMORY 列](populating-objects-in-memory.zh.md)”
>     
> -   [https://blogs.oracle.com/in-memory/what-happens-if-a-column-is-not-populated](https://blogs.oracle.com/in-memory/what-happens-if-a-column-is-not-populated)，这是一篇关于访问未在 IM 列存储中填充的列的博客文章
>     
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-552E7373-BF93-477D-9DA3-B2C9386F2877)，以了解 `ALTER TABLE` 语句

#### 2.2.1.1.2 内存压缩

IM 列存储使用针对访问速度而非缩减存储进行优化的特殊压缩格式。列式格式使查询能够直接针对压缩列执行。

压缩使扫描和过滤操作能够处理少得多的数据量，从而优化查询性能。Oracle 数据库仅在结果集需要时才解压数据。

IM 列存储中应用的压缩与混合列式压缩（Hybrid Columnar Compression）密切相关。这两种技术都处理列向量。主要区别在于，IM 列存储的列向量针对 SIMD 向量处理进行了优化，而混合列式压缩的列向量则针对磁盘存储进行了优化。

当您启用对象以填充到 IM 列存储中时，可以在 `INMEMORY` 子句中指定压缩类型：`FOR DML`、`FOR QUERY`（`LOW` 或 `HIGH`）、`FOR CAPACITY`（`LOW` 或 `HIGH`）或 `NONE`。

> 另请参阅：
> 
> -   “[内存对象的控制](populating-objects-in-memory.zh.md)”
>     
> -   [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-901A054B-B47F-4ADF-A57B-2074EBB85341)，以了解有关混合列式压缩的更多信息

#### 2.2.1.1.3 IMCU 与行

每个 IMCU 包含表段中行子集的所有列值（包括 NULL 值）。行子集称为颗粒（granule）。

给定段的所有 IMCU 包含大约相同数量的行。Oracle 数据库根据数据类型、数据格式和压缩类型自动确定颗粒的大小。较高的压缩级别会使 IMCU 中包含更多的行。

IMCU 与一组数据库块之间存在一对多映射。如 [示例 2-2](in-memory-column-store-architecture.zh.md) 所示，每个 IMCU 为不同的块集存储各列的值。

IMCU 中的列不进行排序。Oracle 数据库按照从磁盘读取的顺序填充这些列。

IMCU 中的行数决定了 IMCU 占用的空间量。如果目标行数导致 IMCU 增长到超出 1 MB 池中可用的连续 1 MB 区数量，则 IMCU 会创建额外的区（片段）来容纳剩余的列 CU。IMCU 始终以 1 MB 的增量分配空间。

示例 2-2 IMCU 与行子集

在此简化示例中，`customers` 表只有以下 4 列具有 `INMEMORY` 属性：`cust_id`、`cust_first_name`、`cust_last_name` 和 `cust_gender`。表中仅存在 5 行，存储在 2 个数据块中。从概念上讲，第一个数据块按如下方式存储其行：

```
82,Madeline,Li,F;37004,Abel,Embrey,M;1714,Hardy,Gentle,M
```

第二个数据块按如下方式存储行：

```
100439,Uma,Campbell,F;3047,Lucia,Downey,F
```

假设 IMCU 1 存储第一个数据块的数据。在这种情况下，该数据块中 3 行的 `cust_id` 列值在一个 CU 内“纵向”存储，如下所示：

```
82
37004
1714
```

IMCU 2 存储第二个数据块中的数据。这 2 行的 `cust_id` 列值在一个 CU 内存储，如下所示：

```
100439
3047
```

由于 `cust_id` 值是数据块中每行的第一个值，因此 `cust_id` 列位于 IMCU 内的第一个位置。列始终占据相同的位置，因此 Oracle 数据库可以通过读取段的 IMCU 来重建各行。

**相关主题**

-   [内存对象的控制](populating-objects-in-memory.zh.md)

### 2.2.1.2 列压缩单元（CU）

列压缩单元（Column Compression Unit，CU）是 IMCU 中单个列的连续存储。每个 IMCU 有一个或多个 CU。

#### 2.2.1.2.1 CU 的结构

CU 分为主体（body）和标头（header）两部分。

每个 CU 的主体存储 IMCU 中包含的行范围的列值。标头包含有关存储在 CU 主体中的值的元数据，例如 CU 内的最小值和最大值。它还可能包含[本地字典（local dictionary）](glossary.zh.md)，即该列中不同值及其对应字典代码的排序列表。

下图显示了 `sales` 表的一个 IMCU，其中有 4 个 CU：`prod_id`、`cust_id`、`time_id` 和 `channel_id`。每个 CU 存储 IMCU 中包含的行范围的列值。

图 2-7 IMCU 中的 CU

![alt=图 2-7 的说明如下](.img/inmem_cus_and_imcu.png)  
[“图 2-7 IMCU 中的 CU”的说明](img_text/cus_and_imcu.zh.md)

CU 按 rowid 顺序存储值。因此，数据库可以通过“拼接”（stitching）行来回答查询。例如，应用程序发出以下查询：

```
SELECT cust_id, time_id, channel_id
FROM   sales
WHERE  prod_id =5;
```

数据库首先扫描 `prod_id` 列，以查找值为 `5` 的条目。假设数据库在 `prod_id` 列的第二个位置找到 `5`。数据库现在必须为该行找到对应的 `cust_id`、`time_id` 和 `channel_id`。由于 CU 按 rowid 顺序存储数据，数据库可以在这些列的第 2 个位置找到对应的 `cust_id`、`time_id` 和 `channel_id` 值。因此，要回答该查询，数据库必须从 `cust_id`、`time_id` 和 `channel_id` 列的第 2 个位置提取值，然后将该行拼接回去，返回给最终用户。

#### 2.2.1.2.2 本地字典

在 CU 中，本地字典包含不同值及其对应字典代码的列表。

本地字典存储列中包含的符号。下图说明了 CU 如何在 `vehicles` 表中存储 `name` 列。

图 2-8 本地字典

![alt=图 2-8 的说明如下](.img/inmem_inmem_3v_006.png)  
[“图 2-8 本地字典”的说明](img_text/inmem_3v_006.zh.md)

在上图中，CU 仅包含 7 行。此 CU 中的每个不同值（如 `Cadillac` 或 `Audi`）都被分配一个不同的字典代码，例如 `Cadillac` 为 `2`，`Audi` 为 `0`。CU 存储字典代码而不是原始值。

> 注：
> 
> 当数据库为[连接组（join group）](glossary.zh.md)使用[公共字典（common dictionary）](glossary.zh.md)时，本地字典包含对公共字典的引用，而不是符号。例如，对于 `vehicles.name` 列，本地字典不是存储值 `Audi`、`BWM` 和 `Cadillac`，而是存储诸如 `101`、`220` 和 `66` 之类的字典代码。

CU 标头包含列的最小值和最大值。在此示例中，最小值是 `Audi`，最大值是 `Cadillac`。本地字典存储不同值的列表：`Audi`、`BMW` 和 `Cadillac`。它们对应的字典代码（`0`、`1` 和 `2`）是隐式的。每个 IMCU 中 CU 的本地字典独立于其他 IMCU 中的本地字典。

如果查询过滤 Audi 汽车，则数据库仅在此 IMCU 中扫描 `0` 代码。

**相关主题**

-   [连接组如何使用公共字典](optimizing-queries-with-join-groups.zh.md)

> 另请参阅：
> 
> “[连接组如何使用公共字典](optimizing-queries-with-join-groups.zh.md)”
