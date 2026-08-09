import { fail, logRequest, ok, parseBody, requestContext } from "@/lib/api";
import { evaluatePolicy } from "@/lib/policy";
import { policySchema } from "@/lib/schemas";

export async function POST(request: Request) {
  const context = requestContext(request);
  try {
    const input = await parseBody(request, policySchema);
    const decision = evaluatePolicy(input);
    logRequest("policy.evaluated", context, { decisionId: decision.id, effect: decision.effect, ruleId: decision.ruleId });
    return ok(decision, context);
  } catch (error) {
    return fail(error, context);
  }
}
