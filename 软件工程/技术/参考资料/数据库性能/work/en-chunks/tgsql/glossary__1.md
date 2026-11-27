## hash cluster

A type of table cluster that is similar to an indexed cluster, except the index key is replaced with a hash function. No separate cluster index exists. In a hash cluster, the data is the index.

## hash collision

Hashing multiple input values to the same output value.

## hash function

A function that operates on an arbitrary-length input value and returns a fixed-length hash value.

## hash join

A method for joining large data sets. The database uses the smaller of two data sets to build a hash table on the join key in memory. It then scans the larger data set, probing the hash table to find the joined rows.

## hash scan

An access path for a table cluster. The database uses a hash scan to locate rows in a hash cluster based on a hash value. In a hash cluster, all rows with the same hash value are stored in the same data block. To perform a hash scan, Oracle Database first obtains the hash value by applying a hash function to a cluster key value specified by the statement, and then scans the data blocks containing rows with that hash value.

## hash table

An in-memory data structure that associates join keys with rows in a hash join. For example, in a join of the `employees` and `departments` tables, the join key might be the department ID. A hash function uses the join key to generate a hash value. This hash value is an index in an array, which is the hash table.

## hash value

In a hash cluster, a unique numeric ID that identifies a bucket. Oracle Database uses a hash function that accepts an infinite number of hash key values as input and sorts them into a finite number of buckets. Each hash value maps to the database block address for the block that stores the rows corresponding to the hash key value (department 10, 20, 30, and so on).

## hashing

A mathematical technique in which an infinite set of input values is mapped to a finite set of output values, called hash values. Hashing is useful for rapid lookups of data in a hash table.

## heap-organized table

A table in which the data rows are stored in no particular order on disk. By default, `CREATE TABLE` creates a heap-organized table.

## height-balanced histogram

A histogram in which column values are divided into buckets so that each bucket contains approximately the same number of rows.

## hint

An instruction passed to the [optimizer](glossary.md) through comments in a SQL statement. The optimizer uses hints to choose an execution plan for the statement.

## histogram

A special type of column statistic that provides more detailed information about the data distribution in a table column.

## hybrid hash distribution technique

An adaptive parallel data distribution that does not decide the final data distribution method until execution time.

## hybrid histogram

An enhanced height-based histogram that stores the exact frequency of each endpoint in the sample, and ensures that a value is never stored in multiple buckets.

## hybrid partitioned table

A table in which some partitions are stored in data file segments and some are stored in external data source.

## implicit query

A component of a DML statement that retrieves data without a [subquery](glossary.md). An `UPDATE`, `DELETE`, or `MERGE` statement that does not explicitly include a `SELECT` statement uses an implicit query to retrieve the rows to be modified.

## In-Memory scan

A table scan that retrieves rows from the In-Memory Column Store (IM column store).

## incremental statistics maintenance

The ability of the database to generate global statistics for a partitioned table by aggregating partition-level statistics.

## index

Optional schema object associated with a nonclustered table, table partition, or table cluster. In some cases indexes speed data access.

## index cluster

An table cluster that uses an index to locate data. The cluster index is a B-tree index on the cluster key.

## index clustering factor

A measure of row order in relation to an indexed value such as employee last name. The more scattered the rows among the data blocks, the lower the clustering factor.

## index fast full scan

A scan of the index blocks in unsorted order, as they exist on disk. This scan reads the index instead of the table.

## index full scan

The scan of an entire index in key order.

## index-organized table

A table whose storage organization is a variant of a primary B-tree index. Unlike a heap-organized table, data is stored in primary key order.

## index range scan

An index range scan is an ordered scan of an index that has the following characteristics:

-   One or more leading columns of an index are specified in conditions.
    
-   0, 1, or more values are possible for an index key.
    

## index range scan descending

An index range scan in which the database returns rows in descending order.

## index skip scan

An index scan occurs in which the initial column of a composite index is "skipped" or not specified in the query. For example, if the composite index key is `(cust_gender,cust_email)`, then the query predicate does not reference the `cust_gender` column.

## index statistics

Statistics about indexes that the [optimizer](glossary.md) uses to determine whether to perform a full table scan or an index scan. Index statistics include B-tree levels, leaf block counts, the index clustering factor, distinct keys, and number of rows in the index.

## index unique scan

A scan of an index that returns either 0 or 1 rowid.

## indextype

An object that specifies the routines that manage a domain (application-specific) index.

## inner join

A join of two or more tables that returns only those rows that satisfy the join condition.

## inner table

In a nested loops join, the table that is not the [outer table](glossary.md) (driving table). For every row in the outer table, the database accesses all rows in the inner table. The outer loop is for every row in the outer table and the inner loop is for every row in the inner table.

## join

A statement that retrieves data from multiple tables specified in the `FROM` clause of a SQL statement. Join types include inner joins, outer joins, and Cartesian joins.

## join condition

A condition that compares two row sources using an expression. The database combines pairs of rows, each containing one row from each row source, for which the join condition evaluates to `true`.

## join elimination

The removal of redundant tables from a query. A table is redundant when its columns are only referenced in join predicates, and those joins are guaranteed to neither filter nor expand the resulting rows.

## join factorization

A cost-based transformation that can factorize common computations from branches of a `UNION ALL` query. Without join factorization, the optimizer evaluates each branch of a `UNION ALL` query independently, which leads to repetitive processing, including data access and joins. Avoiding an extra scan of a large base table can lead to a huge performance improvement.

## join group

A user-created database object that specifies a group of columns that participate in an join. Join groups are only supported in the In-Memory column store.

## join method

A method of joining a pair of row sources. The possible join methods are nested loop, sort merge, and hash joins. A Cartesian join requires one of the preceding join methods

## join order

The order in which multiple tables are joined together. For example, for each row in the `employees` table, the database can read each row in the `departments` table. In an alternative join order, for each row in the `departments` table, the database reads each row in the `employees` table.

To execute a statement that joins more than two tables, Oracle Database joins two of the tables and then joins the resulting row source to the next table. This process continues until all tables are joined into the result.

## join predicate

A predicate in a `WHERE` or `JOIN` clause that combines the columns of two tables in a join.

## key vector

A data structure that maps between dense join keys and dense grouping keys.

## latch

A low-level serialization control mechanism used to protect shared data structures in the SGA from simultaneous access.

## left deep join tree

A join tree in which the left input of every join is the result of a previous join.

## left table

In an outer join, the table specified on the left side of the `OUTER JOIN` keywords (in ANSI SQL syntax).

## library cache

An area of memory in the shared pool. This cache includes the shared SQL areas, private SQL areas (in a shared server configuration), PL/SQL procedures and packages, and control structures such as locks and library cache handles.

## library cache hit

The reuse of SQL statement code found in the library cache.

## library cache miss

During SQL processing, the act of searching for a usable plan in the library cache and not finding it.

## maintenance window

A contiguous time interval during which automated maintenance tasks run. The maintenance windows are Oracle Scheduler windows that belong to the window group named `MAINTENANCE_WINDOW_GROUP`.

## manual plan capture

The user-initiated bulk load of existing plans into a [SQL plan baseline](glossary.md).

## materialized view

A schema object that stores a query result. All materialized views are either read-only or updatable.

## multiblock read

An I/O call that reads multiple database blocks. Multiblock reads can significantly speed up full table scans. For example, a data block might be 8 KB, but the operating system can read 1024 KB in a single I/O. For some queries, the optimizer may decide that it is more cost-efficient to read 128 data blocks in one I/O than in 128 sequential I/Os.

## NDV

Number of distinct values. The NDV is important in generating [cardinality](glossary.md) estimates.

## nested loops join

A type of join method. A nested loops join determines the outer table that drives the join, and for every row in the outer table, probes each row in the inner table. The outer loop is for each row in the outer table and the inner loop is for each row in the inner table. An analogy from programming is a `for` loop inside of another `for` loop.

## nonequijoin

A join whose join condition does not contain an equality operator.

## nonjoin column

A predicate in a `WHERE` clause that references only one table.

## nonpopular value

In a histogram, any value that does not span two or more endpoints. Any value that is not nonpopular is a [popular value](glossary.md).

## noworkload statistics

Optimizer system statistics gathered when the database simulates a workload.

## on-demand SQL tuning

The manual invocation of SQL Tuning Advisor. Any invocation of SQL Tuning Advisor that is not the result of an Automatic SQL Tuning task is on-demand tuning.

## optimization

The overall process of choosing the most efficient means of executing a SQL statement.

## optimizer

Built-in database software that determines the most efficient way to execute a SQL statement by considering factors related to the objects referenced and the conditions specified in the statement.

## optimizer cost model

The model that the optimizer uses to select an execution plan. The optimizer selects the execution plan with the lowest cost, where cost represents the estimated resource usage for that plan. The optimizer cost model accounts for the I/O, CPU, and network resources that the query will use.

## optimizer environment

The totality of session settings that can affect execution plan generation, such as the work area size or optimizer settings (for example, the optimizer mode).

## optimizer goal

The prioritization of resource usage by the optimizer. Using the `OPTIMIZER_MODE` initialization parameter, you can set the optimizer goal best throughput or best response time.

## optimizer statistics

Details about the database its object used by the optimizer to select the best [execution plan](glossary.md) for each SQL statement. Categories include [table statistics](glossary.md) such as numbers of rows, [index statistics](glossary.md) such as B-tree levels, [system statistics](glossary.md) such as CPU and I/O performance, and [column statistics](glossary.md) such as number of nulls.

## Optimizer Statistics Advisor

A tool that inspects statistics gathering practices, automatically diagnoses problems with these practices, and generates a report of findings and recommendations.

## Optimizer Statistics Advisor rules

System-supplied standards by which [Optimizer Statistics Advisor](glossary.md) performs its checks.

## optimizer statistics collection

The gathering of optimizer statistics for database objects. The database can collect these statistics automatically, or you can collect them manually by using the system-supplied `DBMS_STATS` package.

## optimizer statistics collector

A row source inserted into an execution plan at key points to collect run-time statistics for use in adaptive plans.

## optimizer statistics preferences

The default values of the parameters used by automatic statistics collection and the `DBMS_STATS` statistics gathering procedures.

## outer join

A join condition using the outer join operator (`+`) with one or more columns of one of the tables. The database returns all rows that meet the join condition. The database also returns all rows from the table without the outer join operator for which there are no matching rows in the table with the outer join operator.

## outer table

See [driving table](glossary.md)

## parallel execution

The application of multiple CPU and I/O resources to the execution of a single database operation.

## parallel query

A query in which multiple processes work together simultaneously to run a single SQL query. By dividing the work among multiple processes, Oracle Database can run the statement more quickly. For example, four processes retrieve rows for four different quarters in a year instead of one process handling all four quarters by itself.

## parent cursor

The cursor that stores the SQL text and other minimal information for a SQL statement. The [child cursor](glossary.md) contains the plan, compilation environment, and other information. When a statement first executes, the database creates both a parent and child cursor in the shared pool.

## parse call

A call to Oracle to prepare a SQL statement for execution. The call includes syntactically checking the SQL statement, optimizing it, and then building or locating an executable form of that statement.

## parsing

The stage of [SQL processing](glossary.md) that involves separating the pieces of a SQL statement into a data structure that can be processed by other routines.

A hard parse occurs when the SQL statement to be executed is either not in the shared pool, or it is in the shared pool but it cannot be shared. A soft parse occurs when a session attempts to execute a SQL statement, and the statement is already in the shared pool, and it can be used.

## partition maintenance operation

A partition-related operation such as adding, exchanging, merging, or splitting table partitions.

## partition-wise join

A join optimization that divides a large join of two tables, one of which must be partitioned on the join key, into several smaller joins.

## pending statistics

Unpublished optimizer statistics. By default, the optimizer uses published statistics but does not use pending statistics.

## performance feedback

This form of [automatic reoptimization](glossary.md) helps improve the degree of parallelism automatically chosen for repeated SQL statements when `PARALLEL_DEGREE_POLICY` is set to `ADAPTIVE`.

## pipelined table function

A PL/SQL function that accepts a collection of rows as input. You invoke the table function as the operand of the table operator in the `FROM` list of a `SELECT` statement.

## plan evolution

The manual change of an [unaccepted plan](glossary.md) in the [SQL plan history](glossary.md) into an [accepted plan](glossary.md) in the [SQL plan baseline](glossary.md).

## plan generator

The part of the optimizer that tries different access paths, join methods, and join orders for a given query block to find the plan with the lowest cost.

## plan selection

The attempt to find a matching plan in the [SQL plan baseline](glossary.md) for a statement after performing a hard parse.

## plan verification

Comparing the performance of an [unaccepted plan](glossary.md) to a plan in a [SQL plan baseline](glossary.md) and ensuring that it performs better.

## popular value

In a histogram, any value that spans two or more endpoints. Any value that is not popular is an [nonpopular value](glossary.md).

## predicate pushing

A transformation technique in which the optimizer "pushes" the relevant predicates from the containing query block into the view query block. For views that are not merged, this technique improves the subplan of the unmerged view because the database can use the pushed-in predicates to access indexes or to use as filters.

## private SQL area

An area in memory that holds a parsed statement and other information for processing. The private SQL area contains data such as [bind variable](glossary.md) values, query execution state information, and query execution work areas.

## private temporary table

A memory-only temporary table whose data and metadata is session-private.

## proactive SQL tuning

Using SQL tuning tools to identify SQL statements that are candidates for tuning before users have complained about a performance problem.

See [reactive SQL tuning](glossary.md), [SQL tuning](glossary.md).

## projection view

An optimizer-generated view that appear in queries in which a `DISTINCT` view has been merged, or a `GROUP BY` view is merged into an outer query block that also contains `GROUP BY`, `HAVING`, or aggregates.

See [simple view merging](glossary.md), [complex view merging](glossary.md).

## query

An operation that retrieves data from tables or views. For example, `SELECT * FROM employees` is a query.

## query block

A top-level `SELECT` statement, [subquery](glossary.md), or unmerged view

## query optimizer

See [optimizer](glossary.md).

## reactive SQL tuning

Diagnosing and fixing SQL-related performance problems after users have complained about them.

See [proactive SQL tuning](glossary.md), [SQL tuning](glossary.md).

## real-time statistics

Supplemental statistics collected automatically during conventional DML operations.

## recursive SQL

Additional SQL statements that the database must issue to execute a SQL statement issued by a user. The generation of recursive SQL is known as a recursive call. For example, the database generates recursive calls when data dictionary information is not available in memory and so must be retrieved from disk.
