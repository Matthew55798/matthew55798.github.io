## 6.2.4 控制自动内存（Automatic In-Memory）

使用 `INMEMORY_AUTOMATIC_LEVEL` 初始化参数控制自动内存（Automatic In-Memory）。

默认情况下，自动内存设置为 `OFF`。将 `INMEMORY_AUTOMATIC_LEVEL` 设置为 `MEDIUM` 或 `LOW` 即可启用自动内存。

先决条件

要使用 `ALTER SYSTEM` 设置此参数，您必须具有 `ALTER SYSTEM` 权限。

要更改 `INMEMORY_AUTOMATIC_LEVEL` 设置：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  使用 `ALTER SYSTEM` 语句指定 `INMEMORY_AUTOMATIC_LEVEL`。
    
    以下示例禁用自动内存：
    
    ```
    ALTER SYSTEM SET INMEMORY_AUTOMATIC_LEVEL = 'OFF' SCOPE=BOTH;
    ```
    

> 另请参阅：
> 
> [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN-GUID-707EC2D3-4824-494A-96B3-FBE9F6FD4B89) 了解有关 `INMEMORY_AUTOMATIC_LEVEL` 的更多信息

## 6.2.5 设置自动内存的时间间隔

使用 `DBMS_INMEMORY_ADMIN` 包设置自动内存所检查的使用情况统计信息的时间间隔。

默认情况下，自动内存会检查过去 31 天的使用情况统计信息。您可以通过向 `DBMS_INMEMORY_ADMIN.AIM_SET_PARAMETER` 提供 `AIM_STATWINDOW_DAYS` 参数来更改当前设置。

先决条件

您必须具有管理员权限才能执行 `DBMS_INMEMORY_ADMIN.AIM_SET_PARAMETER` 和 `DBMS_INMEMORY_ADMIN.AIM_GET_PARAMETER` 过程。

假设

您希望将时间间隔设置为 7 天。

要更改自动内存的时间间隔设置：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有管理员权限的用户身份登录数据库。
    
2.  （可选）检查 `aim_statwindow_days` 参数的当前设置。
    
    以下示例调用 `DBMS_INMEMORY_ADMIN.AIM_GET_PARAMETER` 过程：
    
    ```
    VARIABLE b_interval NUMBER
    
    BEGIN
      DBMS_INMEMORY_ADMIN.AIM_GET_PARAMETER(
        DBMS_INMEMORY_ADMIN.AIM_STATWINDOW_DAYS, :b_interval);
    END;
    /
    
    PRINT b_interval
    
    B_INTERVAL
    -----------------------------
    31
    ```
    
3.  使用 `DBMS_INMEMORY_ADMIN.AIM_SET_PARAMETER` 过程更改 `aim_statwindow_days` 设置。
    
    以下代码将设置更改为 7 天：
    
    ```
    BEGIN
      DBMS_INMEMORY_ADMIN.AIM_SET_PARAMETER( 
        DBMS_INMEMORY_ADMIN.AIM_STATWINDOW_DAYS, 7);
    END;
    /
    ```
    

> 另请参阅：
> 
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ARPLS-GUID-74D95DFA-BB53-4B51-BECD-0D5310C95671) 了解有关 `DBMS_INMEMORY_ADMIN.AIM_SET_PARAMETER` 和 `DBMS_INMEMORY_ADMIN.AIM_GET_PARAMETER` 过程的更多信息
