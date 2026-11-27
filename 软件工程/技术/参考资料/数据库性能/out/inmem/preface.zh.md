本手册介绍与 Oracle Database In-Memory（内存）功能集相关的体系结构（architecture）和任务。

本前言包含以下主题：

# 目标读者

本文档面向管理内存列存储（In-Memory Column Store，IM 列存储）的数据库管理员，以及优化使用 Oracle Database In-Memory 功能的分析型查询的开发人员。

# 文档可访问性

有关 Oracle 对可访问性（accessibility）承诺的信息，请访问 Oracle 可访问性计划网站：[http://www.oracle.com/pls/topic/lookup?ctx=acc&id=docacc](/pls/topic/lookup?ctx=acc&id=docacc)。

访问 Oracle 支持

已购买支持的 Oracle 客户可以通过 My Oracle Support 获得电子支持。有关信息，请访问 [http://www.oracle.com/pls/topic/lookup?ctx=acc&id=info](/pls/topic/lookup?ctx=acc&id=info)；如果您有听力障碍，请访问 [http://www.oracle.com/pls/topic/lookup?ctx=acc&id=trs](/pls/topic/lookup?ctx=acc&id=trs)。

# 相关文档

本手册假定您已熟悉 [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=CNCPT-GUID-A42A6EF0-20F8-4F4B-AFF7-09C100AE581E)。以下书籍经常被引用：

-   [Oracle Database Data Warehousing Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-452FBA23-6976-4590-AA41-1369647AD14D)
    
-   [Oracle Database VLDB and Partitioning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-FBA59FA7-7F42-4039-96D1-ACEC71A07DD5)
    
-   [Oracle Database SQL Tuning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-B653E5F3-F078-4BBC-9516-B892960046A2)
    
-   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-049B7AE8-11E1-4110-B3E4-D117907D77AC)
    
-   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=GUID-6F1C3203-0AA0-4AF1-921C-A027DD7CB6A9)
    

本书中的许多示例使用了示例模式（sample schemas），当您在安装 Oracle Database 时选择“基本安装”（Basic Installation）选项，示例模式会默认安装。有关这些模式的创建方式以及如何使用它们的信息，请参阅 [Oracle Database Sample Schemas](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/inmem&id=COMSC00036)。

# 文档约定

本文档使用以下文本约定：

| 约定 | 含义 |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| 粗体 | 粗体表示与某个操作相关联的图形用户界面元素，或正文或术语表中定义的术语。 |
| 斜体 | 斜体表示书名、强调内容，或需要您提供特定值的占位符变量。 |
| `等宽字体` | 等宽字体表示段落中的命令、URL、示例中的代码、屏幕上显示的文本或您输入的文本。 |
