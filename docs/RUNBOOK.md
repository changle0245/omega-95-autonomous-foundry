# Runbook

## Local operation

```bash
npm ci
npm run dev
```

Health check:

```bash
curl -fsS http://127.0.0.1:3000/api/health
```

## Release gate

```bash
npm run check:full
npm audit --audit-level=high
```

Deploy a production candidate only if all commands exit zero. The repository CI repeats this gate from a clean install.

## Start a durable mission

```bash
curl -fsS -X POST http://127.0.0.1:3000/api/workflows/mission \
  -H 'content-type: application/json' \
  -d '{"tenantId":"tenant-aurora","title":"Workflow proof","objective":"Verify durable step execution.","idempotencyKey":"proof-v1"}'
```

Use the returned `runId`:

```bash
curl -fsS 'http://127.0.0.1:3000/api/workflows/mission?runId=RUN_ID'
```

## Incident triage

1. Read `/api/health` and capture its `requestId`.
2. Inspect Vercel runtime/workflow logs using the same run or request identifier.
3. Determine whether the failure is input rejection, policy denial, bounded retry, dead-letter, browser storage, or deployment failure.
4. Reproduce with synthetic data and preserve the event chain.
5. Prefer rollback to the last healthy deployment over unreviewed production mutation.
6. Re-run the complete gate after repair.

## Browser journal recovery

The Settings view can export and import workspace JSON. Imported state is schema-checked before replacement. Resetting the workspace removes only this project's synthetic browser journal and restores deterministic seed data.

## Rollback

- UI demonstrations expose a modeled rollback; it does not modify Vercel production.
- For a real Vercel rollback, promote the previous verified deployment through Vercel only after checking environment compatibility.
- Source rollback should be a new Git commit or revert, preserving history.

## Escalation boundaries

Stop automation and require explicit authority before adding paid resources, accepting terms, exposing secrets, connecting real customer data, granting broad production access, changing DNS, or processing payments.
