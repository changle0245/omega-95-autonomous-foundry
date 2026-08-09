export type Surface = "executive" | "foundry" | "reliability";

export type ViewId =
  | "mission-control"
  | "foundry-studio"
  | "agent-mesh"
  | "service-graph"
  | "chaos-lab"
  | "security-center"
  | "release-train"
  | "observability"
  | "audit-replay"
  | "settings";

export type Role = "owner" | "operator" | "developer" | "auditor" | "viewer";
export type Severity = "info" | "low" | "medium" | "high" | "critical";
export type HealthStatus = "healthy" | "degraded" | "contained" | "offline";
export type MissionStatus =
  | "queued"
  | "planning"
  | "building"
  | "verifying"
  | "canary"
  | "complete"
  | "blocked"
  | "recovering"
  | "dead-letter";
export type StepStatus = "pending" | "running" | "retrying" | "complete" | "failed" | "compensated";
export type AgentStatus = "idle" | "working" | "reviewing" | "guarding" | "recovering" | "offline";

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  plan: "sandbox";
  region: string;
  accent: string;
}

export interface AgentDefinition {
  id: string;
  name: string;
  role: string;
  specialty: string;
  status: AgentStatus;
  trustScore: number;
  queueDepth: number;
  completedToday: number;
  model: string;
  capabilities: string[];
  currentTask?: string;
}

export interface ServiceNode {
  id: string;
  name: string;
  kind: "edge" | "api" | "workflow" | "data" | "ai" | "telemetry";
  status: HealthStatus;
  region: string;
  latencyMs: number;
  errorRate: number;
  saturation: number;
  replicas: number;
  dependencies: string[];
  slo: number;
}

export interface MissionStep {
  id: string;
  name: string;
  agentId: string;
  status: StepStatus;
  dependencies: string[];
  attempt: number;
  maxAttempts: number;
  durationMs: number;
  startedAt?: string;
  completedAt?: string;
  evidence: string[];
  output?: string;
  error?: string;
}

export interface Mission {
  id: string;
  tenantId: string;
  title: string;
  objective: string;
  status: MissionStatus;
  risk: Severity;
  progress: number;
  createdAt: string;
  updatedAt: string;
  idempotencyKey: string;
  owner: string;
  branch: string;
  budgetUsd: number;
  spentUsd: number;
  steps: MissionStep[];
  activeAgentIds: string[];
  releaseId?: string;
  policyDecisionId?: string;
}

export interface FoundryEvent {
  id: string;
  sequence: number;
  tenantId: string;
  aggregateId: string;
  type: string;
  actor: string;
  timestamp: string;
  severity: Severity;
  summary: string;
  payload: Record<string, unknown>;
  correlationId: string;
  idempotencyKey?: string;
  previousHash: string;
  hash: string;
}

export interface TraceSpan {
  id: string;
  traceId: string;
  parentId?: string;
  serviceId: string;
  operation: string;
  startedAt: string;
  durationMs: number;
  status: "ok" | "error" | "retry";
  attributes: Record<string, string | number | boolean>;
}

export interface PolicyDecision {
  id: string;
  tenantId: string;
  actor: string;
  role: Role;
  action: string;
  resource: string;
  effect: "allow" | "deny" | "require-approval";
  severity: Severity;
  ruleId: string;
  reasons: string[];
  evaluatedAt: string;
}

export interface ChaosScenario {
  id: string;
  name: string;
  category: "network" | "queue" | "data" | "agent" | "security" | "region";
  severity: Severity;
  description: string;
  targetServiceIds: string[];
  hypothesis: string;
  containment: string;
  recovery: string;
  expectedRtoMs: number;
  blastRadius: string;
}

export interface ChaosRun {
  id: string;
  scenarioId: string;
  tenantId: string;
  status: "running" | "contained" | "recovered" | "failed";
  startedAt: string;
  completedAt?: string;
  recoveryMs: number;
  affectedServiceIds: string[];
  signals: string[];
  actions: string[];
  evidence: string[];
}

export interface Release {
  id: string;
  missionId: string;
  version: string;
  environment: "preview" | "canary" | "production-candidate" | "rolled-back";
  status: "queued" | "validating" | "healthy" | "paused" | "rolled-back";
  trafficPercent: number;
  qualityScore: number;
  errorRate: number;
  latencyP95: number;
  createdAt: string;
  rollbackTarget: string;
  gates: Array<{ id: string; name: string; status: "pass" | "warn" | "fail" }>;
}

export interface SecurityFinding {
  id: string;
  title: string;
  category: "tenant" | "prompt" | "supply-chain" | "secret" | "webhook" | "permission";
  severity: Severity;
  status: "blocked" | "contained" | "accepted";
  evidence: string;
  control: string;
  createdAt: string;
}

export interface TelemetryPoint {
  at: string;
  throughput: number;
  errorRate: number;
  latencyP95: number;
  activeRuns: number;
  queueDepth: number;
}

export interface WorkspaceSettings {
  language: "zh" | "en";
  theme: "dark" | "light";
  density: "comfortable" | "compact";
  reducedMotion: boolean;
  offlineReady: boolean;
  policyStrict: boolean;
  autoHeal: boolean;
}

export interface OmegaState {
  schemaVersion: 1;
  surface: Surface;
  view: ViewId;
  tenantId: string;
  role: Role;
  tenants: Tenant[];
  agents: AgentDefinition[];
  services: ServiceNode[];
  missions: Mission[];
  events: FoundryEvent[];
  traces: TraceSpan[];
  policyDecisions: PolicyDecision[];
  chaosScenarios: ChaosScenario[];
  chaosRuns: ChaosRun[];
  releases: Release[];
  findings: SecurityFinding[];
  telemetry: TelemetryPoint[];
  settings: WorkspaceSettings;
  lastSavedAt: string;
  lastRunId?: string;
}

export interface OrchestrationRequest {
  tenantId: string;
  role: Role;
  title: string;
  objective: string;
  risk: Severity;
  failurePlan?: {
    stepId: string;
    transientAttempts?: number;
    permanent?: boolean;
  };
}

export interface OrchestrationMetrics {
  wallClockMs: number;
  sequentialMs: number;
  parallelismGain: number;
  retries: number;
  policyChecks: number;
  evidenceCount: number;
  estimatedCostUsd: number;
}

export interface OrchestrationResult {
  runId: string;
  mission: Mission;
  events: FoundryEvent[];
  traces: TraceSpan[];
  policyDecisions: PolicyDecision[];
  release?: Release;
  metrics: OrchestrationMetrics;
  duplicateOf?: string;
}

export interface LedgerVerification {
  valid: boolean;
  checked: number;
  chains: number;
  headHashes: string[];
  issues: Array<{ eventId: string; reason: string }>;
}

export interface ChaosResult {
  run: ChaosRun;
  events: FoundryEvent[];
  traces: TraceSpan[];
  services: ServiceNode[];
  policyDecision: PolicyDecision;
  finding?: SecurityFinding;
}

export interface ApiMeta {
  requestId: string;
  generatedAt: string;
  synthetic: true;
  durationMs?: number;
}

export type ApiEnvelope<T> =
  | { ok: true; data: T; meta: ApiMeta }
  | { ok: false; error: { code: string; message: string; details?: unknown }; meta: ApiMeta };
