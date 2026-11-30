import React, { useMemo, useState } from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { FilePlus2, GitCompare } from 'lucide-react';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { translateDataSource } from '../lib/i18n';
import { formatNumber } from '../lib/utils';
import { RadarViewport3D } from '../components/three/RadarViewport3D';
import { ApertureCoreIcon } from '../components/ui/Icons';
import {
  ChartTooltip,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  SelectField,
  StatusText,
  Surface,
} from '../components/ui/Primitives';

interface AIAnalysisPayload {
  executiveSummary: string;
  contentAngles: string[];
  riskAndComplianceNotes: string[];
  recommendedCadence: string;
}

export function AudienceAnalyzerPage() {
  const { communities, selectedCommunityId, createReport, pushToast } = useWorkspace();

  const [primaryId, setPrimaryId] = useState(selectedCommunityId || communities[0]?.id || '');
  const [compareId, setCompareId] = useState(communities[1]?.id || '');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMode, setAiMode] = useState<'live' | 'demonstration' | null>(null);
  const [aiResult, setAiResult] = useState<AIAnalysisPayload | null>(null);

  const primary = communities.find((c) => c.id === primaryId) || communities[0];
  const secondary = communities.find((c) => c.id === compareId && c.id !== primary?.id) || null;

  const growthSeries = useMemo(() => {
    if (!primary) return [];
    const base = primary.estimatedAudienceSize;
    const compBase = secondary?.estimatedAudienceSize || 0;
    return [
      { week: 'Нед 1', primary: Math.round(base * 0.88), secondary: Math.round(compBase * 0.89) },
      { week: 'Нед 2', primary: Math.round(base * 0.91), secondary: Math.round(compBase * 0.92) },
      { week: 'Нед 3', primary: Math.round(base * 0.94), secondary: Math.round(compBase * 0.94) },
      { week: 'Нед 4', primary: Math.round(base * 0.97), secondary: Math.round(compBase * 0.96) },
      { week: 'Нед 5', primary: base, secondary: compBase },
    ];
  }, [primary, secondary]);

  const languageBreakdown = useMemo(() => {
    if (!primary) return [];
    return [
      { lang: primary.language, sharePct: 78 },
      { lang: primary.language === 'Английский' ? 'Русский' : 'Английский', sharePct: 14 },
      { lang: 'Другие', sharePct: 8 },
    ];
  }, [primary]);

  const postingFrequency = [
    { day: 'Пн', posts: 3 },
    { day: 'Вт', posts: 4 },
    { day: 'Ср', posts: 2 },
    { day: 'Чт', posts: 4 },
    { day: 'Пт', posts: 3 },
    { day: 'Сб', posts: 1 },
    { day: 'Вс', posts: 1 },
  ];

  const handleGenerateRecommendations = async () => {
    if (!primary) return;
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ community: primary }),
      });
      const data = await res.json();
      if (res.ok && data.analysis) {
        setAiMode('live');
        setAiResult(data.analysis);
        pushToast({
          title: 'ИИ-рекомендации сформированы',
          description: `Проанализирован ${primary.username} через Gemini.`,
          variant: 'success',
        });
      } else {
        setAiMode('demonstration');
        setAiResult({
          executiveSummary: `${primary.name} (${primary.username}) демонстрирует стабильный ритм публикаций при оценочном объёме ~${formatNumber(
            primary.estimatedAudienceSize
          )} подписчиков в нише «${primary.category}». Метрики основаны на демо-базе NEXORA.`,
          contentAngles: [
            `Опубликуйте отраслевой бенчмарк для специалистов сегмента «${primary.category}».`,
            'Запустите нативный опрос во вторник или среду для сбора обратной связи аудитории.',
            'Подготовьте краткий разбор архитектуры или кейса с вопросом для обсуждения.',
          ],
          riskAndComplianceNotes: [
            'Размер аудитории и вовлечённость являются модельными оценками до подключения живой статистики Telegram.',
            'Любые партнёрские интеграции должны согласовываться с администраторами канала.',
          ],
          recommendedCadence:
            '2–3 структурированных партнёрских размещения в месяц по вторникам и средам утром (UTC).',
        });
        pushToast({
          title: 'Демо-анализ сформирован',
          description:
            data.message || 'Ключ Gemini не задан на сервере; показан структурированный демо-разбор.',
          variant: 'info',
        });
      }
    } catch {
      pushToast({
        title: 'Ошибка сети',
        description: 'Не удалось связаться с сервером анализа.',
        variant: 'error',
      });
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveReport = async () => {
    if (!primary) return;
    const summaryText = aiResult
      ? `${aiResult.executiveSummary}\n\nРекомендуемая частота: ${aiResult.recommendedCadence}\nФорматы контента: ${aiResult.contentAngles.join('; ')}`
      : `Срез аудитории для ${primary.name} (${primary.username}). Оценка аудитории: ~${formatNumber(
          primary.estimatedAudienceSize
        )}.`;
    await createReport({
      title: `Анализ аудитории: ${primary.name}`,
      reportType: 'Audience Analysis',
      targetUsername: primary.username,
      summary: summaryText,
      dataSource: aiMode === 'live' ? 'Gemini AI' : 'Demo Dataset',
    });
  };

  if (!primary) return null;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={`Глубокий аудит · ${primary.username}`}
        title="Анализ аудитории"
        subtitle="Изучайте состав публичной аудитории, ритм публикаций и сравнивайте каналы между собой."
        actions={
          <>
            <SecondaryButton onClick={() => void handleSaveReport()}>
              <FilePlus2 className="w-3.5 h-3.5 stroke-[1.5]" />
              Сохранить отчёт
            </SecondaryButton>
            <PrimaryButton onClick={() => void handleGenerateRecommendations()} disabled={aiLoading}>
              <ApertureCoreIcon className="w-3.5 h-3.5" />
              {aiLoading ? 'Анализ...' : 'ИИ-рекомендации'}
            </PrimaryButton>
          </>
        }
      />

      {/* Asymmetric Comparison Selector + 3D Telemetry Sphere */}
      <Surface variant="stage" corners className="overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-9 p-6 flex flex-col justify-center gap-4">
            <div className="flex flex-col md:flex-row md:items-center gap-4">
              <div className="flex-1">
                <label className="block text-[10px] font-mono uppercase tracking-[0.14em] text-[#787884] mb-1.5">
                  Основное сообщество
                </label>
                <SelectField
                  value={primary.id}
                  onChange={(v) => {
                    setPrimaryId(v);
                    setAiResult(null);
                  }}
                  options={communities.map((c) => ({
                    value: c.id,
                    label: `${c.name} (${c.username})`,
                  }))}
                  ariaLabel="Выбор основного сообщества"
                />
              </div>

              <div className="hidden md:flex items-center pt-5 text-[#686874]">
                <GitCompare className="w-4 h-4 stroke-[1.5]" />
              </div>

              <div className="flex-1">
                <label className="block text-[10px] font-mono uppercase tracking-[0.14em] text-[#787884] mb-1.5">
                  Сравнить с (опционально)
                </label>
                <SelectField
                  value={compareId}
                  onChange={setCompareId}
                  options={[
                    { value: '', label: 'Без сравнения (один канал)' },
                    ...communities
                      .filter((c) => c.id !== primary.id)
                      .map((c) => ({
                        value: c.id,
                        label: `${c.name} (${c.username})`,
                      })),
                  ]}
                  ariaLabel="Сообщество для сравнения"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-3 min-h-[160px] relative border-t lg:border-t-0 lg:border-l border-white/[0.08] bg-[#040406]">
            <RadarViewport3D
              variant="prism"
              scanning={aiLoading}
              className="w-full h-full min-h-[160px]"
            />
            <span className="pointer-events-none absolute bottom-2.5 left-3.5 text-[10px] font-mono uppercase tracking-[0.14em] text-[#787884]">
              Ядро сегментации
            </span>
          </div>
        </div>
      </Surface>

      {/* Open Hairline Metric Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border-y border-white/[0.08] divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08]">
        <div className="py-5 px-4 space-y-1.5">
          <p className="text-[11px] text-[#8E8E98]">Размер аудитории (оценка)</p>
          <p className="text-2xl font-light font-mono text-[#F5F5F7] tabular-nums">
            ~{formatNumber(primary.estimatedAudienceSize)}
          </p>
          <p className="text-[11px] text-[#686874]">
            {translateDataSource(primary.dataSource)}
          </p>
        </div>
        <div className="py-5 px-4 space-y-1.5">
          <p className="text-[11px] text-[#8E8E98]">Индикатор активности</p>
          <div className="pt-1">
            <StatusText status={primary.activityLevel} />
          </div>
          <p className="text-[11px] text-[#686874]">Оценка недельной динамики</p>
        </div>
        <div className="py-5 px-4 space-y-1.5">
          <p className="text-[11px] text-[#8E8E98]">Частота постов (оц.)</p>
          <p className="text-2xl font-light font-mono text-[#F5F5F7] tabular-nums">18 / нед.</p>
          <p className="text-[11px] text-[#686874]">Пики: Вт и Чт</p>
        </div>
        <div className="py-5 px-4 space-y-1.5">
          <p className="text-[11px] text-[#8E8E98]">Вовлечённость (оц.)</p>
          <p className="text-2xl font-light font-mono text-[#E11D74] tabular-nums">19.4%</p>
          <p className="text-[11px] text-[#686874]">Просмотры к подписчикам</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Surface corners className="p-6 lg:col-span-8 space-y-4">
          <div>
            <h2 className="text-sm font-medium text-[#F5F5F7]">
              Динамика роста аудитории{' '}
              {secondary ? `(${primary.username} и ${secondary.username})` : ''}
            </h2>
            <p className="text-xs text-[#686874]">Оценочное изменение за 5 недель (Демо-база)</p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={growthSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="audPrimaryGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#E4E4EA" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#E4E4EA" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.045)" strokeDasharray="2 4" vertical={false} />
                <XAxis dataKey="week" stroke="#686874" fontSize={11} tickLine={false} axisLine={{ stroke: 'rgba(255,255,255,0.08)' }} />
                <YAxis stroke="#686874" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="primary"
                  name={primary.username}
                  stroke="#E4E4EA"
                  fill="url(#audPrimaryGrad)"
                  strokeWidth={1.75}
                />
                {secondary && (
                  <Area
                    type="monotone"
                    dataKey="secondary"
                    name={secondary.username}
                    stroke="#E11D74"
                    fill="#E11D74"
                    fillOpacity={0.12}
                    strokeWidth={1.75}
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Surface>

        <Surface corners className="p-6 lg:col-span-4 space-y-4">
          <div>
            <h2 className="text-sm font-medium text-[#F5F5F7]">Языки и ритм публикаций</h2>
            <p className="text-xs text-[#686874]">Оценочное распределение (Демо-база)</p>
          </div>
          <div className="space-y-3">
            {languageBreakdown.map((item, idx) => (
              <div key={item.lang} className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-[#E4E4EA]">{item.lang}</span>
                  <span className="font-mono text-[#8E8E98] tabular-nums">{item.sharePct}%</span>
                </div>
                <div className="h-1 bg-[#1A1A22] rounded-[1px] overflow-hidden">
                  <div
                    className={`h-full ${idx === 0 ? 'bg-[#E11D74]' : 'bg-[#A1A1AA]'}`}
                    style={{ width: `${item.sharePct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="h-36 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={postingFrequency} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                <XAxis dataKey="day" stroke="#686874" fontSize={10} tickLine={false} axisLine={{ stroke: 'rgba(255,255,255,0.08)' }} />
                <YAxis stroke="#686874" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="posts" name="Постов" fill="#D4D4DC" radius={[1, 1, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Surface>
      </div>

      {aiResult && (
        <Surface variant="stage" corners className="p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
            <div>
              <h2 className="text-sm font-medium text-[#F5F5F7]">
                ИИ-рекомендации по аудитории · {primary.username}
              </h2>
              <p className="text-xs text-[#787884]">
                Источник:{' '}
                {aiMode === 'live' ? 'Gemini AI (gemini-4-hydrogen)' : 'Демонстрационные инсайты'}
              </p>
            </div>
            <StatusText status={aiMode === 'live' ? 'Connected' : 'Demonstration'} />
          </div>
          <p className="text-sm text-[#E4E4EA] leading-relaxed">{aiResult.executiveSummary}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div className="space-y-2.5">
              <h3 className="text-xs font-medium uppercase tracking-wider font-mono text-[#D4D4DC]">
                Рекомендуемые форматы и темы
              </h3>
              <ul className="space-y-2 text-xs text-[#A1A1AA]">
                {aiResult.contentAngles.map((a, idx) => (
                  <li key={idx} className="leading-relaxed">
                    <span className="font-mono text-[#E11D74] mr-2">0{idx + 1}.</span>
                    {a}
                  </li>
                ))}
              </ul>
            </div>
            <div className="space-y-2.5">
              <h3 className="text-xs font-medium uppercase tracking-wider font-mono text-[#D4D4DC]">
                Достоверность и частота
              </h3>
              <p className="text-xs text-[#F2F2F5] leading-relaxed">{aiResult.recommendedCadence}</p>
              <ul className="space-y-2 text-xs text-[#8E8E98]">
                {aiResult.riskAndComplianceNotes.map((r, idx) => (
                  <li key={idx} className="leading-relaxed">
                    — {r}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Surface>
      )}
    </div>
  );
}
