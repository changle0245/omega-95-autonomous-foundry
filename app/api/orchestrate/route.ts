import { fail, logRequest, ok, parseBody, requestContext } from "@/lib/api";
import { orchestrateMission } from "@/lib/orchestrator";
import { orchestrationSchema } from "@/lib/schemas";

export async function POST(request: Request) {
  const context = requestContext(request);
  try {
    const input = await parseBody(request, orchestrationSchema);
    const result = orchestrateMission(input);
    logRequest("mission.orchestrated", context, { runId: result.runId, missionStatus: result.mission.status, retries: result.metrics.retries });
    return ok(result, context, 201);
  } catch (error) {
    logRequest("mission.rejected", context, { reason: error instanceof Error ? error.message : "unknown" });
    return fail(error, context);
  }
}
