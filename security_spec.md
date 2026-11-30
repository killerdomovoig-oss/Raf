# NEXORA Security Specification (Phase 0)

## 1. Data Invariants

1. **Tenant & Identity Isolation**: Every user document `/users/{userId}` is strictly private to `request.auth.uid == userId`. No blanket `list` is allowed on `/users`.
2. **Workspace Master Gate**: Every subcollection under `/workspaces/{workspaceId}` verifies parent workspace ownership (`get(.../workspaces/{workspaceId}).data.ownerId == request.auth.uid`) on `get`, `create`, `update`, and `delete`, and strictly validates `resource.data.ownerId == request.auth.uid` on `list` without O(n) `get()` calls.
3. **Verified Identity**: Write operations require `request.auth != null && request.auth.token.email_verified == true`.
4. **Immutable Ownership & Temporal Integrity**: `ownerId`, `workspaceId`, `id`, and `createdAt` are immutable once created. `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
5. **Strict Payload Boundaries**: Every entity enforces `keys().hasAll(...) && keys().hasOnly(...)` on create, action-scoped `affectedKeys().hasOnly(...)` on update, string `.size()` limits, bounded array `.size() <= MAX`, and regex ID guards (`^[a-zA-Z0-9_\-]+$`).
6. **Terminal State Locking**: Completed or Failed tasks (`DiscoveryTask`, `ParserTask`, `WorkflowExecution`) and Completed/Failed `Campaign` records cannot transition back to active states.
7. **Zero Credential Persistence**: `ConnectedAccount` documents never store Telegram passwords, session strings, or private API secrets.

## 2. The "Dirty Dozen" Payloads

1. **Self-Assigned Admin Role**: `POST /users/uid1` with `{ role: "admin" }` -> `PERMISSION_DENIED`.
2. **Cross-Tenant Read**: User B calls `get /workspaces/wsA/campaigns/c1` -> `PERMISSION_DENIED`.
3. **Unverified Email Write**: User with `email_verified: false` creates `/workspaces/ws1` -> `PERMISSION_DENIED`.
4. **Shadow Ghost Field Injection**: `POST /workspaces/ws1/campaigns/c1` including `isApprovedByAdmin: true` -> `PERMISSION_DENIED`.
5. **Owner Spoofing**: User A creates `/workspaces/ws1/communities/comm1` with `ownerId: "userB"` -> `PERMISSION_DENIED`.
6. **ID Poisoning**: Creating document at `/workspaces/ws1/campaigns/../../bad$id` -> `PERMISSION_DENIED`.
7. **Client Timestamp Tampering**: Creating a record with `createdAt: "2020-01-01T00:00:00Z"` instead of server `request.time` -> `PERMISSION_DENIED`.
8. **Immutable Owner Mutation**: Updating `ownerId` on an existing `/workspaces/ws1/campaigns/c1` -> `PERMISSION_DENIED`.
9. **Terminal State Resurrection**: Updating a `Campaign` whose existing `status == "Completed"` back to `"Running"` -> `PERMISSION_DENIED`.
10. **Denial-of-Wallet String Bloat**: Updating `Community.description` with a 50,000-character string -> `PERMISSION_DENIED`.
11. **Unbounded Array Injection**: Creating `AutomationWorkflow` with 50 steps (`steps.size() > 12`) -> `PERMISSION_DENIED`.
12. **Blanket Collection Scrape**: Executing `list` on `/workspaces/ws1/campaigns` without `where('ownerId', '==', auth.uid)` -> `PERMISSION_DENIED`.
