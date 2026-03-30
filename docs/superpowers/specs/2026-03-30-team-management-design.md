# Team Management & Credential Sharing

**Date:** 2026-03-30
**Status:** Approved

## Problem

Devs on the internal team constantly ask admin for .env values, test credentials, and service passwords. Admin has to dig through chat history to resend them. There's no way to onboard a dev so they can self-serve credentials.

## Solution

Admin creates dev accounts and adds them to the workspace. Once granted access, devs can see all projects, services, and unlock the vault with the shared super password to view credentials themselves.

## Design Decisions

- **Auth**: Keep existing username/password. Admin creates accounts (no self-registration for devs).
- **Vault**: Shared super password per workspace. Admin creates it, shares it with devs out-of-band. Devs enter the same password to unlock.
- **Roles**: Use existing OWNER/ADMIN/MEMBER. No new roles.
- **Audit**: Use existing activity log (who/what/when). No credential diffs stored.
- **Workspace**: Single workspace per team. Settings page for OWNER to edit name.

## Role Permissions

| Action                                    | OWNER | ADMIN | MEMBER |
|-------------------------------------------|-------|-------|--------|
| Manage team (create/edit/remove members)  | Yes   | Yes   | No     |
| View projects & services                  | Yes   | Yes   | Yes    |
| Edit services & env vars                  | Yes   | Yes   | Yes    |
| Unlock vault (shared super password)      | Yes   | Yes   | Yes    |
| View activity log                         | Yes   | Yes   | No     |
| Delete workspace                          | Yes   | No    | No     |
| Edit workspace settings                   | Yes   | No    | No     |

## Backend API

New endpoints on the existing `workspaces` module:

| Method   | Endpoint                                  | Description                              | Access       |
|----------|-------------------------------------------|------------------------------------------|--------------|
| `GET`    | `/workspaces/:id/members`                 | List all members with roles              | OWNER, ADMIN |
| `POST`   | `/workspaces/:id/members`                 | Create user + add to workspace           | OWNER, ADMIN |
| `PUT`    | `/workspaces/:id/members/:userId`         | Update member (reset password, role, display name) | OWNER, ADMIN |
| `DELETE` | `/workspaces/:id/members/:userId`         | Remove member from workspace             | OWNER, ADMIN |
| `POST`   | `/workspaces/:id/members/bulk`            | Create multiple users + add to workspace | OWNER, ADMIN |
| `PUT`    | `/workspaces/:id/members/:userId/activate`| Activate/deactivate account              | OWNER, ADMIN |

### Create Member Flow

1. Admin submits `{ username, password, displayName?, role }`
2. Backend creates user in `users` table (bcrypt hashing, 12 rounds)
3. Backend adds entry in `workspace_members` with specified role
4. Returns created user info (no password in response)

### Bulk Create Flow

1. Admin submits `{ members: [{ username, password, displayName?, role }, ...] }`
2. Backend creates all in a transaction
3. If any username conflicts, rolls back with error listing duplicates

### Guards

- All member management endpoints check requesting user is OWNER or ADMIN of the workspace
- ADMIN cannot remove or demote OWNER
- OWNER cannot be removed (must transfer ownership first)

## Database

**No new tables.** Uses existing:

- `users` — admin creates dev accounts here
- `workspace_members` — admin adds devs with role MEMBER

**Changes needed:**

- Update RLS policies on `projects`, `project_services`, `workspace_vault` to allow MEMBER read/write access (some are currently owner-only)
- Activity log already captures `user_id` — no changes needed for audit

## Frontend

### New Page: Team Management (`/dashboard/team`)

- Visible in sidebar for OWNER and ADMIN only
- Header: "Team" title + "Add Member" button + "Bulk Add" button

**Member table columns:**

| Column       | Content                              |
|--------------|--------------------------------------|
| Username     | `ethan`                              |
| Display Name | `Ethan Nguyen`                       |
| Role         | Badge (OWNER=blue, ADMIN=amber, MEMBER=slate) |
| Status       | Badge (Active=green, Inactive=slate) |
| Joined       | Date                                 |
| Actions      | Edit, Activate/Deactivate, Remove    |

**Dialogs:**

- **Add Member** — form: username, password, display name (optional), role dropdown (ADMIN/MEMBER)
- **Bulk Add** — textarea for CSV-style input, one member per line: `username,password,displayName` (displayName optional). Example: `ethan,Pass1234,Ethan Nguyen`. Shows preview table before confirming. All created as MEMBER role.
- **Edit Member** — change display name, role, reset password
- **Confirm Remove** — confirmation dialog before removing member

### New Page: Workspace Settings (`/dashboard/settings`)

- Visible to OWNER only
- Content: workspace name (editable), workspace ID (read-only), created date, member count
- Uses existing `PUT /workspaces/:id` endpoint

### Sidebar Changes

- Add "Team" link (OWNER/ADMIN only)
- Add "Settings" link (OWNER only)
- MEMBER sees only "Projects" in sidebar

## Dev Experience

After admin creates a dev account and adds them to the workspace:

1. Dev logs in with username/password at `/auth/login`
2. Dashboard shows the workspace with all projects visible
3. Dev can view/edit all services, env vars, credentials
4. Vault prompted with super password dialog (same shared password from admin)
5. No Team or Settings page visible to MEMBER role

## Out of Scope

- Email-based auth or invite links
- Multiple workspaces per team
- Per-user vault passwords
- Credential diff tracking in activity log
- Self-registration for devs
