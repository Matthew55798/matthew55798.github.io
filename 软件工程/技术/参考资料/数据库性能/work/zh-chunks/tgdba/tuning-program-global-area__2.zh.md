## 使用资源管理器（Resource Manager）调整程序全局区的大小

您可以使用 Oracle Database 资源管理器（Resource Manager）的 `DBMS_RESOURCE_MANAGER.CREATE_PLAN_DIRECTIVE` 过程的 `SESSION_PGA_LIMIT` 参数，为特定消费者组（consumer group）中的每个会话设置可分配 PGA 内存的绝对上限。如果某个会话超过其消费者组所设置的 PGA 内存限制，则该会话将以 `ORA-10260` 错误消息终止。

> 另请参阅：
> 
> -   Oracle Database 管理指南（Oracle Database Administration Guide）中的主题：
>     
>     -   ["程序全局区（PGA）"](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN-GUID-6D549CB5-9AEB-43F2-9901-0092C7B76115) 提供有关限制消费者组中每个会话 PGA 内存的更多信息。
>         
>     -   ["创建资源计划指令"](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN-GUID-3BDCC024-22DD-479D-A7C3-92E7145C854F) 提供有关使用 `DBMS_RESOURCE_MANAGER.CREATE_PLAN_DIRECTIVE` 过程创建资源计划指令的更多信息。
>         
> -   [Oracle Database PL/SQL 包和类型参考（Oracle Database PL/SQL Packages and Types Reference）](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ARPLS-GUID-8EC6C735-338D-46D4-B346-AD16D0622B30) 提供 `DBMS_RESOURCE_MANAGER.CREATE_PLAN_DIRECTIVE` 过程的语法。
