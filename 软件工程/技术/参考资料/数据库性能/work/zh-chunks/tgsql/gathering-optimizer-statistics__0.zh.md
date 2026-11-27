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
        
        ![alt=以下是 edit_window.jpg 的说明](.img/tgsql_edit_window.jpg)  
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
