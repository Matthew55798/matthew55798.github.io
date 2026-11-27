# 前言

本手册介绍如何对 Oracle SQL 进行调优（tune）。

## 目标读者

本文档面向执行以下任务的数据库管理员（database administrator）和应用程序开发人员（application developer）：

-   生成和解读 SQL 执行计划（execution plan）
    
-   管理优化器统计信息（optimizer statistics）
    
-   通过初始化参数（initialization parameter）或 SQL 提示（hint）影响优化器（optimizer）
    
-   控制 SQL 语句的游标共享（cursor sharing）
    
-   监视 SQL 执行
    
-   执行应用程序跟踪（application tracing）
    
-   管理 SQL 调优集（SQL tuning set）
    
-   使用 SQL 调优顾问（SQL Tuning Advisor）或 SQL 访问顾问（SQL Access Advisor）
    
-   管理 SQL 配置文件（SQL profile）
    
-   管理 SQL 计划基线（SQL plan baseline）
    

## 文档可访问性

有关 Oracle 在可访问性方面承诺的信息，请访问 Oracle 可访问性计划网站：[http://www.oracle.com/pls/topic/lookup?ctx=acc&id=docacc](/pls/topic/lookup?ctx=acc&id=docacc)。

访问 Oracle 支持

已购买支持服务的 Oracle 客户可通过 My Oracle Support 获得电子支持。有关信息，请访问 [http://www.oracle.com/pls/topic/lookup?ctx=acc&id=info](/pls/topic/lookup?ctx=acc&id=info)；如果您有听力障碍，请访问 [http://www.oracle.com/pls/topic/lookup?ctx=acc&id=trs](/pls/topic/lookup?ctx=acc&id=trs)。

## 相关文档

本手册假定您已熟悉 [Oracle Database Concepts](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=CNCPT1379)。以下书籍经常被引用：

-   [Oracle Database Data Warehousing Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=DWHSG-GUID-452FBA23-6976-4590-AA41-1369647AD14D)
    
-   [Oracle Database VLDB and Partitioning Guide](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=GUID-FBA59FA7-7F42-4039-96D1-ACEC71A07DD5)
    
-   [Oracle Database SQL Language Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=SQLRF001)
    
-   [Oracle Database Reference](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=REFRN-GUID-FD266F6F-D047-4EBB-8D96-B51B1DCA2D61)
    

本书中的许多示例使用了示例模式（sample schema）。当您在安装 Oracle Database 时选择"基本安装"（Basic Installation）选项，这些示例模式会默认安装。有关这些模式是如何创建以及如何使用的信息，请参阅 [Oracle Database Sample Schemas](/pls/topic/lookup?ctx=en/database/oracle/oracle-database/19/tgsql&id=COMSC00036)。

## 排版约定

本文档使用以下文本约定：

| 约定       | 含义                                                                                                                  |
| ---------- | --------------------------------------------------------------------------------------------------------------------- |
| 粗体       | 粗体表示与某个操作关联的图形用户界面元素，或正文或术语表中定义的术语。                                                |
| 斜体       | 斜体表示书名、强调内容，或需要您提供特定值的占位符变量。                                                              |
| `等宽字体` | 等宽字体表示段落中的命令、URL、示例中的代码、屏幕上显示的文本，或您需要输入的文本。                                    |
