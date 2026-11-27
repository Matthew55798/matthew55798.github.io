## Dropping a SQL Profile

You can drop a SQL profile with the `DROP_SQL_PROFILE` procedure.

Assumptions

This section assumes the following:

-   You want to drop `my_sql_profile`.
    
-   You want to ignore errors raised if the name does not exist.
    

To drop a SQL profile:

1.  In SQL\*Plus or SQL Developer, log in to the database as a user with the necessary privileges.
    
2.  Use the `DBMS_SQLTUNE.DROP_SQL_PROFILE` procedure.
    
    The following example drops the profile named `my_sql_profile`:
    
    ```
    BEGIN
      DBMS_SQLTUNE.DROP_SQL_PROFILE ( 
        name => 'my_sql_profile' 
    );
    END;
    /
    ```
    

> See Also:
> 
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68418) to learn about the `DROP_SQL_PROFILE` procedure
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10257) to learn about the `SQLTUNE_CATEGORY` initialization parameter

## Transporting a SQL Profile

You can export a SQL profile from the `SYS` schema in one database to a staging table, and then import it from the staging table into another database. You can transport a SQL profile to any Oracle database created in the same release or later.

[Table 27-1](managing-sql-profiles.md) shows the main procedures and functions for managing SQL profiles.

Table 27-1 APIs for Transporting SQL Profiles

| Procedure or Function   | Description                                                                          |
| ----------------------- | ------------------------------------------------------------------------------------ |
| `CREATE_STGTAB_SQLPROF` | Creates the staging table used for copying SQL profiles from one system to another.  |
| `PACK_STGTAB_SQLPROF`   | Moves profile data out of the `SYS` schema into the staging table.                   |
| `UNPACK_STGTAB_SQLPROF` | Uses the profile data stored in the staging table to create profiles on this system. |

The following graphic shows the basic workflow of transporting SQL profiles.

Figure 27-3 Transporting SQL Profiles

![alt=Description of Figure 27-3 follows](.img/tgsql_tgsql_vm_066.png)  
[Description of "Figure 27-3 Transporting SQL Profiles"](img_text/tgsql_vm_066.md)

Assumptions

This tutorial assumes the following:

-   You want to transport `my_profile` from a production database to a test database.
    
-   You want to create the staging table in the `dba1` schema.
    

To transport a SQL profile:

1.  Connect SQL\*Plus to the database with the appropriate privileges, and then use the `CREATE_STGTAB_SQLPROF` procedure to create a staging table to hold the SQL profiles.
    
    The following example creates `my_staging_table` in the `dba1` schema:
    
    ```
    BEGIN
      DBMS_SQLTUNE.CREATE_STGTAB_SQLPROF ( 
        table_name  => 'my_staging_table'
    ,   schema_name => 'dba1' 
    );
    END;
    /
    ```
    
2.  Use the `PACK_STGTAB_SQLPROF` procedure to export SQL profiles into the staging table.
    
    The following example populates `dba1.my_staging_table` with the SQL profile `my_profile`:
    
    ```
    BEGIN
      DBMS_SQLTUNE.PACK_STGTAB_SQLPROF (  
        profile_name         => 'my_profile'
    ,   staging_table_name   => 'my_staging_table'
    ,   staging_schema_owner => 'dba1' 
    );
    END;
    /
    ```
    
3.  Move the staging table to the database where you plan to unpack the SQL profiles.
    
    Move the table using your utility of choice. For example, use Oracle Data Pump or a database link.
    
4.  On the database where you plan to import the SQL profiles, use `UNPACK_STGTAB_SQLPROF` to unpack SQL profiles from the staging table.
    
    The following example shows how to unpack SQL profiles in the staging table:
    
    ```
    BEGIN
      DBMS_SQLTUNE.UNPACK_STGTAB_SQLPROF(
         replace            => true
    ,    staging_table_name => 'my_staging_table'
    );
    END;
    /
    ```
    

> See Also:
> 
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS220) for complete reference information about `DBMS_SQLTUNE`
>     
> -   [Oracle Database Utilities](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SUTIL100) to learn how to use Oracle Data Pump
