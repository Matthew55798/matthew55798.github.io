### 数据库何时对数据进行采样

从 Oracle Database 12c 开始，优化器（optimizer）会自动决定动态统计信息（dynamic statistics）是否有用，以及为所有 SQL 语句使用多大的样本大小（sample size）。

> 注：
> 
> 在早期版本中，动态统计信息（dynamic statistics）被称为动态采样（dynamic sampling）。

决定是否使用动态统计信息（dynamic statistics）的主要因素，是现有统计信息是否足以生成最优计划（optimal plan）。如果统计信息不足，则优化器（optimizer）会使用动态统计信息。

当 `OPTIMIZER_DYNAMIC_SAMPLING` 初始化参数未设置为 `0` 时，自动动态统计信息（automatic dynamic statistics）处于启用状态。默认情况下，[动态统计信息级别](glossary.zh.md)设置为 `2`。

通常，优化器（optimizer）使用默认统计信息而非动态统计信息来计算在表、索引和列上进行优化时所需的统计信息。优化器（optimizer）会根据以下几个因素决定是否使用动态统计信息：

-   该 SQL 语句使用并行执行（parallel execution）。
    
-   存在 SQL 计划指令（SQL plan directive）。
    

下图说明了收集动态统计信息的过程。

图 10-2 动态统计信息

![alt=以下为图 10-2 的说明](.img/tgsql_tgsql_vm_018.png)  
[“图 10-2 动态统计信息”的说明](img_text/tgsql_vm_018.zh.md)

如[图 10-2](optimizer-statistics-concepts.zh.md)所示，优化器（optimizer）在以下情况下会自动收集动态统计信息：

-   缺少统计信息
    
    当查询中的表没有统计信息时，优化器（optimizer）会在优化之前收集这些表的基本统计信息。统计信息可能缺失，是因为应用程序创建了新对象后没有随后调用 `DBMS_STATS` 来收集统计信息，或者因为在收集统计信息之前，统计信息已被锁定在某个对象上。
    
    在这种情况下，统计信息的质量或完整性不如使用 `DBMS_STATS` 包收集的统计信息。之所以做这种取舍，是为了限制对语句编译时间的影响。
    
-   统计信息不足
    
    只要优化器（optimizer）在估计谓词（过滤谓词或连接谓词）或 `GROUP BY` 子句的选择率（selectivity）时，没有考虑列之间的相关性、列数据分布中的偏斜、表达式上的统计信息等因素，统计信息就可能不足。
    
    扩展统计信息（extended statistics）可帮助优化器（optimizer）为复杂的谓词表达式获得准确的高质量基数（cardinality）估计。优化器（optimizer）可以使用动态统计信息来弥补扩展统计信息的不足，或者用于无法使用扩展统计信息的情况，例如非等值谓词。
    

> 注：
> 
> 对于包含 `AS OF` 子句的查询，数据库不使用动态统计信息。

> 另请参阅：
> 
> -   “[配置动态统计信息选项](options-for-optimizer-statistics-gathering.zh.md)”
>     
> -   “[关于列组统计信息](managing-extended-statistics.zh.md)”
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10140) 以了解 `OPTIMIZER_DYNAMIC_SAMPLING` 初始化参数

### 数据库如何对数据进行采样

在优化开始时，当决定某个表是否为动态统计信息的候选项时，优化器（optimizer）会检查该表上是否存在持久的 SQL 计划指令（SQL plan directive）。

对于每条指令，优化器（optimizer）都会注册一个统计表达式（statistics expression），优化器（optimizer）在确定涉及该表的谓词的基数（cardinality）时会计算该表达式。如[图 10-2](optimizer-statistics-concepts.zh.md)所示，数据库会发出递归 SQL（recursive SQL）语句，以扫描表块的一小部分随机样本。数据库会应用相关的单表谓词和连接来估计谓词基数（cardinality）。

数据库会将动态统计信息的结果作为可共享的统计信息（sharable statistics）持久保存。在 SQL 编译（SQL compilation）期间，数据库可以在同一查询的重新编译之间共享这些结果。对于具有相同模式的查询，数据库也可以重用这些结果。

> 另请参阅：
> 
> -   “[配置动态统计信息选项](options-for-optimizer-statistics-gathering.zh.md)”以了解如何设置动态统计信息级别
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10140) 以了解 `OPTIMIZER_DYNAMIC_SAMPLING` 初始化参数的详细信息
