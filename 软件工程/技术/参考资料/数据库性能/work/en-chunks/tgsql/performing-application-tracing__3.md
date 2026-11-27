## Views for Application Tracing

You can use data dictionary and `V$` views to monitor tracing.

This section includes the following topics:

### Views Relevant for Trace Statistics

You can display the statistics that have been gathered with the following `V$` and `DBA` views.

Table 23-7 Diagnostic Views

| View                            | Description                                                                                                                                          |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DBA_ENABLED_AGGREGATIONS`      | Accumulated global statistics for the currently enabled statistics                                                                                   |
| `V$CLIENT_STATS`                | Accumulated statistics for a specified client identifier                                                                                             |
| `V$SERVICE_STATS`               | Accumulated statistics for a specified service                                                                                                       |
| `V$SERV_MOD_ACT_STATS`          | Accumulated statistics for a combination of specified service, module, and action                                                                    |
| `V$SERVICEMETRIC`               | Accumulated statistics for elapsed time of database calls and for CPU use                                                                            |
| `V$DIAG_TRACE_FILE`             | Information about all trace files in ADR for the current container                                                                                   |
| `V$DIAG_APP_TRACE_FILE`         | Information about all trace files that contain application trace data (`SQL_TRACE` or `OPTIMIZER_TRACE` event data) in ADR for the current container |
| `V$DIAG_TRACE_FILE_CONTENTS`    | Trace data in the trace files in ADR                                                                                                                 |
| `V$DIAG_SQL_TRACE_RECORDS`      | `SQL_TRACE` data in the trace files in ADR                                                                                                           |
| `V$DIAG_OPT_TRACE_RECORDS`      | Optimizer trace event data in the trace files in ADR                                                                                                 |
| `V$DIAG_SESS_SQL_TRACE_RECORDS` | `SQL_TRACE` data in the trace files in ADR for the current user session                                                                              |
| `V$DIAG_SESS_OPT_TRACE_RECORDS` | Optimizer trace event data in the trace files in ADR for the current user session                                                                    |
| `V$DIAG_ALERT_EXT`              | Contents of the XML-based alert log in ADR for the current container                                                                                 |

> See Also:
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-B200B2D6-08D4-49B0-9FD9-8AF6AED37202) for information about `V$` and data dictionary views

### Views Related to Enabling Tracing

A Cloud Control report or the `DBA_ENABLED_TRACES` view can display outstanding traces.

In the `DBA_ENABLED_TRACES` view, you can determine detailed information about how a trace was enabled, including the trace type. The trace type specifies whether the trace is enabled for client identifier, session, service, database, or a combination of service, module, and action.
