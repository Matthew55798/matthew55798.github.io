### 列出优化器统计信息顾问任务

`DBA_ADVISOR_EXECUTIONS` 视图列出优化器统计信息顾问（Optimizer Statistics Advisor）任务的执行情况。

要列出优化器统计信息顾问任务：

1.  在 SQL\*Plus 中，以具有管理员权限的用户身份登录数据库。
    
2.  如下所示查询 `DBA_ADVISOR_EXECUTIONS`：
    
    ```
    COL EXECUTION_NAME FORMAT a14
    
    SELECT EXECUTION_NAME, EXECUTION_END, STATUS
    FROM   DBA_ADVISOR_EXECUTIONS
    WHERE  TASK_NAME = 'AUTO_STATS_ADVISOR_TASK'
    ORDER BY 2;
    ```
    
    以下示例输出显示了 8 次执行：
    
    ```
    EXECUTION_NAME EXECUTION STATUS
    -------------- --------- -----------
    EXEC_1         27-AUG-16 COMPLETED
    EXEC_17        28-AUG-16 COMPLETED
    EXEC_42        29-AUG-16 COMPLETED
    EXEC_67        30-AUG-16 COMPLETED
    EXEC_92        01-SEP-16 COMPLETED
    EXEC_117       02-SEP-16 COMPLETED
    EXEC_142       03-SEP-16 COMPLETED
    EXEC_167       04-SEP-16 COMPLETED
    
    8 rows selected.
    ```
    

> 另请参阅：
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-7DFD27C0-C995-4C6F-A56E-706C90DE74D7) 了解有关 `DBA_ADVISOR_EXECUTIONS` 的更多信息

### 为优化器顾问任务创建筛选器

筛选器（filter）使您能够在优化器统计信息顾问任务中包括或排除对象、规则和操作。

#### 关于优化器统计信息顾问的筛选器

筛选器是指使用 `DBMS_STATS` 将优化器统计信息顾问任务限制为用户指定的规则、模式或操作集。

筛选器对于包括或排除特定的结果集非常有用。例如，您可以将顾问任务配置为仅包括 `sh` 模式的建议。此外，您还可以排除所有违反陈旧统计信息规则的情况。筛选器的主要优势在于能够忽略您不感兴趣的建议，并降低顾问任务的开销。

创建筛选器的最简单方法是单独或组合使用以下 `DBMS_STATS` 过程：

-   `CONFIGURE_ADVISOR_OBJ_FILTER`
    
    使用此过程可以包括或排除指定的数据库模式或对象。对象筛选器接受所有者名称和对象名称，并支持通配符（`%`）。
    
-   `CONFIGURE_ADVISOR_RULE_FILTER`
    
    使用此过程可以包括或排除指定的规则。通过查询 `V$STATS_ADVISOR_RULES` 获取规则的名称。
    
-   `CONFIGURE_ADVISOR_OPR_FILTER`
    
    使用此过程可以包括或排除指定的 `DBMS_STATS` 操作。通过查询 `DBA_OPTSTAT_OPERATIONS` 获取操作的 ID 和名称。
    

对于上述函数，您可以指定筛选器所适用的操作类型：`EXECUTE`、`REPORT`、`SCRIPT` 和 `IMPLEMENT`。您还可以组合类型，如 `EXECUTE + REPORT`。Null 表示该筛选器适用于所有类型的顾问操作。

> 另请参阅：
> 
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-C19D0FE4-3D40-45E3-B695-F5862CBF42C4) 了解有关 `V$STATS_ADVISOR_RULES` 的更多信息
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-01FAB8ED-E4A3-4C3E-8FE2-88717DCDDA06) 了解有关 `DBMS_STATS` 的更多信息

#### 为优化器顾问任务创建对象筛选器

`DBMS_STATS.CONFIGURE_ADVISOR_OBJ_FILTER` 函数为指定的优化器统计信息顾问任务创建对象筛选器。该函数返回一个包含筛选器更新值的 CLOB。

您可以使用以下任一基本策略：

-   包括所有对象的发现结果（默认情况下，会考虑所有对象），然后排除指定对象的发现结果。
    
-   排除所有对象的发现结果，然后仅包括指定对象的发现结果。
    

前提条件

要使用 `DBMS_STATS.CONFIGURE_ADVISOR_OBJ_FILTER` 函数，您必须满足以下前提条件：

-   要执行此子程序，您必须具有 `ADVISOR` 权限。
    
-   您必须是任务的所有者。
    

> 注：
> 
> 此子程序使用调用者权限（invoker's rights）执行。

要创建对象筛选器：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  使用 `DBMS_STATS.CONFIGURE_ADVISOR_OBJ_FILTER` 函数为指定任务排除或包括对象。
    
    按以下形式调用该函数，其中占位符定义如下：
    
    -   `report` 是包含返回的 XML 的 CLOB 变量。
        
    -   `tname` 是任务的名称。
        
    -   `opr_type` 是要执行的操作类型。
        
    -   `rule` 是规则的名称。
        
    -   `owner` 是对象的模式。
        
    -   `table` 是表的名称。
        
    -   `action` 是操作的名称：`ENABLE`、`DISABLE`、`DELETE` 或 `SHOW`。
        
    
    ```
    BEGIN
      report := DBMS_STATS.CONFIGURE_ADVISOR_OBJ_FILTER(
        task_name          => 'tname'
      , stats_adv_opr_type => 'opr_type'
      , rule_name          => 'rule'
      , ownname            => 'owner'
      , tabname            => 'table'
      , action             => 'action' );
    END;
    ```
    

示例 18-3 仅包括单个模式中的对象

在此示例中，对于名为 `opt_adv_task1` 的任务，您的目标是禁用除 `sh` 模式中的对象之外的所有对象的建议。用户账户 `sh` 已被授予 `ADVISOR` 和 `READ ANY TABLE` 权限。您执行以下步骤：

1.  以 `sh` 身份登录数据库。
    
2.  删除任何现有的名为 `opt_adv_task1` 的任务。
    
    ```
    DECLARE
      v_tname VARCHAR2(32767);
    BEGIN
      v_tname := 'opt_adv_task1';
      DBMS_STATS.DROP_ADVISOR_TASK(v_tname);
    END;
    /
    ```
    
3.  创建一个名为 `sh_obj_filter` 的过程，将指定任务限制为 `sh` 模式中的对象。
    
    ```
    CREATE OR REPLACE PROCEDURE sh_obj_filter(p_tname IN VARCHAR2) IS
       v_retc CLOB;
    BEGIN
       -- Filter out all objects that are not in the sh schema
       v_retc := DBMS_STATS.CONFIGURE_ADVISOR_OBJ_FILTER(
                   task_name          => p_tname
                 , stats_adv_opr_type => 'EXECUTE'
                 , rule_name          => NULL
                 , ownname            => NULL
                 , tabname            => NULL
                 , action             => 'DISABLE' );
    
       v_retc := DBMS_STATS.CONFIGURE_ADVISOR_OBJ_FILTER(
                   task_name          => p_tname
                 , stats_adv_opr_type => 'EXECUTE'
                 , rule_name          => NULL
                 , ownname            => 'SH'
                 , tabname            => NULL
                 , action             => 'ENABLE' );
    END;
    /
    SHOW ERRORS
    ```
    
4.  创建一个名为 `opt_adv_task1` 的任务，然后针对此任务执行 `sh_obj_filter` 过程。
    
    ```
    DECLARE
      v_tname VARCHAR2(32767);
      v_ret VARCHAR2(32767);
    BEGIN
      v_tname := 'opt_adv_task1';
      v_ret   := DBMS_STATS.CREATE_ADVISOR_TASK(v_tname);
      sh_obj_filter(v_tname);
    END;
    /
    ```
    
5.  执行任务 `opt_adv_task1`。
    
    ```
    DECLARE
      v_tname VARCHAR2(32767);
      v_ret   VARCHAR2(32767);
    begin
      v_tname := 'opt_adv_task1';
      v_ret   := DBMS_STATS.EXECUTE_ADVISOR_TASK(v_tname);
    END;
    /
    ```
    

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-01FAB8ED-E4A3-4C3E-8FE2-88717DCDDA06) 了解有关 `DBMS_STATS.CONFIGURE_ADVISOR_OBJ_FILTER` 的更多信息

#### 为优化器顾问任务创建规则筛选器

`DBMS_STATS.CONFIGURE_ADVISOR_RULE_FILTER` 函数为指定的优化器统计信息顾问任务创建规则筛选器。该函数返回一个包含筛选器更新值的 CLOB。

您可以使用以下任一基本策略：

-   启用所有规则（默认情况下，所有规则均处于启用状态），然后禁用指定的规则。
    
-   禁用所有规则，然后仅启用指定的规则。
    

前提条件

要使用 `DBMS_STATS.CONFIGURE_ADVISOR_RULE_FILTER` 函数，您必须满足以下前提条件：

-   要执行此子程序，您必须具有 `ADVISOR` 权限。
    
-   您必须是任务的所有者。
    

> 注：
> 
> 此子程序使用调用者权限执行。

要创建规则筛选器：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  通过查询 `V$STATS_ADVISOR_RULES` 获取顾问规则的名称。
    
    例如，按如下方式查询该视图（包含部分示例输出）：
    
    ```
    SET LINESIZE 200
    SET PAGESIZE 100
    COL ID FORMAT 99
    COL NAME FORMAT a27
    COL DESCRIPTION FORMAT a54
    
    SELECT RULE_ID AS ID, NAME, RULE_TYPE, DESCRIPTION 
    FROM   V$STATS_ADVISOR_RULES
    ORDER BY RULE_ID;
    
    ID NAME                        RULE_TYPE DESCRIPTION
    -- --------------------------- --------- ------------------------------------------
     1 UseAutoJob                  SYSTEM    Use Auto Job for Statistics Collection
     2 CompleteAutoJob             SYSTEM    Auto Statistics Gather Job should complete
                                             successfully
     3 MaintainStatsHistory        SYSTEM    Maintain Statistics History
     4 UseConcurrent               SYSTEM    Use Concurrent preference for Statistics
                                             Collection
    ...
    ```
    
3.  使用 `DBMS_STATS.CONFIGURE_ADVISOR_RULE_FILTER` 函数为指定任务排除或包括规则。
    
    按以下形式调用该函数，其中占位符定义如下：
    
    -   `tname` 是任务的名称。
        
    -   `report` 是包含返回的 XML 的 CLOB 变量。
        
    -   `opr_type` 是要执行的操作类型。
        
    -   `rule` 是规则的名称。
        
    -   `action` 是操作的名称：`ENABLE`、`DISABLE`、`DELETE` 或 `SHOW`。
        
    
    ```
    BEGIN
      report := DBMS_STATS.DBMS_STATS.CONFIGURE_ADVISOR_RULE_FILTER(
        task_name          => 'tname'
      , stats_adv_opr_type => 'opr_type'
      , rule_name          => 'rule'
      , action             => 'action' );
    END;
    ```
    

示例 18-4 排除针对陈旧统计信息的规则

在此示例中，您知道统计信息是陈旧的，因为自动统计信息作业未运行。您希望为名为 `opt_adv_task1` 的任务生成报告，但不希望报告中充斥着关于陈旧统计信息的建议。

1.  您查询 `V$STATS_ADVISOR_RULES` 以查找与陈旧统计信息相关的规则（包含示例输出）：
    
    ```
    COL NAME FORMAT a15
    SELECT RULE_ID AS ID, NAME, RULE_TYPE, DESCRIPTION 
    FROM   V$STATS_ADVISOR_RULES
    WHERE  DESCRIPTION LIKE '%tale%'
    ORDER BY RULE_ID;
    
     ID NAME            RULE_TYPE DESCRIPTION
    --- --------------- --------- -----------------------------------------
     12 AvoidStaleStats OBJECT    Avoid objects with stale or no statistics
    ```
    
2.  您使用 `CONFIGURE_ADVISOR_RULE_FILTER` 配置一个筛选器，指定任务执行应排除规则 `AvoidStaleStats`，但遵循所有其他规则：
    
    ```
    VARIABLE b_ret CLOB
    BEGIN
       :b_ret := DBMS_STATS.CONFIGURE_ADVISOR_RULE_FILTER(
         task_name          => 'opt_adv_task1'
    ,    stats_adv_opr_type => 'EXECUTE'
    ,    rule_name          => 'AvoidStaleStats'
    ,    action             => 'DISABLE' );
    END;
    /
    ```
    

示例 18-5 仅包括用于避免陈旧统计信息的规则

此示例是前述示例的逆操作。您希望为名为 `opt_adv_task1` 的任务生成报告，但希望仅查看关于陈旧统计信息的建议。

1.  查询 `V$STATS_ADVISOR_RULES` 以查找与陈旧统计信息相关的规则（包含示例输出）：
    
    ```
    COL NAME FORMAT a15
    
    SELECT RULE_ID AS ID, NAME, RULE_TYPE, DESCRIPTION 
    FROM   V$STATS_ADVISOR_RULES
    WHERE  DESCRIPTION LIKE '%tale%'
    ORDER BY RULE_ID;
    
     ID NAME            RULE_TYPE DESCRIPTION
    --- --------------- --------- -----------------------------------------
     12 AvoidStaleStats OBJECT    Avoid objects with stale or no statistics
    ```
    
2.  使用 `CONFIGURE_ADVISOR_RULE_FILTER` 配置一个筛选器，指定任务执行应排除所有规则：
    
    ```
    VARIABLE b_ret CLOB
    BEGIN
       :b_ret := DBMS_STATS.CONFIGURE_ADVISOR_RULE_FILTER(
         task_name          => 'opt_adv_task1'
    ,    stats_adv_opr_type => 'EXECUTE'
    ,    rule_name          => null
    ,    action             => 'DISABLE' );
    END;
    /
    ```
    
3.  配置一个仅启用 `AvoidStaleStats` 规则的筛选器：
    
    ```
    BEGIN
       :b_ret := DBMS_STATS.CONFIGURE_ADVISOR_RULE_FILTER(
         task_name          => 'opt_adv_task1'
    ,    stats_adv_opr_type => 'EXECUTE'
    ,    rule_name          => 'AvoidStaleStats'
    ,    action             => 'ENABLE' );
    END;
    /
    ```
    

> 另请参阅：
> 
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-C19D0FE4-3D40-45E3-B695-F5862CBF42C4) 了解有关 `V$STATS_ADVISOR_RULES` 的更多信息
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-B930CE9B-7461-4691-8AA9-7E424C3C2C8C) 了解有关 `CONFIGURE_ADVISOR_RULE_FILTER` 的更多信息

#### 为优化器顾问任务创建操作筛选器

`DBMS_STATS.CONFIGURE_ADVISOR_OPR_FILTER` 函数为指定的优化器统计信息顾问任务创建操作筛选器。该函数返回一个包含筛选器更新值的 CLOB。

您可以使用以下任一基本策略：

-   禁用所有操作，然后仅启用指定的操作。
    
-   启用所有操作（默认情况下，所有操作均处于启用状态），然后禁用指定的操作。
    

`DBA_OPTSTAT_OPERATIONS` 视图包含与统计信息相关的操作的 ID。

前提条件

要使用 `DBMS_STATS.CONFIGURE_ADVISOR_OPR_FILTER` 函数，您必须满足以下前提条件：

-   要执行此子程序，您必须具有 `ADVISOR` 权限。
    
    > 注：
    > 
    > 此子程序使用调用者权限执行。
    
-   您必须是任务的所有者。
    
-   要查询 `DBA_OPTSTAT_OPERATIONS` 视图，您必须具有 `SELECT ANY TABLE` 权限。
    

要创建操作筛选器：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  查询操作的类型。
    
    例如，列出 `DBA_OPTSTAT_OPERATIONS` 中所有不同的操作（包含示例输出）：
    
    ```
    SQL> SELECT DISTINCT(OPERATION) FROM DBA_OPTSTAT_OPERATIONS ORDER BY OPERATION;
    
    OPERATION
    -----------------------
    gather_dictionary_stats
    gather_index_stats
    gather_schema_stats
    gather_table_stats
    purge_stats
    set_system_stats
    ```
    
3.  通过查询 `DBA_OPTSTAT_OPERATIONS` 获取要筛选的操作的 ID。
    
    例如，要获取 `SYS` 和 `sh` 模式中表和索引的所有统计信息收集操作的 ID，请使用以下查询：
    
    ```
    SELECT ID 
    FROM   DBA_OPTSTAT_OPERATIONS
    WHERE  (  OPERATION = 'gather_table_stats'
              OR OPERATION = 'gather_index_stats')
    AND    (  TARGET LIKE 'SH.%'
              OR TARGET LIKE 'SYS.%');
    ```
    
4.  使用 `DBMS_STATS.CONFIGURE_ADVISOR_OPR_FILTER` 函数为指定任务排除或包括规则，并指定在上一步骤中获取的 ID。
    
    按以下形式调用该函数，其中占位符定义如下：
    
    -   `report` 是包含返回的 XML 的 CLOB 变量。
        
    -   `tname` 是任务的名称。
        
    -   `opr_type` 是要执行的操作类型。此值不能为 null。
        
    -   `rule` 是规则的名称。
        
    -   `opr_id` 是要执行的操作的 ID（来自 `DBA_OPTSTAT_OPERATIONS.ID`）。此值不能为 null。
        
    -   `action` 是操作的名称：`ENABLE`、`DISABLE`、`DELETE` 或 `SHOW`。
        
    
    ```
    BEGIN
      report := DBMS_STATS.CONFIGURE_ADVISOR_OPR_FILTER(
        task_name          => 'tname'
      , stats_adv_opr_type => 'opr_type'
      , rule_name          => 'rule'
      , operation_id       => 'op_id'
      , action             => 'action' );
    END;
    ```
    

示例 18-6 排除用于收集表统计信息的操作

在此示例中，您的目标是排除在 `hr` 模式中收集表统计信息的操作。用户账户 `stats` 已被授予 `DBA` 角色、`ADVISOR` 权限和 `SELECT ON DBA_OPTSTAT_OPERATIONS` 权限。您执行以下步骤：

1.  以 `stats` 身份登录数据库。
    
2.  删除任何现有的名为 `opt_adv_task1` 的任务。
    
    ```
    DECLARE
      v_tname VARCHAR2(32767);
    BEGIN
      v_tname := 'opt_adv_task1';
      DBMS_STATS.DROP_ADVISOR_TASK(v_tname);
    END;
    /
    ```
    
3.  创建一个名为 `opr_filter` 的过程，将任务配置为针对除 `hr` 模式中收集表统计信息的操作之外的所有操作提供建议。
    
    ```
    CREATE OR REPLACE PROCEDURE opr_filter(p_tname IN VARCHAR2) IS
       v_retc CLOB;
    BEGIN
       -- For all rules, prevent the advisor from operating 
       -- on the operations selected in the following query
       FOR rec IN 
         (SELECT ID FROM DBA_OPTSTAT_OPERATIONS WHERE OPERATION = 'gather_table_stats' AND TARGET LIKE 'HR.%')
       LOOP
         v_retc := DBMS_STATS.CONFIGURE_ADVISOR_OPR_FILTER(
                     task_name          => p_tname
                   , stats_adv_opr_type => NULL
                   , rule_name          => NULL
                   , operation_id       => rec.id
                   , action             => 'DISABLE');
       END LOOP;
    END;
    /
    SHOW ERRORS
    ```
    
4.  创建一个名为 `opt_adv_task1` 的任务，然后针对此任务执行 `opr_filter` 过程。
    
    ```
    DECLARE
      v_tname VARCHAR2(32767);
      v_ret VARCHAR2(32767);
    BEGIN
      v_tname := 'opt_adv_task1';
      v_ret   := DBMS_STATS.CREATE_ADVISOR_TASK(v_tname);
      opr_filter(v_tname);
    END;
    /
    ```
    
5.  执行任务 `opt_adv_task1`。
    
    ```
    DECLARE
      v_tname VARCHAR2(32767);
      v_ret   VARCHAR2(32767);
    begin
      v_tname := 'opt_adv_task1';
      v_ret   := DBMS_STATS.EXECUTE_ADVISOR_TASK(v_tname);
    END;
    /
    ```
    
6.  输出报告。
    
    ```
    SPOOL /tmp/rep.txt
    SET LONG 1000000
    COLUMN report FORMAT A200
    SET LINESIZE 250
    SET PAGESIZE 1000
    
    SELECT DBMS_STATS.REPORT_ADVISOR_TASK(
             task_name      => 'opt_adv_task1'
           , execution_name => NULL
           , type           => 'TEXT'
           , section        => 'ALL' 
           ) AS report
    FROM   DUAL;
    SPOOL OFF
    ```
    

> 另请参阅：
> 
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-3D13B3C5-C1D1-47E7-B852-CD1563719402) 了解有关 `DBA_OPTSTAT_OPERATIONS` 的更多信息
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-0BD07210-825E-4971-87B5-EE453B354EC7) 了解有关 `CONFIGURE_ADVISOR_OPR_FILTER` 的更多信息

### 执行优化器统计信息顾问任务

`DBMS_STATS.EXECUTE_ADVISOR_TASK` 函数为优化器统计信息顾问执行任务。如果您未指定执行名称，则优化器统计信息顾问会自动生成一个名称。

执行此任务的结果取决于执行用户的权限：

-   `SYSTEM` 级别
    
    只有同时具有 `ANALYZE ANY` 和 `ANALYZE ANY DICTIONARY` 权限的用户才能对系统级规则执行此任务。
    
-   操作级别
    
    结果取决于以下权限：
    
    -   同时具有 `ANALYZE ANY` 和 `ANALYZE ANY DICTIONARY` 权限的用户可以对所有统计信息操作执行此任务。
        
    -   具有 `ANALYZE ANY` 权限但不具有 `ANALYZE ANY DICTIONARY` 权限的用户可以对除 `SYS` 之外的任何模式相关的统计信息操作执行此任务。
        
    -   具有 `ANALYZE ANY DICTIONARY` 权限但不具有 `ANALYZE ANY` 权限的用户可以对自己模式和 `SYS` 模式相关的统计信息操作执行此任务。
        
    -   既不具有 `ANALYZE ANY` 权限也不具有 `ANALYZE ANY DICTIONARY` 权限的用户只能对自己模式相关的统计信息操作执行此操作。
        
-   对象级别
    
    用户可以对拥有统计信息收集权限的任何对象执行此任务。
    

前提条件

此任务具有以下前提条件：

-   要执行此子程序，您必须具有 `ADVISOR` 权限。
    
-   您必须是任务的所有者。
    
-   如果您指定了执行名称，则该名称不得与现有执行冲突。
    

> 注：
> 
> 此子程序使用调用者权限执行。

要执行优化器统计信息顾问任务：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  按以下形式执行 `DBMS_STATS.EXECUTE_ADVISOR_TASK` 函数，其中 `tname` 是任务的名称，`execname` 是可选的执行名称，`ret` 是包含返回输出的变量：
    
    ```
    EXECUTE ret := DBMS_STATS.EXECUTE_ADVISOR_TASK('tname','execname');
    ```
    
    例如，要执行任务 `opt_adv_task1`，请使用以下代码：
    
    ```
    DECLARE
      v_tname VARCHAR2(32767);
      v_ret   VARCHAR2(32767);
    BEGIN
      v_tname := 'opt_adv_task1';
      v_ret := DBMS_STATS.EXECUTE_ADVISOR_TASK(v_tname);
    END;
    /
    ```
    
3.  可选：通过查询 `USER_ADVISOR_EXECUTIONS` 获取有关执行的详细信息：
    
    ```
    SELECT TASK_NAME, EXECUTION_NAME,
           EXECUTION_END, EXECUTION_TYPE AS TYPE, STATUS 
    FROM   USER_ADVISOR_EXECUTIONS;
    ```
    
    示例输出如下所示：
    
    ```
    TASK_NAME       EXECUTION_NAME       EXECUTION TYPE       STATUS
    --------------- -------------------- --------- ---------- -----------
    OPT_ADV_TASK1   EXEC_136             23-NOV-15 STATISTICS COMPLETED
    ```
    

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-B930CE9B-7461-4691-8AA9-7E424C3C2C8C) 了解有关 `EXECUTE_ADVISOR_TASK` 的更多信息
