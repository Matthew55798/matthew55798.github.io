# 15 控制优化器统计信息的使用

使用 `DBMS_STATS`，您可以指定优化器在何时以及如何使用统计信息。

## 锁定和解锁优化器统计信息

您可以锁定统计信息以防止其发生变化。

统计信息锁定后，在解锁之前您无法对统计信息进行修改。在静态环境中，当您希望确保统计信息和由此产生的执行计划永不变更时，锁定过程非常有用。例如，您可能希望防止 `DBMS_STATS_JOB` 进程在表或模式上收集新的统计信息，例如高度易变的表。

当您锁定某个表的统计信息时，所有依赖的统计信息都会被锁定。被锁定的统计信息包括表统计信息、列统计信息、直方图（histogram）以及依赖的索引统计信息。即使统计信息处于锁定状态，您也可以通过在各种 `DBMS_STATS` 过程（例如 `DELETE_*_STATS` 和 `RESTORE_*_STATS`）中将 `FORCE` 参数的值设置为 `true` 来覆盖统计信息。

### 锁定统计信息

`DBMS_STATS` 包提供了两个用于锁定统计信息的过程：`LOCK_SCHEMA_STATS` 和 `LOCK_TABLE_STATS`。

假设

本教程假设如下：

-   您已在 `oe.orders` 表和 `hr` 模式上收集了统计信息。
    
-   您希望防止 `oe.orders` 表统计信息和 `hr` 模式统计信息发生变化。
    

要锁定统计信息：

1.  启动 SQL\*Plus，并以 `oe` 用户身份连接到数据库。
    
2.  锁定 `oe.orders` 上的统计信息。
    
    例如，执行以下 PL/SQL 程序：
    
    ```
    BEGIN
      DBMS_STATS.LOCK_TABLE_STATS('OE','ORDERS');
    END;
    /
    ```
    
3.  以 `hr` 用户身份连接到数据库。
    
4.  锁定 `hr` 模式中的统计信息。
    
    例如，执行以下 PL/SQL 程序：
    
    ```
    BEGIN
      DBMS_STATS.LOCK_SCHEMA_STATS('HR');
    END;
    /
    ```
    

> 另请参阅：
> 
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-77225DE6-28D1-4064-9531-87BB1CFB4405)，了解 `DBMS_STATS.LOCK_TABLE_STATS` 过程

### 解锁统计信息

`DBMS_STATS` 包提供了两个用于解锁统计信息的过程：`UNLOCK_SCHEMA_STATS` 和 `UNLOCK_TABLE_STATS`。

假设

本教程假设如下：

-   您已锁定 `oe.orders` 表和 `hr` 模式上的统计信息。
    
-   您希望解锁这些统计信息。
    

要解锁统计信息：

1.  启动 SQL\*Plus，并以 `oe` 用户身份连接到数据库。
    
2.  解锁 `oe.orders` 上的统计信息。
    
    例如，执行以下 PL/SQL 程序：
    
    ```
    BEGIN
      DBMS_STATS.UNLOCK_TABLE_STATS('OE','ORDERS');
    END;
    /
    ```
    
3.  以 `hr` 用户身份连接到数据库。
    
4.  解锁 `hr` 模式中的统计信息。
    
    例如，执行以下 PL/SQL 程序：
    
    ```
    BEGIN
      DBMS_STATS.UNLOCK_SCHEMA_STATS('HR');
    END;
    /
    ```
    

> 另请参阅：
> 
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-690DF3FA-E225-4959-8836-5458F17217D5)，了解 `DBMS_STATS.UNLOCK_TABLE_STATS` 过程

## 发布待定优化器统计信息

默认情况下，数据库会在统计信息收集结束时自动发布统计信息。

或者，您可以使用[待定统计信息（pending statistics）](glossary.zh.md)来保存统计信息，而不会在收集结束后立即发布这些统计信息。此技术在会话中测试使用待定统计信息的查询时非常有用。当测试结果令人满意时，您可以发布统计信息，使其对整个数据库可用。

### 关于待定优化器统计信息

与已发布统计信息一样，数据库将待定统计信息存储在数据字典中。

默认情况下，优化器使用已发布统计信息。您可以通过将 `OPTIMIZER_USE_PENDING_STATISTICS` 初始化参数设置为 `true`（默认值为 `false`）来更改默认行为。

下图的上半部分显示优化器为 `sh.customers` 表收集统计信息，并将其以待定状态存储在数据字典中。下图的下半部分显示优化器仅使用已发布统计信息来处理对 `sh.customers` 的查询。

图 15-1 已发布和待定统计信息

![alt=图 15-1 的说明如下](../.img/tgsql_tgsql_vm_039.png)  
[“图 15-1 已发布和待定统计信息”的说明](img_text/tgsql_vm_039.zh.md)

在某些情况下，优化器可以组合使用已发布统计信息和待定统计信息。例如，数据库为 `customers` 表同时存储已发布统计信息和待定统计信息。对于 `orders` 表，数据库仅存储已发布统计信息。如果 `OPTIMIZER_USE_PENDING_STATS = true`，则优化器对 `customers` 使用待定统计信息，对 `orders` 使用已发布统计信息。如果 `OPTIMIZER_USE_PENDING_STATS = false`，则优化器对 `customers` 和 `orders` 均使用已发布统计信息。

> 另请参阅：
> 
> [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10288)，了解 `OPTIMIZER_USE_PENDING_STATISTICS` 初始化参数

### 发布优化器统计信息的用户界面

您可以使用 `DBMS_STATS` 包执行与发布统计信息相关的操作。

下表列出了相关的程序单元。

表 15-1 与发布优化器统计信息相关的 DBMS\_STATS 程序单元

| 程序单元              | 说明                                                                                                                                                                                                                                                                                          |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET_PREFS`           | 检查统计信息是否在 `DBMS_STATS` 收集后立即自动发布。对于 `PUBLISH` 参数，`true` 表示数据库收集统计信息时必须发布这些统计信息，而 `false` 表示数据库必须保持统计信息处于待定状态。                                                                                                             |
| `SET_TABLE_PREFS`     | 在表级别将 `PUBLISH` 设置设为 `true` 或 `false`。                                                                                                                                                                                                                                             |
| `SET_SCHEMA_PREFS`    | 在模式级别将 `PUBLISH` 设置设为 `true` 或 `false`。                                                                                                                                                                                                                                           |
| `PUBLISH_PENDING_STATS` | 发布所有对象或仅指定对象的有效待定统计信息。                                                                                                                                                                                                                                                  |
| `DELETE_PENDING_STATS`  | 删除待定统计信息。                                                                                                                                                                                                                                                                            |
| `EXPORT_PENDING_STATS`  | 导出待定统计信息。                                                                                                                                                                                                                                                                            |

初始化参数 `OPTIMIZER_USE_PENDING_STATISTICS` 决定数据库在存在待定统计信息时是否使用这些统计信息。默认值为 `false`，这意味着优化器仅使用已发布统计信息。将其设置为 `true` 可指定优化器改用任何现有的待定统计信息。最佳实践是在会话级别而不是数据库级别设置此参数。

您可以通过数据字典视图访问有关已发布统计信息的信息。[表 15-2](controlling-the-use-of-optimizer-statistics.zh.md) 列出了相关视图。

表 15-2 与发布优化器统计信息相关的视图

| 视图                          | 说明                                                                                                                                         |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `USER_TAB_STATISTICS`         | 显示当前用户可访问的表的优化器统计信息。                                                                                                    |
| `USER_TAB_COL_STATISTICS`     | 显示从 `ALL_TAB_COLUMNS` 中提取的列统计信息和直方图信息。                                                                                    |
| `USER_PART_COL_STATISTICS`    | 显示当前用户拥有的表分区的列统计信息和直方图信息。                                                                                          |
| `USER_SUBPART_COL_STATISTICS` | 描述当前用户拥有的分区对象的子分区的列统计信息和直方图信息。                                                                                |
| `USER_IND_STATISTICS`         | 显示当前用户可访问的索引的优化器统计信息。                                                                                                  |
| `USER_TAB_PENDING_STATS`      | 描述当前用户可访问的表、分区和子分区的待定统计信息。                                                                                        |
| `USER_COL_PENDING_STATS`      | 描述当前用户可访问的列的待定统计信息。                                                                                                      |
| `USER_IND_PENDING_STATS`      | 描述使用 `DBMS_STATS` 包收集的、当前用户可访问的表、分区和子分区的待定统计信息。                                                            |

> 另请参阅：
> 
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS059)，了解 `DBMS_STATS` 包
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN26639)，了解 `USER_TAB_PENDING_STATS` 及相关视图

### 管理已发布和待定统计信息

本节说明如何使用 `DBMS_STATS` 程序单元来更改优化器统计信息的发布行为，以及如何导出和删除这些统计信息。

假设

本教程假设如下：

-   您希望更改 `sh.customers` 和 `sh.sales` 表的首选项，使新收集的统计信息处于待定状态。
    
-   您希望当前会话使用待定统计信息。
    
-   您希望收集并发布 `sh.customers` 表上的待定统计信息。
    
-   您收集了 `sh.sales` 表上的待定统计信息，但决定在不发布的情况下将其删除。
    
-   您希望更改 `sh.customers` 和 `sh.sales` 表的首选项，使新收集的统计信息被发布。
    

要管理已发布和待定统计信息：

1.  启动 SQL\*Plus，并以 `sh` 用户身份连接到数据库。
    
2.  查询全局优化器统计信息发布设置。
    
    运行以下查询（包含示例输出）：
    
    ```
    sh@PROD> SELECT DBMS_STATS.GET_PREFS('PUBLISH') PUBLISH FROM DUAL;
    
    PUBLISH
    -------
    TRUE
    ```
    
    `true` 值表示数据库在收集统计信息的同时发布这些统计信息。除非已设置特定的表首选项，否则每个表都使用此值。
    
    使用 `GET_PREFS` 时，您还可以指定模式和表名。如果设置了表首选项，该函数将返回表首选项；否则，该函数将返回全局首选项。
    
3.  查询待定统计信息。
    
    例如，运行以下查询（包含示例输出）：
    
    ```
    sh@PROD> SELECT * FROM USER_TAB_PENDING_STATS;
     
    no rows selected
    ```
    
    此示例显示数据库当前未存储 `sh` 模式的任何待定统计信息。
    
4.  更改 `sh.customers` 表的发布首选项。
    
    例如，执行以下过程，使统计信息被标记为待定状态：
    
    ```
    BEGIN
      DBMS_STATS.SET_TABLE_PREFS('sh', 'customers', 'publish', 'false');
    END;
    /
    ```
    
    随后，当您在 `customers` 表上收集统计信息时，数据库不会在收集作业完成时自动发布统计信息。相反，数据库会将新收集的统计信息存储在 `USER_TAB_PENDING_STATS` 表中。
    
5.  收集 `sh.customers` 的统计信息。
    
    例如，运行以下程序：
    
    ```
    BEGIN
      DBMS_STATS.GATHER_TABLE_STATS('sh','customers');
    END;
    /
    ```
    
6.  查询待定统计信息。
    
    例如，运行以下查询（包含示例输出）：
    
    ```
    sh@PROD> SELECT TABLE_NAME, NUM_ROWS FROM USER_TAB_PENDING_STATS;
     
    TABLE_NAME                       NUM_ROWS
    ------------------------------ ----------
    CUSTOMERS                           55500
    ```
    
    此示例显示数据库现在存储了 `sh.customers` 表的待定统计信息。
    
7.  指示优化器在此会话中使用待定统计信息。
    
    如下所示，将初始化参数 `OPTIMIZER_USE_PENDING_STATISTICS` 设置为 `true`：
    
    ```
    ALTER SESSION SET OPTIMIZER_USE_PENDING_STATISTICS = true;
    ```
    
8.  运行一个工作负载。
    
    以下示例更改所有名为 Bruce Chalmers 的客户的电子邮件地址：
    
    ```
    UPDATE  sh.customers 
      SET   cust_email='ChalmersB@company.example.icom' 
      WHERE cust_first_name = 'Bruce' 
      AND   cust_last_name = 'Chalmers';
    COMMIT;
    ```
    
    在编译此会话中的所有 SQL 语句时，优化器将使用待定统计信息而不是已发布统计信息。
    
9.  发布 `sh.customers` 的待定统计信息。
    
    例如，执行以下程序：
    
    ```
    BEGIN
      DBMS_STATS.PUBLISH_PENDING_STATS('SH','CUSTOMERS');
    END;
    /
    ```
    
10.  更改 `sh.sales` 表的发布首选项。
     
     例如，执行以下程序：
     
     ```
     BEGIN
       DBMS_STATS.SET_TABLE_PREFS('sh', 'sales', 'publish', 'false');
     END;
     /
     ```
     
     随后，当您在 `sh.sales` 表上收集统计信息时，数据库不会在收集作业完成时自动发布统计信息。相反，数据库会将统计信息存储在 `USER_TAB_PENDING_STATS` 表中。
     
11.  收集 `sh.sales` 的统计信息。
     
     例如，运行以下程序：
     
     ```
     BEGIN
       DBMS_STATS.GATHER_TABLE_STATS('sh','sales');
     END;
     /
     ```
     
12.  删除 `sh.sales` 的待定统计信息。
     
     假设您改变了主意，现在想要删除 `sh.sales` 的待定统计信息。运行以下程序：
     
     ```
     BEGIN
       DBMS_STATS.DELETE_PENDING_STATS('sh','sales');
     END;
     /
     ```
     
13.  将 `sh.customers` 和 `sh.sales` 表的发布首选项更改回默认设置。
     
     例如，执行以下程序：
     
     ```
     BEGIN
       DBMS_STATS.SET_TABLE_PREFS('sh', 'customers', 'publish', null);
       DBMS_STATS.SET_TABLE_PREFS('sh', 'sales', 'publish', null);
     END;
     /
     ```
     

## 创建用于测试的人工优化器统计信息

为了在测试时向优化器提供用户创建的统计信息，您可以使用 `DBMS_STATS.SET_*_STATS` 过程。这些过程向优化器提供指定统计信息的人工值。

### 关于人工优化器统计信息

出于测试目的，您可以使用 `DBMS_STATS.SET_*_STATS` 过程手动为表、索引或系统创建人工统计信息。

当 `stattab` 为 null 时，`DBMS_STATS.SET_*_STATS` 过程会直接将人工统计信息插入数据字典。或者，您也可以指定一个用户创建的表。

> 警告：
> 
> `DBMS_STATS.SET_*_STATS` 过程仅用于开发测试。请勿在生产数据库中使用它们。如果您在数据字典中设置了统计信息，则 Oracle Database 会将所设置的统计信息视为“真实”统计信息，这意味着当人工统计信息不符合陈旧性标准时，统计信息收集作业可能不会重新收集这些人工统计信息。

`DBMS_STATS.SET_*_STATS` 过程的典型用例包括：

-   演示执行计划（execution plan）如何随表中行数或块数的变化而改变
    
    例如，`SET_TABLE_STATS` 可以将小型或空表中的行数和块数设置为较大的数值。当您使用更改后的统计信息执行查询时，优化器可能会更改执行计划。例如，行数增加可能导致优化器选择索引扫描而不是全表扫描。通过尝试不同的值，您可以了解优化器将如何随着时间推移更改其执行计划。
    
-   为临时表创建符合实际的统计信息
    
    您可能希望了解当多个 SQL 语句中引用了大型临时表时优化器会做什么。您可以创建一个常规表，加载具有代表性的数据，然后使用 `GET_TABLE_STATS` 检索统计信息。创建临时表后，您可以通过调用 `SET_TABLE_STATS` “欺骗”优化器使用这些统计信息。
    

可选地，您可以为用户创建的表中的统计信息指定唯一 ID。`SET_*_STATS` 过程具有对应的 `GET_*_STATS` 过程。

表 15-3 用于设置优化器统计信息的 DBMS\_STATS 过程

| DBMS\_STATS 过程     | 说明                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SET_TABLE_STATS`    | 使用 `numrows`、`numblks` 和 `avgrlen` 等参数设置表或分区统计信息。如果数据库使用内存列存储（In-Memory Column Store），您可以将 `im_imcu_count` 设置为表或分区中的 IMCU（内存压缩单元）数量，并将 `im_block_count` 设置为表或分区中的块数。对于外部表，`scanrate` 指定数据扫描速率（MB/秒）。优化器使用缓存数据来估算索引或统计信息表访问的缓存块数。总成本包括从磁盘读取数据块的 I/O（输入/输出）成本、从缓冲区缓存（buffer cache）读取缓存块的 CPU 成本以及处理数据的 CPU 成本。 |
| `SET_COLUMN_STATS`   | 使用 `distcnt`、`density`、`nullcnt` 等参数设置列统计信息。在此过程的处理用户定义统计信息的版本中，使用 `stattypname` 指定要存储在数据字典中的统计信息类型。                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `SET_SYSTEM_STATS`   | 使用 `iotfrspeed`、`sreadtim` 和 `cpuspeed` 等参数设置系统统计信息。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `SET_INDEX_STATS`    | 使用 `numrows`、`numlblks`、`avglblk`、`clstfct` 和 `indlevel` 等参数设置索引统计信息。在此过程的处理用户定义统计信息的版本中，使用 `stattypname` 指定要存储在数据字典中的统计信息类型。                                                                                                                                                                                                                                                                                                                                                                                                                    |

> 另请参阅：
> 
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-F993ADFE-85A9-4939-84D1-CC7A6E5C56D2)，了解有关 `DBMS_STATS.SET_TABLE_STATS` 和其他用于设置优化器统计信息的过程的更多信息

### 为表设置人工优化器统计信息

本主题说明如何使用 `DBMS_STATS.SET_TABLE_STATS` 为表设置人工统计信息。`SET_INDEX_STATS` 和 `SET_SYSTEM_STATS` 的基本步骤相同。

请注意以下任务前提条件：

-   对于非 `SYS` 拥有的对象，您必须是该对象的所有者，或具有 `ANALYZE ANY` 权限。
    
-   对于 `SYS` 拥有的对象，您必须具有 `ANALYZE ANY DICTIONARY` 权限或 `SYSDBA` 权限。
    
-   当对表、列或索引调用 `GET_*_STATS` 时，所引用的对象必须存在。
    

此任务假设如下：

-   您具有对指定表使用 `DBMS_STATS.SET_TABLE_STATS` 所需的权限。
    
-   您打算将统计信息存储在数据字典中。
    

1.  在 SQL\*Plus 中，以具有所需权限的用户身份登录数据库。
2.  运行 `DBMS_STATS.SET_TABLE_STATS` 过程，为统计信息指定适当的参数。
    
    典型参数包括以下内容：
    
    -   `ownname`（非 null）
        
        此参数指定包含该表的模式的名称。
        
    -   `tabname`（非 null）
        
        此参数指定您打算设置其统计信息的表的名称。
        
    -   `partname`
        
        此参数指定表的某个分区的名称。
        
    -   `numrows`
        
        此参数指定表中的行数。
        
    -   `numblks`
        
        此参数指定表中的块数。
        
    
3.  查询该表。
4.  可选：要确定统计信息如何影响优化器，请查询执行计划。
5.  可选：要进行进一步测试，请返回第 2 步并重新设置优化器统计信息。

### 设置优化器统计信息：示例

此示例说明如何为表收集优化器统计信息、设置人工统计信息，然后比较优化器根据不同的统计信息所选择的计划。

此示例假设：

-   您以具有 DBA 权限的用户身份登录数据库。
    
-   您希望测试优化器在何种情况下选择索引扫描。
    

1.  创建一个名为 `contractors` 的表，并为 `salary` 列创建索引。
    
    ```
    CREATE TABLE contractors (
      con_id    NUMBER,
      last_name VARCHAR2(50),
      salary    NUMBER,
      CONSTRAINT cond_id_pk PRIMARY KEY(con_id) );
    
    CREATE INDEX salary_ix ON contractors(salary);
    ```
    
2.  向此表中插入一行数据。
    
    ```
    INSERT INTO contractors VALUES (8, 'JONES',1000);
    COMMIT;
    ```
    
3.  收集该表的统计信息。
    
    ```
    EXECUTE DBMS_STATS.GATHER_TABLE_STATS( user, tabname => 'CONTRACTORS' );
    ```
    
4.  查询表和索引的行数（包含示例输出）：
    
    ```
    SQL> SELECT NUM_ROWS FROM USER_TABLES WHERE TABLE_NAME = 'CONTRACTORS'; 
    
      NUM_ROWS
    ----------
             1
    
    SQL> SELECT NUM_ROWS FROM USER_INDEXES WHERE INDEX_NAME =  'SALARY_IX'; 
    
      NUM_ROWS
    ----------
             1
    ```
    
5.  使用 `dynamic_sampling` 提示（hint）禁用动态采样，查询薪金为 1000 的承包商：
    
    ```
    SELECT /*+ dynamic_sampling(contractors 0) */ * 
    FROM   contractors 
    WHERE  salary = 1000;
    ```
    
6.  查询优化器选择的执行计划（包含示例输出）：
    
    ```
    SQL> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR);
    
    SQL_ID	cy0wzytc16g9n, child number 0
    -------------------------------------
    SELECT /*+ dynamic_sampling(contractors 0) */ * FROM contractors WHERE
    salary = 1000
    
    Plan hash value: 5038823
    
    ----------------------------------------------------------------------
    | Id  | Operation         | Name        |Rows|Bytes|Cost (%CPU)| Time|
    ----------------------------------------------------------------------
    |   0 | SELECT STATEMENT  |             |   |    | 2 (100)|          |
    |*  1 |  TABLE ACCESS FULL| CONTRACTORS | 1 | 12 | 2   (0)| 00:00:01 |
    ----------------------------------------------------------------------
    
    Predicate Information (identified by operation id):
    ---------------------------------------------------
    
       1 - filter("SALARY"=1000)
    
    19 rows selected.
    ```
    
    由于表中仅存在 1 行，优化器选择全表扫描而不是索引范围扫描。
    
7.  使用 `SET_TABLE_STATS` 和 `SET_INDEX_STATS` 模拟一个包含 2000 行数据、存储在 10 个数据块中的表的统计信息：
    
    ```
    BEGIN
      DBMS_STATS.SET_TABLE_STATS( 
        ownname => user
      , tabname => 'CONTRACTORS'
      , numrows => 2000
      , numblks => 10 );
    END;
    /
    
    BEGIN 
      DBMS_STATS.SET_INDEX_STATS( 
        ownname => user
      , indname => 'SALARY_IX'
      , numrows => 2000 );
    END;
    /
    ```
    
8.  查询表和索引的行数（包含示例输出）：
    
    ```
    SQL> SELECT NUM_ROWS FROM USER_TABLES WHERE TABLE_NAME = 'CONTRACTORS'; 
    
      NUM_ROWS
    ----------
          2000
    
    SQL> SELECT NUM_ROWS FROM USER_INDEXES WHERE INDEX_NAME =  'SALARY_IX'; 
    
      NUM_ROWS
    ----------
          2000
    ```
    
    现在，优化器认为该表包含分布在 10 个块中的 2000 行数据，尽管实际只有一个块中包含 1 行数据。
    
9.  刷新共享池（shared pool）以消除计划复用的可能性，然后对 `contractors` 执行相同的查询：
    
    ```
    ALTER SYSTEM FLUSH SHARED_POOL;
    
    SELECT /*+ dynamic_sampling(contractors 0) */ * 
    FROM   contractors 
    WHERE  salary = 1000;
    ```
    
10.  查询优化器基于人工统计信息选择的执行计划（包含示例输出）：
     
     ```
     SQL> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR);
     
     SQL_ID	cy0wzytc16g9n, child number 0
     -------------------------------------
     SELECT /*+ dynamic_sampling(contractors 0) */ * FROM contractors WHERE
     salary = 1000
     
     Plan hash value: 996794789
     
     ---------------------------------------------------------------------------------
     |Id| Operation                           | Name      |Rows|Bytes|Cost(%CPU)|Time|
     ---------------------------------------------------------------------------------
     | 0| SELECT STATEMENT                    |           |    |     |3(100)|        |
     | 1|  TABLE ACCESS BY INDEX ROWID BATCHED|CONTRACTORS|2000|24000|3 (34)|00:00:01|
     |*2|   INDEX RANGE SCAN                  |SALARY_IX  |2000|     |1  (0)|00:00:01|
     ---------------------------------------------------------------------------------
     
     Predicate Information (identified by operation id):
     ---------------------------------------------------
     
        2 - access("SALARY"=1000)
     
     20 rows selected.
     ```
     
     基于人工生成的行数和块分布统计信息，优化器认为索引范围扫描更具成本效益。
