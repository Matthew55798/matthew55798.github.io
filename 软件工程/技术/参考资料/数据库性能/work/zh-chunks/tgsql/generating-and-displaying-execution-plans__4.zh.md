```

前面的报告显示了以下内容：

-   计划 1 是来自共享 SQL 区的参考计划。该计划未使用这两个索引（两者均不可见），并且无法重现基线计划。
    
-   计划 2 位于基线中，假定 `sales_prod_bix` 不可见且 `products_prod_status_bix` 可见。
    
-   计划 3 位于基线中，假定两个索引均不可见。计划 1 和计划 3 相同。
    
-   计划 4 位于基线中，假定 `sales_prod_bix` 可见且 `products_prod_status_bix` 不可见。
    
-   计划 5 位于基线中，假定两个索引均可见。
    

比较报告显示，计划 1 无法重现该基线中的计划。原因在于，游标中的计划（计划 1）之所以被添加到基线中，是因为执行时没有可用的基线计划，因此数据库对该语句执行了软解析并生成了无索引计划。如果当前游标失效，并且再次执行该查询，那么比较报告将显示游标计划确实重现了基线计划。

> 另请参阅：
> 
> 有关 `DBMS_XPLAN` 包的详细信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-BAD480AA-351A-48FE-A8E7-F0D8EF643EBF)

示例 6-15 比较无法重现的基线

一个典型用例是将基于成本的计划与 SQL 计划基线进行比较。在本示例中，您创建唯一索引。数据库会捕获一个使用此索引的计划基线。然后，您将该索引设为不可见并再次执行查询。由于索引不可见，基线计划无法重现，从而迫使优化器选择不同的计划。基线计划与基于成本的计划之间的比较计划报告将显示两个计划在访问路径上的差异。

1.  以用户 `hr` 身份登录数据库，然后创建计划表：
    
    ```
    CREATE TABLE PLAN_TABLE (
     STATEMENT_ID                VARCHAR2(30),
     PLAN_ID                     NUMBER,
     TIMESTAMP                   DATE,
     REMARKS                     VARCHAR2(4000),
     OPERATION                   VARCHAR2(30),
     OPTIONS                     VARCHAR2(255),
     OBJECT_NODE                 VARCHAR2(128),
     OBJECT_OWNER                VARCHAR2(30),
     OBJECT_NAME                 VARCHAR2(30),
     OBJECT_ALIAS                VARCHAR2(65),
     OBJECT_INSTANCE             NUMBER(38),
     OBJECT_TYPE                 VARCHAR2(30),
     OPTIMIZER                   VARCHAR2(255),
     SEARCH_COLUMNS              NUMBER,
     ID                          NUMBER(38),
     PARENT_ID                   NUMBER(38),
     DEPTH                       NUMBER(38),
     POSITION                    NUMBER(38),
     COST                        NUMBER(38),
     CARDINALITY                 NUMBER(38),
     BYTES                       NUMBER(38),
     OTHER_TAG                   VARCHAR2(255),
     PARTITION_START             VARCHAR2(255),
     PARTITION_STOP              VARCHAR2(255),
     PARTITION_ID                NUMBER(38),
     OTHER                       LONG,
     DISTRIBUTION                VARCHAR2(30),
     CPU_COST                    NUMBER(38),
     IO_COST                     NUMBER(38),
     TEMP_SPACE                  NUMBER(38),
     ACCESS_PREDICATES           VARCHAR2(4000),
     FILTER_PREDICATES           VARCHAR2(4000),
     PROJECTION                  VARCHAR2(4000),
     TIME                        NUMBER(38),
     QBLOCK_NAME                 VARCHAR2(30),
     OTHER_XML                   CLOB);
    ```
    
2.  执行以下 DDL 语句，这些语句将创建名为 `staff` 的表以及基于 `staff.employee_id` 列的索引：
    
    ```
    CREATE TABLE staff AS (SELECT * FROM employees);
    CREATE UNIQUE INDEX staff_employee_id ON staff (employee_id);
    ```
    
3.  执行以下语句，将针对 `staff` 的查询置于 SQL 计划管理的保护之下，然后将索引设为不可见：
    
    ```
    ALTER SESSION SET optimizer_capture_sql_plan_baselines = TRUE;
    SELECT COUNT(*) FROM staff WHERE employee_id = 20;
    -- execute query a second time to create a baseline
    SELECT COUNT(*) FROM staff WHERE employee_id = 20;
    ALTER SESSION SET optimizer_capture_sql_plan_baselines = FALSE;
    ALTER INDEX staff_employee_id INVISIBLE;
    ```
    
4.  解释计划，然后查询计划表（包含示例输出）：
    
    ```
    EXPLAIN PLAN SET STATEMENT_ID='STAFF' FOR SELECT COUNT(*) FROM staff 
      WHERE employee_id = 20;
    SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(FORMAT=>'TYPICAL'));
    
    PLAN_TABLE_OUTPUT
    ------------------------------------------------------------------------
    Plan hash value: 1778552452
    
    ------------------------------------------------------------------------
    | Id  | Operation          | Name  |Rows  |Bytes |Cost (%CPU)|Time     |
    ------------------------------------------------------------------------
    |   0 | SELECT STATEMENT   |       |    1 |    4 |    2   (0)|00:00:01 |
    |   1 |  SORT AGGREGATE    |       |    1 |    4 |           |         |
    |*  2 |   TABLE ACCESS FULL| STAFF |    1 |    4 |    2   (0)|00:00:01 |
    ------------------------------------------------------------------------
    
    Predicate Information (identified by operation id):
    
    PLAN_TABLE_OUTPUT
    ------------------------------------------------------------------------
    
       2 - filter("EMPLOYEE_ID"=20)
    
    Note
    -----
       - dynamic statistics used: dynamic sampling (level=2)
       - Failed to use SQL plan baseline for this statement
    ```
    
    如前面的输出所示，由于索引不可见，优化器选择了全表扫描。由于 SQL 计划基线使用了索引，优化器无法重现该计划。
    
5.  在单独的会话中，以 `SYS` 身份登录，并查询 SQL 计划基线的句柄和计划名称（包含示例输出）：
    
    ```
    SET LINESIZE 120
    COL SQL_HANDLE FORMAT a25
    COL PLAN_NAME FORMAT a35
    
    SELECT DISTINCT SQL_HANDLE,PLAN_NAME,ACCEPTED 
    FROM   DBA_SQL_PLAN_BASELINES 
    WHERE  PARSING_SCHEMA_NAME = 'HR';
    
    SQL_HANDLE                PLAN_NAME                           ACC
    ------------------------- ----------------------------------- ---
    SQL_3fa3b23c5ba1bf60      SQL_PLAN_3z8xk7jdu3gv0b7aa092a      YES
    ```
    
6.  比较计划，指定从上一步骤获得的 SQL 句柄和计划基线名称：
    
    ```
    VAR v_report CLOB
    
    BEGIN
     :v_report := DBMS_XPLAN.COMPARE_PLANS(
       reference_plan    => plan_table_object('HR', 'PLAN_TABLE', 'STAFF'),
       compare_plan_list => plan_object_list (SPM_OBJECT('SQL_3fa3b23c5ba1bf60','SQL_PLAN_3z8xk7jdu3gv0b7aa092a')),
       type              => 'TEXT',
       level             => 'ALL',
       section           => 'ALL');
    END;
    /
    ```
    
7.  查询比较计划报告（包含示例输出）：
    
    ```
    SET LONG 1000000
    SET PAGESIZE 50000
    SET LINESIZE 200
    SELECT :v_report rep FROM DUAL;
    
    REP
    ------------------------------------------------------------------------
    
    COMPARE PLANS REPORT
    ------------------------------------------------------------------------
      Current user           : SYS
      Total number of plans  : 2
      Number of findings     : 1
    ------------------------------------------------------------------------
    
    COMPARISON DETAILS
    ------------------------------------------------------------------------
     Plan Number            : 1 (Reference Plan)
     Plan Found             : Yes
     Plan Source            : Plan Table
     Plan Table Owner       : HR
     Plan Table Name        : PLAN_TABLE
     Statement ID           : STAFF
     Plan ID                : 72
     Plan Database Version  : 19.0.0.0
     Parsing Schema         : "HR"
     SQL Text               : No SQL Text
    
    Plan
    -----------------------------
     Plan Hash Value  : 1766070819
    
    --------------------------------------------------------------------
    | Id | Operation            | Name  |Rows| Bytes | Cost | Time     |
    --------------------------------------------------------------------
    |   0| SELECT STATEMENT     |       |  1 |    13 |    2 | 00:00:01 |
    |   1|   SORT AGGREGATE     |       |  1 |    13 |      |          |
    | * 2|    TABLE ACCESS FULL | STAFF |  1 |    13 |    2 | 00:00:01 |
    --------------------------------------------------------------------
    
    Predicate Information (identified by operation id):
    ------------------------------------------
    * 2 - filter("EMPLOYEE_ID"=20)
    
    Notes
    -----
    - Dynamic sampling used for this statement ( level = 2 )
    - baseline_repro_fail = yes
    
    --------------------------------------------------------------------
     Plan Number            : 2
     Plan Found             : Yes
     Plan Source            : SQL Plan Baseline
     SQL Handle             : SQL_3fa3b23c5ba1bf60
     Plan Name              : SQL_PLAN_3z8xk7jdu3gv0b7aa092a
     Plan Database Version  : 19.0.0.0
     Parsing Schema         : "HR"
     SQL Text               : SELECT COUNT(*) FROM staff WHERE employee_id = 20
    
    Plan
    -----------------------------
    
     Plan Hash Value  : 3081373994
    
    ------------------------------------------------------------------------
    |Id| Operation            | Name            |Rows|Bytes |Cost |Time    |
    ------------------------------------------------------------------------
    | 0| SELECT STATEMENT     |                   | 1 |  13 |   0 |00:00:01|
    | 1|   SORT AGGREGATE     |                   | 1 |  13 |     |        |
    |*2|    INDEX UNIQUE SCAN | STAFF_EMPLOYEE_ID | 1 |  13 |   0 |00:00:01|
    ------------------------------------------------------------------------
    
    Predicate Information (identified by operation id):
    ------------------------------------------
    * 2 - access("EMPLOYEE_ID"=20)
    
    Comparison Results (1):
    -----------------------------
     1. Query block SEL$1, Alias "STAFF"@"SEL$1": Some columns (OPERATION,
    OPTIONS, OBJECT_NAME) do not match between the reference plan (id: 2)
    and the current plan (id: 2)
    ------------------------------------------------------------------------
    ```
