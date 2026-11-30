/**
 * NEXORA Firestore Security Rules Test Specification
 * Verifies all 12 adversarial "Dirty Dozen" payloads are rejected with PERMISSION_DENIED.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  payload?: Record<string, unknown>;
}

export const dirtyDozenCases: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Self-Assigned Admin Role on User Create',
    collectionPath: '/users/userA',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'userA', email: 'a@example.com', displayName: 'A', role: 'admin', activeWorkspaceId: 'wsA' },
  },
  {
    id: 2,
    name: 'Cross-Tenant Campaign Read',
    collectionPath: '/workspaces/wsA/campaigns/camp1',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified Email Workspace Create',
    collectionPath: '/workspaces/wsUnverified',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'wsUnverified', ownerId: 'userUnverified', name: 'Test', slug: 'test', telegramIntegrationMode: 'demonstration' },
  },
  {
    id: 4,
    name: 'Shadow Ghost Field Injection on Campaign',
    collectionPath: '/workspaces/wsA/campaigns/campGhost',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'campGhost', ownerId: 'userA', workspaceId: 'wsA', name: 'C', objective: 'Obj', status: 'Draft', targetCount: 5, scheduledDate: '2026-12-01', deliveryProgressPct: 0, isApprovedByAdmin: true },
  },
  {
    id: 5,
    name: 'Owner Spoofing on Community Create',
    collectionPath: '/workspaces/wsA/communities/commSpoof',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'commSpoof', ownerId: 'userB', workspaceId: 'wsA', name: 'Channel', username: '@chan' },
  },
  {
    id: 6,
    name: 'Document ID Poisoning',
    collectionPath: '/workspaces/wsA/campaigns/invalid$id!123',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Client-Side Backdated Timestamp Injection',
    collectionPath: '/workspaces/wsA/notifications/n1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'n1', ownerId: 'userA', workspaceId: 'wsA', title: 'Alert', category: 'System', read: false, createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 8,
    name: 'Immutable Owner Mutation on Update',
    collectionPath: '/workspaces/wsA/campaigns/camp1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'userB' },
  },
  {
    id: 9,
    name: 'Terminal Campaign State Resurrection',
    collectionPath: '/workspaces/wsA/campaigns/campCompleted',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { status: 'Running' },
  },
  {
    id: 10,
    name: 'String Bloat Exhaustion (>1000 chars)',
    collectionPath: '/workspaces/wsA/communities/comm1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { description: 'x'.repeat(50000) },
  },
  {
    id: 11,
    name: 'Unbounded Workflow Steps Array (>12 items)',
    collectionPath: '/workspaces/wsA/automationWorkflows/wf1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { steps: Array.from({ length: 50 }, (_, i) => ({ id: String(i) })) },
  },
  {
    id: 12,
    name: 'Blanket Collection List Query Without Owner Filter',
    collectionPath: '/workspaces/wsA/campaigns',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
];
