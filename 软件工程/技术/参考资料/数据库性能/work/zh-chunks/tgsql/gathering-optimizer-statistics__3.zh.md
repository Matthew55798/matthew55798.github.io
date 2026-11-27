    ```
    

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-257CDCB8-3595-464B-8337-43EF23A6068D) 以了解 `DBMS_STATS.GATHER_SYSTEM_STATS` 过程

##### 在指定的时间间隔内收集系统统计信息（system statistics）

本教程说明如何使用 `GATHER_SYSTEM_STATS` 的 `INTERVAL` 参数设置工作负载时间间隔。

前提条件

本教程假定以下情况：

-   数据库应用程序在白天处理 OLTP（联机事务处理）事务，在夜间运行 OLAP（联机分析处理）报表。为了收集具有代表性的统计信息，您在白天收集两小时，然后在夜间再收集两小时。
    
-   您希望将统计信息存储在名为 `workload_stats` 的表中。
    
-   您打算在收集到的统计信息之间进行切换。
    

要使用 INTERVAL 收集工作负载统计信息（workload statistics）：

1.  启动 SQL\*Plus，并以管理员 `dba1` 的身份连接到生产数据库。
    
2.  创建用于存放生产统计信息的表。
    
    例如，执行以下 PL/SQL 程序来创建用户统计信息表 `workload_stats`：
    
    ```
    BEGIN
      DBMS_STATS.CREATE_STAT_TABLE (
          ownname  =>  'dba1'
    ,     stattab  =>  'workload_stats'
    );
    END;
    /
    ```
    
3.  确保 `JOB_QUEUE_PROCESSES` 不为 `0`，以便 `DBMS_JOB` 作业和 Oracle Scheduler 作业能够运行。
    
    ```
    ALTER SYSTEM SET JOB_QUEUE_PROCESSES = 1;
    ```
    
4.  在白天收集统计信息。
    
    例如，使用以下程序收集两小时的统计信息：
    
    ```
    BEGIN
      DBMS_STATS.GATHER_SYSTEM_STATS ( 
          interval  =>  120
    ,     stattab   => 'workload_stats'
    ,     statid    => 'OLTP' 
    );
    END;
    /
    ```
    
5.  在夜间收集统计信息。
    
    例如，使用以下程序收集两小时的统计信息：
    
    ```
    BEGIN
      DBMS_STATS.GATHER_SYSTEM_STATS (
          interval  =>  120
    ,     stattab   => 'workload_stats' 
    ,     statid    => 'OLAP' 
    );
    END;
    /
    ```
    
6.  在白天或夜间，将相应的统计信息导入数据字典。
    
    例如，在白天，您可以使用以下程序将 OLTP 统计信息从中转表（staging table）导入数据字典：
    
    ```
    BEGIN
      DBMS_STATS.IMPORT_SYSTEM_STATS (
          stattab  =>  'workload_stats'
    ,     statid   =>  'OLTP' 
    );
    END;
    /
    ```
    
    例如，在夜间，您可以使用以下程序将 OLAP 统计信息从中转表导入数据字典：
    
    ```
    BEGIN
      DBMS_STATS.IMPORT_SYSTEM_STATS (
          stattab  =>  'workload_stats'
    ,     statid   =>  'OLAP' 
    );
    END;
    /
    ```
    

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-257CDCB8-3595-464B-8337-43EF23A6068D) 以了解 `DBMS_STATS.GATHER_SYSTEM_STATS` 过程

#### 收集非工作负载统计信息（noworkload statistics）

非工作负载统计信息捕获 I/O（输入/输出）系统的特征。

默认情况下，Oracle Database 使用非工作负载统计信息和 CPU 成本模型。非工作负载统计信息的值在实例首次启动时初始化为默认值。您也可以使用 `DBMS_STATS.GATHER_SYSTEM_STATS` 过程手动收集非工作负载统计信息。

非工作负载统计信息包括 [表 13-4](gathering-optimizer-statistics.zh.md) 中列出的以下系统统计信息：

-   I/O 传输速度（`iotfrspeed`）
    
-   I/O 寻道时间（`ioseektim`）
    
-   CPU 速度（`cpuspeednw`）
    

工作负载统计信息与非工作负载统计信息之间的主要区别在于收集方法。非工作负载统计信息通过对所有数据文件提交随机读取来收集数据，而工作负载统计信息则使用在数据库活动发生时更新的计数器。如果您收集了工作负载统计信息，则 Oracle Database 会使用这些统计信息，而不是非工作负载统计信息。

要收集非工作负载统计信息，请在不带任何参数的情况下运行 `DBMS_STATS.GATHER_SYSTEM_STATS`，或者将收集模式设置为 `noworkload`。在收集非工作负载统计信息的过程中，I/O 系统会产生一定的开销。收集过程可能需要几秒到几分钟的时间，具体取决于 I/O 性能和数据库大小。

收集非工作负载统计信息时，数据库会分析这些信息并验证其一致性。在某些情况下，非工作负载统计信息的值可能会保留其默认值。您可以重新收集统计信息，也可以使用 `SET_SYSTEM_STATS` 手动将值设置为 I/O 系统规格。

前提条件

本教程假定您希望手动收集非工作负载统计信息。

要手动收集非工作负载统计信息：

1.  启动 SQL\*Plus，并以管理员权限连接到数据库。
    
2.  收集非工作负载统计信息。
    
    例如，运行以下语句：
    
    ```
    BEGIN 
      DBMS_STATS.GATHER_SYSTEM_STATS ( 
        gathering_mode => 'NOWORKLOAD' 
    );
    END;
    ```
    
3.  （可选）查询系统统计信息。
    
    例如，运行以下查询：
    
    ```
    COL PNAME FORMAT a15
    
    SELECT PNAME, PVAL1 
    FROM   SYS.AUX_STATS$
    WHERE  SNAME = 'SYSSTATS_MAIN';
    ```
    

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-257CDCB8-3595-464B-8337-43EF23A6068D) 以了解 `DBMS_STATS.GATHER_SYSTEM_STATS` 过程

### 删除系统统计信息

`DBMS_STATS.DELETE_SYSTEM_STATS` 过程用于删除系统统计信息。

此过程删除使用 `INTERVAL` 选项或 `START` 和 `STOP` 选项收集的工作负载统计信息，然后将默认值重置为非工作负载统计信息。但是，如果 `stattab` 参数指定了用于存储统计信息的表，则该子程序会从统计信息表中删除具有关联 `statid` 的所有系统统计信息。

如果数据库是新建的，则 Oracle 建议删除系统统计信息，关闭数据库，然后重新打开数据库。此操作步骤序列可确保数据库为系统统计信息建立适当的默认值。

前提条件

本教程假定以下情况：

-   您为特定的高强度工作负载收集了统计信息，但不再希望优化器（optimizer）使用这些统计信息。
    
-   您将工作负载统计信息存储在默认位置，而不是用户指定的表中。
    

要删除系统统计信息：

1.  在 SQL\*Plus 中，以具有管理权限的用户身份登录数据库。
    
2.  删除系统统计信息。
    
    例如，运行以下语句：
    
    ```
    EXEC DBMS_STATS.DELETE_SYSTEM_STATS;
    ```
    

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-69DC84A3-704B-4E48-8C17-7C7E01A368EC) 以了解 `DBMS_STATS.DELETE_SYSTEM_STATS` 过程

## 以报告模式运行统计信息收集函数

您可以以报告模式运行 `DBMS_STATS` 统计信息收集过程。

使用 `REPORT_*` 过程时，优化器实际上不会收集统计信息。相反，该包会报告如果使用指定的统计信息收集函数将处理的对象。

下表列出了 `DBMS_STATS.REPORT_GATHER_*_STATS` 函数。对于所有函数，输入参数与相应的 `GATHER_*_STATS` 过程相同，但增加了以下附加参数：`detail_level` 和 `format`。支持的格式为 `XML`、`HTML` 和 `TEXT`。

表 13-5 DBMS\_STATS 报告模式函数

| 函数                         | 说明                                                                                                                                                                                 |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `REPORT_GATHER_TABLE_STATS`      | 以报告模式运行 `GATHER_TABLE_STATS`。此过程不收集统计信息，但会报告调用 `GATHER_TABLE_STATS` 将影响的所有对象。                                                                             |
| `REPORT_GATHER_SCHEMA_STATS`     | 以报告模式运行 `GATHER_SCHEMA_STATS`。此过程实际上不收集统计信息，但会报告调用 `GATHER_SCHEMA_STATS` 将影响的所有对象。                                                                     |
| `REPORT_GATHER_DICTIONARY_STATS` | 以报告模式运行 `GATHER_DICTIONARY_STATS`。此过程实际上不收集统计信息，但会报告调用 `GATHER_DICTIONARY_STATS` 将影响的所有对象。                                                             |
| `REPORT_GATHER_DATABASE_STATS`   | 以报告模式运行 `GATHER_DATABASE_STATS`。此过程实际上不收集统计信息，但会报告调用 `GATHER_DATABASE_STATS` 将影响的所有对象。                                                                 |
| `REPORT_GATHER_FIXED_OBJ_STATS`  | 以报告模式运行 `GATHER_FIXED_OBJ_STATS`。此过程实际上不收集统计信息，但会报告调用 `GATHER_FIXED_OBJ_STATS` 将影响的所有对象。                                                               |
| `REPORT_GATHER_AUTO_STATS`       | 以报告模式运行自动统计信息收集作业。此过程实际上不收集统计信息，但会报告运行该作业将影响的所有对象。                                                                                         |

前提条件

本教程假定您希望在 `oe` 模式上运行 `GATHER_SCHEMA_STATS` 时，生成一份关于将受影响对象的 HTML 报告。

要报告受运行 GATHER\_SCHEMA\_STATS 影响的对象：

1.  启动 SQL\*Plus，并以管理员权限连接到数据库。
    
2.  运行 `DBMS_STATS.REPORT_GATHER_SCHEMA_STATS` 函数。
    
    例如，在 SQL\*Plus 中运行以下命令：
    
    ```
    SET LINES 200 PAGES 0
    SET LONG 100000
    COLUMN REPORT FORMAT A200
    
    VARIABLE my_report CLOB;
    BEGIN
      :my_report :=DBMS_STATS.REPORT_GATHER_SCHEMA_STATS(
        ownname      => 'OE'       , 
        detail_level => 'TYPICAL'  ,
        format       => 'HTML'     );
    END;
    /
    ```
    

下图显示了一个部分示例报告：

![alt=以下是 report_gs_oe.png 的说明](.img/tgsql_report_gs_oe.png)  
[插图 report_gs_oe.png 的说明](img_text/report_gs_oe.zh.md)

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS059) 以了解有关 `DBMS_STATS` 的更多信息
