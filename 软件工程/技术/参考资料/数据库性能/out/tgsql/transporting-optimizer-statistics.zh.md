# 17 导入和导出优化器统计信息

您可以将优化器统计信息从数据字典导出到用户定义的统计信息表，也可以从用户定义的统计信息表将其导入数据字典。您还可以将统计信息从一个数据库复制到另一个数据库。

## 关于传输优化器统计信息

当您在数据库之间传输优化器统计信息时，必须使用 `DBMS_STATS` 将统计信息复制到暂存表（staging table）或从暂存表复制出来，并使用相关工具使表内容可供目标数据库访问。

### 传输优化器统计信息的目的

导入和导出对于使用生产统计信息测试应用程序尤为有用。

开发人员通常希望在部署应用程序之前，在真实环境中调整查询计划。典型的场景是使用 `DBMS_STATS.EXPORT_SCHEMA_STATS` 将模式统计信息从生产数据库导出到测试数据库。

### 传输优化器统计信息的工作原理

典型的传输操作组合使用 `DBMS_STATS` 和文件传输实用程序。

下图使用 Oracle Data Pump 和 `ftp` 说明了该过程。

图 17-1 传输优化器统计信息

![alt=图 17-1 的说明如下](../.img/tgsql_tgsql_vm_021.png)  
[“图 17-1 传输优化器统计信息”的说明](img_text/tgsql_vm_021.zh.md)

基本步骤如下：

1.  在生产数据库中，使用 `DBMS_STATS.EXPORT_SCHEMA_STATS` 将统计信息从数据字典复制到暂存表。
    
2.  使用 Oracle Data Pump 将统计信息从暂存表导出到 `.dmp` 文件。
    
3.  使用 `ftp` 等传输工具将 `.dmp` 文件从生产主机传输到测试主机。
    
4.  在测试数据库中，使用 Oracle Data Pump 将统计信息从 `.dmp` 文件导入到暂存表。
    
5.  使用 `DBMS_STATS.IMPORT_SCHEMA_STATS` 将统计信息从暂存表复制到数据字典。
    

### 导入和导出优化器统计信息的用户界面

`DBMS_STATS` 提供了用于导入和导出模式和表的统计信息的界面。

`DBMS_STATS` 中的以下子程序使您能够导出模式和不同类型的表。

表 17-1 用于导出模式和表统计信息的子程序

| 子程序                       | 说明                                                                                                                                                                                                                                                                                                          |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `EXPORT_DATABASE_STATS`      | 此过程导出数据库中所有对象的统计信息，并将其存储在由 `statown.stattab` 标识的用户统计信息表中。                                                                                                                                                                                                               |
| `EXPORT_DICTIONARY_STATS`    | 此过程导出所有数据字典模式（`SYS`、`SYSTEM` 和 RDBMS 组件模式）的统计信息，并将其存储在由 `stattab` 标识的用户统计信息表中。                                                                                                                                                                                  |
| `EXPORT_FIXED_OBJECT_STATS`  | 此过程导出固定表（fixed table）的统计信息，并将其存储在由 `stattab` 标识的用户统计信息表中。                                                                                                                                                                                                                  |
| `EXPORT_SCHEMA_STATS`        | 此过程导出由 `ownname` 标识的模式中所有对象的统计信息，并将其存储在由 `stattab` 标识的用户统计信息表中。默认情况下，`stat_category` 参数包括在实时统计信息（real-time statistics）收集期间收集的统计信息。`REALTIME_STATS` 值仅指定联机统计信息（online statistics）。                                      |
| `EXPORT_TABLE_STATS`         | 此过程导出指定表（包括关联的索引统计信息）的统计信息，并将其存储在由 `stattab` 标识的用户统计信息表中。默认情况下，`stat_category` 参数包括在实时统计信息收集期间收集的统计信息。`REALTIME_STATS` 值仅指定联机统计信息。                                                                                      |

`DBMS_STATS` 中的以下子程序使您能够导入模式和不同类型的表。

表 17-2 用于导入优化器统计信息的子程序

| 子程序                       | 说明                                                                                                                                                                                                                                                                                                          |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `IMPORT_DATABASE_STATS`      | 此过程从用户统计信息表导入数据库中所有对象的统计信息，并将其存储在数据字典中。                                                                                                                                                                                                                               |
| `IMPORT_DICTIONARY_STATS`    | 此过程从用户统计信息表导入所有数据字典模式（`SYS`、`SYSTEM` 和 RDBMS 组件模式）的统计信息，并将其存储在数据字典中。                                                                                                                                                                                           |
| `IMPORT_FIXED_OBJECT_STATS`  | 此过程从用户统计信息表导入固定表的统计信息，并将其存储在数据字典中。                                                                                                                                                                                                                                        |
| `IMPORT_SCHEMA_STATS`        | 此过程从用户统计信息表导入由 `ownname` 标识的模式中所有对象的统计信息，并将其存储在数据字典中。默认情况下，`stat_category` 参数包括在实时统计信息收集期间收集的统计信息。`REALTIME_STATS` 值仅指定联机统计信息。                                                                                            |
| `IMPORT_TABLE_STATS`         | 此过程从由 `stattab` 标识的用户统计信息表导入指定表的统计信息，并将其存储在数据字典中。默认情况下，`stat_category` 参数包括在实时统计信息收集期间收集的统计信息。`REALTIME_STATS` 值仅指定联机统计信息。                                                                                                      |

> 另请参阅：
> 
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-B930CE9B-7461-4691-8AA9-7E424C3C2C8C) 以了解 `DBMS_STATS`

## 将优化器统计信息传输到测试数据库：教程

您可以使用 Oracle Data Pump 将模式统计信息从生产数据库传输到测试数据库。

先决条件和限制

在准备导出优化器统计信息时，请注意以下几点：

-   在导出统计信息之前，您必须创建一个表来存放统计信息。过程 `DBMS_STATS.CREATE_STAT_TABLE` 用于创建统计信息表。
    
-   优化器不会使用存储在用户拥有的表中的统计信息。优化器唯一使用的统计信息是存储在数据字典中的统计信息。要使优化器使用用户定义表中的统计信息，请使用 `DBMS_STATS` 导入过程将这些统计信息导入数据字典。
    
-   Data Pump 导出和导入实用程序会随表一起从数据库导出和导入优化器统计信息。当列具有系统生成的名称时，原始导出（Original Export，`exp`）不会随数据一起导出统计信息，但此限制不适用于 Data Pump 导出。
    
    > 注意：
    > 
    > 使用 `DBMS_STATS` 导出和导入统计信息是不同于使用 Data Pump 导出和导入的操作。
    

假设

本教程假设以下条件：

-   您希望在生产数据库上生成具有代表性的 `sh` 模式统计信息，并使用 `DBMS_STATS` 将它们导入测试数据库。
    
-   生产数据库和测试数据库上都存在管理用户 `dba1`。
    
-   您打算创建表 `opt_stats` 来存储模式统计信息。
    
-   您打算使用 Oracle Data Pump 导出和导入表 `opt_stats`。
    

要生成模式统计信息并将其导入另一个数据库：

1.  在生产主机上，启动 SQL\*Plus 并以管理员 `dba1` 身份连接到生产数据库。
    
2.  创建一个表来存放生产统计信息。
    
    例如，执行以下 PL/SQL 程序来创建用户统计信息表 `opt_stats`：
    
    ```
    BEGIN
      DBMS_STATS.CREATE_STAT_TABLE ( 
        ownname => 'dba1'
    ,   stattab => 'opt_stats'
    );
    END;
    /
    ```
    
3.  收集模式统计信息。
    
    例如，按如下方式手动收集模式统计信息：
    
    ```
    -- generate representative workload
    EXEC DBMS_STATS.GATHER_SCHEMA_STATS('SH');
    ```
    
4.  使用 `DBMS_STATS` 导出统计信息。
    
    例如，检索模式统计信息并将其存储在之前创建的 `opt_stats` 表中：
    
    ```
    BEGIN
      DBMS_STATS.EXPORT_SCHEMA_STATS (
        ownname => 'dba1'
    ,   stattab => 'opt_stats'
    );
    END;
    /
    ```
    
5.  使用 Oracle Data Pump 导出统计信息表的内容。
    
    例如，在操作系统提示符下运行 `expdp` 命令：
    
    ```
    expdp dba1 DIRECTORY=dpump_dir1 DUMPFILE=stat.dmp TABLES=opt_stats
    ```
    
6.  将转储文件传输到测试数据库主机。
    
7.  登录测试主机，然后使用 Oracle Data Pump 导入统计信息表的内容。
    
    例如，在操作系统提示符下运行 `impdp` 命令：
    
    ```
    impdp dba1 DIRECTORY=dpump_dir1 DUMPFILE=stat.dmp TABLES=opt_stats
    ```
    
8.  在测试主机上，启动 SQL\*Plus 并以管理员 `dba1` 身份连接到测试数据库。
    
9.  使用 `DBMS_STATS` 从用户统计信息表导入统计信息，并将其存储在数据字典中。
    
    以下 PL/SQL 程序将模式统计信息从表 `opt_stats` 导入数据字典：
    
    ```
    BEGIN
      DBMS_STATS.IMPORT_SCHEMA_STATS( 
        ownname => 'dba1'
    ,   stattab => 'opt_stats' 
    );
    END;
    /
    ```
    

> 另请参阅：
> 
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-A323DD4F-1A05-4247-BEC6-1A7103660DAF) 以了解 `DBMS_STATS.CREATE_STAT_TABLE` 函数
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68491) 以获取统计信息传输函数的概述
>     
> -   [Oracle Database 实用工具](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SUTIL100) 以了解 Oracle Data Pump
