## 定义复合数据库操作

定义数据库操作需要提供名称，并指定其开始时间和结束时间。

使用 `DBMS_SQL_MONITOR.BEGIN_OPERATION` 函数启动数据库操作，并使用 `DBMS_SQL_MONITOR.END_OPERATION` 过程结束该操作。

若要在其他会话中开始操作，请指定 `session_id` 和 `serial_num` 的组合。`BEGIN_OPERATION` 函数返回数据库操作执行 ID。如果 `dbop_exec_id` 为 null，则数据库将生成唯一值。

数据库操作使用单一命名空间，这意味着可能出现名称冲突。Oracle 建议采用以下命名约定：`component_name.subcomponent_name.operation name`（组件名.子组件名.操作名）。对于数据库内部的操作，Oracle 建议组件名使用 `ORA`。例如，物化视图刷新可命名为 `ORA.MV.refresh`。E-Business Suite 工资函数可命名为 `EBIZ.payroll`。

要在当前会话中创建数据库操作：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  使用 `DBMS_SQL_MONITOR.BEGIN_OPERATION` 启动该操作。
    
    此函数返回数据库操作执行 ID。以下示例创建名为 `ORA.sales.agg` 的操作，并将执行 ID 存储在 SQL\*Plus 变量中：
    
    ```
    VARIABLE exec_id NUMBER; 
    BEGIN 
      :exec_id := DBMS_SQL_MONITOR.BEGIN_OPERATION ( dbop_name => 'ORA.sales.agg' ); 
    END; 
    /
    ```
    
3.  执行要监视的 SQL 语句或 PL/SQL 程序。
    
4.  使用 `DBMS_SQL_MONITOR.END_OPERATION` 结束该操作。
    
    以下示例结束操作 `ORA.sales.agg`：
    
    ```
    BEGIN
      DBMS_SQL_MONITOR.END_OPERATION ( dbop_name => 'ORA.sales.agg', dbop_eid => :exec_id );
    END;
    /
    ```
    

示例 21-1 创建数据库操作

以下示例说明了如何使用 `DBMS_SQL_MONITOR` 包在其他会话中开始和结束数据库操作。此示例假定以下条件：

-   您是管理员，想要监视由用户 `sh` 启动的会话中的语句。
    
-   您想要监视对 `sh.sales` 表和 `sh.customers` 表的查询。
    
-   您希望将这两个查询作为名为 `sh_count` 的数据库操作进行监视。
    

表 21-3 创建数据库操作

| SYSTEM 会话 | SH 会话 | 说明 |
| --- | --- | --- |
| ``` SQL> CONNECT SYSTEM Enter password: ********* Connected. ``` | n/a | 启动 SQL\*Plus 并以具有管理员权限的用户身份连接。 |
| n/a | ``` SQL> CONNECT sh Enter password: ****** Connected. ``` | 在其他终端中，启动 SQL\*Plus 并以用户 `sh` 身份连接。 |
| ``` SELECT SID, SERIAL# FROM   V$SESSION WHERE  USERNAME = 'SH'; SID    SERIAL# ---------- ---------- 121      13397 ``` | n/a | 在 `SYSTEM` 会话中，查询 `sh` 会话的会话 ID 和序列号。 |
| ``` VARIABLE eid NUMBER BEGIN :eid:=DBMS_SQL_MONITOR.BEGIN_OPERATION ('sh_count', null, null, null, '121', '13397'); END; / PRINT eid EID ---------- 2 ``` | n/a | 在 `SYSTEM` 会话中，开始一个数据库操作，并为 `sh` 会话指定会话 ID 和序列号。 |
| n/a | ``` SELECT count(*) FROM   sh.sales; COUNT(*) ---------- 918843 SELECT COUNT(*) FROM   sh.customers; COUNT(*) ---------- 55500 ``` | 在 `sh` 会话中，查询 `sales` 表和 `customers` 表。这些 SQL 查询是 `sh_count` 操作的一部分。 |
| ``` BEGIN DBMS_SQL_MONITOR.END_OPERATION ('sh_count',:eid); END; / ``` | n/a | 通过指定操作名称和执行 ID 来结束数据库操作。 |
| ``` COL DBOP_NAME FORMAT a10 COL STATUS FORMAT a10 COL ID FORMAT 999 SELECT DBOP_NAME, DBOP_EXEC_ID AS ID, STATUS, CPU_TIME, BUFFER_GETS FROM   V$SQL_MONITOR WHERE DBOP_NAME IS NOT NULL ORDER BY DBOP_EXEC_ID; DBOP_NAME  ID     STATUS CPU_TIME GETS ---------- -- ---------- -------- ---- sh_count    1  EXECUTING    24997   65 ``` | n/a | 查询 `sh_count` 数据库操作的元数据。由于会话尚未获取新的会话状态，因此操作的状态为 `EXECUTING`。 |
| n/a | ``` SELECT SYSDATE FROM DUAL; ``` | 要收集更改后的会话信息，请执行一次与数据库往返的查询。 |
| ``` COL DBOP_NAME FORMAT a10 COL STATUS FORMAT a10 COL ID FORMAT 999 SELECT DBOP_NAME, DBOP_EXEC_ID AS ID, STATUS, CPU_TIME, BUFFER_GETS FROM   V$SQL_MONITOR WHERE DBOP_NAME IS NOT NULL ORDER BY DBOP_EXEC_ID; DBOP_NAME  ID     STATUS CPU_TIME GETS ---------- -- ---------- -------- ---- sh_count    1       DONE    24997   65 ``` | n/a | 操作的状态现在已更新为 `DONE`。 |

**相关主题**

-   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-13874A73-369E-42CD-9C43-A12F1B3BDEC6)

## 生成和访问 SQL Monitor 报告

默认情况下，自动工作负载仓库（AWR）自动以 XML 格式捕获 SQL 监视报告。

这些报告仅捕获自上次捕获周期以来已结束执行（未在执行中或排队）的 SQL 语句。AWR 仅按照经过的执行时间（elapsed execution time）为开销最高的语句捕获报告。SQL Monitor 的保留策略由 AWR 策略控制。您可以使用 `DBMS_WORKLOAD_REPOSITORY.MODIFY_SNAPSHOT_SETTINGS` 过程更改保留策略。

Enterprise Manager Cloud Control（Cloud Control）中的“已监视的 SQL 执行”（Monitored SQL Executions）页面汇总了受监视语句的活动。您可以使用此页面向下钻取，以获取有关特定语句的更多详细信息。“已监视的 SQL 执行详细信息”（Monitored SQL Executions Details）页面使用多个视图中的数据，包括以下视图：

-   `GV$SQL_MONITOR`
    
-   `GV$SQL_PLAN_MONITOR`
    
-   `GV$SQL_MONITOR_SESSTAT`
    
-   `GV$SQL`
    
-   `GV$SQL_PLAN`
    
-   `GV$ACTIVE_SESSION_HISTORY`
    
-   `GV$SESSION_LONGOPS`
    
-   `DBA_HIST_REPORTS`
    
-   `DBA_HIST_REPORTS_DETAILS`
    

> 说明：
> 
> 从 Oracle Database 19c 开始，Oracle Database 包含未记录的 `V$` 视图，这些视图使没有 `SELECT_CATALOG_ROLE` 角色的数据库用户能够查看在会话内执行的简单数据库操作（单个 SQL 和 PL/SQL 语句）的计划和统计信息。没有 `SELECT_CATALOG_ROLE` 角色的用户无法查看其他用户的 SQL 执行统计信息和详细信息。

假定条件

本教程假定以下条件：

-   用户 `sh` 正在执行以下针对每位客户销售情况的长时间运行的并行查询：
    
    ```
    SELECT c.cust_id, c.cust_last_name, c.cust_first_name, 
           s.prod_id, p.prod_name, s.time_id
    FROM   sales s, customers c, products p
    WHERE  s.cust_id = c.cust_id
    AND    s.prod_id = p.prod_id
    ORDER BY c.cust_id, s.time_id;
    ```
    
-   您希望确保上述查询不会消耗过多资源。在语句执行期间，您想要确定有关数据库操作的基本统计信息，例如并行度、总数据库时间以及 I/O 请求数。
    
-   您使用 Cloud Control 监视语句执行。
    
    > 说明：
    > 
    > 要从命令行生成 SQL Monitor 报告，请运行 `DBMS_SQLTUNE` 包中的 `REPORT_SQL_MONITOR` 函数，如下面的示例 SQL\*Plus 脚本所示：
    > 
    > ```
    > VARIABLE my_rept CLOB
    > BEGIN
    >   :my_rept :=DBMS_SQLTUNE.REPORT_SQL_MONITOR();
    > END;
    > /
    > PRINT :my_rept
    > ```
    

要监视 SQL 执行：

1.  访问“已监视的 SQL 执行”页面，如“[Cloud Control 中的已监视的 SQL 执行页面](monitoring-database-operations.zh.md)”中所述。
    
    在下图中，顶行显示并行查询。
    
    ![alt=以下是 mon_sql_exec_main.jpg 的说明](.img/tgsql_mon_sql_exec_main.jpg)  
    [插图 mon\_sql\_exec\_main.jpg 的说明](img_text/mon_sql_exec_main.zh.md)
    
    在此示例中，该查询已执行了 1.4 分钟。
    
2.  单击 SQL ID 列中的值，以查看有关该语句的详细信息。
    
    将显示“已监视的 SQL 详细信息”（Monitored SQL Details）页面。
    
    ![alt=以下是 mon_sql_exec_details.gif 的说明](.img/tgsql_mon_sql_exec_details.gif)  
    [插图 mon\_sql\_exec\_details.gif 的说明](img_text/mon_sql_exec_details.zh.md)
    
    上述报告显示了与语句执行相关的执行计划（execution plan）和统计信息。例如，时间轴（Timeline）列显示执行计划的每个步骤何时处于活动状态。时间相对于语句执行的开始和结束显示。执行次数（Executions）列显示某个操作被执行的次数。
    
3.  在“概览”（Overview）部分中，单击 SQL 文本旁边的链接。
    
    将显示一条消息，其中包含 SQL 语句的完整文本。
    
    ![alt=以下是 sql_id_tooltip.gif 的说明](.img/tgsql_sql_id_tooltip.gif)  
    [插图 sql\_id\_tooltip.gif 的说明](img_text/sql_id_tooltip.zh.md)
    
4.  在“时间与等待统计信息”（Time & Wait Statistics）部分中，在“数据库时间”（Database Time）旁边，将光标移到条形图中最大的部分上。
    
    将显示一条消息，表明用户 I/O 消耗了超过一半的数据库时间。
    
    ![alt=以下是 time_stats.gif 的说明](.img/tgsql_time_stats.gif)  
    [插图 time\_stats.gif 的说明](img_text/time_stats.zh.md)
    
    数据库时间衡量数据库在此 SQL 语句上花费的时间量。该值包括 CPU 时间和等待时间，例如 I/O 时间。条形图分为多个颜色编码的部分，以突出显示 CPU 资源、用户 I/O 资源和其他资源。您可以将光标移到任意部分上，以查看其在总量中所占的百分比值。
    
5.  在“详细信息”（Details）部分中，在“I/O 请求”（IO Requests）列中，将光标移到 I/O 请求条形图上，以查看其在总量中所占的百分比值。
    
    将显示一条消息。
    
    ![alt=以下是 io_requests.gif 的说明](.img/tgsql_io_requests.gif)  
    [插图 io\_requests.gif 的说明](img_text/io_requests.zh.md)
    
    在上图中，“I/O 请求”消息显示了受监视 SQL 发出的读请求总数。该消息显示读请求占 I/O 请求总量的 80%。
    

> 另请参阅：
> 
> -   Cloud Control 联机帮助中提供了“已监视的 SQL 执行详细信息”页面上各元素的说明，以及报告中所有统计信息的完整说明。
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-79E97A84-9C27-4A5E-AC0D-C12CB3E748E6) 以了解用于数据库操作监视的 `V$SQL_MONITOR` 和相关视图
>     
> -   [为何使用 SQL Monitor](https://www.youtube.com/watch?v=pEC5GdtzpRs) 观看演示“已监视的 SQL 详细信息”报告有用功能的视频

## 监视数据库操作：场景

在这些场景中，您将针对简单数据库操作和复合数据库操作生成报告。

### 针对简单数据库操作生成报告：场景

在此场景中，某个查询本应在几秒钟内完成，但仍在继续执行。

在此示例中，假定您以用户 `sh` 身份登录数据库，然后运行以下查询：

```
SELECT /*+ MONITOR */ s.prod_id, c.cust_last_name FROM sales s, customers c ORDER BY prod_id
```

该查询未完成。从 Oracle Database 19c 开始，`sh` 等低权限用户可以在其会话中为简单数据库操作（单个 SQL 和 PL/SQL 语句）生成 SQL Monitor 报告。要确定问题根源，请按以下步骤使用 SQL Monitor 进行诊断：

1.  取消该查询。
    
2.  通过调用 `DBMS_SQL_MONITOR.REPORT_SQL_MONITOR` 获取文本报告：
    
    ```
    SET LONG 1000000
    VARIABLE my_rept CLOB;
    BEGIN
      :my_rept := DBMS_SQL_MONITOR.REPORT_SQL_MONITOR(
                    report_level => 'ALL', 
                    TYPE         => 'text');
    END;
    /
    PRINT :my_rept
    ```
    
    部分示例输出如下所示：
    
    ```
    SQL Text
    ------------------------------
    SELECT /*+ MONITOR */ s.prod_id, c.cust_last_name FROM sales s, customers c 
    ORDER BY prod_id
    
    Global Information
    ------------------------------
     Status              :  DONE (ERROR)
     Instance ID         :  1
     Session             :  SH (42:3617)
     SQL ID              :  d9w9dw5v007xp
     SQL Execution ID    :  16777217
     Execution Started   :  09/18/2018 14:08:13
     First Refresh Time  :  09/18/2018 14:08:13
     Last Refresh Time   :  09/18/2018 14:08:34
    
    MY_REPT
    ------------------------------------------------------------------------
     Duration            :  21s
     Module/Action       :  SQL*Plus/-
     Service             :  SYS$USERS
     Program             :  sqlplus@slc16iva (TNS V1-V3)
     Fetch Calls         :  1
    Global Stats
    
    MY_REPT
    ------------------------------------------------------------------------
    | Time(s)|Time(s)|Waits(s) |Calls | Gets |Reqs | Bytes | Reqs  | Bytes |
    ========================================================================
    |   21 |   11 |     10 |     1 |    204 |  233 |   3MB |  4568 | 909MB |
    ========================================================================
    
    
    SQL Plan Monitoring Details (Plan Hash Value=2036849021)
    ========================================================================
    
    MY_REPT
    ------------------------------------------------------------------------
    ========================================================================
    | Id |             Operation              |      Name      |  Rows   | Cost |
    Time    | Start  | Execs |   Rows   | Read | Read  | Write | Write |  Mem  | Tem
    p  | Activity | Activity Detail |
    |    |                                    |                | (Estim) |      | Ac
    tive(s) | Active |       | (Actual) | Reqs | Bytes | Reqs  | Bytes | (Max) | (Ma
    x) |   (%)    |   (# samples)   |
    ================================================================================
    ================================================================================
    =================================
    
    MY_REPT
    --------------------------------------------------------------------------------
    | 0 | SELECT STATEMENT                   |                |        |     |
         19 |     +2 |     1 |        0 |      |       |       |       |     . |
     . |          |         |
    | 1 |   SORT ORDER BY                    |                |    51G |316M |
         20 |     +1 |     1 |        0 |      |       |  4496 | 908MB |  99MB | 909
    MB |          |         |
    | 2 |    MERGE JOIN CARTESIAN            |                |    51G |  2M |
         19 |     +2 |     1 |      50M |      |       |       |       |     . |
     . |          |         |
    | 3 |     TABLE ACCESS FULL              | CUSTOMERS      |  55500 | 414 |
         20 |     +2 |     1 |       54 |    3 | 120KB |       |       |     . |
     . |          |         |
    | 4 |     BUFFER SORT                    |                |   919K |316M |
         19 |     +2 |    54 |      50M |      |       |       |       |  28MB |
     . |          |         |
    | 5 |      PARTITION RANGE ALL           |                |   919K |  29 |
          1 |     +2 |     1 |     919K |      |       |       |       |     . |
     . |          |         |
    | 6 |       BITMAP CONVERSION TO ROWIDS  |                |   919K |  29 |
          1 |     +2 |    28 |     919K |      |       |       |       |     . |
     . |          |         |
    | 7 |        BITMAP INDEX FAST FULL SCAN | SALES_PROD_BIX |        |     |
          1 |     +2 |    28 |     1074 |   32 | 512KB |       |       |     . |
     . |          |         |
    ================================================================================
    ```
    
    由于格式原因，上述输出难以阅读。您决定创建活动 SQL Monitor 报告，该报告是图形化的。
    
3.  创建包含以下命令的 SQL 脚本：
    
    ```
    SET FEEDBACK OFF
    SET TERMOUT OFF
    SET TRIMSPOOL ON
    SET TRIM ON
    SET PAGES 0
    SET LINESIZE 1000
    SET LONG 1000000
    SET LONGCHUNKSIZE 1000000
    
    SPOOL /tmp/long_sql.htm
    SELECT DBMS_SQL_MONITOR.REPORT_SQL_MONITOR(
             report_level => 'ALL', 
             TYPE         => 'active') 
    FROM   DUAL;
    SPOOL OFF
    ```
    
4.  在 SQL\*Plus 中，运行您在上一步中创建的 SQL 脚本。
    
5.  在浏览器中打开输出的 HTML 文件，然后查看报告：
    
    ![alt=以下是 cartesian.png 的说明](.img/tgsql_cartesian.png)  
    [插图 cartesian.png 的说明](img_text/cartesian.zh.md)
    
    性能问题的原因显示在第 2 行：笛卡尔连接（Cartesian join）。查询作者无意中遗漏了 `WHERE` 子句。与 `sales` 和 `customers` 表执行内连接时本应返回大约 100 万行不同，该查询在被取消之前返回了 5000 万行。对两个表连接后的数据进行排序消耗了大部分 DB 时间（第 1 行）。
    

### 针对复合数据库操作生成报告：场景

此场景使用 `DBMS_SQL_MONITOR` 定义数据库操作并生成活动报告。

您的目标是将 `sh` 模式中四个针对表的查询归入一个操作，然后生成报告。

1.  在 SQL\*Plus 中，以管理员用户 `SAM` 身份登录。开始一个名为 `SHOP` 的操作（指定 `forced_tracking` 以确保 SQL Monitor 跟踪 SQL），运行四个查询，然后按如下方式结束该操作：
    
    ```
    VARIABLE exec_id NUMBER;
    BEGIN
      :exec_id := DBMS_SQL_MONITOR.BEGIN_OPERATION ( dbop_name => 'SHOP', forced_tracking => 'Y' );
    END;
    /
    
    SELECT COUNT(*) FROM sh.sales;
    SELECT COUNT(*) FROM sh.customers;
    
    SELECT prod_id, cust_id 
    FROM   sh.sales 
    WHERE  prod_id < 26 
    ORDER BY prod_id;
    
    SELECT cust_id, cust_first_name, cust_last_name, cust_city 
    FROM   sh.customers 
    WHERE  cust_id < 30000 
    ORDER BY cust_id;
    
    BEGIN
      DBMS_SQL_MONITOR.END_OPERATION ( dbop_name => 'SHOP', dbop_eid => :exec_id );
    END;
    /
    ```
    
2.  要获取有关该操作的元数据（包括其状态和元数据），请查询 `V$SQL_MONITOR`（包括示例输出）：
    
    ```
    COL STATUS FORMAT a10
    COL DBOP_NAME FORMAT a10
    COL CON_NAME FORMAT a5
    
    SELECT STATUS, SQL_ID, DBOP_NAME, DBOP_EXEC_ID,
           TO_CHAR(ELAPSED_TIME/1000000,'000.00') AS ELA_SEC 
    FROM   V$SQL_MONITOR
    WHERE  DBOP_NAME = 'SHOP';
    
    STATUS     SQL_ID        DBOP_NAME  DBOP_EXEC_ID ELA_SEC
    ---------- ------------- ---------- ------------ -------
    DONE                     SHOP                  3  001.34
    ```
    
3.  要获取有关 SQL Monitor 报告的元数据，请调用 `DBMS_SQL_MONITOR.REPORT_SQL_MONITOR`（包括示例输出）：
    
    ```
    SET LONG 10000000
    SET LONGCHUNKSIZE 10000000 
    SET PAGES 0
    SELECT DBMS_SQL_MONITOR.REPORT_SQL_MONITOR( 
      dbop_name => 'SHOP', type => 'TEXT', report_level => 'ALL') AS rpt
    FROM DUAL;
    
    SQL Monitoring Report
    
    Global Information
    ------------------------------
     Status              :  DONE
     Instance ID         :  1
     Session             :  SAM (87:6406)
     DBOP Name           :  SHOP
     DBOP Execution ID   :  3
     First Refresh Time  :  10/03/2017 07:33:32
     Last Refresh Time   :  10/03/2017 07:34:24
     Duration            :  52s
     Module/Action       :  sqlplus@myhost (TNS V1-V3)/-
     Service             :  MYSERVICE
     Program             :  sqlplus@myhost (TNS V1-V3)
    
    Global Stats
    ========================================================
    | Elapsed |   Cpu   |    IO    | Buffer | Read | Read  |
    | Time(s) | Time(s) | Waits(s) |  Gets  | Reqs | Bytes |
    ========================================================
    |    1.36 |    1.34 |     0.02 |    202 |  583 |  27MB |
    ========================================================
    ```
    
4.  要生成活动 HTML 报告，请将操作名称传递给 `DBMS_SQL_MONITOR.REPORT_SQL_MONITOR`：
    
    ```
    SET TRIMSPOOL ON
    SET TRIM ON
    SET PAGES 0
    SET LINESIZE 1000
    SET LONG 1000000
    SET LONGCHUNKSIZE 1000000
    
    SPOOL /tmp/shop.htm
    SELECT DBMS_SQL_MONITOR.REPORT_SQL_MONITOR(dbop_name=>'SHOP',report_level=>'ALL',TYPE=>'active') 
    FROM   DUAL;
    SPOOL OFF
    ```
    
    下图显示了活动报告：
    
    图 21-3 SQL Monitor 报告
    
    ![alt=以下是图 21-3 的说明](.img/tgsql_dbopactive.png)  
    [“图 21-3 SQL Monitor 报告”的说明](img_text/dbopactive.zh.md)
    

> 另请参阅：
> 
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS74779) 以了解有关 `DBMS_SQL_MONITOR` 的更多信息
