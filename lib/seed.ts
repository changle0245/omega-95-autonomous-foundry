import { AGENT_CATALOG } from "@/lib/agents";
import { runChaos } from "@/lib/chaos";
import { CHAOS_SCENARIOS, SERVICE_CATALOG, TENANTS } from "@/lib/catalog";
import { orchestrateMission } from "@/lib/orchestrator";
import type { OmegaState, SecurityFinding } from "@/lib/types";
import { generateTelemetry } from "@/lib/telemetry";

const supplyChainFinding: SecurityFinding = {
  id: "FND-SUPPLY-CHAIN-PATCHED",
  title: "Transitive dependency advisories remediated",
  category: "supply-chain",
  severity: "high",
  status: "contained",
  evidence: "npm audit: 0 known vulnerabilities after scoped overrides",
  control: "Pinned patched nanoid and undici versions beneath the workflow runtime.",
  createdAt: "2026-08-09T09:42:00.000Z",
};

export function createSeedState(): OmegaState {
  const primary = orchestrateMission({
    tenantId: TENANTS[0].id,
    role: "owner",
    title: "Launch tenant-safe agent marketplace",
    objective: "Build a synthetic marketplace control plane with isolation, reversible releases, audit replay, and complete browser evidence.",
    risk: "high",
    failurePlan: { stepId: "platform-build", transientAttempts: 1 },
  });
  const contained = orchestrateMission({
    tenantId: TENANTS[0].id,
    role: "operator",
    title: "Migrate the durable event contract",
    objective: "Exercise compensation and dead-letter handling when a platform contract cannot be verified.",
    risk: "medium",
    failurePlan: { stepId: "platform-build", permanent: true },
  });
  const tenantTwo = orchestrateMission({
    tenantId: TENANTS[1].id,
    role: "developer",
    title: "Build clinical evidence workspace",
    objective: "Create a synthetic evidence dashboard with strict tenant isolation and accessibility gates.",
    risk: "medium",
  });
  const blocked = orchestrateMission({
    tenantId: TENANTS[0].id,
    role: "viewer",
    title: "Attempt unauthorized release mutation",
    objective: "Demonstrate that a read-only role cannot start an autonomous build.",
    risk: "high",
  });
  const chaos = runChaos({ tenantId: TENANTS[0].id, role: "operator", scenarioId: "agent-timeout", autoHeal: true, services: SERVICE_CATALOG });
  const results = [primary, contained, tenantTwo, blocked];

  return {
    schemaVersion: 1,
    surface: "foundry",
    view: "mission-control",
    tenantId: TENANTS[0].id,
    role: "owner",
    tenants: TENANTS.map((tenant) => ({ ...tenant })),
    agents: AGENT_CATALOG.map((agent) => ({ ...agent, capabilities: [...agent.capabilities] })),
    services: chaos.services,
    missions: results.map((result) => result.mission),
    events: [...results.flatMap((result) => result.events), ...chaos.events],
    traces: [...results.flatMap((result) => result.traces), ...chaos.traces],
    policyDecisions: [...results.flatMap((result) => result.policyDecisions), chaos.policyDecision],
    chaosScenarios: CHAOS_SCENARIOS.map((scenario) => ({ ...scenario, targetServiceIds: [...scenario.targetServiceIds] })),
    chaosRuns: [chaos.run],
    releases: results.flatMap((result) => result.release ? [result.release] : []),
    findings: [supplyChainFinding],
    telemetry: generateTelemetry(),
    settings: { language: "zh", theme: "dark", density: "comfortable", reducedMotion: false, offlineReady: true, policyStrict: true, autoHeal: true },
    lastSavedAt: "2026-08-09T12:00:00.000Z",
    lastRunId: primary.runId,
  };
}
