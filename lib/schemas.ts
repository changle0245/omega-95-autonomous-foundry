import { z } from "zod";

export const roleSchema = z.enum(["owner", "operator", "developer", "auditor", "viewer"]);
export const severitySchema = z.enum(["info", "low", "medium", "high", "critical"]);

export const orchestrationSchema = z.object({
  tenantId: z.string().min(3).max(80),
  role: roleSchema,
  title: z.string().min(3).max(80),
  objective: z.string().min(12).max(600),
  risk: severitySchema,
  failurePlan: z.object({
    stepId: z.enum(["intent-contract", "system-design", "experience-build", "platform-build", "event-model", "verification", "security-gate", "canary-release"]),
    transientAttempts: z.number().int().min(0).max(2).optional(),
    permanent: z.boolean().optional(),
  }).optional(),
});

export const chaosSchema = z.object({
  tenantId: z.string().min(3).max(80),
  role: roleSchema,
  scenarioId: z.enum(["api-latency", "queue-duplicate", "cache-poison", "agent-timeout", "policy-bypass", "database-readonly", "region-loss", "prompt-injection"]),
  autoHeal: z.boolean().default(true),
});

export const policySchema = z.object({
  tenantId: z.string().min(3).max(80),
  resourceTenantId: z.string().min(3).max(80).optional(),
  actor: z.string().min(1).max(80),
  role: roleSchema,
  action: z.string().min(3).max(80),
  resource: z.string().min(1).max(120),
  risk: severitySchema.optional(),
  content: z.string().max(1_000).optional(),
});

export const durableMissionSchema = z.object({
  tenantId: z.string().min(3).max(80),
  title: z.string().min(3).max(80),
  objective: z.string().min(12).max(600),
  idempotencyKey: z.string().min(8).max(120),
});
