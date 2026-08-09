import { getStepMetadata } from "workflow";
import { makeId, safeText, stableHash } from "@/lib/utils";

export interface DurableMissionInput {
  tenantId: string;
  title: string;
  objective: string;
  idempotencyKey: string;
}

interface DurableArtifact {
  stage: string;
  artifactId: string;
  stepId: string;
  checksum: string;
}

async function compileContract(input: DurableMissionInput): Promise<DurableArtifact> {
  "use step";
  const { stepId } = getStepMetadata();
  const title = safeText(input.title, 80);
  return { stage: "contract", artifactId: makeId("DURABLE-CONTRACT", [input.idempotencyKey, title]), stepId, checksum: stableHash(input) };
}

async function buildSurface(input: DurableMissionInput, surface: string): Promise<DurableArtifact> {
  "use step";
  const { stepId } = getStepMetadata();
  return { stage: surface, artifactId: makeId("DURABLE-BUILD", [input.idempotencyKey, surface]), stepId, checksum: stableHash([input.objective, surface]) };
}

async function verifyArtifacts(input: DurableMissionInput, artifacts: DurableArtifact[]): Promise<DurableArtifact> {
  "use step";
  const { stepId } = getStepMetadata();
  if (new Set(artifacts.map((artifact) => artifact.artifactId)).size !== artifacts.length) throw new Error("Artifact idempotency collision detected.");
  return { stage: "verification", artifactId: makeId("DURABLE-PROOF", artifacts), stepId, checksum: stableHash([input.idempotencyKey, artifacts]) };
}

async function stageCanary(input: DurableMissionInput, proof: DurableArtifact): Promise<DurableArtifact> {
  "use step";
  const { stepId } = getStepMetadata();
  return { stage: "canary", artifactId: makeId("DURABLE-CANARY", [input.idempotencyKey, proof.checksum]), stepId, checksum: stableHash(proof) };
}

export async function durableMissionWorkflow(input: DurableMissionInput) {
  "use workflow";
  const contract = await compileContract(input);
  const builds = await Promise.all([
    buildSurface(input, "experience"),
    buildSurface(input, "platform"),
    buildSurface(input, "event-model"),
  ]);
  const proof = await verifyArtifacts(input, [contract, ...builds]);
  const canary = await stageCanary(input, proof);
  return {
    idempotencyKey: input.idempotencyKey,
    status: "complete" as const,
    artifacts: [contract, ...builds, proof, canary],
  };
}

compileContract.maxRetries = 3;
buildSurface.maxRetries = 3;
verifyArtifacts.maxRetries = 2;
stageCanary.maxRetries = 3;
