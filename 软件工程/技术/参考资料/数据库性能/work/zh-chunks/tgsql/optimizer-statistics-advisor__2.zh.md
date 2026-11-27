### 为优化器统计信息顾问任务生成报告

`DBMS_STATS.REPORT_ADVISOR_TASK` 函数为优化器统计信息顾问（Optimizer Statistics Advisor）任务生成报告。

该报告包含以下部分：

-   常规信息（General information）

    此部分介绍任务名称、执行名称、创建日期和修改日期。

-   摘要（Summary）

    此部分汇总发现的问题（findings）以及这些问题违反的规则。

-   发现的问题（Findings）

    每个发现部分列出相关规则和发现的问题。如果顾问提供了建议（recommendation），则会对该建议进行说明。在某些情况下，建议还附带理由（rationale）。

自动优化器统计信息顾问任务的名称是 `AUTO_STATS_ADVISOR_TASK`。如果您遵循自动工作流，则只需查询自动生成的报告即可。

前提条件（Prerequisites）

要使用 `DBMS_STATS.REPORT_ADVISOR_TASK` 函数生成报告，您必须满足以下前提条件：

-   要执行此子程序，您必须具有 `ADVISOR` 权限。

-   您必须是该任务的所有者。

> 注（Note）：
>
> 此子程序使用调用者权限（invoker's rights）执行。

执行此任务的结果取决于执行用户的权限：

-   `SYSTEM` 级别

    只有同时具有 `ANALYZE ANY` 和 `ANALYZE ANY DICTIONARY` 权限的用户才能对系统级规则执行此任务。

-   操作级别

    结果取决于以下权限：

    -   同时具有 `ANALYZE ANY` 和 `ANALYZE ANY DICTIONARY` 权限的用户可以对所有统计信息操作执行此任务。

    -   具有 `ANALYZE ANY` 权限但不具有 `ANALYZE ANY DICTIONARY` 权限的用户可以对除 `SYS` 之外的任何方案（schema）相关的统计信息操作执行此任务。

    -   具有 `ANALYZE ANY DICTIONARY` 权限但不具有 `ANALYZE ANY` 权限的用户可以对与自身方案和 `SYS` 方案相关的统计信息操作执行此任务。

    -   既不具有 `ANALYZE ANY` 权限也不具有 `ANALYZE ANY DICTIONARY` 权限的用户只能对与自身方案相关的统计信息操作执行此操作。

-   对象级别

    用户可以对其拥有统计信息收集权限的任何对象执行此任务。

要生成优化器统计信息顾问报告：

1.  在 SQL\*Plus 中，以具有 `ADVISOR` 权限的用户身份登录数据库。

2.  查询 `DBMS_STATS.REPORT_ADVISOR_TASK` 函数输出。

    使用以下查询，其中占位符具有以下定义：

    -   `tname` 是任务的名称。

    -   `exec` 是执行的名称。

    -   `type` 是输出的类型：`TEXT`、`HTML` 或 `XML`。

    -   `sect` 是报告的部分：`SUMMARY`、`FINDINGS`、`ERRORS` 和 `ALL`。

    -   `lvl` 是报告的格式：`BASIC`、`TYPICAL`、`ALL` 或 `SHOW_HIDDEN`。

    ```
    SET LINESIZE 3000
    SET LONG 500000
    SET PAGESIZE 0
    SET LONGCHUNKSIZE 100000
    
    SELECT DBMS_STATS.REPORT_ADVISOR_TASK('tname', 'exec', 'type', 
           'sect', 'lvl') AS REPORT
    FROM   DUAL;
    ```

    例如，要打印 `AUTO_STATS_ADVISOR_TASK` 的报告，请使用以下查询：

    ```
    SELECT DBMS_STATS.REPORT_ADVISOR_TASK('AUTO_STATS_ADVISOR_TASK', NULL,
           'TEXT', 'ALL', 'ALL') AS REPORT 
    FROM   DUAL;
    ```

    以下示例报告显示了四个发现的问题：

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

> 另请参阅（See Also）：
>
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-B930CE9B-7461-4691-8AA9-7E424C3C2C8C) 以了解有关 `REPORT_ADVISOR_TASK` 的更多信息

### 实施优化器统计信息顾问的建议

您既可以使用 `DBMS_STATS.IMPLEMENT_ADVISOR_TASK` 自动实施所有建议，也可以使用 `DBMS_STATS.SCRIPT_ADVISOR_TASK` 生成可编辑的脚本。

#### 实施优化器统计信息顾问建议的操作

`DBMS_STATS.IMPLEMENT_ADVISOR_TASK` 函数为指定的优化器统计信息顾问任务实施建议。如果您未指定执行名称，则优化器统计信息顾问将使用最近一次执行。

实施建议的最简单方法是使用 `DBMS_STATS.IMPLEMENT_ADVISOR_TASK`。在这种情况下，无需生成脚本。您可以指定顾问忽略现有过滤器 `(level=>'ALL')`，或使用默认设置，即遵循现有过滤器 `(level=>'TYPICAL')`。

前提条件

要使用 `DBMS_STATS.IMPLEMENT_ADVISOR_TASK`，您必须满足以下前提条件：

-   要执行此子程序，您必须具有 `ADVISOR` 权限。

-   您必须是该任务的所有者。

> 注：
>
> 此子程序使用调用者权限执行。

执行此任务的结果取决于执行用户的权限：

-   `SYSTEM` 级别

    只有同时具有 `ANALYZE ANY` 和 `ANALYZE ANY DICTIONARY` 权限的用户才能对系统级规则执行此任务。

-   操作级别

    结果取决于以下权限：

    -   同时具有 `ANALYZE ANY` 和 `ANALYZE ANY DICTIONARY` 权限的用户可以对所有统计信息操作执行此任务。

    -   具有 `ANALYZE ANY` 权限但不具有 `ANALYZE ANY DICTIONARY` 权限的用户可以对除 `SYS` 之外的任何方案相关的统计信息操作执行此任务。

    -   具有 `ANALYZE ANY DICTIONARY` 权限但不具有 `ANALYZE ANY` 权限的用户可以对与自身方案和 `SYS` 方案相关的统计信息操作执行此任务。

    -   既不具有 `ANALYZE ANY` 权限也不具有 `ANALYZE ANY DICTIONARY` 权限的用户只能对与自身方案相关的统计信息操作执行此操作。

-   对象级别

    用户可以对其拥有统计信息收集权限的任何对象执行此任务。

要实施顾问操作：

1.  在 SQL\*Plus 中，以具有必要权限的用户身份登录数据库。

2.  按以下形式执行 `DBMS_STATS.IMPLEMENT_ADVISOR_TASK` 函数，其中占位符具有以下定义：

    -   `tname` 是任务的名称。

    -   `result` 是 CLOB 变量，其中包含已成功实施的建议列表。

    -   `fltr_lvl` 是实施级别：`TYPICAL`（遵循现有过滤器）或 `ALL`（忽略过滤器）。

    ```
    BEGIN
      result := DBMS_STATS.IMPLEMENT_ADVISOR_TASK('tname', level => fltr_lvl);
    END;
    ```

    例如，要为任务 `opt_adv_task1` 实施所有建议，请使用以下代码：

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

3.  可选地，打印 XML 输出以确认已实施的操作。

    例如，要打印上一步中返回的 XML，请使用以下代码（包含示例输出）：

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

> 另请参阅：
>
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-B930CE9B-7461-4691-8AA9-7E424C3C2C8C) 以了解有关 `DBMS_STATS.IMPLEMENT_ADVISOR_TASK` 的更多信息

#### 使用优化器统计信息顾问生成脚本

`DBMS_STATS.SCRIPT_ADVISOR_TASK` 函数为指定的优化器统计信息顾问任务生成包含建议的可编辑脚本。

与 `IMPLEMENT_ADVISOR_TASK` 不同，`SCRIPT_ADVISOR_TASK` 生成的脚本可以在执行前进行编辑。输出脚本同时包含注释和可执行代码。与 `IMPLEMENT_ADVISOR_TASK` 一样，您可以指定顾问忽略现有过滤器 `(level=>'ALL')`，或使用默认设置，即遵循现有过滤器 `(level=>'TYPICAL')`。您可以指定该函数以 CLOB 和文件形式返回脚本，或仅以 CLOB 形式返回。

前提条件

要使用 `DBMS_STATS.SCRIPT_ADVISOR_TASK` 函数，您必须满足以下前提条件：

-   要执行此子程序，您必须具有 `ADVISOR` 权限。

-   您必须是该任务的所有者。

> 注：
>
> 此子程序使用调用者权限执行。

执行此任务的结果取决于执行用户的权限：

-   `SYSTEM` 级别

    只有同时具有 `ANALYZE ANY` 和 `ANALYZE ANY DICTIONARY` 权限的用户才能对系统级规则执行此任务。

-   操作级别

    结果取决于以下权限：

    -   同时具有 `ANALYZE ANY` 和 `ANALYZE ANY DICTIONARY` 权限的用户可以对所有统计信息操作执行此任务。

    -   具有 `ANALYZE ANY` 权限但不具有 `ANALYZE ANY DICTIONARY` 权限的用户可以对除 `SYS` 之外的任何方案相关的统计信息操作执行此任务。

    -   具有 `ANALYZE ANY DICTIONARY` 权限但不具有 `ANALYZE ANY` 权限的用户可以对与自身方案和 `SYS` 方案相关的统计信息操作执行此任务。

    -   既不具有 `ANALYZE ANY` 权限也不具有 `ANALYZE ANY DICTIONARY` 权限的用户只能对与自身方案相关的统计信息操作执行此操作。

-   对象级别

    用户可以对其拥有统计信息收集权限的任何对象执行此任务。

要生成顾问脚本：

1.  在 SQL\*Plus 中，以具有 `ADVISOR` 权限的用户身份登录数据库。

2.  按以下形式执行 `DBMS_STATS.SCRIPT_ADVISOR_TASK` 函数，其中占位符具有以下定义：

    -   `tname` 是任务的名称。

    -   `exec` 是执行的名称（默认为 null）。

    -   `dir` 是目录的名称（默认为 null）。

    -   `result` 是 CLOB 变量，其中包含已成功实施的建议列表。

    -   `filter_lvl` 是实施级别：`TYPICAL`（遵循现有过滤器）或 `ALL`（忽略过滤器）。

    ```
    BEGIN
      result := DBMS_STATS.SCRIPT_ADVISOR_TASK('tname', 
                execution_name => 'exec', dir_name => 'dir', 
                level => 'filter_lvl');
    END;
    ```

    例如，要生成包含任务 `opt_adv_task1` 建议的脚本，请使用以下代码：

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

    > 注：
    >
    > 如果您未指定执行名称，则优化器统计信息顾问将使用最近一次执行。

3.  打印脚本。

    例如，要打印上一步中返回的脚本，请使用以下代码（包含示例输出）：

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

    以下示例显示了一个示例脚本：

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

> 另请参阅：
>
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-B930CE9B-7461-4691-8AA9-7E424C3C2C8C) 以了解有关 `DBMS_STATS.SCRIPT_ADVISOR_TASK` 的更多信息
