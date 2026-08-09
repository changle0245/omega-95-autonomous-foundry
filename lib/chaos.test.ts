import { describe, expect, it } from "vitest";
import { runChaos } from "@/lib/chaos";
import { CHAOS_SCENARIOS, SERVICE_CATALOG } from "@/lib/catalog";
import { verifyLedger } from "@/lib/event-store";

const base = { tenantId: "tenant-a", role: "operator" as const, scenarioId: "api-latency", autoHeal: true, services: SERVICE_CATALOG };

describe("chaos and self-heal controller", () => {
  it("catalogs eight failure classes", () => expect(CHAOS_SCENARIOS).toHaveLength(8));
  it("recovers a synthetic latency fault", () => expect(runChaos(base).run.status).toBe("recovered"));
  it("recovers inside the expected RTO", () => { const result = runChaos(base); const scenario = CHAOS_SCENARIOS.find((item) => item.id === base.scenarioId)!; expect(result.run.recoveryMs).toBeLessThan(scenario.expectedRtoMs); });
  it("returns target services to healthy", () => { const result = runChaos(base); expect(result.services.filter((service) => result.run.affectedServiceIds.includes(service.id)).every((service) => service.status === "healthy")).toBe(true); });
  it("holds a contained fault when auto-heal is off", () => { const result = runChaos({ ...base, autoHeal: false }); expect(result.run.status).toBe("contained"); expect(result.services.some((service) => service.status === "contained")).toBe(true); });
  it("emits one error trace per affected service", () => { const result = runChaos(base); expect(result.traces).toHaveLength(result.run.affectedServiceIds.length); expect(result.traces.every((trace) => trace.status === "error")).toBe(true); });
  it("emits a valid event ledger", () => expect(verifyLedger(runChaos(base).events).valid).toBe(true));
  it("blocks viewers before injection", () => { const result = runChaos({ ...base, role: "viewer" }); expect(result.run.status).toBe("failed"); expect(result.run.affectedServiceIds).toHaveLength(0); });
  it("records a prompt-injection finding", () => expect(runChaos({ ...base, scenarioId: "prompt-injection" }).finding).toMatchObject({ category: "prompt", status: "contained" }));
  it("records a privilege finding", () => expect(runChaos({ ...base, scenarioId: "policy-bypass" }).finding?.category).toBe("permission"));
  it("labels region loss as simulated", () => expect(CHAOS_SCENARIOS.find((scenario) => scenario.id === "region-loss")?.description).toContain("does not create real multi-region"));
  it("is deterministic", () => expect(runChaos(base)).toEqual(runChaos(base)));
  it("rejects unknown scenarios", () => expect(() => runChaos({ ...base, scenarioId: "unknown" })).toThrow("Unknown chaos scenario"));
});
