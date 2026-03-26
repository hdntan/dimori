# Backend Task List — Project Management System

> Source: `docs/plans/project-management-system.md`
> Prerequisites: Complete ALL tasks in `refactor.md` first.
> Starting codebase: Minimal shell with HealthModule + SupabaseModule only.

---

## Phase 1A: Auth System (Custom Username/Password + JWT)

> This phase must be completed FIRST — all other modules depend on the auth guard.

### BE-A1: Create migration `001_create_auth_users.sql`
> Note: After refactor, the clean migration (`000_clean_foundation.sql` from RBUG-1) creates workspaces + workspace_members. This migration adds the users table that workspaces reference.

- [ ] Create `users` table:
  | Column | Type | Notes |
  |--------|------|-------|
  | id | UUID PK | `gen_random_uuid()` |
  | username | TEXT UNIQUE NOT NULL | lowercase, alphanumeric + underscore, 3-30 chars |
  | password_hash | TEXT NOT NULL | bcrypt hash |
  | display_name | TEXT | optional |
  | is_active | BOOLEAN | default true |
  | last_login_at | TIMESTAMPTZ | |
  | created_at | TIMESTAMPTZ | |
  | updated_at | TIMESTAMPTZ | |
- [ ] Create index: username (unique)
- [ ] Create `BEFORE UPDATE` trigger using `update_updated_at_column()`
- [ ] Enable RLS: users can SELECT their own row, no public access to password_hash
- [ ] Update `workspaces.owner_id` and `workspace_members.user_id` to reference `users.id` (UUID, not TEXT)
  - This is a schema change from the Clerk approach (TEXT Clerk IDs) to UUID user IDs
  - Update RLS policies: `auth.jwt()->>'sub'` still works — our JWT will have `sub` = user UUID

### BE-A2: Add auth types to `libs/shared-types/src/index.ts`
- [ ] `LoginRequest` — `{ username: string, password: string }`
- [ ] `RegisterRequest` — `{ username: string, password: string, displayName?: string }`
- [ ] `AuthResponse` — `{ accessToken: string, user: UserProfile }`
- [ ] `UserProfile` — `{ id: string, username: string, displayName?: string }`

### BE-A3: Create `apps/backend/src/auth/auth.module.ts`
- [ ] Import `SupabaseModule`
- [ ] Providers: `AuthService`, `JwtAuthGuard`
- [ ] Controllers: `AuthController`
- [ ] Export: `AuthService`

### BE-A4: Create `apps/backend/src/auth/auth.service.ts`
- [ ] `register(data: RegisterRequest)` — validate unique username, bcrypt hash password, INSERT into users, return JWT + user profile
- [ ] `login(data: LoginRequest)` — find by username, bcrypt verify password, update last_login_at, return JWT + user profile
- [ ] `getProfile(userId: string)` — fetch user by ID, return profile (no password_hash)
- [ ] `updateProfile(userId: string, data)` — update display_name
- [ ] `changePassword(userId: string, currentPassword: string, newPassword: string)` — verify current, hash new, update
- [ ] `generateJwt(user)` — sign JWT with `{ sub: user.id, username: user.username }` using `JWT_SECRET` from env
- [ ] `validateToken(token: string)` — verify JWT signature, return payload
- [ ] Use `getServiceRoleClient()` for register/login (user not authenticated yet)
- [ ] Use `getClientWithToken()` for profile operations (user authenticated)
- [ ] **JWT secret**: Must match Supabase's JWT secret so RLS `auth.jwt()->>'sub'` works with our tokens

### BE-A5: Create `apps/backend/src/auth/auth.controller.ts`
- [ ] `POST /auth/register` — body: `{ username, password, displayName? }` — public (no guard)
- [ ] `POST /auth/login` — body: `{ username, password }` — public (no guard)
- [ ] `GET /auth/profile` — returns current user profile (guarded)
- [ ] `PUT /auth/profile` — update profile (guarded)
- [ ] `POST /auth/change-password` — body: `{ currentPassword, newPassword }` (guarded)
- [ ] Mark register + login with `@Public()` decorator

### BE-A6: Create `apps/backend/src/auth/jwt-auth.guard.ts`
- [ ] Implement `CanActivate` — extract `Bearer <token>` from Authorization header
- [ ] Verify JWT using `jsonwebtoken` or Node.js `crypto`
- [ ] Attach `request.userId` (from `sub` claim) and `request.user` to request
- [ ] Skip for routes marked `@Public()` (use `Reflector` + `SetMetadata`)
- [ ] Return 401 Unauthorized if token missing/invalid/expired

### BE-A7: Create `apps/backend/src/auth/decorators/`
- [ ] `public.decorator.ts` — `@Public()` marks route as no-auth-required (reuse pattern from old Clerk code)
- [ ] `current-user.decorator.ts` — `@CurrentUser()` extracts user ID from request
- [ ] `auth-token.decorator.ts` — `@AuthToken()` extracts raw JWT token from request (needed for Supabase client calls)

### BE-A8: Create `apps/backend/src/auth/dto/auth.dto.ts`
- [ ] `RegisterDto` — username (3-30 chars, alphanumeric+underscore), password (min 8 chars), displayName (optional)
- [ ] `LoginDto` — username (required), password (required)
- [ ] `UpdateProfileDto` — displayName?
- [ ] `ChangePasswordDto` — currentPassword, newPassword (min 8 chars)
- [ ] Use `class-validator` decorators

### BE-A9: Register AuthModule + global guard in `app.module.ts`
- [ ] Add `AuthModule` to imports
- [ ] Add global `JwtAuthGuard` via `APP_GUARD` provider (same pattern as old Clerk guard)
- [ ] Install `jsonwebtoken` + `@types/jsonwebtoken` packages (or use Node.js crypto for JWT)
- [ ] Install `bcrypt` + `@types/bcrypt` packages

### BE-A10: Auth integration tests — `auth.controller.spec.ts`
- [ ] Test: `POST /auth/register` — creates user, returns token + profile
- [ ] Test: `POST /auth/register` — duplicate username → 409 Conflict
- [ ] Test: `POST /auth/register` — weak password → 400
- [ ] Test: `POST /auth/login` — correct credentials → token + profile
- [ ] Test: `POST /auth/login` — wrong password → 401
- [ ] Test: `POST /auth/login` — nonexistent username → 401
- [ ] Test: `GET /auth/profile` — valid token → user profile
- [ ] Test: `GET /auth/profile` — no token → 401
- [ ] Test: `GET /auth/profile` — expired token → 401
- [ ] Test: `POST /auth/change-password` — wrong current → 401
- [ ] Test: `POST /auth/change-password` — success → can login with new password

---

## Phase 1B: Database & Shared Types

### BE-1: Create migration `012_create_project_management.sql`
- [ ] Create `project_status` enum (`ACTIVE`, `ARCHIVED`, `ON_HOLD`)
- [ ] Create `service_type` enum (`BACKEND`, `FRONTEND`, `WORKER`, `DATABASE`, `CACHE`, `QUEUE`, `GATEWAY`, `OTHER`)
- [ ] Create `projects` table (id, workspace_id FK, name, description, status, created_by, timestamps, deleted_at)
- [ ] Create `project_services` table (id, project_id FK, name, type, description, server_info, ssh_command, tech_stack[], urls JSONB, env_encrypted JSONB, credentials_encrypted JSONB, sort_order, key_version, env_encrypted_v2, credentials_encrypted_v2, deleted_at, timestamps)
- [ ] Create `workspace_vault` table (workspace_id PK FK, password_hash, password_salt, created_by, timestamps)
- [ ] Create `private.can_access_project(user_id, project_id)` SECURITY DEFINER function (resolves workspace via projects table)
- [ ] Create `private.can_admin_project(user_id, project_id)` SECURITY DEFINER function
- [ ] Create `private.rotate_vault_key(workspace_id, new_hash, new_salt)` RPC function (atomic key rotation transaction)
- [ ] Enable RLS on `projects` — members SELECT (non-deleted), admins INSERT/UPDATE/DELETE
- [ ] Enable RLS on `project_services` — uses `can_access_project` / `can_admin_project`
- [ ] Enable RLS on `workspace_vault` — owner-only SELECT/INSERT/UPDATE
- [ ] Create indexes: projects(workspace_id, status, deleted_at partial), project_services(project_id, type)
- [ ] Create `BEFORE UPDATE` triggers on all 3 tables using `update_updated_at_column()`
- [ ] Grant EXECUTE on new private functions to `authenticated` role

### BE-2: Create migration `013_create_env_versions.sql`
- [ ] Create `env_versions` table (id, service_id FK, environment TEXT, version_number INT, encrypted_content JSONB, created_by TEXT, created_at)
- [ ] Unique constraint: (service_id, environment, version_number)
- [ ] Enable RLS — reuse `can_access_project` through service→project join
- [ ] Create index on service_id

### BE-3: Create migration `014_create_project_activity.sql`
- [ ] Create `project_activity` table (id, project_id FK, user_id TEXT, action TEXT, target_type TEXT, target_id UUID, metadata JSONB, created_at)
- [ ] Enable RLS — workspace members can view their workspace's project activity
- [ ] Create indexes: project_id, created_at DESC

### BE-4: Add shared types to `libs/shared-types/src/index.ts`
- [ ] Add `ProjectStatus` const + `ProjectStatusType` type
- [ ] Add `ServiceType` const + `ServiceTypeValue` type
- [ ] Add `Environment` const + `EnvironmentType` type
- [ ] Add `EncryptedPayload` interface (`ciphertext`, `iv`, `salt` — all base64 strings)
- [ ] Add `ServiceUrls` interface (`local?`, `dev?`, `production?`)
- [ ] Add `EncryptedEnvMap` type (partial record of EnvironmentType → EncryptedPayload)
- [ ] Add `VaultStatus` interface (`isConfigured`, `workspaceId`)
- [ ] Add `CredentialsPayload` interface (`logins: [{ service, username, password, url? }]`)

---

## Phase 2: VaultModule

### BE-5: Create `apps/backend/src/vault/crypto.service.ts`
- [ ] `deriveKey(password, salt)` — PBKDF2, 600,000 iterations, SHA-512, 32-byte output
- [ ] `encrypt(plaintext, password)` — random 12-byte IV, AES-256-GCM, append 16-byte auth tag, return `{ ciphertext, iv, salt }` as base64
- [ ] `decrypt(payload, password)` — extract auth tag, derive key from salt, AES-256-GCM decrypt
- [ ] `hashPassword(password)` — bcrypt hash
- [ ] `verifyPassword(password, hash)` — bcrypt compare
- [ ] `generateSalt()` — 32 random bytes, base64 encoded
- [ ] All using Node.js `crypto` module (no external deps)

### BE-6: Create `apps/backend/src/vault/vault.service.ts`
- [ ] `getVaultConfig(clerkToken, workspaceId)` — fetch from `workspace_vault`, return row or null
- [ ] `getVaultStatus(clerkToken, workspaceId)` — return `{ isConfigured: true/false }` (no hash/salt exposed)
- [ ] `setupVault(clerkToken, workspaceId, superPassword)` — generate salt, hash password, insert into `workspace_vault`
- [ ] `verifyPassword(clerkToken, workspaceId, superPassword)` — fetch vault, bcrypt verify, return `{ valid, salt }`
- [ ] `changePassword(clerkToken, workspaceId, currentPassword, newPassword)` — verify current, re-encrypt all data, call `private.rotate_vault_key` RPC
- [ ] Must use `getClientWithToken()` (NOT service role client)

### BE-7: Create `apps/backend/src/vault/vault.controller.ts`
- [ ] `GET /vault/status?workspaceId` — return `{ isConfigured, workspaceId }`
- [ ] `POST /vault/setup` — body: `{ workspaceId, superPassword }` — owner-only
- [ ] `POST /vault/verify` — body: `{ workspaceId, superPassword }` — return `{ valid, salt }`
- [ ] `POST /vault/change-password` — body: `{ workspaceId, currentPassword, newPassword }`
- [ ] Add 30-second request timeout on change-password endpoint

### BE-8: Create `apps/backend/src/vault/dto/vault.dto.ts`
- [ ] `SetupVaultDto` — workspaceId (string, required), superPassword (string, required, min 8 chars)
- [ ] `VerifyVaultDto` — workspaceId, superPassword
- [ ] `ChangePasswordDto` — workspaceId, currentPassword, newPassword
- [ ] Use `class-validator` decorators

### BE-9: Create `apps/backend/src/vault/vault.module.ts`
- [ ] Import `SupabaseModule`, `WorkspacesModule`
- [ ] Providers: `VaultService`, `CryptoService`
- [ ] Controllers: `VaultController`
- [ ] Export: `VaultService`, `CryptoService`

---

## Phase 3: ProjectsModule

### BE-10: Create `apps/backend/src/projects/projects.service.ts`
- [ ] `getWorkspaceProjects(clerkToken, workspaceId)` — SELECT with services count, filter non-deleted
- [ ] `getProjectById(clerkToken, projectId)` — single project with services count
- [ ] `createProject(clerkToken, data)` — INSERT into `projects`
- [ ] `updateProject(clerkToken, projectId, data)` — UPDATE name, description, status
- [ ] `deleteProject(clerkToken, projectId)` — soft delete (SET deleted_at), cascade soft-delete services
- [ ] Use `getClientWithToken()` for all queries

### BE-11: Create `apps/backend/src/projects/projects.controller.ts`
- [ ] `GET /projects?workspaceId` — list projects for workspace
- [ ] `GET /projects/:id` — single project with services count
- [ ] `POST /projects` — body: `{ workspaceId, name, description? }`
- [ ] `PUT /projects/:id` — body: `{ name?, description?, status? }`
- [ ] `DELETE /projects/:id` — soft delete
- [ ] All use `@AuthToken()` decorator

### BE-12: Create `apps/backend/src/projects/dto/project.dto.ts`
- [ ] `CreateProjectDto` — workspaceId, name (required), description (optional)
- [ ] `UpdateProjectDto` — name?, description?, status?

### BE-13: Create `apps/backend/src/projects/projects.module.ts`
- [ ] Import `SupabaseModule`, `WorkspacesModule`
- [ ] Export `ProjectsService`

---

## Phase 4: ProjectServicesModule

### BE-14: Create `apps/backend/src/project-services/project-services.service.ts`
- [ ] `getProjectServices(clerkToken, projectId)` — list all services for a project, ordered by sort_order
- [ ] `getServiceById(clerkToken, projectId, serviceId)` — single service
- [ ] `createService(clerkToken, projectId, data)` — INSERT
- [ ] `updateService(clerkToken, projectId, serviceId, data)` — UPDATE
- [ ] `deleteService(clerkToken, projectId, serviceId)` — soft delete (SET deleted_at)
- [ ] `encryptSecret(clerkToken, projectId, serviceId, field, environment, content, superPassword)` — encrypt & store in env_encrypted or credentials_encrypted JSONB
- [ ] `decryptSecret(clerkToken, projectId, serviceId, field, environment, superPassword)` — fetch & decrypt
- [ ] `batchDecrypt(clerkToken, projectId, superPassword)` — decrypt all services' env+credentials in one PBKDF2 derivation
- [ ] Before encrypting .env, save current version to `env_versions` table (for version history)

### BE-15: Create `apps/backend/src/project-services/project-services.controller.ts`
- [ ] `GET /projects/:pid/services` — list services
- [ ] `GET /projects/:pid/services/:id` — single service
- [ ] `POST /projects/:pid/services` — create
- [ ] `PUT /projects/:pid/services/:id` — update
- [ ] `DELETE /projects/:pid/services/:id` — soft delete
- [ ] `POST /projects/:pid/services/:id/encrypt-secret` — body: `{ field, environment, content, superPassword }`
- [ ] `POST /projects/:pid/services/:id/decrypt-secret` — body: `{ field, environment, superPassword }`
- [ ] `POST /projects/:pid/services/batch-decrypt` — body: `{ superPassword, environments? }`
- [ ] Add 30-second request timeout on encrypt/decrypt endpoints

### BE-16: Create `apps/backend/src/project-services/dto/service.dto.ts`
- [ ] `CreateServiceDto` — name, type?, description?, serverInfo?, sshCommand?, techStack[]?, urls JSONB?
- [ ] `UpdateServiceDto` — all optional
- [ ] `EncryptSecretDto` — field (`env`|`credentials`), environment, content (string), superPassword
- [ ] `DecryptSecretDto` — field, environment, superPassword
- [ ] `BatchDecryptDto` — superPassword, environments? (optional filter)

### BE-17: Create `apps/backend/src/project-services/project-services.module.ts`
- [ ] Import `SupabaseModule`, `WorkspacesModule`, `ProjectsModule`, `VaultModule`
- [ ] Export `ProjectServicesService`

---

## Phase 5: Env Version History (Backend)

### BE-18: Create env version endpoints in `project-services.controller.ts`
- [ ] `GET /projects/:pid/services/:sid/env-versions?environment` — list versions (id, version_number, created_by, created_at)
- [ ] `POST /projects/:pid/services/:sid/env-versions/:versionId/decrypt` — body: `{ superPassword }` — decrypt a specific version
- [ ] `POST /projects/:pid/services/:sid/env-versions/:versionId/restore` — body: `{ superPassword }` — restore a version (copies to current, saves current as new version)

### BE-19: Add env version logic to `project-services.service.ts`
- [ ] `getEnvVersions(clerkToken, serviceId, environment)` — list version metadata
- [ ] `decryptEnvVersion(clerkToken, versionId, superPassword)` — decrypt specific version
- [ ] `restoreEnvVersion(clerkToken, serviceId, versionId, superPassword)` — swap current with version
- [ ] Auto-save current env as version before each encrypt-secret(field='env') call
- [ ] Include `env_versions` in key rotation (change-password must re-encrypt all versions)

---

## Phase 6: Activity Log (Backend)

### BE-20: Create `apps/backend/src/activity/activity.service.ts`
- [ ] `logActivity(clerkToken, projectId, action, targetType, targetId, metadata?)` — INSERT into `project_activity`
- [ ] `getProjectActivity(clerkToken, projectId, limit?, offset?)` — paginated activity list

### BE-21: Create `apps/backend/src/activity/activity.controller.ts`
- [ ] `GET /projects/:pid/activity?limit=20&offset=0` — list project activity

### BE-22: Add activity logging to existing services
- [ ] `ProjectsService` — log `project_created`, `project_updated`, `project_deleted`
- [ ] `ProjectServicesService` — log `service_created`, `service_updated`, `service_deleted`, `env_encrypted`, `env_decrypted`, `env_updated`, `credentials_updated`
- [ ] `VaultService` — log `vault_setup`, `vault_password_changed`
- [ ] Log action + user + timestamp, NEVER log decrypted content

### BE-23: Create `apps/backend/src/activity/activity.module.ts`
- [ ] Import `SupabaseModule`
- [ ] Export `ActivityService` (used by other modules)

---

## Phase 7: Register & Integrate

### BE-24: Update `apps/backend/src/app.module.ts`
- [ ] Add `VaultModule` to imports
- [ ] Add `ProjectsModule` to imports
- [ ] Add `ProjectServicesModule` to imports (named `project-services` folder)
- [ ] Add `ActivityModule` to imports

---

## Phase 8: Backend Tests

### BE-25: CryptoService unit tests — `crypto.service.spec.ts`
- [ ] Test 1: `deriveKey()` returns 32-byte Buffer
- [ ] Test 2: `encrypt()` → `decrypt()` round-trip matches
- [ ] Test 3: `decrypt()` with wrong password throws
- [ ] Test 4: `decrypt()` with tampered ciphertext — auth tag fails
- [ ] Test 5: `decrypt()` with malformed payload (missing iv) throws
- [ ] Test 6: `encrypt()` with empty string works
- [ ] Test 7: `encrypt()` with 100KB input works in reasonable time
- [ ] Test 8: `hashPassword()` → `verifyPassword()` round-trip returns true
- [ ] Test 9: `verifyPassword()` with wrong password returns false
- [ ] Test 10: `generateSalt()` returns non-empty base64 string

### BE-26: VaultController integration tests — `vault.controller.spec.ts`
- [ ] Test 11: `GET /vault/status` — no vault → `{ isConfigured: false }`
- [ ] Test 12: `GET /vault/status` — vault exists → `{ isConfigured: true }`
- [ ] Test 13: `POST /vault/setup` — owner creates vault → 201
- [ ] Test 14: `POST /vault/setup` — non-owner → 403
- [ ] Test 15: `POST /vault/setup` — vault already exists → 409
- [ ] Test 16: `POST /vault/verify` — correct password → `{ valid: true }`
- [ ] Test 17: `POST /vault/verify` — wrong password → `{ valid: false }`
- [ ] Test 18: `POST /vault/change-password` — happy path, all data re-encrypted
- [ ] Test 19: `POST /vault/change-password` — wrong current password → 401

### BE-27: ProjectsController integration tests — `projects.controller.spec.ts`
- [ ] Test 20: `GET /projects` — returns workspace projects
- [ ] Test 21: `GET /projects` — non-member → empty (RLS)
- [ ] Test 22: `POST /projects` — admin creates → 201
- [ ] Test 23: `POST /projects` — non-admin → 403
- [ ] Test 24: `DELETE /projects/:id` — soft delete sets deleted_at
- [ ] Test 25: `GET /projects/:id` — deleted project → 404

### BE-28: ProjectServicesController integration tests — `project-services.controller.spec.ts`
- [ ] Test 26: `POST .../services` — creates service → 201
- [ ] Test 27: `POST .../encrypt-secret` — encrypts .env, stores payload
- [ ] Test 28: `POST .../decrypt-secret` — decrypts .env, returns plaintext
- [ ] Test 29: `POST .../decrypt-secret` — wrong password → error
- [ ] Test 30: `POST .../batch-decrypt` — decrypts all services in one call

### BE-29: E2E test flows
- [ ] Test 31: Full vault cycle — setup → encrypt .env → verify → decrypt → matches
- [ ] Test 32: Password change — old password rejected, new works, data intact
- [ ] Test 33: RLS enforcement — non-workspace user cannot access projects/services

---

## Summary

| Phase | Tasks | Est. (CC) |
|-------|-------|-----------|
| 1A. Auth System | BE-A1 to BE-A10 | ~45 min |
| 1B. Database & Types | BE-1 to BE-4 | ~30 min |
| 2. VaultModule | BE-5 to BE-9 | ~30 min |
| 3. ProjectsModule | BE-10 to BE-13 | ~20 min |
| 4. ProjectServicesModule | BE-14 to BE-17 | ~30 min |
| 5. Env Version History | BE-18 to BE-19 | ~15 min |
| 6. Activity Log | BE-20 to BE-23 | ~15 min |
| 7. Register & Integrate | BE-24 | ~5 min |
| 8. Tests | BE-25 to BE-29 | ~30 min |
| **Total** | **39 tasks** | **~3.75 hours** |
