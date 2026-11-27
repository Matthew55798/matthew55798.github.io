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
