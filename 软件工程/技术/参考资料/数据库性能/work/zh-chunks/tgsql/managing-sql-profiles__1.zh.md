## 删除 SQL 配置文件

您可以使用 `DROP_SQL_PROFILE` 过程删除 SQL 配置文件（SQL profile）。

假设

本节假定以下条件：

-   您要删除 `my_sql_profile`。
    
-   如果该名称不存在，您希望忽略所引发的错误。
    

要删除 SQL 配置文件：

1.  在 SQL\*Plus 或 SQL Developer 中，以具有必要权限的用户身份登录数据库。
    
2.  使用 `DBMS_SQLTUNE.DROP_SQL_PROFILE` 过程。
    
    以下示例删除名为 `my_sql_profile` 的配置文件：
    
    ```
    BEGIN
      DBMS_SQLTUNE.DROP_SQL_PROFILE ( 
        name => 'my_sql_profile' 
    );
    END;
    /
    ```
    

> 另请参阅：
> 
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68418)，了解 `DROP_SQL_PROFILE` 过程
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10257)，了解 `SQLTUNE_CATEGORY` 初始化参数

## 传输 SQL 配置文件

您可以将 SQL 配置文件从某个数据库的 `SYS` 模式导出到暂存表（staging table），然后从暂存表将其导入另一个数据库。您可以将 SQL 配置文件传输到同一版本或更高版本中创建的任何 Oracle 数据库。

[表 27-1](managing-sql-profiles.zh.md) 列出了用于管理 SQL 配置文件的主要过程和函数。

表 27-1 用于传输 SQL 配置文件的 API

| 过程或函数            | 说明                                                                 |
| --------------------- | -------------------------------------------------------------------- |
| `CREATE_STGTAB_SQLPROF` | 创建用于将 SQL 配置文件从一个系统复制到另一个系统的暂存表。          |
| `PACK_STGTAB_SQLPROF`   | 将配置文件数据从 `SYS` 模式移入暂存表。                               |
| `UNPACK_STGTAB_SQLPROF` | 使用存储在暂存表中的配置文件数据在本系统上创建配置文件。             |

下图展示了传输 SQL 配置文件的基本工作流程。

图 27-3 传输 SQL 配置文件

![alt=图 27-3 的说明如下](.img/tgsql_tgsql_vm_066.png)  
[“图 27-3 传输 SQL 配置文件”的说明](img_text/tgsql_vm_066.md)

假设

本教程假定以下条件：

-   您要将 `my_profile` 从生产数据库传输到测试数据库。
    
-   您要在 `dba1` 模式中创建暂存表。
    

要传输 SQL 配置文件：

1.  使用适当的权限将 SQL\*Plus 连接到数据库，然后使用 `CREATE_STGTAB_SQLPROF` 过程创建用于存放 SQL 配置文件的暂存表。
    
    以下示例在 `dba1` 模式中创建 `my_staging_table`：
    
    ```
    BEGIN
      DBMS_SQLTUNE.CREATE_STGTAB_SQLPROF ( 
        table_name  => 'my_staging_table'
    ,   schema_name => 'dba1' 
    );
    END;
    /
    ```
    
2.  使用 `PACK_STGTAB_SQLPROF` 过程将 SQL 配置文件导出到暂存表。
    
    以下示例使用 SQL 配置文件 `my_profile` 填充 `dba1.my_staging_table`：
    
    ```
    BEGIN
      DBMS_SQLTUNE.PACK_STGTAB_SQLPROF (  
        profile_name         => 'my_profile'
    ,   staging_table_name   => 'my_staging_table'
    ,   staging_schema_owner => 'dba1' 
    );
    END;
    /
    ```
    
3.  将暂存表移动到您计划解包 SQL 配置文件的数据库。
    
    使用您选择的实用程序移动该表。例如，使用 Oracle 数据泵（Data Pump）或数据库链接。
    
4.  在您计划导入 SQL 配置文件的数据库上，使用 `UNPACK_STGTAB_SQLPROF` 从暂存表解包 SQL 配置文件。
    
    以下示例说明如何解包暂存表中的 SQL 配置文件：
    
    ```
    BEGIN
      DBMS_SQLTUNE.UNPACK_STGTAB_SQLPROF(
         replace            => true
    ,    staging_table_name => 'my_staging_table'
    );
    END;
    /
    ```
    

> 另请参阅：
> 
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS220)，了解有关 `DBMS_SQLTUNE` 的完整参考信息
>     
> -   [Oracle Database 工具](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SUTIL100)，了解如何使用 Oracle 数据泵（Data Pump）
