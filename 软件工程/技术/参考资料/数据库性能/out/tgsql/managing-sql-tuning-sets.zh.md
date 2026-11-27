# 24 管理 SQL 调优集

您可以使用 SQL 调优集（SQL tuning set）将语句及相关元数据分组到单个对象中，并将其用作 SQL 调优工具的输入。

## 关于 SQL 调优集

**SQL 调优集（SQL tuning set，STS）**是一种数据库对象，您可将其用作调优工具的输入。

数据库将 SQL 调优集存储在数据库提供的模式（schema）中。一个 STS 包括：

-   一组 SQL 语句
    
-   相关的执行上下文，例如用户模式、应用程序模块名称和操作、绑定值列表，以及游标进行 [SQL 编译](glossary.zh.md) 的环境
    
-   相关的基本执行统计信息，例如经过时间（elapsed time）、CPU 时间、缓冲区获取次数（buffer gets）、磁盘读取次数（disk reads）、处理的行数、游标提取次数（cursor fetches）、执行次数、完整执行次数、优化器成本（optimizer cost）以及命令类型
    
-   每条 SQL 语句相关的执行计划（execution plan）和行源统计信息（可选）
    

> 注意：
> 
> 在可插拔数据库（pluggable database）中使用 STS 时，数据可见性和权限要求可能有所不同。有关总结可管理性功能在容器数据库（CDB）中如何工作的表格，请参阅 [Oracle Database Administrator's Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN13885)。

### SQL 调优集的目的

STS 使您能够将 SQL 语句及相关元数据分组到单个数据库对象中，您可以使用该对象来实现调优目标。

具体而言，SQL 调优集可实现以下目标：

-   为性能调优顾问提供输入
    
    您可以将 STS 用作多个数据库顾问的输入，包括 SQL 调优顾问（SQL Tuning Advisor）、SQL 访问顾问（SQL Access Advisor）和 SQL 性能分析器（SQL Performance Analyzer）。
    
-   在数据库之间传输 SQL
    
    您可以将 SQL 调优集从一个数据库导出到另一个数据库，从而在数据库之间传输 SQL 工作负载，以进行远程性能诊断和调优。当生产数据库中出现性能欠佳的 SQL 语句时，开发人员可能不希望直接在生产数据库上进行调查和调优。DBA 可以将有问题的 SQL 语句传输到测试数据库，开发人员可以在那里安全地分析和调优这些语句。
    

### SQL 调优集的概念

要创建 STS，您必须将 SQL 语句从某个源加载到 STS 中。

如 [图 24-1](managing-sql-tuning-sets.zh.md) 所示，源可以是自动工作负载仓库（Automatic Workload Repository，AWR）、[共享 SQL 区（shared SQL area）](glossary.zh.md)、用户提供的定制 SQL、跟踪文件（trace file）或另一个 STS。

图 24-1 SQL 调优集

![alt=图 24-1 的说明如下](../.img/tgsql_tgsql_vm_065.png)  
[“图 24-1 SQL 调优集”的说明](img_text/tgsql_vm_065.zh.md)

SQL 调优集可以执行以下操作：

-   使用应用程序模块名称和操作或任何执行统计信息筛选 SQL 语句
    
-   基于执行统计信息的任意组合对 SQL 语句进行排名
    
-   用作顾问的输入，或将其传输到另一个数据库
    

> 另请参阅：
> 
> 了解 AWR，请参阅 [Oracle Database Performance Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TGDBA169)

### SQL 调优集的用户界面

您可以使用 Oracle Enterprise Manager Cloud Control（Cloud Control）或 PL/SQL 包来管理 SQL 调优集。Oracle 建议使用 Cloud Control。

#### 在 Cloud Control 中访问 SQL 调优集页面

Cloud Control 中的 SQL 调优集页面是起始页面，您可以从中执行与 SQL 调优集相关的大多数操作。

要访问 SQL 调优集页面：

1.  使用适当的凭据登录 Cloud Control。
    
2.  在 Targets 菜单下，选择 Databases。
    
3.  在数据库目标列表中，选择要管理的 Oracle Database 实例对应的目标。
    
4.  如果系统提示输入数据库凭据，请输入执行预期任务所需的最低限度凭据。
    
5.  从 Performance 菜单中，选择 SQL，然后选择 SQL Tuning Sets。
    
    此时将显示 SQL Tuning Sets 页面，如 [图 24-2](managing-sql-tuning-sets.zh.md) 所示。
    
    图 24-2 SQL 调优集
    
    ![alt=图 24-2 的说明如下](../.img/tgsql_sts_homepage.jpg)  
    [“图 24-2 SQL 调优集”的说明](img_text/sts_homepage.zh.md)
    

> 另请参阅：
> 
> [Oracle Database 2 Day + Performance Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=TDPPT164)

#### SQL 调优集的命令行界面

在命令行中，您可以使用 `DBMS_SQLTUNE` 或 `DBMS_SQLSET` 包来管理 SQL 调优集。

要管理您拥有的 SQL 调优集，您必须具有 `ADMINISTER SQL TUNING SET` 系统权限；要管理任何 SQL 调优集，则必须具有 `ADMINISTER ANY SQL TUNING SET` 系统权限。

用于管理 SQL 调优集的传统包是 `DBMS_SQLTUNE`，它需要 Oracle 调优包（Oracle Tuning Pack）。从 Oracle Database 18c 开始，您可以使用 `DBMS_SQLSET` 执行相同的任务，而 `DBMS_SQLSET` 不需要 Oracle 调优包。在大多数情况下，`DBMS_SQLSET` 中子程序的名称与 `DBMS_SQLTUNE` 中对应子程序的名称相同。下表仅显示名称不同的子程序。

表 24-1 SQL 调优集子程序的命名差异

| DBMS\_SQLTUNE                 | DBMS\_SQLSET           |
| ----------------------------- | ---------------------- |
| `ADD_SQLSET_REFERENCE`        | `ADD_REFERENCE`        |
| `CAPTURE_CURSOR_CACHE_SQLSET` | `CAPTURE_CURSOR_CACHE` |
| `CREATE_STGTAB_SQLSET`        | `CREATE_STGTAB`        |
| `PACK_STGTAB_SQLSET`          | `PACK_STGTAB`          |
| `REMAP_STGTAB_SQLSET`         | `REMAP_STGTAB`         |
| `REVOVE_SQLSET_REFERENCE`     | `REMOVE_REFERENCE`     |
| `UNPACK_STGTAB_SQLSET`        | `UNPACK_STGTAB`        |

> 另请参阅：
> 
> 要了解 [`DBMS_SQLTUNE`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS220) 和 [`DBMS_SQLSET`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-DFF30D13-6724-46FC-B711-91C0A59EB1E1)，请参阅 Oracle Database PL/SQL Packages and Types Reference

### 管理 SQL 调优集的基本任务

您可以使用 `DBMS_SQLTUNE` 或 `DBMS_SQLSET` 创建、使用和删除 SQL 调优集。在大多数情况下，这些包中相关的子程序具有相同的名称。

下图显示了基本工作流。

图 24-3 SQL 调优集 API

![alt=图 24-3 的说明如下](../.img/tgsql_tgsql_vm_025.png)  
[“图 24-3 SQL 调优集 API”的说明](img_text/tgsql_vm_025.zh.md)

通常，您按以下顺序执行 STS 操作：

1.  创建新的 STS。
    
    “[使用 CREATE\_SQLSET 创建 SQL 调优集](managing-sql-tuning-sets.zh.md)”介绍了此任务。
    
2.  将 SQL 语句及相关元数据加载到 STS 中。
    
    “[使用 LOAD\_SQLSET 加载 SQL 调优集](managing-sql-tuning-sets.zh.md)”介绍了此任务。
    
3.  可选：显示 STS 的内容。
    
    “[查询 SQL 调优集](managing-sql-tuning-sets.zh.md)”介绍了此任务。
    
4.  可选：更新或删除 STS 的内容。
    
    “[使用 UPDATE\_SQLSET 修改 SQL 调优集](managing-sql-tuning-sets.zh.md)”介绍了此任务。
    
5.  以 STS 为输入创建调优任务。
    
6.  可选：将 STS 传输到另一个数据库。
    
    “[传输 SQL 调优集](managing-sql-tuning-sets.zh.md)”介绍了此任务。
    
7.  完成后删除 STS。
    
    “[使用 DROP\_SQLSET 删除 SQL 调优集](managing-sql-tuning-sets.zh.md)”介绍了此任务。
    

> 另请参阅：
> 
> 有关等效 `DBMS_SQLSET` 子程序的名称，请参阅“[SQL 调优集的命令行界面](managing-sql-tuning-sets.zh.md)”

## 使用 CREATE\_SQLSET 创建 SQL 调优集

使用 `DBMS_SQLTUNE` 或 `DBMS_SQLSET` 中的 `CREATE_SQLSET` 过程在数据库中创建空的 STS。

使用函数而不是过程会使数据库为 STS 生成名称。下表介绍了一些过程参数。

表 24-2 DBMS\_SQLSET.CREATE\_SQLSET 参数

| 参数           | 说明                            |
| ------------- | ------------------------------- |
| `sqlset_name` | STS 的名称                      |
| `description` | STS 的可选说明                  |

假设

本教程假设：

-   您想要创建名为 `SQLT_WKLD_STS` 的 STS。
    
-   您使用 `DBMS_SQLTUNE` 而不是 `DBMS_SQLSET`。
    

要创建 STS：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  使用 `DBMS_SQLSET.CREATE_SQLSET` 过程。
    
    例如，执行以下 PL/SQL 程序：
    
    ```
    BEGIN
      DBMS_SQLSET.CREATE_SQLSET (
        sqlset_name  => 'SQLT_WKLD_STS' 
    ,   description  => 'STS to store SQL from the private SQL area' 
    );
    END;
    ```
    
3.  可选：确认 STS 已创建。
    
    以下示例查询当前用户拥有的所有 SQL 调优集的状态：
    
    ```
    COLUMN NAME FORMAT a20
    COLUMN COUNT FORMAT 99999
    COLUMN DESCRIPTION FORMAT a11
    
    SELECT NAME, STATEMENT_COUNT AS "SQLCNT", DESCRIPTION
    FROM   USER_SQLSET;
    ```
    
    示例输出如下所示：
    
    ```
    NAME                 SQLCNT DESCRIPTION
    -------------------- ------ -----------
    SQLT_WKLD_STS             2 SQL Cache
    ```
    

> 另请参阅：
> 
> 有关完整的参考信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68408)

## 使用 LOAD\_SQLSET 加载 SQL 调优集

要使用 SQL 语句加载 STS，请使用 `DBMS_SQLTUNE` 或 `DBMS_SQLSET` 包中的 `LOAD_SQLSET` 过程。

填充（populate）STS 的标准源是 AWR、另一个 STS 或共享 SQL 区。对于工作负载仓库和 SQL 调优集，预定义的表函数可以从源中选择列来填充新的 STS。

下表介绍了一些 `DBMS_SQLSET.LOAD_SQLSET` 过程参数。

表 24-3 DBMS\_SQLSET.LOAD\_SQLSET 参数

| 参数              | 说明                                                                                                              |
| ----------------- | ----------------------------------------------------------------------------------------------------------------- |
| `populate_cursor` | 指定用于填充 STS 的游标引用。                                                                                     |
| `load_option`     | 指定语句加载到 STS 的方式。可能的值有 `INSERT`（默认值）、`UPDATE` 和 `MERGE`。                                   |

`DBMS_SQLSET.SELECT_CURSOR_CACHE` 函数根据指定的筛选条件从共享 SQL 区收集 SQL 语句。对于每个数据源中找到的每个 SQL ID 或 `PLAN_HASH_VALUE` 对，此函数返回一个 `SQLSET_ROW`。

使用 `DBMS_SQLSET.CAPTURE_CURSOR_CACHE_SQLSET` 函数（或等效的 `DBMS_SQLSET.CAPTURE_CURSOR_CACHE`）可在指定时间间隔内重复轮询共享 SQL 区。与重复调用 `SELECT_CURSOR_CACHE` 和 `LOAD_SQLSET` 过程相比，此函数效率更高。此函数实际上捕获整个工作负载，而 AWR 仅捕获高负载 SQL 语句的工作负载，`LOAD_SQLSET` 过程则只访问一次数据源。

先决条件

本教程具有以下先决条件：

-   提供给 `SELECT_CURSOR_CACHE` 函数的筛选条件将作为当前用户运行的 SQL 语句的一部分进行评估。因此，它们将使用该用户的安全权限执行，并且可以包含该用户能够访问的任何结构和子查询，但不能超出此范围。
    
-   当前用户必须对共享 SQL 区视图具有权限。
    

假设

本教程假设以下内容：

-   您想要使用来自共享 SQL 区的语句加载名为 `SQLT_WKLD_STS` 的 SQL 调优集。
    
-   您想要使用 `DBMS_SQLSET` 而不是 `DBMS_SQLTUNE` 来加载 STS。

要加载 STS：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  运行 `DBMS_SQLSET.LOAD_SQLSET` 过程。
    
    例如，执行以下 PL/SQL 程序，用属于 `sh` 模式的所有游标缓存语句填充 SQL 调优集：
    
    ```
    DECLARE
      c_sqlarea_cursor DBMS_SQLSET.SQLSET_CURSOR;
    BEGIN
     OPEN c_sqlarea_cursor FOR
       SELECT VALUE(p)
       FROM   TABLE( 
                DBMS_SQLSET.SELECT_CURSOR_CACHE(
                ' module = ''SQLT_WKLD'' AND parsing_schema_name = ''SH'' ')
              ) p;
    -- load the tuning set
      DBMS_SQLSET.LOAD_SQLSET (  
        sqlset_name     => 'SQLT_WKLD_STS'
    ,   populate_cursor =>  c_sqlarea_cursor 
    );
    END;
    /
    ```
    

> 另请参阅：
> 
> 有关完整的参考信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68430)。

## 查询 SQL 调优集

要在创建并填充 STS 后读取其内容，请使用 `DBMS_SQLTUNE` 或 `DBMS_SQLSET` 的 `SELECT_SQLSET` 函数，可以选择使用筛选条件。

使用 PL/SQL [管道表函数（pipelined table function）](glossary.zh.md) 选择 `SELECT_SQLSET` 的输出，该函数接受行集合作为输入。您在 `SELECT` 语句的 `FROM` 列表中将该表函数作为表运算符的操作数调用。下表介绍了一些 `SELECT_SQLSET` 函数参数。

表 24-4 DBMS\_SQLTUNE.SELECT\_SQLSET 参数

| 参数            | 说明                                                                                  |
| --------------- | ------------------------------------------------------------------------------------- |
| `basic_filter`  | 用于根据 `SQLSET_ROW` 的属性过滤 STS 中 SQL 的 SQL 谓词                                |
| `object_filter` | 指定来自共享 SQL 区的所选 SQL 的对象列表中存在的对象                                   |

下表介绍了一些 `SQLSET_ROW` 对象的属性。当您查询 `TABLE(DBMS_SQLTUNE.SELECT_SQLSET())` 时，这些属性会显示为列。

表 24-5 SQLSET\_ROW 属性

| 参数                  | 说明                                                                                        |
| --------------------- | ------------------------------------------------------------------------------------------- |
| `parsing_schema_name` | 解析 SQL 时所在的模式                                                                       |
| `elapsed_time`        | 此 SQL 语句经过的总秒数之和                                                                 |
| `buffer_gets`         | 此 SQL 语句的缓冲区获取总次数（数据库访问块的总次数）                                        |

假设

本教程假设以下内容：

-   您想要显示名为 `SQLT_WKLD_STS` 的 STS 的内容。
    
-   您正在使用 `DBMS_SQLTUNE` 而不是 `DBMS_SQLSET`。
    

要显示 STS 的内容：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  使用 `TABLE` 函数查询 STS 的内容。
    
    例如，执行以下查询：
    
    ```
    COLUMN SQL_TEXT FORMAT a30   
    COLUMN SCH FORMAT a3
    COLUMN ELAPSED FORMAT 999999999
    
    SELECT SQL_ID, PARSING_SCHEMA_NAME AS "SCH", SQL_TEXT, 
           ELAPSED_TIME AS "ELAPSED", BUFFER_GETS
    FROM   TABLE( DBMS_SQLTUNE.SELECT_SQLSET( 'SQLT_WKLD_STS' ) );
    ```
    
    示例输出如下所示：
    
    ```
    SQL_ID        SCH SQL_TEXT                          ELAPSED BUFFER_GETS
    ------------- --- ------------------------------ ---------- -----------
    79f8shn041a1f SH  select * from sales where quan    8373148       24016
                      tity_sold < 5 union select * f
                      rom sales where quantity_sold
                      > 500
     
    2cqsw036j5u7r SH  select promo_name, count(*) c     3557373         309
                      from promotions p, sales s whe
                      re s.promo_id = p.promo_id and
                       p.promo_category = 'internet'
                       group by p.promo_name order b
                      y c desc
     
    fudq5z56g642p SH  select sum(quantity_sold) from    4787891       12118
                       sales s, products p where s.p
                      rod_id = p.prod_id and s.amoun
                      t_sold > 20000 and p.prod_name
                       = 'Linen Big Shirt'
     
    bzmnj0nbvmz8t SH  select * from sales where amou     442355       15281
                      nt_sold = 4
    ```
    
3.  可选：根据用户特定的条件筛选结果。
    
    以下示例显示磁盘读取次数与缓冲区获取次数之比大于或等于 50% 的语句：
    
    ```
    COLUMN SQL_TEXT FORMAT a30   
    COLUMN SCH FORMAT a3
    COLUMN BUF_GETS FORMAT 99999999
    COLUMN DISK_READS FORMAT 99999999
    COLUMN %_DISK FORMAT 9999.99
    SELECT sql_id, parsing_schema_name as "SCH", sql_text, 
           buffer_gets as "B_GETS",
           disk_reads as "DR", ROUND(disk_reads/buffer_gets*100,2) "%_DISK"
    FROM TABLE( DBMS_SQLTUNE.SELECT_SQLSET( 
                'SQLT_WKLD_STS',
                '(disk_reads/buffer_gets) >= 0.50' ) );
    ```
    
    示例输出如下所示：
    
    ```
    SQL_ID        SCH SQL_TEXT                       B_GETS DR      %_DISK
    ------------- --- ------------------------------ ------ ------- -------
    79f8shn041a1f SH  select * from sales where quan  24016   17287  71.98
                      tity_sold < 5 union select * f
                      rom sales where quantity_sold
                      > 500
     
    fudq5z56g642p SH  select sum(quantity_sold) from  12118    6355  52.44
                       sales s, products p where s.p
                      rod_id = p.prod_id and s.amoun
                      t_sold > 20000 and p.prod_name
                       = 'Linen Big Shirt'
    ```
    

> 另请参阅：
> 
> 有关完整的参考信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68458)

## 使用 UPDATE\_SQLSET 修改 SQL 调优集

使用 `DBMS_SQLTUNE` 或 `DBMS_SQLSET` 中的 `UPDATE_SQLSET` 过程从 STS 中删除 SQL 语句。

您可以使用 `UPDATE_SQLSET` 过程更新现有 STS（通过 STS 名称和 SQL ID 标识）中 SQL 语句的属性（例如 `PRIORITY` 或 `OTHER`）。

假设

本教程假设您想要按如下方式修改 `SQLT_WKLD_STS`：

-   您想要删除提取次数（fetch count）超过 100 的所有 SQL 语句。
    
-   您想要将 ID 为 `fudq5z56g642p` 的 SQL 语句的优先级（priority）更改为 `1`。运行 SQL 调优顾问时，您可以将优先级用作排名条件。
    
-   您使用 `DBMS_SQLSET` 而不是 `DBMS_SQLTUNE`。
    

要修改 STS 的内容：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  可选：使用 `TABLE` 函数查询 STS 的内容。
    
    例如，执行以下查询：
    
    ```
    SELECT SQL_ID, ELAPSED_TIME, FETCHES, EXECUTIONS
    FROM   TABLE(DBMS_SQLSET.SELECT_SQLSET('SQLT_WKLD_STS'));
    ```
    
    示例输出如下所示：
    
    ```
    SQL_ID        ELAPSED_TIME    FETCHES EXECUTIONS
    ------------- ------------ ---------- ----------
    2cqsw036j5u7r      3407459          2          1
    79f8shn041a1f      9453965      61258          1
    bzmnj0nbvmz8t       401869          1          1
    fudq5z56g642p      5300264          1          1
    ```
    
3.  根据用户指定的条件删除 SQL 语句。
    
    使用 `basic_filter` 谓词根据 `SQLSET_ROW` 的属性过滤 STS 中的 SQL。以下示例删除 STS 中提取次数超过 100 的所有语句：
    
    ```
    BEGIN
      DBMS_SQLSET.DELETE_SQLSET (
          sqlset_name  => 'SQLT_WKLD_STS'
    ,     basic_filter => 'fetches > 100'
    );
    END;
    /
    ```
    
4.  为 SQL 语句设置属性值。
    
    以下示例将语句 `2cqsw036j5u7r` 的优先级设置为 `1`：
    
    ```
    BEGIN
      DBMS_SQLSET.UPDATE_SQLSET ( 
          sqlset_name     => 'SQLT_WKLD_STS'    
    ,     sql_id          => '2cqsw036j5u7r'    
    ,     attribute_name  => 'PRIORITY'         
    ,     attribute_value =>  1
    );
    END;
    /
    ```
    
5.  可选：查询 STS 以确认预期的修改已执行。
    
    例如，执行以下查询：
    
    ```
    SELECT SQL_ID, ELAPSED_TIME, FETCHES, EXECUTIONS, PRIORITY
    FROM   TABLE(DBMS_SQLSET.SELECT_SQLSET('SQLT_WKLD_STS'));
    ```
    
    示例输出如下所示：
    
    ```
    SQL_ID        ELAPSED_TIME    FETCHES EXECUTIONS   PRIORITY
    ------------- ------------ ---------- ---------- ----------
    2cqsw036j5u7r      3407459          2          1          1
    bzmnj0nbvmz8t       401869          1          1
    fudq5z56g642p      5300264          1          1
    ```
    

> 另请参阅：
> 
> 有关更多信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68416)

## 传输 SQL 调优集

您可以将 STS 传输到在 Oracle Database 10g Release 2（10.2）或更高版本中创建的任何数据库。当使用 SQL 性能分析器（SQL Performance Analyzer）在测试数据库上调整性能回退（regression）时，此技术非常有用。

### 关于传输 SQL 调优集

在数据库之间传输 SQL 调优集意味着将 SQL 调优集复制到暂存表（staging table）以及从暂存表复制出来，然后使用其他工具将暂存表移动到目标数据库。最常见的工具是 Oracle Data Pump（数据泵）或数据库链接（database link）。

#### 传输 SQL 调优集的基本步骤

传输 SQL 调优集需要导出 STS、传输转储文件（dump file），然后导入转储文件。

下图显示了使用 Oracle Data Pump 和 `ftp` 的过程。

图 24-4 传输 SQL 调优集

![alt=图 24-4 的说明如下](../.img/tgsql_tgsql_vm_049.png)  
[“图 24-4 传输 SQL 调优集”的说明](img_text/tgsql_vm_049.zh.md)

如 [图 24-4](managing-sql-tuning-sets.zh.md) 所示，步骤如下：

1.  在生产数据库中，使用 `DBMS_SQLTUNE.PACK_STGTAB_SQLSET` 或 `DBMS_SQLSET.PACK_STGTAB` 将 STS 打包（pack）到暂存表中。
    
2.  使用 Oracle Data Pump 将 STS 从暂存表导出到 `.dmp` 文件。
    
3.  使用 `ftp` 等传输工具将 `.dmp` 文件从生产主机传输到测试主机。
    
4.  在测试数据库中，使用 Oracle Data Pump 将 STS 从 `.dmp` 文件导入到暂存表。
    
5.  使用 `DBMS_SQLTUNE.UNPACK_STGTAB_SQLSET` 或 `DBMS_SQLSET.UNPACK_STGTAB` 从暂存表解包（unpack）STS。
    

#### 当 CON\_DBID 值不同时传输 SQL 调优集的基本步骤

传输 STS 时，如果源数据库与目标数据库的 `con_dbid` 不同，则必须重新映射（remap）STS 中每条 SQL 语句的 `con_dbid`。

导致 `con_dbid` 值不同的情况包括：

-   实例已重新启动的单实例数据库
    
-   Oracle RAC 数据库的不同实例
    
-   不同的 PDB
    
-   非 CDB 与 CDB
    

重新映射的基本步骤如下：

1.  使用 `DBMS_SQLTUNE.PACK_STGTAB_SQLSET` 或 `DBMS_SQLSET.PACK_STGTAB` 将 STS 打包到暂存表中。
    
2.  使用 `DBMS_SQLTUNE.REMAP_STGTAB_SQLSET` 或 `DBMS_SQLSET.REMAP_STGTAB` 重新映射暂存表中的每个 `con_dbid`。
    
3.  导出 STS。
    
4.  在目标 CDB 中解包 STS。
    

示例 24-1 将 STS 从非 CDB 传输到 CDB 时重新映射 CON\_DBID

在此示例中，您打算将名为 `STS_for_transport` 的 STS 从非 CDB 传输到 CDB。在源非 CDB 上，您已使用 `DBMS_SQLTUNE.PACK_STGTAB_SQLSET` 过程将 STS 打包到源暂存表 `src_stg_tbl` 中。目标 CDB 的容器 ID 为 `12345`。

在源非 CDB 中，您执行以下命令：

```
VARIABLE con_dbid_src NUMBER;

EXEC SELECT UNIQUE con_dbid INTO :con_dbid_src FROM src_stg_tbl;

BEGIN
  DBMS_SQLTUNE.REMAP_STGTAB_SQLSET (
    staging_table_name   => 'src_stg_tbl'
,   staging_schema_owner => 'dba1'
,   old_sqlset_name      => 'STS_for_transport'
,   old_con_dbid         => :con_dbid_src
,   new_con_dbid         => 12345);
END;
```

您现在可以导出暂存表的内容，然后继续使用正常的传输过程。

> 另请参阅：
> 
> 要了解 `REMAP_STGTAB_SQLSET`，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68438)

### 使用 DBMS\_SQLTUNE 传输 SQL 调优集（SQL Tuning Set）

您可以使用 `DBMS_SQLTUNE` 或 `DBMS_SQLSET` 包中的三个子程序来传输 SQL 调优集。

下表描述了与传输 SQL 调优集相关的过程。

表 24-6 传输 SQL 调优集的过程

| DBMS\_SQLTUNE 过程 | 等效的 DBMS\_SQLSET 过程 | 说明                                                     |
| ----------------------- | --------------------------------- | --------------------------------------------------------------- |
| `CREATE_STGTAB_SQLSET`  | `CREATE_STGTAB`                   | 创建中转表（staging table）以保存导出的 SQL 调优集     |
| `PACK_STGTAB_SQLSET`    | `PACK_STGTAB`                     | 使用 SQL 调优集填充中转表                   |
| `UNPACK_STGTAB_SQLSET`  | `UNPACK_STGTAB`                   | 将 SQL 调优集从中转表复制到数据库 |

前提假设

本教程假定以下内容：

-   一个包含性能退化 SQL 的 STS 位于当前版本创建的生产数据库中。
    
-   您在 Oracle Database 11g 第 2 版（11.2）创建的远程测试数据库上运行 SQL 性能分析器（SQL Performance Analyzer）试验。
    
-   您希望将 STS 从生产数据库复制到测试数据库，并调优 SQL 性能分析器试验中的性能退化。
    
-   您希望使用 Oracle 数据泵（Data Pump）在数据库主机之间传输 SQL 调优集。
    
-   您使用 `DBMS_SQLTUNE` 而不是 `DBMS_SQLSET`。
    

要传输 STS：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有管理权限的用户身份登录数据库。
    
2.  使用 `CREATE_STGTAB_SQLSET` 过程创建中转表以保存导出的 SQL 调优集。
    
    以下示例在 `dba1` 模式中创建 `my_11g_staging_table`，并将中转表的格式指定为 11.2：
    
    ```
    BEGIN
      DBMS_SQLTUNE.CREATE_STGTAB_SQLSET ( 
        table_name  => 'my_10g_staging_table'
    ,   schema_name => 'dba1'
    ,   db_version  => DBMS_SQLTUNE.STS_STGTAB_11_2_VERSION 
    );
    END;
    /
    ```
    
3.  使用 `PACK_STGTAB_SQLSET` 过程将 SQL 调优集填充到中转表中。
    
    以下示例使用由 `hr` 拥有的 STS `my_sts` 填充 `dba1.my_11g_staging_table`：
    
    ```
    BEGIN
      DBMS_SQLTUNE.PACK_STGTAB_SQLSET (      
        sqlset_name         => 'sqlt_wkld_sts'
    ,   sqlset_owner        => 'sh'
    ,   staging_table_name  => 'my_11g_staging_table'
    ,   staging_schema_owner => 'dba1'
    ,   db_version          => DBMS_SQLTUNE.STS_STGTAB_11_2_VERSION 
    );
    END;
    /
    ```
    
4.  如有必要，请按照“[CON\_DBID 值不同时传输 SQL 调优集的基本步骤](managing-sql-tuning-sets.zh.md)”中的说明，重新映射 STS 中语句的容器 ID 值。
    
5.  使用 Oracle 数据泵导出中转表的内容。
    
    例如，在操作系统提示符下运行 `expdp` 命令：
    
    ```
    expdp dba1 DIRECTORY=dpump_dir1 DUMPFILE=sts.dmp TABLES=my_11g_staging_table
    ```
    
6.  将转储文件传输到测试数据库主机。
    
7.  以管理员身份登录测试主机，然后使用 Oracle 数据泵导入中转表的内容。
    
    例如，在操作系统提示符下运行 `impdp` 命令：
    
    ```
    impdp dba1 DIRECTORY=dpump_dir1 DUMPFILE=sts.dmp TABLES=my_11g_staging_table
    ```
    
8.  在测试数据库上执行 `UNPACK_STGTAB_SQLSET` 过程，将 SQL 调优集从中转表复制到数据库。
    
    以下示例演示如何解包 SQL 调优集：
    
    ```
    BEGIN
      DBMS_SQLTUNE.UNPACK_STGTAB_SQLSET (
        sqlset_name        => '%'
    ,   replace            => true
    ,   staging_table_name => 'my_11g_staging_table');
    END;
    /
    ```
    

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68412) 以了解更多关于 `DBMS_SQLTUNE.UNPACK_STGTAB_SQLSET` 的信息

## 使用 DROP\_SQLSET 删除 SQL 调优集

要从数据库删除 STS，请使用 `DBMS_SQLTUNE` 或 `DBMS_SQLSET` 包中的 `DROP_SQLSET` 过程。

先决条件

确保当前没有任何调优任务（tuning task）正在使用要删除的 STS。如果现有调优任务正在使用此 STS，请先删除该任务，再删除 STS。否则，数据库将发出 `ORA-13757` 错误。

前提假设

本教程假定以下内容：

-   您希望删除名为 `SQLT_WKLD_STS` 的 STS。
    
-   您使用 `DBMS_SQLSET` 而不是 `DBMS_SQLTUNE`。
    

要删除 STS：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  使用 `DBMS_SQLSET.DROP_SQLSET` 过程。
    
    例如，执行以下 PL/SQL 程序：
    
    ```
    BEGIN
      DBMS_SQLSET.DROP_SQLSET( sqlset_name => 'SQLT_WKLD_STS' );
    END;
    /
    ```
    
3.  可选：确认 STS 已被删除。
    
    以下示例统计当前用户拥有的名为 `SQLT_WKLD_STS` 的 SQL 调优集的数量（包含示例输出）：
    
    ```
    SELECT COUNT(*) 
    FROM   USER_SQLSET 
    WHERE  NAME = 'SQLT_WKLD_STS';
    
      COUNT(*)
    ----------
             0
    ```
    

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68420) 以了解 `DBMS_SQLSET` 中的 STS 过程
