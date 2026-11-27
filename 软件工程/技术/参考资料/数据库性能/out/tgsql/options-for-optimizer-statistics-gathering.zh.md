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

### 关于动态统计信息级别

**动态统计信息级别（dynamic statistics level）** 既控制数据库收集动态统计信息的时机，也控制优化器用于收集统计信息所用的样本大小。

可以使用 `OPTIMIZER_DYNAMIC_SAMPLING` 初始化参数或语句提示（hint）来设置动态统计信息级别。

> 说明：
> 
> 在早于 Oracle Database 12c 第 1 版（12.1）的版本中，动态统计信息被称为动态采样（dynamic sampling）。

下表说明了动态统计信息的各种级别。请注意以下事项：

-   如果启用了动态统计信息，则当 SQL 语句使用并行执行时，数据库可能会选择使用动态统计信息。
    
-   如果 `OPTIMIZER_ADAPTIVE_STATISTICS` 为 `TRUE`，则当存在相关的 SQL 计划指令（SQL plan directive）时，优化器会使用动态统计信息。数据库会将由此产生的统计信息保存在 SQL 计划指令存储区中，使其可供其他查询使用。
    

表 12-5 动态统计信息级别

| 级别 | 优化器使用动态统计信息的时机                                                                                                                                                                                                                                                                                                                                                                                                 | 样本大小（块） |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| 0     | 不使用动态统计信息。                                                                                                                                                                                                                                                                                                                                                                                                 | n/a                      |
| 1     | 对所有没有统计信息的表使用动态统计信息，但仅当满足以下条件时：-   查询中至少有一个非分区表没有统计信息。-   该表没有索引。-   该表的块数多于用于收集该表动态统计信息所使用的块数。                                                                                                                                                                                                              | 32                       |
| 2     | 如果语句中至少有一个表没有统计信息，则使用动态统计信息。这是默认值。                                                                                                                                                                                                                                                                                                                                          | 64                       |
| 3     | 如果满足以下任一条件，则使用动态统计信息：-   语句中至少有一个表没有统计信息。-   语句在 `WHERE` 子句谓词中使用了一个或多个表达式，例如 `WHERE SUBSTR(CUSTLASTNAME,1,3)`。                                                                                                                                                                                                                     | 64                       |
| 4     | 如果满足以下任一条件，则使用动态统计信息：-   语句中至少有一个表没有统计信息。-   语句在 `WHERE` 子句谓词中使用了一个或多个表达式，例如 `WHERE SUBSTR(CUSTLASTNAME,1,3)`。-   语句使用了复杂谓词（同一张表上的多个谓词之间使用了 `OR` 或 `AND` 运算符）。                                                                                                                            | 64                       |
| 5     | 条件与级别 4 相同，但数据库使用不同的样本大小。                                                                                                                                                                                                                                                                                                                                                                 | 128                      |
| 6     | 条件与级别 4 相同，但数据库使用不同的样本大小。                                                                                                                                                                                                                                                                                                                                                                 | 256                      |
| 7     | 条件与级别 4 相同，但数据库使用不同的样本大小。                                                                                                                                                                                                                                                                                                                                                                 | 512                      |
| 8     | 条件与级别 4 相同，但数据库使用不同的样本大小。                                                                                                                                                                                                                                                                                                                                                                 | 1024                     |
| 9     | 条件与级别 4 相同，但数据库使用不同的样本大小。                                                                                                                                                                                                                                                                                                                                                                 | 4086                     |
| 10    | 条件与级别 4 相同，但数据库使用不同的样本大小。                                                                                                                                                                                                                                                                                                                                                                 | 所有块               |
| 11    | 当优化器认为有必要时，数据库会自动使用自适应动态采样（adaptive dynamic sampling）。                                                                                                                                                                                                                                                                                                                                                             | 自动确定 |

> 另请参阅：
> 
> -   "[数据库何时对数据进行采样](optimizer-statistics-concepts.zh.md)"
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10140) 了解 `OPTIMIZER_DYNAMIC_SAMPLING` 初始化参数的相关信息

### 手动设置动态统计信息级别

要确定一个对所有 SQL 语句都有利的数据库级设置可能很困难。

在设置动态统计信息级别时，Oracle 建议在会话级别设置 `OPTIMIZER_DYNAMIC_SAMPLING` 初始化参数。

假设条件

本教程假设以下条件成立：

-   您希望以下查询获得正确的选择率（selectivity）估计，该查询在两个相关联的列上有 `WHERE` 子句谓词：
    
    ```
    SELECT *
      FROM   sh.customers
      WHERE  cust_city='Los Angeles'
      AND    cust_state_province='CA';
    ```
    
-   上述查询使用串行处理。
    
-   `sh.customers` 表包含 932 行满足查询条件的行。
    
-   您已经收集了 `sh.customers` 表的统计信息。
    
-   您已经在 `cust_city` 和 `cust_state_province` 列上创建了索引。
    
-   `OPTIMIZER_DYNAMIC_SAMPLING` 初始化参数设置为默认级别 `2`。
    

要手动设置动态统计信息级别：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  按如下方式解释执行计划（execution plan）：
    
    ```
    EXPLAIN PLAN FOR
      SELECT *
      FROM   sh.customers
      WHERE  cust_city='Los Angeles'
      AND    cust_state_province='CA';
    ```
    
3.  按如下方式查询计划：
    
    ```
    SET LINESIZE 130
    SET PAGESIZE 0
    SELECT * 
    FROM   TABLE(DBMS_XPLAN.DISPLAY);
    ```
    
    输出如下所示（示例已重新格式化以适合页面显示）：
    
    ```
    -------------------------------------------------------------------------------
    |Id| Operation                   | Name             |Rows|Bytes|Cost | Time   |
    -------------------------------------------------------------------------------
    | 0| SELECT STATEMENT            |                   | 53| 9593|53(0)|00:00:01|
    | 1|  TABLE ACCESS BY INDEX ROWID|CUSTOMERS          | 53| 9593|53(0)|00:00:01|
    |*2|   INDEX RANGE SCAN          |CUST_CITY_STATE_IND| 53| 9593| 3(0)|00:00:01|
    -------------------------------------------------------------------------------
     
    Predicate Information (identified by operation id):
    ---------------------------------------------------
     
       2 - access("CUST_CITY"='Los Angeles' AND "CUST_STATE_PROVINCE"='CA')
    ```
    
    `WHERE` 子句中的列存在现实世界中的相关性，但优化器并不知道洛杉矶（Los Angeles）位于加利福尼亚州（California），它假设两个谓词都会减少返回的行数。因此，该表包含 932 行满足条件的行，但优化器估计为 53，如粗体所示。
    
    如果数据库曾为此计划使用动态统计信息，则计划输出中的 `Note` 部分会指出这一事实。优化器没有使用动态统计信息，原因是该语句是串行执行的、存在标准统计信息，并且 `OPTIMIZER_DYNAMIC_SAMPLING` 参数设置为默认值 `2`。
    
4.  使用以下语句在会话中将动态统计信息级别设置为 `4`：
    
    ```
    ALTER SESSION SET OPTIMIZER_DYNAMIC_SAMPLING=4;
    ```
    
5.  再次解释计划：
    
    ```
    EXPLAIN PLAN FOR
      SELECT *
      FROM   sh.customers
      WHERE  cust_city='Los Angeles'
      AND    cust_state_province='CA';
    ```
    
    新计划显示了对行数更准确的估计，如粗体所示的值 932：
    
    ```
    PLAN_TABLE_OUTPUT
    ------------------------------------------------------------------------
    Plan hash value: 2008213504
     
    ------------------------------------------------------------------------
    | Id  | Operation         | Name      |Rows |Bytes |Cost (%CPU)|Time   |
    ------------------------------------------------------------------------
    |   0 | SELECT STATEMENT  |           | 932 | 271K|  406 (1)| 00:00:05 |
    |*  1 |  TABLE ACCESS FULL| CUSTOMERS | 932 | 271K|  406 (1)| 00:00:05 |
    ------------------------------------------------------------------------
     
    Predicate Information (identified by operation id):
    ---------------------------------------------------
     
       1 - filter("CUST_CITY"='Los Angeles' AND "CUST_STATE_PROVINCE"='CA')
     
    Note
    -----
       - dynamic statistics used for this statement (level=4)
    ```
    
    计划底部的注释表明采样级别为 `4`。额外的动态统计信息使优化器了解到 `cust_city` 和 `cust_state_province` 列之间的现实关系，从而使其能够对行数做出更准确的估计：932 而非 53。
    

> 另请参阅：
> 
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF50913) 了解如何使用 `DYNAMIC_SAMPLING` 提示设置采样级别
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10140) 了解 `OPTIMIZER_DYNAMIC_SAMPLING` 初始化参数的相关信息

### 禁用动态统计信息

通常，最佳实践是不为编译时间必须尽可能短的查询（例如不重复执行的 OLTP（联机事务处理）查询）承担动态统计信息的开销。

要在会话级别禁用动态统计信息：

1.  使用相应的权限将 SQL\*Plus 连接到数据库。
    
2.  将动态统计信息级别设置为 `0`。
    
    例如，运行以下语句：
    
    ```
    ALTER SESSION SET OPTIMIZER_DYNAMIC_SAMPLING=0;
    ```
    

> 另请参阅：
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10140) 了解 `OPTIMIZER_DYNAMIC_SAMPLING` 初始化参数的相关信息

## 管理 SQL 计划指令

SQL 计划指令（SQL plan directive）是优化器可以用来生成更优化的计划（plan）的补充信息和指令。

指令告知数据库：优化器正在错误估计（misestimate）某些类型谓词的基数（cardinality），并提醒 `DBMS_STATS` 将来收集额外的统计信息。因此，指令对统计信息收集有影响。

数据库会在系统全局区（SGA）中自动创建和管理 SQL 计划指令，然后定期将其写入数据字典。如果指令在 53 周内未被使用，数据库会自动清除它们。

您可以使用 `DBMS_SPD` 的过程和函数手动更改、保存、删除和传输指令。下表列出了一些较常用的过程和函数。

表 12-6 DBMS\_SPD 过程

| 过程                  | 说明                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `FLUSH_SQL_PLAN_DIRECTIVE` | 强制数据库将指令从内存写入 `SYSAUX` 表空间中的持久存储。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `DROP_SQL_PLAN_DIRECTIVE`  | 删除 SQL 计划指令。如果触发动态采样的指令造成了无法接受的性能开销，您可能希望手动将其删除。无论 SQL 计划指令是被手动删除还是被自动删除，数据库都可以重新创建它。为防止其被重新创建，您可以使用 `DBMS_SPM.ALTER_SQL_PLAN_DIRECTIVE` 执行以下操作：-   通过将 `ENABLED` 设置为 `NO` 来禁用该指令 -   通过将 `AUTO_DROP` 设置为 `NO` 来防止该指令被删除 要禁用 SQL 计划指令，请将 `OPTIMIZER_ADAPTIVE_STATISTICS` 设置为 `FALSE`。 |

前提条件

要执行 `DBMS_SPD` API，您必须具有 Administer SQL Management Object 权限。

假设条件

本教程假设您想要执行以下操作：

-   将 `sh` 模式的所有指令写入持久存储。
    
-   删除 `sh` 模式的所有指令。
    

要写入然后删除所有 sh 模式的计划指令：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  强制数据库将 SQL 计划指令写入磁盘。
    
    例如，执行以下 `DBMS_SPD` 程序：
    
    ```
    BEGIN 
      DBMS_SPD.FLUSH_SQL_PLAN_DIRECTIVE;
    END;
    /
    ```
    
3.  查询数据字典，以获取 `sh` 模式中现有指令的相关信息。
    
    [示例 12-3](options-for-optimizer-statistics-gathering.zh.md) 查询数据字典以获取有关该指令的信息。
    
4.  删除 `sh` 模式的现有 SQL 计划指令。
    
    以下 PL/SQL 程序单元删除 ID 为 `1484026771529551585` 的 SQL 计划指令：
    
    ```
    BEGIN
      DBMS_SPD.DROP_SQL_PLAN_DIRECTIVE ( directive_id => 1484026771529551585 );
    END;
    /
    ```
    

示例 12-3 显示 sh 模式的指令

此示例显示了 SQL 计划指令，以及 SQL 计划指令动态采样查询的结果。

```
SELECT TO_CHAR(d.DIRECTIVE_ID) dir_id, o.OWNER, o.OBJECT_NAME, 
       o.SUBOBJECT_NAME col_name, o.OBJECT_TYPE object, d.TYPE, 
       d.STATE, d.REASON
FROM   DBA_SQL_PLAN_DIRECTIVES d, DBA_SQL_PLAN_DIR_OBJECTS o
WHERE  d.DIRECTIVE_ID=o.DIRECTIVE_ID
AND    o.OWNER IN ('SH')
ORDER BY 1,2,3,4,5;
 
DIR_ID              OWN OBJECT_NA COL_NAME   OBJECT  TYPE     STATE      REASON
------------------- --- --------- ---------- ------- -------- ---------- ------------
1484026771529551585  SH CUSTOMERS COUNTRY_ID  COLUMN DYNAMIC_ SUPERSEDED SINGLE TABLE  
                                                     SAMPLING            CARDINALITY 
                                                                         MISESTIMATE
1484026771529551585  SH CUSTOMERS CUST_STATE_ COLUMN DYNAMIC_ SUPERSEDED SINGLE TABLE
                                  PROVINCE           SAMPLING            CARDINALITY 
                                                                         MISESTIMATE
1484026771529551585  SH CUSTOMERS              TABLE DYNAMIC_ SUPERSEDED SINGLE TABLE 
                                                     SAMPLING            CARDINALITY 
                                                                         MISESTIMATE
9781501826140511330  SH dyg4msnst5           SQL STA DYNAMIC_     USABLE VERIFY
                                             TEMENT  SAMPLING            CARDINALITY 
                                                     _RESULT             ESTIMATE
9872337207064898539  SH TIMES                  TABLE DYNAMIC_     USABLE VERIFY
                                                     SAMPLING            CARDINALITY 
                                                     _RESULT             ESTIMATE
9781501826140511330  SH 2nk1v0fdx0           SQL STA DYNAMIC_     USABLE VERIFY
                                             TEMENT  SAMPLING            CARDINALITY 
                                                     _RESULT             ESTIMATE
```

> 另请参阅：
> 
> -   "[SQL 计划指令](optimizer-statistics-concepts.zh.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS73856) 了解 `DBMS_SPD` 包的完整语法和语义。
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN23823) 了解 `DBA_SQL_PLAN_DIRECTIVES` 的相关信息
