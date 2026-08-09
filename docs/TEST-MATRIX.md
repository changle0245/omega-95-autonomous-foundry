# Test matrix

## Automated coverage

| Layer | Files | Cases | Primary guarantees |
|---|---:|---:|---|
| Unit and API | 7 | 104 | policy, orchestration, retries, compensation, replay, ledger integrity, chaos, schemas, API envelopes |
| Desktop E2E (Chromium) | 1 | 10 | render, mission, injection denial, chaos, replay, persistence, palette, rollback, validation, viewport |
| Mobile E2E (WebKit) | 1 | 10 | the same ten user journeys at a mobile viewport |
| Total | 8 | 124 | cross-layer deterministic acceptance evidence |

## Quality gate

`npm run check:full` executes:

1. ESLint with zero warnings allowed.
2. TypeScript strict no-emit checking.
3. All Vitest suites.
4. A full Next.js production build, including Workflow WDK generation.
5. All Playwright desktop and mobile journeys against a production server.

The delivery gate also runs `npm audit --audit-level=high` and inspects the rendered interface for console errors and horizontal overflow.

## Contract cases

- Valid autonomous mission reaches a healthy synthetic canary.
- Transient failure retries within budget and commits no duplicate side effects.
- Permanent failure dead-letters and compensates dependent steps.
- Viewer mutation and cross-tenant requests fail closed.
- Prompt injection is denied and recorded.
- Canonical ledger verifies; a changed payload is detected.
- Oversized and schema-invalid API requests receive stable errors.
- Chaos runs contain and recover only declared targets.
- Theme, density and last view survive reload through the versioned journal.
- Every control-plane view is reachable on desktop and mobile.

## Manual/live evidence

- Local Workflow WDK run: start accepted, observed `running`, then `completed`.
- Public deployment: health route, production headers, persistent workflow and E2E suite are rechecked after deployment.
- GitHub Actions: the remote quality workflow must finish without a required failure.
