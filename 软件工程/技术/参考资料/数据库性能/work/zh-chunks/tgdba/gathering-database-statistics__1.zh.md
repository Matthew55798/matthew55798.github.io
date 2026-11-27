### 修改快照设置

您可以调整生成快照时的时间间隔（interval）、保留期（retention period）和要刷出（flush）的 Top SQL 数量，但请注意，这可能会影响 Oracle Database 诊断工具的精确度。

使用命令行界面修改快照设置

您可以使用 `DBMS_WORKLOAD_REPOSITORY.MODIFY_SNAPSHOT_SETTINGS` 过程的以下参数修改快照设置：

| 参数       | 说明                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `INTERVAL`  | 此设置影响数据库自动生成快照的频率。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `RETENTION` | 此设置影响数据库在自动工作负载仓库（AWR）中存储快照的时间长度。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `TOPNSQL`   | 此设置影响针对每个 SQL 条件（经过时间（耗时）、CPU 时间、解析调用（parse calls）、可共享内存（sharable memory）和版本计数（version count））刷出（flush）的 Top SQL 数量。此设置不受统计信息/刷出级别的影响，并会覆盖 AWR SQL 收集的系统默认行为。您可以将此设置的值设为 `MAXIMUM`，以捕获共享 SQL 区（shared SQL area）中的完整 SQL 集，但这样做（或将值设为很大的数字）可能导致空间和性能问题，因为需要收集和存储的数据会更多。 |

以下示例说明如何使用 `DBMS_WORKLOAD_REPOSITORY.MODIFY_SNAPSHOT_SETTINGS` 过程修改快照设置：

```
BEGIN
  DBMS_WORKLOAD_REPOSITORY.MODIFY_SNAPSHOT_SETTINGS( retention  => 43200, 
                                                     interval   => 30, 
                                                     topnsql    => 100, 
                                                     dbid       => 3310949047);
END;
/
```

在此示例中，对数据库标识符为 `3310949047` 的数据库的快照设置进行了如下修改：

-   保留期指定为 43200 分钟（30 天）。
    
-   每个快照之间的时间间隔指定为 30 分钟。
    
-   针对每个 SQL 条件刷出的 Top SQL 数量指定为 100。
    

要获取数据库当前快照设置的信息，请使用 `DBA_HIST_WR_CONTROL` 视图，如下例所示：

```
SQL> select snap_interval, retention from DBA_HIST_WR_CONTROL; 

SNAP_INTERVAL              RETENTION 
--------------------------------------- 
+00000 01:00:00.0        +00008 00:00:00.0
```

`snap_interval` 和 `retention` 值以下列格式显示：

```
+[days] [hours]:[minutes]:[seconds].[nanoseconds]
```

> 另请参阅：
> 
> -   有关 `DBMS_WORKLOAD_REPOSITORY.MODIFY_SNAPSHOT_SETTINGS` 过程的详细信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS-GUID-E2B46878-1BDB-4789-8A21-016A625530F1)
>     
> -   有关 `DBA_HIST_WR_CONTROL` 视图的详细信息，请参阅 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN23462)

## 管理基线（baseline）

默认情况下，Oracle Database 会自动维护一个系统定义的移动窗口基线（moving window baseline）。必要时，您可以手动创建、删除或重命名基线，并查看基线阈值（threshold）设置。此外，您还可以手动调整移动窗口基线的窗口大小。

本节介绍如何管理基线，并包含以下主题：

-   [管理基线的用户界面](gathering-database-statistics.zh.md)
    
-   [创建基线](gathering-database-statistics.zh.md)
    
-   [删除基线](gathering-database-statistics.zh.md)
    
-   [重命名基线](gathering-database-statistics.zh.md)
    
-   [显示基线指标](gathering-database-statistics.zh.md)
    
-   [调整默认移动窗口基线](gathering-database-statistics.zh.md)
    

> 另请参阅：
> 
> 有关基线的信息，请参阅"[基线（Baselines）](gathering-database-statistics.zh.md)"

### 管理基线的用户界面

管理基线的主要界面是 Oracle Enterprise Manager Cloud Control（Cloud Control）。只要可能，请使用 Cloud Control 管理基线。

如果 Cloud Control 不可用，则在命令行界面中使用 `DBMS_WORKLOAD_REPOSITORY` 包管理基线。调用 `DBMS_WORKLOAD_REPOSITORY` 过程需要 DBA 角色。

> 另请参阅：
> 
> -   有关使用 Cloud Control 管理基线的详细信息，请参阅 [Oracle Database 2 Day + Performance Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT230)
>     
> -   有关 `DBMS_WORKLOAD_REPOSITORY` 包的信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093)

### 创建基线

默认情况下，Oracle Database 会自动维护一个系统定义的移动窗口基线。但是，您可能希望手动创建一个代表系统在最佳水平下运行的固定基线（fixed baseline），以便将其与性能不佳时期捕获的其他基线或快照进行比较。

要使用命令行界面创建基线，请使用 `CREATE_BASELINE` 过程，如下例所示：

```
BEGIN
    DBMS_WORKLOAD_REPOSITORY.CREATE_BASELINE (start_snap_id => 270, 
                                              end_snap_id   => 280, 
                                              baseline_name => 'peak baseline', 
                                              dbid          => 3310949047, 
                                              expiration    => 30);
END;
/
```

在此示例中，在数据库标识符为 `3310949047` 的数据库实例上使用以下设置创建了一个基线：

-   开始快照序列号为 270。
    
-   结束快照序列号为 280。
    
-   基线名称为 `peak baseline`。
    
-   基线的过期时间为 30 天。
    

创建基线时，Oracle Database 会自动为新基线分配一个唯一 ID。

> 提示：
> 
> 要确定基线中包含的快照范围，请使用 `DBA_HIST_SNAPSHOT` 视图查看现有快照

> 另请参阅：
> 
> -   有关 `DBMS_WORKLOAD_REPOSITORY` 包的信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093)
>     
> -   有关 `DBA_HIST_SNAPSHOT` 视图的信息，请参阅 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN23442)

### 删除基线

为节省磁盘空间，请考虑定期删除不再使用的基线。与基线关联的快照将无限期保留，直到您显式删除基线或基线过期。

要使用命令行界面删除基线，请使用 `DROP_BASELINE` 过程，如下例所示：

```
BEGIN
  DBMS_WORKLOAD_REPOSITORY.DROP_BASELINE (baseline_name => 'peak baseline',
                                          cascade       => FALSE, 
                                          dbid          => 3310949047);
END;
/
```

在此示例中，从数据库标识符为 `3310949047` 的数据库实例中删除了基线 `peak baseline`，并保留了关联的快照。

> 提示：
> 
> 要确定要删除哪个基线，请使用 `DBA_HIST_BASELINE` 视图查看现有基线。

> 提示：
> 
> 要连同基线一起删除关联的快照，请将 `cascade` 参数设置为 `TRUE`。

> 另请参阅：
> 
> 有关 `DBMS_WORKLOAD_REPOSITORY` 包的信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093)

### 重命名基线

要使用命令行界面重命名基线，请使用 `RENAME_BASELINE` 过程。以下示例显示了一个 `RENAME_BASELINE` 过程调用。

```
BEGIN
    DBMS_WORKLOAD_REPOSITORY.RENAME_BASELINE (old_baseline_name => 'peak baseline', 
                                              new_baseline_name => 'peak mondays', 
                                              dbid              => 3310949047);
END;
/
```

在此示例中，数据库标识符为 `3310949047` 的数据库实例上的基线名称从 `peak baseline` 重命名为 `peak mondays`。

> 另请参阅：
> 
> 有关 `DBMS_WORKLOAD_REPOSITORY` 包的信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093)

### 显示基线指标

当与自适应阈值（adaptive thresholds）一起使用时，基线包含数据库可用于计算指标阈值（metric threshold）值的 AWR 数据。

要使用命令行界面显示基线期间指标值的汇总统计信息，请使用 `SELECT_BASELINE_METRICS` 函数：

```
DBMS_WORKLOAD_REPOSITORY.SELECT_BASELINE_METRICS (baseline_name IN VARCHAR2,
                                                  dbid          IN NUMBER DEFAULT NULL,
                                                  instance_num  IN NUMBER DEFAULT NULL)
   RETURN awr_baseline_metric_type_table PIPELINED;
```

> 另请参阅：
> 
> -   有关基线指标阈值的信息，请参阅"[自适应阈值（Adaptive Thresholds）](gathering-database-statistics.zh.md)"
>     
> -   有关 `DBMS_WORKLOAD_REPOSITORY` 包的信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093)

### 调整默认移动窗口基线的大小

默认情况下，Oracle Database 会自动维护一个系统定义的移动窗口基线。系统定义的移动窗口基线的默认窗口大小为当前的 AWR 保留期（默认为 8 天）。在某些情况下，您可能希望修改默认移动窗口基线的窗口大小，例如增大其大小以更准确地计算自适应阈值的阈值。

要使用命令行界面修改默认移动窗口基线的窗口大小，请使用 `MODIFY_BASELINE_WINDOW_SIZE` 过程，如下例所示：

```
BEGIN
    DBMS_WORKLOAD_REPOSITORY.MODIFY_BASELINE_WINDOW_SIZE (window_size => 30, 
                                                          dbid        => 3310949047);
END;
/
```

在此示例中，数据库标识符为 `3310949047` 的数据库实例上的默认移动窗口被调整为 30 天。

> 注：
> 
> 窗口大小必须设置为等于或小于 AWR 保留设置值的值。要将窗口大小设置为大于当前 AWR 保留期的值，必须先按"[修改快照设置](gathering-database-statistics.zh.md)"中所述增大 `retention` 参数的值。

> 另请参阅：
> 
> -   有关移动窗口基线的信息，请参阅"[移动窗口基线（Moving Window Baselines）](gathering-database-statistics.zh.md)"
>     
> -   有关 `DBMS_WORKLOAD_REPOSITORY` 包的信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093)

## 管理基线模板（baseline template）

基线模板使您能够自动创建基线，以捕获未来指定的时间段。本节介绍如何管理基线模板，并包含以下主题：

-   [管理基线模板的用户界面](gathering-database-statistics.zh.md)
    
-   [创建单次基线模板](gathering-database-statistics.zh.md)
    
-   [创建重复基线模板](gathering-database-statistics.zh.md)
    
-   [删除基线模板](gathering-database-statistics.zh.md)
    

> 另请参阅：
> 
> 有关基线模板的信息，请参阅"[基线模板（Baseline Templates）](gathering-database-statistics.zh.md)"

### 管理基线模板的用户界面

管理基线模板的主要界面是 Oracle Enterprise Manager Cloud Control（Cloud Control）。只要可能，请使用 Cloud Control 管理基线模板。

如果 Cloud Control 不可用，则在命令行界面中使用 `DBMS_WORKLOAD_REPOSITORY` 包管理基线模板。调用 `DBMS_WORKLOAD_REPOSITORY` 过程需要 DBA 角色。

> 另请参阅：
> 
> 有关使用 Cloud Control 管理基线模板的详细信息，请参阅 [Oracle Database 2 Day + Performance Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT230)

### 创建单次基线模板

您可以使用单次基线模板在未来某个单一固定时间间隔内创建基线。例如，您可以创建单次基线模板，以生成在 2012 年 4 月 2 日下午 5:00 至晚上 8:00 捕获的基线。

要使用命令行界面创建单次基线模板，请使用 `CREATE_BASELINE_TEMPLATE` 过程，如下例所示：

```
BEGIN
    DBMS_WORKLOAD_REPOSITORY.CREATE_BASELINE_TEMPLATE (start_time    => '2012-04-02 17:00:00 PST', 
                                                       end_time      => '2012-04-02 20:00:00 PST', 
                                                       baseline_name => 'baseline_120402', 
                                                       template_name => 'template_120402', 
                                                       expiration    => 30, 
                                                       dbid          => 3310949047);
END;
/
```

在此示例中，创建了一个名为 `template_120402` 的基线模板，它将在数据库 ID 为 `3310949047` 的数据库上生成名为 `baseline_120402` 的基线，时间范围为 2012 年 4 月 2 日下午 5:00 至晚上 8:00。该基线将在 30 天后过期。

> 另请参阅：
> 
> 有关 `DBMS_WORKLOAD_REPOSITORY` 包的信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093)

### 创建重复基线模板

您可以使用重复基线模板自动创建在将来特定时间段内按特定时间间隔重复的基线。例如，您可以创建重复基线模板，以生成在 2012 年全年每周一下午 5:00 至晚上 8:00 重复的基线。

要使用命令行创建重复基线模板，请使用 `CREATE_BASELINE_TEMPLATE` 过程，如下例所示：

```
BEGIN
    DBMS_WORKLOAD_REPOSITORY.CREATE_BASELINE_TEMPLATE (day_of_week => 'monday', 
                                                       hour_in_day => 17,
                                                       duration => 3, expiration => 30,
                                                       start_time => '2012-04-02 17:00:00 PST', 
                                                       end_time => '2012-12-31 20:00:00 PST', 
                                                       baseline_name_prefix => 'baseline_2012_mondays_', 
                                                       template_name => 'template_2012_mondays',
                                                       dbid => 3310949047);
END;
/
```

在此示例中，创建了一个名为 `template_2012_mondays` 的基线模板，它将在数据库 ID 为 `3310949047` 的数据库上，从 2012 年 4 月 2 日下午 5:00 开始到 2012 年 12 月 31 日晚上 8:00 结束，每周一下午 5:00 至晚上 8:00 生成一个基线。每个基线都将使用前缀为 `baseline_2012_mondays_` 的基线名称创建，并将在 30 天后过期。

> 另请参阅：
> 
> 有关 `DBMS_WORKLOAD_REPOSITORY` 包的信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093)

### 删除基线模板

为节省磁盘空间，您可能需要定期删除不再使用的基线模板。

要使用命令行删除基线模板，请使用 `DROP_BASELINE_TEMPLATE` 过程，如下例所示：

```
BEGIN
  DBMS_WORKLOAD_REPOSITORY.DROP_BASELINE_TEMPLATE (template_name => 'template_2012_mondays',
                                                   dbid          => 3310949047);
END;
/
```

在此示例中，从数据库标识符为 `3310949047` 的数据库实例中删除了名为 `template_2012_mondays` 的基线模板。

> 提示：
> 
> 要确定要删除哪个基线模板，请使用 `DBA_HIST_BASELINE_TEMPLATE` 视图查看现有的基线模板。

> 另请参阅：
> 
> 有关 `DBMS_WORKLOAD_REPOSITORY` 包的信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS093)

## 将自动工作负载仓库数据传送到其他系统

Oracle Database 使您能够在系统之间传送 AWR 数据。当您希望使用单独的系统执行 AWR 数据分析，以减少生产系统上性能分析造成的开销时，此功能非常有用。

要将 AWR 数据从一个系统传送到另一个系统，首先从源系统的数据库中导出 AWR 数据，然后将其导入目标系统的数据库。

本节包含以下主题：

-   "[导出 AWR 数据](gathering-database-statistics.zh.md)"
    
-   "[导入 AWR 数据](gathering-database-statistics.zh.md)"
    

### 导出 AWR 数据

`awrextr.sql` 脚本将数据库中的一系列快照的 AWR 数据导出到数据泵（Data Pump）导出文件中。创建该文件后，您可以将其传送到另一数据库，并在该数据库中导入导出的 AWR 数据。要运行 `awrextr.sql` 脚本，您必须以 `SYS` 用户身份连接到数据库。

要导出 AWR 数据：

1.  在 SQL 提示符下，输入：
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrextr.sql
    ```
    
    将显示 AWR 模式（schema）中的数据库列表。
    
2.  指定需要从中导出 AWR 数据的数据库：
    
    ```
    Enter value for db_id: 1377863381
    ```
    
    在此示例中，指定了数据库标识符为 `1377863381` 的数据库。
    
3.  指定要查看所有快照 ID 的天数：
    
    ```
    Enter value for num_days: 2
    ```
    
    在此示例中，将显示过去 2 天内捕获的所有快照。
    
4.  通过指定开始和结束快照 ID 来定义需要导出 AWR 数据的快照范围：
    
    ```
    Enter value for begin_snap: 30
    Enter value for end_snap: 40
    ```
    
    在此示例中，快照 ID 30 被指定为开始快照，快照 ID 40 被指定为结束快照。
    
    将显示目录对象（directory object）列表。
    
5.  指定指向存储导出转储文件（dump file）的目录的目录对象：
    
    ```
    Enter value for directory_name: DATA_PUMP_DIR
    ```
    
    在此示例中，指定了指向目录 `ORACLE_HOME/rdbms/log` 的目录对象 `DATA_PUMP_DIR`，其中 `ORACLE_HOME` 为 `/u01/app/oracle/product/database_release_number/dbhome_1`。
    
6.  为导出转储文件指定不带文件扩展名的名称。默认情况下，使用 `.dmp` 文件扩展名。
    
    ```
    Enter value for file_name: awrdata_30_40
    ```
    
    在此示例中，将在目录对象 `DATA_PUMP_DIR` 指定的目录中创建名为 `awrdata_30_40.dmp` 的导出转储文件：
    
    ```
    Dump file set for SYS.SYS_EXPORT_TABLE_01 is:
    /u01/app/oracle/product/database_release_number/dbhome_1/rdbms/log/awrdata_30_40.dmp
    Job "SYS"."SYS_EXPORT_TABLE_01" successfully completed at 08:58:20
    ```
    
    根据需要导出的 AWR 数据量，AWR 导出操作可能需要一段时间才能完成。创建转储文件后，您可以使用数据泵（Data Pump）将该文件传送到其他系统。
    

> 另请参阅：
> 
> 有关使用数据泵（Data Pump）的信息，请参阅 [Oracle Database Utilities](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=SUTIL100)

### 导入 AWR 数据

将导出转储文件传送到目标系统后，使用 `awrload.sql` 脚本导入导出的 AWR 数据。`awrload.sql` 脚本会创建一个中转模式（staging schema），快照数据将从 Data Pump 文件传输到数据库中的该模式。然后，数据从中转模式传输到相应的 AWR 表中。要运行 `awrload.sql` 脚本，您必须以 `SYS` 用户身份连接到数据库。

要导入 AWR 数据：

1.  在 SQL 提示符下，输入：
    
    ```
    @$ORACLE_HOME/rdbms/admin/awrload.sql
    ```
    
    将显示目录对象列表。
    
2.  指定指向导出转储文件所在目录的目录对象：
    
    ```
    Enter value for directory_name: DATA_PUMP_DIR
    ```
    
    在此示例中，指定了指向导出转储文件所在目录的目录对象 `DATA_PUMP_DIR`。
    
3.  指定不带文件扩展名的导出转储文件名称。默认情况下，使用 `.dmp` 文件扩展名。
    
    ```
    Enter value for file_name: awrdata_30_40
    ```
    
    在此示例中，选择了名为 `awrdata_30_40.dmp` 的导出转储文件。
    
4.  指定需要导入 AWR 数据的中转模式的名称：
    
    ```
    Enter value for schema_name: AWR_STAGE
    ```
    
    在此示例中，创建了名为 `AWR_STAGE` 的中转模式。
    
5.  为中转模式指定默认表空间：
    
    ```
    Enter value for default_tablespace: SYSAUX
    ```
    
    在此示例中，指定了 `SYSAUX` 表空间。
    
6.  为中转模式指定临时表空间：
    
    ```
    Enter value for temporary_tablespace: TEMP
    ```
    
    在此示例中，指定了 `TEMP` 表空间。
    
7.  首先将 AWR 数据导入 `AWR_STAGE` 模式，然后将其传输到 `SYS` 模式中的 AWR 表：
    
    ```
    Processing object type TABLE_EXPORT/TABLE/CONSTRAINT/CONSTRAINT
    Completed 113 CONSTRAINT objects in 11 seconds
    Processing object type TABLE_EXPORT/TABLE/CONSTRAINT/REF_CONSTRAINT
    Completed 1 REF_CONSTRAINT objects in 1 seconds
    Job "SYS"."SYS_IMPORT_FULL_03" successfully completed at 09:29:30
    ... Dropping AWR_STAGE user
    End of AWR Load
    ```
    
    根据需要导入的 AWR 数据量，AWR 导入操作可能需要一段时间才能完成。导入 AWR 数据后，将自动删除中转模式。
    

## 使用自动工作负载仓库视图

通常，您可以使用 Oracle Enterprise Manager Cloud Control（Cloud Control）或 AWR 报告查看 AWR 数据。但是，您也可以使用以下 `DBA_HIST` 视图查看存储在 AWR 中的历史数据。

> 注：
> 
> 在多租户环境中，这些 `DBA_HIST` 视图还可以分别在 CDB 级别和 PDB 级别与 `AWR_ROOT` 视图和 `AWR_PDB` 视图互换使用。例如，您可以使用 `AWR_PDB_ACTIVE_SESS_HISTORY` 视图检索 PDB 级别有关活动会话历史（ASH）的 AWR 数据，该视图等同于非多租户环境中独立数据库中的 `DBA_HIST_ACTIVE_SESS_HISTORY` 视图。如果尚未收集 PDB 级别的快照，则 `AWR_PDB` 视图不会显示任何 AWR 数据。

表 6-1 DBA\_HIST 视图

| DBA\_HIST 视图                   | 说明                                                                                                                          |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `DBA_HIST_ACTIVE_SESS_HISTORY`   | 显示近期系统活动在内存中的活动会话历史内容的历史记录。                                                                        |
| `DBA_HIST_BASELINE`              | 显示系统上捕获的基线的相关信息，例如每个基线的时间范围和基线类型。                                                            |
| `DBA_HIST_BASELINE_DETAILS`      | 显示有关特定基线的详细信息。                                                                                                  |
| `DBA_HIST_BASELINE_TEMPLATE`     | 显示系统用于生成基线的基线模板的相关信息。                                                                                    |
| `DBA_HIST_CON_SYS_TIME_MODEL`    | 显示历史系统时间模型统计信息，包括 OLAP 计时统计信息。                                                                        |
| `DBA_HIST_CON_SYSMETRIC_HIST`    | 显示有关系统指标值的历史信息。                                                                                                |
| `DBA_HIST_CON_SYSMETRIC_SUMM`    | 显示系统指标中长期（60 秒）组中所有指标值的统计汇总历史。                                                                     |
| `DBA_HIST_CON_SYSSTAT`           | 显示历史系统统计信息，包括 OLAP 内核统计信息。                                                                                |
| `DBA_HIST_CON_SYSTEM_EVENT`      | 显示有关事件总等待的历史信息。                                                                                                |
| `DBA_HIST_DATABASE_INSTANCE`     | 显示有关数据库环境的信息。                                                                                                    |
| `DBA_HIST_DB_CACHE_ADVICE`       | 显示与每行对应的缓存大小下物理读（physical read）次数的历史预测。                                                             |
| `DBA_HIST_DISPATCHER`            | 显示快照时每个调度进程（dispatcher process）的历史信息。                                                                      |
| `DBA_HIST_DYN_REMASTER_STATS`    | 显示有关动态重新主控（dynamic remastering）过程的统计信息。                                                                   |
| `DBA_HIST_IOSTAT_DETAIL`         | 显示按文件类型和功能聚合的历史 I/O 统计信息。                                                                                 |
| `DBA_HIST_RSRC_PDB_METRIC`       | 显示过去一小时内可插拔数据库（PDB）的 Resource Manager 指标的历史信息。                                                       |
| `DBA_HIST_RSRC_METRIC`           | 显示过去一小时内使用者组（consumer group）的 Resource Manager 指标的历史信息。                                                |
| `DBA_HIST_SHARED_SERVER_SUMMARY` | 显示共享服务器（shared server）的历史信息，例如共享服务器活动、公共队列和调度队列。                                          |
| `DBA_HIST_SNAPSHOT`              | 显示系统中快照的相关信息。                                                                                                    |
| `DBA_HIST_SQL_PLAN`              | 显示 SQL 执行计划。                                                                                                           |
| `DBA_HIST_WR_CONTROL`            | 显示用于控制 AWR 的设置。                                                                                                     |
| `DBA_HIST_WR_SETTINGS`           | 显示 AWR 的设置和元数据。                                                                                                     |
| `DBA_HIST_PROCESS_WAITTIME`      | 显示进程类型的 CPU 和等待时间。                                                                                               |

> 另请参阅：
> 
> 有关 `DBA_HIST` 视图的详细信息，请参阅 [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN)
