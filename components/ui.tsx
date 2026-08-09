import type { ButtonHTMLAttributes, ReactNode } from "react";
import type { HealthStatus, MissionStatus, Severity, StepStatus } from "@/lib/types";

export function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const symbols: Record<string, string> = { command: "⌘", mission: "◈", studio: "✦", agents: "⬡", services: "⌁", chaos: "⚡", security: "◇", release: "↗", observe: "∿", audit: "≡", settings: "◎", search: "⌕", plus: "+", chevron: "›", close: "×", menu: "☰", check: "✓", alert: "!", download: "↓", play: "▶", rollback: "↶", globe: "◉", moon: "◐", grid: "▦" };
  return <span aria-hidden="true" className="icon" style={{ width: size, height: size, fontSize: size }}>{symbols[name] ?? "•"}</span>;
}

export function Button({ tone = "secondary", icon, children, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "primary" | "secondary" | "ghost" | "danger"; icon?: string }) {
  return <button className={`${tone}-button button ${className}`} {...props}>{icon ? <Icon name={icon} /> : null}<span>{children}</span></button>;
}

export function StatusPill({ status }: { status: HealthStatus | MissionStatus | StepStatus | Severity | "allow" | "deny" | "require-approval" | "recovered" | "contained" | "healthy" | "paused" | "rolled-back" | "validating" }) {
  const positive = ["healthy", "complete", "allow", "recovered", "pass"].includes(status);
  const negative = ["critical", "failed", "dead-letter", "deny", "blocked", "offline", "rolled-back"].includes(status);
  const warning = ["high", "medium", "degraded", "contained", "retrying", "recovering", "require-approval", "paused"].includes(status);
  return <span className={`status-pill ${positive ? "positive" : negative ? "negative" : warning ? "warning" : "neutral"}`}><i />{status}</span>;
}

export function Panel({ children, className = "", id }: { children: ReactNode; className?: string; id?: string }) {
  return <section className={`panel ${className}`} id={id}>{children}</section>;
}

export function SectionHeading({ eyebrow, title, detail, action }: { eyebrow?: string; title: string; detail?: string; action?: ReactNode }) {
  return <div className="section-heading"><div>{eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}<h2>{title}</h2>{detail ? <p>{detail}</p> : null}</div>{action ? <div className="section-actions">{action}</div> : null}</div>;
}

export function MetricCard({ label, value, trend, tone = "mint", icon }: { label: string; value: string | number; trend?: string; tone?: "mint" | "violet" | "amber" | "rose"; icon?: string }) {
  return <article className={`metric-card ${tone}`}><div className="metric-top"><span>{label}</span>{icon ? <Icon name={icon} /> : null}</div><strong>{value}</strong>{trend ? <small>{trend}</small> : null}</article>;
}

export function Progress({ value, label, tone = "mint" }: { value: number; label?: string; tone?: "mint" | "violet" | "amber" | "rose" }) {
  return <div className="progress-wrap" aria-label={label ?? `进度 ${value}%`}><div className="progress-track"><span className={tone} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>{label ? <small>{label}</small> : null}</div>;
}

export function Empty({ title, detail, icon = "grid" }: { title: string; detail: string; icon?: string }) {
  return <div className="empty-state"><Icon name={icon} size={28} /><strong>{title}</strong><p>{detail}</p></div>;
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}{hint ? <small>{hint}</small> : null}</label>;
}

export function Modal({ title, detail, children, onClose }: { title: string; detail?: string; children: ReactNode; onClose: () => void }) {
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><header><div><span className="eyebrow">OMEGA ACTION</span><h2 id="modal-title">{title}</h2>{detail ? <p>{detail}</p> : null}</div><button className="icon-button" onClick={onClose} aria-label="关闭"><Icon name="close" /></button></header>{children}</section></div>;
}
