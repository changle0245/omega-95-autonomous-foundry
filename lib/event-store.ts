import type { FoundryEvent, LedgerVerification, Mission, MissionStatus, Severity, StepStatus } from "@/lib/types";
import { makeId, stableHash, stableStringify } from "@/lib/utils";

export const GENESIS_HASH = "00000000";

export interface EventDraft {
  tenantId: string;
  aggregateId: string;
  type: string;
  actor: string;
  timestamp: string;
  severity?: Severity;
  summary: string;
  payload?: Record<string, unknown>;
  correlationId: string;
  idempotencyKey?: string;
}

function eventHash(event: Omit<FoundryEvent, "hash">) {
  return stableHash(stableStringify(event));
}

export function appendEvent(events: FoundryEvent[], draft: EventDraft): FoundryEvent {
  const chain = events.filter((event) => event.correlationId === draft.correlationId);
  const previousHash = chain.at(-1)?.hash ?? GENESIS_HASH;
  const sequence = chain.length + 1;
  const unsigned: Omit<FoundryEvent, "hash"> = {
    id: makeId("EVT", [draft.correlationId, sequence, draft.type, draft.timestamp]),
    sequence,
    tenantId: draft.tenantId,
    aggregateId: draft.aggregateId,
    type: draft.type,
    actor: draft.actor,
    timestamp: draft.timestamp,
    severity: draft.severity ?? "info",
    summary: draft.summary,
    payload: JSON.parse(stableStringify(draft.payload ?? {})) as Record<string, unknown>,
    correlationId: draft.correlationId,
    ...(draft.idempotencyKey ? { idempotencyKey: draft.idempotencyKey } : {}),
    previousHash,
  };
  const event: FoundryEvent = { ...unsigned, hash: eventHash(unsigned) };
  events.push(event);
  return event;
}

export function verifyLedger(events: FoundryEvent[]): LedgerVerification {
  const issues: LedgerVerification["issues"] = [];
  const grouped = new Map<string, FoundryEvent[]>();

  for (const event of events) {
    const chain = grouped.get(event.correlationId) ?? [];
    chain.push(event);
    grouped.set(event.correlationId, chain);
  }

  const headHashes: string[] = [];
  for (const chain of grouped.values()) {
    const sorted = [...chain].sort((a, b) => a.sequence - b.sequence);
    let previousHash = GENESIS_HASH;
    sorted.forEach((event, index) => {
      if (event.sequence !== index + 1) {
        issues.push({ eventId: event.id, reason: `Expected sequence ${index + 1}, received ${event.sequence}` });
      }
      if (event.previousHash !== previousHash) {
        issues.push({ eventId: event.id, reason: "Previous hash does not match chain head" });
      }
      const { hash, ...unsigned } = event;
      if (eventHash(unsigned) !== hash) {
        issues.push({ eventId: event.id, reason: "Event payload hash is invalid" });
      }
      previousHash = hash;
    });
    if (sorted.length > 0) headHashes.push(sorted.at(-1)!.hash);
  }

  return {
    valid: issues.length === 0,
    checked: events.length,
    chains: grouped.size,
    headHashes,
    issues,
  };
}

export interface ReplayedMission {
  missionId: string;
  status: MissionStatus;
  progress: number;
  stepStatuses: Record<string, StepStatus>;
  appliedEvents: number;
}

const statusProgress: Record<MissionStatus, number> = {
  queued: 0,
  planning: 10,
  building: 35,
  verifying: 70,
  canary: 90,
  complete: 100,
  blocked: 0,
  recovering: 65,
  "dead-letter": 45,
};

export function replayMission(mission: Pick<Mission, "id" | "status" | "steps">, events: FoundryEvent[]): ReplayedMission {
  const relevant = events
    .filter((event) => event.aggregateId === mission.id)
    .sort((a, b) => a.sequence - b.sequence);
  let status: MissionStatus = "queued";
  const stepStatuses = Object.fromEntries(mission.steps.map((step) => [step.id, "pending" as StepStatus]));

  for (const event of relevant) {
    const nextMissionStatus = event.payload.missionStatus;
    if (typeof nextMissionStatus === "string" && nextMissionStatus in statusProgress) {
      status = nextMissionStatus as MissionStatus;
    }
    const stepId = event.payload.stepId;
    const stepStatus = event.payload.stepStatus;
    if (typeof stepId === "string" && typeof stepStatus === "string" && stepId in stepStatuses) {
      stepStatuses[stepId] = stepStatus as StepStatus;
    }
  }

  if (relevant.length === 0) status = mission.status;
  return {
    missionId: mission.id,
    status,
    progress: statusProgress[status],
    stepStatuses,
    appliedEvents: relevant.length,
  };
}
