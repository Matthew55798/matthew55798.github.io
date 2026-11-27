        Marketing,20,employees_rowid
        ```
        
3.  数据库读取 `departments` 的下一行，扫描 `emp_department_ix` 以查找与该部门 ID 对应的 `employees` 行 ID（rowid），并反复执行循环，直到满足客户端请求为止。

    在本示例中，由于 `departments` 中只有两行满足谓词过滤条件，因此数据库仅遍历外层循环两次。从概念上讲，结果集的形式如下：

    ```
    Marketing,20,employees_rowid
    Marketing,20,employees_rowid
    Marketing,20,employees_rowid
    .
    .
    .
    Sales,80,employees_rowid
    Sales,80,employees_rowid
    Sales,80,employees_rowid
    .
    .
    .
    ```
    
2.  根据具体情况，数据库可能会整理上一步获得的缓存的 rowid，以便更高效地访问它们。

3.  对于嵌套循环（nested loop）生成的结果集中的每个 `employees` rowid，数据库都会从 `employees` 中检索一行，以获取请求的值（第 1 步）。

    因此，基本过程是：读取一个 rowid 并检索匹配的 `employees` 行，读取下一个 rowid 并检索匹配的 `employees` 行，依此类推。从概念上讲，结果集的形式如下：

    ```
    Michael,Hartstein,13000,Marketing
    Pat,Fay,6000,Marketing
    John,Russell,14000,Sales
    Karen,Partners,13500,Sales
    Alberto,Errazuriz,12000,Sales
    .
    .
    .
    ```
    

#### 嵌套循环控制

您可以添加 `USE_NL` 提示（hint），指示优化器（optimizer）使用嵌套循环连接（nested loops join）将每个指定表与另一个行源连接，并将指定表用作内部表。

相关的 `USE_NL_WITH_INDEX(table index)` 提示指示优化器使用嵌套循环连接将指定表与另一个行源连接，并将指定表用作内部表。索引是可选的。如果未指定索引，则嵌套循环连接会使用至少有一个连接谓词作为索引键的索引。

示例 9-3 嵌套循环提示

假设优化器为以下查询选择了哈希连接（hash join）：

```
SELECT e.last_name, d.department_name
FROM   employees e, departments d
WHERE  e.department_id=d.department_id;
```

执行计划（execution plan）如下所示：

```
---------------------------------------------------------------------------
|Id | Operation          | Name        | Rows| Bytes |Cost(%CPU)| Time    |
---------------------------------------------------------------------------
| 0 | SELECT STATEMENT   |             |     |       |  5 (100)|          |
|*1 |  HASH JOIN         |             | 106 |  2862 |  5  (20)| 00:00:01 |
| 2 |   TABLE ACCESS FULL| DEPARTMENTS |  27 |   432 |  2   (0)| 00:00:01 |
| 3 |   TABLE ACCESS FULL| EMPLOYEES   | 107 |  1177 |  2   (0)| 00:00:01 |
---------------------------------------------------------------------------
```

要强制使用 `departments` 作为内部表的嵌套循环连接，请像以下查询一样添加 `USE_NL` 提示：

```
SELECT /*+ ORDERED USE_NL(d) */ e.last_name, d.department_name
FROM   employees e, departments d
WHERE  e.department_id=d.department_id;
```

执行计划如下所示：

```
---------------------------------------------------------------------------
| Id | Operation          | Name        | Rows |Bytes |Cost (%CPU)|Time   |
---------------------------------------------------------------------------
|  0 | SELECT STATEMENT   |             |     |      | 34 (100)|          |
|  1 |  NESTED LOOPS      |             | 106 | 2862 | 34   (3)| 00:00:01 |
|  2 |   TABLE ACCESS FULL| EMPLOYEES   | 107 | 1177 |  2   (0)| 00:00:01 |
|* 3 |   TABLE ACCESS FULL| DEPARTMENTS |   1 |   16 |  0   (0)|          |
---------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------
 
   3 - filter("E"."DEPARTMENT_ID"="D"."DEPARTMENT_ID")
```

数据库按如下方式获取结果集：

1.  在嵌套循环中，数据库读取 `employees` 以获取某个员工的姓氏和部门 ID（第 2 步）。例如：

    ```
    De Haan,90
    ```
    
2.  对于上一步获得的行，数据库扫描 `departments` 以查找与 `employees` 部门 ID 匹配的部门名称（第 3 步），并连接结果（第 1 步）。例如：

    ```
    De Haan,Executive
    ```
    
3.  数据库检索 `employees` 中的下一行，从 `departments` 中检索匹配的行，然后重复此过程，直到检索完所有行。

    结果集的形式如下：

    ```
    De Haan,Executive
    Kochnar,Executive
    Baer,Public Relations
    King,Executive
    .
    .
    .
    ```
    

> 另请参阅：
> 
> -   "[连接顺序提示指南](influencing-the-optimizer.zh.md)"，以了解有关 `USE_NL` 提示的更多信息
>     
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF50701)，以了解 `USE_NL` 提示

### 哈希连接

数据库使用**哈希连接（hash join）**连接较大的数据集。

优化器使用两个数据集中较小的一个，基于连接键在内存中构建哈希表（hash table），并使用确定性哈希函数指定哈希表中存储每一行的位置。然后，数据库扫描较大的数据集，探测哈希表以查找满足连接条件的行。

#### 优化器何时考虑使用哈希连接

通常，当必须连接相对大量的数据（或者必须连接小表的较大百分比）且连接为等值连接（equijoin）时，优化器会考虑使用哈希连接。

当较小的数据集能够放入内存时，哈希连接最具成本效益。在这种情况下，成本仅限于对两个数据集各执行一次读取。

由于哈希表位于程序全局区（PGA）中，Oracle Database 可以在不获取闩锁（latch）的情况下访问行。此技术通过避免在数据库缓冲区缓存（buffer cache）中反复获取闩锁和读取块的必要性，从而减少逻辑 I/O（输入/输出）。

如果数据集无法放入内存，则数据库会对行源进行分区，连接将逐分区进行。这可能会占用大量排序区内存，并产生对临时表空间的 I/O。此方法仍然可能是最具成本效益的，尤其是在数据库使用并行查询服务器时。

#### 哈希连接的工作原理

哈希算法接收一组输入，并应用确定性哈希函数生成随机的哈希值。

在哈希连接中，输入值是连接键。输出值是数组（即哈希表）中的索引（槽位，slot）。

##### 哈希表

为了说明哈希表，假设数据库在 `departments` 和 `employees` 的连接中对 `hr.departments` 进行哈希处理。连接键列为 `department_id`。

`departments` 的前 5 行如下所示：

```
SQL> select * from departments where rownum < 6;
 
DEPARTMENT_ID DEPARTMENT_NAME                MANAGER_ID LOCATION_ID
------------- ------------------------------ ---------- -----------
           10 Administration                        200        1700
           20 Marketing                             201        1800
           30 Purchasing                            114        1700
           40 Human Resources                       203        2400
           50 Shipping                              121        1500
```

数据库对表中的每个 `department_id` 应用哈希函数，为每个 ID 生成一个哈希值。出于说明目的，哈希表有 5 个槽位（实际可以有更多或更少）。由于 n 为 `5`，可能的哈希值范围为 `1` 到 `5`。哈希函数可能为这些部门 ID 生成以下值：

```
f(10) = 4
f(20) = 1
f(30) = 4
f(40) = 2
f(50) = 5
```

请注意，哈希函数恰好为部门 `10` 和 `30` 生成了相同的哈希值 `4`。这称为哈希冲突（hash collision）。在这种情况下，数据库使用链表将部门 `10` 和 `30` 的记录放入同一个槽位。从概念上讲，哈希表如下所示：

```
1    20,Marketing,201,1800
2    40,Human Resources,203,2400
3
4    10,Administration,200,1700 -> 30,Purchasing,114,1700
5    50,Shipping,121,1500
```

##### 哈希连接：基本步骤

优化器使用较小的数据源基于连接键在内存中构建哈希表，然后扫描较大的表以查找连接后的行。

基本步骤如下：

1.  数据库对较小的数据集（称为构建表（build table））执行全扫描，然后对每行中的连接键应用哈希函数，以在程序全局区（PGA）中构建哈希表。
    
    用伪代码表示，该算法可能如下所示：
    
    ```
    FOR small_table_row IN (SELECT * FROM small_table)
    LOOP
      slot_number := HASH(small_table_row.join_key);
      INSERT_HASH_TABLE(slot_number,small_table_row);
    END LOOP;
    ```
    
2.  数据库探测第二个数据集（称为探测表（probe table）），并使用成本最低的访问机制。
    
    通常，数据库会对较小和较大的数据集都执行全扫描。用伪代码表示，该算法可能如下所示：
    
    ```
    FOR large_table_row IN (SELECT * FROM large_table)
    LOOP
       slot_number := HASH(large_table_row.join_key);
       small_table_row = LOOKUP_HASH_TABLE(slot_number,large_table_row.join_key);
       IF small_table_row FOUND
       THEN
          output small_table_row + large_table_row;
       END IF;
    END LOOP;
    ```
    
    对于从较大数据集中检索到的每一行，数据库会执行以下操作：
    
    1.  对连接列应用相同的哈希函数，以计算哈希表中相关槽位的编号。
        
        例如，要探测部门 ID `30` 的哈希表，数据库会对 `30` 应用哈希函数，该函数生成哈希值 `4`。
        
    2.  探测哈希表，以确定槽位中是否存在行。
        
        如果不存在行，则数据库处理较大数据集中的下一行。如果存在行，则数据库继续执行下一步。
        
    3.  检查连接列是否匹配。如果发生匹配，则数据库报告这些行或将它们传递到计划中的下一步，然后处理较大数据集中的下一行。
        
        如果哈希表槽位中存在多行，则数据库会遍历行的链表并逐一检查。例如，如果部门 `30` 哈希到槽位 `4`，则数据库会检查每一行，直到找到 `30`。
        

示例 9-4 哈希连接

某个应用程序查询 `oe.orders` 和 `oe.order_items` 表，并使用 `order_id` 列进行连接。

```
SELECT o.customer_id, l.unit_price * l.quantity
FROM   orders o, order_items l
WHERE  l.order_id = o.order_id;
```

执行计划如下所示：

```
--------------------------------------------------------------------------
| Id  | Operation            |  Name        | Rows  | Bytes | Cost (%CPU)|
--------------------------------------------------------------------------
|   0 | SELECT STATEMENT     |              |   665 | 13300 |     8  (25)|
|*  1 |  HASH JOIN           |              |   665 | 13300 |     8  (25)|
|   2 |   TABLE ACCESS FULL  | ORDERS       |   105 |   840 |     4  (25)|
|   3 |   TABLE ACCESS FULL  | ORDER_ITEMS  |   665 |  7980 |     4  (25)|
--------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------
   1 - access("L"."ORDER_ID"="O"."ORDER_ID")
```

由于 `orders` 表相对于 `order_items` 表较小（后者是前者的 6 倍大），数据库会对 `orders` 进行哈希处理。在哈希连接中，构建表的数据集始终出现在操作列表的第一位（第 2 步）。在第 3 步中，数据库随后对较大的 `order_items` 表执行全表扫描，并逐行探测哈希表。

#### 哈希表无法放入 PGA 时哈希连接的工作原理

当哈希表无法完全放入程序全局区（PGA）时，数据库必须使用不同的技术。在这种情况下，数据库使用临时空间来保存哈希表的一部分（称为分区，partition），有时还保存探测哈希表的较大表的一部分。

基本过程如下：

1.  数据库对较小的数据集执行全扫描，然后在程序全局区（PGA）和磁盘上构建哈希桶（hash bucket）数组。
    
    当程序全局区（PGA）哈希区域已满时，数据库会查找哈希表中最大的分区，并将其写入磁盘上的临时空间。数据库将属于该磁盘分区的任何新行存储在磁盘上，而将所有其他行存储在程序全局区（PGA）中。因此，哈希表的一部分位于内存中，另一部分位于磁盘上。
    
2.  数据库对另一个数据集进行第一次读取。
    
    对于每一行，数据库会执行以下操作：
    
    1.  对连接列应用相同的哈希函数，以计算相关哈希桶的编号。
        
    2.  探测哈希表，以确定内存中的桶中是否存在行。
        
        如果哈希值指向内存中的行，则数据库完成连接并返回该行。但是，如果该值指向磁盘上的哈希分区，则数据库会使用与原始数据集相同的分区方案，将该行存储在临时表空间中。
        
3.  数据库逐个读取每个磁盘上的临时分区

4.  数据库将每个分区行与对应的磁盘上临时分区中的行连接。
    

#### 哈希连接控制

`USE_HASH` 提示指示优化器在连接两个表时使用哈希连接。

> 另请参阅：
> 
> -   "[连接顺序提示指南](influencing-the-optimizer.zh.md)"
>     
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF-GUID-FA1147B3-BCAA-41F9-B6A2-8DEDABF1C021)，以了解 `USE_HASH`

### 排序合并连接

排序合并连接（sort merge join）是嵌套循环连接的一种变体。

如果连接中的两个数据集尚未排序，则数据库会对它们进行排序。这些是 `SORT JOIN` 操作。对于第一个数据集中的每一行，数据库会在第二个数据集中探测匹配的行并将它们连接，其起始位置基于上一次迭代中建立的匹配。这就是 `MERGE JOIN` 操作。

图 9-6 排序合并连接

![alt=图 9-6 的说明如下](.img/tgsql_tgsql_vm_081.png)  
[“图 9-6 排序合并连接”的说明](img_text/tgsql_vm_081.zh.md)

#### 优化器何时考虑使用排序合并连接

哈希连接需要一个哈希表并对该表进行一次探测，而排序合并连接则需要两次排序。

当满足以下任一条件时，优化器可能会选择排序合并连接而不是哈希连接来连接大量数据：

-   两个表之间的连接条件不是等值连接，即使用不等条件，例如 `<`、`<=`、`>` 或 `>=`。
    
    与排序合并相反，哈希连接要求等值条件。
    
-   由于其他操作所需的排序，优化器发现使用排序合并的成本更低。
    
    如果存在索引，则数据库可以避免对第一个数据集进行排序。但是，无论是否存在索引，数据库始终会对第二个数据集进行排序。
    

与哈希连接一样，排序合并相对于嵌套循环连接也有同样的优势：数据库在程序全局区（PGA）而不是系统全局区（SGA）中访问行，通过避免在数据库缓冲区缓存中反复获取闩锁和读取块的必要性，从而减少逻辑 I/O。通常，由于排序成本较高，哈希连接的性能优于排序合并连接。但是，排序合并连接相对于哈希连接具有以下优势：

-   在初始排序之后，合并阶段经过优化，从而可以更快地生成输出行。
    
-   当哈希表无法完全放入内存时，排序合并可能比哈希连接更具成本效益。
    
    内存不足的哈希连接需要将哈希表和另一个数据集都复制到磁盘。在这种情况下，数据库可能必须多次从磁盘读取。在排序合并中，如果内存无法容纳两个数据集，则数据库会将它们都写入磁盘，但每个数据集最多只读取一次。
    

#### 排序合并连接的工作原理

与嵌套循环连接一样，排序合并连接读取两个数据集，但如果它们尚未排序，则会对它们进行排序。

对于第一个数据集中的每一行，数据库在第二个数据集中找到起始行，然后读取第二个数据集，直到找到不匹配的行。用伪代码表示，排序合并的高级算法可能如下所示：

```
READ data_set_1 SORT BY JOIN KEY TO temp_ds1
READ data_set_2 SORT BY JOIN KEY TO temp_ds2
 
READ ds1_row FROM temp_ds1
READ ds2_row FROM temp_ds2

WHILE NOT eof ON temp_ds1,temp_ds2
LOOP
    IF ( temp_ds1.key = temp_ds2.key ) OUTPUT JOIN ds1_row,ds2_row
    ELSIF ( temp_ds1.key <= temp_ds2.key ) READ ds1_row FROM temp_ds1
    ELSIF ( temp_ds1.key => temp_ds2.key ) READ ds2_row FROM temp_ds2
END LOOP
```

例如，下表显示了两个数据集 `temp_ds1` 和 `temp_ds2` 中的排序值。

表 9-3 已排序的数据集

| temp\_ds1 | temp\_ds2 |
| --------- | --------- |
| 10        | 20        |
| 20        | 20        |
| 30        | 40        |
| 40        | 40        |
| 50        | 40        |
| 60        | 40        |
| 70        | 40        |
| .         | 60        |
| .         | 70        |
| .         | 70        |

如下表所示，数据库首先读取 `temp_ds1` 中的 `10`，然后读取 `temp_ds2` 中的第一个值。由于 `temp_ds2` 中的 `20` 高于 `temp_ds1` 中的 `10`，数据库停止读取 `temp_ds2`。

表 9-4 从 temp\_ds1 中的 10 开始

| temp\_ds1         | temp\_ds2                       | 操作                                                                                        |
| ----------------- | ------------------------------- | --------------------------------------------------------------------------------------------- |
| 10 \[从此处开始\] | 20 \[从此处开始\] \[在此处停止\] | temp\_ds2 中的 20 高于 temp\_ds1 中的 10。停止。从 temp\_ds1 中的下一行重新开始。 |
| 20                | 20                              | N/A                                                                                           |
| 30                | 40                              | N/A                                                                                           |
| 40                | 40                              | N/A                                                                                           |
| 50                | 40                              | N/A                                                                                           |
| 60                | 40                              | N/A                                                                                           |
| 70                | 40                              | N/A                                                                                           |
| .                 | 60                              | N/A                                                                                           |
| .                 | 70                              | N/A                                                                                           |
| .                 | 70                              | N/A                                                                                           |

数据库继续处理 `temp_ds1` 中的下一个值 `20`。如下表所示，数据库继续遍历 `temp_ds2`。

表 9-5 从 temp\_ds1 中的 20 开始

| temp\_ds1         | temp\_ds2         | 操作                                                                                        |
| ----------------- | ----------------- | --------------------------------------------------------------------------------------------- |
| 10                | 20 \[从此处开始\] | 匹配。继续处理 temp\_ds2 中的下一个值。                                                    |
| 20 \[从此处开始\] | 20                | 匹配。继续处理 temp\_ds2 中的下一个值。                                                    |
| 30                | 40 \[在此处停止\] | temp\_ds2 中的 40 高于 temp\_ds1 中的 20。停止。从 temp\_ds1 中的下一行重新开始。 |
| 40                | 40                | N/A                                                                                           |
| 50                | 40                | N/A                                                                                           |
| 60                | 40                | N/A                                                                                           |
| 70                | 40                | N/A                                                                                           |
| .                 | 60                | N/A                                                                                           |
| .                 | 70                | N/A                                                                                           |
| .                 | 70                | N/A                                                                                           |

数据库继续处理 `temp_ds1` 中的下一行 `30`。数据库从上次匹配的值 `20` 处开始，然后遍历 `temp_ds2` 查找匹配项，如下表所示。

表 9-6 从 temp\_ds1 中的 30 开始

| temp\_ds1         | temp\_ds2                  | 操作                                                                                        |
| ----------------- | -------------------------- | --------------------------------------------------------------------------------------------- |
| 10                | 20                         | N/A                                                                                           |
| 20                | 20 \[从上次匹配处开始\]    | temp\_ds2 中的 20 低于 temp\_ds1 中的 30。继续处理 temp\_ds2 中的下一个值。            |
| 30 \[从此处开始\] | 40 \[在此处停止\]          | temp\_ds2 中的 40 高于 temp\_ds1 中的 30。停止。从 temp\_ds1 中的下一行重新开始。 |
| 40                | 40                         | N/A                                                                                           |
| 50                | 40                         | N/A                                                                                           |
| 60                | 40                         | N/A                                                                                           |
| 70                | 40                         | N/A                                                                                           |
| .                 | 60                         | N/A                                                                                           |
| .                 | 70                         | N/A                                                                                           |
| .                 | 70                         | N/A                                                                                           |

数据库继续处理 `temp_ds1` 中的下一行 `40`。如下表所示，数据库从 `temp_ds2` 中上次匹配的值 `20` 处开始，然后遍历 `temp_ds2` 查找匹配项。

表 9-7 从 temp\_ds1 中的 40 开始

| temp\_ds1         | temp\_ds2                  | 操作                                                                                        |
| ----------------- | -------------------------- | --------------------------------------------------------------------------------------------- |
| 10                | 20                         | N/A                                                                                           |
| 20                | 20 \[从上次匹配处开始\]    | temp\_ds2 中的 20 低于 temp\_ds1 中的 40。继续处理 temp\_ds2 中的下一个值。            |
| 30                | 40                         | 匹配。继续处理 temp\_ds2 中的下一个值。                                                    |
| 40 \[从此处开始\] | 40                         | 匹配。继续处理 temp\_ds2 中的下一个值。                                                    |
| 50                | 40                         | 匹配。继续处理 temp\_ds2 中的下一个值。                                                    |
| 60                | 40                         | 匹配。继续处理 temp\_ds2 中的下一个值。                                                    |
| 70                | 40                         | 匹配。继续处理 temp\_ds2 中的下一个值。                                                    |
| .                 | 60 \[在此处停止\]          | temp\_ds2 中的 60 高于 temp\_ds1 中的 40。停止。从 temp\_ds1 中的下一行重新开始。 |
| .                 | 70                         | N/A                                                                                           |
| .                 | 70                         | N/A                                                                                           |

数据库以这种方式继续，直到匹配 `temp_ds2` 中最后的 `70`。此场景说明，数据库在读取 `temp_ds1` 时，无需读取 `temp_ds2` 中的每一行。这是相对于嵌套循环连接的一个优势。

示例 9-5 使用索引的排序合并连接

以下查询使用 `department_id` 列连接 `employees` 和 `departments` 表，并按 `department_id` 对行排序，如下所示：

```
SELECT e.employee_id, e.last_name, e.first_name, e.department_id, 
       d.department_name
FROM   employees e, departments d
WHERE  e.department_id = d.department_id
ORDER BY department_id;
```

对 `DBMS_XPLAN.DISPLAY_CURSOR` 的查询显示，该计划使用了排序合并连接：

```
---------------------------------------------------------------------------
|Id| Operation                    | Name      |Rows|Bytes|Cost (%CPU)|Time|
---------------------------------------------------------------------------
| 0| SELECT STATEMENT             |            |    |     |5(100)|        |
| 1|  MERGE JOIN                  |            |106 |4028 |5 (20)|00:00:01|
| 2|   TABLE ACCESS BY INDEX ROWID|DEPARTMENTS | 27 | 432 |2  (0)|00:00:01|
| 3|    INDEX FULL SCAN           |DEPT_ID_PK  | 27 |     |1  (0)|00:00:01|
|*4|   SORT JOIN                  |            |107 |2354 |3 (34)|00:00:01|
| 5|    TABLE ACCESS FULL         |EMPLOYEES   |107 |2354 |2  (0)|00:00:01|
---------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------

   4 - access("E"."DEPARTMENT_ID"="D"."DEPARTMENT_ID")
       filter("E"."DEPARTMENT_ID"="D"."DEPARTMENT_ID")
```

这两个数据集分别是 `departments` 表和 `employees` 表。由于索引按 `department_id` 对 `departments` 表排序，数据库可以读取该索引并避免排序（第 3 步）。数据库只需要对 `employees` 表进行排序（第 4 步），这是最耗费 CPU 的操作。

示例 9-6 不使用索引的排序合并连接

您使用 `department_id` 列连接 `employees` 和 `departments` 表，并按 `department_id` 对行排序，如下所示。在本示例中，您指定 `NO_INDEX` 和 `USE_MERGE`，以强制优化器选择排序合并：

```
SELECT /*+ USE_MERGE(d e) NO_INDEX(d) */ e.employee_id, e.last_name, e.first_name, 
       e.department_id, d.department_name
FROM   employees e, departments d
WHERE  e.department_id = d.department_id
ORDER BY department_id;
```

对 `DBMS_XPLAN.DISPLAY_CURSOR` 的查询显示，该计划使用了排序合并连接：

```
---------------------------------------------------------------------------
| Id| Operation           | Name        | Rows| Bytes|Cost (%CPU)|Time    |
---------------------------------------------------------------------------
| 0 | SELECT STATEMENT    |             |     |      |   6 (100)|         |
| 1 |  MERGE JOIN         |             | 106 | 9540 |   6  (34)| 00:00:01|
| 2 |   SORT JOIN         |             |  27 |  567 |   3  (34)| 00:00:01|
| 3 |    TABLE ACCESS FULL| DEPARTMENTS |  27 |  567 |   2   (0)| 00:00:01|
|*4 |   SORT JOIN         |             | 107 | 7383 |   3  (34)| 00:00:01|
| 5 |    TABLE ACCESS FULL| EMPLOYEES   | 107 | 7383 |   2   (0)| 00:00:01|
---------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------

   4 - access("E"."DEPARTMENT_ID"="D"."DEPARTMENT_ID")
       filter("E"."DEPARTMENT_ID"="D"."DEPARTMENT_ID")
```

由于忽略了 `departments.department_id` 索引，优化器执行了一次排序，这使第 2 步和第 3 步的合计成本增加了 67%（从 `3` 增加到 `5`）。

#### 排序合并连接控制

`USE_MERGE` 提示指示优化器使用排序合并连接。

在某些情况下，使用 `USE_MERGE` 提示覆盖优化器的决定可能是有意义的。例如，优化器可以在查询中选择对表执行全表扫描并避免排序操作。但是，由于大表是通过索引和单块读取来访问的，而不是通过更快的全表扫描来访问的，因此成本会增加。

> 另请参阅：
> 
> [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF50702)，以了解 `USE_MERGE` 提示
