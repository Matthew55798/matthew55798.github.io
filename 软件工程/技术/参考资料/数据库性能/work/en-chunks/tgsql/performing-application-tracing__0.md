# 23 Performing Application Tracing

This chapter explains what end-to-end application tracing is, and how to generate and read trace files.

> See Also:
> 
> [SQL\*Plus User's Guide and Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQPUG534) to learn about the use of Autotrace to trace and tune SQL\*Plus statements

## Overview of End-to-End Application Tracing

End-to-end application tracing can identify the source of an excessive database workload, such as a high load SQL statement, by client identifier, service, module, action, session, instance, or an entire database.

In multitier environments, the middle tier routes a request from an end client to different database sessions, making it difficult to track a client across database sessions. End-to-end application tracing is an infrastructure that uses a client ID to uniquely trace a specific end-client through all tiers to the database and provides information about the operation that an end client is performing in the database.

### Purpose of End-to-End Application Tracing

End-to-end application tracing simplifies diagnosing performance problems in multitier environments.

For example, you can identify the source of an excessive database workload, such as a high-load SQL statement, and contact the user responsible. Also, a user having problems can contact you. You can then identify what this user session is doing at the non-CDB or PDB level

End-to-end application tracing also simplifies management of application workloads by tracking specific modules and actions in a service. The module and action names are set by the application developer. For example, you would use the `SET_MODULE` and `SET_ACTION` procedures in the `DBMS_APPLICATION_INFO` package to set these values in a PL/SQL program.

End-to-end application tracing can identify workload problems in a database for:

-   Client identifier
    
    Specifies an end user based on the logon ID, such as `HR.HR`
    
-   Service
    
    Specifies a group of applications with common attributes, service level thresholds, and priorities; or a single application, such as `ACCTG` for an accounting application
    
-   Module
    
    Specifies a functional block, such as Accounts Receivable or General Ledger, of an application
    
-   Action
    
    Specifies an action, such as an `INSERT` or `UPDATE` operation, in a module
    
-   Session
    
    Specifies a session based on a given database session identifier (SID), on the local instance
    
-   Instance
    
    Specifies a given database instance based on the instance name
    
-   Container
    
    Specifies the container in a CDB
    

### End-to-End Application Tracing in a Multitenant Environment

Starting in Oracle Database 12c Release 2 (12.2), when you are connected to a container in a CDB, new `V$` views enable read access to trace files that are specific to the container.

The primary use cases are as follows:

-   CDB administrators must view traces from a specific PDB.
    
    The `V$DIAG_TRACE_FILE` view lists all trace files in the ADR trace directory that contain trace data from a specific PDB. `V$DIAG_TRACE_FILE_CONTENTS` displays the contents of the trace files.
    
-   PDB administrators must view traces from a specific PDB.
    
    You can use SQL Trace to collect diagnostic data for the SQL statements executing in a PDB application. The trace data includes SQL tracing (event 10046) and optimizer tracing (event 10053). Using `V$` views, developers can access only SQL or optimizer trace records without accessing the entire trace file.
    

To enable users and tools to determine which PDB is associated with a file or a part of a file, PDB annotations exist in trace files, incident dumps, and log files. The PDB information is part of the structured metadata that is stored in the `.trm` file for each trace file. Each record captures the following attributes:

-   `CON_ID`, which is the ID of the container associated with the data
    
-   `CON_UID`, which is the unique ID of the container
    
-   `NAME`, which is the name of the container
    

> See Also:
> 
> "[Views for Application Tracing](performing-application-tracing.md)"

### Tools for End-to-End Application Tracing

The SQL Trace facility and TKPROF are two basic performance diagnostic tools that can help you accurately assess the efficiency of the SQL statements an application runs.

For best results, use these tools with `EXPLAIN PLAN` rather than using `EXPLAIN PLAN` alone. After tracing information is written to files, you can consolidate this data with the TRCSESS utility, and then diagnose it with TKPROF or SQL Trace.

The recommended interface for end-to-end application tracing is Oracle Enterprise Manager Cloud Control (Cloud Control). Using Cloud Control, you can view the top consumers for each consumer type, and enable or disable statistics gathering and SQL tracing for specific consumers. If Cloud Control is unavailable, then you can manage this feature using the `DBMS_MONITOR` APIs.

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-951568BF-D798-4456-8478-15FEEBA0C78E) for information about the `DBMS_MONITOR`, `DBMS_SESSION`, `DBMS_SERVICE`, and `DBMS_APPLICATION_INFO` packages

#### Overview of the SQL Trace Facility

The SQL Trace facility provides performance information on individual SQL statements.

SQL Trace generates the following statistics for each statement:

-   Parse, execute, and fetch counts
    
-   CPU and elapsed times
    
-   Physical reads and logical reads
    
-   Number of rows processed
    
-   Misses on the library cache
    
-   User name under which each parse occurred
    
-   Each commit and rollback
    
-   Wait event data for each SQL statement, and a summary for each trace file
    

If the cursor for the SQL statement is closed, then SQL Trace also provides row source information that includes:

-   Row operations showing the actual execution plan of each SQL statement
    
-   Number of rows, number of consistent reads, number of physical reads, number of physical writes, and time elapsed for each operation on a row
    

Although you can enable the SQL Trace facility for a session or an instance, Oracle recommends that you use the `DBMS_SESSION` or `DBMS_MONITOR` packages instead. When the SQL Trace facility is enabled for a session or for an instance, performance statistics for all SQL statements executed in a user session or in the instance are placed into trace files. Using the SQL Trace facility can affect performance and may result in increased system overhead, excessive CPU usage, and inadequate disk space.

The TRCSESS command-line utility consolidates tracing information from several trace files based on specific criteria, such as session or client ID.

> See Also:
> 
> -   "[TRCSESS](performing-application-tracing.md)"
>     
> -   "[Enabling End-to-End Application Tracing](performing-application-tracing.md)" to learn how to use the `DBMS_SESSION` or `DBMS_MONITOR` packages to enable SQL tracing for a session or an instance

#### Overview of TKPROF

To format the contents of the trace file and place the output into a readable output file, run the TKPROF program.

TKPROF can also do the following:

-   Create a SQL script that stores the statistics in the database
    
-   Determine the execution plans of SQL statements
    

TKPROF reports each statement executed with the resources it has consumed, the number of times it was called, and the number of rows which it processed. This information enables you to locate those statements that are using the greatest resource. With baselines available, you can assess whether the resources used are reasonable given the work done.

## Enabling Statistics Gathering for End-to-End Tracing

To gather the appropriate statistics using PL/SQL, you must enable statistics gathering for client identifier, service, module, or action using procedures in `DBMS_MONITOR`.

The default level is the session-level statistics gathering. Statistics gathering is global for the database and continues after a database instance is restarted.

### Enabling Statistics Gathering for a Client ID

The procedure `CLIENT_ID_STAT_ENABLE` enables statistics gathering for a given client ID, whereas the procedure `CLIENT_ID_STAT_DISABLE` disables it.

You can view client identifiers in the `CLIENT_IDENTIFIER` column in `V$SESSION`.

Assumptions

This tutorial assumes that you want to enable and then disable statistics gathering for the client with the ID `oe.oe`.

To enable and disable statistics gathering for a client identifier:

1.  Start SQL\*Plus, and then connect to the database with the appropriate privileges.
    
2.  Enable statistics gathering for `oe.oe`.
    
    For example, run the following command:
    
    ```
    EXECUTE DBMS_MONITOR.CLIENT_ID_STAT_ENABLE(client_id => 'OE.OE');
    ```
    
3.  Disable statistics gathering for `oe.oe`.
    
    For example, run the following command:
    
    ```
    EXECUTE DBMS_MONITOR.CLIENT_ID_STAT_DISABLE(client_id => 'OE.OE');
    ```
    

### Enabling Statistics Gathering for Services, Modules, and Actions

The procedure `SERV_MOD_ACT_STAT_ENABLE` enables statistic gathering for a combination of service, module, and action, whereas the procedure `SERV_MOD_ACT_STAT_DISABLE` disables statistic gathering for a combination of service, module, and action.

When you change the module or action using the preceding `DBMS_MONITOR` procedures, the change takes effect when the next user call is executed in the session. For example, if a module is set to `module1` in a session, and if the module is reset to `module2` in a user call in the session, then the module remains `module1` during this user call. The module is changed to `module2` in the next user call in the session.

Assumptions

This tutorial assumes that you want to gather statistics as follows:

-   For the `ACCTG` service
    
-   For all actions in the `PAYROLL` module
    
-   For the `INSERT ITEM` action within the `GLEDGER` module
    

To enable and disable statistics gathering for a service, module, and action:

1.  Start SQL\*Plus, and then connect to the database with the appropriate privileges.
    
2.  Enable statistics gathering for the desired service, module, and action.
    
    For example, run the following commands:
    
    ```
    BEGIN 
      DBMS_MONITOR.SERV_MOD_ACT_STAT_ENABLE(
        service_name => 'ACCTG'   
    ,   module_name  => 'PAYROLL' );
    END;
    
    BEGIN 
      DBMS_MONITOR.SERV_MOD_ACT_STAT_ENABLE(
        service_name => 'ACCTG'      
    ,   module_name  => 'GLEDGER'     
    ,   action_name  => 'INSERT ITEM' );
    END;
    ```
    
3.  Disable statistic gathering for the previously specified combination of service, module, and action.
    
    For example, run the following command:
    
    ```
    BEGIN 
      DBMS_MONITOR.SERV_MOD_ACT_STAT_DISABLE(
        service_name => 'ACCTG'       
    ,   module_name  => 'GLEDGER'     
    ,   action_name  => 'INSERT ITEM' );
    END;
    ```
    

## Enabling End-to-End Application Tracing

To enable tracing for client identifier, service, module, action, session, instance or database, execute the appropriate procedures in the `DBMS_MONITOR` package.

With the criteria that you provide, specific trace information is captured in a set of trace files and combined into a single output trace file. You can enable tracing for specific diagnosis and workload management by the following criteria:

> See Also:
> 
> [Oracle Database Administrator’s Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ADMIN-GUID-34137402-19A6-4134-93AE-D6DD02242F61) for information about how to locate trace files

### Enabling Tracing for a Client Identifier

To enable tracing globally for the database for a specified client identifier, use the `DBMS_MONITOR.CLIENT_ID_TRACE_ENABLE` procedure.

The `CLIENT_ID_TRACE_DISABLE` procedure disables tracing globally for the database for a given client identifier.

Assumptions

This tutorial assumes the following:

-   `OE.OE` is the client identifier for which SQL tracing is to be enabled.
    
-   You want to include wait information in the trace.
    
-   You want to exclude bind information from the trace.
    

To enable and disable tracing for a client identifier:

1.  Start SQL\*Plus, and then connect to the database with the appropriate privileges.
    
2.  Enable tracing for the client.
    
    For example, execute the following program:
    
    ```
    BEGIN 
      DBMS_MONITOR.CLIENT_ID_TRACE_ENABLE(
        client_id => 'OE.OE' ,      
        waits     => true    ,      
        binds     => false   );
    END;
    ```
    
3.  Disable tracing for the client.
    
    For example, execute the following command:
    
    ```
    EXECUTE DBMS_MONITOR.CLIENT_ID_TRACE_DISABLE(client_id => 'OE.OE');
    ```
    

### Enabling Tracing for a Service, Module, and Action

The `DBMS_MONITOR.SERV_MOD_ACT_TRACE_ENABLE` procedure enables SQL tracing for a specified combination of service name, module, and action globally for a database, unless the procedure specifies a database instance name.

The `SERV_MOD_ACT_TRACE_DISABLE` procedure disables the trace at all enabled instances for a given combination of service name, module, and action name globally.

Assumptions

This tutorial assumes the following:

-   You want to enable tracing for the service `ACCTG`.
    
-   You want to enable tracing for all actions for the combination of the `ACCTG` service and the `PAYROLL` module.
    
-   You want to include wait information in the trace.
    
-   You want to exclude bind information from the trace.
    
-   You want to enable tracing only for the `inst1` instance.
    

To enable and disable tracing for a service, module, and action:

1.  Start SQL\*Plus, and then connect to the database with the appropriate privileges.
    
2.  Enable tracing for the service, module, and actions.
    
    For example, execute the following command:
    
    ```
    BEGIN 
      DBMS_MONITOR.SERV_MOD_ACT_TRACE_ENABLE(
        service_name  => 'ACCTG'   ,
        module_name   => 'PAYROLL' ,
        waits         =>  true     ,
        binds         =>  false    ,
        instance_name => 'inst1'   );
    END;
    ```
    
3.  Disable tracing for the service, module, and actions.
    
    For example, execute the following command:
    
    ```
    BEGIN 
      DBMS_MONITOR.SERV_MOD_ACT_TRACE_DISABLE(
        service_name  => 'ACCTG'   ,
        module_name   => 'PAYROLL' ,
        instance_name => 'inst1'   );
    END;
    ```
    

### Enabling Tracing for a Session

The `SESSION_TRACE_ENABLE` procedure enables the trace for a given database session identifier (SID) on the local instance.

Whereas the `DBMS_MONITOR` package can only be invoked by a user with the DBA role, users can also enable SQL tracing for their own session by invoking the `DBMS_SESSION.SESSION_TRACE_ENABLE` procedure, as in the following example:

```
BEGIN 
  DBMS_SESSION.SESSION_TRACE_ENABLE(
    waits => true
  , binds => false);
END;
```

Assumptions

This tutorial assumes the following:

-   You want to log in to the database with administrator privileges.
    
-   User `OE` has one active session.
    
-   You want to temporarily enable tracing for the `OE` session.
    
-   You want to include wait information in the trace.
    
-   You want to exclude bind information from the trace.
    

To enable and disable tracing for a session:

1.  Start SQL\*Plus, and then log in to the database with the administrator privileges.
    
2.  Determine the session ID and serial number values for the session to trace.
    
    For example, query `V$SESSION` as follows:
    
    ```
    SELECT SID, SERIAL#, USERNAME 
    FROM   V$SESSION
    WHERE  USERNAME = 'OE';
    
           SID    SERIAL# USERNAME
    ---------- ---------- ------------------------------
            27         60 OE
    ```
    
3.  Use the values from the preceding step to enable tracing for a specific session.
    
    For example, execute the following program to enable tracing for the `OE` session, where the `true` argument includes wait information in the trace and the `false` argument excludes bind information from the trace:
    
    ```
    BEGIN 
      DBMS_MONITOR.SESSION_TRACE_ENABLE(
        session_id => 27 
      , serial_num => 60
      , waits      => true
      , binds      => false);
    END;
    ```
    
4.  Disable tracing for the session.
    
    The `SESSION_TRACE_DISABLE` procedure disables the trace for a given database session identifier (SID) and serial number. For example:
    
    ```
    BEGIN
      DBMS_MONITOR.SESSION_TRACE_DISABLE(
        session_id => 27
      , serial_num => 60);
    END;
    ```
    

### Enabling Tracing for an Instance or Database

The `DBMS_MONITOR.DATABASE_TRACE_ENABLE` procedure overrides all other session-level traces, but is complementary to the client identifier, service, module, and action traces. Tracing is enabled for all current and future sessions.

All new sessions inherit the wait and bind information specified by this procedure until you call the `DATABASE_TRACE_DISABLE` procedure. When you invoke this procedure with the `instance_name` parameter, the procedure resets the session-level SQL trace for the named instance. If you invoke this procedure without the `instance_name` parameter, then the procedure resets the session-level SQL trace for the entire database.

Prerequisites

You must have administrative privileges to execute the `DATABASE_TRACE_ENABLE` procedure.

Assumptions

This tutorial assumes the following:

-   You want to enable tracing for all SQL the `inst1` instance.
    
-   You want wait information to be in the trace.
    
-   You do not want bind information in the trace.
    

To enable and disable tracing for an instance or database:

1.  Start SQL\*Plus, and then log in to the database with the necessary privileges.
    
2.  Call the `DATABASE_TRACE_ENABLE` procedure to enable SQL tracing for a given instance or an entire database.
    
    For example, execute the following program, where the `true` argument specifies that wait information is in the trace, and the `false` argument specifies that no bind information is in the trace:
    
    ```
    BEGIN 
      DBMS_MONITOR.DATABASE_TRACE_ENABLE(
        waits         => true
      , binds         => false
      , instance_name => 'inst1' );
    END;
    ```
    
3.  Disable tracing.
    
    The `DATABASE_TRACE_DISABLE` procedure disables the trace. For example, the following program disables tracing for `inst1`:
    
    ```
    EXECUTE DBMS_MONITOR.DATABASE_TRACE_DISABLE(instance_name => 'inst1');
    ```
    
    To disable SQL tracing for an entire database, invoke the `DATABASE_TRACE_DISABLE` procedure without specifying the `instance_name` parameter:
    
    ```
    EXECUTE DBMS_MONITOR.DATABASE_TRACE_DISABLE();
    ```
    

## Generating Output Files Using SQL Trace and TKPROF

This section explains the basic procedure for using SQL Trace and TKPROF.

The procedure for generating output files is as follows:

1.  Set initialization parameters for trace file management.
    
    See "[Step 1: Setting Initialization Parameters for Trace File Management](performing-application-tracing.md)".
    
2.  Enable the SQL Trace facility for the desired session, and run the application. This step produces a trace file containing statistics for the SQL statements issued by the application.
    
    See "[Step 2: Enabling the SQL Trace Facility](performing-application-tracing.md)".
    
3.  Run TKPROF to translate the trace file created in Step 2 into a readable output file. This step can optionally create a SQL script that you can use to store the statistics in a database.
    
    See "[Step 3: Generating Output Files with TKPROF](performing-application-tracing.md)".
    
4.  Optionally, run the SQL script produced in Step 3 to store the statistics in the database.
    
    See "[Step 4: Storing SQL Trace Facility Statistics](performing-application-tracing.md)".
    
