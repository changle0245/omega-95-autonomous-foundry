import { describe, expect, it } from "vitest";
import { appendEvent, GENESIS_HASH, replayMission, verifyLedger } from "@/lib/event-store";
import { orchestrateMission } from "@/lib/orchestrator";
import type { FoundryEvent } from "@/lib/types";

function draft(sequence: number, correlationId = "RUN-A") {
  return { tenantId: "tenant-a", aggregateId: "mission-a", type: `event.${sequence}`, actor: "test", timestamp: `2026-08-09T00:0${sequence}:00.000Z`, summary: `event ${sequence}`, payload: { sequence }, correlationId };
}

describe("tamper-evident event ledger", () => {
  it("starts at the genesis hash", () => { const events: FoundryEvent[] = []; expect(appendEvent(events, draft(1)).previousHash).toBe(GENESIS_HASH); });
  it("increments sequence numbers", () => { const events: FoundryEvent[] = []; appendEvent(events, draft(1)); expect(appendEvent(events, draft(2)).sequence).toBe(2); });
  it("links each event to the previous hash", () => { const events: FoundryEvent[] = []; const first = appendEvent(events, draft(1)); expect(appendEvent(events, draft(2)).previousHash).toBe(first.hash); });
  it("separates correlation chains", () => { const events: FoundryEvent[] = []; appendEvent(events, draft(1, "A")); expect(appendEvent(events, draft(1, "B")).sequence).toBe(1); });
  it("verifies a valid ledger", () => { const events: FoundryEvent[] = []; appendEvent(events, draft(1)); appendEvent(events, draft(2)); expect(verifyLedger(events)).toMatchObject({ valid: true, checked: 2, chains: 1 }); });
  it("detects payload tampering", () => { const events: FoundryEvent[] = []; appendEvent(events, draft(1)); const tampered = events.map((event) => ({ ...event, summary: "changed" })); expect(verifyLedger(tampered).valid).toBe(false); });
  it("detects broken sequence numbers", () => { const events: FoundryEvent[] = []; appendEvent(events, draft(1)); const tampered = events.map((event) => ({ ...event, sequence: 4 })); expect(verifyLedger(tampered).issues[0].reason).toContain("sequence"); });
  it("detects broken previous hashes", () => { const events: FoundryEvent[] = []; appendEvent(events, draft(1)); appendEvent(events, draft(2)); const tampered = events.map((event, index) => index === 1 ? { ...event, previousHash: "bad" } : event); expect(verifyLedger(tampered).issues.some((issue) => issue.reason.includes("Previous"))).toBe(true); });
  it("returns one head per chain", () => { const events: FoundryEvent[] = []; appendEvent(events, draft(1, "A")); appendEvent(events, draft(1, "B")); expect(verifyLedger(events).headHashes).toHaveLength(2); });
  it("replays a completed mission from events", () => { const result = orchestrateMission({ tenantId: "tenant-a", role: "owner", title: "Replay mission", objective: "Build a deterministic replay test with enough detail.", risk: "medium" }); const replay = replayMission(result.mission, result.events); expect(replay).toMatchObject({ status: "complete", progress: 100 }); expect(Object.values(replay.stepStatuses).every((status) => status === "complete")).toBe(true); });
  it("replays a dead-letter mission", () => { const result = orchestrateMission({ tenantId: "tenant-a", role: "owner", title: "Failed replay", objective: "Exercise a permanent deterministic build failure safely.", risk: "medium", failurePlan: { stepId: "platform-build", permanent: true } }); expect(replayMission(result.mission, result.events).status).toBe("dead-letter"); });
});
