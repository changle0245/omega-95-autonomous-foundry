# Security policy

## Scope

OMEGA 9.5 is a synthetic public experiment. It contains no intended secrets, real customer data, production credentials, payment processing, or privileged production integrations.

## Reporting a vulnerability

Please use GitHub's private vulnerability reporting or a private repository security advisory. Do not include working exploit details or sensitive data in a public issue. Include the affected route or component, impact, reproduction steps, and a minimal proof of concept.

## Built-in controls

- Strict input schemas and request-size limits.
- Tenant and role policy checks before modeled mutations.
- Prompt-injection pattern quarantine.
- Hash-linked event integrity verification.
- Bounded retries, compensation, and dead-letter containment.
- Content Security Policy and defensive browser headers.
- Pinned patched transitive dependencies and automated dependency review.
- No client-visible secrets and no required environment variables.

## Non-guarantees

The deterministic simulator and automated tests do not constitute a penetration test, compliance audit, formal verification, or certification. Before adapting this code to real data or production authority, add external identity, server-side durable storage, rate limiting backed by shared infrastructure, secret management, audit retention, backup/restore, and independent security review.
