### 主要会话（Top Sessions）

主要会话（Top Sessions）小节列出了等待某个特定等待事件、且占采样会话活动百分比最高的会话。

### 主要阻塞会话（Top Blocking Sessions）

主要阻塞会话（Top Blocking Sessions）小节列出了占采样会话活动百分比最高的阻塞会话。

### 运行 PQ 的主要会话（Top Sessions Running PQs）

运行 PQ 的主要会话（Top Sessions Running PQs）小节列出了正在运行并行查询（parallel query，PQ）、等待某个特定等待事件、且占采样会话活动百分比最高的会话。

## 主要对象/文件/闩锁（Top Objects/Files/Latches）

主要对象/文件/闩锁（Top Objects/Files/Latches）部分提供有关最常用数据库资源的其他信息，并包含以下小节：

-   [主要数据库对象（Top DB Objects）](analyzing-sampled-data.zh.md)
    
-   [主要数据库文件（Top DB Files）](analyzing-sampled-data.zh.md)
    
-   [主要闩锁（Top Latches）](analyzing-sampled-data.zh.md)
    

### 主要数据库对象（Top DB Objects）

主要数据库对象（Top DB Objects）小节列出了占采样会话活动百分比最高的数据库对象（如表和索引）。

### 主要数据库文件（Top DB Files）

主要数据库文件（Top DB Files）小节列出了占采样会话活动百分比最高的数据库文件。

### 主要闩锁（Top Latches）

主要闩锁（Top Latches）小节列出了占采样会话活动百分比最高的闩锁（latch）。

闩锁是用于保护系统全局区（System Global Area，SGA）中共享数据结构的简单、低层级的串行化机制。例如，闩锁保护当前正在访问数据库的用户列表，以及描述缓冲区缓存（buffer cache）中块的数据结构。服务器进程或后台进程在处理或查看这些结构之一时，会在极短的时间内获取闩锁。闩锁的实现依赖于操作系统，尤其是在进程是否等待闩锁以及等待多长时间方面。

## 活动随时间变化（Activity Over Time）

活动随时间变化（Activity Over Time）部分是 ASH 报告中信息量最大的部分之一。该部分对于分析较长的时段尤为有用，因为它提供了分析期间活动和负载特征（workload profile）的深入详细信息。

活动随时间变化部分划分为 10 个时间段（time slot）。每个时间段的大小根据分析期的持续时间而变化。第一个和最后一个时间段通常大小不规则。所有中间时间段大小相等，可以相互比较。例如，如果分析期持续 10 分钟，那么每个时间段都将为 1 分钟。但是，如果分析期持续 9 分 30 秒，那么外侧时间段可能各为 15 秒，中间时间段各为 1 分钟。

每个时间段都包含与该特定时间段相关的信息，如[表 9-1](analyzing-sampled-data.zh.md)所述。

表 9-1 活动随时间变化

| 列                          | 说明                                                                   |
| --------------------------- | ---------------------------------------------------------------------- |
| 时间段（持续时间）（Slot Time (Duration)） | 该时间段的持续时间                                                      |
| 时间段计数（Slot Count）    | 该时间段内采样的会话数                                                  |
| 事件（Event）               | 该时间段内排名前三的等待事件                                            |
| 事件计数（Event Count）     | 等待该等待事件的 ASH 样本数                                             |
| 事件百分比（% Event）       | 在整个分析期间内等待等待事件的 ASH 样本所占的百分比                     |

比较中间时间段时，可通过识别事件计数（Event Count）列和时段计数（Slot Count）列中的尖峰来执行偏斜分析（skew analysis）。事件计数列出现尖峰表明等待某个特定事件的采样会话数量增加。时段计数列出现尖峰表明活动会话数量增加（因为 ASH 数据仅从活动会话中采样）以及数据库工作负载相对增加。通常，当活动会话样本数以及与某个等待事件关联的会话数增加时，该时间段可能是瞬态性能问题的原因。

要使用用户自定义的时间段大小生成 ASH 报告，请运行 `ashrpti.sql` 脚本，如"[在特定数据库实例上生成 ASH 报告](analyzing-sampled-data.zh.md)"所述。
