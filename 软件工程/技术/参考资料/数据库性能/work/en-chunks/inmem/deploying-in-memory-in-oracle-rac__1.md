## 12.1.4 FastStart Area in Oracle RAC

The FastStart area is shared across all Oracle RAC nodes. This feature enables maximum sharing and reusability across the cluster.

Only one copy of an IMCU resides in the FastStart area. For example, if `DUPLICATE ALL` is specified for an object in a four-node cluster, then four copies of the object exist in the IM column stores. However, the database saves only one copy to the FastStart area.

Any database instance in an Oracle RAC cluster can use an IMCU in the FastStart area. This feature improves performance of instance restarts in an Oracle RAC environment.

For example, the `sales` table might have three partitions: `sales_2014`, `sales_2015`, and `sales_2016`, with each partition populated in a different instance. An instance failure occurs, with one instance unable to restart. If sufficient space is available in the IM column stores, then the surviving instances can read the IMCUs that were previously populated in the inaccessible instance. Thus, all three `sales` table partitions are available to applications.

> See Also:
> 
> -   "[FastStart Area in Oracle RAC](deploying-in-memory-in-oracle-rac.md)"
>     
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF56953) to learn more about the `DUPLICATE ALL` clause

# 12.2 Configuring In-Memory Services in Oracle RAC

A service represents a set of instances. In Oracle RAC, you can use services to direct connections or applications to a subset of nodes in the cluster.

> See Also:
> 
> [Oracle Real Application Clusters Administration and Deployment Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-4CC2D344-02D6-40E7-85B6-BB3AA7D6461A) to learn more about services in Oracle RAC

## 12.2.1 Instance-Level Service Controls

In Oracle RAC, the population and access of IM column stores must occur in parallel so that all IM column stores are accessible from any database instance.

The `PARALLEL_INSTANCE_GROUP` initialization parameter restricts parallel query operations to the specified service. For example, if three out of four database instances in a cluster have an IM column store, then you might create a service named `dbmperf` and use `PARALLEL_INSTANCE_GROUP` to assign these three instances to this service. You can then restrict all client connections to the `dbmperf` service. Parallel operations spawn parallel execution processes only on the instances defined in the service.

Figure 12-8 Assigning a Subset of Instances to a Service

![alt=Description of Figure 12-8 follows](.img/inmem_inmem_3v_018.png)  
[Description of "Figure 12-8 Assigning a Subset of Instances to a Service"](img_text/inmem_3v_018.md)

> See Also:
> 
> [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-F568ECFA-1796-494A-8F45-F888F69032E4) to learn more about the `PARALLEL_INSTANCE_GROUP` initialization parameter

## 12.2.2 Object-Level Service Controls

For an individual object, the `INMEMORY ... DISTRIBUTE` clause has a `FOR SERVICE` subclause that limits population to the database instance where this service can run.

The `PARALLEL_INSTANCE_GROUP` initialization parameter controls segments at the service level, where a service represents one or more instances. In contrast, `INMEMORY ... DISTRIBUTE FOR SERVICE` controls distribution at the segment level. For example, you can configure an `INMEMORY` object to be populated in the IM column store on instance 1 only, or on instance 2 only, or in both instances.

The `DISTRIBUTE FOR SERVICE` options are:

-   `DEFAULT` - If `PARALLEL_INSTANCE_GROUP` is set, then the object is populated in all database instances that have an IM column store specified in `PARALLEL_INSTANCE_GROUP`. If `PARALLEL_INSTANCE_GROUP` is not set, then the object is populated in all instances that have an IM column store.
    
    Specifying `FOR SERVICE` is equivalent to specifying `FOR SERVICE DEFAULT`.
    
-   `ALL` - The database populates the object in all instances that have an IM column store.
    
    > Note:
    > 
    > If `PARALLEL_INSTANCE_GROUP` is not set, then `DEFAULT` and `ALL` are functionally equivalent.
    
-   service\_name - As part of its duties, IMCO triggers the removal of the object from the database instances assigned to the previous service, and populates it into the instances assigned to the new service.
    
    When redistributing segments, the database does the minimum work necessary. For example, service `dbmperf` is assigned to instance 1 and instance 2. The `sales` partitions are evenly distributed between instance 1 and instance 2. You add instance 3 to this service. The database only populates IMCUs in instance 3 and then removes them from instance 1 or instance 2 when necessary for even distribution. Some IMCUs remain in their original location.
    
-   `NONE` - IMCO removes the object from the IM column stores of the currently specified services.
    

If the object has a `PRIORITY` value other than `NONE`, then Wnnn processes populate the object during the next IMCO cycle after the DDL executes or the service starts. If the object has `PRIORITY` set to `NONE`, however, then the object is only populated during a full table scan. The scan triggers In-Memory population on all database instances on which the specified service for the table is active and not blocked. Note that this service can be different from the scan of the issuing service.

If a service used for In-Memory population stops, then the database removes the segment from the IM column stores represented by this service. In this respect, stopping the service is like shutting down the instances. The `INMEMORY` attributes of this object do not change. If the service starts again, then the database populates the object according to its `INMEMORY` attributes. To remove an object from the IM column store, specify `NO INMEMORY` in a DDL statement.

You can combine `DUPLICATE` with `DISTRIBUTE FOR SERVICE`. For example, you might specify that an object use `DUPLICATE ALL` for service `dbmperf`, which is assigned to three nodes out of four. In this case, the IM column store on each of these three nodes has a copy of the object.

> See Also:
> 
> -   "[Prioritization of In-Memory Population](populating-objects-in-memory.md)"
>     
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF-GUID-F9CE0CC3-13AE-4744-A43C-EAC7A71AAAB6) to learn more about the `DISTRIBUTE FOR SERVICE` subclause

## 12.2.3 Benefits of Services for Database In-Memory in Oracle RAC

The combination of services and `DUPLICATE` enables you to control node access and In-Memory population.

Benefits of services include the following:

-   Rolling patches and upgrades
    
    Suppose you set up an Oracle RAC service to direct client queries to the instances that contain an IM column store. If you use the `DUPLICATE` clause, then you can selectively remove an instance without affecting query response time. This approach assumes that sufficient resources exist on the other instances in the service to handle the workload of the removed instance.
    
    For example, in a four-node cluster, you could remove each node in turn, patch it, and then make it available again. The IMCUs for the temporarily inaccessible node are available on at least one other node, depending on whether you use the `DUPLICATE` or `DUPLICATE ALL` clause. Thus, application access to columnar data remains uninterrupted.
    
-   Application affinity
    
    You can restrict application access to a single node based on service name. For example, service `dbmperf1` is restricted to node 1, service `dbmperf2` is restricted to node 2, and so on. When an application connects to a specific service and submits a parallel query, the query uses processes on the nodes belonging to the same service. For example, an application that connects to service `dbmperf1` only uses processes on node 1.
    
    Applications can coexist in an Oracle RAC database independently and access columnar data. Completely different objects can be populated in each node. For example, you could direct an HR application to service `dbmperf1`, and direct a sales history application to service `dbmperf2`.
    

> See Also:
> 
> -   "[About Manually Enabling Objects for In-Memory Population](populating-objects-in-memory.md)"
>     
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF-GUID-F9CE0CC3-13AE-4744-A43C-EAC7A71AAAB6) for `DUPLICATE` semantics

## 12.2.4 Configuring an In-Memory Service for a Subset of Nodes: Example

This task explains how to assign an In-Memory service to a subset of nodes in an Oracle RAC database.

The goal is the following:

-   Create IM column stores on a subset of nodes in a RAC database
    
-   Define a service to allow access to only the nodes that have an IM column store
    

Assumptions

This task assumes the following:

-   The Oracle RAC database named `dbmm` has four instances: `dbm1`, `dbm2`, `dbm3`, and `dbm4`. See "[Figure 12-8](deploying-in-memory-in-oracle-rac.md)".
    
-   All instances except `dbm4` have `INMEMORY_SIZE` set to a nonzero value.
    
-   You want to add a service named `dbmperf` and assign it to the three nodes that have an IM column store.
    
-   You want to populate the `sales` table in the IM column stores attached to the service.
    

To configure an In-Memory service for a subset of nodes:

1.  Create a service that represents the three nodes running IM column stores.
    
    On the operating system command line, use the `srvctl` command using the following form:
    
    ```
    srvctl add service -db db_name –s service_name
      -preferred "instance_names"
    ```
    
    For example, enter the following command:
    
    ```
    srvctl add service –db dbmm –s dbmperf –preferred "dbm1, dbm2, dbm3"
    ```
    
2.  Start the service.
    
    For example, to start the `dbmperf` service, use the following command:
    
    ```
    srvctl start service -db dbmm -service "dbmperf"
    ```
    
3.  Create a net service name for a connection to the service.
    
    For example, update the `tnsnames.ora` file as follows:
    
    ```
    DBMPERF = 
      (DESCRIPTION = 
         (ADDRESS = 
           (PROTOCOL = TCP)
           (HOST = host_name)
           (PORT = listener_port))
         (CONNECT_DATA =
           (SERVER = DEDICATED)
           (SERVICE_NAME = DBMPERF)
         ) 
      )
    ```
    
4.  Assign the `INMEMORY` attribute to the tables that you intend to populate, using the `DISTRIBUTE FOR SERVICE` subclause.
    
    For example, alter `sales` as follows:
    
    ```
    ALTER TABLE sales INMEMORY DISTRIBUTE FOR SERVICE "dbmperf";
    ```
    
    The preceding statement uses the default `PRIORITY` setting of `NONE` for the `sales` table. Therefore, population of this table occurs on demand rather than automatically.
    
5.  To populate the `sales` table, connect to the `dbmperf` service, and then initiate a full scan of the table.
    
    For example, force a full scan by querying `sales` as follows:
    
    ```
    SELECT /*+ FULL(s) */ COUNT(*) FROM sales s;
    ```
    

> See Also:
> 
> -   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF56768) to learn more about the `INMEMORY DISTRIBUTE FOR SERVICE` clause of `ALTER TABLE`
>     
> -   [Oracle Database Administrator’s Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-5832E064-85C6-453C-B932-99700B1732A9) to learn more about the `srvctl` utility
>     
> -   [Oracle Database Net Services Administrator's Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-4A41F877-7839-4241-B13E-0A3839A102C5) to learn more about net service names
