import type { TelemetryPoint } from "@/lib/types";
import { deterministicNumber, isoAt } from "@/lib/utils";

export function generateTelemetry(seed = "omega-9.5", points = 24): TelemetryPoint[] {
  return Array.from({ length: points }, (_, index) => ({
    at: isoAt(index * 5, "2026-08-09T08:00:00.000Z"),
    throughput: Math.round(deterministicNumber([seed, index, "throughput"], 110, 430)),
    errorRate: Number(deterministicNumber([seed, index, "errors"], 0.0002, index === 16 ? 0.019 : 0.004).toFixed(4)),
    latencyP95: Math.round(deterministicNumber([seed, index, "latency"], index === 16 ? 210 : 76, index === 16 ? 460 : 196)),
    activeRuns: Math.round(deterministicNumber([seed, index, "runs"], 3, 21)),
    queueDepth: Math.round(deterministicNumber([seed, index, "queue"], 0, index === 16 ? 18 : 8)),
  }));
}
