## 2.5.2 SIMD 与 Oracle 数值

对于使用 `QUERY LOW` 压缩的表，`NUMBER` 列使用一种优化格式进行编码，该格式可在硬件中实现原生计算。

SIMD 向量处理使简单的聚合、`GROUP BY` 聚合和算术运算能够显著受益。性能提升取决于聚合在算术计算上花费的时间。某些聚合的性能提升最多可达 9 倍。

> 另请参阅：
> 
> -   "[优化内存中算术运算](optimizing-in-memory-aggregation.zh.md)"
>     
> -   [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=SQLRF-GUID-9401BC04-81C4-4CD5-99E7-C5E25C83F608)

## 2.5.3 SIMD 与 Exadata 智能闪存缓存

除了以混合列式压缩（Hybrid Columnar Compression）格式存储数据之外，Exadata 智能闪存缓存还可以纯列式格式存储数据。

Exadata 智能扫描（Smart Scan）支持 SIMD 谓词。其优势在于，内存列存储（In-Memory）的性能可以从 DRAM 存储扩展到二级存储。

默认情况下，Exadata 智能闪存缓存使用 `MEMCOMPRESS FOR CAPACITY LOW` 级别压缩数据。若要更改压缩级别或完全禁用列式格式，请使用 `ALTER TABLE ... NO CELLMEMORY` 语句。

> 另请参阅：
> 
> -   "[Exadata 闪存缓存的内存列存储支持](intro-to-in-memory-column-store.zh.md)"
>     
> -   [Oracle Exadata 数据库机系统概述](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=DBMSO-GUID-D3F05A21-F1A8-48D0-AC3C-88AF3D725DCD)
