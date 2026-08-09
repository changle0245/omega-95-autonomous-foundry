import type { AgentDefinition, MissionStep, OrchestrationRequest } from "@/lib/types";
import { deterministicNumber, makeId } from "@/lib/utils";

export interface StepBlueprint {
  id: string;
  name: string;
  agentId: string;
  dependencies: string[];
  operation: string;
}

export const AGENT_CATALOG: AgentDefinition[] = [
  {
    id: "agent-product",
    name: "Mira",
    role: "Product intelligence",
    specialty: "Intent decomposition & acceptance contracts",
    status: "idle",
    trustScore: 98.2,
    queueDepth: 1,
    completedToday: 24,
    model: "Codex / deterministic simulator",
    capabilities: ["requirements", "risk framing", "acceptance tests"],
  },
  {
    id: "agent-architect",
    name: "Atlas",
    role: "Systems architect",
    specialty: "Bounded-context and dependency design",
    status: "reviewing",
    trustScore: 97.7,
    queueDepth: 2,
    completedToday: 18,
    model: "Codex / deterministic simulator",
    capabilities: ["architecture", "threat modeling", "capacity design"],
  },
  {
    id: "agent-frontend",
    name: "Iris",
    role: "Experience engineer",
    specialty: "Accessible responsive interfaces",
    status: "working",
    trustScore: 96.9,
    queueDepth: 3,
    completedToday: 31,
    model: "Codex / deterministic simulator",
    capabilities: ["React", "accessibility", "browser verification"],
  },
  {
    id: "agent-backend",
    name: "Turing",
    role: "Platform engineer",
    specialty: "Typed APIs and idempotent services",
    status: "working",
    trustScore: 98.5,
    queueDepth: 2,
    completedToday: 28,
    model: "Codex / deterministic simulator",
    capabilities: ["API design", "idempotency", "rate controls"],
  },
  {
    id: "agent-data",
    name: "Ada",
    role: "Data engineer",
    specialty: "Event schemas and deterministic replay",
    status: "working",
    trustScore: 99.1,
    queueDepth: 1,
    completedToday: 22,
    model: "Codex / deterministic simulator",
    capabilities: ["event sourcing", "migration", "integrity checks"],
  },
  {
    id: "agent-qa",
    name: "Sagan",
    role: "Verification lead",
    specialty: "Risk-based test orchestration",
    status: "reviewing",
    trustScore: 98.8,
    queueDepth: 4,
    completedToday: 36,
    model: "Codex / deterministic simulator",
    capabilities: ["unit tests", "E2E", "property checks"],
  },
  {
    id: "agent-security",
    name: "Nyx",
    role: "Security guardian",
    specialty: "Policy, tenant isolation, and supply chain",
    status: "guarding",
    trustScore: 99.4,
    queueDepth: 0,
    completedToday: 43,
    model: "Codex / deterministic simulator",
    capabilities: ["RBAC", "prompt defense", "dependency audit"],
  },
  {
    id: "agent-sre",
    name: "Nova",
    role: "Reliability engineer",
    specialty: "Canaries, chaos, rollback, and recovery",
    status: "recovering",
    trustScore: 98.9,
    queueDepth: 1,
    completedToday: 27,
    model: "Codex / deterministic simulator",
    capabilities: ["SLO", "chaos", "release safety"],
  },
];

export const MISSION_GRAPH: StepBlueprint[] = [
  { id: "intent-contract", name: "Compile intent contract", agentId: "agent-product", dependencies: [], operation: "product.compile" },
  { id: "system-design", name: "Design bounded architecture", agentId: "agent-architect", dependencies: ["intent-contract"], operation: "architecture.design" },
  { id: "experience-build", name: "Build adaptive experience", agentId: "agent-frontend", dependencies: ["system-design"], operation: "frontend.build" },
  { id: "platform-build", name: "Build idempotent platform", agentId: "agent-backend", dependencies: ["system-design"], operation: "backend.build" },
  { id: "event-model", name: "Build replayable event model", agentId: "agent-data", dependencies: ["system-design"], operation: "data.model" },
  { id: "verification", name: "Run full-story verification", agentId: "agent-qa", dependencies: ["experience-build", "platform-build", "event-model"], operation: "qa.verify" },
  { id: "security-gate", name: "Enforce security gate", agentId: "agent-security", dependencies: ["experience-build", "platform-build", "event-model"], operation: "security.gate" },
  { id: "canary-release", name: "Stage autonomous canary", agentId: "agent-sre", dependencies: ["verification", "security-gate"], operation: "sre.canary" },
];

const outputs: Record<string, string> = {
  "intent-contract": "Acceptance contract compiled: scope, risks, and reversible delivery gates are explicit.",
  "system-design": "Architecture graph emitted with tenant, trust, failure, and rollback boundaries.",
  "experience-build": "Responsive control plane assembled with keyboard, mobile, empty, error, and offline states.",
  "platform-build": "Typed API surface built with validation, request correlation, idempotency, and safe envelopes.",
  "event-model": "Append-only hash chain, schema versioning, and deterministic replay model verified.",
  verification: "Unit, integration, API, responsive, accessibility, and failure-path evidence collected.",
  "security-gate": "RBAC, tenant isolation, prompt injection, CSP, secrets, and dependency controls passed.",
  "canary-release": "Synthetic canary held inside latency and error budgets with rollback armed.",
};

export interface StepAttemptResult {
  ok: boolean;
  transient: boolean;
  durationMs: number;
  output?: string;
  error?: string;
  evidence: string[];
}

export function initialMissionSteps(runId: string): MissionStep[] {
  const steps: MissionStep[] = MISSION_GRAPH.map((blueprint) => ({
    id: blueprint.id,
    name: blueprint.name,
    agentId: blueprint.agentId,
    status: "pending",
    dependencies: blueprint.dependencies,
    attempt: 0,
    maxAttempts: 3,
    durationMs: 0,
    evidence: [],
    output: undefined,
    error: undefined,
  }));
  return steps.map((step) => ({ ...step, evidence: [`graph:${makeId("NODE", [runId, step.id])}`] }));
}

export function executeStepAttempt(
  runId: string,
  blueprint: StepBlueprint,
  attempt: number,
  request: OrchestrationRequest,
): StepAttemptResult {
  const durationMs = Math.round(deterministicNumber([runId, blueprint.id, attempt], 620, 2_800));
  const planned = request.failurePlan?.stepId === blueprint.id;
  const transientAttempts = request.failurePlan?.transientAttempts ?? 0;
  const permanent = request.failurePlan?.permanent ?? false;
  const shouldFail = planned && (permanent || attempt <= transientAttempts);
  const transient = shouldFail && !permanent;
  const evidence = [
    `trace:${makeId("SPAN", [runId, blueprint.id, attempt])}`,
    `artifact:${makeId("ART", [runId, blueprint.operation])}`,
  ];

  if (shouldFail) {
    return {
      ok: false,
      transient,
      durationMs,
      error: permanent ? "Deterministic contract violation; retries exhausted." : "Transient dependency timeout; safe retry scheduled.",
      evidence,
    };
  }

  return { ok: true, transient: false, durationMs, output: outputs[blueprint.id], evidence };
}

export function deriveAgentRuntime(missions: Array<{ activeAgentIds: string[]; status: string }>) {
  return AGENT_CATALOG.map((agent) => {
    const active = missions.some((mission) => mission.activeAgentIds.includes(agent.id) && !["complete", "blocked", "dead-letter"].includes(mission.status));
    return { ...agent, status: active ? "working" as const : agent.status };
  });
}
