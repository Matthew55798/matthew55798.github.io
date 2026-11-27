This chapter describes Oracle Database automatic features for performance diagnosing and tuning.

This chapter contains the following topics:

-   [Overview of the Automatic Database Diagnostic Monitor](automatic-performance-diagnostics.md)
    
-   [Setting Up ADDM](automatic-performance-diagnostics.md)
    
-   [Diagnosing Database Performance Problems with ADDM](automatic-performance-diagnostics.md)
    
-   [ADDM Views](automatic-performance-diagnostics.md)
    

> See Also:
> 
> [Oracle Database 2 Day + Performance Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT020) for information about using Oracle Enterprise Manager Cloud Control (Cloud Control) to diagnose and tune the database with the Automatic Database Diagnostic Monitor

# Overview of the Automatic Database Diagnostic Monitor

The Automatic Workload Repository (AWR) stores performance related statics for an Oracle database. The Automatic Database Diagnostic Monitor (ADDM) is a diagnostic tool that analyzes the AWR data on a regular basis, locates root causes of any performance problems, provides recommendations for correcting the problems, and identifies non-problem areas of the system. Because AWR is a repository of historical performance data, ADDM can analyze performance issues after the event, often saving time and resources in reproducing a problem.

In most cases, ADDM output should be the first place that a DBA looks when notified of a performance problem. ADDM provides the following benefits:

-   Automatic performance diagnostic report every hour by default
    
-   Problem diagnosis based on decades of tuning expertise
    
-   Time-based quantification of problem impacts and recommendation benefits
    
-   Identification of root cause, not symptoms
    
-   Recommendations for treating the root causes of problems
    
-   Identification of non-problem areas of the system
    
-   Minimal overhead to the system during the diagnostic process
    

Tuning is an iterative process, and fixing one problem can cause the bottleneck to shift to another part of the system. Even with the benefit of ADDM analysis, it can take multiple tuning cycles to reach acceptable system performance. ADDM benefits apply beyond production systems; on development and test systems, ADDM can provide an early warning of performance issues.

This section contains the following topics:

-   [ADDM Analysis](automatic-performance-diagnostics.md)
    
-   [Using ADDM with Oracle Real Application Clusters](automatic-performance-diagnostics.md)
    
-   [Using ADDM in a Multitenant Environment](automatic-performance-diagnostics.md)
    
-   [Real-Time ADDM Analysis](automatic-performance-diagnostics.md)
    
-   [ADDM Analysis Results](automatic-performance-diagnostics.md)
    
-   [Reviewing ADDM Analysis Results: Example](automatic-performance-diagnostics.md)
    

> Note:
> 
> Data visibility and privilege requirements may differ when using ADDM features with pluggable databases (PDBs). For information about how manageability features, including ADDM features, work in a multitenant container database (CDB), see [Oracle Multitenant Administrator’s Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=MULTI-GUID-DF42C0D3-8968-4810-9327-9D176337D356).

## ADDM Analysis

An ADDM analysis can be performed on a pair of AWR snapshots and a set of instances from the same database. The pair of AWR snapshots define the time period for analysis, and the set of instances define the target for analysis.

If you are using Oracle Real Application Clusters (Oracle RAC), then ADDM has three analysis modes:

-   Database
    
    In Database mode, ADDM analyzes all instances of the database.
    
-   Instance
    
    In Instance mode, ADDM analyzes a particular instance of the database.
    
-   Partial
    
    In Partial mode, ADDM analyzes a subset of all database instances.
    

If you are not using Oracle RAC, then ADDM can only function in Instance mode because only one instance of the database exists.

An ADDM analysis is performed each time an AWR snapshot is taken and the results are saved in the database. The time period analyzed by ADDM is defined by the last two snapshots (the last hour by default). ADDM will always analyze the specified instance in Instance mode. For non-Oracle RAC or single instance environments, the analysis performed in the Instance mode is the same as a database-wide analysis. If you are using Oracle RAC, then ADDM also analyzes the entire database in Database mode, as described in "[Using ADDM with Oracle Real Application Clusters](automatic-performance-diagnostics.md)".

After ADDM completes its analysis, you can view the ADDM results using either Cloud Control, or `DBMS_ADDM` package subprograms, or `DBA_ADDM_*` and `DBA_ADVISOR_*` views.

ADDM analysis is performed top down, first identifying symptoms, and then refining them to reach the root causes of performance problems. The goal of the analysis is to reduce a single throughput metric called `DB` `time`. `DB` `time` is the fundamental measure of database performance, and is the cumulative time spent by the database in processing user requests. It includes wait time and CPU time of all non-idle user foreground sessions. `DB` `time` is displayed in the `V$SESS_TIME_MODEL` and `V$SYS_TIME_MODEL` views.

By reducing `DB` `time`, the database is able to support more user requests using the same resources, which increases throughput. The problems reported by ADDM are sorted by the amount of `DB` `time` they are responsible for. System areas that are not responsible for a significant portion of `DB` `time` are reported as non-problem areas.

The types of problems that ADDM considers include the following:

-   CPU bottlenecks - Is the system CPU bound by Oracle Database or some other application?
    
-   Undersized Memory Structures - Are the Oracle Database memory structures, such as the SGA, PGA, and buffer cache, adequately sized?
    
-   I/O capacity issues - Is the I/O subsystem performing as expected?
    
-   High-load SQL statements - Are there any SQL statements which are consuming excessive system resources?
    
-   High-load PL/SQL execution and compilation, and high-load Java usage
    
-   Oracle RAC specific issues - What are the global cache hot blocks and objects; are there any interconnect latency issues?
    
-   Sub-optimal use of Oracle Database by the application - Are there problems with poor connection management, excessive parsing, or application level lock contention?
    
-   Database configuration issues - Is there evidence of incorrect sizing of log files, archiving issues, excessive checkpoints, or sub-optimal parameter settings?
    
-   Concurrency issues - Are there buffer busy problems?
    
-   Hot objects and top SQL for various problem areas
    

> Note:
> 
> This is not a comprehensive list of all problem types that ADDM considers in its analysis.

ADDM also documents the non-problem areas of the system. For example, wait event classes that are not significantly impacting the performance of the system are identified and removed from the tuning consideration at an early stage, saving time and effort that would be spent on items that do not impact overall system performance.

> See Also:
> 
> -   [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN30340) for information about the `V$SESS_TIME_MODEL` and `V$SYS_TIME_MODEL` views
>     
> -   "[Time Model Statistics](measuring-database-performance.md)" for a discussion of time model statistics and `DB` `time`
>     
> -   [Oracle Database Concepts](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT008) for information about server processes

## Using ADDM with Oracle Real Application Clusters

If you are using Oracle RAC, then run ADDM in Database analysis mode to analyze the throughput performance of all instances of the database. In Database mode, ADDM considers DB time as the sum of the database time for all database instances. Using the Database analysis mode enables you to view all findings that are significant to the entire database in a single report, instead of reviewing a separate report for each instance.

The Database mode report includes findings about database resources (such as I/O and interconnect). The report also aggregates findings from the various instances if they are significant to the entire database. For example, if the CPU load on a single instance is high enough to affect the entire database, then the finding appears in the Database mode analysis, which points to the particular instance responsible for the problem.

> See Also:
> 
> [Oracle Real Application Clusters Administration and Deployment Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=RACAD-GUID-42E1B55A-4685-4CED-98CA-1BB576650D1A) for information about using ADDM with Oracle RAC

## Using ADDM in a Multitenant Environment

Starting with Oracle Database 12c, ADDM is enabled by default in the root container of a multitenant container database (CDB). Starting with Oracle Database 19c, you can also use ADDM in a pluggable database (PDB).

In a CDB, ADDM works in the same way as it works in a non-CDB, that is, the ADDM analysis is performed each time an AWR snapshot is taken on a CDB root or a PDB, and the ADDM results are stored on the same database system where the snapshot is taken. The time period analyzed by ADDM is defined by the last two snapshots (the last hour by default).

After ADDM completes its analysis, you can view the ADDM results using any of the following methods:

-   Using Enterprise Manager Cloud Control (Cloud Control)
    
-   Using the `DBA_ADDM_*` and `DBA_ADVISOR_*` views
    

> Note:
> 
> -   ADDM is enabled by default in a CDB root.
> -   ADDM does not work in a PDB by default, because automatic AWR snapshots are disabled by default in a PDB. To use ADDM in a PDB, you must enable automatic AWR snapshots in the PDB.
> -   A user whose current container is the CDB root can view ADDM results for the entire CDB. The ADDM results can include information about multiple PDBs. ADDM results related to a PDB are not included if the PDB is unplugged. The ADDM results stored on the CDB root cannot be viewed when the current container is a PDB.
> -   ADDM results on a PDB provide only PDB-specific findings and recommendations. A user whose current container is a PDB can view ADDM results for the current PDB only. The ADDM results exclude findings that apply to the CDB as a whole, for example, I/O problems relating to the buffer cache size.
> -   Enabling AWR snapshots on a PDB does not change the ADDM report on the CDB root.
> -   AWR data on a PDB cannot be accessed from the CDB root.

PDB-Level ADDM Restrictions

Unlike in a non-CDB, ADDM does not report the following issues in a PDB, because these issues apply to a CDB as a whole and do not apply to an individual PDB:

-   I/O problems due to:
    
    -   undersized buffer cache
    -   undersized streams pool
    -   excessive temporary writes
    -   excessive checkpoint writes
    -   excessive undo writes
    -   excessive PQ checkpoint writes
    -   excessive truncate writes
    -   excessive tablespace DDL checkpoint
    -   I/O capacity limit
-   SQL hard parsing issues due to:
    
    -   cursor aging
    -   out-of-memory failed parse
-   SGA sizing issues
    

ADDM also does not report the following issues in a PDB, because these issues cannot be resolved at a PDB level:

-   Cluster messaging related issues, such as network latency, congestion, contention, and lost blocks
    
-   Log file switch waits on archiving and on checkpoint incomplete
    
-   Too many free-buffer waits
    
-   Contention on log buffer waits
    
-   Waits due to CPU bottleneck
    
-   Operating system VM paging
    
-   Session slot wait event
    
-   CPU quantum wait event
    
-   RMAN related wait events, such as PQ queued wait event, PGA limit wait event, and I/O queue wait event
    

> See Also:
> 
> -   "[Enabling ADDM in a Pluggable Database](automatic-performance-diagnostics.md)" for information about how to enable ADDM in a PDB
>     
> -   "[ADDM Views](automatic-performance-diagnostics.md)" for more information about the ADDM views `DBA_ADDM_*` and `DBA_ADVISOR_*`
>     
> -   "[Diagnosing Database Performance Problems with ADDM](automatic-performance-diagnostics.md)" for information about how to run ADDM in an Oracle database using the `DBMS_ADDM` package subprograms
>     
> -   [Oracle Database 2 Day + Performance Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT020) for information about how to run ADDM in an Oracle database using Cloud Control

### Enabling ADDM in a Pluggable Database

ADDM does not work in a pluggable database (PDB) by default, because automatic AWR snapshots are disabled by default in a PDB. To use ADDM in a PDB, you must enable automatic AWR snapshots in the PDB by setting the `AWR_PDB_AUTOFLUSH_ENABLED` initialization parameter to `TRUE` and AWR snapshot interval greater than 0.

To enable ADDM in a PDB:

1.  Set the `AWR_PDB_AUTOFLUSH_ENABLED` initialization parameter to `TRUE` in the PDB using the following command:
    
    ```
    SQL> ALTER SYSTEM SET AWR_PDB_AUTOFLUSH_ENABLED=TRUE;
    ```
    
2.  Set the AWR snapshot interval greater than 0 in the PDB using the command as shown in the following example:
    
    ```
    SQL> EXEC dbms_workload_repository.modify_snapshot_settings(interval=>60);
    ```
    

> See Also:
> 
> -   [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-08FA21BC-8FB1-4C51-BEEA-139C734D17A7) for more information about the `AWR_PDB_AUTOFLUSH_ENABLED` initialization parameter
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS-GUID-E2B46878-1BDB-4789-8A21-016A625530F1) for more information about the `DBMS_WORKLOAD_REPOSITORY.MODIFY_SNAPSHOT_SETTINGS` procedure

## Real-Time ADDM Analysis

Introduced in Oracle Enterprise Manager Cloud Control (Cloud Control) 12c, Real-Time ADDM helps you to analyze and resolve problems in unresponsive or hung databases that traditionally require you to restart the database. Real-Time ADDM runs through a set of predefined criteria to analyze the current performance of the database. After analyzing the problem, Real-Time ADDM helps you to resolve the identified issues—such as deadlocks, hangs, shared pool contention, and other exception situations—without having to restart the database.

This section describes Real-Time ADDM and contains the following topics:

-   [Real-Time ADDM Connection Modes](automatic-performance-diagnostics.md)
    
-   [Real-Time ADDM Triggers](automatic-performance-diagnostics.md)
    
-   [Real-Time ADDM Trigger Controls](automatic-performance-diagnostics.md)
    

> See Also:
> 
> [Oracle Database 2 Day + Performance Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT523) for information about using Real-Time ADDM with Cloud Control

### Real-Time ADDM Connection Modes

Depending on the database state, Real-Time ADDM uses two different types of connection modes when connecting to the database using Cloud Control:

-   Normal connection
    
    In this mode, Real-Time ADDM performs a normal JDBC connection to the database. This mode is intended to perform extensive performance analysis of the database when some connectivity is available.
    
-   Diagnostic connection
    
    In this mode, Real-Time ADDM performs a latch-less connection to the database. This mode is intended for extreme hang situations when a normal JDBC connection is not possible.
    

### Real-Time ADDM Triggers

Starting with Oracle Database 12c, Real-Time ADDM proactively detects transient database performance issues. To do this, Real-Time ADDM runs automatically every 3 seconds and uses in-memory data to diagnose any performance spikes in the database.

Real-Time ADDM triggers an analysis automatically when a performance problem is detected, as described in the following steps:

1.  Every 3 seconds, the manageability monitor process (MMON) performs an action to obtain performance statistics without lock or latch.
    
2.  The MMON process checks these statistics and triggers a Real-Time ADDM analysis if any of the issues listed in [Table 7-1](automatic-performance-diagnostics.md) are detected.
    
3.  The MMON slave process creates the report and stores it in the AWR.
    
    To view metadata for the report, use the `DBA_HIST_REPORTS` view.
    

[Table 7-1](automatic-performance-diagnostics.md) lists the issues and conditions that trigger a Real-Time ADDM analysis.

Table 7-1 Triggering Issues and Conditions for Real-Time ADDM

| Issue                 | Condition                                                                                  |
| --------------------- | ------------------------------------------------------------------------------------------ |
| High load             | Average active sessions are greater than 3 times the number of CPU cores                   |
| I/O bound             | I/O impact on active sessions based on single block read performance                       |
| CPU bound             | Active sessions are greater than 10% of total load and CPU utilization is greater than 50% |
| Over-allocated memory | Memory allocations are over 95% of physical memory                                         |
| Interconnect bound    | Based on single block interconnect transfer time                                           |
| Session limit         | Session limit is close to 100%                                                             |
| Process limit         | Process limit is close to 100%                                                             |
| Hung session          | Hung sessions are greater than 10% of total sessions                                       |
| Deadlock detected     | Any deadlock is detected                                                                   |

> See Also:
> 
> [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN23881) for information about the `DBA_HIST_REPORTS` view

### Real-Time ADDM Trigger Controls

To ensure that the automatic triggers do not consume too many system resources and overwhelm the system, Real-Time ADDM employs the following controls:

-   Duration between reports
    
    If a Real-Time ADDM report was created in the past 5 minutes by the automatic trigger, then no new reports will be generated.
    
-   Oracle RAC control
    
    Automatic triggers are local to the database instance. For Oracle RAC, only one database instance can create a Real-Time ADDM report at a given time because a lock is required and a query is performed by the MMON slave process before the report is actually generated.
    
-   Repeated triggers
    
    An automatic trigger for any issue must have an impact of 100% or higher than the previous report with the same triggering issue within the past 45 minutes. For example, if a report is triggered for active sessions with an impact of 8 sessions, then in order for another report to trigger within the next 45 minutes, there must be at least 16 active sessions. In this case, the reported problem with the database is becoming more severe over time. On the other hand, if the same report is being generated once every 45 minutes, then the database is experiencing a persistent problem that has a consistent impact.
    
-   Newly identified issues
    
    If a new issue is detected (that was not previously detected within the past 45 minutes), then a new report is generated. For example, if a report is triggered for 8 active sessions and a new deadlock issue is detected, then a new report is generated regardless of the new active sessions load.
    

## ADDM Analysis Results

In addition to problem diagnostics, ADDM recommends possible solutions. ADDM analysis results are represented as a set of findings. See [Example 7-1](automatic-performance-diagnostics.md) for an example of an ADDM analysis result. Each ADDM finding can belong to one of the following types:

-   Problem findings describe the root cause of a database performance problem.
    
-   Symptom findings contain information that often lead to one or more problem findings.
    
-   Information findings are used for reporting information that are relevant to understanding the performance of the database, but do not constitute a performance problem (such as non-problem areas of the database and the activity of automatic database maintenance).
    
-   Warning findings contain information about problems that may affect the completeness or accuracy of the ADDM analysis (such as missing data in AWR).
    

Each problem finding is quantified by an impact that is an estimate of the portion of `DB` `time` caused by the finding's performance issue. A problem finding can be associated with a list of recommendations for reducing the impact of the performance problem. The types of recommendations include:

-   Hardware changes: adding CPUs or changing the I/O subsystem configuration
    
-   Database configuration: changing initialization parameter settings
    
-   Schema changes: hash partitioning a table or index, or using automatic segment-space management (ASSM)
    
-   Application changes: using the cache option for sequences or using bind variables
    
-   Using other advisors: running SQL Tuning Advisor on high-load SQL or running Segment Advisor on hot objects
    

A list of recommendations can contain various alternatives for solving the same problem; you do not have to apply all the recommendations to solve a specific problem. Each recommendation has a benefit which is an estimate of the portion of `DB` `time` that can be saved if the recommendation is implemented. Recommendations are composed of actions and rationales. You must apply all the actions of a recommendation to gain the estimated benefit. The rationales are used for explaining why the set of actions were recommended and to provide additional information to implement the suggested recommendation.
