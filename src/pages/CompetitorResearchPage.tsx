import React, { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Plus, Trash2, FilePlus2 } from 'lucide-react';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { formatNumber } from '../lib/utils';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { ApertureCoreIcon } from '../components/ui/Icons';
import {
  ChartTooltip,
  IconButton,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  SelectField,
  Surface,
} from '../components/ui/Primitives';

const CATEGORY_OPTIONS = [
  { value: 'ИИ и машинное обучение', label: 'ИИ и машинное обучение' },
  { value: 'Маркетинг и рост', label: 'Маркетинг и рост' },
  { value: 'Разработка и DevOps', label: 'Разработка и DevOps' },
  { value: 'Финтех', label: 'Финтех' },
  { value: 'Дизайн и продукт', label: 'Дизайн и продукт' },
];

export function CompetitorResearchPage() {
  const { competitors, addCompetitor, removeCompetitor, createReport, pushToast } = useWorkspace();

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [category, setCategory] = useState('ИИ и машинное обучение');
  const [generating, setGenerating] = useState(false);
  const [aiBrief, setAiBrief] = useState<string | null>(null);
  const [aiMode, setAiMode] = useState<'live' | 'demonstration' | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !username.trim()) return;
    await addCompetitor({ name, username, category });
    setName('');
    setUsername('');
  };

  const handleGenerateBrief = async () => {
    if (competitors.length === 0) return;
    setGenerating(true);
    try {
      const res = await fetch('/api/ai/competitor-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ competitors }),
      });
      const data = await res.json();
      if (res.ok && data.reportMarkdown) {
        setAiMode('live');
        setAiBrief(data.reportMarkdown);
        pushToast({ title: 'Конкурентный ИИ-отчёт готов', variant: 'success' });
      } else {
        setAiMode('demonstration');
        const leader = [...competitors].sort((a, b) => b.engagementRatePct - a.engagementRatePct)[0];
        setAiBrief(
          `### Свободные ниши и позиционирование (Демо-анализ)\n\nСреди ${competitors.length} отслеживаемых каналов лидирует **${leader.name}** (${leader.username}) с вовлечённостью **${leader.engagementRatePct}%** и частотой **${leader.postsPerWeek} постов/нед**.\n\n### Выводы по частоте публикаций\n\n- Каналы с графиком 9–14 структурированных публикаций в неделю удерживают более высокий уровень реакций.\n- Средний недельный прирост по выборке составляет **+${(
            competitors.reduce((s, c) => s + c.weeklyGrowthPct, 0) / competitors.length
          ).toFixed(1)}%**.\n\n### Рекомендуемые действия\n\n- Запустите серию оригинальных отраслевых бенчмарков в нише «${leader.category}».\n- Настройте согласованные кросс-интеграции с комплементарными каналами.`
        );
        pushToast({
          title: 'Демо-отчёт сформирован',
          description: 'Ключ Gemini не задан на сервере; показан структурированный демо-бриф.',
          variant: 'info',
        });
      }
    } catch {
      pushToast({ title: 'Ошибка генерации отчёта', variant: 'error' });
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveBrief = async () => {
    if (!aiBrief) return;
    await createReport({
      title: `Конкурентный анализ (${competitors.length} каналов)`,
      reportType: 'Competitor Research',
      targetUsername: competitors
        .map((c) => c.username)
        .slice(0, 3)
        .join(', '),
      summary: aiBrief,
      dataSource: aiMode === 'live' ? 'Gemini AI' : 'Demo Dataset',
    });
  };

  const chartData = competitors.map((c) => ({
    name: c.username,
    engagement: c.engagementRatePct,
    postsPerWeek: c.postsPerWeek,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Матрица конкурентной разведки"
        title="Исследование конкурентов"
        subtitle="Сравнивайте публичные Telegram-каналы по объёму аудитории, частоте публикаций и вовлечённости."
        actions={
          <>
            {aiBrief && (
              <SecondaryButton onClick={() => void handleSaveBrief()}>
                <FilePlus2 className="w-3.5 h-3.5 stroke-[1.5]" />
                Сохранить отчёт
              </SecondaryButton>
            )}
            <PrimaryButton
              onClick={() => void handleGenerateBrief()}
              disabled={generating || competitors.length === 0}
            >
              <ApertureCoreIcon className="w-3.5 h-3.5" />
              {generating ? 'Генерация...' : 'ИИ-отчёт по конкурентам'}
            </PrimaryButton>
          </>
        }
      />

      <Surface variant="stage" corners className="p-6">
        <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-4 gap-3.5 items-end">
          <div>
            <label className="block text-[10px] font-mono uppercase tracking-[0.14em] text-[#787884] mb-1.5">
              Название канала
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Напр.: Cloud Native Weekly"
              required
              className="w-full h-[36px] px-3.5 text-xs nexora-field rounded-[2px]"
            />
          </div>
          <div>
            <label className="block text-[10px] font-mono uppercase tracking-[0.14em] text-[#787884] mb-1.5">
              Публичный Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="@cloud_native_demo"
              required
              className="w-full h-[36px] px-3.5 text-xs nexora-field rounded-[2px] font-mono"
            />
          </div>
          <div>
            <label className="block text-[10px] font-mono uppercase tracking-[0.14em] text-[#787884] mb-1.5">
              Категория
            </label>
            <SelectField
              value={category}
              onChange={setCategory}
              options={CATEGORY_OPTIONS}
              ariaLabel="Категория конкурента"
            />
          </div>
          <PrimaryButton type="submit" className="h-[36px]">
            <Plus className="w-3.5 h-3.5 stroke-[1.5]" />
            Добавить конкурента
          </PrimaryButton>
        </form>
      </Surface>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Surface corners className="lg:col-span-5 p-6 space-y-4">
          <div>
            <h2 className="text-sm font-medium text-[#F5F5F7]">Вовлечённость и активность</h2>
            <p className="text-xs text-[#686874]">Оценочные метрики (Демо-база)</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.045)" strokeDasharray="2 4" vertical={false} />
                <XAxis dataKey="name" stroke="#686874" fontSize={10} tickLine={false} axisLine={{ stroke: 'rgba(255,255,255,0.08)' }} />
                <YAxis stroke="#686874" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="engagement" name="Вовлечённость %" fill="#E4E4EA" radius={[1, 1, 0, 0]} />
                <Bar dataKey="postsPerWeek" name="Постов / нед." fill="#E11D74" radius={[1, 1, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Surface>

        <Surface className="lg:col-span-7 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
            <h2 className="text-sm font-medium text-[#F5F5F7]">Отслеживаемые конкуренты</h2>
            <span className="text-[11px] font-mono text-[#787884]">Сравнение публичных данных</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] bg-[#070709] text-[10px] font-mono uppercase tracking-[0.12em] text-[#787884]">
                  <th className="py-3 px-4">Сообщество</th>
                  <th className="py-3 px-4">Категория</th>
                  <th className="py-3 px-4 text-right">Аудитория</th>
                  <th className="py-3 px-4 text-right">Рост / нед.</th>
                  <th className="py-3 px-4 text-right">Постов</th>
                  <th className="py-3 px-4 text-right">Вовлеч.</th>
                  <th className="py-3 px-4 text-right">Удалить</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs">
                {competitors.map((comp) => (
                  <tr key={comp.id} className="hover:bg-white/[0.028] transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#F2F2F5]">{comp.name}</p>
                      <p className="text-[11px] font-mono text-[#787884]">{comp.username}</p>
                    </td>
                    <td className="py-3 px-4 text-[#D4D4DC]">{comp.category}</td>
                    <td className="py-3 px-4 text-right font-mono text-[#F2F2F5] tabular-nums">
                      ~{formatNumber(comp.estimatedAudienceSize)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-emerald-400 tabular-nums">
                      +{comp.weeklyGrowthPct}%
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#D4D4DC] tabular-nums">
                      {comp.postsPerWeek}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#E11D74] font-medium tabular-nums">
                      {comp.engagementRatePct}%
                    </td>
                    <td className="py-3 px-4 text-right">
                      <IconButton
                        ariaLabel={`Удалить ${comp.name}`}
                        onClick={() => void removeCompetitor(comp.id)}
                        className="!w-7 !h-7 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5 stroke-[1.5]" />
                      </IconButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Surface>
      </div>

      {aiBrief && (
        <Surface variant="stage" corners className="p-6 space-y-3">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
            <h2 className="text-sm font-medium text-[#F5F5F7]">Конкурентный отчёт</h2>
            <span className="text-[11px] font-mono text-[#A1A1AA]">
              {aiMode === 'live' ? 'Gemini AI (gemini-4-hydrogen)' : 'Демонстрационный бриф'}
            </span>
          </div>
          <MarkdownRenderer content={aiBrief} />
        </Surface>
      )}
    </div>
  );
}
