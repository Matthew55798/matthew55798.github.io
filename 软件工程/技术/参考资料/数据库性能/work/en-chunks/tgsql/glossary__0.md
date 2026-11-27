# Glossary

## accepted plan

In the context of SQL plan management, a plan that is in a [SQL plan baseline](glossary.md) for a SQL statement and thus available for use by the optimizer. An accepted plan contains a set of hints, a plan hash value, and other plan-related information.

## access path

The means by which the database retrieves data from a database. For example, a query using an index and a query using a [full table scan](glossary.md) use different access paths.

## adaptive cursor sharing

A feature that enables a single statement that contains bind variables to use multiple execution plans. Cursor sharing is "adaptive" because the [cursor](glossary.md) adapts its behavior so that the database does not always use the same plan for each execution or bind variable value.

## adaptive dynamic sampling

A feature of the [adaptive optimizer](glossary.md) that enables the automatic adjustment of the [dynamic statistics level](glossary.md).

## adaptive optimizer

A feature of the optimizer that enables it to adapt plans based on run-time statistics.

## adaptive query plan

An execution plan that changes after optimization because run-time conditions indicate that optimizer estimates are inaccurate. An adaptive query plan has different built-in plan options. During the first execution, before a specific subplan becomes active, the optimizer makes a final decision about which option to use. The optimizer bases its choice on observations made during the execution up to this point. Thus, an adaptive query plan enables the [final plan](glossary.md) for a statement to differ from the [default plan](glossary.md).

## adaptive query optimization

A set of capabilities that enables the [adaptive optimizer](glossary.md) to make run-time adjustments to execution plans and discover additional information that can lead to better statistics. Adaptive optimization is helpful when existing statistics are not sufficient to generate an optimal plan.

## ADDM

See [Automatic Database Diagnostic Monitor (ADDM)](glossary.md).

## antijoin

A join that returns rows that fail to match the subquery on the right side. For example, an antijoin can list departments with no employees. Antijoins use the `NOT EXISTS` or `NOT IN` constructs.

## approximate query processing

A set of optimization techniques that speed analytic queries by calculating results within an acceptable range of error.

## automatic capture filter

A SQL plan management feature that enables you to specify the eligibility criteria for [automatic initial plan capture](glossary.md).

## Automatic Database Diagnostic Monitor (ADDM)

ADDM is self-diagnostic software built into Oracle Database. ADDM examines and analyzes data captured in [Automatic Workload Repository (AWR)](glossary.md) to determine possible database performance problems.

## automatic optimizer statistics collection

The automatic running of the `DBMS_STATS` package to collect optimizer statistics for all schema objects for which statistics are missing or stale.

## automatic initial plan capture

The mechanism by which the database automatically creates a SQL plan baseline for any repeatable SQL statement executed on the database. Enable automatic initial plan capture by setting the `OPTIMIZER_CAPTURE_SQL_PLAN_BASELINES` initialization parameter to `true` (the default is `false`).

See [repeatable SQL statement](glossary.md).

## automatic reoptimization

The ability of the optimizer to automatically change a plan on subsequent executions of a SQL statement. Automatic reoptimization can fix any suboptimal plan chosen due to incorrect optimizer estimates, from a suboptimal distribution method to an incorrect choice of degree of parallelism.

## automatic SQL tuning

The work performed by [Automatic SQL Tuning Advisor](glossary.md) it runs as an automated task within system maintenance windows.

## Automatic SQL Tuning Advisor

SQL Tuning Advisor when run as an automated maintenance task. Automatic SQL Tuning runs during system maintenance windows as an automated maintenance task, searching for ways to improve the execution plans of high-load SQL statements.

See [SQL Tuning Advisor](glossary.md).

## Automatic Tuning Optimizer

The optimizer when invoked by SQL Tuning Advisor. In SQL tuning mode, the optimizer performs additional analysis to check whether it can further improve the plan produced in normal mode. The optimizer output is not an execution plan, but a series of actions, along with their rationale and expected benefit for producing a significantly better plan.

## Automatic Workload Repository (AWR)

The infrastructure that provides services to Oracle Database components to collect, maintain, and use statistics for problem detection and self-tuning.

## AWR

See [Automatic Workload Repository (AWR)](glossary.md).

## AWR snapshot

A set of data for a specific time that is used for performance comparisons. The delta values captured by the snapshot represent the changes for each statistic over the time period. Statistics gathered by are queried from memory. You can display the gathered data in both reports and views.

## band join

A special type of nonequijoin in which key values in one data set must fall within the specified range (“band”) of the second data set.

## base cardinality

For a table, the total number of rows in the table.

## baseline

In the context of [AWR](glossary.md), the interval between two AWR snapshots that represent the database operating at an optimal level.

## bind-aware cursor

A bind-sensitive cursor that is eligible to use different plans for different bind values. After a cursor has been made bind-aware, the optimizer chooses plans for future executions based on the bind value and its [cardinality](glossary.md) estimate.

## bind-sensitive cursor

A cursor whose optimal plan may depend on the value of a bind variable. The database monitors the behavior of a bind-sensitive cursor that uses different bind values to determine whether a different plan is beneficial.

## bind variable

A placeholder in a SQL statement that must be replaced with a valid value or value address for the statement to execute successfully. By using bind variables, you can write a SQL statement that accepts inputs or parameters at run time. The following query uses `v_empid` as a bind variable:

```
SELECT * FROM employees WHERE employee_id = :v_empid;
```

## bind variable peeking

The ability of the optimizer to look at the value in a bind variable during a [hard parse](glossary.md). By peeking at bind values, the optimizer can determine the selectivity of a `WHERE` clause condition as if literals had been used, thereby improving the plan.

## bitmap join index

A bitmap index for the join of two or more tables.

## bitmap piece

A subcomponent of a single bitmap index entry. Each indexed column value may have one or more bitmap pieces. The database uses bitmap pieces to break up an index entry that is large in relation to the size of a block.

## B-tree index

An index organized like an upside-down tree. A B-tree index has two types of blocks: branch blocks for searching and leaf blocks that store values. The leaf blocks contain every indexed data value and a corresponding rowid used to locate the actual row. The "B" stands for "balanced" because all leaf blocks automatically stay at the same depth.

## bulk load

A `CREATE TABLE AS SELECT` or `INSERT INTO ... SELECT` operation.

## bushy join tree

A join tree in which the left or the right child of an internal node can be a join node. Nodes in a bushy join tree may have recursive structures in both its descendents.

## cardinality

The number of rows that is expected to be or is returned by an operation in an execution plan.

## Cartesian join

A join in which one or more of the tables does not have any join conditions to any other tables in the statement. The [optimizer](glossary.md) joins every row from one data source with every row from the other data source, creating the Cartesian product of the two sets.

## child cursor

The cursor containing the plan, compilation environment, and other information for a statement whose text is stored in a [parent cursor](glossary.md). The parent cursor is number `0`, the first child is number `1`, and so on. Child cursors reference the same SQL text as the parent cursor, but are different. For example, two queries with the text `SELECT * FROM t` use different cursors when they reference two different tables named `t`.

## cluster scan

An access path for a table cluster. In an indexed table cluster, Oracle Database first obtains the rowid of one of the selected rows by scanning the cluster index. Oracle Database then locates the rows based on this rowid.

## column group

A set of columns that is treated as a unit.

## column group statistics

Extended statistics gathered on a group of columns treated as a unit.

## column statistics

Statistics about columns that the [optimizer](glossary.md) uses to determine optimal execution plans. Column statistics include the number of distinct column values, low value, high value, and number of nulls.

## complex view merging

The merging of views containing the `GROUP BY` or `DISTINCT` keywords.

## composite database operation

In a [database operation](glossary.md), the activity between two points in time in a database session, with each session defining its own beginning and end points. A session can participate in at most one composite database operation at a time.

## concurrency

Simultaneous access of the same data by many users. A multiuser database management system must provide adequate concurrency controls so that data cannot be updated or changed improperly, compromising data integrity.

## concurrent statistics gathering mode

A mode that enables the database to simultaneously gather optimizer statistics for multiple tables in a schema, or multiple partitions or subpartitions in a table. Concurrency can reduce the overall time required to gather statistics by enabling the database to fully use multiple CPUs.

## condition

A combination of one or more expressions and logical operators that returns a value of `TRUE`, `FALSE`, or `UNKNOWN`.

## cost

A numeric internal measure that represents the estimated resource usage for an [execution plan](glossary.md). The lower the cost, the more efficient the plan.

## cost-based optimizer (CBO)

The legacy name for the optimizer. In earlier releases, the cost-based optimizer was an alternative to the rule-based optimizer (RBO).

## cost model

The internal optimizer model that accounts for the [cost](glossary.md) of the I/O, CPU, and network resources that a query is predicted to use.

## cumulative statistics

A count such as the number of block reads. Oracle Database generates many types of cumulative statistics for the system, sessions, and individual SQL statements.

## cursor

A handle or name for a [private SQL area](glossary.md) in the PGA. Because cursors are closely associated with private SQL areas, the terms are sometimes used interchangeably.

## cursor cache

See [shared SQL area](glossary.md).

## cursor merging

Combining cursors to save space in the shared SQL area. If the optimizer creates a plan for a [bind-aware cursor](glossary.md), and if this plan is the same as an existing cursor, then the optimizer can merge the cursors.

## cursor-duration temporary table

A temporary, in-memory table that stores query results for the duration of a cursor. For complex operations such as `WITH` clause queries and star transformations, this optimization enhances the materialization of intermediate results from repetitively used subqueries. In this way, cursor-duration temporary tables improve performance and optimizes I/O.

## data flow operator (DFO)

The unit of work between data redistribution stages in a parallel query.

## data skew

Large variations in the number of duplicate values in a column.

## database operation

A set of database tasks defined by end users or application code, for example, a batch job or ETL processing.

## default plan

For an [adaptive plan](glossary.md), the execution plan initially chosen by the optimizer using the statistics from the data dictionary. The default plan can differ from the [final plan](glossary.md).

## disabled plan

A plan that a database administrator has manually marked as ineligible for use by the optimizer.

## degree of parallelism (DOP)

The number of parallel execution servers associated with a single operation. Parallel execution is designed to effectively use multiple CPUs. Oracle Database parallel execution framework enables you to either explicitly choose a specific degree of parallelism or to rely on Oracle Database to automatically control it.

## dense key

A numeric key that is stored as a native integer and has a range of values.

## dense grouping key

A key that represents all grouping keys whose grouping columns come from a specific fact table or dimension.

## dense join key

A key that represents all join keys whose join columns come from a particular fact table or dimension.

## density

A decimal number between `0` and `1` that measures the selectivity of a column. Values close to `1` indicate that the column is [unselective](glossary.md), whereas values close to `0` indicate that this column is more selective.

## direct path read

A single or multiblock read into the PGA, bypassing the SGA.

## driving table

The table to which other tables are joined. An analogy from programming is a for loop that contains another for loop. The outer for loop is the analog of a driving table, which is also called an outer table.

## dynamic performance view

A view created on dynamic performance tables, which are virtual tables that record current database activity. The dynamic performance views are called fixed views because they cannot be altered or removed by the database administrator. They are also called `V$` views because they begin with the string `V$` (`GV$` in Oracle RAC).

## dynamic plan

A set of subplan groups. A subplan group is set of subplans. In an [adaptive query plan](glossary.md), the optimizer chooses a subplan at run time depending on the statistics obtained by the statistics collector.

## dynamic statistics

An optimization technique in which the database executes a [recursive SQL](glossary.md) statement to scan a small random sample of a table's blocks to estimate predicate selectivities.

## dynamic statistics level

The level that controls both when the database gathers dynamic statistics, and the size of the sample that the optimizer uses to gather the statistics. Set the dynamic statistics level using either the `OPTIMIZER_DYNAMIC_SAMPLING` initialization parameter or a statement [hint](glossary.md).

## enabled plan

In [SQL plan management](glossary.md), a plan that is eligible for use by the optimizer.

## endpoint number

A number that uniquely identifies a bucket in a [histogram](glossary.md). In frequency and hybrid histograms, the endpoint number is the cumulative frequency of endpoints. In height-balanced histograms, the endpoint number is the bucket number.

## endpoint repeat count

In a hybrid histogram, the number of times the [endpoint value](glossary.md) is repeated, for each endpoint (bucket) in the histogram. By using the repeat count, the optimizer can obtain accurate estimates for almost popular values.

## endpoint value

An endpoint value is the highest value in the range of values in a [histogram](glossary.md) bucket.

## equijoin

A join whose join condition contains an equality operator.

## estimator

The component of the optimizer that determines the overall cost of a given [execution plan](glossary.md).

## execution plan

The combination of steps used by the database to execute a SQL statement. Each step either retrieves rows of data physically from the database or prepares them for the session issuing the statement. You can override execution plans by using a [hint](glossary.md).

## execution tree

A tree diagram that shows the flow of row sources from one step to another in an [execution plan](glossary.md).

## expected cardinality

For a table, the estimated number of rows the table has after all filter predicates have been applied to the table.

## expression

A combination of one or more values, operators, and SQL functions that evaluates to a value. For example, the expression `2*2` evaluates to `4`. In general, expressions assume the data type of their components.

## expression statistics

A type of extended statistics that improves optimizer estimates when a `WHERE` clause has predicates that use expressions.

## extended statistics

A type of [optimizer statistics](glossary.md) that improves estimates for [cardinality](glossary.md) when multiple predicates exist or when predicates contain an [expression](glossary.md).

## extensible optimizer

An optimizer capability that enables authors of user-defined functions and indexes to create statistics collection, selectivity, and cost functions that the optimizer uses when choosing an execution plan. The optimizer cost model is extended to integrate information supplied by the user to assess CPU and I/O cost.

## extension

A column group or an expression. The statistics collected for column groups and expressions are called [extended statistics](glossary.md).

## external table

A read-only table whose metadata is stored in the database but whose data in stored in files outside the database. The database uses the metadata describing external tables to expose their data as if they were relational tables.

## filter condition

A `WHERE` clause component that eliminates rows from a single object referenced in a SQL statement.

## final plan

In an [adaptive plan](glossary.md), the plan that executes to completion. The [default plan](glossary.md) can differ from the final plan.

## fixed object

A dynamic performance table or its index. The fixed objects are owned by `SYS`. Fixed object tables have names beginning with `X$` and are the base tables for the `V$` views.

## fixed plan

An [accepted plan](glossary.md) that is marked as preferred, so that the optimizer considers only the fixed plans in the [SQL plan baseline](glossary.md). You can use fixed plans to influence the plan selection process of the optimizer.

## frequency histogram

A type of histogram in which each distinct column value corresponds to a single bucket. An analogy is sorting coins: all pennies go in bucket 1, all nickels go in bucket 2, and so on.

## full outer join

A combination of a left and right outer join. In addition to the inner join, the database uses nulls to preserve rows from both tables that have not been returned in the result of the inner join. In other words, full outer joins join tables together, yet show rows with no corresponding rows in the joined tables.

## full table scan

A scan of table data in which the database sequentially reads all rows from a table and filters out those that do not meet the selection criteria. All data blocks under the high water mark are scanned.

## global temporary table

A special temporary table that stores intermediate session-private data for a specific duration.

## hard parse

The steps performed by the database to build a new executable version of application code. The database must perform a hard parse instead of a soft parse if the parsed representation of a submitted statement does not exist in the [shared SQL area](glossary.md).
