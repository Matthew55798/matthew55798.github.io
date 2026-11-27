内存列存储（IM 列存储）使用针对快速扫描优化的列式格式将表和分区存储在内存中。Oracle 数据库采用精密的架构，同时以列式格式和行格式管理数据。

# 2.1 双格式：列与行

启用 IM 列存储后，系统全局区（SGA）在独立的位置管理数据：内存区（In-Memory Area）和数据库缓冲区缓存（buffer cache）。

IM 列存储以列式格式对数据进行编码：每一列都是一个独立的结构。各列连续存储，从而针对分析型查询进行优化。数据库缓冲区缓存可以修改也在 IM 列存储中填充的对象。不过，缓冲区缓存以传统的行格式存储数据。数据块将行连续存储，从而针对事务进行优化。

下图说明了基于行的存储与列式存储之间的差异。

图 2-1 列式存储与基于行的存储

![alt=图 2-1 的说明如下](../.img/inmem_inmem_3v_012.png)  
[“图 2-1 列式存储与基于行的存储”的说明](img_text/inmem_3v_012.zh.md)

## 2.1.1 内存区中的列式数据

**内存区（In-Memory Area）** 是一个可选的 SGA 组件，其中包含 IM 列存储。

### 2.1.1.1 内存区的大小

内存区由 `INMEMORY_SIZE` 初始化参数控制。默认情况下，内存区的大小为 0，这意味着 IM 列存储处于禁用状态。

要启用 IM 列存储，请将内存区设置为至少 100 MB。该大小显示在 `V$SGA` 中。

内存区与 SGA\_TARGET

内存区从 `SGA_TARGET` 初始化参数设置中扣除。例如，如果将 `SGA_TARGET` 设置为 10 GB，并将 `INMEMORY_SIZE` 设置为 4 GB，则 `SGA_TARGET` 设置的 40% 将分配给内存区。下图说明了这一关系。

图 2-2 INMEMORY\_SIZE 与 SGA\_TARGET

![alt=图 2-2 的说明如下](../.img/inmem_inmem_3v_017.png)  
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

![alt=图 2-3 的说明如下](../.img/inmem_cncpt_vm_380.png)  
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

![alt=图 2-4 的说明如下](../.img/inmem_cncpt_vm_379.png)  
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

![alt=图 2-5 的说明如下](../.img/inmem_inmem_3v_013.png)  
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

![alt=图 2-6 的说明如下](../.img/inmem_cncpt_vm_378.png)  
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

![alt=图 2-7 的说明如下](../.img/inmem_cus_and_imcu.png)  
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

![alt=图 2-8 的说明如下](../.img/inmem_inmem_3v_006.png)  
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

### 2.2.1.3 内存存储索引（In-Memory Storage Indexes）

每个 IMCU（内存压缩单元，In-Memory Compression Unit）头会自动为其 CU（压缩单元，compression unit）创建并管理内存存储索引（IM 存储索引）。IM 存储索引存储 IMCU 内所有列的最小值和最大值。

例如，`sales` 已填充到 IM 列存储中。该表的每个 IMCU 都包含所有列。`sales.prod_id` 列存储在每一个 IMCU 内的一个独立 CU 中。IMCU 头中保存了每个 `prod_id` CU（以及其他每个 CU）的最小值和最大值。

为了消除不必要的扫描，数据库可以根据 SQL 过滤谓词执行 [IMCU 剪除（IMCU pruning）](glossary.zh.md)。数据库只扫描满足查询谓词的 IMCU，如下方图形中 `WHERE prod_id > 14 AND prod_id < 29` 的示例所示。

图 2-9 列式数据的存储索引

![alt=图 2-9 的说明如下](../.img/inmem_inmem_3v_016.png)  
[“图 2-9 列式数据的存储索引”的说明](img_text/inmem_3v_016.zh.md)

## 2.2.2 快照元数据单元（SMUs）

快照元数据单元（SMU）包含与其关联的 IMCU 的元数据和事务信息。

### 2.2.2.1 IMCU 与 SMU

内存区（In-Memory Area）的列式池存储实际数据：IMCU 和 IMEU。内存区中的元数据池存储 SMU。

图 2-10 IMCU 与 SMU

此图显示了数据池中的 IMCU 和元数据池中的 SMU。

![alt=图 2-10 的说明如下](../.img/inmem_inmem_3v_014.png)  
[“图 2-10 IMCU 与 SMU”的说明](img_text/inmem_3v_014.zh.md)

每个 IMCU 都映射到一个独立的 SMU。因此，如果列式数据池包含 100 个 IMCU，那么元数据池就包含 100 个 SMU。SMU 为其关联的 IMCU 存储多种类型的元数据，包括以下内容：

-   对象编号
    
-   列编号
    
-   行的映射信息
    

### 2.2.2.2 事务日志（Transaction Journal）

每个 SMU 都包含一个事务日志。数据库使用事务日志来保持 IMCU 的事务一致性。

与未启用 IM 列存储时一样，数据库使用缓冲区缓存（buffer cache）处理 DML。例如，`UPDATE` 语句可能会修改 IMCU 中的一行。在这种情况下，数据库会将被修改行的 rowid 添加到事务日志中，并将其标记为自该 DML 语句的 SCN 起已过期。如果查询需要访问该行的新版本，则数据库从数据库缓冲区缓存中获取该行。

图 2-11 事务日志

![alt=图 2-11 的说明如下](../.img/inmem_inmem_3v_020.png)  
[“图 2-11 事务日志”的说明](img_text/inmem_3v_020.zh.md)

数据库通过合并列、事务日志和缓冲区缓存的内容来实现读一致性。当 IMCU 在[重新填充（repopulation）](glossary.zh.md)期间被刷新时，查询可以直接从 IMCU 访问最新行。

> 另请参阅：
> 
> “[优化 IM 列存储的重新填充](repopulation-and-dml.zh.md)”，深入讨论了 IM 列存储如何保持事务一致性

## 2.2.3 内存表达式单元（IMEUs）

内存表达式单元（IMEU）是用于存储已物化的内存表达式（IM 表达式）和用户定义的虚拟列的存储容器。

数据库将物化表达式视为与 IMCU 中的其他列一样。从概念上讲，IMEU 是其父 IMCU 的逻辑扩展。正如 IMCU 可以包含多个列一样，IMEU 也可以包含多个虚拟列。

每个 IMEU 恰好映射到一个 IMCU，并映射到相同的行集。IMEU 包含其关联 IMCU 中所含数据的表达式结果。当 IMCU 被填充时，关联的 IMEU 也会被填充。

典型的 IM 表达式涉及一个或多个列（可能包含常量），并且与表中的行一一对应。例如，`employees` 表的某个 IMCU 包含 `weekly_salary` 列的第 1–1000 行。对于存储在此 IMCU 中的行，IMEU 会计算自动检测到的 IM 表达式 `weekly_salary*52`，以及用户定义的虚拟列 `quarterly_salary`（定义为 `weekly_salary*12`）。IMCU 中的第 3 行映射到 IMEU 中的第 3 行。

IMEU 是特定段（segment）的 IMCU 的逻辑扩展。默认情况下，IMEU 从基段继承 `INMEMORY` 子句属性，包括 Oracle 真实应用集群（Oracle RAC）属性（如 `DISTRIBUTE` 和 `DUPLICATE`）。您可以选择性地启用或禁用要在 IMEU 中存储的虚拟列。您还可以为不同的列指定压缩级别。

**相关主题**

-   [关于启用 INMEMORY 列](populating-objects-in-memory.zh.md)
-   [内存视图（In-Memory Views）](views-related-to-im-column-store.zh.md)

# 2.3 表达式统计信息存储（ESS）

**表达式统计信息存储（ESS）** 是由优化器维护的一个仓库，用于存储有关表达式求值的统计信息。ESS 驻留在 SGA 中并持久化到磁盘上。

启用 IM 列存储后，数据库会利用 ESS 来实现其内存表达式（IM 表达式）功能。但是，ESS 独立于 IM 列存储。ESS 是数据库的永久组件，无法禁用。

数据库使用 ESS 来确定表达式是否为“热”（频繁访问）表达式，从而判断其是否为 IM 表达式的候选。在对查询进行硬解析期间，ESS 会在 `SELECT` 列表、`WHERE` 子句、`GROUP BY` 子句等中查找活动表达式。

对于每个段，ESS 维护如下所示的表达式统计信息：

-   执行频率
    
-   求值成本
    
-   求值时间戳
    

优化器根据成本和表达式被求值的次数为每个表达式分配一个加权得分。这些值是近似值而非精确值。越活跃的表达式得分越高。ESS 维护着一个最常访问表达式的内部列表。

使用 `DBMS_INMEMORY_ADMIN` 包控制 IM 表达式的行为。例如，`IME_CAPTURE_EXPRESSIONS` 过程会提示数据库识别并逐渐填充数据库中最热的表达式。`IME_POPULATE_EXPRESSIONS` 过程会强制数据库立即填充这些表达式。

ESS 信息存储在数据字典中，并通过 `DBA_EXPRESSION_STATISTICS` 视图公开。该视图显示优化器在 ESS 中收集的元数据。IM 表达式在 `DBA_IM_EXPRESSIONS` 视图中以系统生成的虚拟列形式公开，并带有前缀字符串 `SYS_IME`。

> 另请参阅：
> 
> -   “[关于 IM 表达式](optimizing-in-memory-expressions.zh.md)”
>     
> -   [Oracle Database SQL 调优指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-44EB8261-A7B1-4402-94ED-5152EE1C5D08)，以了解有关 ESS 的更多信息
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-9617514D-FFED-4B5D-B8C7-FB08FCB9CC91)，以了解有关 `DBA_EXPRESSION_STATISTICS` 视图的更多信息
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-398720DF-7D8D-4418-B395-5F7C5FC85BC5)，以了解有关 `DBMS_INMEMORY_ADMIN` 包的更多信息

# 2.4 内存（In-Memory）进程体系结构

作为对查询和 DML 的响应，服务器进程会扫描列式数据并更新 SMU 元数据。后台进程会将磁盘中的行数据填充到 IM 列存储中。

## 2.4.1 内存协调器进程（IMCO）

内存协调器进程（IMCO）为 IM 列存储管理许多任务。其主要任务是启动列式数据的后台填充和重新填充。

填充是一种流式机制，将行数据转换为列式格式，然后对其进行压缩。IMCO 会自动启动对优先级不是 `NONE` 的 `INMEMORY` 对象的填充。当访问优先级为 `NONE` 的对象时，IMCO 会使用空间管理工作进程（Wnnn）进程填充它们。

当 IM 列存储对象达到陈旧阈值时，IMCO 后台进程还会启动[基于阈值的重新填充（threshold-based repopulation）](glossary.zh.md)。对于 IM 列存储中存在过期条目但未达到[陈旧阈值（staleness threshold）](glossary.zh.md)的任何 IMCU，IMCO 可能会启动[滴流式重新填充（trickle repopulation）](glossary.zh.md)。

滴流式重新填充在后台自动进行。步骤如下：

1.  IMCO 被唤醒。
    
2.  IMCO 确定是否需要执行填充任务，包括 IMCU 中是否存在过期条目。
    
3.  如果 IMCO 发现过期条目，则它会触发一个空间管理工作进程来重新填充 IMCU 中的这些条目。
    
4.  IMCO 休眠两分钟，然后返回步骤 1。
    

> 另请参阅：
> 
> -   “[优化 IM 列存储的重新填充](repopulation-and-dml.zh.md)”
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-86184690-5531-405F-AA05-BB935F57B76D)，以了解有关后台进程的更多信息

## 2.4.2 空间管理工作进程（Wnnn）

空间管理工作进程（Wnnn）代表 IMCO 填充或重新填充数据。

在填充期间，Wnnn 进程负责创建 IMCU、SMU 和 IMEU。在创建 IMEU 时，工作进程会执行以下任务：

-   识别要填充的虚拟列
    
-   创建虚拟列值
    
-   为每一行计算值，将数据转换为列式格式并进行压缩
    
-   在空间层注册对象
    
-   将 IMEU 与其对应的 IMCU 关联
    

> 注意：
> 
> 在 IMEU 创建期间，父 IMCU 仍可用于查询。

在重新填充期间，Wnnn 进程基于现有 IMCU 和事务日志创建 IMCU 的新版本，同时临时保留旧版本。这种机制称为[双缓冲（double buffering）](glossary.zh.md)。

数据库可以快速地将 IM 表达式移入和移出 IM 列存储。例如，如果某个 IMCU 在创建时没有 IMEU，则数据库可以在以后添加 IMEU，而无需强制该 IMCU 经历完整的重新填充机制。

初始化参数 `INMEMORY_MAX_POPULATE_SERVERS` 控制可用于填充的工作进程的最大数量。初始化参数 `INMEMORY_TRICKLE_REPOPULATE_PERCENT` 控制工作进程可执行滴流式重新填充的时间最大百分比。

> 另请参阅：
> 
> -   “[关于手动启用对象进行内存填充](populating-objects-in-memory.zh.md)”
>     
> -   “[关于 IM 列存储的重新填充](repopulation-and-dml.zh.md)”
>     
> -   “[内存（In-Memory）初始化参数](init-parameters-for-im-column-store.zh.md)”
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-86184690-5531-405F-AA05-BB935F57B76D)，以了解有关后台进程的更多信息

## 2.4.3 内存动态扫描（In-Memory Dynamic Scans）

**内存动态扫描（IM 动态扫描）** 使用轻量级线程来并行化内存表扫描。

### 2.4.3.1 IM 动态扫描的用途

当有额外的 CPU 可用时，IM 动态扫描可以加速受 CPU 限制的内存表扫描。

IM 动态扫描自动使用空闲的 CPU 资源并行扫描 IMCU，从而最大化 CPU 利用率。当 CPU 资源可用时，应用程序可以自动获得更快的分析查询结果。由于扫描是动态的，它们可以在不影响现有工作负载的情况下利用多余的 CPU 带宽。

IM 动态扫描比传统的 Oracle 并行执行更灵活，尽管两者并不互斥。动态扫描在一个进程内使用多个轻量级执行线程。通常，动态扫描的性能开销很低。

> 另请参阅：
> 
> [Oracle Database 管理员指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ADMIN-GUID-2BEF5482-CF97-4A85-BD90-9195E41E74EF)，以了解有关 Resource Manager 的更多信息

### 2.4.3.2 IM 动态扫描的工作原理

IM 动态扫描通过并行读取 IMCU 来获得最佳性能。

#### 2.4.3.2.1 关于轻量级线程

**轻量级线程**是一种有助于并行化全表扫描的执行实体。它之所以“轻量级”，是因为它不会产生 Oracle 进程那样较高的内存开销。

> 注意：
> 
> IM 动态扫描使用的轻量级线程不同于多线程 Oracle Database 模型中的常规线程。

轻量级线程共享父前台进程或 PQ 进程（称为[表扫描进程（table scan process）](glossary.zh.md)）的资源，该进程负责协调一组 IMCU 的扫描。线程维护自己独立的执行流。数据库可以通过对线程设置优先级并异步执行它们来并行化扫描。

对于符合条件的查询，进程会分配一个线程池。Resource Manager 会根据数据库主机中的 CPU 数量和系统当前负载自动确定线程池中的线程数。除非空闲时间达到内部阈值（此时数据库会终止这些线程），否则线程池会保持对会话可用，以供后续查询使用。

线程之间的通信完全在进程内进行。因此，在数据库实例级别不会发生争用。

> 另请参阅：
> 
> [Oracle Database 概念](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=CNCPT-GUID-4B460E97-18A0-4F5A-A62F-9608FFD43664)，以了解多线程 Oracle Database 模型

#### 2.4.3.2.2 数据库何时考虑使用 IM 动态扫描

当启用了 CPU 资源计划（例如 `RESOURCE_MANAGER_PLAN=DEFAULT_PLAN`）并且数据库的 CPU 利用率较低时，轻量级线程才会启用。

如果启用了轻量级线程，那么当应用程序查询当前已填充到 IM 列存储中的对象时，数据库会考虑使用 IM 动态扫描。通常，串行或并行查询在具有以下特征时才会成为 IM 动态扫描的候选：

-   访问大量 IMCU 或列
    
-   处理表中的所有行
    
-   属于 CPU 密集型
    

IM 动态扫描需要 Oracle Database Resource Manager（Resource Manager），当 `INMEMORY_SIZE` 大于 `0` 时它会自动启用。Resource Manager 决定何时以及如何使用轻量级线程。轻量级线程是数据库中优先级最低的操作，因为它们利用的是未使用的资源。

> 注意：
> 
> 要执行 IM 动态扫描，`CPU_COUNT` 必须大于或等于 `24`。

#### 2.4.3.2.3 IM 动态扫描的工作原理

Resource Manager 分配轻量级线程来并行化 IMCU 的扫描。

当数据库确定查询可以从 IM 动态扫描中获益时，它通常会按以下步骤进行：

1.  表扫描进程生成一个轻量级线程池。
    
2.  表扫描进程为每个必须扫描的 IMCU 创建一个单独的任务，然后将每个任务添加到任务队列中。
    
3.  Resource Manager 确定可以参与表扫描的线程数。
    
4.  活动线程从任务队列中拾取任务，表扫描进程则消费已完成任务的结果。
    

根据数据库负载，Resource Manager 会在查询运行期间持续调整活动轻量级线程的数量。如果 CPU 资源不可用，则表扫描进程将不使用轻量级线程来执行扫描。

下图演示了 `sales` 表中 12 个 IMCU 的 IM 动态扫描。

图 2-12 IM 动态扫描

![alt=图 2-12 的说明如下](../.img/inmem_inmem_pb_001b.png)  
[“图 2-12 IM 动态扫描”的说明](img_text/inmem_pb_001b.zh.md)

在上图中，数据库主机有 8 个 CPU 内核。基于内部算法，Resource Manager 分配 4 个线程来协助表扫描进程。在此场景中，4 个 CPU 内核保持空闲，可供其他并发数据库操作使用。

### 2.4.3.3 IM 动态扫描的接口

IM 动态扫描是透明的，这意味着它们不需要更改应用程序，并且由 Resource Manager 自动控制。

IM 动态扫描需要 Resource Manager，当 `INMEMORY_SIZE` 大于 `0` 时它会自动启用。不需要特定的资源计划。

几个新的会话统计信息会跟踪 IM 动态扫描的使用情况。每个线程都会将跟踪数据写入单独的跟踪文件。

执行计划保持不变。下图显示了一个示例执行计划。

```
SQL> SELECT MAX(l_quantity) largest_order FROM lineitem;

LARGEST_ORDER
-------------
           50

Elapsed: 00:00:03.41

Execution Plan
----------------------------------------------------------
Plan hash value: 1885658499
-------------------------------------------------------------------------------------------
|Id| Operation                   | Name     |Rows| Bytes |Cost(%CPU)| Time  |Pstart| Pstop|
-------------------------------------------------------------------------------------------
|0| SELECT STATEMENT             |          |    1 |    3| 116K  (4)| 00:00:05 |    |     |
|1|  SORT AGGREGATE              |          |    1 |    3|          |          |    |     |
|2|   PARTITION RANGE ALL        |          | 600M |1716M| 116K  (4)| 00:00:05 |  1 |  84 |
|3|    TABLE ACCESS INMEMORY FULL| LINEITEM | 600M |1716M| 116K  (4)| 00:00:05 |  1 |  84 |
-------------------------------------------------------------------------------------------

NAME                                              VALUE
-------------------------------------------------------
IM scan CUs memcompress for query low              1147
IM scan bytes in-memory                      5.1790E+10
IM scan bytes uncompressed                   7.6722E+10
IM scan CUs columns accessed                       1147
IM scan rows                                  600037902
IM scan rows projected                               29
IM scan (dynamic) rows                        600037902
IM scan (dynamic) multi-threaded scans                1
IM scan (dynamic) tasks processed by thread        1146
```

请考虑该计划的特征：

1.  执行计划保持不变。
    
    请注意，该计划在第 3 步中未提及 IM 动态扫描。但是，在 SQL Monitor 报告中单击双筒望远镜图标会显示“Dynamic Scan Tasks on Thread”（线程上的动态扫描任务）。
    
2.  `IM scan (dynamic) multi-threaded scans` 非零，这意味着数据库使用了 IM 动态扫描。
    
3.  `IM scan CUs memcompress for query low` 表示 `lineitem` 表中存在 1147 个 IMCU。
    
4.  `IM scan (dynamic) tasks processed by thread` 表示并行处理的 IMCU 数量。
    
    该数字为 1146，小于 `IM scan CUs memcompress for query low` 中显示的总数 1147。数据库先在不并行的情况下分析第一个 IMCU，以确定并行化是否值得。由于答案是肯定的，数据库随后并行扫描剩余的 1146 个 IMCU。
    
5.  `IM scan (dynamic) rows` 和 `IM scan rows` 相等，这意味着线程检索了查询所需的所有行。
    

> 另请参阅：
> 
> -   [Oracle Database 管理员指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ADMIN-GUID-E8FABE8D-A781-49BB-B623-98F096DED239)，以了解有关 Resource Manager 的更多信息
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN-GUID-2FBC1B7E-9123-41DD-8178-96176260A639)，了解内存（In-Memory）统计信息的说明

# 2.5 CPU 体系结构：SIMD 向量处理

对于填充在 IM 列存储中的数据，数据库使用 SIMD（单指令多数据，single instruction, multiple data）处理。

SIMD 单元是一种处理器，它使单条指令能够将数据作为一个单元（称为**向量**）来处理，而不是用单独的指令来处理数据。例如，与其使用循环来执行四次加法运算，SIMD 可以将这四组数字加载到向量中并执行一次加法运算。SIMD 处理有时被称为**向量化（vectorization）**。

IM 列存储可最大化 CPU 能够加载到向量寄存器并进行求值的列条目数量。数据库不是逐个求值列中的每个条目，而是通过单条 CPU 指令对一组列值进行求值。SIMD 向量处理使数据库能够每秒扫描数十亿行。

例如，应用程序发出一个查询，以查找 `sales` 表中使用 `promo_id` 值 `9999` 的订单总数。`sales` 表驻留在 IM 列存储中。该查询首先只扫描 `sales.promo_id` 列，如下图所示：

图 2-13 SIMD 向量处理

![alt=图 2-13 的说明如下](../.img/inmem_cncpt_vm_382.png)  
[“图 2-13 SIMD 向量处理”的说明](img_text/cncpt_vm_382.zh.md)

CPU 按如下方式求值数据：

1.  从 `promo_id` 列中将前 8 个值（数量因数据类型和压缩模式而异）加载到 SIMD 寄存器中，然后在单条指令中与值 `9999` 进行比较
    
2.  丢弃这些条目。
    
3.  将另外 8 个值加载到 SIMD 寄存器中，然后以这种方式继续，直到求值完所有条目。
    

## 2.5.1 SIMD 与 Oracle LOB

Oracle Database 18c 为涉及对特定 LOB 列执行 SQL 运算符的查询提供 SIMD 向量支持。

支持的性质取决于 LOB 的类型：

-   内联 LOB（Inline LOBs）
    
    IM 列存储为 IMCU 内的内联 LOB（小于 4 KB 的 LOB）提供连续存储。列式存储消除了从数据库缓冲区缓存组装 LOB 数据的开销，从而加快了查询处理速度。
    
-   非内联 LOB（Out-of-line LOBs）
    
    在这种情况下，IM 列存储只存储 LOB 定位符（40 字节）。非内联列无法从列式优化中获益。
    

上述规则有一个例外。IMEU 可以为定义为 LOB 数据类型的 JSON 列分配最多 32 KB 的连续存储。IMEU 以 [OSON](glossary.zh.md) 格式存储这些列，该格式可以通过 SIMD 处理提供更快的查询性能。

> 另请参阅：
> 
> [Oracle Database SecureFiles 和大对象开发人员指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ADLOB-GUID-1A2B0023-9EE8-48AF-AA76-171D1FC5C241)，以了解有关 LOB 的更多信息

## 2.5.2 SIMD 与 Oracle 数值

对于使用 `QUERY LOW` 压缩的表，`NUMBER` 列使用一种优化格式进行编码，该格式可在硬件中实现原生计算。

SIMD 向量处理使简单的聚合、`GROUP BY` 聚合和算术运算能够显著受益。性能提升取决于聚合在算术计算上花费的时间。某些聚合的性能提升最多可达 9 倍。

> 另请参阅：
> 
> -   "[优化内存中算术运算](optimizing-in-memory-aggregation.zh.md)"
>     
> -   [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF-GUID-9401BC04-81C4-4CD5-99E7-C5E25C83F608)

## 2.5.3 SIMD 与 Exadata 智能闪存缓存

除了以混合列式压缩（Hybrid Columnar Compression）格式存储数据之外，Exadata 智能闪存缓存还可以纯列式格式存储数据。

Exadata 智能扫描（Smart Scan）支持 SIMD 谓词。其优势在于，内存列存储（In-Memory）的性能可以从 DRAM 存储扩展到二级存储。

默认情况下，Exadata 智能闪存缓存使用 `MEMCOMPRESS FOR CAPACITY LOW` 级别压缩数据。若要更改压缩级别或完全禁用列式格式，请使用 `ALTER TABLE ... NO CELLMEMORY` 语句。

> 另请参阅：
> 
> -   "[Exadata 闪存缓存的内存列存储支持](intro-to-in-memory-column-store.zh.md)"
>     
> -   [Oracle Exadata 数据库机系统概述](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=DBMSO-GUID-D3F05A21-F1A8-48D0-AC3C-88AF3D725DCD)
