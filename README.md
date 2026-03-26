# Dimori Project Management System

A modern project management application built with React, NestJS, and Supabase.

## Technology Stack

### Core

- **React 19** - UI library
- **NestJS** - Backend framework
- **TypeScript** - Type safety
- **Vite** - Frontend build tool
- **pnpm** - Package manager

### Styling

- **TailwindCSS** - Utility-first CSS
- **Radix UI** - Accessible primitives

### Data

- **Supabase** - PostgreSQL database with Row Level Security
- **Tanstack Query** - Server state management

## Project Structure

This is an **Nx monorepo** with the following structure:

```
Dimori/
├── apps/
│   ├── frontend/        # React SPA
│   └── backend/         # NestJS API server
├── libs/
│   └── shared-types/    # Shared TypeScript types
├── supabase/            # Supabase configuration and migrations
├── .env                 # Unified environment file (gitignored)
├── env.example          # Template with all required variables
├── nx.json              # Nx workspace configuration
└── package.json         # Root workspace scripts
```

## Quick Start

### Prerequisites

- **Node.js v22+**
- **pnpm** - `npm install -g pnpm`
- **Docker** - Required for local Supabase
- **Supabase CLI** - `brew install supabase/tap/supabase` or `npm install -g supabase`

### Setup Steps

**1. Install dependencies**

```bash
pnpm install
```

**2. Start Supabase**

```bash
supabase start
```

This starts local PostgreSQL and applies migrations. Note the credentials output.

**3. Create `.env` file**

```bash
cp env.example .env
```

Fill in the Supabase credentials from the previous step output.

**4. Run the application**

```bash
pnpm run dev:all
```

- Frontend: http://localhost:3000
- Backend: http://localhost:4000
- Supabase Studio: http://127.0.0.1:54323

## Common Commands

```bash
# Development
pnpm run dev:all          # Run frontend + backend
pnpm run dev:frontend     # Frontend only
pnpm run dev:backend      # Backend only

# Build
pnpm run build:frontend   # Build frontend
pnpm run build:backend    # Build backend

# Supabase
supabase start            # Start local Supabase
supabase stop             # Stop local Supabase
supabase status           # Check status
supabase db reset         # Reset database

# Code quality
pnpm run lint             # Run linter
pnpm run format           # Format code
pnpm run type-check       # Type checking
```

## Database Migrations

All migrations are in `supabase/migrations/`:

- `000_clean_foundation.sql` - Workspace infrastructure with RLS

**Create a new migration:**

```bash
supabase db diff -f migration_name
```

**Apply migrations:**

```bash
supabase db reset
```

## License

This project is open source and available under the [MIT License](LICENSE).
