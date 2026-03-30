# Dashboard Improvements — 4 Features

**Date:** 2026-03-30
**Status:** Approved

Four independent features, each with its own plan and implementation cycle.

---

## Feature 1: Password Change Flow

### Problem
Devs have admin-set passwords but no way to change them from the UI.

### Design
- **Page:** `/dashboard/account` — visible to all roles (OWNER, ADMIN, MEMBER)
- **Sidebar:** "Account" link with `UserCircle` icon, visible to all roles, placed above the logout section
- **Layout:** Centered (max-w-2xl), single card with heading "Account"
- **Form fields:** Current Password (required), New Password (required, min 8), Confirm New Password (required, must match)
- **Submit:** Save button, success/error feedback inline
- **Backend:** Already exists — `POST /api/auth/change-password` accepts `{ currentPassword, newPassword }`. No backend changes needed.
- **No forced change on first login.** Optional only.

### Files
- Create: `apps/frontend/src/pages/dashboard/account/page.tsx`
- Modify: `apps/frontend/src/router/index.tsx` — add `/dashboard/account` route
- Modify: `apps/frontend/src/pages/dashboard/_components/Sidebar.tsx` — add "Account" link

---

## Feature 2: Dashboard Homepage

### Problem
`/dashboard` currently redirects to `/dashboard/projects`. No workspace overview exists.

### Design
- **Page:** `/dashboard` — replaces the redirect, visible to all roles

**Stats cards (all roles):**
- Total Projects with breakdown (X active, Y completed, Z on hold, W archived)
- Total Services across all projects
- Team Members count

**Recent Activity feed (all roles):**
- Flat list of recent workspace activity, most recent first
- Each item: icon + "**ethan** updated env vars for **Backend API**" + relative time
- "Show more" button for pagination
- Uses workspace-wide activity endpoint (new, shared with Feature 3)

**Quick actions (role-based):**
- All roles: "Create Project"
- OWNER/ADMIN only: "Add Member", "Workspace Settings"

### Backend
- New endpoint: `GET /api/activity?workspaceId=X` — workspace-wide activity feed
- Query params: `limit`, `offset`, `projectId`, `userId`, `action`, `since`
- Returns activity across all projects in the workspace
- Reused by both Dashboard Homepage and Activity Log UI

### Files
- Create: `apps/frontend/src/pages/dashboard/home/page.tsx`
- Modify: `apps/frontend/src/router/index.tsx` — `/dashboard` index renders `HomePage`
- Modify: `apps/backend/src/activity/activity.controller.ts` — add workspace-wide endpoint
- Modify: `apps/backend/src/activity/activity.service.ts` — add workspace-wide query method
- Create: `apps/frontend/src/hooks/useActivity.ts` — hooks for activity queries

---

## Feature 3: Activity Log UI

### Problem
Admins need a detailed, filterable view of who did what across the workspace.

### Design
- **Page:** `/dashboard/activity` — OWNER/ADMIN only
- **Sidebar:** "Activity" link with `ClockCounterClockwise` icon, OWNER/ADMIN only

**Filter bar:**
- Time presets: "Today", "Last 7 days", "Last 30 days", "All time"
- Project dropdown (filter by specific project)
- User dropdown (filter by specific team member)
- Action type dropdown: Created, Updated, Deleted

**Activity list:**
- Each item: action icon + "**ethan** updated env vars for **Backend API** in **Ecom AI**" + relative timestamp
- Paginated with "Load more" button
- Most recent first

### Backend
- Uses the same `GET /api/activity?workspaceId=X` endpoint from Feature 2
- Additional query params already specified: `projectId`, `userId`, `action`, `since`

### Files
- Create: `apps/frontend/src/pages/dashboard/activity/page.tsx`
- Modify: `apps/frontend/src/router/index.tsx` — add `/dashboard/activity` route
- Modify: `apps/frontend/src/pages/dashboard/_components/Sidebar.tsx` — add "Activity" link
- Reuses `useActivity` hooks from Feature 2

---

## Feature 4: Beautify Kanban Board

### Problem
Kanban board is functional but visually plain. Needs dark & sleek visual polish.

### Design

**Style:** Glass-morphism on dark theme — semi-transparent cards, glowing accents, ambient depth.

**Column improvements:**
- Semi-transparent backgrounds with subtle backdrop blur
- Glowing status dot in header (pulsing animation for Active), label, count badge
- Drop zone: glowing border in status color when hovering, subtle radial gradient background

**Card redesign:**
- Glass-morphism: semi-transparent bg + backdrop-blur + subtle border glow
- Left accent stripe in status color (emerald/blue/amber/slate)
- Typography: project name in `font-display` (Satoshi), description in `font-sans` (DM Sans)
- Date-based progress bar at bottom: thin bar showing timeline progress from `start_date` to `end_date`, colored by status. Hidden if no dates set.
- Service count + date meta with duotone icons
- Hover: lift with increased shadow + subtle border glow

**Drag experience:**
- Dragging: slight rotation (2-3deg), elevated shadow, scale 1.05
- Overlay: frosted glass with primary ring glow
- Drop: spring easing for satisfying snap
- Source: ghost placeholder while dragging
- Column highlight: status-colored glow border + soft background pulse

**Animations:**
- Stagger-enter on initial load (framer-motion)
- Smooth layout animation on card reorder

### Backend
No changes. Frontend-only using existing data.

### Files
- Modify: `apps/frontend/src/pages/dashboard/projects/_components/KanbanBoard.tsx`

---

## Implementation Order

1. **Feature 1: Password Change** — smallest, standalone, no backend work
2. **Feature 2: Dashboard Homepage** — includes the backend activity endpoint needed by Feature 3
3. **Feature 3: Activity Log UI** — builds on Feature 2's backend endpoint and hooks
4. **Feature 4: Beautify Kanban** — standalone visual polish, no dependencies

Each feature gets its own implementation plan.

## Out of Scope
- Forced password change on first login
- Profile editing (display name change by devs)
- Real-time activity updates (websockets)
- Per-project activity in project detail page (already exists)
- Notifications when admin creates/updates member accounts
