import { CHAOS_SCENARIOS } from "@/lib/catalog";
import { appendEvent } from "@/lib/event-store";
import { evaluatePolicy } from "@/lib/policy";
import type { ChaosResult, Role, SecurityFinding, ServiceNode } from "@/lib/types";
import { deterministicNumber, isoAt, makeId } from "@/lib/utils";

export interface ChaosRequest {
  tenantId: string;
  role: Role;
  scenarioId: string;
  autoHeal: boolean;
  services: ServiceNode[];
}

export function runChaos(request: ChaosRequest): ChaosResult {
  const scenario = CHAOS_SCENARIOS.find((candidate) => candidate.id === request.scenarioId);
  if (!scenario) throw new Error(`Unknown chaos scenario: ${request.scenarioId}`);
  const runId = makeId("CHS", [request.tenantId, request.role, request.scenarioId, request.autoHeal]);
  const at = `2026-08-09T1${Number.parseInt(runId.slice(-1), 16) % 9}:30:00.000Z`;
  const policyDecision = evaluatePolicy({
    tenantId: request.tenantId,
    resourceTenantId: request.tenantId,
    actor: "chaos-operator",
    role: request.role,
    action: "chaos:run",
    resource: scenario.id,
    risk: scenario.severity,
    at,
  });
  const events: ChaosResult["events"] = [];
  const traces: ChaosResult["traces"] = [];
  let offset = 0;
  const emit = (type: string, summary: string, payload: Record<string, unknown>, severity = scenario.severity) =>
    appendEvent(events, {
      tenantId: request.tenantId,
      aggregateId: runId,
      type,
      actor: "chaos-controller",
      timestamp: isoAt(offset++, at),
      severity,
      summary,
      payload,
      correlationId: runId,
    });

  emit("chaos.requested", `${scenario.name} requested`, { scenarioId: scenario.id, policyDecisionId: policyDecision.id }, "info");
  if (policyDecision.effect !== "allow") {
    emit("chaos.blocked", "Chaos run blocked by policy", { effect: policyDecision.effect }, "high");
    return {
      run: {
        id: runId,
        scenarioId: scenario.id,
        tenantId: request.tenantId,
        status: "failed",
        startedAt: at,
        completedAt: isoAt(offset, at),
        recoveryMs: 0,
        affectedServiceIds: [],
        signals: [policyDecision.reasons[0]],
        actions: ["No fault injected"],
        evidence: events.map((event) => event.id),
      },
      events,
      traces,
      services: request.services.map((service) => ({ ...service })),
      policyDecision,
    };
  }

  const recoveryMs = Math.round(deterministicNumber([runId, "recovery"], scenario.expectedRtoMs * 0.35, scenario.expectedRtoMs * 0.88));
  emit("chaos.injected", `Fault injected into ${scenario.targetServiceIds.length} modeled services`, { targets: scenario.targetServiceIds, blastRadius: scenario.blastRadius });
  const degraded = request.services.map((service) => scenario.targetServiceIds.includes(service.id)
    ? { ...service, status: "degraded" as const, latencyMs: service.latencyMs * 4, errorRate: Math.min(0.25, service.errorRate + 0.08) }
    : { ...service });
  for (const serviceId of scenario.targetServiceIds) {
    traces.push({
      id: makeId("SPAN", [runId, serviceId]),
      traceId: makeId("TRACE", runId),
      serviceId,
      operation: `chaos.${scenario.id}`,
      startedAt: isoAt(1, at),
      durationMs: recoveryMs,
      status: "error",
      attributes: { synthetic: true, scenario: scenario.id, contained: true },
    });
  }
  emit("chaos.contained", scenario.containment, { status: "contained", recoveryBudgetMs: scenario.expectedRtoMs }, "medium");
  const recovered = request.autoHeal
    ? degraded.map((service) => scenario.targetServiceIds.includes(service.id) ? { ...service, status: "healthy" as const, latencyMs: Math.round(service.latencyMs / 4), errorRate: Math.max(0, service.errorRate - 0.08) } : service)
    : degraded.map((service) => scenario.targetServiceIds.includes(service.id) ? { ...service, status: "contained" as const } : service);
  if (request.autoHeal) emit("chaos.recovered", scenario.recovery, { status: "recovered", recoveryMs }, "info");
  else emit("chaos.awaiting-recovery", "Auto-heal is disabled; fault remains contained for inspection.", { status: "contained", recoveryMs: 0 }, "medium");

  let finding: SecurityFinding | undefined;
  if (scenario.category === "security") {
    finding = {
      id: makeId("FND", runId),
      title: scenario.id === "prompt-injection" ? "Prompt injection quarantined" : "Privilege escalation blocked",
      category: scenario.id === "prompt-injection" ? "prompt" : "permission",
      severity: scenario.severity,
      status: "contained",
      evidence: events.at(-1)!.id,
      control: scenario.containment,
      createdAt: events.at(-1)!.timestamp,
    };
  }

  return {
    run: {
      id: runId,
      scenarioId: scenario.id,
      tenantId: request.tenantId,
      status: request.autoHeal ? "recovered" : "contained",
      startedAt: at,
      completedAt: isoAt(offset, at),
      recoveryMs: request.autoHeal ? recoveryMs : 0,
      affectedServiceIds: scenario.targetServiceIds,
      signals: ["SLO burn alert fired", "Trace anomaly correlated", "Hash chain remained valid"],
      actions: [scenario.containment, request.autoHeal ? scenario.recovery : "Await operator recovery decision"],
      evidence: [...events.map((event) => event.id), ...traces.map((trace) => trace.id)],
    },
    events,
    traces,
    services: recovered,
    policyDecision,
    ...(finding ? { finding } : {}),
  };
}
