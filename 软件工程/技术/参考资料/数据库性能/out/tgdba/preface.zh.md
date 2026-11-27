本前言包含以下主题：

-   [目标读者](preface.zh.md)
    
-   [文档可访问性](preface.zh.md)
    
-   [相关文档](preface.zh.md)
    
-   [约定](preface.zh.md)
    

# 目标读者

本文档面向负责 Oracle Database 的运行、维护和性能的数据库管理员（DBA）。本指南介绍如何使用 Oracle Database 性能工具来优化数据库性能。本指南还介绍创建初始数据库时的性能最佳实践，并包含与性能相关的参考信息。

> 另请参阅：
> 
> -   [Oracle Database SQL 调优指南](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TGSQL)，了解如何优化和调整 SQL 性能
>     
> -   [Oracle Database 2 天 + 性能调优指南](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT)，了解如何使用 Oracle Enterprise Manager Cloud Control（Cloud Control）调优数据库性能

# 文档可访问性

有关 Oracle 在可访问性方面承诺的信息，请访问 Oracle 可访问性计划网站：[http://www.oracle.com/pls/topic/lookup?ctx=acc&id=docacc](http://www.oracle.com/pls/topic/lookup?ctx=acc&id=docacc)。

访问 Oracle 支持

已购买支持服务的 Oracle 客户可以通过 My Oracle Support 访问电子支持。有关信息，请访问 [http://www.oracle.com/pls/topic/lookup?ctx=acc&id=info](http://www.oracle.com/pls/topic/lookup?ctx=acc&id=info)；如果您有听力障碍，请访问 [http://www.oracle.com/pls/topic/lookup?ctx=acc&id=trs](http://www.oracle.com/pls/topic/lookup?ctx=acc&id=trs)。

# 相关文档

在阅读本指南之前，您应熟悉以下文档：

-   [Oracle 数据库概念](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=CNCPT)
    
-   [Oracle 数据库管理员指南](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMIN)
    
-   [Oracle 多租户管理员指南](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=MULTI)
    
-   [Oracle 数据库 2 天 DBA](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=ADMQS)
    
-   [Oracle 数据库 2 天 + 性能调优指南](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=TDPPT)
    

要了解如何调优数据仓库环境，请参阅 [Oracle 数据库数据仓库指南](https://docs.oracle.com/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgdba&id=DWHSG)。

# 约定

本文档使用以下文本约定：

| 约定 | 含义 |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| 粗体 | 粗体类型表示与某个操作相关联的图形用户界面元素，或文中或词汇表中定义的术语。 |
| 斜体 | 斜体类型表示书名、强调内容或由您提供特定值的占位符变量。 |
| `monospace` | 等宽字体类型表示段落中的命令、URL、示例中的代码、屏幕上显示的文本或您输入的文本。 |
