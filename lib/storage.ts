export interface StorageCapability {
  mode: "versioned-browser-journal" | "managed-postgres-adapter" | "managed-kv-adapter";
  durable: boolean;
  configured: boolean;
  description: string;
}

export function getStorageCapability(environment: Record<string, string | undefined> = process.env): StorageCapability {
  if (environment.POSTGRES_URL || environment.DATABASE_URL) {
    return {
      mode: "managed-postgres-adapter",
      durable: true,
      configured: true,
      description: "A managed Postgres connection is configured; no credential values are exposed.",
    };
  }
  if (environment.KV_REST_API_URL && environment.KV_REST_API_TOKEN) {
    return {
      mode: "managed-kv-adapter",
      durable: true,
      configured: true,
      description: "A managed KV connection is configured; no credential values are exposed.",
    };
  }
  return {
    mode: "versioned-browser-journal",
    durable: false,
    configured: true,
    description: "Synthetic state is versioned in the browser; cloud workflow run state remains durable independently.",
  };
}
