"use client";

import { useEffect, useMemo, useState } from "react";
import type { Role, Surface, ViewId } from "@/lib/types";
import { useOmega } from "@/components/omega-provider";
import { Icon, Modal } from "@/components/ui";
import { AgentMesh, FoundryStudio, MissionControl, MissionForm } from "@/components/views/mission-views";
import { ChaosLab, Observability, ServiceGraph } from "@/components/views/reliability-views";
import { AuditReplay, ReleaseTrain, SecurityCenter, SettingsView } from "@/components/views/governance-views";

interface NavItem { id: ViewId; label: string; short: string; icon: string; surface: Surface; hint: string }
const navigation: NavItem[] = [
  { id: "mission-control", label: "任务控制台", short: "任务", icon: "mission", surface: "executive", hint: "目标、状态与业务证据" },
  { id: "foundry-studio", label: "自主工坊", short: "工坊", icon: "studio", surface: "foundry", hint: "意图编译与任务执行图" },
  { id: "agent-mesh", label: "代理网络", short: "代理", icon: "agents", surface: "foundry", hint: "8 个受控专业代理" },
  { id: "service-graph", label: "服务拓扑", short: "服务", icon: "services", surface: "reliability", hint: "依赖、SLO 与故障边界" },
  { id: "chaos-lab", label: "混沌实验室", short: "混沌", icon: "chaos", surface: "reliability", hint: "受控失败与自动恢复" },
  { id: "security-center", label: "安全策略", short: "安全", icon: "security", surface: "reliability", hint: "租户、角色与内容策略" },
  { id: "release-train", label: "发布列车", short: "发布", icon: "release", surface: "foundry", hint: "金丝雀、授权与回滚" },
  { id: "observability", label: "可观测性", short: "观测", icon: "observe", surface: "reliability", hint: "指标、日志与追踪" },
  { id: "audit-replay", label: "审计重放", short: "审计", icon: "audit", surface: "executive", hint: "哈希链验证与重建" },
  { id: "settings", label: "工作区设置", short: "设置", icon: "settings", surface: "executive", hint: "偏好、护栏与迁移" },
];

const surfaceMeta: Record<Surface, { label: string; detail: string }> = {
  executive: { label: "Command", detail: "业务与证据" },
  foundry: { label: "Foundry", detail: "构建与发布" },
  reliability: { label: "Reliability", detail: "安全与恢复" },
};

export function OmegaApp() {
  const { state, dispatch, toast, pending } = useOmega();
  const [mobileNav, setMobileNav] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [query, setQuery] = useState("");
  const current = navigation.find((item) => item.id === state.view) ?? navigation[0];
  const tenant = state.tenants.find((item) => item.id === state.tenantId)!;

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setCommandOpen((open) => !open); }
      if (event.key === "Escape") { setCommandOpen(false); setCreateOpen(false); setMobileNav(false); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const commands = useMemo(() => navigation.filter((item) => `${item.label} ${item.hint} ${item.id}`.toLowerCase().includes(query.toLowerCase())), [query]);
  function navigate(item: NavItem) {
    dispatch({ type: "navigate", view: item.id, surface: item.surface });
    setCommandOpen(false);
    setMobileNav(false);
    setQuery("");
  }

  const view = (() => {
    switch (state.view) {
      case "mission-control": return <MissionControl onCreate={() => setCreateOpen(true)} />;
      case "foundry-studio": return <FoundryStudio />;
      case "agent-mesh": return <AgentMesh />;
      case "service-graph": return <ServiceGraph />;
      case "chaos-lab": return <ChaosLab />;
      case "security-center": return <SecurityCenter />;
      case "release-train": return <ReleaseTrain />;
      case "observability": return <Observability />;
      case "audit-replay": return <AuditReplay />;
      case "settings": return <SettingsView />;
    }
  })();

  return <div className={`omega-app theme-${state.settings.theme} density-${state.settings.density} ${state.settings.reducedMotion ? "reduced-motion" : ""}`}>
    <a href="#main-content" className="skip-link">跳到主要内容</a>
    <aside className={`sidebar ${mobileNav ? "open" : ""}`} aria-label="主导航">
      <div className="brand"><div className="omega-mark">Ω</div><div><strong>OMEGA <em>9.5</em></strong><small>Autonomous Foundry</small></div><button className="mobile-close" onClick={() => setMobileNav(false)} aria-label="关闭导航"><Icon name="close" /></button></div>
      <div className="workspace-switcher"><span className="workspace-glyph" style={{ background: tenant.accent }}>{tenant.name.charAt(0)}</span><span><strong>{tenant.name}</strong><small>{tenant.plan} · {tenant.region}</small></span><Icon name="chevron" /></div>
      <nav>{(["executive", "foundry", "reliability"] as Surface[]).map((surface) => <div className="nav-group" key={surface}><span>{surfaceMeta[surface].label}</span>{navigation.filter((item) => item.surface === surface).map((item) => <button key={item.id} className={state.view === item.id ? "active" : ""} onClick={() => navigate(item)} data-nav={item.id}><Icon name={item.icon} /><span>{item.label}</span>{item.id === "chaos-lab" && state.chaosRuns.some((run) => run.status === "contained") ? <i className="nav-alert" /> : null}</button>)}</div>)}</nav>
      <div className="sidebar-footer"><div className="system-state"><span className="system-orb"><i /></span><span><strong>Control plane healthy</strong><small>{state.events.length} immutable events</small></span></div><button onClick={() => navigate(navigation.find((item) => item.id === "settings")!)} aria-label="打开设置"><Icon name="settings" /></button></div>
    </aside>
    {mobileNav ? <button className="nav-scrim" aria-label="关闭导航" onClick={() => setMobileNav(false)} /> : null}

    <div className="app-column">
      <header className="topbar"><div className="topbar-left"><button className="menu-button" onClick={() => setMobileNav(true)} aria-label="打开导航"><Icon name="menu" /></button><div className="breadcrumbs"><span>{surfaceMeta[state.surface].label}</span><Icon name="chevron" /><strong>{current.label}</strong></div></div><div className="surface-tabs" aria-label="操作界面">{(["executive", "foundry", "reliability"] as Surface[]).map((surface) => <button key={surface} className={state.surface === surface ? "active" : ""} onClick={() => dispatch({ type: "set-surface", surface })}><span>{surfaceMeta[surface].label}</span><small>{surfaceMeta[surface].detail}</small></button>)}</div><div className="topbar-actions"><button className="command-trigger" onClick={() => setCommandOpen(true)} aria-label="打开命令面板"><Icon name="search" /><span>搜索或执行</span><kbd>⌘ K</kbd></button><span className="top-health"><i /> LIVE</span><label className="select-shell tenant-select"><span className="sr-only">租户</span><select value={state.tenantId} onChange={(event) => dispatch({ type: "set-tenant", tenantId: event.target.value })} data-testid="tenant-select">{state.tenants.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label className="select-shell role-select"><span className="sr-only">角色</span><select value={state.role} onChange={(event) => dispatch({ type: "set-role", role: event.target.value as Role })} data-testid="role-select">{(["owner", "operator", "developer", "auditor", "viewer"] as Role[]).map((role) => <option key={role} value={role}>{role}</option>)}</select></label><button className="avatar-button" aria-label={`当前角色 ${state.role}`}>CL<span /></button></div></header>
      <main id="main-content" tabIndex={-1}><div className="view-header-mobile"><div><span>{surfaceMeta[state.surface].label}</span><strong>{current.label}</strong></div><button className="icon-button" onClick={() => setCommandOpen(true)} aria-label="搜索"><Icon name="search" /></button></div>{view}</main>
      <nav className="mobile-bottom-nav" aria-label="移动快捷导航">{["mission-control", "foundry-studio", "chaos-lab", "observability", "audit-replay"].map((id) => { const item = navigation.find((candidate) => candidate.id === id)!; return <button key={id} className={state.view === id ? "active" : ""} onClick={() => navigate(item)}><Icon name={item.icon} /><span>{item.short}</span></button>; })}</nav>
    </div>

    {createOpen ? <Modal title="启动完整自主任务" detail="系统将规划、并行构建、验证、执行策略门禁、准备金丝雀并生成可重放证据。" onClose={() => setCreateOpen(false)}><MissionForm compact onDone={() => setCreateOpen(false)} /></Modal> : null}
    {commandOpen ? <div className="command-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setCommandOpen(false); }}><section className="command-palette" role="dialog" aria-modal="true" aria-label="命令面板"><div className="command-input"><Icon name="search" /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索视图、能力或操作…" aria-label="搜索命令" /><kbd>ESC</kbd></div><div className="command-results"><span>导航到</span>{commands.map((item) => <button key={item.id} onClick={() => navigate(item)}><Icon name={item.icon} /><span><strong>{item.label}</strong><small>{item.hint}</small></span><kbd>↵</kbd></button>)}{!commands.length ? <p className="command-empty">没有匹配的命令</p> : null}</div><footer><span><kbd>↑↓</kbd> 选择</span><span><kbd>↵</kbd> 打开</span><span>OMEGA 命令仅在当前合成工作区执行</span></footer></section></div> : null}
    {toast ? <div className={`toast ${toast.tone}`} role="status" data-testid="toast"><span><Icon name={toast.tone === "success" ? "check" : toast.tone === "danger" ? "alert" : "mission"} /></span><div><strong>{toast.title}</strong>{toast.detail ? <small>{toast.detail}</small> : null}</div></div> : null}
    {pending ? <div className="global-progress" aria-hidden="true"><span /></div> : null}
  </div>;
}
