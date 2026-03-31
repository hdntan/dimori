# Cross-Project Search Feature

**Date:** 2026-03-31
**Status:** Approved

## Problem

Devs and admins need to quickly find projects, services, team members, and env var keys across the workspace. Currently there's no search — you have to manually browse through pages.

## Design

### Page: `/dashboard/search`

Visible to all roles. Added to sidebar with `MagnifyingGlass` icon.

### Search Bar
- Large search input at top of page with search icon
- Debounced 300ms — sends API request after user stops typing
- Minimum 2 characters to trigger search
- Clear button to reset

### Filters
- **Type filter:** All, Projects, Services, Members, Env Keys
- **Status filter:** All, Active, Completed, On Hold, Archived — only shown when type is All or Projects

### Results
- Grouped by type with section headers (e.g., "Projects — 3 results")
- Each result item shows:
  - Type-specific icon
  - Name (highlighted match)
  - Context line (e.g., project name for a service result, service name for an env key result)
- Click navigates to the relevant page:
  - Project → `/dashboard/projects/:id`
  - Service → `/dashboard/projects/:projectId` (project detail)
  - Member → `/dashboard/team`
  - Env Key → `/dashboard/projects/:projectId` (project detail)
- Empty state when no results match
- Loading spinner while searching

### Backend

**New endpoint:** `GET /api/search`

**Query params:**
- `q` (required) — search query string, min 2 chars
- `workspaceId` (required) — scope to workspace
- `type` (optional) — filter by result type: `projects`, `services`, `members`, `env_keys`
- `status` (optional) — filter projects by status: `ACTIVE`, `COMPLETED`, `ON_HOLD`, `ARCHIVED`

**Searches across:**
- `projects` — name, description (ILIKE `%q%`)
- `project_services` — name, description, tech_stack array (ILIKE on name/desc, array contains for tech_stack)
- `users` via `workspace_members` — username, display_name (ILIKE)
- `project_services.env_encrypted` — JSONB key extraction per environment, matches key names only (never values)

**Response shape:**
```json
{
  "data": {
    "projects": [{ "id", "name", "description", "status" }],
    "services": [{ "id", "name", "type", "projectId", "projectName" }],
    "members": [{ "userId", "username", "displayName", "role" }],
    "envKeys": [{ "key", "serviceId", "serviceName", "projectId", "projectName", "environment" }]
  }
}
```

**Limits:** 20 results per type.

**Uses service role client** for env key extraction (JSONB key scanning requires bypassing RLS on encrypted fields). Non-admin users can see key names but never values.

### Frontend Files
- Create: `apps/backend/src/search/search.service.ts`
- Create: `apps/backend/src/search/search.controller.ts`
- Create: `apps/backend/src/search/search.module.ts`
- Create: `apps/frontend/src/services/workspace/search.ts`
- Create: `apps/frontend/src/hooks/useSearch.ts`
- Create: `apps/frontend/src/pages/dashboard/search/page.tsx`
- Modify: `apps/frontend/src/router/index.tsx` — add route
- Modify: `apps/frontend/src/pages/dashboard/_components/Sidebar.tsx` — add link
- Modify: `apps/backend/src/app.module.ts` — import SearchModule

## Out of Scope
- Full-text search (PostgreSQL tsvector)
- Command palette (Cmd+K) overlay
- Search result ranking/scoring
- Search history or saved searches
- Searching credential values (only key names)
