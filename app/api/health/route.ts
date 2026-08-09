import { requestContext, logRequest, ok } from "@/lib/api";
import { getStorageCapability } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const context = requestContext(request);
  const data = {
    status: "healthy",
    level: "9.5",
    service: "omega-autonomous-foundry",
    runtime: "nextjs-node",
    workflow: { adapter: "workflow-wdk", configured: true, durableOnVercel: true },
    storage: getStorageCapability(),
    guarantees: { synthetic: true, productionReady: false, realMultiRegion: false },
  } as const;
  logRequest("health.checked", context, { storageMode: data.storage.mode });
  return ok(data, context);
}
