# pstack - 严谨的 AI 辅助工程技能集

**项目链接**: https://github.com/backnotprop/pstack  
**作者**: poteto (Lauren Tan) - React 核心团队成员，曾就职于 Meta、Netflix、Cursor  
**项目 Stars**: 5.4k+  
**翻译日期**: 2025-01-20  
**许可证**: MIT

---

## 项目概述

**pstack** 是一个为 Claude、Codex、Cursor 等 AI 编码助手设计的 agent 技能集合。它将 AI agents 转变为严谨的工程团队，优先追求质量而非数量。

### 核心理念

> "没有质量的吞吐量不是目标" (Throughput without quality is not a goal)

pstack 通过系统化验证、结构化推理和工程纪律，帮助开发者编写**更少但更高质量**的代码，避免 AI 生成的"废话代码"（slop）。

---

## 安装与配置

### 独立安装（适用于任何 agent）

```bash
npx skills add backnotprop/pstack
```

### Cursor 环境

```bash
/add-plugin pstack
```

### Claude Code 环境

```bash
/plugin marketplace add cursor/plugins
/plugin install pstack@cursor-plugins
```

### 快速开始

1. 运行 `/setup-pstack` - 选择推理预算和模型配置
2. 使用 `/poteto-mode` 执行任何需要严谨性的任务

---

## 22 个核心工作流手册 (Playbooks)

`/poteto-mode` 技能会根据任务类型路由到以下专门化的工作流手册：

| 手册名称 | 用途说明 |
|---------|---------|
| **investigation** | 只读调查：理解代码如何工作、为什么这样设计 |
| **bug fix** | 重现、根因分析、修复，需运行时证据 |
| **perf** | 追踪测量到的性能问题，基于基线改进 |
| **hillclimb** | 通过测量进行科学迭代，逼近指标目标 |
| **runtime forensics** | 诊断运行时症状（内存泄漏、死循环、故障） |
| **trace forensics** | 分析性能追踪产物（CPU profile、堆快照） |
| **feature** | 从命名的数据结构出发构建新功能 |
| **refactoring** | 保持行为不变的结构性重构 |
| **prototype** | 一次性原型，用于确定设计决策 |
| **visual parity** | 像素级别的 UI 等价性验证 |
| **authoring a skill** | 编写/编辑技能文件（SKILL.md） |
| **eval** | 通过盲测比较测试技能/提示变更 |
| **babysit** | 驱动 PR 到可合并状态（冲突、审查、CI） |
| **shipping** | 验证绿色栈后自底向上合并 |
| **autonomous run** | 长时间任务自主完成，不中断 |
| **autopilot-full** | 独立完成 PR 并合并，含验证 |
| **autopilot-stack** | 构建已验证的 PR 栈，供人工审查 |
| **session pickup** | 恢复先前 agent 的进行中工作 |
| **pause safely** | 干净地暂停工作，以便后续恢复 |
| **multi-phase plan** | 跨阶段或堆叠 PR 的工作计划 |
| **worktree cleanup** | 安全清理已合并/废弃的工作树 |
| **opening a pr** | 创建 PR，包含常规提交和说明 |

---

## 核心技能参考

### 主要入口与辅助技能

| 技能命令 | 使用场景 |
|---------|---------|
| `/poteto-mode` | **主入口**：所有需要严谨性的任务 |
| `/poteto-help` | 帮助查找适合需求的技能/手册 |
| `/sharpen` | 在发送前深化提示（不执行） |
| `/reframe` | 当无法命名要构建的东西时，提取专业术语 |

### 调查与理解

| 技能命令 | 使用场景 |
|---------|---------|
| `/how` | 子系统机制的逐步讲解 |
| `/why` | 从提交/PR 获取历史上下文，而非代码 |

### 架构与设计

| 技能命令 | 使用场景 |
|---------|---------|
| `/architect` | 编码前确定类型和模块结构 |
| `/arena` | N 个并行尝试，选取最佳部分 |
| `/swarm` | N 个并行工作者，聚合为一份报告 |
| `/interrogate` | 多模型尝试破坏一个 diff |
| `/blast-radius` | 这个变更可能破坏什么其他地方 |

### 测试与验证

| 技能命令 | 使用场景 |
|---------|---------|
| `/tdd` | 先写失败测试，再修复 |
| `/create-verification-skill` | 生成项目本地的验证技能 |
| `/create-formal-verification-skill` | 使用形式化工具验证属性 |
| `/benchmark-checklist` | 信任性能数据前进行审查 |

### 代码质量

| 技能命令 | 使用场景 |
|---------|---------|
| `/no-comments` | 审查前移除注释并验证 |
| `/unslop` | 移除 AI 生成的"废话"特征 |
| `/technical-writing` | 分层文档标准（Diátaxis + Google 风格） |

### 自动化与元技能

| 技能命令 | 使用场景 |
|---------|---------|
| `/automate-me` | 从工作模式生成你自己的 `-mode` 技能 |
| `/reflect` | 将已完成的任务捕获为技能编辑 |
| `/correct` | 从历史中挖掘重复错误，系统性修复 |

---

## 24 条工程原则

### 核心原则 (Core Principles)

#### 1. laziness-protocol（懒惰协议）
**原则**: 偏向删除和最小变更  
**说明**: 优先考虑能否不写代码、能否删除现有代码。最小化变更范围，避免过度工程。

#### 2. foundational-thinking（基础性思考）
**原则**: 先确定数据结构  
**说明**: 在编写逻辑前，先设计正确的数据结构和类型。正确的数据结构使复杂逻辑变简单。

#### 3. redesign-from-first-principles（从第一性原理重新设计）
**原则**: 像第一天需求一样设计  
**说明**: 集成新功能时，不打补丁，而是把它当作基础功能重新设计整个系统。

#### 4. attack-the-premise（攻击前提）
**原则**: 多次修复失败时，测试共享前提  
**说明**: 当多种修复方案都失败时，问题可能在于错误的假设。直接测试和挑战前提假设。

#### 5. subtract-before-you-add（先减后加）
**原则**: 添加前先移除累赘  
**说明**: 在引入新代码前，先清理死代码、未使用的抽象和不必要的复杂性。

#### 6. minimize-reader-load（最小化读者负担）
**原则**: 减少问题和答案之间的层数  
**说明**: 折叠层级、减少包装器、缩小可变作用域，让代码意图一目了然。

#### 7. outcome-oriented-execution（面向结果的执行）
**原则**: 收敛到目标，不保留一次性的兼容性  
**说明**: 专注于最终目标，不为中间状态或临时兼容层浪费精力。

#### 8. experience-first（体验优先）
**原则**: 用户愉悦胜过实现便利  
**说明**: API 和 UI 设计应优先考虑使用者的体验，而非实现者的方便。

#### 9. exhaust-the-design-space（穷尽设计空间）
**原则**: 新决策前构建 2-3 个竞争原型  
**说明**: 对于非平凡的设计决策，应探索多个方案并比较，而非冲动选择第一个想法。

#### 10. build-the-lever（构建杠杆）
**原则**: 创建工具/脚本，而非手工操作  
**说明**: 自动化重复工作，构建能完成或证明工作的工具。

### 架构原则 (Architecture Principles)

#### 11. model-the-domain（建模领域）
**原则**: 在结构中编码领域，而非分散的条件语句  
**说明**: 用类型系统和数据结构表达业务规则，而非散落各处的 if-else。

#### 12. boundary-discipline（边界纪律）
**原则**: 在系统边界设防，内部信任类型  
**说明**: 在系统边界进行验证和防护，内部逻辑可以信任类型安全。

#### 13. type-system-discipline（类型系统纪律）
**原则**: 让非法状态不可表示  
**说明**: 使用类型系统防止错误状态的出现，让编译器帮你发现问题。

#### 14. make-operations-idempotent（使操作幂等）
**原则**: 无论部分运行多少次，收敛到相同的最终状态  
**说明**: 设计操作为幂等，使系统能从部分失败中安全恢复。

#### 15. migrate-callers-then-delete-legacy-apis（迁移调用者后删除遗留 API）
**原则**: 一次性迁移并删除，不保留兼容层  
**说明**: 避免维护旧 API，快速完成迁移并删除旧代码。

#### 16. separate-before-serializing-shared-state（序列化共享状态前先分离）
**原则**: 先消除共享  
**说明**: 在序列化访问共享状态前，先尝试消除共享，让各部分独立工作。

### 验证原则 (Verification Principles)

#### 17. prove-it-works（证明它有效）
**原则**: 针对真实产物验证，而非代理或编译  
**说明**: 运行实际程序、测试真实场景，不要仅凭"编译通过"就认为正确。

#### 18. fix-root-causes（修复根本原因）
**原则**: 追溯到系统第一次出错的地方  
**说明**: 不打补丁掩盖症状，而是找到问题的根源并在源头修复。

#### 19. sequence-verifiable-units（将工作序列化为可验证单元）
**原则**: 分解为可检查状态的小单元  
**说明**: 将大任务分解为小步骤，每步都能独立验证。

#### 20. test-behavior-not-implementation（测试行为而非实现）
**原则**: 断言可观察的结果  
**说明**: 测试外部行为和契约，而非内部实现细节。

#### 21. explain-the-number（解释这个数字）
**原则**: 理解是什么限制了它，排除测量误差  
**说明**: 对性能指标和测量结果，找出限制因素，确保测量本身可靠。

### 委托原则 (Delegation Principles)

#### 22. guard-the-context-window（保护上下文窗口）
**原则**: 将批量工作路由到子 agents  
**说明**: 避免主 agent 的上下文窗口被大量数据填满，使用子 agents 处理批量任务。

#### 23. never-block-on-the-human（永不阻塞在人类）
**原则**: 在可逆工作上继续前进，之后再纠正  
**说明**: 对于可逆的操作，agent 应该自主执行并展示结果，而非每步都等待确认。

### 元原则 (Meta Principles)

#### 24. encode-lessons-in-structure（在结构中编码经验）
**原则**: 第二次指令变成 lint/检查/脚本  
**说明**: 当同一个规则需要重复强调时，将其转化为自动化检查或工具。

---

## 核心技能详解

### `/poteto-mode` - 主入口技能

这是 pstack 的核心技能，作为所有严谨工程任务的统一入口。

**触发规则**:

1. **首条消息**: 重述用户目标和满足它的最小变更，然后继续
2. **启动 agents**: 第一行总是 `"Read <path>/worker.md before anything else."`
3. **决策分叉**: 按照 `playbooks/prototype.md` 创建原型，而非提问
4. **代码模式**:
   - 先命名数据结构
   - 跨边界 → **architect**
   - 扇出 → **swarm**
   - 竞赛 → **arena**
   - 有争议的设计 → **interrogate**
5. **文本**: 应用 **unslop**。文档/PR/提交使用 **technical-writing**
6. **提交前**: 运行 `/deslop` 或手动删除废话
7. **测量**: 遵循 **benchmark-checklist**
8. **长工作**: 应用 **show-me-your-work**

**自主性规则**:

- **无需询问即可执行**: 可逆工作、MCP 工具、外部操作（聊天、工单、评估）
- **始终暂停**: 强制推送、部署、数据删除、客户消息
- **会话覆盖**: "不要停止" / "我去睡觉了" / "运行到完成" → 持续工作
- **坦诚胜过阿谀**: 适当时说不。拒绝、反驳、给出真实判断

**子 agent 规则**:

- 直接生成使用 `subagent_type: "poteto-agent"`
- 默认: `run_in_background: true`，agent 模式，文件指针而非内联上下文
- 模型选择从 `/setup-pstack` 读取配置
- 默认代码/文本/判断: `claude-opus-5-5-xhigh-fast`
- 默认简单编辑: `claude-opus-5-5-high-fast`

**写作风格**:

简短的陈述句。不用长破折号或冒号作连接词。先说变更内容。标注声明为测量/推断/猜测。永远不要给人类一个你可以运行的检查。

### `/how` - 机制讲解

**用途**: 探索代码库架构，回答"X 是如何工作的？"问题，包括代码演练、运行时流程解释、组件归属问题。

**流程**:

1. **解释**: 生成一个只读的通用子 agent，带上用户问题，指示它编写适合高级工程师的架构解释，目标是提供坚实的心智模型
2. **展示**: 直接分享子 agent 的输出，仅做轻微编辑以提高清晰度

**说明**: 此技能用于理解*如何*工作，而独立的 `/why` 技能涵盖动机和决策理由。

### `/architect` - 架构设计

**用途**: 在实现前勾画系统设计，设计类型、签名和模块结构。

**方法**:

- 追踪变更影响的所有系统
- 草拟两种不同的架构形状（类型、签名、模块边界）
- 选择"每个状态有一个所有者、每个任务有一种做法、调用者需要知道最少"的设计
- 如果变通方案变得重复，重新设计而非打补丁

**特殊说明**: 对于大型或有争议的设计，推荐使用 **arena** 技能而非单独草拟。

### `/interrogate` - 对抗性审查

**用途**: 对代码变更或设计进行结构化的对抗性测试，发现真实、可证明的失败。

**工作方式**:

1. **范围定义**: 处理用户指定的内容，或默认为从合并基础到工作树的分支 diff
2. **对抗性执行**: 运行 arena 技能的 Phase A（步骤 3-4）和 Phase B，使用四个实例。每个对手获得范围、意图，并被指示通过实际执行证明发现——失败的测试、重现脚本或显示错误行为的命令输出
3. **验证**: 重新运行每个发现以确认失败实际上破坏了所述意图。不能证明真实失败的发现被丢弃。共享根本原因的发现被合并
4. **报告**: 陈述意图，列出已验证的发现（命令、输出、如何违反意图、哪些对手发现了它们），报告每个对手丢弃的发现及计数和原因

**关键约束**: 没有实际执行证明的发现不会保留。这过滤掉主观意见，聚焦于可证明的问题。

### `/arena` - 并行竞技场

**用途**: 生成 N 个并行解决方案，评估它们，选择最强的基础，并将替代方案中的最佳元素嫁接进去。

**六个阶段**:

1. **Frame（框架）**: 定义要生成的产物，创建 3-6 个具体评估标准（评分标准）。从 pstack 设置文件中选择运行器模型
2. **Fan out（扇出）**: 同时生成所有 N 个子 agents，使用 `run_in_background: true`，每个接收任务、共享基础路径、输出路径
3. **Cross-judge（交叉评判）**: 候选者完成后，从不同于父模型的供应商生成一个只读评委
4. **Pick a base（选择基础）**: 在评分之前完整阅读每个候选者，逐标准评分，选择未来维护者最容易扩展的解决方案
5. **Graft（嫁接）**: 审查失败候选者中值得移植到基础的有价值元素，手动集成以保持一致的心智模型
6. **Verify（验证）**: 彻底测试综合产物

**输出**: 一个综合产物加综合说明，记录基础选择理由、交叉评委裁决、每个嫁接及其来源、被拒绝的元素及解释、任何收敛或退出、验证结果。

### `/swarm` - 群集工作

**用途**: 管理并行工作者 agents，可用于分区任务或竞赛场景。

**四个阶段**:

1. **Frame（框架）**: 定义目标，在分区切片或 N 个竞赛工作者之间选择，从 pstack 设置中选择工作者模型
2. **Fan out（扇出）**: 同时生成所有工作者，使用 `subagent_type: generalPurpose`, `environment: "cloud"`, `run_in_background: true`。每个简报必须自包含
3. **Aggregate（聚合）**: 收集结果，验证它们包含所需的 SHA 和方法，必要时重新生成工作者一次，并应用选择规则
4. **Report（报告）**: 提供一份合并的聊天报告，包含结果表、问题单行描述、差距或退出、使用的竞赛规则

### `/tdd` - 测试驱动开发

**用途**: 以测试驱动的纪律修复 bug（实际可行时）。

**关键原则**:

- 在修复 bug *之前*编写失败测试，但仅当测试路径清晰且廉价时
- 当测试需要大量 mock、慢速基础设施或脆弱设置时跳过添加测试
- 优先选择最接近受影响代码的最窄可执行检查

**工作流**:

1. 理解 bug 并确定最小重现
2. 选择最窄的测试方法（单元、组件、集成）
3. 编写编码预期行为的聚焦失败测试
4. 运行它以确认因正确原因失败
5. 以最小生产变更修复 bug
6. 验证测试现在通过

**何时跳过**: 当测试不切实际时——需要"广泛的工具设置、脆弱的 mocks、慢速端到端基础设施、仅生产状态、模糊的重现步骤"。

**替代验证**: 如果正确的测试不切实际，使用最接近的可执行检查：针对性脚本、手动命令、浏览器自动化或集成检查。文档指出："优先选择没有新测试而非坏测试。"

---

## 子 Agents

**poteto-agent**: 运行期间委托的包装器  
**Comment Sicko**: 只读注释审查者（通过 `/no-comments`）

---

## 使用示例

```bash
# 修复带有微妙 bug 的 PR，每 750ms 滚动漂移
/poteto-mode this pr has a subtle bug where scroll drifts every 750ms. repro first, fix and verify.

# 大列表加载需要数秒，运行 CPU trace 并解释原因
/poteto-mode a big list takes seconds to load. run cpu trace and explain why.

# 我要去睡觉了，即使 CI 不稳定也要合并栈，早上合并完成
/poteto-mode i'm going to bed. land the stack even if ci flakes. merged by morning.

# 我们如何取消运行？查找要取消的运行时是否有 N+1 问题？
/how do we cancel runs? is there an n+1 when looking up runs to cancel?

# 审查这个 PR
/interrogate review this pr

# 逐字接受我的提示，将他们的提案与你的进行比较
/arena take my prompt verbatim. compare their proposals with yours.
```

---

## 验证技能

- `/create-verification-skill`: 生成项目本地的验证技能
- `/create-formal-verification-skill`: 使用形式化工具验证属性
- `/benchmark-checklist`: 在信任性能数据之前进行审查

---

## 技能列表概览

从获取的仓库信息，pstack 包含以下技能目录（每个目录包含 `SKILL.md` 文件）：

**核心技能**:
- `poteto-mode` - 主入口
- `poteto-help` - 帮助查找
- `setup-pstack` - 配置设置

**调查与理解**:
- `how` - 机制讲解
- `why` - 历史上下文
- `figure-it-out` - 探索未知
- `recall` - 回忆之前的内容
- `show-me-your-work` - 展示工作过程

**架构与设计**:
- `architect` - 架构设计
- `reframe` - 重新表述
- `sharpen` - 深化提示
- `statechart` - 状态图设计

**并行执行**:
- `arena` - 竞技场（并行竞赛）
- `swarm` - 群集（并行工作者）
- `interrogate` - 对抗性审查

**代码质量**:
- `no-comments` - 移除注释
- `unslop` - 移除 AI 废话
- `typescript-best-practices` - TypeScript 最佳实践

**测试与验证**:
- `tdd` - 测试驱动开发
- `benchmark-checklist` - 性能基准检查清单
- `create-verification-skill` - 创建验证技能
- `create-formal-verification-skill` - 创建形式化验证技能
- `maintain-verification-skill` - 维护验证技能
- `maintain-formal-verification-skill` - 维护形式化验证技能

**分析工具**:
- `blast-radius` - 爆炸半径分析
- `bro` - 术语翻译

**文档与教学**:
- `technical-writing` - 技术写作
- `teach` - 教学
- `in-your-own-words` - 用你自己的话
- `ketchup` - 知识更新
- `ketchup-video` - 视频知识更新

**自动化与元编程**:
- `automate-me` - 自动化我
- `reflect` - 反思
- `correct` - 纠正

**UI 相关**:
- `make-bot-ui` - 创建机器人 UI

**24 条原则技能** (每条原则都有独立的技能文件):
- `principle-laziness-protocol`
- `principle-foundational-thinking`
- `principle-redesign-from-first-principles`
- `principle-attack-the-premise`
- `principle-subtract-before-you-add`
- `principle-minimize-reader-load`
- `principle-outcome-oriented-execution`
- `principle-experience-first`
- `principle-exhaust-the-design-space`
- `principle-build-the-lever`
- `principle-model-the-domain`
- `principle-boundary-discipline`
- `principle-type-system-discipline`
- `principle-make-operations-idempotent`
- `principle-migrate-callers-then-delete-legacy-apis`
- `principle-separate-before-serializing-shared-state`
- `principle-prove-it-works`
- `principle-fix-root-causes`
- `principle-sequence-verifiable-units`
- `principle-test-behavior-not-implementation`
- `principle-explain-the-number`
- `principle-guard-the-context-window`
- `principle-never-block-on-the-human`
- `principle-encode-lessons-in-structure`

---

## 多环境适配

pstack 适配多种 AI 编码环境：

**支持的环境**:
- Cursor
- Claude Code
- OpenCode
- Codex
- Pi

**环境映射**:
- 子 agents: `Task` (Cursor) → `Agent` (Claude Code) → `task` (OpenCode) → `spawn_agent` (Codex)
- 模型设置: 自动从 `~/.cursor/rules/pstack-models.mdc`、`~/.claude/rules/pstack-models.md` 或 `~/.agents/pstack-models.md` 加载
- 转录存储位置因环境而异
- 技能文件夹: 项目级和用户级配置

---

## 使用哲学

### 质量优于数量

pstack 的核心哲学是"**无畏的并行主义**"（fearless parallelism）——不是让一个 agent 快速生成大量代码，而是让多个 agents 并行探索不同方案，然后综合最佳方案。

### 严谨的工程实践

每个技能都强调：
- **实际验证**: 不仅编译通过，要实际运行和测试
- **根因分析**: 不打补丁，找到并修复根本问题
- **最小化变更**: 优先删除代码，避免过度工程
- **结构化推理**: 明确引用原则，解释决策

### 自主但受约束

agents 被赋予在安全边界内自主工作的权力：
- 可逆操作无需询问
- 危险操作（强制推送、部署、删除）始终暂停
- 用户可以通过会话覆盖设置"不要停止"模式

---

## 相关资源

**GitHub 仓库**: https://github.com/backnotprop/pstack  
**作者 Twitter**: https://x.com/poteto  
**许可证**: MIT  
**Star 数**: 5.4k+  
**Fork 数**: 407+

**说明**: 本文档是对 pstack 项目主 README 和部分核心技能文件的翻译整理。由于项目在持续更新，某些细节可能已变化，请以官方仓库为准。playbooks 目录和完整的原则文档在获取时返回 404，可能需要直接访问仓库查看完整内容。

---

**翻译注释**:

1. 技能名称如 `/poteto-mode`、`/how` 等保持英文原样，因为这些是命令标识符
2. "slop" 翻译为"废话"或"废话代码"，指 AI 生成的冗余、低质量代码
3. "agent" 根据上下文翻译为"智能体"或保持"agent"
4. 专业术语如"worktree"、"diff"、"merge base"等保持英文或采用通用译法
5. 本翻译基于 2025-01-20 的项目状态，项目持续更新中
