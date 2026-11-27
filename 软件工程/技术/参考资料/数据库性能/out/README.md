# Oracle Database 19c 性能文档中文翻译

本目录为 Oracle Database 19c 三份官方性能相关文档的完整翻译项目，包含**英文原文**与**简体中文译文**双份 Markdown 文本。

## 覆盖文档（源）

| 目录 | 文档 | 源 URL |
|---|---|---|
| `out/tgdba` | Database Performance Tuning Guide（数据库性能调优指南，E96347-06） | https://docs.oracle.com/en/database/oracle/oracle-database/19/tgdba/index.html |
| `out/inmem` | Database In-Memory Guide（数据库 In-Memory 指南） | https://docs.oracle.com/en/database/oracle/oracle-database/19/inmem/index.html |
| `out/tgsql` | SQL Tuning Guide（SQL 调优指南） | https://docs.oracle.com/en/database/oracle/oracle-database/19/tgsql/index.html |

## 目录结构

```
.
├── out/
│   ├── .img/                  # 全部文档图片（171 个，按 <指南>_<文件名> 命名）
│   ├── tgdba/                 # 性能调优指南：27 页中文
│   │   ├── <page>.md          # 英文原文（markdown，工具从 HTML 转换）
│   │   └── <page>.zh.md       # 中文译文
│   ├── inmem/                 # In-Memory 指南：26 页中文
│   └── tgsql/                 # SQL 调优指南：44 页中文
├── raw/                       # 下载的原始 HTML（97 页）
├── work/                      # 翻译中间产物（分块、校验）
└── scripts/                   # 转换/校验/合并脚本
```

## 目录导航

每本书的根目录下各有一份自动生成的**章节目录**（TOC）：

| 指南 | 中文目录 | 英文目录 |
|---|---|---|
| `out/tgdba` | [`toc.zh.md`](tgdba/toc.zh.md) | [`toc.md`](tgdba/toc.md) |
| `out/inmem` | [`toc.zh.md`](inmem/toc.zh.md) | [`toc.md`](inmem/toc.md) |
| `out/tgsql` | [`toc.zh.md`](tgsql/toc.zh.md) | [`toc.md`](tgsql/toc.md) |

- TOC 以官方 `raw/*-toc.html` 的层级为骨架（Part → 章 → 节 + 官方编号），标题取自各页译文/原文，节级链接带 GitHub 风格锚点，可跳转。
- 由 `scripts/gen-toc.js` 自动生成；`work/titles-zh.json` 存放 inmem/tgdba 缺失章节标题的中文对照（原始转换时丢失的章级标题）。
- 重新生成：`node scripts/gen-toc.js`；链接校验：`node scripts/verify-toc.js`。

## 翻译说明

- **双语保留**：每页两份文件——`<page>.md`（英文原文）与 `<page>.zh.md`（中文译文），一一对应。
- **术语处理**：专业术语首次出现采用“中文（英文）”形式（如“内存列存储（In-Memory Column Store）”）；缩写（SGA、PGA、AWR、ASH、ADDM、IM、SPM、RAC 等）保留英文缩写并给出中文含义。
- **保留英文的内容**：SQL/PL/SQL 代码、包名（`DBMS_STATS` 等）、视图名（`V$SQL`、`DBA_TABLES`）、初始化参数名、命令、文件名、URL 均保持原样。
- **内部链接**：中文文件中的交叉链接已改写为指向对应 `.zh.md`；外部绝对链接保持不变。
- **图片**：全部下载至 `out/.img/`，中文文件按 `../.img/...` 相对路径引用，alt 文本已译为中文。

## 范围说明

- 三份指南的**所有页面**均已翻译，包括序言、版本变更、正文各章、术语表（glossary）与书末索引（book-index），共 97 页。
- 原文中个别无法解析的交叉引用页（如 `unresolvable-reference.html`）按原文保留；`img_text/`（图片无障碍文本页）链接与英文版一致、未单独翻译。

## 规模统计

| 指南 | 页面数 | 英文原文（字符） | 中文译文（字符） |
|---|---|---|---|
| tgdba | 27 | ~958,000 | ~507,000 |
| inmem | 26 | ~533,000 | ~339,000 |
| tgsql | 44 | ~2,034,000 | ~1,395,000 |
| 合计 | 97 | ~3.52M | ~2.24M |

翻译由约 180 个并行子代理分块完成（每块约 3k 词），经自动校验（完整性、标题结构、代码围栏配对、图片与链接解析）后合并成页。