### SQL 计划历史

**SQL 计划历史（SQL plan history）** 是所捕获的 SQL 执行计划（execution plan）的集合。历史中既包含 SQL 计划基线（SQL plan baseline），也包含未接受的计划（unaccepted plan）。

在 SQL 计划管理（SQL plan management）中，数据库会为现有的 SQL 计划基线检测新的 SQL 执行计划，并将新计划记录到历史中，以便对其进行演进（验证）。演进由数据库自动发起，或由 DBA 手动发起。

从 Oracle Database 12c 开始，SQL 管理库（SMB）会在 SQL 计划历史中存储所有 SQL 语句的执行计划。`DBMS_XPLAN.DISPLAY_SQL_PLAN_BASELINE` 函数从 SMB 中获取并显示计划。对于 Oracle Database 12c 之前创建的计划，由于 SMB 未存储该计划，该函数必须编译 SQL 语句并生成计划。

> 另请参阅：
>
> -   "[在 SQL 计划基线中显示计划](managing-sql-plan-baselines.zh.md)"
>
> -   参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS70138)，了解 `DBMS_XPLAN.DISPLAY_SQL_PLAN_BASELINE` 函数

#### 已启用计划

已启用计划（enabled plan）是指优化器（optimizer）可以使用（eligible）的计划。

当计划以 `enabled` 参数设置为 `YES`（默认值）载入时，数据库会自动将所产生的 SQL 计划基线标记为已启用，即使这些计划是未接受的。您可以手动将已启用计划更改为[已禁用计划](glossary.zh.md)，这意味着即使该计划已被接受，优化器也无法再使用它。

#### 已接受计划

已接受计划（accepted plan）是指位于某条 SQL 语句的 SQL 计划基线中、因而可供优化器使用的计划。已接受计划包含一组提示（hint）、计划哈希值（plan hash value）以及其他与计划相关的信息。

某条语句的 SQL 计划历史包含所有计划，包括已接受和未接受的计划。在优化器生成计划基线中的第一个已接受计划之后，每一个后续的[未接受计划](glossary.zh.md)都会被添加到计划历史中，等待验证，但不会进入 SQL 计划基线。

#### 固定计划

固定计划（fixed plan）是指被标记为首选（preferred）的已接受计划，因此优化器只考虑基线中的固定计划。固定计划会影响优化器的计划选择过程。

假设某条语句的 SQL 计划基线中存在三个计划。您希望优化器只对其中两个计划给予优先处理。如下图所示，您将这两个计划标记为固定，这样优化器就只会从这两个计划中选择最佳计划，而忽略其他计划。

图 28-6 固定计划

![alt=图 28-6 的说明如下](.img/tgsql_tgsql_vm_008.png)  
[“图 28-6 固定计划”的说明](img_text/tgsql_vm_008.md)

如果向包含至少一个已启用固定计划的基线添加新计划，那么在您手动将这些新计划声明为固定之前，优化器无法使用它们。
