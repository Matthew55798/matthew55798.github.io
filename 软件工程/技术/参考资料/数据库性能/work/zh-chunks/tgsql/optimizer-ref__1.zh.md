## PLAN\_TABLE 的 DISTRIBUTION 列

`DISTRIBUTION` 列用于指示将行从生产者查询服务器分发到消费者查询服务器所采用的方法。

表 7-3 PLAN\_TABLE 的 DISTRIBUTION 列的值

| DISTRIBUTION 文本 | 说明                                                                                                                                                                                                                                     |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PARTITION (ROWID)` | 使用待 `UPDATE`/`DELETE` 行的 rowid，根据表或索引的分区将行映射到查询服务器。                                                                                                                                                          |
| `PARTITION (KEY)`   | 使用一组列，根据表或索引的分区将行映射到查询服务器。用于部分分区级连接（partial partition-wise join）、`PARALLEL INSERT`、分区表的 `CREATE TABLE AS SELECT` 以及 `CREATE PARTITIONED GLOBAL INDEX`。                                      |
| `HASH`              | 使用连接键上的哈希函数将行映射到查询服务器。用于 `PARALLEL JOIN` 或 `PARALLEL GROUP BY`。                                                                                                                                               |
| `RANGE`             | 使用排序键的范围将行映射到查询服务器。当语句包含 `ORDER BY` 子句时使用。                                                                                                                                                               |
| `ROUND-ROBIN`       | 将行随机映射到查询服务器。                                                                                                                                                                                                               |
| `BROADCAST`         | 将整个表的行广播到每个查询服务器。当一个表远小于另一个表时，用于并行连接。                                                                                                                                                             |
| `QC (ORDER)`        | QC（查询协调器）按顺序从第一个查询服务器到最后一个查询服务器消费输入。当语句包含 `ORDER BY` 子句时使用。                                                                                                                               |
| `QC (RANDOM)`       | QC（查询协调器）随机消费输入。当语句不包含 `ORDER BY` 子句时使用。                                                                                                                                                                     |
