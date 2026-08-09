import type { TelemetryPoint } from "@/lib/types";

function points(values: number[], width: number, height: number, padding = 8) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(1, max - min);
  return values.map((value, index) => `${padding + (index / Math.max(1, values.length - 1)) * (width - padding * 2)},${height - padding - ((value - min) / range) * (height - padding * 2)}`).join(" ");
}

export function Sparkline({ values, tone = "mint", label = "趋势" }: { values: number[]; tone?: "mint" | "violet" | "amber" | "rose"; label?: string }) {
  return <svg className={`sparkline ${tone}`} viewBox="0 0 220 72" role="img" aria-label={label}><polyline points={points(values, 220, 72)} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /><polyline className="spark-area" points={`8,64 ${points(values, 220, 72)} 212,64`} /></svg>;
}

export function TelemetryChart({ data, metric = "latencyP95" }: { data: TelemetryPoint[]; metric?: "latencyP95" | "throughput" | "queueDepth" }) {
  const values = data.map((point) => point[metric]);
  const polyline = points(values, 760, 240, 24);
  return <svg className="telemetry-chart" viewBox="0 0 760 240" role="img" aria-label={`${metric} 时序图`} preserveAspectRatio="none">
    {[0, 1, 2, 3, 4].map((row) => <line key={row} x1="24" y1={24 + row * 48} x2="736" y2={24 + row * 48} className="chart-grid" />)}
    <polyline className="chart-area" points={`24,216 ${polyline} 736,216`} />
    <polyline className="chart-line" points={polyline} fill="none" />
    {data.map((point, index) => index % 4 === 0 ? <circle key={point.at} cx={24 + (index / Math.max(1, data.length - 1)) * 712} cy={Number(polyline.split(" ")[index].split(",")[1])} r="3.5" className="chart-dot" /> : null)}
  </svg>;
}

export function Ring({ value, label, sublabel, tone = "mint" }: { value: number; label: string; sublabel?: string; tone?: "mint" | "violet" | "amber" }) {
  const normalized = Math.max(0, Math.min(100, value));
  return <div className={`ring ${tone}`} style={{ "--ring-value": `${normalized * 3.6}deg` } as React.CSSProperties}><div><strong>{label}</strong>{sublabel ? <small>{sublabel}</small> : null}</div></div>;
}
