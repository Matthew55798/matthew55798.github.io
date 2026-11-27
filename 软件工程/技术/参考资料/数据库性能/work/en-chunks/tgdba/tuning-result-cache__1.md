### Read Consistency Requirements

For a snapshot to be reusable, it must have read consistency. For a result set to be eligible for caching, at least one of the following conditions must be true:

-   The read-consistent snapshot used to build the result must retrieve the most current, committed state of the data.
    
-   The query points to an explicit point in time using flashback query.
    

If the current session has an active transaction referencing objects in a query, then the results from this query are not eligible for caching.

### Query Parameter Requirements

Cache results can be reused if they are parameterized with variable values when queries are equivalent and the parameter values are the same. Different values or bind variable names may cause cache misses. Results are parameterized if any of the following constructs are used in the query:

-   Bind variables
    
-   The SQL functions `DBTIMEZONE`, `SESSIONTIMEZONE`, `USERENV/SYS_CONTEXT` (with constant variables), `UID`, and `USER`
    
-   NLS parameters
    

### Restrictions for the Result Cache

Results cannot be cached when the following objects or functions are in a query:

-   Temporary tables and tables in the `SYS` or `SYSTEM` schemas
    
-   Sequence `CURRVAL` and `NEXTVAL` pseudo columns
    
-   SQL functions `CURRENT_DATE`, `CURRENT_TIMESTAMP`, `LOCAL_TIMESTAMP`, `USERENV/SYS_CONTEXT` (with non-constant variables), `SYS_GUID`, `SYSDATE`, and `SYSTIMESTAMP`
    

The client result cache has additional restrictions for result caching.

> Note:
> 
> Result cache does not work on an Active Data Guard standby database opened in read-only mode.

> See Also:
> 
> [Oracle Call Interface Programmer's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=LNOCI10103) for information about additional restrictions for the client result cache

# Specifying Queries for Result Caching

This section describes how to specify queries for result caching and contains the following topics:

-   [Using SQL Result Cache Hints](tuning-result-cache.md)
    
-   [Using Result Cache Table Annotations](tuning-result-cache.md)
    

## Using SQL Result Cache Hints

Use result cache hints at the application level to control caching behavior. The SQL result cache hints take precedence over the result cache mode and result cache table annotations.

This section describes how to use SQL result cache hints and contains the following topics:

-   [Using the RESULT\_CACHE Hint](tuning-result-cache.md)
    
-   [Using the NO\_RESULT\_CACHE Hint](tuning-result-cache.md)
    
-   [Using the RESULT\_CACHE Hint in Views](tuning-result-cache.md)
    

> See Also:
> 
> [Oracle Database SQL Language Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=SQLRF-GUID-06C047B1-133B-4211-9949-5FE9C0659D44) for information about the `RESULT_CACHE` and `NO_RESULT_CACHE` hints

### Using the RESULT\_CACHE Hint

When the result cache mode is `MANUAL`, the `/*+ RESULT_CACHE */` hint instructs the database to cache the results of a query block and to use the cached results in future executions.

[Example 15-3](tuning-result-cache.md) shows a query that uses the `RESULT_CACHE` hint.

Example 15-3 Using the RESULT\_CACHE Hint

```
SELECT /*+ RESULT_CACHE */ prod_id, SUM(amount_sold)
  FROM sales 
 GROUP BY prod_id
 ORDER BY prod_id;
```

In this example, the query instructs the database to cache rows for a query of the `sales` table.

### Using the NO\_RESULT\_CACHE Hint

The `/*+ NO_RESULT_CACHE */` hint instructs the database not to cache the results in either the server or client result caches.

[Example 15-4](tuning-result-cache.md) shows a query that uses the `NO_RESULT_CACHE` hint.

Example 15-4 Using the NO\_RESULT\_CACHE Hint

```
SELECT /*+ NO_RESULT_CACHE */ prod_id, SUM(amount_sold) 
  FROM sales 
 GROUP BY prod_id
 ORDER BY prod_id;
```

In this example, the query instructs the database not to cache rows for a query of the `sales` table.

### Using the RESULT\_CACHE Hint in Views

The `RESULT_CACHE` hint applies only to the query block in which the hint is specified. If the hint is specified only in a view, then only these results are cached. View caching has the following characteristics:

-   The view must be one of the following types:
    
    -   A standard view (a view created with the `CREATE ... VIEW` statement)
        
    -   An inline view specified in the `FROM` clause of a `SELECT` statement
        
    -   An inline view created with the `WITH` clause
        
-   The result of a view query with a correlated column (a reference to an outer query block) cannot be cached.
    
-   Query results are stored in the server result cache, not the client result cache.
    
-   A caching view is not merged into its outer (or referring) query block.
    
    Adding the `RESULT_CACHE` hint to inline views disables optimizations between the outer query and inline view to maximize reusability of the cached result.
    

The following example shows a query of the inline view `view1`.

```
SELECT *
  FROM ( SELECT /*+ RESULT_CACHE */ department_id, manager_id, count(*) count
           FROM hr.employees 
          GROUP BY department_id, manager_id ) view1
 WHERE department_id = 30;
```

In this example, the `SELECT` statement from `view1` is the outer block, whereas the `SELECT` statement from `employees` is the inner block. Because the `RESULT_CACHE` hint is specified only in the inner block, the results of the inner query are stored in the server result cache, but the results of the outer query are not cached.

Assume that the same session run a query of the view `view2` as shown in the following example.

```
WITH view2 AS
( SELECT /*+ RESULT_CACHE */ department_id, manager_id, count(*) count
    FROM hr.employees 
   GROUP BY department_id, manager_id ) 
SELECT *
  FROM view2 
 WHERE count BETWEEN 1 and 5;
```

In this example, because the `RESULT_CACHE` hint is specified only in the query block in the `WITH` clause, the results of the `employees` query are eligible to be cached. Because these results are cached from the query in the first example, the `SELECT` statement in the `WITH` clause in the second example can retrieve the cached rows.

## Using Result Cache Table Annotations

You can also use table annotations to control result caching. Table annotations affect the entire query, not query segments. The primary benefit of using table annotations is avoiding the necessity of adding result cache hints to queries at the application level. Because a table annotation has a lower precedence than a SQL result cache hint, you can override table and session settings by using hints at the query level.

[Table 15-4](tuning-result-cache.md) describes the valid values for the `RESULT_CACHE` table annotation.

Table 15-4 Values for the RESULT\_CACHE Table Annotation

| Value     | Description                                                                                                                                                                                                                                                                  |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DEFAULT` | If at least one table in a query is set to `DEFAULT`, then result caching is not enabled at the table level for this query, unless if the `RESULT_CACHE_MODE` initialization parameter is set to `FORCE` or the `RESULT_CACHE` hint is specified. This is the default value. |
| `FORCE`   | If all the tables of a query are marked as `FORCE`, then the query result is considered for caching. The table annotation `FORCE` takes precedence over the `RESULT_CACHE_MODE` parameter value of `MANUAL` set at the session level.                                        |

This section describes how to use the `RESULT_CACHE` table annotations and contains the following topics:

-   [Using the DEFAULT Table Annotation](tuning-result-cache.md)
    
-   [Using the FORCE Table Annotation](tuning-result-cache.md)
    

### Using the DEFAULT Table Annotation

The `DEFAULT` table annotation prevents the database from caching results at the table level.

[Example 15-5](tuning-result-cache.md) shows a `CREATE` `TABLE` statement that uses the `DEFAULT` table annotation to create a table `sales` and a query of this table.

Example 15-5 Using the DEFAULT Table Annotation

```
CREATE TABLE sales (...) RESULT_CACHE (MODE DEFAULT);

SELECT prod_id, SUM(amount_sold)
  FROM sales 
 GROUP BY prod_id 
 ORDER BY prod_id;
```

In this example, the `sales` table is created with a table annotation that disables result caching. The example also shows a query of the `sales` table, whose results are not considered for caching because of the table annotation.

> See Also:
> 
> [Oracle Database SQL Language Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=SQLRF01402) for information about the `CREATE` `TABLE` statement and its syntax

### Using the FORCE Table Annotation

The FORCE table annotation forces the database to cache results at the table level.

Using the `sales` table created in [Example 15-5](tuning-result-cache.md), assume that you decide to force result caching for this table, you can do so by using the `FORCE` table annotation.

[Example 15-6](tuning-result-cache.md) shows an `ALTER` `TABLE` statement that uses the `FORCE` table annotation on the `sales` table.

Example 15-6 Using the FORCE Table Annotation

```
ALTER TABLE sales RESULT_CACHE (MODE FORCE);

SELECT prod_id, SUM(amount_sold)
  FROM sales 
 GROUP BY prod_id 
HAVING prod_id=136;

SELECT /*+ NO_RESULT_CACHE */ * 
  FROM sales
 ORDER BY time_id DESC;
```

This example includes two queries of the `sales` table. The first query, which is frequently used and returns few rows, is eligible for caching because of the table annotation. The second query, which is a one-time query that returns many rows, uses a hint to prevent result caching.

# Monitoring the Result Cache

To view information about the server and client result caches, query the relevant database views and tables.

[Table 15-5](tuning-result-cache.md) describes the most useful views and tables for monitoring the result cache.

Table 15-5 Views and Tables with Information About the Result Cache

| View/Table                                | Description                                                                                                                                                                                                                                                                                                                                                                             |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `V$RESULT_CACHE_STATISTICS`               | Lists various server result cache settings and memory usage statistics.                                                                                                                                                                                                                                                                                                                 |
| `V$RESULT_CACHE_MEMORY`                   | Lists all the memory blocks in the server result cache and their corresponding statistics.                                                                                                                                                                                                                                                                                              |
| `V$RESULT_CACHE_OBJECTS`                  | Lists all the objects whose results are in the server result cache along with their attributes.                                                                                                                                                                                                                                                                                         |
| `V$RESULT_CACHE_DEPENDENCY`               | Lists the dependency details between the results in the server result cache and dependencies among these results.                                                                                                                                                                                                                                                                       |
| `CLIENT_RESULT_CACHE_STATS$`              | Stores cache settings and memory usage statistics for the client result caches obtained from the OCI client processes. This statistics table contains entries for each client process that uses result caching. After the client processes terminate, the database removes their entries from this table. The client table contains information similar to `V$RESULT_CACHE_STATISTICS`. |
| `DBA_TABLES`, `USER_TABLES`, `ALL_TABLES` | Contains a `RESULT_CACHE` column that shows the result cache mode annotation for the table. If the table is not annotated, then this column shows `DEFAULT`. This column applies to both server and client result caches.                                                                                                                                                               |

> See Also:
> 
> [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN) for more information about these views and tables.

The following example shows a query of the `V$RESULT_CACHE_STATISTICS` view to monitor server result cache statistics.

```
COLUMN name FORMAT a20
SELECT name, value
  FROM V$RESULT_CACHE_STATISTICS;
```

The output of this query might look like the following:

```
NAME                          VALUE
--------------------     ----------
Block Size (Bytes)             1024
Block Count Maximum            3136
Block Count Current              32
Result Size Maximum (Blocks)    156
Create Count Success              2
Create Count Failure              0
Find Count                        0
Invalidation Count                0
Delete Count Invalid              0
Delete Count Valid                0
```

The following example shows a query of the `CLIENT_RESULT_CACHE_STATS$` table to monitor the client result cache statistics.

```
SELECT stat_id, SUBSTR(name,1,20), value, cache_id
  FROM CLIENT_RESULT_CACHE_STATS$
 ORDER BY cache_id, stat_id;
```

The output of this query might look like the following:

```
STAT_ID    NAME OF STATISTICS      VALUE   CACHE_ID
=======    ==================      =====   ========
    1      Block Size               256         124
    2      Block Count Max          256         124
    3      Block Count Current      128         124
    4      Hash Bucket Count       1024         124
    5      Create Count Success      10         124
    6      Create Count Failure       0         124
    7      Find Count                12         124
    8      Invalidation Count         8         124
    9      Delete Count Invalid       0         124
   10      Delete Count Valid         0         124
```

The `CLIENT_RESULT_CACHE_STATS$` table contains statistics entries for each active client process performing client result caching. Every client process has a unique cache ID.

To find the client connection information for the sessions performing client caching:

1.  Obtain the session IDs from the `CLIENT_REGID` column in the `GV$SESSION_CONNECT_INFO` view that corresponds to the `CACHE_ID` column in the `CLIENT_RESULT_CACHE_STATS$` table.
    
2.  Query the relevant columns from the `GV$SESSION_CONNECT_INFO` and `GV$SESSION` views.
    

For both server and client result cache statistics, a database that is optimized for result caching should show relatively low values for the `Create Count Failure` and `Delete Count Valid` statistics, while showing relatively high values for the `Find Count` statistic.
