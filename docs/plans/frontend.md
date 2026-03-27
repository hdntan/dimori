# Frontend Task List — Project Management System

> Source: `docs/plans/project-management-system.md`
> Prerequisites: Complete ALL tasks in `refactor.md` first, then `backend.md` Phase 1A (auth) + Phase 1B (database).
> Starting codebase: Minimal shell with home page, UI components, no auth, no dashboard.

---

## Phase 0: Auth System (Login/Register + JWT Token Management)

> Depends on: `backend.md` Phase 1A (AuthModule must be running)

### FE-A1: Create `apps/frontend/src/types/auth.ts`

- [x] `User` interface — id, username, displayName?
- [x] `LoginRequest` — username, password
- [x] `RegisterRequest` — username, password, displayName?
- [x] `AuthResponse` — accessToken, user
- [x] `AuthState` — user (User | null), token (string | null), isAuthenticated (boolean), isLoading (boolean)

### FE-A2: Create `apps/frontend/src/services/auth/auth.ts`

- [x] `login(apiClient, data: LoginRequest)` — POST /auth/login → `{ data: AuthResponse, error }`
- [x] `register(apiClient, data: RegisterRequest)` — POST /auth/register → `{ data: AuthResponse, error }`
- [x] `getProfile(apiClient)` — GET /auth/profile → `{ data: User, error }`
- [x] `updateProfile(apiClient, data)` — PUT /auth/profile
- [x] `changePassword(apiClient, data)` — POST /auth/change-password
- [x] Follow existing `{ data, error }` return pattern

### FE-A3: Create `apps/frontend/src/services/auth/index.ts`

- [x] Factory `createAuthService(apiClient)` binding all auth functions

### FE-A4: Create `apps/frontend/src/stores/auth.ts` (Zustand)

- [x] State: `user: User | null`, `token: string | null`, `isAuthenticated: boolean`, `isLoading: boolean`
- [x] Actions:
  - [x] `setAuth(token, user)` — store token in localStorage + user in state
  - [x] `logout()` — clear token from localStorage, clear user, redirect to /auth/login
  - [x] `loadFromStorage()` — on app init, read token from localStorage, validate, set state
- [x] **Persist**: token in `localStorage` key `auth-token` (survives refresh)
- [x] **NOT persisted**: user object (re-fetched on app load via `GET /auth/profile`)

### FE-A5: Rewrite `apps/frontend/src/lib/api-client.ts`

- [x] Update `useApiClient()` — inject token from `useAuthStore().token` instead of Clerk
- [x] `getToken` reads from auth store (synchronous, not async like Clerk)
- [x] When token is null, requests go without Authorization header (for login/register)
- [x] On 401 response: auto-call `logout()` to clear stale token

### FE-A6: Create `apps/frontend/src/hooks/useAuth.ts`

- [x] `useAuth()` — returns `{ user, isAuthenticated, isLoading, login, register, logout }`
- [x] `login(username, password)` — calls auth service, on success calls `authStore.setAuth(token, user)`
- [x] `register(username, password, displayName?)` — calls auth service, on success auto-login
- [x] `logout()` — calls `authStore.logout()`

### FE-A7: Create `apps/frontend/src/providers/AuthProvider.tsx`

- [x] On mount: call `authStore.loadFromStorage()` to restore session
- [x] If token exists in storage: call `GET /auth/profile` to validate + hydrate user
- [x] If profile fetch fails (401): clear token, redirect to login
- [x] While loading: show `LoadingBanner` (existing component)
- [x] Wrap children only after auth state is resolved
- [x] Add to `providers/index.tsx` — wrap inside QueryProvider (needs React Query)

### FE-A8: Create `apps/frontend/src/pages/auth/login/page.tsx`

- [x] Username field + Password field
- [x] "Log in" submit button
- [x] Link to register: "Don't have an account? Register"
- [x] Error: inline "Invalid username or password" message
- [x] Loading: spinner on button
- [x] On success: redirect to `/dashboard/projects`
- [x] Auto-focus username field

### FE-A9: Create `apps/frontend/src/pages/auth/register/page.tsx`

- [x] Username, password, confirm password fields
- [x] Display name (optional)
- [x] "Create account" submit button
- [x] Link to login: "Already have an account? Log in"
- [x] Validation: username 3-30 chars alphanumeric, password min 8, passwords match
- [x] Error: inline field-level errors + API error banner
- [x] On success: auto-login, redirect to `/dashboard/projects`

### FE-A10: Create `apps/frontend/src/pages/auth/layout.tsx`

- [x] Centered card layout (like existing auth layout pattern)
- [x] Logo at top
- [x] `<Outlet />` for login/register pages
- [x] Simple, clean — no sidebar, no header

### FE-A11: Create route guards

- [x] `apps/frontend/src/router/guards/AuthGuard.tsx` — checks `useAuthStore().isAuthenticated`, if false redirect to `/auth/login`
- [x] `apps/frontend/src/router/guards/GuestGuard.tsx` — checks `isAuthenticated`, if true redirect to `/dashboard/projects`

### FE-A12: Update `apps/frontend/src/router/index.tsx`

- [x] Add auth routes:
  ```tsx
  <Route path="auth" element={<AuthLayout />}>
    <Route element={<GuestGuard />}>
      <Route path="login" element={<LoginPage />} />
      <Route path="register" element={<RegisterPage />} />
    </Route>
    <Route index element={<Navigate replace to="/auth/login" />} />
  </Route>
  ```
- [x] Add dashboard route stub (will be filled in Phase 2+):
  ```tsx
  <Route path="dashboard" element={<AuthGuard />}>
    {/* Projects routes added in FE-37 */}
  </Route>
  ```
- [x] Update home page "Get Started" button to link to `/auth/login`

### FE-A13: Update `apps/frontend/src/pages/home/components/Header.tsx`

- [x] Import `useAuthStore` instead of Clerk's `useAuth`
- [x] If authenticated: show "Dashboard" button linking to `/dashboard/projects`
- [x] If not authenticated: show "Get Started" button linking to `/auth/login`
- [x] Add "Log out" option if authenticated

### FE-A14: Auth frontend tests

- [ ] Login page renders, submits, redirects on success
- [ ] Login with wrong password shows error
- [ ] Register page renders, validates fields, submits
- [ ] Register with existing username shows 409 error
- [ ] AuthGuard redirects unauthenticated users to login
- [ ] GuestGuard redirects authenticated users to dashboard
- [ ] Token persists across page refresh (localStorage)
- [ ] Expired/invalid token triggers logout

---

## Phase 1: Types & Infrastructure

### FE-1: Create `apps/frontend/src/types/project.ts`

- [x] `Project` interface — id, workspaceId, name, description, status, createdBy, createdAt, updatedAt, servicesCount
- [x] `ProjectService` interface — id, projectId, name, type, description, serverInfo, sshCommand, techStack[], urls, envEncrypted, credentialsEncrypted, sortOrder, keyVersion, createdAt, updatedAt
- [x] `VaultStatus` interface — isConfigured, workspaceId
- [x] `EnvVersion` interface — id, serviceId, environment, versionNumber, createdBy, createdAt
- [x] `ActivityLogEntry` interface — id, projectId, userId, action, targetType, targetId, metadata, createdAt
- [x] `CredentialEntry` interface — service, username, password, url?
- [x] Import shared enums from `@dimori/shared-types`

### FE-2: Create `apps/frontend/src/services/project/project.ts`

- [x] `getWorkspaceProjects(apiClient, workspaceId)` — GET /projects?workspaceId
- [x] `getProjectById(apiClient, projectId)` — GET /projects/:id
- [x] `createProject(apiClient, data)` — POST /projects
- [x] `updateProject(apiClient, projectId, data)` — PUT /projects/:id
- [x] `deleteProject(apiClient, projectId)` — DELETE /projects/:id
- [x] All return `{ data, error }` pattern matching existing services

### FE-3: Create `apps/frontend/src/services/project/service.ts`

- [x] `getProjectServices(apiClient, projectId)` — GET /projects/:pid/services
- [x] `getServiceById(apiClient, projectId, serviceId)` — GET /projects/:pid/services/:id
- [x] `createService(apiClient, projectId, data)` — POST /projects/:pid/services
- [x] `updateService(apiClient, projectId, serviceId, data)` — PUT /projects/:pid/services/:id
- [x] `deleteService(apiClient, projectId, serviceId)` — DELETE /projects/:pid/services/:id
- [x] `encryptSecret(apiClient, projectId, serviceId, { field, environment, content, superPassword })` — POST .../encrypt-secret
- [x] `decryptSecret(apiClient, projectId, serviceId, { field, environment, superPassword })` — POST .../decrypt-secret
- [x] `batchDecrypt(apiClient, projectId, { superPassword })` — POST .../batch-decrypt
- [x] `getEnvVersions(apiClient, projectId, serviceId, environment)` — GET .../env-versions
- [x] `decryptEnvVersion(apiClient, projectId, serviceId, versionId, { superPassword })` — POST .../env-versions/:vid/decrypt
- [x] `restoreEnvVersion(apiClient, projectId, serviceId, versionId, { superPassword })` — POST .../env-versions/:vid/restore

### FE-4: Create `apps/frontend/src/services/project/vault.ts`

- [x] `getVaultStatus(apiClient, workspaceId)` — GET /vault/status?workspaceId
- [x] `setupVault(apiClient, { workspaceId, superPassword })` — POST /vault/setup
- [x] `verifyVaultPassword(apiClient, { workspaceId, superPassword })` — POST /vault/verify
- [x] `changeVaultPassword(apiClient, { workspaceId, currentPassword, newPassword })` — POST /vault/change-password

### FE-5: Create `apps/frontend/src/services/project/activity.ts`

- [x] `getProjectActivity(apiClient, projectId, { limit?, offset? })` — GET /projects/:pid/activity

### FE-6: Create `apps/frontend/src/services/project/index.ts`

- [x] Factory function `createProjectService(apiClient)` binding all service functions
- [x] Export `ProjectService` type (ReturnType)

### FE-7: Create `apps/frontend/src/hooks/useProjectService.ts`

- [x] Create service from `useApiClient()` via `useMemo`
- [x] Follow existing `useRepositoryService` pattern

### FE-8: Create `apps/frontend/src/hooks/useProjects.ts`

- [x] Query key: `['projects', workspaceId]`
- [x] `useProjects()` — list query with staleTime 30s, enabled when workspaceId exists
- [x] `useCreateProject()` — mutation + cache invalidation
- [x] `useUpdateProject()` — mutation + optimistic update
- [x] `useDeleteProject()` — mutation + remove from cache

### FE-9: Create `apps/frontend/src/hooks/useProjectServices.ts`

- [x] Query key: `['project-services', projectId]`
- [x] `useProjectServices(projectId)` — list query
- [x] `useCreateService()` — mutation + cache add
- [x] `useUpdateService()` — mutation + cache update
- [x] `useDeleteService()` — mutation + cache remove

### FE-10: Create `apps/frontend/src/hooks/useVault.ts`

- [x] Query key: `['vault-status', workspaceId]`
- [x] `useVaultStatus()` — query for `{ isConfigured }`
- [x] `useSetupVault()` — mutation
- [x] `useVerifyVault()` — mutation (on success, calls `useVaultStore.unlock()`)
- [x] `useChangePassword()` — mutation (on success, calls `useVaultStore.lock()`)

### FE-11: Create `apps/frontend/src/stores/vault.ts`

- [x] Zustand store, NO `persist` middleware
- [x] State: `isUnlocked: boolean`, `superPassword: string | null`
- [x] `unlock(password)` — set isUnlocked true, store password in memory
- [x] `lock()` — set isUnlocked false, clear password
- [x] Auto-clears on page refresh (no localStorage/sessionStorage)

### FE-12: Add vault CSS tokens to `apps/frontend/src/styles/_theme.css`

- [x] `--vault-locked-blur: 8px`
- [x] `--vault-locked-bg: hsl(var(--muted) / 0.5)`
- [x] `--vault-unlock-color: hsl(142 71% 45%)`
- [x] `--vault-unlock-duration: 800ms`

---

## Phase 2: Projects List Page

### FE-13: Create `apps/frontend/src/pages/dashboard/projects/page.tsx`

- [x] Page header: "Projects" title + Create Project button
- [x] Status filter tabs: Active | Archived | On Hold | All
- [x] Data-dense table layout (not card grid)
- [x] Table columns: Name, Status (badge), Services count, Env dots (L/D/P), Updated (relative time)
- [x] Env dots: green `●` = configured, muted `○` = not configured, with `aria-label`
- [x] Click row → `navigate(/dashboard/projects/:id)`
- [x] Loading: 8 skeleton rows with staggered animation
- [x] Empty state: Briefcase icon + "No projects yet" + "Add your first project to manage services" + Create button
- [x] Error: Error banner with retry button

### FE-14: Create `apps/frontend/src/pages/dashboard/projects/_dialog/CreateProjectDialog.tsx`

- [x] Name field (required, validation)
- [x] Description field (optional, textarea)
- [x] Submit calls `useCreateProject()` mutation
- [x] Loading state on button, success closes dialog
- [x] Follow existing `CreateRuleDialog` pattern

---

## Phase 3: Project Detail Page

### FE-15: Create `apps/frontend/src/pages/dashboard/projects/detail/page.tsx`

- [x] Fetch project by ID from URL params
- [x] Master-detail split layout (280px service list + detail panel)
- [x] Loading: header skeleton + service list skeleton
- [x] Error: full-page error with back button
- [x] State: `selectedServiceId` for active service

### FE-16: Create `_components/ProjectHeader.tsx`

- [x] Back button (← navigate to /dashboard/projects)
- [x] Project name (large text)
- [x] Status dropdown (Active/Archived/On Hold) — inline edit
- [x] Description text
- [x] Action menu: Edit, Delete
- [x] Vault status bar: locked/unlocked indicator with Unlock/Lock button

### FE-17: Create `_components/ServiceListPanel.tsx`

- [x] 280px width on desktop, scrollable
- [x] List of services: type icon + name
- [x] Selected service: `bg-secondary/50` highlight + active indicator
- [x] Click to select (sets selectedServiceId)
- [x] "+ Add Service" button at bottom
- [x] Empty: "No services yet" + "Add your first service" button
- [x] Loading: 4 skeleton items

### FE-18: Create `_components/ServiceDetailPanel.tsx`

- [x] Service name + type badge
- [x] Description
- [x] Server info (e.g., "AWS EC2 t3.medium / us-east-1")
- [x] SSH command with copy-to-clipboard button
- [x] Tech stack: array of Badge tags
- [x] Edit / Delete action buttons
- [x] Empty state (no service selected): "Select a service from the left panel" + arrow
- [x] Loading: content skeleton

### FE-19: Create `_components/EnvironmentTabs.tsx`

- [x] 3 tabs: Local, Dev, Production
- [x] Each tab shows:
  - [x] URL (clickable, open in new tab)
  - [x] EnvViewer (wrapped in VaultGate)
  - [x] CredentialsViewer (wrapped in VaultGate)

### FE-20: Create `_components/VaultGate.tsx`

- [x] Check `useVaultStatus()` — if not configured → "Secure your secrets" + setup button
- [x] Check `useVaultStore().isUnlocked` — if locked → blurred content (`backdrop-filter: blur(8px)`) + "Unlock" button
- [x] If unlocked → render children
- [x] Unlock animation (0.8s): lock icon morphs → green pulse → smooth unblur
- [x] Uses `--vault-locked-blur`, `--vault-unlock-color`, `--vault-unlock-duration` CSS tokens
- [x] Framer Motion for animation

### FE-21: Create `_components/EnvViewer.tsx`

- [x] View mode: syntax-highlighted with `shiki` (dotenv/properties language)
- [x] "Copy" button — copies full .env to clipboard
- [x] "Edit" button — opens EnvEditorDialog
- [x] "Compare" button — opens EnvComparisonView
- [x] "History" button — opens version history
- [x] Empty state: "No .env configured" + "Add .env" button
- [x] Loading: shimmer placeholder lines

### FE-22: Create `_components/CredentialsViewer.tsx`

- [x] Table: Service Name | Username | Password | URL
- [x] Password masked as `••••••` with eye toggle to reveal
- [x] Per-row copy buttons: copy username, copy password
- [x] URL: clickable link
- [x] "Add credential" button
- [x] Empty: "No credentials" + "Add first credential" button
- [x] Loading: 3 skeleton rows

---

## Phase 4: Dialogs

### FE-23: Create `_dialog/SuperPasswordDialog.tsx`

- [x] Two modes: `setup` and `verify`
- [x] Setup mode: password field + confirm field + strength indicator
- [x] Verify mode: single password field, auto-focus, Enter submits
- [x] Wrong password: shake animation + red border + "Incorrect password" text
- [x] Loading: spinner on submit button
- [x] `autocomplete="off"`, `aria-describedby` for instructions

### FE-24: Create `_dialog/CreateServiceDialog.tsx`

- [x] Name field (required)
- [x] Type dropdown (Backend, Frontend, Worker, etc.)
- [x] Description (textarea, optional)
- [x] Server info (text, optional)
- [x] SSH command (text, optional)
- [x] Tech stack (BadgeInput component — type + enter to add tags)
- [x] URLs: 3 fields (local, dev, production)
- [x] Submit calls `useCreateService()` mutation

### FE-25: Create `_dialog/EditServiceDialog.tsx`

- [x] Pre-fill all fields from selected service
- [x] Same fields as CreateServiceDialog
- [x] Submit calls `useUpdateService()` mutation

### FE-26: Create `_dialog/EditProjectDialog.tsx`

- [x] Name, description, status fields
- [x] Pre-filled from current project
- [x] Submit calls `useUpdateProject()` mutation

### FE-27: Create `_dialog/DeleteConfirmDialog.tsx`

- [x] Reuse existing `DeleteConfirmDialog` pattern
- [x] "Are you sure?" + project/service name
- [x] Confirm calls delete mutation

### FE-28: Create `_dialog/EnvEditorDialog.tsx`

- [x] Full-screen dialog (Dialog with large max-width)
- [x] Environment selector dropdown (Local / Dev / Production)
- [x] Monospace textarea for .env content
- [x] Placeholder: `KEY=value\nDATABASE_URL=...\n`
- [x] Save: calls `encryptSecret(field='env')`, shows "Encrypting..." spinner → "Saved & encrypted" toast
- [x] Diff viewer: before saving, show side-by-side diff of old vs new (Expansion 1)
- [x] Diff highlights: added keys (green), removed keys (red), changed values (yellow)

### FE-29: Create `_dialog/ChangePasswordDialog.tsx`

- [x] Current password field
- [x] New password field + confirm field
- [x] Strength indicator on new password
- [x] Submit: "Re-encrypting all data..." spinner → success toast → auto-lock vault
- [x] Error: "Current password incorrect" with shake

---

## Phase 5: CEO Expansion Components

### FE-30: Create `_components/EnvDiffViewer.tsx` (Expansion 1)

- [x] Side-by-side diff of old vs new .env content
- [x] Line-by-line comparison algorithm (parse KEY=VALUE lines)
- [x] Added keys: green background
- [x] Removed keys: red background
- [x] Changed values: yellow background, show old→new
- [x] Unchanged: dimmed
- [x] Rendered inside EnvEditorDialog before save confirmation

### FE-31: Create `_components/EnvVersionHistory.tsx` (Expansion 2)

- [x] Panel/dropdown showing list of env versions for selected environment
- [x] Each version: version number, created_by name, created_at relative time
- [x] Click version → decrypt and show in read-only viewer
- [x] "Restore" button → confirms and restores that version
- [x] Loading: skeleton list
- [x] Empty: "No previous versions"

### FE-32: Create `_components/QuickSSHPanel.tsx` (Expansion 3)

- [x] Floating panel accessible from sidebar (icon button or Shift+S+H shortcut)
- [x] Fetches all services across all projects (reuse existing query)
- [x] Filters services that have `sshCommand` set
- [x] Groups by project name
- [x] Search/filter input at top
- [x] Each row: project name > service name > SSH command + [Copy] button
- [x] Close on Escape or click outside

### FE-33: Create `_components/EnvComparisonView.tsx` (Expansion 4)

- [x] Triggered from "Compare Environments" button in service detail
- [x] Decrypts all 3 environments using batch-decrypt
- [x] Comparison table:
  - [x] Rows: each unique key across all environments
  - [x] Columns: Local | Dev | Production
  - [x] Cell: value (or "MISSING" with red highlight)
  - [x] Keys with identical values across all envs: dimmed row
  - [x] Keys missing from one+ envs: red highlight on missing cells
  - [x] Keys with different values: yellow highlight on differing cells
- [x] Requires vault unlocked
- [x] Loading: skeleton table

### FE-34: Create `_components/ProjectActivityTimeline.tsx` (Expansion 5)

- [x] Timeline component in project detail header area (below project header, above services)
- [x] Fetches recent activity (default last 20)
- [x] Each entry: user avatar/name + action description + relative timestamp
- [x] Action descriptions: "Alice updated production .env for API Server", "Bob created service Worker", etc.
- [x] Collapsible (default collapsed, expandable)
- [x] Loading: 3 skeleton timeline items
- [x] Empty: "No activity yet"

---

## Phase 6: Responsive & Mobile

### FE-35: Projects list responsive

- [x] Desktop (lg+): full table with all columns
- [x] Tablet (md): hide "Updated" column
- [x] Mobile (sm): simplified list — name + status + env dots only

### FE-36: Project detail responsive

- [x] Desktop (lg+): master-detail split, sidebar 280px
- [x] Tablet (md): stacked — service list full-width, click opens detail below
- [x] Mobile (sm): full-width service list, click → full-screen push with back button (Sheet or navigate)

---

## Phase 7: Router & Sidebar Integration

### FE-37: Update `apps/frontend/src/router/index.tsx`

- [x] Add under `<Route path="dashboard">` → `<Route element={<AuthGuard />}>`:
  - [x] `<Route element={<DashboardLayout />}>` → `<Route path="projects" element={<ProjectsPage />} />`
  - [x] `<Route path="projects/:id" element={<ProjectDetailPage />} />` (outside DashboardLayout, like repo detail)
- [x] Import ProjectsPage and ProjectDetailPage

### FE-38: Update `apps/frontend/src/pages/dashboard/_components/Sidebar.tsx`

- [x] Add "Projects" nav item between Repositories and Settings
- [x] Icon: `BriefcaseIcon` from `@phosphor-icons/react`
- [x] Path: `/dashboard/projects`
- [x] Keyboard shortcut: Shift+P
- [x] Register shortcut with `use-keyboard-shortcut`

### FE-39: Add QuickSSH button to sidebar

- [x] SSH icon button in sidebar (below nav items, above user section)
- [x] Opens `QuickSSHPanel` as a popover/sheet
- [x] Keyboard shortcut: Shift+S+H (or dedicated)

---

## Phase 8: i18n

### FE-40: Extract translation strings

- [ ] Run `pnpm run lingui:extract`
- [ ] Add translations for all new UI strings (en-US at minimum)
- [ ] Run `pnpm run lingui:compile`

---

## Phase 9: Accessibility

### FE-41: Accessibility audit

- [ ] Service list: `role="navigation"`, items have `aria-selected`
- [ ] Vault status: `aria-live="polite"` announces lock/unlock state changes
- [ ] All clickable elements: minimum 44px touch target
- [ ] Env dots: `aria-label` ("Local: configured, Dev: not configured, Production: configured")
- [ ] Text labels alongside color indicators (not color-only)
- [ ] SuperPasswordDialog: `aria-describedby` for password instructions
- [ ] All text: WCAG AA contrast (4.5:1 minimum)
- [ ] Tab order: service list → detail panel → env tabs → env content

---

## Summary

| Phase                     | Tasks           | Est. (CC)       |
| ------------------------- | --------------- | --------------- |
| 0. Auth System            | FE-A1 to FE-A14 | ~45 min         |
| 1. Types & Infrastructure | FE-1 to FE-12   | ~30 min         |
| 2. Projects List Page     | FE-13 to FE-14  | ~20 min         |
| 3. Project Detail Page    | FE-15 to FE-22  | ~45 min         |
| 4. Dialogs                | FE-23 to FE-29  | ~30 min         |
| 5. Expansion Components   | FE-30 to FE-34  | ~40 min         |
| 6. Responsive & Mobile    | FE-35 to FE-36  | ~15 min         |
| 7. Router & Sidebar       | FE-37 to FE-39  | ~10 min         |
| 8. i18n                   | FE-40           | ~5 min          |
| 9. Accessibility          | FE-41           | ~15 min         |
| **Total**                 | **55 tasks**    | **~4.25 hours** |
