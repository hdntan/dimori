# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Security — MANDATORY RULES

**NEVER read, write, cat, grep, or access these files:**
- `.env` — contains database credentials, JWT secrets, API keys
- `.env.local`, `.env.*.local` — local overrides with secrets
- `env.docker` — Docker secrets
- Any file matching `*.pem`, `*.key`, `*.secret`

**NEVER include secrets in:**
- Code files (hardcoded values)
- Commit messages
- Log output or console.log statements
- Comments or documentation

**When you need env var names** (not values), read `env.example` instead of `.env`.

**If a task requires an env var value**, ask the user — do not read the file yourself.

---

## Project Overview

CursorRuleCraft (Dimori) is a SaaS platform for managing Cursor IDE rules across repositories and workspaces. Users connect GitHub repositories, then create/edit/generate cursor rules (project rules, user rules, commands) with AI assistance. The app uses Clerk for authentication, Supabase for the database, and AI SDK (Groq/OpenAI) for rule generation.

## Commands

```bash
# Install dependencies
pnpm install

# Development (requires Supabase running first)
supabase start              # Start local Supabase (PostgreSQL + Studio)
pnpm run dev:all             # Run frontend + backend concurrently
pnpm run dev:frontend        # Frontend only (http://localhost:3000)
pnpm run dev:backend         # Backend only (http://localhost:4000)

# Build
pnpm run build:frontend
pnpm run build:backend
pnpm run build:production    # Both apps, production mode

# Code quality
pnpm run lint                # ESLint across all projects
pnpm run lint:fix            # Auto-fix lint issues
pnpm run format              # Prettier format all files
pnpm run format:check        # Check formatting
pnpm run type-check          # TypeScript type checking across all projects

# i18n (Lingui)
pnpm run lingui:extract      # Extract translation strings
pnpm run lingui:compile      # Compile translation catalogs

# Supabase
supabase db diff -f <name>  # Create new migration
supabase db reset           # Reset database and re-apply migrations
supabase status             # Check if Supabase is running

# Docker
make quickstart             # First-time Docker setup
make docker-up-build        # Build and start all containers
make docker-health          # Check service health
```

## Architecture

**Nx monorepo** with pnpm as the package manager. Node.js v22+ required.

### Apps

- **`apps/frontend`** — React 19 SPA built with Vite. Uses TailwindCSS, Radix UI primitives, Tanstack Query for server state, Zustand for client state (workspace store), react-router v7 for routing, and Clerk for auth. The `useApiClient` hook (`src/lib/api-client.ts`) auto-injects Clerk tokens into backend requests.

- **`apps/backend`** — NestJS API server built with Webpack. Clerk auth guard applied globally (routes marked `@Public()` skip auth). Supabase client injected via `SupabaseModule`. Modules: AI (rule generation via AI SDK), Repositories (CRUD + GitHub App integration via Octokit), Workspaces, Webhooks, Health.

### Shared Library

- **`libs/shared-types`** — TypeScript types shared between frontend and backend: Database schema types, API response wrappers, rule types (`PROJECT_RULE`, `USER_RULE`, `COMMAND`), git provider enum.

### Key Patterns

- **Single `.env` file at workspace root** — both apps read from it. Frontend vars must have `VITE_` prefix. Do NOT create `.env` files inside app directories.
- **Path aliases**: Frontend uses `@frontend/...`, Backend uses `@backend/...`, shared types via `@dimori/shared-types`.
- **Frontend pages** follow file-based convention: `src/pages/<route>/page.tsx` with optional `layout.tsx` and `_components/` for co-located components.
- **Backend modules** follow NestJS conventions: `<module>.module.ts`, `<module>.controller.ts`, `<module>.service.ts`.
- **Auth flow**: Clerk handles all authentication. Frontend has `AuthGuard` and `GuestGuard` route wrappers. Backend has global `ClerkAuthGuard` with `@Public()` decorator for opt-out.
- **Database**: Supabase PostgreSQL with Row Level Security. Migrations in `supabase/migrations/` (numbered sequentially). Clerk user IDs are used as foreign keys.

### Frontend Component Layers

- `src/components/ui/` — Low-level shadcn/ui primitives (auto-generated, rarely hand-edit)
- `src/components/` — App-level reusable components wrapping Radix UI
- `src/components/ai-elements/` — AI chat/canvas UI components (from `ai-elements` package)
- `src/components/chat/` — Chat-specific components for rule generation
- `src/pages/*/_components/` — Page-specific components

### Styling

Use `cn()` utility from `src/lib/utils.ts` (clsx + tailwind-merge) for conditional class merging. Theme uses CSS variables defined in `src/styles/`. IBM Plex Sans font.

### i18n

Lingui with en-US and vi-VN locales. Catalogs in `apps/frontend/src/locales/`.
