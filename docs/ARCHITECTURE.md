# Architecture

## System shape

```mermaid
flowchart LR
  U["Public browser / operator"] --> UI["Next.js 16 control plane"]
  UI --> API["Typed route handlers"]
  API --> PE["Policy engine"]
  API --> OR["Deterministic orchestrator"]
  API --> WDK["Vercel Workflow WDK"]
  OR --> AG["8-role agent task graph"]
  OR --> EL["Hash-linked event ledger"]
  OR --> TR["Trace and release evidence"]
  WDK --> ST["Durable step execution"]
  UI --> BJ["Versioned browser journal"]
  BJ --> RP["Replay and tamper verification"]
  API --> LOG["Structured runtime logs"]
```

The project deliberately separates two execution planes:

1. The deterministic plane powers repeatable demonstrations and tests. Given the same request, it derives stable IDs, timing, evidence, policy decisions and failure outcomes.
2. The durable plane uses the Workflow DevKit to start a real workflow run, fan out independent build steps, checkpoint boundaries and expose run status.

## Mission graph

```mermaid
flowchart TD
  I["Intent contract"] --> A["System design"]
  A --> X["Experience build"]
  A --> P["Platform build"]
  A --> D["Event model"]
  X --> V["Verification"]
  P --> V
  D --> V
  V --> S["Security gate"]
  S --> C["Synthetic canary"]
```

Each step has a named owner, dependencies, bounded attempts, deterministic evidence and trace spans. Transient faults retry; permanent faults stop side effects, compensate dependent work and end in a dead-letter state.

## Core modules

| Module | Responsibility |
|---|---|
| `lib/orchestrator.ts` | Mission lifecycle, DAG scheduling, retries, compensation and release evidence |
| `lib/agents.ts` | Eight specialist definitions and executable step blueprints |
| `lib/policy.ts` | Role, tenant, risk and prompt-injection decisions |
| `lib/event-store.ts` | Append-only hash chain, verification and replay |
| `lib/chaos.ts` | Fault injection model, containment, recovery and findings |
| `workflows/mission.ts` | Durable Workflow WDK graph and step retry budgets |
| `lib/reducer.ts` | Client state transitions and imported-state validation |
| `lib/storage.ts` | Versioned browser journal and migration-safe hydration |

## Data ownership

- Server route handlers are stateless for deterministic simulations.
- Workspace state is synthetic and stored in the browser, namespaced and schema-versioned.
- Workflow run state is independently durable in the Workflow runtime.
- No secret, account, payment, medical, legal, or customer data is accepted by design.

## Deployment model

Next.js builds UI and route handlers as one Vercel project. `withWorkflow` generates the well-known workflow endpoints at build time. CI repeats lint, type checking, tests, production build, browser journeys and dependency audit before changes are considered healthy.
