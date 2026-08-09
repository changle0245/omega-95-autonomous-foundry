"use client";

import { useState, type FormEvent } from "react";
import { MISSION_GRAPH } from "@/lib/agents";
import type { Mission, OrchestrationRequest, Severity } from "@/lib/types";
import { formatCurrency, formatDuration, formatUtcClock } from "@/lib/utils";
import { useOmega } from "@/components/omega-provider";
import { Ring, Sparkline } from "@/components/charts";
import { Button, Empty, Field, Icon, MetricCard, Panel, Progress, SectionHeading, StatusPill } from "@/components/ui";

export function MissionForm({ compact = false, onDone }: { compact?: boolean; onDone?: () => void }) {
  const { runMission, pending, state } = useOmega();
  const [title, setTitle] = useState("Build autonomous customer evidence portal");
  const [objective, setObjective] = useState("Create a tenant-isolated evidence portal with responsive UX, policy controls, tamper-evident audit history, chaos recovery, and a reversible synthetic canary release.");
  const [risk, setRisk] = useState<Severity>("high");
  const [failureMode, setFailureMode] = useState("transient");

  async function submit(event: FormEvent) {
    event.preventDefault();
    const failurePlan: OrchestrationRequest["failurePlan"] = failureMode === "none" ? undefined : failureMode === "transient"
      ? { stepId: "platform-build", transientAttempts: 1 }
      : { stepId: "verification", permanent: true };
    await runMission({ title, objective, risk, ...(failurePlan ? { failurePlan } : {}) });
    onDone?.();
  }

  return <form className={`mission-form ${compact ? "compact" : ""}`} onSubmit={submit} data-testid="mission-form">
    <div className="form-grid two">
      <Field label="任务标题"><input value={title} onChange={(event) => setTitle(event.target.value)} minLength={3} maxLength={80} required data-testid="mission-title" /></Field>
      <Field label="风险等级" hint={risk === "critical" ? "关键风险会触发人工授权边界。" : "高风险仍被限制在合成沙箱。"}><select value={risk} onChange={(event) => setRisk(event.target.value as Severity)}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select></Field>
    </div>
    <Field label="完成目标" hint={`${objective.length}/600 · 不连接真实用户、支付或敏感数据`}><textarea rows={compact ? 4 : 6} value={objective} onChange={(event) => setObjective(event.target.value)} minLength={12} maxLength={600} required data-testid="mission-objective" /></Field>
    <div className="form-grid two">
      <Field label="韧性探针"><select value={failureMode} onChange={(event) => setFailureMode(event.target.value)} data-testid="failure-mode"><option value="none">无故障 · straight path</option><option value="transient">瞬时故障 · auto retry</option><option value="permanent">永久故障 · dead letter</option></select></Field>
      <div className="authority-summary"><Icon name="security" /><div><strong>{state.role} 权限上下文</strong><small>所有操作先经租户、角色、内容和风险策略判定。</small></div></div>
    </div>
    <div className="form-actions"><span className="synthetic-label"><i /> SYNTHETIC · REVERSIBLE</span><Button type="submit" tone="primary" icon="play" disabled={pending === "mission"}>{pending === "mission" ? "编排中…" : "启动自主任务"}</Button></div>
  </form>;
}

function MissionCard({ mission }: { mission: Mission }) {
  const completed = mission.steps.filter((step) => step.status === "complete").length;
  const failed = mission.steps.find((step) => step.status === "failed");
  return <article className="mission-card" data-testid={`mission-${mission.status}`}>
    <div className="mission-card-top"><div className="mission-symbol"><Icon name={mission.status === "complete" ? "check" : mission.status === "dead-letter" ? "alert" : "mission"} /></div><div className="mission-title"><strong>{mission.title}</strong><span>{mission.id} · {mission.owner}</span></div><StatusPill status={mission.status} /></div>
    <p>{mission.objective}</p>
    <Progress value={mission.progress} label={`${completed}/${mission.steps.length} steps · ${mission.progress}%`} tone={mission.status === "dead-letter" ? "rose" : "mint"} />
    <div className="mission-meta"><span><Icon name="agents" /> {new Set(mission.steps.map((step) => step.agentId)).size} agents</span><span><Icon name="release" /> {mission.branch}</span><span>{formatCurrency(mission.spentUsd)}</span>{failed ? <span className="danger-text">failed: {failed.id}</span> : null}</div>
  </article>;
}

export function MissionControl({ onCreate }: { onCreate: () => void }) {
  const { state, latestDurableRun } = useOmega();
  const missions = state.missions.filter((mission) => mission.tenantId === state.tenantId);
  const completed = missions.filter((mission) => mission.status === "complete").length;
  const successRate = missions.length ? Math.round((completed / missions.length) * 100) : 0;
  const tenantEvents = state.events.filter((event) => event.tenantId === state.tenantId);
  const healthyServices = state.services.filter((service) => service.status === "healthy").length;
  const telemetry = state.telemetry.slice(-12);
  const recentEvents = [...tenantEvents].sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 7);

  return <div className="view-stack" data-view="mission-control">
    <section className="hero-panel">
      <div className="hero-copy"><span className="hero-kicker"><i /> LEVEL 9.5 · AUTONOMOUS CONTROL PLANE</span><h1>从意图，到证据。<br /><em>一次连续执行。</em></h1><p>8 个专业代理在策略边界内规划、并行构建、验证、注入故障、恢复并准备可回滚发布。所有结果都能从事件链重放。</p><div className="hero-actions"><Button tone="primary" icon="plus" onClick={onCreate}>新建自主任务</Button><Button icon="audit" onClick={() => document.getElementById("live-activity")?.scrollIntoView({ behavior: "smooth" })}>查看实时证据</Button></div></div>
      <div className="hero-orbit" aria-label="代理编排状态"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="core"><span>Ω</span><small>ORCHESTRATOR</small></div>{["产品", "架构", "前端", "后端", "数据", "测试", "安全", "SRE"].map((agent, index) => <span key={agent} className={`orbit-agent a${index + 1}`}>{agent}</span>)}</div>
    </section>

    <div className="metrics-grid four"><MetricCard label="任务成功率" value={`${successRate}%`} trend={`${completed}/${missions.length} synthetic runs`} tone="mint" icon="mission" /><MetricCard label="事件链" value={tenantEvents.length} trend="hash-verified records" tone="violet" icon="audit" /><MetricCard label="健康服务" value={`${healthyServices}/${state.services.length}`} trend="modeled control plane" tone="amber" icon="services" /><MetricCard label="p95 延迟" value={`${telemetry.at(-1)?.latencyP95 ?? 0}ms`} trend="inside synthetic budget" tone="rose" icon="observe" /></div>

    <div className="dashboard-grid mission-overview">
      <Panel className="mission-list-panel"><SectionHeading eyebrow="MISSION QUEUE" title="任务流水线" detail={`当前租户 · ${state.tenants.find((tenant) => tenant.id === state.tenantId)?.name}`} action={<button className="text-button" onClick={onCreate}>创建任务 <Icon name="chevron" /></button>} />
        <div className="mission-list">{missions.length ? missions.slice(0, 4).map((mission) => <MissionCard key={mission.id} mission={mission} />) : <Empty title="暂无任务" detail="创建第一个可验证的自主任务。" />}</div>
      </Panel>
      <div className="side-stack">
        <Panel><SectionHeading eyebrow="AUTONOMY SCORE" title="自治成熟度" /><div className="ring-row"><Ring value={95} label="9.5" sublabel="Level" /><div className="score-list"><span><i className="mint-dot" /> 策略覆盖<strong>100%</strong></span><span><i className="violet-dot" /> 可重放步骤<strong>8/8</strong></span><span><i className="amber-dot" /> 自动恢复<strong>armed</strong></span></div></div><div className="boundary-note"><Icon name="security" /><span><strong>诚实边界</strong>生产发布、真实凭据与付费资源仍需独立授权。</span></div></Panel>
        <Panel><SectionHeading eyebrow="LIVE SLO" title="服务脉搏" /><Sparkline values={telemetry.map((point) => point.throughput)} label="吞吐趋势" /><div className="inline-stats"><span><small>Throughput</small><strong>{telemetry.at(-1)?.throughput}/m</strong></span><span><small>Error</small><strong>{((telemetry.at(-1)?.errorRate ?? 0) * 100).toFixed(2)}%</strong></span><span><small>Queue</small><strong>{telemetry.at(-1)?.queueDepth}</strong></span></div></Panel>
        <Panel className="durable-card"><div className="durable-icon">∞</div><div><span className="eyebrow">DURABLE EXECUTION</span><strong>{latestDurableRun ? "云端耐久运行已连接" : "Workflow WDK 已装备"}</strong><small>{latestDurableRun ?? "任务完成后自动尝试启动 Vercel Workflow"}</small></div></Panel>
      </div>
    </div>

    <Panel id="live-activity"><SectionHeading eyebrow="IMMUTABLE ACTIVITY" title="实时证据流" detail="每条记录都携带前序哈希、关联 ID 与行为主体。" />
      <div className="event-stream">{recentEvents.map((event) => <div className="event-row" key={event.id}><span className={`event-dot ${event.severity}`} /><time dateTime={event.timestamp}>{formatUtcClock(event.timestamp)}</time><div><strong>{event.summary}</strong><small>{event.type} · {event.actor}</small></div><code>{event.hash}</code></div>)}</div>
    </Panel>
  </div>;
}

export function FoundryStudio() {
  const { state } = useOmega();
  const latest = state.missions.find((mission) => mission.tenantId === state.tenantId);
  return <div className="view-stack" data-view="foundry-studio"><SectionHeading eyebrow="FOUNDRY STUDIO" title="意图编译器" detail="定义结果和故障条件；编排器负责执行路径、重试、证据与安全收口。" />
    <div className="studio-grid"><Panel className="studio-form-panel"><MissionForm /></Panel><Panel><SectionHeading eyebrow="COMPILED GRAPH" title="8 段执行合约" detail="三路构建并行，验证与安全汇合后进入合成金丝雀。" /><ExecutionGraph mission={latest} /><div className="graph-legend"><span><i className="complete" /> 已完成</span><span><i className="running" /> 可并行</span><span><i className="pending" /> 策略门</span></div></Panel></div>
    {latest ? <Panel><SectionHeading eyebrow="LATEST RUN" title={latest.title} action={<StatusPill status={latest.status} />} /><div className="step-table" role="table">{latest.steps.map((step) => <div className="step-row" role="row" key={step.id}><span className="step-index">{String(latest.steps.indexOf(step) + 1).padStart(2, "0")}</span><div><strong>{step.name}</strong><small>{step.agentId} · attempt {step.attempt}/{step.maxAttempts}</small></div><StatusPill status={step.status} /><span>{formatDuration(step.durationMs)}</span><code>{step.evidence.at(-1)?.split(":").at(-1)}</code></div>)}</div></Panel> : null}
  </div>;
}

function ExecutionGraph({ mission }: { mission?: Mission }) {
  const status = (id: string) => mission?.steps.find((step) => step.id === id)?.status ?? "pending";
  const node = (id: string) => MISSION_GRAPH.find((item) => item.id === id)!;
  return <div className="execution-graph" aria-label="任务有向无环图">
    <div className="graph-column">{[node("intent-contract")].map((item) => <GraphNode key={item.id} item={item} status={status(item.id)} />)}</div><span className="graph-arrow">→</span>
    <div className="graph-column">{[node("system-design")].map((item) => <GraphNode key={item.id} item={item} status={status(item.id)} />)}</div><span className="graph-arrow">→</span>
    <div className="graph-column parallel">{[node("experience-build"), node("platform-build"), node("event-model")].map((item) => <GraphNode key={item.id} item={item} status={status(item.id)} />)}</div><span className="graph-arrow">→</span>
    <div className="graph-column parallel">{[node("verification"), node("security-gate")].map((item) => <GraphNode key={item.id} item={item} status={status(item.id)} />)}</div><span className="graph-arrow">→</span>
    <div className="graph-column">{[node("canary-release")].map((item) => <GraphNode key={item.id} item={item} status={status(item.id)} />)}</div>
  </div>;
}

function GraphNode({ item, status }: { item: (typeof MISSION_GRAPH)[number]; status: Mission["steps"][number]["status"] }) {
  return <div className={`graph-node ${status}`}><span><Icon name={item.agentId === "agent-security" ? "security" : item.agentId === "agent-sre" ? "release" : "agents"} /></span><div><strong>{item.name}</strong><small>{item.agentId.replace("agent-", "")}</small></div></div>;
}

export function AgentMesh() {
  const { state } = useOmega();
  const mission = state.missions.find((item) => item.tenantId === state.tenantId && !["complete", "blocked"].includes(item.status)) ?? state.missions.find((item) => item.tenantId === state.tenantId);
  const trustAverage = state.agents.reduce((sum, agent) => sum + agent.trustScore, 0) / state.agents.length;
  return <div className="view-stack" data-view="agent-mesh"><SectionHeading eyebrow="AGENT MESH" title="专业代理网络" detail="代理不是自由漫游：每一步有输入契约、能力边界、重试预算和可审计输出。" />
    <div className="metrics-grid three"><MetricCard label="综合信任分" value={trustAverage.toFixed(1)} trend="evidence-weighted" tone="mint" icon="security" /><MetricCard label="今日完成步骤" value={state.agents.reduce((sum, agent) => sum + agent.completedToday, 0)} trend="synthetic workload" tone="violet" icon="agents" /><MetricCard label="总队列深度" value={state.agents.reduce((sum, agent) => sum + agent.queueDepth, 0)} trend="bounded concurrency" tone="amber" icon="observe" /></div>
    <Panel className="mesh-map-panel"><div className="mesh-map"><div className="mesh-center"><span>Ω</span><strong>ORCHESTRATOR</strong><small>policy-aware router</small></div>{state.agents.map((agent, index) => <div key={agent.id} className={`mesh-agent mesh-${index + 1}`}><div className="agent-avatar">{agent.name.charAt(0)}</div><strong>{agent.name}</strong><small>{agent.role}</small><span className={`pulse ${agent.status}`} /></div>)}<svg viewBox="0 0 1000 430" preserveAspectRatio="none" aria-hidden="true">{state.agents.map((agent, index) => { const coordinates = [[120,80],[380,40],[680,45],[875,120],[890,330],[640,390],[360,390],[105,300]][index]; return <line key={agent.id} x1="500" y1="215" x2={coordinates[0]} y2={coordinates[1]} />; })}</svg></div></Panel>
    <div className="agent-grid">{state.agents.map((agent) => <article className="agent-card" key={agent.id}><header><div className="agent-avatar">{agent.name.charAt(0)}</div><div><strong>{agent.name}</strong><small>{agent.specialty}</small></div><StatusPill status={agent.status === "offline" ? "offline" : agent.status === "recovering" ? "recovering" : "healthy"} /></header><div className="trust-line"><span>Trust score</span><strong>{agent.trustScore}</strong></div><Progress value={agent.trustScore} /><div className="capability-list">{agent.capabilities.map((capability) => <span key={capability}>{capability}</span>)}</div><footer><span>queue {agent.queueDepth}</span><span>{agent.completedToday} today</span><span>{mission?.steps.find((step) => step.agentId === agent.id)?.status ?? "idle"}</span></footer></article>)}</div>
  </div>;
}
