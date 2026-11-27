### Generating a Report for an Optimizer Statistics Advisor Task

The `DBMS_STATS.REPORT_ADVISOR_TASK` function generates a report for an Optimizer Statistics Advisor task.

The report contains the following sections:

-   General information
    
    This section describes the task name, execution name, creation date, and modification date.
    
-   Summary
    
    This section summarizes the findings and rules violated by the findings.
    
-   Findings
    
    Each finding section lists the relevant rule and findings. If the advisor has a recommendation, then the recommendation is described. In some cases, a recommendation also has a rationale.
    

The name of the automated Optimizer Statistics Advisor task is `AUTO_STATS_ADVISOR_TASK`. If you follow the automated workflow, then you only need to query the automatically generated report.

Prerequisites

To generate a report with the `DBMS_STATS.REPORT_ADVISOR_TASK` function, you must meet the following prerequisites:

-   To execute this subprogram, you must have the `ADVISOR` privilege.
    
-   You must be the owner of the task.
    

> Note:
> 
> This subprogram executes using invoker's rights.

The results of performing this task depend on the privileges of the executing user:

-   `SYSTEM` level
    
    Only users with both the `ANALYZE ANY` and `ANALYZE ANY DICTIONARY` privileges can perform this task on system-level rules.
    
-   Operation level
    
    The results depend on the following privileges:
    
    -   Users with both the `ANALYZE ANY` and `ANALYZE ANY DICTIONARY` privileges can perform this task for all statistics operations.
        
    -   Users with the `ANALYZE ANY` privilege but not the `ANALYZE ANY DICTIONARY` privilege can perform this task for statistics operations related to any schema except `SYS`.
        
    -   Users with the `ANALYZE ANY DICTIONARY` privilege but not the `ANALYZE ANY` privilege can perform this task for statistics operations related to their own schema and the `SYS` schema.
        
    -   Users with neither the `ANALYZE ANY` nor the `ANALYZE ANY DICTIONARY` privilege can only perform this operation for statistics operations relating to their own schema.
        
-   Object level
    
    Users can perform this task for any object for which they have statistics collection privileges.
    

To generate an Optimizer Statistics Advisor report:

1.  In SQL\*Plus, log in to the database as a user with `ADVISOR` privileges.
    
2.  Query the `DBMS_STATS.REPORT_ADVISOR_TASK` function output.
    
    Use the following query, where the placeholders have the following definitions:
    
    -   `tname` is the name of the task.
        
    -   `exec` is the name of the execution.
        
    -   `type` is the type of output: `TEXT`, `HTML`, or `XML`.
        
    -   `sect` is the section of the report: `SUMMARY`, `FINDINGS`, `ERRORS`, and `ALL`.
        
    -   `lvl` is the format of the report: `BASIC`, `TYPICAL`, `ALL`, or `SHOW_HIDDEN`.
        
    
    ```
    SET LINESIZE 3000
    SET LONG 500000
    SET PAGESIZE 0
    SET LONGCHUNKSIZE 100000
    
    SELECT DBMS_STATS.REPORT_ADVISOR_TASK('tname', 'exec', 'type', 
           'sect', 'lvl') AS REPORT
    FROM   DUAL;
    ```
    
    For example, to print a report for `AUTO_STATS_ADVISOR_TASK`, use the following query:
    
    ```
    SELECT DBMS_STATS.REPORT_ADVISOR_TASK('AUTO_STATS_ADVISOR_TASK', NULL,
           'TEXT', 'ALL', 'ALL') AS REPORT 
    FROM   DUAL;
    ```
    
    The following sample report shows four findings:
    
    ```
    GENERAL INFORMATION
    -------------------------------------------------------------------------------
     Task Name        : AUTO_STATS_ADVISOR_TASK
     Execution Name   : EXEC_136	
     Created          : 09-05-16 02:52:34 
     Last Modified    : 09-05-16 12:31:24 
    -------------------------------------------------------------------------------
    SUMMARY
    -------------------------------------------------------------------------------
     For execution EXEC_136 of task AUTO_STATS_ADVISOR_TASK, the Statistics Advisor
     has 4 findings. The findings are related to the following rules: 
     AVOIDSETPROCEDURES, USEDEFAULTPARAMS, USEGATHERSCHEMASTATS, NOTUSEINCREMENTAL. 
    Please refer to the finding section for detailed information.
    
    -------------------------------------------------------------------------------
    FINDINGS
    -------------------------------------------------------------------------------
     Rule Name:	    AvoidSetProcedures
     Rule Description:  Avoid Set Statistics Procedures				
     Finding:  There are 5 SET_[COLUMN|INDEX|TABLE|SYSTEM]_STATS procedures being	
               used for statistics gathering.
     Recommendation:  Do not use SET_[COLUMN|INDEX|TABLE|SYSTEM]_STATS procedures.
                      Gather statistics instead of setting them.			
     Rationale:  SET_[COLUMN|INDEX|TABLE|SYSTEM]_STATS will cause bad plans due to
                 wrong or inconsistent statistics.				   
    ----------------------------------------------------
     Rule Name:	    UseDefaultParams						
     Rule Description:  Use Default Parameters in Statistics Collection Procedures
     Finding:  There are 367 statistics operations using nondefault parameters.
     Recommendation:  Use default parameters for statistics operations.
     Example:
    
     -- Gathering statistics for 'SH' schema using all default parameter values:
     BEGIN dbms_stats.gather_schema_stats('SH'); END;
     Rationale:  Using default parameter values for statistics gathering operations
                 is more efficient.	
    ----------------------------------------------------
     Rule Name:	    UseGatherSchemaStats
     Rule Description:  Use gather_schema_stats procedure
     Finding:  There are 318 uses of GATHER_TABLE_STATS.
     Recommendation:  Use GATHER_SCHEMA_STATS instead of GATHER_TABLE_STATS.
     Example:
    
     -- Gather statistics for 'SH' schema:
     BEGIN dbms_stats.gather_schema_stats('SH'); END;
     Rationale:  GATHER_SCHEMA_STATS has more options available, including checking
                 for staleness and gathering statistics concurrently. Also it is
                 more maintainable for new tables added to the schema. If you only
                 want to gather statistics for certain tables in the schema, specify
                 them in the obj_filter_list parameter of GATHER_SCHEMA_STATS.						
    ----------------------------------------------------
     Rule Name:	    NotUseIncremental
    
     Rule Description:  Statistics should not be maintained incrementally when it is not
     Finding:  Incremental option has been turned on for 10 tables, which will not benefit
               from using the incremental option.
     Schema:
     SH
     Objects:
     CAL_MONTH_SALES_MV    
     CAL_MONTH_SALES_MV    
     CHANNELS
     COUNTRIES   
     CUSTOMERS    
     DIMENSION_EXCEPTIONS    
     FWEEK_PSCAT_SALES_MV    
     FWEEK_PSCAT_SALES_MV    
     PRODUCTS
     PROMOTIONS
     SUPPLEMENTARY_DEMOGRAPHICS 
     TIMES
    
     Recommendation:  Do not use the incremental option for statistics gathering on these 
                      objects.						
     Example:									
     --
     Turn off the incremental option for 'SH.SALES':
     dbms_stats.set_table_prefs('SH', 'SALES', 'INCREMENTAL', 'FALSE');
     Rationale:  The overhead of using the incremental option on these tables
                 outweighs the benefit of using the incremental option.
    ```
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-B930CE9B-7461-4691-8AA9-7E424C3C2C8C) to learn more about `REPORT_ADVISOR_TASK`

### Implementing Optimizer Statistics Advisor Recommendations

You can either implement all recommendations automatically using `DBMS_STATS.IMPLEMENT_ADVISOR_TASK`, or generate an editable script using `DBMS_STATS.SCRIPT_ADVISOR_TASK`.

#### Implementing Actions Recommended by Optimizer Statistics Advisor

The `DBMS_STATS.IMPLEMENT_ADVISOR_TASK` function implements the recommendations for a specified Optimizer Statistics Advisor task. If you do not specify an execution name, then Optimizer Statistics Advisor uses the most recent execution.

The simplest means of implementing recommendations is using `DBMS_STATS.IMPLEMENT_ADVISOR_TASK`. In this case, no generation of a script is necessary. You can specify that the advisor ignore the existing filters `(level=>'ALL')` or use the default, which honors the existing filters `(level=>'TYPICAL')`.

Prerequisites

To use `DBMS_STATS.IMPLEMENT_ADVISOR_TASK`, you must meet the following prerequisites:

-   To execute this subprogram, you must have the `ADVISOR` privilege.
    
-   You must be the owner of the task.
    

> Note:
> 
> This subprogram executes using invoker's rights.

The results of performing this task depend on the privileges of the executing user:

-   `SYSTEM` level
    
    Only users with both the `ANALYZE ANY` and `ANALYZE ANY DICTIONARY` privileges can perform this task on system-level rules.
    
-   Operation level
    
    The results depend on the following privileges:
    
    -   Users with both the `ANALYZE ANY` and `ANALYZE ANY DICTIONARY` privileges can perform this task for all statistics operations.
        
    -   Users with the `ANALYZE ANY` privilege but not the `ANALYZE ANY DICTIONARY` privilege can perform this task for statistics operations related to any schema except `SYS`.
        
    -   Users with the `ANALYZE ANY DICTIONARY` privilege but not the `ANALYZE ANY` privilege can perform this task for statistics operations related to their own schema and the `SYS` schema.
        
    -   Users with neither the `ANALYZE ANY` nor the `ANALYZE ANY DICTIONARY` privilege can only perform this operation for statistics operations relating to their own schema.
        
-   Object level
    
    Users can perform this task for any object for which they have statistics collection privileges.
    

To implement advisor actions:

1.  In SQL\*Plus, log in to the database as a user with the necessary privileges.
    
2.  Execute the `DBMS_STATS.IMPLEMENT_ADVISOR_TASK` function in the following form, where the placeholders have the following definitions:
    
    -   `tname` is the name of the task.
        
    -   `result` is the CLOB variable that contains a list of the recommendations that have been successfully implemented.
        
    -   `fltr_lvl` is the level of implementation: `TYPICAL` (existing filters honored) or `ALL` (filters ignored).
        
    
    ```
    BEGIN
      result := DBMS_STATS.IMPLEMENT_ADVISOR_TASK('tname', level => fltr_lvl);
    END;
    ```
    
    For example, to implement all recommendations for the task `opt_adv_task1`, use the following code:
    
    ```
    VARIABLE b_ret CLOB
    DECLARE
      v_tname VARCHAR2(32767);
    BEGIN
      v_tname := 'opt_adv_task1';
      :b_ret := DBMS_STATS.IMPLEMENT_ADVISOR_TASK(v_tname);
    END;
    /
    ```
    
3.  Optionally, print the XML output to confirm the implemented actions.
    
    For example, to print the XML returned in the previous step, use the following code (sample output included):
    
    ```
    SET LONG 10000
    SELECT XMLType(:b_ret) AS imp_results FROM DUAL;
    ```
    
    ```
    IMP_RESULTS
    ------------------------------------
    <implementation_results>
      <rule NAME="AVOIDSETPROCEDURES">
        <implemented>yes</implemented>
      </rule>
      <rule NAME="USEGATHERSCHEMASTATS">
        <implemented>yes</implemented>
      </rule>
      <rule NAME="AVOIDSETPROCEDURES">
        <implemented>yes</implemented>
      </rule>
      <rule NAME="USEGATHERSCHEMASTATS">
        <implemented>yes</implemented>
      </rule>
      <rule NAME="USEDEFAULTPARAMS">
        <implemented>no</implemented>
      </rule>
      <rule NAME="USEDEFAULTPARAMS">
        <implemented>yes</implemented>
      </rule>
      <rule NAME="NOTUSEINCREMENTAL">
        <implemented>yes</implemented>
      </rule>
    </implementation_results>
    ```
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-B930CE9B-7461-4691-8AA9-7E424C3C2C8C) to learn more about `DBMS_STATS.IMPLEMENT_ADVISOR_TASK`

#### Generating a Script Using Optimizer Statistics Advisor

The `DBMS_STATS.SCRIPT_ADVISOR_TASK` function generates an editable script with recommendations for a specified Optimizer Statistics Advisor task.

Unlike `IMPLEMENT_ADVISOR_TASK`, the `SCRIPT_ADVISOR_TASK` generates a script that you can edit before execution. The output script contains both comments and executable code. As with `IMPLEMENT_ADVISOR_TASK`, you can specify that the advisor ignore the existing filters `(level=>'ALL')` or use the default, which honors the existing filters `(level=>'TYPICAL')`. You can specify that the function returns the script as a CLOB and file, or only a CLOB.

Prerequisites

To use the `DBMS_STATS.SCRIPT_ADVISOR_TASK` function, you must meet the following prerequisites:

-   To execute this subprogram, you must have the `ADVISOR` privilege.
    
-   You must be the owner of the task.
    

> Note:
> 
> This subprogram executes using invoker's rights.

The results of performing this task depend on the privileges of the executing user:

-   `SYSTEM` level
    
    Only users with both the `ANALYZE ANY` and `ANALYZE ANY DICTIONARY` privileges can perform this task on system-level rules.
    
-   Operation level
    
    The results depend on the following privileges:
    
    -   Users with both the `ANALYZE ANY` and `ANALYZE ANY DICTIONARY` privileges can perform this task for all statistics operations.
        
    -   Users with the `ANALYZE ANY` privilege but not the `ANALYZE ANY DICTIONARY` privilege can perform this task for statistics operations related to any schema except `SYS`.
        
    -   Users with the `ANALYZE ANY DICTIONARY` privilege but not the `ANALYZE ANY` privilege can perform this task for statistics operations related to their own schema and the `SYS` schema.
        
    -   Users with neither the `ANALYZE ANY` nor the `ANALYZE ANY DICTIONARY` privilege can only perform this operation for statistics operations relating to their own schema.
        
-   Object level
    
    Users can perform this task for any object for which they have statistics collection privileges.
    

To generate an advisor script:

1.  In SQL\*Plus, log in to the database as a user with `ADVISOR` privileges.
    
2.  Execute the `DBMS_STATS.SCRIPT_ADVISOR_TASK` function in the following form, where the placeholders have the following definitions:
    
    -   `tname` is the name of the task.
        
    -   `exec` is the name of the execution (default is null).
        
    -   `dir` is the name of the directory (default is null).
        
    -   `result` is the CLOB variable that contains a list of the recommendations that have been successfully implemented.
        
    -   `filter_lvl` is the level of implementation: `TYPICAL` (existing filters honored) or `ALL` (filters ignored).
        
    
    ```
    BEGIN
      result := DBMS_STATS.SCRIPT_ADVISOR_TASK('tname', 
                execution_name => 'exec', dir_name => 'dir', 
                level => 'filter_lvl');
    END;
    ```
    
    For example, to generate a script that contains recommendations for the task `opt_adv_task1`, use the following code:
    
    ```
    VARIABLE b_script CLOB
    DECLARE
      v_tname VARCHAR2(32767);
    BEGIN
      v_tname := 'opt_adv_task1';
      :b_script := DBMS_STATS.SCRIPT_ADVISOR_TASK(v_tname);
    END;
    /
    ```
    
    > Note:
    > 
    > If you do not specify an execution name, then Optimizer Statistics Advisor uses the most recent execution.
    
3.  Print the script.
    
    For example, to print the script returned in the previous step, use the following code (sample output included):
    
    ```
    DECLARE
      v_len    NUMBER(10);
      v_offset NUMBER(10) :=1;
      v_amount NUMBER(10) :=10000;
    BEGIN
      v_len := DBMS_LOB.getlength(:b_script);
      WHILE (v_offset < v_len)
      LOOP
        DBMS_OUTPUT.PUT_LINE(DBMS_LOB.SUBSTR(:b_script,v_amount,v_offset));
        v_offset := v_offset + v_amount;
      END LOOP;
    END;
    /
    ```
    
    The following example shows a sample script:
    
    ```
    -- Script generated for the recommendations from execution EXEC_23
    -- in the statistics advisor task OPT_ADV_TASK1
    -- Script version 12.2
    
    -- No scripts will be provided for the rule AVOIDSETPROCEDURES.  Please check the 
    -- report for more details.
    -- No scripts will be provided for the rule USEGATHERSCHEMASTATS. Please check the 
    -- report for more details.
    -- No scripts will be provided for the rule AVOIDINEFFICIENTSTATSOPRSEQ. Please check 
    -- the report for more details.
    -- No scripts will be provided for the rule AVOIDUNNECESSARYSTATSCOLLECTION. Please
    -- check the report for more details.
    -- No scripts will be provided for the rule GATHERSTATSAFTERBULKDML. Please check the 
    -- report for more details.
    -- No scripts will be provided for the rule AVOIDDROPRECREATE. Please check the report 
    -- for more details.
    -- No scripts will be provided for the rule AVOIDOUTOFRANGE. Please check the report 
    -- for more details.
    -- No scripts will be provided for the rule AVOIDANALYZETABLE. Please check the report 
    -- for more details.
    -- No scripts will be provided for the rule AVOIDSETPROCEDURES. Please check the 
    -- report for more details.
    -- No scripts will be provided for the rule USEGATHERSCHEMASTATS. Please check the 
    -- report for more details.
    -- No scripts will be provided for the rule AVOIDINEFFICIENTSTATSOPRSEQ. Please 
    -- check the report for more details.
    -- No scripts will be provided for the rule AVOIDUNNECESSARYSTATSCOLLECTION. Please check 
    -- the report for more details.
    -- No scripts will be provided for the rule GATHERSTATSAFTERBULKDML. Please check the 
    -- report for more details.
    -- No scripts will be provided for the rule AVOIDDROPRECREATE. Please check the report 
    -- for more details.
    -- No scripts will be provided for the rule AVOIDOUTOFRANGE. Please check the report 
    -- for more details.
    -- No scripts will be provided for the rule AVOIDANALYZETABLE. Please check the report 
    -- for more details.
    
    -- Scripts for rule USEDEFAULTPARAMS
    -- Rule Description: Use Default Parameters in Statistics Collection Procedures
    -- Use the default preference value for parameters
    
    begin dbms_stats.set_global_prefs('PREFERENCE_OVERRIDES_PARAMETER', 'TRUE'); end;
    /
    
    -- Scripts for rule USEDEFAULTOBJECTPREFERENCE
    -- Rule Description: Use Default Object Preference for statistics collection
    -- Setting object-level preferences to default values
    -- setting CASCADE to default value for object level preference
    -- setting ESTIMATE_PERCENT to default value for object level preference
    -- setting METHOD_OPT to default value for object level preference
    -- setting GRANULARITY to default value for object level preference
    -- setting NO_INVALIDATE to default value for object levelpreference
    
    -- Scripts for rule USEINCREMENTAL
    -- Rule Description: Statistics should be maintained incrementally when it is
    -- beneficial.
    -- Turn on the incremental option for those objects for which using incremental is
    -- helpful.
    
    -- Scripts for rule UNLOCKNONVOLATILETABLE
    -- Rule Description: Statistics for objects with non-volatile should not be locked
    -- Unlock statistics for objects that are not volatile.
    
    -- Scripts for rule LOCKVOLATILETABLE
    -- Rule Description: Statistics for objects with volatile data should be locked
    -- Lock statistics for volatile objects.
    
    -- Scripts for rule NOTUSEINCREMENTAL
    -- Rule Description: Statistics should not be maintained incrementally when it is not
       beneficial
    -- Turn off incremental option for those objects for which using incremental is not
    -- helpful.
    
    begin dbms_stats.set_table_prefs('SH', 'CAL_MONTH_SALES_MV', 'INCREMENTAL', 'FALSE'); end;
    /
    begin dbms_stats.set_table_prefs('SH', 'CHANNELS', 'INCREMENTAL', 'FALSE'); end;
    /
    begin dbms_stats.set_table_prefs('SH', 'COUNTRIES', 'INCREMENTAL', 'FALSE'); end;
    /
    begin dbms_stats.set_table_prefs('SH', 'CUSTOMERS', 'INCREMENTAL', 'FALSE'); end;
    /
    begin dbms_stats.set_table_prefs('SH', 'DIMENSION_EXCEPTIONS', 'INCREMENTAL', 'FALSE'); end;
    /
    begin dbms_stats.set_table_prefs('SH', 'FWEEK_PSCAT_SALES_MV', 'INCREMENTAL', 'FALSE'); end;
    /
    begin dbms_stats.set_table_prefs('SH', 'PRODUCTS', 'INCREMENTAL', 'FALSE'); end;
    /
    begin dbms_stats.set_table_prefs('SH', 'PROMOTIONS', 'INCREMENTAL', 'FALSE'); end;
    /
    begin dbms_stats.set_table_prefs('SH', 'SUPPLEMENTARY_DEMOGRAPHICS', 'INCREMENTAL', 'FALSE'); end;
    /
    begin dbms_stats.set_table_prefs('SH', 'TIMES', 'INCREMENTAL', 'FALSE'); end;
    /
    
    -- Scripts for rule USEAUTODEGREE
    -- Rule Description: Use Auto Degree for statistics collection
    -- Turn on auto degree for those objects for which using auto degree is helpful.
    
    -- Scripts for rule AVOIDSTALESTATS
    -- Rule Description: Avoid objects with stale or no statistics
    -- Gather statistics for those objcts that are missing or have no statistics.
    
    -- Scripts for rule MAINTAINSTATSCONSISTENCY
    -- Rule Description: Statistics of dependent objects should be consistent
    -- Gather statistics for those objcts that are missing or have no statistics.
    ```
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-B930CE9B-7461-4691-8AA9-7E424C3C2C8C) to learn more about `DBMS_STATS.SCRIPT_ADVISOR_TASK`
