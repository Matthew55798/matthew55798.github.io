# AI Agent Skills 技能集合

> **更新日期**: 2025-01-20

这是两个顶级 AI Agent 技能库的中文翻译，专为真实软件工程工作设计。

---

## 文档导航

### 1. Matt Pocock Skills - 工程师 AI 技能集

**[Matt Pocock Skills 工程师AI技能集](Matt_Pocock_Skills_工程师AI技能集.md)**

- **作者**: Matt Pocock
- **GitHub**: https://github.com/mattpocock/skills
- **定位**: 小而可组合的 AI Agent 技能，专注软件工程基础

#### 核心特点

- 解决四大问题：失配、冗余、代码质量、架构腐化
- 34 个技能：工程技能 + 生产力技能
- 强调共享语言（词汇表）和领域建模
- TDD、代码审查、架构改进等工程实践

#### 关键技能

- `/grill-me` / `/grill-with-docs` - 需求对齐
- `/tdd` - 测试驱动开发
- `/code-review` - 代码审查
- `/improve-codebase-architecture` - 架构改进
- `/to-spec` / `/to-tickets` - 规范化和任务分解

---

### 2. pstack - AI 辅助工程技能集

**[pstack AI辅助工程技能集](pstack_AI辅助工程技能集.md)**

- **作者**: poteto (Lauren Tan) - React 核心团队成员，前 Meta/Netflix/Cursor
- **GitHub**: https://github.com/backnotprop/pstack
- **定位**: 系统化的高质量 AI 辅助开发方法

#### 核心特点

- 22 个工作流手册（playbooks）
- 50+ 个专业技能
- 24 条工程原则
- 强调质量优于数量，严谨工程实践

#### 关键技能

**主入口**:
- `/poteto-mode` - 智能路由到 22 个工作流手册

**调查分析**:
- `/how` - 子系统工作原理演示
- `/why` - 设计决策历史分析
- `/blast-radius` - 影响范围分析

**架构设计**:
- `/architect` - API 设计评审
- `/arena` - 并行方案竞赛
- `/swarm` - 多 worker 并行分析

**测试验证**:
- `/tdd` - 测试驱动修复
- `/interrogate` - 多模型差异审查

**自动化**:
- `/automate-me` - 从工作模式生成个人技能

#### 24 条工程原则

分为五大类：
1. **核心原则** (10 条) - laziness-protocol、foundational-thinking、redesign-from-first-principles 等
2. **架构原则** (6 条) - model-the-domain、boundary-discipline、type-system-discipline 等
3. **验证原则** (5 条) - prove-it-works、fix-root-causes、test-behavior-not-implementation 等
4. **委托原则** (2 条) - guard-the-context-window、never-block-on-the-human
5. **元原则** (1 条) - encode-lessons-in-structure

---

## 使用场景对比

| 场景 | Matt Pocock Skills | pstack |
|------|-------------------|--------|
| 新手友好 | ✅ 小而简单，易上手 | ⚠️ 功能全面但需学习 |
| 需求对齐 | ✅ `/grill-me` 访谈式 | ✅ `/poteto-mode` 智能路由 |
| TDD | ✅ `/tdd` 红绿重构 | ✅ `/tdd` + 更多验证原则 |
| 架构设计 | ✅ 深模块理念 | ✅ 24 条工程原则 |
| 多方案比较 | ❌ | ✅ `/arena` 并行竞赛 |
| 自动化 | ⚠️ 手动配置 | ✅ `/automate-me` 自动生成 |
| 工作流程 | ✅ 核心流程清晰 | ✅ 22 个专业手册 |

---

## 安装方式

### Matt Pocock Skills

```bash
# Claude Code
claude plugin install mattpocock-skills@claude-plugins-official

# Codex
codex plugin marketplace add mattpocock/skills
codex plugin add mattpocock-skills@mattpocock

# 通用方式
npx skills@latest add mattpocock/skills -a <agent>
```

### pstack

```bash
# 通用安装（支持 Cursor、Claude Code、OpenCode、Codex 等）
npx skills add backnotprop/pstack
```

---

## 学习建议

1. **先学 Matt Pocock Skills**：
   - 核心概念更简单
   - 专注基础工程实践
   - 适合建立 AI 辅助开发的基础认知

2. **再深入 pstack**：
   - 功能更全面和专业
   - 包含更多高级技能
   - 24 条工程原则值得深入学习

3. **两者结合**：
   - Matt Pocock 的简洁性 + pstack 的系统性
   - 根据具体场景选择合适的技能
   - 自定义适合自己的工作流

---

## 核心理念共识

两个项目都强调：

✅ **质量优于数量** - 写更少但更高质量的代码  
✅ **测试驱动** - TDD 保证代码正确性  
✅ **架构设计** - 在 AI 加速开发中保持架构质量  
✅ **共享语言** - 建立项目特定的术语体系  
✅ **验证优先** - 每一步都要证明其工作正常  
✅ **自动化** - 将经验编码为可复用的技能

---

## 相关资源

- [Matt Pocock Skills GitHub](https://github.com/mattpocock/skills)
- [pstack GitHub](https://github.com/backnotprop/pstack)
- [AI 工程词汇](/软件工程/技术/AI/AI工程词汇.md)
- [AI Coding for Real Engineers](/软件工程/技术/AI/AI_coding_for_real_engineers.md)
