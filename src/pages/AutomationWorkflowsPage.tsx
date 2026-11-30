import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Copy, Play, Plus, Save, Trash2 } from 'lucide-react';
import { useWorkspace } from '../contexts/WorkspaceContext';
import type { WorkflowStep, WorkflowStepKind } from '../types/nexora';
import { translateStepKind } from '../lib/i18n';
import {
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  SelectField,
  StatusText,
  Surface,
} from '../components/ui/Primitives';
import { NodeConduitIcon } from '../components/ui/Icons';

const STEP_KINDS: WorkflowStepKind[] = [
  'Trigger',
  'Data Collection',
  'Analysis',
  'AI Recommendation',
  'Report',
];

export function AutomationWorkflowsPage() {
  const {
    workflows,
    executions,
    saveWorkflow,
    createWorkflow,
    duplicateWorkflow,
    runWorkflow,
  } = useWorkspace();

  const [selectedId, setSelectedId] = useState(workflows[0]?.id || '');
  const selectedWorkflow = workflows.find((w) => w.id === selectedId) || workflows[0];
  const [selectedStepId, setSelectedStepId] = useState<string | null>(
    selectedWorkflow?.steps[0]?.id || null
  );

  const [draftSteps, setDraftSteps] = useState<WorkflowStep[] | null>(null);
  const steps = draftSteps ?? selectedWorkflow?.steps ?? [];
  const activeStep = steps.find((s) => s.id === selectedStepId) || steps[0] || null;

  const selectWorkflow = (id: string) => {
    setSelectedId(id);
    setDraftSteps(null);
    const next = workflows.find((w) => w.id === id);
    setSelectedStepId(next?.steps[0]?.id || null);
  };

  const handleAddStep = () => {
    if (steps.length >= 12) return;
    const newStep: WorkflowStep = {
      id: `step_${Date.now().toString(36)}`,
      kind: 'Analysis',
      title: 'Новый аналитический этап',
      configSummary: 'Проверка пороговых значений публичных метрик',
    };
    setDraftSteps([...steps, newStep]);
    setSelectedStepId(newStep.id);
  };

  const handleRemoveStep = (stepId: string) => {
    if (steps.length <= 1) return;
    const next = steps.filter((s) => s.id !== stepId);
    setDraftSteps(next);
    if (selectedStepId === stepId) setSelectedStepId(next[0]?.id || null);
  };

  const handleMoveStep = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= steps.length) return;
    const copy = [...steps];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    setDraftSteps(copy);
  };

  const handleUpdateStep = (stepId: string, patch: Partial<WorkflowStep>) => {
    setDraftSteps(steps.map((s) => (s.id === stepId ? { ...s, ...patch } : s)));
  };

  const handleSave = async () => {
    if (!selectedWorkflow) return;
    await saveWorkflow({
      ...selectedWorkflow,
      steps,
    });
    setDraftSteps(null);
  };

  const handleCreateNew = async () => {
    await createWorkflow({
      name: `Пользовательский пайплайн ${workflows.length + 1}`,
      description: 'Триггер -> Сбор данных -> Аналитика -> ИИ-рекомендация -> Отчёт',
      steps: [
        { id: 's1', kind: 'Trigger', title: 'Ручной или плановый запуск', configSummary: 'Ежедневно в 09:00 UTC' },
        { id: 's2', kind: 'Data Collection', title: 'Скан публичного каталога', configSummary: 'Источник: @demo_ai_builders' },
        { id: 's3', kind: 'AI Recommendation', title: 'Синтез Gemini AI', configSummary: 'Модель: gemini-4-hydrogen' },
        { id: 's4', kind: 'Report', title: 'Публикация отчёта', configSummary: 'Сохранение в библиотеку отчётов' },
      ],
    });
  };

  const stepKindOptions = STEP_KINDS.map((k) => ({
    value: k,
    label: translateStepKind(k),
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Оркестрация аналитических графов"
        title="Сценарии автоматизации"
        subtitle="Конструктор многоэтапных аналитических пайплайнов с настраиваемыми шагами и журналом выполнений."
        actions={
          <>
            <SecondaryButton onClick={() => void handleCreateNew()}>
              <Plus className="w-3.5 h-3.5 stroke-[1.5]" />
              Новый сценарий
            </SecondaryButton>
            {selectedWorkflow && (
              <PrimaryButton onClick={() => void runWorkflow(selectedWorkflow.id)}>
                <Play className="w-3.5 h-3.5 stroke-[1.75]" />
                Запустить
              </PrimaryButton>
            )}
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Workflow Selector Rail */}
        <Surface className="lg:col-span-3 p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5">
            <span className="text-xs font-medium text-[#F5F5F7]">Сохранённые сценарии</span>
            <span className="text-[11px] font-mono text-[#787884] tabular-nums">
              {workflows.length}
            </span>
          </div>
          <div className="space-y-2">
            {workflows.map((wf) => {
              const selected = selectedWorkflow?.id === wf.id;
              return (
                <div
                  key={wf.id}
                  className={`relative p-3 rounded-[2px] border transition-colors ${
                    selected
                      ? 'bg-[#14141A] border-white/[0.22]'
                      : 'bg-[#08080B] border-white/[0.07] hover:border-white/[0.15]'
                  }`}
                >
                  {selected && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1.5 bottom-1.5 w-[2px] bg-[#E11D74]"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => selectWorkflow(wf.id)}
                    className="w-full text-left space-y-1.5"
                  >
                    <p className="text-xs font-medium text-[#F5F5F7] truncate">{wf.name}</p>
                    <div className="flex items-center justify-between text-[11px] text-[#686874]">
                      <span className="font-mono tabular-nums">{wf.steps.length} шаг.</span>
                      <StatusText status={wf.lastRunStatus} />
                    </div>
                  </button>
                  <div className="pt-2 mt-2 border-t border-white/[0.06] flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => void saveWorkflow({ ...wf, enabled: !wf.enabled })}
                      className={`text-[11px] font-mono ${
                        wf.enabled ? 'text-emerald-400' : 'text-[#686874]'
                      }`}
                    >
                      {wf.enabled ? 'Включён' : 'На паузе'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void duplicateWorkflow(wf.id)}
                      className="inline-flex items-center gap-1 text-[11px] text-[#8E8E98] hover:text-white transition-colors"
                    >
                      <Copy className="w-3 h-3 stroke-[1.5]" />
                      Дублировать
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </Surface>

        {/* Visual Sequential Node Canvas */}
        <Surface variant="stage" corners className="lg:col-span-5 p-6 space-y-4">
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] pb-3.5">
            <div className="min-w-0">
              <h2 className="text-sm font-medium text-[#F5F5F7] truncate">
                {selectedWorkflow?.name || 'Редактор сценария'}
              </h2>
              <p className="text-xs text-[#787884] truncate">{selectedWorkflow?.description}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <SecondaryButton onClick={handleAddStep} disabled={steps.length >= 12}>
                <Plus className="w-3.5 h-3.5 stroke-[1.5]" />
                Шаг
              </SecondaryButton>
              {draftSteps && (
                <PrimaryButton onClick={() => void handleSave()}>
                  <Save className="w-3.5 h-3.5 stroke-[1.75]" />
                  Сохранить
                </PrimaryButton>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            {steps.map((step, index) => {
              const isActive = activeStep?.id === step.id;
              return (
                <div key={step.id} className="space-y-1.5">
                  <div
                    onClick={() => setSelectedStepId(step.id)}
                    className={`relative cursor-pointer p-3.5 rounded-[2px] border transition-colors flex items-center justify-between gap-3 ${
                      isActive
                        ? 'bg-[#15151C] border-white/[0.24]'
                        : 'bg-[#09090D] border-white/[0.08] hover:border-white/[0.18]'
                    }`}
                  >
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-1.5 bottom-1.5 w-[2px] bg-[#E11D74]"
                      />
                    )}
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-[11px] font-mono text-[#D4D4DC] flex items-center gap-1.5">
                        <span className={isActive ? 'text-[#E11D74]' : 'text-[#686874]'}>
                          0{index + 1}.
                        </span>
                        <span>{translateStepKind(step.kind)}</span>
                      </p>
                      <p className="text-xs font-medium text-[#F5F5F7] truncate">{step.title}</p>
                      <p className="text-[11px] text-[#787884] truncate">{step.configSummary}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => handleMoveStep(index, -1)}
                        disabled={index === 0}
                        aria-label="Переместить шаг выше"
                        className="w-7 h-7 inline-flex items-center justify-center rounded-[2px] border border-white/[0.08] bg-[#0B0B0F] text-[#787884] hover:text-white hover:border-white/[0.22] disabled:opacity-30 transition-colors"
                      >
                        <ArrowUp className="w-3.5 h-3.5 stroke-[1.5]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveStep(index, 1)}
                        disabled={index === steps.length - 1}
                        aria-label="Переместить шаг ниже"
                        className="w-7 h-7 inline-flex items-center justify-center rounded-[2px] border border-white/[0.08] bg-[#0B0B0F] text-[#787884] hover:text-white hover:border-white/[0.22] disabled:opacity-30 transition-colors"
                      >
                        <ArrowDown className="w-3.5 h-3.5 stroke-[1.5]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveStep(step.id)}
                        disabled={steps.length <= 1}
                        aria-label="Удалить шаг"
                        className="w-7 h-7 inline-flex items-center justify-center rounded-[2px] border border-white/[0.08] bg-[#0B0B0F] text-[#787884] hover:text-rose-400 hover:border-rose-400/35 disabled:opacity-30 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5 stroke-[1.5]" />
                      </button>
                    </div>
                  </div>
                  {index < steps.length - 1 && (
                    <div className="flex justify-center">
                      <div className="w-px h-3.5 bg-white/20" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Surface>

        {/* Step Inspector */}
        <Surface className="lg:col-span-4 p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-white/[0.08] pb-3.5">
            <NodeConduitIcon className="w-4 h-4 text-[#A1A1AA]" />
            <h2 className="text-sm font-medium text-[#F5F5F7]">Параметры шага</h2>
          </div>

          {activeStep ? (
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-mono uppercase tracking-[0.12em] text-[#787884] mb-1.5">
                  Тип этапа
                </label>
                <SelectField
                  value={activeStep.kind}
                  onChange={(val) =>
                    handleUpdateStep(activeStep.id, { kind: val as WorkflowStepKind })
                  }
                  options={stepKindOptions}
                  ariaLabel="Тип этапа"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase tracking-[0.12em] text-[#787884] mb-1.5">
                  Название шага
                </label>
                <input
                  type="text"
                  value={activeStep.title}
                  onChange={(e) => handleUpdateStep(activeStep.id, { title: e.target.value })}
                  className="w-full px-3 py-2 text-xs nexora-field rounded-[2px]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase tracking-[0.12em] text-[#787884] mb-1.5">
                  Параметры и условия
                </label>
                <textarea
                  rows={3}
                  value={activeStep.configSummary}
                  onChange={(e) =>
                    handleUpdateStep(activeStep.id, { configSummary: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs nexora-field rounded-[2px] font-mono"
                />
              </div>

              {draftSteps && (
                <PrimaryButton onClick={() => void handleSave()} className="w-full">
                  <Save className="w-3.5 h-3.5 stroke-[1.75]" />
                  Применить и сохранить
                </PrimaryButton>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#686874]">
              Выберите шаг сценария, чтобы настроить его параметры.
            </p>
          )}
        </Surface>
      </div>

      {/* Execution History */}
      <Surface className="overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
          <h2 className="text-sm font-medium text-[#F5F5F7]">Журнал запусков</h2>
          <span className="text-[11px] font-mono text-[#787884] tabular-nums">
            {executions.length} запусков
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] bg-[#070709] text-[10px] font-mono uppercase tracking-[0.12em] text-[#787884]">
                <th className="py-3 px-4 font-medium">Сценарий</th>
                <th className="py-3 px-4 font-medium">Статус</th>
                <th className="py-3 px-4 font-medium text-right">Длительность</th>
                <th className="py-3 px-4 font-medium">Итог выполнения</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-xs">
              {executions.map((ex) => (
                <tr key={ex.id} className="hover:bg-white/[0.028] transition-colors">
                  <td className="py-3 px-4 font-medium text-[#F2F2F5]">{ex.workflowName}</td>
                  <td className="py-3 px-4">
                    <StatusText status={ex.status} />
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-[#8E8E98] tabular-nums">
                    {ex.durationMs} мс
                  </td>
                  <td className="py-3 px-4 text-[#D4D4DC]">{ex.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Surface>
    </div>
  );
}
