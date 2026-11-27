## Limiting Memory Use for User Sessions

To restrict the memory used by each client session from the SGA, set a resource limit using `PRIVATE_SGA`.

`PRIVATE_SGA` defines the number of bytes of memory used from the SGA by a session. However, this parameter is rarely used, because most DBAs do not limit SGA consumption on a user-by-user basis.

> See Also:
> 
> [Oracle Database SQL Language Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=SQLRF00814) for information about setting the `PRIVATE_SGA` resource limit

## Reducing Memory Use Using Three-Tier Connections

If there is a high number of connected users, then consider reducing memory usage by implementing three-tier connections. Using a transaction process (TP) monitor is feasible only with pure transactional models because locks and uncommitted DML operations cannot be held between calls.

Using a shared server environment:

-   Is much less restrictive of the application design than a TP monitor.
    
-   Dramatically reduces operating system process count and context switches by enabling users to share a pool of servers.
    
-   Substantially reduces overall memory usage, even though more SGA is used in shared server mode.
