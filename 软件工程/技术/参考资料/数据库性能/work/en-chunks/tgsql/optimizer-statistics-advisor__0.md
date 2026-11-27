# 18 Analyzing Statistics Using Optimizer Statistics Advisor

Optimizer Statistics Advisor analyzes how optimizer statistics are gathered, and then makes recommendations.

## About Optimizer Statistics Advisor

Optimizer Statistics Advisor is built-in diagnostic software that analyzes the quality of statistics and statistics-related tasks.

The advisor task runs automatically in the maintenance window, but you can also run it on demand. You can then view the advisor report. If the advisor makes recommendations, then in some cases you can run system-generated scripts to implement them.

The following figure provides a conceptual overview of Optimizer Statistics Advisor.

Figure 18-1 Optimizer Statistics Advisor

![alt=Description of Figure 18-1 follows](.img/tgsql_tgsql_vm_093.png)  
[Description of "Figure 18-1 Optimizer Statistics Advisor"](img_text/tgsql_vm_093.md)

### Purpose of Optimizer Statistics Advisor

Optimizer Statistics Advisor inspects how optimizer statistics are gathered.

The advisor automatically diagnoses problems in the existing practices for gathering statistics. The advisor does not gather a new or alternative set of optimizer statistics. The output of the advisor is a report of findings and recommendations, which helps you follow best practices for gathering statistics.

Optimizer statistics play a significant part in determining the execution plan for queries. Therefore, it is critical for the optimizer to gather and maintain accurate and up-to-date statistics. The optimizer provides the `DBMS_STATS` package, which evolves from release to release, for this purpose. Typically, users develop their own strategies for gathering statistics based on specific workloads, and then use homegrown scripts to implement these strategies.

#### Problems with a Traditional Script-Based Approach

The advantage of the scripted approach is that the scripts are typically tested and reviewed. However, the owner of suboptimal legacy scripts may not change them for fear of causing plan changes.

The traditional approach has the following problems:

-   Legacy scripts may not keep pace with new best practices, which can change from release to release.
    
    Frequently, successive releases add enhancements to histograms, sampling, workload monitoring, concurrency, and other optimizer-related features. For example, starting in Oracle Database 12c, Oracle recommends setting `AUTO_SAMPLE_SIZE` instead of a percentage. However, legacy scripts typically specify a sampling percentage, which may lead to suboptimal execution plans.
    
-   Resources are wasted on unnecessary statistics gathering.
    
    A script may gather statistics multiple times each day on the same table.
    
-   Automatic statistics gathering jobs do not guarantee accurate and up-to-date statistics.
    
    For example, sometimes the automatic statistics gathering job is not running because an initialization parameter combination disables it, or the job is terminated. Moreover, sometimes the automatic job maintenance window is insufficient because of resource constraints, or because too many objects require statistics collection. Jobs that stop running before gathering all statistics cause either no statistics or stale statistics for some objects, which can in turn cause suboptimal plans.
    
-   Statistics can sometimes be missing, stale, or incorrect.
    
    For example, statistics may be inconsistent between a table and its index, or between tables with a primary key-foreign key relationship. Alternatively, a statistics gathering job may have been disabled by accident, or you may be unaware that a script has failed.
    
-   Lack of knowledge of the problem can be time-consuming and resource-intensive.
    
    For example, a service request might seek a resolution to a problem, unaware that the problem is caused by suboptimal statistics. The diagnosis might require a great deal of time emailing scripts of the problematic queries, enabling traces, and investigating traces.
    
-   Recommended fixes may not be feasible.
    
    Performance engineers may recommend changing the application code that maintains statistics. In some organizations, this requirement may be difficult or impossible to satisfy.
    

#### Advantages of Optimizer Statistics Advisor

An advisor-based approach offers better scalability and maintainability than the traditional approach.

If best practices change in a new release, then Optimizer Statistics Advisor encodes these practices in its rules. In this way, the advisor always provides the most up-to-date recommendations.

The advisor analyzes how you are currently gathering statistics (using manual scripts, explicitly setting parameters, and so on), the effectiveness of existing statistics gathering jobs, and the quality of the gathered statistics. Optimizer Statistics Advisor does not gather a new or alternative set of optimizer statistics, and so does not affect the workload. Rather, Optimizer Statistics Advisor analyzes information stored in the data dictionary, and then stores the findings and recommendations in the database.

Optimizer Statistics Advisor provides the following advantages over the traditional approach:

-   Provides easy-to-understand reports
    
    The advisor applies rules to generate findings, recommendations, and actions.
    
-   Supplies scripts to implement necessary fixes without requiring changes to application code
    
    When you implement a recommended action, benefit accrues to every execution of the improved statements. For example, if you set a global preference so that the sample size is `AUTO_SAMPLE_SIZE` rather than a suboptimal percentage, then every plan based on the improved statistics can benefit from this change.
    
-   Runs a predefined task named `AUTO_STATS_ADVISOR_TASK` once every day in the maintenance window
    
    For the automated job to run, the `STATISTICS_LEVEL` initialization parameter must be set to `TYPICAL` or `ALL`.
    
-   Supplies an API in the `DBMS_STATS` package that enables you to create and run tasks manually, store findings and recommendations in data dictionary views, generate reports for the tasks, and implement corrections when necessary
    
-   Integrates with existing tools
    
    The advisor integrates with SQL Tuning Advisor and AWR, which summarize the Optimizer Statistics Advisor results.
    

### Optimizer Statistics Advisor Concepts

Optimizer Statistics Advisor uses the same advisor framework as Automatic Database Diagnostic Monitor (ADDM), SQL Performance Analyzer, and other advisors.

#### Components of Optimizer Statistics Advisor

The Optimizer Statistics Optimizer framework stores its metadata in data dictionary and dynamic performance views.

The following Venn diagram shows the relationships among rules, findings, recommendations, and actions for Optimizer Statistics Advisor. For example, all findings are derived from rules, but not all rules generate findings.

Figure 18-2 Optimizer Statistics Advisor Components

![alt=Description of Figure 18-2 follows](.img/tgsql_tgsql_vm_091.png)  
[Description of "Figure 18-2 Optimizer Statistics Advisor Components"](img_text/tgsql_vm_091.md)

##### Rules for Optimizer Statistics Advisor

An **Optimizer Statistics Advisor rule** is an Oracle-supplied standard by which Optimizer Statistics Advisor performs its checks.

The rules embody Oracle best practices based on the current feature set. If the best practices change from release to release, then the Optimizer Statistics Advisor rules also change.

The advisor organizes rules into the following classes:

-   System
    
    This class checks the preferences for statistics collection, status of the automated statistics gathering job, use of SQL plan directives, and so on. Rules in this class have the value `SYSTEM` in `V$STATS_ADVISOR_RULES.RULE_TYPE`.
    
-   Operation
    
    This class checks whether statistics collection uses the defaults, test statistics are created using the `SET_*_STATS` procedures, and so on. Rules in this class have the value `OPERATION` in `V$STATS_ADVISOR_RULES.RULE_TYPE`.
    
-   Object
    
    This class checks for the quality of the statistics, staleness of statistics, unnecessary collection of statistics, and so on. Rules in this class have the value `OBJECT` in `V$STATS_ADVISOR_RULES.RULE_TYPE`.
    

The rules check for the following problems:

-   How to gather statistics
    
    For example, one rule might specify the recommended setting for an initialization parameter. Another rule might specify that statistics should be gathered at the schema level.
    
-   When to gather statistics
    
    For example, the advisor may recommend that the maintenance window for the automatic statistics gathering job should be enabled, or that the window should be extended.
    
-   How to improve the efficiency of statistics gathering
    
    For example, a rule might specify that default parameters should be used in `DBMS_STATS`, or that statistics should not be set manually.
    

In `V$STATS_ADVISOR_RULES`, each rule has a unique string ID that is usable in the `DBMS_STATS` procedures and reports. You can use a [rule filter](glossary.md) to specify rules that Optimizer Statistics Advisor should check. However, you cannot write new rules.

Example 18-1 Listing Rules in V$STATS\_ADVISOR\_RULES

The following query, with sample output, lists a subset of the rules in `V$STATS_ADVISOR_RULES`. The rules may change from release to release.

```
SET LINESIZE 208
SET PAGESIZE 100
COL ID FORMAT 99
COL NAME FORMAT a33
COL DESCRIPTION FORMAT a62

SELECT RULE_ID AS ID, NAME, RULE_TYPE, DESCRIPTION 
FROM   V$STATS_ADVISOR_RULES 
WHERE  RULE_ID BETWEEN 1 AND 12
ORDER BY RULE_ID;

ID NAME                            RULE_TYPE DESCRIPTION
-- ------------------------------- --------- ------------------------------------------
 1 UseAutoJob                      SYSTEM    Use Auto Job for Statistics Collection
 2 CompleteAutoJob                 SYSTEM    Auto Statistics Gather Job should complete 
                                             successfully
 3 MaintainStatsHistory            SYSTEM    Maintain Statistics History
 4 UseConcurrent                   SYSTEM    Use Concurrent preference for Statistics
                                             Collection
 5 UseDefaultPreference            SYSTEM    Use Default Preference for Stats Collection
 6 TurnOnSQLPlanDirective          SYSTEM    SQL Plan Directives should not be disabled
 7 AvoidSetProcedures              OPERATION Avoid Set Statistics Procedures
 8 UseDefaultParams                OPERATION Use Default Parameters in Statistics 
                                             Collection Proc.
 9 UseGatherSchemaStats            OPERATION Use gather_schema_stats procedure
10 AvoidInefficientStatsOprSeq     OPERATION Avoid inefficient statistics operation
                                             sequences
11 AvoidUnnecessaryStatsCollection OBJECT    Avoid unnecessary statistics collection
12 AvoidStaleStats                 OBJECT    Avoid objects with stale or no statistics

12 rows selected.
```

> See Also:
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-C19D0FE4-3D40-45E3-B695-F5862CBF42C4) to learn more about `V$STATS_ADVISOR_RULES`

##### Findings for Optimizer Statistics Advisor

A finding results when Optimizer Statistics Advisor examines the evidence stored in the database and concludes that the rules were not followed.

To generate findings, Optimizer Statistics Advisor executes a task, which is invoked either automatically or manually. This task analyzes the statistics history stored in the data dictionary, the statistics operation log, and the current statistics footprint that exists in `SYSAUX`. For example, the advisor queries `DBA_TAB_STATISTICS` and `DBA_IND_STATISTICS` to determine whether statistics are stale, or whether a discrepancy exists between the numbers of rows.

Typically, Optimizer Statistics Advisor generates a finding when a specific rule is not followed or is violated, although some findings—such as object staleness—provide only information. For example, a finding may show that `DBMS_STATS.GATHER_TABLE_STATS` has used `ESTIMATE_PERCENT=>0.01`, which violates the `ESTIMATE_PERCENT=>AUTO_SAMPLE_SIZE` rule.

A finding corresponds to exactly one rule. However, a rule can generate many findings.

> See Also:
> 
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-01FAB8ED-E4A3-4C3E-8FE2-88717DCDDA06) to learn more about `DBMS_STATS`
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-C567F729-3748-4DFE-A22C-115CB7575D63) to learn more about `ALL_TAB_STATISTICS`

##### Recommendations for Optimizer Statistics Advisor

Based on each finding, Optimizer Statistics Advisor makes recommendations on how to achieve better statistics.

For example, the advisor might discover a violation to the rule of not using sampling when gathering statistics, and recommend specifying `AUTO_SAMPLE_SIZE` instead. The advisor stores the recommendations in `DBA_ADVISOR_RECOMMENDATIONS`.

Multiple recommendations may exist for a single finding. In this case, you must investigate to determine which recommendation to follow. Each recommendation includes one or more rationales that explain why Optimizer Statistics Advisor makes its recommendation. In some cases, findings may not generate recommendations.

> See Also:
> 
> -   "[Guideline for Setting the Sample Size](gathering-optimizer-statistics.md)" to learn the guideline for the sample size
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-A6E04D5A-5F3E-4DB7-AD7C-AB109439A80A) to learn about `DBA_ADVISOR_RECOMMENDATIONS`

##### Actions for Optimizer Statistics Advisor

An Optimizer Statistics Advisor action is a SQL or PL/SQL script that implements recommendations. When feasible, recommendations have corresponding actions. The advisor stores actions in `DBA_ADVISOR_ACTIONS`.

For example, Optimizer Statistics Advisor executes a task that performs the following steps:

1.  Checks rules
    
    The advisor checks conformity to the rule that stale statistics should be avoided.
    
2.  Generates finding
    
    The advisor discovers that a number of objects have no statistics.
    
3.  Generates recommendation
    
    The advisor recommends gathering statistics on the objects with no statistics.
    
4.  Generates action
    
    The advisor generates a PL/SQL script that executes `DBMS_STATS.GATHER_DATABASE_STATS`, supplying a list of objects that need to have statistics gathered.
    

> See Also:
> 
> -   "[Statistics Preference Overrides](options-for-optimizer-statistics-gathering.md)" to learn how to override statistics gathering preferences
>     
> -   "[Guideline for Setting the Sample Size](gathering-optimizer-statistics.md)" to learn more about `AUTO_SAMPLE_SIZE`
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-1D63E30C-4B9B-44A6-B03A-8D983906CB3F) to learn about `DBA_ADVISOR_ACTIONS`

#### Operational Modes for Optimizer Statistics Advisor

Optimizer Statistics Advisor supports both an automated and manual mode.

-   Automated
    
    The predefined task `AUTO_STATS_ADVISOR_TASK` runs automatically in the maintenance window once per day. The task runs as part of the automatic optimizer statistics collection client. The automated task generates findings and recommendations, but does not implement actions automatically.
    
    As for any other task, you can configure the automated task, and generate reports. If the report recommends actions, then you can implement the actions manually.
    
-   Manual
    
    You can create your own task using the `DBMS_STATS.CREATE_ADVISOR_TASK` function, and then run it at any time using the `EXECUTE_ADVISOR_TASK` procedure.
    
    Unlike the automated task, the manual task can implement actions automatically. Alternatively, you can configure the task to generate a PL/SQL script, which you can then run manually.
    

> See Also:
> 
> -   "[Configuring Automatic Optimizer Statistics Collection](gathering-optimizer-statistics.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-FD355A10-E6FA-47A3-9228-A269905A156D) to learn more about `DBMS_STATS.CREATE_ADVISOR_TASK`

### Command-Line Interface to Optimizer Statistics Advisor

Perform Optimizer Statistics Advisor tasks using the `DBMS_STATS` PL/SQL package.

Table 18-1 DBMS\_STATS APIs for Task Creation and Deletion

| PL/SQL Procedure or Function | Description                                                                                                                                                                                                     |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CREATE_ADVISOR_TASK`        | Creates an advisor task for Optimizer Statistics Advisor. If the task name is already specified, then the advisor uses the specified task name; otherwise, the advisor automatically generates a new task name. |
| `DROP_ADVISOR_TASK`          | Deletes an Optimizer Statistics Advisor task and all its result data.                                                                                                                                           |

Table 18-2 DBMS\_STATS APIs for Task Execution

| PL/SQL Procedure or Function | Description                                                                                                                                                                                                |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `EXECUTE_ADVISOR_TASK`       | Executes a previously created Optimizer Statistics Advisor task.                                                                                                                                           |
| `INTERRUPT_ADVISOR_TASK`     | Interrupts a currently executing Optimizer Statistics Advisor task. The task ends its operations as it would in a normal exit, enabling you to access intermediate results. You can resume the task later. |
| `CANCEL_ADVISOR_TASK`        | Cancels an Optimizer Statistics Advisor task execution, and removes all intermediate results of the current execution.                                                                                     |
| `RESET_ADVISOR_TASK`         | Resets an Optimizer Statistics Advisor task execution to its initial state. Call this procedure on a task that is not currently executing.                                                                 |
| `RESUME_ADVISOR_TASK`        | Resumes the Optimizer Statistics Advisor task execution that was most recently interrupted.                                                                                                                |

Table 18-3 DBMS\_STATS APIs for Advisor Reports

| PL/SQL Procedure or Function | Description                                                  |
| ---------------------------- | ------------------------------------------------------------ |
| `REPORT_STATS_ADVISOR_TASK`  | Reports the results of an Optimizer Statistics Advisor task. |
| `GET_ADVISOR_RECS`           | Generates a recommendation report on the given item.         |

Table 18-4 DBMS\_STATS APIs for Task and Filter Configuration

| PL/SQL Procedure or Function    | Description                                                                                                                               |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `CONFIGURE_ADVISOR_TASK`        | Configures the Optimizer Statistics Advisor lists for the execution, reporting, script generation, and implementation of an advisor task. |
| `GET_ADVISOR_OPR_FILTER`        | Creates an operation filter for a statistics operation.                                                                                   |
| `CONFIGURE_ADVISOR_RULE_FILTER` | Configures the rule filter for an Optimizer Statistics Advisor task.                                                                      |
| `CONFIGURE_ADVISOR_OPR_FILTER`  | Configures the operation filter for an Optimizer Statistics Advisor task.                                                                 |
| `CONFIGURE_ADVISOR_OBJ_FILTER`  | Configures the object filter for an Optimizer Statistics Advisor task.                                                                    |
| `SET_ADVISOR_TASK_PARAMETER`    | Updates the value of an Optimizer Statistics Advisor task parameter. Valid parameters are `TIME_LIMIT` and `OP_START_TIME`.               |

Table 18-5 DBMS\_STATS APIs for Implementation of Recommended Actions

| PL/SQL Procedure or Function | Description                                                                                                                                                         |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SCRIPT_ADVISOR_TASK`        | Gets the script that implements the recommended actions for the problems found by the advisor. You can check this script, and then choose which actions to execute. |
| `IMPLEMENT_ADVISOR_TASK`     | Implements the actions recommended by the advisor based on results from a specified Optimizer Statistics Advisor execution.                                         |

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS150) to learn about the `DBMS_STATS` package

## Basic Tasks for Optimizer Statistics Advisor

This section explains the basic workflow for using Optimizer Statistics Advisor. All procedures and functions are in the `DBMS_STATS` package.

The following figure shows the automatic and manual paths in the workflow. If `AUTO_STATS_ADVISOR_TASK` runs automatically in the maintenance window, then your workflow begins by querying the report. In the manual workflow, you must use PL/SQL to create and execute the tasks.

Figure 18-3 Basic Tasks for Optimizer Statistics Advisor

![alt=Description of Figure 18-3 follows](.img/tgsql_tgsql_vm_092.png)  
[Description of "Figure 18-3 Basic Tasks for Optimizer Statistics Advisor"](img_text/tgsql_vm_092.md)

Typically, you perform Optimizer Statistics Advisor steps in the sequence shown in the following table.

Table 18-6 Optimizer Statistics Advisor Workflow

| Step | Description                                                                                                                                                                                                                                                                                            | To Learn More                                                                                                                                                                                         |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | Create an Optimizer Advisor task using `DBMS_STATS.CREATE_ADVISOR_TASK` (manual workflow only).                                                                                                                                                                                                        | "[Creating an Optimizer Statistics Advisor Task](optimizer-statistics-advisor.md)"                                                                                                                    |
| 2    | Optionally, list executions of advisor tasks by querying `DBA_ADVISOR_EXECUTIONS`.                                                                                                                                                                                                                     | "[Listing Optimizer Statistics Advisor Tasks](optimizer-statistics-advisor.md)"                                                                                                                       |
| 3    | Optionally, configure a filter for the task using the `DBMS_STATS.CONFIGURE_ADVISOR_*_FILTER` procedures.                                                                                                                                                                                              | "[Creating Filters for an Optimizer Advisor Task](optimizer-statistics-advisor.md)"                                                                                                                   |
| 4    | Execute the advisor task using `DBMS_STATS.EXECUTE_ADVISOR_TASK` (manual workflow only).                                                                                                                                                                                                               | "[Executing an Optimizer Statistics Advisor Task](optimizer-statistics-advisor.md)"                                                                                                                   |
| 5    | Generate an advisor report.                                                                                                                                                                                                                                                                            | "[Generating a Report for an Optimizer Statistics Advisor Task](optimizer-statistics-advisor.md)"                                                                                                     |
| 6    | Implement the recommendations in either of following ways: -   Implement all recommendations automatically using `DBMS_STATS.IMPLEMENT_ADVISOR_TASK`. -   Generate a PL/SQL script that implements recommendations using `DBMS_STATS.SCRIPT_ADVISOR_TASK`, edit this script, and then run it manually. | "[Implementing Actions Recommended by Optimizer Statistics Advisor](optimizer-statistics-advisor.md)" and "[Generating a Script Using Optimizer Statistics Advisor](optimizer-statistics-advisor.md)" |

Example 18-2 Basic Script for Optimizer Statistics Advisor in Manual Workflow

This script illustrates a basic Optimizer Statistics Advisor session. It creates a task, executes it, generates a report, and then implements the recommendations.

```
DECLARE
  v_tname   VARCHAR2(128) := 'my_task';
  v_ename   VARCHAR2(128) := NULL;
  v_report  CLOB := null;
  v_script  CLOB := null;
  v_implementation_result CLOB;
BEGIN
  -- create a task
  v_tname := DBMS_STATS.CREATE_ADVISOR_TASK(v_tname);

  -- execute the task
  v_ename := DBMS_STATS.EXECUTE_ADVISOR_TASK(v_tname);

  -- view the task report
  v_report := DBMS_STATS.REPORT_ADVISOR_TASK(v_tname);
  DBMS_OUTPUT.PUT_LINE(v_report);

  -- implement all recommendations
  v_implementation_result := DBMS_STATS.IMPLEMENT_ADVISOR_TASK(v_tname);
END;
```

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS150) to learn about the `DBMS_STATS` package

### Creating an Optimizer Statistics Advisor Task

The `DBMS_STATS.CREATE_ADVISOR_TASK` function creates a task for Optimizer Statistics Advisor. If you do not specify a task name, then Optimizer Statistics Advisor generates one automatically.

Prerequisites

To execute this subprogram, you must have the `ADVISOR` privilege.

> Note:
> 
> This subprogram executes using invoker's rights.

To create an Optimizer Statistics Advisor task:

1.  In SQL\*Plus, log in to the database as a user with the necessary privileges.
    
2.  Execute the `DBMS_STATS.CREATE_ADVISOR_TASK` function in the following form, where `tname` is the name of the task and `ret` is the variable that contains the returned output:
    
    ```
    EXECUTE ret := DBMS_STATS.CREATE_ADVISOR_TASK('tname');
    ```
    
    For example, to create the task `opt_adv_task1`, use the following code:
    
    ```
    DECLARE
      v_tname VARCHAR2(32767);
      v_ret   VARCHAR2(32767);
    BEGIN
      v_tname := 'opt_adv_task1';
      v_ret := DBMS_STATS.CREATE_ADVISOR_TASK(v_tname);
    END;
    /
    ```
    
3.  Optionally, query `USER_ADVISOR_TASKS`:
    
    ```
    SELECT TASK_NAME, ADVISOR_NAME, CREATED, STATUS FROM USER_ADVISOR_TASKS;
    ```
    
    Sample output appears below:
    
    ```
    TASK_NAME       ADVISOR_NAME         CREATED   STATUS
    --------------- -------------------- --------- -----------
    OPT_ADV_TASK1   Statistics Advisor   05-SEP-16 INITIAL
    ```
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-B930CE9B-7461-4691-8AA9-7E424C3C2C8C) to learn more about `CREATE_ADVISOR_TASK`
