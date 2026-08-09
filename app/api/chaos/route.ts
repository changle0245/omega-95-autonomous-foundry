import { fail, logRequest, ok, parseBody, requestContext } from "@/lib/api";
import { runChaos } from "@/lib/chaos";
import { SERVICE_CATALOG } from "@/lib/catalog";
import { chaosSchema } from "@/lib/schemas";

export async function POST(request: Request) {
  const context = requestContext(request);
  try {
    const input = await parseBody(request, chaosSchema);
    const result = runChaos({ ...input, services: SERVICE_CATALOG });
    logRequest("chaos.completed", context, { chaosRunId: result.run.id, status: result.run.status, scenarioId: input.scenarioId });
    return ok(result, context, 201);
  } catch (error) {
    logRequest("chaos.rejected", context, { reason: error instanceof Error ? error.message : "unknown" });
    return fail(error, context);
  }
}
