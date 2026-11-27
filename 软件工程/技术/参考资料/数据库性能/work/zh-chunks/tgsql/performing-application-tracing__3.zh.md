## 用于应用程序跟踪的视图

您可以使用数据字典（data dictionary）和 `V$` 视图来监视跟踪。

本节包括以下主题：

### 与跟踪统计信息相关的视图

您可以使用以下 `V$` 和 `DBA` 视图显示已收集的统计信息。

表 23-7 诊断视图

| 视图                               | 说明                                                                                                                                                |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DBA_ENABLED_AGGREGATIONS`         | 当前已启用统计信息的累计全局统计信息                                                                                                                |
| `V$CLIENT_STATS`                   | 指定客户端标识符的累计统计信息                                                                                                                      |
| `V$SERVICE_STATS`                  | 指定服务的累计统计信息                                                                                                                              |
| `V$SERV_MOD_ACT_STATS`             | 指定服务、模块和操作组合的累计统计信息                                                                                                              |
| `V$SERVICEMETRIC`                  | 数据库调用经过时间（elapsed time）和 CPU 使用情况的累计统计信息                                                                                     |
| `V$DIAG_TRACE_FILE`                | 当前容器中自动诊断信息库（ADR）内所有跟踪文件的相关信息                                                                                             |
| `V$DIAG_APP_TRACE_FILE`            | 当前容器中 ADR 内包含应用程序跟踪数据（`SQL_TRACE` 或 `OPTIMIZER_TRACE` 事件数据）的所有跟踪文件的相关信息                                          |
| `V$DIAG_TRACE_FILE_CONTENTS`       | ADR 中跟踪文件内的跟踪数据                                                                                                                          |
| `V$DIAG_SQL_TRACE_RECORDS`         | ADR 中跟踪文件内的 `SQL_TRACE` 数据                                                                                                                 |
| `V$DIAG_OPT_TRACE_RECORDS`         | ADR 中跟踪文件内的优化器（optimizer）跟踪事件数据                                                                                                   |
| `V$DIAG_SESS_SQL_TRACE_RECORDS`    | 当前用户会话在 ADR 中跟踪文件内的 `SQL_TRACE` 数据                                                                                                  |
| `V$DIAG_SESS_OPT_TRACE_RECORDS`    | 当前用户会话在 ADR 中跟踪文件内的优化器跟踪事件数据                                                                                                 |
| `V$DIAG_ALERT_EXT`                 | 当前容器中 ADR 内基于 XML 的告警日志内容                                                                                                            |

> 另请参阅：
>
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-B200B2D6-08D4-49B0-9FD9-8AF6AED37202) 中有关 `V$` 和数据字典视图的信息

### 与启用跟踪相关的视图

Cloud Control 报告或 `DBA_ENABLED_TRACES` 视图可以显示未处理的跟踪。

在 `DBA_ENABLED_TRACES` 视图中，您可以确定有关跟踪启用方式的详细信息，包括跟踪类型。跟踪类型指定跟踪是针对客户端标识符、会话、服务、数据库，还是服务、模块和操作的组合启用的。
