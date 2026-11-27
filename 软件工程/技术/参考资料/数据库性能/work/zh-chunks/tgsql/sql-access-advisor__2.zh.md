### 创建和使用 SQL 访问顾问任务模板

**任务模板（task template）**是一种已保存的配置，可基于它创建未来的任务和工作负载。

模板使您能够设置任意数量的任务或工作负载，这些任务或工作负载可作为未来任务创建的起点或模板。通过设置模板，您可以在执行调优分析时节省时间。这种方法还使您能够针对业务操作定制调优分析。

从物理上看，任务与模板之间没有区别。但是，模板不能执行。要从模板创建任务，您可以在创建新任务时指定要使用的模板。此时，SQL 访问顾问会将模板中的数据和参数设置复制到新创建的任务中。您还可以通过设置模板属性（在创建任务时或稍后使用 `UPDATE_TASK_ATTRIBUTE` 过程）将现有任务设置为模板。

下表描述了可用于管理任务模板的过程。

表 26-3 用于任务模板的 DBMS_ADVISOR 过程

| 过程                | 说明                                                                                                                                                                                                                                                                                                                                                    |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CREATE_TASK`            | `template` 参数是现有任务或任务模板的可选任务名。要指定内置的 SQL 访问顾问模板，请按[表 26-6](sql-access-advisor.zh.md)中所述使用模板名。`is_template` 是一个可选参数，使您能够将新创建的任务设置为模板。有效值为 `true` 和 `false`。 |
| `SET_TASK_PARAMETER`     | `INDEX_NAME_TEMPLATE` 参数指定新索引名称的构成方式。`MVIEW_NAME_TEMPLATE` 参数指定新物化视图名称的构成方式。`PARTITION_NAME_TEMPLATE` 参数指定新分区名称的构成方式。                                                  |
| `UPDATE_TASK_ATTRIBUTES` | `is_template` 将任务标记为模板。从物理上看，任务与模板之间没有区别；但是，模板不能执行。可能的值有：`true` 和 `false`。如果值为 `NULL` 或包含值 `ADVISOR_UNUSED`，则不更改该设置。                                                                 |

前提条件

本教程假定满足以下条件：

-   您希望创建一个名为 `MY_TEMPLATE` 的模板。
    
-   您希望为基于 `MY_TEMPLATE` 的任务所建议的索引和物化视图设置命名约定。
    
-   您希望基于 `MY_TEMPLATE` 创建任务 `NEWTASK`。
    

要创建模板并基于该模板创建任务：

1.  以用户 `sh` 身份使用 SQL\*Plus 连接到数据库，然后创建一个任务作为模板。
    
    例如，按如下方式创建一个名为 `MY_TEMPLATE` 的模板：
    
    ```
    VARIABLE template_id NUMBER;
    VARIABLE template_name VARCHAR2(255);
    EXECUTE :template_name := 'MY_TEMPLATE';
    BEGIN 
      DBMS_ADVISOR.CREATE_TASK (
        'SQL Access Advisor'
    ,   :template_id
    ,   :template_name
    ,   is_template => 'true'
    );
    END;
    ```
    
2.  设置模板参数。
    
    例如，以下语句为建议的索引和物化视图设置命名约定：
    
    ```
    -- set naming conventions for recommended indexes/mvs
    BEGIN 
      DBMS_ADVISOR.SET_TASK_PARAMETER ( 
        :template_name
    ,   'INDEX_NAME_TEMPLATE'
    ,   'SH_IDX$$_<SEQ>'
    );
    END;
    
    BEGIN 
      DBMS_ADVISOR.SET_TASK_PARAMETER (
        :template_name
    ,   'MVIEW_NAME_TEMPLATE'
    ,   'SH_MV$$_<SEQ>'
    );
    END;
    ```
    
3.  基于预先存在的模板创建任务。
    
    例如，输入以下命令基于 `MY_TEMPLATE` 创建 `NEWTASK`：
    
    ```
    VARIABLE task_id NUMBER;
    VARIABLE task_name VARCHAR2(255);
    EXECUTE :task_name := 'NEWTASK';
    BEGIN 
      DBMS_ADVISOR.CREATE_TASK (
        'SQL Access Advisor'
    ,   :task_id
    ,   :task_name
    ,   template=>'MY_TEMPLATE'
    );
    END;
    ```
    

> 另请参阅：
> 
> 有关 [`CREATE_TASK`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS350) 和 [`SET_TASK_PARAMETER`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS350) 过程，请参阅 Oracle Database PL/SQL 包和类型参考（Oracle Database PL/SQL Packages and Types Reference）

### 终止 SQL 访问顾问任务执行

SQL 访问顾问使您能够中断建议过程或让其完成。

中断会通知 SQL 访问顾问停止处理，并将任务标记为 `INTERRUPTED`。此时，您可以更新建议属性并生成脚本。

中间结果表示截至该时间点的工作负载内容的建议。如果建议必须考虑整个工作负载，则 Oracle 建议您让任务完成。此外，顾问在建议过程早期提出的建议不包含基表分区建议。分区分析需要处理工作负载的很大一部分，然后才能确定分区是否有益。因此，如果 SQL 访问顾问检测到有收益，则只有较晚的中间结果才包含基表分区建议。

#### 中断 SQL 访问顾问任务

`DBMS_ADVISOR.INTERRUPT_TASK` 过程会使 SQL 访问顾问任务执行终止，就像它已正常结束一样。

因此，您可以看到截至中断点已形成的所有建议。已中断的任务无法重新启动。语法如下：

```
DBMS_ADVISOR.INTERRUPT_TASK (task_name IN VARCHAR2);
```

前提条件

本教程假定满足以下条件：

-   长时间运行的任务 `MYTASK` 当前正在执行。
    
-   您希望中断此任务，然后查看建议。
    

要中断当前正在执行的任务：

1.  以 `sh` 身份使用 SQL\*Plus 连接到数据库，然后中断任务。
    
    例如，按如下方式创建一个名为 `MY_TEMPLATE` 的模板：
    
    ```
    EXECUTE DBMS_ADVISOR.INTERRUPT_TASK ('MYTASK');
    ```
    

> 另请参阅：
> 
> 有关 `INTERRUPT_TASK` 过程，请参阅 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65135)

#### 取消 SQL 访问顾问任务

您可以通过调用 `DBMS_ADVISOR.CANCEL_TASK` 过程并传入此建议过程的任务名来停止任务执行。

SQL 访问顾问可能需要几秒钟才能响应此请求。由于所有顾问任务过程都是同步的，要取消操作，您必须使用单独的数据库会话。如果使用 `CANCEL_TASK`，则 SQL 访问顾问不会提出任何建议。

取消命令实际上会将任务恢复到被取消操作开始之前的状态。因此，已取消的任务或数据对象无法重新启动。但是，您可以使用 `DBMS_ADVISOR.RESET_TASK` 重置任务，然后再次执行。`CANCEL_TASK` 语法如下：

```
DBMS_ADVISOR.CANCEL_TASK (task_name   IN  VARCHAR2);
```

`RESET_TASK` 过程将任务重置为其初始起点，其效果是从任务中删除所有建议和中间数据。任务状态设置为 `INITIAL`。语法如下：

```
DBMS_ADVISOR.RESET_TASK (task_name     IN VARCHAR2);
```

前提条件

本教程假定满足以下条件：

-   长时间运行的任务 `MYTASK` 当前正在执行。此任务设置为提出分区建议。
    
-   您希望取消此任务，然后将其重置，使该任务仅提出索引建议。
    

要取消当前正在执行的任务：

1.  以用户 `sh` 身份使用 SQL\*Plus 连接到数据库，然后取消任务。
    
    例如，按如下方式创建一个名为 `MY_TEMPLATE` 的模板：
    
    ```
    EXECUTE DBMS_ADVISOR.CANCEL_TASK ('MYTASK');
    ```
    
2.  重置任务。
    
    例如，按如下方式执行 `RESET_TASK` 过程：
    
    ```
    EXECUTE DBMS_ADVISOR.RESET_TASK('MYTASK');
    ```
    
3.  设置任务参数。
    
    例如，按如下方式将分析范围更改为 `INDEX`：
    
    ```
    EXECUTE DBMS_ADVISOR.SET_TASK_PARAMETER(:task_name, 'ANALYSIS_SCOPE', 'INDEX');
    ```
    
4.  执行任务。
    
    例如，按如下方式执行 `MYTASK`：
    
    ```
    EXECUTE DBMS_ADVISOR.EXECUTE_TASK ('MYTASK');
    ```
    

> 另请参阅：
> 
> 有关 [`RESET_TASK`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65143) 和 [`CANCEL_TASK`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS350) 过程的更多信息，请参阅 Oracle Database PL/SQL 包和类型参考（Oracle Database PL/SQL Packages and Types Reference）

### 删除 SQL 访问顾问任务

`DBMS_ADVISOR.DELETE_TASK` 过程会从资料档案库（repository）中删除现有的 SQL 访问顾问任务。

SQL 访问顾问任务删除的语法如下：

```
DBMS_ADVISOR.DELETE_TASK (task_name  IN VARCHAR2);
```

如果任务链接到 SQL 调优集（STS）工作负载，并且您希望删除任务或工作负载，则必须使用 `DELETE_STS_REF` 过程删除任务与工作负载之间的链接。以下示例删除任务 `MYTASK` 与当前用户的 SQL 调优集 `MY_STS_WORKLOAD` 之间的链接：

```
EXECUTE DBMS_ADVISOR.DELETE_STS_REF('MYTASK', null, 'MY_STS_WORKLOAD');
```

前提条件

本教程假定满足以下条件：

-   用户 `sh` 当前拥有多个 SQL 访问顾问任务。
    
-   您希望删除 `MYTASK`。
    
-   任务 `MYTASK` 当前链接到工作负载 `MY_STS_WORKLOAD`。
    

要删除 SQL 访问顾问任务：

1.  以用户 `sh` 身份使用 SQL\*Plus 连接到数据库，然后查询现有的 SQL 访问顾问任务。
    
    例如，按如下方式查询数据字典（包括示例输出）：
    
    ```
    SELECT TASK_NAME 
    FROM   USER_ADVISOR_TASKS 
    WHERE  ADVISOR_NAME = 'SQL Access Advisor';
     
    TASK_NAME
    -------------------------
    MYTASK
    NEWTASK
    ```
    
2.  删除 `MYTASK` 与 `MY_STS_WORKLOAD` 之间的链接。
    
    例如，按如下方式删除该引用：
    
    ```
    EXECUTE DBMS_ADVISOR.DELETE_STS_REF('MYTASK', null, 'MY_STS_WORKLOAD');
    ```
    
3.  删除所需的任务。
    
    例如，按如下方式删除 `MYTASK`：
    
    ```
    EXECUTE DBMS_ADVISOR.DELETE_TASK('MYTASK');
    ```
    

> 另请参阅：
> 
> 有关 `DELETE_TASK` 过程及其参数的更多信息，请参阅 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65113)

### 标记 SQL 访问顾问建议

默认情况下，所有 SQL 访问顾问建议都已准备好实施。但是，您可以选择通过使用 `DBMS_ADVISOR.MARK_RECOMMENDATION` 过程跳过或排除选定的建议。

使用 `MARK_RECOMMENDATION`，您可以使用 `REJECT` 或 `IGNORE` 设置标注建议，这会使得 `GET_TASK_SCRIPT` 在生成实施过程时跳过该建议。

如果 SQL 访问顾问建议对一个或多个先前未分区的基表进行分区，则在跳过此建议之前请仔细考虑。更改表的分区方案会影响在该表上定义的所有查询、索引和物化视图的成本。因此，如果跳过分区建议，则顾问针对该表的其余建议将不再是最优的。要查看工作负载中不包含分区的建议，请重置顾问任务并重新运行，同时更改 `ANALYSIS_SCOPE` 参数以排除分区建议。

语法如下：

```
DBMS_ADVISOR.MARK_RECOMMENDATION (
   task_name          IN VARCHAR2
   id                 IN NUMBER,
   action             IN VARCHAR2);
```

前提条件

本教程假定满足以下条件：

-   您正在按照教程"[查看 SQL 访问顾问任务结果](sql-access-advisor.zh.md)"中所述查看建议。
    
-   您希望拒绝第一个建议（该建议对表进行分区）。
    

要标记建议：

1.  以用户 `sh` 身份使用 SQL\*Plus 连接到数据库，然后标记该建议。
    
    例如，按如下方式拒绝建议 `1`：
    
    ```
    EXECUTE DBMS_ADVISOR.MARK_RECOMMENDATION('MYTASK', 1, 'REJECT');
    ```
    
    此建议及任何依赖的建议都不会出现在脚本中。
    
2.  按"[生成并执行任务脚本](sql-access-advisor.zh.md)"中所述生成脚本。
    

> 另请参阅：
> 
> 有关 `MARK_RECOMMENDATIONS` 过程及其参数的更多信息，请参阅 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS350)

### 修改 SQL 访问顾问建议

在分析期间，SQL 访问顾问使用 `UPDATE_REC_ATTRIBUTES` 过程为索引和物化视图等新对象命名并分配所有者。

SQL 访问顾问不一定会选择适当的名称。在这种情况下，您可以选择手动为新对象设置所有者、名称和表空间值。对于引用现有数据库对象的建议，无法更改所有者名称和名称值。语法如下：

```
DBMS_ADVISOR.UPDATE_REC_ATTRIBUTES (
   task_name            IN VARCHAR2
   rec_id               IN NUMBER,
   action_id            IN NUMBER,
   attribute_name       IN VARCHAR2,
   value                IN VARCHAR2);
```

`attribute_name` 参数可以采用以下值：

-   `OWNER`
    
    指定建议对象的所有者名称。
    
-   `NAME`
    
    指定建议对象的名称。
    
-   `TABLESPACE`
    
    指定建议对象的表空间。
    

前提条件

本教程假定满足以下条件：

-   您正在按照教程"[查看 SQL 访问顾问任务结果](sql-access-advisor.zh.md)"中所述查看建议。
    
-   您希望将建议 1、操作 1 的表空间更改为 `SH_MVIEWS`。
    

要标记建议：

1.  以用户 `sh` 身份使用 SQL\*Plus 连接到数据库，然后更新建议属性。
    
    例如，按如下方式将表空间名称更改为 `SH_MVIEWS`：
    
    ```
    BEGIN 
      DBMS_ADVISOR.UPDATE_REC_ATTRIBUTES (
        'MYTASK'
    ,   1
    ,   1
    ,   'TABLESPACE'
    ,   'SH_MVIEWS'
    );
    END;
    ```
    
2.  按"[生成并执行任务脚本](sql-access-advisor.zh.md)"中所述生成脚本。
    

> 另请参阅：
> 
> 有关 `UPDATE_REC_ATTRIBUTES` 过程及其参数的更多信息，请参阅 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS65163)

## SQL 访问顾问示例

Oracle Database 提供了一个脚本，其中包含多个可在测试数据库上运行的 SQL 访问顾问示例。

该脚本名为 `ORACLE_HOME/rdbms/demo/aadvdemo.sql`。

## SQL 访问顾问参考

您可以使用数据字典视图访问有关 SQL 访问顾问的元数据。

### DBA_ADVISOR_ACTIONS 视图中的操作属性

DBA_ADVISOR_ACTIONS 视图显示与数据库中所有建议相关联的操作信息。每个操作由 `COMMAND` 列和 `ATTR1` 至 `ATTR6` 列指定。

下表将 SQL 访问顾问操作映射到 `DBA_ADVISOR_ACTIONS` 视图中的属性列。在表中，`MV` 指物化视图。

表 26-4 SQL 访问顾问操作属性

| 操作                           | ATTR1 列        | ATTR2 列                                                    | ATTR3 列                                                         | ATTR4 列                                                            | ATTR5 列                   | ATTR6 列              | NUM_ATTR1 列                   |
| -------------------------------- | ------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------ | ------------------------- | ----------------------------------- |
| `CREATE INDEX`                   | 索引名          | 索引表空间                                                | 目标表                                                         | `BITMAP` 或 `BTREE`                                                      | 索引列列表 / 表达式 | 未使用                    | 索引的存储大小（字节） |
| `CREATE MATERIALIZED VIEW`       | MV 名称             | MV 表空间                                                   | `REFRESH COMPLETE`、`REFRESH FAST`、`REFRESH FORCE`、`NEVER REFRESH`  | `ENABLE QUERY REWRITE`、`DISABLE QUERY REWRITE`                         | SQL `SELECT` 语句         | 未使用                    | MV 的存储大小（字节）    |
| `CREATE MATERIALIZED VIEW LOG`   | 目标表名   | MV 日志表空间                                               | `ROWID PRIMARY KEY`、`SEQUENCE OBJECT ID`                             | `INCLUDING NEW VALUES`、`EXCLUDING NEW VALUES`                          | 表列列表              | 分区子句   | 未使用                              |
| `CREATE REWRITE EQUIVALENCE`     | 等价关系的名称 | 校验和值                                                  | 未使用                                                               | 未使用                                                                  | 源 SQL 语句           | 等价 SQL 语句  | 未使用                              |
| `DROP INDEX`                     | 索引名          | 未使用                                                          | 未使用                                                               | 未使用                                                                  | 索引列                  | 未使用                    | 索引的存储大小（字节） |
| `DROP MATERIALIZED VIEW`         | MV 名称             | 未使用                                                          | 未使用                                                               | 未使用                                                                  | 未使用                         | 未使用                    | MV 的存储大小（字节）    |
| `DROP MATERIALIZED VIEW LOG`     | 目标表名   | 未使用                                                          | 未使用                                                               | 未使用                                                                  | 未使用                         | 未使用                    | 未使用                              |
| `PARTITION TABLE`                | 表名          | `RANGE`、`INTERVAL`、`LIST`、`HASH`、`RANGE-HASH`、`RANGE-LIST` | 用于分区的分区键（列名或列名列表） | 用于子分区的分区键（列名或列名列表） | SQL `PARTITION` 子句         | SQL `SUBPARTITION` 子句 | 未使用                              |
| `PARTITION INDEX`                | 索引名          | `LOCAL`、`RANGE`、`HASH`                                        | 用于分区的分区键（列名列表）                | 未使用                                                                  | SQL `PARTITION` 子句         | 未使用                    | 未使用                              |
| `PARTITION ON MATERIALIZED VIEW` | MV 名称             | `RANGE`、`INTERVAL`、`LIST`、`HASH`、`RANGE-HASH`、`RANGE-LIST` | 用于分区的分区键（列名或列名列表） | 用于子分区的分区键（列名或列名列表） | SQL `SUBPARTITION` 子句      | SQL `SUBPARTITION` 子句 | 未使用                              |
| `RETAIN INDEX`                   | 索引名          | 未使用                                                          | 目标表                                                         | `BITMAP` 或 `BTREE`                                                     | 索引列                  | 未使用                    | 索引的存储大小（字节） |
| `RETAIN MATERIALIZED VIEW`       | MV 名称             | 未使用                                                          | `REFRESH COMPLETE` 或 `REFRESH FAST`                                 | 未使用                                                                  | SQL `SELECT` 语句         | 未使用                    | MV 的存储大小（字节）    |
| `RETAIN MATERIALIZED VIEW LOG`   | 目标表名   | 未使用                                                          | 未使用                                                               | 未使用                                                                  | 未使用                         | 未使用                    | 未使用                              |

### SQL 访问顾问任务参数类别

SQL 访问顾问任务参数分为以下几类：工作负载筛选、任务配置、模式属性和建议选项。

下表将最相关的 SQL 访问顾问任务参数按类别分组。所有用于工作负载筛选的任务参数均已弃用。

表 26-5 顾问任务参数的类型及其用途

| 工作负载筛选        | 任务配置   | 模式属性          | 建议选项     |
| ------------------------- | -------------------- | -------------------------- | -------------------------- |
| `END_TIME`                | `DAYS_TO_EXPIRE`     | `DEF_INDEX_OWNER`          | `ANALYSIS_SCOPE`           |
| `INVALID_ACTION_LIST`     | `JOURNALING`         | `DEF_INDEX_TABLESPACE`     | `COMPATIBILITY`            |
| `INVALID_MODULE_LIST`     | `REPORT_DATE_FORMAT` | `DEF_MVIEW_OWNER`          | `CREATION_COST`            |
| `INVALID_SQLSTRING_LIMIT` |                      | `DEF_MVIEW_TABLESPACE`     | `DML_VOLATILITY`           |
| `INVALID_TABLE_LIST`      |                      | `DEF_MVLOG_TABLESPACE`     | `LIMIT_PARTITION_SCHEMES`  |
| `INVALID_USERNAME_LIST`   |                      | `DEF_PARTITION_TABLESPACE` | `MODE`                     |
| `RANKING_MEASURE`         |                      | `INDEX_NAME_TEMPLATE`      | `PARTITIONING_TYPES`       |
| `SQL_LIMIT`               |                      | `MVIEW_NAME_TEMPLATE`      | `REFRESH_MODE`             |
| `START_TIME`              |                      |                            | `STORAGE_CHANGE`           |
| `TIME_LIMIT`              |                      |                            | `USE_SEPARATE_TABLESPACES` |
| `VALID_ACTION_LIST`       |                      |                            | `WORKLOAD_SCOPE`           |
| `VALID_MODULE_LIST`       |                      |                            |                            |
| `VALID_SQLSTRING_LIST`    |                      |                            |                            |
| `VALID_TABLE_LIST`        |                      |                            |                            |
| `VALID_USERNAME_LIST`     |                      |                            |                            |

### SQL 访问顾问常量

`DBMS_ADVISOR` 提供了许多常量。

您可以将下表中显示的常量与 SQL 访问顾问一起使用。

表 26-6 SQL 访问顾问常量

| 常量              | 说明                                                                                                                                                                                                                     |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ADVISOR_ALL`         | 表示所有可能取值的值。对于字符串参数，此值相当于通配符（`%`）字符。                                                                                                    |
| `ADVISOR_CURRENT`     | 表示当前时间或活动元素集。通常用于时间参数。                                                                                                                               |
| `ADVISOR_DEFAULT`     | 表示默认值。通常在设置任务或工作负载参数时使用。                                                                                                                                           |
| `ADVISOR_UNLIMITED`   | 表示不受限制的数值的值。                                                                                                                                                                             |
| `ADVISOR_UNUSED`      | 表示未使用实体的值。当参数设置为 `ADVISOR_UNUSED` 时，它不会对当前操作产生任何影响。此常量的一种典型用法是将参数设置为对其依赖的操作未使用。 |
| `SQLACCESS_GENERAL`   | 指定默认 SQL Access 通用任务模板的名称。此模板将 `DML_VOLATILITY` 任务参数设置为 `true`，并将 `ANALYSIS_SCOPE` 设置为 `INDEX`、`MVIEW`。                                            |
| `SQLACCESS_OLTP`      | 指定默认 SQL Access OLTP 任务模板的名称。此模板将 `DML_VOLATILITY` 任务参数设置为 `true`，并将 `ANALYSIS_SCOPE` 设置为 `INDEX`。                                                                |
| `SQLACCESS_WAREHOUSE` | 指定默认 SQL Access 仓库任务模板的名称。此模板将 `DML_VOLATILITY` 任务参数设置为 `false`，并将 `EXECUTION_TYPE` 设置为 `INDEX`、`MVIEW`。                                                 |
| `SQLACCESS_ADVISOR`   | 包含 SQL 访问顾问的正式名称。当过程需要将顾问名称作为参数时，您可以指定此名称。                                                                                              |