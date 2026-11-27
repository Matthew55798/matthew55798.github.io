### When the Database Samples Data

Starting in Oracle Database 12c, the optimizer automatically decides whether dynamic statistics are useful and which sample size to use for all SQL statements.

> Note:
> 
> In earlier releases, dynamic statistics were called dynamic sampling.

The primary factor in the decision to use dynamic statistics is whether available statistics are sufficient to generate an optimal plan. If statistics are insufficient, then the optimizer uses dynamic statistics.

Automatic dynamic statistics are enabled when the `OPTIMIZER_DYNAMIC_SAMPLING` initialization parameter is not set to `0`. By default, the [dynamic statistics level](glossary.md) is set to `2`.

In general, the optimizer uses default statistics rather than dynamic statistics to compute statistics needed during optimizations on tables, indexes, and columns. The optimizer decides whether to use dynamic statistics based on several factors, including the following:

-   The SQL statement uses parallel execution.
    
-   A SQL plan directive exists.
    

The following diagram illustrates the process of gathering dynamic statistics.

Figure 10-2 Dynamic Statistics

![alt=Description of Figure 10-2 follows](.img/tgsql_tgsql_vm_018.png)  
[Description of "Figure 10-2 Dynamic Statistics"](img_text/tgsql_vm_018.md)

As shown in [Figure 10-2](optimizer-statistics-concepts.md), the optimizer automatically gathers dynamic statistics in the following cases:

-   Missing statistics
    
    When tables in a query have no statistics, the optimizer gathers basic statistics on these tables before optimization. Statistics can be missing because the application creates new objects without a follow-up call to `DBMS_STATS` to gather statistics, or because statistics were locked on an object before statistics were gathered.
    
    In this case, the statistics are not as high-quality or as complete as the statistics gathered using the `DBMS_STATS` package. This trade-off is made to limit the impact on the compile time of the statement.
    
-   Insufficient statistics
    
    Statistics can be insufficient whenever the optimizer estimates the selectivity of predicates (filter or join) or the `GROUP BY` clause without taking into account correlation between columns, skew in the column data distribution, statistics on expressions, and so on.
    
    Extended statistics help the optimizer obtain accurate quality cardinality estimates for complex predicate expressions. The optimizer can use dynamic statistics to compensate for the lack of extended statistics or when it cannot use extended statistics, for example, for non-equality predicates.
    

> Note:
> 
> The database does not use dynamic statistics for queries that contain the `AS OF` clause.

> See Also:
> 
> -   "[Configuring Options for Dynamic Statistics](options-for-optimizer-statistics-gathering.md)"
>     
> -   "[About Statistics on Column Groups](managing-extended-statistics.md)"
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10140) to learn about the `OPTIMIZER_DYNAMIC_SAMPLING` initialization parameter

### How the Database Samples Data

At the beginning of optimization, when deciding whether a table is a candidate for dynamic statistics, the optimizer checks for the existence of persistent SQL plan directives on the table.

For each directive, the optimizer registers a statistics expression that the optimizer computes when determining the cardinality of a predicate involving the table. In [Figure 10-2](optimizer-statistics-concepts.md), the database issues a [recursive SQL](glossary.md) statement to scan a small random sample of the table blocks. The database applies the relevant single-table predicates and joins to estimate predicate cardinalities.

The database persists the results of dynamic statistics as sharable statistics. The database can share the results during the [SQL compilation](glossary.md) of one query with recompilations of the same query. The database can also reuse the results for queries that have the same patterns.

> See Also:
> 
> -   "[Configuring Options for Dynamic Statistics](options-for-optimizer-statistics-gathering.md)" to learn how to set the dynamic statistics level
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10140) for details about the `OPTIMIZER_DYNAMIC_SAMPLING` initialization parameter
