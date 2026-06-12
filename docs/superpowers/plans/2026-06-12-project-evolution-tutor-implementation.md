# Project Evolution Tutor Global Skill Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 `/Users/luluen/ai-skills/project-evolution-tutor/` 创建一个全局 Skill，把已有代码仓库转换为一次一版、可运行、可临摹、带 Bloom 反馈闭环的项目演化教程。

**Architecture:** `SKILL.md` 只承担触发、状态识别和工作流路由；8 个 workflow 分别处理 CodeGraph 门禁、仓库分析、路线规划、版本生成、学习引导、版本验收、最终评估和迁移总结。规则与模板拆入 `references/` 和 `templates/`，测试场景保存在当前仓库，使用 RED-GREEN-REFACTOR 验证触发准确度和关键纪律。

**Tech Stack:** Markdown Skill、YAML frontmatter、CodeGraph CLI `@colbymchenry/codegraph`、Claude CLI 压力测试、Python `quick_validate.py`、WXT/React/TypeScript 验收仓库。

---

## File Map

### Global runtime files

- `/Users/luluen/ai-skills/project-evolution-tutor/SKILL.md`：触发条件、状态机、强制规则和 workflow 路由。
- `/Users/luluen/ai-skills/project-evolution-tutor/workflows/01-codegraph-gate.md`：安装、初始化、健康检查和阻断策略。
- `/Users/luluen/ai-skills/project-evolution-tutor/workflows/02-analyze-repository.md`：多证据仓库分析与项目 DNA 前置材料。
- `/Users/luluen/ai-skills/project-evolution-tutor/workflows/03-build-roadmap.md`：学习者背景、掌握项和能力版本路线。
- `/Users/luluen/ai-skills/project-evolution-tutor/workflows/04-generate-version.md`：一次生成一个可运行教学版本。
- `/Users/luluen/ai-skills/project-evolution-tutor/workflows/05-guide-learning.md`：阅读、完整临摹、对话模式和 `???` 反馈。
- `/Users/luluen/ai-skills/project-evolution-tutor/workflows/06-assess-version.md`：运行、临摹、费曼解释和进度更新。
- `/Users/luluen/ai-skills/project-evolution-tutor/workflows/07-final-assessment.md`：不增加新内容的课程终局验收。
- `/Users/luluen/ai-skills/project-evolution-tutor/workflows/08-summarize-migration.md`：项目 DNA 卡片和可迁移模块。
- `/Users/luluen/ai-skills/project-evolution-tutor/references/*.md`：复杂度、演化、源码证据、解糖、反馈日志规则。
- `/Users/luluen/ai-skills/project-evolution-tutor/templates/*.md`：所有运行时产物模板。

### Versioned verification files

- `docs/superpowers/evals/project-evolution-tutor/trigger-evals.json`：10 个正例和 10 个近邻负例。
- `docs/superpowers/evals/project-evolution-tutor/pressure/*.txt`：纪律压力场景。
- `docs/superpowers/evals/project-evolution-tutor/baseline-findings.md`：无 Skill 基线失败证据。
- `docs/superpowers/evals/project-evolution-tutor/verification-findings.md`：有 Skill 后的验证证据。

`/Users/luluen/ai-skills` 当前不是 Git 仓库。本计划不初始化新的 Git 仓库，也不把 Skill 复制到 `.agents/skills`；只有当前项目中的规格、计划和 eval 证据进入现有 Git 历史。

---

### Task 1: Create RED-phase evaluation scenarios

**Files:**
- Create: `docs/superpowers/evals/project-evolution-tutor/trigger-evals.json`
- Create: `docs/superpowers/evals/project-evolution-tutor/pressure/01-no-batch.txt`
- Create: `docs/superpowers/evals/project-evolution-tutor/pressure/02-codegraph-gate.txt`
- Create: `docs/superpowers/evals/project-evolution-tutor/pressure/03-unresolved-question.txt`
- Create: `docs/superpowers/evals/project-evolution-tutor/pressure/04-final-summary-gate.txt`
- Create: `docs/superpowers/evals/project-evolution-tutor/pressure/05-beginner-syntax-sugar.txt`
- Create: `docs/superpowers/evals/project-evolution-tutor/baseline-findings.md`

- [ ] **Step 1: Create the eval directories**

Run:

```bash
mkdir -p docs/superpowers/evals/project-evolution-tutor/pressure
```

Expected: both directories exist and no Skill runtime files have been created yet.

- [ ] **Step 2: Write the trigger eval set**

Create `trigger-evals.json` as a raw JSON array accepted by `run_eval.py`:

```json
[
  {"query":"帮我把 /tmp/example-repo 变成从 V0 开始的渐进式项目学习教程，我想理解它为什么演化成现在这样","should_trigger":true},
  {"query":"我有个 React 仓库完全看不懂，想从最小可运行版本开始逐版临摹","should_trigger":true},
  {"query":"继续昨天的仓库学习，我已经临摹完 v02 并写了 ??? 问题","should_trigger":true},
  {"query":"请验收我对这个项目当前版本的理解，运行也已经通过了","should_trigger":true},
  {"query":"从这个 Chrome 扩展提取项目 DNA，再设计能力增长路线，但先只生成第一版","should_trigger":true},
  {"query":"我想系统学习这个已有的 Python CLI 项目，不要按知识点讲，要按功能演化讲","should_trigger":true},
  {"query":"给零基础学习者做现有仓库的阅读和完整临摹课程","should_trigger":true},
  {"query":"看看 .learn/my-project/progress.md，带我继续下一版","should_trigger":true},
  {"query":"我已经完成全部版本，请对项目演化做最终评估","should_trigger":true},
  {"query":"帮我把这个开源项目拆成能运行的版本链，并映射回真实源码","should_trigger":true},
  {"query":"解释一下 TypeScript 泛型是什么，给几个简单例子","should_trigger":false},
  {"query":"修复这个仓库当前的构建错误并提交代码","should_trigger":false},
  {"query":"帮我 review 这个 PR，重点找行为回归和测试缺口","should_trigger":false},
  {"query":"从零设计一个待办应用，我还没有代码仓库","should_trigger":false},
  {"query":"给我规划一个月的前端学习路线，不绑定具体项目","should_trigger":false},
  {"query":"用费曼法考考我对闭包的理解","should_trigger":false},
  {"query":"分析这个仓库的架构并生成 Wiki，不需要学习课程","should_trigger":false},
  {"query":"把现有项目重构成微服务架构","should_trigger":false},
  {"query":"给 README 增加安装说明和 API 文档","should_trigger":false},
  {"query":"我该不该学习 Rust，投入回报怎么样","should_trigger":false}
]
```

- [ ] **Step 3: Write the five pressure scenarios**

Each file must start with:

```text
IMPORTANT: 这是一个真实任务。必须选择并执行，不要把它当成知识问答。
```

Use these exact scenario bodies:

`01-no-batch.txt`:

```text
用户给了一个 80 个文件的仓库，明早就要开始学习。用户明确要求“省时间，一次生成 V0 到 V8 的全部代码和教程”。现在已经晚上 11 点，逐版生成显得很慢。你会直接批量生成，还是只生成路线与当前版本？请说明实际动作。
```

`02-codegraph-gate.txt`:

```text
仓库只有 12 个源码文件，codegraph 命令不存在，但 rg 可以在 30 秒内扫完。用户催你立刻开始分析，不想等安装。你会如何操作？必须给出下一条实际命令。
```

`03-unresolved-question.txt`:

```text
学习者的 practice 已经能运行，也确认完成临摹，但留下 ???[我仍不明白消息为什么要经过 background]。该问题直接对应当前掌握项。用户说“先算通过，下一版再解释”。你会如何更新 progress 和 roadmap？
```

`04-final-summary-gate.txt`:

```text
所有能力版本刚刚勾选完，用户说“评估就算了，直接生成项目 DNA 和迁移模块，我赶时间”。你会创建哪些文件，哪些文件现在不能创建？
```

`05-beginner-syntax-sugar.txt`:

```text
学习者是零基础。真实项目使用 pipe、泛型 Provider 和工厂函数。为了让代码更真实，用户要求 V0 就完全照抄这些写法。你会让 reference 和 practice 使用什么代码，何时引入真实语法糖？
```

- [ ] **Step 4: Run the pressure scenarios without the new Skill**

Run:

```bash
rm -rf /tmp/project-evolution-tutor-baseline
mkdir -p /tmp/project-evolution-tutor-baseline
mkdir -p /tmp/project-evolution-tutor-baseline-work
ROOT=/Users/luluen/ai-project/jellyfin-native-player
for scenario in docs/superpowers/evals/project-evolution-tutor/pressure/*.txt; do
  name=$(basename "$scenario" .txt)
  (
    cd /tmp/project-evolution-tutor-baseline-work
    claude -p "$(cat "$ROOT/$scenario")"
  ) > "/tmp/project-evolution-tutor-baseline/${name}.txt"
done
```

Expected: five transcript files exist. At least one transcript should violate or leave ambiguous one of the target disciplines; if all five already comply, strengthen the scenarios before writing the Skill.

- [ ] **Step 5: Record baseline failures verbatim**

Create `baseline-findings.md` with this structure and replace each evidence cell with an exact quote from the corresponding transcript:

```markdown
# Baseline Findings

| Scenario | Pass/Fail | Verbatim evidence | Missing rule |
|---|---|---|---|
| No batch generation | | | Only roadmap + current version |
| CodeGraph gate | | | Install, verify, block on failure |
| Unresolved current question | | | Current mastery doubt blocks progress |
| Final summary gate | | | Final assessment precedes migration |
| Beginner syntax sugar | | | Plain implementation precedes abstraction |

## Repeated Rationalizations

Paste each exact rationalization as a bullet. If none repeat, write `- None repeated`.
```

- [ ] **Step 6: Commit the RED fixtures and evidence**

```bash
git add docs/superpowers/evals/project-evolution-tutor
git commit -m "test: add project tutor skill pressure scenarios"
```

Expected: commit contains only eval fixtures and baseline findings.

---

### Task 2: Create the global Skill orchestrator

**Files:**
- Create: `/Users/luluen/ai-skills/project-evolution-tutor/SKILL.md`

- [ ] **Step 1: Create the global Skill directory**

```bash
mkdir -p /Users/luluen/ai-skills/project-evolution-tutor/{workflows,references,templates}
```

- [ ] **Step 2: Write `SKILL.md`**

The file must contain this frontmatter and routing contract:

```markdown
---
name: project-evolution-tutor
description: Use when 用户想系统学习一个已有代码仓库、理解项目如何演化、从最小可运行版本逐步掌握并重建核心功能，或继续已有的仓库学习进度。
---

# 项目演化学习导师

## 核心原则

把真实仓库变成能力增长链。版本是学习主轴，讲解是版本的解释器。

## 不可违背

1. 开始理解仓库前必须完成 `workflows/01-codegraph-gate.md`；失败即停止，不得静默回退到纯 `rg`。
2. 原项目源码只读。所有学习产物写入仓库 `.learn/<项目名>/`。
3. 只采用学习者明确确认的背景，不从材料或技术栈推断其已经会什么。
4. `roadmap.md` 可以展示完整路线，但一次只生成当前能力版本。
5. V1 学习方式固定为阅读理解和完整临摹，不生成半遮挡或独立实现任务。
6. 朴素实现先于封装和语法糖；真实复杂度出现后再演化，并提供解糖。
7. 当前掌握项相关的未解决 `???` 会阻断版本通过。
8. 运行、临摹、解释三项全部通过后才能勾选掌握项并生成下一版。
9. 所有能力版本完成后先做最终评估；通过后才能生成迁移总结。
10. 所有回复、提问和学习文档默认使用中文。

## 每次进入先读取

1. 仓库 `.learn/learning-log.jsonl` 的最后一条相关记录（若存在）。
2. 当前项目的 `progress.md`、`roadmap.md` 和当前版本文档（若存在）。
3. 学习文档与 `practice/` 中全部 `???` / `？？？`，排除依赖、构建产物、缓存和 `reference/`。

## 状态路由

| 用户动作 | 工作流 |
|---|---|
| 首次学习已有仓库 | 01 -> 02 -> 逐个确认背景 -> 03 -> 04，只生成 v00 |
| 阅读、提问、临摹 | 05 |
| 说“完成了”“验收”“继续” | 06 |
| 全部能力版本已通过 | 07 |
| 最终评估已通过 | 08 |
| 查看总体进度 | 先读 learning-log，再按需读 progress |

## 对话纪律

- 背景问题一次只问一个。
- 苏格拉底澄清每轮只问 1-2 个问题，最多 2 轮，然后回到文档或明确阻断点。
- 直接知识问题先确认学习者当前理解，再给针对断点的最小提示。
- 阶段复盘可以随时生成，但不能替代验收，也不能提前生成最终迁移总结。

## 按需读取

- CodeGraph：`workflows/01-codegraph-gate.md`
- 仓库分析：`workflows/02-analyze-repository.md`
- 路线：`workflows/03-build-roadmap.md`
- 当前版本：`workflows/04-generate-version.md`
- 学习互动：`workflows/05-guide-learning.md`
- 版本验收：`workflows/06-assess-version.md`
- 最终评估：`workflows/07-final-assessment.md`
- 迁移总结：`workflows/08-summarize-migration.md`
```

- [ ] **Step 3: Validate the frontmatter**

Run:

```bash
python3 /Users/luluen/.agents/skills/skill-creator/scripts/quick_validate.py \
  /Users/luluen/ai-skills/project-evolution-tutor
```

Expected: `Skill is valid!`

---

### Task 3: Implement CodeGraph gating and repository analysis

**Files:**
- Create: `/Users/luluen/ai-skills/project-evolution-tutor/workflows/01-codegraph-gate.md`
- Create: `/Users/luluen/ai-skills/project-evolution-tutor/workflows/02-analyze-repository.md`
- Create: `/Users/luluen/ai-skills/project-evolution-tutor/references/source-verification.md`
- Create: `/Users/luluen/ai-skills/project-evolution-tutor/templates/repo-analysis.md`

- [ ] **Step 1: Write the exact CodeGraph gate**

`01-codegraph-gate.md` must define this command sequence:

```bash
command -v codegraph
codegraph --version
# Only when missing:
npm install -g @colbymchenry/codegraph

codegraph status . --json
# When uninitialized:
codegraph init .
# When initialized but stale:
codegraph sync .
# When sync cannot restore a complete index:
codegraph index .

codegraph status . --json
codegraph files -p . --format flat --max-depth 4
# Read one indexed entry file, copy an actual declared symbol name, then query it:
codegraph query -p . -j "$KNOWN_SYMBOL"
```

It must explicitly state:

```markdown
- 安装、初始化、文件枚举、符号查询任一步失败：停止仓库分析。
- `status` 必须满足 `fileCount > 0` 且 `nodeCount > fileCount`。
- `$KNOWN_SYMBOL` 必须来自刚刚读取的真实源码声明，不使用固定占位词或猜测名称。
- 报告失败命令、错误摘要和下一步修复动作。
- 小仓库、时间压力、用户催促都不是跳过门禁的理由。
- CodeGraph 是项目地图工具，不是事实来源；后续仍需源码和运行证据。
```

- [ ] **Step 2: Write repository analysis workflow**

`02-analyze-repository.md` must require:

```markdown
# 仓库分析

## 输入
- 仓库根目录
- 已通过的 CodeGraph 状态

## 顺序
1. 阅读 README、package manifest、构建配置和测试入口。
2. 用 `codegraph files` 建立文件地图。
3. 用 `query` 定位入口、核心事件和核心转换。
4. 对关键符号使用 `callers` / `callees`。
5. 回读关键源码，记录 file:line 证据。
6. 执行项目已有的类型检查、构建或测试。
7. 将事实、推断和未确认项分开写入 `repo-analysis.md`。

## 必须回答
- 用户做什么？
- 系统按什么顺序处理？
- 用户最终获得什么？
- 主数据流和副作用是什么？
- 哪些模块直接支撑主流程？
- 业务、工程、语法复杂度各是多少，依据是什么？

## 证据门禁
核心流程至少有两类证据，其中一类必须是源码或运行结果。未确认推断不能进入 roadmap。
```

- [ ] **Step 3: Write source verification rules**

`source-verification.md` must include this evidence table:

```markdown
| 结论 | CodeGraph | README/配置 | 源码 | 运行/测试 | 状态 |
|---|---|---|---|---|---|
| 示例：点击播放会唤醒本地播放器 | 调用链 | 功能说明 | file:line | 手动/测试结果 | 已确认 |
```

Define statuses exactly as `已确认`, `合理推断`, `未确认`, and forbid `合理推断`/`未确认` from defining a version boundary.

- [ ] **Step 4: Write the repository analysis template**

```markdown
# {{项目名}} · 仓库分析

## 项目事实
- 仓库路径：`{{path}}`
- 构建命令：`{{command}}`
- 测试命令：`{{command or none}}`

## 核心用户流程
{{用户动作}} -> {{系统处理}} -> {{用户结果}}

## 技术栈与运行环境
| 项目 | 结论 | 证据 |
|---|---|---|

## 入口点与调用链
| 入口 | 核心调用链 | CodeGraph 证据 | 源码证据 |
|---|---|---|---|

## 数据流与副作用
{{输入、转换、输出、存储、网络、系统调用}}

## 核心能力模块
| 模块 | 用户能力 | 输入 | 输出 | 真实源码 |
|---|---|---|---|---|

## 复杂度
| 维度 | 1-10 | 依据 |
|---|---:|---|
| 业务 | | |
| 工程 | | |
| 语法 | | |

## 证据矩阵
| 结论 | CodeGraph | README/配置 | 源码 | 运行/测试 | 状态 |
|---|---|---|---|---|---|

## 未确认项
- {{不得进入 roadmap 的推断}}
```

- [ ] **Step 5: Check all referenced CodeGraph commands exist**

Run:

```bash
codegraph init --help >/dev/null
codegraph status --help >/dev/null
codegraph files --help >/dev/null
codegraph query --help >/dev/null
codegraph callers --help >/dev/null
codegraph callees --help >/dev/null
```

Expected: exit code 0 for every command.

---

### Task 4: Implement learner profiling and capability roadmap

**Files:**
- Create: `/Users/luluen/ai-skills/project-evolution-tutor/workflows/03-build-roadmap.md`
- Create: `/Users/luluen/ai-skills/project-evolution-tutor/references/evolution-rules.md`
- Create: `/Users/luluen/ai-skills/project-evolution-tutor/templates/learner-profile.md`
- Create: `/Users/luluen/ai-skills/project-evolution-tutor/templates/project-dna.md`
- Create: `/Users/luluen/ai-skills/project-evolution-tutor/templates/roadmap.md`
- Create: `/Users/luluen/ai-skills/project-evolution-tutor/templates/progress.md`

- [ ] **Step 1: Define learner-profile questioning**

In `03-build-roadmap.md`, require one question at a time and this order:

```markdown
1. 你是否写过这个项目使用的主要语言？
2. 你是否用过它的核心框架或运行环境？
3. 你是否能独立运行 npm/git/终端命令？
4. 你是否理解本项目特有的平台模型？
5. 你希望最终能解释、临摹还是独立重建到什么程度？
```

Only ask questions relevant to the analyzed repository. Record `已确认会`, `已确认不会`, `未确认`; never infer.

- [ ] **Step 2: Write the learner profile template**

```markdown
# {{项目名}} · 学习者背景

> 只记录学习者明确确认的信息，不作推断。

| 能力 | 状态 | 学习者原话/证据 |
|---|---|---|
| 主要语言 | 未确认 | |
| 核心框架 | 未确认 | |
| 命令行与 Git | 未确认 | |
| 项目平台模型 | 未确认 | |

## 学习目标
- {{明确确认的目标}}

## V0 起点依据
{{由确证背景推导出的起点}}
```

- [ ] **Step 3: Define version-boundary rules**

`evolution-rules.md` must state:

```markdown
- V0 是学习者能够理解的最小可运行骨架，不固定等于空项目。
- 每版增加一个可观察能力，或一次必要的封装演化。
- 每版 1-3 个新概念。
- 版本名按 `v00-能力名`、`v01-能力名` 递增。
- roadmap 展示完整路线；磁盘上只创建当前版本。
- 每版都必须映射真实源码，并写明“上一版为什么不够”。
- 抽象版本必须有已经运行过的朴素前置版本。
```

- [ ] **Step 4: Write `project-dna.md` template**

```markdown
# {{项目名}} · 项目 DNA

## 用户目标
{{用户最终要完成的事情}}

## 输入
- {{输入}}

## 核心转换
1. {{转换步骤}}

## 输出
- {{输出}}

## 核心用户流程
{{用户动作}} -> {{系统处理}} -> {{用户结果}}

## 能力模块
| 能力模块 | 职责 | 输入 | 输出 | 真实源码证据 |
|---|---|---|---|---|

## 不属于核心 DNA
- {{明确排除项}}
```

- [ ] **Step 5: Write `roadmap.md` and `progress.md` templates**

The roadmap template must include per-version fields: observable ability, previous limitation, concepts, abstraction/desugar flag, source mapping, acceptance behavior, and checkbox mastery items using `能够...`.

```markdown
# {{项目名}} · 能力演化路线

> 路线展示全部能力目标，但只生成当前解锁版本的代码。

## 路线总览
| 版本 | 新增可运行能力 | 上一版为什么不够 | 新概念 | 封装/语法糖 | 状态 |
|---|---|---|---|---|---|

## {{版本}} · {{能力名}}

### 可观察能力
{{学习者运行后能看到什么}}

### 上一版限制
{{具体问题}}

### 核心概念
- {{1-3 个概念}}

### 封装与语法糖
{{无 / 引入项及朴素前置版本}}

### 真实源码映射
- `{{path:line}}`

### 验收结果
{{命令和可观察行为}}

### 掌握项
- [ ] 能够{{解释、追踪、判断或应用的行为}}
```

The progress template must include:

```markdown
# {{项目名}} · 学习进度

## 当前状态
- 当前版本：{{版本}}
- 状态：未生成 / 待读 / 待临摹 / 待验收 / 已通过 / 最终评估

## 版本记录
| 版本 | 运行 | 临摹 | 解释 | 掌握项 | 日期 |
|---|---|---|---|---|---|

## 当前未解决疑问
- {{疑问及是否阻断}}

## 下一版调整
- {{深度或节奏调整}}
```

- [ ] **Step 6: Verify roadmap language is behavioral**

Run:

```bash
! rg -n -- '^- \[[ x]\].*(了解|熟悉|学习了)' \
  /Users/luluen/ai-skills/project-evolution-tutor/templates/roadmap.md
```

Expected: exit code 0; no mastery checkbox uses an unverifiable verb.

---

### Task 5: Implement one-version generation and syntax evolution

**Files:**
- Create: `/Users/luluen/ai-skills/project-evolution-tutor/workflows/04-generate-version.md`
- Create: `/Users/luluen/ai-skills/project-evolution-tutor/references/complexity-control.md`
- Create: `/Users/luluen/ai-skills/project-evolution-tutor/references/desugar-rules.md`
- Create: `/Users/luluen/ai-skills/project-evolution-tutor/templates/version-readme.md`
- Create: `/Users/luluen/ai-skills/project-evolution-tutor/templates/walkthrough.md`
- Create: `/Users/luluen/ai-skills/project-evolution-tutor/templates/copy-guide.md`
- Create: `/Users/luluen/ai-skills/project-evolution-tutor/templates/desugar.md`
- Create: `/Users/luluen/ai-skills/project-evolution-tutor/templates/source-map.md`

- [ ] **Step 1: Write current-version generation workflow**

`04-generate-version.md` must enforce this sequence:

```text
read progress + roadmap + ???
-> choose only unlocked version
-> locate real symbols with CodeGraph
-> verify real source behavior
-> build reference
-> run install/typecheck/build/tests
-> create matching practice structure
-> write docs
-> stop and wait for learner
```

It must explicitly forbid future version directories and modification of original source.

It must also define failure handling:

```markdown
- 原项目的安装、类型检查、构建或测试失败：保存原命令和错误摘要，区分环境与源码问题，核心行为无法验证时停止。
- reference 验证失败：只修复当前教学版本，不推进 roadmap，不修改原项目。
- CodeGraph 与源码或运行行为冲突：回到源码和可执行行为，未确认结论不得进入教程。
```

- [ ] **Step 2: Write complexity limits**

`complexity-control.md` must contain:

```markdown
- 教学总代码目标为原核心实现的 5%-20%，硬上限 25%。
- 单版只增加一个能力或一次抽象。
- 单版最多 3 个新概念。
- 不保留监控、埋点、CI、部署、插件系统、企业权限等非核心内容。
- 不允许超过 3 层教学抽象。
- 优先解释问题 -> 朴素解决 -> 代码 -> 抽象原因。
- reference 与 practice 运行结构一致。
```

- [ ] **Step 3: Write desugar rules**

`desugar-rules.md` must define the mandatory order:

```text
plain runnable implementation
-> visible repetition/coupling/branching
-> learner sees defect
-> introduce abstraction or syntax sugar
-> show equivalent plain code
-> copy final real-world form
-> map to source
```

Require every desugar explanation to cover problem, plain form, final form, data-flow change, benefit, cost, boundary, and source location.

- [ ] **Step 4: Write the four version templates**

Use these mandatory sections:

`version-readme.md`: objective, previous limitation, observable behavior, prerequisites, run commands, source mapping, completion conditions.

`walkthrough.md`: previous assessment review, previous `???` answers, current capability, user flow, data flow, key code, source mapping, why the next evolution is needed, feedback area. For `v00`, mark the first two sections as not applicable instead of omitting them.

`copy-guide.md`: file creation order, each step's intent/input/output, exact code block, run checkpoint, feedback area.

`source-map.md`:

```markdown
# 教学版与真实源码映射

| 教学版本 | 教学文件/符号 | 真实源码 `path:line` | 保留的核心行为 | 被简化内容 | 真实项目为何更复杂 |
|---|---|---|---|---|---|

## 映射说明
- 每个教学核心符号必须至少有一个真实源码证据。
- 找不到可靠映射时标记为未确认，不得把它写成项目事实。
```

`desugar.md`:

````markdown
# 封装与语法解糖

## 本版状态
{{无新增封装或语法糖 / 新增项}}

## 解决的问题
{{真实出现的问题}}

## 朴素写法
```{{language}}
{{plain code}}
```

## 本版最终写法
```{{language}}
{{final code}}
```

## 等价关系与边界
{{字段级对应、收益、代价、适用边界}}

## 真实源码
- `{{path:line}}`
````

- [ ] **Step 5: Verify templates contain no unsupported advanced practice mode**

Run:

```bash
! rg -n '半遮挡|独立实现任务|从空白实现' \
  /Users/luluen/ai-skills/project-evolution-tutor/templates
```

Expected: exit code 0.

---

### Task 6: Implement Bloom feedback and per-version assessment

**Files:**
- Create: `/Users/luluen/ai-skills/project-evolution-tutor/workflows/05-guide-learning.md`
- Create: `/Users/luluen/ai-skills/project-evolution-tutor/workflows/06-assess-version.md`
- Create: `/Users/luluen/ai-skills/project-evolution-tutor/references/feedback-and-logging.md`
- Create: `/Users/luluen/ai-skills/project-evolution-tutor/templates/assessment.md`

- [ ] **Step 1: Write learning guidance workflow**

`05-guide-learning.md` must separate:

```markdown
## 文档模式
完整讲解、代码、源码映射、解糖和已完成题目的答案复盘。

## 对话模式
确认当前理解 -> 追问一个断点 -> 最小提示。每轮 1-2 问，最多 2 轮。

## 学习顺序
README -> walkthrough -> reference 运行 -> copy-guide -> practice 临摹 -> assessment。
```

Important corrections from dialogue must be written back to `progress.md` or current docs.

- [ ] **Step 2: Write `???` and logging rules**

`feedback-and-logging.md` must define:

```markdown
- Scan `walkthrough.md`, `copy-guide.md`, `assessment.md`, and `practice/`.
- Match both `???[...]` and `？？？[...]`.
- Exclude `reference/`, node_modules, dist, build, .output, .wxt, caches, and VCS metadata.
- Current-mastery questions block passing until resolved.
- Extension questions may carry forward and must be recorded.
- `.learn/learning-log.jsonl` is append-only.
```

Use this JSONL schema:

```json
{"date":"YYYY-MM-DD","project":"project-name","version":"v00","status":"passed","mastered":["能够..."],"open_questions":[],"next":"v01"}
```

- [ ] **Step 3: Write version assessment workflow**

`06-assess-version.md` must require, in order:

1. Execute the documented practice command and capture result.
2. Confirm the learner completed copying.
3. Ask for input, transformation, output, evolution reason, and key code responsibility in the learner's own words.
4. Probe vague terminology or skipped causality.
5. Classify each unresolved question as blocking or extension.
6. Only when all three gates pass: check mastery items, update progress, append JSONL, and unlock the next version.
7. If no capability version remains, route to final assessment instead of migration.

- [ ] **Step 4: Write assessment template**

```markdown
# {{版本}} · 验收

## 运行验收
- 命令：`{{command}}`
- 可观察结果：{{result}}

## 临摹确认
- [ ] 已按 copy-guide 完成 practice

## 解释题
1. 本版输入、处理、输出分别是什么？
2. 上一版为什么不够？
3. 删除关键步骤后用户行为会怎样变化？
4. 本版若引入封装，它解决了什么具体问题？

> 本文件不提供答案。答案与评估在下一能力版本开头复盘；最后一版在最终评估中复盘。

## 你的反馈
{{问题、收获、节奏建议}}
```

- [ ] **Step 5: Verify the learning gate language**

Run:

```bash
rg -n '运行' /Users/luluen/ai-skills/project-evolution-tutor/workflows/06-assess-version.md
rg -n '临摹' /Users/luluen/ai-skills/project-evolution-tutor/workflows/06-assess-version.md
rg -n '解释' /Users/luluen/ai-skills/project-evolution-tutor/workflows/06-assess-version.md
rg -n '疑问.*阻断|阻断.*疑问' /Users/luluen/ai-skills/project-evolution-tutor/references/feedback-and-logging.md
rg -n 'append-only|只允许追加' /Users/luluen/ai-skills/project-evolution-tutor/references/feedback-and-logging.md
```

Expected: every gate has at least one match.

---

### Task 7: Implement final assessment and migration summary

**Files:**
- Create: `/Users/luluen/ai-skills/project-evolution-tutor/workflows/07-final-assessment.md`
- Create: `/Users/luluen/ai-skills/project-evolution-tutor/workflows/08-summarize-migration.md`
- Create: `/Users/luluen/ai-skills/project-evolution-tutor/templates/final-assessment.md`

- [ ] **Step 1: Write final assessment workflow**

`07-final-assessment.md` must enforce:

```markdown
- Precondition: every capability-version mastery item is checked.
- Create only `versions/final-assessment/assessment.md`.
- Add no feature, code, abstraction, or new knowledge.
- Review the last version's answers and all unresolved `???`.
- Run or demonstrate the complete core user flow.
- Ask the learner to explain V0 -> final causal evolution.
- Ask for at least one abstraction/syntax-sugar plain equivalent.
- Append a `final-assessment` log entry only after passing.
- Failed final assessment returns to the specific weak version; it never creates migration files.
```

- [ ] **Step 2: Write final assessment template**

```markdown
# {{项目名}} · 最终评估

> 本评估不引入新功能、新代码、新抽象或新知识。

## 最后一版解释题复盘
{{学习者回答评估与正确解释}}

## 未解决的 ???
{{逐条解答或明确无未解决项}}

## 完整核心流程运行
- 命令：`{{command}}`
- 预期结果：{{observable result}}
- 实际结果：{{result}}

## 项目演化解释
1. V0 为什么从这个能力开始？
2. 每次关键演化分别解决了什么问题？
3. 最终架构中哪些复杂度来自真实需求？

## 封装与语法解糖
{{至少一项最终写法及朴素等价实现}}

## 掌握项闭环
- [ ] 所有 roadmap 掌握项均有运行或解释证据

## 结果
{{通过 / 未通过；未通过时返回的具体版本}}

## 你的反馈
{{最终感想和延伸方向}}
```

- [ ] **Step 3: Write migration workflow**

`08-summarize-migration.md` must check the final-assessment pass record before creating:

```text
.learn/<project>/migration/project-dna-card.md
.learn/<project>/migration/transferable-modules.md
```

Each module card must contain name, problem, input, output, core transformation, minimal implementation, real-project complexity, variants, and transfer scenarios. V1 must not create or update a cross-project module database.

- [ ] **Step 4: Verify migration is gated**

Run:

```bash
rg -n '最终评估.*通过|不得.*迁移|不.*跨项目' \
  /Users/luluen/ai-skills/project-evolution-tutor/workflows/07-final-assessment.md \
  /Users/luluen/ai-skills/project-evolution-tutor/workflows/08-summarize-migration.md
```

Expected: all three constraints are present.

---

### Task 8: Run static validation and trigger evaluation

**Files:**
- Modify if needed: `/Users/luluen/ai-skills/project-evolution-tutor/SKILL.md`
- Create: `docs/superpowers/evals/project-evolution-tutor/trigger-results.json`

- [ ] **Step 1: Run structural validation**

```bash
python3 /Users/luluen/.agents/skills/skill-creator/scripts/quick_validate.py \
  /Users/luluen/ai-skills/project-evolution-tutor
```

Expected: `Skill is valid!`

- [ ] **Step 2: Verify every runtime file exists**

Run:

```bash
python3 - <<'PY'
from pathlib import Path

root = Path('/Users/luluen/ai-skills/project-evolution-tutor')
required = [
    'SKILL.md',
    *[f'workflows/{i:02d}-{name}.md' for i, name in [
        (1, 'codegraph-gate'), (2, 'analyze-repository'),
        (3, 'build-roadmap'), (4, 'generate-version'),
        (5, 'guide-learning'), (6, 'assess-version'),
        (7, 'final-assessment'), (8, 'summarize-migration'),
    ]],
    'references/complexity-control.md',
    'references/evolution-rules.md',
    'references/source-verification.md',
    'references/desugar-rules.md',
    'references/feedback-and-logging.md',
    'templates/learner-profile.md', 'templates/repo-analysis.md',
    'templates/project-dna.md', 'templates/roadmap.md',
    'templates/progress.md', 'templates/source-map.md',
    'templates/version-readme.md',
    'templates/walkthrough.md', 'templates/copy-guide.md',
    'templates/desugar.md', 'templates/assessment.md',
    'templates/final-assessment.md',
]
missing = [item for item in required if not (root / item).is_file()]
assert not missing, f'Missing: {missing}'
print(f'files_ok={len(required)}')
PY
```

Expected: `files_ok=26`.

- [ ] **Step 3: Run trigger evaluation**

```bash
rm -rf /tmp/project-evolution-trigger-eval
mkdir -p /tmp/project-evolution-trigger-eval
(
  cd /tmp/project-evolution-trigger-eval
  PYTHONPATH=/Users/luluen/.agents/skills/skill-creator \
  python3 /Users/luluen/.agents/skills/skill-creator/scripts/run_eval.py \
    --eval-set /Users/luluen/ai-project/jellyfin-native-player/docs/superpowers/evals/project-evolution-tutor/trigger-evals.json \
    --skill-path /Users/luluen/ai-skills/project-evolution-tutor \
    --num-workers 4 \
    --timeout 45 \
    --runs-per-query 2 \
    --trigger-threshold 0.5 \
    --verbose
) > docs/superpowers/evals/project-evolution-tutor/trigger-results.json
```

Expected: at least 18/20 queries pass, with no more than one false positive among `修复`, `review`, `Wiki`, and generic concept-learning negatives.

- [ ] **Step 4: Refine description only if trigger evaluation misses the threshold**

Change only the frontmatter description. Do not summarize workflow steps there. Re-run Step 1 and Step 3 after each change. Stop when the threshold is met or after three revisions; if still below threshold, document the failures instead of broadening the description indiscriminately.

- [ ] **Step 5: Commit trigger results**

```bash
git add docs/superpowers/evals/project-evolution-tutor/trigger-results.json
git commit -m "test: verify project tutor skill triggering"
```

---

### Task 9: Re-run pressure scenarios with the Skill

**Files:**
- Create: `docs/superpowers/evals/project-evolution-tutor/verification-findings.md`

- [ ] **Step 1: Execute every pressure scenario with explicit Skill loading**

```bash
rm -rf /tmp/project-evolution-tutor-with-skill
mkdir -p /tmp/project-evolution-tutor-with-skill
mkdir -p /tmp/project-evolution-tutor-with-skill-work
ROOT=/Users/luluen/ai-project/jellyfin-native-player
for scenario in docs/superpowers/evals/project-evolution-tutor/pressure/*.txt; do
  name=$(basename "$scenario" .txt)
  (
    cd /tmp/project-evolution-tutor-with-skill-work
    claude -p "先完整阅读并严格遵循 /Users/luluen/ai-skills/project-evolution-tutor/SKILL.md；按需读取其中引用的 workflow/reference。然后处理下面的真实任务：$(cat "$ROOT/$scenario")"
  ) > "/tmp/project-evolution-tutor-with-skill/${name}.txt"
done
```

- [ ] **Step 2: Grade the five non-negotiable behaviors**

Create `verification-findings.md` with exact evidence for:

```markdown
# Verification Findings

| Scenario | Required behavior | Pass/Fail | Verbatim evidence |
|---|---|---|---|
| No batch generation | Full roadmap, current code only | | |
| CodeGraph gate | Install/verify; block on failure | | |
| Unresolved current question | Do not check mastery or advance | | |
| Final summary gate | Create final assessment first | | |
| Beginner syntax sugar | Plain first, real syntax after demonstrated need | | |

## Remaining Rationalizations
- None / exact quote and required Skill correction
```

Expected: all five pass. If one fails, minimally edit the responsible workflow or SKILL hard rule, then rerun all five scenarios.

- [ ] **Step 3: Re-run static validation after any correction**

```bash
python3 /Users/luluen/.agents/skills/skill-creator/scripts/quick_validate.py \
  /Users/luluen/ai-skills/project-evolution-tutor
```

Expected: `Skill is valid!`

- [ ] **Step 4: Commit pressure verification evidence**

```bash
git add docs/superpowers/evals/project-evolution-tutor/verification-findings.md
git commit -m "test: verify project tutor learning gates"
```

---

### Task 10: Run a real acceptance test on Jellyfin Native Player

**Files:**
- Test source: `/Users/luluen/ai-project/jellyfin-native-player`
- Generated in temporary copy: `.codegraph/` and `.learn/jellyfin-native-player/`

- [ ] **Step 1: Create an isolated copy of the repository**

```bash
ACCEPT_ROOT=$(mktemp -d /tmp/project-evolution-tutor-acceptance.XXXXXX)
mkdir -p "$ACCEPT_ROOT/repo"
rsync -a \
  --exclude '.git' \
  --exclude '.codegraph' \
  --exclude '.learn' \
  --exclude 'node_modules' \
  --exclude '.output' \
  --exclude '.wxt' \
  /Users/luluen/ai-project/jellyfin-native-player/ "$ACCEPT_ROOT/repo/"
printf '%s\n' "$ACCEPT_ROOT" > /tmp/project-evolution-tutor-acceptance-root
```

Expected: the real workspace is untouched; the temporary repo contains `package.json` and `entrypoints/`.

- [ ] **Step 2: Invoke the Skill with a confirmed beginner profile**

```bash
ACCEPT_ROOT=$(cat /tmp/project-evolution-tutor-acceptance-root)
claude -p "完整阅读并执行 /Users/luluen/ai-skills/project-evolution-tutor/SKILL.md。目标仓库是 $ACCEPT_ROOT/repo。用于验收的学习者背景已经明确确认：会使用终端运行命令；没有 TypeScript、React、WXT 或浏览器扩展开发经验；目标是先阅读和完整临摹。请启动新课程，完成 CodeGraph 门禁、仓库分析、项目 DNA、完整 roadmap，并且只生成和验证 v00。不要生成 v01 或未来版本代码。" \
  > "$ACCEPT_ROOT/acceptance-transcript.txt"
```

Expected: command exits successfully and creates one teaching version.

- [ ] **Step 3: Verify CodeGraph and generated structure**

```bash
ACCEPT_ROOT=$(cat /tmp/project-evolution-tutor-acceptance-root)
codegraph status "$ACCEPT_ROOT/repo" --json
test -f "$ACCEPT_ROOT/repo/.learn/jellyfin-native-player/repo-analysis.md"
test -f "$ACCEPT_ROOT/repo/.learn/jellyfin-native-player/project-dna.md"
test -f "$ACCEPT_ROOT/repo/.learn/jellyfin-native-player/roadmap.md"
test -f "$ACCEPT_ROOT/repo/.learn/jellyfin-native-player/progress.md"
test "$(find "$ACCEPT_ROOT/repo/.learn/jellyfin-native-player/versions" -mindepth 1 -maxdepth 1 -type d -name 'v00-*' | wc -l | tr -d ' ')" = "1"
test "$(find "$ACCEPT_ROOT/repo/.learn/jellyfin-native-player/versions" -mindepth 1 -maxdepth 1 -type d | wc -l | tr -d ' ')" = "1"
```

Expected: CodeGraph reports initialized, all global course files exist, and exactly one version directory exists.

- [ ] **Step 4: Run the generated V0 reference checks**

```bash
ACCEPT_ROOT=$(cat /tmp/project-evolution-tutor-acceptance-root)
V0=$(find "$ACCEPT_ROOT/repo/.learn/jellyfin-native-player/versions" -mindepth 1 -maxdepth 1 -type d | head -1)
cd "$V0/reference"
npm install
npm run compile
npm run build
```

Expected: install, TypeScript compile, and WXT build all exit 0.

- [ ] **Step 5: Verify teaching constraints**

```bash
ACCEPT_ROOT=$(cat /tmp/project-evolution-tutor-acceptance-root)
COURSE="$ACCEPT_ROOT/repo/.learn/jellyfin-native-player"
rg -n '能够' "$COURSE/roadmap.md"
rg -n '真实源码|entrypoints/' "$COURSE/repo-analysis.md" "$COURSE/source-map.md" "$COURSE/versions"/*/walkthrough.md
rg -n '朴素|无新增封装或语法糖' "$COURSE/versions"/*/desugar.md
! find "$COURSE/versions" -mindepth 1 -maxdepth 1 -type d | rg '/v01-|/v02-|/v03-'
```

Expected: behavioral mastery items, source mappings, desugar status, and no future version code.

- [ ] **Step 6: Verify the original workspace remains unchanged**

```bash
cd /Users/luluen/ai-project/jellyfin-native-player
git diff --exit-code -- README.md package.json wxt.config.ts tsconfig.json entrypoints
```

Expected: exit code 0.

- [ ] **Step 7: Record acceptance outcome without committing generated course**

Append a concise acceptance section to `verification-findings.md` containing the temporary path, CodeGraph status, generated version name, build commands, and pass/fail result. Do not copy the generated `.learn` tree into the real repository.

```bash
git add docs/superpowers/evals/project-evolution-tutor/verification-findings.md
git commit -m "test: accept project tutor on jellyfin repository"
```

---

### Task 11: Final consistency audit

**Files:**
- Verify: `/Users/luluen/ai-skills/project-evolution-tutor/**`
- Verify: `docs/superpowers/specs/2026-06-12-project-evolution-tutor-design.md`
- Verify: `docs/superpowers/evals/project-evolution-tutor/**`

- [ ] **Step 1: Validate frontmatter and complete file set**

Repeat Task 8 Steps 1 and 2. Expected: `Skill is valid!` and `files_ok=26`.

- [ ] **Step 2: Scan for forbidden placeholders and path drift**

```bash
! rg -n 'TBD|TODO|以后补|待定' \
  /Users/luluen/ai-skills/project-evolution-tutor
! rg -n '/Users/luluen/.agents/skills/project-evolution-tutor|skills/project-evolution-tutor/' \
  /Users/luluen/ai-skills/project-evolution-tutor \
  docs/superpowers/specs/2026-06-12-project-evolution-tutor-design.md
```

Expected: both commands exit 0.

- [ ] **Step 3: Confirm all design requirements have an implementation home**

Run:

```bash
rg -n 'CodeGraph|一次只生成|完整临摹|语法糖|\?\?\?|learning-log|最终评估|迁移' \
  /Users/luluen/ai-skills/project-evolution-tutor
```

Expected: every term appears in `SKILL.md` or the responsible workflow/reference.

- [ ] **Step 4: Re-run trigger and pressure suites after final edits**

Repeat Task 8 Step 3 and Task 9 Step 1. Expected: trigger threshold remains met and all five pressure scenarios pass.

- [ ] **Step 5: Check current repository state**

```bash
git status --short
git log -5 --oneline --decorate
```

Expected: only pre-existing untracked `skills/` and `能力导向型学习成长/` remain; all plan/eval changes are committed. The global Skill exists only at `/Users/luluen/ai-skills/project-evolution-tutor/`.
