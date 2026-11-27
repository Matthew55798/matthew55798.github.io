## 关于近似查询处理

**近似查询处理（approximate query processing）** 是一组优化技术，通过在可接受的误差范围内计算结果来加速分析查询。

商业智能（BI）查询严重依赖涉及聚合函数（如 `COUNT DISTINCT`、`SUM`、`RANK` 和 `MEDIAN`）的排序。例如，应用程序生成的报告显示当前登录的不同客户数量，或上周最受欢迎的产品。BI 应用程序提出以下要求的情况并不少见：

-   查询必须能够处理比传统数据仓库大数个数量级的数据集。
    
    例如，热门网站每天的网络日志量可达数十或数百 TB。
    
-   查询必须提供近实时响应。
    
    例如，公司需要快速检测并响应信用卡欺诈。
    
-   对大数据集的探索性查询必须快速。
    
    例如，用户可能想要找出销售额大致达到特定阈值的部门列表。用户会针对这些部门构建有针对性的查询，以查找更详细的信息，例如确切的销售额、这些部门的位置等。
    

对于大型数据集，精确聚合查询会消耗大量内存，经常溢出到临时空间，并且速度可能慢得令人无法接受。应用程序通常更关心总体模式而非精确结果，因此客户愿意为了速度而牺牲精确性。例如，如果目标是显示描述最受欢迎产品的条形图，那么某产品售出 100 万件还是 99.9 万件在统计上是无关紧要的。

Oracle Database 通过近似查询处理来实现其解决方案。通常，近似聚合的准确率超过 97%（置信度为 95%），但处理时间要快数个数量级。数据库使用更少的 CPU，并避免了写入临时文件的 I/O 开销。

> 另请参阅：
> 
> "[NDV 算法：自适应采样与 HyperLogLog](gathering-optimizer-statistics.zh.md)"

### 近似查询初始化参数

通过使用 `APPROX_FOR_*` 初始化参数，您可以在不更改现有代码的情况下实现近似查询处理。

在数据库或会话级别设置这些参数。下表说明了与近似技术相关的初始化参数和 SQL 函数。

表 4-2 近似查询初始化参数

| 初始化参数    | 默认值 | 说明                                                                                                                                                                          | 另请参阅                                                                                                                                    |
| --------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `APPROX_FOR_AGGREGATION`    | `FALSE` | 启用（`TRUE`）或禁用（`FALSE`）近似查询处理。此参数作为总控参数，用于启用返回近似结果的函数的使用。 | [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-46853DF9-7688-46C7-A5BA-308B9B2DAF67) |
| `APPROX_FOR_COUNT_DISTINCT` | `FALSE` | 将 `COUNT(DISTINCT)` 转换为 `APPROX_COUNT_DISTINCT`。                                                                                                                               | [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-D2A8A53F-113A-4E6F-AC2E-37139460EF8D) |
| `APPROX_FOR_PERCENTILE`     | `none`  | 将符合条件的精确百分位函数转换为其对应的 `APPROX_PERCENTILE_*` 函数。                                                                                            | [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-3872A78C-9B3F-457C-AD28-4E86F71AE74D) |

> 另请参阅：
> 
> -   "[关于优化器初始化参数](influencing-the-optimizer.zh.md)"
>     
> -   有关近似查询处理的更多信息，请参阅 [Oracle Database 数据仓库指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DWHSG-GUID-F7E7DEA6-B225-43E6-97ED-CB3DBE86CD54)

### 近似查询 SQL 函数

近似查询处理使用 SQL 函数，为可接受近似结果的探索性查询提供实时响应。

下表说明了返回近似结果的 SQL 函数。

表 4-3 近似查询用户界面

| SQL 函数                   | 说明                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | 另请参阅                                                                                                                                                       |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `APPROX_COUNT`                 | 与 `APPROX_RANK` 函数一起使用时，计算近似最常见的 n 个值。返回表达式的近似计数。如果提供 `MAX_ERROR` 作为第二个参数，则该函数返回实际计数与近似计数之间的最大误差。必须在 `HAVING` 子句中将此函数与相应的 `APPROX_RANK` 函数一起使用。如果查询使用 `APPROX_COUNT`、`APPROX_SUM` 或 `APPROX_RANK`，则该查询不得使用任何其他非近似聚合函数。以下查询返回每个部门中最常见的 10 种工作： ``` SELECT department_id, job_id, APPROX_COUNT(*) FROM   employees GROUP BY department_id, job_id HAVING APPROX_RANK ( PARTITION BY department_id ORDER BY APPROX_COUNT(*) DESC ) <= 10; ```                                                                  | [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF56901)                                      |
| `APPROX_COUNT_DISTINCT`        | 返回包含表达式非重复值的行的近似数量。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF56901)                                      |
| `APPROX_COUNT_DISTINCT_AGG`    | 将预先计算的近似非重复计数概要（synopses）聚合到更高层级。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF-GUID-EEDA9388-A066-422A-B5C0-639A3076A10B) |
| `APPROX_COUNT_DISTINCT_DETAIL` | 以 BLOB 形式返回 `APPROX_COUNT_DISTINCT` 函数的概要。数据库可以将返回的结果持久化到磁盘，以便进一步聚合。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF-GUID-8FBD2881-743D-425E-A104-472A720DEF50) |
| `APPROX_MEDIAN`                | 接受数值或日期时间值，并返回近似中间值或近似插值，该值在值排序后将成为中间值。此函数提供了 `MEDIAN` 函数的替代方案。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF-GUID-F6A11DF2-121A-4057-9D0B-BF1A221B5622) |
| `APPROX_PERCENTILE`            | 接受百分位值和排序规范，并返回相对于该排序规范落入该百分位值的近似插值。此函数提供了 `PERCENTILE_CONT` 函数的替代方案。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF-GUID-70D54091-EE2F-4283-A10B-1AB5A1242FE2) |
| `APPROX_RANK`                  | 返回一组值中的近似值。此函数采用可选的 `PARTITION BY` 子句，后跟必需的 `ORDER BY ... DESC` 子句。`PARTITION BY` 键必须是 `GROUP BY` 键的子集。`ORDER BY` 子句必须包含 `APPROX_COUNT` 或 `APPROX_SUM`。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF56901)                                      |
| `APPROX_SUM`                   | 与 `APPROX_RANK` 函数一起使用时，计算近似累计值最高的前 n 个值。如果提供 `MAX_ERROR` 作为第二个参数，则该函数返回实际总和与近似总和之间的最大误差。必须在 `HAVING` 子句中将此函数与相应的 `APPROX_RANK` 函数一起使用。如果查询使用 `APPROX_COUNT`、`APPROX_SUM` 或 `APPROX_RANK`，则该查询不得使用任何其他非近似聚合函数。以下查询返回每个部门中聚合薪资最高的 10 种工作类型： ``` SELECT department_id, job_id, APPROX_SUM(salary) FROM   employees GROUP BY department_id, job_id HAVING APPROX_RANK ( PARTITION BY department_id ORDER BY APPROX_SUM(salary) DESC ) <= 10; ``` 请注意，当输入为负数时，`APPROX_SUM` 会返回错误。 | [Oracle Database SQL 语言参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF56901)                                      |

> 另请参阅：
> 
> 有关近似查询处理的更多信息，请参阅 [Oracle Database 数据仓库指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DWHSG-GUID-F7E7DEA6-B225-43E6-97ED-CB3DBE86CD54)

## 关于 SQL 计划管理

SQL 计划管理（SQL plan management）使优化器（optimizer）能够自动管理执行计划，确保数据库只使用已知或经过验证的计划。

SQL 计划管理可以构建 [SQL 计划基线](glossary.zh.md)，其中包含每条 SQL 语句的一个或多个已接受计划。优化器可以访问和管理 SQL 语句的计划历史和 SQL 计划基线。主要目标如下：

-   识别可重复的 SQL 语句
    
-   维护一组 SQL 语句的计划历史，以及可能的 SQL 计划基线
    
-   检测不在计划历史中的计划
    
-   检测不在 SQL 计划基线中但可能更优的计划
    

优化器使用常规的基于代价的搜索方法。

> 另请参阅：
> 
> -   "[管理 SQL 计划基线](managing-sql-plan-baselines.zh.md)"
>     
> -   有关 `DBMS_SPM` 包的更多信息，请参阅 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=ARPLS-GUID-D6EC284C-053D-417D-B887-94422BCB4E3A)

## 关于被隔离的 SQL 计划

Oracle Database 会自动隔离（quarantine）因超出资源限制而被 Oracle Database 资源管理器（Resource Manager）终止的 SQL 语句的计划。

资源管理器可以为 SQL 语句设置最大估计执行时间，例如 20 分钟。如果语句执行超过此限制，则资源管理器会终止该语句。但是，该语句在被终止前可能会反复运行，每次执行都会浪费 20 分钟的资源。

从 Oracle Database 19c 开始，如果语句超出指定的资源限制，则资源管理器会终止执行并“隔离”该计划。隔离计划意味着将其列入数据库不会执行的计划黑名单。请注意，被隔离的是计划，而不是语句本身。

在我们的示例中，该查询只运行一次 20 分钟，之后不会再运行——除非资源限制提高或计划发生变化。如果将限制提高到 25 分钟，则资源管理器允许该语句使用被隔离的计划再次运行。如果该语句运行了 23 分钟（低于新阈值），则资源管理器会将计划从隔离中移除。如果该语句运行了 26 分钟（高于新阈值），则除非提高限制，否则该计划将继续处于隔离状态。

`V$SQL.SQL_QUARANTINE` 列指示在资源管理器取消执行后，某个语句的计划是否被隔离。`AVOIDED_EXECUTIONS` 列指示 Oracle Database 阻止该语句使用被隔离计划运行的次数。

`DBMS_SQLQ` PL/SQL 包包含一些程序单元，使您能够立即将隔离信息保存到磁盘、为被隔离的计划设置配置选项（或强制隔离某个计划），以及删除配置选项。例如，对于单个 SQL 语句，您可以指定隔离单个计划或所有计划。您可以为被隔离的计划配置特定阈值，例如，为 CPU 时间启用 10 秒的阈值，或删除 I/O 请求的阈值。

> 另请参阅：
> 
> -   有关资源管理器如何隔离计划的更多信息，请参阅 [Oracle Database 管理员指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-4206F2EE-E897-4F60-BDE0-3623C1BDBB12)
>     
> -   有关 `DBMS_SQLQ` 的更多信息，请参阅 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-37E72B14-17BB-47E1-9EA4-1EA1DE823867)
>     
> -   有关 `V$SQL` 的更多信息，请参阅 [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-2B9340D7-4AA8-4894-94C0-D5990F67BE75)
>     
> -   有关不同版本和服务支持哪些功能的详细信息，请参阅 [Oracle Database 许可信息用户手册](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DBLIC-GUID-0F9EB85D-4610-4EDF-89C2-4916A0E7AC87)

## 关于表达式统计信息存储库（ESS）

表达式统计信息存储库（Expression Statistics Store，ESS）是优化器维护的一个存储库，用于存储有关表达式求值的统计信息。

启用 IM 列存储后，数据库会利用 ESS 来实现其内存表达式（IM 表达式）功能。但是，ESS 独立于 IM 列存储。ESS 是数据库的永久组件，无法禁用。

数据库使用 ESS 来确定表达式是否为“热”表达式（频繁访问），从而成为 IM 表达式的候选。在查询的硬解析过程中，ESS 会在 `SELECT` 列表、`WHERE` 子句、`GROUP BY` 子句等中查找活动表达式。

对于每个段，ESS 维护如下表达式统计信息：

-   执行频率
    
-   求值代价
    
-   求值时间戳
    

优化器根据代价和表达式被求值的次数为每个表达式分配加权得分。这些值是近似的，而非精确的。越活跃的表达式得分越高。ESS 维护一个最常访问表达式的内部列表。

ESS 驻留在 SGA 中，同时也会持久化到磁盘。数据库每 15 分钟将统计信息保存到磁盘一次，或者使用 `DBMS_STATS.FLUSH_DATABASE_MONITORING_INFO` 过程立即保存。ESS 统计信息可在 `DBA_EXPRESSION_STATISTICS` 视图中查看。

> 另请参阅：
> 
> -   有关 ESS 的更多信息，请参阅 [Oracle Database In-Memory 指南](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-BF90E4D7-DA7B-4B2B-A0BB-AE88E0C39757)
>     
> -   有关 `DBMS_STATS.FLUSH_DATABASE_MONITORING_INFO` 的更多信息，请参阅 [Oracle Database PL/SQL 包和类型参考](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-CA79C291-B7B4-4B35-8507-454366D83A03)
