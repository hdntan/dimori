# UI Polish Pass

**Date:** 2026-03-31
**Status:** Approved

## Problem

The app is ~70% polished. Pages have inconsistent animations, duplicated empty states, broken Settings page, unresolved user IDs in activity feeds, non-functional keyboard shortcuts, and inconsistent input styling across auth pages.

## Changes

### 1. PageTransition Wrapper
- Create `apps/frontend/src/components/PageTransition.tsx`
- Wraps children with framer-motion fade-in + slight slide-up (opacity 0→1, y 8→0, duration 0.3s)
- Apply to all dashboard pages: Projects, Team, Settings, Account, Activity, Dashboard Home

### 2. Fix Settings Page
- Fetch workspace data on mount via `GET /workspaces` endpoint (already exists)
- Pre-fill name input with actual workspace name
- Add animated success/error feedback (same AnimatePresence pattern as Account page)

### 3. Fix Dashboard Activity Feed
- Use `useWorkspaceMembers` to resolve user_id → display name
- Use project data already fetched to resolve project_id → project name
- Match the pattern already used in Activity Log page

### 4. Reusable EmptyState Component
- Create `apps/frontend/src/components/EmptyState.tsx`
- Props: `icon`, `title`, `description`, `action?` (button label + onClick)
- Replace duplicated empty states in Projects, Team, Activity, Dashboard Home pages

### 5. Team Page Confirm Dialog
- Replace custom `div` modal with proper `Dialog` component from `@frontend/components/Dialog`
- Consistent accessibility and styling with other dialogs

### 6. Keyboard Shortcuts
- Add `useEffect` with `keydown` listener in `DashboardLayout`
- Shortcuts: Shift+P (Projects), Shift+T (Team), Shift+L (Activity), Shift+S (Settings), Shift+A (Account)
- Skip when focused on input/textarea/select
- Only navigate to routes the user has access to (respect role filtering)

### 7. Auth Pages Input Consistency
- Standardize Login and Register page inputs with the `inputClass` pattern
- Consistent focus ring, border, and placeholder styling

### 8. Toast Notifications
- Create `apps/frontend/src/stores/toast.ts` — Zustand store with `addToast`, `removeToast`
- Create `apps/frontend/src/components/Toast.tsx` — renders toast stack in bottom-right
- Mount in Providers or DashboardLayout
- Show on: member created/removed, project status changed, password changed, workspace saved
- Auto-dismiss after 3 seconds with exit animation

## Out of Scope
- Password strength indicator
- Skeleton loader redesign
- Badge/Button variant standardization
- Auth page full redesign
