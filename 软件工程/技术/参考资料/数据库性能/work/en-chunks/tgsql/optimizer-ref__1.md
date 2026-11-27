## DISTRIBUTION Column of PLAN\_TABLE

The `DISTRIBUTION` column indicates the method used to distribute rows from producer query servers to consumer query servers.

Table 7-3 Values of DISTRIBUTION Column of the PLAN\_TABLE

| DISTRIBUTION Text   | Description                                                                                                                                                                                                                                       |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PARTITION (ROWID)` | Maps rows to query servers based on the partitioning of a table or index using the rowid of the row to `UPDATE`/`DELETE`.                                                                                                                         |
| `PARTITION (KEY)`   | Maps rows to query servers based on the partitioning of a table or index using a set of columns. Used for partial partition-wise join, `PARALLEL INSERT`, `CREATE TABLE AS SELECT` of a partitioned table, and `CREATE PARTITIONED GLOBAL INDEX`. |
| `HASH`              | Maps rows to query servers using a hash function on the join key. Used for `PARALLEL JOIN` or `PARALLEL GROUP BY`.                                                                                                                                |
| `RANGE`             | Maps rows to query servers using ranges of the sort key. Used when the statement contains an `ORDER BY` clause.                                                                                                                                   |
| `ROUND-ROBIN`       | Randomly maps rows to query servers.                                                                                                                                                                                                              |
| `BROADCAST`         | Broadcasts the rows of the entire table to each query server. Used for a parallel join when one table is very small compared to the other.                                                                                                        |
| `QC (ORDER)`        | The QC consumes the input in order, from the first to the last query server. Used when the statement contains an `ORDER BY` clause.                                                                                                               |
| `QC (RANDOM)`       | The QC consumes the input randomly. Used when the statement does not have an `ORDER BY` clause.                                                                                                                                                   |
