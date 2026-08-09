"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import { omegaReducer, parsePersistedState, type OmegaAction } from "@/lib/reducer";
import { createSeedState } from "@/lib/seed";
import type { ApiEnvelope, ChaosResult, OmegaState, OrchestrationRequest, OrchestrationResult, PolicyDecision } from "@/lib/types";

const STORAGE_KEY = "omega-95-workspace-v1";

interface ToastState { id: number; tone: "success" | "warning" | "danger" | "info"; title: string; detail?: string }
interface OmegaContextValue {
  state: OmegaState;
  dispatch: React.Dispatch<OmegaAction>;
  pending: string | null;
  toast: ToastState | null;
  latestDurableRun: string | null;
  runMission: (request: Omit<OrchestrationRequest, "tenantId" | "role">) => Promise<OrchestrationResult>;
  injectChaos: (scenarioId: string) => Promise<ChaosResult>;
  evaluate: (input: { action: string; resource: string; content?: string; resourceTenantId?: string }) => Promise<PolicyDecision>;
  verifyRemote: () => Promise<{ valid: boolean; checked: number; chains: number }>;
  importWorkspace: (raw: string) => boolean;
}

const OmegaContext = createContext<OmegaContextValue | null>(null);

async function readEnvelope<T>(response: Response): Promise<T> {
  const envelope = await response.json() as ApiEnvelope<T>;
  if (!envelope.ok) throw new Error(envelope.error.message);
  return envelope.data;
}

export function OmegaProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(omegaReducer, undefined, createSeedState);
  const [pending, setPending] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [latestDurableRun, setLatestDurableRun] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const toastCounter = useRef(0);

  const announce = useCallback((tone: ToastState["tone"], title: string, detail?: string) => {
    const id = ++toastCounter.current;
    setToast({ id, tone, title, ...(detail ? { detail } : {}) });
    window.setTimeout(() => setToast((current) => current?.id === id ? null : current), 4_500);
  }, []);

  useEffect(() => {
    const persisted = parsePersistedState(window.localStorage.getItem(STORAGE_KEY));
    if (persisted) dispatch({ type: "hydrate", state: persisted });
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    const readyTimer = window.setTimeout(() => setReady(true), 0);
    return () => window.clearTimeout(readyTimer);
  }, []);

  useEffect(() => {
    if (!ready) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [ready, state]);

  const runMission = useCallback(async (request: Omit<OrchestrationRequest, "tenantId" | "role">) => {
    setPending("mission");
    try {
      const response = await fetch("/api/orchestrate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...request, tenantId: state.tenantId, role: state.role }) });
      const result = await readEnvelope<OrchestrationResult>(response);
      dispatch({ type: "orchestration-complete", result });
      announce(result.mission.status === "complete" ? "success" : result.mission.status === "blocked" ? "warning" : "danger", result.mission.status === "complete" ? "自主任务已完成" : `任务状态：${result.mission.status}`, `${result.metrics.evidenceCount} 份证据 · ${result.metrics.retries} 次有界重试`);
      if (result.mission.status === "complete") {
        fetch("/api/workflows/mission", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ tenantId: result.mission.tenantId, title: result.mission.title, objective: result.mission.objective, idempotencyKey: result.mission.idempotencyKey }) })
          .then((durableResponse) => readEnvelope<{ runId: string }>(durableResponse))
          .then((durable) => setLatestDurableRun(durable.runId))
          .catch(() => undefined);
      }
      return result;
    } finally {
      setPending(null);
    }
  }, [announce, state.role, state.tenantId]);

  const injectChaos = useCallback(async (scenarioId: string) => {
    setPending(`chaos:${scenarioId}`);
    try {
      const response = await fetch("/api/chaos", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ tenantId: state.tenantId, role: state.role, scenarioId, autoHeal: state.settings.autoHeal }) });
      const result = await readEnvelope<ChaosResult>(response);
      dispatch({ type: "chaos-complete", result });
      announce(result.run.status === "recovered" ? "success" : result.run.status === "contained" ? "warning" : "danger", `故障演练：${result.run.status}`, result.run.status === "recovered" ? `${result.run.recoveryMs}ms 内自动恢复` : result.run.signals[0]);
      return result;
    } finally {
      setPending(null);
    }
  }, [announce, state.role, state.settings.autoHeal, state.tenantId]);

  const evaluate = useCallback(async (input: { action: string; resource: string; content?: string; resourceTenantId?: string }) => {
    setPending("policy");
    try {
      const response = await fetch("/api/policy", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ tenantId: state.tenantId, actor: "policy-lab-user", role: state.role, ...input }) });
      const decision = await readEnvelope<PolicyDecision>(response);
      dispatch({ type: "policy-evaluated", decision });
      announce(decision.effect === "allow" ? "success" : "warning", `策略判定：${decision.effect}`, `${decision.ruleId} · ${decision.reasons[0]}`);
      return decision;
    } finally {
      setPending(null);
    }
  }, [announce, state.role, state.tenantId]);

  const verifyRemote = useCallback(async () => {
    setPending("ledger");
    try {
      const response = await fetch("/api/events", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ events: state.events.slice(-500) }) });
      const result = await readEnvelope<{ valid: boolean; checked: number; chains: number }>(response);
      announce(result.valid ? "success" : "danger", result.valid ? "远程账本验证通过" : "检测到账本异常", `${result.checked} 个事件 · ${result.chains} 条关联链`);
      return result;
    } finally {
      setPending(null);
    }
  }, [announce, state.events]);

  const importWorkspace = useCallback((raw: string) => {
    const parsed = parsePersistedState(raw);
    if (!parsed) { announce("danger", "导入失败", "文件不是兼容的 OMEGA 9.5 工作区。 "); return false; }
    dispatch({ type: "hydrate", state: parsed });
    announce("success", "工作区已恢复", `${parsed.events.length} 个事件已载入。`);
    return true;
  }, [announce]);

  const value = useMemo(() => ({ state, dispatch, pending, toast, latestDurableRun, runMission, injectChaos, evaluate, verifyRemote, importWorkspace }), [state, pending, toast, latestDurableRun, runMission, injectChaos, evaluate, verifyRemote, importWorkspace]);
  return <OmegaContext.Provider value={value}>{children}</OmegaContext.Provider>;
}

export function useOmega() {
  const context = useContext(OmegaContext);
  if (!context) throw new Error("useOmega must be used inside OmegaProvider");
  return context;
}
