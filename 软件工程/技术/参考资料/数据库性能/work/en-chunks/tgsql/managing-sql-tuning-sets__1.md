### Transporting SQL Tuning Sets with DBMS\_SQLTUNE

You can transport SQL tuning sets using three subprograms in the `DBMS_SQLTUNE` or `DBMS_SQLSET` package.

The following table describes the procedures relevant for transporting SQL tuning sets.

Table 24-6 Procedures for Transporting SQL Tuning Sets

| DBMS\_SQLTUNE Procedure | Equivalent DBMS\_SQLSET Procedure | Description                                                     |
| ----------------------- | --------------------------------- | --------------------------------------------------------------- |
| `CREATE_STGTAB_SQLSET`  | `CREATE_STGTAB`                   | Create a staging table to hold the exported SQL tuning sets     |
| `PACK_STGTAB_SQLSET`    | `PACK_STGTAB`                     | Populate a staging table with SQL tuning sets                   |
| `UNPACK_STGTAB_SQLSET`  | `UNPACK_STGTAB`                   | Copy the SQL tuning sets from the staging table into a database |

Assumptions

This tutorial assumes the following:

-   An STS with regressed SQL resides in a production database created in the current release.
    
-   You run SQL Performance Analyzer trials on a remote test database created in Oracle Database 11g Release 2 (11.2).
    
-   You want to copy the STS from the production database to the test database and tune the regressions from the SQL Performance Analyzer trials.
    
-   You want to use Oracle Database Pump to transfer the SQL tuning sets between database hosts.
    
-   You use `DBMS_SQLTUNE` rather than `DBMS_SQLSET`.
    

To transport an STS:

1.  In SQL\*Plus or SQL Developer, log in to the database as a user with administrative privileges.
    
2.  Use the `CREATE_STGTAB_SQLSET` procedure to create a staging table to hold the exported SQL tuning sets.
    
    The following example creates `my_11g_staging_table` in the `dba1` schema and specifies the format of the staging table as 11.2:
    
    ```
    BEGIN
      DBMS_SQLTUNE.CREATE_STGTAB_SQLSET ( 
        table_name  => 'my_10g_staging_table'
    ,   schema_name => 'dba1'
    ,   db_version  => DBMS_SQLTUNE.STS_STGTAB_11_2_VERSION 
    );
    END;
    /
    ```
    
3.  Use the `PACK_STGTAB_SQLSET` procedure to populate the staging table with SQL tuning sets.
    
    The following example populates `dba1.my_11g_staging_table` with the STS `my_sts` owned by `hr`:
    
    ```
    BEGIN
      DBMS_SQLTUNE.PACK_STGTAB_SQLSET (      
        sqlset_name         => 'sqlt_wkld_sts'
    ,   sqlset_owner        => 'sh'
    ,   staging_table_name  => 'my_11g_staging_table'
    ,   staging_schema_owner => 'dba1'
    ,   db_version          => DBMS_SQLTUNE.STS_STGTAB_11_2_VERSION 
    );
    END;
    /
    ```
    
4.  If necessary, remap the container ID values for the statements in the STS as described in "[Basic Steps for Transporting SQL Tuning Sets When the CON\_DBID Values Differ](managing-sql-tuning-sets.md)".
    
5.  Use Oracle Data Pump to export the contents of the staging table.
    
    For example, run the `expdp` command at the operating system prompt:
    
    ```
    expdp dba1 DIRECTORY=dpump_dir1 DUMPFILE=sts.dmp TABLES=my_11g_staging_table
    ```
    
6.  Transfer the dump file to the test database host.
    
7.  Log in to the test host as an administrator, and then use Oracle Data Pump to import the contents of the staging table.
    
    For example, run the `impdp` command at the operating system prompt:
    
    ```
    impdp dba1 DIRECTORY=dpump_dir1 DUMPFILE=sts.dmp TABLES=my_11g_staging_table
    ```
    
8.  On the test database, execute the `UNPACK_STGTAB_SQLSET` procedure to copy the SQL tuning sets from the staging table into the database.
    
    The following example shows how to unpack the SQL tuning sets:
    
    ```
    BEGIN
      DBMS_SQLTUNE.UNPACK_STGTAB_SQLSET (
        sqlset_name        => '%'
    ,   replace            => true
    ,   staging_table_name => 'my_11g_staging_table');
    END;
    /
    ```
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68412) to learn more about `DBMS_SQLTUNE.UNPACK_STGTAB_SQLSET`

## Dropping a SQL Tuning Set Using DROP\_SQLSET

To drop an STS from the database, use the `DROP_SQLSET` procedure in the `DBMS_SQLTUNE` or `DBMS_SQLSET` package.

Prerequisites

Ensure that no tuning task is currently using the STS to be dropped. If an existing tuning task is using this STS, then drop the task before dropping the STS. Otherwise, the database issues an `ORA-13757` error.

Assumptions

This tutorial assumes the following:

-   You want to drop an STS named `SQLT_WKLD_STS`.
    
-   You use `DBMS_SQLSET` instead of `DBMS_SQLTUNE`.
    

To drop an STS:

1.  In SQL\*Plus or SQL Developer, log in to the database as a user with the necessary privileges.
    
2.  Use the `DBMS_SQLSET.DROP_SQLSET` procedure.
    
    For example, execute the following PL/SQL program:
    
    ```
    BEGIN
      DBMS_SQLSET.DROP_SQLSET( sqlset_name => 'SQLT_WKLD_STS' );
    END;
    /
    ```
    
3.  Optionally, confirm that the STS was deleted.
    
    The following example counts the number of SQL tuning sets named `SQLT_WKLD_STS` owned by the current user (sample output included):
    
    ```
    SELECT COUNT(*) 
    FROM   USER_SQLSET 
    WHERE  NAME = 'SQLT_WKLD_STS';
    
      COUNT(*)
    ----------
             0
    ```
    

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68420) to learn about the STS procedures in `DBMS_SQLSET`
