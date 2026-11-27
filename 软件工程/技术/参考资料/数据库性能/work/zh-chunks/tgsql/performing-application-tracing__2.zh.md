## 应用程序跟踪实用工具

Oracle 跟踪实用工具包括 TKPROF 和 TRCSESS。

### TRCSESS

TRCSESS 实用工具根据用户指定的条件，将所选跟踪文件中的跟踪输出合并到一起。

TRCSESS 将跟踪信息合并到单个输出文件后，TKPROF 可以处理该输出文件。

#### 用途

出于性能或调试目的，TRCSESS 可用于合并特定会话的跟踪信息。

在专用服务器（dedicated server）模式下，跟踪特定会话通常不成问题，因为一个进程在其生存期内只为某个会话提供服务。您可以从属于服务器进程的跟踪文件中查看该会话的跟踪信息。但是，在共享服务器（shared server）配置中，用户会话会随时间由不同的进程提供服务。用户会话的跟踪信息分散在属于不同进程的不同跟踪文件中，因此很难完整了解会话的生命周期。

#### 准则

必须指定 `session`、`clientid`、`service`、`action` 或 `module` 选项之一。

如果指定了多个选项，则 TRCSESS 会将满足指定条件的所有跟踪文件合并到输出文件中。

#### 语法

```
trcsess  [output=output_file_name]
         [session=session_id]
         [clientid=client_id]
         [service=service_name]
         [action=action_name]
         [module=module_name]
         [trace_files]
```

#### 选项

TRCSESS 支持许多命令行选项。

| 参数          | 说明                                                                                                                                                                                                                                                                        |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `output`      | 指定生成输出的文件。如果未指定此选项，则该实用工具将写入标准输出。                                                                                                                                                                                                          |
| `session`     | 合并指定会话的跟踪信息。会话标识符是会话索引和会话序列号的组合，例如 `21.2371`。您可以在 `V$SESSION` 视图中找到这些值。                                                                                      |
| `clientid`    | 合并指定客户端 ID 的跟踪信息。                                                                                                                                                                                                                                               |
| `service`     | 合并指定服务名称的跟踪信息。                                                                                                                                                                                                                                                 |
| `action`      | 合并指定操作名称的跟踪信息。                                                                                                                                                                                                                                                 |
| `module`      | 合并指定模块名称的跟踪信息。                                                                                                                                                                                                                                                 |
| `trace_files` | 列出 TRCSESS 应从中查找跟踪信息的跟踪文件名称，各名称之间用空格分隔。您可以使用通配符（`*`）指定跟踪文件名称。如果未指定跟踪文件，则 TRCSESS 将当前目录中的所有文件作为输入。                                |

#### 示例

本节演示常见的 TRCSESS 使用场景。

示例 23-2 跟踪单个会话

此 TRCSESS 示例输出显示了特定会话的跟踪集合。在此示例中，会话索引和序列号等于 `21.2371`。当前目录中的所有文件均作为输入。

```
trcsess session=21.2371
```

示例 23-3 指定多个跟踪文件

以下示例指定了两个跟踪文件：

```
trcsess session=21.2371 main_12359.trc main_12995.trc
```

示例输出类似于以下内容：

```
[PROCESS ID = 12359] 
*** 2014-04-02 09:48:28.376 
PARSING IN CURSOR #1 len=17 dep=0 uid=27 oct=3 lid=27 tim=868373970961 hv=887450622 ad='22683fb4' 
select * from cat 
END OF STMT 
PARSE #1:c=0,e=339,p=0,cr=0,cu=0,mis=0,r=0,dep=0,og=4,tim=868373970944 
EXEC #1:c=0,e=221,p=0,cr=0,cu=0,mis=0,r=0,dep=0,og=4,tim=868373971411 
FETCH #1:c=0,e=791,p=0,cr=7,cu=0,mis=0,r=1,dep=0,og=4,tim=868373972435 
FETCH #1:c=0,e=1486,p=0,cr=20,cu=0,mis=0,r=6,dep=0,og=4,tim=868373986238 
*** 2014-04-02 10:03:58.058 
XCTEND rlbk=0, rd_only=1 
STAT #1 id=1 cnt=7 pid=0 pos=1 obj=0 op='FILTER  ' 
STAT #1 id=2 cnt=7 pid=1 pos=1 obj=18 op='TABLE ACCESS BY INDEX ROWID OBJ$ ' 
STAT #1 id=3 cnt=7 pid=2 pos=1 obj=37 op='INDEX RANGE SCAN I_OBJ2 ' 
STAT #1 id=4 cnt=0 pid=1 pos=2 obj=4 op='TABLE ACCESS CLUSTER TAB$J2 ' 
STAT #1 id=5 cnt=6 pid=4 pos=1 obj=3 op='INDEX UNIQUE SCAN I_OBJ# ' 
[PROCESS ID=12995] 
*** 2014-04-02 10:04:32.738 
Archiving is disabled
```

### TKPROF

TKPROF 程序对跟踪文件的内容进行格式化，并将输出写入一个可读的输出文件。

TKPROF 还可以执行以下操作：

-   创建一个将统计信息存储在数据库中的 SQL 脚本
    
-   确定 SQL 语句的执行计划
    
    > 注：
    > 
    > 如果 SQL 语句的游标未关闭，则 TKPROF 输出不会自动包含该 SQL 语句的实际执行计划。在这种情况下，请对 TKPROF 使用 `EXPLAIN` 选项来生成执行计划。
    

TKPROF 报告每条已执行语句所消耗的资源、被调用的次数以及处理的行数。

#### 用途

TKPROF 可以找出消耗资源最多的语句。

有了基线（baseline），您就可以评估相对于所执行的工作而言，所用资源是否合理。

#### 准则

输入文件和输出文件是仅有的必需参数。

如果在调用 TKPROF 时不带任何参数，则该工具会显示联机帮助。

#### 语法

```
tkprof input_file output_file
  [ waits=yes|no ] 
  [ sort=option ] 
  [ print=n ]
  [ aggregate=yes|no ] 
  [ insert=filename3 ] 
  [ sys=yes|no ]
  [ table=schema.table ]
  [ explain=user/password ] 
  [ record=filename4 ] 
  [ width=n ]
```

#### 选项

TKPROF 支持许多命令行选项。

表 23-3 TKPROF 参数

| 参数          | 说明                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `input_file`  | 指定输入文件，即包含 SQL 跟踪（SQL Trace）工具所生成统计信息的跟踪文件。该文件可以是针对单个会话生成的跟踪文件，也可以是通过连接多个会话的各个跟踪文件而生成的文件。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `output_file` | 指定 `TKPROF` 写入其格式化输出的文件。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `WAITS`       | 指定是否记录跟踪文件中发现的任何等待事件的汇总信息。有效值为 `YES`（默认值）和 `NO`。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `SORT`        | 在输出文件中列出跟踪的 SQL 语句之前，按指定排序选项的降序对其进行排序。如果指定了多个选项，则输出将按排序选项中指定的值之和的降序排序。如果省略此参数，则 `TKPROF` 按首次使用的顺序将语句列到输出文件中。排序选项如下所列：-   `PRSCNT` - 解析次数 -   `PRSCPU` - 解析所花费的 CPU 时间 -   `PRSELA` - 解析所花费的经过时间（耗时） -   `PRSDSK` - 解析期间从磁盘进行的物理读取次数 -   `PRSQRY` - 解析期间的一致性模式块读取次数 -   `PRSCU` - 解析期间的当前模式块读取次数 -   `PRSMIS` - 解析期间的库缓存未命中次数 -   `EXECNT` - 执行次数 -   `EXECPU` - 执行所花费的 CPU 时间 -   `EXEELA` - 执行所花费的经过时间（耗时） -   `EXEDSK` - 执行期间从磁盘进行的物理读取次数 -   `EXEQRY` - 执行期间的一致性模式块读取次数 -   `EXECU` - 执行期间的当前模式块读取次数 -   `EXEROW` - 执行期间处理的行数 -   `EXEMIS` - 执行期间的库缓存未命中次数 -   `FCHCNT` - 提取次数 -   `FCHCPU` - 提取所花费的 CPU 时间 -   `FCHELA` - 提取所花费的经过时间（耗时） -   `FCHDSK` - 提取期间从磁盘进行的物理读取次数 -   `FCHQRY` - 提取期间的一致性模式块读取次数 -   `FCHCU` - 提取期间的当前模式块读取次数 -   `FCHROW` - 提取的行数 -   `USERID` - 解析游标的用户 ID |
| `PRINT`       | 仅从输出文件中列出排序后的前 n 条 SQL 语句（n 为整数）。如果省略此参数，则 `TKPROF` 会列出所有跟踪的 SQL 语句。此参数不影响可选的 SQL 脚本。SQL 脚本始终为所有跟踪的 SQL 语句生成插入数据。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `AGGREGATE`   | 如果指定 `AGGREGATE` = `NO`，则 `TKPROF` 不会聚合相同 SQL 文本的多个用户。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `INSERT`      | 创建一个将跟踪文件统计信息存储在数据库中的 SQL 脚本。`TKPROF` 使用名称 `filename3` 创建此脚本。此脚本创建一个表，并为每个跟踪的 SQL 语句向该表中插入一行统计信息。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `SYS`         | 启用或禁用将用户 `SYS` 发出的 SQL 语句或递归 SQL 语句列到输出文件中。默认值 `YES` 使 `TKPROF` 列出这些语句。值 `NO` 使 `TKPROF` 省略这些语句。此参数不影响可选的 SQL 脚本。SQL 脚本始终为所有跟踪的 SQL 语句（包括递归 SQL 语句）插入统计信息。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `TABLE`       | 指定 `TKPROF` 在将执行计划写入输出文件之前临时存放执行计划的表的模式（schema）和名称。如果指定的表已存在，则 `TKPROF` 会删除该表中的所有行，将其用于 `EXPLAIN PLAN` 语句（该语句会向表中写入更多行），然后删除这些行。如果此表不存在，则 `TKPROF` 会创建该表，使用它，然后删除它。指定的用户必须能够对该表发出 `INSERT`、`SELECT` 和 `DELETE` 语句。如果该表不存在，则用户还必须能够发出 `CREATE TABLE` 和 `DROP TABLE` 语句。此选项允许多个用户使用 `EXPLAIN` 值中的同一数据库用户账户并发运行 `TKPROF`。这些用户可以指定不同的 `TABLE` 值，从而在处理临时计划表时避免相互干扰破坏。`TKPROF` 支持以下组合：-   不带 `TABLE` 参数的 `EXPLAIN` 参数：`TKPROF` 使用 `EXPLAIN` 参数指定的用户模式中的表 `PROF$PLAN_TABLE` -   不带 `EXPLAIN` 参数的 `TABLE` 参数：`TKPROF` 忽略 `TABLE` 参数。如果不存在计划表，则 `TKPROF` 会创建表 `PROF$PLAN_TABLE`，并在结束时删除它。                                                                                                                                                                                                                                                                                  |
| `EXPLAIN`     | 确定跟踪文件中每个 SQL 语句的执行计划，并将这些执行计划写入输出文件。`TKPROF` 还显示执行计划每一步处理的行数。`TKPROF` 使用此参数中指定的用户和密码连接到 Oracle 数据库后，通过发出 `EXPLAIN PLAN` 语句来确定执行计划。指定的用户必须具有 `CREATE SESSION` 系统权限。如果使用 `EXPLAIN` 选项，则 `TKPROF` 处理大型跟踪文件所需的时间会更长。注：实例启动后立即生成的跟踪文件包含反映启动过程活动的数据。特别是，它们反映了不成比例的大量 I/O（输入/输出）活动，因为系统全局区（SGA）中的缓存正在被填充。出于调优目的，应忽略此类跟踪文件。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `RECORD`      | 使用指定的 `filename` 创建一个 SQL 脚本，其中包含跟踪文件中的所有非递归 SQL。您可以使用此脚本重放跟踪文件中的用户事件。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `WIDTH`       | 一个整数，用于控制某些 `TKPROF` 输出的输出行宽，例如解释计划（explain plan）。此参数对于 `TKPROF` 输出的后处理非常有用。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

#### 输出

本节说明 TKPROF 输出。

##### 在 TKPROF 中标识发出 SQL 语句的用户

`TKPROF` 列出发出每条 SQL 语句的用户 ID。

如果 SQL 跟踪输入文件包含来自多个用户的统计信息，并且该语句由多个用户发出，则 `TKPROF` 会列出最后一个解析该语句的用户的 ID。所有数据库用户的用户 ID 显示在数据字典的 `ALL_USERS`.`USER_ID` 列中。

##### TKPROF 中的表格统计信息

TKPROF 以行和列的形式列出 SQL 跟踪工具为 SQL 语句返回的统计信息。

每行对应 SQL 语句处理的三个步骤之一。统计信息由 `CALL` 列的值标识。请参见[表 23-4](performing-application-tracing.zh.md)。

表 23-4 CALL 列的值

| CALL 值     | 含义                                                                                                                                                             |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PARSE`     | 将 SQL 语句转换为执行计划，包括检查正确的安全授权，以及检查表、列和其他被引用对象是否存在。                                                                     |
| `EXECUTE`   | Oracle 数据库实际执行语句。对于 `INSERT`、`UPDATE`、`DELETE` 和 `MERGE` 语句，这会修改数据。对于 `SELECT` 语句，这会标识所选的行。                               |
| `FETCH`     | 检索查询返回的行。仅对 `SELECT` 语句执行提取。                                                                                                                   |

SQL 跟踪工具输出的其他列是语句所有解析、执行和提取的组合统计信息。`query` 与 `current` 之和是访问的缓冲区总数，也称为逻辑 I/O（Logical I/O，LIO）。请参见[表 23-5](performing-application-tracing.zh.md)。

表 23-5 解析、执行和提取的 SQL 跟踪统计信息

| SQL 跟踪统计信息 | 含义                                                                                                                                                     |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `COUNT`           | 语句被解析、执行或提取的次数。                                                                                                                           |
| `CPU`             | 语句所有解析、执行或提取调用所花费的总 CPU 时间（秒）。如果未启用 `TIMED_STATISTICS`，则此值为零（0）。                                                  |
| `ELAPSED`         | 语句所有解析、执行或提取调用所花费的总经过时间（秒）。如果未启用 `TIMED_STATISTICS`，则此值为零（0）。                                                   |
| `DISK`            | 语句所有解析、执行或提取调用从磁盘上的数据文件物理读取的数据块总数。                                                                                     |
| `QUERY`           | 语句所有解析、执行或提取调用以一致性模式检索的缓冲区总数。通常，查询会以一致性模式检索缓冲区。                                                           |
| `CURRENT`         | 以当前模式检索的缓冲区总数。对于 `INSERT`、`UPDATE` 和 `DELETE` 等语句，会以当前模式检索缓冲区。                                                         |

有关已处理行的统计信息显示在 `ROWS` 列中。该列显示 SQL 语句处理的行数。此总数不包括 SQL 语句的子查询处理的行。对于 `SELECT` 语句，提取步骤显示返回的行数。对于 `UPDATE`、`DELETE` 和 `INSERT` 语句，执行步骤显示处理的行数。

> 注：
> 
> 游标关闭时会显示行源（row source）计数。在 SQL\*Plus 中，只有一个用户游标，因此每执行一条语句都会导致前一个游标关闭；因此会显示行源计数。PL/SQL 有自己的游标处理机制，在父游标关闭时不会关闭子游标。退出或重新连接会导致显示这些计数。

##### TKPROF 中的库缓存未命中

TKPROF 还会列出每条 SQL 语句因解析和执行步骤而产生的库缓存未命中次数。

这些统计信息显示在表格统计信息之后的行中。如果语句没有产生库缓存未命中，则 `TKPROF` 不会列出该统计信息。在"[示例](performing-application-tracing.zh.md)"中，该语句在解析步骤产生了一次库缓存未命中，在执行步骤没有产生未命中。

##### TKPROF 中的行源操作

在 TKPROF 输出中，行源操作显示对行执行的每个操作所处理的行数，以及其他行源信息，例如物理读取和写入。

表 23-6 行源操作

| 行源操作         | 含义                                            |
| ----------------- | ------------------------------------------------ |
| `cr`              | 行源执行的一致性读取次数。                       |
| `r`               | 行源执行的物理读取次数                          |
| `w`               | 行源执行的物理写入次数                          |
| `time`            | 时间（微秒）                                    |

在以下 `TKPROF` 示例输出中，请注意行源操作列下的 `cr`、`r`、`w` 和 `time` 值：

```
Rows     Row Source Operation
-------  ---------------------------------------------------
      0  DELETE  (cr=43141 r=266947 w=25854 time=60235565 us)
  28144   HASH JOIN ANTI (cr=43057 r=262332 w=25854 time=48830056 us)
  51427    TABLE ACCESS FULL STATS$SQLTEXT (cr=3465 r=3463 w=0 time=865083 us)
 647529    INDEX FAST FULL SCAN STATS$SQL_SUMMARY_PK 
                      (cr=39592 r=39325 w=0 time=10522877 us) (object id 7409)
```

##### TKPROF 中的等待事件信息

如果存在等待事件信息，则 `TKPROF` 输出会包含一个有关等待事件的部分。

输出类似于以下内容：

```
Elapsed times include waiting on following events:

  Event waited on                 Times Waited   Max. Wait  Total Waited
  ---------------------------     ------------   ---------  ------------
  db file sequential read                 8084        0.12          5.34
  direct path write                        834        0.00          0.00
  direct path write temp                   834        0.00          0.05
  db file parallel read                      8        1.53          5.51
  db file scattered read                  4180        0.07          1.45
  direct path read                        7082        0.00          0.05
  direct path read temp                   7082        0.00          0.44
  rdbms ipc reply                           20        0.00          0.01
  SQL*Net message to client                  1        0.00          0.00
  SQL*Net message from client                1        0.00          0.00
```

此外，在文件末尾会对整个跟踪文件的等待事件进行汇总。

为确保将会话的等待事件信息写入跟踪文件，请运行以下 SQL 语句：

```
ALTER SESSION SET EVENTS '10046 trace name context forever, level 8';
```

#### 示例

本节演示常见的 TKPROF 使用场景。

示例 23-4 输出资源消耗最多的语句

如果使用 `SORT` 参数和 `PRINT` 参数的组合处理大型跟踪文件，则可以生成一个仅包含资源消耗最高的语句的 `TKPROF` 输出文件。以下语句输出跟踪文件中产生最多物理 I/O 的 10 条语句：

```
TKPROF ora53269.trc ora53269.prf SORT = (PRSDSK, EXEDSK, FCHDSK) PRINT = 10
```

示例 23-5 生成 SQL 脚本

此示例运行 `TKPROF`，接受名为 `examp12_jane_fg_sqlplus_007.trc` 的跟踪文件，并写入名为 `outputa.prf` 的格式化输出文件：

```
TKPROF examp12_jane_fg_sqlplus_007.trc OUTPUTA.PRF EXPLAIN=hr 
  TABLE=hr.temp_plan_table_a INSERT=STOREA.SQL SYS=NO SORT=(EXECPU,FCHCPU)
```

此示例在屏幕上可能超过一行，根据操作系统的不同，您可能需要使用续行符。

请注意此示例中的其他参数：

-   `EXPLAIN` 值使 `TKPROF` 以用户 `hr` 身份连接，并使用 `EXPLAIN PLAN` 语句为每条跟踪的 SQL 语句生成执行计划。您可以使用它来获取访问路径和行源计数。
    
    > 注：
    > 
    > 如果 SQL 语句的游标未关闭，则 `TKPROF` 输出不会自动包含该 SQL 语句的实际执行计划。在这种情况下，您可以使用 `TKPROF` 的 `EXPLAIN` 选项来生成执行计划。
    
-   `TABLE` 值使 `TKPROF` 使用模式 `scott` 中的表 `temp_plan_table_a` 作为临时计划表。
    
-   `INSERT` 值使 `TKPROF` 生成一个名为 `STOREA`.`SQL` 的 SQL 脚本，该脚本将所有跟踪的 SQL 语句的统计信息存储在数据库中。
    
-   值为 `NO` 的 `SYS` 参数使 `TKPROF` 从输出文件中省略递归 SQL 语句。通过这种方式，您可以忽略 Oracle 数据库的内部语句，例如临时表操作。
    
-   `SORT` 值使 `TKPROF` 在将 SQL 语句写入输出文件之前，按执行所花费的 CPU 时间与提取行所花费的 CPU 时间之和的顺序对其进行排序。为了获得最高效率，请始终使用 `SORT` 参数。
    

示例 23-6 TKPROF 头部

此示例显示 TKPROF 报表的示例头部。

```
TKPROF: Release 12.1.0.0.2
 
Copyright (c) 1982, 2012, Oracle and/or its affiliates.  All rights reserved.
 
Trace file: /disk1/oracle/log/diag/rdbms/orcla/orcla/trace/orcla_ora_917.trc
Sort options: default
 
***************************************************************************
count    = number of times OCI procedure was executed
cpu      = cpu time in seconds executing
elapsed  = elapsed time in seconds executing
disk     = number of physical reads of buffers from disk
query    = number of buffers gotten for consistent read
current  = number of buffers gotten in current mode (usually for update)
rows     = number of rows processed by the fetch or execute call
***************************************************************************
```

示例 23-7 TKPROF 正文

此示例显示 TKPROF 报表的示例正文。

```
call     count       cpu    elapsed       disk      query    current        rows
------- ------  -------- ---------- ---------- ---------- ----------  ----------
Parse        1      0.01       0.00          0          0          0           0
Execute      1      0.00       0.00          0          0          0           0
Fetch        0      0.00       0.00          0          0          0           0
------- ------  -------- ---------- ---------- ---------- ----------  ----------
total        2      0.01       0.00          0          0          0           0

Misses in library cache during parse: 1
Optimizer mode: FIRST_ROWS
Parsing user id: 44  

Elapsed times include waiting on following events:
  Event waited on                             Times   Max. Wait  Total Waited
  ----------------------------------------   Waited  ----------  ------------
  SQL*Net message to client                       1        0.00          0.00
  SQL*Net message from client                     1       28.59         28.59
********************************************************************************

select condition 
from
 cdef$ where rowid=:1

call     count       cpu    elapsed       disk      query    current        rows
------- ------  -------- ---------- ---------- ---------- ----------  ----------
Parse        1      0.00       0.00          0          0          0           0
Execute      1      0.00       0.00          0          0          0           0
Fetch        1      0.00       0.00          0          2          0           1
------- ------  -------- ---------- ---------- ---------- ----------  ----------
total        3      0.00       0.00          0          2          0           1

Misses in library cache during parse: 1
Optimizer mode: CHOOSE
Parsing user id: SYS   (recursive depth: 1)

Rows     Row Source Operation
-------  ---------------------------------------------------
      1  TABLE ACCESS BY USER ROWID OBJ#(31) (cr=1 r=0 w=0 time=151 us)

********************************************************************************

SELECT last_name, job_id, salary
  FROM employees
WHERE salary =
  (SELECT max(salary) FROM employees)

call     count       cpu    elapsed       disk      query    current        rows
------- ------  -------- ---------- ---------- ---------- ----------  ----------
Parse        1      0.02       0.01          0          0          0           0
Execute      1      0.00       0.00          0          0          0           0
Fetch        2      0.00       0.00          0         15          0           1
------- ------  -------- ---------- ---------- ---------- ----------  ----------
total        4      0.02       0.01          0         15          0           1

Misses in library cache during parse: 1
Optimizer mode: FIRST_ROWS
Parsing user id: 44  

Rows     Row Source Operation
-------  ---------------------------------------------------
      1  TABLE ACCESS FULL EMPLOYEES (cr=15 r=0 w=0 time=1743 us)
      1   SORT AGGREGATE (cr=7 r=0 w=0 time=777 us)
    107    TABLE ACCESS FULL EMPLOYEES (cr=7 r=0 w=0 time=655 us)

Elapsed times include waiting on following events:
  Event waited on                             Times   Max. Wait  Total Waited
  ----------------------------------------   Waited  ----------  ------------
  SQL*Net message to client                       2        0.00          0.00
  SQL*Net message from client                     2        9.62          9.62
********************************************************************************

********************************************************************************
 delete
         from stats$sqltext st
        where (hash_value, text_subset) not in
             (select --+ hash_aj
                     hash_value, text_subset
                from stats$sql_summary ss
               where (   (   snap_id     < :lo_snap
                          or snap_id     > :hi_snap
                         )
                         and dbid            = :dbid
                         and instance_number = :inst_num
                     )
                  or (   dbid            != :dbid
                      or instance_number != :inst_num)
              )

call     count       cpu    elapsed       disk      query    current rows
------- ------  -------- ---------- ---------- ---------- ---------- ----------
Parse        1      0.00       0.00          0          0          0          0
Execute      1     29.60      60.68     266984      43776     131172      28144
Fetch        0      0.00       0.00          0          0          0          0
------- ------  -------- ---------- ---------- ---------- ---------- ----------
total        2     29.60      60.68     266984      43776     131172      28144

Misses in library cache during parse: 1
Misses in library cache during execute: 1
Optimizer mode: CHOOSE
Parsing user id: 22

Rows     Row Source Operation
-------  ---------------------------------------------------
      0  DELETE  (cr=43141 r=266947 w=25854 time=60235565 us)
  28144   HASH JOIN ANTI (cr=43057 r=262332 w=25854 time=48830056 us)
  51427    TABLE ACCESS FULL STATS$SQLTEXT (cr=3465 r=3463 w=0 time=865083 us)
 647529    INDEX FAST FULL SCAN STATS$SQL_SUMMARY_PK 
                      (cr=39592 r=39325 w=0 time=10522877 us) (object id 7409)

Elapsed times include waiting on following events:
  Event waited on                             Times   Max. Wait  Total Waited
  ----------------------------------------   Waited  ----------  ------------
  db file sequential read                      8084        0.12          5.34
  direct path write                             834        0.00          0.00
  direct path write temp                        834        0.00          0.05
  db file parallel read                           8        1.53          5.51
  db file scattered read                       4180        0.07          1.45
  direct path read                             7082        0.00          0.05
  direct path read temp                        7082        0.00          0.44
  rdbms ipc reply                                20        0.00          0.01
  SQL*Net message to client                       1        0.00          0.00
  SQL*Net message from client                     1        0.00          0.00
********************************************************************************
```

示例 23-8 TKPROF 汇总

此示例显示 TKPROF 报表的汇总。

```
OVERALL TOTALS FOR ALL NON-RECURSIVE STATEMENTS

call     count       cpu    elapsed       disk      query    current        rows
------- ------  -------- ---------- ---------- ---------- ----------  ----------
Parse        4      0.04       0.01          0          0          0           0
Execute      5      0.00       0.04          0          0          0           0
Fetch        2      0.00       0.00          0         15          0           1
------- ------  -------- ---------- ---------- ---------- ----------  ----------
total       11      0.04       0.06          0         15          0           1

Misses in library cache during parse: 4
Misses in library cache during execute: 1
Elapsed times include waiting on following events:
  Event waited on                             Times   Max. Wait  Total Waited
  ----------------------------------------   Waited  ----------  ------------
  SQL*Net message to client                       6        0.00          0.00
  SQL*Net message from client                     5       77.77        128.88

OVERALL TOTALS FOR ALL RECURSIVE STATEMENTS

call     count       cpu    elapsed       disk      query    current        rows
------- ------  -------- ---------- ---------- ---------- ----------  ----------
Parse        1      0.00       0.00          0          0          0           0
Execute      1      0.00       0.00          0          0          0           0
Fetch        1      0.00       0.00          0          2          0           1
------- ------  -------- ---------- ---------- ---------- ----------  ----------
total        3      0.00       0.00          0          2          0           1

Misses in library cache during parse: 1
    5  user  SQL statements in session.
    1  internal SQL statements in session.
    6  SQL statements in session.
********************************************************************************
Trace file: main_ora_27621.trc
Trace file compatibility: 9.00.01
Sort options: default
       1  session in tracefile.
       5  user  SQL statements in trace file.
       1  internal SQL statements in trace file.
       6  SQL statements in trace file.
       6  unique SQL statements in trace file.
      76  lines in trace file.
     128  elapsed seconds in trace file.
```
