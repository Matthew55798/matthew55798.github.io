您可以在 Oracle Enterprise Manager Cloud Control（Cloud Control）中配置和管理内存列存储（IM 列存储）。

# A.1 满足在 Cloud Control 中使用 IM 列存储的先决条件

在启用数据库使用 IM 列存储之前，请确保 `COMPATIBLE` 设置为 12.1.0.0 或更高版本。

要设置兼容级别，请按照以下步骤操作：

1.  在 Enterprise Manager 的数据库主页中，从管理（Administration）菜单中选择初始化参数（Initialization Parameters），以导航到"初始化参数"页面。
    
    您可以使用此页面设置或更改兼容级别。
    
2.  搜索 `COMPATIBLE` 初始化参数。
    
    该参数的类别为 Miscellaneous（杂项）。
    
3.  将值更改为 `12.1.0.0`，然后单击"应用"（Apply）。
    
    Cloud Control 会提示您重新启动数据库。数据库重新启动后，新值生效。
    

要设置或更改 IM 列存储的大小，请按照以下步骤操作：

1.  在 Enterprise Manager 的数据库主页中，从管理菜单中选择初始化参数，以导航到"初始化参数"页面。
    
2.  搜索参数 `INMEMORY_SIZE`。该参数的类别为 In-Memory。
    
3.  更改该值，然后单击"应用"。
    
    您可以将该值设置为高于最小大小 100 MB 的任何值。
    
    系统随后会提示您重新启动数据库。
    

# A.2 使用内存列存储中央主页（In-Memory Column Store Central Home Page）监视数据库对象的 In-Memory 支持

使用内存列存储中央主页监视数据库对象（如表、索引、分区和表空间）的 In-Memory 支持。您可以查看对象的 In-Memory 功能，并监视其 In-Memory 使用情况统计信息。

您可以在内存列存储中央主页上完成以下操作：

-   内存对象访问热度图（In-Memory Object Access Heatmap）显示 IM 列存储中前 100 个对象及其相对大小，并以不同颜色表示对象的访问频率。要激活热度图，您必须在初始化参数文件中打开 Heat Map 选项。通常，热度图激活前需要等待一天。您可以使用日期选择器选择热度图中显示对象的日期范围，还可以使用滑块控制颜色的粒度。
    
-   使用"配置"（Configuration）部分查看状态设置，例如 In-Memory Query（In-Memory 查询）、In-Memory Force（In-Memory 强制）和 Default In-Memory Clause（默认 In-Memory 子句）。单击"编辑"（Edit）导航到"初始化参数"页面，您可以在该页面更改此部分显示的值和设置。使用"性能"（Performance）部分查看活动会话（Active Sessions）的指标。
    
-   使用"对象摘要"（Objects Summary）部分查看压缩因子（Compression Factor）以及已填充（populated）对象所用内存的数据。通过页面上的"查看已启用 In-Memory 的对象统计信息"（View In-Memory Enabled Object Statistics）链接向下钻取，可在弹出窗口中查看已启用 In-Memory 的对象统计信息（In-Memory Enabled Object Statistics）。
    
-   使用"In-Memory 对象分布"（In-Memory Objects Distribution）部分按百分比查看内存中使用的各类对象的分布。该部分包含一个图表，显示分区（Partitions）、子分区（Subpartitions）、非分区表（Non-partitioned Tables）和非分区物化视图（Non-partitioned Materialized Views）的分布，各类对象的数值显示在图表上方。
    
-   使用"In-Memory 对象搜索"（In-Memory Objects Search）部分搜索指定用于 In-Memory 的对象。输入搜索参数后单击"搜索"（Search）。结果表显示找到的每个对象的名称（Name），以及其大小（Size）、内存大小（Size in Memory）、磁盘大小（Size on Disk）、In-Memory 百分比及其 In-Memory 参数。您还可以搜索已访问的对象，无论这些对象是内存（in-memory）对象还是非内存（not in-memory）对象。如果启用了 Heat Map，则"In-Memory 对象搜索"框的"视图"（View）字段下拉列表中会出现"已访问对象"（Accessed Objects）选项。选择"已访问对象"时，您可以基于具有访问数据的前 100 个对象进行筛选，无论这些对象是内存对象还是非内存对象。您可以选择一个时间范围并搜索该范围内的对象。如果选择"所有 In-Memory 对象"（All Objects In-Memory）选项，您可以查看按内存大小排名的前 100 个内存对象的列表。
    

如果您在 Oracle RAC 环境中工作，可以通过在热度图上方右侧的"实例"（Instances）选择框中选择实例，在实例之间快速切换。

# A.3 创建表或分区时指定 In-Memory 详细信息

您可以在创建表或分区时指定 IM 列存储详细信息。

1.  在"方案"（Schema）菜单中，选择"数据库对象"（Database Objects），然后选择"表"（Tables）选项。
2.  单击"创建"（Create）创建表。
    
    此时会显示"创建表"（Create Table）页面。选择"In-Memory 列存储"（In-Memory Column Store）选项卡，为表指定 In-Memory 选项。
    
3.  如果需要，可在下方指定列的表中选择覆盖列级别的 In-Memory 详细信息。
4.  可选地，您可以单击"分区"（Partitions）选项卡。
5.  根据需要，使用向导创建表分区。
    
    要为分区指定 IM 列存储详细信息，请在"分区"选项卡的表格中选择该分区，然后单击"高级选项"（Advanced Options）。
    
6.  在表级别、列级别和分区级别输入所有必要的 IM 列存储详细信息后，单击"显示 SQL"（Show SQL）查看生成的 SQL。单击"确定"（OK）创建表。

# A.4 查看或编辑表的 IM 列存储详细信息

您可以查看或编辑表的 IM 列存储详细信息。

1.  在"方案"菜单中，选择"数据库对象"，然后选择"表"选项。
2.  搜索所需的表，然后单击"查看"（View）查看其详细信息。
3.  单击"编辑"（Edit）打开"编辑表"（Edit Table）页面。
    
    或者，在"搜索"页面上单击"编辑"。单击"In-Memory 列存储"选项卡为表指定 In-Memory 选项。
    
4.  编辑所需详细信息。
5.  单击"应用"（Apply）。

# A.5 查看或编辑分区的 IM 列存储详细信息

您可以查看或编辑分区的 IM 列存储详细信息。

1.  在"方案"菜单中，选择"数据库对象"，然后选择"表"选项。
2.  搜索包含所需分区的表，选择该表，然后单击"查看"。
3.  单击"编辑"打开"编辑表"页面。
    
    或者，在"表搜索"（Table Search）页面上单击"编辑"。
    
4.  单击"分区"选项卡，然后选择所需的分区。
5.  单击"高级选项"。
6.  编辑所需详细信息。
7.  单击"确定"返回"分区"选项卡。
8.  对该表所有所需分区进行了类似的更改后，单击"应用"。

# A.6 创建表空间时指定 IM 列存储详细信息

您可以在创建表空间时指定 IM 列存储详细信息。

1.  在"管理"（Administration）菜单中，选择"存储"（Storage），然后选择"表空间"（Tablespaces）。
2.  单击"创建"创建表空间。
3.  输入"常规"（General）选项卡上显示的详细信息。
4.  单击"In-Memory 列存储"选项卡。
5.  输入表空间所需的所有 IM 列存储详细信息。
6.  单击"显示 SQL"。
7.  在"显示 SQL"页面中，单击"返回"（Return）。
    
    此时会显示另一个页面。
    
8.  单击"确定"。
9.  单击"确定"创建表空间。

表空间的 IM 列存储设置适用于在该表空间中创建的任何新表。如果某个表必须覆盖表空间的配置，则必须在单个表级别指定 IM 列存储配置详细信息。

# A.7 查看和编辑表空间的 IM 列存储详细信息

您可以查看或编辑表空间的 IM 列存储详细信息。

1.  在"管理"菜单中，选择"存储"，然后选择"表空间"选项。
2.  搜索所需的表空间，选择它，然后单击"查看"。
3.  单击"编辑"打开"编辑表空间"（Edit Tablespace）页面，然后单击"In-Memory 列存储"选项卡。
4.  编辑所需详细信息并单击"应用"。

# A.8 创建物化视图时指定 IM 列存储详细信息

您可以在创建物化视图时指定 IM 列存储详细信息。

1.  在"方案"菜单中，选择"物化视图"（Materialized Views），然后选择"物化视图"选项。
2.  单击"创建"创建物化视图。
3.  输入物化视图名称，并指定其查询。
4.  单击"In-Memory 列存储"选项卡，为物化视图指定 IM 列存储选项。
5.  输入所有必要的 IM 列存储详细信息后，单击"显示 SQL"。在"显示 SQL"页面中单击"返回"，然后在出现的页面中单击"确定"。
6.  单击"确定"创建物化视图。

# A.9 查看或编辑物化视图的 IM 列存储详细信息

您可以查看或编辑物化视图的 IM 列存储详细信息。

1.  在"方案"菜单中，选择"物化视图"，然后选择"物化视图"选项。
2.  搜索所需的物化视图，然后单击"查看"查看其详细信息。
3.  单击"编辑"打开"编辑物化视图"（Edit Materialized View）页面。
4.  单击"In-Memory 列存储"选项卡，为物化视图指定 IM 列存储选项。
5.  编辑所需详细信息，然后单击"应用"。
