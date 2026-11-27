A  B  C  D  E  F  G  H  I  J  K  L  M  N  O  P  Q  R  S  T  V  W  

---

# A

-   活动数据卫士（Active Data Guard）
    -   关于 [13.1](deploying-im-column-store-with-adg.zh.md)
    -   配置 IM 列存储 [13.2](deploying-im-column-store-with-adg.zh.md)
    -   IM 列存储的工作原理 [13.1.2](deploying-im-column-store-with-adg.zh.md)
    -   用途 [13.1.1](deploying-im-column-store-with-adg.zh.md), [13.1.1.1](deploying-im-column-store-with-adg.zh.md)
-   活动会话历史（Active Session History，ASH） [1.6.2](intro-to-in-memory-column-store.zh.md)
-   顾问（advisor）
    -   内存顾问（In-Memory Advisor） [1.6.2](intro-to-in-memory-column-store.zh.md)
    -   Oracle 压缩顾问（Oracle Compression Advisor） [1.6.4](intro-to-in-memory-column-store.zh.md), [3.2](enabling-the-im-column-store.zh.md)
-   ALL\_HEAT\_MAP\_SEGMENT 视图 [6.1.3.1](configuring-memory-management.zh.md)
-   ALL\_JSON\_COLUMNS 视图 [7.1.2.1](optimizing-in-memory-expressions.zh.md)
-   ALTER MATERIALIZED VIEW 语句 [4.1.3.1.3](populating-objects-in-memory.zh.md), [4.5](populating-objects-in-memory.zh.md)
-   ALTER TABLESPACE 语句 [4.1.3.1.4](populating-objects-in-memory.zh.md)
-   ALTER TABLE 语句 [2.2.1.1](in-memory-column-store-architecture.zh.md), [4.1.3.1.1](populating-objects-in-memory.zh.md), [4.1.3.1.2](populating-objects-in-memory.zh.md), [4.1.3.3](populating-objects-in-memory.zh.md), [4.2.2](populating-objects-in-memory.zh.md)
-   分析索引（analytic index） [1.3.3](intro-to-in-memory-column-store.zh.md)
-   分析查询（analytic query） [1.1](intro-to-in-memory-column-store.zh.md), [1.3](intro-to-in-memory-column-store.zh.md), [1.3.2](intro-to-in-memory-column-store.zh.md), [1.3.2.1](intro-to-in-memory-column-store.zh.md), [1.3.3](intro-to-in-memory-column-store.zh.md)
-   自动 DOP（Auto DOP） [12.1.3.2](deploying-in-memory-in-oracle-rac.zh.md)
-   自动数据优化（Automatic Data Optimization，ADO） [6.2.1](configuring-memory-management.zh.md)
    -   自动内存（Automatic In-Memory） [6](configuring-memory-management.zh.md)
    -   启用 [6.1](configuring-memory-management.zh.md)
    -   热图（Heat Map） [6.1.3.1](configuring-memory-management.zh.md)
    -   策略的工作原理 [6.1.3.2](configuring-memory-management.zh.md)
    -   内存列存储 [6.1.5](configuring-memory-management.zh.md)
    -   策略 [6.1.1](configuring-memory-management.zh.md)
    -   用途 [6.1.2](configuring-memory-management.zh.md)
    -   用户界面 [6.1.4](configuring-memory-management.zh.md)
-   自动内存（Automatic In-Memory）
    -   设置时间间隔 [6.2.5](configuring-memory-management.zh.md)
    -   配置 [6](configuring-memory-management.zh.md), [6.2](configuring-memory-management.zh.md)
    -   控制 [6.2.4](configuring-memory-management.zh.md)
    -   工作原理 [6.2.2](configuring-memory-management.zh.md)
    -   用途 [6.2.1](configuring-memory-management.zh.md)

---

# B

-   布隆过滤器（Bloom filter） [1.3.2.2](intro-to-in-memory-column-store.zh.md), [8.1](optimizing-queries-with-join-groups.zh.md), [9.1.2](optimizing-in-memory-aggregation.zh.md), [9.1.3.1](optimizing-in-memory-aggregation.zh.md)

---

# C

-   列式数据池（columnar data pool） [2.1.1.2](in-memory-column-store-architecture.zh.md)
-   列式格式（columnar format） [2](in-memory-column-store-architecture.zh.md), [2.1](in-memory-column-store-architecture.zh.md), [2.2.1](in-memory-column-store-architecture.zh.md)
    -   优点 [1.3.2.1](intro-to-in-memory-column-store.zh.md)
    -   单一格式方法 [1.2](intro-to-in-memory-column-store.zh.md)
-   列压缩单元（Column Compression Units，CUs）
    -   FastStart 区 [11.1.2.1](managing-im-faststart-for-im-column-store.zh.md)
    -   本地字典 [2.2.1.2](in-memory-column-store-architecture.zh.md)
    -   行修改 [10.2.1](repopulation-and-dml.zh.md)
-   公共字典（common dictionary） [8.4.1](optimizing-queries-with-join-groups.zh.md), [8.5](optimizing-queries-with-join-groups.zh.md)
-   COMPATIBLE 初始化参数 [3.3](enabling-the-im-column-store.zh.md), [4.3.1](populating-objects-in-memory.zh.md), [4.3.2](populating-objects-in-memory.zh.md), [6.1.4](configuring-memory-management.zh.md)
-   压缩（compression） [3.2](enabling-the-im-column-store.zh.md)
    -   对重新填充的影响 [10.3.2](repopulation-and-dml.zh.md)
    -   混合列式压缩（Hybrid Columnar Compression） [2.2.1.1.2](in-memory-column-store-architecture.zh.md)
    -   内存列存储 [2.2.1.1.2](in-memory-column-store-architecture.zh.md)
    -   方法 [4.1.3.3](populating-objects-in-memory.zh.md)
-   常规 DML（conventional DML） [10.2.1](repopulation-and-dml.zh.md)
-   CPU\_COUNT 初始化参数 [4.1.2.2](populating-objects-in-memory.zh.md)
-   CPU 架构 [10.5](repopulation-and-dml.zh.md)
    -   SIMD 向量处理 [1.3.2.1](intro-to-in-memory-column-store.zh.md), [9.1.2](optimizing-in-memory-aggregation.zh.md)
-   CREATE MATERIALIZED VIEW 语句 [4.1.3.1.3](populating-objects-in-memory.zh.md), [4.5](populating-objects-in-memory.zh.md)
-   CREATE TABLE AS SELECT 语句 [10.2.2](repopulation-and-dml.zh.md)
-   CREATE TABLESPACE 语句 [4.1.3.1.4](populating-objects-in-memory.zh.md)
-   CREATE TABLE 语句 [4.1.3.1.1](populating-objects-in-memory.zh.md), [4.1.3.1.2](populating-objects-in-memory.zh.md), [4.1.3.3](populating-objects-in-memory.zh.md)
-   CUs
    -   参见：列压缩单元（Column Compression Units，CUs）

---

# D

-   数据库缓冲区缓存（database buffer cache） [2.1.2](in-memory-column-store-architecture.zh.md)
-   数据库内存（Database In-Memory） [1.3](intro-to-in-memory-column-store.zh.md)
    -   关于 [1.3.1](intro-to-in-memory-column-store.zh.md)
    -   简介 [1](intro-to-in-memory-column-store.zh.md)
    -   主要任务 [1.5](intro-to-in-memory-column-store.zh.md)
    -   工具 [1.6](intro-to-in-memory-column-store.zh.md)
-   数据库实例
    -   多个 IM 列存储 [12.1.1](deploying-in-memory-in-oracle-rac.zh.md)
-   数据库资源管理器（Database Resource Manager） [2.4.3.1](in-memory-column-store-architecture.zh.md), [2.4.3.2.1](in-memory-column-store-architecture.zh.md)
-   数据流操作符（data flow operator，DFO） [9.1.3](optimizing-in-memory-aggregation.zh.md)
-   向 IM 列存储加载数据 [10.2](repopulation-and-dml.zh.md)
-   DBA\_EXPRESSION\_STATISTICS 视图 [15](views-related-to-im-column-store.zh.md)
-   DBA\_FEATURE\_USAGE\_STATISTICS 视图 [15](views-related-to-im-column-store.zh.md)
-   DBA\_HEAT\_MAP\_SEGMENT 视图 [6.1.1](configuring-memory-management.zh.md), [15](views-related-to-im-column-store.zh.md)
-   DBA\_ILMDATAMOVEMENTPOLICIES 视图 [15](views-related-to-im-column-store.zh.md)
-   DBA\_IM\_EXPRESSIONS 视图 [7.1](optimizing-in-memory-expressions.zh.md), [15](views-related-to-im-column-store.zh.md)
-   DBA\_INMEMORY\_AIMTASKDETAILS [15](views-related-to-im-column-store.zh.md)
-   DBA\_INMEMORY\_AIMTASKDETAILS 视图 [6.2.3](configuring-memory-management.zh.md)
-   DBA\_INMEMORY\_AIMTASKS [15](views-related-to-im-column-store.zh.md)
-   DBA\_INMEMORY\_AIMTASKS 视图 [6.2.3](configuring-memory-management.zh.md)
-   DBA\_JOINGROUPS 视图 [15](views-related-to-im-column-store.zh.md)
-   DBA\_TABLES 视图 [4.1.3.1](populating-objects-in-memory.zh.md), [12.1.2.1](deploying-in-memory-in-oracle-rac.zh.md), [15](views-related-to-im-column-store.zh.md)
-   DBMS\_COMPRESSION PL/SQL 包 [3.2](enabling-the-im-column-store.zh.md), [4.1.3.4](populating-objects-in-memory.zh.md)
-   DBMS\_HEATMAP PL/SQL 包 [6.1.4](configuring-memory-management.zh.md)
-   DBMS\_ILM\_ADMIN PL/SQL 包 [6.1.4](configuring-memory-management.zh.md)
-   DBMS\_ILM PL/SQL 包 [6.1.4](configuring-memory-management.zh.md), [6.1.5](configuring-memory-management.zh.md)
-   DBMS\_INMEMORY\_ADMIN 包 [7.1](optimizing-in-memory-expressions.zh.md), [7.1.2.2](optimizing-in-memory-expressions.zh.md), [7.1.3.2](optimizing-in-memory-expressions.zh.md), [7.1.4](optimizing-in-memory-expressions.zh.md), [7.3](optimizing-in-memory-expressions.zh.md), [7.4](optimizing-in-memory-expressions.zh.md), [11.1.2](managing-im-faststart-for-im-column-store.zh.md), [11.4](managing-im-faststart-for-im-column-store.zh.md)
    -   AIM\_GET\_PARAMETER 过程 [6.2.5](configuring-memory-management.zh.md)
    -   AIM\_SET\_PARAMETER 过程 [6.2.3](configuring-memory-management.zh.md), [6.2.5](configuring-memory-management.zh.md)
    -   FASTSTART\_DISABLE 过程 [11.5](managing-im-faststart-for-im-column-store.zh.md)
    -   POPULATE\_WAIT 函数 [5.1](populating-the-imcs-manually.zh.md), [5.1.3](populating-the-imcs-manually.zh.md), [5.2](populating-the-imcs-manually.zh.md)
-   DBMS\_INMEMORY 包 [7.1](optimizing-in-memory-expressions.zh.md), [7.1.3.2](optimizing-in-memory-expressions.zh.md), [7.4](optimizing-in-memory-expressions.zh.md)
    -   POPULATE 过程 [5.1](populating-the-imcs-manually.zh.md), [5.1.2](populating-the-imcs-manually.zh.md), [5.2](populating-the-imcs-manually.zh.md)
    -   REPOPULATE 过程 [5.1](populating-the-imcs-manually.zh.md), [5.1.4](populating-the-imcs-manually.zh.md), [5.2](populating-the-imcs-manually.zh.md), [10.3](repopulation-and-dml.zh.md), [10.4](repopulation-and-dml.zh.md)
-   DBMS\_SQLTUNE PL/SQL 包 [8.7](optimizing-queries-with-join-groups.zh.md)
-   密集键（dense key） [9.1.3.2](optimizing-in-memory-aggregation.zh.md)
    -   密集分组键 [9.1.3](optimizing-in-memory-aggregation.zh.md), [9.1.3.2](optimizing-in-memory-aggregation.zh.md)
    -   密集连接键 [9.1.3.2](optimizing-in-memory-aggregation.zh.md)
-   字典（dictionary）
    -   公共 [8.4.1](optimizing-queries-with-join-groups.zh.md)
    -   本地 [2.2.1.2.2](in-memory-column-store-architecture.zh.md)
-   直接路径加载（direct path load）
    -   到 IM 列存储 [10.2.2](repopulation-and-dml.zh.md)
-   CREATE TABLE 的 DISTRIBUTE 子句 [12.1.2](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.1](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.1.1](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.1.2](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.1.3](deploying-in-memory-in-oracle-rac.zh.md)
-   CREATE TABLE 的 DISTRIBUTE FOR SERVICE 子子句 [12.2.2](deploying-in-memory-in-oracle-rac.zh.md), [13.2](deploying-im-column-store-with-adg.zh.md)
-   DML
    -   常规 [10.2.1](repopulation-and-dml.zh.md)
    -   直接路径加载 [10.2.2](repopulation-and-dml.zh.md)
    -   双重缓冲 [10.2.1.2](repopulation-and-dml.zh.md)
    -   陈旧阈值 [10.2.1.1](repopulation-and-dml.zh.md)
-   双重缓冲（double buffering） [10.2.1.2](repopulation-and-dml.zh.md), [10.3.2](repopulation-and-dml.zh.md)
-   CREATE TABLE 的 DUPLICATE 子句 [12.1.2](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.2](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.2.1](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.2.2](deploying-in-memory-in-oracle-rac.zh.md), [12.1.4](deploying-in-memory-in-oracle-rac.zh.md), [12.2.3](deploying-in-memory-in-oracle-rac.zh.md)
-   复制（Oracle RAC） [12.1.2.2](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.2.1](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.2.2](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.2.3](deploying-in-memory-in-oracle-rac.zh.md)

---

# E

-   Enterprise Manager Cloud Control（云控制） [1.6.3](intro-to-in-memory-column-store.zh.md)
-   Exadata 智能闪存缓存（Exadata Smart Flash Cache） [2.5.3](in-memory-column-store-architecture.zh.md)
-   Exadata 智能扫描（Exadata Smart Scan） [2.5](in-memory-column-store-architecture.zh.md)
-   执行计划（execution plan）
    -   内存动态扫描 [2.4.3.3](in-memory-column-store-architecture.zh.md)
-   内存表达式（In-Memory expressions） [2.2.3](in-memory-column-store-architecture.zh.md), [7](optimizing-in-memory-expressions.zh.md), [7.1.3.1](optimizing-in-memory-expressions.zh.md)
-   表达式统计信息存储（Expression Statistics Store，ESS） [2.2](in-memory-column-store-architecture.zh.md), [2.3](in-memory-column-store-architecture.zh.md), [7.1.2.3](optimizing-in-memory-expressions.zh.md)
-   外部表（external table）
    -   INMEMORY 子子句 [4.1.3.1.2](populating-objects-in-memory.zh.md)
    -   填充 [4.2.3.3](populating-objects-in-memory.zh.md), [5.3.4](populating-the-imcs-manually.zh.md)

---

# F

-   FASTSTART\_DISABLE 过程 [11.5](managing-im-faststart-for-im-column-store.zh.md)
-   FASTSTART\_ENABLE 过程 [11.1.2](managing-im-faststart-for-im-column-store.zh.md), [11.2](managing-im-faststart-for-im-column-store.zh.md)
-   FASTSTART\_MIGRATE\_STORAGE 过程 [11.4](managing-im-faststart-for-im-column-store.zh.md)
-   FastStart 区 [11.1.2.1](managing-im-faststart-for-im-column-store.zh.md), [11.1.2.2](managing-im-faststart-for-im-column-store.zh.md)
    -   禁用 [11.5](managing-im-faststart-for-im-column-store.zh.md)
    -   迁移 [11.4](managing-im-faststart-for-im-column-store.zh.md)
-   CREATE TABLE 的 FOR SERVICE 子子句 [12.2.4](deploying-in-memory-in-oracle-rac.zh.md)
-   FULL 提示（hint） [5.1.1](populating-the-imcs-manually.zh.md)

---

# G

-   粒度（granule） [2.2.1.1.3](in-memory-column-store-architecture.zh.md)

---

# H

-   HEAT\_MAP 初始化参数 [6.1.4](configuring-memory-management.zh.md)
-   热图（Heat Map） [6](configuring-memory-management.zh.md), [6.1.2](configuring-memory-management.zh.md), [6.1.3.1](configuring-memory-management.zh.md)
-   高可用性（high availability） [1.3.5](intro-to-in-memory-column-store.zh.md)
    -   DUPLICATE ALL 子句的优势 [12.1.2.2.2](deploying-in-memory-in-oracle-rac.zh.md)
    -   NO DUPLICATE 子句的优势 [12.1.2.2.3](deploying-in-memory-in-oracle-rac.zh.md)
    -   IM 列存储 [1.3.1.3](intro-to-in-memory-column-store.zh.md), [IV](high-availability-and-the-im-column-store.zh.md)
-   提示（hint）
    -   VECTOR\_TRANSFORM\_DIMS [9.1.4](optimizing-in-memory-aggregation.zh.md)
    -   VECTOR\_TRANSFORM\_FACT [9.1.4](optimizing-in-memory-aggregation.zh.md)
-   混合列式压缩（Hybrid Columnar Compression） [2.2.1.1.2](in-memory-column-store-architecture.zh.md)

---

# I

-   ALTER TABLE 的 ILM 子句 [6.1.5](configuring-memory-management.zh.md)
-   IMCO
    -   参见：内存协调进程（In-Memory Coordinator Process，IMCO）
-   IM 列存储
    -   参见：内存列存储（In-Memory Column Store）
-   IMCU
    -   参见：内存压缩单元（In-Memory Compression Units，IMCUs）
-   IM 动态扫描 [2.4.3](in-memory-column-store-architecture.zh.md)
    -   另请参见：内存动态扫描（In-Memory Dynamic Scans）
-   IME\_CAPTURE\_EXPRESSIONS 过程 [7.1.2.4](optimizing-in-memory-expressions.zh.md), [7.1.3.2](optimizing-in-memory-expressions.zh.md), [7.3](optimizing-in-memory-expressions.zh.md)
-   IME\_CLOSE\_CAPTURE\_WINDOW 过程 [7.1.3.2](optimizing-in-memory-expressions.zh.md)
-   IME\_DROP\_ALL\_EXPRESSIONS 过程 [7.1.2.2](optimizing-in-memory-expressions.zh.md), [7.1.3.2](optimizing-in-memory-expressions.zh.md), [7.4](optimizing-in-memory-expressions.zh.md)
-   IME\_DROP\_EXPRESSIONS 过程 [7.1.2.2](optimizing-in-memory-expressions.zh.md), [7.1.3.2](optimizing-in-memory-expressions.zh.md), [7.4](optimizing-in-memory-expressions.zh.md)
-   IME\_GET\_CAPTURE\_STATE 过程 [7.1.3.2](optimizing-in-memory-expressions.zh.md)
-   IME\_OPEN\_CAPTURE\_WINDOW 过程 [7.1.3.2](optimizing-in-memory-expressions.zh.md)
-   IME\_POPULATE\_EXPRESSIONS 过程 [7.1.3.2](optimizing-in-memory-expressions.zh.md)
-   IMEUs
    -   参见：内存表达式单元（In-Memory Expression Units，IMEUs）
-   IM 表达式（IM expressions） [7.1](optimizing-in-memory-expressions.zh.md), [7.1.2](optimizing-in-memory-expressions.zh.md)
    -   管理 [7.1.3.2](optimizing-in-memory-expressions.zh.md)
    -   基本任务 [7.1.4](optimizing-in-memory-expressions.zh.md)
    -   优点 [7.1.1](optimizing-in-memory-expressions.zh.md)
    -   捕获 [7.1.2.2](optimizing-in-memory-expressions.zh.md), [7.3](optimizing-in-memory-expressions.zh.md)
    -   配置 [7.2](optimizing-in-memory-expressions.zh.md)
    -   删除 [7.4](optimizing-in-memory-expressions.zh.md)
    -   表达式统计信息存储（ESS） [2.3](in-memory-column-store-architecture.zh.md), [7.1.2.3](optimizing-in-memory-expressions.zh.md)
    -   JSON 列 [7.1.3.1](optimizing-in-memory-expressions.zh.md)
    -   JSON 优化 [7.1.2.1](optimizing-in-memory-expressions.zh.md)
    -   物化视图 [7.1.1](optimizing-in-memory-expressions.zh.md)
    -   操作模式 [7.1.3.1](optimizing-in-memory-expressions.zh.md)
    -   概述 [2.2.3](in-memory-column-store-architecture.zh.md), [7](optimizing-in-memory-expressions.zh.md)
    -   填充 [7.1.2.4](optimizing-in-memory-expressions.zh.md), [7.3](optimizing-in-memory-expressions.zh.md)
    -   在 IMEU 中的存储 [7.1.2.5](optimizing-in-memory-expressions.zh.md)
    -   用户界面 [7.1.3](optimizing-in-memory-expressions.zh.md)
    -   虚拟列 [7.1.2.1](optimizing-in-memory-expressions.zh.md)
-   IM FastStart
    -   参见：内存快速启动（In-Memory FastStart）
-   IM 存储索引 [2.2.1.3](in-memory-column-store-architecture.zh.md)
-   分析索引（analytic index） [1.3.3](intro-to-in-memory-column-store.zh.md)
-   INMEMORY\_AUTOMATIC\_LEVEL 初始化参数 [6.2.3](configuring-memory-management.zh.md), [6.2.4](configuring-memory-management.zh.md)
-   INMEMORY\_CLAUSE\_DEFAULT 初始化参数 [14](init-parameters-for-im-column-store.zh.md)
-   INMEMORY\_EXPRESSIONS\_USAGE 初始化参数 [7.1.2.1](optimizing-in-memory-expressions.zh.md), [7.1.2.4](optimizing-in-memory-expressions.zh.md), [7.1.3.1](optimizing-in-memory-expressions.zh.md), [7.1.4](optimizing-in-memory-expressions.zh.md), [7.2](optimizing-in-memory-expressions.zh.md), [14](init-parameters-for-im-column-store.zh.md)
-   INMEMORY\_FORCE 初始化参数 [14](init-parameters-for-im-column-store.zh.md)
-   INMEMORY\_MAX\_POPULATE\_SERVERS 初始化参数 [4.1.2.2](populating-objects-in-memory.zh.md), [10.3.1](repopulation-and-dml.zh.md), [10.4](repopulation-and-dml.zh.md), [14](init-parameters-for-im-column-store.zh.md)
-   INMEMORY\_OPTIMIZED\_ARITHMETIC 初始化参数 [9.2.2](optimizing-in-memory-aggregation.zh.md), [14](init-parameters-for-im-column-store.zh.md)
-   INMEMORY\_QUERY 初始化参数 [14](init-parameters-for-im-column-store.zh.md)
-   INMEMORY\_SIZE 初始化参数 [1.3.6](intro-to-in-memory-column-store.zh.md), [2.1.1.1](in-memory-column-store-architecture.zh.md), [3.1](enabling-the-im-column-store.zh.md), [3.3](enabling-the-im-column-store.zh.md), [3.4](enabling-the-im-column-store.zh.md), [3.5](enabling-the-im-column-store.zh.md), [6.1.4](configuring-memory-management.zh.md), [6.1.5](configuring-memory-management.zh.md), [7.1.3.1](optimizing-in-memory-expressions.zh.md), [7.2](optimizing-in-memory-expressions.zh.md), [9.1.1](optimizing-in-memory-aggregation.zh.md), [12.2.4](deploying-in-memory-in-oracle-rac.zh.md), [13.1.1.1](deploying-im-column-store-with-adg.zh.md), [13.1.1.2](deploying-im-column-store-with-adg.zh.md), [13.1.1.3](deploying-im-column-store-with-adg.zh.md), [14](init-parameters-for-im-column-store.zh.md)
-   INMEMORY\_TRICKLE\_POPULATE\_SERVERS\_PERCENT 初始化参数 [14](init-parameters-for-im-column-store.zh.md)
-   INMEMORY\_TRICKLE\_REPOPULATE\_SERVERS\_PERCENT 初始化参数 [10.3.1](repopulation-and-dml.zh.md), [10.3.2](repopulation-and-dml.zh.md), [10.4](repopulation-and-dml.zh.md), [10.5](repopulation-and-dml.zh.md)
-   INMEMORY\_VIRTUAL\_COLUMNS 初始化参数 [4.3.1](populating-objects-in-memory.zh.md), [4.3.2](populating-objects-in-memory.zh.md), [7.1.2.4](optimizing-in-memory-expressions.zh.md), [14](init-parameters-for-im-column-store.zh.md)
-   内存顾问（In-Memory Advisor） [1.6.2](intro-to-in-memory-column-store.zh.md)
-   内存聚合（In-Memory Aggregation） [1.3.1](intro-to-in-memory-column-store.zh.md), [1.3.2.3](intro-to-in-memory-column-store.zh.md), [9.1](optimizing-in-memory-aggregation.zh.md), [9.1.2.2](optimizing-in-memory-aggregation.zh.md)
    -   关于 [9.1.1](optimizing-in-memory-aggregation.zh.md)
    -   控制 [9.1.4](optimizing-in-memory-aggregation.zh.md)
    -   工作原理 [9.1.3](optimizing-in-memory-aggregation.zh.md)
    -   阶段 [9.1.3.3](optimizing-in-memory-aggregation.zh.md)
    -   用途 [9.1.2](optimizing-in-memory-aggregation.zh.md)
    -   场景 [9.1.3.4](optimizing-in-memory-aggregation.zh.md)
    -   发生时机 [9.1.3.1](optimizing-in-memory-aggregation.zh.md)
-   内存区（In-Memory Area）
    -   列式数据池 [2.1.1.2](in-memory-column-store-architecture.zh.md)
    -   估算大小 [3.2](enabling-the-im-column-store.zh.md)
    -   元数据池 [2.1.1.2](in-memory-column-store-architecture.zh.md)
    -   设置大小 [3.3](enabling-the-im-column-store.zh.md)
    -   大小 [2.1.1.1](in-memory-column-store-architecture.zh.md)
    -   快照元数据单元（Snapshot Metadata Units，SMUs） [2.2.2.1](in-memory-column-store-architecture.zh.md)
-   ALTER TABLE 的 INMEMORY 子句 [4.2.2](populating-objects-in-memory.zh.md), [13.1.1.1](deploying-im-column-store-with-adg.zh.md), [13.1.1.2](deploying-im-column-store-with-adg.zh.md), [13.1.1.3](deploying-im-column-store-with-adg.zh.md)
-   CREATE TABLE 的 INMEMORY 子句 [4.2.1](populating-objects-in-memory.zh.md)
-   CREATE TABLESPACE 的 INMEMORY 子句 [4.4](populating-objects-in-memory.zh.md)
-   IM 列存储
    -   不符合填充条件 [4.1.3.1](populating-objects-in-memory.zh.md)
-   内存列存储（In-Memory Column Store） [1](intro-to-in-memory-column-store.zh.md)
    -   关于 [1.1](intro-to-in-memory-column-store.zh.md)
    -   活动数据卫士 [13.1](deploying-im-column-store-with-adg.zh.md), [13.1.1](deploying-im-column-store-with-adg.zh.md), [13.1.1.1](deploying-im-column-store-with-adg.zh.md), [13.1.1.2](deploying-im-column-store-with-adg.zh.md), [13.1.1.3](deploying-im-column-store-with-adg.zh.md), [13.2](deploying-im-column-store-with-adg.zh.md)
    -   优势 [1.3](intro-to-in-memory-column-store.zh.md)
    -   架构 [2.2](in-memory-column-store-architecture.zh.md)
    -   自动数据优化 [6.1.5](configuring-memory-management.zh.md)
    -   优点 [1.3.6](intro-to-in-memory-column-store.zh.md)
    -   列式格式 [2](in-memory-column-store-architecture.zh.md)
    -   压缩 [2.2.1.1.2](in-memory-column-store-architecture.zh.md), [3.2](enabling-the-im-column-store.zh.md), [4.1.3.3](populating-objects-in-memory.zh.md)
    -   压缩单元 [1.3.2.1](intro-to-in-memory-column-store.zh.md), [2.2.1](in-memory-column-store-architecture.zh.md)
    -   与缓冲区缓存的一致性 [2.1.2](in-memory-column-store-architecture.zh.md)
    -   禁用 [3.5](enabling-the-im-column-store.zh.md)
    -   禁用表 [4.2.2](populating-objects-in-memory.zh.md)
    -   双内存格式 [2.1](in-memory-column-store-architecture.zh.md), [2.1.2](in-memory-column-store-architecture.zh.md)
    -   启用现有表 [4.2.2](populating-objects-in-memory.zh.md)
    -   为数据库启用 [3.3](enabling-the-im-column-store.zh.md)
    -   为物化视图启用 [4.5](populating-objects-in-memory.zh.md)
    -   为表空间启用 [4.4](populating-objects-in-memory.zh.md)
    -   启用新表 [4.2.1](populating-objects-in-memory.zh.md)
    -   估算大小 [3.2](enabling-the-im-column-store.zh.md)
    -   FastStart 表空间 [11.1.2](managing-im-faststart-for-im-column-store.zh.md)
    -   高可用性 [IV](high-availability-and-the-im-column-store.zh.md)
    -   IM 表达式 [2.2.3](in-memory-column-store-architecture.zh.md), [7](optimizing-in-memory-expressions.zh.md), [7.1](optimizing-in-memory-expressions.zh.md), [7.1.1](optimizing-in-memory-expressions.zh.md), [7.1.2.2](optimizing-in-memory-expressions.zh.md), [7.1.3.1](optimizing-in-memory-expressions.zh.md)
    -   IM FastStart [11.1](managing-im-faststart-for-im-column-store.zh.md), [11.1.1](managing-im-faststart-for-im-column-store.zh.md), [11.2](managing-im-faststart-for-im-column-store.zh.md), [11.3](managing-im-faststart-for-im-column-store.zh.md), [11.4](managing-im-faststart-for-im-column-store.zh.md), [11.5](managing-im-faststart-for-im-column-store.zh.md)
    -   IM 存储索引 [2.2.1.3](in-memory-column-store-architecture.zh.md)
    -   动态增加 [3.4](enabling-the-im-column-store.zh.md)
    -   初始化参数 [14](init-parameters-for-im-column-store.zh.md)
    -   内存顾问 [1.6.2](intro-to-in-memory-column-store.zh.md)
    -   内存区 [1.3.1](intro-to-in-memory-column-store.zh.md), [2.1.1](in-memory-column-store-architecture.zh.md), [3.1](enabling-the-im-column-store.zh.md), [4.3.2](populating-objects-in-memory.zh.md)
    -   连接组 [8.2](optimizing-queries-with-join-groups.zh.md)
    -   JSON 优化 [7.1.2.1](optimizing-in-memory-expressions.zh.md)
    -   Oracle 数据泵 [1.6.5](intro-to-in-memory-column-store.zh.md)
    -   Oracle Enterprise Manager Cloud Control [A](using-im-column-store-in-enterprise-manager.zh.md)
    -   Oracle RAC [12](deploying-in-memory-in-oracle-rac.zh.md), [12.1](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.1](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.1.1](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.1.2](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.1.3](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.2](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.2.1](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.2.2](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.2.3](deploying-in-memory-in-oracle-rac.zh.md)
    -   概述 [12.1](deploying-in-memory-in-oracle-rac.zh.md)
    -   性能优势 [1.3.2](intro-to-in-memory-column-store.zh.md)
    -   填充 [4.1](populating-objects-in-memory.zh.md), [4.1.1](populating-objects-in-memory.zh.md), [4.1.2](populating-objects-in-memory.zh.md), [4.1.2.1](populating-objects-in-memory.zh.md), [4.1.2.2](populating-objects-in-memory.zh.md)
    -   启动时填充数据 [11.1.2](managing-im-faststart-for-im-column-store.zh.md)
    -   外部表的填充 [4.2.3.3](populating-objects-in-memory.zh.md), [5.3.4](populating-the-imcs-manually.zh.md)
    -   数据填充的优先级排序 [4.1.3.2](populating-objects-in-memory.zh.md), [11.1.2.2](managing-im-faststart-for-im-column-store.zh.md)
    -   内存填充的优先级排序 [4.1.2.1](populating-objects-in-memory.zh.md)
    -   优先级选项 [4.1.3.2](populating-objects-in-memory.zh.md), [11.1.2.2](managing-im-faststart-for-im-column-store.zh.md)
    -   重新填充 [10.1](repopulation-and-dml.zh.md), [10.2.2](repopulation-and-dml.zh.md)
    -   SIMD 向量处理 [2.5](in-memory-column-store-architecture.zh.md), [9.1.2](optimizing-in-memory-aggregation.zh.md)
    -   存储单元 [2.2](in-memory-column-store-architecture.zh.md)
    -   滴灌式重新填充 [10.3.1](repopulation-and-dml.zh.md)
    -   向量 GROUP BY（VECTOR GROUP BY） [9.1.2](optimizing-in-memory-aggregation.zh.md), [9.1.2.2](optimizing-in-memory-aggregation.zh.md)
    -   向量连接 [8.1](optimizing-queries-with-join-groups.zh.md)
    -   虚拟列 [4.3.1](populating-objects-in-memory.zh.md), [7.1.2.2](optimizing-in-memory-expressions.zh.md)
-   内存压缩单元（In-Memory Compression Units，IMCUs） [1.3.2.1](intro-to-in-memory-column-store.zh.md), [2.2.1](in-memory-column-store-architecture.zh.md), [4.1.2.2](populating-objects-in-memory.zh.md), [11.1.2](managing-im-faststart-for-im-column-store.zh.md)
    -   列压缩单元（CUs） [2.2.1.2](in-memory-column-store-architecture.zh.md)
    -   公共字典 [8.4.1](optimizing-queries-with-join-groups.zh.md), [8.5](optimizing-queries-with-join-groups.zh.md)
    -   双重缓冲 [10.2.1.2](repopulation-and-dml.zh.md)
    -   FastStart 区 [11.1.2.1](managing-im-faststart-for-im-column-store.zh.md)
    -   内存表达式单元（IMEUs） [2.2.3](in-memory-column-store-architecture.zh.md)
    -   镜像 [12.1.2.2](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.2.1](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.2.2](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.2.3](deploying-in-memory-in-oracle-rac.zh.md)
    -   与 IMEU 的关系 [7.1.2.5](optimizing-in-memory-expressions.zh.md)
    -   行子集 [2.2.1.1.3](in-memory-column-store-architecture.zh.md)
    -   模式对象 [2.2.1.1](in-memory-column-store-architecture.zh.md)
    -   快照元数据单元（SMUs） [2.2.2.1](in-memory-column-store-architecture.zh.md)
    -   事务日志 [2.2.2.2](in-memory-column-store-architecture.zh.md)
-   内存协调进程（In-Memory Coordinator Process，IMCO） [2.4.1](in-memory-column-store-architecture.zh.md), [6.1.3.2](configuring-memory-management.zh.md), [7.1.2.4](optimizing-in-memory-expressions.zh.md), [10.3.1](repopulation-and-dml.zh.md)
-   内存数据亲和性（In-Memory data affinity）
    -   Oracle RAC [12.1.3](deploying-in-memory-in-oracle-rac.zh.md)
-   内存动态扫描（In-Memory Dynamic Scans） [2.4.3](in-memory-column-store-architecture.zh.md)
    -   执行计划 [2.4.3.3](in-memory-column-store-architecture.zh.md)
    -   工作原理 [2.4.3.2](in-memory-column-store-architecture.zh.md)
    -   轻量级线程 [2.4.3.2](in-memory-column-store-architecture.zh.md), [2.4.3.2.1](in-memory-column-store-architecture.zh.md), [2.4.3.2.3](in-memory-column-store-architecture.zh.md)
    -   并行查询 [12.1.3.1](deploying-in-memory-in-oracle-rac.zh.md)
    -   用途 [2.4.3.1](in-memory-column-store-architecture.zh.md)
-   内存表达式（In-Memory Expressions）
    -   参见：IM 表达式
-   内存表达式单元（In-Memory Expression Units，IMEUs） [2.2.3](in-memory-column-store-architecture.zh.md), [7.1.2.4](optimizing-in-memory-expressions.zh.md), [7.1.2.5](optimizing-in-memory-expressions.zh.md)
-   内存快速启动（In-Memory FastStart） [11.1](managing-im-faststart-for-im-column-store.zh.md), [12.1](deploying-in-memory-in-oracle-rac.zh.md)
    
    -   参见：IM FastStart
    
    -   禁用 [11.5](managing-im-faststart-for-im-column-store.zh.md)
    -   启用 [11.2](managing-im-faststart-for-im-column-store.zh.md)
    -   FastStart 区 [11.1.1](managing-im-faststart-for-im-column-store.zh.md), [11.1.2](managing-im-faststart-for-im-column-store.zh.md), [11.1.2.1](managing-im-faststart-for-im-column-store.zh.md), [11.1.2.2](managing-im-faststart-for-im-column-store.zh.md)
    -   管理 [11](managing-im-faststart-for-im-column-store.zh.md)
    -   迁移表空间 [11.4](managing-im-faststart-for-im-column-store.zh.md)
    -   Oracle RAC [12.1.4](deploying-in-memory-in-oracle-rac.zh.md)
    -   用途 [11.1.1](managing-im-faststart-for-im-column-store.zh.md)
    -   检索表空间名称 [11.3](managing-im-faststart-for-im-column-store.zh.md)
-   内存优化算术（In-Memory Optimized Arithmetic） [9.2](optimizing-in-memory-aggregation.zh.md)
    -   关于 [9.2.1](optimizing-in-memory-aggregation.zh.md)
    -   启用和禁用 [9.2.2](optimizing-in-memory-aggregation.zh.md)
    -   INMEMORY\_OPTIMIZED\_ARITHMETIC 初始化参数 [14](init-parameters-for-im-column-store.zh.md)
    -   SIMD 向量处理 [2.5](in-memory-column-store-architecture.zh.md), [2.5.2](in-memory-column-store-architecture.zh.md)
-   内存进程架构（In-Memory process architecture） [2.4](in-memory-column-store-architecture.zh.md)
    -   内存协调进程（IMCO） [2.4.1](in-memory-column-store-architecture.zh.md)
    -   空间管理工作进程（Wnnn） [2.4.2](in-memory-column-store-architecture.zh.md)
-   INMEMORY 子子句 [4.1.3.1](populating-objects-in-memory.zh.md)
-   内存虚拟列（In-Memory virtual column） [4.3.1](populating-objects-in-memory.zh.md), [7.1.2.2](optimizing-in-memory-expressions.zh.md)
    -   启用 [4.3.2](populating-objects-in-memory.zh.md)

---

# J

-   连接组（join group） [8](optimizing-queries-with-join-groups.zh.md)
    -   优点 [8.3](optimizing-queries-with-join-groups.zh.md)
    -   公共字典 [8.4.1](optimizing-queries-with-join-groups.zh.md), [8.5](optimizing-queries-with-join-groups.zh.md)
    -   创建 [8.6](optimizing-queries-with-join-groups.zh.md)
    -   工作原理 [8.4](optimizing-queries-with-join-groups.zh.md)
    -   内存列存储 [8.2](optimizing-queries-with-join-groups.zh.md)
    -   监控 [8.7](optimizing-queries-with-join-groups.zh.md)
    -   扫描优化 [8.4.2](optimizing-queries-with-join-groups.zh.md)
    -   单列 [8.2](optimizing-queries-with-join-groups.zh.md)
-   连接（join）
    -   布隆过滤器 [1.3.2.2](intro-to-in-memory-column-store.zh.md), [8.1](optimizing-queries-with-join-groups.zh.md), [9.1.3.1](optimizing-in-memory-aggregation.zh.md)
    -   连接组 [8.2](optimizing-queries-with-join-groups.zh.md)
    -   星型查询 [8.1](optimizing-queries-with-join-groups.zh.md), [12.1.2.2.2](deploying-in-memory-in-oracle-rac.zh.md)
-   JSON [7.1.3.1](optimizing-in-memory-expressions.zh.md)
    -   IM 表达式基础架构 [7.1.2.1](optimizing-in-memory-expressions.zh.md)

---

# K

-   键向量（key vector） [9.1.3.2](optimizing-in-memory-aggregation.zh.md)

---

# L

-   轻量级线程（lightweight thread） [2.4.3.2.1](in-memory-column-store-architecture.zh.md)
-   LOB [2.5](in-memory-column-store-architecture.zh.md), [2.5.1](in-memory-column-store-architecture.zh.md)
-   本地字典（local dictionary） [2.2.1.2](in-memory-column-store-architecture.zh.md), [2.2.1.2.2](in-memory-column-store-architecture.zh.md)

---

# M

-   物化视图（materialized view）
    -   IM 表达式 [7.1.1](optimizing-in-memory-expressions.zh.md)
    -   内存列存储 [4.5](populating-objects-in-memory.zh.md)
    -   INMEMORY 子子句 [4.1.3.1.3](populating-objects-in-memory.zh.md)
-   CREATE TABLE 的 MEMCOMPRESS 子句 [4.1.3.3](populating-objects-in-memory.zh.md), [4.3.3](populating-objects-in-memory.zh.md)
-   元数据池（metadata pool） [2.1.1.2](in-memory-column-store-architecture.zh.md)
    -   快照元数据单元（SMUs） [2.2.2.1](in-memory-column-store-architecture.zh.md)

---

# N

-   CREATE TABLE 的 NO DUPLICATE 子句 [12.1.2.2.3](deploying-in-memory-in-oracle-rac.zh.md)
-   NUMBER 数据类型 [2.5](in-memory-column-store-architecture.zh.md), [2.5.2](in-memory-column-store-architecture.zh.md), [9.2](optimizing-in-memory-aggregation.zh.md), [9.2.1](optimizing-in-memory-aggregation.zh.md), [9.2.2](optimizing-in-memory-aggregation.zh.md), [14](init-parameters-for-im-column-store.zh.md)

---

# O

-   优化器（optimizer）
    -   ESS 统计信息 [7.1.2.3](optimizing-in-memory-expressions.zh.md)
-   OPTIMIZER\_INMEMORY\_AWARE 初始化参数 [14](init-parameters-for-im-column-store.zh.md)
-   Oracle 压缩顾问（Oracle Compression Advisor） [3.2](enabling-the-im-column-store.zh.md), [4.1.3.4](populating-objects-in-memory.zh.md)
-   Oracle Database In-Memory
    -   参见：数据库内存（Database In-Memory）
-   Oracle 数据卫士（Oracle Data Guard） [1.3.5](intro-to-in-memory-column-store.zh.md)
    -   配置 IM 列存储 [13.2](deploying-im-column-store-with-adg.zh.md)
-   Oracle 数据泵（Oracle Data Pump）
    -   内存列存储 [1.6.5](intro-to-in-memory-column-store.zh.md)
-   Oracle 集成系统（Oracle Engineered Systems） [12.1.2.2](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.2.1](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.2.2](deploying-in-memory-in-oracle-rac.zh.md)
-   Oracle Enterprise Manager Cloud Control（云控制）
    -   内存列存储 [A](using-im-column-store-in-enterprise-manager.zh.md)
-   Oracle RAC
    -   自动 DOP [12.1.3.2](deploying-in-memory-in-oracle-rac.zh.md)
    -   部署 IM 列存储 [12](deploying-in-memory-in-oracle-rac.zh.md)
    -   数据的分布与复制 [12.1.2](deploying-in-memory-in-oracle-rac.zh.md)
    -   按 ROWID 分布 [12.1.2.1.3](deploying-in-memory-in-oracle-rac.zh.md)
    -   分区的分布 [12.1.2.1](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.1.1](deploying-in-memory-in-oracle-rac.zh.md)
    -   子分区的分布 [12.1.2.1.2](deploying-in-memory-in-oracle-rac.zh.md)
    -   复制 [12.1.2.2](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.2.1](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.2.2](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.2.3](deploying-in-memory-in-oracle-rac.zh.md)
    -   IM 列存储 [12.1](deploying-in-memory-in-oracle-rac.zh.md)
    -   IM FastStart [12.1.4](deploying-in-memory-in-oracle-rac.zh.md)
    -   内存数据亲和性 [12.1.3](deploying-in-memory-in-oracle-rac.zh.md)
    -   串行查询 [12.1.3.1](deploying-in-memory-in-oracle-rac.zh.md)
    -   服务 [12.2](deploying-in-memory-in-oracle-rac.zh.md), [12.2.1](deploying-in-memory-in-oracle-rac.zh.md), [12.2.2](deploying-in-memory-in-oracle-rac.zh.md), [12.2.3](deploying-in-memory-in-oracle-rac.zh.md)
    -   无共享架构 [12.1.1](deploying-in-memory-in-oracle-rac.zh.md)
-   Oracle 实时应用集群（Oracle Real Application Clusters，Oracle RAC） [1.3.5](intro-to-in-memory-column-store.zh.md)
    -   参见：Oracle RAC

---

# P

-   PARALLEL\_DEGREE\_LIMIT 初始化参数 [12.1.3.2](deploying-in-memory-in-oracle-rac.zh.md)
-   PARALLEL\_DEGREE\_POLICY 初始化参数 [12.1.3.1](deploying-in-memory-in-oracle-rac.zh.md), [12.1.3.2](deploying-in-memory-in-oracle-rac.zh.md)
-   PARALLEL\_INSTANCE\_GROUP 初始化参数 [12.2.1](deploying-in-memory-in-oracle-rac.zh.md), [12.2.2](deploying-in-memory-in-oracle-rac.zh.md), [13.2](deploying-im-column-store-with-adg.zh.md)
-   PARALLEL\_MIN\_TIME\_THRESHOLD 初始化参数 [12.1.3.2](deploying-in-memory-in-oracle-rac.zh.md)
-   并行查询（parallel query） [1.6.2](intro-to-in-memory-column-store.zh.md), [12.1.3.1](deploying-in-memory-in-oracle-rac.zh.md), [12.1.3.2](deploying-in-memory-in-oracle-rac.zh.md)
    -   Oracle RAC [12.1.3](deploying-in-memory-in-oracle-rac.zh.md)
-   分区表（partitioned table） [12.1.2.2.1](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.2.2](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.2.3](deploying-in-memory-in-oracle-rac.zh.md)
    -   在 Oracle RAC 中分布 [12.1.2.1](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.1.1](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.1.2](deploying-in-memory-in-oracle-rac.zh.md)
    -   重新填充 [10.2.3](repopulation-and-dml.zh.md)
-   分区交换加载（partition exchange load） [10.2.3](repopulation-and-dml.zh.md)
-   ADO 策略 [6](configuring-memory-management.zh.md), [6.1.1](configuring-memory-management.zh.md), [6.1.3.2](configuring-memory-management.zh.md), [6.2.1](configuring-memory-management.zh.md)
-   POPULATE\_WAIT 函数 [5.1](populating-the-imcs-manually.zh.md), [5.1.3](populating-the-imcs-manually.zh.md), [5.2](populating-the-imcs-manually.zh.md)
-   POPULATE 过程 [5.1](populating-the-imcs-manually.zh.md), [5.1.2](populating-the-imcs-manually.zh.md), [5.2](populating-the-imcs-manually.zh.md)
-   内存填充（In-Memory population）
    -   关于 [5.1](populating-the-imcs-manually.zh.md), [5.1.1](populating-the-imcs-manually.zh.md), [5.1.2](populating-the-imcs-manually.zh.md), [5.1.3](populating-the-imcs-manually.zh.md), [5.1.4](populating-the-imcs-manually.zh.md), [5.2](populating-the-imcs-manually.zh.md)
    -   强制 [5.2](populating-the-imcs-manually.zh.md)
    -   不符合条件的对象 [4.1.3.1](populating-objects-in-memory.zh.md)
    -   启动 [5.1](populating-the-imcs-manually.zh.md), [5.1.1](populating-the-imcs-manually.zh.md), [5.1.2](populating-the-imcs-manually.zh.md), [5.1.3](populating-the-imcs-manually.zh.md), [5.1.4](populating-the-imcs-manually.zh.md), [5.2](populating-the-imcs-manually.zh.md)
    -   用途 [4.1.1](populating-objects-in-memory.zh.md)
-   主数据库（Active Data Guard） [13.1.1](deploying-im-column-store-with-adg.zh.md), [13.1.1.1](deploying-im-column-store-with-adg.zh.md), [13.1.1.2](deploying-im-column-store-with-adg.zh.md), [13.1.1.3](deploying-im-column-store-with-adg.zh.md), [13.2](deploying-im-column-store-with-adg.zh.md)
-   In-Memory 填充的优先级排序 [4.1.2.1](populating-objects-in-memory.zh.md), [4.1.3.2](populating-objects-in-memory.zh.md), [11.1.2.2](managing-im-faststart-for-im-column-store.zh.md)
-   CREATE TABLE 的 PRIORITY 子句 [4.1.3.2](populating-objects-in-memory.zh.md), [11.1.2.2](managing-im-faststart-for-im-column-store.zh.md)

---

# Q

-   分析查询（analytic queries） [1.1](intro-to-in-memory-column-store.zh.md), [1.3](intro-to-in-memory-column-store.zh.md), [1.3.2](intro-to-in-memory-column-store.zh.md), [1.3.2.1](intro-to-in-memory-column-store.zh.md), [1.3.3](intro-to-in-memory-column-store.zh.md)
-   查询转换（query transformation）
    -   内存聚合 [9.1](optimizing-in-memory-aggregation.zh.md)

---

# R

-   REPOPULATE 过程 [5.1](populating-the-imcs-manually.zh.md), [5.1.4](populating-the-imcs-manually.zh.md), [5.2](populating-the-imcs-manually.zh.md)
-   重新填充（repopulation）
    -   控制 [10.4](repopulation-and-dml.zh.md)
    -   数据加载 [10.2](repopulation-and-dml.zh.md)
    -   定义 [10.1](repopulation-and-dml.zh.md)
    -   直接路径加载 [10.2.2](repopulation-and-dml.zh.md)
    -   双重缓冲 [10.2.1.2](repopulation-and-dml.zh.md), [10.3.2](repopulation-and-dml.zh.md)
    -   影响因素 [10.3.2](repopulation-and-dml.zh.md)
    -   IMEU [7.1.2.5](optimizing-in-memory-expressions.zh.md)
    -   分区交换加载 [10.2.3](repopulation-and-dml.zh.md)
    -   陈旧阈值 [10.2.1.1](repopulation-and-dml.zh.md)
    -   基于阈值 [10.2.1.1](repopulation-and-dml.zh.md), [10.2.1.2](repopulation-and-dml.zh.md), [10.3.1](repopulation-and-dml.zh.md)
    -   滴灌式 [10.2.1.2](repopulation-and-dml.zh.md), [10.3.1](repopulation-and-dml.zh.md)
    -   教程 [10.5](repopulation-and-dml.zh.md)
    -   发生时机 [10.3](repopulation-and-dml.zh.md)
-   REPORT\_SQL\_MONITOR\_XML 函数 [8.7](optimizing-queries-with-join-groups.zh.md)
-   行格式（row format） [2.1](in-memory-column-store-architecture.zh.md)
-   ROWID
    -   在 Oracle RAC 中按 ROWID 分布 [12.1.2.1.3](deploying-in-memory-in-oracle-rac.zh.md)

---

# S

-   SecureFiles LOB [11.1.2](managing-im-faststart-for-im-column-store.zh.md), [11.1.2.1](managing-im-faststart-for-im-column-store.zh.md)
-   Oracle RAC 服务 [12.2](deploying-in-memory-in-oracle-rac.zh.md), [12.2.1](deploying-in-memory-in-oracle-rac.zh.md), [12.2.2](deploying-in-memory-in-oracle-rac.zh.md), [12.2.3](deploying-in-memory-in-oracle-rac.zh.md), [12.2.4](deploying-in-memory-in-oracle-rac.zh.md)
-   SGA\_TARGET 初始化参数 [2.1.1.1](in-memory-column-store-architecture.zh.md)
-   SGA（系统全局区，system global area）
    -   内存区 [1.3.1](intro-to-in-memory-column-store.zh.md), [2.1.1](in-memory-column-store-architecture.zh.md), [3.1](enabling-the-im-column-store.zh.md), [4.3.2](populating-objects-in-memory.zh.md)
    -   内存列存储 [2](in-memory-column-store-architecture.zh.md)
-   SIMD [2.5.3](in-memory-column-store-architecture.zh.md)
-   SIMD 向量处理（SIMD vector processing） [1.3.2.1](intro-to-in-memory-column-store.zh.md), [2.5](in-memory-column-store-architecture.zh.md), [2.5.1](in-memory-column-store-architecture.zh.md), [4.3.2](populating-objects-in-memory.zh.md), [9.1.2](optimizing-in-memory-aggregation.zh.md)
-   SMUs
    -   参见：快照元数据单元（Snapshot Metadata Units，SMUs）
-   快照元数据单元（Snapshot Metadata Units，SMUs） [2.2.2](in-memory-column-store-architecture.zh.md), [10.1](repopulation-and-dml.zh.md), [10.2.1](repopulation-and-dml.zh.md), [10.2.1.1](repopulation-and-dml.zh.md), [10.3.1](repopulation-and-dml.zh.md)
    -   内存压缩单元（IMCUs） [2.2.2.1](in-memory-column-store-architecture.zh.md)
    -   事务日志 [2.2.2.2](in-memory-column-store-architecture.zh.md)
-   空间管理从属进程（Space Management Slave Processes，Wnnn） [12.1.2.1.2](deploying-in-memory-in-oracle-rac.zh.md)
-   空间管理工作进程（Space Management Worker Processes，Wnnn） [2.4.2](in-memory-column-store-architecture.zh.md), [4.1.2.2](populating-objects-in-memory.zh.md), [7.1.2.4](optimizing-in-memory-expressions.zh.md), [10.3.1](repopulation-and-dml.zh.md), [10.5](repopulation-and-dml.zh.md), [11.1.2](managing-im-faststart-for-im-column-store.zh.md), [11.1.2.1](managing-im-faststart-for-im-column-store.zh.md)
-   SRVCTL [12.2.4](deploying-in-memory-in-oracle-rac.zh.md)
-   备用数据库（Active Data Guard） [13.1.1](deploying-im-column-store-with-adg.zh.md), [13.1.1.1](deploying-im-column-store-with-adg.zh.md), [13.1.1.2](deploying-im-column-store-with-adg.zh.md), [13.1.1.3](deploying-im-column-store-with-adg.zh.md), [13.2](deploying-im-column-store-with-adg.zh.md)
-   星型查询（star query） [8.1](optimizing-queries-with-join-groups.zh.md), [9.1.3.4.1](optimizing-in-memory-aggregation.zh.md), [12.1.2.2.2](deploying-in-memory-in-oracle-rac.zh.md), [12.1.2.2.3](deploying-in-memory-in-oracle-rac.zh.md)
-   存储镜像（storage mirroring） [12.1.2.2](deploying-in-memory-in-oracle-rac.zh.md)
-   子分区表（subpartitioned table） [12.1.2.1.2](deploying-in-memory-in-oracle-rac.zh.md)
-   SYS\_IME 虚拟列 [7.1.2.2](optimizing-in-memory-expressions.zh.md), [7.3](optimizing-in-memory-expressions.zh.md)
-   SYSAUX 表空间 [11.1.2.1](managing-im-faststart-for-im-column-store.zh.md)

---

# T

-   TABLE ACCESS IN MEMORY FULL 操作 [2.1.2](in-memory-column-store-architecture.zh.md)
-   表（table）
    -   外部 [4.1.3.1.2](populating-objects-in-memory.zh.md), [4.2.3.3](populating-objects-in-memory.zh.md), [5.3.4](populating-the-imcs-manually.zh.md)
    -   内存列存储 [4.2.1](populating-objects-in-memory.zh.md), [4.2.2](populating-objects-in-memory.zh.md)
    -   INMEMORY 子子句 [4.1.3.1.1](populating-objects-in-memory.zh.md)
-   表扫描进程（table scan process） [2.4.3.2.1](in-memory-column-store-architecture.zh.md)
-   表空间（tablespace）
    -   内存列存储 [4.4](populating-objects-in-memory.zh.md)
    -   INMEMORY 子子句 [4.1.3.1.4](populating-objects-in-memory.zh.md)
-   基于阈值的重新填充 [10.2.1.1](repopulation-and-dml.zh.md), [10.2.1.2](repopulation-and-dml.zh.md), [10.3.1](repopulation-and-dml.zh.md)
-   事务日志（transaction journal） [2.2.2.2](in-memory-column-store-architecture.zh.md), [10.1](repopulation-and-dml.zh.md), [10.2.1](repopulation-and-dml.zh.md), [10.2.1.1](repopulation-and-dml.zh.md), [10.3.1](repopulation-and-dml.zh.md)
-   转换（transformation）
    -   向量 GROUP BY（VECTOR GROUP BY） [1.3.2.3](intro-to-in-memory-column-store.zh.md), [9.1.2](optimizing-in-memory-aggregation.zh.md)
-   滴灌式重新填充（trickle repopulation） [10.3.1](repopulation-and-dml.zh.md), [10.5](repopulation-and-dml.zh.md)
    -   影响重新填充的因素 [10.3.2](repopulation-and-dml.zh.md)

---

# V

-   V$HEAT\_MAP\_SEGMENT 视图 [15](views-related-to-im-column-store.zh.md)
-   V$IM\_ADOTASKDETAILS 视图 [6.2.3](configuring-memory-management.zh.md)
-   V$IM\_ADOTASKS 视图 [6.2.3](configuring-memory-management.zh.md)
-   V$IM\_COLUMN\_LEVEL 视图 [4.3.3](populating-objects-in-memory.zh.md), [15](views-related-to-im-column-store.zh.md)
-   V$IM\_SEGMENTS 视图 [4.1.2.1](populating-objects-in-memory.zh.md), [10.2.2](repopulation-and-dml.zh.md), [15](views-related-to-im-column-store.zh.md)
    -   估算内存 [3.2](enabling-the-im-column-store.zh.md)
-   V$INMEMORY\_AREA 视图 [2.1.1.1](in-memory-column-store-architecture.zh.md), [2.1.1.2](in-memory-column-store-architecture.zh.md), [15](views-related-to-im-column-store.zh.md)
-   V$INMEMORY\_FASTSTART\_AREA 视图 [11.3](managing-im-faststart-for-im-column-store.zh.md), [11.5](managing-im-faststart-for-im-column-store.zh.md)
-   V$SESSION 视图 [8.7](optimizing-queries-with-join-groups.zh.md)
-   V$SGA 视图 [2.1.1.1](in-memory-column-store-architecture.zh.md), [15](views-related-to-im-column-store.zh.md)
-   VECTOR\_TRANSFORM\_DIMS 提示（hint） [9.1.4](optimizing-in-memory-aggregation.zh.md)
-   VECTOR\_TRANSFORM\_FACT 提示（hint） [9.1.4](optimizing-in-memory-aggregation.zh.md)
-   向量聚合（vector aggregation）
    -   参见：内存聚合（In-Memory Aggregation）
-   向量 GROUP BY 聚合（VECTOR GROUP BY aggregation）
    -   IM 列存储 [9.1.2.2](optimizing-in-memory-aggregation.zh.md)
    -   场景 [9.1.2.1](optimizing-in-memory-aggregation.zh.md)
-   向量 GROUP BY 转换 [1.3.2.3](intro-to-in-memory-column-store.zh.md)
-   向量连接（vector join）
    -   内存列存储 [8.1](optimizing-queries-with-join-groups.zh.md)
-   SIMD 向量处理 [2.5](in-memory-column-store-architecture.zh.md), [4.3.2](populating-objects-in-memory.zh.md)
-   虚拟列（virtual column） [4.3.1](populating-objects-in-memory.zh.md), [7.1.2.5](optimizing-in-memory-expressions.zh.md), [7.3](optimizing-in-memory-expressions.zh.md)
    -   隐藏 [7.1.2.2](optimizing-in-memory-expressions.zh.md), [7.1.2.3](optimizing-in-memory-expressions.zh.md)
    -   IMEU 存储 [7.1.2.5](optimizing-in-memory-expressions.zh.md)
    -   IM 表达式基础架构 [7.1.2.1](optimizing-in-memory-expressions.zh.md)

---

# W

-   Wnnn 进程
    -   参见：空间管理工作进程（Space Management Worker Processes，Wnnn）
