### 确定优化器统计信息何时过期

表上过期的统计信息无法准确反映其数据。为帮助您确定数据库对象何时需要新的统计信息，数据库提供了表监视（table monitoring）功能。

监视功能跟踪表上 DML 操作的大致数量，以及自最近一次统计信息收集以来表是否已被截断。要检查统计信息是否过期，请查询 `DBA_TAB_STATISTICS` 和 `DBA_IND_STATISTICS` 中的 `STALE_STATS` 列。该列基于 `DBA_TAB_MODIFICATIONS` 视图中的数据以及 `DBMS_STATS` 的 `STALE_PERCENT` 首选项（preference）。

> 注：
> 
> 从 Oracle Database 12c 第 2 版（12.2）开始，您不再需要使用 `DBMS_STATS.FLUSH_DATABASE_MONITORING_INFO` 来确保视图元数据是最新的。`DBA_TAB_STATISTICS`、`DBA_IND_STATISTICS` 和 `DBA_TAB_MODIFICATIONS` 视图中显示的统计信息同时取自磁盘和内存。

`STALE_STATS` 列可能具有以下值：

-   `YES`
    
    统计信息已过期。
    
-   `NO`
    
    统计信息未过期。
    
-   null
    
    统计信息尚未收集。
    

使用 `GATHER AUTO` 选项执行 `GATHER_SCHEMA_STATS` 或 `GATHER_DATABASE_STATS` 时，仅收集没有统计信息或统计信息已过期的对象的统计信息。

要确定过期统计信息：

1.  启动 SQL\*Plus，然后以具有必要权限的用户身份登录数据库。
    
2.  查询数据字典中的过期统计信息。
    
    以下示例查询 `sh.sales` 表的过期统计信息（包含部分输出）：
    
    ```
    COL PARTITION_NAME FORMAT a15
    
    SELECT PARTITION_NAME, STALE_STATS
    FROM   DBA_TAB_STATISTICS
    WHERE  TABLE_NAME = 'SALES'
    AND    OWNER = 'SH'
    ORDER BY PARTITION_NAME;
     
    PARTITION_NAME  STA
    --------------- ---
    SALES_1995      NO
    SALES_1996      NO
    SALES_H1_1997   NO
    SALES_H2_1997   NO
    SALES_Q1_1998   NO
    SALES_Q1_1999   NO
    .
    .
    .
    ```
    

> 另请参阅：
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23280) 以了解 `DBA_TAB_MODIFICATIONS` 视图

### 收集架构和表统计信息

使用 `GATHER_TABLE_STATS` 收集表统计信息，使用 `GATHER_SCHEMA_STATS` 收集架构中所有对象的统计信息。

要使用 DBMS\_STATS 收集架构统计信息：

1.  启动 SQL\*Plus，并以适合您要运行的过程的权限连接到数据库。
    
2.  运行 `GATHER_TABLE_STATS` 或 `GATHER_SCHEMA_STATS` 过程，并指定所需的参数。
    
    典型参数包括：
    
    -   所有者 - `ownname`
        
    -   对象名称 - `tabname`、`indname`、`partname`
        
    -   并行度 - `degree`
        

示例 13-1 收集表的统计信息

此示例使用 `DBMS_STATS` 包收集 `sh.customers` 表的统计信息，并行度设置为 `2`。

```
BEGIN
  DBMS_STATS.GATHER_TABLE_STATS (  
    ownname => 'sh'
,   tabname => 'customers'
,   degree  => 2  
);
END;
/
```

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-CA6A56B9-0540-45E9-B1D7-D78769B7714C) 以了解 `GATHER_TABLE_STATS` 过程

### 收集固定对象统计信息

固定对象（fixed objects）是动态性能表及其索引。这些对象记录当前的数据库活动。

与其他数据库表不同，当引用 `X$` 表的 SQL 语句缺少优化器统计信息时，数据库不会自动使用动态统计信息。相反，优化器使用预定义的默认值。这些默认值可能不具有代表性，并可能导致次优的执行计划。因此，保持固定对象统计信息的最新性非常重要。

Oracle Database 会将固定对象统计信息的自动收集作为自动统计信息收集的一部分；如果此前尚未收集过，则会自动收集。您也可以通过调用 `DBMS_STATS.GATHER_FIXED_OBJECTS_STATS` 手动收集固定对象的统计信息。Oracle 建议在数据库具有代表性活动时收集统计信息。

先决条件

您必须具有 `SYSDBA` 或 `ANALYZE ANY DICTIONARY` 系统权限才能执行此过程。

要使用 GATHER\_FIXED\_OBJECTS\_STATS 收集架构统计信息：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  运行 `DBMS_STATS.GATHER_FIXED_OBJECTS_STATS` 过程，并指定所需的参数。
    
    典型参数包括：
    
    -   描述保存当前统计信息位置的表标识符 - `stattab`
        
    -   与 `stattab` 中这些统计信息相关联的标识符（可选）- `statid`
        
    -   包含 `stattab` 的架构（如果不同于当前架构）- `statown`
        

示例 13-2 收集表的统计信息

此示例使用 `DBMS_STATS` 包收集固定对象统计信息。

```
BEGIN
  DBMS_STATS.GATHER_FIXED_OBJECTS_STATS;
END;
/
```

> 另请参阅：
> 
> -   “[配置自动优化器统计信息收集](gathering-optimizer-statistics.zh.md)”
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-CA6A56B9-0540-45E9-B1D7-D78769B7714C) 以了解 `GATHER_TABLE_STATS` 过程

### 使用动态统计信息收集易变表的统计信息

易变表（volatile tables）是指在一天中发生大量修改的表，其统计信息很快就会过期。例如，某个表可能被删除或截断，然后重新构建。

当您将易变对象的统计信息设置为 null 时，Oracle Database 会在优化期间使用动态统计信息（dynamic statistics）动态收集必要的统计信息。`OPTIMIZER_DYNAMIC_SAMPLING` 初始化参数控制此功能。

假设

本教程假设以下情况：

-   `oe.orders` 表非常易变。
    
-   您希望删除然后锁定 `orders` 表上的统计信息，以防止数据库收集该表的统计信息。这样，数据库就可以在查询优化过程中动态收集必要的统计信息。
    
-   `oe` 用户具有查询 `DBMS_XPLAN.DISPLAY_CURSOR` 的必要权限。
    

要删除并锁定优化器统计信息：

1.  以用户 `oe` 身份连接到数据库，然后删除 `oe` 表的统计信息。
    
    例如，执行以下过程：
    
    ```
    BEGIN
      DBMS_STATS.DELETE_TABLE_STATS('OE','ORDERS');
    END;
    /
    ```
    
2.  锁定 `oe` 表的统计信息。
    
    例如，执行以下过程：
    
    ```
    BEGIN
      DBMS_STATS.LOCK_TABLE_STATS('OE','ORDERS');
    END;
    /
    ```
    
3.  查询 `orders` 表。
    
    例如，使用以下语句：
    
    ```
    SELECT COUNT(order_id) FROM orders;
    ```
    
4.  查询游标中的计划。
    
    您运行以下命令（包含部分输出）：
    
    ```
    SET LINESIZE 150
    SET PAGESIZE 0
    
    SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR);
    
    SQL_ID  aut9632fr3358, child number 0
    -------------------------------------
    SELECT COUNT(order_id) FROM orders
     
    Plan hash value: 425895392
     
    ---------------------------------------------------------------------
    | Id  | Operation          | Name   | Rows  | Cost (%CPU)| Time     |
    ---------------------------------------------------------------------
    |   0 | SELECT STATEMENT   |        |       |     2 (100)|          |
    |   1 |  SORT AGGREGATE    |        |     1 |            |          |
    |   2 |   TABLE ACCESS FULL| ORDERS |   105 |     2   (0)| 00:00:01 |
    ---------------------------------------------------------------------
     
    Note
    -----
       - dynamic statistics used for this statement (level=2)
    ```
    
    上述执行计划中的“Note”显示，数据库对该 `SELECT` 语句使用了动态统计信息。
    

> 另请参阅：
> 
> -   “[配置动态统计信息选项](options-for-optimizer-statistics-gathering.zh.md)”
>     
> -   “[锁定和解锁优化器统计信息](controlling-the-use-of-optimizer-statistics.zh.md)”以了解如何收集具有代表性的统计信息然后将其锁定，这是防止易变表统计信息过期的另一种技术

### 并发收集优化器统计信息

Oracle Database 可以并发收集多个表或分区的统计信息。

#### 关于并发统计信息收集

默认情况下，分区表的每个分区都是按顺序收集的。

当启用了**并发统计信息收集模式（concurrent statistics gathering mode）**时，数据库可以同时收集架构中多个表，或表中多个分区或子分区的优化器统计信息。并发性可以使数据库充分利用多个处理器，从而缩短收集统计信息所需的总时间。

> 注：
> 
> 并发统计信息收集模式不依赖于并行查询处理，但可以与并行查询处理配合使用。

##### DBMS\_STATS 如何并发收集统计信息

Oracle Database 使用多种工具和技术来并发创建和管理多个统计信息收集作业。

数据库使用以下组件：

-   Oracle Scheduler（Oracle 调度程序）
    
-   Oracle Database Advanced Queuing（AQ，Oracle 数据库高级队列）
    
-   Oracle Database Resource Manager（资源管理器）
    

通过使用 `DBMS_STATS.SET_GLOBAL_PREF` 设置 `CONCURRENT` 首选项来启用并发统计信息收集。

数据库会尽可能多地运行并发作业。作业调度程序决定并发执行多少个作业以及排队多少个作业。随着正在运行的作业完成，调度程序会出队并运行更多作业，直到数据库收集完所有表、分区和子分区的统计信息。作业的最大数量受 `JOB_QUEUE_PROCESSES` 初始化参数和可用系统资源的限制。

在大多数情况下，`DBMS_STATS` 过程会为每个表分区或子分区创建一个单独的作业。但是，如果分区或子分区为空或非常小，则数据库可能会自动将该对象与其他小对象批量合并到单个作业中，以减少作业维护的开销。

下图说明了在不同级别创建作业的情况，其中表 3 是分区表，其他表是非分区表。作业 3 充当表 3 的协调器作业（coordinator job），为该表中的每个分区创建一个作业，并为表 3 的全局统计信息创建一个单独的作业。此示例假设未启用增量统计信息收集；如果已启用，则数据库会在各分区的作业完成后，根据分区级统计信息推导出全局统计信息。

图 13-1 并发统计信息收集作业

![alt=图 13-1 的说明如下](.img/tgsql_tgsql_vm_036.png)  
[“图 13-1 并发统计信息收集作业”的说明](img_text/tgsql_vm_036.md)

> 另请参阅：
> 
> -   “[启用并发统计信息收集](gathering-optimizer-statistics.zh.md)”
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS059) 以了解 `DBMS_STATS` 包
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10077) 以了解 `JOB_QUEUE_PROCESSES` 初始化参数

##### 并发统计信息收集与资源管理

对于属于用户发起的统计信息收集调用一部分的并发统计信息收集作业，`DBMS_STATS` 包不会显式管理其使用的资源。

因此，在并发统计信息收集期间，数据库可能会完全占用系统资源。要解决这种情况，请使用资源管理器来限制并发统计信息收集作业消耗的资源。必须启用资源管理器才能并发收集统计信息。

系统提供的使用者组（consumer group）`ORA$AUTOTASK` 会注册所有统计信息收集作业。您可以为 `ORA$AUTOTASK` 创建具有适当资源分配的资源计划，以防止并发统计信息收集消耗所有可用资源。如果您没有自己的资源计划，并且选择不创建资源计划，则可以考虑使用系统提供的 `DEFAULT_PLAN` 启用资源管理器。

> 注：
> 
> `ORA$AUTOTASK` 使用者组与在维护窗口期间自动运行的维护任务共享。因此，当为自动统计信息收集激活并发性时，数据库会自动管理资源，无需任何额外步骤。

> 另请参阅：
> 
> [Oracle Database Administrator’s Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN11841) 以了解资源管理器

#### 启用并发统计信息收集

要启用并发统计信息收集，请使用 `DBMS_STATS.SET_GLOBAL_PREFS` 过程设置 `CONCURRENT` 首选项。

可能的值如下：

-   `MANUAL`
    
    仅对手动统计信息收集启用并发性。
    
-   `AUTOMATIC`
    
    仅对自动统计信息收集启用并发性。
    
-   `ALL`
    
    对手动和自动统计信息收集均启用并发性。
    
-   `OFF`
    
    对手动和自动统计信息收集均禁用并发性。这是默认值。
    

本节中的教程说明如何启用并发统计信息收集。

先决条件

本教程具有以下先决条件：

-   除了收集统计信息的标准权限外，您还必须具有以下权限：
    
    -   `CREATE JOB`
        
    -   `MANAGE SCHEDULER`
        
    -   `MANAGE ANY QUEUE`
        
-   `SYSAUX` 表空间必须处于联机状态，因为调度程序将其内部表和视图存储在此表空间中。
    
-   `JOB_QUEUE_PROCESSES` 初始化参数必须至少设置为 `4`。
    
-   必须启用资源管理器。
    
    默认情况下，资源管理器处于禁用状态。如果您没有资源计划，则可以考虑使用系统提供的 `DEFAULT_PLAN` 启用资源管理器。
    

假设

本教程假设您希望执行以下操作：

-   启用并发统计信息收集
    
-   收集 `sh` 架构的统计信息
    
-   监视 `sh` 统计信息的收集
    

要启用并发统计信息收集：

1.  使用适当的权限将 SQL\*Plus 连接到数据库，然后启用资源管理器。
    
    以下示例为资源管理器使用默认计划：
    
    ```
    ALTER SYSTEM SET RESOURCE_MANAGER_PLAN = 'DEFAULT_PLAN';
    ```
    
2.  将 `JOB_QUEUE_PROCESSES` 初始化参数设置为至少为 CPU 核心数量的两倍。
    
    在 Oracle 真实应用集群（Real Application Clusters）中，`JOB_QUEUE_PROCESSES` 设置适用于每个节点。
    
    假设系统有 4 个 CPU 核心。以下示例将该参数设置为 `8`（核心数量的两倍）：
    
    ```
    ALTER SYSTEM SET JOB_QUEUE_PROCESSES=8;
    ```
    
3.  确认参数更改已生效。
    
    例如，在 SQL\*Plus 中输入以下命令（包含示例输出）：
    
    ```
    SHOW PARAMETER PROCESSES;
    
    NAME                             TYPE        VALUE
    -------------------------------- ----------- -----
    _high_priority_processes         string      VKTM
    aq_tm_processes                  integer     1
    db_writer_processes              integer     1
    gcs_server_processes             integer     0
    global_txn_processes             integer     1
    job_queue_processes              integer     8
    log_archive_max_processes        integer     4
    processes                        integer     100
    ```
    
4.  启用并发统计信息。
    
    例如，执行以下 PL/SQL 匿名块：
    
    ```
    BEGIN
      DBMS_STATS.SET_GLOBAL_PREFS('CONCURRENT','ALL');
    END;
    /
    ```
    
5.  确认统计信息已启用。
    
    例如，执行以下查询（包含示例输出）：
    
    ```
    SELECT DBMS_STATS.GET_PREFS('CONCURRENT') FROM DUAL;
    
    DBMS_STATS.GET_PREFS('CONCURRENT')
    ----------------------------------
    ALL
    ```
    
6.  收集 `SH` 架构的统计信息。
    
    例如，执行以下过程：
    
    ```
    EXEC DBMS_STATS.GATHER_SCHEMA_STATS('SH');
    ```
    
7.  在单独的会话中，通过查询 `DBA_OPTSTAT_OPERATION_TASKS` 监视作业进度。
    
    例如，执行以下查询（包含示例输出）：
    
    ```
    SET LINESIZE 1000
     
    COLUMN TARGET FORMAT a8
    COLUMN TARGET_TYPE FORMAT a25
    COLUMN JOB_NAME FORMAT a14
    COLUMN START_TIME FORMAT a40
     
    SELECT TARGET, TARGET_TYPE, JOB_NAME, 
           TO_CHAR(START_TIME, 'dd-mon-yyyy hh24:mi:ss')
    FROM   DBA_OPTSTAT_OPERATION_TASKS 
    WHERE  STATUS = 'IN PROGRESS' 
    AND    OPID = (SELECT MAX(ID) 
                   FROM   DBA_OPTSTAT_OPERATIONS 
                   WHERE  OPERATION = 'gather_schema_stats');
    
    TARGET    TARGET_TYPE               JOB_NAME       TO_CHAR(START_TIME,'
    --------- ------------------------- -------------- --------------------
    SH.SALES  TABLE (GLOBAL STATS ONLY) ST$T292_1_B29  30-nov-2012 14:22:47
    SH.SALES  TABLE (COORDINATOR JOB)   ST$SD290_1_B10 30-nov-2012 14:22:08
    ```
    
8.  在原始会话中，禁用并发统计信息收集。
    
    例如，执行以下查询：
    
    ```
    EXEC DBMS_STATS.SET_GLOBAL_PREFS('CONCURRENT','OFF');
    ```
    

> 另请参阅：
> 
> -   “[监视统计信息收集操作](gathering-optimizer-statistics.zh.md)”
>     
> -   [Oracle Database Administrator’s Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN11890)
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-A17C466D-1DC0-422E-9E63-063CBAFFBC13) 以了解如何使用 `DBMS_STATS.SET_GLOBAL_PREFS` 过程

#### 监视统计信息收集操作

您可以使用数据字典视图监视统计信息收集作业。

以下视图与此相关：

-   [`DBA_OPTSTAT_OPERATION_TASKS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23868)
    
    此视图包含统计信息收集操作（记录在 `DBA_OPTSTAT_OPERATIONS` 中）已执行或当前正在执行的任务历史。每个任务表示要在相应的父操作中处理的目标对象。
    
-   [`DBA_OPTSTAT_OPERATIONS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23463)
    
    此视图包含使用 `DBMS_STATS` 包在表、架构和数据库级别已执行或当前正在执行的统计信息操作的历史。
    

上述视图中的 `TARGET` 列以下列形式显示该统计信息收集作业的目标对象：

```
OWNER.TABLE_NAME.PARTITION_OR_SUBPARTITION_NAME
```

所有统计信息收集作业名称均以字符串 `ST$` 开头。

要显示当前正在运行的统计信息任务和作业：

-   要列出所有用户会话中当前正在运行的统计信息收集任务，请使用以下 SQL 语句（包含示例输出）：
    
    ```
    SELECT OPID, TARGET, JOB_NAME, 
           (SYSTIMESTAMP - START_TIME) AS elapsed_time
    FROM   DBA_OPTSTAT_OPERATION_TASKS
    WHERE  STATUS = 'IN PROGRESS';
    
    OPID TARGET                    JOB_NAME      ELAPSED_TIME
    ---- ------------------------- ------------- --------------------------
     981 SH.SALES.SALES_Q4_1998    ST$T82_1_B29  +000000000 00:00:00.596321
     981 SH.SALES                  ST$SD80_1_B10 +000000000 00:00:27.972033
    ```
    

要显示已完成的统计信息任务和作业：

-   要仅列出特定操作中已完成的任务和作业，首先根据统计信息收集操作的名称、目标和开始时间，从 `DBA_OPTSTAT_OPERATIONS` 视图中确定操作 ID。确定操作 ID 后，您可以查询 `DBA_OPTSTAT_OPERATION_TASKS` 视图，以查找该操作中对应的任务。
    
    例如，要列出 ID 为 981 的操作，请在 SQL\*Plus 中使用以下命令（包含示例输出）：
    
    ```
    VARIABLE id NUMBER
    EXEC :id := 981
    
    SELECT TARGET, JOB_NAME, (END_TIME - START_TIME) AS ELAPSED_TIME
    FROM   DBA_OPTSTAT_OPERATION_TASKS
    WHERE  STATUS <> 'IN PROGRESS'
    AND    OPID = :id;
    
    TARGET                    JOB_NAME      ELAPSED_TIME
    ------------------------- ------------- --------------------------
    SH.SALES_TRANSACTIONS_EXT               +000000000 00:00:45.479233
    SH.CAL_MONTH_SALES_MV     ST$SD88_1_B10 +000000000 00:00:45.382764 
    SH.CHANNELS               ST$SD88_1_B10 +000000000 00:00:45.307397
    ```
    

要显示已失败的统计信息收集任务和作业：

-   使用以下 SQL 语句（包含部分示例输出）：
    
    ```
    SET LONG 10000
    
    SELECT TARGET, JOB_NAME AS NM,
           (END_TIME - START_TIME) AS ELAPSED_TIME, NOTES
    FROM   DBA_OPTSTAT_OPERATION_TASKS
    WHERE  STATUS = 'FAILED';
    
    TARGET             NM ELAPSED_TIME               NOTES
    ------------------ -- -------------------------- -----------------
    SYS.OPATCH_XML_INV    +000000007 02:36:31.130314 <error>ORA-20011:
                                                     Approximate NDV
                                                     failed: ORA-29913:
                                                     error in
    ```
    

> 另请参阅：
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23348) 以了解 `DBA_SCHEDULER_JOBS` 视图

### 收集分区对象的增量统计信息

增量统计信息（incremental statistics）只扫描发生更改的分区。在大型分区表上收集统计信息时，通过根据分区级统计信息推导全局统计信息，**增量统计信息维护（incremental statistics maintenance）**可以提高性能。

#### 增量统计信息的目的

在典型情况下，应用程序会将数据加载到范围分区表的新分区中。随着应用程序添加新分区并加载数据，数据库必须收集新分区的统计信息，并保持全局统计信息为最新状态。

通常，数据仓库应用程序会访问大型分区表。这些表通常按日期列分区，只有最近的分区会频繁发生 DML 更改。如果没有增量统计信息，统计信息收集通常采用两遍（two-pass）方法：

1.  数据库扫描表以收集全局统计信息。
    
    根据表的大小，为收集全局统计信息而进行的全表扫描可能非常昂贵。随着表添加分区，`GATHER_TABLE_STATS` 的执行时间会越长，因为全局统计信息需要进行全表扫描。即使只有一小部分分区发生更改，数据库也必须扫描整个表。
    
2.  数据库扫描发生更改的分区，以收集其分区级统计信息。
    

增量维护为数据仓库应用程序带来了巨大的性能收益，原因如下：

-   数据库只需扫描表一次，即可收集分区统计信息，并通过聚合分区级统计信息来推导全局统计信息。这样，数据库就避免了不使用增量统计信息时所需的两次全扫描：一次扫描用于分区级统计信息，一次扫描用于全局级统计信息。
    
-   在后续的统计信息收集中，数据库只需扫描过期分区并更新其统计信息（包括摘要（synopses））。数据库可以根据最新的分区统计信息推导全局统计信息，从而省去一次全表扫描。
    

使用增量统计信息时，数据库仍然必须收集任何会更改全局或表级统计信息的分区的统计信息。增量统计信息维护产生的统计信息与从头开始收集表统计信息相同，但性能更好。

#### DBMS\_STATS 如何为分区表推导全局统计信息

启用增量统计信息维护后，`DBMS_STATS` 仅收集发生更改的分区的统计信息并创建摘要。数据库还会自动将分区级摘要合并为全局摘要，并根据分区级统计信息和全局摘要推导全局统计信息。

数据库通过根据分区级统计信息推导某些全局统计信息，避免在计算全局统计信息时进行全表扫描。例如，全局级别的行数是各分区行数之和。甚至全局直方图也可以根据分区直方图推导。

但是，数据库无法根据分区级统计信息推导所有统计信息，包括列的 [NDV](glossary.md)。以下示例显示了表中两个分区的 NDV：

表 13-3 两个分区的 NDV

| 对象      | 列值 | NDV |
| ----------- | ------------- | --- |
| 分区 1 | 1,3,3,4,5     | 4   |
| 分区 2 | 2,3,4,5,6     | 5   |

通过将各个分区的 NDV 相加来计算表中的 NDV，得出的 NDV 为 9，这是不正确的。因此，需要一种更精确的技术：摘要。

##### 分区级摘要

摘要是特殊类型的统计信息，用于跟踪每个分区中每列的不同值数量（NDV）。您可以将摘要视为一种对不同值进行采样的内部管理结构。

数据库可以通过合并分区级摘要来准确推导每列的全局级 NDV。在[表 13-3](gathering-optimizer-statistics.zh.md) 所示的示例中，数据库可以使用摘要计算该列的 NDV 为 6。

在增量模式下，每个分区都维护一个摘要。当向表添加新分区时，您只需收集新分区的统计信息。数据库会自动将新分区的摘要与现有分区的摘要聚合，从而更新全局统计信息。后续的统计信息收集操作比不使用摘要时更快。

数据库将摘要存储在 `SYSAUX` 表空间中的数据字典表 `WRI$_OPTSTAT_SYNOPSIS_HEAD$` 和 `WRI$_OPTSTAT_SYNOPSIS$` 中。`DBA_PART_COL_STATISTICS` 字典视图包含分区中列统计信息的信息。如果 `NOTES` 列包含关键字 `INCREMENTAL`，则此列具有摘要。

> 另请参阅：
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-151E541C-C4D8-4F61-BD49-248E82D252BE) 以了解更多关于 `DBA_PART_COL_STATISTICS` 的信息

##### NDV 算法：自适应采样与 HyperLogLog

从 Oracle Database 12c 第 2 版（12.2）开始，HyperLogLog 算法可以改进 NDV（不同值数量）计算的性能，并减少摘要所需的存储空间。

用于计算 NDV 的旧算法使用**自适应采样（adaptive sampling）**。摘要是不同值的样本。计算 NDV 时，数据库最初会将每个不同值存储在哈希表中。每个不同值占用一个不同的哈希桶，因此具有 5000 个不同值的列就有 5000 个哈希桶。然后，数据库将哈希桶数量减半，并继续将结果减半，直到只剩下少量桶。该算法是“自适应的”，因为采样率会根据哈希表拆分的次数而变化。

要计算列的 NDV，数据库使用以下公式，其中 B 是执行所有拆分后剩余的哈希桶数量，S 是拆分次数：

```
NDV = B * 2^S
```

自适应采样可产生准确的 NDV 统计信息，但具有以下后果：

-   摘要占用大量磁盘空间，尤其是当表具有许多列和分区，并且每列中的 NDV 很高时。
    
    例如，一个 60 列的表可能有 300,000 个分区，每列的平均 NDV 为 5,000。在此示例中，每个分区有 300,000 个条目（60 x 5000）。总计而言，摘要表有 900 亿个条目（300,000 的平方），占用至少 720 GB 的存储空间。
    
-   摘要的批量处理会对性能产生负面影响。
    
    在数据库重新收集过期分区的统计信息之前，必须先删除关联的摘要。批量删除可能会很慢，因为它会产生大量的撤销（undo）和重做（redo）数据。
    

与动态采样相比，HyperLogLog 算法使用随机化技术。虽然该算法很复杂，但其基本见解是：在随机值流中，n 个不同值平均会以 1/n 的间隔分布。因此，如果您知道流中的最小值，就可以粗略估计不同值的数量。例如，如果值的范围从 0 到 1，并且观察到的最小值为 .2，那么这些数字平均会以 .2 的间隔均匀分布，因此 NDV 估计值为 5。

HyperLogLog 算法对原始估计进行了扩展和修正。数据库对每个列值应用哈希函数，从而产生一组与列具有相同基数的哈希值。对于基础估计，NDV 等于 2^n^，其中 n 是在哈希值的二进制表示中观察到的最大尾随零数。数据库通过使用部分输出来将值拆分到不同的哈希桶中，从而优化其 NDV 估计。

与自适应采样相比，HyperLogLog 算法的优势在于：

-   新算法的准确性与原始算法相似。
    
-   所需内存显著减少，这通常会大幅缩减摘要的大小。
    
    当存在许多分区，且这些分区具有许多 NDV 较高的列时，摘要可能会变得很大。使用 HyperLogLog 算法的摘要更加紧凑。创建和删除摘要会影响批处理运行时间。任何管理分区的操作过程都会缩短运行时间。
    

`DBMS_STATS` 首选项 `APPROXIMATE_NDV_ALGORITHM` 决定数据库在 NDV 计算中使用哪种算法。

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-2C00FE80-1553-404C-85B6-220895561FE8) 以了解 `APPROXIMATE_NDV_ALGORITHM` 首选项

##### 使用摘要聚合全局统计信息：示例

在此示例中，数据库收集 `sales` 表初始六个分区的统计信息，然后为每个分区创建摘要（`S1`、`S2` 等）。数据库通过聚合分区级统计信息和摘要来创建全局统计信息。
