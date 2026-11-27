### System Configuration Comparison

The System Configuration Comparison section compares the database configurations used in the two snapshot sets. For example, the report compares the System Global Area (SGA) and log buffer sizes. Any differences in the configurations are quantified as percentages differed in the %Diff column.

### Load Profile

The Load Profile section compares the workloads used in the two snapshot sets. Any differences in the workloads are quantified as percentages differed in the %Diff column.

### Top 5 Timed Events

The Top 5 Timed Events section displays the five timed events or operations that consumed the highest percentage of total database time (DB time) in each of the snapshot sets.

## Details of the AWR Compare Periods Report

The details section follows the report summary of the AWR Compare Periods report, and provides extensive information about the snapshot sets and workloads used in the report.

The report details contains the following sections:

-   [Time Model Statistics](comparing-database-performance-over-time.md)
    
-   [Operating System Statistics](comparing-database-performance-over-time.md)
    
-   [Wait Events](comparing-database-performance-over-time.md)
    
-   [Service Statistics](comparing-database-performance-over-time.md)
    
-   [SQL Statistics](comparing-database-performance-over-time.md)
    
-   [Instance Activity Statistics](comparing-database-performance-over-time.md)
    
-   [I/O Statistics](comparing-database-performance-over-time.md)
    
-   [Advisory Statistics](comparing-database-performance-over-time.md)
    
-   [Wait Statistics](comparing-database-performance-over-time.md)
    
-   [Undo Segment Summary](comparing-database-performance-over-time.md)
    
-   [Latch Statistics](comparing-database-performance-over-time.md)
    
-   [Segment Statistics](comparing-database-performance-over-time.md)
    
-   [In-Memory Segment Statistics](comparing-database-performance-over-time.md)
    
-   [Dictionary Cache Statistics](comparing-database-performance-over-time.md)
    
-   [Library Cache Statistics](comparing-database-performance-over-time.md)
    
-   [Memory Statistics](comparing-database-performance-over-time.md)
    
-   [Streams Statistics](comparing-database-performance-over-time.md)
    

### Time Model Statistics

The Time Model Statistics section compares time model statistics in the two snapshot sets. The time model statistics are ordered based on the difference in total DB time spent on a particular type of operation between the two snapshot sets, and are listed in descending order. Time model statistics at the top of this section have the greatest differential between the two snapshot sets, and the related operations may be possible causes for performance degradation over time.

> See Also:
> 
> "[Time Model Statistics](measuring-database-performance.md)" for information about time model statistics

### Operating System Statistics

The Operating System Statistics section compares operating system statistics in the two snapshot sets. This section provides an overall state of the operating system during each of the two periods being compared.

### Wait Events

The Wait Events section compares the wait events in the two snapshot sets.

The first section lists the classes of wait events, including user I/O and system I/O. The classes are listed in descending order by absolute value of the % of DB time column.

The second section lists the wait events. The wait events are ordered based on the difference in total DB time spent on the wait event between the two snapshot sets, and are listed in descending order. Wait events at the top of this section have the greatest differential between the two snapshot sets, and may be possible causes for performance degradation over time.

> See Also:
> 
> "[Wait Events Statistics](measuring-database-performance.md)" for information about wait events and wait classes

### Service Statistics

The Service Statistics section compares services in the two snapshot sets. The services are ordered based on the difference in total DB time spent on a particular service between the two snapshot sets, and are listed in descending order.

### SQL Statistics

The SQL Statistics section compares the top SQL statements in the two snapshot sets. The SQL statements are ordered based on different comparison methods, but in all cases, the top ten SQL statements with the greatest differential between the two snapshot sets are shown.

The SQL statements shown in this section may be possible causes for performance degradation over time, and are ordered based on the following categories:

-   [Top 10 SQL Comparison by Execution Time](comparing-database-performance-over-time.md)
    
-   [Top 10 SQL Comparison by CPU Time](comparing-database-performance-over-time.md)
    
-   [Top 10 SQL Comparison by Buffer Gets](comparing-database-performance-over-time.md)
    
-   [Top 10 SQL Comparison by Physical Reads](comparing-database-performance-over-time.md)
    
-   [Top 10 SQL Comparison by Executions](comparing-database-performance-over-time.md)
    
-   [Top 10 SQL Comparison by Parse Calls](comparing-database-performance-over-time.md)
    
-   [Complete List of SQL Text](comparing-database-performance-over-time.md)
    

#### Top 10 SQL Comparison by Execution Time

SQL statements in this subsection are ordered based on the difference in total DB time spent processing the SQL statement between the two snapshot sets and are listed in descending order.

SQL statements shown in this subsection that consumed a high percentage of DB time in the one time period, but not in the other, are likely the high-load SQL statements that caused the performance degradation and should be investigated. Review the SQL statements in the [Complete List of SQL Text](comparing-database-performance-over-time.md) subsection of the report and tune them, if necessary.

> See Also:
> 
> [Oracle Database SQL Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TGSQL-GUID-B653E5F3-F078-4BBC-9516-B892960046A2) for information about tuning SQL statements

#### Top 10 SQL Comparison by CPU Time

SQL statements in this subsection are ordered based on the difference in CPU time spent processing the SQL statement between the two snapshot sets, and are listed in descending order.

#### Top 10 SQL Comparison by Buffer Gets

SQL statements in this subsection are ordered based on the difference in the number of total buffer cache reads or buffer gets made when processing the SQL statement between the two snapshot sets, and are listed in descending order.

#### Top 10 SQL Comparison by Physical Reads

SQL statements in this subsection are ordered based on the difference in the number of physical reads made when processing the SQL statement between the two snapshot sets, and are listed in descending order.

#### Top 10 SQL Comparison by Executions

SQL statements in this subsection are ordered based on the difference in the number of executions per second (based on DB time) when processing the SQL statement between the two snapshot sets, and are listed in descending order.

#### Top 10 SQL Comparison by Parse Calls

SQL statements in this subsection are ordered based on the difference in the number of total parses made when processing the SQL statement between the two snapshot sets, and are listed in descending order. Parsing is one stage in the processing of a SQL statement.

When an application issues a SQL statement, the application makes a parse call to Oracle Database. Making parse calls can greatly affect the performance of a database and should be minimized as much as possible.

> See Also:
> 
> [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT116) for information about parsing

#### Complete List of SQL Text

This subsection displays the SQL text of all SQL statements listed in the SQL Statistics section.

### Instance Activity Statistics

The Instance Activity Statistics section compares the statistic values of instance activity between the two snapshot sets. For each statistic, the value of the statistic is shown along with the differentials measured by DB time, elapsed time, and per transaction.

The instance activity statistics are categorized into the following subsections:

-   [Key Instance Activity Statistics](comparing-database-performance-over-time.md)
    
-   [Other Instance Activity Statistics](comparing-database-performance-over-time.md)
    

#### Key Instance Activity Statistics

This subsection displays the difference in key instance activity statistic values between the two snapshot sets.

#### Other Instance Activity Statistics

This subsection displays the difference in instance activity for all other statistics between the two snapshot sets.

### I/O Statistics

The I/O Statistics section compares the I/O operations performed on tablespaces and database files between the two snapshot sets. A drastic increase in I/O operations between the two snapshots may be the cause of performance degradation over time.

For each tablespace or database file, the difference in the number of reads, writes, and buffer cache waits (or buffer gets) are quantified as a percentage. The database files are ordered based on different comparison methods, but in all cases, the top 10 database files with the greatest differential between the two snapshot sets are shown.

The I/O statistics are divided into the following categories:

-   [Tablespace I/O Statistics](comparing-database-performance-over-time.md)
    
-   [Top 10 File Comparison by I/O](comparing-database-performance-over-time.md)
    
-   [Top 10 File Comparison by Read Time](comparing-database-performance-over-time.md)
    
-   [Top 10 File Comparison by Buffer Waits](comparing-database-performance-over-time.md)
    

#### Tablespace I/O Statistics

Tablespaces shown in this subsection are ordered by the difference in the number of normalized I/Os performed on the tablespace between the two snapshot sets, and are listed in descending order. Normalized I/Os are the sum of average reads and writes per second.

#### Top 10 File Comparison by I/O

Database files shown in this subsection are ordered by the difference in the number of normalized I/Os performed on the database file between the two snapshot sets, and are listed in descending order. Normalized I/Os are the sum of average reads and writes per second.

#### Top 10 File Comparison by Read Time

Database files shown in this subsection are ordered by the difference in the percentage of DB time spent reading data from the database file between the two snapshot sets, and are listed in descending order.

#### Top 10 File Comparison by Buffer Waits

Database files shown in this subsection are ordered by the difference in the number of buffer waits (waits caused during a free buffer lookup in the buffer cache) performed on the database file between the two snapshot sets, and are listed in descending order.

### Advisory Statistics

The Advisory Statistics section compares program global area (PGA) memory statistics between the two snapshot sets, and is divided into the following categories:

-   [PGA Aggregate Summary](comparing-database-performance-over-time.md)
    
-   [PGA Aggregate Target Statistics](comparing-database-performance-over-time.md)
    

#### PGA Aggregate Summary

This subsection compares the PGA cache hit ratio between the two snapshot sets.

#### PGA Aggregate Target Statistics

This subsection compares the key statistics related to the automatic PGA memory management between the two snapshot sets.

### Wait Statistics

The Wait Statistics section compares statistics for buffer waits and enqueues between the two snapshot sets.

The wait statistics are divided into the following categories:

-   [Buffer Wait Statistics](comparing-database-performance-over-time.md)
    
-   [Enqueue Activity](comparing-database-performance-over-time.md)
    

#### Buffer Wait Statistics

This subsection compares buffer waits between the two snapshot sets. Buffer waits happen during a free buffer lookup in the buffer cache.

#### Enqueue Activity

This subsection compares enqueue activities between the two snapshot sets. Enqueues are shared memory structures (or locks) that serialize access to database resources and can be associated with a session or transaction.

> See Also:
> 
> [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-94B7C247-F152-43EB-9482-35B35EDBA934) for information about enqueues

### Undo Segment Summary

The Undo Segment Summary section compares the use of undo segments in the two periods. The chart compares the number of undo blocks in the two periods, the number of transactions that use those blocks, and the maximum length of queries. The STO/OOS column indicates the number of snapshot too old and out of space counts.

### Latch Statistics

The Latch Statistics section compares the number of total sleeps for latches between the two snapshot sets in descending order.

Latches are simple, low-level serialization mechanisms to protect shared data structures in the SGA. For example, latches protect the list of users currently accessing the database and the data structures describing the blocks in the buffer cache. A server or background process acquires a latch for a very short time while manipulating or looking up one of these structures. The implementation of latches is operating system dependent, particularly in regard to whether and how long a process will wait for a latch.

### Segment Statistics

The Segment Statistics section compares segments, or database objects (such as tables and indexes), between the two snapshot sets. The segments are ordered based on different comparison methods, but in all cases the top five segments with the greatest differential between the two snapshot sets are shown.

The segments shown in this may be the causes of performance degradation over time, and are ordered based on the following categories:

-   [Top 5 Segments Comparison by Logical Reads](comparing-database-performance-over-time.md)
    
-   [Top 5 Segments Comparison by Physical Reads](comparing-database-performance-over-time.md)
    
-   [Top 5 Segments Comparison by Row Lock Waits](comparing-database-performance-over-time.md)
    
-   [Top 5 Segments Comparison by ITL Waits](comparing-database-performance-over-time.md)
    
-   [Top 5 Segments Comparison by Buffer Busy Waits](comparing-database-performance-over-time.md)
    

#### Top 5 Segments Comparison by Logical Reads

Segments shown in this subsection are ordered based on the difference in the number of logical reads (total number of reads from disk or memory) performed on the segment between the two snapshot sets, and are listed in descending order.

If an extremely high percentage of logical reads are made on a database object, then the associated SQL statements should be investigated to determine if data access to the database object need to be tuned using an index or a materialized view.

> See Also:
> 
> [Oracle Database SQL Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TGSQL591) for information about optimizing data access paths

#### Top 5 Segments Comparison by Physical Reads

Segments shown in this subsection are ordered based on the difference in the number of physical reads (such as disk reads) performed on the segment between the two snapshot sets, and are listed in descending order.

#### Top 5 Segments Comparison by Row Lock Waits

Segments shown in this subsection are ordered based on the difference in the number of waits on row locks for the segment between the two snapshot sets, and are listed in descending order.

Row-level locks are primarily used to prevent two transactions from modifying the same row. When a transaction needs to modify a row, a row lock is acquired.

> See Also:
> 
> [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT020) for information about row locks

#### Top 5 Segments Comparison by ITL Waits

Segments shown in this subsection are ordered based on the difference in the number of interested transaction list (ITL) waits for the segment between the two snapshot sets, and are listed in descending order.

#### Top 5 Segments Comparison by Buffer Busy Waits

Segments shown in this subsection are ordered based on the difference in the number of buffer busy waits for the segment between the two snapshot sets, and are listed in descending order.

### In-Memory Segment Statistics

The In-Memory Segment Statistics section compares in-memory segment statistics between the two snapshot sets and lists the top in-memory segments based on number of scans, database block changes, populate CU activities, and repopulate CU activities. These statistics provide an insight into how in-memory segments are utilized by user workload. The In-Memory Segment Statistics section is displayed in AWR Compare Periods report only if Oracle Database has in-memory activity.

### Dictionary Cache Statistics

The Dictionary Cache Statistics section compares the number of get requests performed on the dictionary cache between the two snapshot sets in descending order. The difference is measured by the number of get requests per second of both total DB time and elapsed time.

The dictionary cache is a part of the SGA that stores information about the database, its structures, and its users. The dictionary cache also stores descriptive information (or metadata) about schema objects, which is accessed by Oracle Database during the parsing of SQL statements.

> See Also:
> 
> "[Data Dictionary Cache Concepts](tuning-shared-pool-and-large-pool.md)" for information about the dictionary cache

### Library Cache Statistics

The Library Cache Statistics section compares the number of get requests performed on the library cache between the two snapshot sets in descending order. The difference is measured by the number of get requests per second of both total DB time and elapsed time.

The library cache is a part of the SGA that stores table information, object definitions, SQL statements, and PL/SQL programs.

> See Also:
> 
> "[Library Cache Concepts](tuning-shared-pool-and-large-pool.md)" for information about the library cache

### Memory Statistics

The Memory Statistics section compares process and SGA memory statistics between the two snapshot sets, and is divided into the following categories:

-   [Process Memory Summary](comparing-database-performance-over-time.md)
    
-   [SGA Memory Summary](comparing-database-performance-over-time.md)
    
-   [SGA Breakdown Difference](comparing-database-performance-over-time.md)
    

#### Process Memory Summary

This subsection summarizes the memory use of processes in the two time periods. The process categories include SQL, PL/SQL, and other.

#### SGA Memory Summary

This subsection summarizes the SGA memory configurations for the two snapshot sets.

#### SGA Breakdown Difference

This subsection compares SGA memory usage for each of its subcomponents between the two snapshot sets. The difference is measured based on the percentage changed in the beginning and ending values of memory usage between the two snapshot sets.

### Advanced Queuing Statistics

The Advanced Queuing Statistics section compares CPU time, I/O time, and other statistics.

## Supplemental Information in the AWR Compare Periods Report

The supplemental information is at the end of the AWR Compare Periods report, and provides information that is useful but not essential about the snapshot sets and workloads used in the report.

The supplemental information contains the following sections:

-   [init.ora Parameters](comparing-database-performance-over-time.md)
    
-   [Complete List of SQL Text](comparing-database-performance-over-time.md)
    

### init.ora Parameters

The init.ora Parameters section lists all the initialization parameter values for the first snapshot set. Any changes in the values of the initialization parameters between the two snapshot sets are listed for the second snapshot set with the changed value shown.

### Complete List of SQL Text

The Complete List of SQL Text section lists each statement contained in the workloads by SQL ID and shows the text of the SQL statement.
