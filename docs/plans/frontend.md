# Frontend Task List — Project Management System

> Source: `docs/plans/project-management-system.md`
> Prerequisites: Complete ALL tasks in `refactor.md` first, then `backend.md` Phase 1A (auth) + Phase 1B (database).
> Starting codebase: Minimal shell with home page, UI components, no auth, no dashboard.

---

## Phase 0: Auth System (Login/Register + JWT Token Management)

> Depends on: `backend.md` Phase 1A (AuthModule must be running)

### FE-A1: Create `apps/frontend/src/types/auth.ts`
- [ ] `User` interface — id, username, displayName?
- [ ] `LoginRequest` — username, password
- [ ] `RegisterRequest` — username, password, displayName?
- [ ] `AuthResponse` — accessToken, user
- [ ] `AuthState` — user (User | null), token (string | null), isAuthenticated (boolean), isLoading (boolean)

### FE-A2: Create `apps/frontend/src/services/auth/auth.ts`
- [ ] `login(apiClient, data: LoginRequest)` — POST /auth/login → `{ data: AuthResponse, error }`
- [ ] `register(apiClient, data: RegisterRequest)` — POST /auth/register → `{ data: AuthResponse, error }`
- [ ] `getProfile(apiClient)` — GET /auth/profile → `{ data: User, error }`
- [ ] `updateProfile(apiClient, data)` — PUT /auth/profile
- [ ] `changePassword(apiClient, data)` — POST /auth/change-password
- [ ] Follow existing `{ data, error }` return pattern

### FE-A3: Create `apps/frontend/src/services/auth/index.ts`
- [ ] Factory `createAuthService(apiClient)` binding all auth functions

### FE-A4: Create `apps/frontend/src/stores/auth.ts` (Zustand)
- [ ] State: `user: User | null`, `token: string | null`, `isAuthenticated: boolean`, `isLoading: boolean`
- [ ] Actions:
  - [ ] `setAuth(token, user)` — store token in localStorage + user in state
  - [ ] `logout()` — clear token from localStorage, clear user, redirect to /auth/login
  - [ ] `loadFromStorage()` — on app init, read token from localStorage, validate, set state
- [ ] **Persist**: token in `localStorage` key `auth-token` (survives refresh)
- [ ] **NOT persisted**: user object (re-fetched on app load via `GET /auth/profile`)

### FE-A5: Rewrite `apps/frontend/src/lib/api-client.ts`
- [ ] Update `useApiClient()` — inject token from `useAuthStore().token` instead of Clerk
- [ ] `getToken` reads from auth store (synchronous, not async like Clerk)
- [ ] When token is null, requests go without Authorization header (for login/register)
- [ ] On 401 response: auto-call `logout()` to clear stale token

### FE-A6: Create `apps/frontend/src/hooks/useAuth.ts`
- [ ] `useAuth()` — returns `{ user, isAuthenticated, isLoading, login, register, logout }`
- [ ] `login(username, password)` — calls auth service, on success calls `authStore.setAuth(token, user)`
- [ ] `register(username, password, displayName?)` — calls auth service, on success auto-login
- [ ] `logout()` — calls `authStore.logout()`

### FE-A7: Create `apps/frontend/src/providers/AuthProvider.tsx`
- [ ] On mount: call `authStore.loadFromStorage()` to restore session
- [ ] If token exists in storage: call `GET /auth/profile` to validate + hydrate user
- [ ] If profile fetch fails (401): clear token, redirect to login
- [ ] While loading: show `LoadingBanner` (existing component)
- [ ] Wrap children only after auth state is resolved
- [ ] Add to `providers/index.tsx` — wrap inside QueryProvider (needs React Query)

### FE-A8: Create `apps/frontend/src/pages/auth/login/page.tsx`
- [ ] Username field + Password field
- [ ] "Log in" submit button
- [ ] Link to register: "Don't have an account? Register"
- [ ] Error: inline "Invalid username or password" message
- [ ] Loading: spinner on button
- [ ] On success: redirect to `/dashboard/projects`
- [ ] Auto-focus username field

### FE-A9: Create `apps/frontend/src/pages/auth/register/page.tsx`
- [ ] Username, password, confirm password fields
- [ ] Display name (optional)
- [ ] "Create account" submit button
- [ ] Link to login: "Already have an account? Log in"
- [ ] Validation: username 3-30 chars alphanumeric, password min 8, passwords match
- [ ] Error: inline field-level errors + API error banner
- [ ] On success: auto-login, redirect to `/dashboard/projects`

### FE-A10: Create `apps/frontend/src/pages/auth/layout.tsx`
- [ ] Centered card layout (like existing auth layout pattern)
- [ ] Logo at top
- [ ] `<Outlet />` for login/register pages
- [ ] Simple, clean — no sidebar, no header

### FE-A11: Create route guards
- [ ] `apps/frontend/src/router/guards/AuthGuard.tsx` — checks `useAuthStore().isAuthenticated`, if false redirect to `/auth/login`
- [ ] `apps/frontend/src/router/guards/GuestGuard.tsx` — checks `isAuthenticated`, if true redirect to `/dashboard/projects`

### FE-A12: Update `apps/frontend/src/router/index.tsx`
- [ ] Add auth routes:
  ```tsx
  <Route path="auth" element={<AuthLayout />}>
    <Route element={<GuestGuard />}>
      <Route path="login" element={<LoginPage />} />
      <Route path="register" element={<RegisterPage />} />
    </Route>
    <Route index element={<Navigate replace to="/auth/login" />} />
  </Route>
  ```
- [ ] Add dashboard route stub (will be filled in Phase 2+):
  ```tsx
  <Route path="dashboard" element={<AuthGuard />}>
    {/* Projects routes added in FE-37 */}
  </Route>
  ```
- [ ] Update home page "Get Started" button to link to `/auth/login`

### FE-A13: Update `apps/frontend/src/pages/home/components/Header.tsx`
- [ ] Import `useAuthStore` instead of Clerk's `useAuth`
- [ ] If authenticated: show "Dashboard" button linking to `/dashboard/projects`
- [ ] If not authenticated: show "Get Started" button linking to `/auth/login`
- [ ] Add "Log out" option if authenticated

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
- [ ] `Project` interface — id, workspaceId, name, description, status, createdBy, createdAt, updatedAt, servicesCount
- [ ] `ProjectService` interface — id, projectId, name, type, description, serverInfo, sshCommand, techStack[], urls, envEncrypted, credentialsEncrypted, sortOrder, keyVersion, createdAt, updatedAt
- [ ] `VaultStatus` interface — isConfigured, workspaceId
- [ ] `EnvVersion` interface — id, serviceId, environment, versionNumber, createdBy, createdAt
- [ ] `ActivityLogEntry` interface — id, projectId, userId, action, targetType, targetId, metadata, createdAt
- [ ] `CredentialEntry` interface — service, username, password, url?
- [ ] Import shared enums from `@dimori/shared-types`

### FE-2: Create `apps/frontend/src/services/project/project.ts`
- [ ] `getWorkspaceProjects(apiClient, workspaceId)` — GET /projects?workspaceId
- [ ] `getProjectById(apiClient, projectId)` — GET /projects/:id
- [ ] `createProject(apiClient, data)` — POST /projects
- [ ] `updateProject(apiClient, projectId, data)` — PUT /projects/:id
- [ ] `deleteProject(apiClient, projectId)` — DELETE /projects/:id
- [ ] All return `{ data, error }` pattern matching existing services

### FE-3: Create `apps/frontend/src/services/project/service.ts`
- [ ] `getProjectServices(apiClient, projectId)` — GET /projects/:pid/services
- [ ] `getServiceById(apiClient, projectId, serviceId)` — GET /projects/:pid/services/:id
- [ ] `createService(apiClient, projectId, data)` — POST /projects/:pid/services
- [ ] `updateService(apiClient, projectId, serviceId, data)` — PUT /projects/:pid/services/:id
- [ ] `deleteService(apiClient, projectId, serviceId)` — DELETE /projects/:pid/services/:id
- [ ] `encryptSecret(apiClient, projectId, serviceId, { field, environment, content, superPassword })` — POST .../encrypt-secret
- [ ] `decryptSecret(apiClient, projectId, serviceId, { field, environment, superPassword })` — POST .../decrypt-secret
- [ ] `batchDecrypt(apiClient, projectId, { superPassword })` — POST .../batch-decrypt
- [ ] `getEnvVersions(apiClient, projectId, serviceId, environment)` — GET .../env-versions
- [ ] `decryptEnvVersion(apiClient, projectId, serviceId, versionId, { superPassword })` — POST .../env-versions/:vid/decrypt
- [ ] `restoreEnvVersion(apiClient, projectId, serviceId, versionId, { superPassword })` — POST .../env-versions/:vid/restore

### FE-4: Create `apps/frontend/src/services/project/vault.ts`
- [ ] `getVaultStatus(apiClient, workspaceId)` — GET /vault/status?workspaceId
- [ ] `setupVault(apiClient, { workspaceId, superPassword })` — POST /vault/setup
- [ ] `verifyVaultPassword(apiClient, { workspaceId, superPassword })` — POST /vault/verify
- [ ] `changeVaultPassword(apiClient, { workspaceId, currentPassword, newPassword })` — POST /vault/change-password

### FE-5: Create `apps/frontend/src/services/project/activity.ts`
- [ ] `getProjectActivity(apiClient, projectId, { limit?, offset? })` — GET /projects/:pid/activity

### FE-6: Create `apps/frontend/src/services/project/index.ts`
- [ ] Factory function `createProjectService(apiClient)` binding all service functions
- [ ] Export `ProjectService` type (ReturnType)

### FE-7: Create `apps/frontend/src/hooks/useProjectService.ts`
- [ ] Create service from `useApiClient()` via `useMemo`
- [ ] Follow existing `useRepositoryService` pattern

### FE-8: Create `apps/frontend/src/hooks/useProjects.ts`
- [ ] Query key: `['projects', workspaceId]`
- [ ] `useProjects()` — list query with staleTime 30s, enabled when workspaceId exists
- [ ] `useCreateProject()` — mutation + cache invalidation
- [ ] `useUpdateProject()` — mutation + optimistic update
- [ ] `useDeleteProject()` — mutation + remove from cache

### FE-9: Create `apps/frontend/src/hooks/useProjectServices.ts`
- [ ] Query key: `['project-services', projectId]`
- [ ] `useProjectServices(projectId)` — list query
- [ ] `useCreateService()` — mutation + cache add
- [ ] `useUpdateService()` — mutation + cache update
- [ ] `useDeleteService()` — mutation + cache remove

### FE-10: Create `apps/frontend/src/hooks/useVault.ts`
- [ ] Query key: `['vault-status', workspaceId]`
- [ ] `useVaultStatus()` — query for `{ isConfigured }`
- [ ] `useSetupVault()` — mutation
- [ ] `useVerifyVault()` — mutation (on success, calls `useVaultStore.unlock()`)
- [ ] `useChangePassword()` — mutation (on success, calls `useVaultStore.lock()`)

### FE-11: Create `apps/frontend/src/stores/vault.ts`
- [ ] Zustand store, NO `persist` middleware
- [ ] State: `isUnlocked: boolean`, `superPassword: string | null`
- [ ] `unlock(password)` — set isUnlocked true, store password in memory
- [ ] `lock()` — set isUnlocked false, clear password
- [ ] Auto-clears on page refresh (no localStorage/sessionStorage)

### FE-12: Add vault CSS tokens to `apps/frontend/src/styles/_theme.css`
- [ ] `--vault-locked-blur: 8px`
- [ ] `--vault-locked-bg: hsl(var(--muted) / 0.5)`
- [ ] `--vault-unlock-color: hsl(142 71% 45%)`
- [ ] `--vault-unlock-duration: 800ms`

---

## Phase 2: Projects List Page

### FE-13: Create `apps/frontend/src/pages/dashboard/projects/page.tsx`
- [ ] Page header: "Projects" title + Create Project button
- [ ] Status filter tabs: Active | Archived | On Hold | All
- [ ] Data-dense table layout (not card grid)
- [ ] Table columns: Name, Status (badge), Services count, Env dots (L/D/P), Updated (relative time)
- [ ] Env dots: green `●` = configured, muted `○` = not configured, with `aria-label`
- [ ] Click row → `navigate(/dashboard/projects/:id)`
- [ ] Loading: 8 skeleton rows with staggered animation
- [ ] Empty state: Briefcase icon + "No projects yet" + "Add your first project to manage services" + Create button
- [ ] Error: Error banner with retry button

### FE-14: Create `apps/frontend/src/pages/dashboard/projects/_dialog/CreateProjectDialog.tsx`
- [ ] Name field (required, validation)
- [ ] Description field (optional, textarea)
- [ ] Submit calls `useCreateProject()` mutation
- [ ] Loading state on button, success closes dialog
- [ ] Follow existing `CreateRuleDialog` pattern

---

## Phase 3: Project Detail Page

### FE-15: Create `apps/frontend/src/pages/dashboard/projects/detail/page.tsx`
- [ ] Fetch project by ID from URL params
- [ ] Master-detail split layout (280px service list + detail panel)
- [ ] Loading: header skeleton + service list skeleton
- [ ] Error: full-page error with back button
- [ ] State: `selectedServiceId` for active service

### FE-16: Create `_components/ProjectHeader.tsx`
- [ ] Back button (← navigate to /dashboard/projects)
- [ ] Project name (large text)
- [ ] Status dropdown (Active/Archived/On Hold) — inline edit
- [ ] Description text
- [ ] Action menu: Edit, Delete
- [ ] Vault status bar: locked/unlocked indicator with Unlock/Lock button

### FE-17: Create `_components/ServiceListPanel.tsx`
- [ ] 280px width on desktop, scrollable
- [ ] List of services: type icon + name
- [ ] Selected service: `bg-secondary/50` highlight + active indicator
- [ ] Click to select (sets selectedServiceId)
- [ ] "+ Add Service" button at bottom
- [ ] Empty: "No services yet" + "Add your first service" button
- [ ] Loading: 4 skeleton items

### FE-18: Create `_components/ServiceDetailPanel.tsx`
- [ ] Service name + type badge
- [ ] Description
- [ ] Server info (e.g., "AWS EC2 t3.medium / us-east-1")
- [ ] SSH command with copy-to-clipboard button
- [ ] Tech stack: array of Badge tags
- [ ] Edit / Delete action buttons
- [ ] Empty state (no service selected): "Select a service from the left panel" + arrow
- [ ] Loading: content skeleton

### FE-19: Create `_components/EnvironmentTabs.tsx`
- [ ] 3 tabs: Local, Dev, Production
- [ ] Each tab shows:
  - [ ] URL (clickable, open in new tab)
  - [ ] EnvViewer (wrapped in VaultGate)
  - [ ] CredentialsViewer (wrapped in VaultGate)

### FE-20: Create `_components/VaultGate.tsx`
- [ ] Check `useVaultStatus()` — if not configured → "Secure your secrets" + setup button
- [ ] Check `useVaultStore().isUnlocked` — if locked → blurred content (`backdrop-filter: blur(8px)`) + "Unlock" button
- [ ] If unlocked → render children
- [ ] Unlock animation (0.8s): lock icon morphs → green pulse → smooth unblur
- [ ] Uses `--vault-locked-blur`, `--vault-unlock-color`, `--vault-unlock-duration` CSS tokens
- [ ] Framer Motion for animation

### FE-21: Create `_components/EnvViewer.tsx`
- [ ] View mode: syntax-highlighted with `shiki` (dotenv/properties language)
- [ ] "Copy" button — copies full .env to clipboard
- [ ] "Edit" button — opens EnvEditorDialog
- [ ] "Compare" button — opens EnvComparisonView
- [ ] "History" button — opens version history
- [ ] Empty state: "No .env configured" + "Add .env" button
- [ ] Loading: shimmer placeholder lines

### FE-22: Create `_components/CredentialsViewer.tsx`
- [ ] Table: Service Name | Username | Password | URL
- [ ] Password masked as `••••••` with eye toggle to reveal
- [ ] Per-row copy buttons: copy username, copy password
- [ ] URL: clickable link
- [ ] "Add credential" button
- [ ] Empty: "No credentials" + "Add first credential" button
- [ ] Loading: 3 skeleton rows

---

## Phase 4: Dialogs

### FE-23: Create `_dialog/SuperPasswordDialog.tsx`
- [ ] Two modes: `setup` and `verify`
- [ ] Setup mode: password field + confirm field + strength indicator
- [ ] Verify mode: single password field, auto-focus, Enter submits
- [ ] Wrong password: shake animation + red border + "Incorrect password" text
- [ ] Loading: spinner on submit button
- [ ] `autocomplete="off"`, `aria-describedby` for instructions

### FE-24: Create `_dialog/CreateServiceDialog.tsx`
- [ ] Name field (required)
- [ ] Type dropdown (Backend, Frontend, Worker, etc.)
- [ ] Description (textarea, optional)
- [ ] Server info (text, optional)
- [ ] SSH command (text, optional)
- [ ] Tech stack (BadgeInput component — type + enter to add tags)
- [ ] URLs: 3 fields (local, dev, production)
- [ ] Submit calls `useCreateService()` mutation

### FE-25: Create `_dialog/EditServiceDialog.tsx`
- [ ] Pre-fill all fields from selected service
- [ ] Same fields as CreateServiceDialog
- [ ] Submit calls `useUpdateService()` mutation

### FE-26: Create `_dialog/EditProjectDialog.tsx`
- [ ] Name, description, status fields
- [ ] Pre-filled from current project
- [ ] Submit calls `useUpdateProject()` mutation

### FE-27: Create `_dialog/DeleteConfirmDialog.tsx`
- [ ] Reuse existing `DeleteConfirmDialog` pattern
- [ ] "Are you sure?" + project/service name
- [ ] Confirm calls delete mutation

### FE-28: Create `_dialog/EnvEditorDialog.tsx`
- [ ] Full-screen dialog (Dialog with large max-width)
- [ ] Environment selector dropdown (Local / Dev / Production)
- [ ] Monospace textarea for .env content
- [ ] Placeholder: `KEY=value\nDATABASE_URL=...\n`
- [ ] Save: calls `encryptSecret(field='env')`, shows "Encrypting..." spinner → "Saved & encrypted" toast
- [ ] Diff viewer: before saving, show side-by-side diff of old vs new (Expansion 1)
- [ ] Diff highlights: added keys (green), removed keys (red), changed values (yellow)

### FE-29: Create `_dialog/ChangePasswordDialog.tsx`
- [ ] Current password field
- [ ] New password field + confirm field
- [ ] Strength indicator on new password
- [ ] Submit: "Re-encrypting all data..." spinner → success toast → auto-lock vault
- [ ] Error: "Current password incorrect" with shake

---

## Phase 5: CEO Expansion Components

### FE-30: Create `_components/EnvDiffViewer.tsx` (Expansion 1)
- [ ] Side-by-side diff of old vs new .env content
- [ ] Line-by-line comparison algorithm (parse KEY=VALUE lines)
- [ ] Added keys: green background
- [ ] Removed keys: red background
- [ ] Changed values: yellow background, show old→new
- [ ] Unchanged: dimmed
- [ ] Rendered inside EnvEditorDialog before save confirmation

### FE-31: Create `_components/EnvVersionHistory.tsx` (Expansion 2)
- [ ] Panel/dropdown showing list of env versions for selected environment
- [ ] Each version: version number, created_by name, created_at relative time
- [ ] Click version → decrypt and show in read-only viewer
- [ ] "Restore" button → confirms and restores that version
- [ ] Loading: skeleton list
- [ ] Empty: "No previous versions"

### FE-32: Create `_components/QuickSSHPanel.tsx` (Expansion 3)
- [ ] Floating panel accessible from sidebar (icon button or Shift+S+H shortcut)
- [ ] Fetches all services across all projects (reuse existing query)
- [ ] Filters services that have `sshCommand` set
- [ ] Groups by project name
- [ ] Search/filter input at top
- [ ] Each row: project name > service name > SSH command + [Copy] button
- [ ] Close on Escape or click outside

### FE-33: Create `_components/EnvComparisonView.tsx` (Expansion 4)
- [ ] Triggered from "Compare Environments" button in service detail
- [ ] Decrypts all 3 environments using batch-decrypt
- [ ] Comparison table:
  - [ ] Rows: each unique key across all environments
  - [ ] Columns: Local | Dev | Production
  - [ ] Cell: value (or "MISSING" with red highlight)
  - [ ] Keys with identical values across all envs: dimmed row
  - [ ] Keys missing from one+ envs: red highlight on missing cells
  - [ ] Keys with different values: yellow highlight on differing cells
- [ ] Requires vault unlocked
- [ ] Loading: skeleton table

### FE-34: Create `_components/ProjectActivityTimeline.tsx` (Expansion 5)
- [ ] Timeline component in project detail header area (below project header, above services)
- [ ] Fetches recent activity (default last 20)
- [ ] Each entry: user avatar/name + action description + relative timestamp
- [ ] Action descriptions: "Alice updated production .env for API Server", "Bob created service Worker", etc.
- [ ] Collapsible (default collapsed, expandable)
- [ ] Loading: 3 skeleton timeline items
- [ ] Empty: "No activity yet"

---

## Phase 6: Responsive & Mobile

### FE-35: Projects list responsive
- [ ] Desktop (lg+): full table with all columns
- [ ] Tablet (md): hide "Updated" column
- [ ] Mobile (sm): simplified list — name + status + env dots only

### FE-36: Project detail responsive
- [ ] Desktop (lg+): master-detail split, sidebar 280px
- [ ] Tablet (md): stacked — service list full-width, click opens detail below
- [ ] Mobile (sm): full-width service list, click → full-screen push with back button (Sheet or navigate)

---

## Phase 7: Router & Sidebar Integration

### FE-37: Update `apps/frontend/src/router/index.tsx`
- [ ] Add under `<Route path="dashboard">` → `<Route element={<AuthGuard />}>`:
  - [ ] `<Route element={<DashboardLayout />}>` → `<Route path="projects" element={<ProjectsPage />} />`
  - [ ] `<Route path="projects/:id" element={<ProjectDetailPage />} />` (outside DashboardLayout, like repo detail)
- [ ] Import ProjectsPage and ProjectDetailPage

### FE-38: Update `apps/frontend/src/pages/dashboard/_components/Sidebar.tsx`
- [ ] Add "Projects" nav item between Repositories and Settings
- [ ] Icon: `BriefcaseIcon` from `@phosphor-icons/react`
- [ ] Path: `/dashboard/projects`
- [ ] Keyboard shortcut: Shift+P
- [ ] Register shortcut with `use-keyboard-shortcut`

### FE-39: Add QuickSSH button to sidebar
- [ ] SSH icon button in sidebar (below nav items, above user section)
- [ ] Opens `QuickSSHPanel` as a popover/sheet
- [ ] Keyboard shortcut: Shift+S+H (or dedicated)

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

| Phase | Tasks | Est. (CC) |
|-------|-------|-----------|
| 0. Auth System | FE-A1 to FE-A14 | ~45 min |
| 1. Types & Infrastructure | FE-1 to FE-12 | ~30 min |
| 2. Projects List Page | FE-13 to FE-14 | ~20 min |
| 3. Project Detail Page | FE-15 to FE-22 | ~45 min |
| 4. Dialogs | FE-23 to FE-29 | ~30 min |
| 5. Expansion Components | FE-30 to FE-34 | ~40 min |
| 6. Responsive & Mobile | FE-35 to FE-36 | ~15 min |
| 7. Router & Sidebar | FE-37 to FE-39 | ~10 min |
| 8. i18n | FE-40 | ~5 min |
| 9. Accessibility | FE-41 | ~15 min |
| **Total** | **55 tasks** | **~4.25 hours** |
