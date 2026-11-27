# 13 收集优化器统计信息

本章介绍如何使用 `DBMS_STATS.GATHER_*_STATS` 程序单元。

> 另请参阅：
> 
> -   "[优化器统计信息概念](optimizer-statistics-concepts.zh.md)"
>     
> -   "[查询优化器概念](query-optimizer-concepts.zh.md)"
>     
> -   参见 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-CA6A56B9-0540-45E9-B1D7-D78769B7714C) 了解 `DBMS_STATS.GATHER_TABLE_STATS`

## 配置自动优化器统计信息收集

Oracle Database 可以自动收集优化器统计信息（optimizer statistics）。

### 关于自动优化器统计信息收集

自动化维护任务基础架构（称为 AutoTask）会在 Oracle Scheduler 中称为维护窗口（maintenance window）的窗口内自动调度任务的运行。

默认情况下，一周中的每一天都会调度一个窗口。自动优化器统计信息收集作为 AutoTask 的一部分运行。默认情况下，该收集会在所有预定义的维护窗口中运行。

> 注意：
> 
> 将自动优化器统计信息收集与可插拔数据库（PDB）一起使用时，数据可见性和权限要求可能会有所不同。

为收集优化器统计信息，数据库会调用一个内部过程，该过程的工作方式类似于带 `GATHER AUTO` 选项的 `GATHER_DATABASE_STATS` 过程。自动统计信息收集会遵循数据库中设置的所有首选项（preference）。

手动收集与自动收集的主要区别在于，后者会优先处理需要统计信息的数据库对象。在维护窗口关闭之前，自动收集会评估所有对象，并优先处理没有统计信息或统计信息非常陈旧的对象。

> 注意：
> 
> 手动收集统计信息时，您可以使用 `DBMS_AUTO_TASK_IMMEDIATE` 包重现自动收集的对象优先级排序。该包会运行与自动夜间统计信息收集作业期间执行的相同的统计信息收集作业。

> 另请参阅：
> 
> 参见 [Oracle Database 管理员指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN13885)，其中有一个表格总结了可管理性功能在容器数据库（CDB）中的工作方式

### 使用 Cloud Control 配置自动优化器统计信息收集

您可以使用 Cloud Control 启用和禁用所有自动维护任务，包括自动优化器统计信息收集。

默认的窗口时间对于大多数情况都很合适。但是，您可能会有在窗口期间发生的操作，例如批量加载（bulk load）。在这种情况下，为避免与自动统计信息收集同时发生的操作所导致的潜在冲突，Oracle 建议您相应地更改窗口。

前提条件

按照"[在 Cloud Control 中访问数据库主页](options-for-optimizer-statistics-gathering.zh.md)"中的说明访问数据库主页。

要使用 Cloud Control 控制自动优化器统计信息收集：

1.  从管理（Administration）菜单中，选择 Oracle Scheduler，然后选择自动化维护任务（Automated Maintenance Tasks）。
    
    将显示自动化维护任务页面。
    
    此页面显示预定义的任务。要检索有关每个任务的信息，请单击该任务对应的链接。
    
2.  单击配置（Configure）。
    
    将显示自动化维护任务配置页面。
    
    默认情况下，自动优化器统计信息收集会在 `MAINTENANCE_WINDOW_GROUP` 中的所有预定义维护窗口中执行。
    
3.  执行以下步骤：
    
    1.  在优化器统计信息收集（Optimizer Statistics Gathering）的任务设置（Task Settings）部分，选择启用（Enabled）或禁用（Disabled）以启用或禁用自动化任务。
        
        > 注意：
        > 
        > Oracle 强烈建议您不要禁用自动统计信息收集，因为这对于优化器针对数据字典对象和用户对象生成最优计划至关重要。如果禁用自动收集，请确保您有良好的针对数据字典和用户模式（schema）的手动统计信息收集策略。
        
    2.  要禁用一周中特定日期的统计信息收集，请选中窗口名称旁边相应的复选框。
        
    3.  要更改窗口组的特性，请单击编辑窗口组（Edit Window Group）。
        
    4.  要更改窗口的时间，请单击窗口的名称（例如 MONDAY\_WINDOW），然后在计划（Schedule）部分中单击编辑（Edit）。
        
        将显示编辑窗口（Edit Window）页面。
        
        ![alt=以下是 edit_window.jpg 的说明](../.img/tgsql_edit_window.jpg)  
        [插图 edit\_window.jpg 的说明](img_text/edit_window.zh.md)
        
        在此页面中，您可以更改窗口执行的持续时间、开始时间等参数。
        
    5.  单击应用（Apply）。
        

> 另请参阅：
> 
> Oracle Enterprise Manager Cloud Control 联机帮助

### 从命令行配置自动优化器统计信息收集

如果您不使用 Cloud Control 配置自动优化器统计信息收集，则必须使用命令行。

您有以下选项：

-   运行 `DBMS_AUTO_TASK_ADMIN` PL/SQL 包中的 `ENABLE` 或 `DISABLE` 过程。
    
    该包是推荐的命令行技术。对于 `ENABLE` 和 `DISABLE` 过程，您都可以使用 `window_name` 参数指定特定的维护窗口。
    
-   将 `STATISTICS_LEVEL` 初始化参数级别设置为 `BASIC`，以禁用所有顾问（advisory）和统计信息的收集，包括自动 SQL 调优顾问（Automatic SQL Tuning Advisor）。
    
    > 注意：
    > 
    > 由于监控和许多自动功能都会被禁用，Oracle 强烈建议您不要将 `STATISTICS_LEVEL` 设置为 `BASIC`。
    

要使用 DBMS\_AUTO\_TASK\_ADMIN 控制自动统计信息收集：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有管理权限的用户身份登录数据库。
    
2.  执行以下操作之一：
    
    -   要启用自动化任务，请执行以下 PL/SQL 块：
        
        ```
        BEGIN
          DBMS_AUTO_TASK_ADMIN.ENABLE (  
            client_name  => 'auto optimizer stats collection'
        ,   operation    => NULL
        ,   window_name  => NULL 
        );
        END;
        /
        ```
        
    -   要禁用自动化任务，请执行以下 PL/SQL 块：
        
        ```
        BEGIN
          DBMS_AUTO_TASK_ADMIN.DISABLE (  
            client_name  => 'auto optimizer stats collection'
        ,   operation    => NULL
        ,   window_name  => NULL 
        );
        END;
        /
        ```
        
3.  查询数据字典以确认更改。
    
    例如，按如下方式查询 `DBA_AUTOTASK_CLIENT`：
    
    ```
    COL CLIENT_NAME FORMAT a31
    
    SELECT CLIENT_NAME, STATUS
    FROM   DBA_AUTOTASK_CLIENT
    WHERE  CLIENT_NAME = 'auto optimizer stats collection';
    ```
    
    示例输出如下所示：
    
    ```
    CLIENT_NAME                     STATUS
    ------------------------------- --------
    auto optimizer stats collection ENABLED
    ```
    

要更改自动统计信息收集的窗口属性：

1.  使用管理员权限将 SQL\*Plus 连接到数据库。
    
2.  根据需要更改维护窗口的属性。
    
    例如，要将星期一维护窗口的起始时间改为凌晨 5 点，请执行以下 PL/SQL 程序：
    
    ```
    BEGIN 
      DBMS_SCHEDULER.SET_ATTRIBUTE (
        'MONDAY_WINDOW'
    ,   'repeat_interval'
    ,   'freq=daily;byday=MON;byhour=05;byminute=0;bysecond=0'
    );
    END;
    /
    ```
    

> 另请参阅：
> 
> -   参见 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-8CD58D39-436B-4642-BAEB-00C651DE8A8F) 了解 `DBMS_AUTO_TASK_ADMIN` 包
>     
> -   参见 [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-16B23F95-8644-407A-A6C8-E85CADFA61FF) 了解 `STATISTICS_LEVEL` 初始化参数

## 配置高频自动优化器统计信息收集

此轻量级任务补充了标准自动统计信息收集。

### 关于高频自动优化器统计信息收集

您可以配置自动统计信息收集以更频繁地执行。

高频自动优化器统计信息收集的用途

AutoTask 会在维护窗口中自动调度任务运行。默认情况下，一周中的每一天都会调度一个窗口。自动优化器统计信息收集（`DBMS_STATS`）会在所有预定义的维护窗口中运行。

在两次连续的统计信息收集任务之间，统计信息可能会过时（stale）。如果数据频繁变化，过时的统计信息可能会导致性能问题。例如，证券公司可能会在交易时间内收到大量数据，导致优化器在此时段执行的查询中使用过时的统计信息。

高频自动优化器统计信息收集是对标准统计信息收集作业的补充。默认情况下，该收集每 15 分钟执行一次，这意味着统计信息过时的时间更短。

高频自动优化器统计信息收集的工作原理

要启用和禁用高频任务、设置执行间隔以及设置最大运行时间，请使用 `DBMS_STATS.SET_GLOBAL_PREFS` 过程。高频任务是"轻量级"的，只收集过时的统计信息。它不执行诸如清除不存在对象的统计信息或调用优化器统计信息顾问（Optimizer Statistics Advisor）之类的操作。标准的自动化作业会执行这些附加任务。

在维护窗口中运行的自动统计信息收集作业不受高频作业的影响。高频任务可以在维护窗口中执行，但在维护窗口自动统计信息收集作业执行期间不会执行。您可以通过查询 `DBA_AUTO_STAT_EXECUTIONS` 来监视这些任务。

### 为高频自动优化器统计信息收集设置首选项

要启用和禁用该任务，请使用 `DBMS_STATS.SET_GLOBAL_PREFS`。

您可以使用 `DBMS_STATS.SET_GLOBAL_PREFS` 将首选项设置为以下任意值：

-   `AUTO_TASK_STATUS`
    
    启用或禁用高频自动优化器统计信息收集。取值有：
    
    -   `ON` — 启用高频自动优化器统计信息收集。
        
    -   `OFF` — 禁用高频自动优化器统计信息收集。这是默认值。
        
-   `AUTO_TASK_MAX_RUN_TIME`
    
    配置高频自动优化器统计信息收集单次执行的最大运行时间（秒）。最大值为 `3600`（等于 1 小时），这也是默认值。
    
-   `AUTO_TASK_INTERVAL`
    
    指定高频自动优化器统计信息收集两次执行之间的时间间隔（秒）。最小值为 `60`。默认值为 `900`（等于 15 分钟）。
    

要配置高频任务，您必须具有管理员权限。

要配置高频任务：

1.  以具有管理员权限的用户身份登录数据库。
    
2.  要启用高频任务，请将 `AUTO_TASK_STATUS` 首选项设置为 `ON`。
    
    以下示例启用自动化任务：
    
    ```
    EXEC DBMS_STATS.SET_GLOBAL_PREFS('AUTO_TASK_STATUS','ON');
    ```
    
3.  要设置最大运行时间，请将 `AUTO_TASK_MAX_RUN_TIME` 首选项设置为所需的秒数。
    
    以下示例将最大运行时间设置为 10 分钟：
    
    ```
    EXEC DBMS_STATS.SET_GLOBAL_PREFS('AUTO_TASK_MAX_RUN_TIME','600');
    ```
    
4.  要设置频率，请将 `AUTO_TASK_INTERVAL` 首选项设置为所需的秒数。
    
    以下示例将频率设置为 8 分钟：
    
    ```
    EXEC DBMS_STATS.SET_GLOBAL_PREFS('AUTO_TASK_INTERVAL','240');
    ```
    

### 高频自动优化器统计信息收集：示例

在此示例中，您执行 DML 语句，然后启用高频统计信息收集作业。

此示例假定以下情况：

-   您以管理员身份登录数据库。
    
-   `sh` 模式的统计信息是新的。
    
-   高频自动优化器统计信息收集
    
    未启用。

1.  查询数据字典中 `sales` 和 `customers` 表的统计信息（包含示例输出）：
    
    ```
    SET LINESIZE 170
    SET PAGESIZE 5000
    COL TABLE_NAME FORMAT a20
    COL PARTITION_NAME FORMAT a20
    COL NUM_ROWS FORMAT 9999999
    COL STALE_STATS FORMAT a3
    
    SELECT TABLE_NAME, PARTITION_NAME, NUM_ROWS, STALE_STATS
    FROM   DBA_TAB_STATISTICS
    WHERE  OWNER = 'SH'
    AND    TABLE_NAME IN ('CUSTOMERS','SALES')
    ORDER BY TABLE_NAME, PARTITION_NAME;
    
    TABLE_NAME           PARTITION_NAME       NUM_ROWS STA
    -------------------- -------------------- -------- ---
    CUSTOMERS                                    55500 NO
    SALES                SALES_1995                  0 NO
    SALES                SALES_1996                  0 NO
    SALES                SALES_H1_1997               0 NO
    SALES                SALES_H2_1997               0 NO
    SALES                SALES_Q1_1998           43687 NO
    SALES                SALES_Q1_1999           64186 NO
    SALES                SALES_Q1_2000           62197 NO
    SALES                SALES_Q1_2001           60608 NO
    SALES                SALES_Q1_2002               0 NO
    SALES                SALES_Q1_2003               0 NO
    SALES                SALES_Q2_1998           35758 NO
    SALES                SALES_Q2_1999           54233 NO
    SALES                SALES_Q2_2000           55515 NO
    SALES                SALES_Q2_2001           63292 NO
    SALES                SALES_Q2_2002               0 NO
    SALES                SALES_Q2_2003               0 NO
    SALES                SALES_Q3_1998           50515 NO
    SALES                SALES_Q3_1999           67138 NO
    SALES                SALES_Q3_2000           58950 NO
    SALES                SALES_Q3_2001           65769 NO
    SALES                SALES_Q3_2002               0 NO
    SALES                SALES_Q3_2003               0 NO
    SALES                SALES_Q4_1998           48874 NO
    SALES                SALES_Q4_1999           62388 NO
    SALES                SALES_Q4_2000           55984 NO
    SALES                SALES_Q4_2001           69749 NO
    SALES                SALES_Q4_2002               0 NO
    SALES                SALES_Q4_2003               0 NO
    SALES                                       918843 NO
    ```
    
    上述输出显示所有统计信息均未过时。
    
2.  对 `sales` 和 `customers` 执行 DML：
    
    ```
    -- insert 918K rows in sales
    INSERT INTO sh.sales SELECT * FROM sh.sales;
    -- update around 15% of sales rows 
    UPDATE sh.sales SET amount_sold = amount_sold + 1 WHERE amount_sold > 100;
    -- insert 1 row into customers
    INSERT INTO sh.customers(cust_id, cust_first_name, cust_last_name, 
        cust_gender, cust_year_of_birth, cust_main_phone_number,  
        cust_street_address, cust_postal_code, cust_city_id, 
        cust_city, cust_state_province_id, cust_state_province, 
        country_id, cust_total, cust_total_id) 
      VALUES(188710, 'Jenny', 'Smith', 'F', '1966', '555-111-2222', 
        '400 oracle parkway','94065',51402, 'Redwood Shores', 
        52564, 'CA', 52790, 'Customer total', '52772');
    COMMIT;
    ```
    
    `sales` 的总行数增加了 100%，但 `customers` 只添加了 1 行。
    
3.  将优化器统计信息保存到磁盘：
    
    ```
    EXEC DBMS_STATS.FLUSH_DATABASE_MONITORING_INFO;
    ```
    
4.  再次查询表统计信息（包含示例输出）：
    
    ```
    SELECT TABLE_NAME, PARTITION_NAME, NUM_ROWS, STALE_STATS 
    FROM   DBA_TAB_STATISTICS
    WHERE  OWNER = 'SH'
    AND    TABLE_NAME IN ('CUSTOMERS','SALES')
    ORDER BY TABLE_NAME, PARTITION_NAME;
    
    TABLE_NAME           PARTITION_NAME       NUM_ROWS STA
    -------------------- -------------------- -------- ---
    CUSTOMERS                                    55500 NO
    SALES                SALES_1995                  0 NO
    SALES                SALES_1996                  0 NO
    SALES                SALES_H1_1997               0 NO
    SALES                SALES_H2_1997               0 NO
    SALES                SALES_Q1_1998           43687 YES
    SALES                SALES_Q1_1999           64186 YES
    SALES                SALES_Q1_2000           62197 YES
    SALES                SALES_Q1_2001           60608 YES
    SALES                SALES_Q1_2002               0 NO
    SALES                SALES_Q1_2003               0 NO
    SALES                SALES_Q2_1998           35758 YES
    SALES                SALES_Q2_1999           54233 YES
    SALES                SALES_Q2_2000           55515 YES
    SALES                SALES_Q2_2001           63292 YES
    SALES                SALES_Q2_2002               0 NO
    SALES                SALES_Q2_2003               0 NO
    SALES                SALES_Q3_1998           50515 YES
    SALES                SALES_Q3_1999           67138 YES
    SALES                SALES_Q3_2000           58950 YES
    SALES                SALES_Q3_2001           65769 YES
    SALES                SALES_Q3_2002               0 NO
    SALES                SALES_Q3_2003               0 NO
    SALES                SALES_Q4_1998           48874 YES
    SALES                SALES_Q4_1999           62388 YES
    SALES                SALES_Q4_2000           55984 YES
    SALES                SALES_Q4_2001           69749 YES
    SALES                SALES_Q4_2002               0 NO
    SALES                SALES_Q4_2003               0 NO
    SALES                                      1837686
    SALES                                       918843 YES
    
    31 rows selected.
    ```
    
    上述输出显示 `customers` 的统计信息未过时，但 `sales` 的统计信息已过时。
    
5.  配置高频自动优化器统计信息收集：
    
    ```
    EXEC DBMS_STATS.SET_GLOBAL_PREFS('AUTO_TASK_STATUS','ON');
    EXEC DBMS_STATS.SET_GLOBAL_PREFS('AUTO_TASK_MAX_RUN_TIME','180');
    EXEC DBMS_STATS.SET_GLOBAL_PREFS('AUTO_TASK_INTERVAL','240');
    ```
    
    上述 PL/SQL 程序启用了高频收集，将最大运行时间设置为 3 分钟，并将任务执行间隔设置为 4 分钟。
    
6.  等待几分钟，然后查询数据字典：
    
    ```
    COL OPID FORMAT 9999
    COL STATUS FORMAT a11
    COL ORIGIN FORMAT a20
    COL COMPLETED FORMAT 99999
    COL FAILED FORMAT 99999
    COL TIMEOUT FORMAT 99999
    COL INPROG FORMAT 99999
    
    SELECT OPID, ORIGIN, STATUS, TO_CHAR(START_TIME, 'DD/MM HH24:MI:SS' ) AS BEGIN_TIME,
           TO_CHAR(END_TIME, 'DD/MM HH24:MI:SS') AS END_TIME, COMPLETED, FAILED,
           TIMED_OUT AS TIMEOUT, IN_PROGRESS AS INPROG
    FROM  DBA_AUTO_STAT_EXECUTIONS
    ORDER BY OPID;
    ```
    
    输出显示高频作业执行了两次，标准自动统计信息收集作业执行了一次：
    
    ```
    ID  ORIGIN               STATUS   BEGIN_TIME     END_TIME       COMP FAIL TIMEO INPRO
    --- -------------------- -------- -------------- -------------- ---- ---- ----- -----
    790 HIGH_FREQ_AUTO_TASK  COMPLETE 03/10 14:54:02 03/10 14:54:35  338    3     0     0
    793 HIGH_FREQ_AUTO_TASK  COMPLETE 03/10 14:58:11 03/10 14:58:45  193    3     0     0
    794 AUTO_TASK            COMPLETE 03/10 15:00:02 03/10 15:00:20   52    3     0     0
    ```
    

## 手动收集优化器统计信息

作为自动统计信息收集的替代或补充，您可以使用 `DBMS_STATS` 包手动收集优化器统计信息。

> 另请参阅：
> 
> -   "[配置自动优化器统计信息收集](gathering-optimizer-statistics.zh.md)"
>     
> -   参见 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS059) 了解 `DBMS_STATS` 包

### 关于使用 DBMS\_STATS 进行手动统计信息收集

使用 `DBMS_STATS` 包处理优化器统计信息。您可以按不同的粒度级别（granularity）收集对象和列的统计信息：对象、模式和数据库。您还可以为物理系统收集统计信息。

下表总结了用于收集优化器统计信息的 `DBMS_STATS` 过程。该包不收集表簇（table cluster）的统计信息。但是，您可以收集[表簇](glossary.zh.md)中各个表的统计信息。

表 13-1 用于收集优化器统计信息的 DBMS\_STATS 过程

| 过程                      | 用途                                                                                                                                |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `GATHER_INDEX_STATS`      | 收集索引统计信息                                                                                                          |
| `GATHER_TABLE_STATS`      | 收集表、列和索引统计信息                                                                                       |
| `GATHER_SCHEMA_STATS`     | 收集模式中所有对象的统计信息                                                                                    |
| `GATHER_DICTIONARY_STATS` | 收集所有系统模式（包括 `SYS` 和 `SYSTEM`）以及其他可选模式（如 `CTXSYS` 和 `DRSYS`）的统计信息 |
| `GATHER_DATABASE_STATS`   | 收集数据库中所有对象的统计信息                                                                                  |

当 `OPTIONS` 参数设置为 `GATHER STALE` 或 `GATHER AUTO` 时，`GATHER_SCHEMA_STATS` 和 `GATHER_DATABASE_STATS` 过程会为任何具有过时统计信息的表和任何缺少统计信息的表收集统计信息。如果受监控的表被修改超过 10%，则数据库会认为这些统计信息已过时并重新收集。

> 注意：
> 
> 如"[配置自动优化器统计信息收集](gathering-optimizer-statistics.zh.md)"中所述，您可以配置一个夜间作业来自动收集统计信息。

> 另请参阅：
> 
> -   "[手动收集系统统计信息](gathering-optimizer-statistics.zh.md)"
>     
> -   参见 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS059) 了解有关 `DBMS_STATS` 包的更多信息

### 手动收集优化器统计信息的指导原则

在大多数情况下，对于以中等速度修改的数据库对象，自动统计信息收集就足够了。

如下表所示，自动收集有时可能不够充分或不可用。

表 13-2 手动收集统计信息的原因

| 问题                                                                                                                                                                | 了解更多                                                                                            |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| 您执行某些类型的[批量加载](glossary.zh.md)，并且由于必须立即执行查询，无法等待维护窗口收集统计信息。 | "[针对批量加载的联机统计信息收集](optimizer-statistics-concepts.zh.md)"                         |
| 在非代表性工作负载期间，自动统计信息收集会为固定表收集统计信息。                                                            | "[收集固定对象的统计信息](gathering-optimizer-statistics.zh.md)"                            |
| 自动统计信息收集不收集系统统计信息。                                                                                                   | "[手动收集系统统计信息](gathering-optimizer-statistics.zh.md)"                              |
| 易变表（volatile table）在白天被删除或截断，然后重建。                                                                                     | "[使用动态统计信息为易变表收集统计信息](gathering-optimizer-statistics.zh.md)" |

#### 设置采样大小的指导原则

在优化器统计信息的上下文中，采样（sampling）是从表行的随机子集中收集统计信息。通过使数据库避免全表扫描和对整个表进行排序，采样可最大限度地减少收集统计信息所需的资源。

当数据库处理表中的所有行（即 100% 采样）时，收集到的统计信息最准确。但是，较大的采样大小会增加统计信息收集操作的耗时。难点在于确定一个能在合理时间内提供准确统计信息的采样大小。

当用户指定参数 `ESTIMATE_PERCENT`（该参数控制表中要采样的行数百分比）时，`DBMS_STATS` 会使用采样。为了在实现必要的统计准确性的同时最大限度地提高性能收益，Oracle 建议 `ESTIMATE_PERCENT` 参数使用 `DBMS_STATS.AUTO_SAMPLE_SIZE` 的默认设置。在这种情况下，Oracle Database 会自动选择采样大小。此设置支持使用以下功能：

-   一种比采样快得多的基于哈希（hash）的算法
    
    该算法读取所有行，并生成与 100% 采样统计信息几乎同样准确的统计信息。使用此技术计算的统计信息是确定性的。
    
-   增量统计信息（incremental statistics）
    
-   并发统计信息（concurrent statistics）
    
-   新的直方图（histogram）类型
    

`DBA_TABLES.SAMPLE_SIZE` 列指示用于收集统计信息的实际采样大小。

> 另请参阅：
> 
> -   "[混合直方图（Hybrid Histogram）](histograms.zh.md)"
>     
> -   参见 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-7BA4CA2E-013E-403B-9AB7-7AB62FE61FEE) 了解有关 `DBMS_STATS.AUTO_SAMPLE_SIZE` 的更多信息

#### 并行收集统计信息的指导原则

默认情况下，数据库使用在表或索引级别指定的并行度（degree of parallelism）收集统计信息。

您可以使用 `DBMS_STATS` 收集过程的 `degree` 参数覆盖此设置。Oracle 建议将 `degree` 设置为 `DBMS_STATS.AUTO_DEGREE`。此设置使数据库能够根据对象大小以及与并行相关的初始化参数的设置选择合适的并行度。

数据库可以串行或并行地收集大多数统计信息。但是，数据库不会并行收集某些索引统计信息，包括簇索引（cluster index）、域索引（domain index）和位图连接索引（bitmap join index）。数据库在并行收集统计信息时可以使用采样。

> 注意：
> 
> 不要将并行收集统计信息与并发收集统计信息混淆。

> 另请参阅：
> 
> -   "[关于并发统计信息收集](gathering-optimizer-statistics.zh.md)"
>     
> -   参见 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-7BA4CA2E-013E-403B-9AB7-7AB62FE61FEE) 了解有关 `DBMS_STATS.AUTO_DEGREE` 的更多信息

#### 分区对象的指导原则

对于分区表和分区索引，`DBMS_STATS` 可以为每个分区收集单独的统计信息，并为整个表或索引收集全局统计信息。

类似地，对于复合分区（composite partitioning），`DBMS_STATS` 可以为子分区、分区以及整个表或索引收集单独的统计信息。

要确定要收集的分区统计信息类型，请为 `DBMS_STATS` 过程指定 `granularity` 参数。Oracle 建议将 `granularity` 设置为默认值 `AUTO`，以便根据分区类型收集子分区、分区或全局统计信息。`ALL` 设置会收集所有类型的统计信息。

> 另请参阅：
> 
> "[在分区对象上收集增量统计信息](gathering-optimizer-statistics.zh.md)"

#### 频繁变化对象的指导原则

当表被频繁修改时，收集统计信息的频率要足够高，以免统计信息过时，但又不能太高，以免收集开销降低性能。

您可能只需要每周或每月收集一次新的统计信息。最佳实践是使用脚本或作业调度程序定期运行 `DBMS_STATS.GATHER_SCHEMA_STATS` 和 `DBMS_STATS.GATHER_DATABASE_STATS` 过程。

#### 外部表的指导原则

由于数据库不允许对外部表（external table）执行数据操作，因此数据库绝不会将外部表的统计信息标记为过时。如果外部表需要新的统计信息（例如，因为底层数据文件发生了变化），请重新收集统计信息。

对于外部表，请使用与内部表相同的 `DBMS_STATS` 过程。请注意，`DBMS_STATS.SET_TABLE_STATS` 和 `DBMS_STATS.GET_TABLE_STATS` 的 `scanrate` 参数指定了 Oracle Database 扫描表中数据的速率（以 MB/s 为单位），并且仅与外部表相关。`SCAN_RATE` 列出现在 `DBA_TAB_STATISTICS` 和 `DBA_TAB_PENDING_STATS` 数据字典视图中。

> 另请参阅：
> 
> -   "[为测试创建人工优化器统计信息](controlling-the-use-of-optimizer-statistics.zh.md)"
>     
> -   参见 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-17645D4E-279E-4C6F-9FF5-6AC909EDBCD3) 了解 `SET_TABLE_STATS` 和 `GET_TABLE_STATS`
>     
> -   参见 [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-03D846F8-5906-42FE-983B-E3434F5545A7) 了解 `DBA_TAB_STATISTICS` 视图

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

![alt=图 13-1 的说明如下](../.img/tgsql_tgsql_vm_036.png)  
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

但是，数据库无法根据分区级统计信息推导所有统计信息，包括列的 [NDV](glossary.zh.md)。以下示例显示了表中两个分区的 NDV：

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

图 13-2 聚合统计信息

![alt=以下是对图 13-2 的说明](../.img/tgsql_tgsql_vm_074.png)  
[“图 13-2 聚合统计信息”的说明](img_text/tgsql_vm_074.zh.md)

下图显示向 `sales` 表添加一个新分区（包含 5 月 24 日的数据）的情形。数据库为新添加的分区收集统计信息，检索其他分区的概要（synopsis），然后聚合概要以创建全局统计信息。

图 13-3 添加分区后聚合统计信息

![alt=以下是对图 13-3 的说明](../.img/tgsql_tgsql_vm_075.png)  
[“图 13-3 添加分区后聚合统计信息”的说明](img_text/tgsql_vm_075.zh.md)

#### 为分区表收集统计信息：基本步骤

本节说明如何为分区表收集优化器统计信息（optimizer statistics）。

##### 增量统计信息维护注意事项

启用增量统计信息（incremental statistics）维护会产生若干影响。

具体来说，请注意以下几点：

-   如果表使用复合分区（composite partitioning），则数据库只收集已修改子分区的统计信息。数据库不会为未修改的子分区在子分区级别收集统计信息。通过这种方式，数据库跳过未修改的分区，从而减少工作量。
    
-   如果表使用增量统计信息，并且该表具有本地分区索引（locally partitioned index），则数据库会在全局级别以及为已修改（而非未修改）的索引分区收集索引统计信息。数据库不会根据分区级别的索引统计信息生成全局索引统计信息。相反，数据库通过执行全索引扫描来收集全局索引统计信息。
    
-   [混合分区表（hybrid partitioned table）](glossary.zh.md)同时包含内部分区和外部分区。仅对于内部分区，DDL 更改才会在单个分区以及表本身上调用增量统计信息维护。例如，如果 `june18` 是内部分区，则 `ALTER TABLE ... MODIFY PARTITION jun18 ...` 会在统计信息收集期间触发增量统计信息维护；但是，如果 `june18` 是外部分区，则不会发生增量维护。
    
-   `SYSAUX` 表空间会消耗额外空间来为分区表维护全局统计信息。
    

> 另请参阅：
> 
> -   [Oracle Database VLDB 和分区指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-09CFA3CD-66B7-4CDF-A086-6958D113BDD1)，了解如何创建混合分区表
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-01FAB8ED-E4A3-4C3E-8FE2-88717DCDDA06)，了解有关 `DBMS_STATS` 的详细信息

##### 使用 SET_TABLE_PREFS 启用增量统计信息

要为分区表启用增量统计信息维护，请使用 `DBMS_STATS.SET_TABLE_PREFS` 将 `INCREMENTAL` 值设置为 `true`。当 `INCREMENTAL` 设置为 `false`（默认值）时，数据库使用全表扫描来维护全局统计信息。

要让数据库仅通过扫描已更改的分区来增量更新全局统计信息，必须满足以下条件：

-   分区表的 `PUBLISH` 值为 `true`。
    
-   分区表的 `INCREMENTAL` 值为 `true`。
    
-   统计信息收集过程必须为 `ESTIMATE_PERCENT` 指定 `AUTO_SAMPLE_SIZE`，并为 `GRANULARITY` 指定 `AUTO`。
    

示例 13-3 启用增量统计信息

假定分区表 `sh.sales` 的 `PUBLISH` 值为 `true`。以下程序为该表启用增量统计信息：

```
EXEC DBMS_STATS.SET_TABLE_PREFS('sh', 'sales', 'INCREMENTAL', 'TRUE');
```

##### 关于 APPROXIMATE_NDV_ALGORITHM 设置

`DBMS_STATS.APPROXIMATE_NDV_ALGORITHM` 首选项指定概要生成算法，可以是 HyperLogLog 或自适应采样（adaptive sampling）。`INCREMENTAL_STALENESS` 首选项控制数据库在何时重新格式化使用自适应采样格式的概要。

`APPROXIMATE_NDV_ALGORITHM` 首选项具有以下可能的值：

-   `REPEAT OR HYPERLOGLOG`
    
    这是默认值。如果表上启用了 `INCREMENTAL`，则数据库会保留任何使用自适应采样算法的现有概要的格式。但是，数据库会以 HyperLogLog 格式创建任何新的概要。当现有性能可以接受，并且您不想承担重新格式化旧内容所带来的性能开销时，这种方法很有吸引力。
    
-   `ADAPTIVE SAMPLING`
    
    数据库对所有概要使用自适应采样算法。这是最保守的选项。
    
-   `HYPERLOGLOG`
    
    数据库对所有新的和陈旧的概要使用 HyperLogLog 算法。
    

`INCREMENTAL_STALENESS` 首选项控制概要何时被视为陈旧。当 `APPROXIMATE_NDV_ALGORITHM` 首选项设置为 `HYPERLOGLOG` 时，以下 `INCREMENTAL_STALENESS` 设置适用：

-   `ALLOW_MIXED_FORMAT`
    
    这是默认值。如果指定此值，并且满足以下条件，则数据库不会将现有的自适应采样概要视为陈旧：
    
    -   概要是最新的。
        
    -   您手动收集统计信息。
        
    
    因此，旧格式和 HyperLogLog 格式的概要可以共存。但是，随着时间推移，自动统计信息收集作业会重新收集使用旧格式的概要的统计信息，并将其替换为 HyperLogLog 格式的概要。通过这种方式，自动统计信息收集作业会逐步淘汰旧格式。手动统计信息收集作业不会重新格式化使用自适应采样格式的概要。
    
-   Null
    
    任何具有旧格式概要的分区都被视为陈旧，这会立即触发数据库重新收集陈旧概要的统计信息。优点是性能开销只发生一次。缺点是在大型表上重新收集所有统计信息可能会占用大量资源。
    

##### 配置概要生成：示例

这些示例展示了将概要切换到新的 HyperLogLog 格式的不同方法，既有保守的，也有激进的。

示例 13-4 采用保守方法重新格式化概要

在此示例中，您允许 `sh.sales` 表以混合格式共存概要。混合格式产生的统计信息准确性较低。但是，您不需要重新收集该表所有分区的统计信息。

要确保所有新的和陈旧的概要都使用 HyperLogLog 算法，请将 `APPROXIMATE_NDV_ALGORITHM` 首选项设置为 `HYPERLOGLOG`。要确保自动统计信息收集作业随时间逐步重新格式化陈旧的概要，请将 `INCREMENTAL_STALENESS` 首选项设置为 `ALLOW_MIXED_FORMAT`。

```
BEGIN
  DBMS_STATS.SET_TABLE_PREFS
    (   ownname => 'sh'
    ,   tabname => 'sales'
    ,   pname   => 'approximate_ndv_algorithm'
    ,   pvalue  => 'hyperloglog' );

  DBMS_STATS.SET_TABLE_PREFS
    (  ownname  => 'sh'
    ,  tabname  => 'sales'
    ,  pname    => 'incremental_staleness'
    ,  pvalue   => 'allow_mixed_format' );
END;
```

示例 13-5 采用激进方法重新格式化概要

在此示例中，您强制 `sh.sales` 表的所有概要使用 HyperLogLog 算法。在这种情况下，数据库必须重新收集该表所有分区的统计信息。

要确保所有新的和陈旧的概要都使用 HyperLogLog 算法，请将 `APPROXIMATE_NDV_ALGORITHM` 首选项设置为 `HYPERLOGLOG`。要强制数据库立即重新收集表中所有分区的统计信息并以新格式存储，请将 `INCREMENTAL_STALENESS` 首选项设置为 null。

```
BEGIN
  DBMS_STATS.SET_TABLE_PREFS
    (   ownname => 'sh'
    ,   tabname => 'sales'
    ,   pname   => 'approximate_ndv_algorithm'
    ,   pvalue  => 'hyperloglog' );

  DBMS_STATS.SET_TABLE_PREFS
    (  ownname  => 'sh'
    ,  tabname  => 'sales'
    ,  pname    => 'incremental_staleness'
    ,  pvalue   => 'null' );
END;
```

#### 针对分区维护操作维护增量统计信息

**分区维护操作（partition maintenance operation）** 是与分区相关的操作，例如添加、交换、合并或拆分表分区。

Oracle Database 为增量统计信息维护提供以下支持：

-   如果分区维护操作触发统计信息收集，则数据库可以重用以前会随旧段一起丢弃的概要。
    
-   `DBMS_STATS` 可以在非分区表上创建概要。该概要使数据库能够在分区交换（partition exchange）操作期间维护增量统计信息，而无需在交换后显式收集该分区的统计信息。
    

当表上的 `DBMS_STATS` 首选项 `INCREMENTAL` 设置为 `true` 时，`INCREMENTAL_LEVEL` 首选项控制收集哪些概要以及何时收集。此首选项采用以下值：

-   `TABLE`
    
    `DBMS_STATS` 在此表上收集表级概要。您只能在表级别将 `INCREMENTAL_LEVEL` 设置为 `TABLE`，而不能在模式（schema）、数据库或全局级别设置。
    
-   `PARTITION`（默认值）
    
    `DBMS_STATS` 仅在分区表的分区级别收集概要。
    

执行分区交换时，要使交换后为正在交换的分区保留概要，请在要与该分区交换的表上将 `INCREMENTAL` 设置为 `true`，并将 `INCREMENTAL_LEVEL` 设置为 `TABLE`。

假设

本教程假设以下条件：

-   您要在 `sales` 表中加载空分区 `p_sales_01_2010`。
    
-   您创建中转表（staging table）`t_sales_01_2010`，然后填充该表。
    
-   您希望数据库在分区交换操作期间维护增量统计信息，而无需在交换后显式收集该分区的统计信息。
    

要在分区交换操作期间维护增量统计信息：

1.  为中转表 `t_sales_01_2010` 设置增量统计信息首选项。
    
    例如，运行以下语句：
    
    ```
    BEGIN
      DBMS_STATS.SET_TABLE_PREFS (   
          ownname  =>  'sh'
    ,     tabname  =>  't_sales_01_2010'
    ,     pname    =>  'INCREMENTAL'
    ,     pvalue   =>  'true'
    ); 
      DBMS_STATS.SET_TABLE_PREFS (  
          ownname  =>  'sh'
    ,     tabname  =>  't_sales_01_2010'
    ,     pname    =>  'INCREMENTAL_LEVEL'
    ,     pvalue   =>  'table'
    );
    END;
    ```
    
2.  收集中转表 `t_sales_01_2010` 的统计信息。
    
    例如，运行以下 PL/SQL 代码：
    
    ```
    BEGIN
      DBMS_STATS.GATHER_TABLE_STATS ( 
          ownname  => 'SH'
    ,     tabname  => 'T_SALES_01_2010'
    );
    END;
    /
    ```
    
    `DBMS_STATS` 在 `t_sales_01_2010` 上收集表级概要。
    
3.  确保 `sh.sales` 表上的 `INCREMENTAL` 首选项为 `true`。
    
    例如，运行以下 PL/SQL 代码：
    
    ```
    BEGIN
      DBMS_STATS.SET_TABLE_PREFS (
          ownname  =>  'sh'
    ,     tabname  =>  'sales'
    ,     pname    =>  'INCREMENTAL'
    ,     pvalue   =>  'true'
    );
    END;
    /
    ```
    
4.  如果您以前从未在将 `INCREMENTAL` 设置为 `true` 的情况下收集过 `sh.sales` 的统计信息，则收集要交换的分区的统计信息。
    
    例如，运行以下 PL/SQL 代码：
    
    ```
    BEGIN
      DBMS_STATS.GATHER_TABLE_STATS (
          ownname  =>  'sh'
    ,     tabname  =>  'sales'
    ,     pname    =>  'p_sales_01_2010'
    ,     pvalue   =>  granularity=>'partition'
    );
    END;
    /
    ```
    
5.  执行分区交换。
    
    例如，使用以下 SQL 语句：
    
    ```
    ALTER TABLE sales EXCHANGE PARTITION p_sales_01_2010 WITH TABLE t_sales_01_2010;
    ```
    
    交换后，分区表同时具有分区 `p_sales_01_2010` 的统计信息和概要。
    
    在 Oracle Database 12c 之前的版本中，上述语句将 `p_sales_01_2010` 的段数据和统计信息与 `t_sales_01_2010` 交换。数据库不维护 `t_sales_01_2010` 等非分区表的概要。要在分区表上收集全局统计信息，您需要重新扫描 `p_sales_01_2010` 分区以获取其概要。
    

> 另请参阅：
> 
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-CDAA4742-5398-4A64-B871-E39F38D0021F)，了解有关 `DBMS_STATS.SET_TABLE_PREFS` 的详细信息

#### 为具有陈旧或锁定分区统计信息的表维护增量统计信息

从 Oracle Database 12c 开始，即使分区或子分区统计信息已陈旧并被锁定，增量统计信息也可以自动计算分区表的全局统计信息。

在 Oracle Database 12c 之前的版本中启用增量统计信息时，如果分区上发生任何 DML，优化器就会认为该分区上的统计信息已陈旧。因此，`DBMS_STATS` 必须重新收集统计信息，以便准确聚合全局统计信息。此外，如果在统计信息被锁定的分区上发生 DML，则 `DBMS_STATS` 无法重新收集该分区的统计信息，因此全表扫描是收集全局统计信息的唯一方法。重新收集统计信息会产生性能开销。

在 Oracle Database 12c 中，统计信息首选项 `INCREMENTAL_STALENESS` 控制数据库如何确定分区或子分区上的统计信息是否陈旧。此首选项采用以下值：

-   `USE_STALE_PERCENT`
    
    如果 DML 更改量小于为表指定的 `STALE_PERCENT` 首选项，则不认为分区或子分区陈旧。`STALE_PERCENT` 的默认值为 `10`，这意味着如果 DML 导致超过 10% 的行发生变化，则认为该表陈旧。
    
-   `USE_LOCKED_STATS`
    
    无论 DML 更改如何，被锁定的分区或子分区统计信息都不被视为陈旧。
    
-   `NULL`（默认值）
    
    如果分区或子分区有任何 DML 更改，则认为其陈旧。此行为与 Oracle Database 11g 的行为相同。使用默认值时，保证以增量模式收集的统计信息与以非增量模式收集的统计信息相同。使用非默认值时，以增量模式收集的统计信息可能不如以非增量模式收集的统计信息准确。
    

您可以同时指定 `USE_STALE_PERCENT` 和 `USE_LOCKED_STATS`。例如，可以编写以下匿名块：

```
BEGIN
  DBMS_STATS.SET_TABLE_PREFS (
    ownname     => null
,   table_name  => 't'
,   pname       => 'incremental_staleness'
,   pvalue      => 'use_stale_percent,use_locked_stats'
);
END;
```

假设

本教程假设以下条件：

-   分区表的 `STALE_PERCENT` 设置为 `10`。
    
-   `INCREMENTAL` 值设置为 `true`。
    
-   该表以前曾在 `INCREMENTAL` 模式下收集过统计信息。
    
-   您想了解统计信息收集如何根据 `INCREMENTAL_STALENESS` 的设置、统计信息是否被锁定以及 DML 更改的百分比而变化。
    

要测试具有陈旧或锁定分区统计信息的表：

1.  将 `INCREMENTAL_STALENESS` 设置为 `NULL`。
    
    随后，由于 DML 活动，某个分区中 5% 的行发生变化。
    
2.  使用 `DBMS_STATS` 收集该表的统计信息。
    
    `DBMS_STATS` 会重新收集发生 5% DML 活动的分区的统计信息，并增量维护全局统计信息。
    
3.  将 `INCREMENTAL_STALENESS` 设置为 `USE_STALE_PERCENT`。
    
    随后，由于 DML 活动，某个分区中 5% 的行发生变化。
    
4.  使用 `DBMS_STATS` 收集该表的统计信息。
    
    `DBMS_STATS` 不会重新收集发生 DML 活动的分区的统计信息（因为更改量低于 10% 的陈旧阈值），并增量维护全局统计信息。
    
5.  锁定分区统计信息。
    
    随后，由于 DML 活动，某个分区中 20% 的行发生变化。
    
6.  使用 `DBMS_STATS` 收集该表的统计信息。
    
    由于统计信息已被锁定，`DBMS_STATS` 不会重新收集该分区的统计信息。数据库通过全表扫描收集全局统计信息。
    
    随后，由于 DML 活动，某个分区中 5% 的行发生变化。
    
7.  使用 `DBMS_STATS` 收集该表的统计信息。
    
    当您收集此表的统计信息时，`DBMS_STATS` 不会重新收集该分区的统计信息，因为这些统计信息不被视为陈旧。数据库使用该分区的现有统计信息增量维护全局统计信息。
    
8.  将 `INCREMENTAL_STALENESS` 设置为 `USE_LOCKED_STATS` 和 `USE_STALE_PERCENT`。
    
    随后，由于 DML 活动，某个分区中 20% 的行发生变化。
    
9.  使用 `DBMS_STATS` 收集该表的统计信息。
    
    由于设置了 `USE_LOCKED_STATS`，`DBMS_STATS` 会忽略统计信息已陈旧这一事实并使用已锁定的统计信息。数据库使用该分区的现有统计信息增量维护全局统计信息。
    

> 另请参阅：
> 
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-CDAA4742-5398-4A64-B871-E39F38D0021F)，了解有关 `DBMS_STATS.SET_TABLE_PREFS` 的详细信息

## 手动收集系统统计信息

系统统计信息（system statistics）向优化器描述硬件特征，例如 I/O（输入/输出）和 CPU 的性能及利用率。

### 关于系统统计信息

系统统计信息衡量 CPU 和存储的性能，以便优化器在评估计划时可以使用这些输入。

查询执行时会消耗 CPU。在许多情况下，查询还会消耗存储子系统资源。典型查询中的每个计划可能消耗不同比例的 CPU 和 I/O。优化器使用[成本（cost）](glossary.zh.md)度量标准选择它估计执行最快的计划。如果优化器知道 CPU 和存储的速度，那么它就可以对每个备选计划的成本做出更精细的判断。

下图显示了一个具有三种可能计划的查询。每个计划使用不同数量的 CPU 和 I/O。在此示例中，优化器为计划 1 分配了最低成本。

![alt=以下是对 mm-3242_tgsql_pb_001b.eps 的说明](../.img/tgsql_mm-3242_tgsql_pb_001b.png)  
[插图 mm-3242\_tgsql\_pb\_001b.eps 的说明](img_text/mm-3242_tgsql_pb_001b.zh.md)

数据库在第一次实例启动时自动收集基本的系统统计信息，称为非工作负载统计信息（noworkload statistics）。通常，只有当硬件配置的某个方面升级时，这些特征才会改变。

下图显示了添加高性能存储后的同一数据库。收集系统统计信息使优化器能够考虑存储性能。在此示例中，高性能存储显著降低了计划 2 和计划 3 的相对成本。计划 1 仅显示出微小的改进，因为它使用的 I/O 较少。现在，计划 3 已被分配最低成本。

![alt=以下是对 mm-3242_tgsql_pb_002b.eps 的说明](../.img/tgsql_mm-3242_tgsql_pb_002b.png)  
[插图 mm-3242\_tgsql\_pb\_002b.eps 的说明](img_text/mm-3242_tgsql_pb_002b.zh.md)

在具有快速 I/O 基础架构的系统上，系统统计信息会增加查询选择表扫描而不是索引访问方法的可能性。

### 收集系统统计信息的准则

除非有充分的理由手动收集，否则 Oracle 建议对系统统计信息使用默认值。

系统统计信息对性能非常重要，因为它们会影响数据库中执行的每一条 SQL 语句。更改系统统计信息可能会改变 SQL 执行计划（execution plan），而且可能是以意外或不希望的方式改变。因此，Oracle 建议在更改系统统计信息之前仔细考虑这些选项。

何时考虑手动收集系统统计信息

如果您使用 Oracle Exadata，并且数据库正在运行纯粹的数据仓库负载，则在某些情况下，使用 `EXADATA` 选项收集系统统计信息有助于提高性能，因为表扫描更受青睐。但是，即使在 Exadata 上，默认值对于大多数工作负载也是最佳选择。

如果您未使用 Oracle Exadata，并且选择手动收集系统统计信息，则 Oracle 建议如下：

-   当环境中发生物理变化时收集系统统计信息，例如服务器获得更快的 CPU、更多内存或不同的磁盘存储。Oracle 建议您在未供任何其他表空间使用的存储上创建新表空间后，收集非工作负载统计信息。
    
-   在系统具有最常见的工作负载时捕获统计信息。收集工作负载统计信息（workload statistics）不会产生额外开销。
    

何时考虑使用默认统计信息

Oracle 建议在大多数情况下对系统统计信息使用默认值。要将系统统计信息重置为其默认值，请执行 `DBMS_STATS.DELETE_SYSTEM_STATS`，然后关闭并重新打开数据库。为确保使用适当的默认值，也建议在新创建的数据库上执行此步骤。

### 使用 DBMS_STATS 收集系统统计信息

要手动收集系统统计信息，请使用 `DBMS_STATS.GATHER_SYSTEM_STATS` 过程。

#### 关于 GATHER_SYSTEM_STATS 过程

`DBMS_STATS.GATHER_SYSTEM_STATS` 过程分析指定时间段内的活动（**工作负载统计信息**）或模拟工作负载（**非工作负载统计信息**）。

`DBMS_STATS.GATHER_SYSTEM_STATS` 的输入参数如下：

-   `NOWORKLOAD`
    
    优化器仅根据系统特征收集统计信息，而不考虑工作负载。
    
-   `INTERVAL`
    
    经过指定的分钟数后，优化器会在数据字典（data dictionary）或备用表（由 `stattab` 指定）中更新系统统计信息。统计信息基于指定时间段内的系统活动。
    
-   `START` 和 `STOP`
    
    `START` 启动统计信息收集。`STOP` 计算自 `START` 以来经过的时间段的统计信息，并刷新数据字典或备用表（由 `stattab` 指定）。优化器会忽略 `INTERVAL`。
    
-   `EXADATA`
    
    系统统计信息会考虑使用 Exadata 所提供的独特功能，例如大的 I/O 大小和高的 I/O 吞吐量。优化器会设置多块读取计数、I/O 吞吐量统计信息以及 CPU 速度。
    

下表列出了由 `DBMS_STATS` 收集的优化器系统统计信息，以及收集或手动设置特定系统统计信息的选项。

表 13-4 DBMS_STATS 包中的优化器系统统计信息

| 参数名 | 说明 | 初始化 | 收集或设置统计信息的选项 | 单位 |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- | --------------------------------------------------------------------------------------------- | ---------- |
| `cpuspeedNW` | 表示非工作负载 CPU 速度。CPU 速度是每秒的 CPU 周期平均数。 | 系统启动时 | 设置 `gathering_mode` = `NOWORKLOAD`，或手动设置统计信息。 | 百万/秒 |
| `ioseektim` | 表示将磁盘磁头定位到读取数据所需的时间。I/O 寻道时间等于寻道时间 + 延迟时间 + 操作系统开销时间。 | 系统启动时 10（默认值） | 设置 `gathering_mode` = `NOWORKLOAD`，或手动设置统计信息。 | 毫秒 |
| `iotfrspeed` | 表示 Oracle 数据库在单次读取请求中读取数据的速率。 | 系统启动时 4096（默认值） | 设置 `gathering_mode` = `NOWORKLOAD`，或手动设置统计信息。 | 字节/毫秒 |
| `cpuspeed` | 表示工作负载 CPU 速度。CPU 速度是每秒的 CPU 周期平均数。 | 无 | 设置 `gathering_mode` = `NOWORKLOAD`、`INTERVAL` 或 `START|STOP`，或手动设置统计信息。 | 百万/秒 |
| `maxthr` | 最大 I/O 吞吐量是指 I/O 子系统能够提供的最大吞吐量。 | 无 | 设置 `gathering_mode` = `NOWORKLOAD`、`INTERVAL` 或 `START|STOP`，或手动设置统计信息。 | 字节/秒 |
| `slavethr` | 从属进程 I/O 吞吐量是平均并行执行服务器 I/O 吞吐量。 | 无 | 设置 `gathering_mode` = `INTERVAL` 或 `START|STOP`，或手动设置统计信息。 | 字节/秒 |
| `sreadtim` | 单块读取时间是随机读取单个块的平均时间。 | 无 | 设置 `gathering_mode` = `INTERVAL` 或 `START|STOP`，或手动设置统计信息。 | 毫秒 |
| `mreadtim` | 多块读取是顺序读取多块的平均时间。 | 无 | 设置 `gathering_mode` = `INTERVAL` 或 `START|STOP`，或手动设置统计信息。 | 毫秒 |
| `mbrc` | 多块计数是顺序的平均多块读取计数。 | 无 | 设置 `gathering_mode` = `INTERVAL` 或 `START|STOP`，或手动设置统计信息。 | 块 |

> 另请参阅：
> 
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS059)，了解 `DBMS_STATS` 包中用于收集和删除系统统计信息的过程的详细信息

#### 收集工作负载统计信息

Oracle 建议您在数据库具有最典型的工作负载时，使用 `DBMS_STATS.GATHER_SYSTEM_STATS` 捕获统计信息。

例如，数据库应用程序可以在白天处理 OLTP 事务，并在夜间生成 OLAP 报表。

##### 关于工作负载统计信息

工作负载统计信息分析指定时间段内的活动。

工作负载统计信息包括[表 13-4](gathering-optimizer-statistics.zh.md) 中列出的以下统计信息：

-   单块（`sreadtim`）和多块（`mreadtim`）读取时间
    
-   多块读取计数（`mbrc`）
    
-   CPU 速度（`cpuspeed`）
    
-   最大系统吞吐量（`maxthr`）
    
-   平均并行执行吞吐量（`slavethr`）
    

数据库通过比较工作负载从开始到结束两个时间点之间的物理顺序读取和随机读取次数来计算 `sreadtim`、`mreadtim` 和 `mbrc`。数据库通过缓冲区缓存（buffer cache）完成同步读取请求时发生变化的计数器来实现这些值。

由于计数器位于缓冲区缓存中，因此它们不仅包括 I/O 延迟，还包括与闩锁（latch）竞争和任务切换相关的等待。因此，工作负载统计信息取决于工作负载窗口期间的系统活动。如果系统受 I/O 限制（包括闩锁竞争和 I/O 吞吐量），则在使用这些统计信息后，统计信息会促使选择 I/O 密集度较低的计划。

如[图 13-4](gathering-optimizer-statistics.zh.md) 所示，如果您收集工作负载统计信息，则优化器会使用为工作负载统计信息收集的 `mbrc` 值来估算全表扫描的成本。

图 13-4 工作负载统计信息计数器

![alt=以下是对图 13-4 的说明](../.img/tgsql_tgsql_vm_019.png)  
[“图 13-4 工作负载统计信息计数器”的说明](img_text/tgsql_vm_019.zh.md)

收集工作负载统计信息时，如果串行工作负载期间没有发生表扫描（这在 OLTP 系统中很典型），则数据库可能不会收集 `mbrc` 和 `mreadtim` 值。但是，在决策支持系统（DSS）上会频繁发生全表扫描。这些扫描可能会并行运行并绕过缓冲区缓存。在这种情况下，数据库仍会收集 `sreadtim`，因为索引查找使用缓冲区缓存。

如果数据库无法收集或验证所收集的 `mbrc` 或 `mreadtim` 值，但已收集 `sreadtim` 和 `cpuspeed`，则数据库仅使用 `sreadtim` 和 `cpuspeed` 进行成本计算。在这种情况下，优化器使用初始化参数 `DB_FILE_MULTIBLOCK_READ_COUNT` 的值来计算全表扫描的成本。但是，如果 `DB_FILE_MULTIBLOCK_READ_COUNT` 为 `0` 或未设置，则优化器使用 `8` 这个值来计算成本。

使用 `DBMS_STATS.GATHER_SYSTEM_STATS` 过程收集工作负载统计信息。`GATHER_SYSTEM_STATS` 过程使用经过时间段的统计信息刷新数据字典或中转表。要设置收集的持续时间，请使用以下任一方法：

-   在工作负载窗口开始时指定 `START`，然后在工作负载窗口结束时指定 `STOP`。
    
-   指定 `INTERVAL` 以及在统计信息收集自动停止之前的分钟数。如果需要，您可以使用 `GATHER_SYSTEM_STATS (gathering_mode=>'STOP')` 提前结束收集。
    

> 另请参阅：
> 
> [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10037)，了解 `DB_FILE_MULTIBLOCK_READ_COUNT` 初始化参数

##### 启动和停止系统统计信息收集

本教程说明如何使用 `GATHER_SYSTEM_STATS` 的 `START` 和 `STOP` 参数设置工作负载时间段。

假设

本教程假设以下条件：

-   上午 10 点至 11 点之间的时段可代表日常工作负载。
    
-   您打算直接在数据字典中收集系统统计信息。
    

要使用 START 和 STOP 收集工作负载统计信息：

1.  启动 SQL\*Plus，并以管理员权限连接到数据库。
    
2.  开始收集统计信息。
    
    例如，在上午 10 点，执行以下过程开始收集：
    
    ```
    EXECUTE DBMS_STATS.GATHER_SYSTEM_STATS( gathering_mode => 'START' );
    ```
    
3.  生成工作负载。
    
4.  结束统计信息收集。
    
    例如，在上午 11 点，执行以下过程结束收集：
    
    ```
    EXECUTE DBMS_STATS.GATHER_SYSTEM_STATS( gathering_mode => 'STOP' );
    ```
    
    现在，优化器可以使用工作负载统计信息生成在正常日常工作负载期间有效的执行计划。
    
5.  可选：查询系统统计信息。
    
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

![alt=以下是 report_gs_oe.png 的说明](../.img/tgsql_report_gs_oe.png)  
[插图 report_gs_oe.png 的说明](img_text/report_gs_oe.zh.md)

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS059) 以了解有关 `DBMS_STATS` 的更多信息
