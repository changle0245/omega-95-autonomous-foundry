"use client";

import { useState } from "react";
import { useOmega } from "@/components/omega-provider";
import { Sparkline, TelemetryChart } from "@/components/charts";
import { Button, Icon, MetricCard, Panel, Progress, SectionHeading, StatusPill } from "@/components/ui";
import { formatDuration, percent } from "@/lib/utils";

export function ServiceGraph() {
  const { state } = useOmega();
  const [selectedId, setSelectedId] = useState(state.services[1]?.id ?? state.services[0]?.id);
  const selected = state.services.find((service) => service.id === selectedId) ?? state.services[0];
  const dependent = state.services.filter((service) => service.dependencies.includes(selected.id));
  const avgLatency = Math.round(state.services.reduce((sum, service) => sum + service.latencyMs, 0) / state.services.length);
  const healthy = state.services.filter((service) => service.status === "healthy").length;

  return <div className="view-stack" data-view="service-graph"><SectionHeading eyebrow="SERVICE TOPOLOGY" title="服务与故障边界" detail="这是生产形态的合成拓扑；区域、复制数和 SLO 是演练模型，不代表已配置真实多区域基础设施。" />
    <div className="metrics-grid four"><MetricCard label="建模服务" value={state.services.length} trend="6 service classes" tone="violet" icon="services" /><MetricCard label="健康节点" value={`${healthy}/${state.services.length}`} trend="current projection" tone="mint" icon="check" /><MetricCard label="平均延迟" value={`${avgLatency}ms`} trend="synthetic telemetry" tone="amber" icon="observe" /><MetricCard label="依赖边" value={state.services.reduce((sum, service) => sum + service.dependencies.length, 0)} trend="directed graph" tone="rose" icon="grid" /></div>
    <div className="service-layout"><Panel className="topology-panel"><div className="topology-canvas">
      <div className="topology-lane"><span>EDGE</span>{state.services.filter((service) => service.kind === "edge").map((service) => <ServiceNode key={service.id} service={service} active={selected.id === service.id} onClick={() => setSelectedId(service.id)} />)}</div>
      <div className="lane-arrow">↓</div>
      <div className="topology-lane wide"><span>CONTROL</span>{state.services.filter((service) => ["api", "workflow", "ai"].includes(service.kind)).map((service) => <ServiceNode key={service.id} service={service} active={selected.id === service.id} onClick={() => setSelectedId(service.id)} />)}</div>
      <div className="lane-arrow">↓</div>
      <div className="topology-lane"><span>EVIDENCE</span>{state.services.filter((service) => ["data", "telemetry"].includes(service.kind)).map((service) => <ServiceNode key={service.id} service={service} active={selected.id === service.id} onClick={() => setSelectedId(service.id)} />)}</div>
    </div></Panel>
      <Panel className="service-inspector"><SectionHeading eyebrow={selected.kind.toUpperCase()} title={selected.name} action={<StatusPill status={selected.status} />} /><div className="service-hero-stat"><strong>{selected.latencyMs}<small>ms</small></strong><Sparkline values={state.telemetry.slice(-10).map((point) => point.latencyP95 * (selected.latencyMs / 100))} /></div><dl className="detail-grid"><div><dt>Region / mode</dt><dd>{selected.region}</dd></div><div><dt>SLO target</dt><dd>{selected.slo}%</dd></div><div><dt>Error rate</dt><dd>{percent(selected.errorRate, 2)}</dd></div><div><dt>Modeled replicas</dt><dd>{selected.replicas}</dd></div></dl><div className="saturation"><span>Capacity saturation <strong>{Math.round(selected.saturation * 100)}%</strong></span><Progress value={selected.saturation * 100} tone={selected.saturation > 0.7 ? "rose" : "mint"} /></div><div className="dependency-block"><strong>Depends on</strong>{selected.dependencies.length ? selected.dependencies.map((dependency) => <button key={dependency} onClick={() => setSelectedId(dependency)}>{state.services.find((service) => service.id === dependency)?.name ?? dependency}<Icon name="chevron" /></button>) : <small>Canonical leaf service</small>}<strong>Called by</strong>{dependent.length ? dependent.map((service) => <button key={service.id} onClick={() => setSelectedId(service.id)}>{service.name}<Icon name="chevron" /></button>) : <small>No downstream callers</small>}</div></Panel>
    </div>
  </div>;
}

function ServiceNode({ service, active, onClick }: { service: ReturnType<typeof useOmega>["state"]["services"][number]; active: boolean; onClick: () => void }) {
  return <button className={`service-node ${active ? "active" : ""}`} onClick={onClick}><span className={`service-kind ${service.kind}`}><Icon name={service.kind === "telemetry" ? "observe" : service.kind === "data" ? "audit" : service.kind === "workflow" ? "release" : "services"} /></span><span><strong>{service.name}</strong><small>{service.region}</small></span><i className={`health-dot ${service.status}`} /></button>;
}

export function ChaosLab() {
  const { state, injectChaos, pending } = useOmega();
  const [selectedId, setSelectedId] = useState(state.chaosScenarios[0].id);
  const selected = state.chaosScenarios.find((scenario) => scenario.id === selectedId)!;
  const lastRun = state.chaosRuns.find((run) => run.scenarioId === selectedId && run.tenantId === state.tenantId);
  const recovered = state.chaosRuns.filter((run) => run.status === "recovered").length;

  return <div className="view-stack" data-view="chaos-lab"><section className="chaos-hero"><div><span className="hero-kicker"><i /> CONTROLLED FAILURE ENGINEERING</span><h1>先在这里失败。<br /><em>再证明能够恢复。</em></h1><p>八类故障覆盖网络、队列、数据、代理、权限、提示注入和区域丢失模型。所有注入都只作用于合成状态。</p></div><div className="chaos-score"><span>{recovered}</span><small>recovered drills</small><i /></div></section>
    <div className="chaos-layout"><div className="scenario-grid">{state.chaosScenarios.map((scenario) => <button key={scenario.id} className={`scenario-card ${selectedId === scenario.id ? "selected" : ""}`} onClick={() => setSelectedId(scenario.id)} data-testid={`chaos-scenario-${scenario.id}`}><header><span className={`scenario-icon ${scenario.category}`}><Icon name={scenario.category === "security" ? "security" : scenario.category === "region" ? "globe" : "chaos"} /></span><StatusPill status={scenario.severity} /></header><strong>{scenario.name}</strong><p>{scenario.description}</p><footer><span>{scenario.category}</span><span>RTO &lt; {formatDuration(scenario.expectedRtoMs)}</span></footer></button>)}</div>
      <Panel className="chaos-inspector"><SectionHeading eyebrow="SELECTED EXPERIMENT" title={selected.name} action={<StatusPill status={selected.severity} />} /><p className="lead-copy">{selected.description}</p><div className="hypothesis"><span>HYPOTHESIS</span><p>{selected.hypothesis}</p></div><dl className="chaos-details"><div><dt>Blast radius</dt><dd>{selected.blastRadius}</dd></div><div><dt>Targets</dt><dd>{selected.targetServiceIds.map((id) => state.services.find((service) => service.id === id)?.name ?? id).join(" · ")}</dd></div><div><dt>Containment</dt><dd>{selected.containment}</dd></div><div><dt>Recovery</dt><dd>{selected.recovery}</dd></div></dl>{lastRun ? <div className="last-chaos"><div><span>最近结果</span><StatusPill status={lastRun.status} /></div><strong>{lastRun.recoveryMs ? `${lastRun.recoveryMs}ms` : "contained"}</strong><small>{lastRun.evidence.length} evidence records</small></div> : null}<div className="auto-heal-state"><span className={state.settings.autoHeal ? "armed" : "disarmed"}><i /> Auto-heal {state.settings.autoHeal ? "armed" : "disabled"}</span><small>故障不会触达真实基础设施。</small></div><Button tone="danger" icon="chaos" onClick={() => injectChaos(selected.id)} disabled={pending === `chaos:${selected.id}`} data-testid="run-chaos">{pending === `chaos:${selected.id}` ? "正在隔离与恢复…" : "注入合成故障"}</Button></Panel>
    </div>
    {state.chaosRuns.length ? <Panel><SectionHeading eyebrow="RECOVERY HISTORY" title="恢复证据" /><div className="run-table">{state.chaosRuns.slice(0, 8).map((run) => { const scenario = state.chaosScenarios.find((item) => item.id === run.scenarioId); return <div className="run-row" key={run.id}><span className="run-icon"><Icon name="chaos" /></span><div><strong>{scenario?.name ?? run.scenarioId}</strong><small>{run.id} · {run.affectedServiceIds.length} targets</small></div><StatusPill status={run.status} /><span>{run.recoveryMs ? formatDuration(run.recoveryMs) : "manual hold"}</span><code>{run.evidence.length} proofs</code></div>; })}</div></Panel> : null}
  </div>;
}

export function Observability() {
  const { state } = useOmega();
  const [metric, setMetric] = useState<"latencyP95" | "throughput" | "queueDepth">("latencyP95");
  const tenantMissions = state.missions.filter((mission) => mission.tenantId === state.tenantId);
  const traceIds = new Set(tenantMissions.map((mission) => `TRACE-${mission.id}`).flat());
  const traces = state.traces.slice(-14).reverse();
  const latest = state.telemetry.at(-1)!;
  const totalDuration = state.traces.reduce((sum, span) => sum + span.durationMs, 0);
  const retrySpans = state.traces.filter((span) => span.status === "retry").length;
  const chartLabel = metric === "latencyP95" ? "p95 latency" : metric === "throughput" ? "throughput / min" : "queue depth";

  return <div className="view-stack" data-view="observability"><SectionHeading eyebrow="OBSERVABILITY" title="从信号追到因果" detail="指标、结构化事件与跨度共享关联标识；展示数据是确定性合成遥测。" />
    <div className="metrics-grid four"><MetricCard label="p95 latency" value={`${latest.latencyP95}ms`} trend="synthetic 5m window" tone="mint" icon="observe" /><MetricCard label="Throughput" value={`${latest.throughput}/m`} trend={`${latest.activeRuns} active runs`} tone="violet" icon="mission" /><MetricCard label="Error budget" value={`${(100 - latest.errorRate * 100).toFixed(2)}%`} trend="remaining modeled budget" tone="amber" icon="security" /><MetricCard label="Retry spans" value={retrySpans} trend={`${formatDuration(totalDuration)} cumulative`} tone="rose" icon="rollback" /></div>
    <Panel><SectionHeading eyebrow="THREE-HOUR WINDOW" title={chartLabel} action={<div className="segmented">{(["latencyP95", "throughput", "queueDepth"] as const).map((item) => <button key={item} className={metric === item ? "active" : ""} onClick={() => setMetric(item)}>{item === "latencyP95" ? "Latency" : item === "throughput" ? "Traffic" : "Queue"}</button>)}</div>} /><TelemetryChart data={state.telemetry} metric={metric} /><div className="chart-footer"><span>08:00</span><span>synthetic anomaly + auto-recovery</span><span>10:00</span></div></Panel>
    <div className="observability-grid"><Panel><SectionHeading eyebrow="DISTRIBUTED TRACES" title="最近跨度" detail={`${traceIds.size || tenantMissions.length} correlated mission contexts`} /><div className="trace-list">{traces.map((trace) => <div className="trace-row" key={trace.id}><span className={`trace-status ${trace.status}`} /><div><strong>{trace.operation}</strong><small>{trace.serviceId} · {trace.id}</small></div><span className="trace-waterfall"><i style={{ marginLeft: `${Math.min(55, trace.durationMs / 60)}%`, width: `${Math.max(8, Math.min(65, trace.durationMs / 40))}%` }} /></span><code>{trace.durationMs}ms</code></div>)}</div></Panel>
      <Panel><SectionHeading eyebrow="STRUCTURED LOGS" title="控制面日志" /><div className="log-terminal" aria-label="结构化日志预览"><div><span>INFO</span> health.checked <code>storage=browser-journal</code></div><div><span>INFO</span> mission.orchestrated <code>evidence={state.events.length}</code></div><div><span className="warn">WARN</span> step.retrying <code>bounded=true</code></div><div><span>INFO</span> ledger.verified <code>chains={new Set(state.events.map((event) => event.correlationId)).size}</code></div><div><span>INFO</span> chaos.completed <code>autoHeal={String(state.settings.autoHeal)}</code></div><div><span>INFO</span> release.canary <code>realProduction=false</code></div></div><div className="log-note"><Icon name="observe" /><p>线上 API 也会输出 JSON 结构化日志，可由 Vercel Runtime Logs 检索；当前未声称已配置付费日志 Drain。</p></div></Panel>
    </div>
  </div>;
}
