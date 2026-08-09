import { describe, expect, it } from "vitest";
import { verifyLedger } from "@/lib/event-store";
import { orchestrateMission } from "@/lib/orchestrator";
import { omegaReducer, parsePersistedState } from "@/lib/reducer";
import { createSeedState } from "@/lib/seed";
import { getStorageCapability } from "@/lib/storage";
import { generateTelemetry } from "@/lib/telemetry";

describe("workspace state and adapters", () => {
  it("creates a rich seed workspace", () => { const state = createSeedState(); expect(state.missions.length).toBeGreaterThanOrEqual(4); expect(state.events.length).toBeGreaterThan(30); expect(state.agents).toHaveLength(8); });
  it("keeps every seed event chain valid", () => expect(verifyLedger(createSeedState().events).valid).toBe(true));
  it("contains multiple tenants", () => expect(new Set(createSeedState().missions.map((mission) => mission.tenantId)).size).toBeGreaterThan(1));
  it("navigates with surface context", () => expect(omegaReducer(createSeedState(), { type: "navigate", view: "chaos-lab", surface: "reliability" })).toMatchObject({ view: "chaos-lab", surface: "reliability" }));
  it("rejects an unknown tenant switch", () => { const state = createSeedState(); expect(omegaReducer(state, { type: "set-tenant", tenantId: "missing" })).toBe(state); });
  it("updates a valid role", () => expect(omegaReducer(createSeedState(), { type: "set-role", role: "auditor" }).role).toBe("auditor"));
  it("adds orchestration results without duplicate ids", () => { const state = createSeedState(); const result = orchestrateMission({ tenantId: state.tenantId, role: "owner", title: "Reducer mission", objective: "Test deduplicated orchestration state integration safely.", risk: "low" }); const once = omegaReducer(state, { type: "orchestration-complete", result }); const twice = omegaReducer(once, { type: "orchestration-complete", result }); expect(twice.missions.filter((mission) => mission.id === result.mission.id)).toHaveLength(1); });
  it("rolls back only the selected release", () => { const state = createSeedState(); const target = state.releases[0]; const next = omegaReducer(state, { type: "rollback-release", releaseId: target.id }); expect(next.releases.find((release) => release.id === target.id)).toMatchObject({ status: "rolled-back", trafficPercent: 0 }); });
  it("merges settings", () => { const state = createSeedState(); const next = omegaReducer(state, { type: "update-settings", settings: { theme: "light" } }); expect(next.settings.theme).toBe("light"); expect(next.settings.autoHeal).toBe(state.settings.autoHeal); });
  it("parses compatible persisted state", () => { const state = createSeedState(); expect(parsePersistedState(JSON.stringify(state))?.schemaVersion).toBe(1); });
  it("rejects invalid persisted JSON", () => expect(parsePersistedState("{" )).toBeUndefined());
  it("rejects unknown persisted schema", () => expect(parsePersistedState(JSON.stringify({ schemaVersion: 2, missions: [], events: [] }))).toBeUndefined());
  it("uses browser journal without cloud credentials", () => expect(getStorageCapability({})).toMatchObject({ mode: "versioned-browser-journal", durable: false }));
  it("detects managed Postgres configuration without exposing values", () => expect(getStorageCapability({ POSTGRES_URL: "secret" })).toMatchObject({ mode: "managed-postgres-adapter", durable: true }));
  it("detects complete managed KV configuration", () => expect(getStorageCapability({ KV_REST_API_URL: "url", KV_REST_API_TOKEN: "secret" }).mode).toBe("managed-kv-adapter"));
  it("does not accept partial KV configuration", () => expect(getStorageCapability({ KV_REST_API_URL: "url" }).mode).toBe("versioned-browser-journal"));
  it("generates deterministic telemetry", () => expect(generateTelemetry("seed", 5)).toEqual(generateTelemetry("seed", 5)));
  it("generates the requested telemetry count", () => expect(generateTelemetry("seed", 17)).toHaveLength(17));
  it("keeps telemetry values non-negative", () => expect(generateTelemetry().every((point) => point.throughput >= 0 && point.queueDepth >= 0 && point.errorRate >= 0)).toBe(true));
});
