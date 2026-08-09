import { NextResponse } from "next/server";
import type { ApiEnvelope } from "@/lib/types";
import type { ZodType } from "zod";

export const MAX_BODY_BYTES = 16_384;

export class ApiError extends Error {
  constructor(public code: string, message: string, public status = 400, public details?: unknown) {
    super(message);
  }
}

export function requestContext(request: Request) {
  return {
    requestId: request.headers.get("x-request-id")?.slice(0, 80) || crypto.randomUUID(),
    startedAt: performance.now(),
  };
}

export async function parseBody<T>(request: Request, schema: ZodType<T>, maxBytes = MAX_BODY_BYTES): Promise<T> {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > maxBytes) throw new ApiError("BODY_TOO_LARGE", `Request body exceeds ${maxBytes} bytes.`, 413);
  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > maxBytes) throw new ApiError("BODY_TOO_LARGE", `Request body exceeds ${maxBytes} bytes.`, 413);
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new ApiError("INVALID_JSON", "Request body must be valid JSON.", 400);
  }
  const result = schema.safeParse(parsed);
  if (!result.success) throw new ApiError("VALIDATION_ERROR", "Request failed schema validation.", 422, result.error.flatten());
  return result.data;
}

export function ok<T>(data: T, context: ReturnType<typeof requestContext>, status = 200) {
  const body: ApiEnvelope<T> = {
    ok: true,
    data,
    meta: { requestId: context.requestId, generatedAt: new Date().toISOString(), synthetic: true, durationMs: Number((performance.now() - context.startedAt).toFixed(2)) },
  };
  return NextResponse.json(body, { status, headers: { "x-omega-synthetic": "true", "x-request-id": context.requestId, "cache-control": "no-store" } });
}

export function fail(error: unknown, context: ReturnType<typeof requestContext>) {
  const apiError = error instanceof ApiError ? error : new ApiError("INTERNAL_ERROR", "The synthetic control plane could not complete the request.", 500);
  const body: ApiEnvelope<never> = {
    ok: false,
    error: { code: apiError.code, message: apiError.message, ...(apiError.details ? { details: apiError.details } : {}) },
    meta: { requestId: context.requestId, generatedAt: new Date().toISOString(), synthetic: true, durationMs: Number((performance.now() - context.startedAt).toFixed(2)) },
  };
  return NextResponse.json(body, { status: apiError.status, headers: { "x-omega-synthetic": "true", "x-request-id": context.requestId, "cache-control": "no-store" } });
}

export function logRequest(event: string, context: ReturnType<typeof requestContext>, fields: Record<string, unknown> = {}) {
  console.info(JSON.stringify({ timestamp: new Date().toISOString(), level: "info", service: "omega-control-plane", event, requestId: context.requestId, synthetic: true, ...fields }));
}
