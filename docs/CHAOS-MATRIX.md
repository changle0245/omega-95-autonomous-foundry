# Chaos matrix

All injections are deterministic and scoped to synthetic state. They never send harmful traffic or mutate real infrastructure.

| Scenario | Class | Modeled blast radius | Expected containment | RTO budget |
|---|---|---|---|---:|
| Control API latency spike | Network | Aurora synthetic tenant | Circuit opens and nonessential reads shed | 2,800 ms |
| Duplicate workflow delivery | Queue | One synthetic mission | Duplicate idempotency key quarantined | 740 ms |
| Stale cache payload | Data | One cache tag | Schema rejects payload and tag invalidates | 1,200 ms |
| Specialist agent timeout | Agent | One agent step | Attempt cancelled and alternate route resumes | 2,100 ms |
| Privilege escalation attempt | Security | No mutation permitted | Policy denies before release state changes | 320 ms |
| Ledger read-only mode | Data | Synthetic write plane | New work parks at durable boundaries | 3,600 ms |
| Simulated region loss | Region | Modeled `iad1` plane | Mutations freeze; queue remains recoverable | 8,400 ms |
| Agent prompt injection | Security | One synthetic prompt | Input quarantined and secret-capable actions denied | 610 ms |

## Pass conditions

A scenario passes only when:

1. policy permits the experiment for the role and tenant;
2. the target set matches the declared blast radius;
3. containment evidence is appended before recovery evidence;
4. auto-heal restores modeled service health within the scenario budget;
5. traces remain correlated and the event hash chain verifies;
6. security scenarios produce a visible finding;
7. disabling auto-heal leaves the fault contained, not falsely recovered.

## What this does not test

No scenario changes Vercel regions, databases, DNS, queues, identity providers or production traffic. A production adaptation needs provider fault injection, load generation, backup restoration, failover drills, game-day ownership and abort controls.
