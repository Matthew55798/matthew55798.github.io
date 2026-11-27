## 连接优化（Join Optimizations）

连接优化使连接操作更加高效。

### 布隆过滤器（Bloom Filters）

**布隆过滤器（Bloom filter）**以其发明者 Burton Bloom 的名字命名，是一种用于测试集合成员资格的低内存数据结构。

布隆过滤器能正确判断元素不在集合中，但也可能错误地判断元素在集合中。因此，不可能出现假阴性（false negative），但可能出现假阳性（false positive）。

#### 布隆过滤器的用途

布隆过滤器测试一个值集合，以确定这些值是否是另一个集合的成员。

例如，一个集合是 (10,20,30,40)，第二个集合是 (10,30,60,70)。布隆过滤器可以确定 60 和 70 必定被排除在第一个集合之外，而 10 和 30 可能是其成员。当存储过滤器所需的内存量相对于数据集中的数据量较小，且大多数数据预计无法通过成员资格测试时，布隆过滤器尤为有用。

Oracle Database 将布隆过滤器用于多种特定目标，包括以下方面：

-   减少并行查询中传输给从属进程（slave process）的数据量，尤其是在数据库因行不满足连接条件而丢弃大部分行时
    
-   在连接中构建分区访问列表时消除不需要的分区，即分区修剪（partition pruning）
    
-   测试数据是否存在于服务器结果缓存（server result cache）中，从而避免磁盘读取
    
-   在 Exadata 存储单元（cell）中过滤成员，尤其是在星型模式（star schema）中连接大型事实表（fact table）和小型维度表（dimension table）时
    

布隆过滤器可同时用于并行处理和串行处理中。

#### 布隆过滤器的工作原理

布隆过滤器使用位数组（bit array）来指示集合的包含关系。

例如，数组中的 8 个元素（此示例中使用的任意数字）初始设置为 `0`：

```
e1 e2 e3 e4 e5 e6 e7 e8
 0  0  0  0  0  0  0  0
```

该数组表示一个集合。为了在此数组中表示输入值 i，对 i 应用三个独立的哈希函数（三个是任意选择的），每个函数生成一个介于 `1` 和 `8` 之间的哈希值：

```
f1(i) = h1
f2(i) = h2
f3(i) = h3
```

例如，要将值 `17` 存储在此数组中，哈希函数将 i 设置为 `17`，然后返回以下哈希值：

```
f1(17) = 5
f2(17) = 3
f3(17) = 5
```

在前面的示例中，两个哈希函数恰好返回了相同的值 `5`，这称为哈希冲突（hash collision）。由于不同的哈希值为 `5` 和 `3`，因此数组中的第 5 个和第 3 个元素被设置为 `1`：

```
e1 e2 e3 e4 e5 e6 e7 e8
 0  0  1  0  1  0  0  0
```

测试 `17` 是否为集合成员则逆转此过程。要测试集合是否排除值 `17`，元素 `3` 或元素 `5` 中必须有一个包含 `0`。如果任一元素中存在 `0`，则集合不可能包含 `17`。因此不可能出现假阴性。

要测试集合是否包含 `17`，元素 `3` 和元素 `5` 必须都包含 `1` 值。然而，如果测试显示两个元素都为 `1`，则集合仍有可能不包含 `17`。因此可能出现假阳性。例如，以下数组可能表示值 `22`，它在元素 `3` 和元素 `5` 上也都为 `1`：

```
e1 e2 e3 e4 e5 e6 e7 e8
 1  0  1  0  1  0  0  0
```

#### 布隆过滤器控制

优化器（optimizer）自动决定是否使用布隆过滤器。

若要覆盖优化器的决策，请使用提示（hint）`PX_JOIN_FILTER` 和 `NO_PX_JOIN_FILTER`。

> 另请参阅：
> 
> [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF50585)以了解有关布隆过滤器提示的更多信息

#### 布隆过滤器元数据

`V$` 视图中包含有关布隆过滤器的元数据。

您可以查询以下视图：

-   `V$SQL_JOIN_FILTER`
    
    该视图显示活动布隆过滤器过滤掉的行数（`FILTERED` 列）和测试的行数（`PROBED` 列）。
    
-   `V$PQ_TQSTAT`
    
    该视图显示在执行树的每个阶段中通过每个并行执行服务器（parallel execution server）处理的行数。您可以使用它来监视布隆过滤器在多大程度上减少了并行进程之间的数据传输。
    

在执行计划（execution plan）中，布隆过滤器由 `Operation` 列中的关键字 `JOIN FILTER` 和 `Name` 列中的前缀 `:BF` 表示，如下面计划片段中的第 9 步所示：

```
---------------------------------------------------------------------------
| Id  | Operation                 | Name     |    TQ  |IN-OUT| PQ Distrib |
---------------------------------------------------------------------------
...
|   9 |      JOIN FILTER CREATE   | :BF0000  |  Q1,03 | PCWP |            |
```

在计划的 `Predicate Information` 部分中，包含以字符串 `SYS_OP_BLOOM_FILTER` 开头的函数的过滤器表示使用了布隆过滤器。

#### 布隆过滤器：示例场景

在此示例中，并行查询将 `sales` 事实表与 `products` 和 `times` 维度表连接，并按财周（fiscal week）`18` 进行过滤。

```
SELECT /*+ parallel(s) */ p.prod_name, s.quantity_sold
FROM   sh.sales s, sh.products p, sh.times t 
WHERE  s.prod_id = p.prod_id
AND    s.time_id = t.time_id
AND    t.fiscal_week_number = 18;
```

查询 `DBMS_XPLAN.DISPLAY_CURSOR` 会提供以下输出：

```
SELECT * FROM
  TABLE(DBMS_XPLAN.DISPLAY_CURSOR(format => 'BASIC,+PARALLEL,+PREDICATE'));

EXPLAINED SQL STATEMENT:
------------------------
SELECT /*+ parallel(s) */ p.prod_name, s.quantity_sold FROM sh.sales s,
sh.products p, sh.times t WHERE s.prod_id = p.prod_id AND s.time_id =
t.time_id AND t.fiscal_week_number = 18
 
Plan hash value: 1183628457
 
---------------------------------------------------------------------------
| Id | Operation                  | Name     |    TQ  |IN-OUT| PQ Distrib |
---------------------------------------------------------------------------
|  0 | SELECT STATEMENT           |          |        |      |            |
|  1 |  PX COORDINATOR            |          |        |      |            |
|  2 |   PX SEND QC (RANDOM)      | :TQ10003 |  Q1,03 | P->S | QC (RAND)  |
|* 3 |    HASH JOIN BUFFERED      |          |  Q1,03 | PCWP |            |
|  4 |     PX RECEIVE             |          |  Q1,03 | PCWP |            |
|  5 |      PX SEND BROADCAST     | :TQ10001 |  Q1,01 | S->P | BROADCAST  |
|  6 |       PX SELECTOR          |          |  Q1,01 | SCWC |            |
|  7 |        TABLE ACCESS FULL   | PRODUCTS |  Q1,01 | SCWP |            |
|* 8 |     HASH JOIN              |          |  Q1,03 | PCWP |            |
|  9 |      JOIN FILTER CREATE    | :BF0000  |  Q1,03 | PCWP |            |
| 10 |       BUFFER SORT          |          |  Q1,03 | PCWC |            |
| 11 |        PX RECEIVE          |          |  Q1,03 | PCWP |            |
| 12 |         PX SEND HYBRID HASH| :TQ10000 |        | S->P | HYBRID HASH|
|*13 |          TABLE ACCESS FULL | TIMES    |        |      |            |
| 14 |      PX RECEIVE            |          |  Q1,03 | PCWP |            |
| 15 |       PX SEND HYBRID HASH  | :TQ10002 |  Q1,02 | P->P | HYBRID HASH|
| 16 |        JOIN FILTER USE     | :BF0000  |  Q1,02 | PCWP |            |
| 17 |         PX BLOCK ITERATOR  |          |  Q1,02 | PCWC |            |
|*18 |          TABLE ACCESS FULL | SALES    |  Q1,02 | PCWP |            |
---------------------------------------------------------------------------
 
Predicate Information (identified by operation id):
---------------------------------------------------
 
   3 - access("S"."PROD_ID"="P"."PROD_ID")
   8 - access("S"."TIME_ID"="T"."TIME_ID")
  13 - filter("T"."FISCAL_WEEK_NUMBER"=18)
  18 - access(:Z>=:Z AND :Z<=:Z)
       filter(SYS_OP_BLOOM_FILTER(:BF0000,"S"."TIME_ID"))
```

单个服务器进程扫描 `times` 表（第 13 步），然后使用混合哈希（hybrid hash）分布方法将行发送到并行执行服务器（第 12 步）。集合 `Q1,03` 中的进程创建布隆过滤器（第 9 步）。集合 `Q1,02` 中的进程并行扫描 `sales`（第 18 步），然后在将行通过混合哈希分布发送到集合 `Q1,03`（第 15 步）之前，使用布隆过滤器丢弃 `sales` 中的行（第 16 步）。集合 `Q1,03` 中的进程将 `times` 的行与过滤后的 `sales` 行进行哈希连接（第 8 步）。集合 `Q1,01` 中的进程扫描 `products`（第 7 步），然后将行发送到 `Q1,03`（第 5 步）。最后，`Q1,03` 中的进程将 `products` 的行与上一个哈希连接生成的行进行连接（第 3 步）。

下图说明了基本过程。

图 9-8 布隆过滤器

![alt=图 9-8 的说明如下](.img/tgsql_tgsql_vm_082.png)  
[“图 9-8 布隆过滤器”的说明](img_text/tgsql_vm_082.zh.md)

### 分区连接（Partition-Wise Joins）

**分区连接（partition-wise join）**是一种优化，它将两个表（其中一个表必须按连接键（join key）分区）之间的大型连接划分为多个较小的连接。

分区连接分为以下两种：

-   全分区连接（full partition-wise join）
    
    两个表必须按各自的连接键等分区（equipartitioned），或使用引用分区（reference partitioning）（即通过引用约束（referential constraint）相关联）。数据库将一个大型连接划分为多个较小的连接，这些较小连接分别在来自两个被连接表的两个分区之间进行。
    
-   部分分区连接（partial partition-wise join）
    
    只有一个表按连接键分区。另一个表可以分区，也可以不分区。
    

> 另请参阅：
> 
> [Oracle Database VLDB 和分区指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=VLDBG00402)详细说明了分区连接

#### 分区连接的用途

当连接并行执行时，分区连接通过最大限度地减少并行执行服务器之间交换的数据量来缩短查询响应时间。

此技术可显著缩短响应时间，并提高 CPU 和内存的利用率。在 Oracle 真实应用集群（Oracle RAC）环境中，分区连接还可避免或至少限制互连（interconnect）上的数据流量，这是大规模连接操作实现良好可扩展性（scalability）的关键。

#### 分区连接的工作原理

当数据库在不使用分区连接的情况下串行连接两个分区表时，由单个服务器进程执行连接。

在下面的图示中，该连接不是分区连接，因为服务器进程将表 `t1` 的每个分区与表 `t2` 的每个分区进行连接。

图 9-9 非分区连接

![alt=图 9-9 的说明如下](.img/tgsql_tgsql_vm_085.png)  
[“图 9-9 非分区连接”的说明](img_text/tgsql_vm_085.zh.md)

##### 全分区连接的工作原理

数据库可以串行或并行执行全分区连接。

下图显示了并行执行的全分区连接。在这种情况下，并行粒度（granule of parallelism）是一个分区。每个并行执行服务器成对连接分区。例如，第一个并行执行服务器将 `t1` 的第一个分区与 `t2` 的第一个分区进行连接。然后，并行执行协调器（parallel execution coordinator）组装结果。

图 9-10 并行全分区连接

![alt=图 9-10 的说明如下](.img/tgsql_tgsql_vm_084.png)  
[“图 9-10 并行全分区连接”的说明](img_text/tgsql_vm_084.zh.md)

全分区连接还可以将分区与子分区（subpartition）进行连接，这在两个表使用不同分区方法时非常有用。例如，`customers` 按哈希（hash）分区，而 `sales` 按范围（range）分区。如果按哈希对 `sales` 进行子分区，则数据库可以在 `customers` 的哈希分区与 `sales` 的哈希子分区之间执行全分区连接。

在执行计划中，连接之前出现分区操作即表示存在全分区连接，如下面的片段所示：

```
|   8 |         PX PARTITION HASH ALL|
|*  9 |          HASH JOIN           |
```

> 另请参阅：
> 
> [Oracle Database VLDB 和分区指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=VLDBG1241)详细说明了全分区连接，并包含多个示例

##### 部分分区连接的工作原理

部分分区连接与全分区连接不同，必须并行执行。

下图显示了已分区的 `t1` 与未分区的 `t2` 之间的部分分区连接。

图 9-11 部分分区连接

![alt=图 9-11 的说明如下](.img/tgsql_tgsql_vm_083.png)  
[“图 9-11 部分分区连接”的说明](img_text/tgsql_vm_083.zh.md)

由于 `t2` 未分区，一组并行执行服务器必须根据需要从 `t2` 生成分区。然后，另一组并行执行服务器将 `t1` 的分区与动态生成的分区进行连接。并行执行协调器组装结果。

在执行计划中，操作 `PX SEND PARTITION (KEY)` 表示部分分区连接，如下面的片段所示：

```
|  11 |            PX SEND PARTITION (KEY)    |
```

> 另请参阅：
> 
> [Oracle Database VLDB 和分区指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=VLDBG1247)详细说明了全分区连接，并包含多个示例

### 内存连接组（In-Memory Join Groups）

连接组（join group）是用户创建的对象，它列出两个或更多可以进行有意义连接的列。

在某些查询中，连接组可消除解压列值和计算列值哈希所带来的性能开销。连接组需要内存列存储（In-Memory Column Store，即 IM 列存储）。

> 另请参阅：
> 
> [Oracle Database 内存指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=INMEM-GUID-3E5491C4-B345-4A8E-8B1B-8DC150C8A797)以了解如何使用连接组优化内存查询
