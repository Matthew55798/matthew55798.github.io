### 创建和配置 SQL 访问顾问（SQL Access Advisor）任务

使用 `DBMS_ADVISOR.CREATE_TASK` 过程创建 SQL 访问顾问（SQL Access Advisor）任务。

在 SQL 访问顾问（SQL Access Advisor）任务中，您可以定义顾问必须分析的内容以及结果的位置。您可以创建多个任务，每个任务各有其专门用途。所有这些任务都基于相同的顾问（Advisor）任务模型，并共享同一个存储库（repository）。

配置任务涉及以下步骤：

-   定义任务参数
    
    在生成建议时，您可以对工作负载（workload）应用过滤器，以限制所分析的内容。这种限制提供了根据不同的工作负载场景生成不同建议集的能力。
    
    SQL 访问顾问（SQL Access Advisor）参数控制建议过程和工作负载的定制。这些参数控制过程的各个方面，例如所需建议的类型以及所建议对象的命名约定。
    
    如果未定义参数，则数据库使用默认值。您可以使用 `DBMS_ADVISOR.SET_TASK_PARAMETER` 过程设置任务参数。参数是持久的，即在任务的整个生命周期内保持已设置状态。使用 `SET_TASK_PARAMETER` 设置参数值后，该值在您再次调用此过程之前不会改变。
    
-   将任务链接到工作负载
    
    由于工作负载是独立的，您必须使用 `DBMS_ADVISOR.ADD_STS_REF` 过程将其链接到任务。建立此链接后，在所有顾问（advisor）任务移除对工作负载的依赖之前，您不能删除或修改该工作负载。当用户删除父顾问（advisor）任务，或使用 `DBMS_ADVISOR.DELETE_STS_REF` 过程手动从任务中移除工作负载引用时，工作负载引用即被移除。
    

先决条件

创建任务的用户必须已被授予 `ADVISOR` 权限。

假设

本教程假定以下条件：

-   您要创建一个名为 `MYTASK` 的任务。
    
-   您要使用此任务分析您在"[使用用户定义的工作负载填充 SQL 优化集（SQL Tuning Set）](sql-access-advisor.zh.md)"中定义的工作负载。
    
-   如果任务执行时间超过 30 分钟，您希望终止该任务。
    
-   您希望 SQL 访问顾问（SQL Access Advisor）仅考虑索引（index）。
    

创建和配置 SQL 访问顾问（SQL Access Advisor）任务：

1.  以用户 `sh` 身份将 SQL\*Plus 连接到数据库，然后创建任务。
    
    例如，输入以下命令：
    
    ```
    EXEC :task_name := 'MYTASK';
    EXEC DBMS_ADVISOR.CREATE_TASK('SQL Access Advisor', :task_id, :task_name);
    ```
    
2.  设置任务参数。
    
    例如，执行以下语句：
    
    ```
    EXEC DBMS_ADVISOR.SET_TASK_PARAMETER(:task_name, 'TIME_LIMIT', 30);
    EXEC DBMS_ADVISOR.SET_TASK_PARAMETER(:task_name, 'ANALYSIS_SCOPE', 'ALL');
    ```
    
3.  将任务链接到工作负载。
    
    例如，执行以下语句：
    
    ```
    EXECUTE DBMS_ADVISOR.ADD_STS_REF(:task_name, 'SH', :workload_name);
    ```
    

> 另请参阅：
> 
> -   "[SQL 访问顾问（SQL Access Advisor）任务参数分类](sql-access-advisor.zh.md)"
>     
> -   "[删除 SQL 访问顾问（SQL Access Advisor）任务](sql-access-advisor.zh.md)"
>     
> -   有关 [`DBMS_ADVISOR.CREATE_TASK`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65103)、[`DBMS_ADVISOR.SET_TASK_PARAMETER`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65151) 和 [`DBMS_ADVISOR.ADD_STS_REF`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65091) 过程，请参阅 *Oracle Database PL/SQL Packages and Types Reference*（Oracle 数据库 PL/SQL 包和类型参考）

### 执行 SQL 访问顾问（SQL Access Advisor）任务

`DBMS_ADVISOR.EXECUTE_TASK` 过程针对指定任务执行 SQL 访问顾问（SQL Access Advisor）分析或评估。

任务执行是同步操作，因此在操作完成或数据库检测到用户中断之前，数据库不会将控制权返回给用户。任务返回或执行完毕后，您可以检查 `DBA_ADVISOR_LOG` 表以了解执行状态。

运行 `EXECUTE_TASK` 会生成建议。一条建议包含一个或多个操作，例如创建物化视图日志（materialized view log）或物化视图（materialized view）。

先决条件

在处理工作负载时，SQL 访问顾问（SQL Access Advisor）会尝试验证每条语句，以识别表和列引用。数据库通过按语句的原始用户执行每条语句的方式来达成验证。

如果用户对某特定表没有 `SELECT` 权限，则 SQL 访问顾问（SQL Access Advisor）会绕过引用该表的语句。此行为可能导致许多语句被排除在分析之外。如果 SQL 访问顾问（SQL Access Advisor）排除了工作负载中的全部语句，则该工作负载无效。SQL 访问顾问（SQL Access Advisor）返回以下消息：

```
QSM-00774, there are no SQL statements to process for task TASK_NAME
```

为避免遗漏关键的工作负载查询，当前数据库用户必须对物化视图分析所针对的表具有 `SELECT` 权限。对于这些表，不能通过角色（role）获得这些 `SELECT` 权限。

假设

本教程假定您要执行在"[创建和配置 SQL 访问顾问（SQL Access Advisor）任务](sql-access-advisor.zh.md)"中配置的任务。

创建和配置 SQL 访问顾问（SQL Access Advisor）任务：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  执行任务。
    
    例如，执行以下语句：
    
    ```
    EXECUTE DBMS_ADVISOR.EXECUTE_TASK(:task_name);
    ```
    
3.  可选：查询 `USER_ADVISOR_LOG` 以检查任务的状态。
    
    例如，执行以下语句（包含示例输出）：
    
    ```
    COL TASK_ID FORMAT 999
    COL TASK_NAME FORMAT a25
    COL STATUS_MESSAGE FORMAT a25
    
    SELECT TASK_ID, TASK_NAME, STATUS, STATUS_MESSAGE 
    FROM   USER_ADVISOR_LOG;
    
    TASK_ID TASK_NAME                 STATUS      STATUS_MESSAGE
    ------- ------------------------- ----------- -------------------------
        103 MYTASK                    COMPLETED   Access advisor execution
                                                  completed
    ```
    

> 另请参阅：
> 
> 有关 `EXECUTE_TASK` 过程及其参数的更多信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS350)

### 查看 SQL 访问顾问（SQL Access Advisor）任务结果

您可以使用多个数据字典（data dictionary）视图查看 SQL 访问顾问（SQL Access Advisor）生成的每条建议。

这些视图汇总在[表 26-2](sql-access-advisor.zh.md) 中。不过，使用 `DBMS_ADVISOR.GET_TASK_SCRIPT` 过程或 Cloud Control 更为简便，后者以图形方式显示建议，并提供超链接以便快速查看哪些 SQL 语句可从某条建议中获益。

SQL 访问顾问（SQL Access Advisor）生成的每条建议都与其所惠及的 SQL 语句相关联。每条建议对应一个或多个操作。每个操作具有一个或多个属性。

每个操作都具有与访问结构属性相关的属性。每个适用访问结构的名称和表空间（tablespace）位于 `USER_ADVISOR_ATTRIBUTES` 的 `ATTR1` 和 `ATTR2` 列中。每个新访问结构所占用的空间位于 `NUM_ATTR1` 列中。其他属性因操作而异。

表 26-2 显示任务结果的视图

| 数据字典视图（DBA、USER） | 说明                                                                                                                                                                                                                                                                                                                                                                                                    |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DBA_ADVISOR_TASKS`         | 显示有关顾问（advisor）任务的信息。要查看 SQL 访问顾问（SQL Access Advisor）任务，请选择 `ADVISOR_NAME = 'SQL Access Advisor'` 的条件。                                                                                                                                                                                                                                                                |
| `DBA_ADVISOR_RECOMMENDATIONS` | 显示数据库中所有建议的分析结果。一条建议可能关联多个操作。`DBA_ADVISOR_ACTIONS` 视图描述这些操作。一条建议还指向一组理由（rationale），它们为该建议提供合理性证明/依据。`DBA_ADVISOR_RATIONALE` 视图描述这些理由。                                                                                                                         |
| `DBA_ADVISOR_ACTIONS`       | 显示与数据库中所有建议相关联的操作的信息。每个操作由 `COMMAND` 列和 `ATTR1` 至 `ATTR6` 列指定。每个命令定义如何使用属性列。                                                                                                                                                                                                                                                                    |
| `DBA_ADVISOR_RATIONALE`     | 显示数据库中所有建议的理由的信息。                                                                                                                                                                                                                                                                                                                                                                      |
| `DBA_ADVISOR_SQLA_WK_STMTS` | 在 SQL 访问顾问（SQL Access Advisor）分析之后，显示数据库中所有工作负载对象的信息。precost 和 postcost 数字分别表示在未采用和建议采用访问结构情况下的估计优化器（optimizer）代价（显示在 `EXPLAIN PLAN` 中）。                                                                                                                                                       |

假设

本教程假定您要查看在"[执行 SQL 访问顾问（SQL Access Advisor）任务](sql-access-advisor.zh.md)"中执行的任务的结果。

查看 SQL 访问顾问（SQL Access Advisor）任务的结果：

1.  以适当的权限将 SQL\*Plus 连接到数据库，然后查询顾问（advisor）建议。
    
    例如，执行以下语句（包含示例输出）：
    
    ```
    VARIABLE workload_name VARCHAR2(255); 
    VARIABLE task_name VARCHAR2(255);
    EXECUTE :task_name := 'MYTASK';
    EXECUTE :workload_name := 'MY_STS_WORKLOAD'; 
    
    SELECT REC_ID, RANK, BENEFIT
    FROM   USER_ADVISOR_RECOMMENDATIONS 
    WHERE  TASK_NAME = :task_name
    ORDER BY RANK;
    
        REC_ID       RANK    BENEFIT
    ---------- ---------- ----------
             1          1        236
             2          2        356
    ```
    
    上面的输出显示了 SQL 访问顾问（SQL Access Advisor）一次运行所产生的建议（`rec_id`）及其排名（rank）和总收益（benefit）。排名是衡量该建议所帮助查询的重要性的指标。收益是所有使用该建议的查询在执行代价（按优化器（optimizer）代价计）方面的总改进。
    
2.  确定哪个查询从哪条建议中获益。
    
    例如，执行以下对 `USER_ADVISOR_SQLA_WK_STMTS` 的查询（包含示例输出）：
    
    ```
    SELECT SQL_ID, REC_ID, PRECOST, POSTCOST,
           (PRECOST-POSTCOST)*100/PRECOST AS PERCENT_BENEFIT
    FROM   USER_ADVISOR_SQLA_WK_STMTS
    WHERE  TASK_NAME = :task_name
    AND    WORKLOAD_NAME = :workload_name
    ORDER BY percent_benefit DESC;
    
    SQL_ID            REC_ID    PRECOST   POSTCOST PERCENT_BENEFIT
    ------------- ---------- ---------- ---------- ---------------
    fn4bsxdm98w3u          2        578        222      61.5916955
    29bbju72rv3t2          1       5750       5514      4.10434783
    133ym38r6gbar          0        772        772               0
    ```
    
    precost 和 postcost 数字分别表示在未采用和建议采用访问结构变更情况下的估计优化器（optimizer）代价（显示在 `EXPLAIN` `PLAN` 中）。
    
3.  显示这组建议的不同操作的数量。
    
    例如，使用以下查询（包含示例输出）：
    
    ```
    SELECT 'Action Count', COUNT(DISTINCT action_id) cnt
    FROM   USER_ADVISOR_ACTIONS 
    WHERE  TASK_NAME = :task_name;
    
    'ACTIONCOUNT        CNT
    ------------ ----------
    Action Count          4
    ```
    
4.  显示这组建议的操作。
    
    例如，使用以下查询（包含示例输出）：
    
    ```
    SELECT REC_ID, ACTION_ID, SUBSTR(COMMAND,1,30) AS command
    FROM   USER_ADVISOR_ACTIONS 
    WHERE  TASK_NAME = :task_name
    ORDER BY rec_id, action_id;
    
        REC_ID  ACTION_ID COMMAND
    ---------- ---------- ------------------------------
             1          1 PARTITION TABLE
             1          2 RETAIN INDEX
             2          1 PARTITION TABLE
             2          3 RETAIN INDEX
             2          4 RETAIN INDEX
    ```
    
5.  显示建议的属性。
    
    例如，创建以下 PL/SQL 过程 `show_recm`，然后执行它以查看操作的属性：
    
    ```
    CREATE OR REPLACE PROCEDURE show_recm (in_task_name IN VARCHAR2) IS 
    CURSOR curs IS
      SELECT DISTINCT action_id, command, attr1, attr2, attr3, attr4
      FROM user_advisor_actions
      WHERE task_name = in_task_name
      ORDER BY action_id;
      v_action        number;
      v_command     VARCHAR2(32);
      v_attr1       VARCHAR2(4000);
      v_attr2       VARCHAR2(4000);
      v_attr3       VARCHAR2(4000);
      v_attr4       VARCHAR2(4000);
      v_attr5       VARCHAR2(4000);
    BEGIN
      OPEN curs;
      DBMS_OUTPUT.PUT_LINE('=========================================');
      DBMS_OUTPUT.PUT_LINE('Task_name = ' || in_task_name);
      LOOP
         FETCH curs INTO  
           v_action, v_command, v_attr1, v_attr2, v_attr3, v_attr4 ;
       EXIT when curs%NOTFOUND;
       DBMS_OUTPUT.PUT_LINE('Action ID: ' || v_action);
       DBMS_OUTPUT.PUT_LINE('Command : ' || v_command);
       DBMS_OUTPUT.PUT_LINE('Attr1 (name)      : ' || SUBSTR(v_attr1,1,30));
       DBMS_OUTPUT.PUT_LINE('Attr2 (tablespace): ' || SUBSTR(v_attr2,1,30));
       DBMS_OUTPUT.PUT_LINE('Attr3             : ' || SUBSTR(v_attr3,1,30));
       DBMS_OUTPUT.PUT_LINE('Attr4             : ' || v_attr4);
       DBMS_OUTPUT.PUT_LINE('Attr5             : ' || v_attr5);
       DBMS_OUTPUT.PUT_LINE('----------------------------------------');  
       END LOOP;   
       CLOSE curs;      
       DBMS_OUTPUT.PUT_LINE('=========END RECOMMENDATIONS============');
    END show_recm;
    /
    
    SET SERVEROUTPUT ON SIZE 99999
    EXECUTE show_recm(:task_name);
    ```
    
    以下输出显示了建议中操作的属性：
    
    ```
    =========================================
    Task_name = MYTASK
    Action ID: 1
    Command : PARTITION TABLE
    Attr1 (name)      : "SH"."SALES"
    Attr2 (tablespace):
    Attr3             : ("TIME_ID")
    Attr4             : INTERVAL
    Attr5             :
    ----------------------------------------
    Action ID: 2
    Command : RETAIN INDEX
    Attr1 (name)      : "SH"."PRODUCTS_PK"
    Attr2 (tablespace):
    Attr3             : "SH"."PRODUCTS"
    Attr4             : BTREE
    Attr5             :
    ----------------------------------------
    Action ID: 3
    Command : RETAIN INDEX
    Attr1 (name)      : "SH"."TIMES_PK"
    Attr2 (tablespace):
    Attr3             : "SH"."TIMES"
    Attr4             : BTREE
    Attr5             :
    ----------------------------------------
    Action ID: 4
    Command : RETAIN INDEX
    Attr1 (name)      : "SH"."SALES_TIME_BIX"
    Attr2 (tablespace):
    Attr3             : "SH"."SALES"
    Attr4             : BITMAP
    Attr5             :
    ----------------------------------------
    =========END RECOMMENDATIONS============
    ```
    

> 另请参阅：
> 
> -   "[DBA\_ADVISOR\_ACTIONS 视图中的操作属性](sql-access-advisor.zh.md)"
>     
> -   有关 `Attr5` 和 `Attr6` 的详细信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS020)

### 生成和执行任务脚本

您可以使用 `DBMS_ADVISOR.GET_TASK_SCRIPT` 过程为 SQL 访问顾问（SQL Access Advisor）建议创建 SQL 语句脚本。该脚本是一个可执行的 SQL 文件，可以包含 `DROP`、`CREATE` 和 `ALTER` 语句。

对于新对象，物化视图（materialized view）、物化视图日志（materialized view log）和索引（index）的名称使用用户指定的名称模板自动生成。在执行生成的 SQL 脚本之前，请先对其进行审查。

假设

本教程假定您要保存并执行一个脚本，该脚本包含在"[执行 SQL 访问顾问（SQL Access Advisor）任务](sql-access-advisor.zh.md)"中生成的建议。

保存并执行 SQL 脚本：

1.  以管理员身份将 SQL\*Plus 连接到数据库。
    
2.  创建目录对象（directory object）并授予对其读写（READ/WRITE）的权限。
    
    例如，使用以下语句：
    
    ```
    CREATE DIRECTORY ADVISOR_RESULTS AS '/tmp';
    GRANT READ ON DIRECTORY ADVISOR_RESULTS TO PUBLIC;
    GRANT WRITE ON DIRECTORY ADVISOR_RESULTS TO PUBLIC;
    ```
    
3.  以 `sh` 身份连接到数据库，然后将脚本保存到文件。
    
    例如，使用以下语句：
    
    ```
    EXECUTE DBMS_ADVISOR.CREATE_FILE(DBMS_ADVISOR.GET_TASK_SCRIPT('MYTASK'),
    'ADVISOR_RESULTS', 'advscript.sql');
    ```
    
4.  使用文本编辑器查看脚本的内容。
    
    以下是由此过程生成的脚本的一个片段：
    
    ```
    Rem  Username:        SH
    Rem  Task:            MYTASK
    Rem  Execution date:
    Rem
    
    Rem
    Rem  Repartitioning table "SH"."SALES"
    Rem
    
    SET SERVEROUTPUT ON
    SET ECHO ON
    
    Rem
    Rem Creating new partitioned table
    Rem
      CREATE TABLE "SH"."SALES1"
       (    "PROD_ID" NUMBER,
            "CUST_ID" NUMBER,
            "TIME_ID" DATE,
            "CHANNEL_ID" NUMBER,
            "PROMO_ID" NUMBER,
            "QUANTITY_SOLD" NUMBER(10,2),
            "AMOUNT_SOLD" NUMBER(10,2)
       ) PCTFREE 5 PCTUSED 40 INITRANS 1 MAXTRANS 255
     NOCOMPRESS  NOLOGGING
      TABLESPACE "EXAMPLE"
    PARTITION BY RANGE ("TIME_ID") INTERVAL( NUMTOYMINTERVAL( 1, 'MONTH')) 
    ( PARTITION VALUES LESS THAN (TO_DATE(' 1998-02-01 00:00:00', 
    'SYYYY-MM-DD HH24:MI:SS', 'NLS_CALENDAR=GREGORIAN')) );
    .
    .
    .
    ```
    
5.  可选：在 SQL\*Plus 中运行该 SQL 脚本。
    
    例如，输入以下命令：
    
    ```
    @/tmp/advscript.sql
    ```
    

> 另请参阅：
> 
> -   有关 `CREATE DIRECTORY` 语法，请参阅 [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF01207)
>     
> -   有关 `GET_TASK_SCRIPT` 函数的更多信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65121)

## 执行 SQL 访问顾问（SQL Access Advisor）快速调优（Quick Tune）

要调优单个 SQL 语句，`DBMS_ADVISOR.QUICK_TUNE` 过程接受一个 `task_name` 和一条 SQL 语句作为输入。

`DBMS_ADVISOR.QUICK_TUNE` 过程会创建任务和工作负载，并执行该任务。`EXECUTE_TASK` 和 `QUICK_TUNE` 产生相同的结果。不过，在调优单个 SQL 语句时，`QUICK_TUNE` 更为简便。

假设

本教程假定以下条件：

-   您要调优单个 SQL 语句。
    
-   您要将任务命名为 `MY_QUICKTUNE_TASK`。
    

创建模板并基于该模板创建任务：

1.  以用户 `sh` 身份将 SQL\*Plus 连接到数据库，然后为 SQL 语句和任务名称初始化 SQL\*Plus 变量。
    
    例如，输入以下命令：
    
    ```
    VARIABLE t_name VARCHAR2(255);
    VARIABLE sq VARCHAR2(4000);
    EXEC :sq := 'SELECT COUNT(*) FROM customers WHERE cust_state_province =''CA''';
    EXECUTE :t_name := 'MY_QUICKTUNE_TASK';
    ```
    
2.  执行快速调优（quick tune）。
    
    例如，以下语句执行 `MY_QUICKTUNE_TASK`：
    
    ```
    EXEC DBMS_ADVISOR.QUICK_TUNE(DBMS_ADVISOR.SQLACCESS_ADVISOR,:t_name,:sq);
    ```
    

> 另请参阅：
> 
> 有关 `QUICK_TUNE` 过程及其参数的更多信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS350)

## 使用 SQL 访问顾问（SQL Access Advisor）：高级任务

本节介绍涉及 SQL 访问顾问（SQL Access Advisor）的高级任务。

### 评估现有访问结构

SQL 访问顾问（SQL Access Advisor）以两种模式运行：问题解决（problem-solving）模式和评估（evaluation）模式。

默认情况下，SQL 访问顾问（SQL Access Advisor）尝试通过寻找索引（index）结构、分区（partition）、物化视图（materialized view）和物化视图日志（materialized view log）的增强方式来解决问题。例如，一次问题解决模式的运行可能建议创建新索引、向物化视图日志（materialized view log）添加新列等。

当您将 `ANALYSIS_SCOPE` 参数设置为 `EVALUATION` 时，SQL 访问顾问（SQL Access Advisor）仅就所提供的工作负载使用了哪些访问结构发表意见。仅评估模式的运行可能只会产生诸如保留索引（index）、保留物化视图（materialized view）之类的建议。评估模式可用于确切查看工作负载使用了哪些索引（index）和物化视图（materialized view）。SQL 访问顾问（SQL Access Advisor）不评估现有基表分区（partitioning）的性能影响。

创建任务并将其设置为评估模式：

1.  以适当的权限将 SQL\*Plus 连接到数据库，然后创建任务。
    
    例如，输入以下语句，其中 `t_name` 是设置为任务名称的 SQL\*Plus 变量：
    
    ```
    EXECUTE DBMS_ADVISOR.EXECUTE_TASK(:t_name);
    ```
    
2.  执行快速调优（quick tune）。
    
    例如，以下语句将之前的任务设置为评估模式：
    
    ```
    EXECUTE DBMS_ADVISOR.SET_TASK_PARAMETER(:t_name,'ANALYSIS_SCOPE','EVALUATION');
    ```
    

> 另请参阅：
> 
> 有关 `SET_TASK_PARAMETER` 过程及其参数的更多信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS350)

### 更新 SQL 访问顾问（SQL Access Advisor）任务属性

您可以使用 `DBMS_ADVISOR.UPDATE_TASK_ATTRIBUTES` 过程设置任务属性。

您可以设置以下属性：

-   更改任务的名称。
    
-   为任务提供描述。
    
-   将任务设置为只读，使其无法被更改。
    
-   将任务设为模板，您可以基于该模板定义其他任务。
    
-   更改任务或任务模板的各种属性。
    

假设

本教程假定以下条件：

-   您要将现有任务 `MYTASK` 的名称更改为 `TUNING1`。
    
-   您要将任务 `TUNING1` 设为只读。
    

更新任务属性：

1.  以用户 `sh` 身份将 SQL\*Plus 连接到数据库，然后更改任务的名称。
    
    例如，使用以下语句：
    
    ```
    EXECUTE DBMS_ADVISOR.UPDATE_TASK_ATTRIBUTES('MYTASK', 'TUNING1');
    ```
    
2.  将任务设置为只读。
    
    例如，使用以下语句：
    
    ```
    EXECUTE DBMS_ADVISOR.UPDATE_TASK_ATTRIBUTES('TUNING1', 
      read_only => 'true');
    ```
    

> 另请参阅：
> 
> -   "[创建和使用 SQL 访问顾问（SQL Access Advisor）任务模板](sql-access-advisor.zh.md)"
>     
> -   有关 `UPDATE_TASK_ATTRIBUTES` 过程及其参数的更多信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS350)