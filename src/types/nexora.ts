export type NavSectionId =
  | 'dashboard'
  | 'group-finder'
  | 'audience-analyzer'
  | 'telegram-parser'
  | 'competitor-research'
  | 'campaigns'
  | 'workflows'
  | 'ai-assistant'
  | 'connected-accounts'
  | 'tasks'
  | 'reports'
  | 'billing'
  | 'settings'
  | 'help-center';

export type PlanId = 'starter' | 'pro' | 'business';

export interface Workspace {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  telegramIntegrationMode: 'demonstration' | 'configured';
}

export interface Subscription {
  id: string;
  ownerId: string;
  workspaceId: string;
  planId: PlanId;
  status: 'test_mode' | 'active' | 'past_due' | 'canceled';
  billingMode: 'test_mode' | 'stripe_live';
  monthlyPriceUsd: number;
  currentPeriodEnd: string;
}

export interface ConnectedAccount {
  id: string;
  ownerId: string;
  workspaceId: string;
  provider: 'telegram_bot_api' | 'telegram_public_directory';
  accountIdentifier: string;
  displayLabel: string;
  status: 'Connected' | 'Demonstration' | 'Disconnected' | 'Attention';
  permissions: string[];
  healthStatus: 'Healthy' | 'Degraded' | 'Offline';
  connectedAt: string;
}

export interface Community {
  id: string;
  ownerId: string;
  workspaceId: string;
  name: string;
  username: string;
  category: string;
  language: string;
  estimatedAudienceSize: number;
  activityLevel: 'High' | 'Medium' | 'Low';
  similarityScore: number;
  dataSource: 'Demo Dataset' | 'Public Directory';
  saved: boolean;
  description: string;
  discoveredAt: string;
}

export interface DiscoveryTask {
  id: string;
  ownerId: string;
  workspaceId: string;
  seedReference: string;
  status: 'Queued' | 'Running' | 'Completed' | 'Failed';
  resultsCount: number;
  providerMode: 'demonstration' | 'telegram_api';
  createdAtLabel?: string;
}

export interface ParserTask {
  id: string;
  ownerId: string;
  workspaceId: string;
  sourceReference: string;
  sourceType: 'Public Channel Metadata' | 'Public Post Velocity' | 'Public Poll Aggregates';
  status: 'Queued' | 'Running' | 'Completed' | 'Failed';
  sampleLimit: number;
  collectedCount: number;
  createdAtLabel?: string;
}

export interface ParsedRecord {
  recordId: string;
  channel: string;
  sourceType: string;
  publishedDate: string;
  viewsEstimate: number;
  reactionsEstimate: number;
  forwardsEstimate: number;
  topicLabel: string;
  dataClassification: string;
}

export interface Competitor {
  id: string;
  ownerId: string;
  workspaceId: string;
  name: string;
  username: string;
  category: string;
  estimatedAudienceSize: number;
  weeklyGrowthPct: number;
  postsPerWeek: number;
  engagementRatePct: number;
  dataSource: 'Demo Dataset' | 'Public Directory';
}

export interface AnalysisReport {
  id: string;
  ownerId: string;
  workspaceId: string;
  title: string;
  reportType: 'Audience Analysis' | 'Competitor Research' | 'Discovery Export' | 'Workflow Summary';
  targetUsername: string;
  summary: string;
  dataSource: 'Demo Dataset' | 'Gemini AI' | 'Public Directory';
  createdAtLabel?: string;
}

export type CampaignStatus = 'Draft' | 'Scheduled' | 'Running' | 'Paused' | 'Completed' | 'Failed';

export interface Campaign {
  id: string;
  ownerId: string;
  workspaceId: string;
  name: string;
  objective: string;
  status: CampaignStatus;
  targetCount: number;
  scheduledDate: string;
  deliveryProgressPct: number;
}

export type WorkflowStepKind = 'Trigger' | 'Data Collection' | 'Analysis' | 'AI Recommendation' | 'Report';

export interface WorkflowStep {
  id: string;
  kind: WorkflowStepKind;
  title: string;
  configSummary: string;
}

export interface AutomationWorkflow {
  id: string;
  ownerId: string;
  workspaceId: string;
  name: string;
  description: string;
  enabled: boolean;
  steps: WorkflowStep[];
  lastRunStatus: 'Never' | 'Completed' | 'Running' | 'Failed';
}

export interface WorkflowExecution {
  id: string;
  ownerId: string;
  workspaceId: string;
  workflowId: string;
  workflowName: string;
  status: 'Running' | 'Completed' | 'Failed';
  durationMs: number;
  summary: string;
  timestampLabel?: string;
}

export interface NotificationItem {
  id: string;
  ownerId: string;
  workspaceId: string;
  title: string;
  category: 'Discovery' | 'Campaign' | 'Workflow' | 'System';
  read: boolean;
  timestampLabel?: string;
}

export interface UsageRecord {
  id: string;
  ownerId: string;
  workspaceId: string;
  metricKey: 'discoveries' | 'analyses' | 'aiQueries' | 'campaigns';
  usedCount: number;
  limitCount: number;
  periodLabel: string;
}

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  mode?: 'live' | 'demonstration';
}

export interface AIConversation {
  id: string;
  ownerId: string;
  workspaceId: string;
  title: string;
  messages: AIMessage[];
}

export interface IntegrationStatus {
  gemini: { configured: boolean; mode: 'live' | 'demonstration'; model: string };
  telegram: { configured: boolean; mode: 'configured' | 'demonstration' };
  billing: { configured: boolean; mode: 'stripe_live' | 'test_mode' };
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: 'info' | 'success' | 'warning' | 'error';
}
