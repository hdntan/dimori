# Clock-In / Clock-Out Scenarios — Full Exploration

> 50 iterations across 12 dimensions. Actors: Member, Admin, System, External Systems.

---

## Happy Path

### #1 Normal clock-in and clock-out
**Actors:** Member, Admin
**Precondition:** Member has active account, assigned schedule 9 AM - 5 PM
**Trigger:** Member taps "Clock In" at 9:00 AM
**Flow:**
1. Member opens app at 9:00 AM, taps Clock In
2. System records timestamp, location (if enabled), device ID
3. Admin dashboard shows member as "Active" in real-time
4. Member works 8 hours
5. Member taps Clock Out at 5:00 PM
6. System calculates 8h00m, marks as complete
7. Admin sees completed timesheet entry
**Expected outcome:** 8-hour record, no overtime, admin has full visibility
**Severity:** -

---

## Error Path

### #2 Forgot to clock out
**Actors:** Member, System, Admin
**Precondition:** Member clocked in at 9:00 AM
**Trigger:** Member leaves office at 5 PM without clocking out
**Flow:**
1. Member forgets to clock out
2. System session remains "open" indefinitely
3. At 11:59 PM, system either: auto-closes (inaccurate hours), stays open (shows 15h+), or sends reminder
4. Next morning, admin sees member with 24h+ open session
5. Member discovers error next day, requests correction
6. Admin must manually approve the correction
**Expected outcome:** System should auto-remind after scheduled end time, then auto-close with flag for admin review
**What could go wrong:** Auto-close at midnight creates wrong hours; no auto-close means wildly inflated reports; reminder goes to email member doesn't check
**Severity:** HIGH

### #3 Forgot to clock in
**Actors:** Member, Admin
**Precondition:** Member arrives at office, starts working
**Trigger:** Member realizes at 5 PM they never clocked in
**Flow:**
1. Member works entire day without clocking in
2. At clock-out time, member has no active session
3. Member requests retroactive clock-in from admin
4. Admin must verify member was actually present (security logs, witness, badge swipe)
5. Admin creates manual entry
**Expected outcome:** Manual entry with audit trail showing it was admin-created, not system-recorded
**What could go wrong:** No mechanism for retroactive entries; member could falsely claim they were present; audit trail missing
**Severity:** HIGH

### #13 Network loss during clock-in
**Actors:** Member, System
**Precondition:** Member is in area with poor connectivity
**Trigger:** Member taps Clock In, network drops
**Flow:**
1. Member taps Clock In at 9:00 AM
2. Request sent but network drops mid-flight
3. App shows loading spinner or no response
4. Member unsure if it registered
5. Member tries again at 9:03 AM when network returns
6. System either: has first attempt (duplicate risk), lost first attempt (9:03 AM recorded as late), or creates two entries
**Expected outcome:** Offline-capable clock-in that syncs when connectivity returns, with dedup by device+member+time window
**What could go wrong:** Duplicate sessions, lost clock-ins, member marked as late due to retry delay
**Severity:** MEDIUM

---

## Edge Cases

### #4 Midnight shift crossover
**Actors:** Member (night shift), Admin
**Precondition:** Member scheduled for night shift 10 PM - 6 AM
**Trigger:** Member clocks in at 10:00 PM
**Flow:**
1. Member clocks in at 10:00 PM on Monday
2. Midnight passes
3. Member clocks out at 6:00 AM on Tuesday
4. System must decide: is this a Monday record or Tuesday record?
5. Hours need to count for correct pay period, overtime calculation, and daily limits
**Expected outcome:** Single record spanning both dates, attributed to the shift-start date, with clear cross-day indicator
**What could go wrong:** Hours split across two days making each look like a half-day; overtime not triggered because neither day shows 8h; admin report filters by date and misses the entry entirely
**Severity:** CRITICAL

### #9 Clock-in then immediate clock-out
**Actors:** Member
**Precondition:** Member has active account
**Trigger:** Member accidentally taps Clock In, immediately taps Clock Out
**Flow:**
1. Member taps Clock In at 9:00:00 AM
2. Member realizes mistake, taps Clock Out at 9:00:01 AM
3. System records 1-second work session
4. This counts as a "worked day" in some systems
5. Affects attendance statistics, daily counts
**Expected outcome:** System should flag sessions under a minimum threshold (e.g., 1 minute) for admin review, not count toward attendance
**What could go wrong:** Counts as a full attendance day; skews average hours statistics; member uses this to game "days present" metrics
**Severity:** HIGH

### #16 Clock-in exactly at midnight
**Actors:** Member, System
**Precondition:** Member works flexible hours
**Trigger:** Member clocks in at exactly 00:00:00
**Flow:**
1. Clock-in timestamp is 00:00:00.000
2. System date logic: does `>=` include midnight in today or yesterday?
3. Different modules interpret differently — attendance says today, payroll says yesterday
4. Daily report for "yesterday" includes this entry; daily report for "today" also includes it
**Expected outcome:** Consistent midnight-boundary rule across all modules (e.g., midnight belongs to the new day)
**What could go wrong:** Double-counting in reports, missing from both days, inconsistent across modules
**Severity:** MEDIUM

### #24 24+ hour continuous shift
**Actors:** Member (doctor/nurse/on-call), Admin
**Precondition:** Member in healthcare or emergency services
**Trigger:** Member clocks in for extended shift
**Flow:**
1. Member clocks in Monday 8 AM
2. Emergency requires continuous presence
3. Member clocks out Tuesday 10 AM — 26 hours
4. System may cap at 24h, overflow, or reject
5. Overtime calc: first 8h normal, 8-12h overtime, 12-24h double-time, 24h+ ???
**Expected outcome:** System supports arbitrary shift lengths with configurable overtime tiers
**What could go wrong:** 24h overflow truncates hours; overtime calculation has no tier for 24h+; labor law violations not flagged
**Severity:** HIGH

### #28 Multiple short shifts in one day
**Actors:** Member (gig/part-time), Admin
**Precondition:** Member works split shifts
**Trigger:** Member clocks in/out 4 times in one day
**Flow:**
1. 6 AM - 9 AM (3h) — morning shift
2. 11 AM - 2 PM (3h) — lunch shift
3. 5 PM - 8 PM (3h) — dinner shift
4. 10 PM - 1 AM (3h) — late shift (crosses midnight)
5. Total: 12 hours across 4 shifts
6. System designed for 1 shift/day shows only the last one, or sums incorrectly
**Expected outcome:** All 4 shifts recorded separately, summed correctly, with gap time excluded
**What could go wrong:** System overwrites earlier shifts; gap time counted as work time; midnight-crossing shift creates confusion
**Severity:** HIGH

### #33 Clock-in on public holiday
**Actors:** Member, Admin, System
**Precondition:** Company has defined holiday calendar
**Trigger:** Member clocks in on Christmas Day
**Flow:**
1. Member doesn't know/care it's a holiday, clocks in
2. System records normal clock-in — no holiday flag
3. Hours calculated at 1x rate instead of 2x/2.5x holiday rate
4. Payroll processes at normal rate
5. Member doesn't notice until paycheck
6. Admin never reviewed because "no anomalies detected"
**Expected outcome:** System should flag holiday clock-ins, apply correct rate automatically, alert admin
**What could go wrong:** Wrong pay rate; no holiday awareness in system; different holidays per region/country not configured
**Severity:** HIGH

### #39 Year-end boundary
**Actors:** Member, Admin, Payroll System
**Precondition:** Member works night shift on New Year's Eve
**Trigger:** Clock-in Dec 31 10 PM, clock-out Jan 1 6 AM
**Flow:**
1. Member clocks in 10 PM Dec 31
2. Midnight: year changes
3. Clock-out 6 AM Jan 1
4. Hours must split across fiscal years
5. Annual hour caps, PTO accrual, tax calculations affected
6. Jan 1 is a public holiday — those hours need holiday rate
7. Dec 31 hours need year-end rate
**Expected outcome:** Correct fiscal year attribution, split rates, holiday detection for Jan 1 portion
**What could go wrong:** All hours in old year or new year; holiday rate not applied to Jan 1 portion; annual totals wrong for both years
**Severity:** CRITICAL

### #43 Exactly 0 minutes of overtime (rounding edge)
**Actors:** Member, System
**Precondition:** 8-hour standard workday, system rounds to nearest minute
**Trigger:** Member works exactly 8h00m30s
**Flow:**
1. Clock-in 9:00:00 AM, clock-out 5:00:30 PM
2. Actual work: 8 hours, 0 minutes, 30 seconds
3. System rounds to 8h00m — no overtime
4. 30 seconds lost per day × 250 work days = 125 minutes/year = 2+ hours unpaid
5. Multiply by all employees — significant aggregate loss
**Expected outcome:** Transparent rounding policy, applied consistently, visible to member
**What could go wrong:** Systematic bias in rounding (always down); accumulation over time; labor law violations in some jurisdictions
**Severity:** MEDIUM

### #48 Micro clock-in/out rapid cycling
**Actors:** Member (accidental), System, Admin
**Precondition:** Member's phone unlocked in pocket/child playing
**Trigger:** 50 rapid clock-in/clock-out cycles in 1 minute
**Flow:**
1. App receives 50 clock-in and 50 clock-out requests in 60 seconds
2. System creates 50 timesheet records
3. Admin dashboard shows 50 notifications
4. Timesheet for this member is unusable
5. Daily report shows 50 "sessions" averaging 1.2 seconds each
**Expected outcome:** Rate limiting — reject rapid cycling after 3 toggles in 1 minute, alert admin
**What could go wrong:** No rate limit; notification flood to admin; database filled with junk records; aggregate reports corrupted
**Severity:** MEDIUM

---

## Temporal

### #5 DST spring forward
**Actors:** Member, System
**Precondition:** Member works night shift in DST-observing timezone
**Trigger:** DST transition at 2:00 AM — clocks spring forward to 3:00 AM
**Flow:**
1. Member clocks in at 1:30 AM
2. At 2:00 AM, clocks jump to 3:00 AM (1 hour disappears)
3. Member clocks out at 7:00 AM
4. Wall clock duration: 1:30→3:00→7:00 = 4.5 hours
5. Actual hours worked: 5.5 hours (the missing hour was still worked)
6. If system uses wall clock time: member loses 1 hour of pay
**Expected outcome:** System stores UTC timestamps, calculates actual elapsed time, not wall-clock difference
**What could go wrong:** 1 hour of pay lost; member disputes; system using local time for calculations
**Severity:** CRITICAL

### #6 DST fall back
**Actors:** Member, System
**Precondition:** Member works night shift in DST-observing timezone
**Trigger:** DST transition at 2:00 AM — clocks fall back to 1:00 AM
**Flow:**
1. Member clocks in at 12:30 AM
2. At 2:00 AM, clocks fall back to 1:00 AM (1:00-2:00 happens twice)
3. Member clocks out at 7:00 AM
4. Wall clock duration appears to be 7.5 hours
5. Actual hours worked: 6.5 hours (extra hour wasn't worked)
6. Or if member DID work through both 1-2 AM periods: 7.5 actual hours
**Expected outcome:** UTC-based calculation; system must handle ambiguous local times during fall-back
**What could go wrong:** Extra hour of pay given (or denied); ambiguous timestamp 1:30 AM — which one?
**Severity:** CRITICAL

### #10 Member travels across timezones
**Actors:** Member (remote/traveling), Admin
**Precondition:** Member is traveling for work
**Trigger:** Member clocks in from Tokyo, flies to London, clocks out from London
**Flow:**
1. Clock-in: 9:00 AM JST (UTC+9) = 00:00 UTC
2. Member flies 12 hours to London
3. Clock-out: 9:00 PM GMT (UTC+0) = 21:00 UTC
4. UTC elapsed: 21 hours
5. Actual work during flight: maybe 4 hours
6. Admin in New York sees: clocked in at 7 PM yesterday, clocked out at 4 PM today
**Expected outcome:** System records UTC + timezone at each event; admin view normalizes to a single timezone; travel policy handles flight time
**What could go wrong:** Negative hours if using local-time math; 21-hour "shift" flags as anomaly; no way to attribute hours to correct timezone
**Severity:** CRITICAL

### #19 Break that spans midnight
**Actors:** Member (night shift)
**Precondition:** Member on night shift, takes late break
**Trigger:** Member starts break at 11:45 PM
**Flow:**
1. Break starts 11:45 PM Monday
2. Midnight passes
3. Break ends 12:15 AM Tuesday
4. System splits workday at midnight: Monday shows 15-min break, Tuesday shows 15-min break
5. Or: total break = 30 min but only 15 min attributed to each day's break quota
**Expected outcome:** Break treated as single 30-min event, attributed to shift (not split by day)
**What could go wrong:** Break split across days; neither day shows full break compliance; labor law minimum break not met on either day according to records
**Severity:** HIGH

### #27 Leap second
**Actors:** System
**Precondition:** International authority announces leap second
**Trigger:** Leap second added at 23:59:60 UTC
**Flow:**
1. Member clocks in at 23:59:59 UTC
2. Leap second: clock shows 23:59:60
3. Member clocks out at 00:00:01 UTC
4. Timestamp "23:59:60" is invalid in most datetime libraries
5. System crashes, rejects the record, or stores corrupted timestamp
**Expected outcome:** System uses leap-second-aware time library or NTP smoothing
**What could go wrong:** Crash; corrupted record; 2-second shift appears as negative time or 86401-second day
**Severity:** MEDIUM

### #34 Schedule change with retroactive effect
**Actors:** Admin, Member, System
**Precondition:** Member's schedule was 9-5, Admin changes it to 8-4
**Trigger:** Admin makes change effective "last Monday"
**Flow:**
1. Admin updates schedule, backdated to last Monday
2. Member clocked in at 9:00 AM Mon-Fri (as per old schedule)
3. System retroactively marks all 9 AM clock-ins as "1 hour late"
4. Attendance score drops; late notices generated for past days
5. Member receives 5 retroactive "late" warnings
**Expected outcome:** Retroactive schedule changes should not generate automated penalties; flag for manual review
**What could go wrong:** Automated late penalties applied retroactively; employee disputes; unfair warnings
**Severity:** HIGH

### #42 Timezone mismatch between member and admin
**Actors:** Member (UTC+5:30), Admin (UTC-5)
**Precondition:** Distributed team across timezones
**Trigger:** Member clocks in at their local 9 AM
**Flow:**
1. Member clocks in 9:00 AM IST (UTC+5:30) = 03:30 UTC
2. Admin views dashboard at 9:00 AM EST (UTC-5) = 14:00 UTC
3. Admin's dashboard shows member clocked in at "10:30 PM yesterday" (EST conversion)
4. Admin thinks member is working overnight shifts
5. Admin's "who's working right now" shows member as inactive (it's 10:30 PM admin's time)
**Expected outcome:** Admin dashboard shows times in admin's timezone with clear timezone indicator; "who's working now" uses UTC comparison
**What could go wrong:** Admin misinterprets work patterns; timezone label missing; "today's attendance" uses admin's date, missing member's full day
**Severity:** HIGH

---

## Abuse / Misuse

### #7 Buddy punching
**Actors:** Member A, Member B (absent), Admin
**Precondition:** Clock-in uses simple button tap (no biometric/photo)
**Trigger:** Member A clocks in for absent Member B
**Flow:**
1. Member B texts Member A: "Running late, clock me in?"
2. Member A uses Member B's phone/account to clock in at 9:00 AM
3. Member B arrives at 10:30 AM
4. Admin's dashboard shows Member B as present since 9:00 AM
5. Member B gets paid for 1.5 hours not worked
**Expected outcome:** Anti-buddy-punch measures: biometric, selfie verification, device binding, or IP/location correlation
**What could go wrong:** Widespread practice; significant payroll fraud; admin unaware; no audit trail to detect
**Severity:** CRITICAL

### #11 GPS location spoofing
**Actors:** Member, System
**Precondition:** System requires GPS-based location for clock-in
**Trigger:** Member uses fake GPS app
**Flow:**
1. Member is at home (5 km from office)
2. Member activates GPS spoofing app, sets location to office
3. Clock-in with geofence check passes
4. Admin sees member "at office"
5. Member works from home (or doesn't work at all)
**Expected outcome:** Anti-spoofing: WiFi SSID verification, cell tower triangulation, mock location API detection on Android
**What could go wrong:** Undetected fraud; GPS spoofing apps freely available; iOS/Android differ in detection capability
**Severity:** CRITICAL

### #21 Clock-in from unauthorized location/country
**Actors:** Member, Admin, Legal/Compliance
**Precondition:** Member is remote worker
**Trigger:** Member clocks in while traveling abroad
**Flow:**
1. Member on vacation in Country X, decides to "work a few hours"
2. Clocks in from Country X
3. Company has no legal entity in Country X
4. Creates permanent establishment tax risk
5. Employment law of Country X may apply
6. Admin has no visibility into the compliance risk
**Expected outcome:** System should detect country-level location changes and alert compliance team before allowing clock-in
**What could go wrong:** Tax liability created; employment law violations; insurance coverage void; admin never knows
**Severity:** HIGH

### #29 Automated clock-in bot
**Actors:** Member (tech-savvy), System
**Precondition:** Clock-in is API-based or web-based
**Trigger:** Member creates automated script
**Flow:**
1. Member writes cron job: `curl -X POST /api/clock-in` at 9:00 AM daily
2. Script runs on weekdays, holidays, sick days, vacation days
3. Member accumulates false attendance records
4. Admin sees perfect attendance
5. Payroll processes all days as worked
**Expected outcome:** Bot detection: CAPTCHA rotation, device fingerprinting, behavioral analysis (instant-precise clock-ins daily)
**What could go wrong:** Difficult to detect; perfect 9:00:00 timestamp pattern is only heuristic; false positives for punctual members
**Severity:** HIGH

### #36 Admin bulk-approves without reviewing
**Actors:** Admin, Multiple Members
**Precondition:** 200 pending timesheet corrections
**Trigger:** Admin clicks "Approve All"
**Flow:**
1. Month-end: 200 correction requests pending
2. Admin overwhelmed, clicks "Approve All"
3. Among the 200: 3 fraudulent entries (inflated hours, fake overtime)
4. All approved, sent to payroll
5. No audit trail distinguishes reviewed vs bulk-approved
**Expected outcome:** Bulk approve should require random sampling confirmation; flag outliers; audit trail marks bulk vs individual approval
**What could go wrong:** Fraud passes through; no accountability; admin can't claim ignorance because they clicked approve
**Severity:** CRITICAL

### #44 Clock-in during approved leave
**Actors:** Member, System, Admin
**Precondition:** Member has approved vacation leave for this week
**Trigger:** Member clocks in while on vacation
**Flow:**
1. Member on approved vacation Mon-Fri
2. Member clocks in Tuesday from remote location
3. System allows clock-in (no cross-reference with leave system)
4. Member works 8 hours, gets regular pay
5. Member also gets vacation pay for Tuesday
6. Double payment: vacation pay + work pay for same day
**Expected outcome:** System should cross-reference leave calendar; block clock-in during approved leave or alert admin
**What could go wrong:** Double payment; leave balance not adjusted; repeated exploit; no cross-system integration
**Severity:** HIGH

---

## Concurrent

### #8 Double clock-in from two devices
**Actors:** Member, System
**Precondition:** Member has app on phone and desktop
**Trigger:** Member taps clock-in on both devices within seconds
**Flow:**
1. Member taps Clock In on phone at 9:00:00.100
2. Member clicks Clock In on desktop at 9:00:00.300
3. Both requests hit server within 200ms
4. No mutex/lock: two sessions created
5. Member now has two active sessions
6. Clock-out closes one session, other remains open
**Expected outcome:** Idempotent clock-in: second request within time window returns existing session
**What could go wrong:** Two overlapping sessions; double-counted hours; clock-out only closes one; admin sees duplicate
**Severity:** HIGH

### #25 Admin edits while member clocks out
**Actors:** Admin, Member, System
**Precondition:** Admin is correcting member's earlier clock-in time
**Trigger:** Admin saves edit at same moment member clocks out
**Flow:**
1. Admin opens member's timesheet, edits clock-in from 9:15 to 9:00
2. At the exact same moment, member clicks Clock Out
3. Race condition: admin's PUT and member's POST hit simultaneously
4. Possible: admin's edit overwrites clock-out timestamp; OR clock-out overwrites admin's edit
5. Data integrity compromised
**Expected outcome:** Optimistic locking or row versioning; conflict detection; last-write-wins with audit trail
**What could go wrong:** Lost updates; data corruption; no conflict detection; neither party knows their action was overwritten
**Severity:** CRITICAL

### #37 Two admins edit same timesheet
**Actors:** Admin A, Admin B, Member
**Precondition:** Both admins have permission to edit member's timesheet
**Trigger:** Both open and edit the same record simultaneously
**Flow:**
1. Admin A opens member's Monday record: 9:00-5:00
2. Admin B opens same record: 9:00-5:00
3. Admin A changes clock-in to 8:45 (member was early), saves
4. Admin B changes clock-out to 5:30 (member worked late), saves
5. Admin B's save overwrites Admin A's change
6. Final record: 9:00-5:30 (Admin A's correction lost)
**Expected outcome:** Optimistic concurrency control; warn Admin B that record changed since they loaded it
**What could go wrong:** Silent data loss; no merge capability; last-write-wins without notification; audit trail shows both edits but final state reflects only one
**Severity:** HIGH

### #50 Payroll calculation during active edits
**Actors:** Admin, Payroll System
**Precondition:** Payroll batch runs at midnight
**Trigger:** Admin making last-minute corrections at 11:58 PM
**Flow:**
1. Payroll batch starts at midnight, reads employee A's timesheet (uncorrected)
2. Admin saves correction for employee A at 12:01 AM
3. Payroll reads employee B's timesheet (corrected, because admin fixed it before batch got to B)
4. Employee A paid on old data, Employee B paid on new data
5. Inconsistent pay batch — same corrections applied to some, not others
**Expected outcome:** Payroll batch should snapshot all data at start time (read isolation); or admin edits blocked during payroll window
**What could go wrong:** Inconsistent pay; some employees correct, others not; debugging requires comparing snapshot vs live data
**Severity:** CRITICAL

---

## Scale

### #15 Mass simultaneous clock-in
**Actors:** 500 Members, System
**Precondition:** Large company, standard 9 AM start
**Trigger:** 500 employees clock in between 8:55-9:05 AM
**Flow:**
1. 500 concurrent clock-in requests hit server
2. Server CPU spikes, response times increase
3. Some requests queue for 30+ seconds
4. Members whose requests complete at 9:01 AM are marked "on time"
5. Members whose requests queue until 9:06 AM are marked "late" (server delay, not member delay)
6. Request timestamp vs server-processed timestamp diverges
**Expected outcome:** Use client-side timestamp (with drift tolerance) for clock-in time, not server-received time; scale infrastructure for peak loads
**What could go wrong:** False "late" marks due to server latency; members penalized for infrastructure issue; retries create duplicates
**Severity:** HIGH

### #40 Report generation timeout
**Actors:** Admin, System
**Precondition:** Large dataset — 1000 employees × 12 months
**Trigger:** Admin requests annual attendance report
**Flow:**
1. Admin clicks "Generate Annual Report" for all employees
2. Query scans millions of rows
3. Request takes 45 seconds, HTTP timeout at 30s
4. Browser shows error
5. Admin clicks again — now two background report jobs running
6. Both complete, two emails sent, confusing admin
**Expected outcome:** Async report generation with progress indicator; dedup queued requests; notify when ready
**What could go wrong:** Timeout frustration; duplicate jobs; server overload; no progress feedback; stale data if report takes too long
**Severity:** MEDIUM

---

## Permission

### #12 Admin edits own timesheet
**Actors:** Admin (self-serving)
**Precondition:** Admin has full timesheet edit permissions
**Trigger:** Admin modifies their own clock-in/out records
**Flow:**
1. Admin clocked in at 10:30 AM (late)
2. Admin edits own record to show 9:00 AM
3. No approval workflow for admin self-edits
4. No one reviews admin timesheets
5. Payroll processes the falsified record
**Expected outcome:** Admin self-edits require approval from a different admin or super-admin; audit trail flags self-edits
**What could go wrong:** Unchecked fraud; no separation of duties; audit trail exists but no one reviews it
**Severity:** HIGH

### #22 Role change mid-pay-period
**Actors:** Member→Admin, HR, System
**Precondition:** Member promoted to Admin on the 15th of the month
**Trigger:** Role change applied mid-pay-period
**Flow:**
1. Member clocked in as "Member" role days 1-14
2. Promoted to "Admin" on day 15
3. Days 15-30 clocked in as "Admin" role
4. Pay rate changes mid-period
5. Timesheet report shows two different roles for same person
6. Historical queries: "show all admin timesheets" includes days 15-30 but not 1-14
**Expected outcome:** Role-effective-date tracking; pay period split; historical queries respect point-in-time role
**What could go wrong:** Full month at new rate (overpay) or old rate (underpay); broken reports; permission gaps during transition
**Severity:** CRITICAL

### #30 Former admin retains cached access
**Actors:** Former Admin, System
**Precondition:** Employee demoted from admin, but session/cache not invalidated
**Trigger:** Former admin accesses admin functions
**Flow:**
1. Admin demoted to member at 2:00 PM
2. Admin's browser session still has admin JWT/cookie
3. Session cache not invalidated
4. Former admin edits other members' timesheets at 2:30 PM
5. Edits succeed because cache hasn't expired
6. Changes applied without authorization
**Expected outcome:** Role changes must immediately invalidate all active sessions; force re-authentication
**What could go wrong:** Unauthorized edits for hours until cache expires; no real-time permission check; changes have no rollback
**Severity:** HIGH

### #41 Multi-workspace member
**Actors:** Member, Admin A (Workspace A), Admin B (Workspace B)
**Precondition:** Member assigned to two projects/workspaces
**Trigger:** Member clocks in and works across both
**Flow:**
1. Member clocks into Workspace A at 9 AM
2. Member works on Workspace B tasks from 10 AM - 3 PM
3. Member clocks out from Workspace A at 5 PM
4. All 8 hours attributed to Workspace A
5. Admin B sees 0 hours for this member
6. Workspace B budget shows no labor cost
7. Workspace A overcharged
**Expected outcome:** Ability to split hours across workspaces; or clock into specific workspace; admin visibility across workspaces
**What could go wrong:** Wrong cost attribution; budget discrepancies; admin B unaware member worked on their project; billing disputes
**Severity:** HIGH

---

## Integration

### #14 Biometric device offline
**Actors:** Members (entire team), System, Admin
**Precondition:** Company uses fingerprint scanner as primary clock-in method
**Trigger:** Scanner hardware fails
**Flow:**
1. Fingerprint scanner goes offline at 8:50 AM
2. Employees arrive 8:55-9:05, can't clock in
3. No fallback mechanism (no app, no web, no manual)
4. Entire team has no clock-in records for the day
5. Admin discovers at noon — 3 hours of missing data
6. Manual entry needed for 50 employees
**Expected outcome:** Multiple fallback methods: mobile app, web portal, manual entry with admin approval; device health monitoring
**What could go wrong:** No fallback = entire team's day lost; mass manual entry error-prone; device failure not detected until too late
**Severity:** HIGH

### #26 Payroll sync with stale data
**Actors:** Admin, Payroll System, Member
**Precondition:** Payroll pulls data at scheduled time
**Trigger:** Admin makes correction after payroll pull
**Flow:**
1. Payroll system pulls timesheet data at 11:00 PM
2. Admin approves a correction at 11:05 PM (5 minutes late)
3. Correction: member's Monday changed from 6h to 8h
4. Payroll calculates with old 6h data
5. Member underpaid by 2 hours
6. Correction exists in timesheet but not in payroll
**Expected outcome:** Payroll pull should have a cutoff with clear communication; post-cutoff changes flagged for next cycle; reconciliation report
**What could go wrong:** Underpayment; member disputes; no reconciliation between systems; correction falls through the cracks
**Severity:** HIGH

### #38 Calendar integration conflict
**Actors:** Member, System, Admin
**Precondition:** System integrates with Google Calendar / Outlook
**Trigger:** Calendar shows "Out of Office" but member is clocked in
**Flow:**
1. Member set OOO in calendar for Tuesday
2. Plans changed — member comes to work Tuesday
3. Member clocks in normally
4. Admin dashboard shows conflict: Calendar=OOO, Attendance=Present
5. Automated systems: calendar triggered OOO auto-responder, but member is working
6. Who is right? Calendar or attendance system?
**Expected outcome:** Attendance system is source of truth for presence; calendar conflicts surfaced as informational alert, not blocker
**What could go wrong:** Automated workflows triggered by calendar (meeting declines, OOO replies) conflict with actual presence; admin confused
**Severity:** HIGH

### #49 Mobile app version mismatch
**Actors:** Member, System
**Precondition:** Backend updated, member hasn't updated app
**Trigger:** Member clocks in with old app version
**Flow:**
1. Backend API updated to v2 (new request format)
2. Member's app still on v1
3. Clock-in request sent in v1 format
4. Backend: either rejects (member can't clock in) or silently drops fields
5. Member sees "success" (app doesn't show error)
6. Server: no record, or partial record missing location/device data
**Expected outcome:** API versioning with backward compatibility window; app force-update mechanism; clear error on version mismatch
**What could go wrong:** Silent data loss; member thinks they clocked in; ghost records with missing fields; debugging nightmare
**Severity:** HIGH

---

## Recovery

### #23 Server crash during clock-out
**Actors:** Member, System, Admin
**Precondition:** Member clicking clock-out
**Trigger:** Server crashes mid-transaction
**Flow:**
1. Member clicks Clock Out at 5:00 PM
2. Server begins transaction: update session end_time
3. Server crashes before COMMIT
4. Transaction rolled back
5. Member sees error or timeout, but assumes it worked (optimism bias)
6. System shows member still clocked in
7. Next day: member has 24h+ open session
**Expected outcome:** Client-side confirmation required (not fire-and-forget); retry with idempotency key; pending-clock-out state
**What could go wrong:** Lost clock-out; inflated hours; member and system disagree on state; no retry mechanism
**Severity:** CRITICAL

### #32 Database restore loses recent clock-ins
**Actors:** System Admin (DBA), Members, Admin
**Precondition:** Database corruption requires restore from backup
**Trigger:** Database restored from 2-hour-old backup
**Flow:**
1. Database issue detected at 11:00 AM
2. Latest clean backup: 9:00 AM
3. Restore completed — all data after 9:00 AM lost
4. 200 employees clocked in between 9:00-11:00 AM — all records gone
5. No WAL (write-ahead log) available
6. Members and admin don't know their records are missing
7. End of day: 200 employees appear to have "not clocked in"
**Expected outcome:** WAL replay; event sourcing with separate event store; post-restore reconciliation report; member notification
**What could go wrong:** Mass "absent" records; payroll affected for 200 people; no notification of data loss; trust in system destroyed
**Severity:** HIGH

### #45 Clock-in saved but notification failed
**Actors:** Member, System, Admin
**Precondition:** Clock-in depends on two services: DB write + notification
**Trigger:** DB write succeeds, notification service down
**Flow:**
1. Member clocks in at 9:00 AM
2. Database records the clock-in successfully
3. Notification to admin's real-time dashboard fails (notification service down)
4. Admin's "Who's here now?" board doesn't show the member
5. Fire drill at 10 AM — admin checks dashboard
6. Member not listed → admin reports member as missing
7. Member is actually in the building
**Expected outcome:** Dashboard should poll DB directly, not rely solely on push notifications; notification failure should be visible to admin
**What could go wrong:** Safety issue during emergency; admin makes decisions based on incomplete real-time data; member blamed for not being present
**Severity:** CRITICAL

---

## State Transition

### #17 Clock-in while already clocked in
**Actors:** Member, System
**Precondition:** Member has active clock-in session
**Trigger:** Member taps Clock In again
**Flow:**
1. Member clocked in at 9:00 AM
2. At 1:00 PM, member taps Clock In (forgot they already did)
3. System options: reject (good), overwrite 9:00→1:00 (bad, loses 4h), create second session (bad, overlap)
4. If rejected: member confused, no feedback on current status
5. If overwritten: 4 hours of work lost from record
**Expected outcome:** System shows current status prominently; second clock-in rejected with "You're already clocked in since 9:00 AM"
**What could go wrong:** Hours overwritten silently; duplicate sessions; member confused about their status
**Severity:** HIGH

### #18 Clock-out without clock-in
**Actors:** Member, System
**Precondition:** Member has no active session
**Trigger:** Member tries to clock out
**Flow:**
1. Member forgot to clock in (or system lost the record)
2. At 5:00 PM, member taps Clock Out
3. No active session to close
4. System: reject (member stranded), create clock-in+clock-out at same time (useless), or prompt for clock-in time
**Expected outcome:** System rejects with clear message: "No active session. Did you forget to clock in? Request a manual entry."
**What could go wrong:** Orphan clock-out record with no start time; null reference errors; member can't resolve without admin help
**Severity:** HIGH

### #35 Break started but never ended
**Actors:** Member, System
**Precondition:** Member on active break
**Trigger:** Emergency pulls member back to work, forgets to end break
**Flow:**
1. Member starts break at 12:00 PM
2. Emergency call at 12:15 PM — member runs back to work
3. Member forgets to tap "End Break"
4. System shows member on break for rest of day
5. At 5:00 PM, member clocks out
6. System: 8h total - 5h break = 3h work (wrong — actual break was 15 min)
**Expected outcome:** Auto-end break after max duration (e.g., 2h); or clock-out auto-ends active break; alert for abnormally long breaks
**What could go wrong:** 5-hour break recorded; payroll calculates only 3 hours of work; member's reported hours drastically wrong
**Severity:** MEDIUM

### #47 Member terminated while clocked in
**Actors:** HR, Member, System, Admin
**Precondition:** Member is currently clocked in, working
**Trigger:** HR terminates the member's account
**Flow:**
1. Member clocked in at 9:00 AM, working normally
2. HR processes termination at 2:00 PM (effective immediately)
3. System deactivates member's account
4. Member's active clock-in session: no end time
5. Options: auto-clock-out at termination time (2 PM), leave orphan session, crash
6. Member can no longer access app to clock out
7. Final paycheck needs accurate last-day hours
**Expected outcome:** Termination auto-closes active session at termination timestamp; generates final timesheet for payroll; audit trail
**What could go wrong:** Orphan session inflates hours; member can't self-close; final paycheck wrong; no automated handling of edge case
**Severity:** HIGH

---

## Data Variation

### #20 Negative duration from admin correction error
**Actors:** Admin, System
**Precondition:** Admin editing timesheet manually
**Trigger:** Admin swaps clock-in and clock-out times by mistake
**Flow:**
1. Member worked 9 AM - 5 PM
2. Admin tries to correct, accidentally enters: Clock-in 5:00 PM, Clock-out 9:00 AM
3. System calculates: -8 hours
4. Negative hours in the database
5. Weekly report shows -8h for this day
6. Payroll: negative pay? Deduction? Crash?
**Expected outcome:** Validation: clock-out must be after clock-in; reject or warn on negative duration
**What could go wrong:** Negative values propagate to reports and payroll; no validation; database allows negative durations
**Severity:** MEDIUM

### #31 Unicode/special characters in notes
**Actors:** Member, System
**Precondition:** Clock-in form has optional "notes" field
**Trigger:** Member enters unusual text
**Flow:**
1. Member enters clock-in note: `🏥 Working from hospital — mom's surgery 🙏`
2. Or: `عمل من المنزل` (Arabic: "working from home")
3. Or: `'; DROP TABLE timesheets; --` (SQL injection attempt)
4. Or: `<script>alert('xss')</script>`
5. System: crashes on emoji, renders Arabic RTL incorrectly, executes SQL injection, renders XSS
**Expected outcome:** Input sanitization; UTF-8 support; parameterized queries; HTML escaping; max length enforcement
**What could go wrong:** SQL injection destroys data; XSS compromises admin dashboard; emoji crashes older systems; truncation corrupts multi-byte characters
**Severity:** MEDIUM

### #46 Rounding policy inconsistencies
**Actors:** Member, System, Admin, Payroll
**Precondition:** Company uses 15-minute rounding
**Trigger:** Member clocks in at 9:07 AM
**Flow:**
1. Member clocks in at 9:07 AM
2. Rounding rule: nearest 15 min → 9:00 AM (favorable to member)
3. Different rule: round up to nearest 15 min → 9:15 AM (favorable to employer)
4. Department A uses rule 1, Department B uses rule 2
5. Member transfers from A to B mid-month
6. Same 9:07 clock-in rounded differently in different weeks
7. Payroll sums don't match timesheet display
**Expected outcome:** Single, consistent rounding policy; applied uniformly; displayed rounded time alongside actual time
**What could go wrong:** Inconsistent pay; legal challenges (some jurisdictions mandate specific rounding rules); display vs stored value mismatch
**Severity:** HIGH
