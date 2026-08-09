import { z } from "zod";
import { fail, logRequest, ok, parseBody, requestContext } from "@/lib/api";
import { verifyLedger } from "@/lib/event-store";

const eventSchema = z.object({
  id: z.string(), sequence: z.number().int().positive(), tenantId: z.string(), aggregateId: z.string(), type: z.string(), actor: z.string(), timestamp: z.string(),
  severity: z.enum(["info", "low", "medium", "high", "critical"]), summary: z.string(), payload: z.record(z.string(), z.unknown()), correlationId: z.string(),
  idempotencyKey: z.string().optional(), previousHash: z.string(), hash: z.string(),
});
const ledgerSchema = z.object({ events: z.array(eventSchema).max(500) });

export async function POST(request: Request) {
  const context = requestContext(request);
  try {
    const input = await parseBody(request, ledgerSchema, 262_144);
    const verification = verifyLedger(input.events);
    logRequest("ledger.verified", context, { valid: verification.valid, checked: verification.checked, chains: verification.chains });
    return ok(verification, context);
  } catch (error) {
    return fail(error, context);
  }
}
