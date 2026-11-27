## 限制用户会话的内存使用

要限制每个客户端会话从 SGA 使用的内存，请使用 `PRIVATE_SGA` 设置资源限制。

`PRIVATE_SGA` 定义会话从 SGA 使用的内存字节数。不过，该参数很少使用，因为大多数 DBA 不会按用户限制 SGA 消耗。

> 另请参阅：
> 
> 有关设置 `PRIVATE_SGA` 资源限制的信息，请参阅 [Oracle Database SQL Language Reference](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=SQLRF00814)

## 使用三层连接减少内存使用

如果连接用户数量较多，可考虑通过实施三层连接来减少内存使用。使用事务处理（TP）监视器仅适用于纯事务模型，因为锁和未提交的 DML（数据操作语言）操作无法在调用之间保持。

使用共享服务器环境：

-   与 TP 监视器相比，对应用程序设计的限制要少得多。

-   通过使用户共享服务器池，大幅减少操作系统进程数量和上下文切换。

-   尽管共享服务器模式会使用更多 SGA，但能显著降低总体内存使用量。
