# 6 解释和显示执行计划

了解如何解释（explain）语句并显示其计划，对于 SQL 调优至关重要。

## 执行计划简介

**执行计划（execution plan）**是数据库为运行 SQL 语句而执行的操作序列。

### 执行计划的内容

仅凭执行计划操作本身，无法区分调优良好的语句与性能欠佳的语句。

计划由一系列步骤组成。每个步骤要么从数据库物理检索数据行，要么为发出语句的用户准备数据行。以下计划显示了 `employees` 表和 `departments` 表之间的连接：

```
SQL_ID  g9xaqjktdhbcd, child number 0
-------------------------------------
SELECT employee_id, last_name, first_name, department_name from
employees e, departments d WHERE e.department_id = d.department_id and
last_name like 'T%' ORDER BY last_name

Plan hash value: 1219589317

----------------------------------------------------------------------------------------
| Id | Operation                    | Name        |Rows | Bytes |Cost (%CPU)| Time     |
----------------------------------------------------------------------------------------
|  0 | SELECT STATEMENT             |             |     |       |    5 (100)|          |
|  1 |  NESTED LOOPS                |             |   5 |   190 |    5   (0)| 00:00:01 |
|  2 |   TABLE ACCESS BY INDEX ROWID| EMPLOYEES   |   5 |   110 |    2   (0)| 00:00:01 |
|* 3 |    INDEX RANGE SCAN          | EMP_NAME_IX |   5 |       |    1   (0)| 00:00:01 |
|* 4 |   TABLE ACCESS FULL          | DEPARTMENTS |   1 |    16 |    1   (0)| 00:00:01 |
----------------------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------

   3 - access("LAST_NAME" LIKE 'T%')
       filter("LAST_NAME" LIKE 'T%')
   4 - filter("E"."DEPARTMENT_ID"="D"."DEPARTMENT_ID")
```

[行源树（row source tree）](glossary.zh.md)是执行计划的核心。该树显示以下信息：

-   语句所引用表的[连接顺序（join order）](glossary.zh.md)
    
    在前面的计划中，`employees` 是外部行源，`departments` 是内部行源。
    
-   语句中提到的每个表的[访问路径（access path）](glossary.zh.md)
    
    在前面的计划中，优化器（optimizer）选择使用索引扫描访问 `employees`，使用全扫描访问 `departments`。
    
-   语句中受连接操作影响的表的[连接方法（join method）](glossary.zh.md)
    
    在前面的计划中，优化器选择嵌套循环连接（nested loops join）。
    
-   过滤、排序或聚合等数据操作
    
    在前面的计划中，优化器对以 `T` 开头的姓氏进行过滤，并对 `department_id` 进行匹配。
    

除行源树之外，计划表还包含有关以下各项的信息：

-   优化信息，例如每个操作的成本和基数（cardinality）
    
-   分区（partitioning）信息，例如所访问的分区集
    
-   并行执行信息，例如连接输入的分发方式
    

### 执行计划为何会变化

随着底层优化器输入的变化，执行计划可能且确实会发生变化。

> 注：
> 
> 为避免执行计划变化可能导致的 SQL 性能回退，请考虑使用 SQL 计划管理（SQL Plan Management，SPM）。

> 另请参阅：
> 
> -   "[SQL 计划管理概述](overview-of-sql-plan-management.zh.md)"
>     
> -   [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS150)，了解 `DBMS_SPM` 包
>     

#### 不同的模式

模式可能因各种原因而不同。

主要原因包括以下各项：

-   执行计划和解释计划发生在不同的数据库上。
    
-   解释语句的用户与运行语句的用户不同。两个用户可能指向同一数据库中的不同对象，从而导致执行计划不同。
    
-   两次操作之间的模式变化（通常是索引的变化）。
    

#### 不同的成本

即使模式相同，当成本不同时，优化器也可能选择不同的执行计划。

影响成本的一些因素包括以下各项：

-   数据量和统计信息
    
-   绑定变量类型和值
    
-   在全局或会话级别设置的初始化参数
    

## 使用 EXPLAIN PLAN 语句生成计划输出

`EXPLAIN PLAN` 语句使您能够检查优化器为 SQL 语句选择的执行计划。

### 关于 EXPLAIN PLAN 语句

`EXPLAIN PLAN` 语句显示优化器为 `SELECT`、`UPDATE`、`INSERT` 和 `DELETE` 语句选择的执行计划。

`EXPLAIN PLAN` 输出显示数据库在解释该语句时将如何运行该 SQL 语句。由于执行环境与解释计划环境之间存在差异，被解释的计划可能与语句执行期间使用的实际计划不同。

发出 `EXPLAIN PLAN` 语句时，优化器会选择一个执行计划，然后将描述执行计划每个步骤的一行插入到指定的计划表中。您还可以将 `EXPLAIN PLAN` 语句作为 SQL 跟踪工具（SQL trace facility）的一部分来发出。

`EXPLAIN PLAN` 语句是 DML 语句，而不是 DDL 语句。因此，Oracle Database 不会隐式提交 `EXPLAIN PLAN` 语句所做的更改。

> 另请参阅：
> 
> -   "[SQL 行源生成](sql-processing.zh.md)"
>     
> -   [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF01601)，了解 `EXPLAIN PLAN` 语句
>     

#### 关于 PLAN\_TABLE

`PLAN_TABLE` 是默认的示例输出表，`EXPLAIN PLAN` 语句将描述执行计划的行插入其中。

Oracle Database 会在 `SYS` 模式中自动创建全局临时表 `PLAN_TABLE$`，并创建 `PLAN_TABLE` 作为同义词。所有对 `PLAN_TABLE` 的必要权限都已授予 `PUBLIC`。因此，每个会话都会在其临时表空间中获得自己的 `PLAN_TABLE` 私有副本。

您可以使用 SQL 脚本 `catplan.sql` 手动创建全局临时表和 `PLAN_TABLE` 同义词。此脚本的名称和位置取决于您的操作系统。在 UNIX 和 Linux 上，该脚本位于 `$ORACLE_HOME/rdbms/admin` 目录中。例如，启动 SQL\*Plus 会话，使用 `SYSDBA` 权限连接，并按如下方式运行脚本：

```
@$ORACLE_HOME/rdbms/admin/catplan.sql
```

示例输出表 `PLAN_TABLE` 的定义在您发行介质上的一个 SQL 脚本中提供。您的输出表必须与此表具有相同的列名和数据类型。此脚本的常见名称是 `utlxplan.sql`。确切名称和位置取决于您的操作系统。

> 另请参阅：
> 
> [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF01601)，获取 `EXPLAIN PLAN` 语法的完整说明。

#### EXPLAIN PLAN 限制

Oracle Database 不支持对执行日期绑定变量隐式类型转换的语句使用 `EXPLAIN PLAN`。

一般情况下，使用绑定变量时，`EXPLAIN PLAN` 输出可能无法表示真实的执行计划。

`TKPROF` 无法从 SQL 语句的文本中确定绑定变量的类型。它假定类型为 `VARCHAR`，否则会给出错误消息。您可以通过在 SQL 语句中加入适当的类型转换来避免此限制。

> 另请参阅：
> 
> -   "[执行应用程序跟踪](performing-application-tracing.zh.md)"
>     
> -   "[避免参数陷阱的指导原则](performing-application-tracing.zh.md)"
>     
> -   [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF-GUID-A3C0D836-BADB-44E5-A5D4-265BA5968483)，了解更多关于 SQL 数据类型的信息
>     

### 解释 SQL 语句：基本步骤

使用 `EXPLAIN PLAN` 将 SQL 语句的计划存储在 `PLAN_TABLE` 中。

前提条件

本任务假定您的模式中存在名为 `PLAN_TABLE` 的示例输出表。如果该表不存在，请运行 SQL 脚本 `catplan.sql`。

要执行 `EXPLAIN PLAN`，您必须具有以下权限：

-   您必须具有将行插入到您指定的用于保存执行计划的现有输出表所需的权限
    
-   您还必须具有执行您要为其确定执行计划的 SQL 语句所需的权限。如果 SQL 语句访问视图，则您必须具有访问该视图所基于的所有表和视图的权限。如果该视图基于另一个视图，而后者又基于一个表，则您必须具有访问另一个视图及其基础表的权限。
    

要检查 `EXPLAIN PLAN` 语句生成的执行计划，您必须具有查询输出表所需的权限。

要解释语句：

1.  启动 SQL\*Plus 或 SQL Developer，并以具有所需权限的用户身份登录数据库。
    
2.  在 SQL 语句之前直接加上 `EXPLAIN PLAN FOR` 子句。
    
    以下示例解释了 `employees` 表查询的计划：
    
    ```
    EXPLAIN PLAN FOR
      SELECT e.last_name, d.department_name, e.salary
      FROM   employees e, departments d
      WHERE  salary < 3000
      AND    e.department_id = d.department_id
      ORDER BY salary DESC;
    ```
    
3.  发出 `EXPLAIN PLAN` 语句后，使用 Oracle Database 提供的脚本或包来显示最近的计划表输出。
    
    以下示例使用 `DBMS_XPLAN.DISPLAY` 函数：
    
    ```
    SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(format => 'ALL'));
    ```
    
4.  查看计划输出。
    
    例如，以下计划显示了一个哈希连接（hash join）：
    
    ```
    SQL> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(format => 'ALL'));
    Plan hash value: 3556827125
    
    ------------------------------------------------------------------------------
    | Id | Operation           | Name        |Rows | Bytes |Cost (%CPU)| Time    |
    ------------------------------------------------------------------------------
    |  0 | SELECT STATEMENT    |             |   4 |   124 |   5  (20)| 00:00:01 |
    |  1 |  SORT ORDER BY      |             |   4 |   124 |   5  (20)| 00:00:01 |
    |* 2 |   HASH JOIN         |             |   4 |   124 |   4   (0)| 00:00:01 |
    |* 3 |    TABLE ACCESS FULL| EMPLOYEES   |   4 |    60 |   2   (0)| 00:00:01 |
    |  4 |    TABLE ACCESS FULL| DEPARTMENTS |  27 |   432 |   2   (0)| 00:00:01 |
    ------------------------------------------------------------------------------
    
    Query Block Name / Object Alias (identified by operation id):
    -------------------------------------------------------------
    
       1 - SEL$1
       3 - SEL$1 / E@SEL$1
       4 - SEL$1 / D@SEL$1
    
    Predicate Information (identified by operation id):
    ---------------------------------------------------
    
       2 - access("E"."DEPARTMENT_ID"="D"."DEPARTMENT_ID")
       3 - filter("SALARY"<3000)
    
    Column Projection Information (identified by operation id):
    -----------------------------------------------------------
    
       1 - (#keys=1) INTERNAL_FUNCTION("E"."SALARY")[22],
           "E"."LAST_NAME"[VARCHAR2,25], "D"."DEPARTMENT_NAME"[VARCHAR2,30]
       2 - (#keys=1) "E"."LAST_NAME"[VARCHAR2,25], "SALARY"[NUMBER,22],
           "D"."DEPARTMENT_NAME"[VARCHAR2,30], "D"."DEPARTMENT_NAME"[VARCHAR2,30]
       3 - "E"."LAST_NAME"[VARCHAR2,25], "SALARY"[NUMBER,22],
           "E"."DEPARTMENT_ID"[NUMBER,22]
       4 - "D"."DEPARTMENT_ID"[NUMBER,22], "D"."DEPARTMENT_NAME"[VARCHAR2,30]
    
    Note
    -----
       - this is an adaptive plan
    ```
    

计划操作会向其子操作请求数据。EXPLAIN PLAN 输出中的执行顺序如下：

1.  执行从第一个没有子操作的操作开始，在上面的示例中是对 `EMPLOYEES` 的全扫描（Id 3）。
2.  `EMPLOYEES` 将其数据返回给父操作（Id 2）。
3.  然后，执行继续到哈希连接的下一个子操作，并对 `DEPARTMENTS` 进行全扫描（Id 4）。
4.  `DEPARTMENTS` 没有子操作，因此将数据返回给父操作（Id 2）。
5.  哈希连接合并两个表的行，并将它们传递给 `SORT ORDER BY`（Id 1）
6.  最后，`SELECT` 将数据返回给客户端。

> 注：
> 
> 如果此示例包含更多操作（例如其他连接），执行将从第 5 步继续，对每个操作遵循相同的模式，一直到计划的末尾，即 `SELECT` 将数据返回给客户端的最后一步。
> 
> 此处描述的 EXPLAIN PLAN 输出中的步骤在您的一些数据库上可能有所不同。这是因为优化器可能会根据数据库配置选择不同的执行计划（EXECUTION PLAN）。

> 另请参阅：
> 
> -   "[关于 PLAN\_TABLE](generating-and-displaying-execution-plans.zh.md)"
>     
> -   "[关于 PLAN\_TABLE 输出的显示](generating-and-displaying-execution-plans.zh.md)"
>     
> -   [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF-GUID-FD540872-4ED3-4936-96A2-362539931BA0)，获取 `EXPLAIN PLAN` 的语法和语义
>     
> -   [如何阅读执行计划](https://blogs.oracle.com/connect/post/how-to-read-an-execution-plan)。这篇 Oracle 博客文章介绍了如何阅读执行计划（EXECUTION PLAN），但相同的执行顺序也适用于 EXPLAIN PLAN，因此它可能帮助您更好地理解这两种计划中的过程。
>     

### 在 EXPLAIN PLAN 中指定语句 ID：示例

对于多条语句，您可以指定语句标识符，并使用它来标识您的特定执行计划。

在使用 `SET STATEMENT ID` 之前，请删除该语句 ID 的任何现有行。在以下示例中，`st1` 被指定为语句标识符。

示例 6-1 使用带 STATEMENT ID 子句的 EXPLAIN PLAN

```
EXPLAIN PLAN
  SET STATEMENT_ID = 'st1' FOR
  SELECT last_name FROM employees;
```

### 为 EXPLAIN PLAN 输出指定不同位置：示例

`EXPLAIN PLAN` 的 `INTO` 子句指定用于存储输出的另一张表。

如果您不想使用 `PLAN_TABLE` 名称，请在运行 `catplan.sql` 脚本后创建新的同义词。例如：

```
CREATE OR REPLACE PUBLIC SYNONYM my_plan_table for plan_table$
```

以下语句将输出定向到 `my_plan_table`：

```
EXPLAIN PLAN
  INTO my_plan_table FOR
  SELECT last_name FROM employees;
```

使用 `INTO` 子句时可以指定语句 ID，如下面的语句所示：

```
EXPLAIN PLAN
   SET STATEMENT_ID = 'st1'
   INTO my_plan_table FOR
   SELECT last_name FROM employees;
```

> 另请参阅：
> 
> -   "[PLAN\_TABLE 列](optimizer-ref.zh.md)"，了解 `PLAN_TABLE` 中各列的说明
>     
> -   [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF-GUID-A806C82F-1171-478E-A910-F9C6C42739B2)，了解 `CREATE SYNONYM`
>     

### 针对 CONTAINERS 查询的 EXPLAIN PLAN 输出：示例

`CONTAINERS` 子句可用于查询用户创建的表和视图以及 Oracle 提供的表和视图。它使您能够跨所有容器（container）查询这些表和视图。

以下示例说明了使用 `CONTAINERS` 子句的查询的 `EXPLAIN PLAN` 输出。

```
SQL> explain plan for select con_id, count(*) from containers(sys.dba_tables) where con_id < 10 group by con_id order by con_id;

Explained.

SQL> @?/rdbms/admin/utlxpls

PLAN_TABLE_OUTPUT
---------------------------------------------------------------------------------------------------------------
Plan hash value: 891225627

---------------------------------------------------------------------------------------------------------------
| Id  | Operation                        | Name       | Rows  | Bytes | Cost (%CPU)| Time     | Pstart| Pstop |
---------------------------------------------------------------------------------------------------------------
|   0 | SELECT STATEMENT                 |            |   234K|  2970K|   145 (100)| 00:00:01 |       |       |
|   1 |  PX COORDINATOR                  |            |       |       |            |          |       |       |
|   2 |   PX SEND QC (ORDER)             | :TQ10001   |   234K|  2970K|   145 (100)| 00:00:01 |       |       |
|   3 |    SORT GROUP BY                 |            |   234K|  2970K|   145 (100)| 00:00:01 |       |       |
|   4 |     PX RECEIVE                   |            |   234K|  2970K|   145 (100)| 00:00:01 |       |       |
|   5 |      PX SEND RANGE               | :TQ10000   |   234K|  2970K|   145 (100)| 00:00:01 |       |       |
|   6 |       HASH GROUP BY              |            |   234K|  2970K|   145 (100)| 00:00:01 |       |       |
|   7 |        PX PARTITION LIST ITERATOR|            |   234K|  2970K|   139 (100)| 00:00:01 |     1 |     9 |
|   8 |         CONTAINERS FULL          | DBA_TABLES |   234K|  2970K|   139 (100)| 00:00:01 |       |       |
---------------------------------------------------------------------------------------------------------------

15 rows selected.
```

在此计划的第 8 行，`Operation` 列中的 `CONTAINERS` 显示为值 `CONTAINERS FULL`。同一行的 Name 列显示 `CONTAINERS` 的参数。

默认分区

使用 `CONTAINERS` 子句的查询默认是分区的。在计划的第 7 行，`Operation` 列中的 `PX PARTITION LIST ITERATOR` 指示该查询已分区。对容器的迭代在此分区迭代器中实现。在同一行，`Pstart` 和 `Pstop` 值 1 和 9 来自查询中的 `con_id < 10` 谓词。

默认并行度

使用 `CONTAINERS` 子句的查询默认使用并行执行服务器。在上面的计划第 1 行，`Operation` 列中的 `PX COORDINATOR` 指示将使用并行执行服务器。每个容器都分配给一个并行执行进程（`P00*`）。当并行执行进程执行查询执行计划（EXECUTION PLAN）中与 `CONTAINERS FULL` 对应的部分时，该进程将切换到分配给它的容器中进行工作。它通过执行递归 SQL 语句从基础对象检索行。

## 显示执行计划

显示执行计划的最简单方法是使用 `DBMS_XPLAN` 显示函数或 `V$` 视图。

### 关于 PLAN\_TABLE 输出的显示

要显示计划表输出，您可以使用 SQL 脚本或 `DBMS_XPLAN` 包。

解释计划后，使用 Oracle Database 提供的以下 SQL 脚本或 PL/SQL 包来显示最近的计划表输出：

-   `DBMS_XPLAN.DISPLAY` 表函数
    
    此函数接受用于显示计划表输出的选项。您可以指定：
    
    -   如果您使用的表不是 `PLAN_TABLE`，则指定计划表名称
        
    -   如果您已使用 `EXPLAIN PLAN` 设置语句 ID，则指定语句 ID
        
    -   确定详细程度的格式选项：`BASIC`、`SERIAL`、`TYPICAL` 和 `ALL`
        
    
    使用 `DBMS_XPLAN` 显示 `PLAN_TABLE` 输出的示例如下：
    
    ```
    SELECT PLAN_TABLE_OUTPUT FROM TABLE(DBMS_XPLAN.DISPLAY());
    
    SELECT PLAN_TABLE_OUTPUT 
      FROM TABLE(DBMS_XPLAN.DISPLAY('MY_PLAN_TABLE', 'st1','TYPICAL'));
    ```
    
-   `utlxpls.sql`
    
    此脚本显示串行处理的计划表输出
    
-   `utlxplp.sql`
    
    此脚本显示包含并行执行列的计划表输出。
    

> 另请参阅：
> 
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS378)，获取有关 `DBMS_XPLAN` 包的更多信息

#### DBMS\_XPLAN 显示函数

您可以使用 `DBMS_XPLAN` 显示函数来显示计划。

显示函数接受用于显示计划表输出的选项。您可以指定：

-   如果您使用的表不是 `PLAN_TABLE`，则指定计划表名称
    
-   如果您已使用 `EXPLAIN PLAN` 设置语句 ID，则指定语句 ID
    
-   确定详细程度的格式选项：`BASIC`、`SERIAL`、`TYPICAL`、`ALL`，在某些情况下还有 `ADAPTIVE`
    

表 6-1 DBMS\_XPLAN 显示函数

| 显示函数                   | 说明                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DISPLAY`                   | 此表函数显示计划表的内容。此外，只要某表的列与计划表的列同名（如果包含统计信息，则为 `V$SQL_PLAN_STATISTICS_ALL`），您就可以使用此表函数显示存储在该表中的任何计划（无论是否带有统计信息）。您可以对指定的表应用谓词，以选择要显示的计划行。`format` 参数控制计划的详细程度。它接受 `BASIC`、`TYPICAL`、`SERIAL` 和 `ALL` 这些值。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `DISPLAY_AWR`               | 此表函数显示存储在自动工作负载仓库（AWR）中的执行计划的内容。`format` 参数控制计划的详细程度。它接受 `BASIC`、`TYPICAL`、`SERIAL` 和 `ALL` 这些值。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `DISPLAY_CURSOR`            | 此表函数显示游标缓存中加载的任何游标的解释计划。除解释计划外，还可以报告各种计划统计信息（例如 I/O（输入/输出）、内存和计时）（基于 `V$SQL_PLAN_STATISTICS_ALL VIEWS`）。`format` 参数控制计划的详细程度。它接受 `BASIC`、`TYPICAL`、`SERIAL`、`ALL` 和 `ADAPTIVE` 这些值。当您指定 `ADAPTIVE` 时，输出包括：- 最终计划。如果执行尚未完成，则输出显示当前计划。此部分还包含有关影响计划的运行时优化的注释。- 推荐计划。在报告模式下，输出包括将根据执行统计信息选择的计划。- 动态计划。输出汇总了与优化器选择的默认计划不同的计划部分。- 重新优化。输出显示由于重新优化而在后续执行中将选择的计划。 |
| `DISPLAY_PLAN`              | 此表函数以 `CLOB` 输出类型、多种格式显示计划表的内容。`format` 参数控制计划的详细程度。它接受 `BASIC`、`TYPICAL`、`SERIAL`、`ALL` 和 `ADAPTIVE` 这些值。当您指定 `ADAPTIVE` 时，输出包括默认计划。对于每个动态子计划，计划显示原始计划中可能被替换的行源列表，以及将替换它们的行源。如果 `format` 参数指定了概要（outline）显示，则该函数会显示动态子计划中每个选项的提示（hint）。如果该计划不是自适应查询计划（adaptive query plan），则该函数显示默认计划。当您不指定 `ADAPTIVE` 时，计划将按原样显示，但会在 Note（注释）部分附加说明，显示任何动态的行源。                                                                                                                                               |
| `DISPLAY_SQL_PLAN_BASELINE` | 此表函数为 SQL 计划基线的指定 SQL 句柄（SQL handle）显示一个或多个执行计划。此函数使用存储在计划基线中的计划信息来解释和显示计划。存储在 SQL 管理库（SQL management base）中的 `plan_id` 可能与所生成计划的 `plan_id` 不匹配。存储的 `plan_id` 与生成的 `plan_id` 不匹配意味着该计划是不可重现的计划（non-reproducible plan）。此类计划被视为无效，优化器在 SQL 编译期间会绕过它。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `DISPLAY_SQLSET`            | 此表函数显示存储在 SQL 调优集（SQL tuning set）中给定语句的执行计划。`format` 参数控制计划的详细程度。它接受 `BASIC`、`TYPICAL`、`SERIAL` 和 `ALL` 这些值。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

> 另请参阅：
> 
> [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68408)，了解更多关于 `DBMS_XPLAN` 显示函数的信息

#### 与计划相关的视图

您可以通过查询动态性能视图和数据字典视图来获取有关执行计划的信息。

表 6-2 执行计划视图

| 视图                        | 说明                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `V$SQL`                     | 列出游标的统计信息，并为输入的原始 SQL 文本的每个子游标包含一行。从 Oracle Database 19c 开始，`V$SQL.QUARANTINED` 指示语句是否因消耗过多资源而被资源管理器（Resource Manager）终止。Oracle Database 会记录并标记被隔离（quarantine）的计划，并阻止使用这些计划的语句执行。`AVOIDED_EXECUTIONS` 列指示由于被隔离的语句而尝试执行但被阻止的执行次数。                                                                                                                                                                                                     |
| `V$SQL_SHARED_CURSOR`       | 解释特定子游标为何不与现有子游标共享。每个列标识游标无法共享的一个具体原因。`USE_FEEDBACK_STATS` 列显示子游标是否因重新优化而无法匹配。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `V$SQL_PLAN`                | 包含存储在共享 SQL 区（shared SQL area）中每条语句的计划。此视图的定义与 `PLAN_TABLE` 类似。该视图包含所有最终计划中出现的所有行的超集。`PLAN_LINE_ID` 是连续编号的，但对于单个最终计划，ID 可能不是连续的。作为 `EXPLAIN PLAN` 的替代方法，您可以通过查询 `V$SQL_PLAN` 来显示计划。`V$SQL_PLAN` 相对于 `EXPLAIN PLAN` 的优势在于，您无需知道执行特定语句时所用的编译环境。对于 `EXPLAIN PLAN`，您需要设置一个相同的环境，才能在执行语句时获得相同的计划。                                                                                                    |
| `V$SQL_PLAN_STATISTICS`     | 提供计划中每个操作的实际执行统计信息，例如输出行数和经过时间（elapsed time）。除输出行数外，所有统计信息都是累计的。例如，连接操作的统计信息还包括其两个输入的统计信息。对于使用设置为 `ALL` 的 `STATISTICS_LEVEL` 初始化参数编译的游标，可以使用 `V$SQL_PLAN_STATISTICS` 中的统计信息。                                                                                                                                                                                                                                                              |
| `V$SQL_PLAN_STATISTICS_ALL` | 包含使用 SQL 内存（排序或哈希连接）的行源的存储使用情况统计信息。此视图将 `V$SQL_PLAN` 中的信息与来自 `V$SQL_PLAN_STATISTICS` 和 `V$SQL_WORKAREA` 的执行统计信息连接起来。`V$SQL_PLAN_STATISTICS_ALL` 可以对优化器为行数和经过时间提供的估算值进行并排比较。此视图为每个游标组合了 `V$SQL_PLAN` 和 `V$SQL_PLAN_STATISTICS` 的信息。                                                                                                                                                                                                                        |

> 另请参阅：
> 
> -   "[PLAN\_TABLE 列](optimizer-ref.zh.md)"
>     
> -   "[监视数据库操作](monitoring-database-operations.zh.md)"，了解 `V$SQL_PLAN_MONITOR` 视图的信息
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-87561B21-721C-42EB-8E3D-28251C9BC50C)，获取有关 `V$SQL_PLAN` 视图的更多信息
>     
> -   [Oracle Database 参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-16B23F95-8644-407A-A6C8-E85CADFA61FF)，获取有关 `STATISTICS_LEVEL` 初始化参数的信息

### 显示执行计划：基本步骤

`DBMS_XPLAN.DISPLAY` 函数是显示已解释计划（explained plan）的一种简单方法。

默认情况下，`DISPLAY` 函数使用 `TYPICAL` 格式设置。在这种情况下，计划显示计划中最相关的信息：操作 ID、名称和选项、行数、字节数和优化器成本。修剪（pruning）、并行和谓词信息仅在适用时才显示。

要显示执行计划：

1.  启动 SQL\*Plus 或 SQL Developer，并登录到您解释计划的会话中。
    
2.  解释计划。
    
3.  使用 `DBMS_XPLAN.DISPLAY` 查询 `PLAN_TABLE`。
    
    按如下方式指定查询：
    
    ```
    SELECT PLAN_TABLE_OUTPUT FROM TABLE(DBMS_XPLAN.DISPLAY);
    ```
    
    或者，使用 `statement_id` 参数指定语句 ID：
    
    ```
    SELECT PLAN_TABLE_OUTPUT FROM TABLE(DBMS_XPLAN.DISPLAY(statement_id => 'statement_id));
    ```
    

示例 6-2 语句 ID ex\_plan1 的 EXPLAIN PLAN

此示例解释使用语句 ID `ex_plan1` 对 `employees` 的查询，然后查询 `PLAN_TABLE`：

```
EXPLAIN PLAN 
  SET statement_id = 'ex_plan1' FOR
  SELECT phone_number 
  FROM   employees
  WHERE  phone_number LIKE '650%';

SELECT PLAN_TABLE_OUTPUT 
  FROM TABLE(DBMS_XPLAN.DISPLAY(statement_id => 'ex_plan1'));
```

示例输出如下所示：

```
Plan hash value: 1445457117

---------------------------------------------------------------------------
|Id | Operation         | Name      |Rows | Bytes | Cost (%CPU)| Time     |
---------------------------------------------------------------------------
|  0| SELECT STATEMENT  |           |   1 |    15 |     2   (0)| 00:00:01 |
|* 1|  TABLE ACCESS FULL| EMPLOYEES |   1 |    15 |     2   (0)| 00:00:01 |
---------------------------------------------------------------------------

Predicate Information (identified by operation id):
---------------------------------------------------

   1 - filter("PHONE_NUMBER" LIKE '650%')
```

示例 6-3 语句 ID ex\_plan2 的 EXPLAIN PLAN

此示例解释使用语句 ID `ex_plan2` 对 `employees` 的查询，然后使用 `BASIC` 格式显示计划：

```
EXPLAIN PLAN 
  SET statement_id = 'ex_plan2' FOR
  SELECT last_name 
  FROM   employees
  WHERE  last_name LIKE 'Pe%';

SELECT PLAN_TABLE_OUTPUT 
  FROM TABLE(DBMS_XPLAN.DISPLAY(NULL, 'ex_plan2','BASIC'));
```

示例输出如下所示：

```
----------------------------------------
| Id  | Operation        | Name        |
----------------------------------------
|   0 | SELECT STATEMENT |             |
|   1 |  INDEX RANGE SCAN| EMP_NAME_IX |
----------------------------------------
```

> 另请参阅：
> 
> 有关 `DBMS_XPLAN` 包的更多信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-BAD480AA-351A-48FE-A8E7-F0D8EF643EBF)

### 显示自适应查询计划：教程

**自适应优化器（adaptive optimizer）** 是优化器的一项功能，使优化器能够基于运行时统计信息调整计划。所有自适应机制都可以为语句执行与默认计划不同的最终计划。

[自适应查询计划（adaptive query plan）](glossary.zh.md)在当前语句执行期间在子计划之间进行选择。相比之下，[自动重新优化（automatic reoptimization）](glossary.zh.md)仅在当前语句执行之后的执行中更改计划。

您可以根据计划 `Notes` 部分中的注释来确定数据库是否对 SQL 语句使用了自适应查询优化。这些注释指明行源（row source）是否为动态的，或者自动重新优化是否调整了计划。

假设

本教程假设以下条件成立：

-   `STATISTICS_LEVEL` 初始化参数设置为 `ALL`。
    
-   数据库对自适应执行使用默认设置。
    
-   作为用户 `oe`，您希望发出以下两个独立查询：
    
    ```
    SELECT o.order_id, v.product_name
    FROM   orders o,
           (  SELECT order_id, product_name
              FROM   order_items o, product_information p
              WHERE  p.product_id = o.product_id
              AND    list_price < 50
              AND    min_price < 40  ) v
    WHERE  o.order_id = v.order_id
    
    SELECT product_name
    FROM   order_items o, product_information p  
    WHERE  o.unit_price = 15 
    AND    quantity > 1
    AND    p.product_id = o.product_id
    ```
    
-   在执行每个查询之前，您希望查询 `DBMS_XPLAN.DISPLAY_PLAN` 以查看默认计划，即优化器在应用其自适应机制之前选择的计划。
    
-   在执行每个查询之后，您希望查询 `DBMS_XPLAN.DISPLAY_CURSOR` 以查看最终计划和自适应查询计划。
    
-   `SYS` 已授予 `oe` 以下权限：
    
    -   `GRANT SELECT ON V_$SESSION TO oe`
        
    -   `GRANT SELECT ON V_$SQL TO oe`
        
    -   `GRANT SELECT ON V_$SQL_PLAN TO oe`
        
    -   `GRANT SELECT ON V_$SQL_PLAN_STATISTICS_ALL TO oe`
        

要查看自适应优化的结果：

1.  启动 SQL\*Plus，然后以用户 `oe` 的身份连接到数据库。
    
2.  查询 `orders`。
    
    例如，使用以下语句：
    
    ```
    SELECT o.order_id, v.product_name
    FROM   orders o,
           (  SELECT order_id, product_name
              FROM   order_items o, product_information p
              WHERE  p.product_id = o.product_id
              AND    list_price < 50
              AND    min_price < 40  ) v
    WHERE  o.order_id = v.order_id;
    ```
    
3.  查看游标中的计划。
    
    例如，运行以下命令：
    
    ```
    SET LINESIZE 165
    SET PAGESIZE 0
    SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR(FORMAT=>'+ALLSTATS'));
    ```
    
    以下示例输出已重新排版以适应页面宽度。在此计划中，优化器选择了嵌套循环连接（nested loops join）。原始优化器估算值显示在 `E-Rows` 列中，而执行期间收集的实际统计信息显示在 `A-Rows` 列中。在 `MERGE JOIN` 操作中，估算行数与实际行数之间的差异显著。
    
    ```
    --------------------------------------------------------------------------------------------
    |Id| Operation             | Name          |Start|E-Rows|A-Rows|A-Time|Buff|OMem|1Mem|O/1/M|
    --------------------------------------------------------------------------------------------
    | 0| SELECT STATEMENT      |                |   1|   | 269|00:00:00.09|1338|    |    |     |
    | 1|  NESTED LOOPS         |                |   1|  1| 269|00:00:00.09|1338|    |    |     |
    | 2|   MERGE JOIN CARTESIAN|                |   1|  4|9135|00:00:00.03|  33|    |    |     |
    |*3|    TABLE ACCESS FULL  |PRODUCT_INFORMAT|   1|  1|  87|00:00:00.01|  32|    |    |     |
    | 4|    BUFFER SORT        |                |  87|105|9135|00:00:00.01|   1|4096|4096|1/0/0|
    | 5|     INDEX FULL SCAN   | ORDER_PK       |   1|105| 105|00:00:00.01|   1|    |    |     |
    |*6|   INDEX UNIQUE SCAN   | ORDER_ITEMS_UK |9135|  1| 269|00:00:00.03|1305|    |    |     |
    --------------------------------------------------------------------------------------------
     
    Predicate Information (identified by operation id):
    ---------------------------------------------------
     
       3 - filter(("MIN_PRICE"<40 AND "LIST_PRICE"<50))
       6 - access("O"."ORDER_ID"="ORDER_ID" AND "P"."PRODUCT_ID"="O"."PRODUCT_ID")
    ```
    
4.  再次运行您在步骤 2 中运行的 `orders` 查询。
    
5.  使用您在步骤 3 中运行的同一个 `SELECT` 语句查看游标中的执行计划。
    
    以下示例显示优化器选择了使用哈希连接（hash join）的不同计划。Note 部分显示，优化器使用了统计信息反馈（statistics feedback）来调整该查询第二次执行的成本估算，从而说明了自动重新优化。
    
    ```
    --------------------------------------------------------------------------------------------
    |Id| Operation              |Name    |Start|E-Rows|A-Rows|A-Time|Buff|Reads|OMem|1Mem|O/1/M|
    --------------------------------------------------------------------------------------------
    | 0| SELECT STATEMENT       |               | 1 |   |269|00:00:00.02|60|1|     |     |     |
    | 1|  NESTED LOOPS          |               | 1 |269|269|00:00:00.02|60|1|     |     |     |
    |*2|   HASH JOIN            |               | 1 |313|269|00:00:00.02|39|1|1000K|1000K|1/0/0|
    |*3|    TABLE ACCESS FULL   |PRODUCT_INFORMA| 1 | 87| 87|00:00:00.01|15|0|     |     |     |
    | 4|    INDEX FAST FULL SCAN|ORDER_ITEMS_UK | 1 |665|665|00:00:00.01|24|1|     |     |     |
    |*5|   INDEX UNIQUE SCAN    |ORDER_PK       |269|  1|269|00:00:00.01|21|0|     |     |     |
    --------------------------------------------------------------------------------------------
     
    Predicate Information (identified by operation id):
    ---------------------------------------------------
     
       2 - access("P"."PRODUCT_ID"="O"."PRODUCT_ID")
       3 - filter(("MIN_PRICE"<40 AND "LIST_PRICE"<50))
       5 - access("O"."ORDER_ID"="ORDER_ID")
     
    Note
    -----
       - statistics feedback used for this statement
    ```
    
6.  查询 `V$SQL` 以验证性能改进。
    
    以下查询显示两条语句的性能（包含示例输出）。
    
    ```
    SELECT CHILD_NUMBER, CPU_TIME, ELAPSED_TIME, BUFFER_GETS
    FROM   V$SQL
    WHERE  SQL_ID = 'gm2npz344xqn8';
     
    CHILD_NUMBER   CPU_TIME ELAPSED_TIME BUFFER_GETS
    ------------ ---------- ------------ -----------
               0      92006       131485        1831
               1      12000        24156          60
    ```
    
    第二个执行的语句（子编号为 `1`）使用了统计信息反馈。CPU 时间、经过时间和缓冲区获取（buffer gets）均显著降低。
    
7.  解释 `order_items` 查询的计划。
    
    例如，使用以下语句：
    
    ```
    EXPLAIN PLAN FOR
      SELECT product_name 
      FROM   order_items o, product_information p  
      WHERE  o.unit_price = 15
      AND    quantity > 1  
      AND    p.product_id = o.product_id
    ```
    
8.  查看计划表中的计划。
    
    例如，运行以下语句：
    
    ```
    SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY);
    ```
    
    示例输出如下所示：
    
    ```
    -------------------------------------------------------------------------------
    |Id| Operation                 | Name             |Rows|Bytes|Cost (%CPU)|Time|
    -------------------------------------------------------------------------------
    | 0| SELECT STATEMENT             |                      |4|128|7 (0)|00:00:01|
    | 1|  NESTED LOOPS                |                      | |   |     |        |
    | 2|   NESTED LOOPS               |                      |4|128|7 (0)|00:00:01|
    |*3|    TABLE ACCESS FULL         |ORDER_ITEMS           |4|48 |3 (0)|00:00:01|
    |*4|    INDEX UNIQUE SCAN         |PRODUCT_INFORMATION_PK|1|   |0 (0)|00:00:01|
    | 5|   TABLE ACCESS BY INDEX ROWID|PRODUCT_INFORMATION   |1|20 |1 (0)|00:00:01|
    -------------------------------------------------------------------------------
     
    Predicate Information (identified by operation id):
    ---------------------------------------------------
     
       3 - filter("O"."UNIT_PRICE"=15 AND "QUANTITY">1)
       4 - access("P"."PRODUCT_ID"="O"."PRODUCT_ID")
    ```
    
    在此计划中，优化器选择了嵌套循环连接。
    
9.  运行您之前解释过的查询。
    
    例如，使用以下语句：
    
    ```
    SELECT product_name 
    FROM   order_items o, product_information p  
    WHERE  o.unit_price = 15
    AND    quantity > 1  
    AND    p.product_id = o.product_id
    ```
    
10.  查看游标中的计划。
     
     例如，运行以下命令：
     
     ```
     SET LINESIZE 165
     SET PAGESIZE 0
     SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(FORMAT=>'+ADAPTIVE'));
     ```
     
     示例输出如下所示。根据运行时收集的统计信息（步骤 4），优化器选择了哈希连接而不是嵌套循环连接。破折号（`-`）表示优化器考虑过但最终未选择的嵌套循环计划中的步骤。这种切换说明了自适应查询计划功能。
     
     ```
     -------------------------------------------------------------------------------
     |Id | Operation                     | Name     |Rows|Bytes|Cost(%CPU)|Time    |
     -------------------------------------------------------------------------------
     |  0| SELECT STATEMENT              |                     |4|128|7(0)|00:00:01|
     | *1|  HASH JOIN                    |                     |4|128|7(0)|00:00:01|
     |- 2|   NESTED LOOPS                |                     | |   |    |        |
     |- 3|    NESTED LOOPS               |                     | |128|7(0)|00:00:01|
     |- 4|     STATISTICS COLLECTOR      |                     | |   |    |        |
     | *5|      TABLE ACCESS FULL        | ORDER_ITEMS         |4| 48|3(0)|00:00:01|
     |-*6|     INDEX UNIQUE SCAN         | PRODUCT_INFORMATI_PK|1|   |0(0)|00:00:01|
     |- 7|    TABLE ACCESS BY INDEX ROWID| PRODUCT_INFORMATION |1| 20|1(0)|00:00:01|
     |  8|   TABLE ACCESS FULL           | PRODUCT_INFORMATION |1| 20|1(0)|00:00:01|
     -------------------------------------------------------------------------------
     
     Predicate Information (identified by operation id):
     ---------------------------------------------------
        1 - access("P"."PRODUCT_ID"="O"."PRODUCT_ID")
        5 - filter("O"."UNIT_PRICE"=15 AND "QUANTITY">1)
        6 - access("P"."PRODUCT_ID"="O"."PRODUCT_ID")
     
     Note
     -----
        - this is an adaptive plan (rows marked '-' are inactive)
     ```
     

> 另请参阅：
> 
> -   "[自适应查询计划](query-optimizer-concepts.zh.md)"
>     
> -   "[表 6-1](generating-and-displaying-execution-plans.zh.md)"
>     
> -   "[控制自适应优化](influencing-the-optimizer.zh.md)"
>     
> -   要了解 `STATISTICS_LEVEL` 初始化参数，请参阅 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN10214)
>     
> -   要了解有关 `DBMS_XPLAN` 的更多信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS68408)

### 显示执行计划：示例

这些示例展示了显示执行计划的不同方法。

#### 自定义 PLAN\_TABLE 输出

如果已指定语句标识符，则可以编写自己的脚本来查询 `PLAN_TABLE`。

例如：

-   从 ID = 0 和给定的 `STATEMENT_ID` 开始。
    
-   使用 `CONNECT BY` 子句从父节点到子节点遍历树，连接键为 `STATEMENT_ID = PRIOR STATMENT_ID` 和 `PARENT_ID = PRIOR ID`。
    
-   使用伪列 `LEVEL`（与 `CONNECT BY` 相关联）缩进子节点。
    
    ```
    SELECT  cardinality "Rows", lpad(' ',level-1) || operation
            ||' '||options||' '||object_name "Plan"
    FROM    PLAN_TABLE
    CONNECT BY prior id = parent_id
            AND prior statement_id = statement_id
      START WITH id = 0
            AND statement_id = 'st1'
      ORDER BY id;
    
       Rows Plan
    ------- ----------------------------------------
            SELECT STATEMENT
             TABLE ACCESS FULL EMPLOYEES
    ```
    
    `Rows` 列中的 `NULL` 表示优化器没有该表的任何统计信息。分析该表后显示如下：
    
    ```
    Rows Plan
    ------- ----------------------------------------
      16957 SELECT STATEMENT
      16957  TABLE ACCESS FULL EMPLOYEES
    ```
    
    您还可以选择 `COST`。这对于比较执行计划或理解优化器为何选择一个执行计划而非另一个非常有用。
    
    > 注意：
    > 
    > 这些简化的示例不适用于递归 SQL。
    

#### 显示并行执行计划：示例

并行查询的计划与串行查询的计划在重要方面有所不同。

##### 关于 EXPLAIN PLAN 与并行查询

并行查询的调优与串行查询的调优工作类似，都从选择驱动表（driving table）开始。但是，控制选择的规则有所不同。

在串行情况下，最佳驱动表在应用限制条件后产生的行数最少。数据库使用非唯一索引将少量行连接到较大的表。

例如，考虑由 `customer`、`account` 和 `transaction` 组成的表层次结构。

图 6-1 表层次结构

![alt=图 6-1 的说明如下](../.img/tgsql_pfgrf211.gif)  
[“图 6-1 表层次结构”的说明](img_text/pfgrf211.zh.md)

在此示例中，`customer` 是最小的表，而 `transaction` 是最大的表。典型的 OLTP 查询检索特定客户账户的交易信息。查询从 `customer` 表驱动。目标是尽量减少逻辑 I/O，这通常也会最大限度地减少其他关键资源，包括物理 I/O 和 CPU 时间。

对于并行查询，驱动表通常是最大的表。在这种情况下使用并行查询效率不高，因为只访问每个表中的少量行。但是，如果必须识别上个月进行了某种类型交易的所有客户，该怎么办？从 `transaction` 表驱动会更高效，因为 `customer` 表上不存在限制条件。数据库会将 `transaction` 表中的行连接到 `account` 表，最后将结果集连接到 `customer` 表。在这种情况下，用于 `account` 表和 `customer` 表的索引可能是选择率极高的主键或唯一索引，而不是第一个查询中使用的非唯一索引。由于 `transaction` 表很大且该列的选择率不高，因此使用从 `transaction` 表驱动的并行查询会很有益。

并行操作包括以下类型：

-   `PARALLEL_TO_PARALLEL`
    
-   `PARALLEL_TO_SERIAL`
    
    当查询协调器（query coordinator）从并行操作中消费行时，`PARALLEL_TO_SERIAL` 操作始终是所发生的步骤。此查询中不会发生的另一种操作类型是 `SERIAL` 操作。如果出现这些类型的操作，则请考虑将其改为并行操作以提高性能，因为它们同样可能是瓶颈。
    
-   `PARALLEL_FROM_SERIAL`
    
-   `PARALLEL_TO_PARALLEL`
    
    如果每个步骤中的工作负载相对均衡，则 `PARALLEL_TO_PARALLEL` 操作通常会产生最佳性能。
    
-   `PARALLEL_COMBINED_WITH_CHILD`
    
-   `PARALLEL_COMBINED_WITH_PARENT`
    
    当数据库与父步骤同时执行该步骤时，会发生 `PARALLEL_COMBINED_WITH_PARENT` 操作。
    

如果并行步骤产生大量行，则 QC 可能无法像生成行那样快地消费这些行。这种情况几乎无法改善。

> 另请参阅：
> 
> "[PLAN\_TABLE 列](optimizer-ref.zh.md)"中的 `OTHER_TAG` 列

##### 使用 EXPLAIN PLAN 查看并行查询：示例

将 `EXPLAIN PLAN` 用于并行查询时，数据库会编译并执行一个并行计划。该计划是从串行计划派生而来的，方法是在 QC 计划中分配特定于并行支持的行源。

两套并行执行服务器 PQ 模型所需的表队列（table queue）行源（`PX` `Send` 和 `PX` `Receive`）、粒度迭代器（granule iterator）和缓冲区排序会直接插入到并行计划中。该计划在并行执行时对所有并行执行服务器是同一个计划，在串行执行时对 QC 也是同一个计划。

示例 6-4 并行查询 Explain Plan

以下简单示例说明并行查询的 `EXPLAIN` `PLAN`：

```
CREATE TABLE emp2 AS SELECT * FROM employees;

ALTER TABLE emp2 PARALLEL 2;

EXPLAIN PLAN FOR
  SELECT SUM(salary) 
  FROM   emp2 
  GROUP BY department_id;

SELECT PLAN_TABLE_OUTPUT FROM TABLE(DBMS_XPLAN.DISPLAY());

-------------------------------------------------------------------------------------
|Id | Operation              | Name   |Rows| Bytes |Cost %CPU| TQ |IN-OUT|PQ Distrib|
-------------------------------------------------------------------------------------
|0| SELECT STATEMENT         |        |107| 2782 | 3 (34) |       |      |          |
|1|  PX COORDINATOR          |        |   |      |        |       |      |          |
|2|   PX SEND QC (RANDOM)    |:TQ10001|107| 2782 | 3 (34) | Q1,01 | P->S |QC (RAND) |
|3|    HASH GROUP BY         |        |107| 2782 | 3 (34) | Q1,01 | PCWP |          |
|4|     PX RECEIVE           |        |107| 2782 | 3 (34) | Q1,01 | PCWP |          |
|5|      PX SEND HASH        |:TQ10000|107| 2782 | 3 (34) | Q1,00 | P->P |HASH      |
|6|       HASH GROUP BY      |        |107| 2782 | 3 (34) | Q1,00 | PCWP |          |
|7|        PX BLOCK ITERATOR |        |107| 2782 | 2 (0)  | Q1,00 | PCWP |          |
|8|         TABLE ACCESS FULL|EMP2    |107| 2782 | 2 (0)  | Q1,00 | PCWP |          |
-------------------------------------------------------------------------------------
```

一组并行执行服务器并行扫描 `EMP2`，而第二组执行服务器为 `GROUP BY` 操作执行聚合。`PX BLOCK ITERATOR` 行源表示将表 `EMP2` 拆分成多个片段，以便在并行执行服务器之间划分扫描工作负载。`PX SEND` 和 `PX RECEIVE` 行源表示连接两组并行执行服务器的管道：行从并行扫描向上流动，通过 `HASH` 表队列重新分区，然后由顶部的这组执行服务器读取并进行聚合。`PX SEND QC` 行源表示聚合值以随机（RAND）顺序发送给 QC。`PX COORDINATOR` 行源表示 QC 或查询协调器，它控制并调度计划树中显示在其下方的并行计划。

#### 显示位图索引计划：示例

使用位图索引（bitmap index）的索引行源出现在 `EXPLAIN PLAN` 输出中，并用 `BITMAP` 一词指示索引类型。

示例 6-5 使用位图索引的 EXPLAIN PLAN

在此示例中，谓词 `c1=2` 产生一个可进行减法的位图。从该位图中减去 `c2=6` 的位图中的位。此外，还减去 `c2 IS NULL` 的位图中的位，这就解释了计划中为什么有两个 `MINUS` 行源。除非该列具有 `NOT NULL` 约束，否则 `NULL` 减法是语义正确性所必需的。`TO ROWIDS` 选项生成表访问所需的 rowid。

> 注意：
> 
> 使用位图连接索引的查询会指明位图连接索引访问路径。位图连接索引的操作与位图索引相同。

```
EXPLAIN PLAN FOR  SELECT * 
  FROM   t
  WHERE  c1 = 2 
  AND    c2 <> 6 
  OR     c3 BETWEEN 10 AND 20;

SELECT STATEMENT
   TABLE ACCESS T BY INDEX ROWID
      BITMAP CONVERSION TO ROWID
         BITMAP OR
            BITMAP MINUS
               BITMAP MINUS
                  BITMAP INDEX C1_IND SINGLE VALUE
                  BITMAP INDEX C2_IND SINGLE VALUE
               BITMAP INDEX C2_IND SINGLE VALUE
            BITMAP MERGE
               BITMAP INDEX C3_IND RANGE SCAN
```

#### 显示结果缓存计划：示例

当查询包含 `result_cache` 提示时，`ResultCache` 运算符会被插入到执行计划中。

例如，考虑以下查询：

```
SELECT /*+ result_cache */ deptno, avg(sal) 
FROM   emp 
GROUP BY deptno;
```

要查看此查询的 `EXPLAIN PLAN`，请使用以下命令：

```
EXPLAIN PLAN FOR 
  SELECT /*+ result_cache */ deptno, avg(sal) 
  FROM emp 
  GROUP BY deptno;

SELECT PLAN_TABLE_OUTPUT FROM TABLE (DBMS_XPLAN.DISPLAY());
```

此查询的 `EXPLAIN PLAN` 输出应与以下内容类似：

```
--------------------------------------------------------------------------------
|Id| Operation          | Name                     |Rows|Bytes|Cost(%CPU)|Time |
--------------------------------------------------------------------------------
|0| SELECT STATEMENT    |                          | 11 | 77 | 4 (25)| 00:00:01|
|1|  RESULT CACHE       |b06ppfz9pxzstbttpbqyqnfbmy|    |    |       |         |
|2|   HASH GROUP BY     |                          | 11 | 77 | 4 (25)| 00:00:01|
|3|    TABLE ACCESS FULL| EMP                      |107 | 749| 3 (0) | 00:00:01|
--------------------------------------------------------------------------------
```

在此 `EXPLAIN PLAN` 中，`ResultCache` 运算符由其 `CacheId` 标识，即 `b06ppfz9pxzstbttpbqyqnfbmy`。您现在可以使用此 `CacheId` 对 `V$RESULT_CACHE_OBJECTS` 视图运行查询。

#### 显示分区对象的计划：示例

使用 `EXPLAIN PLAN` 确定 Oracle Database 针对特定查询如何访问分区对象。

修剪后访问的分区显示在 `PARTITION START` 和 `PARTITION STOP` 列中。范围分区的行源名称是 `PARTITION RANGE`。对于哈希分区，行源名称是 `PARTITION HASH`。

如果某个连接表的计划表的 `DISTRIBUTION` 列包含 `PARTITION(KEY)`，则使用部分分区连接（partial partition-wise join）实现连接。如果某个连接表在其连接列上进行了分区并且该表已并行化，则可以进行部分分区连接。

如果在 `EXPLAIN PLAN` 输出中分区行源出现在连接行源之前，则使用完全分区连接（full partition-wise join）实现连接。只有当两个连接表在其各自的连接列上是等分区（equipartitioned）时，才可以进行完全分区连接。下面给出了几种分区类型的执行计划示例。

##### 使用 EXPLAIN PLAN 显示范围分区和哈希分区：示例

此示例通过使用 `emp_range` 表来说明修剪，该表按 `hire_date` 进行范围分区。

假设 Oracle Database 示例模式中的 `employees` 表和 `departments` 表存在。

```
CREATE TABLE emp_range 
PARTITION BY RANGE(hire_date) 
( 
  PARTITION emp_p1 VALUES LESS THAN (TO_DATE('1-JAN-1992','DD-MON-YYYY')),
  PARTITION emp_p2 VALUES LESS THAN (TO_DATE('1-JAN-1994','DD-MON-YYYY')),
  PARTITION emp_p3 VALUES LESS THAN (TO_DATE('1-JAN-1996','DD-MON-YYYY')),
  PARTITION emp_p4 VALUES LESS THAN (TO_DATE('1-JAN-1998','DD-MON-YYYY')),
  PARTITION emp_p5 VALUES LESS THAN (TO_DATE('1-JAN-2001','DD-MON-YYYY')) 
) 
AS SELECT * FROM employees;
```

对于第一个示例，请考虑以下语句：

```
EXPLAIN PLAN FOR 
  SELECT * FROM emp_range;
```

Oracle Database 显示与以下内容类似的结果：

```
--------------------------------------------------------------------
|Id| Operation           | Name      |Rows| Bytes|Cost|Pstart|Pstop|
--------------------------------------------------------------------
| 0| SELECT STATEMENT    |           |  105| 13965 | 2 |   |       |
| 1|  PARTITION RANGE ALL|           |  105| 13965 | 2 | 1 |     5 |
| 2|   TABLE ACCESS FULL | EMP_RANGE |  105| 13965 | 2 | 1 |     5 |
--------------------------------------------------------------------
```

数据库在表访问行源之上创建一个分区行源。它遍历要访问的分区集。在此示例中，分区迭代器覆盖所有分区（选项 `ALL`），因为没有使用谓词进行修剪。`PLAN_TABLE` 的 `PARTITION_START` 和 `PARTITION_STOP` 列显示访问从 1 到 5 的所有分区。

对于下一个示例，请考虑以下语句：

```
EXPLAIN PLAN FOR 
  SELECT * 
  FROM   emp_range 
  WHERE  hire_date >= TO_DATE('1-JAN-1996','DD-MON-YYYY');

-----------------------------------------------------------------------
| Id | Operation                | Name   |Rows|Bytes|Cost|Pstart|Pstop|
-----------------------------------------------------------------------
|  0 | SELECT STATEMENT         |         | 3 | 399 |   2 |     |     |
|  1 |  PARTITION RANGE ITERATOR|         | 3 | 399 |   2 |   4 |   5 |
| *2 |   TABLE ACCESS FULL      |EMP_RANGE| 3 | 399 |   2 |   4 |   5 |
-----------------------------------------------------------------------
```

在前面的示例中，分区行源从分区 4 迭代到 5，因为数据库使用 `hire_date` 上的谓词修剪了其他分区。

最后，请考虑以下语句：

```
EXPLAIN PLAN FOR 
  SELECT *
  FROM   emp_range
  WHERE  hire_date < TO_DATE('1-JAN-1992','DD-MON-YYYY'); 

-----------------------------------------------------------------------
| Id  | Operation            | Name      |Rows|Bytes|Cost|Pstart|Pstop|
-----------------------------------------------------------------------
|   0 | SELECT STATEMENT       |           |    1 |   133 | 2 |   |   |
|   1 |  PARTITION RANGE SINGLE|           |    1 |   133 | 2 | 1 | 1 |
|*  2 |   TABLE ACCESS FULL    | EMP_RANGE |    1 |   133 | 2 | 1 | 1 |
-----------------------------------------------------------------------
```

在前面的示例中，只访问分区 1，并且在编译时即可知道；因此，不需要分区行源。

> 注意：
> 
> Oracle Database 为哈希分区对象显示相同的信息，只是分区行源名称是 `PARTITION HASH` 而不是 `PARTITION RANGE`。此外，对于哈希分区，只能使用等值或 `IN` 列表谓词进行修剪。

##### 复合分区对象的修剪信息：示例

为了说明 Oracle Database 如何显示复合分区对象的修剪信息，请考虑表 `emp_comp`。它按 `hiredate` 进行范围分区，并按 `deptno` 进行哈希子分区。

```
CREATE TABLE emp_comp PARTITION BY RANGE(hire_date) 
      SUBPARTITION BY HASH(department_id) SUBPARTITIONS 3 
( 
PARTITION emp_p1 VALUES LESS THAN (TO_DATE('1-JAN-1992','DD-MON-YYYY')),
PARTITION emp_p2 VALUES LESS THAN (TO_DATE('1-JAN-1994','DD-MON-YYYY')),
PARTITION emp_p3 VALUES LESS THAN (TO_DATE('1-JAN-1996','DD-MON-YYYY')),
PARTITION emp_p4 VALUES LESS THAN (TO_DATE('1-JAN-1998','DD-MON-YYYY')),
PARTITION emp_p5 VALUES LESS THAN (TO_DATE('1-JAN-2001','DD-MON-YYYY')) 
) 
AS SELECT * FROM employees;
```

对于第一个示例，请考虑以下语句：

```
EXPLAIN PLAN FOR 
  SELECT * FROM emp_comp; 

-----------------------------------------------------------------------
|Id| Operation           | Name     | Rows  | Bytes |Cost|Pstart|Pstop|
-----------------------------------------------------------------------
| 0| SELECT STATEMENT    |          | 10120 |  1314K| 78 |    |       |
| 1|  PARTITION RANGE ALL|          | 10120 |  1314K| 78 |  1 |     5 |
| 2|   PARTITION HASH ALL|          | 10120 |  1314K| 78 |  1 |     3 |
| 3|    TABLE ACCESS FULL| EMP_COMP | 10120 |  1314K| 78 |  1 |    15 |
-----------------------------------------------------------------------
```

此示例显示 Oracle Database 访问复合对象的所有分区的所有子分区时的计划。数据库为此使用两个分区行源：一个范围分区行源用于遍历各个分区，一个哈希分区行源用于遍历每个被访问分区的各个子分区。

在以下示例中，范围分区行源从分区 1 迭代到 5，因为数据库不执行任何修剪。在每个分区内，哈希分区行源遍历当前分区的子分区 1 到 3。因此，表访问行源访问子分区 1 到 15。换句话说，数据库访问复合对象的所有子分区。

```
EXPLAIN PLAN FOR 
  SELECT * 
  FROM   emp_comp 
  WHERE  hire_date = TO_DATE('15-FEB-1998', 'DD-MON-YYYY'); 

-----------------------------------------------------------------------
| Id | Operation              | Name    |Rows|Bytes |Cost|Pstart|Pstop|
-----------------------------------------------------------------------
|  0 | SELECT STATEMENT       |          | 20 | 2660 | 17 |     |     |
|  1 |  PARTITION RANGE SINGLE|          | 20 | 2660 | 17 |   5 |   5 |
|  2 |   PARTITION HASH ALL   |          | 20 | 2660 | 17 |   1 |   3 |
|* 3 |    TABLE ACCESS FULL   | EMP_COMP | 20 | 2660 | 17 |  13 |  15 |
-----------------------------------------------------------------------
```

在上一个示例中，仅访问了最后一个分区（分区 5）。该分区在编译时即可确定，因此数据库无需在计划中显示它。哈希分区行源（row source）显示了对该分区内所有子分区的访问；即子分区 1 到 3，这对应于 `emp_comp` 表的子分区 13 到 15。

现在考虑以下语句：

```
EXPLAIN PLAN FOR 
  SELECT * 
  FROM   emp_comp 
  WHERE  department_id = 20; 

------------------------------------------------------------------------
| Id | Operation              |Name    |Rows | Bytes |Cost|Pstart|Pstop|
------------------------------------------------------------------------
|  0 | SELECT STATEMENT       |          | 101 | 13433 | 78 |    |     |
|  1 |  PARTITION RANGE ALL   |          | 101 | 13433 | 78 |  1 |   5 |
|  2 |   PARTITION HASH SINGLE|          | 101 | 13433 | 78 |  3 |   3 |
|* 3 |    TABLE ACCESS FULL   | EMP_COMP | 101 | 13433 | 78 |    |     |
------------------------------------------------------------------------
```

在上一个示例中，谓词（predicate）`deptno=20` 使得可以在每个分区内对哈希维度进行裁剪（pruning）。因此，Oracle Database 只需访问单个子分区。该子分区的编号在编译时即可确定，因此不需要哈希分区行源。

最后，考虑以下语句：

```
VARIABLE dno NUMBER; 
EXPLAIN PLAN FOR 
  SELECT * 
  FROM   emp_comp 
  WHERE  department_id = :dno; 

-----------------------------------------------------------------------
| Id| Operation              | Name    |Rows| Bytes |Cost|Pstart|Pstop|
-----------------------------------------------------------------------
| 0 | SELECT STATEMENT       |          | 101| 13433 | 78 |     |     |
| 1 |  PARTITION RANGE ALL   |          | 101| 13433 | 78 |   1 |   5 |
| 2 |   PARTITION HASH SINGLE|          | 101| 13433 | 78 | KEY | KEY |
|*3 |    TABLE ACCESS FULL   | EMP_COMP | 101| 13433 | 78 |     |     |
-----------------------------------------------------------------------
```

最后两个示例相同，只是 `department_id` = :`dno` 取代了 `deptno=20`。在最后一种情况下，子分区的编号在编译时未知，因此分配了一个哈希分区行源。该行源的选项为 `SINGLE`，因为 Oracle Database 在每个分区内仅访问一个子分区。在第 2 步中，`PARTITION`\_`START` 和 `PARTITION`\_`STOP` 均设置为 `KEY`。该值表示 Oracle Database 在运行时确定子分区的数量。

##### 部分分区连接（Partial Partition-Wise Join）示例

在这些示例中，`PQ_DISTRIBUTE` 提示（hint）显式强制进行部分分区连接，因为查询优化器（query optimizer）本可以基于成本为此查询选择不同的计划。

示例 6-6 带范围分区（Range Partition）的部分分区连接

在以下示例中，数据库按分区列 `department_id` 连接 `emp_range_did` 并对其并行化。由于 `dept2` 表未分区，数据库可以使用部分分区连接。Oracle Database 在连接之前动态地对 `dept2` 表进行分区。

```
CREATE TABLE dept2 AS SELECT * FROM departments;
ALTER TABLE dept2 PARALLEL 2;

CREATE TABLE emp_range_did PARTITION BY RANGE(department_id)
   (PARTITION emp_p1 VALUES LESS THAN (150),
    PARTITION emp_p5 VALUES LESS THAN (MAXVALUE) )
  AS SELECT * FROM employees;

ALTER TABLE emp_range_did PARALLEL 2;

EXPLAIN PLAN FOR 
  SELECT /*+ PQ_DISTRIBUTE(d NONE PARTITION) ORDERED */ e.last_name, 
         d.department_name 
  FROM   emp_range_did e, dept2 d 
  WHERE  e.department_id = d.department_id;

-------------------------------------------------------------------------------------------
|Id| Operation                    |Name   |Row|Byte|Cost|Pstart|Pstop|TQ|IN-OUT|PQ Distrib|
-------------------------------------------------------------------------------------------
| 0| SELECT STATEMENT             |             |284 |16188|6|  | |       |    |          |
| 1|  PX COORDINATOR              |             |    |     | |  | |       |    |          |
| 2|   PX SEND QC (RANDOM)        |:TQ10001     |284 |16188|6|  | | Q1,01 |P->S|QC (RAND) |
|*3|    HASH JOIN                 |             |284 |16188|6|  | | Q1,01 |PCWP|          |
| 4|     PX PARTITION RANGE ALL   |             |284 |7668 |2|1 |2| Q1,01 |PCWC|          |
| 5|      TABLE ACCESS FULL       |EMP_RANGE_DID|284 |7668 |2|1 |2| Q1,01 |PCWP|          |
| 6|     BUFFER SORT              |             |    |     | |  | | Q1,01 |PCWC|          |
| 7|      PX RECEIVE              |             | 21 | 630 |2|  | | Q1,01 |PCWP|          |
| 8|       PX SEND PARTITION (KEY)|:TQ10000     | 21 | 630 |2|  | |       |S->P|PART (KEY)|
| 9|        TABLE ACCESS FULL     |DEPT2        | 21 | 630 |2|  | |       |    |          |
-------------------------------------------------------------------------------------------
```

执行计划显示，`dept2` 表被串行扫描，所有与 `emp_range_did (department_id)` 的分区列值相同的行，都通过 `PART (KEY)`（即分区键）表队列发送到执行部分分区连接的同一并行执行服务器。

示例 6-7 带复合分区（Composite Partition）的部分分区连接

在以下示例中，`emp_comp` 按分区列进行连接并被并行化，由于 `dept2` 未分区，因此可以使用部分分区连接。数据库在连接之前动态地对 `dept2` 表进行分区。

```
ALTER TABLE emp_comp PARALLEL 2; 

EXPLAIN PLAN FOR 
  SELECT /*+ PQ_DISTRIBUTE(d NONE PARTITION) ORDERED */ e.last_name, 
         d.department_name 
  FROM   emp_comp e, dept2 d 
  WHERE  e.department_id = d.department_id;

SELECT PLAN_TABLE_OUTPUT FROM TABLE(DBMS_XPLAN.DISPLAY());

-------------------------------------------------------------------------------------------
| Id| Operation              | Name  |Rows |Bytes |Cost|Pstart|Pstop|TQ |IN-OUT|PQ Distrib|
-------------------------------------------------------------------------------------------
| 0 | SELECT STATEMENT            |        | 445 |17800| 5 |  |   |       |    |          |
| 1 |  PX COORDINATOR             |        |     |     |   |  |   |       |    |          |
| 2 |   PX SEND QC (RANDOM)       |:TQ10001| 445 |17800| 5 |  |   | Q1,01 |P->S| QC (RAND)|
|*3 |    HASH JOIN                |        | 445 |17800| 5 |  |   | Q1,01 |PCWP|          |
| 4 |     PX PARTITION RANGE ALL  |        | 107 | 1070| 3 |1 | 5 | Q1,01 |PCWC|          |
| 5 |      PX PARTITION HASH ALL  |        | 107 | 1070| 3 |1 | 3 | Q1,01 |PCWC|          |
| 6 |       TABLE ACCESS FULL     |EMP_COMP| 107 | 1070| 3 |1 | 15| Q1,01 |PCWP|          |
| 7 |     PX RECEIVE              |        |  21 |  630| 1 |  |   | Q1,01 |PCWP|          |
| 8 |      PX SEND PARTITION (KEY)|:TQ10000|  21 |  630| 1 |  |   | Q1,00 |P->P|PART (KEY)|
| 9 |       PX BLOCK ITERATOR     |        |  21 |  630| 1 |  |   | Q1,00 |PCWC|          |
|10 |        TABLE ACCESS FULL    |DEPT2   |  21 |  630| 1 |  |   | Q1,00 |PCWP|          |
-------------------------------------------------------------------------------------------
```

该计划显示，优化器从两个列之一选择了部分分区连接。`PX SEND` 节点类型为 `PARTITION (KEY)`，`PQ Distrib` 列包含文本 `PART (KEY)`（即分区键）。这意味着 `dept2` 表基于连接列 `department_id` 被重新分区，以便发送到执行 `EMP_COMP` 扫描和连接操作的并行执行服务器。

##### 完全分区连接（Full Partition-Wise Join）示例

在此示例中，`emp_comp` 和 `dept_hash` 按各自的哈希分区列进行连接，从而可以使用完全分区连接。

在计划表输出中，`PARTITION HASH` 行源出现在连接行源之上。

```
CREATE TABLE dept_hash
   PARTITION BY HASH(department_id)
   PARTITIONS 3
   PARALLEL 2
   AS SELECT * FROM departments;

EXPLAIN PLAN FOR 
  SELECT /*+ PQ_DISTRIBUTE(e NONE NONE) ORDERED */ e.last_name,
         d.department_name
  FROM   emp_comp e, dept_hash d
  WHERE  e.department_id = d.department_id;

-------------------------------------------------------------------------------------------
|Id| Operation                  | Name |Rows|Bytes|Cost|Pstart|Pstop|TQ |IN-OUT|PQ Distrib|
-------------------------------------------------------------------------------------------
| 0| SELECT STATEMENT           |          | 106 | 2544 |8|  |   |       |      |         |
| 1|  PX COORDINATOR            |          |     |      | |  |   |       |      |         |
| 2|   PX SEND QC (RANDOM)      |:TQ10000  | 106 | 2544 |8|  |   | Q1,00 | P->S |QC (RAND)|
| 3|    PX PARTITION HASH ALL   |          | 106 | 2544 |8|1 | 3 | Q1,00 | PCWC |         |
|*4|     HASH JOIN              |          | 106 | 2544 |8|  |   | Q1,00 | PCWP |         |
| 5|      PX PARTITION RANGE ALL|          | 107 | 1070 |3|1 | 5 | Q1,00 | PCWC |         |
| 6|       TABLE ACCESS FULL    |EMP_COMP  | 107 | 1070 |3|1 |15 | Q1,00 | PCWP |         |
| 7|      TABLE ACCESS FULL     |DEPT_HASH |  27 |  378 |4|1 | 3 | Q1,00 | PCWP |         |
-------------------------------------------------------------------------------------------
```

在计划表输出中，`PX PARTITION HASH` 行源出现在连接行源之上，而 `PX PARTITION RANGE` 行源出现在对 `emp_comp` 的扫描之上。每个并行执行服务器执行 `emp_comp` 的整个哈希分区与 `dept_hash` 的整个分区之间的连接。

##### INLIST ITERATOR 与 EXPLAIN PLAN 示例

如果索引实现 `IN` 列表谓词，则 `EXPLAIN PLAN` 输出中会出现 `INLIST ITERATOR` 操作。

考虑以下语句：

```
SELECT * FROM emp WHERE empno IN (7876, 7900, 7902);
```

`EXPLAIN PLAN` 输出如下所示：

```
OPERATION          OPTIONS           OBJECT_NAME
----------------   ---------------   -------------- 
SELECT STATEMENT
INLIST ITERATOR
TABLE ACCESS       BY ROWID          EMP
INDEX              RANGE SCAN        EMP_EMPNO
```

`INLIST ITERATOR` 操作会针对 `IN` 列表谓词中的每个值，对计划中的下一个操作进行迭代。以下各节描述了分区表和索引的三种可能的 `IN` 列表列类型。

##### 当 IN 列表列为索引列时：示例

如果 `IN` 列表列 `empno` 是索引列但不是分区列，则 `IN` 列表运算符在计划中出现在表操作之前、分区操作之后。

```
OPERATION        OPTIONS              OBJECT_NAME PARTIT_START PARTITI_STOP
---------------- ------------         ----------- ------------ ------------ 
SELECT STATEMENT 
PARTITION RANGE  ALL                             KEY(INLIST)    KEY(INLIST)
INLIST ITERATOR
TABLE ACCESS     BY LOCAL INDEX ROWID EMP          KEY(INLIST)  KEY(INLIST)
INDEX            RANGE SCAN           EMP_EMPNO    KEY(INLIST)  KEY(INLIST)
```

分区起始键和停止键上的 `KEY(INLIST)` 标记指定 `IN` 列表谓词出现在索引起始键和停止键上。

##### 当 IN 列表列既是索引列又是分区列时：示例

如果 `empno` 既是索引列又是分区列，则计划在分区操作之前包含 `INLIST ITERATOR` 操作。

```
OPERATION        OPTIONS              OBJECT_NAME PARTITION_START PARTITION_STOP
---------------- ------------         ----------- --------------- --------------
SELECT STATEMENT
INLIST ITERATOR
PARTITION RANGE  ITERATOR                         KEY(INLIST)     KEY(INLIST)
TABLE ACCESS     BY LOCAL INDEX ROWID EMP         KEY(INLIST)     KEY(INLIST)
INDEX            RANGE SCAN           EMP_EMPNO   KEY(INLIST)     KEY(INLIST)
```

##### 当 IN 列表列为分区列时：示例

如果 `empno` 是分区列且不存在索引，则不会分配 `INLIST ITERATOR` 操作。

```
OPERATION         OPTIONS        OBJECT_NAME   PARTITION_START   PARTITION_STOP
----------------  ------------   -----------   ---------------   --------------
SELECT STATEMENT
PARTITION RANGE   INLIST                       KEY(INLIST)       KEY(INLIST)
TABLE ACCESS      FULL           EMP           KEY(INLIST)       KEY(INLIST)
```

如果 `emp_empno` 是位图索引（bitmap index），则计划如下：

```
OPERATION          OPTIONS           OBJECT_NAME
----------------   ---------------   -------------- 
SELECT STATEMENT
INLIST ITERATOR
TABLE ACCESS       BY INDEX ROWID    EMP
BITMAP CONVERSION  TO ROWIDS
BITMAP INDEX       SINGLE VALUE      EMP_EMPNO
```

##### 域索引（Domain Index）与 EXPLAIN PLAN 示例

可以使用 `EXPLAIN PLAN` 为域索引获取用户定义的 CPU 和 I/O 成本。

`EXPLAIN PLAN` 在 `PLAN_TABLE` 的 `OTHER` 列中显示域索引统计信息。例如，假设表 `emp` 具有用户定义的运算符 `CONTAINS`，并且在 `resume` 列上建有域索引 `emp_resume`，且 `emp_resume` 的索引类型支持运算符 `CONTAINS`。您可以对以下查询执行计划解释：

```
SELECT * FROM emp WHERE CONTAINS(resume, 'Oracle') = 1
```

数据库可能会显示以下计划：

```
OPERATION            OPTIONS      OBJECT_NAME     OTHER 
-----------------    -----------  ------------    ----------------
SELECT STATEMENT 
TABLE ACCESS         BY ROWID     EMP
DOMAIN INDEX                      EMP_RESUME      CPU: 300, I/O: 4
```

## 比较执行计划（Comparing Execution Plans）

计划比较工具接受一个参考计划（reference plan）和任意一组测试计划列表，并突出显示它们之间的差异。计划比较是逻辑层面的，而非逐行比较。

### 计划比较的目的

计划比较报告可识别差异的来源，帮助用户对计划可重现性问题进行分类排查。

计划比较报告在以下场景中尤其有用：

-   您想将性能正在回退的查询的当前计划与 AWR 中捕获的旧计划进行比较。
    
-   SQL 计划基线（SQL plan baseline）无法重现原本预期的计划，您想确定新计划与预期计划之间的差异。
    
-   您想确定添加提示、更改参数或创建索引将如何影响计划。
    
-   您想确定基于 SQL 配置文件（SQL profile）或由 SQL 性能分析器（SQL Performance Analyzer）生成的计划与原始计划有何不同。
    

### 计划比较的用户界面

可以使用 `DBMS_XPLAN.COMPARE_PLANS` 生成文本、XML 或 HTML 格式的报告。

比较计划报告格式

报告以摘要开始。`COMPARE PLANS REPORT` 部分包括运行报告的用户、所比较的计划数量等信息，如以下示例所示：

```
COMPARE PLANS REPORT
-------------------------------------------------------------------------
  Current user           : SH
  Total number of plans  : 2
  Number of findings     : 1
-------------------------------------------------------------------------
```

报告的 `COMPARISON DETAILS` 部分包含以下信息：

-   计划信息
    
    该信息包括计划编号、计划来源、计划属性（因来源而异）、解析模式（parsing schema）和 SQL 文本。
    
-   计划
    
    本部分显示计划行，包括谓词和注释。
    
-   比较结果
    
    本部分汇总比较发现，突出显示逻辑差异，如连接顺序、连接方法、访问路径（access path）和并行分发方法。发现从编号 `1` 开始。对于与特定查询块（query block）相关的发现，文本以查询块名称开头。对于与特定对象别名相关的发现，文本以查询块名称和对象别名开头。以下
    
    ```
    Comparison Results (1):
    -----------------------------
     1. Query block SEL$1, Alias PRODUCTS@SEL$1: Some columns (OPERATION,
        OPTIONS, OBJECT_NAME) do not match between the reference
        plan (id: 2) and the current plan (id: 2).
    ```
    

DBMS\_XPLAN.PLAN\_OBJECT\_LIST 表类型

`plan_object_list` 类型允许将通用对象列表作为 `DBMS_XPLAN.COMPARE_PLANS` 函数的输入。其语法如下：

```
TYPE plan_object_list IS TABLE OF generic_plan_object;
```

通用对象抽象了来自所有计划来源的计划共同属性。每个计划来源都是 `plan_object_list` 超类的子类。下表汇总了不同的计划来源。请注意，当可选参数为 null 时，它可能对应多个对象。例如，如果您未为 `cursor_cache_object` 指定子编号（child number），则它将匹配具有指定 SQL ID 的所有游标缓存（cursor cache）语句。

表 6-3 PLAN\_OBJECT\_LIST 的计划来源

| 计划来源 | 规格说明 | 描述 |
| ------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 计划表（Plan table）| ``` plan_table_object(owner, plan_table_name, statement_id, plan_id) ```   | 参数如下：-   `owner`—计划表的所有者 -   `plan_table_name`—计划表的名称 -   `statement_id`—语句的 ID（可选） -   `plan_id`—计划的 ID（可选）                                                                                      |
| 游标缓存（Cursor cache）| ``` cursor_cache_object(sql_id, child_number) ```                          | 参数如下：-   `sql_id`—计划的 SQL ID -   `child_number`—计划在游标缓存中的子编号（可选）                                                                                                                                          |
| AWR                 | ``` awr_object(sql_id, dbid, con_dbid, plan_hash_value) ```                | 参数如下：-   `sql_id`—计划的 SQL ID -   `dbid`—数据库 ID（可选） -   `con_dbid`—CDB ID（可选） -   `plan_hash_value`—计划的哈希值（可选）                                                                                        |
| SQL 调优集（SQL tuning set）| ``` sqlset_object (sqlset_owner, sqlset_name, sql_id, plan_hash_value) ``` | 参数如下：-   `sqlset_owner`—SQL 调优集的所有者 -   `sqlset_name`—SQL 调优集的名称 -   `sql_id`—计划的 SQL ID -   `plan_hash_value`—计划的哈希值（可选）                                                                          |
| SQL 计划管理（SQL plan management）| ``` spm_object (sql_handle, plan_name) ```                              | 参数如下：-   `sql_handle`—受 SQL 计划管理保护的计划的 SQL 句柄 -   `plan_name`—SQL 计划基线的名称（可选）                                                                                                                         |
| SQL 配置文件（SQL profile）| ``` sql_profile_object (profile_name) ```                                  | `profile_name` 参数指定 SQL 配置文件的名称。                                                                                                                                                                                       |
| 顾问（Advisor）     | ``` advisor_object (task_name, execution_name, sql_id, plan_id) ```        | 参数如下：-   `task_name`—顾问任务的名称 -   `execution_name`—任务执行的名称 -   `sql_id`—计划的 SQL ID -   `plan_id`—顾问计划 ID（可选）                                                                                          |

DBMS\_XPLAN.COMPARE\_PLANS 函数

计划比较工具的接口是以下函数：

```
DBMS_XPLAN.COMPARE_PLANS(
    reference_plan        IN generic_plan_object,
    compare_plan_list     IN plan_object_list,
    type                  IN VARCHAR2 := 'TEXT',
    level                 IN VARCHAR2 := 'TYPICAL',
    section               IN VARCHAR2 := 'ALL')
RETURN CLOB;
```

下表描述了用于指定待比较计划的参数。

表 6-4 COMPARE\_PLANS 函数的参数

| 参数                | 描述                                                                               |
| ------------------- | ---------------------------------------------------------------------------------- |
| `reference_plan`    | 指定类型为 `generic_plan_object` 的单个计划。                                      |
| `compare_plan_list` | 指定计划对象列表。一个对象可能对应一个或多个计划。                                 |

示例 6-8 比较子游标（Child Cursor）中的计划

此示例比较 SQL ID 为 `8mkxm7ur07za0` 的子游标 2 的计划与同一 SQL ID 的子游标 4 的计划。

```
VAR v_report CLOB;

BEGIN
  :v_report := DBMS_XPLAN.COMPARE_PLANS(
    reference_plan    => CURSOR_CACHE_OBJECT('8mkxm7ur07za0', 2),
    compare_plan_list => PLAN_OBJECT_LIST(CURSOR_CACHE_OBJECT('8mkxm7ur07za0', 4)));
END;
/

PRINT v_report
```

示例 6-9 将子游标中的计划与 SQL 计划基线中的计划进行比较

此示例比较 SQL ID 为 `8mkxm7ur07za0` 的子游标 2 的计划与 SQL 计划基线中的计划。该基线查询的 SQL 句柄（SQL handle）为 `SQL_024d0f7d21351f5d`，计划名称为 `SQL_PLAN_sdfjkd`。

```
VAR v_report CLOB;
BEGIN
  :v_report := DBMS_XPLAN.COMPARE_PLANS( -
    reference_plan    => CURSOR_CACHE_OBJECT('8mkxm7ur07za0', 2),
    compare_plan_list => PLAN_OBJECT_LIST(SPM_OBJECT('SQL_024d0f7d21351f5d', 'SQL_PLAN_sdfjkd')));
END;

PRINT v_report
```

示例 6-10 将一个计划与来自多个来源的计划进行比较

此示例仅输出摘要部分。程序将 SQL ID 为 `8mkxm7ur07za0` 的子游标 2 的计划与以下列表中的每个计划进行比较：

-   共享 SQL 区（shared SQL area）中为 SQL ID `8mkxm7ur07za0` 生成的所有计划
    
-   SQL 调优集 `SH. SQLT_WORKLOAD` 中为 SQL ID `6vfqvav0rgyad` 生成的所有计划
    
-   AWR 中为数据库 ID 5 和 SQL ID `6vfqvav0rgyad` 捕获的所有计划
    
-   句柄为 `SQL_024d0f7d21351f5d`、名称为 `SQL_PLAN_sdfjkd` 的查询的计划基线
    
-   存储在 `sh.plan_table` 中、由 `plan_id=38` 标识的计划
    
-   由 SQL 配置文件名称 `pe3r3ejsfd` 标识的计划
    
-   SQL 顾问中存储的、由任务名称 `TASK_1228`、执行名称 `EXEC_1928` 和 SQL ID `8mkxm7ur07za0` 标识的所有计划
    

```
VAR v_report CLOB
BEGIN
  :v_report := DBMS_XPLAN.COMPARE_PLANS(
    reference_plan    => CURSOR_CACHE_OBJECT('8mkxm7ur07za0', 2),
    compare_plan_list => plan_object_list(
         cursor_cache_object('8mkxm7ur07za0'),
         sqlset_object('SH', 'SQLT_WORKLOAD', '6vfqvav0rgyad'),
         awr_object('6vfqvav0rgyad', 5),
         spm_object('SQL_024d0f7d21351f5d', 'SQL_PLAN_sdfjkd'),
         plan_table_object('SH', 'plan_table', 38),
         sql_profile_object('pe3r3ejsfd'), 
         advisor_object('TASK_1228', 'EXEC_1928', '8mkxm7ur07za0')),
    type              => 'XML', 
    level             => 'ALL',
    section => 'SUMMARY');
END;
/

PRINT v_report
```

> 注：
> 
> 有关 `DBMS_XPLAN` 包的更多信息，请参阅 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-BAD480AA-351A-48FE-A8E7-F0D8EF643EBF)

### 比较执行计划：教程

要比较计划，请使用 `DBMS_XPLAN.COMPARE_PLANS` 函数。

在本教程中，您将比较两个不同的查询。比较计划报告显示，优化器（optimizer）能够在其中一个查询中使用连接消除（join elimination）转换，而另一个查询则不能。

前提条件

本教程假定用户 `sh` 执行了以下查询：

```
select count(*) 
from   products p, sales s 
where  p.prod_id = s.prod_id 
and    p.prod_min_price > 200;

select count(*) 
from   products p, sales s 
where  p.prod_id = s.prod_id 
and    s.quantity_sold = 43;
```

要比较执行计划：

1.  启动 SQL\*Plus，并以管理权限登录数据库。
    
2.  查询 `V$SQL` 以确定这两个查询的 SQL ID。
    
    以下查询在 `V$SQL` 中查找包含字符串 `products` 的查询：
    
    ```
    SET LINESIZE 120
    COL SQL_ID FORMAT a20
    COL SQL_TEXT FORMAT a60
    
    SELECT SQL_ID, SQL_TEXT
    FROM   V$SQL
    WHERE  SQL_TEXT LIKE '%products%'
    AND    SQL_TEXT NOT LIKE '%SQL_TEXT%'
    ORDER BY SQL_ID;
    
    SQL_ID            SQL_TEXT
    ----------------- ------------------------------------------------
    0hxmvnfkasg6q     select count(*) from products p, sales s where  
                      p.prod_id = s.prod_id and s.quantity_sold = 43
    
    10dqxjph6bwum     select count(*) from products p, sales s where
                      p.prod_id = s.prod_id and p.prod_min_price > 200
    ```
    
3.  以用户 `sh` 身份登录数据库。
    
4.  执行 `DBMS_XPLAN.COMPARE_PLANS` 函数，并指定在上一步骤中获得的 SQL ID。
    
    例如，执行以下程序：
    
    ```
    VARIABLE v_rep CLOB
    
    BEGIN
      :v_rep := DBMS_XPLAN.COMPARE_PLANS( 
        reference_plan    => cursor_cache_object('0hxmvnfkasg6q', NULL),
        compare_plan_list => plan_object_list(cursor_cache_object('10dqxjph6bwum', NULL)),
        type              => 'TEXT',
        level             => 'TYPICAL', 
        section           => 'ALL');
    END;
    /
    ```
    
5.  打印报告。
    
    例如，运行以下查询：
    
    ```
    SET PAGESIZE 50000
    SET LONG 100000
    SET LINESIZE 210
    COLUMN report FORMAT a200
    SELECT :v_rep REPORT FROM DUAL;
    ```
    
    以下示例报告的 `Comparison Results`（比较结果）部分显示，只有第一个查询使用了连接消除转换：
    
    ```
    REPORT
    ---------------------------------------------------------------------------------------
    
    COMPARE PLANS REPORT
    ---------------------------------------------------------------------------------------
      Current user           : SH
      Total number of plans  : 2
      Number of findings     : 1
    ---------------------------------------------------------------------------------------
    
    COMPARISON DETAILS
    ---------------------------------------------------------------------------------------
     Plan Number            : 1 (Reference Plan)
     Plan Found             : Yes
     Plan Source            : Cursor Cache
     SQL ID                 : 0hxmvnfkasg6q
     Child Number           : 0
     Plan Database Version  : 19.0.0.0
     Parsing Schema         : "SH"
     SQL Text               : select count(*) from products p, sales s where
                            p.prod_id = s.prod_id and s.quantity_sold = 43
    
    Plan
    -----------------------------
    
     Plan Hash Value  : 3519235612
    
    -------------------------------------------------------------------------
    | Id  | Operation              | Name  | Rows | Bytes | Cost | Time     |
    -------------------------------------------------------------------------
    |   0 | SELECT STATEMENT       |       |      |       |  469 |          |
    |   1 |   SORT AGGREGATE       |       |    1 |     3 |      |          |
    |   2 |    PARTITION RANGE ALL |       |    1 |     3 |  469 | 00:00:01 |
    | * 3 |     TABLE ACCESS FULL  | SALES |    1 |     3 |  469 | 00:00:01 |
    -------------------------------------------------------------------------
    
    Predicate Information (identified by operation id):
    ------------------------------------------
    * 3 - filter("S"."QUANTITY_SOLD"=43)
    
    ---------------------------------------------------------------------------------------
     Plan Number            : 2
     Plan Found             : Yes
     Plan Source            : Cursor Cache
     SQL ID                 : 10dqxjph6bwum
     Child Number           : 0
     Plan Database Version  : 19.0.0.0
     Parsing Schema         : "SH"
     SQL Text               : select count(*) from products p, sales s where
                            p.prod_id = s.prod_id and p.prod_min_price > 200
    
    Plan
    -----------------------------
    
     Plan Hash Value  : 3037679890
    
    ---------------------------------------------------------------------------------------
    |Id| Operation                         | Name           | Rows  | Bytes   |Cost |Time |
    ---------------------------------------------------------------------------------------
    | 0| SELECT STATEMENT                  |                |       |         |34|        |
    | 1|   SORT AGGREGATE                  |                |     1 |      13 |  |        |
    |*2|    HASH JOIN                      |                |781685 |10161905 |34|00:00:01|
    |*3|     TABLE ACCESS FULL             | PRODUCTS       |    61 |     549 | 2|00:00:01|
    | 4|     PARTITION RANGE ALL           |                |918843 | 3675372 |29|00:00:01|
    | 5|      BITMAP CONVERSION TO ROWIDS  |                |918843 | 3675372 |29|00:00:01|
    | 6|       BITMAP INDEX FAST FULL SCAN | SALES_PROD_BIX |       |         |  |        |
    ---------------------------------------------------------------------------------------
    
    Predicate Information (identified by operation id):
    ------------------------------------------
    * 2 - access("P"."PROD_ID"="S"."PROD_ID")
    * 3 - filter("P"."PROD_MIN_PRICE">200)
    
    
    Notes
    -----
    - This is an adaptive plan
    
    
    Comparison Results (1):
    -----------------------------
     1. Query block SEL$1: Transformation JOIN REMOVED FROM QUERY BLOCK occurred
        only in the reference plan (result query block: SEL$A43D1678).
    ```
    

> 另请参阅：
> 
> 有关 `DBMS_XPLAN` 包的详细信息，请参见 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-BAD480AA-351A-48FE-A8E7-F0D8EF643EBF)

### 比较执行计划：示例

这些示例演示了如何为 `sh` 模式中表的查询生成比较计划报告。

示例 6-11 比较解释计划与游标中的计划

此示例解释 `sh` 模式中表的查询计划，然后执行该查询：

```
EXPLAIN PLAN 
  SET STATEMENT_ID='TEST' FOR
  SELECT c.cust_city, SUM(s.quantity_sold)
  FROM   customers c, sales s, products p
  WHERE  c.cust_id=s.cust_id
  AND    p.prod_id=s.prod_id
  AND    prod_min_price>100
  GROUP BY c.cust_city;

SELECT c.cust_city, SUM(s.quantity_sold)
FROM   customers c, sales s, products p
WHERE  c.cust_id=s.cust_id
AND    p.prod_id=s.prod_id
AND    prod_min_price>100
GROUP BY c.cust_city;
```

假定所执行查询的 SQL ID 为 `9mp7z6qq83k5y`。以下 PL/SQL 程序比较 `PLAN_TABLE` 中的计划与共享 SQL 区（shared SQL area）中的计划：

```
BEGIN
  :v_rep := DBMS_XPLAN.COMPARE_PLANS(
    reference_plan    => plan_table_object('SH', 'PLAN_TABLE', 'TEST', NULL),
    compare_plan_list => plan_object_list(cursor_cache_object('9mp7z6qq83k5y')),
    type              => 'TEXT', 
    level             => 'TYPICAL',
    section           => 'ALL');
END;
/

PRINT v_rep
```

以下示例报告显示这两个计划相同：

```
COMPARE PLANS REPORT
-------------------------------------------------------------------------
  Current user           : SH
  Total number of plans  : 2
  Number of findings     : 1
-------------------------------------------------------------------------

COMPARISON DETAILS
-------------------------------------------------------------------------
 Plan Number            : 1 (Reference Plan)
 Plan Found             : Yes
 Plan Source            : Plan Table
 Plan Table Owner       : SH
 Plan Table Name        : PLAN_TABLE
 Statement ID           : TEST
 Plan ID                : 52
 Plan Database Version  : 19.0.0.0
 Parsing Schema         : "SH"
 SQL Text               : No SQL Text

Plan
-----------------------------
 Plan Hash Value  : 3473931970

--------------------------------------------------------------------------
| Id| Operation                | Name    | Rows | Bytes  |Cost| Time     |
--------------------------------------------------------------------------
|  0| SELECT STATEMENT         |         |   620|   22320|1213| 00:00:01 |
|  1|   HASH GROUP BY          |         |   620|   22320|1213| 00:00:01 |
|* 2|    HASH JOIN             |         |160348| 5772528|1209| 00:00:01 |
|  3|     TABLE ACCESS FULL    |CUSTOMERS| 55500|  832500| 414| 00:00:01 |
|* 4|     HASH JOIN            |         |160348| 3367308| 472| 00:00:01 |
|* 5|      TABLE ACCESS FULL   |PRODUCTS |    13|     117|   2| 00:00:01 |
|  6|      PARTITION RANGE ALL |         |918843|11026116| 467| 00:00:01 |
|  7|       TABLE ACCESS FULL  |SALES    |918843|11026116| 467| 00:00:01 |
--------------------------------------------------------------------------

Predicate Information (identified by operation id):
------------------------------------------
* 2 - access("C"."CUST_ID"="S"."CUST_ID")
* 4 - access("P"."PROD_ID"="S"."PROD_ID")
* 5 - filter("PROD_MIN_PRICE">100)

Notes
-----
- This is an adaptive plan

--------------------------------------------------------------------------
 Plan Number            : 2
 Plan Found             : Yes
 Plan Source            : Cursor Cache
 SQL ID                 : 9mp7z6qq83k5y
 Child Number           : 0
 Plan Database Version  : 19.0.0.0
 Parsing Schema         : "SH"
 SQL Text               : select c.cust_city, sum(s.quantity_sold) from
                        customers c, sales s, products p where
                        c.cust_id=s.cust_id and p.prod_id=s.prod_id and
                        prod_min_price>100 group by c.cust_city

Plan
-----------------------------
 Plan Hash Value  : 3473931970

---------------------------------------------------------------------------
| Id  | Operation              | Name     | Rows | Bytes  | Cost|Time     |
---------------------------------------------------------------------------
|  0| SELECT STATEMENT         |          |      |        |1213 |         |
|  1|   HASH GROUP BY          |          |   620|   22320|1213 |00:00:01 |
|* 2|    HASH JOIN             |          |160348| 5772528|1209 |00:00:01 |
|  3|     TABLE ACCESS FULL    |CUSTOMERS | 55500|  832500| 414 |00:00:01 |
|* 4|     HASH JOIN            |          |160348| 3367308| 472 |00:00:01 |
|* 5|      TABLE ACCESS FULL   |PRODUCTS  |    13|     117|   2 |00:00:01 |
|  6|      PARTITION RANGE ALL |          |918843|11026116| 467 |00:00:01 |
|  7|       TABLE ACCESS FULL  |SALES     |918843|11026116| 467 |00:00:01 |
---------------------------------------------------------------------------

Predicate Information (identified by operation id):
------------------------------------------
* 2 - access("C"."CUST_ID"="S"."CUST_ID")
* 4 - access("P"."PROD_ID"="S"."PROD_ID")
* 5 - filter("PROD_MIN_PRICE">100)

Notes
-----
- This is an adaptive plan

Comparison Results (1):
-----------------------------
 1. The plans are the same.
```

示例 6-12 比较基线中的计划与 SQL 调优集（SQL Tuning Set）中的计划

假定您想要比较以下查询的计划，这两个查询仅子查询中包含的 `NO_MERGE` 提示（hint）不同：

```
SELECT c.cust_city, SUM(s.quantity_sold)
FROM   customers c, sales s, 
       (SELECT prod_id FROM products WHERE prod_min_price>100) p
WHERE  c.cust_id=s.cust_id
AND    p.prod_id=s.prod_id
GROUP BY c.cust_city;

SELECT c.cust_city, SUM(s.quantity_sold)
FROM   customers c, sales s, 
       (SELECT /*+ NO_MERGE */ prod_id FROM products WHERE prod_min_price>100) 
WHERE  c.cust_id=s.cust_id
AND    p.prod_id=s.prod_id
GROUP BY c.cust_city;
```

第一个查询的计划被捕获在 SQL 计划管理（SQL Plan Management）基线中，其 SQL 句柄为 `SQL_c522f5888cc4613e`。第二个查询的计划存储在名为 `MYSTS1` 的 SQL 调优集中，其 SQL ID 为 `d07p7qmrm13nc`。运行以下 PL/SQL 程序以比较这些计划：

```
VAR v_rep CLOB

BEGIN 
  v_rep := DBMS_XPLAN.COMPARE_PLANS(
   reference_plan    => spm_object('SQL_c522f5888cc4613e'),
   compare_plan_list => plan_object_list(sqlset_object('SH', 'MYSTS1', 'd07p7qmrm13nc', null)),
   type              => 'TEXT',
   level             => 'TYPICAL',
   section           => 'ALL');
END;
/

PRINT v_rep
```

以下输出显示，只有与不带提示的查询对应的参考计划使用了视图合并（view merge）：

```
--------------------------------------------------------------------------- 
COMPARE PLANS REPORT
---------------------------------------------------------------------------
Current user       : SH 
Total number of plans : 2 
Number of findings     : 1
---------------------------------------------------------------------------

COMPARISON DETAILS
---------------------------------------------------------------------------
Plan Number            : 1 (Reference Plan)
Plan Found             : Yes
Plan Source            : SQL Plan Baseline
SQL Handle             : SQL_c522f5888cc4613e
Plan Name              : SQL_PLAN_ca8rpj26c8s9y7c2279c4 
Plan Database Version  : 19.0.0.0
Parsing Schema         : "SH"
SQL Text               : select c.cust_city, sum(s.quantity_sold) from 
                       customers c, sales s, (select prod_id from 
                       products where prod_min_price>100) p where 
                       c.cust_id=s.cust_id and p.prod id=s.prod_id 
                       group by c.cust_city

Plan
-----------------------------

Plan Hash Value  : 2082634180
---------------------------------------------------------------------------
| Id | Operation                | Name      |Rows |Bytes |Cost | Time     |
---------------------------------------------------------------------------
|  0 | SELECT STATEMENT         |           |     |      |  22 |          |
|  1 |   HASH GROUP BY          |           | 300 |11400 |  22 | 00:00:01 |
|  2 |    HASH JOIN             |           | 718 |27284 |  21 | 00:00:01 |
|  3 |     TABLE ACCESS FULL    | CUSTOMERS | 630 | 9450 |   5 | 00:00:01 |
|  4 |     HASH JOIN            |           | 718 |16514 |  15 | 00:00:01 |
|  5 |      TABLE ACCESS FULL   | PRODUCTS  | 573 | 5730 |   9 | 00:00:01 |
|  6 |      PARTITION RANGE ALL |           | 960 |12480 |   5 | 00:00:01 |
|  7 |       TABLE ACCESS FULL  | SALES     | 960 |12480 |   5 | 00:00:01 |
---------------------------------------------------------------------------

---------------------------------------------------------------------------
Plan Number            : 2
Plan Found             : Yes
Plan Source            : SQL Tuning Set 
SQL Tuning Set Owner   : SH
SQL Tuning Set Name    : MYSTS1
SQL ID                 : d07p7qmrm13nc
Plan Hash Value        : 655891922 
Plan Database Version  : 19.0.0.0 
Parsing Schema         : "SH"
SQL Text               : select c.cust_city, sum(s.quantity_sold) from 
                       customers c, sales s, (select /*+ NO_MERGE */ 
                       prod_id from products where prod_min_price>100) 
                       p where c.cust_id=s.cust_id and 
                       p.prod_id=s.prod_id group by c.cust_city

Plan
-----------------------------

Plan Hash Value  : 655891922
-------------------------------------------------------------------------
|Id | Operation                | Name      |Rows | Bytes |Cost| Time    |
-------------------------------------------------------------------------
| 0 | SELECT STATEMENT         |           |     |       | 23 |         |
| 1 |   HASH GROUP BY          |           | 300 |  9900 | 23 |00:00:01 |
| 2 |    HASH JOIN             |           | 718 | 23694 | 21 |00:00:01 |
| 3 |     HASH JOIN            |           | 718 | 12924 | 15 |00:00:01 |
| 4 |      VIEW                |           | 573 |  2865 |  9 |00:00:01 |
| 5 |       TABLE ACCESS FULL  | PRODUCTS  | 573 |  5730 |  9 |00:00:01 |
| 6 |      PARTITION RANGE ALL |           | 960 | 12480 |  5 |00:00:01 |
| 7 |       TABLE ACCESS FULL  | SALES     | 960 | 12480 |  5 |00:00:01 |
| 8 |     TABLE ACCESS FULL    | CUSTOMERS | 630 |  9450 |  5 |00:00:01 |
-------------------------------------------------------------------------

Notes
-----
- This is an adaptive plan

Comparison Results (1):
-----------------------------
1. Query block SEL$1: Transformation VIEW MERGE occurred only in the 
reference plan (result query block: SEL$F5BB74E1).
```

示例 6-13 比较添加索引前后的计划

在此示例中，您将测试索引对查询计划的影响：

```
EXPLAIN PLAN 
  SET STATEMENT_ID='TST1' FOR 
  SELECT COUNT(*) FROM products WHERE prod_min_price>100;

CREATE INDEX newprodidx ON products(prod_min_price); 

EXPLAIN PLAN 
  SET STATEMENT_ID='TST2' FOR 
  SELECT COUNT(*) FROM products WHERE prod_min_price>100;
```

执行以下 PL/SQL 程序以生成报告：

```
VAR v_rep CLOB

BEGIN
  :v_rep := DBMS_XPLAN.COMPARE_PLANS(
    reference_plan    => plan_table_object('SH','PLAN_TABLE','TST1',NULL),
    compare_plan_list => plan_object_list(plan_table_object('SH','PLAN_TABLE','TST2',NULL)),
    TYPE              => 'TEXT',
    level             => 'TYPICAL',
    section           => 'ALL');
END;
/

PRINT v_rep
```

以下报告表明两个计划中的操作不同：

```
COMPARE PLANS REPORT
--------------------------------------------------------------------------
  Current user           : SH
  Total number of plans  : 2
  Number of findings     : 1
--------------------------------------------------------------------------

COMPARISON DETAILS
--------------------------------------------------------------------------
 Plan Number            : 1 (Reference Plan)
 Plan Found             : Yes
 Plan Source            : Plan Table
 Plan Table Owner       : SH
 Plan Table Name        : PLAN_TABLE
 Statement ID           : TST1
 Plan ID                : 56
 Plan Database Version  : 19.0.0.0
 Parsing Schema         : "SH"
 SQL Text               : No SQL Text

Plan
-----------------------------
 Plan Hash Value  : 3421487369

--------------------------------------------------------------------------
| Id  | Operation            | Name     | Rows | Bytes | Cost | Time     |
--------------------------------------------------------------------------
|   0 | SELECT STATEMENT     |          |    1 |     5 |    2 | 00:00:01 |
|   1 |   SORT AGGREGATE     |          |    1 |     5 |      |          |
| * 2 |    TABLE ACCESS FULL | PRODUCTS |   13 |    65 |    2 | 00:00:01 |
--------------------------------------------------------------------------

Predicate Information (identified by operation id):
------------------------------------------
* 2 - filter("PROD_MIN_PRICE">100)

--------------------------------------------------------------------------
 Plan Number            : 2
 Plan Found             : Yes
 Plan Source            : Plan Table
 Plan Table Owner       : SH
 Plan Table Name        : PLAN_TABLE
 Statement ID           : TST2
 Plan ID                : 57
 Plan Database Version  : 19.0.0.0
 Parsing Schema         : "SH"
 SQL Text               : No SQL Text

Plan
-----------------------------
 Plan Hash Value  : 2694011010

---------------------------------------------------------------------------
| Id  | Operation           | Name       | Rows | Bytes | Cost | Time     |
---------------------------------------------------------------------------
|   0 | SELECT STATEMENT    |            |    1 |     5 |    1 | 00:00:01 |
|   1 |   SORT AGGREGATE    |            |    1 |     5 |      |          |
| * 2 |    INDEX RANGE SCAN | NEWPRODIDX |   13 |    65 |    1 | 00:00:01 |
---------------------------------------------------------------------------

Predicate Information (identified by operation id):
------------------------------------------
* 2 - access("PROD_MIN_PRICE">100)

Comparison Results (1):
-----------------------------
 1. Query block SEL$1, Alias PRODUCTS@SEL$1: Some columns (OPERATION, 
    OPTIONS, OBJECT_NAME) do not match between the reference plan 
    (id: 2) and the current plan (id: 2).
```

示例 6-14 比较使用可见索引和不可见索引的计划

在此示例中，应用程序执行以下查询：

```
select count(*)
  from products p, sales s 
 where p.prod_id = s.prod_id
   and p.prod_status = 'obsolete';
```

此查询的计划使用两个索引：`sales_prod_bix` 和 `products_prod_status_bix`。数据库生成四个计划，分别使用两个索引可见与不可见的所有组合。假定 SQL 计划管理（SPM）在该查询的基线中接受以下计划：

-   `sales_prod_bix` 可见且 `products_prod_status_bix` 可见
    
-   `sales_prod_bix` 可见且 `products_prod_status_bix` 不可见
    
-   `sales_prod_bix` 不可见且 `products_prod_status_bix` 可见
    

您将两个索引都设为不可见，然后再次执行该查询。优化器无法使用不可见索引，因此生成了新计划。三个基线计划均依赖于至少一个索引可见，因而无法重现。因此，优化器使用新计划，并将其添加到该查询的 SQL 计划基线中。要比较当前共享 SQL 区中的计划（即参考计划）与基线中的全部四个计划，请执行以下 PL/SQL 代码：

```
VAR v_rep CLOB

BEGIN
  :v_rep := DBMS_XPLAN.COMPARE_PLANS(
    reference_plan    => cursor_cache_object('45ns3tzutg0ds'),
    compare_plan_list => plan_object_list(spm_object('SQL_aec814b0d452da8a')),
    TYPE              => 'TEXT',
    level             => 'TYPICAL',
    section           => 'ALL');
END;
/

PRINT v_rep
```

以下报告比较全部五个计划：

```
-----------------------------------------------------------------------------
COMPARE PLANS REPORT
-----------------------------------------------------------------------------
Current user       : SH
Total number of plans : 5
Number of findings     : 19
-----------------------------------------------------------------------------

COMPARISON DETAILS
-----------------------------------------------------------------------------
Plan Number            : 1 (Reference Plan)
Plan Found             : Yes
Plan Source            : Cursor Cache
SQL ID                 : 45ns3tzutg0ds
Child Number           : 0
Plan Database Version  : 19.0.0.0 
Parsing Schema         : "SH"
SQL Text               : select count(*) from products p, sales s where p.prod_id 
                       = s.prod_id and p.prod_status = 'obsolete'

Plan
-----------------------------

Plan Hash Value  : 1136711713
------------------------------------------------------------------------------
| Id  | Operation                | Name     | Rows | Bytes | Cost | Time     |
------------------------------------------------------------------------------
|   0 | SELECT STATEMENT         |          |      |       |   15 |          |
|   1 |   SORT AGGREGATE         |          |    1 |    30 |      |          |
| * 2 |    HASH JOIN             |          |  320 |  9600 |   15 | 00:00:01 |
|   3 |     JOIN FILTER CREATE   | :BF0000  |  255 |  6375 |    9 | 00:00:01 |
| * 4 |      TABLE ACCESS FULL   | PRODUCTS |  255 |  6375 |    9 | 00:00:01 |
|   5 |     JOIN FILTER USE      | :BF0000  |  960 |  4800 |    5 | 00:00:01 |
|   6 |      PARTITION RANGE ALL |          |  960 |  4800 |    5 | 00:00:01 |
| * 7 |       TABLE ACCESS FULL  | SALES    |  960 |  4800 |    5 | 00:00:01 |
------------------------------------------------------------------------------
Predicate Information (identified by operation id):
------------------------------------------
* 2 - access("P"."PROD_ID"="S"."PROD_ID")
* 4 - filter("P"."PROD_STATUS"='obsolete')
* 7 - filter(SYS_OP_BLOOM_FILTER(:BF0000,"S"."PROD_ID"))

Notes
-----
- baseline_repro_fail = yes

-----------------------------------------------------------------------------------
Plan Number            : 2
Plan Found             : Yes
Plan Source            : SQL Plan Baseline
SQL Handle             : SQL_aec814b0d452da8a
Plan Name              : SQL_PLAN_axk0nq3a55qna6e039463 
Plan Database Version  : 19.0.0.0
Parsing Schema         : "SH"
SQL Text               : select count(*) from products p, sales s where p.prod_id =
                       s.prod_id and p.prod_status = 'obsolete'

Plan
-----------------------------

Plan Hash Value  : 1845728355
-------------------------------------------------------------------------------------------
| Id| Operation                          | Name                    |Rows|Bytes|Cost| Time |
-------------------------------------------------------------------------------------------
|  0| SELECT STATEMENT                   |                         |  1|  30 |11 |00:00:01|
|  1|   SORT AGGREGATE                   |                         |  1|  30 |   |        |
| *2|    HASH JOIN                       |                         |320|9600 |11 |00:00:01|
|  3|     JOIN FILTER CREATE             | :BF0000                 |255|6375 | 5 |00:00:01|
| *4|      VIEW                          | index$_join$_001        |255|6375 | 5 |00:00:01|
| *5|       HASH JOIN                    |                         |   |     |   |        |
|  6|        BITMAP CONVERSION TO ROWIDS |                         |255|6375 | 1 |00:00:01|
| *7|         BITMAP INDEX SINGLE VALUE  | PRODUCTS_PROD_STATUS_BIX|   |     |   |        |
|  8|        INDEX FAST FULL SCAN        | PRODUCTS_PK             |255|6375 | 4 |00:00:01|
|  9|     JOIN FILTER USE                | :BF0000                 |960|4800 | 5 |00:00:01|
| 10|      PARTITION RANGE ALL           |                         |960|4800 | 5 |00:00:01|
|*11|       TABLE ACCESS FULL            | SALES                   |960|4800 | 5 |00:00:01|
-------------------------------------------------------------------------------------------

Predicate Information (identified by operation id):
------------------------------------------
* 2 - access("P"."PROD_ID"="S"."PROD_ID")
* 4 - filter("P"."PROD_STATUS"='obsolete')
* 5 - access(ROWID=ROWID)
* 7 - access("P"."PROD_STATUS"='obsolete')
* 11 - filter(SYS_OP_BLOOM_FILTER(:BF0000,"S"."PROD_ID"))

Comparison Results (4):
-----------------------------
1. Query block SEL$1, Alias P@SEL$1: Some lines (id: 4) in the reference plan are missing
in the current plan.
2. Query block SEL$1, Alias S@SEL$1: Some columns (ID) do not match between the reference
plan (id: 5) and the current plan (id: 9).
3. Query block SEL$1, Alias S@SEL$1: Some columns (ID, PARENT_ID, PARTITION_ID) do not 
match between the reference plan (id: 6) and the current plan (id: 10).
4. Query block SEL$1, Alias S@SEL$1: Some columns (ID, PARENT_ID, PARTITION_ID) do not
match between the reference plan (id: 7) and the current plan (id: 11).

-------------------------------------------------------------------------------------------
Plan Number            : 3
Plan Found             : Yes
Plan Source            : SQL Plan Baseline
SQL Handle             : SQL_aec814b0d452da8a
Plan Name              : SQL_PLAN_axk0nq3a55qna43c0d821 
Plan Database Version  : 19.0.0.0
Parsing Schema         : "SH"
SQL Text               : select count(*) from products p, sales s where p.prod_id = s.prod_id and 
                       p.prod_status = 'obsolete'

Plan
-----------------------------
Plan Hash Value  : 1136711713

------------------------------------------------------------------------------
| Id  | Operation                | Name     | Rows | Bytes | Cost | Time     |
------------------------------------------------------------------------------
|   0 | SELECT STATEMENT         |          |    1 |    30 |   15 | 00:00:01 |
|   1 |   SORT AGGREGATE         |          |    1 |    30 |      |          |
| * 2 |    HASH JOIN             |          |  320 |  9600 |   15 | 00:00:01 |
|   3 |     JOIN FILTER CREATE   | :BF0000  |  255 |  6375 |    9 | 00:00:01 |
| * 4 |      TABLE ACCESS FULL   | PRODUCTS |  255 |  6375 |    9 | 00:00:01 |
|   5 |     JOIN FILTER USE      | :BF0000  |  960 |  4800 |    5 | 00:00:01 |
|   6 |      PARTITION RANGE ALL |          |  960 |  4800 |    5 | 00:00:01 |
| * 7 |       TABLE ACCESS FULL  | SALES    |  960 |  4800 |    5 | 00:00:01 |
------------------------------------------------------------------------------

Predicate Information (identified by operation id):
------------------------------------------
* 2 - access("P"."PROD_ID"="S"."PROD_ID")
* 4 - filter("P"."PROD_STATUS"='obsolete')
* 7 - filter(SYS_OP_BLOOM_FILTER(:BF0000,"S"."PROD_ID"))

Comparison Results (1):
-----------------------------
1. The plans are the same.

------------------------------------------------------------------------------
Plan Number            : 4
Plan Found             : Yes
Plan Source            : SQL Plan Baseline
SQL Handle             : SQL_aec814b0d452da8a
Plan Name              : SQL_PLAN_axk0nq3a55qna1b7aea6c 
Plan Database Version  : 19.0.0.0
Parsing Schema         : "SH"
SQL Text               : select count(*) from products p, sales s where p.prod_id = s.prod_id and 
                       p.prod_status = 'obsolete'

Plan
-----------------------------

Plan Hash Value  : 461040236
-------------------------------------------------------------------------------------
| Id | Operation                       | Name           |Rows|Bytes | Cost | Time   |
--------------------------------------------------------- ---------------------------
|  0 | SELECT STATEMENT                |                |  1 |   30 | 10 | 00:00:01 |
|  1 |   SORT AGGREGATE                |                |  1 |   30 |    |          |
|  2 |    NESTED LOOPS                 |                |320 | 9600 | 10 | 00:00:01 |
|* 3 |     TABLE ACCESS FULL           | PRODUCTS       |255 | 6375 |  9 | 00:00:01 |
|  4 |     PARTITION RANGE ALL         |                |  1 |    5 | 10 | 00:00:01 |
|  5 |      BITMAP CONVERSION COUNT    |                |  1 |    5 | 10 | 00:00:01 |
|* 6 |       BITMAP INDEX SINGLE VALUE | SALES_PROD_BIX |    |      |    |          |
-------------------------------------------------------------------------------------

Predicate Information (identified by operation id):
------------------------------------------
* 3 - filter("P"."PROD_STATUS"='obsolete')
* 6 - access("P"."PROD_ID"="S"."PROD_ID")

Comparison Results (7):
-----------------------------
1. Query block SEL$1, Alias P@SEL$1: Some lines (id: 3) in the reference plan are missing
in the current plan.
2. Query block SEL$1, Alias S@SEL$1: Some lines (id: 5) in the reference plan are missing
in the current plan.
3. Query block SEL$1, Alias S@SEL$1: Some lines (id: 7) in the reference plan are missing
in the current plan.
4. Query block SEL$1, Alias S@SEL$1: Some lines (id: 5,6) in the current plan are missing
in the reference plan.
5. Query block SEL$1, Alias P@SEL$1: Some columns (OPERATION) do not match between the 
reference plan (id: 2) and the current plan (id: 2).
6. Query block SEL$1, Alias P@SEL$1: Some columns (ID, PARENT_ID, DEPTH) do not match 
between the reference plan (id: 4) and the current plan (id: 3).
7. Query block SEL$1, Alias S@SEL$1: Some columns (ID, PARENT_ID, DEPTH, POSITION, 
PARTITION_ID) do not match between the reference plan (id: 6) and the current plan (id: 4).

-------------------------------------------------------------------------------------------
Plan Number            : 5
Plan Found             : Yes
Plan Source            : SQL Plan Baseline
SQL Handle             : SQL_aec814b0d452da8a
Plan Name              : SQL_PLAN_axk0nq3a55qna0628afbd 
Plan Database Version  : 19.0.0.0
Parsing Schema         : "SH"
SQL Text               : select count(*) from products p, sales s where p.prod_id = s.prod_id and 
                       p.prod_status = 'obsolete'

Plan
-----------------------------

Plan Hash Value  : 103329725
-------------------------------------------------------------------------------------------
|Id| Operation                         | Name                     | Rows|Bytes|Cost|Time  |
-------------------------------------------------------------------------------------------
| 0| SELECT STATEMENT                  |                          |    |     | 5 |        |
| 1|   SORT AGGREGATE                  |                          |  1 |  30 |   |        |
| 2|    NESTED LOOPS                   |                          |320 |9600 | 5 |00:00:01|
| 3|     VIEW                          | index$_join$_001         |255 |6375 | 5 |00:00:01|
| 4|      HASH JOIN                    |                          |    |     |   |        |
| 5|       BITMAP CONVERSION TO ROWIDS |                          |255 |6375 | 1 |00:00:01|
| 6|        BITMAP INDEX SINGLE VALUE  | PRODUCTS_PROD_STATUS_BIX |    |     |   |        |
| 7|       INDEX FAST FULL SCAN        | PRODUCTS_PK              |255 |6375 | 4 |00:00:01|
| 8|     PARTITION RANGE ALL           |                          |  1 |   5 | 5 |00:00:01|
| 9|      BITMAP CONVERSION TO ROWIDS  |                          |  1 |   5 | 5 |00:00:01|
|10|       BITMAP INDEX SINGLE VALUE   | SALES_PROD_BIX           |    |     |   |        |
-------------------------------------------------------------------------------------------

Comparison Results (7):
-----------------------------
1. Query block SEL$1, Alias P@SEL$1: Some lines (id: 3) in the reference plan are missing
in the current plan.
2. Query block SEL$1, Alias P@SEL$1: Some lines (id: 4) in the reference plan are missing
in the current plan.
3. Query block SEL$1, Alias S@SEL$1: Some lines (id: 5) in the reference plan are missing
in the current plan.
4. Query block SEL$1, Alias S@SEL$1: Some lines (id: 7) in the reference plan are missing
in the current plan.
5. Query block SEL$1, Alias S@SEL$1: Some lines (id: 9,10) in the current plan are missing 
in the reference plan.
6. Query block SEL$1, Alias P@SEL$1: Some columns (OPERATION) do not match between the 
reference plan (id: 2) and the current plan (id: 2).
7. Query block SEL$1, Alias S@SEL$1: Some columns (ID, PARENT_ID, DEPTH, POSITION, 
PARTITION_ID) do not match between the reference plan (id: 6) and the current plan (id: 8).

```

前面的报告显示了以下内容：

-   计划 1 是来自共享 SQL 区的参考计划。该计划未使用这两个索引（两者均不可见），并且无法重现基线计划。
    
-   计划 2 位于基线中，假定 `sales_prod_bix` 不可见且 `products_prod_status_bix` 可见。
    
-   计划 3 位于基线中，假定两个索引均不可见。计划 1 和计划 3 相同。
    
-   计划 4 位于基线中，假定 `sales_prod_bix` 可见且 `products_prod_status_bix` 不可见。
    
-   计划 5 位于基线中，假定两个索引均可见。
    

比较报告显示，计划 1 无法重现该基线中的计划。原因在于，游标中的计划（计划 1）之所以被添加到基线中，是因为执行时没有可用的基线计划，因此数据库对该语句执行了软解析并生成了无索引计划。如果当前游标失效，并且再次执行该查询，那么比较报告将显示游标计划确实重现了基线计划。

> 另请参阅：
> 
> 有关 `DBMS_XPLAN` 包的详细信息，请参阅 [Oracle Database PL/SQL Packages and Types Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-BAD480AA-351A-48FE-A8E7-F0D8EF643EBF)

示例 6-15 比较无法重现的基线

一个典型用例是将基于成本的计划与 SQL 计划基线进行比较。在本示例中，您创建唯一索引。数据库会捕获一个使用此索引的计划基线。然后，您将该索引设为不可见并再次执行查询。由于索引不可见，基线计划无法重现，从而迫使优化器选择不同的计划。基线计划与基于成本的计划之间的比较计划报告将显示两个计划在访问路径上的差异。

1.  以用户 `hr` 身份登录数据库，然后创建计划表：
    
    ```
    CREATE TABLE PLAN_TABLE (
     STATEMENT_ID                VARCHAR2(30),
     PLAN_ID                     NUMBER,
     TIMESTAMP                   DATE,
     REMARKS                     VARCHAR2(4000),
     OPERATION                   VARCHAR2(30),
     OPTIONS                     VARCHAR2(255),
     OBJECT_NODE                 VARCHAR2(128),
     OBJECT_OWNER                VARCHAR2(30),
     OBJECT_NAME                 VARCHAR2(30),
     OBJECT_ALIAS                VARCHAR2(65),
     OBJECT_INSTANCE             NUMBER(38),
     OBJECT_TYPE                 VARCHAR2(30),
     OPTIMIZER                   VARCHAR2(255),
     SEARCH_COLUMNS              NUMBER,
     ID                          NUMBER(38),
     PARENT_ID                   NUMBER(38),
     DEPTH                       NUMBER(38),
     POSITION                    NUMBER(38),
     COST                        NUMBER(38),
     CARDINALITY                 NUMBER(38),
     BYTES                       NUMBER(38),
     OTHER_TAG                   VARCHAR2(255),
     PARTITION_START             VARCHAR2(255),
     PARTITION_STOP              VARCHAR2(255),
     PARTITION_ID                NUMBER(38),
     OTHER                       LONG,
     DISTRIBUTION                VARCHAR2(30),
     CPU_COST                    NUMBER(38),
     IO_COST                     NUMBER(38),
     TEMP_SPACE                  NUMBER(38),
     ACCESS_PREDICATES           VARCHAR2(4000),
     FILTER_PREDICATES           VARCHAR2(4000),
     PROJECTION                  VARCHAR2(4000),
     TIME                        NUMBER(38),
     QBLOCK_NAME                 VARCHAR2(30),
     OTHER_XML                   CLOB);
    ```
    
2.  执行以下 DDL 语句，这些语句将创建名为 `staff` 的表以及基于 `staff.employee_id` 列的索引：
    
    ```
    CREATE TABLE staff AS (SELECT * FROM employees);
    CREATE UNIQUE INDEX staff_employee_id ON staff (employee_id);
    ```
    
3.  执行以下语句，将针对 `staff` 的查询置于 SQL 计划管理的保护之下，然后将索引设为不可见：
    
    ```
    ALTER SESSION SET optimizer_capture_sql_plan_baselines = TRUE;
    SELECT COUNT(*) FROM staff WHERE employee_id = 20;
    -- execute query a second time to create a baseline
    SELECT COUNT(*) FROM staff WHERE employee_id = 20;
    ALTER SESSION SET optimizer_capture_sql_plan_baselines = FALSE;
    ALTER INDEX staff_employee_id INVISIBLE;
    ```
    
4.  解释计划，然后查询计划表（包含示例输出）：
    
    ```
    EXPLAIN PLAN SET STATEMENT_ID='STAFF' FOR SELECT COUNT(*) FROM staff 
      WHERE employee_id = 20;
    SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(FORMAT=>'TYPICAL'));
    
    PLAN_TABLE_OUTPUT
    ------------------------------------------------------------------------
    Plan hash value: 1778552452
    
    ------------------------------------------------------------------------
    | Id  | Operation          | Name  |Rows  |Bytes |Cost (%CPU)|Time     |
    ------------------------------------------------------------------------
    |   0 | SELECT STATEMENT   |       |    1 |    4 |    2   (0)|00:00:01 |
    |   1 |  SORT AGGREGATE    |       |    1 |    4 |           |         |
    |*  2 |   TABLE ACCESS FULL| STAFF |    1 |    4 |    2   (0)|00:00:01 |
    ------------------------------------------------------------------------
    
    Predicate Information (identified by operation id):
    
    PLAN_TABLE_OUTPUT
    ------------------------------------------------------------------------
    
       2 - filter("EMPLOYEE_ID"=20)
    
    Note
    -----
       - dynamic statistics used: dynamic sampling (level=2)
       - Failed to use SQL plan baseline for this statement
    ```
    
    如前面的输出所示，由于索引不可见，优化器选择了全表扫描。由于 SQL 计划基线使用了索引，优化器无法重现该计划。
    
5.  在单独的会话中，以 `SYS` 身份登录，并查询 SQL 计划基线的句柄和计划名称（包含示例输出）：
    
    ```
    SET LINESIZE 120
    COL SQL_HANDLE FORMAT a25
    COL PLAN_NAME FORMAT a35
    
    SELECT DISTINCT SQL_HANDLE,PLAN_NAME,ACCEPTED 
    FROM   DBA_SQL_PLAN_BASELINES 
    WHERE  PARSING_SCHEMA_NAME = 'HR';
    
    SQL_HANDLE                PLAN_NAME                           ACC
    ------------------------- ----------------------------------- ---
    SQL_3fa3b23c5ba1bf60      SQL_PLAN_3z8xk7jdu3gv0b7aa092a      YES
    ```
    
6.  比较计划，指定从上一步骤获得的 SQL 句柄和计划基线名称：
    
    ```
    VAR v_report CLOB
    
    BEGIN
     :v_report := DBMS_XPLAN.COMPARE_PLANS(
       reference_plan    => plan_table_object('HR', 'PLAN_TABLE', 'STAFF'),
       compare_plan_list => plan_object_list (SPM_OBJECT('SQL_3fa3b23c5ba1bf60','SQL_PLAN_3z8xk7jdu3gv0b7aa092a')),
       type              => 'TEXT',
       level             => 'ALL',
       section           => 'ALL');
    END;
    /
    ```
    
7.  查询比较计划报告（包含示例输出）：
    
    ```
    SET LONG 1000000
    SET PAGESIZE 50000
    SET LINESIZE 200
    SELECT :v_report rep FROM DUAL;
    
    REP
    ------------------------------------------------------------------------
    
    COMPARE PLANS REPORT
    ------------------------------------------------------------------------
      Current user           : SYS
      Total number of plans  : 2
      Number of findings     : 1
    ------------------------------------------------------------------------
    
    COMPARISON DETAILS
    ------------------------------------------------------------------------
     Plan Number            : 1 (Reference Plan)
     Plan Found             : Yes
     Plan Source            : Plan Table
     Plan Table Owner       : HR
     Plan Table Name        : PLAN_TABLE
     Statement ID           : STAFF
     Plan ID                : 72
     Plan Database Version  : 19.0.0.0
     Parsing Schema         : "HR"
     SQL Text               : No SQL Text
    
    Plan
    -----------------------------
     Plan Hash Value  : 1766070819
    
    --------------------------------------------------------------------
    | Id | Operation            | Name  |Rows| Bytes | Cost | Time     |
    --------------------------------------------------------------------
    |   0| SELECT STATEMENT     |       |  1 |    13 |    2 | 00:00:01 |
    |   1|   SORT AGGREGATE     |       |  1 |    13 |      |          |
    | * 2|    TABLE ACCESS FULL | STAFF |  1 |    13 |    2 | 00:00:01 |
    --------------------------------------------------------------------
    
    Predicate Information (identified by operation id):
    ------------------------------------------
    * 2 - filter("EMPLOYEE_ID"=20)
    
    Notes
    -----
    - Dynamic sampling used for this statement ( level = 2 )
    - baseline_repro_fail = yes
    
    --------------------------------------------------------------------
     Plan Number            : 2
     Plan Found             : Yes
     Plan Source            : SQL Plan Baseline
     SQL Handle             : SQL_3fa3b23c5ba1bf60
     Plan Name              : SQL_PLAN_3z8xk7jdu3gv0b7aa092a
     Plan Database Version  : 19.0.0.0
     Parsing Schema         : "HR"
     SQL Text               : SELECT COUNT(*) FROM staff WHERE employee_id = 20
    
    Plan
    -----------------------------
    
     Plan Hash Value  : 3081373994
    
    ------------------------------------------------------------------------
    |Id| Operation            | Name            |Rows|Bytes |Cost |Time    |
    ------------------------------------------------------------------------
    | 0| SELECT STATEMENT     |                   | 1 |  13 |   0 |00:00:01|
    | 1|   SORT AGGREGATE     |                   | 1 |  13 |     |        |
    |*2|    INDEX UNIQUE SCAN | STAFF_EMPLOYEE_ID | 1 |  13 |   0 |00:00:01|
    ------------------------------------------------------------------------
    
    Predicate Information (identified by operation id):
    ------------------------------------------
    * 2 - access("EMPLOYEE_ID"=20)
    
    Comparison Results (1):
    -----------------------------
     1. Query block SEL$1, Alias "STAFF"@"SEL$1": Some columns (OPERATION,
    OPTIONS, OBJECT_NAME) do not match between the reference plan (id: 2)
    and the current plan (id: 2)
    ------------------------------------------------------------------------
    ```
