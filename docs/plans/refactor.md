# Refactor Task List — Strip to Minimal Codebase

> Run ALL tasks in this file BEFORE starting `backend.md` or `frontend.md`.
> Goal: Remove Clerk, GitHub, cursor rules, AI, repositories, webhooks.
> Keep: NestJS skeleton, React skeleton, Supabase connection, UI components, styling, build config.

---

## Phase 1: Remove Feature Dependencies from `package.json`

### REF-1: Remove Clerk packages

- [x] Remove `@clerk/backend` from dependencies
- [x] Remove `@clerk/clerk-react` from dependencies
- [x] Remove `@clerk/types` from dependencies

### REF-2: Remove AI/LLM packages

- [x] Remove `@ai-sdk/groq` from dependencies
- [x] Remove `@ai-sdk/openai` from dependencies
- [x] Remove `@ai-sdk/react` from dependencies
- [x] Remove `ai` from dependencies
- [x] Remove `ai-elements` from dependencies
- [x] Remove `tokenlens` from dependencies
- [x] Remove `streamdown` from dependencies

### REF-3: Remove GitHub packages

- [x] Remove `@octokit/auth-app` from dependencies
- [x] Remove `@octokit/rest` from dependencies

### REF-4: Remove unused UI packages (from removed features)

- [x] Remove `use-stick-to-bottom` (AI chat only)
- [x] Remove `@xyflow/react` (AI canvas only)
- [x] Remove `@dnd-kit/core` (cursor rules drag only)
- [x] Remove `@dnd-kit/utilities` (cursor rules drag only)

### REF-5: Run install

- [x] Run `pnpm install` to update lockfile
- [x] Verify no missing peer deps from removed packages

---

## Phase 2: Delete Backend Feature Modules

### REF-6: Delete backend feature directories

- [x] Delete `apps/backend/src/ai/` (entire directory)
- [x] Delete `apps/backend/src/auth/` (entire directory — Clerk guard + decorators)
- [x] Delete `apps/backend/src/repositories/` (entire directory — repos + cursor-rules + github)
- [x] Delete `apps/backend/src/webhooks/` (entire directory)
- [x] Delete `apps/backend/src/workspaces/` (entire directory)

### REF-7: Rewrite `apps/backend/src/app.module.ts`

Strip to minimal:

```typescript
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { HealthModule } from './health/health.module';
import { SupabaseModule } from './supabase/supabase.module';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      ignoreEnvFile: false,
    }),
    HealthModule,
    SupabaseModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
```

- [x] Remove `AIModule` import
- [x] Remove `RepositoriesModule` import
- [x] Remove `WebhooksModule` import
- [x] Remove `WorkspacesModule` import
- [x] Remove `ClerkAuthGuard` global guard provider
- [x] Remove `Reflector`, `APP_GUARD` imports
- [x] Keep `HealthModule`, `SupabaseModule`, `ConfigModule`

### REF-8: Clean `apps/backend/src/supabase/supabase.service.ts`

- [x] Keep `getClientWithClerkToken()` method (rename later to `getClientWithToken()` — still needed for JWT-based auth)
- [x] Keep `getServiceRoleClient()` if it exists
- [x] Remove any Clerk-specific imports

### REF-9: Verify backend compiles

- [x] Run `pnpm run build:backend` — must succeed with no errors
- [x] Run `pnpm run type-check` — must succeed

---

## Phase 3: Delete Frontend Feature Code

### REF-10: Delete frontend feature pages

- [x] Delete `apps/frontend/src/pages/auth/` (entire directory — login, register, verify, SSO, GitHub callback)
- [x] Delete `apps/frontend/src/pages/dashboard/` (entire directory — layout, sidebar, repositories, settings)
- [x] Delete `apps/frontend/src/pages/cursor/` (entire directory — cursor rules detail)

### REF-11: Delete frontend feature components

- [x] Delete `apps/frontend/src/components/ai-elements/` (entire directory)
- [x] Delete `apps/frontend/src/components/chat/` (entire directory)
- [x] Delete `apps/frontend/src/components/ChatInput.tsx`
- [x] Delete `apps/frontend/src/components/RepoBanner.tsx`
- [x] Delete `apps/frontend/src/components/SocialAuth.tsx`

### REF-12: Delete frontend feature services

- [x] Delete `apps/frontend/src/services/auth/` (entire directory)
- [x] Delete `apps/frontend/src/services/repository/` (entire directory)
- [x] Delete `apps/frontend/src/services/workspace/` (entire directory)
- [x] Delete `apps/frontend/src/services/cursor-rules/` (entire directory)

### REF-13: Delete frontend feature hooks

- [x] Delete `apps/frontend/src/hooks/useAIGenerator.ts`
- [x] Delete `apps/frontend/src/hooks/useAuthProviders.ts`
- [x] Delete `apps/frontend/src/hooks/useCursorRules.ts`
- [x] Delete `apps/frontend/src/hooks/useGitHubAuth.ts`
- [x] Delete `apps/frontend/src/hooks/useLogout.ts`
- [x] Delete `apps/frontend/src/hooks/useRepositories.ts`
- [x] Delete `apps/frontend/src/hooks/useRepositoryService.ts`
- [x] Delete `apps/frontend/src/hooks/useRuleGeneration.ts`
- [x] Delete `apps/frontend/src/hooks/useWorkspace.ts`
- [x] Delete `apps/frontend/src/hooks/useWorkspaceService.ts`

### REF-14: Delete frontend feature stores

- [x] Delete `apps/frontend/src/stores/workspace.ts`

### REF-15: Delete frontend feature types

- [x] Delete `apps/frontend/src/types/ai-messages.ts`
- [x] Delete `apps/frontend/src/types/cursor-rules.ts`
- [x] Delete `apps/frontend/src/types/repository.ts`
- [x] Delete `apps/frontend/src/types/workspace.ts`

### REF-16: Delete frontend feature lib files

- [x] Delete `apps/frontend/src/lib/intent-classification.ts`
- [x] Delete `apps/frontend/src/lib/validations/` (entire directory)

---

## Phase 4: Rewrite Frontend Infrastructure Files

### REF-17: Rewrite `apps/frontend/src/providers/index.tsx`

Remove Clerk and Workspace providers:

```tsx
import { HelmetProvider } from 'react-helmet-async';
import { Outlet } from 'react-router';
import { LocaleProvider } from './LocaleProvider';
import { QueryProvider } from './QueryProvider';
import { ThemeProvider } from './ThemeProvider';

export const Providers = () => {
  return (
    <HelmetProvider>
      <ThemeProvider>
        <QueryProvider>
          <LocaleProvider>
            <Outlet />
          </LocaleProvider>
        </QueryProvider>
      </ThemeProvider>
    </HelmetProvider>
  );
};
```

- [x] Remove `ClerkProvider` import and usage
- [x] Remove `WorkspaceProvider` import and usage
- [x] Delete `apps/frontend/src/providers/ClerkProvider.tsx`
- [x] Delete `apps/frontend/src/providers/WorkspaceProvider.tsx`

### REF-18: Rewrite `apps/frontend/src/router/index.tsx`

Strip to minimal routes:

```tsx
import { createBrowserRouter, createRoutesFromElements, Route } from 'react-router';
import { ErrorPage } from '@frontend/pages/error/page';
import { HomeLayout } from '@frontend/pages/home/layout';
import { HomePage } from '@frontend/pages/home/page';
import { Providers } from '@frontend/providers';

export const routes = createRoutesFromElements(
  <Route element={<Providers />}>
    <Route errorElement={<ErrorPage />}>
      <Route element={<HomeLayout />}>
        <Route path="/" element={<HomePage />} />
      </Route>
    </Route>
  </Route>
);

export const router = createBrowserRouter(routes);
```

- [x] Remove all auth routes (login, register, verify-email, callback)
- [x] Remove all dashboard routes (repositories, settings)
- [x] Remove cursor rules route
- [x] Remove AuthGuard, GuestGuard imports
- [x] Keep: home page, error page

### REF-19: Delete route guards (will be recreated in backend.md/frontend.md)

- [x] Delete `apps/frontend/src/router/guards/AuthGuard.tsx`
- [x] Delete `apps/frontend/src/router/guards/GuestGuard.tsx`

### REF-20: Rewrite `apps/frontend/src/hooks/index.ts`

```typescript
export { useTheme } from './useTheme';
```

- [x] Remove all feature hook exports

### REF-21: Rewrite `apps/frontend/src/types/index.ts`

```typescript
export type * from './database';
```

- [x] Remove feature type exports

### REF-22: Rewrite `apps/frontend/src/lib/api-client.ts`

- [x] Remove `useAuth` import from `@clerk/clerk-react`
- [x] Simplify `useApiClient()` — remove Clerk token injection, use a placeholder `getToken` that returns null (will be replaced by Supabase auth in backend.md/frontend.md)
- [x] Keep `ApiClient` class, `ApiError` class, `ApiResponse` interface — these are infrastructure

### REF-23: Simplify home page sections

- [x] Delete `apps/frontend/src/pages/home/sections/Features.tsx`
- [x] Delete `apps/frontend/src/pages/home/sections/Statistics.tsx`
- [x] Delete `apps/frontend/src/pages/home/sections/Template.tsx`
- [x] Delete `apps/frontend/src/pages/home/sections/FAQ.tsx`
- [x] Rewrite `apps/frontend/src/pages/home/page.tsx` — keep only Hero section (simplified)
- [x] Rewrite `apps/frontend/src/pages/home/sections/Hero.tsx` — generic "Project Management" hero, remove cursor-rules marketing
- [x] Rewrite `apps/frontend/src/pages/home/components/Header.tsx` — remove Clerk SignInButton, keep logo + nav structure

---

## Phase 5: Delete Feature Supabase Migrations

### REF-24: Delete feature migrations

- [x] Delete `supabase/migrations/002_create_repositories.sql`
- [x] Delete `supabase/migrations/006_enable_git_rls.sql`
- [x] Delete `supabase/migrations/007_add_github_app_installation_fields.sql`
- [x] Delete `supabase/migrations/008_create_cursor_rules.sql`
- [x] Delete `supabase/migrations/009_add_rule_versions_and_snapshots.sql`
- [x] Delete `supabase/migrations/010_add_cursor_rules_apply_mode.sql`
- [x] Delete `supabase/migrations/011_add_ai_model_settings.sql`

### REF-25: Keep infrastructure migrations (verify they work standalone)

- [x] Keep `000_create_users.sql` — users table
- [x] Keep `001_create_workspaces.sql` — workspaces + workspace_members
- [x] Keep `003_enable_clerk_rls.sql` — RLS setup (uses `auth.jwt()->>'sub'` — keep as-is, works with Supabase JWT too)
- [x] Keep `004_fix_workspace_members_rls.sql` — RLS fix
- [x] Keep `005_fix_circular_rls_with_security_definer.sql` — SECURITY DEFINER helpers
- [x] Run `supabase db reset` to verify migrations apply cleanly after deletions

---

## Phase 6: Clean Shared Types

### REF-26: Rewrite `libs/shared-types/src/index.ts`

Keep only infrastructure types:

```typescript
// API Response Wrappers
export interface ApiResponse<T> {
  data: T;
  message?: string;
  error?: string;
}

export interface PaginationParams {
  page: number;
  limit: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export interface BaseEntity {
  id: string | number;
  createdAt: Date;
  updatedAt: Date;
}
```

- [x] Remove `GitProvider` enum (GitHub feature)
- [x] Remove `RULE_TYPES` enum (cursor rules feature)
- [x] Remove `ApplyMode` type (cursor rules feature)
- [x] Remove `Database` type with users table definition (will be recreated for new schema)
- [x] Remove `User`, `UserInsert`, `UserUpdate` types
- [x] Remove `Tables`, `Inserts`, `Updates` helper types
- [x] Keep `ApiResponse`, `PaginationParams`, `PaginatedResponse`, `BaseEntity`

---

## Phase 7: Clean Environment Config

### REF-27: Update `env.example`

- [x] Remove `CLERK_SECRET_KEY`
- [x] Remove `CLERK_PUBLISHABLE_KEY`
- [x] Remove `VITE_CLERK_PUBLISHABLE_KEY`
- [x] Remove `GITHUB_APP_ID`
- [x] Remove `GITHUB_APP_PRIVATE_KEY`
- [x] Remove `GITHUB_APP_CLIENT_ID`
- [x] Remove `GITHUB_APP_CLIENT_SECRET`
- [x] Remove `GITHUB_WEBHOOK_SECRET`
- [x] Remove `GROQ_API_KEY`
- [x] Remove `OPENAI_API_KEY`
- [x] Remove any other feature-specific env vars
- [x] Keep: `PORT`, `FRONTEND_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `VITE_API_URL`, `VITE_SUPABASE_URL`
- [x] Add: `JWT_SECRET` (for signing custom auth tokens)
- [x] Add: `JWT_EXPIRES_IN=7d` (token expiry)

### REF-28: Update `apps/frontend/src/lib/constants.ts`

- [x] Remove any Clerk-related constants
- [x] Remove any GitHub-related constants
- [x] Keep: `API_BASE_URL` and other infrastructure constants

---

## Phase 8: Update Documentation

### REF-29: Update `CLAUDE.md`

- [x] Remove references to Clerk auth
- [x] Remove references to GitHub integration
- [x] Remove references to cursor rules, AI generation
- [x] Update architecture section: "Backend has HealthModule + SupabaseModule only"
- [x] Update frontend section: "Minimal shell with home page and UI component library"
- [x] Note: "Auth is custom username/password with JWT — see backend.md Phase 1A and frontend.md Phase 0"

### REF-30: Update `README.md`

- [x] Simplify description — "Dimori Project Management System"
- [x] Remove Clerk setup instructions
- [x] Remove GitHub app setup
- [x] Remove AI model setup
- [x] Keep: Supabase setup, build commands, Docker commands

---

## Phase 9: Verify Clean Build

### REF-31: Backend verification

- [x] `pnpm run build:backend` — compiles with zero errors
- [x] `pnpm run type-check` — no type errors
- [x] `pnpm run lint` — no lint errors (or only pre-existing ones)

### REF-32: Frontend verification

- [x] `pnpm run build:frontend` — compiles with zero errors
- [x] `pnpm run type-check` — no type errors
- [x] `pnpm run dev:frontend` — home page loads, no console errors

### REF-33: Database verification

- [x] `supabase db reset` — all remaining migrations apply cleanly
- [x] `supabase status` — Supabase running
- [x] Check Studio: only `users`, `workspaces`, `workspace_members` tables exist

---

## What Remains After Refactor (Minimal Codebase)

### Backend (`apps/backend/src/`)

```
app.module.ts          — ConfigModule + HealthModule + SupabaseModule
app.controller.ts      — root controller
app.service.ts         — root service
main.ts                — NestJS bootstrap
health/                — health check endpoints
supabase/              — Supabase client service
```

### Frontend (`apps/frontend/src/`)

```
App.tsx                — RouterProvider
main.tsx               — Vite entry
router/index.tsx       — / (home) + /error only
providers/             — Theme, Query, Locale, Helmet (no Clerk, no Workspace)
pages/home/            — simplified landing page
pages/error/           — error page
components/            — ALL UI primitives kept (Button, Dialog, Badge, Input, etc.)
components/ui/         — ALL shadcn/ui primitives kept
hooks/useTheme.ts      — theme hook only
lib/api-client.ts      — ApiClient class (auth token injection as placeholder)
lib/constants.ts       — API_BASE_URL
lib/utils.ts           — cn() utility
lib/lingui.ts          — i18n setup
lib/seo.ts             — SEO utils
lib/useLocalStorage.ts — localStorage hook
styles/                — ALL CSS kept
types/database.ts      — database types (empty, to be filled)
locales/               — i18n catalogs
```

### Database

```
000_create_users.sql
001_create_workspaces.sql
003_enable_clerk_rls.sql     (works with any JWT — auth.jwt()->>'sub')
004_fix_workspace_members_rls.sql
005_fix_circular_rls_with_security_definer.sql
```

### Shared Types

```
libs/shared-types/src/index.ts  — ApiResponse, PaginationParams, BaseEntity only
```

---

## Summary

| Phase                        | Tasks            | Est. (CC)      |
| ---------------------------- | ---------------- | -------------- |
| 1. Remove packages           | REF-1 to REF-5   | ~5 min         |
| 2. Delete backend features   | REF-6 to REF-9   | ~10 min        |
| 3. Delete frontend features  | REF-10 to REF-16 | ~10 min        |
| 4. Rewrite frontend infra    | REF-17 to REF-23 | ~20 min        |
| 5. Delete feature migrations | REF-24 to REF-25 | ~5 min         |
| 6. Clean shared types        | REF-26           | ~5 min         |
| 7. Clean env config          | REF-27 to REF-28 | ~5 min         |
| 8. Update docs               | REF-29 to REF-30 | ~10 min        |
| 9. Verify clean build        | REF-31 to REF-33 | ~10 min        |
| **Total**                    | **33 tasks**     | **~1.5 hours** |

> After completing this refactor, proceed to `backend.md` Phase 1 (database + shared types).
