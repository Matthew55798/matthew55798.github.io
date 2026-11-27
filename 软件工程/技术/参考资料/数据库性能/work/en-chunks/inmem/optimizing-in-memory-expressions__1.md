# 7.4 Dropping IM Expressions

The `DBMS_INMEMORY_ADMIN.IME_DROP_ALL_EXPRESSIONS` procedure drops all `SYS_IME` expression virtual columns in the database. The `DBMS_INMEMORY.IME_DROP_EXPRESSIONS` procedure drops a specified set of `SYS_IME` virtual columns from a table.

Typical reasons for dropping `SYS_IME` columns are space and performance. The maximum number of `SYS_IME` columns for a table, regardless of whether the attribute is `INMEMORY` or `NO INMEMORY`, is 50. After the 50-expression limit is reached for a table, the database will not add new `SYS_IME` columns. To make space for new expressions, you must manually drop `SYS_IME` columns with the `DBMS_INMEMORY.IME_DROP_EXPRESSIONS` or `DBMS_INMEMORY_ADMIN.IME_DROP_ALL_EXPRESSIONS` procedures.

The `IME_DROP_ALL_EXPRESSIONS` procedure drops all `SYS_IME` columns from all tables, regardless of whether they have the `INMEMORY` attribute. In effect, the procedure acts as a database-wide reset button.

Using `IME_DROP_ALL_EXPRESSIONS` triggers a drop of all IMEUs and IMCUs for segments that have `SYS_IME` columns. For example, if 50 populated tables have one `SYS_IME` column each, then `IME_DROP_ALL_EXPRESSIONS` removes all 50 tables from the IM column store. To populate these segments again, you must use the `DBMS_INMEMORY.POPULATE` procedure or perform a full table scan.

Prerequisites

To drop IM expressions, the following conditions must be true:

-   The `INMEMORY_EXPRESSIONS_USAGE` initialization parameter is set to a value other than `DISABLE`.
    
-   The `INMEMORY_SIZE` initialization parameter is set to a nonzero value.
    
-   The `COMPATIBLE` initialization parameter is set to 12.2.0 or higher.
    

To drop IM expressions:

1.  In SQL\*Plus or SQL Developer, log in to the database as a user with the necessary privileges.
    
2.  Execute either `DBMS_INMEMORY_ADMIN.IME_DROP_ALL_EXPRESSIONS` or `DBMS_INMEMORY.IME_DROP_EXPRESSIONS`.
    
    If you execute `IME_DROP_EXPRESSIONS`, then specify the following parameters:
    
    -   `schema_name` — The name of the schema that contains the In-Memory table
        
    -   `table_name` — The name of the In-Memory table
        
    -   `column_name` — The name of the `SYS_IME` column. By default, this value is null, which specifies all `SYS_IME` columns in this table.
        

Example 7-5 Dropping All IM Expressions in a Table

This example drops all IM expressions in the `hr.employees` table:

```
EXEC DBMS_INMEMORY.IME_DROP_EXPRESSIONS('hr', 'employees');
```

> See Also:
> 
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-9B926459-CA8A-4843-B9A1-4DE6F630EB45) to learn more about the `INMEMORY_EXPRESSIONS_USAGE` initialization parameter
>     
> -   Oracle Database PL/SQL Packages and Types Reference to learn more about [`DBMS_INMEMORY.IME_DROP_EXPRESSIONS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ARPLS-GUID-F6699783-90CD-4411-AD54-1DADBD8E2BFD) and [`DBMS_INMEMORY_ADMIN.IME_DROP_ALL_EXPRESSIONS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ARPLS-GUID-68438F17-9806-418A-B92A-E029284D3D73)
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-44900E64-09C8-40AD-BC7A-A59DC70E0EDA) to learn more about the `DBA_IM_EXPRESSIONS` data dictionary view
