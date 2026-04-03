# Edge Cases & Failure Modes — Clock-In/Clock-Out System

Severity: CRITICAL > HIGH > MEDIUM > LOW

---

## CRITICAL Severity (9 cases)

### 1. Midnight shift crossover (#4)
**Trigger:** Night shift member clocks in 10 PM, out 6 AM
**Edge:** Which calendar date owns the shift?
**Impact:** Wrong overtime calculation, missing from daily reports, split hours make each day look like half-day
**Mitigation:** Attribute to shift-start date; store as single cross-day record; never split by midnight

### 2. DST spring forward — lost hour (#5)
**Trigger:** Clock-in 1:30 AM, DST skips to 3:00 AM, clock-out 7 AM
**Edge:** Wall clock says 4.5h, real elapsed = 5.5h
**Impact:** Member loses 1 hour of pay; compounds across all night-shift workers in DST zones
**Mitigation:** Store UTC timestamps; calculate elapsed from UTC difference, not local time math

### 3. DST fall back — extra hour (#6)
**Trigger:** 1:00-2:00 AM happens twice during fall-back
**Edge:** Ambiguous local time; same wall-clock time occurs twice
**Impact:** Overpay or underpay depending on which "1:30 AM" the system picks
**Mitigation:** UTC storage; record timezone offset at event time; never rely on local time alone

### 4. Timezone travel mid-shift (#10)
**Trigger:** Clock-in Tokyo UTC+9, clock-out London UTC+0
**Edge:** Local-time math produces negative hours or 21-hour "shift"
**Impact:** Anomaly flags, wrong pay, admin confusion
**Mitigation:** UTC-only calculation; store timezone per event; policy for travel time

### 5. Buddy punching (#7)
**Trigger:** Member A clocks in for absent Member B
**Edge:** No physical verification = no detection
**Impact:** Payroll fraud at scale; trust breakdown; legal liability
**Mitigation:** Biometric/selfie verification; device binding; behavioral anomaly detection

### 6. GPS spoofing (#11)
**Trigger:** Fake GPS app defeats geofence
**Edge:** Freely available spoofing tools; hard to detect on all platforms
**Impact:** Systematic remote fraud; "in-office" data is fiction
**Mitigation:** WiFi SSID check; mock location API detection; cell tower correlation; periodic re-verification

### 7. Year-end boundary (#39)
**Trigger:** Clock-in Dec 31 10 PM, clock-out Jan 1 6 AM
**Edge:** Fiscal year boundary + holiday boundary + DST possibility
**Impact:** Wrong fiscal year attribution; missing holiday rate for Jan 1; annual caps miscalculated
**Mitigation:** Split by fiscal boundary with correct rates per segment; holiday awareness per date

### 8. Admin bulk-approves without review (#36)
**Trigger:** "Approve All" on 200 pending corrections
**Edge:** Fraudulent entries mixed in with legitimate ones
**Impact:** Approved fraud; no accountability; payroll processes false data
**Mitigation:** Mandatory random sampling; outlier flags before bulk approve; separate audit trail for bulk vs individual

### 9. Payroll calculation during active edits (#50)
**Trigger:** Payroll batch runs while admin still making corrections
**Edge:** Some employees calculated with old data, some with new
**Impact:** Inconsistent pay batch; partial corrections; debugging nightmare
**Mitigation:** Snapshot isolation for payroll batch; edit freeze window; reconciliation report

---

## HIGH Severity (25 cases)

### 10. Forgot to clock out (#2)
**Edge:** Open session runs indefinitely — 15h, 24h, 48h+
**Mitigation:** Auto-reminder at scheduled end time; auto-close with flag after configurable max duration

### 11. Forgot to clock in (#3)
**Edge:** No record exists for entire workday; discovered at clock-out time
**Mitigation:** Retroactive entry workflow with verification; badge/WiFi correlation as evidence

### 12. Double clock-in from two devices (#8)
**Edge:** Two sessions created within milliseconds; clock-out closes only one
**Mitigation:** Idempotent clock-in with dedup window (e.g., 30 seconds); single-active-session constraint

### 13. Clock-in then immediate clock-out (#9)
**Edge:** 0-second or 1-second session counts as attendance
**Mitigation:** Minimum session duration threshold; flag micro-sessions for review

### 14. Biometric device offline (#14)
**Edge:** Entire team can't clock in; no fallback; mass missing records
**Mitigation:** Multiple fallback methods; device health monitoring; auto-alert on failure

### 15. Mass simultaneous clock-in (#15)
**Edge:** Server latency marks on-time members as late; client timestamp vs server timestamp divergence
**Mitigation:** Client-side timestamps with drift tolerance; infrastructure scaling for peak

### 16. Clock-in while already clocked in (#17)
**Edge:** Second clock-in overwrites first, losing hours; or creates overlapping session
**Mitigation:** Reject with "already clocked in since X" message; prominent current-status display

### 17. Clock-out without clock-in (#18)
**Edge:** No session to close; orphan record or error
**Mitigation:** Clear rejection message; link to manual entry request

### 18. Break spanning midnight (#19)
**Edge:** 30-min break split into two 15-min breaks across days; neither meets minimum
**Mitigation:** Break attributed to shift, not split by calendar day

### 19. Negative duration from swapped times (#20)
**Edge:** Admin accidentally swaps clock-in and clock-out; -8 hours in database
**Mitigation:** Validation: end_time > start_time; reject or warn

### 20. Admin edits own timesheet (#12)
**Edge:** No separation of duties; self-enrichment possible
**Mitigation:** Self-edits require second admin approval; flagged in audit

### 21. Role change mid-pay-period (#22)
**Edge:** Two different roles/rates in same pay period; historical queries break
**Mitigation:** Effective-date tracking; pay period split at role change date

### 22. Clock-in from unauthorized country (#21)
**Edge:** Creates tax/legal liability invisible to admin
**Mitigation:** Country-level location detection; compliance alert before allowing

### 23. 24+ hour continuous shift (#24)
**Edge:** System caps at 24h; overtime tiers undefined past 24h
**Mitigation:** No hard cap; configurable overtime tiers beyond 24h; labor law compliance alerts

### 24. Admin edits while member clocks out (#25)
**Edge:** Race condition: both writes hit simultaneously; one overwrites the other
**Mitigation:** Optimistic locking; conflict detection; row versioning

### 25. Payroll sync with stale data (#26)
**Edge:** Admin correction made 5 minutes after payroll pull
**Mitigation:** Clear cutoff communication; post-cutoff changes queue for next cycle; reconciliation

### 26. Multiple short shifts in one day (#28)
**Edge:** System designed for 1 shift/day overwrites or merges earlier shifts
**Mitigation:** Support multiple sessions per day; gap time excluded from totals

### 27. Automated clock-in bot (#29)
**Edge:** Perfect-timestamp pattern runs weekdays, holidays, sick days
**Mitigation:** Behavioral analysis; device fingerprinting; CAPTCHA rotation

### 28. Former admin retains cached access (#30)
**Edge:** Demoted admin edits timesheets for hours until cache expires
**Mitigation:** Immediate session invalidation on role change; real-time permission checks

### 29. Holiday clock-in at wrong rate (#33)
**Edge:** System records normal rate instead of holiday rate
**Mitigation:** Holiday calendar integration; automatic rate detection; admin alert

### 30. Retroactive schedule change (#34)
**Edge:** Past clock-ins retroactively marked "late"; automated penalties sent
**Mitigation:** Retroactive changes don't trigger automated penalties; manual review required

### 31. Two admins edit same record (#37)
**Edge:** Last-write-wins silently discards first admin's changes
**Mitigation:** Optimistic concurrency control; conflict warning

### 32. Calendar integration conflict (#38)
**Edge:** Calendar says OOO, attendance says present; which is truth?
**Mitigation:** Attendance = source of truth for presence; calendar conflicts as informational alerts

### 33. Multi-workspace hour attribution (#41)
**Edge:** All hours attributed to workspace where clock-in happened, not where work happened
**Mitigation:** Workspace-specific clock-in or time splitting capability

### 34. Clock-in during approved leave (#44)
**Edge:** Double payment: vacation pay + work pay for same day
**Mitigation:** Cross-reference leave calendar; block or alert on conflict

---

## MEDIUM Severity (10 cases)

### 35. Network loss during clock-in (#13)
**Edge:** Request lost; member marked late on retry
**Mitigation:** Offline queue with sync; dedup by device+member+time window

### 36. Clock-in at exact midnight (#16)
**Edge:** 00:00:00 assigned to previous or next day inconsistently
**Mitigation:** Consistent boundary rule (midnight = new day) across all modules

### 37. Leap second (#27)
**Edge:** Timestamp 23:59:60 invalid in most libraries
**Mitigation:** NTP smoothing; leap-second-aware library; or accept 1-second drift

### 38. Break never ended (#35)
**Edge:** 5-hour break recorded; work hours drastically wrong
**Mitigation:** Max break duration auto-end; clock-out auto-ends active break

### 39. Unicode/injection in notes (#31)
**Edge:** SQL injection, XSS, emoji crashes
**Mitigation:** Parameterized queries; input sanitization; UTF-8 support; output encoding

### 40. Rounding policy inconsistency (#46)
**Edge:** Same time rounded differently across departments
**Mitigation:** Single policy; display both actual and rounded; jurisdiction compliance

### 41. Report generation timeout (#40)
**Edge:** Large report times out; admin retries create duplicates
**Mitigation:** Async generation; dedup; progress indicator

### 42. Rounding accumulation (#43)
**Edge:** 30 seconds/day × 250 days = 2+ hours unpaid per employee per year
**Mitigation:** Transparent rounding; accumulation tracking; periodic true-up

### 43. Server crash during clock-out (#23)
**Edge:** Transaction rolled back; member thinks they clocked out
**Mitigation:** Client-side confirmation; retry with idempotency key; pending state

### 44. Micro clock-in cycling (#48)
**Edge:** 50 records in 1 minute from accidental taps
**Mitigation:** Rate limiting (3 toggles/min); notification throttling

---

## Additional Derived Edge Cases (from expansion)

### 45. Double DST transition in single shift
Night shift spans both spring-forward AND crosses into another timezone. Triple time math error.

### 46. Admin on leave approving timesheets
Admin is on vacation but receives approval request via email. Approves from phone in different timezone. Approval timestamp confuses audit trail.

### 47. Clock-in during system maintenance window
Scheduled DB maintenance at 2 AM. Night shift member tries to take a break. System returns 503. Member can't track break, works through it, break not recorded.

### 48. Retroactive holiday addition
Government announces new public holiday retroactive to last week. Members already clocked in normally that day. All records need retroactive holiday rate adjustment.

### 49. Member works through lunch automatically
System auto-deducts 30-min lunch. Member worked through lunch. 30 minutes deducted from pay daily. Member doesn't notice for months. Back-pay owed.

### 50. Simultaneous clock-in and account deactivation
Member presses clock-in at exact moment admin deactivates account. Request in flight when account disabled. Partial state: clock-in record exists but account inactive. Cannot clock out.

### 51. Floating-point rounding in overtime calc
8.333333h × $45/hr overtime. Different floating point implementations round differently. Pennies lost per employee, thousands across company annually.

### 52. Timezone change in same location
Country changes its UTC offset (e.g., Samoa skipped a day in 2011). All historical timestamps need reinterpretation. Clock-in records from before the change show wrong local times.

### 53. Multiple managers with conflicting approvals
Manager A approves overtime. Manager B rejects same overtime (different approval path). System has contradictory approval states. Payroll doesn't know which to use.

### 54. Member clocks in on behalf of team
Team lead uses shared device to clock in 10 team members sequentially. Same IP, same device, 10 different accounts in 2 minutes. Looks like fraud but is legitimate.
