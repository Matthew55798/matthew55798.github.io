## 1.3.6 Ease of Adoption

Database In-Memory is simple to implement, and requires no application changes.

Key aspects of Database In-Memory adoption include:

-   Ease of deployment
    
    No user-managed data migration is required. The database stores data in row format on disk and automatically converts row data into columnar format when populating the IM column store.
    
-   Compatibility with existing applications
    
    No application changes are required. The optimizer automatically takes advantage of the columnar format. If your application connects to the database and issues SQL, then it can benefit from Database In-Memory features.
    
-   Full SQL compatibility
    
    Database In-Memory places no restrictions on SQL. Analytic queries can benefit whether they use Oracle analytic functions or customized PL/SQL code.
    
-   Ease of use
    
    No complex setup is required. The `INMEMORY_SIZE` initialization parameter specifies the amount of memory reserved for use by the IM column store. The `INMEMORY` clause in DDL statements specifies the objects or columns to be populated into the IM column store. By configuring the IM column store, you can immediately improve the performance of existing analytic workloads and ad hoc queries.
    

> See Also:
> 
> -   "[Enabling and Sizing the IM Column Store](enabling-the-im-column-store.md)" to learn how to enable the IM column store
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=REFRN10348) to learn about the `INMEMORY_SIZE` and `INMEMORY_FORCE` initialization parameters

# 1.4 Requirements for Database In-Memory

The Oracle Database In-Memory option is required for all Database In-Memory features. The Database In-Memory Base Level is available for an IM column store that is 16 GB or less.

Requirements include:

-   To use the Database In-Memory Base Level, the `INMEMORY_FORCE` initialization parameter must be set to `BASE_LEVEL` in the initialization parameter file at the CDB level. You cannot set this parameter dynamically, or set it at the PDB level. The `BASE_LEVEL` setting has the following consequences:
    
    -   All `INMEMORY` objects and columns automatically and transparently use the compression level of `QUERY LOW`.
        
    -   Automatic In-Memory is disabled.
        
-   For the Base Level, the IM column store size must not exceed 16 GB.
    
-   The IM column store requires a minimum of 100 MB of memory. The store size is included in `MEMORY_TARGET`.
    
-   For Oracle RAC databases, the following additional requirements apply:
    
    -   The `DUPLICATE` and `DUPLICATE ALL` options require Oracle Engineered Systems.
        
    -   If the `INMEMORY_FORCE` initialization parameter is set to `BASE_LEVEL`, then the size of each database instance is limited to 16 GB.
        

No special hardware is required for an IM column store.

> See Also:
> 
> -   "[Estimating the Required Size of the IM Column Store](enabling-the-im-column-store.md)"
>     
> -   "[Deploying IM Column Stores in Oracle RAC](deploying-in-memory-in-oracle-rac.md)"
>     
> -   [Oracle Database Licensing Information User Manual](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87) for all licensing-related information for Database In-Memory

# 1.5 Principal Tasks for Database In-Memory

For queries to benefit from the IM column store, the only required tasks are sizing the IM column store, and specifying objects for population. Query optimization and availability features require additional configuration.

Principal Tasks for Configuring the IM Column Store

The following table lists the principal configuration tasks.

Table 1-1 Configuration Tasks

| Task                                                                                                                                                | Notes                                                                                                                                                                                                                                                                                                                                                                                               | To Learn More                                                                    |
| --------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Enable the IM column store by specifying its size.                                                                                                  | Set `INMEMORY_SIZE` to a minimum of 100 MB. For the In-Memory Free Tier only, the size must be less than or equal to 16 GB for the non-CDB or CDB. In an Oracle RAC database, the size of each instance must be less than or equal to 16 GB. The `COMPATIBLE` initialization parameter must be set to `12.1.0` or higher.                                                                           | "[Enabling the IM Column Store for a Database](enabling-the-im-column-store.md)" |
| For the Database In-Memory Base Level, perform additional configuration.                                                                            | For the Database In-Memory Base Level only, the `INMEMORY_FORCE` initialization parameter must be set to `BASE_LEVEL` at the CDB level, and `INMEMORY_SIZE` must be less than or equal to 16 GB.                                                                                                                                                                                                    |                                                                                  |
| For the In-Memory Free Tier only, perform additional configuration.                                                                                 | The `INMEMORY_FORCE` initialization parameter must be set to `FREE`.                                                                                                                                                                                                                                                                                                                                | "[Enabling the IM Column Store for a Database](enabling-the-im-column-store.md)" |
| Specify tables (internal or external), columns (nonvirtual or virtual), tablespaces, or materialized views for population into the IM column store. | The `INMEMORY` clause enables an object for the IM column store, but does not immediately populate it.                                                                                                                                                                                                                                                                                              | "[Enabling Objects for In-Memory Population](populating-objects-in-memory.md)"   |
| Optionally, create Automatic Data Optimization (ADO) policies to set `INMEMORY` attributes on objects in the IM column store.                       | For example, a policy can evict the `sales` table from the IM column store after 10 days of no access. In-Memory ADO features require that `HEAT_MAP=ON` is set to `ON` and `INMEMORY_SIZE` is set to a nonzero value.                                                                                                                                                                              | "[Enabling ADO for the IM Column Store](configuring-memory-management.md)"       |
| Optionally, configure Automatic In-Memory to evict cold segments to ensure that the working data set is always populated                            | For example, a populate job only loads half a table partition because the IM column store is almost at maximum capacity, which triggers Automatic In-Memory to evict a cold segment. The next populate job for the new partition completely populates it. In-Memory ADO features require that `AUTOMATIC_INMEMORY_LEVEL` is set to `LOW` or `MEDIUM` and `INMEMORY_SIZE` is set to a nonzero value. | "[Configuring Automatic In-Memory](configuring-memory-management.md)"            |

Principal Tasks for Optimizing In-Memory Queries

In-Memory query optimizations are not required for the IM column store to function. The following optimization tasks are optional.

Table 1-2 Query Optimization Tasks

| Task                                                                                                                                                                               | Notes                                                                                                                                                                                                                                                                                                                           | To Learn More                                                         |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Manage automatic detection of IM expressions in the IM column store by using the `DBMS_INMEMORY_ADMIN` package.                                                                    | For example, invoke the `IME_CAPTURE_EXPRESSIONS` procedure to define the period in which the database can identify “hot” expressions, and then gradually populate them. The `INMEMORY_EXPRESSIONS_USAGE` initialization parameter controls the type of IM expression that the database can populate: static, dynamic, or both. | "[INMEMORY\_EXPRESSIONS\_USAGE](optimizing-in-memory-expressions.md)" |
| Define join groups using the `CREATE INMEMORY JOIN GROUP` statement.                                                                                                               | Candidates are columns that are frequently paired in a join predicate, for example, a column joining a fact and dimension table.                                                                                                                                                                                                | "[Creating Join Groups](optimizing-queries-with-join-groups.md)"      |
| If necessary for a query block, specify the `VECTOR_TRANSFORM` hint to enable in-memory aggregation, or `NO_VECTOR_TRANSFORM` to disable it.                                       | In-memory aggregation is an automatically enabled feature that cannot be controlled with initialization parameters or DDL.                                                                                                                                                                                                      | "[Controls for IM Aggregation](optimizing-in-memory-aggregation.md)"  |
| Limit the number of IMCUs updated through trickle repopulation within a two minute interval by setting the initialization parameter `INMEMORY_TRICKLE_REPOPULATE_SERVERS_PERCENT`. | You can disable trickle repopulation by setting this initialization parameter to `0`.                                                                                                                                                                                                                                           | "[Threshold-Based and Trickle Repopulation](repopulation-and-dml.md)" |

Principal Tasks for Managing Availability

The principal tasks are shown in the following table.

Table 1-3 Availability Tasks

| Task                                                                                                                                                              | Notes                                                                                                                                                                                                                                                                                   | To Learn More                                                                                   |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Specify an In-Memory FastStart (IM FastStart) tablespace using the `DBMS_INMEMORY_ADMIN.ENABLE_FASTSTART` procedure.                                              | IM FastStart optimizes the population of database objects in the IM column store when the database is restarted. IM FastStart stores information on disk for faster population of the IM column store.                                                                                  | "[Enabling IM FastStart for the IM Column Store](managing-im-faststart-for-im-column-store.md)" |
| For an object or tablespace, specify `INMEMORY` in DDL statement with the `DISTRIBUTE` or `DUPLICATE` keywords to control the distribution of data in Oracle RAC. | By default, each In-Memory object is distributed among the Oracle RAC instances, effectively employing a share-nothing architecture for the IM column store.                                                                                                                            | "[Deploying IM Column Stores in Oracle RAC](deploying-in-memory-in-oracle-rac.md)"              |
| In an Oracle Data Guard environment, you can use the same Database In-Memory initialization parameters and statements on a primary or standby database.           | For example, you can enable the IM column store on both a primary and standby database by setting `INMEMORY_SIZE`. Optionally, use the `INMEMORY DISTRIBUTE FOR SERVICE` clause in DDL to populate a different set of data in the IM column store on the primary and standby databases. | "[About Manually Enabling Objects for In-Memory Population](populating-objects-in-memory.md)"   |

# 1.6 Tools for the IM Column Store

No special tools or utilities are required to manage the IM column store or other Database In-Memory features. Administrative tools such as SQL\*Plus, SQL Developer, and Oracle Enterprise Manager (Enterprise Manager) are fully supported.

This section describes tools that have specific Database In-Memory feature support.

## 1.6.1 In-Memory Eligibility Test

The In-Memory Eligibility Test helps you to determine whether or not a database workload will benefit from use of the Database In-Memory feature.

Many workloads benefit from Database In-Memory, however some may not. The In-Memory Eligibility Test determines if a given workload would benefit or not benefit from Database In-Memory and assesses its eligibility for use of this feature. Eligibility is gauged by the percentage of analytical activity in the workload. If you are planning to implement Database In-Memory, you can use this tool to quickly identify and filter out databases that are ineligible -- those where analytic activity is low and where you would see no substantive gain from the use of Database In-Memory. You can then focus your Database In-Memory deployment on databases whose workload includes more intense analytic activity and could therefore benefit substantially. The higher the percentage of analytical activity in the workload, the more benefit you gain from Database In-Memory.

The In-Memory Eligibility Test is the `IS_INMEMORY_ELIGIBLE` procedure within the PL/SQL package `DBMS_INMEMORY_ADVISE`. This package is built into Oracle Database. You do not need to download and install it.

Running the In-Memory Eligibility Test is a preliminary step you should perform before you run In-Memory Advisor on any database where you are considering enabling Database In-Memory. This can save time, because the In-Memory Eligibility Test does a quick analysis that tells you up front, before you run In-Memory Advisor (which takes longer), whether or not Database In-Memory is appropriate for the given workload. You should skip running In-Memory Advisor on workloads where the In-Memory Eligibility Test tells you that the level of analytic activity is insufficient to warrant the use of Database In-Memory.

If you are considering whether or not to enable Database In-Memory on your databases, do the following:

1.  Run the In-Memory Eligibility Test on candidate database workloads to find out which workloads can or cannot effectively use Database In-Memory.
2.  Run the In-Memory Advisor on any workload, except those that the In-Memory Eligibility Test has determined are ineligible.

> See Also:
> 
> -   The Database PL/SQL Packages and Types Reference documents the [DBMS\_INMEMORY\_ADVISE](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ARPLS-GUID-66FCEDB1-9C49-49AB-AC95-87851E6607FC) package, including the `IS_INMEMORY_ELIGIBLE` procedure for testing eligibility for Database In-Memory.
> -   The [Exporting AWR Data](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=TGDBA-GUID-CC6A87BD-BFEA-4A1B-9FD1-3445DC11BE72) in the Database Performance Tuning Guide explains how to export AWR snapshot data.
> -   [In-Memory Advisor](intro-to-in-memory-column-store.md) explains how to download and use the In-Memory Advisor.

## 1.6.2 In-Memory Advisor

The **In-Memory Advisor** is a downloadable PL/SQL package that analyzes the analytical processing workload in your database.

The In-Memory Advisor differentiates analytics processing from other database activity based on SQL plan cardinality, Active Session History (ASH), parallel query usage, and other statistics. The In-Memory Advisor estimates the size of objects in the IM column store based on statistics and heuristic compression factors.

The advisor estimates analytic processing performance improvement factors based on the following:

-   Elimination of wait events such as user I/O waits, cluster transfer waits, and buffer cache latch waits
    
-   Query processing advantages related to specific compression types
    
-   Decompression cost heuristics for specific compression types
    
-   SQL plan cardinality, number of columns in the result set, and so on
    

The output is a report that recommends a size for the IM column store and a list of objects that would benefit from In-Memory population. The advisor also generates a SQL\*Plus script that alters the recommended objects with the `INMEMORY` clause.

The In-Memory Advisor is not included in the stored PL/SQL packages. You must download the package from Oracle Support.

> See Also:
> 
> [My Oracle Support note 1965343.1](https://support.oracle.com/CSP/main/article?cmd=show&type=NOT&id=1965343.1) to learn more about the In-Memory Advisor

## 1.6.3 Cloud Control Pages for the IM Column Store

Enterprise Manager Cloud Control (Cloud Control) provides the In-Memory Column Store Central Home page. This page gives a dashboard interface to the IM column store.

Use this page to monitor in-memory support for database objects such as tables, indexes, partitions and tablespaces. You can view In-Memory functionality for objects and monitor their In-Memory usage statistics. Unless otherwise stated, this manual describes the command-line interface to Database In-Memory features.

**Related Topics**

-   [Using IM Column Store in Cloud Control](using-im-column-store-in-enterprise-manager.md)

> See Also:
> 
> "[Using IM Column Store in Cloud Control](using-im-column-store-in-enterprise-manager.md)" explains how to use Cloud Control to manage the IM column store.

## 1.6.4 Oracle Compression Advisor

Oracle Compression Advisor estimates the compression ratio that you can realize using the `MEMCOMPRESS` clause. The advisor uses the `DBMS_COMPRESSION` interface.

> See Also:
> 
> -   "[Oracle Compression Advisor](populating-objects-in-memory.md)"
>     
> -   [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-9F37CAD6-C72C-407C-AFEE-CB5FD1129627) to learn more about `DBMS_COMPRESSION`

## 1.6.5 Oracle Data Pump and the IM Column Store

You can import database objects that are enabled for the IM column store using the `TRANSFORM=INMEMORY:y` option of the `impdp` command.

With this option, Oracle Data Pump keeps the IM column store clause for all objects that have one. When the `TRANSFORM=INMEMORY:n` option is specified, Data Pump drops the IM column store clause from all objects that have one.

You can also use the `TRANSFORM=INMEMORY_CLAUSE:``string` option to override the IM column store clause for a database object in the dump file during import. For example, you can use this option to change the IM column store compression for an imported database object.

> Video:

> See Also:
> 
> [Oracle Database Utilities](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SUTIL3244) for more information about the `TRANSFORM impdb` parameter
