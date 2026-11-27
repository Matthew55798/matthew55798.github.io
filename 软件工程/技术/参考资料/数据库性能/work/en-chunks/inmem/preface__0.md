This manual explains the architecture and tasks associated with the Oracle Database In-Memory feature set.

This preface contains the following topics:

# Audience

This document is intended for database administrators who manage an In-Memory Column Store (IM column store), and developers who optimize analytic queries that use Oracle Database In-Memory features.

# Documentation Accessibility

For information about Oracle's commitment to accessibility, visit the Oracle Accessibility Program website at [http://www.oracle.com/pls/topic/lookup?ctx=acc&id=docacc](/pls/topic/lookup?ctx=acc&id=docacc).

Access to Oracle Support

Oracle customers that have purchased support have access to electronic support through My Oracle Support. For information, visit [http://www.oracle.com/pls/topic/lookup?ctx=acc&id=info](/pls/topic/lookup?ctx=acc&id=info) or visit [http://www.oracle.com/pls/topic/lookup?ctx=acc&id=trs](/pls/topic/lookup?ctx=acc&id=trs) if you are hearing impaired.

# Related Documents

This manual assumes that you are familiar with [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=CNCPT-GUID-A42A6EF0-20F8-4F4B-AFF7-09C100AE581E). The following books are frequently referenced:

-   [Oracle Database Data Warehousing Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-452FBA23-6976-4590-AA41-1369647AD14D)
    
-   [Oracle Database VLDB and Partitioning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-FBA59FA7-7F42-4039-96D1-ACEC71A07DD5)
    
-   [Oracle Database SQL Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-B653E5F3-F078-4BBC-9516-B892960046A2)
    
-   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-049B7AE8-11E1-4110-B3E4-D117907D77AC)
    
-   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-6F1C3203-0AA0-4AF1-921C-A027DD7CB6A9)
    

Many examples in this book use the sample schemas, which are installed by default when you select the Basic Installation option with an Oracle Database. See [Oracle Database Sample Schemas](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=COMSC00036) for information on how these schemas were created and how you can use them.

# Conventions

The following text conventions are used in this document:

| Convention  | Meaning                                                                                                                                |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| boldface    | Boldface type indicates graphical user interface elements associated with an action, or terms defined in text or the glossary.         |
| italic      | Italic type indicates book titles, emphasis, or placeholder variables for which you supply particular values.                          |
| `monospace` | Monospace type indicates commands within a paragraph, URLs, code in examples, text that appears on the screen, or text that you enter. |
