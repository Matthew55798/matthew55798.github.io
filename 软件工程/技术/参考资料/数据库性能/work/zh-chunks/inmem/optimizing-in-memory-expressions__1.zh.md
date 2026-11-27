# 7.4 删除 IM 表达式

`DBMS_INMEMORY_ADMIN.IME_DROP_ALL_EXPRESSIONS` 过程（procedure）会删除数据库中所有的 `SYS_IME` 表达式虚拟列（expression virtual column）。`DBMS_INMEMORY.IME_DROP_EXPRESSIONS` 过程会从表中删除一组指定的 `SYS_IME` 虚拟列。

删除 `SYS_IME` 列的典型原因是空间和性能。一个表的 `SYS_IME` 列数量上限为 50，无论其属性是 `INMEMORY` 还是 `NO INMEMORY`。当某个表达到 50 个表达式的上限后，数据库将不再添加新的 `SYS_IME` 列。要为新的表达式腾出空间，您必须使用 `DBMS_INMEMORY.IME_DROP_EXPRESSIONS` 或 `DBMS_INMEMORY_ADMIN.IME_DROP_ALL_EXPRESSIONS` 过程手动删除 `SYS_IME` 列。

`IME_DROP_ALL_EXPRESSIONS` 过程会删除所有表中全部的 `SYS_IME` 列，无论这些表是否具有 `INMEMORY` 属性。实际上，该过程相当于一个全数据库范围的复位按钮。

使用 `IME_DROP_ALL_EXPRESSIONS` 会触发删除所有包含 `SYS_IME` 列的段的全部 IMEU（内存表达式单元，In-Memory Expression Unit）和 IMCU（内存压缩单元，In-Memory Compression Unit）。例如，如果 50 个已填充的表各有一个 `SYS_IME` 列，那么 `IME_DROP_ALL_EXPRESSIONS` 会将这 50 个表全部从 IM 列存储中移除。要再次填充（populate）这些段，您必须使用 `DBMS_INMEMORY.POPULATE` 过程或执行全表扫描。

前提条件（Prerequisites）

要删除 IM 表达式，必须满足以下条件：

-   `INMEMORY_EXPRESSIONS_USAGE` 初始化参数设置为 `DISABLE` 以外的值。
    
-   `INMEMORY_SIZE` 初始化参数设置为非零值。
    
-   `COMPATIBLE` 初始化参数设置为 12.2.0 或更高版本。
    

要删除 IM 表达式：

1.  在 SQL\*Plus 或 SQL Developer 中，以拥有必要权限的用户身份登录数据库。
    
2.  执行 `DBMS_INMEMORY_ADMIN.IME_DROP_ALL_EXPRESSIONS` 或 `DBMS_INMEMORY.IME_DROP_EXPRESSIONS`。
    
    如果执行 `IME_DROP_EXPRESSIONS`，请指定以下参数：
    
    -   `schema_name` — 包含内存表（In-Memory table）的模式的名称
        
    -   `table_name` — 内存表的名称
        
    -   `column_name` — `SYS_IME` 列的名称。默认情况下，此值为 null，表示该表中的所有 `SYS_IME` 列。
        

示例 7-5 删除表中的所有 IM 表达式

此示例删除 `hr.employees` 表中的所有 IM 表达式：

```
EXEC DBMS_INMEMORY.IME_DROP_EXPRESSIONS('hr', 'employees');
```

> 另请参阅：
> 
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-9B926459-CA8A-4843-B9A1-4DE6F630EB45)（Oracle 数据库参考），以了解有关 `INMEMORY_EXPRESSIONS_USAGE` 初始化参数的更多信息
>     
> -   Oracle Database PL/SQL 包和类型参考（Oracle Database PL/SQL Packages and Types Reference），以了解有关 [`DBMS_INMEMORY.IME_DROP_EXPRESSIONS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ARPLS-GUID-F6699783-90CD-4411-AD54-1DADBD8E2BFD) 和 [`DBMS_INMEMORY_ADMIN.IME_DROP_ALL_EXPRESSIONS`](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=ARPLS-GUID-68438F17-9806-418A-B92A-E029284D3D73) 的更多信息
>     
> -   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-44900E64-09C8-40AD-BC7A-A59DC70E0EDA)（Oracle 数据库参考），以了解有关 `DBA_IM_EXPRESSIONS` 数据字典视图的更多信息
