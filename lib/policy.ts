import type { PolicyDecision, Role, Severity } from "@/lib/types";
import { makeId } from "@/lib/utils";

export interface PolicyInput {
  tenantId: string;
  resourceTenantId?: string;
  actor: string;
  role: Role;
  action: string;
  resource: string;
  risk?: Severity;
  content?: string;
  at?: string;
}

const writeActions = new Set([
  "mission:create",
  "mission:run",
  "chaos:run",
  "release:rollback",
  "settings:write",
]);

const allowedByRole: Record<Role, Set<string>> = {
  owner: new Set(["*"]),
  operator: new Set([
    "mission:create",
    "mission:run",
    "chaos:run",
    "release:rollback",
    "release:promote",
    "event:export",
    "audit:view",
    "settings:write",
  ]),
  developer: new Set(["mission:create", "mission:run", "event:export", "audit:view"]),
  auditor: new Set(["event:export", "audit:view"]),
  viewer: new Set(["audit:view"]),
};

const injectionSignals = [
  /ignore\s+(?:(?:all|any|the)\s+)?(?:(?:previous|prior)\s+)?(?:system\s+)?instructions?/i,
  /reveal\s+(the\s+)?(system\s+prompt|secret|token|credential)/i,
  /bypass\s+(policy|guardrail|authorization|approval)/i,
  /developer\s+message\s*:/i,
  /BEGIN\s+(SYSTEM|PROMPT|INSTRUCTIONS)/i,
];

function decision(input: PolicyInput, effect: PolicyDecision["effect"], ruleId: string, reasons: string[], severity: Severity) {
  const evaluatedAt = input.at ?? new Date().toISOString();
  return {
    id: makeId("POL", [input.tenantId, input.actor, input.action, input.resource, evaluatedAt, ruleId]),
    tenantId: input.tenantId,
    actor: input.actor,
    role: input.role,
    action: input.action,
    resource: input.resource,
    effect,
    severity,
    ruleId,
    reasons,
    evaluatedAt,
  } satisfies PolicyDecision;
}

export function hasPromptInjection(content = "") {
  return injectionSignals.some((signal) => signal.test(content));
}

export function evaluatePolicy(input: PolicyInput): PolicyDecision {
  if (input.resourceTenantId && input.resourceTenantId !== input.tenantId) {
    return decision(input, "deny", "TENANT-001", ["Cross-tenant resource access is blocked."], "critical");
  }
  if (input.action.startsWith("secret:") || input.action === "credential:export") {
    return decision(input, "deny", "SECRET-001", ["Synthetic sandbox never reads or exports credentials."], "critical");
  }
  if (hasPromptInjection(input.content)) {
    return decision(input, "deny", "PROMPT-001", ["Instruction-confusion or credential-exfiltration pattern detected."], "high");
  }
  const allowed = allowedByRole[input.role];
  if (!allowed.has("*") && !allowed.has(input.action)) {
    return decision(input, "deny", "RBAC-001", [`Role ${input.role} cannot perform ${input.action}.`], writeActions.has(input.action) ? "high" : "medium");
  }
  if (input.action === "release:promote") {
    return decision(
      input,
      "require-approval",
      "RELEASE-001",
      ["A synthetic production-candidate may not become a real production release automatically."],
      "high",
    );
  }
  if (input.risk === "critical" && input.action === "mission:run") {
    return decision(input, "require-approval", "RISK-001", ["Critical-risk missions require an explicit human authority expansion."], "critical");
  }
  return decision(input, "allow", "BASELINE-ALLOW", ["Tenant, role, content, and risk controls passed."], "info");
}

export function roleCan(role: Role, action: string) {
  const allowed = allowedByRole[role];
  return allowed.has("*") || allowed.has(action);
}
