## About Approximate Query Processing

**Approximate query processing** is a set of optimization techniques that speed analytic queries by calculating results within an acceptable range of error.

Business intelligence (BI) queries heavily rely on sorts that involve aggregate functions such as `COUNT DISTINCT`, `SUM`, `RANK`, and `MEDIAN`. For example, an application generates reports showing how many distinct customers are logged on, or which products were most popular last week. It is not uncommon for BI applications to have the following requirements:

-   Queries must be able to process data sets that are orders of magnitude larger than in traditional data warehouses.
    
    For example, the daily volumes of web logs of a popular website can reach tens or hundreds of terabytes a day.
    
-   Queries must provide near real-time response.
    
    For example, a company requires quick detection and response to credit card fraud.
    
-   Explorative queries of large data sets must be fast.
    
    For example, a user might want to find out a list of departments whose sales have approximately reached a specific threshold. A user would form targeted queries on these departments to find more detailed information, such as the exact sales number, the locations of these departments, and so on.
    

For large data sets, exact aggregation queries consume extensive memory, often spilling to temp space, and can be unacceptably slow. Applications are often more interested in a general pattern than exact results, so customers are willing to sacrifice exactitude for speed. For example, if the goal is to show a bar chart depicting the most popular products, then whether a product sold 1 million units or .999 million units is statistically insignificant.

Oracle Database implements its solution through approximate query processing. Typically, the accuracy of the approximate aggregation is over 97% (with 95% confidence), but the processing time is orders of magnitude faster. The database uses less CPU, and avoids the I/O cost of writing to temp files.

> See Also:
> 
> "[NDV Algorithms: Adaptive Sampling and HyperLogLog](gathering-optimizer-statistics.md)"

### Approximate Query Initialization Parameters

You can implement approximate query processing without changing existing code by using the `APPROX_FOR_*` initialization parameters.

Set these parameters at the database or session level. The following table describes initialization parameters and SQL functions relevant to approximation techniques.

Table 4-2 Approximate Query Initialization Parameters

| Initialization Parameter    | Default | Description                                                                                                                                                                          | See Also                                                                                                                                    |
| --------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `APPROX_FOR_AGGREGATION`    | `FALSE` | Enables (`TRUE`) or disables (`FALSE`) approximate query processing. This parameter acts as an umbrella parameter for enabling the use of functions that return approximate results. | [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-46853DF9-7688-46C7-A5BA-308B9B2DAF67) |
| `APPROX_FOR_COUNT_DISTINCT` | `FALSE` | Converts `COUNT(DISTINCT)` to `APPROX_COUNT_DISTINCT`.                                                                                                                               | [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-D2A8A53F-113A-4E6F-AC2E-37139460EF8D) |
| `APPROX_FOR_PERCENTILE`     | `none`  | Converts eligible exact percentile functions to their `APPROX_PERCENTILE_*` counterparts.                                                                                            | [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-3872A78C-9B3F-457C-AD28-4E86F71AE74D) |

> See Also:
> 
> -   "[About Optimizer Initialization Parameters](influencing-the-optimizer.md)"
>     
> -   [Oracle Database Data Warehousing Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DWHSG-GUID-F7E7DEA6-B225-43E6-97ED-CB3DBE86CD54) to learn more about approximate query processing

### Approximate Query SQL Functions

Approximate query processing uses SQL functions to provide real-time responses to explorative queries where approximations are acceptable.

The following table describes SQL functions that return approximate results.

Table 4-3 Approximate Query User Interface

| SQL Function                   | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | See Also                                                                                                                                                       |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `APPROX_COUNT`                 | Calculates the approximate top n most common values when used with the `APPROX_RANK` function. Returns the approximate count of an expression. If you supply `MAX_ERROR` as the second argument, then the function returns the maximum error between the actual and approximate count. You must use this function with a corresponding `APPROX_RANK` function in the `HAVING` clause. If a query uses `APPROX_COUNT`, `APPROX_SUM`, or `APPROX_RANK`, then the query must not use any other non-approximate aggregation functions. The following query returns the 10 most common jobs within every department: ``` SELECT department_id, job_id, APPROX_COUNT(*) FROM   employees GROUP BY department_id, job_id HAVING APPROX_RANK ( PARTITION BY department_id ORDER BY APPROX_COUNT(*) DESC ) <= 10; ```                                                                  | [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF56901)                                      |
| `APPROX_COUNT_DISTINCT`        | Returns the approximate number of rows that contain distinct values of an expression.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF56901)                                      |
| `APPROX_COUNT_DISTINCT_AGG`    | Aggregates the precomputed approximate count distinct synopses to a higher level.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF-GUID-EEDA9388-A066-422A-B5C0-639A3076A10B) |
| `APPROX_COUNT_DISTINCT_DETAIL` | Returns the synopses of the `APPROX_COUNT_DISTINCT` function as a BLOB. The database can persist the returned result to disk for further aggregation.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF-GUID-8FBD2881-743D-425E-A104-472A720DEF50) |
| `APPROX_MEDIAN`                | Accepts a numeric or date-time value, and returns an approximate middle or approximate interpolated value that would be the middle value when the values are sorted. This function provides an alternative to the `MEDIAN` function.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF-GUID-F6A11DF2-121A-4057-9D0B-BF1A221B5622) |
| `APPROX_PERCENTILE`            | Accepts a percentile value and a sort specification, and returns an approximate interpolated value that falls into that percentile value with respect to the sort specification. This function provides an alternative to the `PERCENTILE_CONT` function.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF-GUID-70D54091-EE2F-4283-A10B-1AB5A1242FE2) |
| `APPROX_RANK`                  | Returns the approximate value in a group of values. This function takes an optional `PARTITION BY` clause followed by a mandatory `ORDER BY ... DESC` clause. The `PARTITION BY` key must be a subset of the `GROUP BY` key. The `ORDER BY` clause must include either `APPROX_COUNT` or `APPROX_SUM`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF56901)                                      |
| `APPROX_SUM`                   | Calculates the approximate top n accumulated values when used with the `APPROX_RANK` function. If you supply `MAX_ERROR` as the second argument, then the function returns the maximum error between the actual and approximate sum. You must use this function with a corresponding `APPROX_RANK` function in the `HAVING` clause. If a query uses `APPROX_COUNT`, `APPROX_SUM`, or `APPROX_RANK`, then the query must not use any other non-approximate aggregation functions. The following query returns the 10 job types within every department that have the highest aggregate salary: ``` SELECT department_id, job_id, APPROX_SUM(salary) FROM   employees GROUP BY department_id, job_id HAVING APPROX_RANK ( PARTITION BY department_id ORDER BY APPROX_SUM(salary) DESC ) <= 10; ``` Note that `APPROX_SUM` returns an error when the input is a negative number. | [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF56901)                                      |

> See Also:
> 
> [Oracle Database Data Warehousing Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DWHSG-GUID-F7E7DEA6-B225-43E6-97ED-CB3DBE86CD54) to learn more about approximate query processing

## About SQL Plan Management

SQL plan management enables the optimizer to automatically manage execution plans, ensuring that the database uses only known or verified plans.

SQL plan management can build a [SQL plan baseline](glossary.md), which contains one or more accepted plans for each SQL statement. The optimizer can access and manage the plan history and SQL plan baselines of SQL statements. The main objectives are as follows:

-   Identify repeatable SQL statements
    
-   Maintain plan history, and possibly SQL plan baselines, for a set of SQL statements
    
-   Detect plans that are not in the plan history
    
-   Detect potentially better plans that are not in the SQL plan baseline
    

The optimizer uses the normal cost-based search method.

> See Also:
> 
> -   "[Managing SQL Plan Baselines](managing-sql-plan-baselines.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-D6EC284C-053D-417D-B887-94422BCB4E3A) to learn about the `DBMS_SPM` package

## About Quarantined SQL Plans

Oracle Database automatically quarantines the plans for SQL statements terminated by Oracle Database Resource Manager (the Resource Manager) for exceeding resource limits.

The Resource Manager can set a maximum estimated execution time for a SQL statement, for example, 20 minutes. If a statement execution exceeds this limit, then the Resource Manager terminates the statement. However, the statement may run repeatedly before being terminated, wasting 20 minutes of resources each time it is executed.

Starting in Oracle Database 19c, if a statement exceeds the specified resource limit, then the Resource Manager terminates the execution and “quarantines” the plan. To quarantine the plan means to put it on a blacklist of plans that the database will not execute. Note that the plan is quarantined, not the statement itself.

The query in our example runs for 20 minutes only once, and then never again—unless the resource limit increases or the plan changes. If the limit is increased to 25 minutes, then the Resource Manager permits the statement to run again with the quarantined plan. If the statement runs for 23 minutes, which is below the new threshold, then the Resource Manager removes the plan from quarantine. If the statement runs for 26 minutes, which is above the new threshold, the plan remains in quarantine unless the limit is increased.

The `V$SQL.SQL_QUARANTINE` column indicates whether a plan was quarantined for a statement after the Resource Manager canceled execution. The `AVOIDED_EXECUTIONS` column indicates how often Oracle Database prevented the statement from running with the quarantined plan.

The `DBMS_SQLQ` PL/SQL package has program units that enable you to immediately save the quarantine information to disk, set configuration options for a quarantined plan (or force a plan to be quarantined), and also drop configuration options. For example, for an individual SQL statement, you can specify that either a single plan or all plans are quarantined. You can configure specific thresholds for a quarantined plan, for example, enable a threshold of 10 seconds for CPU time or drop the threshold for I/O requests.

> See Also:
> 
> -   [Oracle Database Administrator’s Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-4206F2EE-E897-4F60-BDE0-3623C1BDBB12) to learn about how the Resource Manager quarantines plans
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-37E72B14-17BB-47E1-9EA4-1EA1DE823867) to learn about `DBMS_SQLQ`
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-2B9340D7-4AA8-4894-94C0-D5990F67BE75) to learn about `V$SQL`
>     
> -   [Oracle Database Licensing Information User Manual](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DBLIC-GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87) for details on which features are supported for different editions and services

## About the Expression Statistics Store (ESS)

The Expression Statistics Store (ESS) is a repository maintained by the optimizer to store statistics about expression evaluation.

When an IM column store is enabled, the database leverages the ESS for its In-Memory Expressions (IM expressions) feature. However, the ESS is independent of the IM column store. The ESS is a permanent component of the database and cannot be disabled.

The database uses the ESS to determine whether an expression is “hot” (frequently accessed), and thus a candidate for an IM expression. During a hard parse of a query, the ESS looks for active expressions in the `SELECT` list, `WHERE` clause, `GROUP BY` clause, and so on.

For each segment, the ESS maintains expression statistics such as the following:

-   Frequency of execution
    
-   Cost of evaluation
    
-   Timestamp evaluation
    

The optimizer assigns each expression a weighted score based on cost and the number of times it was evaluated. The values are approximate rather than exact. More active expressions have higher scores. The ESS maintains an internal list of the most frequently accessed expressions.

The ESS resides in the SGA and also persists on disk. The database saves the statistics to disk every 15 minutes, or immediately using the `DBMS_STATS.FLUSH_DATABASE_MONITORING_INFO` procedure. The ESS statistics are visible in the `DBA_EXPRESSION_STATISTICS` view.

> See Also:
> 
> -   [Oracle Database In-Memory Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-BF90E4D7-DA7B-4B2B-A0BB-AE88E0C39757) to learn more about the ESS
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-CA79C291-B7B4-4B35-8507-454366D83A03) to learn more about `DBMS_STATS.FLUSH_DATABASE_MONITORING_INFO`
