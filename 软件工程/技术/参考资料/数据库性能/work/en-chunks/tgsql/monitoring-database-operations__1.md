## Defining a Composite Database Operation

Defining a database operation involves supplying a name and specifying its beginning and end times.

Start a database operation by using the `DBMS_SQL_MONITOR.BEGIN_OPERATION` function, and end it by using the `DBMS_SQL_MONITOR.END_OPERATION` procedure.

To begin the operation in a different session, specify the combination of `session_id` and `serial_num`. The `BEGIN_OPERATION` function returns the database operation execution ID. If `dbop_exec_id` is null, then the database generates a unique value.

A single namespace exists for database operations, which means that name collisions are possible. Oracle recommends the following naming convention: `component_name.subcomponent_name.operation name`. For operations inside the database, Oracle recommends using `ORA` for the component name. For example, a materialized view refresh could be named `ORA.MV.refresh`. An E-Business Suite payroll function could be named `EBIZ.payroll`.

To create a database operation in the current session:

1.  In SQL\*Plus or SQL Developer, log in to the database as a user with the necessary privileges.
    
2.  Start the operation by using `DBMS_SQL_MONITOR.BEGIN_OPERATION`.
    
    This function returns the database operation execution ID. The following example creates the operation named `ORA.sales.agg`, and stores the execution ID in a SQL\*Plus variable:
    
    ```
    VARIABLE exec_id NUMBER; 
    BEGIN 
      :exec_id := DBMS_SQL_MONITOR.BEGIN_OPERATION ( dbop_name => 'ORA.sales.agg' ); 
    END; 
    /
    ```
    
3.  Execute the SQL statements or PL/SQL programs that you want to monitor.
    
4.  End the operation by using `DBMS_SQL_MONITOR.END_OPERATION`.
    
    The following example ends operation `ORA.sales.agg`:
    
    ```
    BEGIN
      DBMS_SQL_MONITOR.END_OPERATION ( dbop_name => 'ORA.sales.agg', dbop_eid => :exec_id );
    END;
    /
    ```
    

Example 21-1 Creating a Database Operation

The following example illustrates how to use the `DBMS_SQL_MONITOR` package to begin and end a database operation in a different session. This example assumes the following:

-   You are an administrator and want to monitor statements in a session started by user `sh`.
    
-   You want to monitor queries of the `sh.sales` table and `sh.customers` table.
    
-   You want these two queries to be monitored as a database operation named `sh_count`.
    

Table 21-3 Creating a Database Operation

| SYSTEM Session                                                                                                                                                                                                                                                                                                                            | SH Session                                                                                                                         | DESCRIPTION                                                                                                                                                        |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| ``` SQL> CONNECT SYSTEM Enter password: ********* Connected. ```                                                                                                                                                                                                                                                                          | n/a                                                                                                                                | Start SQL\*Plus and connect as a user with the administrator privileges.                                                                                           |
| n/a                                                                                                                                                                                                                                                                                                                                       | ``` SQL> CONNECT sh Enter password: ****** Connected. ```                                                                          | In a different terminal, start SQL\*Plus and connect as a user as user `sh`.                                                                                       |
| ``` SELECT SID, SERIAL# FROM   V$SESSION WHERE  USERNAME = 'SH'; SID    SERIAL# ---------- ---------- 121      13397 ```                                                                                                                                                                                                                  | n/a                                                                                                                                | In the `SYSTEM` session, query the session ID and serial number of the `sh` session.                                                                               |
| ``` VARIABLE eid NUMBER BEGIN :eid:=DBMS_SQL_MONITOR.BEGIN_OPERATION ('sh_count', null, null, null, '121', '13397'); END; / PRINT eid EID ---------- 2 ```                                                                                                                                                                                | n/a                                                                                                                                | In the `SYSTEM` session, begin a database operation, specifying the session ID and serial number for the `sh` session.                                             |
| n/a                                                                                                                                                                                                                                                                                                                                       | ``` SELECT count(*) FROM   sh.sales; COUNT(*) ---------- 918843 SELECT COUNT(*) FROM   sh.customers; COUNT(*) ---------- 55500 ``` | In the `sh` session, query the `sales` and `customers` tables. These SQL queries are part of the `sh_count` operation.                                             |
| ``` BEGIN DBMS_SQL_MONITOR.END_OPERATION ('sh_count',:eid); END; / ```                                                                                                                                                                                                                                                                    | n/a                                                                                                                                | End the database operation by specifying the operation name and execution ID.                                                                                      |
| ``` COL DBOP_NAME FORMAT a10 COL STATUS FORMAT a10 COL ID FORMAT 999 SELECT DBOP_NAME, DBOP_EXEC_ID AS ID, STATUS, CPU_TIME, BUFFER_GETS FROM   V$SQL_MONITOR WHERE DBOP_NAME IS NOT NULL ORDER BY DBOP_EXEC_ID; DBOP_NAME  ID     STATUS CPU_TIME GETS ---------- -- ---------- -------- ---- sh_count    1  EXECUTING    24997   65 ``` | n/a                                                                                                                                | Query the metadata for the `sh_count` database operation. The status of the operation is `EXECUTING` because the session has not picked up the new session status. |
| n/a                                                                                                                                                                                                                                                                                                                                       | ``` SELECT SYSDATE FROM DUAL; ```                                                                                                  | To collect changed session information, execute a query that performs a round trip to the database.                                                                |
| ``` COL DBOP_NAME FORMAT a10 COL STATUS FORMAT a10 COL ID FORMAT 999 SELECT DBOP_NAME, DBOP_EXEC_ID AS ID, STATUS, CPU_TIME, BUFFER_GETS FROM   V$SQL_MONITOR WHERE DBOP_NAME IS NOT NULL ORDER BY DBOP_EXEC_ID; DBOP_NAME  ID     STATUS CPU_TIME GETS ---------- -- ---------- -------- ---- sh_count    1       DONE    24997   65 ``` | n/a                                                                                                                                | The status of the operation is now updated to `DONE`.                                                                                                              |

**Related Topics**

-   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-13874A73-369E-42CD-9C43-A12F1B3BDEC6)

## Generating and Accessing SQL Monitor Reports

By default, AWR automatically captures SQL monitoring reports in XML format.

The reports capture only SQL statements that are not executing or queued and have finished execution since the last capture cycle. AWR captures reports only for the most expensive statements according to elapsed execution time. The SQL Monitor retention policy is controlled by the AWR policy. You can change the retention policy using the `DBMS_WORKLOAD_REPOSITORY.MODIFY_SNAPSHOT_SETTINGS` procedure.

The Monitored SQL Executions page in Enterprise Manager Cloud Control (Cloud Control) summarizes the activity for monitored statements. You can use this page to drill down and obtain additional details about particular statements. The Monitored SQL Executions Details page uses data from several views, including the following:

-   `GV$SQL_MONITOR`
    
-   `GV$SQL_PLAN_MONITOR`
    
-   `GV$SQL_MONITOR_SESSTAT`
    
-   `GV$SQL`
    
-   `GV$SQL_PLAN`
    
-   `GV$ACTIVE_SESSION_HISTORY`
    
-   `GV$SESSION_LONGOPS`
    
-   `DBA_HIST_REPORTS`
    
-   `DBA_HIST_REPORTS_DETAILS`
    

> Note:
> 
> Starting in Oracle Database 19c, Oracle Database includes undocumented `V$` views that enable a database user without the `SELECT_CATALOG_ROLE` to see the plans and statistics for simple database operations (individual SQL and PL/SQL statements) executed within the session. A user without `SELECT_CATALOG_ROLE` cannot see SQL execution statistics and details for other users.

Assumptions

This tutorial assumes the following:

-   The user `sh` is executing the following long-running parallel query of the sales made to each customer:
    
    ```
    SELECT c.cust_id, c.cust_last_name, c.cust_first_name, 
           s.prod_id, p.prod_name, s.time_id
    FROM   sales s, customers c, products p
    WHERE  s.cust_id = c.cust_id
    AND    s.prod_id = p.prod_id
    ORDER BY c.cust_id, s.time_id;
    ```
    
-   You want to ensure that the preceding query does not consume excessive resources. While the statement executes, you want to determine basic statistics about the database operation, such as the level of parallelism, the total database time, and number of I/O requests.
    
-   You use Cloud Control to monitor statement execution.
    
    > Note:
    > 
    > To generate the SQL monitor report from the command line, run the `REPORT_SQL_MONITOR` function in the `DBMS_SQLTUNE` package, as in the following sample SQL\*Plus script:
    > 
    > ```
    > VARIABLE my_rept CLOB
    > BEGIN
    >   :my_rept :=DBMS_SQLTUNE.REPORT_SQL_MONITOR();
    > END;
    > /
    > PRINT :my_rept
    > ```
    

To monitor SQL executions:

1.  Access the Monitored SQL Executions page, as described in "[Monitored SQL Executions Page in Cloud Control](monitoring-database-operations.md)".
    
    In the following graphic, the top row shows the parallel query.
    
    ![alt=Description of mon_sql_exec_main.jpg follows](.img/tgsql_mon_sql_exec_main.jpg)  
    [Description of the illustration mon\_sql\_exec\_main.jpg](img_text/mon_sql_exec_main.md)
    
    In this example, the query has been executing for 1.4 minutes.
    
2.  Click the value in the SQL ID column to see details about the statement.
    
    The Monitored SQL Details page appears.
    
    ![alt=Description of mon_sql_exec_details.gif follows](.img/tgsql_mon_sql_exec_details.gif)  
    [Description of the illustration mon\_sql\_exec\_details.gif](img_text/mon_sql_exec_details.md)
    
    The preceding report shows the execution plan and statistics relating to statement execution. For example, the Timeline column shows when each step of the execution plan was active. Times are shown relative to the beginning and end of the statement execution. The Executions column shows how many times an operation was executed.
    
3.  In the Overview section, click the link next to the SQL text.
    
    A message shows the full text of the SQL statement.
    
    ![alt=Description of sql_id_tooltip.gif follows](.img/tgsql_sql_id_tooltip.gif)  
    [Description of the illustration sql\_id\_tooltip.gif](img_text/sql_id_tooltip.md)
    
4.  In the Time & Wait Statistics section, next to Database Time, move the cursor over the largest portion on the bar graph.
    
    A message shows that user I/O is consuming over half of database time.
    
    ![alt=Description of time_stats.gif follows](.img/tgsql_time_stats.gif)  
    [Description of the illustration time\_stats.gif](img_text/time_stats.md)
    
    Database Time measures the amount of time the database has spent working on this SQL statement. This value includes CPU and wait times, such as I/O time. The bar graph is divided into several color-coded portions to highlight CPU resources, user I/O resources, and other resources. You can move the cursor over any portion to view the percentage value of the total.
    
5.  In the Details section, in the IO Requests column, move the cursor over the I/O requests bar to view the percentage value of the total.
    
    A message appears.
    
    ![alt=Description of io_requests.gif follows](.img/tgsql_io_requests.gif)  
    [Description of the illustration io\_requests.gif](img_text/io_requests.md)
    
    In the preceding graphic, the IO Requests message shows the total number of read requests issued by the monitored SQL. The message shows that read requests form 80% of the total I/O requests.
    

> See Also:
> 
> -   Cloud Control Online Help for descriptions of the elements on the Monitored SQL Executions Details page, and for complete descriptions of all statistics in the report.
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-79E97A84-9C27-4A5E-AC0D-C12CB3E748E6) to learn about `V$SQL_MONITOR` and related views for database operations monitoring
>     
> -   [Why Use SQL Monitor](https://www.youtube.com/watch?v=pEC5GdtzpRs) for a video demonstrating useful features of the Monitored SQL Details report

## Monitoring Database Operations: Scenarios

In these scenarios, you report on both simple and composite database operations.

### Reporting on a Simple Database Operation: Scenario

In this scenario, a query is expected to complete in seconds, but is continuing to execute.

In this example, assume that you log in to the database as user `sh`, and then run the following query:

```
SELECT /*+ MONITOR */ s.prod_id, c.cust_last_name FROM sales s, customers c ORDER BY prod_id
```

The query is not completing. Starting in Oracle Database 19c, low-privileged users such as `sh` can generate a SQL Monitor report for simple database operations (individual SQL and PL/SQL statements) in their session. To identify the source of the problem, you use SQL Monitor for diagnosis as follows:

1.  Cancel the query.
    
2.  Obtain a text report by invoking `DBMS_SQL_MONITOR.REPORT_SQL_MONITOR`:
    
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
    
    Partial sample output appears below:
    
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
    
    Because of the formatting, the preceding output is difficult to read. You decide to create an active SQL Monitor report, which is graphical.
    
3.  Create a SQL script containing the following commands:
    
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
    
4.  In SQL\*Plus, run the SQL script that you created in the preceding step.
    
5.  Open the output HTML file in a browser, and then review the report:
    
    ![alt=Description of cartesian.png follows](.img/tgsql_cartesian.png)  
    [Description of the illustration cartesian.png](img_text/cartesian.md)
    
    The cause of the performance problem is shown in Line 2: a Cartesian join. The author of the query inadvertently left off the `WHERE` clause. Instead of returning around 1 million rows as it would for an inner join of `sales` and `customers`, the query returned 50 million rows before it was canceled. Sorting the joined data from the two tables is consuming most of the DB time (Line 1).
    

### Reporting on Composite Database Operation: Scenario

This scenario uses `DBMS_SQL_MONITOR` to define a database operation and generates an active report.

Your goal is to group four queries of tables in the `sh` schema into an operation, and then generate a report.

1.  In SQL\*Plus, log on as an administrative user `SAM`. Begin an operation named `SHOP` (specifying `forced_tracking` to ensure that SQL Monitor tracks the SQL), run four queries, and then end the operation as follows:
    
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
    
2.  To obtain metadata about the operation, including its status and metadata, query `V$SQL_MONITOR` (sample output included):
    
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
    
3.  To obtain metadata about the SQL Monitor report, call `DBMS_SQL_MONITOR.REPORT_SQL_MONITOR` (sample output included):
    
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
    
4.  To generate an active HTML report, pass the name of the operation to `DBMS_SQL_MONITOR.REPORT_SQL_MONITOR`:
    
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
    
    The following graphic shows the active report:
    
    Figure 21-3 SQL Monitor Report
    
    ![alt=Description of Figure 21-3 follows](.img/tgsql_dbopactive.png)  
    [Description of "Figure 21-3 SQL Monitor Report"](img_text/dbopactive.md)
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS74779) to learn more about `DBMS_SQL_MONITOR`
