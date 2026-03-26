# Refactor Task List — Strip to Minimal Codebase

> Run ALL tasks in this file BEFORE starting `backend.md` or `frontend.md`.
> Goal: Remove Clerk, GitHub, cursor rules, AI, repositories, webhooks.
> Keep: NestJS skeleton, React skeleton, Supabase connection, UI components, styling, build config.

---

## Phase 1: Remove Feature Dependencies from `package.json`

### REF-1: Remove Clerk packages
- [ ] Remove `@clerk/backend` from dependencies
- [ ] Remove `@clerk/clerk-react` from dependencies
- [ ] Remove `@clerk/types` from dependencies

### REF-2: Remove AI/LLM packages
- [ ] Remove `@ai-sdk/groq` from dependencies
- [ ] Remove `@ai-sdk/openai` from dependencies
- [ ] Remove `@ai-sdk/react` from dependencies
- [ ] Remove `ai` from dependencies
- [ ] Remove `ai-elements` from dependencies
- [ ] Remove `tokenlens` from dependencies
- [ ] Remove `streamdown` from dependencies

### REF-3: Remove GitHub packages
- [ ] Remove `@octokit/auth-app` from dependencies
- [ ] Remove `@octokit/rest` from dependencies

### REF-4: Remove unused UI packages (from removed features)
- [ ] Remove `use-stick-to-bottom` (AI chat only)
- [ ] Remove `@xyflow/react` (AI canvas only)
- [ ] Remove `@dnd-kit/core` (cursor rules drag only)
- [ ] Remove `@dnd-kit/utilities` (cursor rules drag only)

### REF-5: Run install
- [ ] Run `pnpm install` to update lockfile
- [ ] Verify no missing peer deps from removed packages

---

## Phase 2: Delete Backend Feature Modules

### REF-6: Delete backend feature directories
- [ ] Delete `apps/backend/src/ai/` (entire directory)
- [ ] Delete `apps/backend/src/auth/` (entire directory — Clerk guard + decorators)
- [ ] Delete `apps/backend/src/repositories/` (entire directory — repos + cursor-rules + github)
- [ ] Delete `apps/backend/src/webhooks/` (entire directory)
- [ ] Delete `apps/backend/src/workspaces/` (entire directory)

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
- [ ] Remove `AIModule` import
- [ ] Remove `RepositoriesModule` import
- [ ] Remove `WebhooksModule` import
- [ ] Remove `WorkspacesModule` import
- [ ] Remove `ClerkAuthGuard` global guard provider
- [ ] Remove `Reflector`, `APP_GUARD` imports
- [ ] Keep `HealthModule`, `SupabaseModule`, `ConfigModule`

### REF-8: Clean `apps/backend/src/supabase/supabase.service.ts`
- [ ] Keep `getClientWithClerkToken()` method (rename later to `getClientWithToken()` — still needed for JWT-based auth)
- [ ] Keep `getServiceRoleClient()` if it exists
- [ ] Remove any Clerk-specific imports

### REF-9: Verify backend compiles
- [ ] Run `pnpm run build:backend` — must succeed with no errors
- [ ] Run `pnpm run type-check` — must succeed

---

## Phase 3: Delete Frontend Feature Code

### REF-10: Delete frontend feature pages
- [ ] Delete `apps/frontend/src/pages/auth/` (entire directory — login, register, verify, SSO, GitHub callback)
- [ ] Delete `apps/frontend/src/pages/dashboard/` (entire directory — layout, sidebar, repositories, settings)
- [ ] Delete `apps/frontend/src/pages/cursor/` (entire directory — cursor rules detail)

### REF-11: Delete frontend feature components
- [ ] Delete `apps/frontend/src/components/ai-elements/` (entire directory)
- [ ] Delete `apps/frontend/src/components/chat/` (entire directory)
- [ ] Delete `apps/frontend/src/components/ChatInput.tsx`
- [ ] Delete `apps/frontend/src/components/RepoBanner.tsx`
- [ ] Delete `apps/frontend/src/components/SocialAuth.tsx`

### REF-12: Delete frontend feature services
- [ ] Delete `apps/frontend/src/services/auth/` (entire directory)
- [ ] Delete `apps/frontend/src/services/repository/` (entire directory)
- [ ] Delete `apps/frontend/src/services/workspace/` (entire directory)
- [ ] Delete `apps/frontend/src/services/cursor-rules/` (entire directory)

### REF-13: Delete frontend feature hooks
- [ ] Delete `apps/frontend/src/hooks/useAIGenerator.ts`
- [ ] Delete `apps/frontend/src/hooks/useAuthProviders.ts`
- [ ] Delete `apps/frontend/src/hooks/useCursorRules.ts`
- [ ] Delete `apps/frontend/src/hooks/useGitHubAuth.ts`
- [ ] Delete `apps/frontend/src/hooks/useLogout.ts`
- [ ] Delete `apps/frontend/src/hooks/useRepositories.ts`
- [ ] Delete `apps/frontend/src/hooks/useRepositoryService.ts`
- [ ] Delete `apps/frontend/src/hooks/useRuleGeneration.ts`
- [ ] Delete `apps/frontend/src/hooks/useWorkspace.ts`
- [ ] Delete `apps/frontend/src/hooks/useWorkspaceService.ts`

### REF-14: Delete frontend feature stores
- [ ] Delete `apps/frontend/src/stores/workspace.ts`

### REF-15: Delete frontend feature types
- [ ] Delete `apps/frontend/src/types/ai-messages.ts`
- [ ] Delete `apps/frontend/src/types/cursor-rules.ts`
- [ ] Delete `apps/frontend/src/types/repository.ts`
- [ ] Delete `apps/frontend/src/types/workspace.ts`

### REF-16: Delete frontend feature lib files
- [ ] Delete `apps/frontend/src/lib/intent-classification.ts`
- [ ] Delete `apps/frontend/src/lib/validations/` (entire directory)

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
- [ ] Remove `ClerkProvider` import and usage
- [ ] Remove `WorkspaceProvider` import and usage
- [ ] Delete `apps/frontend/src/providers/ClerkProvider.tsx`
- [ ] Delete `apps/frontend/src/providers/WorkspaceProvider.tsx`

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
- [ ] Remove all auth routes (login, register, verify-email, callback)
- [ ] Remove all dashboard routes (repositories, settings)
- [ ] Remove cursor rules route
- [ ] Remove AuthGuard, GuestGuard imports
- [ ] Keep: home page, error page

### REF-19: Delete route guards (will be recreated in backend.md/frontend.md)
- [ ] Delete `apps/frontend/src/router/guards/AuthGuard.tsx`
- [ ] Delete `apps/frontend/src/router/guards/GuestGuard.tsx`

### REF-20: Rewrite `apps/frontend/src/hooks/index.ts`
```typescript
export { useTheme } from './useTheme';
```
- [ ] Remove all feature hook exports

### REF-21: Rewrite `apps/frontend/src/types/index.ts`
```typescript
export type * from './database';
```
- [ ] Remove feature type exports

### REF-22: Rewrite `apps/frontend/src/lib/api-client.ts`
- [ ] Remove `useAuth` import from `@clerk/clerk-react`
- [ ] Simplify `useApiClient()` — remove Clerk token injection, use a placeholder `getToken` that returns null (will be replaced by Supabase auth in backend.md/frontend.md)
- [ ] Keep `ApiClient` class, `ApiError` class, `ApiResponse` interface — these are infrastructure

### REF-23: Simplify home page sections
- [ ] Delete `apps/frontend/src/pages/home/sections/Features.tsx`
- [ ] Delete `apps/frontend/src/pages/home/sections/Statistics.tsx`
- [ ] Delete `apps/frontend/src/pages/home/sections/Template.tsx`
- [ ] Delete `apps/frontend/src/pages/home/sections/FAQ.tsx`
- [ ] Rewrite `apps/frontend/src/pages/home/page.tsx` — keep only Hero section (simplified)
- [ ] Rewrite `apps/frontend/src/pages/home/sections/Hero.tsx` — generic "Project Management" hero, remove cursor-rules marketing
- [ ] Rewrite `apps/frontend/src/pages/home/components/Header.tsx` — remove Clerk SignInButton, keep logo + nav structure

---

## Phase 5: Delete Feature Supabase Migrations

### REF-24: Delete feature migrations
- [ ] Delete `supabase/migrations/002_create_repositories.sql`
- [ ] Delete `supabase/migrations/006_enable_git_rls.sql`
- [ ] Delete `supabase/migrations/007_add_github_app_installation_fields.sql`
- [ ] Delete `supabase/migrations/008_create_cursor_rules.sql`
- [ ] Delete `supabase/migrations/009_add_rule_versions_and_snapshots.sql`
- [ ] Delete `supabase/migrations/010_add_cursor_rules_apply_mode.sql`
- [ ] Delete `supabase/migrations/011_add_ai_model_settings.sql`

### REF-25: Keep infrastructure migrations (verify they work standalone)
- [ ] Keep `000_create_users.sql` — users table
- [ ] Keep `001_create_workspaces.sql` — workspaces + workspace_members
- [ ] Keep `003_enable_clerk_rls.sql` — RLS setup (uses `auth.jwt()->>'sub'` — keep as-is, works with Supabase JWT too)
- [ ] Keep `004_fix_workspace_members_rls.sql` — RLS fix
- [ ] Keep `005_fix_circular_rls_with_security_definer.sql` — SECURITY DEFINER helpers
- [ ] Run `supabase db reset` to verify migrations apply cleanly after deletions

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
- [ ] Remove `GitProvider` enum (GitHub feature)
- [ ] Remove `RULE_TYPES` enum (cursor rules feature)
- [ ] Remove `ApplyMode` type (cursor rules feature)
- [ ] Remove `Database` type with users table definition (will be recreated for new schema)
- [ ] Remove `User`, `UserInsert`, `UserUpdate` types
- [ ] Remove `Tables`, `Inserts`, `Updates` helper types
- [ ] Keep `ApiResponse`, `PaginationParams`, `PaginatedResponse`, `BaseEntity`

---

## Phase 7: Clean Environment Config

### REF-27: Update `env.example`
- [ ] Remove `CLERK_SECRET_KEY`
- [ ] Remove `CLERK_PUBLISHABLE_KEY`
- [ ] Remove `VITE_CLERK_PUBLISHABLE_KEY`
- [ ] Remove `GITHUB_APP_ID`
- [ ] Remove `GITHUB_APP_PRIVATE_KEY`
- [ ] Remove `GITHUB_APP_CLIENT_ID`
- [ ] Remove `GITHUB_APP_CLIENT_SECRET`
- [ ] Remove `GITHUB_WEBHOOK_SECRET`
- [ ] Remove `GROQ_API_KEY`
- [ ] Remove `OPENAI_API_KEY`
- [ ] Remove any other feature-specific env vars
- [ ] Keep: `PORT`, `FRONTEND_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `VITE_API_URL`, `VITE_SUPABASE_URL`
- [ ] Add: `JWT_SECRET` (for signing custom auth tokens)
- [ ] Add: `JWT_EXPIRES_IN=7d` (token expiry)

### REF-28: Update `apps/frontend/src/lib/constants.ts`
- [ ] Remove any Clerk-related constants
- [ ] Remove any GitHub-related constants
- [ ] Keep: `API_BASE_URL` and other infrastructure constants

---

## Phase 8: Update Documentation

### REF-29: Update `CLAUDE.md`
- [ ] Remove references to Clerk auth
- [ ] Remove references to GitHub integration
- [ ] Remove references to cursor rules, AI generation
- [ ] Update architecture section: "Backend has HealthModule + SupabaseModule only"
- [ ] Update frontend section: "Minimal shell with home page and UI component library"
- [ ] Note: "Auth is custom username/password with JWT — see backend.md Phase 1A and frontend.md Phase 0"

### REF-30: Update `README.md`
- [ ] Simplify description — "Dimori Project Management System"
- [ ] Remove Clerk setup instructions
- [ ] Remove GitHub app setup
- [ ] Remove AI model setup
- [ ] Keep: Supabase setup, build commands, Docker commands

---

## Phase 9: Verify Clean Build

### REF-31: Backend verification
- [ ] `pnpm run build:backend` — compiles with zero errors
- [ ] `pnpm run type-check` — no type errors
- [ ] `pnpm run lint` — no lint errors (or only pre-existing ones)

### REF-32: Frontend verification
- [ ] `pnpm run build:frontend` — compiles with zero errors
- [ ] `pnpm run type-check` — no type errors
- [ ] `pnpm run dev:frontend` — home page loads, no console errors

### REF-33: Database verification
- [ ] `supabase db reset` — all remaining migrations apply cleanly
- [ ] `supabase status` — Supabase running
- [ ] Check Studio: only `users`, `workspaces`, `workspace_members` tables exist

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

| Phase | Tasks | Est. (CC) |
|-------|-------|-----------|
| 1. Remove packages | REF-1 to REF-5 | ~5 min |
| 2. Delete backend features | REF-6 to REF-9 | ~10 min |
| 3. Delete frontend features | REF-10 to REF-16 | ~10 min |
| 4. Rewrite frontend infra | REF-17 to REF-23 | ~20 min |
| 5. Delete feature migrations | REF-24 to REF-25 | ~5 min |
| 6. Clean shared types | REF-26 | ~5 min |
| 7. Clean env config | REF-27 to REF-28 | ~5 min |
| 8. Update docs | REF-29 to REF-30 | ~10 min |
| 9. Verify clean build | REF-31 to REF-33 | ~10 min |
| **Total** | **33 tasks** | **~1.5 hours** |

> After completing this refactor, proceed to `backend.md` Phase 1 (database + shared types).
