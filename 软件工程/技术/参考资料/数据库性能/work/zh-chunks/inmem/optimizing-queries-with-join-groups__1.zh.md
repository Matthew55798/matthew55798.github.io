# 8.7 监视连接组（join group）的使用情况

要确定查询是否使用了连接组，可以使用图形化的 SQL Monitor 报告（推荐），也可以使用调用 `DBMS_SQLTUNE.REPORT_SQL_MONITOR_XML` 函数的 SQL 查询。

“[当哈希连接使用公共字典编码时](optimizing-queries-with-join-groups.zh.md)”介绍了如何解读 SQL Monitor 输出。

前提条件

要监视连接组，必须满足以下前提条件：

-   必须存在一个连接组。
    
-   连接组引用的列必须在创建连接组之后已填充（populate）。
    
-   必须执行一个可能使用该连接组的连接查询。
    

要监视连接组的使用情况：

1.  以具有必要权限的用户身份登录数据库。
    
2.  按如下所示创建用于存储 SQL ID 的 SQL\*Plus 变量：
    
    ```
    VAR b_sqlid VARCHAR2(13)
    ```
    
3.  执行一个针对连接组中的列进行连接的查询。
    
4.  使用以下任一方法：
    
    -   图形化 SQL Monitor 报告
        
        SQL Monitor 报告可在 Enterprise Manager 中使用。在 SQL\*Plus 中，可以使用 `DBMS_SQL_MONITOR.REPORT_SQL_MONITOR` 按如下所示生成 SQL Monitor 报告：
        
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
        
        在浏览器中访问该报告，然后点击哈希连接上的双筒望远镜图标，查看连接组统计信息。
        
    -   命令行查询
        
        在查询中使用 `DBMS_SQLTUNE.REPORT_SQL_MONITOR_XML` 函数，如下例所示：
        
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
        

## 8.7.1 使用 SQL Monitor 报告监视连接组：示例

本例的目标是使用图形化 SQL Monitor 报告来确定查询是否利用了连接组。

在本示例中，您将在 `sh.products` 和 `sh.sales` 表的 `prod_id` 列上创建连接组，然后基于该列连接这两个表。您需要为 `sh` 账户授予管理权限。

示例 8-3 使用 SQL Monitor 报告监视连接组

1.  在 SQL\*Plus 中以用户 `sh` 身份登录数据库。
    
2.  按如下所示创建用于存储 SQL ID 的 SQL\*Plus 变量：
    
    ```
    VAR b_sqlid VARCHAR2(13)
    ```
    
3.  按如下所示对 `sh.products` 和 `sh.sales` 表应用 `INMEMORY` 属性：
    
    ```
    ALTER TABLE sales NO INMEMORY;
    ALTER TABLE products NO INMEMORY;
    
    ALTER TABLE sales INMEMORY MEMCOMPRESS FOR QUERY;
    ALTER TABLE products INMEMORY MEMCOMPRESS FOR QUERY;
    ```
    
4.  在 `prod_id` 上创建连接组：
    
    ```
    CREATE INMEMORY JOIN GROUP jgrp_products_sales (products(prod_id), sales(prod_id));
    ```
    
5.  扫描这些表以将其填充到 IM 列存储（IM column store）中：
    
    ```
    SELECT /*+ FULL(s) */ COUNT(*) FROM sales s;
    SELECT /*+ FULL(p) */ COUNT(*) FROM products p;
    ```
    
6.  执行一个基于 `prod_id` 列进行连接并汇总产品销售情况的查询：
    
    ```
    SELECT /*+ USE_HASH(sales) LEADING(products sales) MONITOR */ products.prod_id, 
           products.prod_category_id, SUM(sales.amount_sold) 
    FROM   products, sales 
    WHERE  products.prod_id = sales.prod_id 
    GROUP BY products.prod_category_id, products.prod_id;
    ```
    
7.  使用 `DBMS_SQLTUNE.REPORT_SQL_MONITOR` 生成基于 HTML 的 SQL Monitor 报告。
    
    例如，创建包含以下内容的 SQL 脚本，并在 SQL\*Plus 中运行它：
    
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
    
8.  在浏览器中打开 HTML 报告。
    
    下面的示例报告显示了该连接的执行计划（execution plan）。哈希连接中的双筒望远镜图标会打开一个显示其他统计信息的窗口。
    
    图 8-4 受监视的 SQL 执行详细信息页面
    
    ![alt=图 8-4 的说明如下](.img/inmem_sql_monitor_jg.png)  
    [关于“图 8-4 受监视的 SQL 执行详细信息页面”的说明](img_text/sql_monitor_jg.zh.md)
    
9.  点击双筒望远镜图标，打开一个显示连接组统计信息的窗口。
    
    下面的示例窗口显示了这些统计信息：
    
    ![alt=other_plan_line_stats.png 的说明如下](.img/inmem_other_plan_line_stats.png)  
    [插图 other\_plan\_line\_stats.png 的说明](img_text/other_plan_line_stats.zh.md)
    
    由于“Columnar Encodings Leveraged”（利用的列编码）为正值，且不存在“Columnar Encodings Observed”（观察到的列编码），因此连接组已被利用。
    
10.  （可选）在示例结束后进行清理：
     
     ```
     DROP INMEMORY JOIN GROUP jgrp_products_sales;
     ALTER TABLE sales NO INMEMORY;
     ALTER TABLE products NO INMEMORY;
     ```
     

> 另请参阅：
> 
> -   “[当哈希连接使用公共字典编码时](optimizing-queries-with-join-groups.zh.md)”
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-DA3BD815-42EE-4CF4-8C59-9C40332D66C5) 以了解 `DBMS_SQLTUNE.REPORT_SQL_MONITOR_XML` 函数
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-28E2DC75-E157-4C0A-94AB-117C205789B9) 以了解 `V$SESSION` 视图

## 8.7.2 从命令行监视连接组：示例

本例的目标是使用命令行工具来确定查询是否利用了连接组。

在本示例中，您将在 `sh.products` 和 `sh.sales` 表的 `prod_id` 列上创建连接组，然后基于该列连接这两个表。您需要为 `sh` 账户授予管理权限。

示例 8-4 从命令行监视连接组

1.  以 `sh` 身份登录数据库。
    
2.  按如下所示创建用于存储 SQL ID 的 SQL\*Plus 变量：
    
    ```
    VAR b_sqlid VARCHAR2(13)
    ```
    
3.  按如下所示对 `sh.products` 和 `sh.sales` 表应用 `INMEMORY` 属性：
    
    ```
    ALTER TABLE sales NO INMEMORY;
    ALTER TABLE products NO INMEMORY;
    
    ALTER TABLE sales INMEMORY MEMCOMPRESS FOR QUERY;
    ALTER TABLE products INMEMORY MEMCOMPRESS FOR QUERY;
    ```
    
4.  在 `prod_id` 上创建连接组：
    
    ```
    CREATE INMEMORY JOIN GROUP jgrp_products_sales (products(prod_id), sales(prod_id));
    ```
    
5.  扫描这些表以将其填充到 IM 列存储中：
    
    ```
    SELECT /*+ FULL(s) */ COUNT(*) FROM sales s;
    SELECT /*+ FULL(p) */ COUNT(*) FROM products p;
    ```
    
6.  执行一个基于 `prod_id` 列进行连接并汇总产品销售情况的查询：
    
    ```
    SELECT /*+ USE_HASH(sales) LEADING(products sales) MONITOR */ products.prod_id, 
           products.prod_category_id, SUM(sales.amount_sold) 
    FROM   products, sales 
    WHERE  products.prod_id = sales.prod_id 
    GROUP BY products.prod_category_id, products.prod_id;
    ```
    
7.  获取上述聚合查询的 SQL ID：
    
    ```
    BEGIN
      SELECT PREV_SQL_ID 
        INTO :b_sqlid
      FROM   V$SESSION 
      WHERE  SID=USERENV('SID');
    END;
    ```
    
8.  使用 `DBMS_SQLTUNE.REPORT_SQL_MONITOR_XML` 来确定数据库是否使用了该连接组。
    
    例如，执行以下查询：
    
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
    
    以下示例输出显示该查询利用了连接组：
    
    ```
    ROW_SOURCE_ID COLUMNAR_ENCODING_USAGE_INFO
    ------------- ----------------------------------------
                2 join group was leveraged on 1 processes
    ```
    
9.  （可选）在示例结束后进行清理：
    
    ```
    DROP INMEMORY JOIN GROUP jgrp_products_sales;
    ALTER TABLE sales NO INMEMORY;
    ALTER TABLE products NO INMEMORY;
    ```
    

> 另请参阅：
> 
> -   “[当哈希连接使用公共字典编码时](optimizing-queries-with-join-groups.zh.md)”
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-DA3BD815-42EE-4CF4-8C59-9C40332D66C5) 以了解 `DBMS_SQLTUNE.REPORT_SQL_MONITOR_XML` 函数
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-28E2DC75-E157-4C0A-94AB-117C205789B9) 以了解 `V$SESSION` 视图
