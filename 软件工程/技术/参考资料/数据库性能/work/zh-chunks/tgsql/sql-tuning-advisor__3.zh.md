### 监视 SQL 调优任务

当您在 Cloud Control 中创建 SQL 调优任务时，无需单独的监视步骤。Cloud Control 会自动显示状态页面。

如果您不使用 Cloud Control，则可以通过查询数据字典和动态性能视图来监视当前正在执行的 SQL 调优任务。下表说明了相关的视图。

表 25-3 DBMS\_SQLTUNE.EXECUTE\_TUNING\_TASK 参数

| 视图                    | 说明                                                                                                                                                                                                                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `USER_ADVISOR_TASKS`    | 显示关于当前用户拥有的任务的信息。该视图为每个任务包含一行。每个任务都有一个对所有者唯一的名称。任务名称仅用于信息目的，且不在任何其他命名空间内强制唯一性。                                                                                                                                   |
| `V$ADVISOR_PROGRESS`    | 显示关于顾问执行进度的信息。                                                                                                                                                                                                                                                                     |

假设

本教程假定以下条件：

-   您以用户 `hr` 的身份进行调优，该用户具有 `ADVISOR` 权限。
    
-   您监视在"[执行 SQL 调优任务](sql-tuning-advisor.zh.md)"中执行的 `STA_SPECIFIC_EMP_TASK`。
    

要监视 SQL 调优任务：

1.  使用适当的权限将 SQL\*Plus 连接到数据库，然后确定任务是正在执行还是已完成。
    
    例如，按如下方式查询 `STA_SPECIFIC_EMP_TASK` 的状态：
    
    ```
    SELECT STATUS 
    FROM   USER_ADVISOR_TASKS
    WHERE  TASK_NAME = 'STA_SPECIFIC_EMP_TASK';
    ```
    
    以下输出显示任务已完成：
    
    ```
    STATUS
    -----------
    EXECUTING
    ```
    
2.  确定正在执行的任务的进度。
    
    以下示例查询任务 ID 为 `884` 的任务的状态：
    
    ```
    VARIABLE my_tid NUMBER;  
    EXEC :my_tid := 884
    COL ADVISOR_NAME FORMAT a20
    COL SOFAR FORMAT 999
    COL TOTALWORK FORMAT 999
    
    SELECT TASK_ID, ADVISOR_NAME, SOFAR, TOTALWORK, 
           ROUND(SOFAR/TOTALWORK*100,2) "%_COMPLETE"
    FROM   V$ADVISOR_PROGRESS
    WHERE  TASK_ID = :my_tid;
    ```
    
    示例输出如下所示：
    
    ```
    TASK_ID ADVISOR_NAME         SOFAR TOTALWORK %_COMPLETE
    ---------- -------------------- ----- --------- ----------
           884 SQL Tuning Advisor       1         2         50
    ```
    


> 另请参阅：
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN30327) 以了解 `V$ADVISOR_PROGRESS` 视图

### 显示 SQL 调优任务的结果

要报告调优任务的结果，请使用 `DBMS_SQLTUNE.REPORT_TUNING_TASK` 函数。

该报告包含 SQL 调优顾问（SQL Tuning Advisor）的所有发现和建议。对于每条建议，报告均提供原理说明和收益，以及实施该建议所需的 SQL 语句。

假设

本教程假定以下条件：

-   您希望以用户 `hr` 的身份进行调优，该用户具有 `ADVISOR` 权限。
    
-   您希望访问在"[执行 SQL 调优任务](sql-tuning-advisor.zh.md)"中执行的 `STA_SPECIFIC_EMP_TASK` 的报告。
    

要查看 SQL 调优任务的报告：

1.  使用适当的权限将 SQL\*Plus 连接到数据库，然后运行 `DBMS_SQLTUNE.REPORT_TUNING_TASK` 函数。
    
    例如，您运行以下语句：
    
    ```
    SET LONG 1000
    SET LONGCHUNKSIZE 1000
    SET LINESIZE 100
    SELECT DBMS_SQLTUNE.REPORT_TUNING_TASK( 'STA_SPECIFIC_EMP_TASK' )
    FROM   DUAL;
    ```
    
    截断后的示例输出如下所示：
    
    ```
    DBMS_SQLTUNE.REPORT_TUNING_TASK('STA_SPECIFIC_EMP_TASK')
    ------------------------------------------------------------------------
    GENERAL INFORMATION SECTION
    ------------------------------------------------------------------------
    Tuning Task Name   : STA_SPECIFIC_EMP_TASK
    Tuning Task Owner  : HR
    Workload Type      : Single SQL Statement
    Execution Count    : 11
    Current Execution  : EXEC_1057
    Execution Type     : TUNE SQL
    Scope              : COMPREHENSIVE
    Time Limit(seconds): 300
    Completion Status  : COMPLETED
    Started at         : 04/22/2012 07:35:49
    Completed at       : 04/22/2012 07:35:50
     
    ------------------------------------------------------------------------
    Schema Name: HR
    SQL ID     : dg7nfaj0bdcvk
    SQL Text   : SELECT /*+ ORDERED */ * FROM employees e, locations l,
                 departments d WHERE e.department_id = d.department_id AND
                 l.location_id = d.location_id AND e.employee_id < :bnd
    Bind Variables :
     1 -  (NUMBER):100
     
    ------------------------------------------------------------------------
    FINDINGS SECTION (4 findings)
    -----------------------------------------------
    ```
    
2.  解释结果。
    

> 另请参阅：
> 
> -   "[使用命令行查看自动 SQL 调优报告](sql-tuning-advisor.zh.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68446) 以获取完整的参考信息