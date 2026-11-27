## Orion 输入文件

当您指定 Orion 的 `–testname` <testname\> 参数时，该参数将设置 Orion 输入和输出文件名的测试名称前缀。`–testname` 选项的默认值为 "orion"。

Orion 输入文件 <testname\>.`lun` 应包含一个以回车分隔的 LUN 列表。

## Orion 参数

使用 Orion 命令参数可以指定 I/O 工作负载类型，并指定其他 Orion 选项。

### Orion 必需参数

`–run` 参数是 Orion 命令必需的。[表 17-5](IO-configuration-and-design.zh.md) 介绍了 `–run` 参数。

表 17-5 必需的 Orion 参数

| Option | Description | Default |
| --- | --- | --- |
| `–run` level | 将测试运行级别指定为 level。此选项提供运行级别，并允许在高级级别指定复杂命令。如果未设置为 `–run advanced`，那么设置除 `–cache_size` 或 `–verbose` 之外的任何其他参数都会导致错误。除 advanced 之外，所有 `–run` 级别设置都使用一组预先指定的参数。级别必须是以下之一： -   oltp：在不断增加负载的情况下使用随机小（8K）I/O 进行测试，以确定最大 IOPS。此参数对应于以下 Orion 调用： ``` %> ./orion -run advanced \ -num_large 0 -size_small 8 -type rand \ -simulate concat -write 0 -duration 60 \ -matrix row ``` -   dss：在不断增加负载的情况下使用随机大（1M）I/O 进行测试，以确定最大吞吐量。此参数对应于以下 Orion 调用： ``` %> ./orion -run advanced \ -num_small 0 -size_large 1024 -type rand \ -simulate concat -write 0 -duration 60 \ -matrix column ``` -   simple：为一系列负载级别生成小型随机 I/O 和大型随机 I/O 工作负载。在此选项中，小型和大型 I/O 将分别进行隔离测试。可以在此运行级别指定的唯一可选参数是 `–cache_size` 和 `–verbose`。此参数对应于以下 Orion 调用： ``` %> ./orion -run advanced \ -size_small 8 -size_large 1024 -type rand \ -simulate concat -write 0 -duration 60 \ -matrix basic ``` -   normal：与 `simple` 相同，但还会为一系列负载生成小型随机 I/O 和大型随机 I/O 工作负载的组合。可以在此运行级别指定的唯一可选参数是 `–cache_size` 和 `–verbose`。此参数对应于以下 Orion 调用： ``` %> ./orion -run advanced \ -size_small 8 -size_large 1024 -type rand \ -simulate concat -write 0 -duration 60 \ -matrix detailed ``` -   advanced：使用可选参数测试您指定的工作负载。可以在此运行级别指定任何可选参数。 | `normal` |

### Orion 可选参数

表 17-6 可选的 Orion 参数

| Option | Description | Default |
| --- | --- | --- |
| `–cache_size` num | 存储阵列的读缓存或写缓存的大小（以 MB 为单位）。对于大型顺序 I/O 工作负载，Orion 会在每个数据点之前执行随机大型 I/O 来预热缓存（cache warming）。Orion 使用缓存大小来确定此缓存预热操作的持续时间。如果设置为 0，则不执行缓存预热。除非此选项设置为 0，否则 Orion 会在每个大型顺序数据点之前发出若干次不参与计量的随机 I/O。这些 I/O 会用随机数据填满存储阵列的缓存（如果存在），从而使一个数据点的 I/O 不会导致下一个数据点出现缓存命中。读测试之前会先进行垃圾读，写测试之前会先进行垃圾写。如果指定了该选项，则此“缓存预热”将持续执行，直到读取或写入的 I/O 达到 num MB 为止。 | 默认值：如果未指定，则预热持续默认时间（两分钟）。也就是说，在每个数据点之前发出两分钟不参与计量的随机 I/O。 |
| `–duration` num\_seconds | 将以秒为单位的每个数据点的测试持续时间设置为 num\_seconds 值。 | 默认值：`60` |
| `–help` | 打印 Orion 帮助信息。设置 help 后，将忽略所有其他选项。 |  |
| `–matrix` type | 在负载范围内测试的混合工作负载类型。一次 Orion 测试由多个数据点测试组成。数据点测试可以表示为二维矩阵。矩阵中的每一列表示具有相同小型 I/O 负载但不同大型 I/O 负载的数据点测试。每一行表示具有相同大型 I/O 负载但不同小型 I/O 负载的数据点测试。根据矩阵类型，Orion 测试可以是单个点、单行、单列或整个矩阵： -   basic：无混合工作负载。小型随机和大型随机/顺序工作负载分开测试。先仅测试小 I/O，然后仅测试大 I/O。 -   detailed：组合测试小型随机和大型随机/顺序工作负载。测试整个矩阵。 -   point：单个数据点，具有 S 个未完成（outstanding）的小型随机 I/O 和 L 个未完成的大型随机 I/O 或顺序流。S 由 `–num_small` 参数设置。L 由 `–num_large` 参数设置。使用 `–num_small` 个小 I/O 和 `–num_large` 个大 I/O 进行测试。 -   col：仅大型随机/顺序工作负载。使用 `–num_small` 个小 I/O 测试变化的大型 I/O 负载。 -   row：仅小型随机工作负载。使用 `–num_large` 个大 I/O 测试变化的小型 I/O 负载。 -   max：与 detailed 相同，但仅在最大负载下测试工作负载，最大负载由 `–num_small` 和 `–num_large` 参数指定。测试直至 `–num_small` 和 `–num_large` 上限的变化负载。 | 默认值：`basic` |
| –`num_disks` value | 指定测试使用的物理磁盘数。用于生成负载范围。指定磁盘（物理主轴，physical spindles）的数量。此数值用于估算 Orion 应测试的负载范围。增大此参数会导致 Orion 使用更重的 I/O 负载。 | 默认值：<testname\>.lun 中的 LUN 数。 |
| `–num_large` value | 控制大型 I/O 负载。请注意，此选项仅在 `–matrix` 指定为 `row`、`point` 或 `max` 时适用。当 `–type` 选项设置为 `rand` 时，参数值指定未完成的大型 I/O 数量。当 `–type` 选项设置为 `seq` 时，参数值指定顺序 I/O 流的数量。 | 默认值：无默认值 |
| `–num_smal`l | 指定小型随机 I/O 工作负载的最大未完成 I/O 数。注意：此选项仅在 `–matrix` 指定为 `col`、`point` 或 `max` 时适用。 | 默认值：无默认值 |
| –`num_streamIO` num | 将每个流的并发 I/O 数指定为 num。注意：此参数仅在 `–type` 为 `seq` 时使用。 | 默认值：`4` |
| `–simulate` type | 为大型顺序 I/O 工作负载模拟的数据布局。Orion 在通过以下方式之一组合指定 LUN 而形成的虚拟 LUN 上进行测试。type 必须是以下之一： -   concat：通过串行链接指定的 LUN 来模拟虚拟卷。在此虚拟卷上进行的顺序测试将从某个点一直进行到每个 LUN 的末尾，然后继续下一个 LUN 从头到尾，依此类推。 -   raid0：通过在指定的 LUN 之间进行条带化来模拟虚拟卷。每个顺序流使用 raid0 条带化在所有 LUN 上发出 I/O。条带深度默认为 1M，以匹配 Oracle 自动存储管理（Automatic Storage Management，ASM）的条带深度，并可通过 `–stripe` 参数进行更改。I/O 的偏移量确定方式如下：对于小型随机和大型随机工作负载： -   LUN 被串联成一个虚拟 LUN（VLUN），并在 VLUN 内选择随机偏移量。对于大型顺序工作负载： -   采用条带化（`–simulate` `raid0`）时，使用 LUN 创建单个条带化 VLUN。在没有并发小型随机工作负载的情况下，顺序流在条带化 VLUN 内的固定偏移量处开始。对于 n 个流，流 i 从偏移量 VLUNsize \* (i + 1) / (n + 1) 处开始，除非 n 为 1，在这种情况下，单个流从偏移量 0 处开始。在存在并发小型随机工作负载的情况下，流在条带化 VLUN 内的随机偏移量处开始。 -   不采用条带化（`–simulate` `CONCAT`）时，LUN 被串联成单个 VLUN。流在单个 VLUN 内的随机偏移量处开始。此参数通常仅在 `–type` 为 `seq` 时使用。 | 默认值：`concat` |
| `–size_large` num | 指定大型随机或顺序 I/O 工作负载的 I/O 大小 num（以 KB 为单位）。 | 默认值：`1024` |
| `–size_small` num | 指定小型随机 I/O 工作负载的 I/O 大小 num（以 KB 为单位）。 | 默认值：`8` |
| `–storax` type | 用于测试 I/O 工作负载的 API。 -   skgfr：使用操作系统 I/O 层。 -   oss：在 Exadata 机器中使用 OSS API 与 Cell 服务器进行 I/O。 -   asmlib：使用基于 ASMLIB 磁盘设备的存储 API 进行 I/O。 -   odmlib：使用基于 Direct NFS 存储的 API 进行 I/O。 | 默认值：`skgfr` |
| `–testname` tname | 为测试运行指定 tname 标识符。指定后，包含 LUN 磁盘或文件名的输入文件必须命名为 <tname\>.lun。输出文件以 <tname\>\_ 为前缀命名。 | 默认值：`orion` |
| `–type` \[`rand` \| `seq`\] | 大型 I/O 工作负载的类型。 -   rand：随机分布的大型 I/O。 -   seq：大型 I/O 的顺序流。 | 默认值：`rand` |
| `–verbose` | 将状态和跟踪信息打印到标准输出。 | 默认值：未设置该选项 |
| `–write` num\_write | 将写入 I/O 的百分比指定为 num\_write，其余为读 I/O。此参数同时适用于大型和小型 I/O 工作负载。对于大型顺序 I/O，每个流要么是只读的，要么是只写的；该参数指定只写流的百分比。写入磁盘的数据是垃圾数据，与磁盘上的任何现有数据无关。警告：写测试会清除指定 LUN 上的所有数据。 | 默认值：`0` |

> 注意：
> 
> 写测试会清除指定 LUN 上的所有数据。

### Orion 命令行示例

下面提供了针对不同类型 I/O 工作负载的 Orion 命令示例：

1.  要评估 OLTP 数据库的存储：
    
    ```
    -run oltp
    ```
    
2.  要评估数据仓库的存储：
    
    ```
    -run dss
    ```
    
3.  要获取一组基本数据：
    
    ```
    -run normal
    ```
    
4.  要了解存储系统在只读、小型和大型随机 I/O 工作负载下的性能：
    
    ```
    $ orion -run simple
    ```
    
5.  要了解存储系统在小型和大型随机 I/O 混合工作负载下的性能：
    
    ```
    $ orion -run normal
    ```
    
6.  要生成对随机位置的 32KB 和 1MB 读操作的组合：
    
    ```
    $ orion -run advanced -size_small 32 \
    -size_large 1024 -type rand -matrix detailed
    ```
    
7.  要生成多个顺序 1 MB 写流，模拟 1 MB RAID-0 条带：
    
    ```
    $ orion -run advanced -simulate raid0 \
    -stripe 1024 -write 100 -type seq -matrix col -num_small 0
    ```
    
8.  要生成对随机位置的 32 KB 和 1 MB 读操作的组合：
    
    ```
    -run advanced -size_small 32 -size_large 1024 -type rand -matrix detailed
    ```
    
9.  要生成多个顺序 1 MB 写流，模拟 RAID0 条带化：
    
    ```
    -run advanced -simulate raid0 -write 100 -type seq -matrix col -num_small 0
    ```
    

## Orion 输出文件

测试运行的输出文件以 <testname\>\_<date\> 为前缀，其中 date 为 yyyymmdd\_hhmm。

[表 17-7](IO-configuration-and-design.zh.md) 列出了 Orion 输出文件。

表 17-7 Orion 生成的输出文件

| Output File | Description |
| --- | --- |
| <testname\>\_<date\>\_hist.csv | I/O 延迟的直方图。 |
| <testname\>\_<date\>\_iops.csv | 小 I/O 的 IOPS 性能结果。 |
| <testname\>\_<date\>\_lat.csv | 小 I/O 的延迟（以微秒为单位）。 |
| <testname\>\_<date\>\_mbps.csv | 大 I/O 的 MBPS 性能结果。 |
| <testname\>\_<date\>\_summary.txt | 输入参数摘要，以及观察到的最小小型 I/O 延迟（以秒为单位）、最大 MBPS 和最大 IOPS。 |
| <testname\>\_<date\>\_trace.txt | 扩展的、未经处理的输出。 |

> 注意：
> 
> 如果执行写测试，请准备好丢失存储在 LUN 上的所有数据。

### Orion 示例输出文件

如 [表 17-7](IO-configuration-and-design.zh.md) 所述，Orion 会创建多个输出文件。对于 "[Orion 入门](IO-configuration-and-design.zh.md)" 一节中所示的示例 "mytest"，输出文件为：

-   mytest\_summary.txt：该文件包含：
    
    -   输入参数
        
    -   大型随机/顺序工作负载观察到的最大吞吐量
        
    -   小型随机工作负载观察到的最大 I/O 速率
        
    -   小型随机工作负载观察到的最小延迟
        
-   mytest\_mbps.csv：逗号分隔值文件，包含大型随机/顺序工作负载的数据传输速率（MBPS）结果。一般情况下，此文件及所有其他 CSV 文件包含一个二维表。表中的每一行对应一个大型 I/O 负载级别，每一列对应一个特定的小型 I/O 负载级别。因此，列标题是未完成的小型 I/O 数量，行标题是未完成的大型 I/O 数量（对于大型随机 I/O 测试）或顺序流的数量（对于大型顺序 I/O 测试）。
    
    以下示例显示了 "mytest" 的 Orion MBPS 输出 CSV 文件的前几个数据点。简单的 mytest 命令行不会测试大型和小型 I/O 的组合。因此，MBPS 文件只有一列，对应于 0 个未完成的小型 I/O。在此示例中，在负载级别为 8 个未完成的大型读且无小型 I/O 的情况下，报告数据显示吞吐量为 103.06 MBPS。
    
    ```
    Large/Small,       0
    
    1,   19.18
    2,   37.59
    4,   65.53
    6,   87.03
    8,  103.06
    10,  109.67
    . .   . . .
    . .   . . .
    ```
    
    下图显示了在不同大型 I/O 负载级别下测得的示例数据传输速率。可以通过将 `mytest_mbps.csv` 加载到电子表格中并绘制数据点来生成此图。Orion 不会直接生成此类图形。x 轴对应于未完成的大型读数量，y 轴对应于观察到的吞吐量。
    
    该图显示了典型的存储系统行为。随着未完成的 I/O 请求数量增加，吞吐量也会增加。然而，在某个点之后，吞吐量水平趋于稳定，表明达到了存储系统的最大吞吐量值。
    
    图 17-2 示例 I/O 负载级别
    
    ![alt=图 17-2 的说明如下](.img/tgdba_figure_172_sample_io_load_levels.gif)  
    [“图 17-2 示例 I/O 负载级别”的说明](img_text/figure_172_sample_io_load_levels.zh.md)
    
-   mytest\_iops.csv：逗号分隔值文件，包含小型随机工作负载的 I/O 吞吐量（以 IOPS 为单位）结果。与 MBPS 文件类似，列标题是未完成的小型 I/O 数量，行标题是未完成的大型 I/O 数量（测试大型随机时）或顺序流的数量（大型顺序时）。
    
    一般情况下，CSV 文件包含一个二维表。但是，对于不测试大型和小型 I/O 组合的简单测试，结果文件只有一行。因此，IOPS 结果文件只有一行，即 0 个大型 I/O。如下例所示，具有 12 个未完成的小型读且无大型 I/O 的数据点提供 951 IOPS 的示例吞吐量。
    
    ```
    Large/Small,     1,     2,     3,     6,     9,    12 . . . .
    
    0,             105,   208,   309,   569,   782,   951 . . . .
    ```
    
    下图通过将 `mytest_iops.csv` 加载到 Excel 中并绘制数据生成。此图说明了在不同小型 I/O 负载级别下观察到的 IOPS 吞吐量。
    
    该图显示了典型的存储系统行为。随着未完成的 I/O 请求数量增加，吞吐量也会增加。然而，在某个点之后，吞吐量水平趋于稳定，表明存储系统达到了最大吞吐量值。在较高的吞吐量水平下，I/O 请求的延迟也会显著增加。因此，务必结合 mytest\_lat.csv 中生成的延迟结果所提供的延迟数据来查看此数据。
    
    图 17-3 不同小型 I/O 负载级别下的 I/O 吞吐量
    
    ![alt=图 17-3 的说明如下](.img/tgdba_figure_173_io_throughput_at_different_small_io_load_levels.gif)  
    [“图 17-3 不同小型 I/O 负载级别下的 I/O 吞吐量”的说明](img_text/figure_173_io_throughput_at_different_small_io_load_levels.zh.md)
    
-   mytest\_lat.csv：逗号分隔值文件，包含小型随机工作负载的延迟结果。与 MBPS 和 IOPS 文件一样，列标题是未完成的小型 I/O 数量，行标题是未完成的大型 I/O 数量（测试大型随机 I/O 时）或顺序流的数量。
    
    一般情况下，CSV 文件包含一个二维表。但是，对于不测试大型和小型 I/O 组合的简单测试，结果文件只有一行。因此，IOPS 结果文件只有一行，即 0 个大型 I/O。在下面的示例中，在持续负载级别为 12 个未完成的小型读且无大型 I/O 的情况下，生成的结果显示 I/O 周转延迟为 22.25 毫秒。
    
    ```
    Large/Small, 1, 2, 3, 6, 9, 12 . . . .
    
    0, 14.22, 14.69, 15.09, 16.98, 18.91, 21.25 . . . .
    ```
    
    下图通过将 `mytest_lat.csv` 加载到 Excel 中并绘制数据生成。此图说明了 mytest 在不同小型 I/O 负载级别下的小型 I/O 延迟。
    
    图 17-4 小型 I/O 负载级别下的 I/O 延迟
    
    ![alt=图 17-4 的说明如下](.img/tgdba_figure_174_io_latency_at_small_io_load_levels.gif)  
    [“图 17-4 小型 I/O 负载级别下的 I/O 延迟”的说明](img_text/figure_174_io_latency_at_small_io_load_levels.zh.md)
    
-   mytest\_trace.txt：包含扩展的、未经处理的测试输出。
    
    > 注意：
    > 
    > Orion 在标准输出上报告测试期间发生的错误。

## Orion 故障排除

1.  如果 <testname\>.lun 文件中指定的一个或多个卷出现 I/O 错误：
    
    -   使用诸如 `dd` 之类的文件复制程序，验证您能否以与测试相同的模式（读或写）访问该卷。
        
    -   验证主机操作系统版本是否支持异步 I/O。
        
    -   在 Linux 和 Solaris 上，库 `libaio` 必须位于标准库目录中，或者可以通过 shell 环境的库路径变量（通常为 LD\_LIBRARY\_PATH 或 LIBPATH，具体取决于您的 shell）进行访问。
        
2.  如果在 NAS 存储上运行：
    
    -   必须正确挂载文件系统，Orion 才能运行。请参阅 Oracle 安装指南了解相关说明（例如，适用于 Linux x86 的《数据库安装指南》中的附录 B“使用 NAS 设备”一节）。
        
    -   mytest.lun 文件应包含一个或多个现有文件的路径。Orion 不适用于目录或挂载点。文件必须足够大，才能进行有意义的测试。该文件的大小应代表数据文件的最终预期大小（例如，使用几年后的大小）。
        
    -   在 Linux（包括 2.6 内核）上通过 NFS 执行异步 I/O 时，您可能会看到较差的性能。
        
    -   如果您正在进行读测试，并且读取命中了文件中未初始化或之前未写入过的原始块，某些智能 NAS 系统可能会通过返回零填充块来“伪造”读取。发生这种情况时，您会看到出乎意料的好性能。
        
        解决方法是，在执行读测试之前，使用诸如 `dd` 之类的工具写入所有块。
        
3.  如果在 Windows 上运行 Orion：在原始分区上进行测试需要临时将分区映射到驱动器盘符，并在 test.lun 文件中指定这些驱动器盘符。
    
4.  如果在 x86\_64 系统上运行 Orion 32 位 Linux/x86 二进制文件：请从运行相同 Linux 版本的 32 位计算机上复制 32 位的 libaio.so 文件。
    
5.  如果使用大量磁盘（`num_disks` 大于 30 左右）进行测试：
    
    -   您应该使用 -duration 选项（有关更多详细信息，请参阅可选参数一节）为每个数据点指定较长的持续时间（例如 120 秒或更长）。由于 Orion 试图让所有主轴在特定的负载级别下保持运行，每个数据点都需要一段爬升时间，这意味着测试需要更长的持续时间。
        
    -   您可能会收到以下错误消息，提示您增大持续时间值：
        
        ```
        Specify a longer -duration value.
        ```
        
        持续时间为主轴数量的 2 倍似乎是一个很好的经验法则。根据您的磁盘技术，您的平台可能需要更多或更少的时间。
        
6.  如果遇到有关 Orion 所用库的错误：
    
    -   Linux/Solaris：请参阅 I/O 错误故障排除。
        
    -   仅限 NT：请勿移动/删除发行版中包含的 Oracle 库。这些库必须与 orion.exe 位于同一目录中。
        
7.  如果看到的性能数字“好得令人难以置信”：
    
    -   在 Orion 程序与磁盘主轴之间可能存在较大的读缓存或写缓存，或同时存在读缓存和写缓存。通常，存储阵列控制器的影响最大。查明此缓存的大小，并使用 -cache\_size 高级选项将其指定给 Orion（有关更多详细信息，请参阅可选参数一节）。
        
    -   与沿途的一个或多个缓存相比，您的卷总大小可能非常小。尝试关闭缓存。如果共享存储的其他卷在生产环境中表现出显著的 I/O 活动（并最终使用了共享缓存的大部分），则需要这样做。
        
8.  如果 Orion 报告的预计运行时间较长：
    
    -   当 `-num_disks` 较高时，运行时间会增加。Orion 内部使用线性公式来确定使给定数量的磁盘达到饱和所需的时间。
        
    -   即使未指定 `-cache_size` 参数，它也会影响运行时间。默认情况下，Orion 为每个数据点执行两分钟的缓存预热。如果已关闭缓存，请指定 `-cache_size 0`。
        
    -   如预期的那样，指定较长的 -duration 值时，运行时间会增加。
