# Matt Pocock Skills - 工程师 AI 技能集

**项目链接**: https://github.com/mattpocock/skills  
**作者**: Matt Pocock  
**官方网站**: https://aihero.dev/skills  
**许可证**: MIT  
**Star 数**: 334.5k  
**翻译日期**: 2025-01-21

---

## 项目概述

这是一套面向**真实工程工作**的 AI Agent 技能集合，不是用于"氛围编程"的工具。这些技能小巧、可组合、可适配，能与任何模型配合使用（Claude Code、Codex、GitHub Copilot、Gemini CLI 等）。它们基于数十年的工程经验，专注于实用的软件开发基础。

**核心理念**: 这不是一个框架，而是可组合的工具集。框架会剥夺你的控制权，而这些技能让你保持掌控。

---

## 解决的四大核心问题

### 1. 失配问题 - "Agent 没做我想要的事"

**问题描述**: 你和 Agent 之间的沟通鸿沟导致构建了错误的东西。

**解决方案**: 通过"拷问式会话"（Grilling sessions）在开始构建前进行详细的对齐对话。

相关技能:
- `/grill-me` - 用于非代码场景
- `/grill-with-docs` - 包含领域建模和文档生成

**原理**: 在动手写代码之前，Agent 会详细询问你的需求、边界条件、预期行为，确保双方理解一致。

---

### 2. 冗余问题 - "Agent 太啰嗦了"

**问题描述**: Agent 被投放到项目中时，不理解项目术语，用 20 个词表达本可以用 1 个词说清楚的内容。

**解决方案**: 通过词汇表（Glossary）建立共享语言。

**转变示例**:
- **之前**: "当课程中某个章节里的一节课被标记为'真实'状态时出现了问题"
- **之后**: "物化级联（materialization cascade）出现了问题"

**效果**:
- 命名一致性提升
- 导航更容易
- Token 使用量减少

**实现方式**: 内置于 `/grill-with-docs` 技能中，自动创建和维护项目术语表。

---

### 3. 代码质量问题 - "代码跑不起来"

**问题描述**: 没有反馈循环，Agent 产出的代码无法正常工作。

**解决方案**: 实现适当的反馈循环。

相关技能:
- `/tdd` - 红-绿-重构的测试驱动开发（Test-Driven Development）
- `/diagnosing-bugs` - 有纪律的调试循环

**核心思想**: 代码质量来自于持续验证。通过类型检查、测试和浏览器预览等反馈机制，确保每一步都是正确的。

---

### 4. 架构腐化问题 - "我们构建了一团乱麻"

**问题描述**: Agent 加速了软件熵增，创建出复杂、难以修改的代码库。

**解决方案**: 以设计为中心的开发方式。

相关技能:
- `/improve-codebase-architecture` - 扫描代码库，寻找"深化"机会（将复杂性隐藏在简单接口后）
- `/to-spec` - 在构建前考虑模块影响
- 专注于构建**深模块**（Deep Modules）：简单接口下的强大功能

**哲学**: 不要让 Agent 加速代码腐化。每天投资于设计，保持模块深度、接口简洁。

---

## 安装方法（30 秒配置）

### Claude Code
```bash
claude plugin install mattpocock-skills@claude-plugins-official
```

### Codex
```bash
codex plugin marketplace add mattpocock/skills
codex plugin add mattpocock-skills@mattpocock
```

### GitHub Copilot（CLI 和 VS Code）
```bash
copilot plugin marketplace add mattpocock/skills
copilot plugin install mattpocock-skills@mattpocock
```

在 `~/.copilot/settings.json` 中添加:
```json
{
  "extraKnownMarketplaces": {
    "mattpocock": { 
      "source": { "source": "github", "repo": "mattpocock/skills" }, 
      "autoUpdate": true 
    }
  }
}
```

### Gemini CLI
```bash
gemini skills install https://github.com/mattpocock/skills.git --path skills/engineering
gemini skills install https://github.com/mattpocock/skills.git --path skills/productivity
```

### 其他 Agent（Cursor、OpenCode、Devin、Windsurf、Amp、Pi）
```bash
npx skills@latest add mattpocock/skills -a <agent>
```

### 初始设置
在每个仓库中运行一次 `/setup-matt-pocock-skills`，配置问题跟踪器（Issue tracker）、分诊标签（Triage labels）和文档位置。

---

## 技能参考

### 工程技能（用户调用）

#### `/ask-matt`
**用途**: 路由器，帮你找到适合当前情况的技能。

#### `/grill-with-docs`
**用途**: 拷问式会话 + 领域建模 + 更新词汇表（GLOSSARY.md）和架构决策记录（ADR）。

**流程**:
1. 通过详细提问理解你的需求
2. 识别和定义领域术语
3. 更新项目词汇表
4. 记录架构决策

**适用场景**: 开始任何重要功能或设计变更之前。

#### `/triage`
**用途**: 在分诊状态机中移动 Issue。

**说明**: 通过标准化的状态标签（如 `needs-triage`、`ready-for-afk`）管理 Issue 生命周期。

#### `/improve-codebase-architecture`
**用途**: 扫描代码库寻找"深化"机会，呈现 HTML 报告。

**原理**: 识别可以通过重构将复杂性隐藏在更简单接口后的机会。

#### `/setup-matt-pocock-skills`
**用途**: 配置仓库设置。

**功能**: 一次性设置，配置 Issue 跟踪器、分诊标签和文档位置。

#### `/to-spec`
**用途**: 将对话转换为规格说明（Specification）。

**说明**: 在实现前明确需求、边界和设计决策。

#### `/to-tickets`
**用途**: 将计划拆分成带依赖关系的"曳光弹票据"（Tracer-bullet tickets）。

**原理**: 将大任务分解为可独立验证的小单元，每个单元都能端到端运行。

#### `/implement`
**用途**: 根据规格说明或票据进行实现，使用 TDD 和代码审查。

**工作流程**:
1. 接受规格说明或票据引用
2. 在关键集成点使用 `/tdd` 技能
3. 开发过程中频繁运行类型检查
4. 定期执行单个测试文件
5. 最后运行完整测试套件
6. 调用 `/code-review` 审查代码
7. 提交到当前分支

#### `/implement-spec`
**用途**: 使用并发子 Agent 实现整个规格说明。

**说明**: 对于大型规格，可以并行启动多个 Agent 分别实现不同部分。

#### `/wayfinder`
**用途**: 将巨型工作规划为决策票据（Decision tickets）。

**原理**: 对于不确定性高的大型项目，先创建"决策票据"来探索选项，而不是直接实现。

#### `/retro`
**用途**: 会话后建议环境改进。

**说明**: 回顾过程中的摩擦点，建议工具、流程或配置改进。

---

### 工程技能（模型调用）

这些技能由 Agent 在适当时机自动调用，不需要用户显式触发。

#### `/prototype`
**用途**: 构建一次性原型来回答设计问题。

**原理**: 在不确定设计方向时，快速构建可丢弃的原型来验证想法。

#### `/diagnosing-bugs`
**用途**: 有纪律的调试循环。

**流程**: 假设 → 验证 → 结论，避免盲目尝试修复。

#### `/research`
**用途**: 调查问题，捕获引用的发现。

**说明**: 系统化研究并记录信息来源。

#### `/tdd`
**用途**: 测试驱动开发，红-绿-重构循环。

**核心原则**:

1. **接缝（Seams）**: 测试必须在"预先约定的接缝"（公共边界）处编写。在编写任何测试前，先记录接缝并获得用户确认。这确保测试聚焦于关键路径，而不是每个边缘情况。

2. **好的测试**: 它们"读起来像规格说明"，能在重构中存活，因为它们测试行为而非内部实现。例如"用户可以用有效购物车结账"描述了能力，而不耦合代码结构。

3. **反模式**（要避免）:
   - **实现耦合**: 在行为未变的重构中失败
   - **同义反复**: 断言用与代码相同的方式重新计算预期值，"构造即通过"
   - **水平切片**: 在实现前编写所有测试，测试"想象的行为"而非真实的用户可见行为

4. **循环规则**:
   - 先红后绿：先写失败测试，再写最小代码使其通过
   - 一次一个切片：每个循环一个接缝、一个测试、一个实现
   - 重构发生在审查期间，不在红-绿循环中

#### `/domain-modeling`
**用途**: 构建/优化项目领域模型。

**说明**: 识别核心概念、关系和术语，更新词汇表。

#### `/codebase-design`
**用途**: 设计深模块（Deep Modules），小接口。

**哲学**: 复杂性应该隐藏在简单接口后，而不是暴露给调用者。

#### `/code-review`
**用途**: 双轴审查（代码标准 + 规格合规）。

**审查维度**:
1. 代码是否符合项目标准？
2. 代码是否符合规格说明？

#### `/pr`
**用途**: 结构化 Pull Request 正文。

**说明**: 生成清晰的 PR 描述，包含变更摘要、测试内容和阻塞特性。

#### `/wizard`
**用途**: 为手动步骤生成交互式 bash 向导。

**原理**: 将复杂的手动操作序列转换为可重复的交互式脚本。

---

### 生产力技能（用户调用）

#### `/grill-me`
**用途**: 被访谈直到每个设计分支都解决。

**说明**: 类似 `/grill-with-docs`，但不涉及代码和文档更新。

#### `/handoff`
**用途**: 为另一个 Agent 压缩对话。

**原理**: 提取关键决策和上下文，传递给接手的 Agent。

#### `/teach`
**用途**: 多会话教学，带状态的工作空间。

**说明**: 系统化的教学会话，Agent 会记住你的进度。

#### `/to-questionnaire`
**用途**: 为决策者创建异步问卷。

**原理**: 将需要多方输入的决策转换为结构化问卷。

#### `/wait-what`
**用途**: 用简单英语重新解释不清楚的消息。

**说明**: 当 Agent 的回复太技术化或难以理解时使用。

---

### 生产力技能（模型调用）

#### `/grilling`
**用途**: 可重用的访谈原语。

**说明**: 其他技能调用的底层访谈机制。

#### `/writing-for-agents`
**用途**: 编写 Agent 可读文档的指南。

**原则**: 文档应该清晰、结构化，易于 Agent 解析和理解。

---

## 核心术语表（GLOSSARY.md）

这个项目维护了一个领域词汇表，定义了所有技能使用的标准术语：

### Issue tracker（问题跟踪器）
"托管仓库 Issue 的工具：GitHub Issues、Linear、本地 `.scratch/` markdown 约定或类似工具。"

被 `/to-tickets`、`/to-spec` 和 `/triage` 等技能使用。替代了模糊的"backlog"术语。

### Issue（问题/工作项）
"Issue tracker 中的单个跟踪工作单元：bug、任务、规格说明或由 `/to-tickets` 产生的切片。"

优先使用这个术语，而非"ticket"（除了特定上下文）。

### Decision ticket（决策票据）
"`/wayfinder` 单元：`wayfinder:map` 的子 Issue，包含一个需要通过决策解决的*问题*。"

与聚焦于实现的 Issue 的区别在于决策制定方面。

### Triage role（分诊角色）
"在分诊期间应用于 Issue 的规范状态机标签"，如 `needs-triage` 或 `ready-for-afk`。

通过 `docs/agents/triage-labels.md` 映射到实际标签。

### Seams（接缝）
测试边界，通常是公共 API 或集成点。TDD 在这些接缝处编写测试，而非内部实现细节。

### Deep Modules（深模块）
简单接口后隐藏复杂实现的模块。好的设计目标。

---

## 项目范围（SCOPE.md）

这个仓库包含一套精心策划的日常使用技能，有严格的接受标准。

### 核心哲学

Issue 必须满足两个要求才能保持开放：

1. **观察到的失败** - 描述实际会话中的真实问题，包含运行内容、发生情况和预期结果的具体细节。假设性改进不符合条件。

2. **符合哲学** - 不匹配 `.out-of-scope/` 中的已拒绝概念，不是配置选项、特定工具分支或个人工作流调整。

### 组织结构

- `engineering/`、`productivity/`、`in-progress/` - 在上述标准下积极维护
- `misc/` - 冻结且不再维护，所有 Issue 已关闭
- 如果行为可以由现有技能组合实现，新技能提案会被拒绝

### Issue 管理

无法根据标准评估的 Issue 会收到 `needs-info` 标签和一轮澄清问题。如果提交者在 14 天内未响应，Issue 关闭。拒绝的 Issue 以"未计划"关闭。

**重要说明**: 规模无关紧要 - 小修复和重写面临相同标准。点赞和 +1 评论在决策中不起作用。

---

## 贡献指南

### 提交位置

- **技能中的 bug** → Bug issue 模板
- **现有技能的变更** → Idea 或 feedback issue
- **问题** → Discussions Q&A 部分
- **新技能想法或捐赠** → Discussions Ideas 部分
- **支持其他工具/跟踪器** → Discussions Ideas（阅读 `.out-of-scope/` 后）

### 关键要点

- Pull request 仅限协作者；非协作者应提交 Issue
- 所有贡献都会"根据 `SCOPE.md` 中的标准进行评判"
- 提交前请阅读 `SCOPE.md`

### AI 辅助 Issue 指南

- 每个 Issue 只提一个问题
- 保持简短（适合一屏）
- **先复现** - 展示问题步骤，再进行分析
- 不要粘贴完整规格、提案或重写的文件
- 不要在这里提交你自己项目的 Issue - 在你的项目中运行 `/setup-matt-pocock-skills`

---

## 工作流程示例

### 典型开发流程

1. **需求对齐**: 使用 `/grill-with-docs` 进行深入访谈
   - Agent 详细询问需求
   - 识别和定义领域术语
   - 更新 GLOSSARY.md
   - 记录架构决策

2. **任务分解**: 使用 `/to-tickets` 将大任务拆分
   - 创建可独立验证的小票据
   - 建立依赖关系
   - 每个票据都是端到端可运行的

3. **实现**: 使用 `/implement` 开发
   - 在接缝处编写测试（`/tdd`）
   - 先写失败测试（红）
   - 写最小代码使测试通过（绿）
   - 频繁运行类型检查和测试
   - 完成后代码审查（`/code-review`）
   - 提交代码

4. **架构改进**: 定期使用 `/improve-codebase-architecture`
   - 扫描代码库
   - 识别深化机会
   - 重构以隐藏复杂性

5. **回顾**: 使用 `/retro` 总结和改进
   - 识别流程摩擦点
   - 建议工具和配置改进

---

## 关键资源

- **Newsletter**: 约 60,000 名开发者在 https://www.aihero.dev/s/skills-newsletter 订阅更新
- **贡献指南**: 仓库中的 CONTRIBUTING.md
- **文档**: 仓库中的 AGENTS.md、CLAUDE.md、SCOPE.md、GLOSSARY.md
- **GitHub**: https://github.com/mattpocock/skills

---

## 设计原则总结

这套技能集强调软件工程基础：

1. **通过提问实现对齐** - 在编码前确保理解一致
2. **共享词汇** - 通过词汇表建立通用语言
3. **反馈循环** - 类型检查、测试、浏览器预览提供持续验证
4. **持续设计投资** - 每天改进架构，不让技术债累积
5. **深模块理念** - 简单接口下的强大功能
6. **小步快速反馈** - 通过 TDD 和增量开发降低风险

---

## 附录：已拒绝的概念

`.out-of-scope/` 目录中有八个文档记录了过去被拒绝的概念，涵盖：

- 冻结的 misc 技能
- 工具名称冲突
- 主流 Issue 跟踪器
- 原生问题工具
- 新技能策略
- 问题限制
- 设置技能验证模式
- 子 Agent 递归

这些文档帮助理解项目边界，避免重复提议已被拒绝的想法。

---

**翻译说明**: 
- 技能名称（如 `/tdd`、`/grill-me`）保持英文，因为这些是实际调用的命令
- 专业术语首次出现时提供了中英文对照
- 代码示例和命令保持原样
- 为了便于理解，部分章节添加了额外的解释和示例

**版权声明**: 本文档是对 Matt Pocock Skills 项目的中文翻译，原项目采用 MIT 许可证。
