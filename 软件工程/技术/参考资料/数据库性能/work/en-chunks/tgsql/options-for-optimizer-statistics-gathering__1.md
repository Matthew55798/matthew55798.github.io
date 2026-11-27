### About Dynamic Statistics Levels

The **dynamic statistics level** controls both when the database gathers dynamic statistics, and the size of the sample that the optimizer uses to gather the statistics.

Set the dynamic statistics level using either the `OPTIMIZER_DYNAMIC_SAMPLING` initialization parameter or a statement hint.

> Note:
> 
> Dynamic statistics were called dynamic sampling in releases earlier than Oracle Database 12c Release 1 (12.1).

The following table describes the levels for dynamic statistics. Note the following:

-   If dynamic statistics are enabled, then the database may choose to use dynamic statistics when a SQL statement uses parallel execution.
    
-   If `OPTIMIZER_ADAPTIVE_STATISTICS` is `TRUE`, then the optimizer uses dynamic statistics when relevant SQL plan directives exist. The database maintains the resulting statistics in the SQL plan directives store, making them available to other queries.
    

Table 12-5 Dynamic Statistics Levels

| Level | When the Optimizer Uses Dynamic Statistics                                                                                                                                                                                                                                                                                                                                             | Sample Size (Blocks)     |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| 0     | Do not use dynamic statistics.                                                                                                                                                                                                                                                                                                                                                         | n/a                      |
| 1     | Use dynamic statistics for all tables that do not have statistics, but only if the following criteria are met: -   At least one nonpartitioned table in the query does not have statistics. -   This table has no indexes. -   This table has more blocks than the number of blocks that would be used for dynamic statistics of this table.                                           | 32                       |
| 2     | Use dynamic statistics if at least one table in the statement has no statistics. This is the default value.                                                                                                                                                                                                                                                                            | 64                       |
| 3     | Use dynamic statistics if any of the following conditions is true: -   At least one table in the statement has no statistics. -   The statement has one or more expressions used in the `WHERE` clause predicates, for example, `WHERE SUBSTR(CUSTLASTNAME,1,3)`.                                                                                                                      | 64                       |
| 4     | Use dynamic statistics if any of the following conditions is true: -   At least one table in the statement has no statistics. -   The statement has one or more expressions used in the `WHERE` clause predicates, for example, `WHERE SUBSTR(CUSTLASTNAME,1,3)`. -   The statement uses complex predicates (an `OR` or `AND` operator between multiple predicates on the same table). | 64                       |
| 5     | The criteria are identical to level 4, but the database uses a different sample size.                                                                                                                                                                                                                                                                                                  | 128                      |
| 6     | The criteria are identical to level 4, but the database uses a different sample size.                                                                                                                                                                                                                                                                                                  | 256                      |
| 7     | The criteria are identical to level 4, but the database uses a different sample size.                                                                                                                                                                                                                                                                                                  | 512                      |
| 8     | The criteria are identical to level 4, but the database uses a different sample size.                                                                                                                                                                                                                                                                                                  | 1024                     |
| 9     | The criteria are identical to level 4, but the database uses a different sample size.                                                                                                                                                                                                                                                                                                  | 4086                     |
| 10    | The criteria are identical to level 4, but the database uses a different sample size.                                                                                                                                                                                                                                                                                                  | All blocks               |
| 11    | The database uses adaptive dynamic sampling automatically when the optimizer deems it necessary.                                                                                                                                                                                                                                                                                       | Automatically determined |

> See Also:
> 
> -   "[When the Database Samples Data](optimizer-statistics-concepts.md)"
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10140) to learn about the `OPTIMIZER_DYNAMIC_SAMPLING` initialization parameter

### Setting Dynamic Statistics Levels Manually

Determining a database-level setting that would be beneficial to all SQL statements can be difficult.

When setting the level for dynamic statistics, Oracle recommends setting the `OPTIMIZER_DYNAMIC_SAMPLING` initialization parameter at the session level.

Assumptions

This tutorial assumes the following:

-   You want correct selectivity estimates for the following query, which has `WHERE` clause predicates on two correlated columns:
    
    ```
    SELECT *
      FROM   sh.customers
      WHERE  cust_city='Los Angeles'
      AND    cust_state_province='CA';
    ```
    
-   The preceding query uses serial processing.
    
-   The `sh.customers` table contains 932 rows that meet the conditions in the query.
    
-   You have gathered statistics on the `sh.customers` table.
    
-   You created an index on the `cust_city` and `cust_state_province` columns.
    
-   The `OPTIMIZER_DYNAMIC_SAMPLING` initialization parameter is set to the default level of `2`.
    

To set the dynamic statistics level manually:

1.  In SQL\*Plus or SQL Developer, log in to the database as a user with the necessary privileges.
    
2.  Explain the execution plan as follows:
    
    ```
    EXPLAIN PLAN FOR
      SELECT *
      FROM   sh.customers
      WHERE  cust_city='Los Angeles'
      AND    cust_state_province='CA';
    ```
    
3.  Query the plan as follows:
    
    ```
    SET LINESIZE 130
    SET PAGESIZE 0
    SELECT * 
    FROM   TABLE(DBMS_XPLAN.DISPLAY);
    ```
    
    The output appears below (the example has been reformatted to fit on the page):
    
    ```
    -------------------------------------------------------------------------------
    |Id| Operation                   | Name             |Rows|Bytes|Cost | Time   |
    -------------------------------------------------------------------------------
    | 0| SELECT STATEMENT            |                   | 53| 9593|53(0)|00:00:01|
    | 1|  TABLE ACCESS BY INDEX ROWID|CUSTOMERS          | 53| 9593|53(0)|00:00:01|
    |*2|   INDEX RANGE SCAN          |CUST_CITY_STATE_IND| 53| 9593| 3(0)|00:00:01|
    -------------------------------------------------------------------------------
     
    Predicate Information (identified by operation id):
    ---------------------------------------------------
     
       2 - access("CUST_CITY"='Los Angeles' AND "CUST_STATE_PROVINCE"='CA')
    ```
    
    The columns in the `WHERE` clause have a real-world correlation, but the optimizer is not aware that Los Angeles is in California and assumes both predicates reduce the number of rows returned. Thus, the table contains 932 rows that meet the conditions, but the optimizer estimates 53, as shown in bold.
    
    If the database had used dynamic statistics for this plan, then the `Note` section of the plan output would have indicated this fact. The optimizer did not use dynamic statistics because the statement executed serially, standard statistics exist, and the parameter `OPTIMIZER_DYNAMIC_SAMPLING` is set to the default of `2`.
    
4.  Set the dynamic statistics level to `4` in the session using the following statement:
    
    ```
    ALTER SESSION SET OPTIMIZER_DYNAMIC_SAMPLING=4;
    ```
    
5.  Explain the plan again:
    
    ```
    EXPLAIN PLAN FOR
      SELECT *
      FROM   sh.customers
      WHERE  cust_city='Los Angeles'
      AND    cust_state_province='CA';
    ```
    
    The new plan shows a more accurate estimate of the number of rows, as shown by the value 932 in bold:
    
    ```
    PLAN_TABLE_OUTPUT
    ------------------------------------------------------------------------
    Plan hash value: 2008213504
     
    ------------------------------------------------------------------------
    | Id  | Operation         | Name      |Rows |Bytes |Cost (%CPU)|Time   |
    ------------------------------------------------------------------------
    |   0 | SELECT STATEMENT  |           | 932 | 271K|  406 (1)| 00:00:05 |
    |*  1 |  TABLE ACCESS FULL| CUSTOMERS | 932 | 271K|  406 (1)| 00:00:05 |
    ------------------------------------------------------------------------
     
    Predicate Information (identified by operation id):
    ---------------------------------------------------
     
       1 - filter("CUST_CITY"='Los Angeles' AND "CUST_STATE_PROVINCE"='CA')
     
    Note
    -----
       - dynamic statistics used for this statement (level=4)
    ```
    
    The note at the bottom of the plan indicates that the sampling level is `4`. The additional dynamic statistics made the optimizer aware of the real-world relationship between the `cust_city` and `cust_state_province` columns, thereby enabling it to produce a more accurate estimate for the number of rows: 932 rather than 53.
    

> See Also:
> 
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF50913) to learn about setting sampling levels with the `DYNAMIC_SAMPLING` hint
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10140) to learn about the `OPTIMIZER_DYNAMIC_SAMPLING` initialization parameter

### Disabling Dynamic Statistics

In general, the best practice is not to incur the cost of dynamic statistics for queries whose compile times must be as fast as possible, for example, unrepeated OLTP queries.

To disable dynamic statistics at the session level:

1.  Connect SQL\*Plus to the database with the appropriate privileges.
    
2.  Set the dynamic statistics level to `0`.
    
    For example, run the following statement:
    
    ```
    ALTER SESSION SET OPTIMIZER_DYNAMIC_SAMPLING=0;
    ```
    

> See Also:
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10140) to learn about the `OPTIMIZER_DYNAMIC_SAMPLING` initialization parameter

## Managing SQL Plan Directives

A SQL plan directive is additional information and instructions that the optimizer can use to generate a more optimal plan.

A directive informs the database that the optimizer is misestimate cardinalities of certain types of predicates, and alerts `DBMS_STATS` to gather additional statistics in the future. Thus, directives have an effect on statistics gathering.

The database automatically creates and manages SQL plan directives in the SGA, and then periodically writes them to the data dictionary. If the directives are not used within 53 weeks, then the database automatically purges them.

You can use `DBMS_SPD` procedures and functions to alter, save, drop, and transport directives manually. The following table lists some of the more commonly used procedures and functions.

Table 12-6 DBMS\_SPD Procedures

| Procedure                  | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `FLUSH_SQL_PLAN_DIRECTIVE` | Forces the database to write directives from memory to persistent storage in the `SYSAUX` tablespace.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `DROP_SQL_PLAN_DIRECTIVE`  | Drops a SQL plan directive. If a directive that triggers dynamic sampling is creating unacceptable performance overhead, then you may want to remove it manually. If a SQL plan directive is dropped manually or automatically, then the database can re-create it. To prevent its re-creation, you can use `DBMS_SPM.ALTER_SQL_PLAN_DIRECTIVE` to do the following: -   Disable the directive by setting `ENABLED` to `NO` -   Prevent the directive from being dropped by setting `AUTO_DROP` to `NO` To disable SQL plan directives, set `OPTIMIZER_ADAPTIVE_STATISTICS` to `FALSE`. |

Prerequisites

You must have the Administer SQL Management Object privilege to execute the `DBMS_SPD` APIs.

Assumptions

This tutorial assumes that you want to do the following:

-   Write all directives for the `sh` schema to persistent storage.
    
-   Delete all directives for the `sh` schema.
    

To write and then delete all sh schema plan directives:

1.  In SQL\*Plus or SQL Developer, log in to the database as a user with the necessary privileges.
    
2.  Force the database to write the SQL plan directives to disk.
    
    For example, execute the following `DBMS_SPD` program:
    
    ```
    BEGIN 
      DBMS_SPD.FLUSH_SQL_PLAN_DIRECTIVE;
    END;
    /
    ```
    
3.  Query the data dictionary for information about existing directives in the `sh` schema.
    
    [Example 12-3](options-for-optimizer-statistics-gathering.md) queries the data dictionary for information about the directive.
    
4.  Delete the existing SQL plan directive for the `sh` schema.
    
    The following PL/SQL program unit deletes the SQL plan directive with the ID `1484026771529551585`:
    
    ```
    BEGIN
      DBMS_SPD.DROP_SQL_PLAN_DIRECTIVE ( directive_id => 1484026771529551585 );
    END;
    /
    ```
    

Example 12-3 Display Directives for sh Schema

This example shows SQL plan directives, and the results of SQL plan directive dynamic sampling queries.

```
SELECT TO_CHAR(d.DIRECTIVE_ID) dir_id, o.OWNER, o.OBJECT_NAME, 
       o.SUBOBJECT_NAME col_name, o.OBJECT_TYPE object, d.TYPE, 
       d.STATE, d.REASON
FROM   DBA_SQL_PLAN_DIRECTIVES d, DBA_SQL_PLAN_DIR_OBJECTS o
WHERE  d.DIRECTIVE_ID=o.DIRECTIVE_ID
AND    o.OWNER IN ('SH')
ORDER BY 1,2,3,4,5;
 
DIR_ID              OWN OBJECT_NA COL_NAME   OBJECT  TYPE     STATE      REASON
------------------- --- --------- ---------- ------- -------- ---------- ------------
1484026771529551585  SH CUSTOMERS COUNTRY_ID  COLUMN DYNAMIC_ SUPERSEDED SINGLE TABLE  
                                                     SAMPLING            CARDINALITY 
                                                                         MISESTIMATE
1484026771529551585  SH CUSTOMERS CUST_STATE_ COLUMN DYNAMIC_ SUPERSEDED SINGLE TABLE
                                  PROVINCE           SAMPLING            CARDINALITY 
                                                                         MISESTIMATE
1484026771529551585  SH CUSTOMERS              TABLE DYNAMIC_ SUPERSEDED SINGLE TABLE 
                                                     SAMPLING            CARDINALITY 
                                                                         MISESTIMATE
9781501826140511330  SH dyg4msnst5           SQL STA DYNAMIC_     USABLE VERIFY
                                             TEMENT  SAMPLING            CARDINALITY 
                                                     _RESULT             ESTIMATE
9872337207064898539  SH TIMES                  TABLE DYNAMIC_     USABLE VERIFY
                                                     SAMPLING            CARDINALITY 
                                                     _RESULT             ESTIMATE
9781501826140511330  SH 2nk1v0fdx0           SQL STA DYNAMIC_     USABLE VERIFY
                                             TEMENT  SAMPLING            CARDINALITY 
                                                     _RESULT             ESTIMATE
```

> See Also:
> 
> -   "[SQL Plan Directives](optimizer-statistics-concepts.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS73856) for complete syntax and semantics for the `DBMS_SPD` package.
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23823) to learn about `DBA_SQL_PLAN_DIRECTIVES`
