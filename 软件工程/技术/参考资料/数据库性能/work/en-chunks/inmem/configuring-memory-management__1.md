## 6.2.4 Controlling Automatic In-Memory

Use the `INMEMORY_AUTOMATIC_LEVEL` initialization parameter to control Automatic In-Memory.

By default, Automatic In-Memory is set to `OFF`. Enable it by setting `INMEMORY_AUTOMATIC_LEVEL` to either `MEDIUM` or `LOW`.

Prerequisites

To set this parameter with `ALTER SYSTEM`, you must have the `ALTER SYSTEM` privilege.

To change the `INMEMORY_AUTOMATIC_LEVEL` setting:

1.  In SQL\*Plus or SQL Developer, log in to the database as a user with the necessary privileges.
    
2.  Specify `INMEMORY_AUTOMATIC_LEVEL` using the `ALTER SYSTEM` statement.
    
    The following example disables Automatic In-Memory:
    
    ```
    ALTER SYSTEM SET INMEMORY_AUTOMATIC_LEVEL = 'OFF' SCOPE=BOTH;
    ```
    

> See Also:
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN-GUID-707EC2D3-4824-494A-96B3-FBE9F6FD4B89) to learn more about `INMEMORY_AUTOMATIC_LEVEL`

## 6.2.5 Setting the Time Interval for Automatic In-Memory

Use the `DBMS_INMEMORY_ADMIN` package to set the time interval for the usage statistics checked by Automatic In-Memory.

By default, Automatic In-Memory checks usage statistics for the past 31 days. You can change the current setting by supplying the `AIM_STATWINDOW_DAYS` parameter to `DBMS_INMEMORY_ADMIN.AIM_SET_PARAMETER`.

Prerequisites

You must have administrator privileges to execute the `DBMS_INMEMORY_ADMIN.AIM_SET_PARAMETER` and `DBMS_INMEMORY_ADMIN.AIM_GET_PARAMETER` procedures.

Assumptions

You want to set the interval to 7 days.

To change the Automatic In-Memory interval setting:

1.  In SQL\*Plus or SQL Developer, log in to the database as a user with administrative privileges.
    
2.  Optionally, check the current setting of the `aim_statwindow_days` parameter.
    
    The following example calls the `DBMS_INMEMORY_ADMIN.AIM_GET_PARAMETER` procedure:
    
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
    
3.  Change the `aim_statwindow_days` setting with the `DBMS_INMEMORY_ADMIN.AIM_SET_PARAMETER` procedure.
    
    The following code changes the setting to 7 days:
    
    ```
    BEGIN
      DBMS_INMEMORY_ADMIN.AIM_SET_PARAMETER( 
        DBMS_INMEMORY_ADMIN.AIM_STATWINDOW_DAYS, 7);
    END;
    /
    ```
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ARPLS-GUID-74D95DFA-BB53-4B51-BECD-0D5310C95671) to learn more about the `DBMS_INMEMORY_ADMIN.AIM_SET_PARAMETER` and `DBMS_INMEMORY_ADMIN.AIM_GET_PARAMETER` procedures
