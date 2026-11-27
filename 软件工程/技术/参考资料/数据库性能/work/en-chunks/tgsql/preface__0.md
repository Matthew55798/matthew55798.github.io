# Preface

This manual explains how to tune Oracle SQL.

## Audience

This document is intended for database administrators and application developers who perform the following tasks:

-   Generating and interpreting SQL execution plans
    
-   Managing optimizer statistics
    
-   Influencing the optimizer through initialization parameters or SQL hints
    
-   Controlling cursor sharing for SQL statements
    
-   Monitoring SQL execution
    
-   Performing application tracing
    
-   Managing SQL tuning sets
    
-   Using SQL Tuning Advisor or SQL Access Advisor
    
-   Managing SQL profiles
    
-   Managing SQL baselines
    

## Documentation Accessibility

For information about Oracle's commitment to accessibility, visit the Oracle Accessibility Program website at [http://www.oracle.com/pls/topic/lookup?ctx=acc&id=docacc](/pls/topic/lookup?ctx=acc&id=docacc).

Access to Oracle Support

Oracle customers that have purchased support have access to electronic support through My Oracle Support. For information, visit [http://www.oracle.com/pls/topic/lookup?ctx=acc&id=info](/pls/topic/lookup?ctx=acc&id=info) or visit [http://www.oracle.com/pls/topic/lookup?ctx=acc&id=trs](/pls/topic/lookup?ctx=acc&id=trs) if you are hearing impaired.

## Related Documents

This manual assumes that you are familiar with [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT1379). The following books are frequently referenced:

-   [Oracle Database Data Warehousing Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DWHSG-GUID-452FBA23-6976-4590-AA41-1369647AD14D)
    
-   [Oracle Database VLDB and Partitioning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-FBA59FA7-7F42-4039-96D1-ACEC71A07DD5)
    
-   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF001)
    
-   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-FD266F6F-D047-4EBB-8D96-B51B1DCA2D61)
    

Many examples in this book use the sample schemas, which are installed by default when you select the Basic Installation option with an Oracle Database. See [Oracle Database Sample Schemas](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=COMSC00036) for information on how these schemas were created and how you can use them.

## Conventions

The following text conventions are used in this document:

| Convention  | Meaning                                                                                                                                |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| boldface    | Boldface type indicates graphical user interface elements associated with an action, or terms defined in text or the glossary.         |
| italic      | Italic type indicates book titles, emphasis, or placeholder variables for which you supply particular values.                          |
| `monospace` | Monospace type indicates commands within a paragraph, URLs, code in examples, text that appears on the screen, or text that you enter. |
