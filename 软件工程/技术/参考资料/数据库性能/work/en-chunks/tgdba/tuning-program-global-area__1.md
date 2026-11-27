### Using the V$WORKAREA\_ACTIVE View

The `V$WORKAREA_ACTIVE` view displays the work areas that are active (or executing) in the database instance. Small, active sort operations (under 64 KB) are excluded from this view. Use this view to precisely monitor the size of all active work areas and to determine whether these active work areas spill to a temporary segment.

[Example 16-5](tuning-program-global-area.md) shows a query of this view.

Example 16-5 Querying the V$WORKAREA\_ACTIVE View

```
SELECT TO_NUMBER(DECODE(sid, 65535, null, sid)) sid,
       operation_type operation,
       TRUNC(expected_size/1024) esize,
       TRUNC(actual_mem_used/1024) mem,
       TRUNC(max_mem_used/1024) "max mem",
       number_passes pass,
       TRUNC(TEMPSEG_SIZE/1024) tsize
  FROM V$SQL_WORKAREA_ACTIVE
 ORDER BY 1,2;
```

The output of this query might look like the following:

```
SID         OPERATION     ESIZE       MEM   MAX MEM  PASS   TSIZE
--- ----------------- --------- --------- --------- ----- -------
  8   GROUP BY (SORT)       315       280       904     0
  8         HASH-JOIN      2995      2377      2430     1   20000
  9   GROUP BY (SORT)     34300     22688     22688     0
 11         HASH-JOIN     18044     54482     54482     0
 12         HASH-JOIN     18044     11406     21406     1  120000
```

In this example, the output shows that:

-   Session 12 (`SID` column) is running a hash-join operation (`OPERATION` column) in a work area running in one-pass size (`PASS` column)
    
-   The maximum amount of memory that the PGA memory manager expects this hash-join operation to use is 18044 KB (`ESIZE` column)
    
-   The work area is currently using 11406 KB of memory (`MEM` column)
    
-   The work area used up to 21406 KB of PGA memory (`MAX` `MEM` column) in the past
    
-   The work area spilled to a temporary segment of 120000 KB (`TSIZE` column)
    

When the work area is deallocated—or when the execution of its associated SQL operator is complete—it is automatically removed from this view.

### Using the V$SQL\_WORKAREA View

Oracle Database maintains cumulative work area statistics for each loaded cursor whose execution plan uses one or more work areas. Each time a work area is deallocated, the `V$SQL_WORKAREA` view is updated with execution statistics for that work area.

You can join the `V$SQL_WORKAREA` view with the `V$SQL` view to relate a work area to a cursor, and with the `V$SQL_PLAN` view to precisely determine which operator in the plan uses a work area.

[Example 16-6](tuning-program-global-area.md) shows three queries of this view.

Example 16-6 Querying the V$SQL\_WORKAREA View

The following query finds the top 10 work areas that require the most cache memory:

```
SELECT *
FROM   (SELECT workarea_address, operation_type, policy, estimated_optimal_size
        FROM V$SQL_WORKAREA
        ORDER BY estimated_optimal_size DESC)
 WHERE ROWNUM <= 10;
```

The following query finds the cursors with one or more work areas that have been executed in one or multiple passes:

```
col sql_text format A80 wrap 
SELECT sql_text, sum(ONEPASS_EXECUTIONS) onepass_cnt,
       sum(MULTIPASSES_EXECUTIONS) mpass_cnt 
FROM V$SQL s, V$SQL_WORKAREA wa 
WHERE s.address = wa.address 
GROUP BY sql_text 
HAVING sum(ONEPASS_EXECUTIONS+MULTIPASSES_EXECUTIONS)>0;
```

Using the hash value and address of a particular cursor, the following query displays the cursor execution plan, including information about the associated work areas:

```
col "O/1/M" format a10
col name format a20
SELECT operation, options, object_name name, trunc(bytes/1024/1024) "input(MB)",
       TRUNC(last_memory_used/1024) last_mem,
       TRUNC(estimated_optimal_size/1024) optimal_mem, 
       TRUNC(estimated_onepass_size/1024) onepass_mem, 
       DECODE(optimal_executions, null, null, 
              optimal_executions||'/'||onepass_executions||'/'||
              multipasses_executions) "O/1/M"
  FROM V$SQL_PLAN p, V$SQL_WORKAREA w 
 WHERE p.address=w.address(+) 
   AND p.hash_value=w.hash_value(+) 
   AND p.id=w.operation_id(+) 
   AND p.address='88BB460C'
   AND p.hash_value=3738161960;
```

The output of this query might look like the following:

```
OPERATION    OPTIONS  NAME     input(MB) LAST_MEM OPTIMAL_ME ONEPASS_ME O/1/M 
------------ -------- -------- --------- -------- ---------- ---------- ------
SELECT STATE                                                                  
HASH         GROUP BY               4582        8         16         16 16/0/0
HASH JOIN    SEMI                   4582     5976       5194       2187 16/0/0
TABLE ACCESS FULL     ORDERS          51                                      
TABLE ACCESS FUL      LINEITEM      1000
```

You can get the address and hash value from the `V$SQL` view by specifying a pattern in the query, as shown in the following query:

```
SELECT address, hash_value 
  FROM V$SQL 
 WHERE sql_text LIKE '%my_pattern%';
```

## Tuning PGA\_AGGREGATE\_TARGET

To help you tune the value of the `PGA_AGGREGATE_TARGET` initialization parameter, Oracle Database provides two PGA performance advisory views: `V$PGA_TARGET_ADVICE` and `V$PGA_TARGET_ADVICE_HISTOGRAM`. By using these views, you do not need to use an empirical approach to tune the value of the `PGA_AGGREGATE_TARGET` parameter. Instead, you can use these views to predict how changing the value of the `PGA_AGGREGATE_TARGET` parameter will affect key PGA statistics.

This section describes how to tune the value of the `PGA_AGGREGATE_TARGET` initialization parameter and contains the following topics:

-   [Enabling Automatic Generation of PGA Performance Advisory Views](tuning-program-global-area.md)
    
-   [Using the V$PGA\_TARGET\_ADVICE View](tuning-program-global-area.md)
    
-   [Using the V$PGA\_TARGET\_ADVICE\_HISTOGRAM View](tuning-program-global-area.md)
    
-   [Using the V$SYSSTAT and V$SESSTAT Views](tuning-program-global-area.md)
    
-   [Tutorial: How to Tune PGA\_AGGREGATE\_TARGET](tuning-program-global-area.md)
    

### Enabling Automatic Generation of PGA Performance Advisory Views

Oracle Database generates the `V$PGA_TARGET_ADVICE` and `V$PGA_TARGET_ADVICE_HISTOGRAM` views by recording the workload history, and then simulating this history for different values of the `PGA_AGGREGATE_TARGET` parameter. The values of the `PGA_AGGREGATE_TARGET` parameter are derived from fractions and multiples of its current value to assess possible higher and lower values. These values are used for the prediction and range from 10 MB to a maximum of 256 GB. The simulation process happens in the background and continuously updates the workload history to produce the simulation result. You can view the result at any time by querying these views.

To enable automatic generation of PGA performance advice views:

1.  Set the `PGA_AGGREGATE_TARGET` parameter to enable automatic PGA memory management.
    
    Setting this parameter to 0 disables automatic PGA memory management and is not recommended. For information about setting this parameter, see "[Setting the Initial Value for PGA\_AGGREGATE\_TARGET](tuning-program-global-area.md)".
    
2.  Set the `STATISTICS_LEVEL` parameter to `TYPICAL` (the default) or `ALL`.
    
    Setting this parameter to `BASIC` disables generation of the PGA performance advice views and is not recommended.
    

> Note:
> 
> The contents of the PGA advice performance views are reset at instance startup or when the value of the `PGA_AGGREGATE_TARGET` parameter is changed.

### Using the V$PGA\_TARGET\_ADVICE View

The `V$PGA_TARGET_ADVICE` view predicts how changing the value of the `PGA_AGGREGATE_TARGET` initialization parameter will affect the following statistics in the `V$PGASTAT` view:

-   cache hit percentage
    
-   over allocation count
    

The following example shows a query of this view.

```
SELECT ROUND(pga_target_for_estimate/1024/1024) target_mb,
       estd_pga_cache_hit_percentage cache_hit_perc,
       estd_overalloc_count
  FROM V$PGA_TARGET_ADVICE;
```

The output of this query might look like the following:

```
TARGET_MB  CACHE_HIT_PERC  ESTD_OVERALLOC_COUNT
----------  --------------  --------------------
        63              23                   367
       125              24                    30
       250              30                     3
       375              39                     0
       500              58                     0
       600              59                     0
       700              59                     0
       800              60                     0
       900              60                     0
      1000              61                     0
      1500              67                     0
      2000              76                     0
      3000              83                     0
      4000              85                     0
```

The following figure illustrates how the result of this query can be plotted.

Figure 16-1 Graphical Representation of V$PGA\_TARGET\_ADVICE

![alt=Description of Figure 16-1 follows](.img/tgdba_figure_161_v_pga_target_advice.png)  
[Description of "Figure 16-1 Graphical Representation of V$PGA\_TARGET\_ADVICE"](img_text/figure_161_v_pga_target_advice.md)

The curve shows how PGA `cache` `hit` `percentage` improves as the value of the `PGA_AGGREGATE_TARGET` parameter increases. The shaded zone in the graph represents the `over` `allocation` zone, where the value of the `ESTD_OVERALLOCATION_COUNT` column is non-zero. This area indicates that the value of the `PGA_AGGREGATE_TARGET` parameter is too small to meet the minimum PGA memory requirements. If the value of the `PGA_AGGREGATE_TARGET` parameter is set within the `over` `allocation` zone, then the memory manager will over-allocate memory and the actual PGA memory consumed will exceed the limit that was set. It is therefore meaningless to set a value of the `PGA_AGGREGATE_TARGET` parameter in that zone. In this particular example, the `PGA_AGGREGATE_TARGET` parameter should be set to at least 375 MB.

Beyond the `over` `allocation` zone, the value of the PGA `cache` `hit` `percentage` increases rapidly. This is due to an increase in the number of optimal or one-pass work areas and a decrease in the number of multi-pass executions. At some point, around 500 MB in this example, an inflection in the curve corresponds to the point where most (probably all) work areas can run in optimal or at least one-pass size. Beyond this point, the `cache` `hit` `percentage` keeps increasing, though at a lower pace, up to the point where it starts to taper off and only slight improvement is achieved with increase in the value of the `PGA_AGGREGATE_TARGET` parameter. In the figure, this happens when `PGA_AGGREGATE_TARGET` reaches 3 GB. At this point, the `cache` `hit` `percentage` is 83% and only marginal improvement (by 2%) is achieved with one extra gigabyte of PGA memory. In this example, 3 GB is the optimal value for the `PGA_AGGREGATE_TARGET` parameter.

> Note:
> 
> Although the theoretical maximum for the PGA `cache` `hit` `percentage` is 100%, a practical limit exists on the maximum size of a work area that may prevent this theoretical maximum from being reached, even when the value of the `PGA_AGGREGATE_TARGET` parameter is further increased. This should happen only in large DSS systems where the optimal memory requirement is large and may cause the value of the `cache` `hit` `percentage` to taper off at a lower percentage, such as 90%.

Ideally, the value of the `PGA_AGGREGATE_TARGET` parameter should be set to the optimal value, or at least to the maximum value possible in the region beyond the `over` `allocation` zone. As a rule of thumb, the PGA `cache` `hit` `percentage` should be higher than 60%, because at 60% the system is almost processing double the number of bytes it actually needs to process in an ideal situation. In this example, the value of the `PGA_AGGREGATE_TARGET` parameter should be set to at least 500 MB, and as close to 3 GB as possible. However, the correct setting for the `PGA_AGGREGATE_TARGET` parameter depends on how much memory can be dedicated to the PGA component. Generally, adding PGA memory requires reducing memory for some SGA components—like the shared pool or buffer cache—because the overall memory dedicated to the database instance is often bound by the amount of physical memory available on the system. Therefore, any decisions to increase PGA memory must be taken in the larger context of the available memory in the system and the performance of the various SGA components (which you can monitor with shared pool advisory and buffer cache advisory statistics). If you cannot reduce memory from the SGA components, consider adding more physical memory to the system.

### Using the V$PGA\_TARGET\_ADVICE\_HISTOGRAM View

The `V$PGA_TARGET_ADVICE_HISTOGRAM` view predicts how changing the value of the `PGA_AGGREGATE_TARGET` initialization parameter will affect the statistics in the `V$SQL_WORKAREA_HISTOGRAM` view. Use this view to display detailed information about the predicted number of optimal, one-pass, and multi-pass work area executions for the `PGA_AGGREGATE_TARGET` values used for the prediction.

The `V$PGA_TARGET_ADVICE_HISTOGRAM` view is identical to the `V$SQL_WORKAREA_HISTOGRAM` view, with two additional columns to represent the `PGA_AGGREGATE_TARGET` values used for the prediction. Therefore, any query executed against the `V$SQL_WORKAREA_HISTOGRAM` view can be used on this view, with an additional predicate to select the desired value of the `PGA_AGGREGATE_TARGET` parameter.

[Example 16-7](tuning-program-global-area.md) shows a query of this view that displays the predicted content of the `V$SQL_WORKAREA_HISTOGRAM` view for a value of the `PGA_AGGREGATE_TARGET` parameter set to twice its current value.

Example 16-7 Querying the V$PGA\_TARGET\_ADVICE\_HISTOGRAM View

```
SELECT low_optimal_size/1024 low_kb, (high_optimal_size+1)/1024 high_kb,
       estd_optimal_executions estd_opt_cnt,
       estd_onepass_executions estd_onepass_cnt,
       estd_multipasses_executions estd_mpass_cnt
  FROM V$PGA_TARGET_ADVICE_HISTOGRAM
 WHERE pga_target_factor = 2
   AND estd_total_executions != 0
 ORDER BY 1;
```

The output of this query might look like the following:

```
LOW_KB   HIGH_KB   ESTD_OPTIMAL_CNT   ESTD_ONEPASS_CNT   ESTD_MPASS_CNT
------   -------   ----------------   ----------------   --------------
     8        16             156107                  0                0
    16        32                148                  0                0
    32        64                 89                  0                0
    64       128                 13                  0                0
   128       256                 58                  0                0
   256       512                 10                  0                0
   512      1024                653                  0                0
  1024      2048                530                  0                0
  2048      4096                509                  0                0
  4096      8192                227                  0                0
  8192     16384                176                  0                0
 16384     32768                133                 16                0
 32768     65536                 66                103                0
 65536    131072                 15                 47                0
131072    262144                  0                 48                0
262144    524288                  0                 23                0
```

In this example, the output shows that increasing the value of the `PGA_AGGREGATE_TARGET` parameter by a factor of 2 will enable all work areas under 16 MB to execute in optimal size.

### Using the V$SYSSTAT and V$SESSTAT Views

Statistics in the `V$SYSSTAT` and `V$SESSTAT` views show the total number of work areas executed with optimal, one-pass, and multi-pass memory size. These statistics are cumulative since the instance or the session was started.

[Example 16-8](tuning-program-global-area.md) shows a query of the `V$SYSSTAT` view that displays the total number and the percentage of times work areas were executed in these three sizes since the instance was started:

Example 16-8 Querying the V$SYSSTAT View

```
SELECT name profile, cnt, DECODE(total, 0, 0, ROUND(cnt*100/total)) percentage
  FROM (SELECT name, value cnt, (SUM(value) over ()) total
  FROM V$SYSSTAT
 WHERE name
  LIKE 'workarea exec%');
```

The output of this query might look like the following:

```
PROFILE                                    CNT PERCENTAGE
----------------------------------- ---------- ----------
workarea executions - optimal             5395         95
workarea executions - onepass              284          5
workarea executions - multipass              0          0
```

In this example, the output shows that 5,395 work area executions (or 95%) were executed in optimal size, and 284 work area executions (or 5%) were executed in one-pass size.

### Tutorial: How to Tune PGA\_AGGREGATE\_TARGET

This tutorial provides a guideline for tuning the value of the `PGA_AGGREGATE_TARGET` parameter using the various views discussed in this chapter.

To tune PGA\_AGGREGATE\_TARGET:

1.  Set the value of the `PGA_AGGREGATE_TARGET` parameter to avoid memory over-allocation.
    
    Use the `V$PGA_TARGET_ADVICE` view to ensure that the `PGA_AGGREGATE_TARGET` value is not set within the over-allocation zone, as described in "[Using the V$PGA\_TARGET\_ADVICE View](tuning-program-global-area.md)". In Example 16–8, the `PGA_AGGREGATE_TARGET` value should be set to at least 375 MB.
    
2.  Maximize the PGA `cache` `hit` `percentage`, based on response time requirements and memory constraints.
    
    Use the `V$PGA_TARGET_ADVICE` view to determine the optimal value for the `PGA_AGGREGATE_TARGET` parameter and set its value to the optimal value, or to the maximum value possible, as described in "[Using the V$PGA\_TARGET\_ADVICE View](tuning-program-global-area.md)".
    
    Assume a limit X on the memory that can be allocated to PGA:
    
    -   If limit X is higher than the optimal value, set the value of the `PGA_AGGREGATE_TARGET` parameter to the optimal value.
        
        In Example 16–8, if you have 10 GB to dedicate to PGA, set the value of the `PGA_AGGREGATE_TARGET` parameter to 3 GB and dedicate the remaining 7 GB to the SGA.
        
    -   If limit X is less than the optimal value, set the value of the `PGA_AGGREGATE_TARGET` parameter to X.
        
        In Example 16–8, if you have only 2 GB to dedicate to PGA, set the value of the `PGA_AGGREGATE_TARGET` parameter to 2 GB and accept a `cache` `hit` `percentage` of 75%.
        
3.  Verify that the new value of the `PGA_AGGREGATE_TARGET` parameter will result in the desired number of optimal and one-pass work area executions and avoid any multi-pass work area executions.
    
    Use the `V$PGA_TARGET_ADVICE_HISTOGRAM` view to predict the number of optimal, one-pass, and multi-pass work area executions, as described in "[Using the V$PGA\_TARGET\_ADVICE\_HISTOGRAM View](tuning-program-global-area.md)".
    
4.  If more PGA memory is required, then increase PGA memory by either reducing memory from SGA components or adding more physical memory to the system.
    
5.  At any time, ensure the number of optimal, one-pass, and multi-pass work area executions matches predictions and tune the value of the `PGA_AGGREGATE_TARGET` parameter if necessary.
    
    Use the `V$SYSSTAT` and `V$SESSTAT` views to verify the total number of work areas executed with optimal, one-pass, and multi-pass memory size since instance or session startup, respectively, as described in "[Using the V$SYSSTAT and V$SESSTAT Views](tuning-program-global-area.md)".
    

# Sizing the Program Global Area by Specifying an Absolute Limit

In automatic PGA memory management mode, Oracle Database attempts to adhere to the `PGA_AGGREGATE_TARGET` value by dynamically controlling the amount of PGA memory allotted to work areas. However, PGA memory usage may exceed the `PGA_AGGREGATE_TARGET` setting at times due to the following reasons:

-   The `PGA_AGGREGATE_TARGET` setting acts as a target, and not a limit.
    
-   `PGA_AGGREGATE_TARGET` only controls allocations of tunable memory.
    

Excessive PGA usage can lead to high rates of swapping. When this occurs, the system may become unresponsive and unstable. In that case, consider using any of the following methods to specify an absolute limit on the PGA memory usage:

-   Use `PGA_AGGREGATE_LIMIT` parameter to set an absolute limit on the overall PGA memory usage.
    
    See "[Sizing the Program Global Area Using the PGA\_AGGREGATE\_LIMIT Parameter](tuning-program-global-area.md)"
    
-   Use the Resource Manager procedure `DBMS_RESOURCE_MANAGER.CREATE_PLAN_DIRECTIVE` to set an absolute limit on the PGA memory usage for each session in a particular consumer group.
    
    See "[Sizing the Program Global Area Using the Resource Manager](tuning-program-global-area.md)"
    

## Sizing the Program Global Area Using the PGA\_AGGREGATE\_LIMIT Parameter

The `PGA_AGGREGATE_LIMIT` initialization parameter enables you to specify an absolute limit on the PGA memory usage. If the `PGA_AGGREGATE_LIMIT` value is exceeded, Oracle Database aborts or terminates the sessions or processes that are consuming the most untunable PGA memory in the following order:

-   Calls for sessions that are consuming the most untunable PGA memory are aborted.
    
-   If PGA memory usage is still over the `PGA_AGGREGATE_LIMIT`, then the sessions and processes that are consuming the most untunable PGA memory are terminated.
    

In determining the sessions and processes to abort or terminate, Oracle Database treats parallel queries as a single unit.

By default, the `PGA_AGGREGATE_LIMIT` parameter is set to the greater of 2 GB, 200% of the `PGA_AGGREGATE_TARGET` value, or 3 MB times the value of the `PROCESSES` parameter. However, it will not exceed 120% of the physical memory size minus the total SGA size. The default value is printed into the alert log. A warning message is printed in the alert log if the amount of physical memory on the system cannot be determined.

To set PGA\_AGGREGATE\_LIMIT:

-   Set the `PGA_AGGREGATE_LIMIT` initialization parameter to a desired value in number of bytes.
    
    The value is expresses as a number followed by `K` (for kilobytes), `M` (for megabytes), or `G` (for gigabytes). Setting the value to 0 disables the hard limit on PGA memory.
    

> See Also:
> 
> -   [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN10328) for information about the `PGA_AGGREGATE_LIMIT` initialization parameter
>     
> -   [Oracle Database Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=REFRN30180) for information about the `V$PGASTAT` view
>     
> -   [Oracle Database Administrator's Guide](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN027) for information about Oracle Database Resource Manager and consumer groups
