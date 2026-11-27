## Managing Automatic Workload Repository in a Multitenant Environment

A centralized Automatic Workload Repository (AWR) stores the performance data related to CDB and PDBs in a multitenant environment.

CDBs and individual PDBs can store, view, and manage AWR data. You can take an AWR snapshot at the CDB level or at the PDB level.

This section contains the following topics:

-   [Categorization of AWR Data in a Multitenant Environment](gathering-database-statistics.md)
    
-   [AWR Data Storage and Retrieval in a Multitenant Environment](gathering-database-statistics.md)
    
-   [Viewing AWR Data in a Multitenant Environment](gathering-database-statistics.md)
    

### Categorization of AWR Data in a Multitenant Environment

In a multitenant environment, AWR data falls into different categories.

The categories are as follows:

-   General AWR data
    
    This data has no security implications. It is safe to be shared among all tenants in a CDB. This data is accessible by all PDBs and is captured in both CDB-level and PDB-level snapshots. Examples of general AWR data include the names of statistics, latches, and parameters.
    
-   AWR data for a CDB
    
    This category aggregates data for all tenants in a CDB. This data contains the status of the database as a whole and is useful only for the CDB administrator. This data is captured only in the CDB-level snapshots.
    
-   AWR data for individual PDBs
    
    This data describes the individual PDBs in a CDB. It shows container-specific data that represents the contribution of each individual PDB to the whole database instance. Therefore, this data is useful for both the CDB and the PDB administrators. This data is captured in both CDB-level and PDB-level snapshots.
    

### AWR Data Storage and Retrieval in a Multitenant Environment

This section describes the process of managing snapshots, and exporting and importing AWR data in a multitenant environment.

Managing Snapshots

Starting with Oracle Database 12c Release 2 (12.2), you can take an AWR snapshot at a CDB-level, that is, on a CDB root, as well as at a PDB-level, that is, on an individual PDB. By default, the CDB-level snapshot data is stored in the `SYSAUX` tablespace of a CDB root and the PDB-level snapshot data is stored in the `SYSAUX` tablespace of a PDB.

A CDB-level snapshot contains information about the CDB statistics as well as all the PDB statistics, such as ASH, SQL statistics, and file statistics. The CDB administrator can perform CDB-specific management operations, such as setting AWR data retention period, setting snapshot schedule, taking manual snapshots, and purging snapshot data for a CDB root.

A PDB-level snapshot contains the PDB statistics and also some global statistics that can be useful for diagnosing the performance problems related to the PDB. The PDB administrator can perform PDB-specific management operations, such as setting AWR data retention period, setting snapshot schedule, taking manual snapshots, and purging snapshot data for a PDB.

The CDB-level and PDB-level snapshot operations, such as creating snapshots and purging snapshots, can be performed in either the automatic mode or the manual mode.

The automatic snapshot operations are scheduled, so that they get executed automatically at a particular time. The `AWR_PDB_AUTOFLUSH_ENABLED` initialization parameter enables you to specify whether to enable or disable automatic snapshots for all the PDBs in a CDB or for individual PDBs in a CDB. The automatic snapshot operations are enabled by default for a CDB, but are disabled by default for a PDB. To enable automatic snapshots for a PDB, the PDB administrator must connect to that PDB, set the value for the `AWR_PDB_AUTOFLUSH_ENABLED` parameter to `true`, and set the snapshot generation interval to a value greater than 0.

> See Also:
> 
> [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN-GUID-08FA21BC-8FB1-4C51-BEEA-139C734D17A7) for more information about the `AWR_PDB_AUTOFLUSH_ENABLED` initialization parameter

The manual snapshot operations are explicitly initiated by users. The automatic snapshots and manual snapshots capture the same AWR information. Oracle recommends to generally use manual snapshots for a PDB. You should enable automatic snapshots only selectively for a PDB for performance reasons.

The primary interface for managing snapshots is Oracle Enterprise Manager Cloud Control (Cloud Control). If Cloud Control is not available, then you can use the procedures in the `DBMS_WORKLOAD_REPOSITORY` package to manage snapshots. The Oracle DBA role is required to use the procedures in the `DBMS_WORKLOAD_REPOSITORY` package. The SQL procedures to create, drop, and modify snapshots for a CDB root and a PDB are the same as that for a non-CDB. These SQL procedures perform their operations on the local database by default, if the target database information is not provided in their procedure call.

> Note:
> 
> -   The PDB-level snapshots have unique snapshot IDs and are not related to the CDB-level snapshots.
>     
> -   The plugging and unplugging operations of a PDB in a CDB do not affect the AWR data stored on a PDB.
>     
> -   The CDB administrator can use the PDB lockdown profiles to disable the AWR functionality for a PDB by executing the following SQL statement on that PDB:
>     
>     ```
>     SQL> alter lockdown profile profile_name disable feature=('AWR_ACCESS');
>     ```
>     
>     Once the AWR functionality is disabled on a PDB, snapshot operations cannot be performed on that PDB.
>     
>     The AWR functionality can be enabled again for a PDB by executing the following SQL statement on that PDB:
>     
>     ```
>     SQL> alter lockdown profile profile_name enable feature=('AWR_ACCESS');
>     ```
>     
> -   Snapshot data is stored in the `SYSAUX` tablespace of a CDB and a PDB by default. Starting with Oracle Database 19c, you can specify any other tablespace to store snapshot data for a CDB and a PDB by modifying snapshot settings.

> See Also:
> 
> -   "[Creating Snapshots](gathering-database-statistics.md)"
>     
> -   "[Dropping Snapshots](gathering-database-statistics.md)"
>     
> -   "[Modifying Snapshot Settings](gathering-database-statistics.md)"
>     
> -   [Oracle Database Security Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=DBSEG-GUID-AB5E62DB-7E2A-4B5A-BA96-A2BD2DF15275) for more information about the PDB lockdown profiles

Exporting and Importing AWR Data

The process of exporting and importing AWR data for a CDB root and a PDB in a multitenant environment is similar to the process of exporting and importing AWR data for a non-CDB.

> See Also:
> 
> -   "[Exporting AWR Data](gathering-database-statistics.md)" for information about exporting AWR data from an Oracle database
>     
> -   "[Importing AWR Data](gathering-database-statistics.md)" for information about importing AWR data into an Oracle database

### Viewing AWR Data in a Multitenant Environment

You can view the AWR data in a multitenant environment using various Oracle Database reports and views.

AWR Reports

The primary interface for generating AWR reports is Oracle Enterprise Manager Cloud Control (Cloud Control). Whenever possible, generate AWR reports using Cloud Control.

> See Also:
> 
> [Oracle Database 2 Day + Performance Tuning Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT-GUID-71C2B1BD-6906-47B0-9FF5-BD3268F0C7C8) for more information about generating AWR report using Cloud Control

If Cloud Control is unavailable, then you can generate the AWR reports by running SQL scripts as described below. The DBA role is required to run these scripts.

-   You can generate a CDB-specific AWR report from a CDB root that shows the global system data statistics for the whole multitenant environment. You can generate this AWR report using the SQL scripts described in the section "[Generating an AWR Report for the Local Database](gathering-database-statistics.md)".
    
-   You can generate a PDB-specific AWR report from a PDB that shows the statistics related to that PDB. You can generate this AWR report using the SQL scripts described in the section "[Generating an AWR Report for the Local Database](gathering-database-statistics.md)".
    
-   You can generate a PDB-specific AWR report from a CDB root that shows the statistics related to a specific PDB. You can generate this AWR report using the SQL scripts described in the section "[Generating an AWR Report for a Specific Database](gathering-database-statistics.md)".
    

AWR Views

The following table lists the Oracle Database views for accessing the AWR data stored on the CDB root and the individual PDBs in a multitenant environment.

> See Also:
> 
> "[Using Automatic Workload Repository Views](gathering-database-statistics.md)" for more information about these AWR views

Table 6-2 Views for Accessing AWR Data in a Multitenant Environment

| Views                | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DBA_HIST` Views     | -   The `DBA_HIST` views show the AWR data present only on the CDB root. -   When the `DBA_HIST` views are accessed from a CDB root, they show all the AWR data stored on the CDB root. -   When the `DBA_HIST` views are accessed from a PDB, they show the subset of the CDB root AWR data, which is specific to that PDB.                                                                                                                                                                                                                   |
| `DBA_HIST_CON` Views | -   The `DBA_HIST_CON` views are similar to the `DBA_HIST` views, but they provide more fine grained information about each container, and thus, they have more data than the `DBA_HIST` views. -   The `DBA_HIST_CON` views show the AWR data present only on the CDB root. -   When the `DBA_HIST_CON` views are accessed from a CDB root, they show all the AWR data stored on the CDB root. -   When the `DBA_HIST_CON` views are accessed from a PDB, they show the subset of the CDB root AWR data, which is specific to that PDB.       |
| `AWR_ROOT` Views     | -   The `AWR_ROOT` views are available starting with Oracle Database 12c Release 2 (12.2) and are available only in the Multitenant environment. -   The `AWR_ROOT` views are equivalent to the `DBA_HIST` views. -   The `AWR_ROOT` views show the AWR data present only on the CDB root. -   When the `AWR_ROOT` views are accessed from a CDB root, they show all the AWR data stored on the CDB root. -   When the `AWR_ROOT` views are accessed from a PDB, they show the subset of the CDB root AWR data, which is specific to that PDB. |
| `AWR_PDB` Views      | -   The `AWR_PDB` views are available starting with Oracle Database 12c Release 2 (12.2). -   The `AWR_PDB` views show the local AWR data present on a CDB root or a PDB. -   When the `AWR_PDB` views are accessed from a CDB root, they show the AWR data stored on the CDB root. -   When the `AWR_PDB` views are accessed from a PDB, they show the AWR data stored on that PDB.                                                                                                                                                           |
| `CDB_HIST` Views     | -   The `CDB_HIST` views show the AWR data stored on the PDBs. -   When the `CDB_HIST` views are accessed from a CDB root, they show the union of the AWR data stored on all the PDBs. -   When the `CDB_HIST` views are accessed from a PDB, they show the AWR data stored on that PDB.                                                                                                                                                                                                                                                       |

## Managing Automatic Workload Repository in Active Data Guard Standby Databases

Starting with Oracle Database 12c Release 2 (12.2), Automatic Workload Repository (AWR) data can be captured for Active Data Guard (ADG) standby databases. This feature enables analyzing any performance-related issues for ADG standby databases.

AWR snapshots for ADG standby databases are called remote snapshots. A database node, called destination, is responsible for storing snapshots that are collected from remote ADG standby database nodes, called sources.

A destination can be either an ADG primary database or a non-ADG database. If a destination is an ADG primary database, then it is also a source database, and its snapshots are local snapshots.

A source is identified by a unique name or source name by which it is known to a destination.

You can assign a name to a destination node or a source node during its configuration. Otherwise, the value of the initialization parameter `DB_UNIQUE_NAME` is assigned as a name for a node.

Each source must have two database links, a destination-to-source database link and a source-to-destination database link. These database links are configured for each source during the ADG deployment. You must manually reconfigure these database links after certain ADG events, such as failovers, switchovers, and addition and removal of hosts, so that the database applications continue functioning properly after these events.

You can take the remote snapshots either automatically at scheduled time intervals or manually. The remote snapshots are always started by the destination node. After the destination initiates the snapshot creation process, sources push their snapshot data to the destination using database links. The snapshot data or AWR data stored on the destination can be accessed using AWR reports, Oracle Database import and export functions, and user-defined queries. The Automatic Database Diagnostic Monitor (ADDM) application can use the AWR data for analyzing any database performance-related issues.

Destination Database Responsibilities

A destination database manages the following tasks:

-   Registering sources
    
-   Assigning unique identifier for each source
    
-   Creating database links between destination and sources
    
-   Scheduling and initiating automatic snapshots for sources
    
-   Managing destination workload by coordinating snapshots among sources
    
-   Managing snapshot settings for each source
    
-   Assigning identifiers to newly generated snapshots
    
-   Partitioning the AWR tables
    
-   Storing the performance data in the local AWR
    
-   Purging the AWR data of destination and sources
    

source Database Responsibilities

A source database manages the following tasks:

-   Storing its performance data in the local AWR
    
-   Sending its AWR data to the destination
    
-   Responding to service requests from the destination
    
-   Extracting the AWR data from the destination
    

Major Steps for Managing AWR in ADG Standby Databases

The following are the major steps for managing AWR in ADG standby databases:

1.  [Configuring the Remote Management Framework (RMF)](gathering-database-statistics.md)
    
2.  [Managing Snapshots for Active Data Guard Standby Databases](gathering-database-statistics.md)
    
3.  [Viewing AWR Data in Active Data Guard Standby Databases](gathering-database-statistics.md)
    

> Note:
> 
> Before you start configuring AWR for ADG environment, make sure that the database links for all the ADG standby databases are already configured during the ADG deployment.

### Configuring the Remote Management Framework (RMF)

The Remote Management Framework (RMF) is an architecture for capturing performance statistics (AWR data) in an Oracle database.

> Note:
> 
> RMF can be used only for ADG standby databases and standalone databases.

The RMF topology is a centralized architecture that consists of all the participating database nodes along with their metadata and connection information. The RMF topology has one database node, called destination, which is responsible for storing and managing performance data (AWR data) that is collected from the database nodes, called sources. A candidate destination is a source that can be configured in such way that it can replace the original destination, when the original destination is unavailable or is downgraded. A topology can have only one destination, and one or more candidate destinations.

Each database node in a topology must be assigned a unique name. This can be done using the procedure `DBMS_UMF.configure_node()` during configuring a node. If the name for a node is not provided in this procedure, then the value of the initialization parameter `DB_UNIQUE_NAME` is used as the name for a node.

The database nodes in a topology communicate with each other using database links. The database links between destination to source and source to destination must be created for each ADG standby database during the ADG deployment.

A service is an application running on a topology. For example, an AWR service running on a topology enables remote AWR snapshots for all the database nodes in that topology.

The RMF APIs are the PL/SQL procedures and functions that can be used to configure the RMF topology. The RMF APIs are declared in the PL/SQL package `DBMS_UMF`.

> Note:
> 
> -   The `SYS$UMF` user is the default database user that has all the privileges to access the system-level RMF views and tables. All the AWR related operations in RMF can be performed only by the `SYS$UMF` user. The `SYS$UMF` user is locked by default and it must be unlocked before deploying the RMF topology.
>     
> -   You need to provide password for the `SYS$UMF` user when creating database links in the RMF topology. If the password for the `SYS$UMF` user is changed, all the database links in the RMF topology must be recreated.

> See Also:
> 
> [Oracle Database PL/SQL Packages and Types Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS-GUID-9B44C2DE-512A-4B55-B91E-9828FCF04BFD) for more information about the `DBMS_UMF` package

Setting Up the RMF Topology

You need to set up the RMF topology for collecting performance statistics for an Oracle database.

The following are the prerequisites for setting up the RMF topology:

-   You must create destination to source and source to destination database links for all the database nodes to be registered in the RMF topology. This setup should be done during the ADG deployment.
    

The following are the steps for setting up the RMF topology:

1.  Configure database nodes to add to the topology.
    
2.  Create the topology.
    
3.  Register database nodes with the topology.
    
4.  (Optional) Register database links between the nodes in the topology. This configuration is required when a destination becomes unavailable and a candidate destination needs to connect to the remaining nodes in the topology using database links.
    

Example for Setting Up the RMF Topology

In this example, the three database nodes `T`, `S0`, and `S1` are added to the topology `Topology_1`. Node `T` is the destination node and nodes `S0` and `S1` are the source nodes. Node `S1` is a candidate destination, that is, when the original destination `T` is not available, node `S1` becomes the new destination. The AWR service is enabled for all the sources in the topology.

Assume that the following database links are already created during the ADG deployment:

-   `DBLINK_T_to_S0`: Database link from `T` to `S0`.
    
-   `DBLINK_T_to_S1`: Database link from `T` to `S1`.
    
-   `DBLINK_S0_to_T`: Database link from `S0` to `T`.
    
-   `DBLINK_S0_to_S1`: Database link from `S0` to `S1`.
    
-   `DBLINK_S1_to_T`: Database link from `S1` to `T`.
    
-   `DBLINK_S1_to_S0`: Database link from `S1` to `S0`.
    

The following is a sample code for setting up the RMF topology:

```
/* Configure the nodes T, S0, and S1 by executing these procedures */

/* Execute this procedure on node T */
SQL> exec DBMS_UMF.configure_node ('T');

/* Execute this procedure on node S0 */
SQL> exec DBMS_UMF.configure_node ('S0', 'DBLINK_S0_to_T');

/* Execute this procedure on node S1 */
SQL> exec DBMS_UMF.configure_node ('S1', 'DBLINK_S1_to_T');

/* Execute all the following procedures on the destination node T */

/* Create the topology 'Topology_1' */
SQL> exec DBMS_UMF.create_topology ('Topology_1');

/* Register the node S0 with the topology 'Topology_1' */
SQL> exec DBMS_UMF.register_node ('Topology_1',
                                  'S0',
                                  'DBLINK_T_to_S0',
                                  'DBLINK_S0_to_T',
                                  'TRUE'  /* Set it as a source */,
                                  'FALSE' /* Set it as not a candidate destination */);

/* Register the node S1 with the topology 'Topology_1' */
SQL> exec DBMS_UMF.register_node ('Topology_1',
                                  'S1',
                                  'DBLINK_T_to_S1',
                                  'DBLINK_S1_to_T', 
                                  'TRUE'  /* Set it as a source */,
                                  'TRUE'  /* Set it as a candidate destination */);

/* Register the database links between the nodes S0 and S1 in the topology 'Topology_1'. 
 * When destination T is unavailable at the time of failover, the source S0 can connect
 * to the candidate destination S1 using this database link.
 */
SQL> exec DBMS_UMF.create_link ('Topology_1',
                                'S0',
                                'S1',
                                'DBLINK_S0_to_S1',
                                'DBLINK_S1_to_S0');

/* Enable the AWR service on the node S0 in the topology 'Topology_1' */
SQL> exec DBMS_WORKLOAD_REPOSITORY.register_remote_database(node_name=>'S0');

/* Enable the AWR service on the node S1 in the topology 'Topology_1' */
SQL> exec DBMS_WORKLOAD_REPOSITORY.register_remote_database(node_name=>'S1');
```

> Note:
> 
> The AWR service can be disabled for a node using the procedure:
> 
> ```
> SQL> exec DBMS_WORKLOAD_REPOSITORY.unregister_remote_database(node_name)
> ```

Managing ADG Role Transition

An ADG role transition occurs when the ADG Primary or original destination fails (failover event) or when an ADG standby database or candidate destination takes over the role of the ADG Primary during the maintenance phase (switchover event).

Oracle recommends that you perform the following configuration steps before making the role change, that is, before making the candidate destination as the new destination due to the failover or switchover event:

1.  Create database links between the sources and the candidate destination. This configuration must be done for all the sources by executing the following procedure on each source:
    
    ```
    SQL> EXEC DBMS_UMF.CREATE_LINK (topology name, 
                                    source name, 
                                    candidate destination name,
                                    source to candidate destination database link,
                                    candidate destination to source database link);
    ```
    
    > Note:
    > 
    > Oracle recommends that you create database links among all the nodes in a topology to avoid any unanticipated issues that may arise at the time of role change.
    
2.  Take an AWR snapshot on the candidate destination.
    
    > Note:
    > 
    > To generate an AWR report for the candidate destination after the role change, take at least one snapshot for the candidate destination before the role change.
    
3.  Restart the candidate destination as well as all the sources.
    

After completing the preceding configuration steps, you can make the role change by executing the following procedure on the candidate destination:

```
SQL> EXEC DBMS_UMF.SWITCH_DESTINATION(topology name, force_switch=>FALSE);
```

> Note:
> 
> Oracle recommends that you do not take any snapshots for the sources during the role transition period. After the role change process is complete by executing the `DBMS_UMF.SWITCH_DESTINATION` procedure, you can take snapshots for the sources. If you want to generate AWR reports for the sources after the role change, then you must choose only those snapshots that were taken after the role change.

Getting the Details of Registered RMF Topologies

The RMF views described below show the configuration information about all the registered RMF topologies in a multi-database environment.

Table 6-3 RMF Views

| RMF View               | Description                                                                                                                                                                                                                  |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DBA_UMF_TOPOLOGY`     | Shows all the registered topologies in a multi-database environment. Each topology has a topology name, a destination ID, and topology state. To enable RMF, the topology state of at least one topology should be `ACTIVE`. |
| `DBA_UMF_REGISTRATION` | Shows all the registered nodes in all the topologies in a multi-database environment.                                                                                                                                        |
| `DBA_UMF_LINK`         | Shows all the registered database links in all the topologies in a multi-database environment.                                                                                                                               |
| `DBA_UMF_SERVICE`      | Shows all the registered services in all the topologies in a multi-database environment.                                                                                                                                     |

> See Also:
> 
> [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN) for more information about these RMF views
