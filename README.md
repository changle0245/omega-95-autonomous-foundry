# OMEGA 9.5 — Autonomous Software Foundry

[![Quality Gate](https://github.com/changle0245/omega-95-autonomous-foundry/actions/workflows/quality.yml/badge.svg)](https://github.com/changle0245/omega-95-autonomous-foundry/actions/workflows/quality.yml)

一个公开、无需登录、生产形态但只使用合成数据的自治软件工厂实验。它把项目意图编译成验收契约，经由 8 个专业角色组成的任务图执行，并展示策略判定、重试、补偿、死信、金丝雀、混沌恢复、可观测性与可验证审计证据。

> 这是 Level 9.5 能力验证，不是生产系统。真实身份、账单、组织数据、跨区域基础设施、监管认证与生产写入均不在本项目范围内。

## 能力面

- 10 个完整工作台视图：任务控制、工厂工作室、智能体网格、服务拓扑、混沌实验室、安全中心、发布列车、可观测性、审计回放、设置。
- 8 个专业角色与有向任务图，支持并行阶段、重试预算、补偿和死信收敛。
- Vercel Workflow DevKit 的真实持久工作流端点，包含 4 类 step、并行 fan-out 和状态查询。
- RBAC、租户边界、风险分级、提示注入拦截和策略证据。
- 哈希链事件账本、篡改检测、确定性回放和幂等键。
- 8 类合成故障：延迟、重复投递、缓存污染、智能体超时、权限提升、只读账本、区域丢失、提示注入。
- 可逆金丝雀与回滚模型、结构化遥测、请求关联 ID、安全响应头和 PWA 离线壳。
- 104 个单元/API 测试与 20 条桌面/移动端 E2E 旅程。

## 快速开始

需要 Node.js 22。

```bash
npm ci
npm run dev
```

打开 `http://127.0.0.1:3000`。完整质量门禁：

```bash
npm run check:full
npm audit --audit-level=high
```

## API

| 路由 | 方法 | 作用 |
|---|---|---|
| `/api/health` | GET | 运行时、工作流、存储和真实性边界 |
| `/api/orchestrate` | POST | 执行确定性多智能体任务图 |
| `/api/workflows/mission` | POST/GET | 启动并查询真实持久工作流 |
| `/api/chaos` | POST | 注入、收敛和恢复合成故障 |
| `/api/policy` | POST | RBAC、租户和输入策略判定 |
| `/api/events` | POST | 验证事件哈希链完整性 |
| `/api/telemetry` | GET | 获取结构化遥测窗口 |

所有动态 API 都返回带 `requestId`、`generatedAt` 和 `synthetic` 标记的统一信封。输入由 Zod 验证；普通请求体限制为 16 KiB，审计账本限制为 256 KiB。

## 工程资料

- [架构](docs/ARCHITECTURE.md)
- [威胁模型](docs/THREAT-MODEL.md)
- [混沌矩阵](docs/CHAOS-MATRIX.md)
- [测试矩阵](docs/TEST-MATRIX.md)
- [运行手册](docs/RUNBOOK.md)
- [交付报告](docs/DELIVERY-REPORT.md)
- [安全策略](SECURITY.md)

## 数据与真实性边界

界面中的租户、身份、服务、指标、成本、SLO、事件和发布均为确定性合成数据。浏览器工作区通过带版本的本地 journal 保存；Vercel Workflow 的运行状态由其运行时独立持久化。项目不会声称拥有真实多区域、真实数据库复制、真实生产授权或合规认证。

## 发布

Vercel 可从源码直接构建；无需环境变量即可运行公开实验。任何接入真实数据库、身份系统、邮件、支付或生产域名的后续版本，都应先完成权限、密钥、数据保留和回滚设计。
