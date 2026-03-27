# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Security -- MANDATORY RULES

**NEVER read, write, cat, grep, or access these files:**

- `.env` -- contains database credentials, JWT secrets, API keys
- `.env.local`, `.env.*.local` -- local overrides with secrets
- `env.docker` -- Docker secrets
- Any file matching `*.pem`, `*.key`, `*.secret`

**NEVER include secrets in:**

- Code files (hardcoded values)
- Commit messages
- Log output or console.log statements
- Comments or documentation

**When you need env var names** (not values), read `env.example` instead of `.env`.

**If a task requires an env var value**, ask the user -- do not read the file yourself.

---

## Project Overview

Dimori is a Project Management System. The app uses custom username/password authentication with JWT tokens, and Supabase for the database.

Auth is custom username/password with JWT -- see backend.md and frontend.md for details.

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

- **`apps/frontend`** -- React 19 SPA built with Vite. Uses TailwindCSS, Radix UI primitives, Tanstack Query for server state, Zustand for client state (workspace store), react-router v7 for routing.

- **`apps/backend`** -- NestJS API server built with Webpack. Backend has HealthModule + SupabaseModule only. Supabase client injected via `SupabaseModule`.

### Shared Library

- **`libs/shared-types`** -- TypeScript types shared between frontend and backend: API response wrappers, pagination types, base entity interface.

### Key Patterns

- **Single `.env` file at workspace root** -- both apps read from it. Frontend vars must have `VITE_` prefix. Do NOT create `.env` files inside app directories.
- **Path aliases**: Frontend uses `@frontend/...`, Backend uses `@backend/...`, shared types via `@dimori/shared-types`.
- **Frontend pages** follow file-based convention: `src/pages/<route>/page.tsx` with optional `layout.tsx` and `_components/` for co-located components.
- **Backend modules** follow NestJS conventions: `<module>.module.ts`, `<module>.controller.ts`, `<module>.service.ts`.
- **Auth flow**: Custom username/password authentication with JWT tokens.
- **Database**: Supabase PostgreSQL with Row Level Security. Migrations in `supabase/migrations/` (numbered sequentially). JWT sub claims are used as foreign keys.

### Frontend Component Layers

- `src/components/ui/` -- Low-level shadcn/ui primitives (auto-generated, rarely hand-edit)
- `src/components/` -- App-level reusable components wrapping Radix UI
- `src/pages/*/_components/` -- Page-specific components

### Styling

Use `cn()` utility from `src/lib/utils.ts` (clsx + tailwind-merge) for conditional class merging. Theme uses CSS variables defined in `src/styles/`. See `DESIGN.md` for the full design system. Key font classes: `font-sans` (DM Sans), `font-display` (Satoshi), `font-mono` (JetBrains Mono). Primary accent is blue (#2563EB). Neutrals use slate palette.

### i18n

Lingui with en-US and vi-VN locales. Catalogs in `apps/frontend/src/locales/`.
