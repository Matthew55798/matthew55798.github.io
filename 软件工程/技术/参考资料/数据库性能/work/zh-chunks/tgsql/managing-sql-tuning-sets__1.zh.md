### 使用 DBMS\_SQLTUNE 传输 SQL 调优集（SQL Tuning Set）

您可以使用 `DBMS_SQLTUNE` 或 `DBMS_SQLSET` 包中的三个子程序来传输 SQL 调优集。

下表描述了与传输 SQL 调优集相关的过程。

表 24-6 传输 SQL 调优集的过程

| DBMS\_SQLTUNE 过程 | 等效的 DBMS\_SQLSET 过程 | 说明                                                     |
| ----------------------- | --------------------------------- | --------------------------------------------------------------- |
| `CREATE_STGTAB_SQLSET`  | `CREATE_STGTAB`                   | 创建中转表（staging table）以保存导出的 SQL 调优集     |
| `PACK_STGTAB_SQLSET`    | `PACK_STGTAB`                     | 使用 SQL 调优集填充中转表                   |
| `UNPACK_STGTAB_SQLSET`  | `UNPACK_STGTAB`                   | 将 SQL 调优集从中转表复制到数据库 |

前提假设

本教程假定以下内容：

-   一个包含性能退化 SQL 的 STS 位于当前版本创建的生产数据库中。
    
-   您在 Oracle Database 11g 第 2 版（11.2）创建的远程测试数据库上运行 SQL 性能分析器（SQL Performance Analyzer）试验。
    
-   您希望将 STS 从生产数据库复制到测试数据库，并调优 SQL 性能分析器试验中的性能退化。
    
-   您希望使用 Oracle 数据泵（Data Pump）在数据库主机之间传输 SQL 调优集。
    
-   您使用 `DBMS_SQLTUNE` 而不是 `DBMS_SQLSET`。
    

要传输 STS：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有管理权限的用户身份登录数据库。
    
2.  使用 `CREATE_STGTAB_SQLSET` 过程创建中转表以保存导出的 SQL 调优集。
    
    以下示例在 `dba1` 模式中创建 `my_11g_staging_table`，并将中转表的格式指定为 11.2：
    
    ```
    BEGIN
      DBMS_SQLTUNE.CREATE_STGTAB_SQLSET ( 
        table_name  => 'my_10g_staging_table'
    ,   schema_name => 'dba1'
    ,   db_version  => DBMS_SQLTUNE.STS_STGTAB_11_2_VERSION 
    );
    END;
    /
    ```
    
3.  使用 `PACK_STGTAB_SQLSET` 过程将 SQL 调优集填充到中转表中。
    
    以下示例使用由 `hr` 拥有的 STS `my_sts` 填充 `dba1.my_11g_staging_table`：
    
    ```
    BEGIN
      DBMS_SQLTUNE.PACK_STGTAB_SQLSET (      
        sqlset_name         => 'sqlt_wkld_sts'
    ,   sqlset_owner        => 'sh'
    ,   staging_table_name  => 'my_11g_staging_table'
    ,   staging_schema_owner => 'dba1'
    ,   db_version          => DBMS_SQLTUNE.STS_STGTAB_11_2_VERSION 
    );
    END;
    /
    ```
    
4.  如有必要，请按照“[CON\_DBID 值不同时传输 SQL 调优集的基本步骤](managing-sql-tuning-sets.zh.md)”中的说明，重新映射 STS 中语句的容器 ID 值。
    
5.  使用 Oracle 数据泵导出中转表的内容。
    
    例如，在操作系统提示符下运行 `expdp` 命令：
    
    ```
    expdp dba1 DIRECTORY=dpump_dir1 DUMPFILE=sts.dmp TABLES=my_11g_staging_table
    ```
    
6.  将转储文件传输到测试数据库主机。
    
7.  以管理员身份登录测试主机，然后使用 Oracle 数据泵导入中转表的内容。
    
    例如，在操作系统提示符下运行 `impdp` 命令：
    
    ```
    impdp dba1 DIRECTORY=dpump_dir1 DUMPFILE=sts.dmp TABLES=my_11g_staging_table
    ```
    
8.  在测试数据库上执行 `UNPACK_STGTAB_SQLSET` 过程，将 SQL 调优集从中转表复制到数据库。
    
    以下示例演示如何解包 SQL 调优集：
    
    ```
    BEGIN
      DBMS_SQLTUNE.UNPACK_STGTAB_SQLSET (
        sqlset_name        => '%'
    ,   replace            => true
    ,   staging_table_name => 'my_11g_staging_table');
    END;
    /
    ```
    

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68412) 以了解更多关于 `DBMS_SQLTUNE.UNPACK_STGTAB_SQLSET` 的信息

## 使用 DROP\_SQLSET 删除 SQL 调优集

要从数据库删除 STS，请使用 `DBMS_SQLTUNE` 或 `DBMS_SQLSET` 包中的 `DROP_SQLSET` 过程。

先决条件

确保当前没有任何调优任务（tuning task）正在使用要删除的 STS。如果现有调优任务正在使用此 STS，请先删除该任务，再删除 STS。否则，数据库将发出 `ORA-13757` 错误。

前提假设

本教程假定以下内容：

-   您希望删除名为 `SQLT_WKLD_STS` 的 STS。
    
-   您使用 `DBMS_SQLSET` 而不是 `DBMS_SQLTUNE`。
    

要删除 STS：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  使用 `DBMS_SQLSET.DROP_SQLSET` 过程。
    
    例如，执行以下 PL/SQL 程序：
    
    ```
    BEGIN
      DBMS_SQLSET.DROP_SQLSET( sqlset_name => 'SQLT_WKLD_STS' );
    END;
    /
    ```
    
3.  可选：确认 STS 已被删除。
    
    以下示例统计当前用户拥有的名为 `SQLT_WKLD_STS` 的 SQL 调优集的数量（包含示例输出）：
    
    ```
    SELECT COUNT(*) 
    FROM   USER_SQLSET 
    WHERE  NAME = 'SQLT_WKLD_STS';
    
      COUNT(*)
    ----------
             0
    ```
    

> 另请参阅：
> 
> [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68420) 以了解 `DBMS_SQLSET` 中的 STS 过程
