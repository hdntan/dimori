# Bug & Fix Task List — Project Management System

> Issues identified during Design Review, Eng Review, Outside Voice, and Refactor audit.
> Prerequisites: Complete `refactor.md` first. Refactor bugs (RBUG) must be fixed DURING refactor.
> Implementation bugs (BUG) apply to the NEW code in `backend.md` and `frontend.md`.

---

## PART A: Refactor Bugs (fix during `refactor.md`)

These are issues that will surface when stripping the codebase. Fix them as part of the refactor tasks.

---

### Critical

#### RBUG-1: Migration 003 creates git_integrations + repositories tables — can't just delete migration 002 [BACKEND/DB]

**Found by:** Refactor audit
**Problem:** `003_enable_clerk_rls.sql` doesn't just enable RLS — it DROPs and recreates `workspaces`, `workspace_members`, AND creates `git_integrations` + `repositories` tables with all their RLS policies. Deleting migration 002 and keeping 003 means git/repo tables still get created. Deleting 003 means you lose the workspace table recreation and the `update_updated_at_column()` function.
**Fix:** You CANNOT just delete individual migrations — they're sequential and interdependent. Instead:

- [x] Create a new single clean migration `000_clean_foundation.sql` that combines the infrastructure parts of 000, 001, 003, 004, 005 — WITHOUT git_integrations, repositories, cursor_rules, or AI tables
- [x] Delete ALL old migrations (000-011)
- [ ] The clean migration should create: `update_updated_at_column()` function, `workspace_role` enum, `workspaces` table, `workspace_members` table, all workspace RLS policies, `private` schema SECURITY DEFINER helpers
- [x] Run `supabase db reset` to verify it applies cleanly
- [x] Update `refactor.md` task REF-24/REF-25 accordingly

#### RBUG-2: `supabase.service.ts` is tightly coupled to Clerk naming — confusing after refactor [BACKEND]

**Found by:** Refactor audit
**Problem:** `SupabaseService` has method `getClientWithClerkToken()`, comments like "Supabase Service with Clerk Integration", and error messages saying "Clerk token is required." After removing Clerk, these names are misleading. The method itself works fine with ANY JWT token (Supabase auth, custom JWT), but the naming will confuse anyone reading the code.
**Fix:** Rename during refactor:

- [x] Rename `getClientWithClerkToken(clerkToken)` → `getClientWithToken(token)`
- [x] Update all JSDoc comments: remove "Clerk" references, say "JWT token" instead
- [x] Update error message: "Clerk token is required" → "Auth token is required"
- [x] Update constructor log: "Supabase service initialized with Clerk integration" → "Supabase service initialized"
- [x] Remove Clerk documentation URL from comments
- [ ] Keep `getServiceRoleClient()` and `getClient()` as-is
- [ ] **Impacts `backend.md`**: All backend tasks reference `getClientWithClerkToken()` — update to `getClientWithToken()`

---

### High

#### RBUG-3: Header.tsx imports `useAuth` from `@clerk/clerk-react` — will crash after Clerk removal [FRONTEND]

**Found by:** Refactor audit
**Problem:** `apps/frontend/src/pages/home/components/Header.tsx` imports `useAuth` from `@clerk/clerk-react` and uses `isSignedIn` to conditionally show "Get Started" button. After removing the Clerk package (REF-1), this file will fail to compile.
**Fix:** Rewrite Header during REF-23:

- [x] Remove `useAuth` import
- [x] Remove `isSignedIn` conditional — always show "Get Started" button (or link to `/dashboard`)
- [x] Remove `Link to="/auth/login"` — change to `/dashboard` or `/dashboard/projects`

#### RBUG-4: `api-client.ts` imports `useAuth` from `@clerk/clerk-react` — will crash [FRONTEND]

**Found by:** Refactor audit
**Problem:** `useApiClient()` hook uses `const { getToken } = useAuth()` from Clerk. After package removal, this breaks. The `ApiClient` class itself is fine — it's a generic HTTP client. Only the hook that injects the Clerk token is the problem.
**Fix:** During REF-22:

- [x] Remove `useAuth` import from `@clerk/clerk-react`
- [ ] Replace `useApiClient()` with a version that returns `ApiClient` with a no-op `getToken` (returns `null`)
- [ ] Add `// TODO: Replace with Supabase auth token injection` comment
- [ ] The `ApiClient` class, `ApiError`, `ApiResponse` interface — all stay unchanged
- [ ] **Impacts `frontend.md`**: FE-7 (useProjectService) and all hooks depend on this — they'll work once auth is re-implemented

#### RBUG-5: `constants.ts` has `APP_NAME = 'CursorRulesCraft'` — stale branding [FRONTEND]

**Found by:** Refactor audit
**Problem:** After refactoring to a project management tool, the app name is still "CursorRulesCraft."
**Fix:** During REF-28:

- [x] Change `APP_NAME` to `'Dimori'` (the actual project name from package.json)

#### RBUG-6: `git_provider` enum created in migration 003 — orphaned after removing git tables [DB]

**Found by:** Refactor audit
**Problem:** Migration 003 creates the `git_provider` enum (`GITHUB`, `GITLAB`, `BITBUCKET`). After removing all git-related tables, this enum is orphaned in the database. Not harmful but clutters the schema.
**Fix:** Don't include `git_provider` enum in the new clean migration (RBUG-1 fix):

- [x] Omit `CREATE TYPE git_provider` from `000_clean_foundation.sql`
- [ ] If the enum is referenced anywhere in kept code, remove those references

---

### Medium

#### RBUG-7: Lingui catalogs contain translations for removed features [FRONTEND]

**Found by:** Refactor audit
**Problem:** `apps/frontend/src/locales/en-US/messages.po` and `vi-VN/messages.js` contain translations for cursor rules, repositories, AI generation, auth pages, etc. After deleting those pages, the catalogs have dead strings. Not a crash risk, but bloats the bundle.
**Fix:** After all deletions:

- [x] Run `pnpm run lingui:extract` — this will mark removed strings as obsolete
- [x] Run `pnpm run lingui:compile` — recompiles catalogs without dead strings
- [ ] Verify no warnings about missing translation references

#### RBUG-8: `BadgeInput.tsx` may only be used by cursor rules feature [FRONTEND]

**Found by:** Refactor audit
**Problem:** `BadgeInput.tsx` component is used in `CreateRuleDialog` for glob patterns. After deleting cursor rules, it might have zero usages. However, `frontend.md` FE-24 (CreateServiceDialog) plans to reuse it for tech stack tags.
**Fix:**

- [ ] KEEP `BadgeInput.tsx` — it will be reused for tech stack input in `CreateServiceDialog`
- [ ] Verify it has no imports from deleted feature code (if it imports cursor-rules types, remove those)

#### RBUG-9: Vite config may reference removed packages or aliases [FRONTEND]

**Found by:** Refactor audit
**Problem:** `apps/frontend/vite.config.ts` may have optimizeDeps entries or aliases for `@clerk/clerk-react`, `ai-elements`, `@ai-sdk/*`, or other removed packages. Stale entries won't crash the build but could cause confusing warnings.
**Fix:** During refactor verification (REF-32):

- [ ] Read `vite.config.ts` — check `optimizeDeps.include`, `optimizeDeps.exclude`, `resolve.alias`
- [x] Remove any entries referencing deleted packages
- [x] Check `tsconfig.json` path aliases too — remove stale ones

#### RBUG-10: Webpack config for backend may reference removed modules [BACKEND]

**Found by:** Refactor audit
**Problem:** `apps/backend/webpack.config.cjs` may have entries or externals related to `@clerk/backend`, `@octokit/*`, `@ai-sdk/*`. Could cause build warnings.
**Fix:** During REF-9:

- [ ] Read `webpack.config.cjs` — check for stale externals or module references
- [x] Remove any entries for deleted packages

#### RBUG-11: `workspace_members` RLS self-referential SELECT policy — known issue from migration 004 [DB]

**Found by:** Refactor audit
**Problem:** The workspace_members SELECT policy in migration 003 references itself (checking if user is a member by querying the same table), which causes an infinite RLS recursion. Migration 004 and 005 fix this with SECURITY DEFINER functions. The clean migration (RBUG-1) must include these fixes.
**Fix:** When writing `000_clean_foundation.sql`:

- [x] Include the `private` schema and SECURITY DEFINER helpers from migration 005
- [x] Use the fixed RLS policies from migration 004 (not the broken ones from 003)
- [ ] The workspace_members SELECT policy must use `private.is_workspace_member()` not a self-referential subquery

---

### Low

#### RBUG-12: `console.log` statements in `supabase.service.ts` — noisy for production [BACKEND]

**Found by:** Refactor audit
**Problem:** Constructor has `console.log('[SupabaseService] Constructor called')` and `console.log('Supabase URL:', ...)`. This is debug noise that shouldn't be in production. While cleaning up the file (RBUG-2), remove these.
**Fix:**

- [x] Remove `console.log('[SupabaseService] Constructor called')`
- [x] Remove `console.log('Supabase URL:', ...)`
- [ ] Keep the `console.warn` for missing service role key (that's a valid warning)
- [ ] Replace the success log with a NestJS `Logger` call if you want startup confirmation

#### RBUG-13: Deprecated `getClient()` method in supabase.service.ts [BACKEND]

**Found by:** Refactor audit
**Problem:** `getClient()` is marked DEPRECATED and just proxies to `getServiceRoleClient()` with a warning. After refactor, no code should be calling it. Remove the dead method.
**Fix:**

- [x] Delete `getClient()` method entirely
- [ ] Grep for any remaining calls to `getClient()` — should be zero after feature deletion

---

## PART B: Auth Bugs (fix during `backend.md` Phase 1A / `frontend.md` Phase 0)

---

### High

#### ABUG-1: JWT secret must match Supabase's JWT secret for RLS to work [BACKEND]

**Found by:** Auth design analysis
**Problem:** RLS policies use `auth.jwt()->>'sub'` to extract user ID from the JWT. Supabase only parses JWTs signed with its own JWT secret. If the backend signs tokens with a different `JWT_SECRET`, Supabase will reject them and RLS will fail silently (all queries return empty).
**Fix:** The `JWT_SECRET` env var MUST be set to Supabase's JWT secret (found in Supabase dashboard → Settings → API → JWT Secret, or from `supabase status` output).

- [x] Document in env.example: `JWT_SECRET=<copy from supabase status → JWT secret>`
- [x] In `auth.service.ts`: sign JWT with `{ sub: user.id, role: 'authenticated', aud: 'authenticated' }` — the `role` and `aud` claims are required by Supabase RLS
- [x] Test: after login, verify `getClientWithToken(jwt)` can query workspace_members (RLS works)

#### ABUG-2: Password stored as bcrypt hash — but no salt rounds specified [BACKEND]

**Found by:** Auth design analysis
**Problem:** The plan says "bcrypt hash password" but doesn't specify salt rounds. Too low (< 10) is insecure; too high (> 14) causes slow logins.
**Fix:**

- [x] Use bcrypt salt rounds = 12 (standard for 2024+, ~250ms per hash)
- [ ] Define as constant: `const BCRYPT_SALT_ROUNDS = 12`
- [x] Document: do NOT change this after users exist (breaks existing password verification)

#### ABUG-3: No token refresh mechanism — users forced to re-login after expiry [FRONTEND]

**Found by:** Auth design analysis
**Problem:** JWT has `expiresIn: 7d`. After 7 days, user gets 401 on every request and is abruptly logged out. No refresh token flow exists.
**Fix (simple approach for v1):**

- [ ] On 401 response in `api-client.ts`: call `authStore.logout()` → redirect to login
- [ ] Show toast: "Session expired. Please log in again."
- [ ] Consider extending to 30d for an internal tool (less friction)
- [ ] Defer: refresh token rotation is a v2 feature

#### ABUG-4: Frontend stores JWT in localStorage — XSS vulnerability [FRONTEND]

**Found by:** Auth design analysis
**Problem:** localStorage is accessible to any JavaScript on the page. If there's an XSS vulnerability, an attacker can steal the JWT. httpOnly cookies are more secure.
**Fix (accept for v1, note for v2):**

- [x] For v1: keep localStorage (simpler, internal tool, team-only access)
- [ ] Add CSP headers to prevent XSS: `Content-Security-Policy: script-src 'self'`
- [x] Document as known tradeoff in plan — httpOnly cookie auth is a v2 improvement
- [ ] Never store the super password in localStorage (already handled — vault store is memory-only)

---

### Medium

#### ABUG-5: User ID type mismatch — workspaces use TEXT, new users table uses UUID [BACKEND/DB]

**Found by:** Auth design analysis
**Problem:** The existing workspace tables (`workspaces.owner_id`, `workspace_members.user_id`) store user IDs as TEXT (was Clerk string IDs). The new `users.id` is UUID. The `000_clean_foundation.sql` from RBUG-1 will create these columns. If they stay TEXT, you can store UUID as text, but FK constraints won't work.
**Fix:** In the clean foundation migration:

- [x] Make `workspaces.owner_id` type UUID with FK to `users.id`
- [x] Make `workspace_members.user_id` type UUID with FK to `users.id`
- [x] Update RLS policies: `(auth.jwt()->>'sub')::uuid` (cast text to UUID)
- [ ] OR keep as TEXT and store UUID as text string (simpler, no FK, but less type-safe)
- [ ] RECOMMENDATION: Use UUID + FK — proper referential integrity

#### ABUG-6: Register endpoint has no rate limiting — brute force risk [BACKEND]

**Found by:** Auth design analysis
**Problem:** `POST /auth/register` is public. An attacker could spam it to create thousands of accounts.
**Fix (simple for v1):**

- [x] Accept tradeoff for internal tool — low risk if behind VPN/firewall
- [ ] Defer: proper rate limiting via middleware is a v2 feature

---

## PART C: Implementation Bugs (fix during `backend.md` / `frontend.md`)

These are architectural bugs from the Design Review, Eng Review, and Outside Voice. Fix them while building the new features.

---

### Critical

#### BUG-1: Key rotation not atomic — partial failure corrupts vault [BACKEND]

**Found by:** Outside Voice (Claude subagent)
**Problem:** The original password change flow had 5 non-transactional steps. If the server crashes between "flip vault to new hash" and "copy v2 columns to primary," the vault points to new key but data is still encrypted with old key — unrecoverable.
**Fix:** Use Postgres RPC `private.rotate_vault_key()` that atomically updates vault + swaps columns in ONE transaction.
**Status:** Fixed in plan (see Section 2, Flow: Change Password)

- [x] Verify: `012_create_project_management.sql` includes `private.rotate_vault_key()` function
- [x] Verify: `vault.service.ts` calls RPC instead of sequential updates
- [x] Verify: Test #18 covers partial failure scenario

#### BUG-2: Network timeout during encrypt/decrypt — no handling [BACKEND + FRONTEND]

**Found by:** Eng Review, Test Plan failure modes
**Problem:** Encrypt/decrypt endpoints run PBKDF2 (600K iterations, ~0.5-1s) plus DB operations. No timeout configured. User sees no feedback on slow requests, and long-running operations can hang.
**Fix:** Add 30-second request timeout on encrypt/decrypt/batch-decrypt endpoints. Return "Operation timed out" error.

- [ ] Add timeout middleware or decorator to encrypt-secret, decrypt-secret, batch-decrypt endpoints
- [ ] Frontend: handle timeout error specifically, show "Operation timed out — please try again" toast

---

### High

#### BUG-3: Vault RLS exposes password hash to all members [BACKEND]

**Found by:** Eng Review, Architecture issue #3
**Problem:** Original plan allowed all workspace members to SELECT from `workspace_vault`, exposing `password_hash` (bcrypt) and `password_salt` (PBKDF2). Neither is needed by the frontend — all verification happens server-side.
**Fix:** Restrict `workspace_vault` RLS to owner-only SELECT. Frontend uses `GET /vault/status` endpoint which returns only `{ isConfigured: true/false }`.
**Status:** Fixed in plan

- [x] Verify: RLS policy in migration is owner-only for SELECT
- [x] Verify: `GET /vault/status` endpoint does NOT return hash or salt
- [x] Verify: `POST /vault/verify` returns `{ valid, salt }` but vault.service fetches salt server-side (not from frontend)

#### BUG-4: Soft delete on projects + CASCADE on services = orphaned services [BACKEND]

**Found by:** Outside Voice
**Problem:** Projects use `deleted_at` soft delete, but `project_services` FK uses CASCADE delete. Soft delete (UPDATE deleted_at) doesn't trigger CASCADE, so services remain accessible after project is "deleted."
**Fix:** Add `deleted_at` to `project_services` table. Implement app-level cascade soft delete in `ProjectsService.deleteProject()` — when soft-deleting a project, also soft-delete all its services.

- [ ] Add `deleted_at TIMESTAMPTZ` to `project_services` table in migration
- [x] Change FK constraint: remove CASCADE, add SET NULL or keep RESTRICT
- [ ] `ProjectsService.deleteProject()`: soft-delete project + UPDATE all services SET deleted_at = now()
- [ ] `ProjectServicesService.getProjectServices()`: filter WHERE deleted_at IS NULL
- [ ] RLS SELECT policy: add `AND deleted_at IS NULL` check for project_services

#### BUG-5: PBKDF2 600K iterations is a DoS vector on shared server [BACKEND]

**Found by:** Eng Review, Performance issue
**Problem:** Every encrypt/decrypt call runs PBKDF2 with 600K iterations (CPU-bound, ~0.5-1s). Concurrent requests from multiple users can saturate the Node.js libuv thread pool (default 4 threads), making the server unresponsive.
**Fix:** Batch-decrypt endpoint (already in plan) reduces the problem for single-project views. For broader protection, consider increasing `UV_THREADPOOL_SIZE` env var.

- [x] Verify: batch-decrypt endpoint is implemented (one PBKDF2 per project view)
- [ ] Add `UV_THREADPOOL_SIZE=16` to `.env` example and backend startup
- [x] Document in CLAUDE.md: "Encrypt/decrypt endpoints are CPU-intensive due to PBKDF2. Batch-decrypt minimizes derivations."

---

### Medium

#### BUG-6: Missing `updated_at` triggers on new tables [BACKEND]

**Found by:** Outside Voice
**Problem:** Plan defines `updated_at TIMESTAMPTZ` on all 3 tables but the original plan didn't create `BEFORE UPDATE` triggers using `update_updated_at_column()`. Without triggers, `updated_at` always equals `created_at`, breaking the "2h ago" / "1d ago" display in the projects table.
**Fix:** Add triggers in migration.
**Status:** Fixed in plan (see Section 2, Additional Fixes)

- [x] Verify: migration includes `CREATE TRIGGER update_projects_updated_at ...`
- [x] Verify: migration includes `CREATE TRIGGER update_project_services_updated_at ...`
- [x] Verify: migration includes `CREATE TRIGGER update_workspace_vault_updated_at ...`

#### BUG-7: RLS helper functions `can_access_project` / `can_admin_project` undefined [BACKEND]

**Found by:** Outside Voice
**Problem:** `project_services` RLS policies reference `private.can_access_project()` and `private.can_admin_project()`, but these functions don't exist yet. They need to resolve workspace_id through a projects->workspace join, which must be done carefully inside SECURITY DEFINER to avoid RLS circular recursion (same issue fixed in migration 005).
**Fix:** Define both functions in migration, following the exact pattern from the SECURITY DEFINER helpers.

- [x] Create `private.can_access_project(user_id TEXT, project_id UUID)` — joins projects to check workspace membership
- [x] Create `private.can_admin_project(user_id TEXT, project_id UUID)` — joins projects to check workspace admin
- [x] GRANT EXECUTE to `authenticated` role
- [x] Test: verify function works (member can access, non-member cannot)
- [x] Test: verify no RLS recursion

#### BUG-8: `credentials_encrypted` plaintext schema undefined [BACKEND + FRONTEND]

**Found by:** Outside Voice
**Problem:** The plan mentions `credentials_encrypted JSONB` and a CredentialsViewer table, but never defined the plaintext JSON structure that gets encrypted. Without this, frontend and backend will make incompatible assumptions.
**Fix:** Define schema: `{ logins: [{ service: string, username: string, password: string, url?: string }] }`
**Status:** Fixed in plan (see Section 2, Additional Fixes)

- [ ] Backend: validate decrypted credentials match schema before returning
- [ ] Frontend: CredentialsViewer expects `logins[]` array shape
- [ ] Add `CredentialsPayload` type to shared-types

#### BUG-9: Router nesting wrong — routes would resolve at root instead of /dashboard [FRONTEND]

**Found by:** Outside Voice
**Problem:** The plan's router JSX shows project routes as siblings of `DashboardLayout` but not nested under the `<Route path="dashboard">` parent. This would make routes resolve to `/projects/:id` at the root instead of `/dashboard/projects/:id`.
**Fix:** Ensure routes are nested under the `<Route path="dashboard">` wrapper.
**Status:** Fixed in plan (see Section 2, Additional Fixes)

- [x] Verify: ProjectsPage route is under `<Route path="dashboard">` -> `<Route element={<AuthGuard />}>` -> `<Route element={<DashboardLayout />}>`
- [x] Verify: ProjectDetailPage route is under `<Route path="dashboard">` -> `<Route element={<AuthGuard />}>` (outside DashboardLayout)

#### BUG-10: No concurrency control on encrypt/decrypt writes [BACKEND + FRONTEND]

**Found by:** Outside Voice
**Problem:** Two users editing the same service's .env for the same environment simultaneously — last write wins silently. User A reads env, User B reads env, User A saves, User B saves and overwrites A's changes. For a secrets management tool, losing credentials silently is dangerous.
**Fix:** Add optimistic locking using `updated_at` comparison.

- [ ] Add `updated_at` check to `encryptSecret()` — pass expected `updatedAt` from frontend, compare before UPDATE
- [ ] Frontend: on 409 Conflict, show "This .env was modified by someone else. Reload and try again." dialog
- [ ] Alternative (simpler): just show a warning "Last modified by {user} at {time}" before editing, but don't block

#### BUG-11: Vault setup endpoint doesn't explicitly verify ownership [BACKEND]

**Found by:** Outside Voice
**Problem:** `POST /vault/setup` relies on RLS to enforce owner-only access. If the backend accidentally uses `getServiceRoleClient()` (which bypasses RLS) instead of `getClientWithToken()`, any authenticated user could create a vault.
**Fix:** Add explicit ownership check in controller.

- [ ] `VaultController.setupVault()`: explicitly check workspace ownership before proceeding
- [ ] Throw `ForbiddenException` if not owner
- [ ] Add test: non-owner calling setup -> 403

---

### Low

#### BUG-12: Super password visible in server memory/logs/APM [BACKEND]

**Found by:** Outside Voice
**Problem:** The super password is sent to the backend on every encrypt/decrypt request. While HTTPS protects transit, the password exists in server memory, and could appear in: request body logging, APM traces (Sentry captures request payloads by default), error stack traces.
**Fix:** Ensure no request body logging for vault/encrypt/decrypt endpoints. Mark `superPassword` fields as sensitive.

- [ ] Add `@Exclude()` or custom serialization to strip `superPassword` from any logged request body
- [ ] If using Sentry: add `beforeSend` filter to scrub `superPassword` from event payloads
- [ ] Add to NestJS logger config: exclude `/vault/*` and `*/encrypt-secret` and `*/decrypt-secret` routes from body logging

---

## Summary

### Part A: Refactor Bugs

| Severity | ID      | Owner    | Description                                                       |
| -------- | ------- | -------- | ----------------------------------------------------------------- |
| Critical | RBUG-1  | DB       | Migrations are interdependent — need single clean migration       |
| Critical | RBUG-2  | Backend  | Rename `getClientWithClerkToken` -> `getClientWithToken`          |
| High     | RBUG-3  | Frontend | Header.tsx imports Clerk — will crash                             |
| High     | RBUG-4  | Frontend | api-client.ts imports Clerk — will crash                          |
| High     | RBUG-5  | Frontend | APP_NAME still "CursorRulesCraft"                                 |
| High     | RBUG-6  | DB       | Orphaned `git_provider` enum                                      |
| Medium   | RBUG-7  | Frontend | Dead translation strings in lingui catalogs                       |
| Medium   | RBUG-8  | Frontend | Verify BadgeInput.tsx has no feature imports                      |
| Medium   | RBUG-9  | Frontend | Stale vite.config.ts optimizeDeps entries                         |
| Medium   | RBUG-10 | Backend  | Stale webpack.config.cjs entries                                  |
| Medium   | RBUG-11 | DB       | Self-referential RLS must use SECURITY DEFINER in clean migration |
| Low      | RBUG-12 | Backend  | Remove console.log noise from supabase.service                    |
| Low      | RBUG-13 | Backend  | Remove deprecated `getClient()` method                            |

### Part B: Implementation Bugs

| Severity | ID     | Owner        | Description                    |
| -------- | ------ | ------------ | ------------------------------ |
| Critical | BUG-1  | Backend      | Key rotation not atomic        |
| Critical | BUG-2  | Backend + FE | No timeout on encrypt/decrypt  |
| High     | BUG-3  | Backend      | Vault RLS too permissive       |
| High     | BUG-4  | Backend      | Soft delete + CASCADE mismatch |
| High     | BUG-5  | Backend      | PBKDF2 DoS vector              |
| Medium   | BUG-6  | Backend      | Missing updated_at triggers    |
| Medium   | BUG-7  | Backend      | RLS helpers undefined          |
| Medium   | BUG-8  | Backend + FE | Credentials schema undefined   |
| Medium   | BUG-9  | Frontend     | Router nesting wrong           |
| Medium   | BUG-10 | Backend + FE | No concurrency control         |
| Medium   | BUG-11 | Backend      | Vault setup no ownership check |
| Low      | BUG-12 | Backend      | Super password in logs         |

### Part B: Auth Bugs

| Severity | ID     | Owner      | Description                                      |
| -------- | ------ | ---------- | ------------------------------------------------ |
| High     | ABUG-1 | Backend    | JWT secret must match Supabase's for RLS         |
| High     | ABUG-2 | Backend    | bcrypt salt rounds unspecified                   |
| High     | ABUG-3 | Frontend   | No token refresh — abrupt logout after 7d        |
| High     | ABUG-4 | Frontend   | JWT in localStorage — XSS risk (accepted for v1) |
| Medium   | ABUG-5 | Backend/DB | User ID TEXT vs UUID mismatch with workspaces    |
| Medium   | ABUG-6 | Backend    | Register endpoint no rate limiting               |

### Totals

|                      | Critical | High   | Medium | Low   | Total  |
| -------------------- | -------- | ------ | ------ | ----- | ------ |
| Refactor (RBUG)      | 2        | 4      | 5      | 2     | **13** |
| Auth (ABUG)          | 0        | 4      | 2      | 0     | **6**  |
| Implementation (BUG) | 2        | 3      | 6      | 1     | **12** |
| **All**              | **4**    | **11** | **13** | **3** | **31** |
