This chapter describes how to tune the shared pool and the large pool. If you are using automatic memory management to manage the database memory on your system, or automatic shared memory management to configure the Shared Global Area (SGA), there is no need to manually tune the shared pool and the large pool as described in this chapter.

This chapter contains the following topics:

-   [About the Shared Pool](tuning-shared-pool-and-large-pool.md)
    
-   [Using the Shared Pool](tuning-shared-pool-and-large-pool.md)
    
-   [Configuring the Shared Pool](tuning-shared-pool-and-large-pool.md)
    
-   [Configuring the Large Pool](tuning-shared-pool-and-large-pool.md)
    

# About the Shared Pool

Oracle Database uses the shared pool to cache many different types of data. Cached data includes the textual and executable forms of PL/SQL blocks and SQL statements, dictionary cache data, result cache data, and other data.

This section describes the shared pool and contains the following topics:

-   [Benefits of Using the Shared Pool](tuning-shared-pool-and-large-pool.md)
    
-   [Shared Pool Concepts](tuning-shared-pool-and-large-pool.md)
    

## Benefits of Using the Shared Pool

Proper use and sizing of the shared pool can reduce resource consumption in at least four ways:

-   If the SQL statement is in the shared pool, parse overhead is avoided, resulting in reduced CPU resources on the system and elapsed time for the end user.
    
-   Latching resource usage is significantly reduced, resulting in greater scalability.
    
-   Shared pool memory requirements are reduced, because all applications use the same pool of SQL statements and dictionary resources.
    
-   I/O is reduced, because dictionary elements that are in the shared pool do not require disk access.
    

## Shared Pool Concepts

The main components of the shared pool include:

-   Library cache
    
    The library cache stores the executable (parsed or compiled) form of recently referenced SQL and PL/SQL code.
    
-   Data dictionary cache
    
    The data dictionary cache stores data referenced from the data dictionary.
    
-   Server result cache (depending on the configuration)
    
    The server result cache is an optional cache that stores query and PL/SQL function results within the shared pool. For information about the server result cache, see "[About the Result Cache](tuning-result-cache.md)".
    

Many of the caches in the shared pool—including the library cache and the dictionary cache—automatically increase or decrease in size, as needed. Old entries are aged out to accommodate new entries when the shared pool runs out of space.

A cache miss on the library cache or data dictionary cache is more expensive than a miss on the buffer cache. For this reason, the shared pool should be sized to ensure that frequently-used data is cached.

Several features require large memory allocations in the shared pool, such as shared server, parallel query, or Recovery Manager. Oracle recommends using a separate memory area—the large pool—to segregate the System Global Area (SGA) memory used by these features.

Allocation of memory from the shared pool is performed in chunks. This chunking enables large objects (over 5 KB) to be loaded into the cache without requiring a single contiguous area. In this way, the database reduces the possibility of running out of contiguous memory due to fragmentation.

Java, PL/SQL, or SQL cursors may sometimes make allocations out of the shared pool that are larger than 5 KB. To enable these allocations to occur more efficiently, Oracle Database segregates a small amount of the shared pool. The segregated memory, called the reserved pool, is used if the shared pool runs out of space.

The following sections provide more details about the main components of the shared pool:

-   [Library Cache Concepts](tuning-shared-pool-and-large-pool.md)
    
-   [Data Dictionary Cache Concepts](tuning-shared-pool-and-large-pool.md)
    
-   [SQL Sharing Criteria](tuning-shared-pool-and-large-pool.md)
    

### Library Cache Concepts

The library cache stores executable forms of SQL cursors, PL/SQL programs, and Java classes, which are collectively referred to as the application code. This section focuses on tuning as it relates to the application code.

When the application code is executed, Oracle Database attempts to reuse existing code if it has been executed previously and can be shared. If the parsed representation of the SQL statement exists in the library cache and it can be shared, then the database reuses the existing code. This is known as a soft parse, or a library cache hit. If Oracle Database cannot use the existing code, then the database must build a new executable version of the application code. This is known as a hard parse, or a library cache miss. For information about when SQL and PL/SQL statements can be shared, see "[SQL Sharing Criteria](tuning-shared-pool-and-large-pool.md)".

In order to perform a hard parse, Oracle Database uses more resources than during a soft parse. Resources used for a soft parse include CPU and library cache latch gets. Resources required for a hard parse include additional CPU, library cache latch gets, and shared pool latch gets. A hard parse may occur on either the parse step or the execute step when processing a SQL statement.

When an application makes a parse call for a SQL statement, if the parsed representation of the statement does not exist in the library cache, then Oracle Database parses the statement and stores the parsed form in the shared pool. To reduce library cache misses on parse calls, ensure that all sharable SQL statements are stored in the shared pool whenever possible.

When an application makes an execute call for a SQL statement, if the executable portion of the SQL statement is aged out (or deallocated) from the library cache to make room for another statement, then Oracle Database implicitly reparses the statement to create a new shared SQL area for it, and executes the statement. This also results in a hard parse. To reduce library cache misses on execution calls, allocate more memory to the library cache.

For more information about hard and soft parsing, see "[SQL Execution Efficiency](designing-and-developing-for-performance.md)".

### Data Dictionary Cache Concepts

Information stored in the data dictionary cache includes:

-   Usernames
    
-   Segment information
    
-   Profile data
    
-   Tablespace information
    
-   Sequence numbers
    

The data dictionary cache also stores descriptive information, or metadata, about schema objects. Oracle Database uses this metadata when parsing SQL cursors or during the compilation of PL/SQL programs.

### SQL Sharing Criteria

Oracle Database automatically determines whether a SQL statement or PL/SQL block being issued is identical to another statement currently in the shared pool.

To compare the text of the SQL statement to the existing SQL statements in the shared pool, Oracle Database performs the following steps:

1.  The text of the SQL statement is hashed.
    
    If there is no matching hash value, then the SQL statement does not currently exist in the shared pool, and a hard parse is performed.
    
2.  If there is a matching hash value for an existing SQL statement in the shared pool, then the text of the matched statement is compared to the text of the hashed statement to verify if they are identical.
    
    The text of the SQL statements or PL/SQL blocks must be identical, character for character, including spaces, case, and comments. For example, the following statements cannot use the same shared SQL area:
    
    ```
    SELECT * FROM employees;
    SELECT * FROM Employees;
    SELECT *  FROM employees;
    ```
    
    Also, SQL statements that differ only in literals cannot use the same shared SQL area. For example, the following statements do not resolve to the same SQL area:
    
    ```
    SELECT count(1) FROM employees WHERE manager_id = 121;
    SELECT count(1) FROM employees WHERE manager_id = 247;
    ```
    
    The only exception to this rule is when the `CURSOR_SHARING` parameter is set to `FORCE`, in which case similar statements can share SQL areas. For information about the costs and benefits involved in cursor sharing, see "[Sharing Cursors](tuning-shared-pool-and-large-pool.md)".
    
3.  The objects referenced in the issued statement are compared to the referenced objects of all existing statements in the shared pool to ensure that they are identical.
    
    References to schema objects in the SQL statements or PL/SQL blocks must resolve to the same object in the same schema. For example, if two users each issue the following SQL statement but they each have their own `employees` table, then this statement is not considered identical, because the statement references different tables for each user:
    
    ```
    SELECT * FROM employees;
    ```
    
4.  Bind variables in the SQL statements must match in name, data type, and length.
    
    For example, the following statements cannot use the same shared SQL area, because the bind variable names are different:
    
    ```
    SELECT * FROM employees WHERE department_id = :department_id;
    SELECT * FROM employees WHERE department_id = :dept_id;
    ```
    
    Many Oracle products, such as Oracle Forms and the precompilers, convert the SQL before passing statements to the database. Characters are uniformly changed to uppercase, white space is compressed, and bind variables are renamed so that a consistent set of SQL statements is produced.
    
5.  The session's environment must be identical.
    
    For example, SQL statements must be optimized using the same optimization goal.
    

> See Also:
> 
> [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-455358F8-D657-49A2-B32B-13A1DC53E7D2) for information about the `CURSOR_SHARING` initialization parameter

# Using the Shared Pool

An important purpose of the shared pool is to cache the executable versions of SQL and PL/SQL statements. This enables multiple executions of the same SQL or PL/SQL code to be performed without the resources required for a hard parse, which results in significant reductions in CPU, memory, and latch usage.

The shared pool is also able to support unshared SQL in data warehousing applications, which execute low-concurrency, high-resource SQL statements. In this situation, using unshared SQL with literal values is recommended. Using literal values rather than bind variables enables the optimizer to make good column selectivity estimates, thus providing an optimal data access plan.

In a high-currency online transaction processing (OLTP) system, efficient use of the shared pool significantly reduces the probability of parse-related application scalability issues. There are several ways to ensure efficient use of the shared pool and related resources in an OLTP system:

-   [Use Shared Cursors](tuning-shared-pool-and-large-pool.md)
    
-   [Use Single-User Logon and Qualified Table Reference](tuning-shared-pool-and-large-pool.md)
    
-   [Use PL/SQL](tuning-shared-pool-and-large-pool.md)
    
-   [Avoid Performing DDL Operations](tuning-shared-pool-and-large-pool.md)
    
-   [Cache Sequence Numbers](tuning-shared-pool-and-large-pool.md)
    
-   [Control Cursor Access](tuning-shared-pool-and-large-pool.md)
    
-   [Maintain Persistent Connections](tuning-shared-pool-and-large-pool.md)
    

> See Also:
> 
> [Oracle Database VLDB and Partitioning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=VLDBG-GUID-8189FBCD-0A9D-4B4D-ACE9-864B2778EE07) for information about impact of parallel query execution on the shared pool

## Use Shared Cursors

Reuse of shared SQL for multiple users running the same application avoids hard parsing. Soft parses provide a significant reduction in the use of resources, such as the shared pool and library cache latches.

To use shared cursors:

-   Use bind variables instead of literals in SQL statements whenever possible.
    
    For example, the following two SQL statements cannot use the same shared area because they do not match character for character:
    
    ```
    SELECT employee_id FROM employees WHERE department_id = 10;
    SELECT employee_id FROM employees WHERE department_id = 20;
    ```
    
    Replacing the literals with a bind variable results in only one SQL statement which can be executed twice:
    
    ```
    SELECT employee_id FROM employees WHERE department_id = :dept_id;
    ```
    
    For existing applications where rewriting the code to use bind variables is not possible, use the `CURSOR_SHARING` initialization parameter to avoid some of the hard parse overhead, as described in "[Sharing Cursors](tuning-shared-pool-and-large-pool.md)".
    
-   Avoid application designs that result in large numbers of users issuing dynamic, unshared SQL statements.
    
    Typically, the majority of data required by most users can be satisfied using preset queries. Use dynamic SQL where such functionality is required.
    
-   Ensure that users of the application do not change the optimization approach and goal for their individual sessions.
    
-   Establish the following policies for application developers:
    
    -   Standardize naming conventions for bind variables and spacing conventions for SQL statements and PL/SQL blocks.
        
    -   Consider using stored procedures whenever possible.
        
        Multiple users issuing the same stored procedure use the same shared PL/SQL area automatically. Because stored procedures are stored in a parsed form, their use reduces run-time parsing.
        
-   For SQL statements which are identical but are not being shared, query the `V$SQL_SHARED_CURSOR` view to determine why the cursors are not shared.
    
    This includes optimizer settings and bind variable mismatches.
    

> See Also:
> 
> [Oracle Database SQL Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TGSQL-GUID-971F4652-3950-4662-82DE-713DDEED317C) for more information about cursor sharing

## Use Single-User Logon and Qualified Table Reference

In large OLTP systems where users log in to the database with their own user logon, qualifying the segment owner explicitly instead of using public synonyms significantly reduces the number of entries in the dictionary cache.

An alternative to qualifying table names is to connect to the database through a single user logon, rather than individual user logons. User-level validation can take place locally on the middle tier.

## Use PL/SQL

Using stored PL/SQL packages can overcome many of the scalability issues for systems with thousands of users, each with individual user logon and public synonyms. This is because a package is executed as the owner, rather than the caller, which reduces the dictionary cache load considerably.

> Note:
> 
> Oracle encourages the use of definer's rights packages to overcome scalability issues. The benefits of reduced dictionary cache load are not as great with invoker's rights packages.

## Avoid Performing DDL Operations

Avoid performing DDL operations on high-usage segments during peak hours. Performing DDL operations on these segments often results in the dependent SQL being invalidated and reparsed in a later execution.

## Cache Sequence Numbers

Allocating sufficient cache space for frequently updated sequence numbers significantly reduces the frequency of dictionary cache locks, which improves scalability.

To configure the number of cache entries for each sequence:

-   Use the `CACHE` keyword in the `CREATE` `SEQUENCE` or `ALTER` `SEQUENCE` statement.
    

## Control Cursor Access

Depending on your application tool, you can control how frequently the application performs parse calls by controlling cursor access.

The frequency with which the application either closes cursors or reuses existing cursors for new SQL statements affects the amount of memory used by a session, and often the amount of parsing performed by that session. An application that closes cursors or reuses cursors (for a different SQL statement) does not require as much session memory as an application that keeps cursors open. Conversely, that same application may need to perform more parse calls, using more CPU and database resources

Cursors associated with SQL statements that are not executed frequently can be closed or reused for other statements, because the likelihood of re-executing (and reparsing) that statement is low. Extra parse calls are required when a cursor containing a SQL statement that will be re-executed is closed or reused for another statement. Had the cursor remained open, it may have been reused without the overhead of issuing a parse call.

The ways in which you control cursor access depends on your application development tool. This section describes the methods used for Oracle Database tools:

-   [Controlling Cursor Access Using OCI](tuning-shared-pool-and-large-pool.md)
    
-   [Controlling Cursor Access Using Oracle Precompilers](tuning-shared-pool-and-large-pool.md)
    
-   [Controlling Cursor Access Using SQLJ](tuning-shared-pool-and-large-pool.md)
    
-   [Controlling Cursor Access Using JDBC](tuning-shared-pool-and-large-pool.md)
    
-   [Controlling Cursor Access Using Oracle Forms](tuning-shared-pool-and-large-pool.md)
    

> See Also:
> 
> The tool-specific documentation for information about each tool

### Controlling Cursor Access Using OCI

When using Oracle Call Interface (OCI), do not close and reopen cursors that you will be re-executing. Instead, leave the cursors open, and change the literal values in the bind variables before execution.

Avoid reusing statement handles for new SQL statements when the existing SQL statement will be re-executed in the future.

### Controlling Cursor Access Using Oracle Precompilers

When using the Oracle precompilers, you can control when cursors are closed by setting precompiler clauses. In Oracle mode, the clauses are as follow:

-   `HOLD_CURSOR = YES`
    
-   `RELEASE_CURSOR = NO`
    
-   `MAXOPENCURSORS =` `desired_value`
    

The precompiler clauses can be specified on the precompiler command line or within the precompiler program. Oracle recommends that you not use ANSI mode, in which the values of `HOLD_CURSOR` and `RELEASE_CURSOR` are switched.

> See Also:
> 
> Your language's precompiler manual for information about these clauses

### Controlling Cursor Access Using SQLJ

Prepare the SQL statement, then re-execute the statement with the new values for the bind variables. The cursor stays open for the duration of the session.

> Note:
> 
> Starting with Oracle Database 12c Release 2 (12.2), server-side SQLJ code is not supported, that is, you cannot use SQLJ code inside stored procedures, functions, and triggers.

### Controlling Cursor Access Using JDBC

Avoid closing cursors if they will be re-executed, because the new literal values can be bound to the cursor for re-execution. Alternatively, JDBC provides a SQL statement cache within the JDBC client using the `setStmtCacheSize()` method. Using this method, JDBC creates a SQL statement cache that is local to the JDBC program.

> See Also:
> 
> [Oracle Database JDBC Developer's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=JJDBC-GUID-F3F4BB63-356A-4F65-81B1-5C84FC35A16D) for information about using the JDBC SQL statement cache

### Controlling Cursor Access Using Oracle Forms

With Oracle Forms, it is possible to control some aspects of cursor access at run time, the trigger level, or the form level.

## Maintain Persistent Connections

Large OLTP applications with middle tiers should maintain connections, instead of connecting and disconnecting for each database request. Maintaining persistent connections saves CPU resources and database resources, such as latches.

# Configuring the Shared Pool

This section describes how to configure the shared pool and contains the following topics:

-   [Sizing the Shared Pool](tuning-shared-pool-and-large-pool.md)
    
-   [Deallocating Cursors](tuning-shared-pool-and-large-pool.md)
    
-   [Caching Session Cursors](tuning-shared-pool-and-large-pool.md)
    
-   [Sharing Cursors](tuning-shared-pool-and-large-pool.md)
    
-   [Keeping Large Objects to Prevent Aging](tuning-shared-pool-and-large-pool.md)
    
-   [Configuring the Reserved Pool](tuning-shared-pool-and-large-pool.md)
    

## Sizing the Shared Pool

When configuring a new database instance, it is difficult to know the correct size for the shared pool cache. Typically, a DBA makes a first estimate for the cache size, then runs a representative workload on the instance, and examines the relevant statistics to see whether the cache is under-configured or over-configured.

For most OLTP applications, shared pool size is an important factor in application performance. Shared pool size is less important for applications that issue a very limited number of discrete SQL statements, such as decision support systems (DSS).

If the shared pool is too small, then extra resources are used to manage the limited amount of available space. This consumes CPU and latching resources, and causes contention. Ideally, the shared pool should be just large enough to cache frequently-accessed objects. Having a significant amount of free memory in the shared pool is a waste of memory. When examining the statistics after the database has been running, ensure that none of these mistakes are present in the workload.

This section describes how to size the shared pool and contains the following topics:

-   [Using Library Cache Statistics](tuning-shared-pool-and-large-pool.md)
    
-   [Using Shared Pool Advisory Statistics](tuning-shared-pool-and-large-pool.md)
    
-   [Using Dictionary Cache Statistics](tuning-shared-pool-and-large-pool.md)
    
-   [Increasing Memory Allocated to the Shared Pool](tuning-shared-pool-and-large-pool.md)
    
-   [Reducing Memory Allocated to the Shared Pool](tuning-shared-pool-and-large-pool.md)
    
