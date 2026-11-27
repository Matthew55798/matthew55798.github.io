## 管理 SQL 管理库

SQL 管理库（SQL management base）是数据字典的一部分，驻留在 `SYSAUX` 表空间中。它存储语句日志、计划历史、SQL 计划基线和 SQL 配置文件（SQL profiles）。

### 关于管理 SMB

使用 `DBMS_SPM.CONFIGURE` 过程为 SMB 设置配置选项，并维护 SQL 计划基线。

`DBA_SQL_MANAGEMENT_CONFIG` 视图显示 SMB 的当前配置设置。下表说明了 `PARAMETER_NAME` 列中的参数。

表 29-12 DBA\_SQL\_MANAGEMENT\_CONFIG.PARAMETER\_NAME 中的参数

| 参数                                | 说明                                                                                                                                                                                                                                                          |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SPACE_BUDGET_PERCENT`              | SQL 管理库可以使用的 `SYSAUX` 空间的最大百分比。默认值为 10。此限制的允许范围为 1% 至 50%。                                                                                                                                                                      |
| `PLAN_RETENTION_WEEKS`              | 在清除未使用的计划之前将其保留的周数。默认值为 53。                                                                                                                                                                                                           |
| `AUTO_CAPTURE_PARSING_SCHEMA_NAME`  | 一个格式为 `(% LIKE a OR % LIKE b ...) AND (% NOT LIKE c AND % NOT LIKE d ...)` 的列表，它是解析模式名过滤器的内部表示形式。如果不存在解析模式过滤器，则外层合取的一侧将不存在。                                                                                  |
| `AUTO_CAPTURE_MODULE`               | 一个格式为 `(% LIKE a OR % LIKE b ...) AND (% NOT LIKE c AND % NOT LIKE d ...)` 的列表，它是模块过滤器的内部表示形式。如果不存在模块过滤器，则外层合取的一侧将不存在。                                                                                            |
| `AUTO_CAPTURE_ACTION`               | 一个格式为 `(% LIKE a OR % LIKE b ...) AND (% NOT LIKE c AND % NOT LIKE d ...)` 的列表，它是操作过滤器的内部表示形式。如果不存在操作过滤器，则外层合取的一侧将不存在。                                                                                            |
| `AUTO_CAPTURE_SQL_TEXT`             | 一个格式为 `(% LIKE a OR % LIKE b ...) AND (% NOT LIKE c AND % NOT LIKE d ...)` 的列表，它是 SQL 文本过滤器的内部表示形式。如果不存在 SQL 文本过滤器，则外层合取的一侧将不存在。                                                                                  |

> 另请参阅：
>
> -   "[自动初始计划捕获的资格](overview-of-sql-plan-management.zh.md)"
>
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-4E9C3D2A-93B8-49C5-9169-C54A9EB7431C)，了解有关 `DBA_SQL_MANAGEMENT_CONFIG` 的更多信息
>
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-D855D4B9-D071-4BB2-A554-38479867DE76)，了解有关 `DBMS_SPM.CONFIGURE` 的更多信息

### 更改 SMB 的磁盘空间限制

每周运行的后台进程会测量 SMB 占用的总空间。

当超出定义的限制时，该进程会向警报日志写入一条警告。数据库每周生成一次警报，直到提高 SMB 空间限制、增大 `SYSAUX` 表空间的大小，或通过清除 SQL 管理对象（SQL 计划基线或 SQL 配置文件）来减少 SMB 使用的磁盘空间为止。本任务说明如何使用 `DBMS_SPM.CONFIGURE` 过程更改此限制。

假设

本教程假定以下情况：

-   当前 SMB 空间限制为默认值 10%。
    
-   您希望将百分比限制更改为 30%。
    

要更改 SMB 的百分比限制：

1.  使用相应的权限将 SQL\*Plus 连接到数据库，然后查询数据字典以查看当前的空间预算百分比。
    
    例如，执行以下查询（含示例输出）：
    
    ```
    SELECT PARAMETER_NAME, PARAMETER_VALUE AS "%_LIMIT", 
           ( SELECT sum(bytes/1024/1024) FROM DBA_DATA_FILES 
             WHERE TABLESPACE_NAME = 'SYSAUX' ) AS SYSAUX_SIZE_IN_MB,
           PARAMETER_VALUE/100 * 
           ( SELECT sum(bytes/1024/1024) FROM DBA_DATA_FILES 
             WHERE TABLESPACE_NAME = 'SYSAUX' ) AS "CURRENT_LIMIT_IN_MB"
    FROM DBA_SQL_MANAGEMENT_CONFIG
    WHERE PARAMETER_NAME = 'SPACE_BUDGET_PERCENT';
    
    PARAMETER_NAME          %_LIMIT SYSAUX_SIZE_IN_MB CURRENT_LIMIT_IN_MB
    -------------------- ---------- ----------------- -------------------
    SPACE_BUDGET_PERCENT         10          211.4375            21.14375
    ```
    
2.  更改百分比设置。
    
    例如，执行以下命令将设置更改为 30%：
    
    ```
    EXECUTE DBMS_SPM.CONFIGURE('space_budget_percent',30);
    ```
    
3.  查询数据字典以确认更改。
    
    例如，执行以下联接查询（含示例输出）：
    
    ```
    SELECT PARAMETER_NAME, PARAMETER_VALUE AS "%_LIMIT", 
           ( SELECT sum(bytes/1024/1024) FROM DBA_DATA_FILES 
             WHERE TABLESPACE_NAME = 'SYSAUX' ) AS SYSAUX_SIZE_IN_MB,
           PARAMETER_VALUE/100 * 
           ( SELECT sum(bytes/1024/1024) FROM DBA_DATA_FILES 
             WHERE TABLESPACE_NAME = 'SYSAUX' ) AS "CURRENT_LIMIT_IN_MB"
    FROM   DBA_SQL_MANAGEMENT_CONFIG
    WHERE  PARAMETER_NAME = 'SPACE_BUDGET_PERCENT';
    
    PARAMETER_NAME          %_LIMIT SYSAUX_SIZE_IN_MB CURRENT_LIMIT_IN_MB
    -------------------- ---------- ----------------- -------------------
    SPACE_BUDGET_PERCENT         30          211.4375            63.43125
    ```
    

> 另请参阅：
>
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68159)，了解有关 `DBMS_SPM.CONFIGURE` 过程的更多信息

### 更改 SMB 中的计划保留策略

一个每周计划执行的清除任务管理着 SQL 计划管理所使用的磁盘空间。

该任务作为维护窗口中的自动任务运行。数据库会根据该计划存储在 SMB 中的 `LAST_EXECUTED` 时间戳，清除未被使用时间超过计划保留期的计划。默认保留期为 53 周。该期限的范围为 5 至 523 周。

本任务说明如何使用 `DBMS_SPM.CONFIGURE` 过程更改计划保留期。在 Cloud Control 中，可在 SQL 计划基线子页（见 [图 29-1](managing-sql-plan-baselines.zh.md)）设置计划保留策略。

要更改 SMB 的计划保留期：

1.  使用相应的权限将 SQL\*Plus 连接到数据库，然后查询数据字典以查看当前的计划保留期。
    
    例如，执行以下查询（含示例输出）：
    
    ```
    SQL> SELECT PARAMETER_NAME, PARAMETER_VALUE
      2  FROM   DBA_SQL_MANAGEMENT_CONFIG
      3  WHERE  PARAMETER_NAME = 'PLAN_RETENTION_WEEKS';
     
    PARAMETER_NAME                 PARAMETER_VALUE
    ------------------------------ ---------------
    PLAN_RETENTION_WEEKS                        53
    ```
    
2.  更改保留期。
    
    例如，执行 `CONFIGURE` 过程将期限更改为 105 周：
    
    ```
    EXECUTE DBMS_SPM.CONFIGURE('plan_retention_weeks',105);
    ```
    
3.  查询数据字典以确认更改。
    
    例如，执行以下查询：
    
    ```
    SQL> SELECT PARAMETER_NAME, PARAMETER_VALUE
      2  FROM   DBA_SQL_MANAGEMENT_CONFIG
      3  WHERE  PARAMETER_NAME = 'PLAN_RETENTION_WEEKS';
     
    PARAMETER_NAME                 PARAMETER_VALUE
    ------------------------------ ---------------
    PLAN_RETENTION_WEEKS                       105
    ```
    

> 另请参阅：
>
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68159)，了解有关 `CONFIGURE` 过程的更多信息
