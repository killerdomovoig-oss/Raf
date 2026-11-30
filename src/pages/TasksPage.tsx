import React, { useMemo, useState } from 'react';
import { ListChecks, Play } from 'lucide-react';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { translateParserSourceType, translateStatus } from '../lib/i18n';
import {
  PageHeader,
  PrimaryButton,
  SegmentedTabs,
  StatusText,
  Surface,
} from '../components/ui/Primitives';

const TASK_TYPE_LABELS: Record<'All' | 'Discovery' | 'Parser' | 'Workflow', string> = {
  All: 'Все',
  Discovery: 'Поиск',
  Parser: 'Парсер',
  Workflow: 'Сценарии',
};

export function TasksPage() {
  const { discoveryTasks, parserTasks, executions, setActiveSection } = useWorkspace();
  const [typeFilter, setTypeFilter] = useState<'All' | 'Discovery' | 'Parser' | 'Workflow'>('All');

  const unifiedTasks = useMemo(() => {
    const d = discoveryTasks.map((t) => ({
      id: t.id,
      type: 'Discovery' as const,
      target: t.seedReference,
      status: t.status,
      detail: `${t.resultsCount} сообществ · ${translateStatus(t.providerMode)}`,
      timestamp: t.createdAtLabel || 'Недавно',
    }));
    const p = parserTasks.map((t) => ({
      id: t.id,
      type: 'Parser' as const,
      target: t.sourceReference,
      status: t.status,
      detail: `${translateParserSourceType(t.sourceType)} · ${t.collectedCount}/${t.sampleLimit} записей`,
      timestamp: t.createdAtLabel || 'Недавно',
    }));
    const w = executions.map((e) => ({
      id: e.id,
      type: 'Workflow' as const,
      target: e.workflowName,
      status: e.status,
      detail: `${e.durationMs} мс · ${e.summary}`,
      timestamp: e.timestampLabel || 'Недавно',
    }));
    const all = [...d, ...p, ...w];
    return typeFilter === 'All' ? all : all.filter((item) => item.type === typeFilter);
  }, [discoveryTasks, parserTasks, executions, typeFilter]);

  const tabItems = [
    {
      id: 'All' as const,
      label: TASK_TYPE_LABELS.All,
      count: discoveryTasks.length + parserTasks.length + executions.length,
    },
    { id: 'Discovery' as const, label: TASK_TYPE_LABELS.Discovery, count: discoveryTasks.length },
    { id: 'Parser' as const, label: TASK_TYPE_LABELS.Parser, count: parserTasks.length },
    { id: 'Workflow' as const, label: TASK_TYPE_LABELS.Workflow, count: executions.length },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Единая телеметрия операций"
        title="Задачи"
        subtitle="Журнал выполнения операций по модулям поиска групп, парсера и автоматизации."
        actions={
          <PrimaryButton onClick={() => setActiveSection('group-finder')}>
            <Play className="w-3.5 h-3.5 stroke-[1.75]" />
            Запустить новую задачу
          </PrimaryButton>
        }
      />

      <SegmentedTabs items={tabItems} value={typeFilter} onChange={setTypeFilter} />

      <Surface className="overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ListChecks className="w-4 h-4 text-[#A1A1AA] stroke-[1.5]" />
            <h2 className="text-sm font-medium text-[#F5F5F7]">Очередь задач</h2>
          </div>
          <span className="text-[11px] font-mono text-[#787884] tabular-nums">
            {unifiedTasks.length} задач
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] bg-[#070709] text-[10px] font-mono uppercase tracking-[0.12em] text-[#787884]">
                <th className="py-3 px-4 font-medium">Модуль</th>
                <th className="py-3 px-4 font-medium">Объект / Название задачи</th>
                <th className="py-3 px-4 font-medium">Статус</th>
                <th className="py-3 px-4 font-medium">Сводка результата</th>
                <th className="py-3 px-4 font-medium text-right">Время</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-xs">
              {unifiedTasks.map((task) => (
                <tr key={task.id} className="hover:bg-white/[0.028] transition-colors">
                  <td className="py-3 px-4 font-mono text-[#D4D4DC] whitespace-nowrap">
                    {TASK_TYPE_LABELS[task.type]}
                  </td>
                  <td className="py-3 px-4 font-medium text-[#F5F5F7]">{task.target}</td>
                  <td className="py-3 px-4">
                    <StatusText status={task.status} />
                  </td>
                  <td className="py-3 px-4 text-[#8E8E98]">{task.detail}</td>
                  <td className="py-3 px-4 text-right font-mono text-[#686874] tabular-nums whitespace-nowrap">
                    {task.timestamp}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Surface>
    </div>
  );
}
