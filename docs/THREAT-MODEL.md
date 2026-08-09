# Threat model

## Protected assets

- Tenant-scoped synthetic workspace state.
- Policy decisions and modeled release authority.
- Event-chain integrity and workflow idempotency.
- Browser execution context and public API availability.
- Source and dependency integrity.

## Trust boundaries

```mermaid
flowchart LR
  Internet["Untrusted internet"] --> Browser["Browser boundary"]
  Browser --> Routes["Validated API boundary"]
  Routes --> Policy["Authorization boundary"]
  Policy --> Runtime["Orchestration / workflow runtime"]
  Runtime --> Evidence["Synthetic evidence boundary"]
```

## Abuse cases and controls

| Threat | Current control | Evidence | Remaining production work |
|---|---|---|---|
| Cross-tenant mutation | Resource tenant must match request tenant | Policy unit/API tests | Bind tenant to verified server identity |
| Role escalation | Explicit RBAC action map and fail-closed policy | Security center and policy tests | External IdP, session rotation, step-up auth |
| Prompt injection | Detect and quarantine instruction-confusion patterns | Prompt-injection E2E and chaos scenario | Model-independent classifiers and tool allowlists |
| Duplicate delivery | Stable idempotency keys and deterministic aggregate IDs | Duplicate chaos scenario | Shared transactional idempotency store |
| Event tampering | Per-correlation hash chain and sequence verification | Tamper-detection E2E | Signed/WORM storage and key rotation |
| Oversized/invalid payload | Zod schemas, content-type checks, size limits | API contract tests | Shared edge rate limits and abuse scoring |
| Script/style injection | React escaping, sanitized display text, CSP | Browser console gate | Nonce-based CSP and external security test |
| Dependency compromise | Exact lockfile, patched overrides, audit and Dependabot | `npm audit` and CI | Provenance/SBOM signing and admission policy |
| Workflow runaway | Bounded step retries and explicit graph | Workflow tests and run proof | Budget quotas, cancellation and global kill switch |
| Regional outage | Modeled mutation freeze and recovery UX | Region-loss chaos scenario | Real replicated data and failover exercise |

## Security headers

The deployment sets `nosniff`, frame denial, a restrictive referrer policy, a permissions policy disabling camera/microphone/geolocation/payment, COOP, and a production CSP. Development alone enables `unsafe-eval` because the Next.js development runtime requires it; production does not.

## Honest boundary

The project demonstrates control logic with synthetic identities and data. It does not prove resistance to a real identity-provider compromise, cloud account takeover, DDoS campaign, side channel, insider attack, supply-chain zero-day or multi-region data loss.
