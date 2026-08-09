import { createSeedState } from "@/lib/seed";
import type { ChaosResult, OmegaState, OrchestrationResult, PolicyDecision, Release, Role, Surface, ViewId, WorkspaceSettings } from "@/lib/types";

export type OmegaAction =
  | { type: "navigate"; view: ViewId; surface?: Surface }
  | { type: "set-surface"; surface: Surface }
  | { type: "set-tenant"; tenantId: string }
  | { type: "set-role"; role: Role }
  | { type: "orchestration-complete"; result: OrchestrationResult }
  | { type: "chaos-complete"; result: ChaosResult }
  | { type: "policy-evaluated"; decision: PolicyDecision }
  | { type: "update-settings"; settings: Partial<WorkspaceSettings> }
  | { type: "rollback-release"; releaseId: string }
  | { type: "hydrate"; state: OmegaState }
  | { type: "reset" };

function uniqueById<T extends { id: string }>(values: T[]) {
  return [...new Map(values.map((value) => [value.id, value])).values()];
}

export function omegaReducer(state: OmegaState, action: OmegaAction): OmegaState {
  const savedAt = new Date().toISOString();
  switch (action.type) {
    case "navigate":
      return { ...state, view: action.view, surface: action.surface ?? state.surface };
    case "set-surface":
      return { ...state, surface: action.surface };
    case "set-tenant":
      return state.tenants.some((tenant) => tenant.id === action.tenantId) ? { ...state, tenantId: action.tenantId } : state;
    case "set-role":
      return { ...state, role: action.role };
    case "orchestration-complete":
      return {
        ...state,
        missions: uniqueById([action.result.mission, ...state.missions]),
        events: uniqueById([...state.events, ...action.result.events]),
        traces: uniqueById([...state.traces, ...action.result.traces]),
        policyDecisions: uniqueById([...state.policyDecisions, ...action.result.policyDecisions]),
        releases: action.result.release ? uniqueById([action.result.release, ...state.releases]) : state.releases,
        lastRunId: action.result.runId,
        lastSavedAt: savedAt,
      };
    case "chaos-complete":
      return {
        ...state,
        chaosRuns: uniqueById([action.result.run, ...state.chaosRuns]),
        events: uniqueById([...state.events, ...action.result.events]),
        traces: uniqueById([...state.traces, ...action.result.traces]),
        services: action.result.services,
        policyDecisions: uniqueById([action.result.policyDecision, ...state.policyDecisions]),
        findings: action.result.finding ? uniqueById([action.result.finding, ...state.findings]) : state.findings,
        lastSavedAt: savedAt,
      };
    case "policy-evaluated":
      return { ...state, policyDecisions: uniqueById([action.decision, ...state.policyDecisions]), lastSavedAt: savedAt };
    case "update-settings":
      return { ...state, settings: { ...state.settings, ...action.settings }, lastSavedAt: savedAt };
    case "rollback-release":
      return {
        ...state,
        releases: state.releases.map((release): Release => release.id === action.releaseId
          ? { ...release, environment: "rolled-back", status: "rolled-back", trafficPercent: 0 }
          : release),
        lastSavedAt: savedAt,
      };
    case "hydrate":
      return action.state.schemaVersion === 1 ? action.state : state;
    case "reset":
      return createSeedState();
    default:
      return state;
  }
}

export function parsePersistedState(raw: string | null): OmegaState | undefined {
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw) as Partial<OmegaState>;
    if (parsed.schemaVersion !== 1 || !Array.isArray(parsed.missions) || !Array.isArray(parsed.events)) return undefined;
    return parsed as OmegaState;
  } catch {
    return undefined;
  }
}
