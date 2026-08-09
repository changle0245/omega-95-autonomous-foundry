import { describe, expect, it } from "vitest";
import { clamp, deterministicNumber, formatCurrency, formatDuration, formatUtcClock, isoAt, makeId, percent, safeText, stableHash, stableStringify, titleCase } from "@/lib/utils";

describe("deterministic utilities", () => {
  it("stable-stringifies object keys", () => expect(stableStringify({ b: 2, a: 1 })).toBe('{"a":1,"b":2}'));
  it("stable-stringifies nested arrays", () => expect(stableStringify({ z: [3, { b: 2, a: 1 }] })).toBe('{"z":[3,{"a":1,"b":2}]}'));
  it("produces stable hashes", () => expect(stableHash({ b: 2, a: 1 })).toBe(stableHash({ a: 1, b: 2 })));
  it("changes hashes when content changes", () => expect(stableHash("omega")).not.toBe(stableHash("Omega")));
  it("builds prefixed ids", () => expect(makeId("RUN", "omega")).toMatch(/^RUN-[0-9A-F]{8}$/));
  it("keeps deterministic numbers inside bounds", () => expect(deterministicNumber("seed", 5, 8)).toBeGreaterThanOrEqual(5));
  it("uses deterministic numbers repeatably", () => expect(deterministicNumber("seed", 5, 8)).toBe(deterministicNumber("seed", 5, 8)));
  it("clamps values", () => expect([clamp(-1, 0, 5), clamp(9, 0, 5)]).toEqual([0, 5]));
  it("sanitizes control characters and whitespace", () => expect(safeText(" a\n\u0000   b ")).toBe("a b"));
  it("formats short and long durations", () => expect([formatDuration(88), formatDuration(1_200), formatDuration(120_000)]).toEqual(["88ms", "1.2s", "2.0m"]));
  it("creates offset timestamps", () => expect(isoAt(5, "2026-08-09T00:00:00.000Z")).toBe("2026-08-09T00:05:00.000Z"));
  it("formats percentages and titles", () => expect([percent(0.1234, 2), titleCase("agent_mesh")]).toEqual(["12.34%", "Agent Mesh"]));
  it("formats currency", () => expect(formatCurrency(2.5)).toContain("2.50"));
  it("formats clocks identically across runtime time zones", () => expect(formatUtcClock("2026-08-09T23:07:00.000Z")).toBe("23:07"));
});
