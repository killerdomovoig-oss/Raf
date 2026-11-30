import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Megaphone, Pause, Play, Check, Plus, ShieldCheck } from 'lucide-react';
import { useWorkspace } from '../contexts/WorkspaceContext';
import type { CampaignStatus } from '../types/nexora';
import { translateStatus } from '../lib/i18n';
import {
  ChartTooltip,
  ModalShell,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  SegmentedTabs,
  StatusText,
  Surface,
} from '../components/ui/Primitives';

const STATUS_TABS: Array<'All' | CampaignStatus> = [
  'All',
  'Draft',
  'Scheduled',
  'Running',
  'Paused',
  'Completed',
  'Failed',
];

export function CampaignManagerPage() {
  const { campaigns, communities, createCampaign, updateCampaignStatus } = useWorkspace();

  const [statusFilter, setStatusFilter] = useState<'All' | CampaignStatus>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [objective, setObjective] = useState('');
  const [targetCount, setTargetCount] = useState(4);
  const [scheduledDate, setScheduledDate] = useState('2026-12-10');

  const filtered = useMemo(
    () => (statusFilter === 'All' ? campaigns : campaigns.filter((c) => c.status === statusFilter)),
    [campaigns, statusFilter]
  );

  const savedCount = communities.filter((c) => c.saved).length;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !objective.trim()) return;
    await createCampaign({ name, objective, targetCount, scheduledDate });
    setName('');
    setObjective('');
    setModalOpen(false);
  };

  const chartData = campaigns.map((c) => ({
    name: c.name.length > 18 ? `${c.name.slice(0, 18)}…` : c.name,
    progress: c.deliveryProgressPct,
    targets: c.targetCount,
  }));

  const tabItems = STATUS_TABS.map((tab) => ({
    id: tab,
    label: tab === 'All' ? 'Все' : translateStatus(tab),
    count:
      tab === 'All' ? campaigns.length : campaigns.filter((c) => c.status === tab).length,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Оркестрация партнёрств"
        title="Менеджер кампаний"
        subtitle="Организация согласованных партнёрств с каналами, планирование разрешённых размещений и контроль выполнения."
        actions={
          <PrimaryButton onClick={() => setModalOpen(true)}>
            <Plus className="w-3.5 h-3.5 stroke-[1.75]" />
            Новая кампания
          </PrimaryButton>
        }
      />

      <Surface className="px-5 py-3.5 flex items-start sm:items-center gap-3 text-xs text-[#8E8E98]">
        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5 sm:mt-0 stroke-[1.5]" />
        <span>
          Только авторизованная автоматизация: кампании требуют подтверждённого согласия владельцев каналов и соблюдают лимиты API. Нежелательные рассылки и массовые инвайты заблокированы.
        </span>
      </Surface>

      <SegmentedTabs items={tabItems} value={statusFilter} onChange={setStatusFilter} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Surface corners className="lg:col-span-4 p-6 space-y-4">
          <div className="border-b border-white/[0.07] pb-3">
            <h2 className="text-sm font-medium text-[#F5F5F7]">Прогресс выполнения</h2>
            <p className="text-xs text-[#686874]">Статус запланированных размещений (Демо)</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.045)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" stroke="#686874" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#686874" fontSize={10} tickLine={false} axisLine={false} domain={[0, 100]} />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                  content={<ChartTooltip />}
                />
                <Bar dataKey="progress" name="Выполнено %" fill="#E4E4EA" radius={[1, 1, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Surface>

        <Surface className="lg:col-span-8 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#A1A1AA] stroke-[1.5]" />
              <h2 className="text-sm font-medium text-[#F5F5F7]">Очередь кампаний</h2>
            </div>
            <span className="text-[11px] font-mono text-[#787884] tabular-nums">
              {savedCount} сохран. каналов готово
            </span>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {filtered.length === 0 ? (
              <div className="p-10 text-center text-xs text-[#686874]">
                Нет кампаний с выбранным статусом.
              </div>
            ) : (
              filtered.map((camp) => {
                const isLocked = camp.status === 'Completed' || camp.status === 'Failed';
                return (
                  <div
                    key={camp.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-white/[0.028] transition-colors"
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex items-center gap-3">
                        <h3 className="text-xs font-medium text-[#F5F5F7] truncate">{camp.name}</h3>
                        <StatusText status={camp.status} />
                      </div>
                      <p className="text-xs text-[#8E8E98] leading-relaxed">{camp.objective}</p>
                      <div className="flex flex-wrap items-center gap-4 pt-1">
                        <p className="text-[11px] font-mono text-[#686874] tabular-nums">
                          {camp.targetCount} целевых каналов · Дата: {camp.scheduledDate}
                        </p>
                        <div className="flex items-center gap-2">
                          <div className="w-24 h-1.5 bg-[#121218] border border-white/[0.06] rounded-[1px] overflow-hidden">
                            <div
                              className="h-full bg-[#E11D74] rounded-[1px]"
                              style={{ width: `${camp.deliveryProgressPct}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-mono text-[#F2F2F5] tabular-nums">
                            {camp.deliveryProgressPct}%
                          </span>
                        </div>
                      </div>
                    </div>

                    {!isLocked && (
                      <div className="flex items-center gap-2 shrink-0">
                        {camp.status !== 'Running' && (
                          <SecondaryButton onClick={() => void updateCampaignStatus(camp.id, 'Running')}>
                            <Play className="w-3 h-3 text-emerald-400 stroke-[1.5]" />
                            Запустить
                          </SecondaryButton>
                        )}
                        {camp.status === 'Running' && (
                          <SecondaryButton onClick={() => void updateCampaignStatus(camp.id, 'Paused')}>
                            <Pause className="w-3 h-3 text-amber-400 stroke-[1.5]" />
                            Пауза
                          </SecondaryButton>
                        )}
                        <SecondaryButton onClick={() => void updateCampaignStatus(camp.id, 'Completed')}>
                          <Check className="w-3 h-3 text-[#E4E4EA] stroke-[1.5]" />
                          Завершить
                        </SecondaryButton>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </Surface>
      </div>

      <ModalShell
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Запланировать кампанию"
        subtitle="Укажите параметры согласованного партнёрского размещения."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-[10px] font-mono uppercase tracking-[0.12em] text-[#787884] mb-1.5">
              Название кампании
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Например: Зимний опрос разработчиков"
              required
              className="w-full px-3 py-2 text-xs nexora-field rounded-[2px]"
            />
          </div>
          <div>
            <label className="block text-[10px] font-mono uppercase tracking-[0.12em] text-[#787884] mb-1.5">
              Цель размещения
            </label>
            <textarea
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              rows={3}
              placeholder="Опишите согласованный формат интеграции или совместный релиз..."
              required
              className="w-full px-3 py-2 text-xs nexora-field rounded-[2px]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-[0.12em] text-[#787884] mb-1.5">
                Целевых каналов
              </label>
              <input
                type="number"
                min={1}
                max={50}
                value={targetCount}
                onChange={(e) => setTargetCount(Number(e.target.value) || 1)}
                className="w-full px-3 py-2 text-xs nexora-field rounded-[2px] font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-[0.12em] text-[#787884] mb-1.5">
                Дата запуска
              </label>
              <input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full px-3 py-2 text-xs nexora-field rounded-[2px] font-mono tabular-nums"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton onClick={() => setModalOpen(false)}>Отмена</SecondaryButton>
            <PrimaryButton type="submit">Создать кампанию</PrimaryButton>
          </div>
        </form>
      </ModalShell>
    </div>
  );
}
