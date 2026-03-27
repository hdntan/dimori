# Plan: Project Management System for Outsourcing Teams

## Context

The team manages multiple outsourcing web app projects. Each project has multiple services (backend, frontend, worker, etc.), each with environment-specific configurations (local/dev/production). They need a centralized dashboard to manage all project services, credentials, SSH commands, URLs, tech stacks, and most critically — `.env` files that must be encrypted with a workspace-level "super password." This builds on the existing Dimori monorepo (React 19 + NestJS + Supabase + Clerk).

---

## 1. Database Schema

### Migration: `supabase/migrations/012_create_project_management.sql`

#### Enums

- `project_status`: `ACTIVE`, `ARCHIVED`, `ON_HOLD`
- `service_type`: `BACKEND`, `FRONTEND`, `WORKER`, `DATABASE`, `CACHE`, `QUEUE`, `GATEWAY`, `OTHER`

#### Table: `projects`

| Column       | Type               | Notes                |
| ------------ | ------------------ | -------------------- |
| id           | UUID PK            | `gen_random_uuid()`  |
| workspace_id | UUID FK→workspaces | CASCADE delete       |
| name         | TEXT NOT NULL      |                      |
| description  | TEXT               |                      |
| status       | project_status     | default `ACTIVE`     |
| created_by   | TEXT               | `auth.jwt()->>'sub'` |
| created_at   | TIMESTAMPTZ        |                      |
| updated_at   | TIMESTAMPTZ        |                      |
| deleted_at   | TIMESTAMPTZ        | soft delete          |

**RLS**: Members can SELECT (non-deleted), Admins can INSERT/UPDATE/DELETE.
**Indexes**: workspace_id, status, deleted_at (partial WHERE NULL).

#### Table: `project_services`

| Column                   | Type             | Notes                                             |
| ------------------------ | ---------------- | ------------------------------------------------- |
| id                       | UUID PK          |                                                   |
| project_id               | UUID FK→projects | CASCADE delete                                    |
| name                     | TEXT NOT NULL    | e.g., "API Server"                                |
| type                     | service_type     | default `OTHER`                                   |
| description              | TEXT             |                                                   |
| server_info              | TEXT             | e.g., "AWS EC2 t3.medium / us-east-1"             |
| ssh_command              | TEXT             | e.g., `ssh user@1.2.3.4 -i key.pem`               |
| tech_stack               | TEXT[]           | e.g., `{"NestJS","PostgreSQL","Redis"}`           |
| urls                     | JSONB            | `{ local: "...", dev: "...", production: "..." }` |
| env_encrypted            | JSONB            | Per-env `{ ciphertext, iv, salt }` blobs          |
| credentials_encrypted    | JSONB            | Per-env encrypted login credentials               |
| sort_order               | INTEGER          | for drag reordering                               |
| key_version              | INTEGER          | default 1, for safe key rotation                  |
| env_encrypted_v2         | JSONB            | temp column during key rotation                   |
| credentials_encrypted_v2 | JSONB            | temp column during key rotation                   |
| created_by               | TEXT             |                                                   |
| created_at               | TIMESTAMPTZ      |                                                   |
| updated_at               | TIMESTAMPTZ      |                                                   |

**RLS**: Uses `private.can_access_project()` / `private.can_admin_project()` SECURITY DEFINER helpers that resolve workspace_id through the projects table.
**Indexes**: project_id, type.

#### Table: `workspace_vault`

| Column        | Type                  | Notes                           |
| ------------- | --------------------- | ------------------------------- |
| workspace_id  | UUID PK FK→workspaces | One vault per workspace         |
| password_hash | TEXT                  | bcrypt hash (verification only) |
| password_salt | TEXT                  | PBKDF2 salt for key derivation  |
| created_by    | TEXT                  |                                 |
| created_at    | TIMESTAMPTZ           |                                 |
| updated_at    | TIMESTAMPTZ           |                                 |

**RLS**: Only Owners can SELECT/INSERT/UPDATE. Members check vault status via `GET /vault/status` API endpoint (returns only `{ isConfigured: true/false }`).

---

## 2. Security Architecture — Encryption Flow

### Key Design Decisions

- **AES-256-GCM** for symmetric encryption of .env content and credentials
- **PBKDF2** (600,000 iterations, SHA-512) to derive AES key from super password + salt
- **bcrypt** to hash super password for verification (separate from encryption key)
- Super password is **NEVER stored** — only held transiently in server memory (during request) and client memory (Zustand store, no persistence)
- Password change triggers bulk re-encryption of all encrypted data in the workspace

### Flow: Setup Vault

1. Owner opens Projects → system detects no vault → SuperPasswordDialog
2. Owner enters super password → `POST /vault/setup { workspaceId, superPassword }`
3. Backend: generates PBKDF2 salt, bcrypt-hashes password, stores both in `workspace_vault`
4. Frontend: stores password in `useVaultStore` (memory-only Zustand, no `persist` middleware)

### Flow: Encrypt .env

1. User opens EnvEditorDialog, types .env content
2. Frontend calls `POST /projects/:pid/services/:sid/encrypt-env { environment, envContent, superPassword }`
3. Backend: fetches vault salt → PBKDF2 derives AES key → encrypts with random IV → stores `{ ciphertext, iv, salt }` in `env_encrypted` JSONB field

### Flow: Decrypt .env (View)

1. User clicks "View .env" for an environment
2. If vault locked → SuperPasswordDialog → `POST /vault/verify` → on success, stores password in memory
3. Frontend calls `POST /projects/:pid/services/:sid/decrypt-env { environment, superPassword }`
4. Backend decrypts → returns plaintext over HTTPS
5. Frontend displays in read-only code viewer

### Flow: Change Password (Safe Key Rotation via Postgres RPC)

1. Owner enters current + new password
2. Backend verifies current password (bcrypt)
3. For ALL `project_services` in workspace: decrypt with old → re-encrypt with new → write to `env_encrypted_v2` / `credentials_encrypted_v2` columns
4. Call Postgres RPC `private.rotate_vault_key(workspace_id, new_hash, new_salt)` which atomically:
   - Updates `workspace_vault` hash + salt
   - For each `project_services` row: copies v2 → primary, clears v2, increments key_version
   - All in ONE transaction — if anything fails, entire operation rolls back
5. If step 3 fails: v2 columns have garbage but primary is untouched — no corruption
6. If step 4 fails: primary columns still have old-key data, vault still points to old key — safe

### Additional Fixes from Eng Review

- **`updated_at` triggers**: Create `BEFORE UPDATE` triggers on all 3 new tables using existing `update_updated_at_column()` function
- **Soft delete consistency**: Add `deleted_at` to `project_services` table (matching projects pattern). Update CASCADE to SET NULL on project deletion, add app-level cascade soft delete
- **Router nesting**: Ensure project routes are nested under `<Route path="dashboard">` parent (matching existing repository pattern)
- **Credentials schema**: Define plaintext structure as `{ logins: [{ service: string, username: string, password: string, url?: string }] }` — this is what gets encrypted
- **Vault operations**: Must use `getClientWithClerkToken()` (NOT service role client) to enforce RLS ownership checks
- **Request timeout**: Add 30-second timeout on encrypt/decrypt endpoints with "Operation timed out" error

---

## 3. Backend Modules

All modules follow existing NestJS patterns: `@ClerkToken()` decorator, `SupabaseService.getClientWithClerkToken()`, response format `{ message, data }`.

### VaultModule — `apps/backend/src/vault/`

- `crypto.service.ts` — pure crypto: `deriveKey()`, `encrypt()`, `decrypt()`, `hashPassword()`, `verifyPassword()`
- `vault.service.ts` — DB operations for `workspace_vault`
- `vault.controller.ts` — endpoints:
  - `GET /vault/status?workspaceId` → `{ isConfigured, workspaceId }`
  - `POST /vault/setup` → create vault
  - `POST /vault/verify` → verify password, return `{ valid, salt }`
  - `POST /vault/change-password` → re-encrypt all data

### ProjectsModule — `apps/backend/src/projects/`

- `projects.service.ts` — CRUD for `projects` table
- `projects.controller.ts` — endpoints:
  - `GET /projects?workspaceId` → list projects
  - `GET /projects/:id` → single project with services count
  - `POST /projects` → create
  - `PUT /projects/:id` → update
  - `DELETE /projects/:id` → soft delete

### ProjectServicesModule — `apps/backend/src/project-services/`

- `project-services.service.ts` — CRUD for `project_services` + encrypt/decrypt
- `project-services.controller.ts` — nested under projects:
  - `GET /projects/:pid/services` → list services
  - `GET /projects/:pid/services/:id` → single service
  - `POST /projects/:pid/services` → create
  - `PUT /projects/:pid/services/:id` → update
  - `DELETE /projects/:pid/services/:id` → delete
  - `POST /projects/:pid/services/:id/encrypt-secret` → encrypt & store (field: 'env'|'credentials')
  - `POST /projects/:pid/services/:id/decrypt-secret` → decrypt & return (field: 'env'|'credentials')
  - `POST /projects/:pid/services/batch-decrypt` → batch decrypt all services for a project (one PBKDF2 derivation)

Register all three in `apps/backend/src/app.module.ts` imports.

---

## 4. Frontend

### Types — `apps/frontend/src/types/project.ts`

- `Project`, `ProjectService`, `VaultStatus` interfaces
- Import shared enums from `@dimori/shared-types`

### Services — `apps/frontend/src/services/project/`

- `project.ts` — project CRUD functions
- `service.ts` — project service CRUD + encrypt/decrypt functions
- `vault.ts` — vault status/setup/verify/change-password
- `index.ts` — factory `createProjectService(apiClient)` binding all

### Hooks — `apps/frontend/src/hooks/`

- `useProjectService.ts` — creates service from `useApiClient()`
- `useProjects.ts` — React Query for project list + mutations (query key: `['projects', workspaceId]`)
- `useProjectServices.ts` — React Query for services list + mutations (query key: `['project-services', projectId]`)
- `useVault.ts` — React Query for vault status + mutations

### Vault Store — `apps/frontend/src/stores/vault.ts`

- Zustand store, **NO persistence**
- State: `{ isUnlocked, superPassword: string | null }`
- Actions: `unlock(password)`, `lock()`
- Auto-clears on page refresh (password never touches storage)
- **Lock behavior**: Vault locks ONLY on page refresh/close (no auto-lock timer). Simple and predictable.

### Design Tokens — `apps/frontend/src/styles/_theme.css`

New CSS variables for vault UI:

```css
--vault-locked-blur: 8px;
--vault-locked-bg: hsl(var(--muted) / 0.5);
--vault-unlock-color: hsl(142 71% 45%);
--vault-unlock-duration: 800ms;
```

### Icon Mapping (Phosphor Icons)

- **Service types**: `HardDrive` (Backend), `Browser` (Frontend), `Gear` (Worker), `Database` (Database), `Lightning` (Cache), `Queue` (Queue), `Globe` (Gateway), `Puzzle` (Other)
- **Vault**: `LockSimple` / `LockSimpleOpen` (weight="duotone")
- **Status badges**: Use existing `Badge` component — `ACTIVE`=green/default, `ARCHIVED`=muted, `ON_HOLD`=yellow/warning

### Pages

#### Projects List — `apps/frontend/src/pages/dashboard/projects/page.tsx`

**Layout: Data-dense TABLE as primary view** (not card grid — this is an ops tool)

```
┌──────────────────────────────────────────────────────────────┐
│ "Projects" title                              + Create btn   │
│ [Active] [Archived] [On Hold] [All]  ← status filter tabs   │
├──────────────────────────────────────────────────────────────┤
│ NAME           STATUS    SERVICES  ENVS          UPDATED     │
│ ─────────────  ────────  ────────  ───────────── ─────────── │
│ E-commerce App  Active    5 svc    L● D● P●      2h ago      │
│ HR Portal       Active    3 svc    L● D● P○      1d ago      │
│ Analytics API   On Hold   2 svc    L● D○ P○      3d ago      │
│                                                               │
│ (empty state: Briefcase icon + "No projects yet" +           │
│  "Add your first project to manage services" + Create btn)   │
└──────────────────────────────────────────────────────────────┘
```

- Environment dots: green `●` = at least 1 service has URL configured, muted `○` = no URLs
- Click row → navigate to project detail
- Loading: 8 skeleton rows with staggered animation
- Error: Error banner with retry button

#### Project Detail — `apps/frontend/src/pages/dashboard/projects/detail/page.tsx`

**Layout: Master-detail split** (matches repo detail page pattern)

```
┌──────────────────────────────────────────────────────────────┐
│ ← Back   PROJECT NAME    [Active ▼]   ⋮ Edit | Delete       │
│          description text                                     │
├──────────────────────────────────────────────────────────────┤
│ 🔒 Vault: Locked  [Unlock]     (or 🔓 Unlocked [Lock])     │
├─────────────┬────────────────────────────────────────────────┤
│ SERVICES    │ SERVICE DETAIL                                  │
│             │                                                 │
│ ● API Svr  │ API Server            Type: Backend             │
│   Web App   │ Server: AWS EC2 t3.medium / us-east-1          │
│   Worker    │ SSH: ssh user@1.2.3.4 -i key.pem  [Copy]      │
│   Database  │ Tech: [NestJS] [PostgreSQL] [Redis]            │
│             │                                                 │
│             ├────────────────────────────────────────────────┤
│             │ [Local]  [Dev]  [Production]  ← env tabs       │
│             │                                                 │
│             │ URL: https://dev.example.com  [Open ↗]         │
│             │                                                 │
│ + Add       │ .env                    [Copy] [Edit]          │
│   Service   │ ┌─────────────────────────────────────┐        │
│             │ │ 🔒 Unlock vault to view              │        │
│             │ │    [Enter Super Password]             │        │
│             │ └─────────────────────────────────────┘        │
│             │                                                 │
│             │ Credentials              [Add]                  │
│             │ ┌─────────────────────────────────────┐        │
│             │ │ 🔒 Unlock vault to view              │        │
│             │ └─────────────────────────────────────┘        │
└─────────────┴────────────────────────────────────────────────┘
```

- Service list panel: 280px width on desktop, scrollable
- Selected service: highlighted with `bg-secondary/50` + active indicator
- Service detail panel: fills remaining width
- Empty service list: "No services yet" + "Add your first service" button + arrow pointing to + button
- No service selected: "Select a service from the left panel" prompt with arrow

**Responsive behavior:**
| Viewport | Layout |
|----------|--------|
| Desktop (lg+) | Master-detail split, sidebar 280px |
| Tablet (md) | Stacked — service list full-width, click opens detail below |
| Mobile (sm) | Full-width service list, click → full-screen push with back button |

**SSH command**: Copy-to-clipboard button only (no terminal launch — platform-dependent).

#### VaultGate Component

- If vault not configured → friendly lock icon + "Secure your secrets — set up a vault password" + setup button → SuperPasswordDialog (setup mode)
- If vault configured but locked → content blurred (`backdrop-filter: blur(8px)`) + centered "Unlock" button → SuperPasswordDialog (verify mode)
- If unlocked → renders children with intentional unlock animation

**Vault unlock animation** (0.8s total):

1. Lock icon morphs to unlocked state (0.3s)
2. Subtle green pulse radiates outward from lock icon (0.3s, using `--vault-unlock-color`)
3. Blurred content smoothly unblurs (0.5s, overlapping with step 2)

**Wrong password feedback**: Shake animation on password field + red border + "Incorrect password" text. No rate limiting (simple, no cooldown).

#### EnvViewer Component

- **View mode**: Syntax-highlighted with `shiki` (already in deps) — colored keys/values
- **Edit mode**: Plain monospace textarea in EnvEditorDialog
- "Copy" button copies full .env content
- Empty state: "No .env configured" + "Add .env" button
- Loading: Shimmer placeholder lines

#### CredentialsViewer Component

- Table: Service Name | Username | Password (masked `••••••`, toggle reveal) | URL
- Per-row: copy username, copy password, open URL buttons
- "Add credential" button
- Empty: "No credentials" + "Add first credential" button

### Dialogs

- `SuperPasswordDialog.tsx` — two modes: setup (enter + confirm + strength indicator) and verify (enter only, auto-focus input, Enter submits)
- `CreateProjectDialog.tsx` — name + description form
- `EditProjectDialog.tsx` — edit name, description, status
- `CreateServiceDialog.tsx` — name, type dropdown, description, server, SSH, tech stack (badge input), URLs per env (3 fields)
- `EditServiceDialog.tsx` — edit all service fields
- `DeleteConfirmDialog.tsx` — reuse existing pattern
- `EnvEditorDialog.tsx` — full-screen dialog with monospace textarea, environment selector, save encrypts + shows "Encrypting..." spinner → "Saved & encrypted" toast
- `ChangePasswordDialog.tsx` — current + new + confirm password, shows "Re-encrypting all data..." during save

### Interaction States

| Feature        | Loading                                 | Empty                                              | Error                              | Success                             |
| -------------- | --------------------------------------- | -------------------------------------------------- | ---------------------------------- | ----------------------------------- |
| Projects list  | 8 skeleton rows, staggered              | Briefcase icon + "No projects yet" + Create button | Error banner + retry               | Staggered row entrance              |
| Project detail | Header skeleton + service list skeleton | —                                                  | Full-page error + back button      | Smooth fade-in                      |
| Service list   | 4 skeleton items                        | "No services yet" + "Add first service"            | Inline error + retry               | Item highlight                      |
| Service detail | Content skeleton                        | "Select a service" + left arrow                    | Inline error banner                | Content fade-in                     |
| Vault unlock   | Spinner "Verifying..."                  | —                                                  | Shake + red + "Incorrect password" | Lock→unlock animation + green pulse |
| Vault setup    | Spinner "Setting up..."                 | —                                                  | Inline error                       | "Vault configured" toast            |
| Env viewer     | Shimmer lines                           | "No .env configured" + Add button                  | "Decryption failed"                | Syntax-highlighted code fade-in     |
| Encrypt/save   | Button "Encrypting..."                  | —                                                  | Error toast                        | "Saved & encrypted" toast           |
| Credentials    | 3 skeleton rows                         | "No credentials" + Add button                      | Inline error                       | Row fade-in                         |

### Accessibility

- **Keyboard nav**: Tab through service list, Enter/Space to select, Tab into detail panel
- **ARIA**: `role="navigation"` on service list, `aria-selected` on active service, `aria-live="polite"` on vault status
- **Touch targets**: All clickable elements minimum 44px height
- **Screen reader**: Env dots have `aria-label` ("Local: configured, Dev: configured, Production: not configured")
- **Contrast**: All text WCAG AA (4.5:1). Env dots also have text labels, not color-only
- **Password**: `autocomplete="off"`, `aria-describedby` linking to instructions

### Router — `apps/frontend/src/router/index.tsx`

```tsx
<Route element={<DashboardLayout />}>
  <Route path="projects" element={<ProjectsPage />} />
</Route>
<Route path="projects/:id" element={<ProjectDetailPage />} />
```

### Sidebar — `apps/frontend/src/pages/dashboard/_components/Sidebar.tsx`

- Add "Projects" nav item with BriefcaseIcon, shortcut Shift+P

---

## 5. Implementation Order

### Phase 1: Database + Shared Types

1. `supabase/migrations/012_create_project_management.sql` — all tables, enums, RLS, helpers
2. `libs/shared-types/src/index.ts` — add ProjectStatus, ServiceType, Environment, EncryptedPayload types

### Phase 2: Backend Modules

3. `VaultModule` — crypto.service.ts (core encryption), vault.service.ts, vault.controller.ts
4. `ProjectsModule` — projects.service.ts, projects.controller.ts
5. `ProjectServicesModule` — project-services.service.ts, project-services.controller.ts (with encrypt/decrypt endpoints)
6. Register all modules in `app.module.ts`

### Phase 3: Frontend Services + Hooks

7. Types (`types/project.ts`)
8. Services (`services/project/`)
9. Hooks (`useProjects.ts`, `useProjectServices.ts`, `useVault.ts`)
10. Vault store (`stores/vault.ts`)

### Phase 4: Frontend Pages

11. Projects list page with grid/list layouts
12. Project detail page with service cards
13. ServiceDetailPanel + EnvironmentTabs + VaultGate
14. EnvViewer + CredentialsViewer
15. All dialogs (SuperPassword, Create/Edit Project, Create/Edit Service, EnvEditor)

### Phase 5: Integration

16. Router updates
17. Sidebar updates
18. i18n extraction (`pnpm run lingui:extract`)

---

## 6. Verification

### Backend Testing

- `POST /vault/setup` → verify vault created in DB
- `POST /vault/verify` → verify correct/incorrect password responses
- `POST /projects` → create project, verify RLS (member can read, non-member cannot)
- `POST /projects/:pid/services` → create service
- `POST /projects/:pid/services/:sid/encrypt-env` → verify encrypted payload stored
- `POST /projects/:pid/services/:sid/decrypt-env` → verify decrypted content matches original
- `POST /vault/change-password` → verify all data re-encrypted, old password no longer works

### Frontend Testing

- Navigate to /dashboard/projects → see project list
- Create new project → appears in list
- Click project → see detail with empty services
- Create service with all fields → appears in list
- Set up vault → SuperPasswordDialog flow
- Add .env content → encrypted storage
- Lock vault (refresh page) → content masked
- Unlock vault → content visible
- Change password → verify old password rejected, new works

### Security Verification

- Verify `workspace_vault.password_hash` is bcrypt (not plaintext)
- Verify `project_services.env_encrypted` contains ciphertext (not plaintext)
- Verify decryption fails with wrong password
- Verify vault store clears on page refresh (no persistence)
- Verify RLS: user not in workspace cannot access projects/services

---

## 7. Test Plan

### Unit Tests — `apps/backend/src/vault/crypto.service.spec.ts`

1. `deriveKey()` — returns 32-byte Buffer from password + salt
2. `encrypt()` → `decrypt()` round-trip — plaintext matches
3. `decrypt()` with wrong password — throws error
4. `decrypt()` with tampered ciphertext — auth tag verification fails
5. `decrypt()` with malformed payload (missing iv) — throws
6. `encrypt()` with empty string — works (edge case)
7. `encrypt()` with large input (100KB) — works within reasonable time
8. `hashPassword()` → `verifyPassword()` round-trip — returns true
9. `verifyPassword()` with wrong password — returns false
10. `generateSalt()` — returns non-empty base64 string

### Integration Tests — `apps/backend/src/vault/vault.controller.spec.ts`

11. `GET /vault/status` — no vault → `{ isConfigured: false }`
12. `GET /vault/status` — vault exists → `{ isConfigured: true }`
13. `POST /vault/setup` — owner creates vault → 201
14. `POST /vault/setup` — non-owner → 403
15. `POST /vault/setup` — vault already exists → 409
16. `POST /vault/verify` — correct password → `{ valid: true }`
17. `POST /vault/verify` — wrong password → `{ valid: false }`
18. `POST /vault/change-password` — happy path → all data re-encrypted
19. `POST /vault/change-password` — wrong current password → 401

### Integration Tests — `apps/backend/src/projects/projects.controller.spec.ts`

20. `GET /projects` — returns workspace projects
21. `GET /projects` — non-member → empty array (RLS)
22. `POST /projects` — admin creates → 201
23. `POST /projects` — non-admin → 403
24. `DELETE /projects/:id` — soft delete → sets deleted_at
25. `GET /projects/:id` — deleted project → 404

### Integration Tests — `apps/backend/src/project-services/project-services.controller.spec.ts`

26. `POST .../services` — creates service → 201
27. `POST .../encrypt-secret` — encrypts .env → stores encrypted payload
28. `POST .../decrypt-secret` — decrypts .env → returns plaintext
29. `POST .../decrypt-secret` — wrong password → error
30. `POST .../batch-decrypt` — decrypts all services in one call

### E2E Test Flows

31. Vault setup → encrypt .env → refresh → unlock → view .env (full cycle)
32. Password change → old password rejected → new password works → data intact
33. RLS enforcement: user not in workspace → cannot access projects or services

### Failure Modes

| Failure                         | Test Covers? | Error Handling?           | User Sees?                                |
| ------------------------------- | ------------ | ------------------------- | ----------------------------------------- |
| Wrong decrypt password          | Yes (#29)    | Yes, throws               | "Incorrect password" shake                |
| Tampered ciphertext             | Yes (#4)     | Yes, throws               | "Decryption failed" error                 |
| Password change partial failure | Yes (#18)    | Yes, key_version rollback | "Re-encryption failed" toast              |
| Network timeout during decrypt  | No           | No                        | **CRITICAL GAP** — needs timeout handling |
| Supabase down during encrypt    | No           | NestJS exception filter   | Generic error toast                       |

**Critical gap**: Add request timeout handling for encrypt/decrypt endpoints (30s timeout, abort and show "Operation timed out" error).

---

## 8. CEO Review — Accepted Scope Expansions

### Expansion 1: .env Diff Viewer (S)

- Before saving .env changes, show side-by-side diff of old vs new
- Highlights added/removed/changed keys
- Prevents accidental deletion of critical env vars
- Implementation: Add diff component to `EnvEditorDialog.tsx`, simple line-by-line diff algorithm

### Expansion 2: .env Version History (M)

- New table: `env_versions` (service_id, environment, version_number, encrypted_content, created_at, created_by)
- Every .env update stores the previous version as an encrypted snapshot
- Version history UI in EnvViewer — list of versions with timestamps, click to view, button to restore
- Key rotation must also re-encrypt version history
- RLS: same as `project_services` (workspace member access)

### Expansion 3: Quick SSH Connect Panel (S)

- Floating panel accessible from sidebar (keyboard shortcut: Shift+S+H or a dedicated icon)
- Shows ALL SSH commands across ALL projects, grouped by project
- Search/filter by project name or service name
- One-click copy to clipboard
- Queries existing service list endpoint — no new backend work

### Expansion 4: Environment Comparison View (M)

- New component: `EnvComparisonView.tsx` — triggered from a "Compare Environments" button in service detail
- Decrypts all 3 environments simultaneously (requires vault unlocked)
- Renders comparison table:
  - Keys present in all envs (with value diff highlighting)
  - Keys missing from one or more envs (red highlight)
  - Keys with identical values (dimmed)
- Reuses existing batch-decrypt endpoint

### Expansion 5: Project Activity Log (M)

- New table: `project_activity` (id, project_id, user_id, action, target_type, target_id, metadata JSONB, created_at)
- Actions tracked: project_created, service_created, service_updated, service_deleted, env_encrypted, env_decrypted, env_updated, credentials_updated, vault_setup, vault_password_changed
- Backend: NestJS interceptor or service-level logging after each action
- Frontend: Timeline component in project detail page header area
- RLS: workspace members can view activity for their workspace's projects
- Note: decrypt events are logged (action + user + timestamp) but NOT the decrypted content

### Updated Implementation Order

Add to **Phase 4** (Frontend Pages):

- 15b. EnvDiffViewer component in EnvEditorDialog
- 15c. EnvVersionHistory component + backend endpoint + migration for `env_versions` table
- 15d. QuickSSHPanel component in sidebar area
- 15e. EnvComparisonView component
- 15f. ProjectActivityTimeline component + backend interceptor + migration for `project_activity` table

Add to **Phase 1** (Database):

- 1b. `supabase/migrations/013_create_env_versions.sql`
- 1c. `supabase/migrations/014_create_project_activity.sql`

---

## NOT in scope

- **Auto-lock timer** — vault locks on refresh only, no inactivity timeout. Can add later.
- **Client-side encryption** — encrypt/decrypt happens server-side over HTTPS for simplicity. Server never stores password.
- **SSH terminal launch** — copy-only, no `ssh://` URI or embedded terminal.
- **Service health monitoring** — no ping/status checking of service URLs. Just display.
- **Audit log** — no tracking of who viewed/decrypted what. Can add as a future enhancement.
- **Multi-vault** — one super password per workspace. No per-project passwords.
- **Import/export** — no bulk import of .env files or export to files.

## What already exists (reuse these)

- **Repository list page** — grid/list toggle, skeleton loading, animations (`pages/dashboard/repositories/`)
- **Repository detail page** — three-panel layout pattern (`pages/dashboard/repositories/detail/`)
- **Dialog patterns** — CreateRuleDialog, EditRuleDialog form patterns (`detail/_dialog/`)
- **Badge/tag components** — Badge, BadgeInput for tech stack tags
- **Sidebar navigation** — item pattern with keyboard shortcuts (`_components/Sidebar.tsx`)
- **ApiClient + useApiClient** — authenticated HTTP client (`lib/api-client.ts`)
- **Service factory pattern** — `createWorkspaceService` pattern (`services/workspace/`)
- **React Query hooks** — query key patterns, mutation + cache update patterns
- **Zustand store** — workspace store pattern with/without persistence
- **Framer Motion animations** — entrance, exit, stagger patterns used in repo cards
- **shiki** — already in dependencies, use for .env syntax highlighting
- **Phosphor Icons** — icon library, weight="duotone" pattern
- **IBM Plex Sans** — existing font, no new fonts needed

## GSTACK REVIEW REPORT

| Review        | Trigger               | Why                             | Runs | Status       | Findings                                                  |
| ------------- | --------------------- | ------------------------------- | ---- | ------------ | --------------------------------------------------------- |
| CEO Review    | `/plan-ceo-review`    | Scope & strategy                | 1    | CLEAR        | 5 proposals, 5 accepted, 0 deferred. SELECTIVE EXPANSION. |
| Codex Review  | `/codex review`       | Independent 2nd opinion         | 0    | —            | —                                                         |
| Eng Review    | `/plan-eng-review`    | Architecture & tests (required) | 1    | CLEAR (PLAN) | 5 issues, 0 critical gaps (all resolved)                  |
| Design Review | `/plan-design-review` | UI/UX gaps                      | 1    | CLEAR (FULL) | score: 4/10 → 8/10, 7 decisions made                      |

- **OUTSIDE VOICE:** Claude subagent (eng review) found 10 issues (1 critical: key rotation atomicity). All addressed.
- **UNRESOLVED:** 0 decisions pending
- **VERDICT:** CEO + DESIGN + ENG ALL CLEARED — ready to implement
