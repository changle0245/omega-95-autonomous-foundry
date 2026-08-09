import { getRun, start } from "workflow/api";
import { ApiError, fail, logRequest, ok, parseBody, requestContext } from "@/lib/api";
import { durableMissionSchema } from "@/lib/schemas";
import { durableMissionWorkflow } from "@/workflows/mission";

export const maxDuration = 30;

export async function POST(request: Request) {
  const context = requestContext(request);
  try {
    const input = await parseBody(request, durableMissionSchema);
    const run = await start(durableMissionWorkflow, [input]);
    logRequest("workflow.started", context, { workflowRunId: run.runId, idempotencyKey: input.idempotencyKey });
    return ok({ runId: run.runId, status: "queued", durable: true }, context, 202);
  } catch (error) {
    logRequest("workflow.start-failed", context, { reason: error instanceof Error ? error.message : "unknown" });
    return fail(error, context);
  }
}

export async function GET(request: Request) {
  const context = requestContext(request);
  try {
    const runId = new URL(request.url).searchParams.get("runId");
    if (!runId) throw new ApiError("RUN_ID_REQUIRED", "A workflow runId query parameter is required.", 400);
    const run = getRun(runId);
    if (!(await run.exists)) throw new ApiError("RUN_NOT_FOUND", "Workflow run was not found.", 404);
    const [status, workflowName, createdAt, startedAt, completedAt] = await Promise.all([run.status, run.workflowName, run.createdAt, run.startedAt, run.completedAt]);
    logRequest("workflow.status-read", context, { workflowRunId: runId, status });
    return ok({ runId, status, workflowName, createdAt, startedAt, completedAt }, context);
  } catch (error) {
    return fail(error, context);
  }
}
