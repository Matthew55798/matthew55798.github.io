# 12 配置优化器统计信息收集选项

本章介绍什么是优化器统计信息收集，以及如何设置统计信息首选项（statistics preferences）。

## 关于优化器统计信息收集

在 Oracle Database 中，**优化器统计信息收集（optimizer statistics collection）**是指为数据库对象（包括固定对象）收集优化器统计信息（optimizer statistics）。

数据库可以自动收集优化器统计信息。您也可以使用 `DBMS_STATS` 包手动收集。

### 优化器统计信息收集的目的

表及其关联索引的内容经常发生变化，这可能导致优化器为查询选择次优的执行计划（execution plan）。为避免潜在的性能问题，必须保持统计信息为最新状态。

为尽量减少 DBA（数据库管理员）的参与，Oracle Database 会在不同时间自动收集优化器统计信息。某些自动选项是可配置的，例如启用 AutoTask（自动任务）来运行 `DBMS_STATS`。

### 优化器统计信息管理的用户界面

您可以通过 Oracle Enterprise Manager Cloud Control（Cloud Control）来管理优化器统计信息，也可以在命令行中使用 PL/SQL 来管理。

#### 优化器统计信息管理的图形界面

Cloud Control 中的"管理优化器统计信息"页面是一个 GUI（图形用户界面），使您能够管理优化器统计信息。

##### 在 Cloud Control 中访问数据库主页

Oracle Enterprise Manager Cloud Control 使您能够在基于 GUI 的单一框架内管理多个数据库。

要使用 Cloud Control 访问数据库主页，请执行以下操作：

1.  使用相应的凭据登录 Cloud Control。
    
2.  在"目标（Targets）"菜单下，选择"数据库（Databases）"。
    
3.  在数据库目标列表中，为要管理的 Oracle Database 实例选择相应的目标。
    
4.  如果提示输入数据库凭据，则输入执行您打算执行的任务所需的最低限度的凭据。
    

> 另请参阅：
> 
> Cloud Control 联机帮助

##### 访问优化器统计信息控制台

您可以通过"优化器统计信息控制台"页面链接到的各个页面，执行与优化器统计信息相关的大部分必要任务。

要使用 Cloud Control 管理优化器统计信息，请执行以下操作：

1.  在 Cloud Control 中，访问数据库主页。
    
2.  从"性能"菜单中，选择"SQL"，然后选择"优化器统计信息"。
    
    此时将显示"优化器统计信息控制台"。
    

> 另请参阅：
> 
> Oracle Enterprise Manager Cloud Control 联机帮助

#### 优化器统计信息管理的命令行界面

`DBMS_STATS` 包可执行大部分优化器统计信息任务。

要启用和禁用自动统计信息收集，请使用 `DBMS_AUTO_TASK_ADMIN` PL/SQL 包。

> 另请参阅：
> 
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-8CD58D39-436B-4642-BAEB-00C651DE8A8F)，了解如何使用 `DBMS_STATS` 和 `DBMS_AUTO_TASK_ADMIN`

## 设置优化器统计信息首选项

本主题介绍如何使用 `DBMS_STATS.SET_*_PREFS` 过程设置优化器统计信息默认值。

### 关于优化器统计信息首选项

**优化器统计信息首选项（optimizer statistics preferences）**用于设置自动统计信息收集和 `DBMS_STATS` 统计信息收集过程所用参数的默认值。

#### 优化器统计信息首选项的目的

当某些对象需要与默认设置不同的设置时，首选项使您能够自动维护优化器统计信息。

首选项使您能够更精细地控制 Oracle Database 收集统计信息的方式。您可以在以下级别设置优化器统计信息首选项：

-   表
    
-   模式
    
-   数据库（所有表）
    
-   全局（没有首选项的表以及将来创建的任何表）
    

用于设置首选项的 `DBMS_STATS` 过程的名称形式为 `SET_*_PREFS`。

#### 统计信息首选项示例

使用 `SET_*_PREFS` 过程的 `pname` 参数设置首选项。

您可以设置的首选项包括（但不限于）以下各项：

-   `ESTIMATE_PERCENT`
    
    此首选项确定要估计的行的百分比。
    
-   `CONCURRENT`
    
    此首选项确定数据库是对多个对象并发收集统计信息，还是逐个对象串行收集统计信息。
    
-   `STALE_PERCENT`
    
    此首选项确定表中必须发生更改的行的百分比，达到该百分比后，数据库才会认为统计信息已过时并需要重新收集。
    
-   `AUTO_STAT_EXTENSIONS`
    
    当设置为非默认值 `ON` 时，此首选项将启用 SQL 计划指令，根据工作负载中谓词对列的使用情况触发创建列组统计信息。
    
-   `INCREMENTAL`
    
    此首选项确定数据库是否在不执行全表扫描的情况下维护分区表的全局统计信息。可能的值包括 `TRUE` 和 `FALSE`。
    
    例如，`INCREMENTAL` 的默认设置为 `FALSE`。当最后几个分区被更新时，您可以对范围分区表将 `INCREMENTAL` 设置为 `TRUE`。此外，当对非分区表执行分区交换操作时，Oracle 建议您将 `INCREMENTAL` 设置为 `TRUE`，并将 `INCREMENTAL_LEVEL` 设置为 `TABLE`。使用这些设置，`DBMS_STATS` 将在此表上收集表级概要（synopsis）。
    
-   `INCREMENTAL_LEVEL`
    
    当 `INCREMENTAL` 首选项设置为 `TRUE` 时，此首选项控制要收集哪些概要。它有两个值：`TABLE` 或 `PARTITION`。
    
-   `APPROXIMATE_NDV_ALGORITHM`
    
    此首选项控制在使用增量统计信息计算分区表的不同值数量时要使用的算法。
    
-   `ROOT_TRIGGER_PDB`
    
    此首选项控制是接受还是拒绝在 CDB（容器数据库）中从应用程序根触发的统计信息收集。
    
    默认情况下，在为应用程序根中的元数据链接表收集统计信息时，如果应用程序 PDB（可插拔数据库）中的统计信息已过时，数据库不会在应用程序 PDB 上触发统计信息收集。当设置为 `TRUE` 时，`ROOT_TRIGGER_PDB` 会在应用程序 PDB 上触发统计信息收集，然后在应用程序根中派生全局统计信息。
    

> 另请参阅：
> 
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68491)，了解用于设置优化器统计信息首选项的 `DBMS_STATS` 过程

#### 用于设置统计信息首选项的 DBMS\_STATS 过程

`DBMS_STATS.SET_*_PREFS` 过程用于更改 `DBMS_STATS.GATHER_*_STATS` 过程所用参数的默认值。要查询当前首选项，请使用 `DBMS_STATS.GET_PREFS` 函数。

设置统计信息首选项时，优先顺序如下：

1.  表首选项（为特定表、模式中的所有表或数据库中的所有表设置）
    
2.  全局首选项
    
3.  默认首选项
    

下表汇总了相关的 `DBMS_STATS` 过程。

表 12-1 用于设置优化器统计信息首选项的 DBMS\_STATS 过程

| 过程 | 范围 |
| --- | --- |
| `SET_TABLE_PREFS` | 仅指定的表。 |
| `SET_SCHEMA_PREFS` | 指定模式中的所有现有表。此过程会对指定模式中的每个表调用 `SET_TABLE_PREFS`。调用 `SET_SCHEMA_PREFS` 不会影响运行之后创建的任何新表。新表对所有参数使用 `GLOBAL_PREF` 值。 |
| `SET_DATABASE_PREFS` | 数据库中的所有用户定义模式。您可以通过将 `ADD_SYS` 参数设置为 `true` 来包括 `SYS` 和 `SYSTEM` 等系统拥有的模式。此过程会对指定模式中的每个表调用 `SET_TABLE_PREFS`。调用 `SET_DATABASE_PREFS` 不会影响运行之后创建的任何新对象。新对象对所有参数使用 `GLOBAL_PREF` 值。 |
| `SET_GLOBAL_PREFS` | 任何没有现有表首选项的表。除非设置了表首选项，或者在 `DBMS_STATS.GATHER_*_STATS` 语句中显式设置了参数，否则所有参数都默认为全局设置。`SET_GLOBAL_PREFS` 所做的更改会影响其运行之后创建的任何新对象。新对象对所有参数使用 `SET_GLOBAL_PREFS` 值。使用 `SET_GLOBAL_PREFS`，您可以为 `AUTOSTATS_TARGET` 参数设置默认值。此附加参数控制夜间维护窗口中运行的自动统计信息收集作业会影响哪些对象。`AUTOSTATS_TARGET` 的可能值包括 `ALL`、`ORACLE` 和 `AUTO`（默认值）。您只能在全局级别设置 `CONCURRENT` 首选项。您不能使用 `SET_GLOBAL_PREFS` 设置 `INCREMENTAL_LEVEL` 首选项。 |

> 另请参阅：
> 
> -   "[关于并发统计信息收集](gathering-optimizer-statistics.zh.md)"
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68491)，了解用于设置优化器统计信息首选项的 `DBMS_STATS` 过程

#### 统计信息首选项覆盖

`preference_overrides_parameter` 统计信息首选项决定在收集优化器统计信息时，是否用统计信息首选项覆盖参数的输入值。通过这种方式，您可以控制数据库在何时遵循传递给统计信息收集过程的参数值。

当 `preference_overrides_parameter` 设置为 `FALSE`（默认值）时，统计信息收集过程的输入值将得到遵循。当设置为 `TRUE` 时，输入值将被忽略。

使用 `DBMS_STATS` 中的 `SET_TABLE_PREFS`、`SET_SCHEMA_PREFS` 或 `SET_GLOBAL_PREFS` 过程设置 `preference_overrides_parameter` 首选项。无论是否设置 `preference_overrides_parameter`，数据库都使用相同的设置统计信息优先顺序：

1.  表首选项（为特定表、模式中的所有表或数据库中的所有表设置）
    
2.  全局首选项
    
3.  默认首选项
    

示例 12-1 在表级别覆盖统计信息首选项

在此示例中，旧脚本显式设置 `estimate_percent`，而不是使用建议的 `AUTO_SAMPLE_SIZE`。您的目标是防止用户使用这些脚本在 `sh.costs` 表上设置首选项。

表 12-2 在表级别覆盖统计信息首选项

| 操作 | 说明 |
| --- | --- |
| ``` SQL> SELECT DBMS_STATS.GET_PREFS ('estimate_percent', 'sh','costs') AS "STAT_PREFS" FROM DUAL; STAT_PREFS ---------- DBMS_STATS.AUTO_SAMPLE_SIZE ``` | 未为 `sh.costs` 或在全局级别设置 `estimate_percent` 首选项，因此该首选项默认为 `AUTO_SAMPLE_SIZE`。 |
| ``` SQL> EXEC DBMS_STATS.SET_TABLE_PREFS ('sh', 'costs', 'preference_overrides_parameter', 'true'); PL/SQL procedure successfully completed. ``` | 默认情况下，Oracle Database 接受传递给 `GATHER_*_STATS` 过程的首选项。要覆盖这些参数，您可以使用 `SET_TABLE_PREFS` 仅将 `costs` 表的 `preference_overrides_parameter` 首选项设置为 `true`。 |
| ``` SQL> EXEC DBMS_STATS.GATHER_TABLE_STATS ('sh', 'costs', estimate_percent=>100); PL/SQL procedure successfully completed. ``` | 您尝试在为 `sh.costs` 收集统计信息时将 `estimate_percent` 设置为 `100`。但是，由于此表的 `preference_overrides_parameter` 为 `true`，Oracle Database 不会遵循 `estimate_percent=>100` 设置。相反，数据库使用默认值 `AUTO_SAMPLE_SIZE` 收集统计信息。 |

示例 12-2 在全局级别覆盖统计信息首选项

在此示例中，您在全局级别将 `estimate_percent` 设置为 `5`，这意味着此首选项适用于数据库中每个未设置表首选项的表。然后，您在 `sh.sales` 表上设置覆盖，该表没有设置表级首选项，以防止用户在其脚本中覆盖全局设置。

表 12-3 在全局级别覆盖统计信息首选项

| 操作 | 说明 |
| --- | --- |
| ``` SQL> SELECT DBMS_STATS.GET_PREFS ('estimate_percent', 'sh','sales') AS "STAT_PREFS" FROM DUAL; STAT_PREFS ---------- DBMS_STATS.AUTO_SAMPLE_SIZE ``` | 未为 `sh.sales` 或在全局级别设置 `estimate_percent` 首选项，因此该首选项默认为 `AUTO_SAMPLE_SIZE`。 |
| ``` SQL> EXEC DBMS_STATS.SET_GLOBAL_PREFS ('estimate_percent', '5'); PL/SQL procedure successfully completed. ``` | 您使用 `SET_GLOBAL_PREFS` 过程为数据库中每个未设置表首选项的表将 `estimate_percent` 首选项设置为 `5`。 |
| ``` SQL> SELECT DBMS_STATS.GET_PREFS ('estimate_percent', 'sh','sales') AS "STAT_PREFS" FROM DUAL; STAT_PREFS ---------- 5 ``` | 由于 `sh.sales` 未设置首选项，因此全局设置适用于此表。现在查询 `sh.sales` 的首选项会显示 `estimate_percent` 设置为 `5`，即全局设置。 |
| ``` SQL> EXEC DBMS_STATS.SET_TABLE_PREFS ('sh', 'sales', 'preference_overrides_parameter', 'true'); PL/SQL procedure successfully completed. ``` | 您使用 `SET_TABLE_PREFS` 仅将 `sh.sales` 表的 `preference_overrides_parameter` 首选项设置为 `true`。 |
| ``` SQL> EXEC DBMS_STATS.GATHER_TABLE_STATS ('sh', 'sales', estimate_percent=>10); PL/SQL procedure successfully completed. ``` | 您尝试在为 `sh.sales` 收集统计信息时将 `estimate_percent` 设置为 `10`。但是，由于 `sales` 表的 `preference_overrides_parameter` 为 `true`，并且由于定义了全局首选项，Oracle Database 实际上使用全局设置 `5` 收集统计信息。 |

> 另请参阅：
> 
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68491)，了解用于设置优化器统计信息的 `DBMS_STATS` 过程

#### 设置统计信息首选项：示例

此示例说明了 `SET_TABLE_PREFS`、`SET_SCHEMA_STATS` 和 `SET_DATABASE_PREFS` 之间的关系。

表 12-4 更改统计信息收集过程的首选项

| 操作 | 说明 |
| --- | --- |
| ``` SQL> SELECT DBMS_STATS.GET_PREFS ('incremental', 'sh','costs') AS "STAT_PREFS" FROM DUAL; STAT_PREFS ---------- TRUE ``` | 您查询 `costs` 的 `INCREMENTAL` 首选项，并确定其设置为 `true`。 |
| ``` SQL> EXEC DBMS_STATS.SET_TABLE_PREFS ('sh', 'costs', 'incremental', 'false'); PL/SQL procedure successfully completed. ``` | 您使用 `SET_TABLE_PREFS` 仅将 `costs` 表的 `INCREMENTAL` 首选项设置为 `false`。 |
| ``` SQL> SELECT DBMS_STATS.GET_PREFS ('incremental', 'sh', 'costs') AS "STAT_PREFS" FROM DUAL; STAT_PREFS ---------- FALSE ``` | 您查询 `costs` 的 `INCREMENTAL` 首选项，并确认其设置为 `false`。 |
| ``` SQL> EXEC DBMS_STATS.SET_SCHEMA_PREFS ('sh', 'incremental', 'true'); PL/SQL procedure successfully completed. ``` | 您使用 `SET_SCHEMA_PREFS` 将 `sh` 模式中每个表（包括 `costs`）的 `INCREMENTAL` 首选项设置为 `true`。 |
| ``` SQL> SELECT DBMS_STATS.GET_PREFS ('incremental', 'sh', 'costs') AS "STAT_PREFS" FROM DUAL; STAT_PREFS ---------- TRUE ``` | 您查询 `costs` 的 `INCREMENTAL` 首选项，并确认其设置为 `true`。 |
| ``` SQL> EXEC DBMS_STATS.SET_DATABASE_PREFS ('incremental', 'false'); PL/SQL procedure successfully completed. ``` | 您使用 `SET_DATABASE_PREFS` 将所有用户定义模式中所有表的 `INCREMENTAL` 首选项设置为 `false`。 |
| ``` SQL> SELECT DBMS_STATS.GET_PREFS ('incremental', 'sh', 'costs') AS "STAT_PREFS" FROM DUAL; STAT_PREFS ---------- FALSE ``` | 您查询 `costs` 的 `INCREMENTAL` 首选项，并确认其设置为 `false`。 |

### 使用 Cloud Control 设置全局优化器统计信息首选项

全局首选项适用于数据库中任何没有现有表首选项的对象。您可以使用 Cloud Control 在全局级别设置优化器统计信息首选项。

要使用 Cloud Control 设置全局优化器统计信息首选项，请执行以下操作：

1.  在 Cloud Control 中，访问数据库主页。
    
2.  从"性能"菜单中，选择"SQL"，然后选择"优化器统计信息"。
    
    此时将显示"优化器统计信息控制台"。
    
3.  单击"全局统计信息收集选项"。
    
    此时将显示"全局统计信息收集选项"页面。
    
4.  进行所需更改，然后单击"应用"。
    

> 另请参阅：
> 
> Oracle Enterprise Manager Cloud Control 联机帮助

### 使用 Cloud Control 设置对象级优化器统计信息首选项

您可以使用 Cloud Control 在数据库、模式和表级别设置优化器统计信息首选项。

要使用 Cloud Control 设置对象级优化器统计信息首选项，请执行以下操作：

1.  在 Cloud Control 中，访问数据库主页。
    
2.  从"性能"菜单中，选择"SQL"，然后选择"优化器统计信息"。
    
    此时将显示"优化器统计信息控制台"。
    
3.  单击"对象级统计信息收集首选项"。
    
    此时将显示"对象级统计信息收集首选项"页面。
    
4.  要为在表级别设置了首选项的表修改表首选项，请执行以下操作（否则，请跳到下一步）：
    
    1.  在"模式"和"表名"中输入值。将"表名"留空可查看模式中的所有表。
        
        页面将刷新并显示表名。
        
    2.  选择所需的表，然后单击"编辑首选项"。
        
        此时将显示"编辑首选项"页面的"常规"子页面。
        
    3.  根据需要更改首选项，然后单击"应用"。
        
5.  要为未在表级别设置首选项的表设置首选项，请执行以下操作（否则，请跳到下一步）：
    
    1.  单击"添加表首选项"。
        
        此时将显示"添加表首选项"页面的"常规"子页面。
        
    2.  在"表名"中，输入模式名和表名。
        
    3.  根据需要更改首选项，然后单击"确定"。
        
6.  要为模式设置首选项，请执行以下操作：
    
    1.  单击"设置模式表首选项"。
        
        此时将显示"编辑模式首选项"页面的"常规"子页面。
        
    2.  在"模式"中，输入模式名。
        
    3.  根据需要更改首选项，然后单击"确定"。
        

> 另请参阅：
> 
> Oracle Enterprise Manager Cloud Control 联机帮助

### 从命令行设置优化器统计信息首选项

如果您不使用 Cloud Control 设置优化器统计信息首选项，则可以从命令行调用 `DBMS_STATS` 过程。

先决条件

此任务具有以下先决条件：

-   要设置全局或数据库首选项，您必须具有 `SYSDBA` 特权，或同时具有 `ANALYZE ANY DICTIONARY` 和 `ANALYZE ANY` 系统特权。
    
-   要设置模式首选项，您必须以所有者身份连接，或具有 `SYSDBA` 特权，或具有 `ANALYZE ANY` 系统特权。
    
-   要设置表首选项，您必须以表的所有者身份连接，或具有 `ANALYZE ANY` 系统特权。
    

要从命令行设置优化器统计信息首选项，请执行以下操作：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要特权的用户身份登录数据库。
    
2.  或者，调用 `DBMS_STATS.GET_PREFS` 过程，查看在对象级别设置的首选项；如果未设置特定表，则查看在全局级别设置的首选项。
    
    例如，按如下方式获取 `sh.sales` 表的 `STALE_PERCENT` 参数设置：
    
    ```
    SELECT DBMS_STATS.GET_PREFS('STALE_PERCENT', 'SH', 'SALES') 
    FROM   DUAL;
    ```
    
3.  执行 [表 12-1](options-for-optimizer-statistics-gathering.zh.md) 中的相应过程，并指定以下参数：
    
    -   `ownname` - 设置模式名（仅限 `SET_TAB_PREFS` 和 `SET_SCHEMA_PREFS`）
        
    -   `tabname` - 设置表名（仅限 `SET_TAB_PREFS`）
        
    -   `pname` - 设置参数名
        
    -   `pvalue` - 设置参数值
        
    -   `add_sys` - 包括系统表（可选，仅限 `SET_DATABASE_PREFS`）
        
    
    以下示例指定，`sh.sales` 中必须更改 13% 的行，才会认为该表的统计信息已过时：
    
    ```
    EXEC DBMS_STATS.SET_TABLE_PREFS('SH', 'SALES', 'STALE_PERCENT', '13');
    ```
    
4.  或者，查询 `*_TAB_STAT_PREFS` 视图以确认更改。
    
    例如，按如下方式查询 `DBA_TAB_STAT_PREFS`：
    
    ```
    COL OWNER FORMAT a5
    COL TABLE_NAME FORMAT a15
    COL PREFERENCE_NAME FORMAT a20
    COL PREFERENCE_VALUE FORMAT a30
    SELECT * FROM DBA_TAB_STAT_PREFS;
    ```
    
    示例输出如下所示：
    
    ```
    OWNER TABLE_NAME      PREFERENCE_NAME      PREFERENCE_VALUE
    ----- --------------- -------------------- -----------------------------
    OE    CUSTOMERS       NO_INVALIDATE        DBMS_STATS.AUTO_INVALIDATE
    SH    SALES           STALE_PERCENT        13
    ```
    

> 另请参阅：
> 
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-CDAA4742-5398-4A64-B871-E39F38D0021F)，了解程序单元的参数名和值的说明

## 配置动态统计信息的选项

**动态统计信息（dynamic statistics）**是一种优化技术，其中数据库使用递归 SQL（recursive SQL）扫描表中块的小型随机样本。

样本扫描会估计谓词选择率。利用这些估计值，数据库可以为未分析段确定更好的默认统计信息，并验证其估计值。默认情况下，当优化器统计信息缺失、过时或不足时，[动态统计信息](glossary.zh.md)会在[解析（parsing）](glossary.zh.md)期间自动运行[递归 SQL](glossary.zh.md)来扫描表块的小型随机样本。
