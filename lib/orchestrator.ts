import { executeStepAttempt, initialMissionSteps, MISSION_GRAPH } from "@/lib/agents";
import { appendEvent } from "@/lib/event-store";
import { evaluatePolicy } from "@/lib/policy";
import type {
  FoundryEvent,
  Mission,
  MissionStatus,
  OrchestrationRequest,
  OrchestrationResult,
  PolicyDecision,
  Release,
  TraceSpan,
} from "@/lib/types";
import { clamp, deterministicNumber, isoAt, makeId, safeText, stableHash } from "@/lib/utils";

function missionPhase(stepId: string): MissionStatus {
  if (["intent-contract", "system-design"].includes(stepId)) return "planning";
  if (["experience-build", "platform-build", "event-model"].includes(stepId)) return "building";
  if (["verification", "security-gate"].includes(stepId)) return "verifying";
  return "canary";
}

function createRelease(mission: Mission, runId: string): Release {
  const errorRate = deterministicNumber([runId, "error"], 0.0002, 0.0022);
  const latencyP95 = Math.round(deterministicNumber([runId, "p95"], 91, 188));
  return {
    id: makeId("REL", runId),
    missionId: mission.id,
    version: `v9.5.${Number.parseInt(stableHash(runId).slice(0, 3), 16) % 1000}`,
    environment: "production-candidate",
    status: "healthy",
    trafficPercent: 10,
    qualityScore: Number(deterministicNumber([runId, "quality"], 96.2, 99.7).toFixed(1)),
    errorRate,
    latencyP95,
    createdAt: mission.updatedAt,
    rollbackTarget: "v9.4.0-synthetic",
    gates: [
      { id: "tests", name: "Automated verification", status: "pass" },
      { id: "security", name: "Security policy", status: "pass" },
      { id: "slo", name: "Canary SLO", status: errorRate < 0.002 && latencyP95 < 200 ? "pass" : "warn" },
      { id: "authority", name: "Production authority", status: "warn" },
    ],
  };
}

export function orchestrateMission(rawRequest: OrchestrationRequest): OrchestrationResult {
  const request: OrchestrationRequest = {
    ...rawRequest,
    title: safeText(rawRequest.title, 80),
    objective: safeText(rawRequest.objective, 600),
  };
  const idempotencyKey = stableHash(request);
  const runId = makeId("RUN", idempotencyKey);
  const missionId = makeId("MSN", [request.tenantId, idempotencyKey]);
  const correlationId = runId;
  const base = `2026-08-09T${String(10 + (Number.parseInt(idempotencyKey.slice(0, 2), 16) % 8)).padStart(2, "0")}:00:00.000Z`;
  const events: FoundryEvent[] = [];
  const traces: TraceSpan[] = [];
  const policyDecisions: PolicyDecision[] = [];
  const steps = initialMissionSteps(runId);
  let eventOffset = 0;
  const emit = (type: string, summary: string, payload: Record<string, unknown>, severity: FoundryEvent["severity"] = "info") =>
    appendEvent(events, {
      tenantId: request.tenantId,
      aggregateId: missionId,
      type,
      actor: "omega-orchestrator",
      timestamp: isoAt(eventOffset++, base),
      severity,
      summary,
      payload,
      correlationId,
      idempotencyKey,
    });

  emit("mission.requested", `Mission queued: ${request.title}`, { missionStatus: "queued", risk: request.risk });
  const runPolicy = evaluatePolicy({
    tenantId: request.tenantId,
    resourceTenantId: request.tenantId,
    actor: "workspace-user",
    role: request.role,
    action: "mission:run",
    resource: missionId,
    risk: request.risk,
    content: request.objective,
    at: isoAt(eventOffset++, base),
  });
  policyDecisions.push(runPolicy);
  emit("policy.evaluated", `${runPolicy.ruleId}: ${runPolicy.effect}`, { decisionId: runPolicy.id, effect: runPolicy.effect }, runPolicy.effect === "allow" ? "info" : "high");

  const createdAt = events[0].timestamp;
  if (runPolicy.effect !== "allow") {
    emit("mission.blocked", "Mission stopped at the policy boundary", { missionStatus: "blocked", decisionId: runPolicy.id }, "high");
    const mission: Mission = {
      id: missionId,
      tenantId: request.tenantId,
      title: request.title,
      objective: request.objective,
      status: "blocked",
      risk: request.risk,
      progress: 0,
      createdAt,
      updatedAt: events.at(-1)!.timestamp,
      idempotencyKey,
      owner: "workspace-user",
      branch: `mission/${missionId.toLowerCase()}`,
      budgetUsd: 4,
      spentUsd: 0,
      steps,
      activeAgentIds: [],
      policyDecisionId: runPolicy.id,
    };
    return {
      runId,
      mission,
      events,
      traces,
      policyDecisions,
      metrics: { wallClockMs: 0, sequentialMs: 0, parallelismGain: 1, retries: 0, policyChecks: 1, evidenceCount: events.length, estimatedCostUsd: 0 },
    };
  }

  const finishAt = new Map<string, number>();
  let sequentialMs = 0;
  let retries = 0;
  let failedStepId: string | undefined;

  for (const blueprint of MISSION_GRAPH) {
    const step = steps.find((candidate) => candidate.id === blueprint.id)!;
    const failedDependency = blueprint.dependencies.some((dependency) => {
      const parent = steps.find((candidate) => candidate.id === dependency);
      return parent?.status === "failed" || parent?.status === "compensated";
    });
    if (failedDependency) {
      step.status = "compensated";
      step.error = "Skipped after upstream permanent failure; no side effect committed.";
      step.evidence.push(`compensation:${makeId("CMP", [runId, step.id])}`);
      emit("step.compensated", `${step.name} safely skipped`, { stepId: step.id, stepStatus: step.status, missionStatus: "recovering" }, "medium");
      continue;
    }

    const dependencyFinish = Math.max(0, ...blueprint.dependencies.map((dependency) => finishAt.get(dependency) ?? 0));
    let elapsedForStep = 0;
    step.status = "running";
    step.startedAt = isoAt(Math.round(dependencyFinish / 60_000), base);
    emit("step.started", `${step.name} started`, { stepId: step.id, stepStatus: "running", missionStatus: missionPhase(step.id), dependencies: step.dependencies });

    for (let attempt = 1; attempt <= step.maxAttempts; attempt += 1) {
      step.attempt = attempt;
      const result = executeStepAttempt(runId, blueprint, attempt, request);
      step.durationMs += result.durationMs;
      elapsedForStep += result.durationMs;
      sequentialMs += result.durationMs;
      step.evidence.push(...result.evidence);
      traces.push({
        id: makeId("SPAN", [runId, step.id, attempt]),
        traceId: makeId("TRACE", runId),
        serviceId: blueprint.agentId,
        operation: blueprint.operation,
        startedAt: isoAt(Math.round((dependencyFinish + elapsedForStep - result.durationMs) / 60_000), base),
        durationMs: result.durationMs,
        status: result.ok ? "ok" : result.transient ? "retry" : "error",
        attributes: { missionId, stepId: step.id, attempt, synthetic: true },
      });

      if (result.ok) {
        step.status = "complete";
        step.output = result.output;
        step.error = undefined;
        emit("step.completed", `${step.name} completed`, { stepId: step.id, stepStatus: "complete", missionStatus: missionPhase(step.id), attempt, evidence: result.evidence });
        break;
      }

      step.error = result.error;
      if (result.transient && attempt < step.maxAttempts) {
        retries += 1;
        step.status = "retrying";
        emit("step.retrying", `${step.name} scheduled a bounded retry`, { stepId: step.id, stepStatus: "retrying", missionStatus: "recovering", attempt }, "medium");
        continue;
      }

      if (request.failurePlan?.permanent && attempt < step.maxAttempts) {
        retries += 1;
        step.status = "retrying";
        emit("step.retrying", `${step.name} failed; retry budget remains`, { stepId: step.id, stepStatus: "retrying", missionStatus: "recovering", attempt }, "high");
        continue;
      }

      step.status = "failed";
      failedStepId = step.id;
      emit("step.dead-lettered", `${step.name} exhausted its retry budget`, { stepId: step.id, stepStatus: "failed", missionStatus: "dead-letter", attempt }, "critical");
      break;
    }
    step.completedAt = isoAt(Math.round((dependencyFinish + elapsedForStep) / 60_000), base);
    finishAt.set(step.id, dependencyFinish + elapsedForStep);
  }

  const wallClockMs = Math.max(0, ...finishAt.values());
  const missionStatus: MissionStatus = failedStepId ? "dead-letter" : "complete";
  emit(
    failedStepId ? "mission.dead-lettered" : "mission.completed",
    failedStepId ? `Mission contained after ${failedStepId} failed` : "Mission completed all autonomous gates",
    { missionStatus, failedStepId, wallClockMs },
    failedStepId ? "critical" : "info",
  );

  const spentUsd = Number((sequentialMs * 0.0000024).toFixed(3));
  const mission: Mission = {
    id: missionId,
    tenantId: request.tenantId,
    title: request.title,
    objective: request.objective,
    status: missionStatus,
    risk: request.risk,
    progress: failedStepId ? 45 : 100,
    createdAt,
    updatedAt: events.at(-1)!.timestamp,
    idempotencyKey,
    owner: "workspace-user",
    branch: `mission/${missionId.toLowerCase()}`,
    budgetUsd: 4,
    spentUsd,
    steps,
    activeAgentIds: failedStepId ? [steps.find((step) => step.id === failedStepId)!.agentId] : [],
    policyDecisionId: runPolicy.id,
  };
  const release = failedStepId ? undefined : createRelease(mission, runId);
  if (release) {
    mission.releaseId = release.id;
    emit("release.canary-healthy", `${release.version} passed the synthetic canary`, { releaseId: release.id, missionStatus: "complete", trafficPercent: release.trafficPercent });
    mission.updatedAt = events.at(-1)!.timestamp;
  }

  return {
    runId,
    mission,
    events,
    traces,
    policyDecisions,
    release,
    metrics: {
      wallClockMs,
      sequentialMs,
      parallelismGain: Number(clamp(sequentialMs / Math.max(wallClockMs, 1), 1, 8).toFixed(2)),
      retries,
      policyChecks: policyDecisions.length,
      evidenceCount: events.length + traces.length + steps.reduce((total, step) => total + step.evidence.length, 0),
      estimatedCostUsd: spentUsd,
    },
  };
}
