数据库不会自动填充 `PRIORITY` 设置为 `NONE` 的内存（In-Memory）对象。要填充这些对象，您必须执行 SQL 或 PL/SQL。

本章包含以下主题：

# 5.1 关于手动填充 In-Memory 对象

您可以使用全表扫描、`DBMS_INMEMORY` 程序单元或 `DBMS_INMEMORY_ADMIN.POPULATE_WAIT` 手动填充对象。

如果某个对象的 `PRIORITY` 设置为 `NONE`，而您希望立即填充该对象，则可以使用以下各节所述的选项：

## 5.1.1 使用 SELECT 填充

您可以通过发出强制全表扫描的 `SELECT` 语句来启动填充（population）。

在这种情况下，数据库会读取对象中的每一行，并将其转换为列格式。请注意，以下语句不能保证全表扫描：

```
SELECT COUNT(*) FROM object
```

原因是优化器（optimizer）可能会选择扫描索引。因此，Oracle 建议对 `SELECT COUNT(*)` 查询使用 `FULL` 提示（hint）来强制全表扫描，如下例所示：

```
SELECT /*+ FULL(customers) NO_PARALLEL(customers) */ COUNT(*) FROM customers;
```

> 另请参阅：
> 
> -   "[使用全表扫描填充 In-Memory 表：示例](populating-the-imcs-manually.zh.md)"
>     
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-581F6C91-1395-4ED0-81DE-59AE168FE183) 以了解有关 `FULL` 提示（hint）的更多信息

## 5.1.2 使用 DBMS\_INMEMORY.POPULATE 填充

`DBMS_INMEMORY.POPULATE` 过程可实现与全表扫描相同的目标。

数据库会读取指定对象中的每一行，将其从行格式转换为列格式，然后将其填充到内存列存储（IM 列存储）中。以下 PL/SQL 块将启动对 `customer` 表的填充：

```
BEGIN
  DBMS_INMEMORY.POPULATE( schema_name => 'SH', table_name => 'CUSTOMERS');
END;
/
```

> 另请参阅：
> 
> -   "[使用 POPULATE 过程填充表：示例](populating-the-imcs-manually.zh.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-E3DF69A9-0823-4C00-AB3D-98FD1AEC8629) 以了解 `DBMS_INMEMORY` 包

## 5.1.3 使用 DBMS\_INMEMORY\_ADMIN.POPULATE\_WAIT 填充

`DBMS_INMEMORY_ADMIN.POPULATE_WAIT` 函数会启动对优先级大于或等于指定优先级的所有 `INMEMORY` 对象的填充，并返回填充的状态值。用户指定的时间间隔指定了该函数在将值返回给调用方之前等待的最长时间。

确保对象已填充的示例用例包括：

-   当数据库处于关闭状态时，使用 `STARTUP RESTRICT` 打开数据库，以便只有管理员可以访问数据库，然后以所需的超时设置执行 `POPULATE_WAIT`。如果 `POPULATE_WAIT` 返回 `-1`（表示超时），则重新执行 `POPULATE_WAIT`。当函数返回 `0` 时，禁用受限会话（restricted session），以便非管理员用户可以查询数据库。
    
-   通过使用服务（service）或应用层技术阻止数据库连接。当不存在分析索引，且应用程序依赖 IM 列存储来提供合理的性能时，这些技术可以防止失控查询（runaway queries）。
    

`POPULATE_WAIT` 函数不接受表名作为输入。相反，该函数会为所有 `PRIORITY` 设置大于或等于指定 `priority`（默认为 `LOW`）的 `INMEMORY` 对象提交填充任务。如果 priority 为 `NONE`，则该函数会为所有 `INMEMORY` 对象启动填充。`POPULATE_WAIT` 不适用于外部表（external table），外部表没有优先级设置。

该函数接受填充百分比（默认值为 `100`）和超时时间间隔（默认值为 `99999999` 秒，即 115.74 天）作为输入。执行该函数时，数据库会尝试在超时时间间隔内填充满足指定 `PRIORITY` 条件的对象，然后返回一个表示填充状态的值。

下表说明了 `POPULATE_WAIT` 可能的返回值。只有在 `timeout` 指定的时间间隔结束之前满足条件时，函数才会返回 `0`、`1`、`2` 和 `3`。例如，如果 `timeout` 为 `600`，则只有在 600 秒过去之前发生内存不足错误时，函数才会返回 `1`。只有在数据库完成请求的操作之前超时时间间隔就已结束时，函数才会返回 `-1`。

表 5-1 POPULATE\_WAIT 的返回值

| 常量                            | 值    | 说明                                                                                                                                                                                                                                                                                     |
| ------------------------------ | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POPULATE_TIMEOUT`             | `-1`  | 函数在等待填充完成时超时。返回 `-1` 后，现有的填充作业会继续在后台运行。返回 `-1` 后重新发出 `POPULATE_TIMEOUT` 会重新启动填充；已填充的段不会被删除。                                                                                                                                    |
| `POPULATE_SUCCESS`             | `0`   | 所有满足 `priority` 条件的对象均已按指定的 `percentage` 完成填充。                                                                                                                                                                                                                       |
| `POPULATE_OUT_OF_MEMORY`       | `1`   | 内存池（In-Memory pool）没有足够的内存来将满足 `priority` 条件的对象按指定的 `percentage` 完成填充。                                                                                                                                                                                     |
| `POPULATE_NO_INMEMORY_OBJECTS` | `2`   | 没有 `INMEMORY` 对象满足指定的 `priority` 条件。                                                                                                                                                                                                                                         |
| `POPULATE_INMEMORY_SIZE_ZERO`  | `3`   | 未启用内存列存储（IM 列存储）。                                                                                                                                                                                                                                                           |

> 另请参阅：
> 
> -   "[使用 POPULATE\_WAIT 函数设置超时：示例](populating-the-imcs-manually.zh.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ARPLS-GUID-398720DF-7D8D-4418-B395-5F7C5FC85BC5) 以了解 `DBMS_INMEMORY_ADMIN` 包

## 5.1.4 使用 DBMS\_INMEMORY.REPOPULATE 填充

`DBMS_INMEMORY.REPOPULATE` 强制对当前已填充到 IM 列存储中的表、分区或子分区进行重新填充（repopulation）。

如果在当前尚未填充的 In-Memory 对象上使用此过程，则此过程在功能上等同于 `DBMS_INMEMORY.POPULATE`。

> 另请参阅：
> 
> -   "[使用 REPOPULATE 过程刷新 In-Memory 外部表：示例](populating-the-imcs-manually.zh.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-E3DF69A9-0823-4C00-AB3D-98FD1AEC8629) 以了解 `DBMS_INMEMORY` 包
>     
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-581F6C91-1395-4ED0-81DE-59AE168FE183) 以了解有关 `FULL` 提示（hint）的更多信息

# 5.2 强制对 In-Memory 对象进行初始填充

您可以使用全表扫描、`POPULATE` 过程、`POPULATE_WAIT` 函数或 `REPOPULATE` 过程来强制填充对象。

假设

此任务假定以下条件：

-   已启用 IM 列存储。
    
-   您希望为 In-Memory 填充启用某个表。
    
-   您希望强制将该表立即填充到 IM 列存储中。
    

要强制填充 INMEMORY 表：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有管理员权限的用户身份登录数据库。
    
2.  对表应用 `INMEMORY` 属性。
    
    例如，按如下方式为 IM 填充启用 `sh.customers`：
    
    ```
    ALTER TABLE sh.customers INMEMORY;
    ```
    
    在上例中，默认优先级为 `NONE`。
    
3.  （可选）通过查询 `V$IM_SEGMENTS` 检查填充状态。
    
    例如，使用以下语句（包含示例输出）：
    
    ```
    COL OWNER FORMAT a10;
    COL NAME FORMAT a25;
    COL STATUS FORMAT a10;
    
    SELECT OWNER, SEGMENT_NAME NAME,
           POPULATE_STATUS STATUS
    FROM   V$IM_SEGMENTS
    WHERE  SEGMENT_NAME = 'CUSTOMERS';
    
    no rows selected
    ```
    
    以上输出显示该对象尚未填充到 IM 列存储中。
    
4.  使用以下任一技术启动填充：
    
    -   使用带 `FULL` 提示（hint）的 `SELECT` 查询表中的所有行。
        
        例如，发出以下语句：
        
        ```
        SELECT /*+ FULL(customers) NO_PARALLEL(customers) */ COUNT(*) FROM sh.customers;
        ```
        
    -   执行 `DBMS_INMEMORY.POPULATE` 过程。
        
        例如，按如下方式对 `sh.customers` 执行此过程：
        
        ```
        EXEC DBMS_INMEMORY.POPULATE('SH', 'CUSTOMERS');
        ```
        
    -   执行 `DBMS_INMEMORY.REPOPULATE` 过程。
        
        对于尚未填充的表，此过程在功能上等同于 `POPULATE`。例如，按如下方式对 `sh.customers` 执行此过程：
        
        ```
        EXEC DBMS_INMEMORY.REPOPULATE('SH', 'CUSTOMERS');
        ```
        
    -   执行 `DBMS_INMEMORY_ADMIN.POPULATE_WAIT` 函数。
        
        以下代码示例会填充所有 `INMEMORY` 对象，而不论其 `PRIORITY` 设置如何。该示例指定函数应等待所有对象 100% 填充完成，如果在 1800 秒（30 分钟）内未成功，则应以错误超时。
        
        ```
        VARIABLE b_pop_status NUMBER
        BEGIN
           SELECT DBMS_INMEMORY_ADMIN.POPULATE_WAIT(
                    priority   => 'NONE' ,
                    percentage => 100    ,
                    timeout    => 1800   ,
                    force      => FALSE  )
             INTO :b_pop_status
           FROM   dual;
        END;
        /
        PRINT b_pop_status
        ```
        
5.  （可选）要检查填充状态，请查询 `V$IM_SEGMENTS`。
    
    例如，使用以下语句（包含示例输出）：
    
    ```
    SELECT OWNER, SEGMENT_NAME NAME,
           POPULATE_STATUS STATUS
    FROM   V$IM_SEGMENTS
    WHERE  SEGMENT_NAME = 'CUSTOMERS';
    
    OWN NAME       STATUS
    --- ---------- --------------------
    SH  CUSTOMERS  COMPLETED
    ```
    
    该表现在已填充到 IM 列存储中。
    

> 另请参阅：
> 
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-1CD070FD-2864-452D-B2AA-50E977C4885A) 以了解 `V$IM_SEGMENTS`
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-E3DF69A9-0823-4C00-AB3D-98FD1AEC8629) 以了解 `DBMS_INMEMORY` 子程序

# 5.3 手动填充 In-Memory 表：示例

以下示例说明了如何手动填充 In-Memory 表。

> 另请参阅：
> 
> "[为 IM 列存储启用和禁用表](populating-objects-in-memory.zh.md)"

## 5.3.1 使用全表扫描填充 In-Memory 表：示例

此示例使用全表扫描将 `sh.sales` 表填充到 IM 列存储中。

假定您已以管理员身份登录数据库，并且已发出以下 DDL 语句，以向 `sh.sales` 表添加 `INMEMORY` 子句：

```
ALTER TABLE sh.sales INMEMORY;
```

上述语句使用 `INMEMORY` 子句的默认设置：`MEMCOMPRESS FOR QUERY` 和 `PRIORITY NONE`。由于 `PRIORITY` 为 `NONE`，数据库不会自动将该表填充到 IM 列存储中。以下查询确认 `sh.sales` 表当前尚未填充：

```
COL OWNER FORMAT a10;
COL NAME FORMAT a25;
COL STATUS FORMAT a10;

SELECT OWNER, SEGMENT_NAME NAME,
       POPULATE_STATUS STATUS
FROM   V$IM_SEGMENTS
WHERE  SEGMENT_NAME = 'SALES';

no rows selected
```

以下查询使用 `FULL` 提示（hint）强制对 `sales` 进行全表扫描，从而启动填充（包含示例输出）：

```
SELECT /*+ FULL(sales) NO_PARALLEL(sales) */ COUNT(*) FROM sh.sales;

  COUNT(*)
----------
    918843
```

以下查询显示 `sales` 的填充状态（包含示例输出）：

```
SET PAGESIZE 50000
COL OWNER FORMAT a3
COL NAME FORMAT a10
COL STATUS FORMAT a20

SELECT OWNER, SEGMENT_NAME NAME, 
       POPULATE_STATUS STATUS
FROM   V$IM_SEGMENTS
WHERE  SEGMENT_NAME = 'SALES';

OWN NAME       STATUS
--- ---------- --------------------
SH  SALES      COMPLETED
SH  SALES      COMPLETED
SH  SALES      COMPLETED
SH  SALES      COMPLETED
SH  SALES      COMPLETED
SH  SALES      COMPLETED
SH  SALES      COMPLETED
SH  SALES      COMPLETED
SH  SALES      COMPLETED
SH  SALES      COMPLETED
SH  SALES      COMPLETED
SH  SALES      COMPLETED
SH  SALES      COMPLETED
SH  SALES      COMPLETED
SH  SALES      COMPLETED
SH  SALES      COMPLETED

16 rows selected.
```

以下查询计算表的压缩比（compression ratio）。该查询假定这些表在磁盘上未进一步压缩。

```
COL OWNER FORMAT a5
COL SEGMENT_NAME FORMAT a5
SET PAGESIZE 50000

SELECT v.OWNER, v.SEGMENT_NAME, v.BYTES ORIG_SIZE,
       v.INMEMORY_SIZE IN_MEM_SIZE,
       ROUND(v.BYTES / v.INMEMORY_SIZE, 2) COMP_RATIO
FROM   V$IM_SEGMENTS v
ORDER BY 4;

OWNER SEGME  ORIG_SIZE IN_MEM_SIZE COMP_RATIO
----- ----- ---------- ----------- ----------
SH    SALES     851968     1310720        .65
SH    SALES     835584     1310720        .64
SH    SALES     925696     1310720        .71
SH    SALES     958464     1310720        .73
SH    SALES     950272     1310720        .73
SH    SALES     786432     1310720         .6
SH    SALES     876544     1310720        .67
SH    SALES     753664     1310720        .58
SH    SALES    1081344     1310720        .83
SH    SALES     901120     1310720        .69
SH    SALES     925696     1310720        .71
SH    SALES     933888     1310720        .71
SH    SALES     843776     1310720        .64
SH    SALES     999424     1310720        .76
SH    SALES     581632     1507328        .39
SH    SALES     696320     1507328        .46

16 rows selected.
```

## 5.3.2 使用 POPULATE 过程填充表：示例

此示例使用 `DBMS_INMEMORY.POPULATE` 启动将 `sh.customers` 表填充到 IM 列存储中。

假定您已以管理员身份登录数据库，并且已发出以下 DDL 语句，以向 `sh.customers` 表添加 `INMEMORY` 子句：

```
ALTER TABLE sh.customers INMEMORY;
```

上述语句使用 `INMEMORY` 子句的默认设置：`MEMCOMPRESS FOR QUERY` 和 `PRIORITY NONE`。由于 `PRIORITY` 为 `NONE`，数据库不会自动将该表填充到 IM 列存储中。以下查询确认 `sh.customers` 表当前尚未填充：

```
COL OWNER FORMAT a10;
COL NAME FORMAT a25;
COL STATUS FORMAT a10;

SELECT OWNER, SEGMENT_NAME NAME,
       POPULATE_STATUS STATUS
FROM   V$IM_SEGMENTS
WHERE  SEGMENT_NAME = 'CUSTOMERS';

no rows selected
```

以下 PL/SQL 代码使用 `POPULATE` 过程启动填充：

```
EXEC DBMS_INMEMORY.POPULATE('SH', 'CUSTOMERS');
```

以下查询显示 `customers` 的填充状态（包含示例输出）：

```
SELECT OWNER, SEGMENT_NAME NAME,
       POPULATE_STATUS STATUS
FROM   V$IM_SEGMENTS
WHERE  SEGMENT_NAME = 'CUSTOMERS';

OWN NAME       STATUS
--- ---------- --------------------
SH  CUSTOMERS  COMPLETED
```

## 5.3.3 使用 POPULATE\_WAIT 函数设置超时：示例

此示例使用 `DBMS_INMEMORY_ADMIN.POPULATE_WAIT` 填充所有 In-Memory 表，而不论其优先级设置如何。

示例 5-1 为 In-Memory 填充指定超时时间间隔

在此示例中，数据库包含多个具有不同优先级设置的 In-Memory 表。您的目标是在受限的数据库会话中将每个 In-Memory 表填充到 100% 完成，然后禁用受限会话，以便可以保证应用程序只查询 In-Memory 表示（representation）。

假定数据库已关闭。在 SQL\*Plus 中，您以 `SYSDBA` 身份连接到空闲实例，然后执行以下命令（包含示例输出）：

```
SQL> STARTUP RESTRICT
ORACLE instance started.

Total System Global Area 1157624280 bytes
Fixed Size                  8839640 bytes
Variable Size             754974720 bytes
Database Buffers           16777216 bytes
Redo Buffers                7933952 bytes
In-Memory Area            369098752 bytes
Database mounted.
Database opened.
```

数据库已打开，但只有管理用户可以访问。您在 SQL\*Plus 中执行以下语句（示例输出以粗体显示）：

```
VARIABLE b_pop_status NUMBER

SELECT DBMS_INMEMORY_ADMIN.POPULATE_WAIT(
         priority   => 'NONE' ,
         percentage => 100    ,
         timeout    => 300    )
  INTO b_pop_status
FROM   DUAL;

PRINT b_pop_status
-1
```

5 分钟后，函数返回数字 `–1`。此代码表示函数在等待填充完成时超时。5 分钟不足以填充所有 `INMEMORY` 表。您重新执行 `SELECT` 语句，指定 30 分钟的超时：

```
SELECT DBMS_INMEMORY_ADMIN.POPULATE_WAIT(
         priority   => 'NONE' ,
         percentage => 100    ,
         timeout    => 1800   )
  INTO b_pop_status
FROM   DUAL;

PRINT b_pop_status
0
```

8 分钟后，函数返回数字 `0`。此代码表示所有表均已完全填充。您现在禁用受限会话，以便应用程序可以开始查询 In-Memory 对象，并完全确信只会访问 In-Memory 表示：

```
ALTER SYSTEM DISABLE RESTRICTED SESSION;
```

## 5.3.4 使用 DBMS\_INMEMORY.POPULATE 填充 In-Memory 外部表：示例

此示例填充具有 `INMEMORY` 选项的外部表。

此示例假定您使用 `sh_sales.csv` 文件创建了具有 `INMEMORY` 选项的外部表 `sh.admin_ext_sales`。

`admin_ext_sales` 表尚未填充。从 Oracle Database 19c 开始，全表扫描填充外部表的方式与填充标准表的方式相同。但是，在此场景中，您选择使用 `DBMS_INMEMORY` 包来启动填充。

> 注：
> 
> 查询 In-Memory 外部表的会话必须将初始化参数 `QUERY_REWRITE_INTEGRITY` 设置为 `stale_tolerated`。
> 
> 务必牢记，如果修改了外部表，则 IM 列存储的结果将是未定义的。如果分区被更改（通过删除或添加值），结果同样是未定义的。这可能导致基于 IM 与基于非 IM 的扫描结果存在差异。您可以运行 `DBMS_INMEMORY.REPOPULATE` 来刷新 IM 存储，使其与表数据重新同步。

要填充该表，请执行以下步骤：

1.  以用户 `sh` 身份登录。
    
2.  在数据库会话中设置 `QUERY_REWRITE_INTEGRITY`：
    
    ```
    ALTER SESSION SET QUERY_REWRITE_INTEGRITY=stale_tolerated;
    ```
    
3.  执行以下 PL/SQL 程序：
    
    ```
    EXEC DBMS_INMEMORY.POPULATE('SH', 'ADMIN_EXT_SALES');
    ```
    
4.  通过查询 `V$IM_SEGMENTS` 检查填充状态：
    
    ```
    COL OWNER FORMAT a3
    COL NAME FORMAT a15
    COL STATUS FORMAT a9
    
    SELECT OWNER, SEGMENT_NAME NAME, 
           POPULATE_STATUS STATUS
    FROM   V$IM_SEGMENTS;
    
    OWN NAME            STATUS
    --- --------------- ---------
    SH  ADMIN_EXT_SALES COMPLETED
    ```
    
    以上输出显示 `admin_ext_sales` 表已填充
    

> 另请参阅：
> 
> -   "[In-Memory 视图](views-related-to-im-column-store.zh.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-DE324946-9889-49A6-A379-4ACEEF99C184) 以了解有关 `DBMS_INMEMORY.POPULATE` 的更多信息
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-23655494-DF65-4F0E-A89F-8333222297F5) 以了解 `QUERY_REWRITE_INTEGRITY` 初始化参数

## 5.3.5 使用 REPOPULATE 过程刷新 In-Memory 外部表：示例

此示例重新填充当前已填充的 In-Memory 外部表。

此示例假定您使用逗号分隔的平面文件 `/tmp/data/sh_sales.csv` 创建了具有 `INMEMORY` 选项的 `sh.admin_ext_sales` 表，并且已将该表填充到 IM 列存储中。

假定您按如下方式向 `/tmp/data/sh_sales.csv` 添加一条记录：

```
echo "148,8787,23-NOV-01,2,999,1,23.43" >> /tmp/data/sh_sales.csv
```

与内部表不同，外部表不使用自动重新填充机制。要刷新外部表，必须使用以下任一技术：

-   调用 `DBMS_INMEMORY.REPOPULATE` 过程
    
-   将表指定为 `NO INMEMORY`，再将其指定为 `INMEMORY`，然后执行全表扫描
    

以下示例使用 `REPOPULATE` 过程强制 IM 列存储刷新 `admin_ext_sales`：

```
EXEC DBMS_INMEMORY.REPOPULATE('SH', 'ADMIN_EXT_SALES');
```

> 另请参阅：
> 
> -   "[创建 In-Memory 外部表：示例](populating-objects-in-memory.zh.md)"
>     
> -   "[IM 列存储重新填充的控制](repopulation-and-dml.zh.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-DE324946-9889-49A6-A379-4ACEEF99C184) 以了解有关 `DBMS_INMEMORY.REPOPULATE` 的更多信息
