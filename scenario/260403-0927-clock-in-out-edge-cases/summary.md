# Scenario Exploration Summary — Clock-In/Clock-Out Edge Cases

**Date:** 2026-04-03
**Iterations:** 50
**Scenario:** Member clock-in/clock-out, time management, admin oversight
**Domain:** Software (Project Management System)

---

## Results Overview

| Metric | Value |
|--------|-------|
| Total iterations | 50 |
| Scenarios generated | 50 (all new — 0 duplicates) |
| Edge cases found (incl. expansions) | 54 |
| Dimensions covered | 12/12 (100%) |
| Unique actors explored | 6 (Member, Admin, System, HR, Payroll, DBA) |
| CRITICAL severity | 9 |
| HIGH severity | 25 |
| MEDIUM severity | 10 |
| Additional derived cases | 10 |

## Composite Score

```
scenario_score = 50 * 10          = 500  (scenarios)
              + 54 * 15          = 810  (edge cases)
              + (12/12) * 30     = 30   (dimension coverage)
              + 6 * 5            = 30   (unique actors)
              + 9 * 3            = 27   (high severity)
              = 1397
```

---

## Dimension Coverage Matrix

| Dimension | Iterations | Scenarios | Key Finding |
|-----------|-----------|-----------|-------------|
| Happy path | 1 | 1 | Baseline established — simple flow |
| Error path | 3 | 3 | Forgot clock-in/out is most common real-world issue |
| Edge case | 8 | 8 | Midnight boundaries and time precision are treacherous |
| Abuse/misuse | 5 | 5 | Buddy punching and GPS spoofing are top fraud vectors |
| Scale | 2 | 2 | Peak clock-in storm and report generation bottleneck |
| Concurrent | 4 | 4 | Race conditions between admin edits and member actions |
| Temporal | 7 | 7 | DST, timezones, and midnight are the hardest problems |
| Data variation | 3 | 3 | Negative durations, injection, rounding policies |
| Permission | 4 | 4 | Admin self-edit and role transitions are governance gaps |
| Integration | 4 | 4 | Payroll sync timing and device failures |
| Recovery | 3 | 3 | Partial transactions and backup restoration |
| State transition | 4 | 4 | "Already clocked in" and termination during session |

---

## Top 10 Most Critical Findings

| # | Title | Why It's Critical |
|---|-------|-------------------|
| 1 | **DST spring forward** | Silent 1-hour pay loss for every night shift worker, twice a year |
| 2 | **Buddy punching** | Systemic payroll fraud, undetectable without biometric/selfie |
| 3 | **Midnight shift crossover** | Wrong date attribution breaks overtime, reports, and pay periods |
| 4 | **GPS spoofing** | Completely defeats geofence-based attendance verification |
| 5 | **Timezone travel** | Negative or 21-hour shifts from local-time math |
| 6 | **Year-end boundary** | Fiscal year + holiday + rate changes compound at worst possible time |
| 7 | **Payroll during active edits** | Inconsistent pay batch — some employees correct, others not |
| 8 | **Admin bulk-approve** | Fraud laundering through "Approve All" button |
| 9 | **Server crash during clock-out** | Member/system state disagreement with no recovery path |
| 10 | **Notification failure during emergency** | Safety risk — admin thinks member isn't in building during fire drill |

---

## Recommendations by Category

### Must-Have (Before Launch)

1. **UTC-only timestamp storage** — Never calculate duration from local times
2. **Idempotent clock-in/out** — Dedup within time window, prevent duplicates
3. **Session state validation** — Can't clock in while clocked in, can't clock out without clock-in
4. **Input validation** — No negative durations, parameterized queries, XSS prevention
5. **Optimistic locking** — Prevent silent overwrites from concurrent edits
6. **Anti-buddy-punch** — At minimum: device binding. Better: selfie verification
7. **Minimum session threshold** — Flag sessions < 1 minute
8. **Clock-out without clock-in handling** — Clear error with manual entry link

### Should-Have (First Quarter)

9. **Auto-reminder for forgotten clock-out** — Push notification after scheduled end time
10. **Holiday calendar integration** — Auto-detect and apply correct pay rates
11. **Leave calendar cross-reference** — Block or alert clock-in during approved leave
12. **Admin self-edit approval** — Require second admin for self-modifications
13. **Rate limiting** — Prevent rapid clock-in/out cycling (max 3 toggles/minute)
14. **Multiple fallback methods** — If biometric fails, app and web still work
15. **Async report generation** — Background jobs with progress and dedup
16. **Role change → session invalidation** — Immediate permission revocation

### Nice-to-Have (Future)

17. **Offline clock-in queue** — Sync when connectivity returns
18. **Payroll snapshot isolation** — Freeze data at batch start
19. **Multi-workspace time splitting** — Attribute hours to correct project
20. **Rounding transparency** — Show actual time alongside rounded time
21. **Behavioral anomaly detection** — Flag too-perfect patterns (bot detection)
22. **Cross-timezone admin dashboard** — Normalize all times with clear TZ indicators
23. **Retroactive change guardrails** — No automated penalties from backdated schedule changes
24. **Termination → auto-close session** — Clean session close at account deactivation

---

## Files Generated

- `scenarios.md` — All 50 scenarios with full situation format, grouped by dimension
- `edge-cases.md` — 54 edge cases with severity, trigger, impact, and mitigation
- `scenario-results.tsv` — Machine-readable iteration log
- `summary.md` — This file

---

## Dimension Heatmap

```
                SEVERITY DENSITY
Dimension       CRIT  HIGH  MED   Total
─────────────────────────────────────────
Temporal         3     4     0     7    ████████████████
Edge case        1     4     3     8    ████████████████
Abuse/misuse     3     2     0     5    ██████████████
Concurrent       2     2     0     4    ████████████
Permission       1     3     0     4    ████████████
Integration      0     4     0     4    ████████████
State transition 0     3     1     4    ████████████
Error path       0     2     1     3    ████████
Recovery         1     1     1     3    ████████
Data variation   0     1     2     3    ██████
Scale            0     1     1     2    ████
Happy path       0     0     0     1    ██
```

**Highest risk area: Temporal (DST, timezones, midnight boundaries)**
**Highest fraud risk: Abuse/misuse (buddy punching, GPS spoofing, bots)**
**Most overlooked: Concurrent (race conditions between admin and member actions)**
