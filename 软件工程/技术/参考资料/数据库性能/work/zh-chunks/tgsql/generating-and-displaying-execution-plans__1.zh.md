### 显示执行计划：基本步骤

`DBMS_XPLAN.DISPLAY` 函数是显示已解释计划（explained plan）的一种简单方法。

默认情况下，`DISPLAY` 函数使用 `TYPICAL` 格式设置。在这种情况下，计划显示计划中最相关的信息：操作 ID、名称和选项、行数、字节数和优化器成本。修剪（pruning）、并行和谓词信息仅在适用时才显示。

要显示执行计划：

1.  启动 SQL\*Plus 或 SQL Developer，并登录到您解释计划的会话中。
    
2.  解释计划。
    
3.  使用 `DBMS_XPLAN.DISPLAY` 查询 `PLAN_TABLE`。
    
    按如下方式指定查询：
    
    ```
    SELECT PLAN_TABLE_OUTPUT FROM TABLE(DBMS_XPLAN.DISPLAY);
    ```
    
    或者，使用 `statement_id` 参数指定语句 ID：
    
    ```
    SELECT PLAN_TABLE_OUTPUT FROM TABLE(DBMS_XPLAN.DISPLAY(statement_id => 'statement_id));
    ```
    

示例 6-2 语句 ID ex\_plan1 的 EXPLAIN PLAN

此示例解释使用语句 ID `ex_plan1` 对 `employees` 的查询，然后查询 `PLAN_TABLE`：

```
EXPLAIN PLAN 
  SET statement_id = 'ex_plan1' FOR
  SELECT phone_number 
  FROM   employees
  WHERE  phone_number LIKE '650%';

SELECT PLAN_TABLE_OUTPUT 
  FROM TABLE(DBMS_XPLAN.DISPLAY(statement_id => 'ex_plan1'));
```

示例输出如下所示：

```
Plan hash value: 1445457117

---------------------------------------------------------------------------
|Id | Operation         | Name      |Rows | Bytes | Cost (%CPU)| Time     |
---------------------------------------------------------------------------
|  0| SELECT STATEMENT  |           |   1 |    15 |     2   (0)| 00:00:01 |
|* 1|  TABLE ACCESS FULL| EMPLOYEES |   1 |    15 |     2   (0)| 00:00:01 |
---------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------

   1 - filter("PHONE_NUMBER" LIKE '650%')
```

示例 6-3 语句 ID ex\_plan2 的 EXPLAIN PLAN

此示例解释使用语句 ID `ex_plan2` 对 `employees` 的查询，然后使用 `BASIC` 格式显示计划：

```
EXPLAIN PLAN 
  SET statement_id = 'ex_plan2' FOR
  SELECT last_name 
  FROM   employees
  WHERE  last_name LIKE 'Pe%';

SELECT PLAN_TABLE_OUTPUT 
  FROM TABLE(DBMS_XPLAN.DISPLAY(NULL, 'ex_plan2','BASIC'));
```

示例输出如下所示：

```
----------------------------------------
| Id  | Operation        | Name        |
----------------------------------------
|   0 | SELECT STATEMENT |             |
|   1 |  INDEX RANGE SCAN| EMP_NAME_IX |
----------------------------------------
```

> 另请参阅：
> 
> 有关 `DBMS_XPLAN` 包的更多信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-BAD480AA-351A-48FE-A8E7-F0D8EF643EBF)

### 显示自适应查询计划：教程

**自适应优化器（adaptive optimizer）** 是优化器的一项功能，使优化器能够基于运行时统计信息调整计划。所有自适应机制都可以为语句执行与默认计划不同的最终计划。

[自适应查询计划（adaptive query plan）](glossary.zh.md)在当前语句执行期间在子计划之间进行选择。相比之下，[自动重新优化（automatic reoptimization）](glossary.zh.md)仅在当前语句执行之后的执行中更改计划。

您可以根据计划 `Notes` 部分中的注释来确定数据库是否对 SQL 语句使用了自适应查询优化。这些注释指明行源（row source）是否为动态的，或者自动重新优化是否调整了计划。

假设

本教程假设以下条件成立：

-   `STATISTICS_LEVEL` 初始化参数设置为 `ALL`。
    
-   数据库对自适应执行使用默认设置。
    
-   作为用户 `oe`，您希望发出以下两个独立查询：
    
    ```
    SELECT o.order_id, v.product_name
    FROM   orders o,
           (  SELECT order_id, product_name
              FROM   order_items o, product_information p
              WHERE  p.product_id = o.product_id
              AND    list_price < 50
              AND    min_price < 40  ) v
    WHERE  o.order_id = v.order_id
    
    SELECT product_name
    FROM   order_items o, product_information p  
    WHERE  o.unit_price = 15 
    AND    quantity > 1
    AND    p.product_id = o.product_id
    ```
    
-   在执行每个查询之前，您希望查询 `DBMS_XPLAN.DISPLAY_PLAN` 以查看默认计划，即优化器在应用其自适应机制之前选择的计划。
    
-   在执行每个查询之后，您希望查询 `DBMS_XPLAN.DISPLAY_CURSOR` 以查看最终计划和自适应查询计划。
    
-   `SYS` 已授予 `oe` 以下权限：
    
    -   `GRANT SELECT ON V_$SESSION TO oe`
        
    -   `GRANT SELECT ON V_$SQL TO oe`
        
    -   `GRANT SELECT ON V_$SQL_PLAN TO oe`
        
    -   `GRANT SELECT ON V_$SQL_PLAN_STATISTICS_ALL TO oe`
        

要查看自适应优化的结果：

1.  启动 SQL\*Plus，然后以用户 `oe` 的身份连接到数据库。
    
2.  查询 `orders`。
    
    例如，使用以下语句：
    
    ```
    SELECT o.order_id, v.product_name
    FROM   orders o,
           (  SELECT order_id, product_name
              FROM   order_items o, product_information p
              WHERE  p.product_id = o.product_id
              AND    list_price < 50
              AND    min_price < 40  ) v
    WHERE  o.order_id = v.order_id;
    ```
    
3.  查看游标中的计划。
    
    例如，运行以下命令：
    
    ```
    SET LINESIZE 165
    SET PAGESIZE 0
    SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR(FORMAT=>'+ALLSTATS'));
    ```
    
    以下示例输出已重新排版以适应页面宽度。在此计划中，优化器选择了嵌套循环连接（nested loops join）。原始优化器估算值显示在 `E-Rows` 列中，而执行期间收集的实际统计信息显示在 `A-Rows` 列中。在 `MERGE JOIN` 操作中，估算行数与实际行数之间的差异显著。
    
    ```
    --------------------------------------------------------------------------------------------
    |Id| Operation             | Name          |Start|E-Rows|A-Rows|A-Time|Buff|OMem|1Mem|O/1/M|
    --------------------------------------------------------------------------------------------
    | 0| SELECT STATEMENT      |                |   1|   | 269|00:00:00.09|1338|    |    |     |
    | 1|  NESTED LOOPS         |                |   1|  1| 269|00:00:00.09|1338|    |    |     |
    | 2|   MERGE JOIN CARTESIAN|                |   1|  4|9135|00:00:00.03|  33|    |    |     |
    |*3|    TABLE ACCESS FULL  |PRODUCT_INFORMAT|   1|  1|  87|00:00:00.01|  32|    |    |     |
    | 4|    BUFFER SORT        |                |  87|105|9135|00:00:00.01|   1|4096|4096|1/0/0|
    | 5|     INDEX FULL SCAN   | ORDER_PK       |   1|105| 105|00:00:00.01|   1|    |    |     |
    |*6|   INDEX UNIQUE SCAN   | ORDER_ITEMS_UK |9135|  1| 269|00:00:00.03|1305|    |    |     |
    --------------------------------------------------------------------------------------------
     
    Predicate Information (identified by operation id):
    ---------------------------------------------------
     
       3 - filter(("MIN_PRICE"<40 AND "LIST_PRICE"<50))
       6 - access("O"."ORDER_ID"="ORDER_ID" AND "P"."PRODUCT_ID"="O"."PRODUCT_ID")
    ```
    
4.  再次运行您在步骤 2 中运行的 `orders` 查询。
    
5.  使用您在步骤 3 中运行的同一个 `SELECT` 语句查看游标中的执行计划。
    
    以下示例显示优化器选择了使用哈希连接（hash join）的不同计划。Note 部分显示，优化器使用了统计信息反馈（statistics feedback）来调整该查询第二次执行的成本估算，从而说明了自动重新优化。
    
    ```
    --------------------------------------------------------------------------------------------
    |Id| Operation              |Name    |Start|E-Rows|A-Rows|A-Time|Buff|Reads|OMem|1Mem|O/1/M|
    --------------------------------------------------------------------------------------------
    | 0| SELECT STATEMENT       |               | 1 |   |269|00:00:00.02|60|1|     |     |     |
    | 1|  NESTED LOOPS          |               | 1 |269|269|00:00:00.02|60|1|     |     |     |
    |*2|   HASH JOIN            |               | 1 |313|269|00:00:00.02|39|1|1000K|1000K|1/0/0|
    |*3|    TABLE ACCESS FULL   |PRODUCT_INFORMA| 1 | 87| 87|00:00:00.01|15|0|     |     |     |
    | 4|    INDEX FAST FULL SCAN|ORDER_ITEMS_UK | 1 |665|665|00:00:00.01|24|1|     |     |     |
    |*5|   INDEX UNIQUE SCAN    |ORDER_PK       |269|  1|269|00:00:00.01|21|0|     |     |     |
    --------------------------------------------------------------------------------------------
     
    Predicate Information (identified by operation id):
    ---------------------------------------------------
     
       2 - access("P"."PRODUCT_ID"="O"."PRODUCT_ID")
       3 - filter(("MIN_PRICE"<40 AND "LIST_PRICE"<50))
       5 - access("O"."ORDER_ID"="ORDER_ID")
     
    Note
    -----
       - statistics feedback used for this statement
    ```
    
6.  查询 `V$SQL` 以验证性能改进。
    
    以下查询显示两条语句的性能（包含示例输出）。
    
    ```
    SELECT CHILD_NUMBER, CPU_TIME, ELAPSED_TIME, BUFFER_GETS
    FROM   V$SQL
    WHERE  SQL_ID = 'gm2npz344xqn8';
     
    CHILD_NUMBER   CPU_TIME ELAPSED_TIME BUFFER_GETS
    ------------ ---------- ------------ -----------
               0      92006       131485        1831
               1      12000        24156          60
    ```
    
    第二个执行的语句（子编号为 `1`）使用了统计信息反馈。CPU 时间、经过时间和缓冲区获取（buffer gets）均显著降低。
    
7.  解释 `order_items` 查询的计划。
    
    例如，使用以下语句：
    
    ```
    EXPLAIN PLAN FOR
      SELECT product_name 
      FROM   order_items o, product_information p  
      WHERE  o.unit_price = 15
      AND    quantity > 1  
      AND    p.product_id = o.product_id
    ```
    
8.  查看计划表中的计划。
    
    例如，运行以下语句：
    
    ```
    SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY);
    ```
    
    示例输出如下所示：
    
    ```
    -------------------------------------------------------------------------------
    |Id| Operation                 | Name             |Rows|Bytes|Cost (%CPU)|Time|
    -------------------------------------------------------------------------------
    | 0| SELECT STATEMENT             |                      |4|128|7 (0)|00:00:01|
    | 1|  NESTED LOOPS                |                      | |   |     |        |
    | 2|   NESTED LOOPS               |                      |4|128|7 (0)|00:00:01|
    |*3|    TABLE ACCESS FULL         |ORDER_ITEMS           |4|48 |3 (0)|00:00:01|
    |*4|    INDEX UNIQUE SCAN         |PRODUCT_INFORMATION_PK|1|   |0 (0)|00:00:01|
    | 5|   TABLE ACCESS BY INDEX ROWID|PRODUCT_INFORMATION   |1|20 |1 (0)|00:00:01|
    -------------------------------------------------------------------------------
     
    Predicate Information (identified by operation id):
    ---------------------------------------------------
     
       3 - filter("O"."UNIT_PRICE"=15 AND "QUANTITY">1)
       4 - access("P"."PRODUCT_ID"="O"."PRODUCT_ID")
    ```
    
    在此计划中，优化器选择了嵌套循环连接。
    
9.  运行您之前解释过的查询。
    
    例如，使用以下语句：
    
    ```
    SELECT product_name 
    FROM   order_items o, product_information p  
    WHERE  o.unit_price = 15
    AND    quantity > 1  
    AND    p.product_id = o.product_id
    ```
    
10.  查看游标中的计划。
     
     例如，运行以下命令：
     
     ```
     SET LINESIZE 165
     SET PAGESIZE 0
     SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(FORMAT=>'+ADAPTIVE'));
     ```
     
     示例输出如下所示。根据运行时收集的统计信息（步骤 4），优化器选择了哈希连接而不是嵌套循环连接。破折号（`-`）表示优化器考虑过但最终未选择的嵌套循环计划中的步骤。这种切换说明了自适应查询计划功能。
     
     ```
     -------------------------------------------------------------------------------
     |Id | Operation                     | Name     |Rows|Bytes|Cost(%CPU)|Time    |
     -------------------------------------------------------------------------------
     |  0| SELECT STATEMENT              |                     |4|128|7(0)|00:00:01|
     | *1|  HASH JOIN                    |                     |4|128|7(0)|00:00:01|
     |- 2|   NESTED LOOPS                |                     | |   |    |        |
     |- 3|    NESTED LOOPS               |                     | |128|7(0)|00:00:01|
     |- 4|     STATISTICS COLLECTOR      |                     | |   |    |        |
     | *5|      TABLE ACCESS FULL        | ORDER_ITEMS         |4| 48|3(0)|00:00:01|
     |-*6|     INDEX UNIQUE SCAN         | PRODUCT_INFORMATI_PK|1|   |0(0)|00:00:01|
     |- 7|    TABLE ACCESS BY INDEX ROWID| PRODUCT_INFORMATION |1| 20|1(0)|00:00:01|
     |  8|   TABLE ACCESS FULL           | PRODUCT_INFORMATION |1| 20|1(0)|00:00:01|
     -------------------------------------------------------------------------------
     
     Predicate Information (identified by operation id):
     ---------------------------------------------------
        1 - access("P"."PRODUCT_ID"="O"."PRODUCT_ID")
        5 - filter("O"."UNIT_PRICE"=15 AND "QUANTITY">1)
        6 - access("P"."PRODUCT_ID"="O"."PRODUCT_ID")
     
     Note
     -----
        - this is an adaptive plan (rows marked '-' are inactive)
     ```
     

> 另请参阅：
> 
> -   "[自适应查询计划](query-optimizer-concepts.zh.md)"
>     
> -   "[表 6-1](generating-and-displaying-execution-plans.zh.md)"
>     
> -   "[控制自适应优化](influencing-the-optimizer.zh.md)"
>     
> -   要了解 `STATISTICS_LEVEL` 初始化参数，请参阅 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10214)
>     
> -   要了解有关 `DBMS_XPLAN` 的更多信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68408)

### 显示执行计划：示例

这些示例展示了显示执行计划的不同方法。

#### 自定义 PLAN\_TABLE 输出

如果已指定语句标识符，则可以编写自己的脚本来查询 `PLAN_TABLE`。

例如：

-   从 ID = 0 和给定的 `STATEMENT_ID` 开始。
    
-   使用 `CONNECT BY` 子句从父节点到子节点遍历树，连接键为 `STATEMENT_ID = PRIOR STATMENT_ID` 和 `PARENT_ID = PRIOR ID`。
    
-   使用伪列 `LEVEL`（与 `CONNECT BY` 相关联）缩进子节点。
    
    ```
    SELECT  cardinality "Rows", lpad(' ',level-1) || operation
            ||' '||options||' '||object_name "Plan"
    FROM    PLAN_TABLE
    CONNECT BY prior id = parent_id
            AND prior statement_id = statement_id
      START WITH id = 0
            AND statement_id = 'st1'
      ORDER BY id;
    
       Rows Plan
    ------- ----------------------------------------
            SELECT STATEMENT
             TABLE ACCESS FULL EMPLOYEES
    ```
    
    `Rows` 列中的 `NULL` 表示优化器没有该表的任何统计信息。分析该表后显示如下：
    
    ```
    Rows Plan
    ------- ----------------------------------------
      16957 SELECT STATEMENT
      16957  TABLE ACCESS FULL EMPLOYEES
    ```
    
    您还可以选择 `COST`。这对于比较执行计划或理解优化器为何选择一个执行计划而非另一个非常有用。
    
    > 注意：
    > 
    > 这些简化的示例不适用于递归 SQL。
    

#### 显示并行执行计划：示例

并行查询的计划与串行查询的计划在重要方面有所不同。

##### 关于 EXPLAIN PLAN 与并行查询

并行查询的调优与串行查询的调优工作类似，都从选择驱动表（driving table）开始。但是，控制选择的规则有所不同。

在串行情况下，最佳驱动表在应用限制条件后产生的行数最少。数据库使用非唯一索引将少量行连接到较大的表。

例如，考虑由 `customer`、`account` 和 `transaction` 组成的表层次结构。

图 6-1 表层次结构

![alt=图 6-1 的说明如下](.img/tgsql_pfgrf211.gif)  
[“图 6-1 表层次结构”的说明](img_text/pfgrf211.zh.md)

在此示例中，`customer` 是最小的表，而 `transaction` 是最大的表。典型的 OLTP 查询检索特定客户账户的交易信息。查询从 `customer` 表驱动。目标是尽量减少逻辑 I/O，这通常也会最大限度地减少其他关键资源，包括物理 I/O 和 CPU 时间。

对于并行查询，驱动表通常是最大的表。在这种情况下使用并行查询效率不高，因为只访问每个表中的少量行。但是，如果必须识别上个月进行了某种类型交易的所有客户，该怎么办？从 `transaction` 表驱动会更高效，因为 `customer` 表上不存在限制条件。数据库会将 `transaction` 表中的行连接到 `account` 表，最后将结果集连接到 `customer` 表。在这种情况下，用于 `account` 表和 `customer` 表的索引可能是选择率极高的主键或唯一索引，而不是第一个查询中使用的非唯一索引。由于 `transaction` 表很大且该列的选择率不高，因此使用从 `transaction` 表驱动的并行查询会很有益。

并行操作包括以下类型：

-   `PARALLEL_TO_PARALLEL`
    
-   `PARALLEL_TO_SERIAL`
    
    当查询协调器（query coordinator）从并行操作中消费行时，`PARALLEL_TO_SERIAL` 操作始终是所发生的步骤。此查询中不会发生的另一种操作类型是 `SERIAL` 操作。如果出现这些类型的操作，则请考虑将其改为并行操作以提高性能，因为它们同样可能是瓶颈。
    
-   `PARALLEL_FROM_SERIAL`
    
-   `PARALLEL_TO_PARALLEL`
    
    如果每个步骤中的工作负载相对均衡，则 `PARALLEL_TO_PARALLEL` 操作通常会产生最佳性能。
    
-   `PARALLEL_COMBINED_WITH_CHILD`
    
-   `PARALLEL_COMBINED_WITH_PARENT`
    
    当数据库与父步骤同时执行该步骤时，会发生 `PARALLEL_COMBINED_WITH_PARENT` 操作。
    

如果并行步骤产生大量行，则 QC 可能无法像生成行那样快地消费这些行。这种情况几乎无法改善。

> 另请参阅：
> 
> "[PLAN\_TABLE 列](optimizer-ref.zh.md)"中的 `OTHER_TAG` 列

##### 使用 EXPLAIN PLAN 查看并行查询：示例

将 `EXPLAIN PLAN` 用于并行查询时，数据库会编译并执行一个并行计划。该计划是从串行计划派生而来的，方法是在 QC 计划中分配特定于并行支持的行源。

两套并行执行服务器 PQ 模型所需的表队列（table queue）行源（`PX` `Send` 和 `PX` `Receive`）、粒度迭代器（granule iterator）和缓冲区排序会直接插入到并行计划中。该计划在并行执行时对所有并行执行服务器是同一个计划，在串行执行时对 QC 也是同一个计划。

示例 6-4 并行查询 Explain Plan

以下简单示例说明并行查询的 `EXPLAIN` `PLAN`：

```
CREATE TABLE emp2 AS SELECT * FROM employees;

ALTER TABLE emp2 PARALLEL 2;

EXPLAIN PLAN FOR
  SELECT SUM(salary) 
  FROM   emp2 
  GROUP BY department_id;

SELECT PLAN_TABLE_OUTPUT FROM TABLE(DBMS_XPLAN.DISPLAY());

-------------------------------------------------------------------------------------
|Id | Operation              | Name   |Rows| Bytes |Cost %CPU| TQ |IN-OUT|PQ Distrib|
-------------------------------------------------------------------------------------
|0| SELECT STATEMENT         |        |107| 2782 | 3 (34) |       |      |          |
|1|  PX COORDINATOR          |        |   |      |        |       |      |          |
|2|   PX SEND QC (RANDOM)    |:TQ10001|107| 2782 | 3 (34) | Q1,01 | P->S |QC (RAND) |
|3|    HASH GROUP BY         |        |107| 2782 | 3 (34) | Q1,01 | PCWP |          |
|4|     PX RECEIVE           |        |107| 2782 | 3 (34) | Q1,01 | PCWP |          |
|5|      PX SEND HASH        |:TQ10000|107| 2782 | 3 (34) | Q1,00 | P->P |HASH      |
|6|       HASH GROUP BY      |        |107| 2782 | 3 (34) | Q1,00 | PCWP |          |
|7|        PX BLOCK ITERATOR |        |107| 2782 | 2 (0)  | Q1,00 | PCWP |          |
|8|         TABLE ACCESS FULL|EMP2    |107| 2782 | 2 (0)  | Q1,00 | PCWP |          |
-------------------------------------------------------------------------------------
```

一组并行执行服务器并行扫描 `EMP2`，而第二组执行服务器为 `GROUP BY` 操作执行聚合。`PX BLOCK ITERATOR` 行源表示将表 `EMP2` 拆分成多个片段，以便在并行执行服务器之间划分扫描工作负载。`PX SEND` 和 `PX RECEIVE` 行源表示连接两组并行执行服务器的管道：行从并行扫描向上流动，通过 `HASH` 表队列重新分区，然后由顶部的这组执行服务器读取并进行聚合。`PX SEND QC` 行源表示聚合值以随机（RAND）顺序发送给 QC。`PX COORDINATOR` 行源表示 QC 或查询协调器，它控制并调度计划树中显示在其下方的并行计划。

#### 显示位图索引计划：示例

使用位图索引（bitmap index）的索引行源出现在 `EXPLAIN PLAN` 输出中，并用 `BITMAP` 一词指示索引类型。

示例 6-5 使用位图索引的 EXPLAIN PLAN

在此示例中，谓词 `c1=2` 产生一个可进行减法的位图。从该位图中减去 `c2=6` 的位图中的位。此外，还减去 `c2 IS NULL` 的位图中的位，这就解释了计划中为什么有两个 `MINUS` 行源。除非该列具有 `NOT NULL` 约束，否则 `NULL` 减法是语义正确性所必需的。`TO ROWIDS` 选项生成表访问所需的 rowid。

> 注意：
> 
> 使用位图连接索引的查询会指明位图连接索引访问路径。位图连接索引的操作与位图索引相同。

```
EXPLAIN PLAN FOR  SELECT * 
  FROM   t
  WHERE  c1 = 2 
  AND    c2 <> 6 
  OR     c3 BETWEEN 10 AND 20;

SELECT STATEMENT
   TABLE ACCESS T BY INDEX ROWID
      BITMAP CONVERSION TO ROWID
         BITMAP OR
            BITMAP MINUS
               BITMAP MINUS
                  BITMAP INDEX C1_IND SINGLE VALUE
                  BITMAP INDEX C2_IND SINGLE VALUE
               BITMAP INDEX C2_IND SINGLE VALUE
            BITMAP MERGE
               BITMAP INDEX C3_IND RANGE SCAN
```

#### 显示结果缓存计划：示例

当查询包含 `result_cache` 提示时，`ResultCache` 运算符会被插入到执行计划中。

例如，考虑以下查询：

```
SELECT /*+ result_cache */ deptno, avg(sal) 
FROM   emp 
GROUP BY deptno;
```

要查看此查询的 `EXPLAIN PLAN`，请使用以下命令：

```
EXPLAIN PLAN FOR 
  SELECT /*+ result_cache */ deptno, avg(sal) 
  FROM emp 
  GROUP BY deptno;

SELECT PLAN_TABLE_OUTPUT FROM TABLE (DBMS_XPLAN.DISPLAY());
```

此查询的 `EXPLAIN PLAN` 输出应与以下内容类似：

```
--------------------------------------------------------------------------------
|Id| Operation          | Name                     |Rows|Bytes|Cost(%CPU)|Time |
--------------------------------------------------------------------------------
|0| SELECT STATEMENT    |                          | 11 | 77 | 4 (25)| 00:00:01|
|1|  RESULT CACHE       |b06ppfz9pxzstbttpbqyqnfbmy|    |    |       |         |
|2|   HASH GROUP BY     |                          | 11 | 77 | 4 (25)| 00:00:01|
|3|    TABLE ACCESS FULL| EMP                      |107 | 749| 3 (0) | 00:00:01|
--------------------------------------------------------------------------------
```

在此 `EXPLAIN PLAN` 中，`ResultCache` 运算符由其 `CacheId` 标识，即 `b06ppfz9pxzstbttpbqyqnfbmy`。您现在可以使用此 `CacheId` 对 `V$RESULT_CACHE_OBJECTS` 视图运行查询。

#### 显示分区对象的计划：示例

使用 `EXPLAIN PLAN` 确定 Oracle Database 针对特定查询如何访问分区对象。

修剪后访问的分区显示在 `PARTITION START` 和 `PARTITION STOP` 列中。范围分区的行源名称是 `PARTITION RANGE`。对于哈希分区，行源名称是 `PARTITION HASH`。

如果某个连接表的计划表的 `DISTRIBUTION` 列包含 `PARTITION(KEY)`，则使用部分分区连接（partial partition-wise join）实现连接。如果某个连接表在其连接列上进行了分区并且该表已并行化，则可以进行部分分区连接。

如果在 `EXPLAIN PLAN` 输出中分区行源出现在连接行源之前，则使用完全分区连接（full partition-wise join）实现连接。只有当两个连接表在其各自的连接列上是等分区（equipartitioned）时，才可以进行完全分区连接。下面给出了几种分区类型的执行计划示例。

##### 使用 EXPLAIN PLAN 显示范围分区和哈希分区：示例

此示例通过使用 `emp_range` 表来说明修剪，该表按 `hire_date` 进行范围分区。

假设 Oracle Database 示例模式中的 `employees` 表和 `departments` 表存在。

```
CREATE TABLE emp_range 
PARTITION BY RANGE(hire_date) 
( 
  PARTITION emp_p1 VALUES LESS THAN (TO_DATE('1-JAN-1992','DD-MON-YYYY')),
  PARTITION emp_p2 VALUES LESS THAN (TO_DATE('1-JAN-1994','DD-MON-YYYY')),
  PARTITION emp_p3 VALUES LESS THAN (TO_DATE('1-JAN-1996','DD-MON-YYYY')),
  PARTITION emp_p4 VALUES LESS THAN (TO_DATE('1-JAN-1998','DD-MON-YYYY')),
  PARTITION emp_p5 VALUES LESS THAN (TO_DATE('1-JAN-2001','DD-MON-YYYY')) 
) 
AS SELECT * FROM employees;
```

对于第一个示例，请考虑以下语句：

```
EXPLAIN PLAN FOR 
  SELECT * FROM emp_range;
```

Oracle Database 显示与以下内容类似的结果：

```
--------------------------------------------------------------------
|Id| Operation           | Name      |Rows| Bytes|Cost|Pstart|Pstop|
--------------------------------------------------------------------
| 0| SELECT STATEMENT    |           |  105| 13965 | 2 |   |       |
| 1|  PARTITION RANGE ALL|           |  105| 13965 | 2 | 1 |     5 |
| 2|   TABLE ACCESS FULL | EMP_RANGE |  105| 13965 | 2 | 1 |     5 |
--------------------------------------------------------------------
```

数据库在表访问行源之上创建一个分区行源。它遍历要访问的分区集。在此示例中，分区迭代器覆盖所有分区（选项 `ALL`），因为没有使用谓词进行修剪。`PLAN_TABLE` 的 `PARTITION_START` 和 `PARTITION_STOP` 列显示访问从 1 到 5 的所有分区。

对于下一个示例，请考虑以下语句：

```
EXPLAIN PLAN FOR 
  SELECT * 
  FROM   emp_range 
  WHERE  hire_date >= TO_DATE('1-JAN-1996','DD-MON-YYYY');

-----------------------------------------------------------------------
| Id | Operation                | Name   |Rows|Bytes|Cost|Pstart|Pstop|
-----------------------------------------------------------------------
|  0 | SELECT STATEMENT         |         | 3 | 399 |   2 |     |     |
|  1 |  PARTITION RANGE ITERATOR|         | 3 | 399 |   2 |   4 |   5 |
| *2 |   TABLE ACCESS FULL      |EMP_RANGE| 3 | 399 |   2 |   4 |   5 |
-----------------------------------------------------------------------
```

在前面的示例中，分区行源从分区 4 迭代到 5，因为数据库使用 `hire_date` 上的谓词修剪了其他分区。

最后，请考虑以下语句：

```
EXPLAIN PLAN FOR 
  SELECT *
  FROM   emp_range
  WHERE  hire_date < TO_DATE('1-JAN-1992','DD-MON-YYYY'); 

-----------------------------------------------------------------------
| Id  | Operation            | Name      |Rows|Bytes|Cost|Pstart|Pstop|
-----------------------------------------------------------------------
|   0 | SELECT STATEMENT       |           |    1 |   133 | 2 |   |   |
|   1 |  PARTITION RANGE SINGLE|           |    1 |   133 | 2 | 1 | 1 |
|*  2 |   TABLE ACCESS FULL    | EMP_RANGE |    1 |   133 | 2 | 1 | 1 |
-----------------------------------------------------------------------
```

在前面的示例中，只访问分区 1，并且在编译时即可知道；因此，不需要分区行源。

> 注意：
> 
> Oracle Database 为哈希分区对象显示相同的信息，只是分区行源名称是 `PARTITION HASH` 而不是 `PARTITION RANGE`。此外，对于哈希分区，只能使用等值或 `IN` 列表谓词进行修剪。

##### 复合分区对象的修剪信息：示例

为了说明 Oracle Database 如何显示复合分区对象的修剪信息，请考虑表 `emp_comp`。它按 `hiredate` 进行范围分区，并按 `deptno` 进行哈希子分区。

```
CREATE TABLE emp_comp PARTITION BY RANGE(hire_date) 
      SUBPARTITION BY HASH(department_id) SUBPARTITIONS 3 
( 
PARTITION emp_p1 VALUES LESS THAN (TO_DATE('1-JAN-1992','DD-MON-YYYY')),
PARTITION emp_p2 VALUES LESS THAN (TO_DATE('1-JAN-1994','DD-MON-YYYY')),
PARTITION emp_p3 VALUES LESS THAN (TO_DATE('1-JAN-1996','DD-MON-YYYY')),
PARTITION emp_p4 VALUES LESS THAN (TO_DATE('1-JAN-1998','DD-MON-YYYY')),
PARTITION emp_p5 VALUES LESS THAN (TO_DATE('1-JAN-2001','DD-MON-YYYY')) 
) 
AS SELECT * FROM employees;
```

对于第一个示例，请考虑以下语句：

```
EXPLAIN PLAN FOR 
  SELECT * FROM emp_comp; 

-----------------------------------------------------------------------
|Id| Operation           | Name     | Rows  | Bytes |Cost|Pstart|Pstop|
-----------------------------------------------------------------------
| 0| SELECT STATEMENT    |          | 10120 |  1314K| 78 |    |       |
| 1|  PARTITION RANGE ALL|          | 10120 |  1314K| 78 |  1 |     5 |
| 2|   PARTITION HASH ALL|          | 10120 |  1314K| 78 |  1 |     3 |
| 3|    TABLE ACCESS FULL| EMP_COMP | 10120 |  1314K| 78 |  1 |    15 |
-----------------------------------------------------------------------
```

此示例显示 Oracle Database 访问复合对象的所有分区的所有子分区时的计划。数据库为此使用两个分区行源：一个范围分区行源用于遍历各个分区，一个哈希分区行源用于遍历每个被访问分区的各个子分区。

在以下示例中，范围分区行源从分区 1 迭代到 5，因为数据库不执行任何修剪。在每个分区内，哈希分区行源遍历当前分区的子分区 1 到 3。因此，表访问行源访问子分区 1 到 15。换句话说，数据库访问复合对象的所有子分区。
