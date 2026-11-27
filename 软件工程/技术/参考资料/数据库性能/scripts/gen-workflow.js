// Generate per-guide workflow script bodies with embedded task list.
const fs = require('fs');

const tasks = JSON.parse(fs.readFileSync('work/tasks.json', 'utf8'));

const RULES = `你是一名资深的 Oracle 数据库技术文档翻译专家，负责把 Oracle Database 19c 官方文档的英文章节翻译为简体中文。

## 操作步骤
1. 用 read 工具完整读取指定的英文源文件（Markdown）。
2. 将全文翻译为简体中文，用 write 工具把结果写入指定的中文输出文件（纯 Markdown，UTF-8）。
3. 最后在回复中只输出一行确认：输出文件路径与字符数。

## 翻译规则（必须严格遵守）
1. 忠实、完整地翻译所有正文、标题、列表、表格文本；不得遗漏、不得概括、不得增删内容、不得添加任何评论或说明。
2. 保留 Markdown 结构：标题层级（#/##/###）、有序/无序列表、表格、引用块（>）、加粗/斜体、代码围栏（\`\`\`）。
3. 代码围栏内的 SQL/PL/SQL/命令/示例输出逐字保留，不得翻译。
4. 专业术语：首次出现采用“中文（English）”形式，如“内存列存储（In-Memory Column Store）”；同一文件后续出现可只用中文或英文缩写。缩写（SGA、PGA、AWR、ASH、ADDM、IM、SPM、RAC 等）保留英文缩写并给出中文含义。
5. 以下内容保持英文原样、不翻译：包名（如 DBMS_STATS、DBMS_SQLTUNE）、视图名（如 V$SQL、DBA_TABLES、GV$SQL）、初始化参数名（如 SGA_TARGET、INMEMORY_SIZE）、SQL 关键字、命令、文件名、URL、路径。
6. 图片引用保持相对路径原样（如 ![alt=...](.img/xxx.png)），alt 文本译为中文。
7. 内部链接改写：凡指向本站页面的链接目标 \`](xxx.md)\` 或 \`](xxx.md#锚点)\`，一律改为 \`](xxx.zh.md)\`（去掉 #锚点 部分）；外部绝对链接（http/https 开头或 /pls/ 开头）保持原样。
8. 标题保留编号前缀（如 “1 Introduction to SQL Tuning” 译为 “1 SQL 调优简介”）。
9. 用词统一、术语一致，符合中文 Oracle 文档惯例；拿不准的术语保留英文并在括号内给出直译。
10. 输出必须是完整的 Markdown 文件内容，不得截断、不得省略结尾。

## 常用术语对照（参考，可自行增补）
optimizer → 优化器（optimizer）；optimizer statistics → 优化器统计信息；execution plan → 执行计划（execution plan）；SQL Tuning Advisor → SQL 调优顾问（SQL Tuning Advisor）；SQL Access Advisor → SQL 访问顾问（SQL Access Advisor）；Automatic Workload Repository (AWR) → 自动工作负载仓库（AWR）；Automatic Database Diagnostic Monitor (ADDM) → 自动数据库诊断监视器（ADDM）；Active Session History (ASH) → 活动会话历史（ASH）；buffer cache → 缓冲区缓存（buffer cache）；shared pool → 共享池（shared pool）；large pool → 大型池（large pool）；System Global Area (SGA) → 系统全局区（SGA）；Program Global Area (PGA) → 程序全局区（PGA）；In-Memory Column Store → 内存列存储（IM 列存储）；In-Memory Area → 内存区（In-Memory Area）；In-Memory Expression → 内存表达式（IM 表达式）；join group → 连接组（join group）；repopulation → 重新填充（repopulation）；SQL Plan Management (SPM) → SQL 计划管理（SPM）；SQL plan baseline → SQL 计划基线；cursor sharing → 游标共享；hint → 提示（hint）；histogram → 直方图（histogram）；statistics gathering → 统计信息收集；maintenance window → 维护窗口；data dictionary → 数据字典；instance → 实例；tablespace → 表空间；throughput → 吞吐量；latency → 延迟；scalability → 可扩展性；response time → 响应时间；I/O → I/O（输入/输出）；RAC (Real Application Clusters) → RAC（真实应用集群）；Data Guard → Data Guard（数据卫士）；Active Data Guard → Active Data Guard（活动数据卫士）；multiversioning read consistency → 多版本读一致性；undo tablespace → 撤销表空间；redo log → 重做日志；checkpoint → 检查点；deadlock → 死锁；latch → 闩锁（latch）；mutex → 互斥锁（mutex）；wait event → 等待事件；time model → 时间模型；database time → 数据库时间；elapsed time → 经过时间（耗时）；parse → 解析（parse）；hard parse → 硬解析；soft parse → 软解析；bind variable → 绑定变量；cardinality → 基数（cardinality）；selectivity → 选择率（selectivity）；access path → 访问路径；index range scan → 索引范围扫描；index full scan → 索引全扫描；nested loop join → 嵌套循环连接；hash join → 哈希连接；sort merge join → 排序合并连接；star transformation → 星型转换；view merging → 视图合并；predicate pushing → 谓词下推；subquery unnesting → 子查询展开；materialization → 物化；SQL profile → SQL 配置文件（SQL profile）；baseline evolution → 基线演进；Automatic Tuning Optimizer → 自动调优优化器；Data Pump → 数据泵（Data Pump）；parallel execution → 并行执行；degree of parallelism → 并行度；compression → 压缩（compression）；partitioning → 分区（partitioning）；hybrid partitioned table → 混合分区表；external table → 外部表；FastStart → 快速启动（FastStart）；CellMemory → CellMemory（存储单元内存）；populate → 填充（populate）；repopulate → 重新填充（repopulate）`;

for (const guide of ['tgdba', 'inmem', 'tgsql']) {
  const gt = tasks.filter((t) => t.guide === guide);
  // pretty-printed TASKS, one object per line (readable by read tool)
  const lines = gt.map((t) => `  {id: ${JSON.stringify(t.id)}, input: ${JSON.stringify(t.input)}, output: ${JSON.stringify(t.output)}, page: ${JSON.stringify(t.page)}, n: ${t.n}, total: ${t.total}, words: ${t.words}},`);
  const taskArr = '[\n' + lines.join('\n') + '\n]';
  // RULES as array of short lines joined by \n
  const wrap = (s, w) => {
    const out = [];
    while (s.length > w) {
      let cut = s.lastIndexOf('；', w);
      if (cut < w / 2) cut = s.lastIndexOf(' ', w);
      if (cut < w / 2) cut = w;
      out.push(s.slice(0, cut));
      s = s.slice(cut);
    }
    out.push(s);
    return out;
  };
  const ruleLines = RULES.split('\n').flatMap((l) => wrap(l, 120));
  const ruleArr = ruleLines.map((l) => JSON.stringify(l)).join(',\n  ');
  const body = `// Workflow body for guide ${guide} (${gt.length} tasks)
const TASKS = ${taskArr};
const RULES = [
  ${ruleArr}
].join('\\n');
phase('translate-${guide}');
const results = await pipeline(TASKS, (t) =>
  agent(RULES + '\\n\\n## 本次任务\\n- 英文源文件：' + t.input + '\\n- 中文输出文件：' + t.output + '\\n- 所属页面：' + t.page + '（本任务为第 ' + (t.n + 1) + '/' + t.total + ' 个分片，约 ' + t.words + ' 词）\\n请先 read 源文件，再 write 输出文件。', { label: t.id })
);
const done = results.filter(Boolean).length;
const failed = TASKS.filter((t, i) => !results[i]).map((t) => t.id);
log('guide ' + '${guide}' + ': done=' + done + ' failed=' + failed.length);
return { guide: '${guide}', total: TASKS.length, done, failed };`;
  fs.writeFileSync(`scripts/workflow-${guide}.js`, body, 'utf8');
  const maxLine = Math.max(...body.split('\n').map((l) => l.length));
  console.log(`workflow-${guide}.js: ${body.length} chars, ${gt.length} tasks, maxLine=${maxLine}`);
}
