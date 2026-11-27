### Dropping a Column Group

Use the `DBMS_STATS.DROP_EXTENDED_STATS` function to delete a column group from a table.

Assumptions

This tutorial assumes the following:

-   You created a column group for the `cust_state_province` and `country_id` columns in the `customers` table in `sh` schema.
    
-   You want to drop the column group.
    

To drop a column group:

1.  Start SQL\*Plus and connect to the database as the `sh` user.
    
2.  Drop the column group.
    
    For example, the following PL/SQL program deletes a column group from the `customers` table:
    
    ```
    BEGIN
      DBMS_STATS.DROP_EXTENDED_STATS( 'sh', 'customers', 
                                      '(cust_state_province, country_id)' );
    END;
    /
    ```
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS059) to learn about the `DBMS_STATS.DROP_EXTENDED_STATS` function

## Managing Expression Statistics

The type of extended statistics known as **expression statistics** improve optimizer estimates when a `WHERE` clause has predicates that use expressions.

### About Expression Statistics

For an **expression** in the form `(function(col)=constant)` applied to a `WHERE` clause column, the optimizer does not know how this function affects predicate cardinality unless a function-based index exists. However, you can gather expression statistics on the expression`(function(col)` itself.

The following graphic shows the optimizer using statistics to generate a plan for a query that uses a function. The top shows the optimizer checking statistics for the column. The bottom shows the optimizer checking statistics corresponding to the expression used in the query. The expression statistics yield more accurate estimates.

Figure 14-2 Expression Statistics

![alt=Description of Figure 14-2 follows](.img/tgsql_tgsql_vm_068.png)  
[Description of "Figure 14-2 Expression Statistics"](img_text/tgsql_vm_068.md)

As shown in [Figure 14-2](managing-extended-statistics.md), when expression statistics are not available, the optimizer can produce suboptimal plans.

> See Also:
> 
> [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF51173) to learn about SQL functions

#### When Expression Statistics Are Useful: Example

The following query of the `sh.customers` table shows that 3341 customers are in the state of California:

```
sys@PROD> SELECT COUNT(*) FROM sh.customers WHERE cust_state_province='CA';
 
  COUNT(*)
----------
      3341
```

Consider the plan for the same query with the `LOWER()` function applied:

```
sys@PROD> EXPLAIN PLAN FOR
  2  SELECT * FROM sh.customers WHERE LOWER(cust_state_province)='ca';
Explained.

sys@PROD> select * from table(dbms_xplan.display);

PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------
Plan hash value: 2008213504

---------------------------------------------------------------------------
|Id | Operation         | Name      | Rows | Bytes | Cost (%CPU)| Time    |
---------------------------------------------------------------------------
| 0 | SELECT STATEMENT  |           |  555 |  108K |  406   (1)| 00:00:05 |
|*1 |  TABLE ACCESS FULL| CUSTOMERS |  555 |  108K |  406   (1)| 00:00:05 |
---------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------

   1 - filter(LOWER("CUST_STATE_PROVINCE")='ca')
```

Because no expression statistics exist for `LOWER(cust_state_province)='ca'`, the optimizer estimate is significantly off. You can use `DBMS_STATS` procedures to correct these estimates.

### Creating Expression Statistics

You can use `DBMS_STATS` to create statistics for a user-specified expression.

You can use either of the following program units:

-   `GATHER_TABLE_STATS` procedure
    
-   `CREATE_EXTENDED_STATISTICS` function followed by the `GATHER_TABLE_STATS` procedure
    

Assumptions

This tutorial assumes the following:

-   Selectivity estimates are inaccurate for queries of `sh.customers` that use the `UPPER(cust_state_province)` function.
    
-   You want to gather statistics on the `UPPER(cust_state_province)` expression.
    

To create expression statistics:

1.  Start SQL\*Plus and connect to the database as the `sh` user.
    
2.  Gather table statistics.
    
    For example, run the following command, specifying the function in the `method_opt` argument:
    
    ```
    BEGIN
      DBMS_STATS.GATHER_TABLE_STATS( 
        'sh'
    ,   'customers'
    ,   method_opt => 'FOR ALL COLUMNS SIZE SKEWONLY ' || 
                      'FOR COLUMNS (LOWER(cust_state_province)) SIZE SKEWONLY' 
    );
    END;
    ```
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-CA6A56B9-0540-45E9-B1D7-D78769B7714C) to learn about the `DBMS_STATS.GATHER_TABLE_STATS` procedure

### Displaying Expression Statistics

To obtain information about expression statistics, use the database view `DBA_STAT_EXTENSIONS` and the `DBMS_STATS.SHOW_EXTENDED_STATS_NAME` function.

You can also use views to obtain information such as the number of distinct values, and whether the column group has a histogram.

Assumptions

This tutorial assumes the following:

-   You created extended statistics for the `LOWER(cust_state_province)` expression.
    
-   You want to determine the column group name, the number of distinct values, and whether a histogram has been created for a column group.
    

To monitor expression statistics:

1.  Start SQL\*Plus and connect to the database as the `sh` user.
    
2.  Query the name and definition of the statistics extension.
    
    For example, run the following query:
    
    ```
    COL EXTENSION_NAME FORMAT a30
    COL EXTENSION FORMAT a35
    
    SELECT EXTENSION_NAME, EXTENSION
    FROM   USER_STAT_EXTENSIONS
    WHERE  TABLE_NAME='CUSTOMERS';
    ```
    
    Sample output appears as follows:
    
    ```
    EXTENSION_NAME                 EXTENSION
    ------------------------------ ------------------------------
    SYS_STUBPHJSBRKOIK9O2YV3W8HOUE (LOWER("CUST_STATE_PROVINCE"))
    ```
    
3.  Query the number of distinct values and find whether a histogram has been created for the expression.
    
    For example, run the following query:
    
    ```
    SELECT e.EXTENSION expression, t.NUM_DISTINCT, t.HISTOGRAM
    FROM   USER_STAT_EXTENSIONS e, USER_TAB_COL_STATISTICS t
    WHERE  e.EXTENSION_NAME=t.COLUMN_NAME
    AND    e.TABLE_NAME=t.TABLE_NAME
    AND    t.TABLE_NAME='CUSTOMERS';
    
    EXPRESSION                            NUM_DISTINCT        HISTOGRAM
    -------------------------------------------------------------------
    (LOWER("CUST_STATE_PROVINCE"))        145                 FREQUENCY
    ```
    

> See Also:
> 
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-45029036-3FFC-4B7E-BFDC-A624D42C0988) to learn about the `DBMS_STATS.SHOW_EXTENDED_STATS_NAME` procedure
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-1677F9C2-1EC4-4FA5-876D-2F6B5EAB6CC6) to learn about the `DBA_STAT_EXTENSIONS` view

### Dropping Expression Statistics

To delete a column group from a table, use the `DBMS_STATS.DROP_EXTENDED_STATS` function.

Assumptions

This tutorial assumes the following:

-   You created extended statistics for the `LOWER(cust_state_province)` expression.
    
-   You want to drop the expression statistics.
    

To drop expression statistics:

1.  Start SQL\*Plus and connect to the database as the `sh` user.
    
2.  Drop the column group.
    
    For example, the following PL/SQL program deletes a column group from the `customers` table:
    
    ```
    BEGIN
      DBMS_STATS.DROP_EXTENDED_STATS(
        'sh'
    ,   'customers'
    ,   '(LOWER(cust_state_province))'
    );
    END;
    /
    ```
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-64714B2B-E5CE-4C10-9F1E-25A9F254F6B1) to learn about the `DBMS_STATS.DROP_EXTENDED_STATS` procedure
