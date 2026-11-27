# 8.7 Monitoring Join Group Usage

To determine whether queries are using the join group, you can use either a graphical SQL Monitor report (recommended) or a SQL query that uses the `DBMS_SQLTUNE.REPORT_SQL_MONITOR_XML` function.

"[When a Hash Join Uses Common Dictionary Encodings](optimizing-queries-with-join-groups.md)" explains how to interpret the SQL Monitor output.

Prerequisites

To monitor join groups, you must meet the following prerequisites:

-   A join group must exist.
    
-   The columns referenced by the join group must have been populated after join group creation.
    
-   You must execute a join query that could potentially use the join group.
    

To monitor join group usage:

1.  Log in to the database as a user with the necessary privileges.
    
2.  Create a SQL\*Plus variable to store the SQL ID as follows:
    
    ```
    VAR b_sqlid VARCHAR2(13)
    ```
    
3.  Execute a query that joins on the columns in the join group.
    
4.  Use either following techniques:
    
    -   Graphical SQL Monitor Report
        
        SQL Monitor reports are available in Enterprise Manager. In SQL\*Plus, you can use `DBMS_SQL_MONITOR.REPORT_SQL_MONITOR` to generate a SQL Monitor report as follows:
        
        ```
        SET TRIMSPOOL ON
        SET TRIM ON
        SET PAGES 0
        SET LINESIZE 1000
        SET LONG 1000000
        SET LONGCHUNKSIZE 1000000
        SPOOL /tmp/long_sql.htm
        SELECT DBMS_SQL_MONITOR.REPORT_SQL_MONITOR(
                 sql_id       => :b_sqlid, 
                 report_level => 'ALL', 
                 TYPE         => 'active') 
        FROM   DUAL;
        SPOOL OFF
        ```
        
        Access the report in a browser, and then click the binoculars icon on the hash join to view the join group statistics.
        
    -   Command-Line Query
        
        Use the `DBMS_SQLTUNE.REPORT_SQL_MONITOR_XML` function in a query, as shown in the following example:
        
        ```
        SELECT
          encoding_hj.rowsource_id row_source_id,
            CASE
              WHEN encoding_hj.encodings_observed IS NULL     
              AND encoding_hj.encodings_leveraged IS NOT NULL 
              THEN
                'join group was leveraged on ' || encoding_hj.encodings_leveraged || ' processes'
              ELSE
                'join group was NOT leveraged'
            END columnar_encoding_usage_info
        FROM
          (SELECT DBMS_SQLTUNE.REPORT_SQL_MONITOR_XML(session_id=>-1,sql_id=>:b_sqlid).
                  EXTRACT(q'#//operation[@name='HASH JOIN' and @parent_id]#') xmldata
           FROM   DUAL) hj_operation_data,
          XMLTABLE('/operation'
            PASSING hj_operation_data.xmldata
            COLUMNS
             "ROWSOURCE_ID"        NUMBER PATH '@id',
             "ENCODINGS_LEVERAGED" NUMBER PATH 'rwsstats/stat[@id="9"]',
             "ENCODINGS_OBSERVED"  NUMBER PATH 'rwsstats/stat[@id="10"]') encoding_hj;
        ```
        

## 8.7.1 Monitoring Join Groups Using a SQL Monitor Report: Example

Your goal is to use a graphical SQL Monitor report to determine whether a query leveraged a join group.

In this example, you create a join group on the `prod_id` columns of `sh.products` and `sh.sales` tables, and then join these tables on this column. You grant the `sh` account administrative privileges.

Example 8-3 Monitoring a Join Group Using a SQL Monitor Report

1.  In SQL\*Plus, log in to the database as user `sh`.
    
2.  Create a SQL\*Plus variable to store the SQL ID as follows:
    
    ```
    VAR b_sqlid VARCHAR2(13)
    ```
    
3.  Apply the `INMEMORY` attribute to the `sh.products` and `sh.sales` tables as follows:
    
    ```
    ALTER TABLE sales NO INMEMORY;
    ALTER TABLE products NO INMEMORY;
    
    ALTER TABLE sales INMEMORY MEMCOMPRESS FOR QUERY;
    ALTER TABLE products INMEMORY MEMCOMPRESS FOR QUERY;
    ```
    
4.  Create a join group on `prod_id`:
    
    ```
    CREATE INMEMORY JOIN GROUP jgrp_products_sales (products(prod_id), sales(prod_id));
    ```
    
5.  Scan the tables to populate them in the IM column store:
    
    ```
    SELECT /*+ FULL(s) */ COUNT(*) FROM sales s;
    SELECT /*+ FULL(p) */ COUNT(*) FROM products p;
    ```
    
6.  Execute a query that joins on the `prod_id` column, and then aggregates product sales:
    
    ```
    SELECT /*+ USE_HASH(sales) LEADING(products sales) MONITOR */ products.prod_id, 
           products.prod_category_id, SUM(sales.amount_sold) 
    FROM   products, sales 
    WHERE  products.prod_id = sales.prod_id 
    GROUP BY products.prod_category_id, products.prod_id;
    ```
    
7.  Generate an HTML-based SQL Monitor report by using `DBMS_SQLTUNE.REPORT_SQL_MONITOR`.
    
    For example, create a SQL script with the following contents, and run it in SQL\*Plus:
    
    ```
    SET TRIMSPOOL ON
    SET TRIM ON
    SET PAGES 0
    SET LINESIZE 1000
    SET LONG 1000000
    SET LONGCHUNKSIZE 1000000
    SPOOL /tmp/jg_report.htm
    SELECT DBMS_SQL_MONITOR.REPORT_SQL_MONITOR(
             sql_id       => :b_sqlid, 
             report_level => 'ALL', 
             TYPE         => 'active') 
    FROM   DUAL;
    SPOOL OFF
    ```
    
8.  Open the HTML report in a browser.
    
    The following sample report shows the execution plan for the join. The binoculars in the hash join open a window that shows additional statistics.
    
    Figure 8-4 Monitored SQL Execution Details Page
    
    ![alt=Description of Figure 8-4 follows](.img/inmem_sql_monitor_jg.png)  
    [Description of "Figure 8-4 Monitored SQL Execution Details Page"](img_text/sql_monitor_jg.md)
    
9.  Click the binoculars icon to open a window that shows join group statistics.
    
    The following sample window shows the statistics:
    
    ![alt=Description of other_plan_line_stats.png follows](.img/inmem_other_plan_line_stats.png)  
    [Description of the illustration other\_plan\_line\_stats.png](img_text/other_plan_line_stats.md)
    
    Because `Columnar Encodings Leveraged` is a positive value and `Columnar Encodings Observed` is not present, the join group was leveraged.
    
10.  Optionally, clean up after the example:
     
     ```
     DROP INMEMORY JOIN GROUP jgrp_products_sales;
     ALTER TABLE sales NO INMEMORY;
     ALTER TABLE products NO INMEMORY;
     ```
     

> See Also:
> 
> -   "[When a Hash Join Uses Common Dictionary Encodings](optimizing-queries-with-join-groups.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-DA3BD815-42EE-4CF4-8C59-9C40332D66C5) to learn about the `DBMS_SQLTUNE.REPORT_SQL_MONITOR_XML` function
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-28E2DC75-E157-4C0A-94AB-117C205789B9) to learn about the `V$SESSION` view

## 8.7.2 Monitoring Join Groups from the Command Line: Example

Your goal is to use command-line tools to determine whether a query leveraged a join group.

In this example, you create a join group on the `prod_id` columns of `sh.products` and `sh.sales` tables, and then join these tables on this column. You grant the `sh` account administrative privileges.

Example 8-4 Monitoring a Join Group from the Command Line

1.  Log in to the database as `sh`.
    
2.  Create a SQL\*Plus variable to store the SQL ID as follows:
    
    ```
    VAR b_sqlid VARCHAR2(13)
    ```
    
3.  Apply the `INMEMORY` attribute to the `sh.products` and `sh.sales` tables as follows:
    
    ```
    ALTER TABLE sales NO INMEMORY;
    ALTER TABLE products NO INMEMORY;
    
    ALTER TABLE sales INMEMORY MEMCOMPRESS FOR QUERY;
    ALTER TABLE products INMEMORY MEMCOMPRESS FOR QUERY;
    ```
    
4.  Create a join group on `prod_id`:
    
    ```
    CREATE INMEMORY JOIN GROUP jgrp_products_sales (products(prod_id), sales(prod_id));
    ```
    
5.  Scan the tables to populate them in the IM column store:
    
    ```
    SELECT /*+ FULL(s) */ COUNT(*) FROM sales s;
    SELECT /*+ FULL(p) */ COUNT(*) FROM products p;
    ```
    
6.  Execute a query that joins on the `prod_id` column, and then aggregates product sales:
    
    ```
    SELECT /*+ USE_HASH(sales) LEADING(products sales) MONITOR */ products.prod_id, 
           products.prod_category_id, SUM(sales.amount_sold) 
    FROM   products, sales 
    WHERE  products.prod_id = sales.prod_id 
    GROUP BY products.prod_category_id, products.prod_id;
    ```
    
7.  Obtain the SQL ID of the preceding aggregation query:
    
    ```
    BEGIN
      SELECT PREV_SQL_ID 
        INTO :b_sqlid
      FROM   V$SESSION 
      WHERE  SID=USERENV('SID');
    END;
    ```
    
8.  Use `DBMS_SQLTUNE.REPORT_SQL_MONITOR_XML` to determine whether the database used the join group.
    
    For example, execute the following query:
    
    ```
    COL row_source_id FORMAT 999
    COL columnar_encoding_usage_info FORMAT A40
    
    SELECT
      encoding_hj.rowsource_id row_source_id,
        CASE
          WHEN encoding_hj.encodings_observed IS NULL     
          AND encoding_hj.encodings_leveraged IS NOT NULL 
          THEN
            'join group was leveraged on ' || encoding_hj.encodings_leveraged || ' processes'
          ELSE
            'join group was NOT leveraged'
        END columnar_encoding_usage_info
    FROM
      (SELECT DBMS_SQLTUNE.REPORT_SQL_MONITOR_XML(session_id=>-1,sql_id=>:b_sqlid).
              EXTRACT(q'#//operation[@name='HASH JOIN' and @parent_id]#') xmldata
       FROM   DUAL
      ) hj_operation_data,
      XMLTABLE('/operation'
        PASSING hj_operation_data.xmldata
        COLUMNS
         "ROWSOURCE_ID"       NUMBER PATH '@id',
         "ENCODINGS_LEVERAGED" NUMBER PATH 'rwsstats/stat[@id="9"]',
         "ENCODINGS_OBSERVED"  NUMBER PATH 'rwsstats/stat[@id="10"]'
         ) encoding_hj;
    ```
    
    The following sample output shows that the join group was leveraged in the query:
    
    ```
    ROW_SOURCE_ID COLUMNAR_ENCODING_USAGE_INFO
    ------------- ----------------------------------------
                2 join group was leveraged on 1 processes
    ```
    
9.  Optionally, clean up after the example:
    
    ```
    DROP INMEMORY JOIN GROUP jgrp_products_sales;
    ALTER TABLE sales NO INMEMORY;
    ALTER TABLE products NO INMEMORY;
    ```
    

> See Also:
> 
> -   "[When a Hash Join Uses Common Dictionary Encodings](optimizing-queries-with-join-groups.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-DA3BD815-42EE-4CF4-8C59-9C40332D66C5) to learn about the `DBMS_SQLTUNE.REPORT_SQL_MONITOR_XML` function
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-28E2DC75-E157-4C0A-94AB-117C205789B9) to learn about the `V$SESSION` view
