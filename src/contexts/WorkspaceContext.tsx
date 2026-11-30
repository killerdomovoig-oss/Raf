import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from './AuthContext';
import {
  DEMO_WORKSPACE_ID,
  INITIAL_CAMPAIGNS,
  INITIAL_COMMUNITIES,
  INITIAL_COMPETITORS,
  INITIAL_CONNECTED_ACCOUNTS,
  INITIAL_CONVERSATIONS,
  INITIAL_DISCOVERY_TASKS,
  INITIAL_EXECUTIONS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PARSED_RECORDS,
  INITIAL_PARSER_TASKS,
  INITIAL_REPORTS,
  INITIAL_SUBSCRIPTION,
  INITIAL_USAGE,
  INITIAL_WORKFLOWS,
  INITIAL_WORKSPACE,
  PLAN_CATALOG,
} from '../data/demoData';
import type {
  AIConversation,
  AIMessage,
  AnalysisReport,
  AutomationWorkflow,
  Campaign,
  CampaignStatus,
  Community,
  Competitor,
  ConnectedAccount,
  DiscoveryTask,
  IntegrationStatus,
  NavSectionId,
  NotificationItem,
  ParsedRecord,
  ParserTask,
  PlanId,
  Subscription,
  ToastItem,
  UsageRecord,
  WorkflowExecution,
  WorkflowStep,
  Workspace,
} from '../types/nexora';

interface WorkspaceContextValue {
  activeSection: NavSectionId;
  setActiveSection: (section: NavSectionId) => void;
  selectedCommunityId: string | null;
  setSelectedCommunityId: (id: string | null) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  isCloudSynced: boolean;
  isLoadingData: boolean;
  integrations: IntegrationStatus;
  workspace: Workspace;
  subscription: Subscription;
  connectedAccounts: ConnectedAccount[];
  communities: Community[];
  discoveryTasks: DiscoveryTask[];
  parserTasks: ParserTask[];
  parsedRecords: ParsedRecord[];
  competitors: Competitor[];
  reports: AnalysisReport[];
  campaigns: Campaign[];
  workflows: AutomationWorkflow[];
  executions: WorkflowExecution[];
  notifications: NotificationItem[];
  usageRecords: UsageRecord[];
  conversations: AIConversation[];
  toasts: ToastItem[];
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
  runDiscovery: (seedReference: string) => Promise<void>;
  toggleSaveCommunity: (communityId: string) => Promise<void>;
  runParserTask: (
    sourceReference: string,
    sourceType: ParserTask['sourceType'],
    sampleLimit: number
  ) => Promise<void>;
  addCompetitor: (input: { name: string; username: string; category: string }) => Promise<void>;
  removeCompetitor: (competitorId: string) => Promise<void>;
  createReport: (input: Omit<AnalysisReport, 'id' | 'ownerId' | 'workspaceId'>) => Promise<void>;
  createCampaign: (input: {
    name: string;
    objective: string;
    targetCount: number;
    scheduledDate: string;
  }) => Promise<void>;
  updateCampaignStatus: (campaignId: string, status: CampaignStatus) => Promise<void>;
  saveWorkflow: (workflow: AutomationWorkflow) => Promise<void>;
  createWorkflow: (input: { name: string; description: string; steps: WorkflowStep[] }) => Promise<void>;
  duplicateWorkflow: (workflowId: string) => Promise<void>;
  runWorkflow: (workflowId: string) => Promise<void>;
  connectTelegramAccount: (input: {
    provider: ConnectedAccount['provider'];
    accountIdentifier: string;
    displayLabel: string;
  }) => Promise<void>;
  disconnectAccount: (accountId: string) => Promise<void>;
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  changePlan: (planId: PlanId) => Promise<void>;
  updateWorkspaceName: (name: string) => Promise<void>;
  createConversation: (title?: string) => Promise<string>;
  appendMessagesToConversation: (conversationId: string, messages: AIMessage[], title?: string) => Promise<void>;
  clearConversation: (conversationId: string) => Promise<void>;
  deleteConversation: (conversationId: string) => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const { user, authReady } = useAuth();
  const [activeSection, setActiveSection] = useState<NavSectionId>('dashboard');
  const [selectedCommunityId, setSelectedCommunityId] = useState<string | null>(null);
  const [globalSearch, setGlobalSearch] = useState('');
  const [isLoadingData, setIsLoadingData] = useState(false);

  const [integrations, setIntegrations] = useState<IntegrationStatus>({
    gemini: { configured: false, mode: 'demonstration', model: 'gemini-4-hydrogen' },
    telegram: { configured: false, mode: 'demonstration' },
    billing: { configured: false, mode: 'test_mode' },
  });

  const [workspace, setWorkspace] = useState<Workspace>(INITIAL_WORKSPACE);
  const [subscription, setSubscription] = useState<Subscription>(INITIAL_SUBSCRIPTION);
  const [connectedAccounts, setConnectedAccounts] = useState<ConnectedAccount[]>(INITIAL_CONNECTED_ACCOUNTS);
  const [communities, setCommunities] = useState<Community[]>(INITIAL_COMMUNITIES);
  const [discoveryTasks, setDiscoveryTasks] = useState<DiscoveryTask[]>(INITIAL_DISCOVERY_TASKS);
  const [parserTasks, setParserTasks] = useState<ParserTask[]>(INITIAL_PARSER_TASKS);
  const [parsedRecords, setParsedRecords] = useState<ParsedRecord[]>(INITIAL_PARSED_RECORDS);
  const [competitors, setCompetitors] = useState<Competitor[]>(INITIAL_COMPETITORS);
  const [reports, setReports] = useState<AnalysisReport[]>(INITIAL_REPORTS);
  const [campaigns, setCampaigns] = useState<Campaign[]>(INITIAL_CAMPAIGNS);
  const [workflows, setWorkflows] = useState<AutomationWorkflow[]>(INITIAL_WORKFLOWS);
  const [executions, setExecutions] = useState<WorkflowExecution[]>(INITIAL_EXECUTIONS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [usageRecords, setUsageRecords] = useState<UsageRecord[]>(INITIAL_USAGE);
  const [conversations, setConversations] = useState<AIConversation[]>(INITIAL_CONVERSATIONS);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const isCloudSynced = Boolean(user && user.emailVerified);

  const pushToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = makeId('toast');
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.integrations) {
          setIntegrations(data.integrations);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!authReady) return;

    if (!user || !user.emailVerified) {
      setWorkspace(INITIAL_WORKSPACE);
      setSubscription(INITIAL_SUBSCRIPTION);
      setConnectedAccounts(INITIAL_CONNECTED_ACCOUNTS);
      setCommunities(INITIAL_COMMUNITIES);
      setDiscoveryTasks(INITIAL_DISCOVERY_TASKS);
      setParserTasks(INITIAL_PARSER_TASKS);
      setCompetitors(INITIAL_COMPETITORS);
      setReports(INITIAL_REPORTS);
      setCampaigns(INITIAL_CAMPAIGNS);
      setWorkflows(INITIAL_WORKFLOWS);
      setExecutions(INITIAL_EXECUTIONS);
      setNotifications(INITIAL_NOTIFICATIONS);
      setUsageRecords(INITIAL_USAGE);
      setConversations(INITIAL_CONVERSATIONS);
      return;
    }

    let cancelled = false;
    const unsubs: Array<() => void> = [];
    const userWorkspaceId = `ws_${user.uid.slice(0, 16)}`;

    async function bootstrapAndSubscribe() {
      if (!user) return;
      setIsLoadingData(true);

      const userPath = `users/${user.uid}`;
      const wsPath = `workspaces/${userWorkspaceId}`;

      try {
        const wsRef = doc(db, 'workspaces', userWorkspaceId);
        const wsSnap = await getDoc(wsRef);

        if (!wsSnap.exists()) {
          const batch = writeBatch(db);
          batch.set(wsRef, {
            id: userWorkspaceId,
            ownerId: user.uid,
            name: `${user.displayName || 'NEXORA'} Пространство`,
            slug: 'primary-workspace',
            telegramIntegrationMode: 'demonstration',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          const userRef = doc(db, 'users', user.uid);
          batch.set(userRef, {
            uid: user.uid,
            email: user.email || 'user@nexora.app',
            displayName: user.displayName || user.email?.split('@')[0] || 'Владелец пространства',
            role: 'member',
            activeWorkspaceId: userWorkspaceId,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          batch.set(doc(db, 'workspaces', userWorkspaceId, 'subscriptions', 'sub_default'), {
            ...INITIAL_SUBSCRIPTION,
            ownerId: user.uid,
            workspaceId: userWorkspaceId,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          for (const acc of INITIAL_CONNECTED_ACCOUNTS) {
            batch.set(doc(db, 'workspaces', userWorkspaceId, 'connectedAccounts', acc.id), {
              ...acc,
              ownerId: user.uid,
              workspaceId: userWorkspaceId,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          for (const comm of INITIAL_COMMUNITIES) {
            batch.set(doc(db, 'workspaces', userWorkspaceId, 'communities', comm.id), {
              ...comm,
              ownerId: user.uid,
              workspaceId: userWorkspaceId,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          for (const task of INITIAL_DISCOVERY_TASKS) {
            batch.set(doc(db, 'workspaces', userWorkspaceId, 'discoveryTasks', task.id), {
              id: task.id,
              ownerId: user.uid,
              workspaceId: userWorkspaceId,
              seedReference: task.seedReference,
              status: task.status,
              resultsCount: task.resultsCount,
              providerMode: task.providerMode,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          for (const pTask of INITIAL_PARSER_TASKS) {
            batch.set(doc(db, 'workspaces', userWorkspaceId, 'parserTasks', pTask.id), {
              id: pTask.id,
              ownerId: user.uid,
              workspaceId: userWorkspaceId,
              sourceReference: pTask.sourceReference,
              sourceType: pTask.sourceType,
              status: pTask.status,
              sampleLimit: pTask.sampleLimit,
              collectedCount: pTask.collectedCount,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          for (const comp of INITIAL_COMPETITORS) {
            batch.set(doc(db, 'workspaces', userWorkspaceId, 'competitors', comp.id), {
              ...comp,
              ownerId: user.uid,
              workspaceId: userWorkspaceId,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          for (const rep of INITIAL_REPORTS) {
            batch.set(doc(db, 'workspaces', userWorkspaceId, 'analysisReports', rep.id), {
              id: rep.id,
              ownerId: user.uid,
              workspaceId: userWorkspaceId,
              title: rep.title,
              reportType: rep.reportType,
              targetUsername: rep.targetUsername,
              summary: rep.summary,
              dataSource: rep.dataSource,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          for (const camp of INITIAL_CAMPAIGNS) {
            batch.set(doc(db, 'workspaces', userWorkspaceId, 'campaigns', camp.id), {
              ...camp,
              ownerId: user.uid,
              workspaceId: userWorkspaceId,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          for (const wf of INITIAL_WORKFLOWS) {
            batch.set(doc(db, 'workspaces', userWorkspaceId, 'automationWorkflows', wf.id), {
              ...wf,
              ownerId: user.uid,
              workspaceId: userWorkspaceId,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          for (const ex of INITIAL_EXECUTIONS) {
            batch.set(doc(db, 'workspaces', userWorkspaceId, 'workflowExecutions', ex.id), {
              id: ex.id,
              ownerId: user.uid,
              workspaceId: userWorkspaceId,
              workflowId: ex.workflowId,
              workflowName: ex.workflowName,
              status: ex.status,
              durationMs: ex.durationMs,
              summary: ex.summary,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          for (const notif of INITIAL_NOTIFICATIONS) {
            batch.set(doc(db, 'workspaces', userWorkspaceId, 'notifications', notif.id), {
              id: notif.id,
              ownerId: user.uid,
              workspaceId: userWorkspaceId,
              title: notif.title,
              category: notif.category,
              read: notif.read,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          for (const u of INITIAL_USAGE) {
            batch.set(doc(db, 'workspaces', userWorkspaceId, 'usageRecords', u.id), {
              ...u,
              ownerId: user.uid,
              workspaceId: userWorkspaceId,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          for (const conv of INITIAL_CONVERSATIONS) {
            batch.set(doc(db, 'workspaces', userWorkspaceId, 'aiConversations', conv.id), {
              ...conv,
              ownerId: user.uid,
              workspaceId: userWorkspaceId,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          await batch.commit();
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `${userPath} / ${wsPath}`);
      }

      if (cancelled) return;

      unsubs.push(
        onSnapshot(
          doc(db, 'workspaces', userWorkspaceId),
          (snap) => {
            if (snap.exists()) {
              const d = snap.data();
              setWorkspace({
                id: d.id,
                ownerId: d.ownerId,
                name: d.name,
                slug: d.slug,
                telegramIntegrationMode: d.telegramIntegrationMode,
              });
            }
          },
          (error) => handleFirestoreError(error, OperationType.GET, wsPath)
        )
      );

      const subListen = <T,>(
        subName: string,
        setter: React.Dispatch<React.SetStateAction<T[]>>
      ) => {
        const colPath = `workspaces/${userWorkspaceId}/${subName}`;
        const q = query(collection(db, 'workspaces', userWorkspaceId, subName), where('ownerId', '==', user.uid));
        unsubs.push(
          onSnapshot(
            q,
            (snap) => {
              const items = snap.docs.map((docSnap) => docSnap.data() as T);
              setter(items);
            },
            (error) => handleFirestoreError(error, OperationType.LIST, colPath)
          )
        );
      };

      const subPath = `workspaces/${userWorkspaceId}/subscriptions`;
      unsubs.push(
        onSnapshot(
          query(collection(db, 'workspaces', userWorkspaceId, 'subscriptions'), where('ownerId', '==', user.uid)),
          (snap) => {
            if (!snap.empty) {
              setSubscription(snap.docs[0].data() as Subscription);
            }
          },
          (error) => handleFirestoreError(error, OperationType.LIST, subPath)
        )
      );

      subListen<ConnectedAccount>('connectedAccounts', setConnectedAccounts);
      subListen<Community>('communities', setCommunities);
      subListen<DiscoveryTask>('discoveryTasks', setDiscoveryTasks);
      subListen<ParserTask>('parserTasks', setParserTasks);
      subListen<Competitor>('competitors', setCompetitors);
      subListen<AnalysisReport>('analysisReports', setReports);
      subListen<Campaign>('campaigns', setCampaigns);
      subListen<AutomationWorkflow>('automationWorkflows', setWorkflows);
      subListen<WorkflowExecution>('workflowExecutions', setExecutions);
      subListen<NotificationItem>('notifications', setNotifications);
      subListen<UsageRecord>('usageRecords', setUsageRecords);
      subListen<AIConversation>('aiConversations', setConversations);

      setIsLoadingData(false);
    }

    void bootstrapAndSubscribe();

    return () => {
      cancelled = true;
      unsubs.forEach((u) => u());
    };
  }, [authReady, user]);

  const activeWsId = isCloudSynced && user ? `ws_${user.uid.slice(0, 16)}` : DEMO_WORKSPACE_ID;
  const activeOwnerId = isCloudSynced && user ? user.uid : 'demo_user';

  const incrementUsage = async (metricKey: UsageRecord['metricKey']) => {
    const target = usageRecords.find((u) => u.metricKey === metricKey);
    if (!target) return;
    const nextUsed = target.usedCount + 1;
    if (isCloudSynced && user) {
      const path = `workspaces/${activeWsId}/usageRecords/${target.id}`;
      try {
        await updateDoc(doc(db, 'workspaces', activeWsId, 'usageRecords', target.id), {
          usedCount: nextUsed,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    } else {
      setUsageRecords((prev) =>
        prev.map((u) => (u.id === target.id ? { ...u, usedCount: nextUsed } : u))
      );
    }
  };

  const runDiscovery = async (seedReference: string) => {
    const trimmed = seedReference.trim();
    if (trimmed.length < 2) {
      pushToast({ title: 'Некорректная ссылка', description: 'Укажите @username или ссылку вида t.me/.', variant: 'warning' });
      return;
    }

    const res = await fetch('/api/telegram/discover', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ seedReference: trimmed }),
    });
    const data = await res.json();
    if (!res.ok) {
      pushToast({ title: 'Ошибка поиска', description: data.message || 'Не удалось выполнить поиск.', variant: 'error' });
      return;
    }

    const taskId = makeId('disc');
    const newTask: DiscoveryTask = {
      id: taskId,
      ownerId: activeOwnerId,
      workspaceId: activeWsId,
      seedReference: trimmed,
      status: 'Completed',
      resultsCount: data.results?.length || 0,
      providerMode: data.providerMode === 'configured' ? 'telegram_api' : 'demonstration',
      createdAtLabel: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };

    const existingUsernames = new Set(communities.map((c) => c.username.toLowerCase()));
    const newCommunities: Community[] = (data.results || [])
      .filter((r: { username: string }) => !existingUsernames.has(r.username.toLowerCase()))
      .map((r: {
        name: string;
        username: string;
        category: string;
        language: string;
        estimatedAudienceSize: number;
        activityLevel: 'High' | 'Medium' | 'Low';
        similarityScore: number;
        dataSource: 'Demo Dataset' | 'Public Directory';
        description: string;
        discoveredAt: string;
      }) => ({
        id: makeId('comm'),
        ownerId: activeOwnerId,
        workspaceId: activeWsId,
        name: r.name,
        username: r.username,
        category: r.category,
        language: r.language,
        estimatedAudienceSize: r.estimatedAudienceSize,
        activityLevel: r.activityLevel,
        similarityScore: r.similarityScore,
        dataSource: r.dataSource,
        saved: false,
        description: r.description,
        discoveredAt: r.discoveredAt,
      }));

    if (isCloudSynced && user) {
      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'workspaces', activeWsId, 'discoveryTasks', taskId), {
          id: newTask.id,
          ownerId: activeOwnerId,
          workspaceId: activeWsId,
          seedReference: newTask.seedReference,
          status: newTask.status,
          resultsCount: newTask.resultsCount,
          providerMode: newTask.providerMode,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        for (const comm of newCommunities) {
          batch.set(doc(db, 'workspaces', activeWsId, 'communities', comm.id), {
            ...comm,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `workspaces/${activeWsId}/discoveryTasks`);
      }
    } else {
      setDiscoveryTasks((prev) => [newTask, ...prev]);
      if (newCommunities.length > 0) {
        setCommunities((prev) => [...newCommunities, ...prev]);
      }
    }

    await incrementUsage('discoveries');
    pushToast({
      title: 'Поиск завершён (Демо-база)',
      description: `Оценено сообществ по запросу ${trimmed}: ${data.results?.length || 0}.`,
      variant: 'success',
    });
  };

  const toggleSaveCommunity = async (communityId: string) => {
    const target = communities.find((c) => c.id === communityId);
    if (!target) return;
    const nextSaved = !target.saved;

    if (isCloudSynced && user) {
      const path = `workspaces/${activeWsId}/communities/${communityId}`;
      try {
        await updateDoc(doc(db, 'workspaces', activeWsId, 'communities', communityId), {
          saved: nextSaved,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    } else {
      setCommunities((prev) =>
        prev.map((c) => (c.id === communityId ? { ...c, saved: nextSaved } : c))
      );
    }

    pushToast({
      title: nextSaved ? 'Добавлено в избранное' : 'Удалено из избранного',
      description: target.name,
      variant: 'info',
    });
  };

  const runParserTask = async (
    sourceReference: string,
    sourceType: ParserTask['sourceType'],
    sampleLimit: number
  ) => {
    const res = await fetch('/api/telegram/parse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sourceReference, sourceType, sampleLimit }),
    });
    const data = await res.json();
    if (!res.ok) {
      pushToast({ title: 'Ошибка парсинга', description: data.message, variant: 'error' });
      return;
    }

    const taskId = makeId('parse');
    const newTask: ParserTask = {
      id: taskId,
      ownerId: activeOwnerId,
      workspaceId: activeWsId,
      sourceReference,
      sourceType,
      status: 'Completed',
      sampleLimit,
      collectedCount: data.collectedCount || 0,
      createdAtLabel: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };

    if (isCloudSynced && user) {
      const path = `workspaces/${activeWsId}/parserTasks/${taskId}`;
      try {
        await setDoc(doc(db, 'workspaces', activeWsId, 'parserTasks', taskId), {
          id: newTask.id,
          ownerId: activeOwnerId,
          workspaceId: activeWsId,
          sourceReference: newTask.sourceReference,
          sourceType: newTask.sourceType,
          status: newTask.status,
          sampleLimit: newTask.sampleLimit,
          collectedCount: newTask.collectedCount,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    } else {
      setParserTasks((prev) => [newTask, ...prev]);
    }

    if (Array.isArray(data.records)) {
      setParsedRecords((prev) => [...data.records, ...prev].slice(0, 40));
    }

    pushToast({
      title: 'Публичные метаданные собраны (Демо)',
      description: `Получено записей для ${sourceReference}: ${data.collectedCount || 0}.`,
      variant: 'success',
    });
  };

  const addCompetitor = async (input: { name: string; username: string; category: string }) => {
    const id = makeId('comp');
    const normalizedHandle = input.username.startsWith('@') ? input.username : `@${input.username}`;
    const newComp: Competitor = {
      id,
      ownerId: activeOwnerId,
      workspaceId: activeWsId,
      name: input.name.trim(),
      username: normalizedHandle.trim(),
      category: input.category,
      estimatedAudienceSize: 18000 + Math.floor(Math.random() * 26000),
      weeklyGrowthPct: Number((2.1 + Math.random() * 3.8).toFixed(1)),
      postsPerWeek: 8 + Math.floor(Math.random() * 9),
      engagementRatePct: Number((12.5 + Math.random() * 9.0).toFixed(1)),
      dataSource: 'Demo Dataset',
    };

    if (isCloudSynced && user) {
      const path = `workspaces/${activeWsId}/competitors/${id}`;
      try {
        await setDoc(doc(db, 'workspaces', activeWsId, 'competitors', id), {
          ...newComp,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    } else {
      setCompetitors((prev) => [newComp, ...prev]);
    }
    pushToast({ title: 'Конкурент добавлен', description: `${newComp.name} (${newComp.username})`, variant: 'success' });
  };

  const removeCompetitor = async (competitorId: string) => {
    if (isCloudSynced && user) {
      const path = `workspaces/${activeWsId}/competitors/${competitorId}`;
      try {
        await deleteDoc(doc(db, 'workspaces', activeWsId, 'competitors', competitorId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    } else {
      setCompetitors((prev) => prev.filter((c) => c.id !== competitorId));
    }
    pushToast({ title: 'Конкурент удалён из мониторинга', variant: 'info' });
  };

  const createReport = async (input: Omit<AnalysisReport, 'id' | 'ownerId' | 'workspaceId'>) => {
    const id = makeId('rep');
    const report: AnalysisReport = {
      ...input,
      id,
      ownerId: activeOwnerId,
      workspaceId: activeWsId,
      createdAtLabel: new Date().toISOString().split('T')[0],
    };

    if (isCloudSynced && user) {
      const path = `workspaces/${activeWsId}/analysisReports/${id}`;
      try {
        await setDoc(doc(db, 'workspaces', activeWsId, 'analysisReports', id), {
          id: report.id,
          ownerId: activeOwnerId,
          workspaceId: activeWsId,
          title: report.title,
          reportType: report.reportType,
          targetUsername: report.targetUsername,
          summary: report.summary.slice(0, 5000),
          dataSource: report.dataSource,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    } else {
      setReports((prev) => [report, ...prev]);
    }

    await incrementUsage('analyses');
    pushToast({ title: 'Отчёт сохранён в библиотеку', description: report.title, variant: 'success' });
  };

  const createCampaign = async (input: {
    name: string;
    objective: string;
    targetCount: number;
    scheduledDate: string;
  }) => {
    const id = makeId('camp');
    const camp: Campaign = {
      id,
      ownerId: activeOwnerId,
      workspaceId: activeWsId,
      name: input.name.trim(),
      objective: input.objective.trim(),
      status: 'Scheduled',
      targetCount: input.targetCount,
      scheduledDate: input.scheduledDate,
      deliveryProgressPct: 0,
    };

    if (isCloudSynced && user) {
      const path = `workspaces/${activeWsId}/campaigns/${id}`;
      try {
        await setDoc(doc(db, 'workspaces', activeWsId, 'campaigns', id), {
          ...camp,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    } else {
      setCampaigns((prev) => [camp, ...prev]);
    }

    await incrementUsage('campaigns');
    pushToast({ title: 'Кампания запланирована', description: camp.name, variant: 'success' });
  };

  const updateCampaignStatus = async (campaignId: string, status: CampaignStatus) => {
    const target = campaigns.find((c) => c.id === campaignId);
    if (!target) return;
    if (target.status === 'Completed' || target.status === 'Failed') {
      pushToast({ title: 'Кампания завершена', description: 'Статус завершённых или ошибочных кампаний заблокирован.', variant: 'warning' });
      return;
    }

    const nextProgress = status === 'Completed' ? 100 : status === 'Running' ? Math.max(25, target.deliveryProgressPct) : target.deliveryProgressPct;

    if (isCloudSynced && user) {
      const path = `workspaces/${activeWsId}/campaigns/${campaignId}`;
      try {
        await updateDoc(doc(db, 'workspaces', activeWsId, 'campaigns', campaignId), {
          status,
          deliveryProgressPct: nextProgress,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    } else {
      setCampaigns((prev) =>
        prev.map((c) => (c.id === campaignId ? { ...c, status, deliveryProgressPct: nextProgress } : c))
      );
    }

    pushToast({ title: 'Статус кампании обновлён', description: target.name, variant: 'info' });
  };

  const saveWorkflow = async (workflow: AutomationWorkflow) => {
    if (isCloudSynced && user) {
      const path = `workspaces/${activeWsId}/automationWorkflows/${workflow.id}`;
      try {
        await updateDoc(doc(db, 'workspaces', activeWsId, 'automationWorkflows', workflow.id), {
          name: workflow.name,
          description: workflow.description,
          steps: workflow.steps,
          enabled: workflow.enabled,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    } else {
      setWorkflows((prev) => prev.map((w) => (w.id === workflow.id ? workflow : w)));
    }
    pushToast({ title: 'Сценарий сохранён', description: workflow.name, variant: 'success' });
  };

  const createWorkflow = async (input: { name: string; description: string; steps: WorkflowStep[] }) => {
    const id = makeId('wf');
    const wf: AutomationWorkflow = {
      id,
      ownerId: activeOwnerId,
      workspaceId: activeWsId,
      name: input.name.trim(),
      description: input.description.trim(),
      enabled: true,
      steps: input.steps,
      lastRunStatus: 'Never',
    };

    if (isCloudSynced && user) {
      const path = `workspaces/${activeWsId}/automationWorkflows/${id}`;
      try {
        await setDoc(doc(db, 'workspaces', activeWsId, 'automationWorkflows', id), {
          ...wf,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    } else {
      setWorkflows((prev) => [wf, ...prev]);
    }
    pushToast({ title: 'Сценарий создан', description: wf.name, variant: 'success' });
  };

  const duplicateWorkflow = async (workflowId: string) => {
    const src = workflows.find((w) => w.id === workflowId);
    if (!src) return;
    await createWorkflow({
      name: `${src.name} (копия)`,
      description: src.description,
      steps: src.steps.map((s) => ({ ...s, id: makeId('step') })),
    });
  };

  const runWorkflow = async (workflowId: string) => {
    const wf = workflows.find((w) => w.id === workflowId);
    if (!wf) return;

    const execId = makeId('exec');
    const exec: WorkflowExecution = {
      id: execId,
      ownerId: activeOwnerId,
      workspaceId: activeWsId,
      workflowId: wf.id,
      workflowName: wf.name,
      status: 'Completed',
      durationMs: 1200 + wf.steps.length * 380,
      summary: `Выполнено шагов в демонстрационном конвейере: ${wf.steps.length}.`,
      timestampLabel: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };

    if (isCloudSynced && user) {
      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'workspaces', activeWsId, 'workflowExecutions', execId), {
          id: exec.id,
          ownerId: activeOwnerId,
          workspaceId: activeWsId,
          workflowId: exec.workflowId,
          workflowName: exec.workflowName,
          status: exec.status,
          durationMs: exec.durationMs,
          summary: exec.summary,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'workspaces', activeWsId, 'automationWorkflows', wf.id), {
          lastRunStatus: 'Completed',
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `workspaces/${activeWsId}/workflowExecutions`);
      }
    } else {
      setExecutions((prev) => [exec, ...prev]);
      setWorkflows((prev) =>
        prev.map((w) => (w.id === wf.id ? { ...w, lastRunStatus: 'Completed' } : w))
      );
    }

    pushToast({ title: 'Сценарий выполнен', description: `${wf.name} (${exec.durationMs} мс)`, variant: 'success' });
  };

  const connectTelegramAccount = async (input: {
    provider: ConnectedAccount['provider'];
    accountIdentifier: string;
    displayLabel: string;
  }) => {
    const id = makeId('acc');
    const acc: ConnectedAccount = {
      id,
      ownerId: activeOwnerId,
      workspaceId: activeWsId,
      provider: input.provider,
      accountIdentifier: input.accountIdentifier.trim(),
      displayLabel: input.displayLabel.trim(),
      status: integrations.telegram.configured ? 'Connected' : 'Demonstration',
      permissions: ['public_channel_stats:read', 'authorized_post_schedule:write'],
      healthStatus: 'Healthy',
      connectedAt: new Date().toISOString().split('T')[0],
    };

    if (isCloudSynced && user) {
      const path = `workspaces/${activeWsId}/connectedAccounts/${id}`;
      try {
        await setDoc(doc(db, 'workspaces', activeWsId, 'connectedAccounts', id), {
          ...acc,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    } else {
      setConnectedAccounts((prev) => [acc, ...prev]);
    }
    pushToast({ title: 'Коннектор добавлен', description: acc.accountIdentifier, variant: 'success' });
  };

  const disconnectAccount = async (accountId: string) => {
    if (isCloudSynced && user) {
      const path = `workspaces/${activeWsId}/connectedAccounts/${accountId}`;
      try {
        await updateDoc(doc(db, 'workspaces', activeWsId, 'connectedAccounts', accountId), {
          status: 'Disconnected',
          healthStatus: 'Offline',
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    } else {
      setConnectedAccounts((prev) =>
        prev.map((a) => (a.id === accountId ? { ...a, status: 'Disconnected', healthStatus: 'Offline' } : a))
      );
    }
    pushToast({ title: 'Коннектор отключён', variant: 'info' });
  };

  const markNotificationRead = async (notificationId: string) => {
    if (isCloudSynced && user) {
      const path = `workspaces/${activeWsId}/notifications/${notificationId}`;
      try {
        await updateDoc(doc(db, 'workspaces', activeWsId, 'notifications', notificationId), {
          read: true,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    } else {
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
      );
    }
  };

  const markAllNotificationsRead = async () => {
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;

    if (isCloudSynced && user) {
      try {
        const batch = writeBatch(db);
        for (const n of unread) {
          batch.update(doc(db, 'workspaces', activeWsId, 'notifications', n.id), {
            read: true,
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `workspaces/${activeWsId}/notifications`);
      }
    } else {
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    }
  };

  const changePlan = async (planId: PlanId) => {
    const res = await fetch('/api/billing/checkout-preview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ planId }),
    });
    const preview = await res.json();
    const plan = PLAN_CATALOG[planId];

    if (isCloudSynced && user) {
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'workspaces', activeWsId, 'subscriptions', subscription.id), {
          planId,
          monthlyPriceUsd: plan.priceUsd,
          status: preview.stripeConfigured ? 'active' : 'test_mode',
          billingMode: preview.billingMode,
          updatedAt: serverTimestamp(),
        });
        for (const u of usageRecords) {
          batch.update(doc(db, 'workspaces', activeWsId, 'usageRecords', u.id), {
            limitCount: plan.limits[u.metricKey],
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `workspaces/${activeWsId}/subscriptions`);
      }
    } else {
      setSubscription((prev) => ({
        ...prev,
        planId,
        monthlyPriceUsd: plan.priceUsd,
        status: preview.stripeConfigured ? 'active' : 'test_mode',
      }));
      setUsageRecords((prev) =>
        prev.map((u) => ({ ...u, limitCount: plan.limits[u.metricKey] }))
      );
    }

    pushToast({
      title: `Активирован тариф ${plan.name} (${preview.stripeConfigured ? 'Боевой' : 'Тестовый режим'})`,
      description: preview.message,
      variant: 'success',
    });
  };

  const updateWorkspaceName = async (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const slug = trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'workspace';

    if (isCloudSynced && user) {
      const path = `workspaces/${activeWsId}`;
      try {
        await updateDoc(doc(db, 'workspaces', activeWsId), {
          name: trimmed,
          slug,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    } else {
      setWorkspace((prev) => ({ ...prev, name: trimmed, slug }));
    }
    pushToast({ title: 'Пространство обновлено', description: trimmed, variant: 'success' });
  };

  const createConversation = async (title = 'Новый диалог'): Promise<string> => {
    const id = makeId('conv');
    const conv: AIConversation = {
      id,
      ownerId: activeOwnerId,
      workspaceId: activeWsId,
      title,
      messages: [],
    };
    if (isCloudSynced && user) {
      const path = `workspaces/${activeWsId}/aiConversations/${id}`;
      try {
        await setDoc(doc(db, 'workspaces', activeWsId, 'aiConversations', id), {
          ...conv,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    } else {
      setConversations((prev) => [conv, ...prev]);
    }
    return id;
  };

  const appendMessagesToConversation = async (
    conversationId: string,
    messages: AIMessage[],
    title?: string
  ) => {
    const existing = conversations.find((c) => c.id === conversationId);
    const nextMessages = [...(existing?.messages || []), ...messages].slice(-60);
    const nextTitle = title || existing?.title || 'Диалог аналитики';

    if (isCloudSynced && user) {
      const path = `workspaces/${activeWsId}/aiConversations/${conversationId}`;
      try {
        await updateDoc(doc(db, 'workspaces', activeWsId, 'aiConversations', conversationId), {
          title: nextTitle,
          messages: nextMessages,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    } else {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === conversationId ? { ...c, title: nextTitle, messages: nextMessages } : c
        )
      );
    }

    await incrementUsage('aiQueries');
  };

  const clearConversation = async (conversationId: string) => {
    if (isCloudSynced && user) {
      const path = `workspaces/${activeWsId}/aiConversations/${conversationId}`;
      try {
        await updateDoc(doc(db, 'workspaces', activeWsId, 'aiConversations', conversationId), {
          messages: [],
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    } else {
      setConversations((prev) =>
        prev.map((c) => (c.id === conversationId ? { ...c, messages: [] } : c))
      );
    }
    pushToast({ title: 'История диалога очищена', variant: 'info' });
  };

  const deleteConversation = async (conversationId: string) => {
    if (isCloudSynced && user) {
      const path = `workspaces/${activeWsId}/aiConversations/${conversationId}`;
      try {
        await deleteDoc(doc(db, 'workspaces', activeWsId, 'aiConversations', conversationId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    } else {
      setConversations((prev) => prev.filter((c) => c.id !== conversationId));
    }
  };

  return (
    <WorkspaceContext.Provider
      value={{
        activeSection,
        setActiveSection,
        selectedCommunityId,
        setSelectedCommunityId,
        globalSearch,
        setGlobalSearch,
        isCloudSynced,
        isLoadingData,
        integrations,
        workspace,
        subscription,
        connectedAccounts,
        communities,
        discoveryTasks,
        parserTasks,
        parsedRecords,
        competitors,
        reports,
        campaigns,
        workflows,
        executions,
        notifications,
        usageRecords,
        conversations,
        toasts,
        pushToast,
        dismissToast,
        runDiscovery,
        toggleSaveCommunity,
        runParserTask,
        addCompetitor,
        removeCompetitor,
        createReport,
        createCampaign,
        updateCampaignStatus,
        saveWorkflow,
        createWorkflow,
        duplicateWorkflow,
        runWorkflow,
        connectTelegramAccount,
        disconnectAccount,
        markNotificationRead,
        markAllNotificationsRead,
        changePlan,
        updateWorkspaceName,
        createConversation,
        appendMessagesToConversation,
        clearConversation,
        deleteConversation,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
