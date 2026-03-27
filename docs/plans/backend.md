# Backend Task List — Project Management System

> Source: `docs/plans/project-management-system.md`
> Prerequisites: Complete ALL tasks in `refactor.md` first.
> Starting codebase: Minimal shell with HealthModule + SupabaseModule only.

---

## Phase 1A: Auth System (Custom Username/Password + JWT)

> This phase must be completed FIRST — all other modules depend on the auth guard.

### BE-A1: Create migration `001_create_auth_users.sql`

> Note: After refactor, the clean migration (`000_clean_foundation.sql` from RBUG-1) creates workspaces + workspace_members. This migration adds the users table that workspaces reference.

- [x] Create `users` table:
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
- [x] Create index: username (unique)
- [x] Create `BEFORE UPDATE` trigger using `update_updated_at_column()`
- [x] Enable RLS: users can SELECT their own row, no public access to password_hash
- [x] Update `workspaces.owner_id` and `workspace_members.user_id` to reference `users.id` (UUID, not TEXT)
  - This is a schema change from the Clerk approach (TEXT Clerk IDs) to UUID user IDs
  - Update RLS policies: `auth.jwt()->>'sub'` still works — our JWT will have `sub` = user UUID

### BE-A2: Add auth types to `libs/shared-types/src/index.ts`

- [x] `LoginRequest` — `{ username: string, password: string }`
- [x] `RegisterRequest` — `{ username: string, password: string, displayName?: string }`
- [x] `AuthResponse` — `{ accessToken: string, user: UserProfile }`
- [x] `UserProfile` — `{ id: string, username: string, displayName?: string }`

### BE-A3: Create `apps/backend/src/auth/auth.module.ts`

- [x] Import `SupabaseModule`
- [x] Providers: `AuthService`, `JwtAuthGuard`
- [x] Controllers: `AuthController`
- [x] Export: `AuthService`

### BE-A4: Create `apps/backend/src/auth/auth.service.ts`

- [x] `register(data: RegisterRequest)` — validate unique username, bcrypt hash password, INSERT into users, return JWT + user profile
- [x] `login(data: LoginRequest)` — find by username, bcrypt verify password, update last_login_at, return JWT + user profile
- [x] `getProfile(userId: string)` — fetch user by ID, return profile (no password_hash)
- [x] `updateProfile(userId: string, data)` — update display_name
- [x] `changePassword(userId: string, currentPassword: string, newPassword: string)` — verify current, hash new, update
- [x] `generateJwt(user)` — sign JWT with `{ sub: user.id, username: user.username }` using `JWT_SECRET` from env
- [x] `validateToken(token: string)` — verify JWT signature, return payload
- [x] Use `getServiceRoleClient()` for register/login (user not authenticated yet)
- [x] Use `getClientWithToken()` for profile operations (user authenticated)
- [x] **JWT secret**: Must match Supabase's JWT secret so RLS `auth.jwt()->>'sub'` works with our tokens

### BE-A5: Create `apps/backend/src/auth/auth.controller.ts`

- [x] `POST /auth/register` — body: `{ username, password, displayName? }` — public (no guard)
- [x] `POST /auth/login` — body: `{ username, password }` — public (no guard)
- [x] `GET /auth/profile` — returns current user profile (guarded)
- [x] `PUT /auth/profile` — update profile (guarded)
- [x] `POST /auth/change-password` — body: `{ currentPassword, newPassword }` (guarded)
- [x] Mark register + login with `@Public()` decorator

### BE-A6: Create `apps/backend/src/auth/jwt-auth.guard.ts`

- [x] Implement `CanActivate` — extract `Bearer <token>` from Authorization header
- [x] Verify JWT using `jsonwebtoken` or Node.js `crypto`
- [x] Attach `request.userId` (from `sub` claim) and `request.user` to request
- [x] Skip for routes marked `@Public()` (use `Reflector` + `SetMetadata`)
- [x] Return 401 Unauthorized if token missing/invalid/expired

### BE-A7: Create `apps/backend/src/auth/decorators/`

- [x] `public.decorator.ts` — `@Public()` marks route as no-auth-required (reuse pattern from old Clerk code)
- [x] `current-user.decorator.ts` — `@CurrentUser()` extracts user ID from request
- [x] `auth-token.decorator.ts` — `@AuthToken()` extracts raw JWT token from request (needed for Supabase client calls)

### BE-A8: Create `apps/backend/src/auth/dto/auth.dto.ts`

- [x] `RegisterDto` — username (3-30 chars, alphanumeric+underscore), password (min 8 chars), displayName (optional)
- [x] `LoginDto` — username (required), password (required)
- [x] `UpdateProfileDto` — displayName?
- [x] `ChangePasswordDto` — currentPassword, newPassword (min 8 chars)
- [x] Use `class-validator` decorators

### BE-A9: Register AuthModule + global guard in `app.module.ts`

- [x] Add `AuthModule` to imports
- [x] Add global `JwtAuthGuard` via `APP_GUARD` provider (same pattern as old Clerk guard)
- [x] Install `jsonwebtoken` + `@types/jsonwebtoken` packages (or use Node.js crypto for JWT)
- [x] Install `bcrypt` + `@types/bcrypt` packages

### BE-A10: Auth integration tests — `auth.controller.spec.ts`

- [x] Test: `POST /auth/register` — creates user, returns token + profile
- [x] Test: `POST /auth/register` — duplicate username → 409 Conflict
- [x] Test: `POST /auth/register` — weak password → 400
- [x] Test: `POST /auth/login` — correct credentials → token + profile
- [x] Test: `POST /auth/login` — wrong password → 401
- [x] Test: `POST /auth/login` — nonexistent username → 401
- [x] Test: `GET /auth/profile` — valid token → user profile
- [x] Test: `GET /auth/profile` — no token → 401
- [x] Test: `GET /auth/profile` — expired token → 401
- [x] Test: `POST /auth/change-password` — wrong current → 401
- [x] Test: `POST /auth/change-password` — success → can login with new password

---

## Phase 1B: Database & Shared Types

### BE-1: Create migration `012_create_project_management.sql`

- [x] Create `project_status` enum (`ACTIVE`, `ARCHIVED`, `ON_HOLD`)
- [x] Create `service_type` enum (`BACKEND`, `FRONTEND`, `WORKER`, `DATABASE`, `CACHE`, `QUEUE`, `GATEWAY`, `OTHER`)
- [x] Create `projects` table (id, workspace_id FK, name, description, status, created_by, timestamps, deleted_at)
- [x] Create `project_services` table (id, project_id FK, name, type, description, server_info, ssh_command, tech_stack[], urls JSONB, env_encrypted JSONB, credentials_encrypted JSONB, sort_order, key_version, env_encrypted_v2, credentials_encrypted_v2, deleted_at, timestamps)
- [x] Create `workspace_vault` table (workspace_id PK FK, password_hash, password_salt, created_by, timestamps)
- [x] Create `private.can_access_project(user_id, project_id)` SECURITY DEFINER function (resolves workspace via projects table)
- [x] Create `private.can_admin_project(user_id, project_id)` SECURITY DEFINER function
- [x] Create `private.rotate_vault_key(workspace_id, new_hash, new_salt)` RPC function (atomic key rotation transaction)
- [x] Enable RLS on `projects` — members SELECT (non-deleted), admins INSERT/UPDATE/DELETE
- [x] Enable RLS on `project_services` — uses `can_access_project` / `can_admin_project`
- [x] Enable RLS on `workspace_vault` — owner-only SELECT/INSERT/UPDATE
- [x] Create indexes: projects(workspace_id, status, deleted_at partial), project_services(project_id, type)
- [x] Create `BEFORE UPDATE` triggers on all 3 tables using `update_updated_at_column()`
- [x] Grant EXECUTE on new private functions to `authenticated` role

### BE-2: Create migration `013_create_env_versions.sql`

- [x] Create `env_versions` table (id, service_id FK, environment TEXT, version_number INT, encrypted_content JSONB, created_by TEXT, created_at)
- [x] Unique constraint: (service_id, environment, version_number)
- [x] Enable RLS — reuse `can_access_project` through service→project join
- [x] Create index on service_id

### BE-3: Create migration `014_create_project_activity.sql`

- [x] Create `project_activity` table (id, project_id FK, user_id TEXT, action TEXT, target_type TEXT, target_id UUID, metadata JSONB, created_at)
- [x] Enable RLS — workspace members can view their workspace's project activity
- [x] Create indexes: project_id, created_at DESC

### BE-4: Add shared types to `libs/shared-types/src/index.ts`

- [x] Add `ProjectStatus` const + `ProjectStatusType` type
- [x] Add `ServiceType` const + `ServiceTypeValue` type
- [x] Add `Environment` const + `EnvironmentType` type
- [x] Add `EncryptedPayload` interface (`ciphertext`, `iv`, `salt` — all base64 strings)
- [x] Add `ServiceUrls` interface (`local?`, `dev?`, `production?`)
- [x] Add `EncryptedEnvMap` type (partial record of EnvironmentType → EncryptedPayload)
- [x] Add `VaultStatus` interface (`isConfigured`, `workspaceId`)
- [x] Add `CredentialsPayload` interface (`logins: [{ service, username, password, url? }]`)

---

## Phase 2: VaultModule

### BE-5: Create `apps/backend/src/vault/crypto.service.ts`

- [x] `deriveKey(password, salt)` — PBKDF2, 600,000 iterations, SHA-512, 32-byte output
- [x] `encrypt(plaintext, password)` — random 12-byte IV, AES-256-GCM, append 16-byte auth tag, return `{ ciphertext, iv, salt }` as base64
- [x] `decrypt(payload, password)` — extract auth tag, derive key from salt, AES-256-GCM decrypt
- [x] `hashPassword(password)` — bcrypt hash
- [x] `verifyPassword(password, hash)` — bcrypt compare
- [x] `generateSalt()` — 32 random bytes, base64 encoded
- [x] All using Node.js `crypto` module (no external deps)

### BE-6: Create `apps/backend/src/vault/vault.service.ts`

- [x] `getVaultConfig(clerkToken, workspaceId)` — fetch from `workspace_vault`, return row or null
- [x] `getVaultStatus(clerkToken, workspaceId)` — return `{ isConfigured: true/false }` (no hash/salt exposed)
- [x] `setupVault(clerkToken, workspaceId, superPassword)` — generate salt, hash password, insert into `workspace_vault`
- [x] `verifyPassword(clerkToken, workspaceId, superPassword)` — fetch vault, bcrypt verify, return `{ valid, salt }`
- [x] `changePassword(clerkToken, workspaceId, currentPassword, newPassword)` — verify current, re-encrypt all data, call `private.rotate_vault_key` RPC
- [x] Must use `getClientWithToken()` (NOT service role client)

### BE-7: Create `apps/backend/src/vault/vault.controller.ts`

- [x] `GET /vault/status?workspaceId` — return `{ isConfigured, workspaceId }`
- [x] `POST /vault/setup` — body: `{ workspaceId, superPassword }` — owner-only
- [x] `POST /vault/verify` — body: `{ workspaceId, superPassword }` — return `{ valid, salt }`
- [x] `POST /vault/change-password` — body: `{ workspaceId, currentPassword, newPassword }`
- [x] Add 30-second request timeout on change-password endpoint

### BE-8: Create `apps/backend/src/vault/dto/vault.dto.ts`

- [x] `SetupVaultDto` — workspaceId (string, required), superPassword (string, required, min 8 chars)
- [x] `VerifyVaultDto` — workspaceId, superPassword
- [x] `ChangePasswordDto` — workspaceId, currentPassword, newPassword
- [x] Use `class-validator` decorators

### BE-9: Create `apps/backend/src/vault/vault.module.ts`

- [x] Import `SupabaseModule`, `WorkspacesModule`
- [x] Providers: `VaultService`, `CryptoService`
- [x] Controllers: `VaultController`
- [x] Export: `VaultService`, `CryptoService`

---

## Phase 3: ProjectsModule

### BE-10: Create `apps/backend/src/projects/projects.service.ts`

- [x] `getWorkspaceProjects(clerkToken, workspaceId)` — SELECT with services count, filter non-deleted
- [x] `getProjectById(clerkToken, projectId)` — single project with services count
- [x] `createProject(clerkToken, data)` — INSERT into `projects`
- [x] `updateProject(clerkToken, projectId, data)` — UPDATE name, description, status
- [x] `deleteProject(clerkToken, projectId)` — soft delete (SET deleted_at), cascade soft-delete services
- [x] Use `getClientWithToken()` for all queries

### BE-11: Create `apps/backend/src/projects/projects.controller.ts`

- [x] `GET /projects?workspaceId` — list projects for workspace
- [x] `GET /projects/:id` — single project with services count
- [x] `POST /projects` — body: `{ workspaceId, name, description? }`
- [x] `PUT /projects/:id` — body: `{ name?, description?, status? }`
- [x] `DELETE /projects/:id` — soft delete
- [x] All use `@AuthToken()` decorator

### BE-12: Create `apps/backend/src/projects/dto/project.dto.ts`

- [x] `CreateProjectDto` — workspaceId, name (required), description (optional)
- [x] `UpdateProjectDto` — name?, description?, status?

### BE-13: Create `apps/backend/src/projects/projects.module.ts`

- [x] Import `SupabaseModule`, `WorkspacesModule`
- [x] Export `ProjectsService`

---

## Phase 4: ProjectServicesModule

### BE-14: Create `apps/backend/src/project-services/project-services.service.ts`

- [x] `getProjectServices(clerkToken, projectId)` — list all services for a project, ordered by sort_order
- [x] `getServiceById(clerkToken, projectId, serviceId)` — single service
- [x] `createService(clerkToken, projectId, data)` — INSERT
- [x] `updateService(clerkToken, projectId, serviceId, data)` — UPDATE
- [x] `deleteService(clerkToken, projectId, serviceId)` — soft delete (SET deleted_at)
- [x] `encryptSecret(clerkToken, projectId, serviceId, field, environment, content, superPassword)` — encrypt & store in env_encrypted or credentials_encrypted JSONB
- [x] `decryptSecret(clerkToken, projectId, serviceId, field, environment, superPassword)` — fetch & decrypt
- [x] `batchDecrypt(clerkToken, projectId, superPassword)` — decrypt all services' env+credentials in one PBKDF2 derivation
- [x] Before encrypting .env, save current version to `env_versions` table (for version history)

### BE-15: Create `apps/backend/src/project-services/project-services.controller.ts`

- [x] `GET /projects/:pid/services` — list services
- [x] `GET /projects/:pid/services/:id` — single service
- [x] `POST /projects/:pid/services` — create
- [x] `PUT /projects/:pid/services/:id` — update
- [x] `DELETE /projects/:pid/services/:id` — soft delete
- [x] `POST /projects/:pid/services/:id/encrypt-secret` — body: `{ field, environment, content, superPassword }`
- [x] `POST /projects/:pid/services/:id/decrypt-secret` — body: `{ field, environment, superPassword }`
- [x] `POST /projects/:pid/services/batch-decrypt` — body: `{ superPassword, environments? }`
- [x] Add 30-second request timeout on encrypt/decrypt endpoints

### BE-16: Create `apps/backend/src/project-services/dto/service.dto.ts`

- [x] `CreateServiceDto` — name, type?, description?, serverInfo?, sshCommand?, techStack[]?, urls JSONB?
- [x] `UpdateServiceDto` — all optional
- [x] `EncryptSecretDto` — field (`env`|`credentials`), environment, content (string), superPassword
- [x] `DecryptSecretDto` — field, environment, superPassword
- [x] `BatchDecryptDto` — superPassword, environments? (optional filter)

### BE-17: Create `apps/backend/src/project-services/project-services.module.ts`

- [x] Import `SupabaseModule`, `WorkspacesModule`, `ProjectsModule`, `VaultModule`
- [x] Export `ProjectServicesService`

---

## Phase 5: Env Version History (Backend)

### BE-18: Create env version endpoints in `project-services.controller.ts`

- [x] `GET /projects/:pid/services/:sid/env-versions?environment` — list versions (id, version_number, created_by, created_at)
- [x] `POST /projects/:pid/services/:sid/env-versions/:versionId/decrypt` — body: `{ superPassword }` — decrypt a specific version
- [x] `POST /projects/:pid/services/:sid/env-versions/:versionId/restore` — body: `{ superPassword }` — restore a version (copies to current, saves current as new version)

### BE-19: Add env version logic to `project-services.service.ts`

- [x] `getEnvVersions(clerkToken, serviceId, environment)` — list version metadata
- [x] `decryptEnvVersion(clerkToken, versionId, superPassword)` — decrypt specific version
- [x] `restoreEnvVersion(clerkToken, serviceId, versionId, superPassword)` — swap current with version
- [x] Auto-save current env as version before each encrypt-secret(field='env') call
- [x] Include `env_versions` in key rotation (change-password must re-encrypt all versions)

---

## Phase 6: Activity Log (Backend)

### BE-20: Create `apps/backend/src/activity/activity.service.ts`

- [x] `logActivity(clerkToken, projectId, action, targetType, targetId, metadata?)` — INSERT into `project_activity`
- [x] `getProjectActivity(clerkToken, projectId, limit?, offset?)` — paginated activity list

### BE-21: Create `apps/backend/src/activity/activity.controller.ts`

- [x] `GET /projects/:pid/activity?limit=20&offset=0` — list project activity

### BE-22: Add activity logging to existing services

- [x] `ProjectsService` — log `project_created`, `project_updated`, `project_deleted`
- [x] `ProjectServicesService` — log `service_created`, `service_updated`, `service_deleted`, `env_encrypted`, `env_decrypted`, `env_updated`, `credentials_updated`
- [x] `VaultService` — log `vault_setup`, `vault_password_changed`
- [x] Log action + user + timestamp, NEVER log decrypted content

### BE-23: Create `apps/backend/src/activity/activity.module.ts`

- [x] Import `SupabaseModule`
- [x] Export `ActivityService` (used by other modules)

---

## Phase 7: Register & Integrate

### BE-24: Update `apps/backend/src/app.module.ts`

- [x] Add `VaultModule` to imports
- [x] Add `ProjectsModule` to imports
- [x] Add `ProjectServicesModule` to imports (named `project-services` folder)
- [x] Add `ActivityModule` to imports

---

## Phase 8: Backend Tests

### BE-25: CryptoService unit tests — `crypto.service.spec.ts`

- [x] Test 1: `deriveKey()` returns 32-byte Buffer
- [x] Test 2: `encrypt()` → `decrypt()` round-trip matches
- [x] Test 3: `decrypt()` with wrong password throws
- [x] Test 4: `decrypt()` with tampered ciphertext — auth tag fails
- [x] Test 5: `decrypt()` with malformed payload (missing iv) throws
- [x] Test 6: `encrypt()` with empty string works
- [x] Test 7: `encrypt()` with 100KB input works in reasonable time
- [x] Test 8: `hashPassword()` → `verifyPassword()` round-trip returns true
- [x] Test 9: `verifyPassword()` with wrong password returns false
- [x] Test 10: `generateSalt()` returns non-empty base64 string

### BE-26: VaultController integration tests — `vault.controller.spec.ts`

- [x] Test 11: `GET /vault/status` — no vault → `{ isConfigured: false }`
- [x] Test 12: `GET /vault/status` — vault exists → `{ isConfigured: true }`
- [x] Test 13: `POST /vault/setup` — owner creates vault → 201
- [x] Test 14: `POST /vault/setup` — non-owner → 403
- [x] Test 15: `POST /vault/setup` — vault already exists → 409
- [x] Test 16: `POST /vault/verify` — correct password → `{ valid: true }`
- [x] Test 17: `POST /vault/verify` — wrong password → `{ valid: false }`
- [x] Test 18: `POST /vault/change-password` — happy path, all data re-encrypted
- [x] Test 19: `POST /vault/change-password` — wrong current password → 401

### BE-27: ProjectsController integration tests — `projects.controller.spec.ts`

- [x] Test 20: `GET /projects` — returns workspace projects
- [x] Test 21: `GET /projects` — non-member → empty (RLS)
- [x] Test 22: `POST /projects` — admin creates → 201
- [x] Test 23: `POST /projects` — non-admin → 403
- [x] Test 24: `DELETE /projects/:id` — soft delete sets deleted_at
- [x] Test 25: `GET /projects/:id` — deleted project → 404

### BE-28: ProjectServicesController integration tests — `project-services.controller.spec.ts`

- [x] Test 26: `POST .../services` — creates service → 201
- [x] Test 27: `POST .../encrypt-secret` — encrypts .env, stores payload
- [x] Test 28: `POST .../decrypt-secret` — decrypts .env, returns plaintext
- [x] Test 29: `POST .../decrypt-secret` — wrong password → error
- [x] Test 30: `POST .../batch-decrypt` — decrypts all services in one call

### BE-29: E2E test flows

- [x] Test 31: Full vault cycle — setup → encrypt .env → verify → decrypt → matches
- [x] Test 32: Password change — old password rejected, new works, data intact
- [x] Test 33: RLS enforcement — non-workspace user cannot access projects/services

---

## Summary

| Phase                    | Tasks           | Est. (CC)       |
| ------------------------ | --------------- | --------------- |
| 1A. Auth System          | BE-A1 to BE-A10 | ~45 min         |
| 1B. Database & Types     | BE-1 to BE-4    | ~30 min         |
| 2. VaultModule           | BE-5 to BE-9    | ~30 min         |
| 3. ProjectsModule        | BE-10 to BE-13  | ~20 min         |
| 4. ProjectServicesModule | BE-14 to BE-17  | ~30 min         |
| 5. Env Version History   | BE-18 to BE-19  | ~15 min         |
| 6. Activity Log          | BE-20 to BE-23  | ~15 min         |
| 7. Register & Integrate  | BE-24           | ~5 min          |
| 8. Tests                 | BE-25 to BE-29  | ~30 min         |
| **Total**                | **39 tasks**    | **~3.75 hours** |
