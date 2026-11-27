## Orion Input Files

When you specify the Orion `–testname` <testname\> parameter, this sets the test name prefix for the Orion input and output filenames. The default value for the `–testname` option is "orion".

The Orion input file, <testname\>.`lun` should contain a carriage-return-separated list of LUNs.

## Orion Parameters

Use the Orion command parameters to specify the I/O workload type and to specify other Orion options.

### Orion Required Parameter

The `–run` parameter is required with the Orion command. [Table 17-5](IO-configuration-and-design.md) describes the `–run` parameter.

Table 17-5 Required Orion Parameter

| Option       | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Default  |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| `–run` level | Specifies the test run level to be level. This option provides the run level and allows complex commands to be specified at the advanced level. If not set as `–run advanced`, then setting any other parameter, besides `–cache_size` or `–verbose`, results in an error. Except advanced, all of the `–run` level settings use a pre-specified set of parameters. The level must be one of: -   oltp Tests with random small (8K) I/Os at increasing loads to determine the maximum IOPS. This parameter corresponds to the following Orion invocation: ``` %> ./orion -run advanced \ -num_large 0 -size_small 8 -type rand \ -simulate concat -write 0 -duration 60 \ -matrix row ``` -   dss Tests with random large (1M) I/Os at increasing loads to determine the maximum throughput. This parameter corresponds to the following Orion invocation: ``` %> ./orion -run advanced \ -num_small 0 -size_large 1024 -type rand \ -simulate concat -write 0 -duration 60 \ -matrix column ``` -   simple Generates the Small Random I/O and the Large Random I/O workloads for a range of load levels. In this option, small and large I/Os are tested in isolation. The only optional parameters that can be specified at this run level are `–cache_size` and `–verbose`. This parameter corresponds to the following Orion invocation: ``` %> ./orion -run advanced \ -size_small 8 -size_large 1024 -type rand \ -simulate concat -write 0 -duration 60 \ -matrix basic ``` -   normal Same as `simple`, but also generates combinations of the small random I/O and large random I/O workloads for a range of loads. The only optional parameters that can be specified at this run level are `–cache_size` and `–verbose`. This parameter corresponds to the following Orion invocation: ``` %> ./orion -run advanced \ -size_small 8 -size_large 1024 -type rand \ -simulate concat -write 0 -duration 60 \ -matrix detailed ``` -   advanced Tests the workload you specify with optional parameters. Any of the optional parameters can be specified at this run level. | `normal` |

### Orion Optional Parameters

Table 17-6 Optional Orion Parameters

| Option                     | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Default                                                                                                                                                                  |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `–cache_size` num          | Size of the storage array's read or write cache (in MB). For Large Sequential I/O workloads, Orion warms the cache by doing random large I/Os before each data point. Orion uses the cache size to determine the duration for this cache warming operation. If set to 0, do not perform cache warming. Unless this option is set to 0, Orion issues several unmeasured, random I/Os before each large sequential data point. These I/Os fill up the storage array's cache, if any, with random data so that I/Os from one data point do not result in cache hits for the next data point. Read tests are preceded with junk reads and write tests are preceded with junk writes. If specified, this 'cache warming' is performed until num MBs of I/O have been read or written.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Default Value: If not specified, warming occurs for a default amount of time (two minutes). That is, issue two minutes of unmeasured random I/Os before each data point. |
| `–duration` num\_seconds   | Set the duration to test each data point in seconds to the value num\_seconds.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Default Value: `60`                                                                                                                                                      |
| `–help`                    | Prints Orion help information. All other options are ignored with help set.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |                                                                                                                                                                          |
| `–matrix` type             | Type of mixed workloads to test over a range of loads. An Orion test consists of multiple data point tests. The data point tests can be represented as a two-dimensional matrix. Each column in the matrix represents data point tests with the same small I/O load, but varying large I/O loads. Each row represents data point tests with the same large I/O load, but varying small I/O loads. An Orion test can be for a single point, a single row, a single column, or the whole matrix, depending on the matrix type: -   basic: No mixed workload. The Small Random and Large Random/Sequential workloads are tested separately. Test small I/Os only, then large I/Os only. -   detailed: Small Random and Large Random/Sequential workloads are tested in combination. Test entire matrix. -   point: A single data point with S outstanding Small Random I/Os and L outstanding Large Random I/Os or sequential streams. S is set by the `–num_small` parameter. L is set by the `–num_large` parameter. Test with `–num_small` small I/Os, `–num_large` large I/Os. -   col: Large Random/Sequential workloads only. Test a varying large I/O load with `–num_small` small I/Os. -   row: Small Random workloads only. Test a varying small I/O load with `–num_large` large I/Os. -   max: Same as detailed, but only tests the workload at the maximum load, specified by the `–num_small` and `–num_large` parameters. Test varying loads up to the `–num_small` and `–num_large` limits.                                                                                                                                          | Default Value: `basic`                                                                                                                                                   |
| –`num_disks` value         | Specify the number of physical disks used by the test. Used to generate a range for the load. Specifies the number of disks (physical spindles). This number value is used to gauge the range of loads that Orion should test at. Increasing this parameter results in Orion using heavier I/O loads.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Default Value: the number of LUNs in <testname\>.lun.                                                                                                                    |
| `–num_large` value         | Controls the large I/O load. Note, this option only applies when `–matrix` is specified as: `row`, `point`, or `max`. When the `–type` option is set to `rand`, the parameter argument value specifies the number of outstanding large I/Os. When the `–type` option is set to `seq`, the parameter argument value specifies the number of sequential I/O streams.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Default Value: no default                                                                                                                                                |
| `–num_smal`l               | Specify the maximum number of outstanding I/Os for the Small Random I/O workload. Note: this only applies when `–matrix` is specified as `col`, `point`, or `max`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Default Value: no default                                                                                                                                                |
| –`num_streamIO` num        | Specify the number of concurrent I/Os per stream as num. Note: this parameter is only used if `–type` is `seq`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Default Value: `4`                                                                                                                                                       |
| `–simulate` type           | Data layout to simulate for Large Sequential I/O workload. Orion tests on a virtual LUN formed by combining specified LUNs in one of these ways. The type is one: -   concat: A virtual volume is simulated by serially chaining the specified LUNs. A sequential test over this virtual volume will go from some point to the end of each one LUN, followed by the beginning to end of the next LUN, and so on. -   raid0: A virtual volume is simulated by striping across the specified LUNs. Each sequential stream issues I/Os across all LUNs using raid0 striping. The stripe depth is 1M by default, to match the Oracle Automatic Storage Management stripe depth, and can be changed with the `–stripe` parameter. The offsets for I/Os are determined as follows: For Small Random and Large Random workloads: -   The LUNs are concatenated into a single virtual LUN (VLUN) and random offsets are chosen within the VLUN. For Large Sequential workloads: -   With striping (`–simulate` `raid0`). The LUNs are used to create a single striped VLUN. With no concurrent Small Random workload, the sequential streams start at fixed offsets within the striped VLUN. For n streams, stream i start at offset VLUNsize \* (i + 1) / (n + 1), unless n is 1, in which case the single stream start at offset 0. With a concurrent Small Random workload, streams start at random offsets within the striped VLUN. -   Without striping (`–simulate` `CONCAT`). The LUNs are concatenated into a single VLUN. The streams start at random offsets within the single VLUN. This parameter is typically only used if `–type` is `seq`. | Default Value: `concat`                                                                                                                                                  |
| `–size_large` num          | Specify the num, size of the I/Os (in KB) for the Large Random or Sequential I/O workload.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Default Value: `1024`                                                                                                                                                    |
| `–size_small` num          | Specify the num, size of the I/Os (in KB) for the Small Random I/O workload.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Default Value: `8`                                                                                                                                                       |
| `–storax` type             | API to use for testing I/O workload. -   skgfr: Use operating system I/O layer. -   oss: Use OSS API for I/O with Cell server in an Exadata machine. -   asmlib: Use ASMLIB disk devices based storage API for I/O. -   odmlib: Use Direct NFS storage based API for I/O.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Default Value: `skgfr`                                                                                                                                                   |
| `–testname` tname          | Specify the tname identifier for the test run. When specified, the input file containing the LUN disk or file names must be named <tname\>.lun. The output files are named with the prefix <tname\>\_.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Default Value: `orion`                                                                                                                                                   |
| `–type` \[`rand` | `seq`\] | Type of the Large I/O workload. -   rand: Randomly distributed large I/Os. -   seq: Sequential streams of large I/Os.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Default Value: `rand`                                                                                                                                                    |
| `–verbose`                 | Prints status and tracing information to standard output.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Default Value: option not set                                                                                                                                            |
| `–write` num\_write        | Specify the percentage of I/Os that are writes to num\_write; the rest being reads. This parameter applies to both the Large and Small I/O workloads. For Large Sequential I/Os, each stream is either read-only or write-only; the parameter specifies the percentage of streams that are write-only. The data written to disk is garbage and unrelated to any existing data on the disk. Caution: write tests obliterate all data on the specified LUNS.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Default Value: `0`                                                                                                                                                       |

> Note:
> 
> Write tests obliterate all data on the specified LUNS.

### Orion Command Line Samples

The following provides sample Orion commands for different types of I/O workloads:

1.  To evaluate storage for an OLTP database:
    
    ```
    -run oltp
    ```
    
2.  To evaluate storage for a data warehouse:
    
    ```
    -run dss
    ```
    
3.  For a basic set of data:
    
    ```
    -run normal
    ```
    
4.  To understand your storage performance with read-only, small and large random I/O workload:
    
    ```
    $ orion -run simple
    ```
    
5.  To understand your storage performance with a mixed small and large random I/O workload:
    
    ```
    $ orion -run normal
    ```
    
6.  To generate combinations of 32KB and 1MB reads to random locations:
    
    ```
    $ orion -run advanced -size_small 32 \
    -size_large 1024 -type rand -matrix detailed
    ```
    
7.  To generate multiple sequential 1 MB write streams, simulating 1 MB RAID-0 stripes:
    
    ```
    $ orion -run advanced -simulate raid0 \
    -stripe 1024 -write 100 -type seq -matrix col -num_small 0
    ```
    
8.  To generate combinations of 32 KB and 1 MB reads to random locations:
    
    ```
    -run advanced -size_small 32 -size_large 1024 -type rand -matrix detailed
    ```
    
9.  To generate multiple sequential 1 MB write streams, simulating RAID0 striping:
    
    ```
    -run advanced -simulate raid0 -write 100 -type seq -matrix col -num_small 0
    ```
    

## Orion Output Files

The output files for a test run are prefixed by <testname\>\_<date\> where date is yyyymmdd\_hhmm.

[Table 17-7](IO-configuration-and-design.md) lists the Orion output files.

Table 17-7 Orion Generated Output Files

| Output File                       | Description                                                                                                                           |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| <testname\>\_<date\>\_hist.csv    | Histogram of I/O latencies.                                                                                                           |
| <testname\>\_<date\>\_iops.csv    | Performance results of small I/Os in IOPS.                                                                                            |
| <testname\>\_<date\>\_lat.csv     | Latency of small I/Os in microseconds.                                                                                                |
| <testname\>\_<date\>\_mbps.csv    | Performance results of large I/Os in MBPS.                                                                                            |
| <testname\>\_<date\>\_summary.txt | Summary of the input parameters, along with the minimum small I/O latency (in secs), the maximum MBPS, and the maximum IOPS observed. |
| <testname\>\_<date\>\_trace.txt   | Extended, unprocessed output.                                                                                                         |

> Note:
> 
> If you are performing write tests, be prepared to lose any data stored on the LUNs.

### Orion Sample Output Files

Orion creates several output files as specified in [Table 17-7](IO-configuration-and-design.md). For the sample "mytest" shown in the section, "[Getting Started with Orion](IO-configuration-and-design.md)", the output files are:

-   mytest\_summary.txt: This file contains:
    
    -   Input parameters
        
    -   Maximum throughput observed for the Large Random/Sequential workload
        
    -   Maximum I/O rate observed for the Small Random workload
        
    -   Minimum latency observed for the Small Random workload
        
-   mytest\_mbps.csv: comma-delimited value file containing the data transfer rate (MBPS) results for the Large Random/Sequential workload. In the general case, this and all other CSV files contains a two-dimensional table. Each row in the table corresponds to a large I/O load level and each column corresponds to a specific small I/O load level. Thus, the column headings are the number of outstanding small I/Os and the row headings are the number of outstanding large I/Os (for random large I/O tests) or the number of sequential streams (for sequential large I/O tests).
    
    The following example shows the first few data points of the Orion MBPS output CSV file for "mytest". The simple mytest command-line does not test combinations of large and small I/Os. Hence, the MBPS file has just one column corresponding to 0 outstanding small I/Os. In this example, at a load level of 8 outstanding large reads and no small I/Os, the report data indicates a throughput of 103.06 MBPS.
    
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
    
    The following graph shows a sample data transfer rate measured at different large I/O load levels. This graph can be generated by loading `mytest_mbps.csv` into a spreadsheet and graphing the data points. Orion does not directly generate such graphs. The x-axis corresponds to the number of outstanding large reads and the y-axis corresponds to the throughput observed.
    
    The graph shows typical storage system behavior. As the number of outstanding I/O requests is increased, the throughput increases. However, at a certain point the throughput level stabilizes, indicating the storage system's maximum throughput value.
    
    Figure 17-2 Sample I/O Load Levels
    
    ![alt=Description of Figure 17-2 follows](.img/tgdba_figure_172_sample_io_load_levels.gif)  
    [Description of "Figure 17-2 Sample I/O Load Levels"](img_text/figure_172_sample_io_load_levels.md)
    
-   mytest\_iops.csv: Comma-delimited value file containing the I/O throughput (in IOPS) results for the Small Random workload. Like in the MBPS file, the column headings are the number of outstanding small I/Os and the row headings are the number of outstanding large I/Os, when testing large random, or the number of sequential streams (for large sequential).
    
    In the general case, a CSV file contains a two-dimensional table. However, for a simple test where you are not testing combinations of large and small I/Os the results file has just one row. Hence, the IOPS results file just has one row with 0 large I/Os. As shown in the following example, data point with 12 outstanding small reads and no large I/Os provides a sample throughput of 951 IOPS.
    
    ```
    Large/Small,     1,     2,     3,     6,     9,    12 . . . .
    
    0,             105,   208,   309,   569,   782,   951 . . . .
    ```
    
    The following graph is generated by loading `mytest_iops.csv` into Excel and charting the data. This graph illustrates the IOPS throughput seen at different small I/O load levels.
    
    The graph shows typical storage system behavior. As the number of outstanding I/O requests is increased, the throughput increases. However, at a certain point, the throughput level stabilizes, indicating the storage system reaches a maximum throughput value. At higher throughput levels, the latency for the I/O requests also increase significantly. Therefore, it is important to view this data with the latency data provided in the generated latency results in mytest\_lat.csv.
    
    Figure 17-3 I/O Throughput at Different Small I/O Load Levels
    
    ![alt=Description of Figure 17-3 follows](.img/tgdba_figure_173_io_throughput_at_different_small_io_load_levels.gif)  
    [Description of "Figure 17-3 I/O Throughput at Different Small I/O Load Levels"](img_text/figure_173_io_throughput_at_different_small_io_load_levels.md)
    
-   mytest\_lat.csv: Comma-delimited value file containing the latency results for the Small Random workload. As with the MBPS and IOPS files, the column headings are the number of outstanding small I/Os and the row headings are the number of outstanding large I/Os (when testing large random I/Os) or the number of sequential streams.
    
    In the general case, a CSV file contains a two-dimensional table. However, for a simple test where you are not testing combinations of large and small I/Os the results file has just one row. Hence, the IOPS results file just has one row with 0 large I/Os. In the following example, at a sustained load level of 12 outstanding small reads and no large I/Os, the generated results show an I/O turn-around latency of 22.25 milliseconds.
    
    ```
    Large/Small, 1, 2, 3, 6, 9, 12 . . . .
    
    0, 14.22, 14.69, 15.09, 16.98, 18.91, 21.25 . . . .
    ```
    
    The following graph is generated by loading `mytest_lat.csv` into Excel and charting the data. This graph illustrates the small I/O latency at different small I/O load levels for mytest.
    
    Figure 17-4 I/O Latency at Small I/O Load Levels
    
    ![alt=Description of Figure 17-4 follows](.img/tgdba_figure_174_io_latency_at_small_io_load_levels.gif)  
    [Description of "Figure 17-4 I/O Latency at Small I/O Load Levels"](img_text/figure_174_io_latency_at_small_io_load_levels.md)
    
-   mytest\_trace.txt: Contains the extended, unprocessed test output.
    
    > Note:
    > 
    > Orion reports errors that occur during a test on standard output.
    

## Orion Troubleshooting

1.  If you are getting an I/O error on one or more of the volumes specified in the <testname\>.lun file:
    
    -   Verify that you can access the volume in the same mode as the test, read or write, using a file copy program such as `dd`.
        
    -   Verify that your host operating system version can do asynchronous I/O.
        
    -   On Linux and Solaris, the library `libaio` must be in the standard lib directories or accessible through the shell environment's library path variable (usually LD\_LIBRARY\_PATH or LIBPATH, depending on your shell).
        
2.  If you run on NAS storage:
    
    -   The file system must be properly mounted for Orion to run. Please consult your Oracle Installation Guide for directions (for example, the section, Appendix B "Using NAS Devices" in the Database Installation Guide for Linux x86).
        
    -   The mytest.lun file should contain one or more paths of existing files. Orion does not work on directories or mount points. The file has to be large enough for a meaningful test. The size of this file should represent the eventual expected size of your datafiles (say, after a few years of use).
        
    -   You may see poor performance doing asynchronous I/O over NFS on Linux (including 2.6 kernels).
        
    -   If you are doing read tests and the reads are hitting untouched blocks of the file that were not initialized or previously written, some smart NAS systems may "fake" the read by returning zeroed-out blocks. When this occurs, you see unexpectedly good performance.
        
        The workaround is to write all blocks, using a tool such as `dd`, before performing the read test.
        
3.  If you run Orion on Windows: Testing on raw partitions requires temporarily mapping the partitions to drive letters and specifying these drive letters in the test.lun file.
    
4.  If you run Orion 32-bit Linux/x86 binary on an x86\_64 system: Please copy a 32-bit libaio.so file from a 32-bit computer running the same Linux version.
    
5.  If you are testing with a lot of disks (`num_disks` greater than around 30):
    
    -   You should use the -duration option (see the optional parameters section for more details) to specify a long duration (like 120 seconds or more) for each data point. Since Orion tries to keep all the spindles running at a particular load level, each data point requires a ramp-up time, which implies a longer duration for the test.
        
    -   You may get the following error message, instructing you to increase the duration value:
        
        ```
        Specify a longer -duration value.
        ```
        
        A duration of 2x the number of spindles seems to be a good rule of thumb. Depending on your disk technology, your platform may need more or less time.
        
6.  If you get an error about libraries being used by Orion:
    
    -   Linux/Solaris: See I/O error troubleshooting.
        
    -   NT-Only: Do not move/remove the Oracle libraries included in the distribution. These must be in the same directory as orion.exe.
        
7.  If you are seeing performance numbers that are "unbelievably good":
    
    -   You may have a large read or write cache, or read and write cache somewhere between the Orion program and the disk spindles. Typically, the storage array controller has the biggest effect. Find out the size of this cache and use the -cache\_size advanced option to specify it to Orion (see the optional parameters section for more details).
        
    -   The total size of your volumes may be really small compared to one or more caches along the way. Try to turn off the cache. This is needed if the other volumes sharing your storage show significant I/O activity in a production environment (and end up using large parts of the shared cache).
        
8.  If Orion is reporting a long estimated run time:
    
    -   The run time increases when `-num_disks` is high. Orion internally uses a linear formula to determine how long it takes to saturate the given number of disks.
        
    -   The `-cache_size` parameter affects the run time, even when it is not specified. Orion does cache warming for two minutes per data point by default. If you have turned off the cache, specify `-cache_size 0`.
        
    -   The run time increases when a long -duration value is specified, as expected.
