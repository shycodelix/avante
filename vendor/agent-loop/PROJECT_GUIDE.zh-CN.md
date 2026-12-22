# Agent Loop MVP：开发总结与使用指南

本文记录 Agent Loop 当前已经完成的开发内容，并说明如何使用它把用户的工程问题转化为一个可验证、可停止、可审计的 Agent 循环。

## 1. 项目解决什么问题

直接使用编程 Agent 时，通常由人重复完成以下工作：

1. 发现测试、构建或 lint 失败；
2. 整理错误信息并编写提示词；
3. 让 Agent 修改代码；
4. 重新运行检查；
5. 把新的失败继续发给 Agent；
6. 判断何时停止或转交人工。

Agent Loop 把这套反馈过程放到 Agent 外部：

```text
收集证据 → 生成本轮任务 → 调用 Agent → 外部验证 → 停止、重试或转交人工
```

Agent 只负责单轮分析或修复。循环控制器负责权限、验证、预算、重试、状态和人工闸门。因此，Agent 说“已经完成”并不代表成功；只有项目配置的检查全部通过，循环才会判定修复成功。

## 2. 当前 MVP 已完成的能力

### 可复用 CLI

项目已经从一次性示例重构为 npm CLI 包：

```text
@lucaswangdev/agent-loop
```

提供以下命令：

```sh
agent-loop init
agent-loop doctor [loop]
agent-loop run [loop]
agent-loop status [loop]
agent-loop promote [loop] --approved-by <name>
```

- `init`：识别 Node.js、Python、Go、Rust 项目的常见检查命令并生成配置。
- `doctor`：检查 Node.js 版本、配置、Agent CLI、验证命令和 Git 环境。
- `run`：执行一次有限循环，不启动常驻进程。
- `status`：查看某个循环当前处于 L1 还是 L2。
- `promote`：在报告观察期结束后，由人显式批准进入 L2。

### 项目级具名循环

每个使用方项目通过 `agent-loop.config.mjs` 声明自己的循环。一个项目可以拥有多个相互独立的循环，例如：

- `ci-repair`：处理测试或 lint 失败；
- `typecheck-repair`：处理类型检查失败；
- `build-repair`：处理构建失败。

每个循环拥有独立的状态、锁、报告观察期和运行记录。

### Claude Code 与 Codex 适配

- 可将 Claude Code 或 Codex 配置为主 Agent；
- 可配置另一个 Agent 作为备用；
- 只有认证、限流、网络、超时或 CLI 故障才会切换备用 Agent；
- 修复后验证失败不会切换供应商，而是把新证据反馈给同一个循环继续处理；
- Agent 输出使用结构化格式，并保存会话、用量和原始事件日志。

### L1 报告模式

新循环默认从 L1 开始：

- 运行项目检查并收集日志；
- 以只读权限调用 Agent；
- 只生成诊断报告，不要求 Agent 修改文件；
- 默认至少观察七天；
- 不会自动升级到 L2。

L1 用于验证循环配置是否准确、检查是否稳定、报告是否有用，以及成本是否可以接受。

### L2 隔离修复模式

人工批准后，循环可以进入 L2：

- 要求项目是干净的 Git 仓库；
- 为每次运行创建临时 detached worktree；
- Agent 只在临时 worktree 中修改文件；
- 修改路径必须符合 `allowedPaths`；
- 控制器在 Agent 完成后独立运行全部检查；
- 验证通过后输出 binary patch；
- 不修改主工作区，不提交、不推送、不创建 PR。

### 安全与终止条件

MVP 已实现：

- 无 shell 的参数数组命令执行；
- 检查进程的精简环境变量；
- 允许修改路径白名单；
- 每个循环独立的并发锁；
- 最大迭代次数和总运行时间；
- 两轮 diff 不变时提前停止；
- 主备 Agent 基础设施失败处理；
- 明确、机器可读的终态。

终态包括：

| 状态 | 含义 |
| --- | --- |
| `healthy` | 初始检查已经全部通过，无需调用 Agent |
| `reported` | L1 已生成只读诊断报告 |
| `fixed` | L2 修改已通过全部外部验证 |
| `exhausted` | 达到最大迭代次数或连续没有进展 |
| `budget_exceeded` | 达到本次运行的时间预算 |
| `blocked` | 环境、权限或策略条件不满足，需要人工处理 |
| `infra_failed` | 主 Agent 和备用 Agent 都无法运行 |

## 3. 安装与初始化

当前 MVP 已发布 GitHub Release `v0.1.0`，尚未发布到 npm registry。建议固定版本安装：

```sh
npm install --save-dev github:lucaswangdev/agent-loop#v0.1.0
```

在需要接入循环的项目根目录执行：

```sh
npx agent-loop init
npx agent-loop doctor
```

`init` 会创建：

```text
agent-loop.config.mjs
```

同时把运行状态目录加入 `.gitignore`：

```text
.agent-loop/
```

自动生成的配置只是起点。首次运行前应人工检查：

- `task` 是否准确描述用户目标；
- `checks` 是否真的代表成功；
- `allowedPaths` 是否足够小；
- 时间和迭代预算是否合理；
- 主 Agent 与备用 Agent 是否已完成认证。

## 4. 如何把用户问题设计成循环

一个适合 Agent Loop 的问题通常满足三个条件：

1. 问题会重复出现，人工需要反复观察和提示；
2. Agent 能通过代码、日志或工具采取行动；
3. 存在可以自动运行的成功判据。

可以使用下面的六步模板设计循环。

### 第一步：明确用户目标

目标描述“希望最终成立什么”，而不是提前规定具体代码改法。

例如：

```text
找出测试失败的根因，并实施使测试恢复通过的最小修改。
```

对应配置：

```js
task: "Diagnose failing checks and make the smallest relevant repair."
```

### 第二步：定义可重复采集的证据

将用户提供的主观现象转化为稳定命令：

```js
checks: [
  { name: "test", command: "npm", args: ["test"], timeoutMs: 600000 },
  { name: "lint", command: "npm", args: ["run", "lint"], timeoutMs: 600000 }
]
```

不要把“Agent 看起来觉得修好了”作为证据。优先使用测试、类型检查、构建、静态分析和确定性的业务校验脚本。

### 第三步：限定行动范围

```js
allowedPaths: ["src", "test"]
```

如果用户问题只涉及后端服务，就不要允许 Agent 修改部署、账单或基础设施目录。允许范围越小，报告越容易审查，循环越不容易偏离目标。

### 第四步：设置预算和停止条件

```js
policy: {
  initialLevel: "report",
  reportOnlyDays: 7,
  maxIterations: 3,
  maxRunMs: 1800000,
  maxLogBytes: 65536,
  staleLockMs: 3600000,
  output: "patch"
}
```

预算不是成本优化细节，而是循环正确性的一部分。没有停止条件的循环只是自动化失控。

### 第五步：先运行 L1

```sh
npx agent-loop run ci-repair
```

查看生成的：

```text
.agent-loop/runs/ci-repair/<run-id>/report.md
.agent-loop/runs/ci-repair/<run-id>/run.json
```

重点确认：

- 检查失败是否能稳定重现；
- Agent 是否基于真实日志诊断；
- 报告是否包含可操作建议；
- 是否出现无关文件建议；
- 一次运行的时间和用量是否可接受。

### 第六步：人工批准 L2

报告观察期结束后：

```sh
npx agent-loop promote ci-repair --approved-by "Reviewer Name"
npx agent-loop run ci-repair
```

验证成功时，可以审查：

```text
.agent-loop/runs/ci-repair/<run-id>/change.patch
.agent-loop/runs/ci-repair/<run-id>/report.md
```

再由人决定是否应用 patch：

```sh
git apply .agent-loop/runs/ci-repair/<run-id>/change.patch
```

应用后仍建议在主工作区重新运行项目自己的完整 CI。

## 5. 完整配置示例

```js
export default {
  schemaVersion: 1,
  defaultLoop: "ci-repair",
  providers: {
    primary: "claude",
    fallback: "codex",
    claude: { command: "claude", maxBudgetUsd: 5 },
    codex: { command: "codex" }
  },
  loops: {
    "ci-repair": {
      task: "Diagnose failing checks and make the smallest relevant repair.",
      checks: [
        { name: "test", command: "npm", args: ["test"], timeoutMs: 600000 },
        { name: "lint", command: "npm", args: ["run", "lint"], timeoutMs: 600000 }
      ],
      allowedPaths: ["src", "test"],
      checkEnvAllowlist: [],
      policy: {
        initialLevel: "report",
        reportOnlyDays: 7,
        maxIterations: 3,
        maxRunMs: 1800000,
        maxLogBytes: 65536,
        staleLockMs: 3600000,
        output: "patch"
      }
    }
  }
};
```

## 6. 如何调度

Agent Loop 自己不是守护进程。每次 `run` 都是一次有限执行，应由现有基础设施触发。

cron 示例：

```cron
0 */6 * * * cd /path/to/project && npx agent-loop run ci-repair
```

CI 中也可以直接执行相同命令。凭据应使用 CI 的 secret 管理能力提供，不要写进 `agent-loop.config.mjs`。

## 7. 运行产物与审计

```text
.agent-loop/
├── control/<loop>.json
├── locks/<loop>.lock
└── runs/<loop>/<run-id>/
    ├── run.json
    ├── report.md
    ├── prompt-1.md
    ├── agent-1-*.log
    ├── agent-1-*.events.json
    └── change.patch
```

- `control`：记录 L1/L2 状态和人工批准人；
- `run.json`：机器可读的完整运行结果；
- `report.md`：供人审阅的报告；
- `prompt-*.md`：每轮根据最新证据生成的任务；
- Agent 日志：用于诊断供应商或执行问题；
- `change.patch`：通过外部验证的 L2 修改。

## 8. 已完成的测试

项目目前包含单元测试和 CLI 集成测试，覆盖：

- 配置、命令执行和日志截断；
- Claude/Codex 参数和结构化输出；
- 只有基础设施故障才切换备用 Agent；
- 多循环控制状态和人工升级；
- L1 只读报告；
- L2 worktree 隔离；
- 修改路径越界阻断；
- 相同 diff 提前停止；
- 非 Git 环境阻止 L2；
- npm 打包并安装到独立项目；
- 从安装后的 CLI 执行 `init`；
- CLI L1 与 L2 端到端执行；
- L2 生成 patch 且主工作区保持干净。

开发验证命令：

```sh
npm test
npm run test:integration
npm run lint
npm pack --dry-run
```

## 9. 当前 MVP 边界

当前版本还没有实现：

- npm registry 正式发布；
- GitHub Action 或 reusable workflow；
- 自动提交、推送或创建 PR；
- Docker 执行器；
- 远程状态存储和多仓库控制台；
- Slack、飞书或 GitHub Check Reporter；
- Claude/Codex 之外的 Agent Provider；
- 对 HTTP、浏览器或外部业务指标的专用 verifier 插件。

这些能力不影响本地项目和自托管 CI 使用 MVP，但在组织级、多仓库和不可信代码场景中需要继续建设。

## 10. 判断一个用户问题是否适合使用本项目

适合：

- CI 经常出现可重现的测试失败；
- lint、类型检查或构建问题需要反复修复；
- 同一类维护任务需要在多个项目采用一致策略；
- 希望先观察 Agent 建议，再逐步开放自动修改；
- 需要保留每轮证据、提示、修改和验证结果。

暂不适合：

- 没有明确成功判据的一次性产品设计；
- 必须由用户持续交互才能确定需求的任务；
- 需要直接操作生产基础设施或敏感数据；
- 无法在隔离环境中运行的不可信项目；
- 期望当前版本自动开 PR、自动合并或跨仓库统一治理。

最简单的判断方法是：如果无法写出一个确定性的 `checks` 列表，就应先改善测试和验收标准，而不是急着增加循环次数。
