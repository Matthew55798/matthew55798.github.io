# 16 管理历史优化器统计信息

本章介绍如何保留、报告和还原非当前统计信息。

## 还原优化器统计信息

您可以使用 `DBMS_STATS` 还原存储在数据字典（data dictionary）中的旧版本统计信息。

### 关于优化器统计信息的还原操作

每当数据字典中的统计信息被修改时，数据库会自动保存旧版本的统计信息。如果新收集的统计信息导致执行计划（execution plan）欠佳，那么您可能需要还原到之前的统计信息。

还原优化器统计信息有助于排查欠佳的执行计划。下图说明了还原统计信息的时间线。在该图中，统计信息收集发生在 8 月 10 日和 8 月 20 日。8 月 24 日，DBA 确定当前统计信息可能导致优化器（optimizer）生成欠佳的执行计划。8 月 25 日，管理员还原了 8 月 10 日收集的统计信息。

图 16-1 还原优化器统计信息

![alt=图 16-1 的说明如下](../.img/tgsql_tgsql_vm_020.png)  
[“图 16-1 还原优化器统计信息”的说明](img_text/tgsql_vm_020.zh.md)

### 还原优化器统计信息的准则

还原统计信息类似于导入和导出统计信息。

一般来说，在以下情况下应还原统计信息，而不是导出它们：

-   您想要恢复旧版本的统计信息。例如，您想要将优化器的行为还原到更早的日期。
    
-   您希望由数据库来管理统计信息历史的保留和清除（purging）。
    

在以下情况下应导出统计信息，而不是还原它们：

-   您想要试验多组统计信息并在各组值之间来回切换。
    
-   您想要将统计信息从一个数据库移动到另一个数据库。例如，将统计信息从生产系统移动到测试系统。
    
-   您想要将一组已知的统计信息保留比所需统计信息还原保留日期更长的时间。
    

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68491) 提供了还原和导入统计信息相关过程的概述

### 还原优化器统计信息的限制

在还原旧版本的统计信息时，存在各种限制。

限制包括以下内容：

-   `DBMS_STATS.RESTORE_*_STATS` 过程无法还原用户自定义统计信息。
    
-   使用 `ANALYZE` 命令收集统计信息时，不会存储旧版本的统计信息。
    
-   删除表会移除自动直方图（histogram）功能使用的工作负载数据，以及 `DBMS_STATS.RESTORE_*_STATS` 使用的统计信息历史。如果没有这些数据，这些功能将无法正常工作。因此，若要删除表中的所有行并重新填充该表，Oracle 建议使用 `TRUNCATE`，而不是删除表后重新创建。
    
    > 注：
    > 
    > 如果表位于回收站中，那么闪回该表也会检索回统计信息。
    

### 使用 DBMS\_STATS 还原优化器统计信息

您可以使用 `DBMS_STATS.RESTORE_*_STATS` 过程还原统计信息。

下表列出的过程接受时间戳作为参数，并还原指定时间点（`as_of_timestamp`）的统计信息。

表 16-1 DBMS\_STATS 还原过程

| 过程                         | 说明                                                                                                                                                                                                                                                                        |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `RESTORE_DICTIONARY_STATS`    | 还原指定时间点时所有数据字典表（`SYS`、`SYSTEM` 和 `RDBMS` 组件模式中的表）的统计信息。                                                                                                                                                                                       |
| `RESTORE_FIXED_OBJECTS_STATS` | 还原指定时间点时所有固定表的统计信息。                                                                                                                                                                                                                                       |
| `RESTORE_SCHEMA_STATS`        | 还原指定时间点时某个模式中所有表的统计信息。                                                                                                                                                                                                                                 |
| `RESTORE_SYSTEM_STATS`        | 还原指定时间点时的系统统计信息。                                                                                                                                                                                                                                            |
| `RESTORE_TABLE_STATS`         | 还原指定时间点时某个表的统计信息。该过程还会还原相关索引和列的统计信息。如果在指定时间点表统计信息已锁定，则该过程会锁定统计信息。                                                                          |

数据字典视图显示统计信息的修改时间。您可以使用以下视图来确定还原操作要使用的时间戳：

-   `DBA_OPTSTAT_OPERATIONS` 视图包含使用 `DBMS_STATS` 在模式和数据库级别执行的统计信息操作的历史记录。
    
-   `DBA_TAB_STATS_HISTORY` 视图包含表统计信息修改的历史记录。
    

假设

本教程假定以下情况：

-   在对 `oe.orders` 表进行最近一次统计信息收集之后，优化器开始为针对该表的查询选择欠佳的执行计划。
    
-   您想要还原最近一次统计信息收集之前的统计信息，以查看执行计划是否有所改善。
    

要还原优化器统计信息：

1.  启动 SQL\*Plus 并以管理员权限连接到数据库。
    
2.  查询 `oe.orders` 的统计信息历史。
    
    例如，运行以下查询：
    
    ```
    COL TABLE_NAME FORMAT a10
    SELECT TABLE_NAME,
           TO_CHAR(STATS_UPDATE_TIME,'YYYY-MM-DD:HH24:MI:SS') AS STATS_MOD_TIME
    FROM   DBA_TAB_STATS_HISTORY 
    WHERE  TABLE_NAME='ORDERS'
    AND    OWNER='OE'
    ORDER BY STATS_UPDATE_TIME DESC;
    ```
    
    示例输出如下：
    
    ```
    TABLE_NAME STATS_MOD_TIME
    ---------- -------------------
    ORDERS     2012-08-20:11:36:38
    ORDERS     2012-08-10:11:06:20
    ```
    
3.  将优化器统计信息还原到之前的修改时间。
    
    例如，将 `oe.orders` 表的统计信息还原到 2012 年 8 月 10 日：
    
    ```
    BEGIN
      DBMS_STATS.RESTORE_TABLE_STATS( 'OE','ORDERS', 
                   TO_TIMESTAMP('2012-08-10:11:06:20','YYYY-MM-DD:HH24:MI:SS') );
    END;
    /
    ```
    
    您可以指定 8/10 到 8/20 之间的任何日期，因为 `DBMS_STATS` 会还原指定时间点的统计信息。
    

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-DAF4653C-2C8F-462E-9509-6BA3E6AE768F) 以了解有关 `DBMS_STATS.RESTORE_TABLE_STATS` 过程的更多信息

## 管理优化器统计信息的保留

默认情况下，数据库会将优化器统计信息保留 31 天，超过该时间后，统计信息将被安排清除。

您可以使用 `DBMS_STATS` 包来确定保留期、更改保留期以及手动清除旧统计信息。

### 获取优化器统计信息历史

您可以使用 `DBMS_STATS` 过程获取优化器统计信息的历史信息。

当您想要确定数据库保留优化器统计信息的时间长度，以及这些统计信息可以向前还原到多早的时间点时，历史信息非常有用。您可以使用以下过程获取有关优化器统计信息历史的信息：

-   `GET_STATS_HISTORY_RETENTION`
    
    此函数可以检索当前的统计信息历史保留值。
    
-   `GET_STATS_HISTORY_AVAILABILITY`
    
    此函数检索统计信息历史可用的最早时间戳。用户无法将统计信息还原到早于该最早时间戳的时间点。
    

要获取优化器统计信息历史信息：

1.  启动 SQL\*Plus 并以必要的权限连接到数据库。
    
2.  执行以下 PL/SQL 程序：
    
    ```
    DECLARE
      v_stats_retn  NUMBER;
      v_stats_date  DATE;
    BEGIN
      v_stats_retn := DBMS_STATS.GET_STATS_HISTORY_RETENTION;
      DBMS_OUTPUT.PUT_LINE('The retention setting is ' || 
        v_stats_retn || '.');
      v_stats_date := DBMS_STATS.GET_STATS_HISTORY_AVAILABILITY;
      DBMS_OUTPUT.PUT_LINE('Earliest restore date is ' ||
        v_stats_date || '.');
    END;
    /
    ```
    

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-03065EEA-54F1-4B69-9D3E-EB9EEAD27103) 以了解 `DBMS_STATS.GET_STATS_HISTORY_RETENTION` 过程

### 更改优化器统计信息的保留期

您可以使用 `DBMS_STATS.ALTER_STATS_HISTORY_RETENTION` 过程配置保留期。默认值为 31 天。

前提条件

要运行此过程，您必须具有 `SYSDBA` 权限，或者同时具有 `ANALYZE ANY DICTIONARY` 和 `ANALYZE ANY` 系统权限。

假设

本教程假定以下情况：

-   优化器统计信息当前的保留期为 31 天。
    
-   您每年都会运行查询作为年度报告的一部分。为了将统计信息历史保留超过 365 天，以便您可以访问去年的执行计划（以防现在出现欠佳的执行计划），您将保留期设置为 366 天。
    
-   您想要创建一个 PL/SQL 过程 `set_opt_stats_retention`，用于更改优化器统计信息的保留期。
    

要更改优化器统计信息的保留期：

1.  启动 SQL\*Plus 并以必要的权限连接到数据库。
    
2.  创建一个更改保留期的过程。
    
    例如，创建以下过程：
    
    ```
    CREATE OR REPLACE PROCEDURE set_opt_stats_retention
      ( p_stats_retn   IN NUMBER )
    IS
      v_stats_retn NUMBER;
    BEGIN
      v_stats_retn := DBMS_STATS.GET_STATS_HISTORY_RETENTION;
      DBMS_OUTPUT.PUT_LINE('Old retention setting is ' ||
        v_stats_retn || '.');
      DBMS_STATS.ALTER_STATS_HISTORY_RETENTION(p_stats_retn);
      v_stats_retn := DBMS_STATS.GET_STATS_HISTORY_RETENTION;
      DBMS_OUTPUT.PUT_LINE('New retention setting is ' ||
        v_stats_retn || '.');
    END;
    /
    ```
    
3.  将保留期更改为 366 天。
    
    例如，执行您在上一步骤中创建的过程（包含示例输出）：
    
    ```
    SQL> EXECUTE set_opt_stats_retention(366)
    
    The old retention setting is 31.
    The new retention setting is 366.
     
    PL/SQL procedure successfully completed.
    ```
    

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-A04AE1C0-5DE1-4AFC-91F8-D35D41DF98A2) 以了解 `DBMS_STATS.ALTER_STATS_HISTORY_RETENTION` 过程

### 清除优化器统计信息

当 `STATISTICS_LEVEL` 初始化参数设置为 `TYPICAL` 或 `ALL` 时，自动清除功能处于启用状态。

数据库会清除所有早于（当前时间 - `ALTER_STATS_HISTORY_RETENTION` 设置）和（最近一次统计信息收集时间 - 1）两者中较旧者的历史记录。

您可以使用 `PURGE_STATS` 过程手动清除旧统计信息。如果未指定参数，则该过程将使用自动清除策略。如果指定了 `before_timestamp` 参数，则数据库会清除在指定时间戳之前保存的统计信息。

前提条件

要运行此过程，您必须具有 `SYSDBA` 权限，或者同时具有 `ANALYZE ANY DICTIONARY` 和 `ANALYZE ANY` 系统权限。

假设

本教程假定您想要清除超过一周的统计信息。

要清除优化器统计信息：

1.  在 SQL\*Plus 中，使用必要的权限登录数据库。
    
2.  执行 `DBMS_STATS.PURGE_STATS` 过程。
    
    例如，按如下方式执行该过程：
    
    ```
    EXEC DBMS_STATS.PURGE_STATS( SYSDATE-7 );
    ```
    

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-8E6413D5-F827-4F57-9FAD-7EC56362A98C) 以了解 `DBMS_STATS.PURGE_STATS` 过程

## 报告过去的统计信息收集操作

您可以使用 `DBMS_STATS` 函数报告特定的统计信息收集操作，或报告在指定时间段内发生的操作。

[表 16-2](managing-historical-optimizer-statistics.zh.md) 列出了这些函数。

表 16-2 DBMS\_STATS 报告函数

| 函数                          | 说明                                                                                                                                                                                                                                                                                                                        |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `REPORT_STATS_OPERATIONS`       | 生成发生在两个时间点之间的所有统计信息操作的报告。您可以将报告的范围缩小为仅包含自动统计信息收集运行。您还可以提供一组可插入数据库（PDB）ID，以便数据库仅报告来自指定 PDB 的统计信息操作。                                                                                          |
| `REPORT_SINGLE_STATS_OPERATION` | 生成指定操作的报告。您还可以选择在容器数据库（CDB）中指定特定的 PDB ID。                                                                                                                                                                                          |

假设

本教程假定您想要生成以下内容的 HTML 报告：

-   最近一天内的所有统计信息收集操作
    
-   最近一次的统计信息收集操作
    

要报告过去一天内的所有操作：

1.  启动 SQL\*Plus 并以管理员权限连接到数据库。
    
2.  运行 `DBMS_STATS.REPORT_STATS_OPERATIONS` 函数。
    
    例如，运行以下命令：
    
    ```
    SET LINES 200 PAGES 0
    SET LONG 100000
    COLUMN REPORT FORMAT A200
    
    VARIABLE my_report CLOB;
    BEGIN
      :my_report := DBMS_STATS.REPORT_STATS_OPERATIONS (
         since        => SYSDATE-1
    ,    until        => SYSDATE 
    ,    detail_level => 'TYPICAL' 
    ,    format       => 'HTML'      
    );
    END;
    /
    ```
    
    下图显示了一个示例报告：
    
    ![alt=reporting_past_ops.gif 的说明如下](../.img/tgsql_reporting_past_ops.gif)  
    [插图 reporting\_past\_ops.gif 的说明](img_text/reporting_past_ops.zh.md)
    
3.  针对单个操作运行 `DBMS_STATS.REPORT_SINGLE_STATS_OPERATION` 函数。
    
    例如，运行以下程序以生成操作 `848` 的报告：
    
    ```
    BEGIN
      :my_report :=DBMS_STATS.REPORT_SINGLE_STATS_OPERATION (
         OPID    => 848
    ,    FORMAT  => 'HTML'
    );
    END;
    ```
    

下图显示了一个示例报告：

![alt=reporting_past_op.gif 的说明如下](../.img/tgsql_reporting_past_op.gif)  
[插图 reporting\_past\_op.gif 的说明](img_text/reporting_past_op.zh.md)

> 另请参阅：
> 
> -   "[优化器统计信息管理的图形界面](options-for-optimizer-statistics-gathering.zh.md)"，以了解用于统计信息管理的 Cloud Control GUI
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS059) 以了解有关 `DBMS_STATS` 的更多信息
