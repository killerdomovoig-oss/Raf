import React, { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  Activity,
  ArrowUpRight,
  ChevronRight,
  ClipboardCheck,
  FileText,
  Info,
  Link2,
  Megaphone,
  Rocket,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { DASHBOARD_TIME_SERIES } from '../data/demoData';
import { formatNumber } from '../lib/utils';
import { RadarViewport3D } from '../components/three/RadarViewport3D';
import {
  ApertureCoreIcon,
  NodeConduitIcon,
  RadarReticleIcon,
} from '../components/ui/Icons';
import {
  ChartTooltip,
  IconFrame,
  PrimaryButton,
  SecondaryButton,
  SelectField,
  Sparkline,
  StatusText,
  Surface,
} from '../components/ui/Primitives';

type TimeRange = '7d' | '30d' | '90d';

const RANGE_OPTIONS = [
  { value: '7d', label: 'За 7 дней' },
  { value: '30d', label: 'За 30 дней' },
  { value: '90d', label: 'За 90 дней' },
];

export function DashboardPage() {
  const { user } = useAuth();
  const {
    communities,
    reports,
    campaigns,
    discoveryTasks,
    parserTasks,
    executions,
    connectedAccounts,
    notifications,
    integrations,
    setActiveSection,
    setSelectedCommunityId,
  } = useWorkspace();

  const [discoveryRange, setDiscoveryRange] = useState<TimeRange>('30d');
  const [campaignRange, setCampaignRange] = useState<TimeRange>('30d');
  const [categoryRange, setCategoryRange] = useState<TimeRange>('30d');
  const [radarBoost, setRadarBoost] = useState(false);
  const [azimuthDeg, setAzimuthDeg] = useState(0);
  const [pingCount, setPingCount] = useState(0);
  const pageRootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.from('[data-gsap-hero]', {
        y: 16,
        opacity: 0,
        duration: 0.65,
        stagger: 0.06,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      gsap.from('[data-gsap-kpi]', {
        y: 14,
        opacity: 0,
        duration: 0.5,
        stagger: 0.05,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '[data-gsap-kpi-strip]',
          start: 'top 92%',
          once: true,
        },
      });
    }, pageRootRef);
    return () => ctx.revert();
  }, []);

  const activeCampaigns = campaigns.filter(
    (c) => c.status === 'Running' || c.status === 'Scheduled'
  );
  const completedTasksCount =
    discoveryTasks.filter((t) => t.status === 'Completed').length +
    parserTasks.filter((t) => t.status === 'Completed').length +
    executions.filter((e) => e.status === 'Completed').length;
  const activeAccountsCount = connectedAccounts.filter(
    (a) => a.status !== 'Disconnected'
  ).length;

  const radarBlips = useMemo(
    () =>
      communities.slice(0, 14).map((c, idx) => ({
        id: c.id,
        score: c.similarityScore,
        active: c.saved || idx < 3,
      })),
    [communities]
  );

  const stats = [
    {
      label: 'Найдено сообществ',
      value: formatNumber(communities.length),
      delta: '+12.5%',
      deltaNote: '7 дн.',
      positive: true,
      icon: Users,
      trend: [4, 5, 6, 7, 8, 9, communities.length],
    },
    {
      label: 'Проанализировано',
      value: formatNumber(reports.length + 4),
      delta: '+8.1%',
      deltaNote: '7 дн.',
      positive: true,
      icon: Activity,
      trend: [2, 4, 3, 5, 4, 6, reports.length + 4],
    },
    {
      label: 'Активные кампании',
      value: formatNumber(activeCampaigns.length),
      delta: '+33.3%',
      deltaNote: '7 дн.',
      positive: true,
      icon: Rocket,
      trend: [1, 1, 2, 2, 2, 3, activeCampaigns.length],
    },
    {
      label: 'Выполнено задач',
      value: formatNumber(completedTasksCount),
      delta: '+18.6%',
      deltaNote: '7 дн.',
      positive: true,
      icon: ClipboardCheck,
      trend: [2, 3, 4, 3, 5, 6, completedTasksCount],
    },
    {
      label: 'Аккаунты Telegram',
      value: formatNumber(activeAccountsCount),
      delta: integrations.telegram.configured ? 'API активен' : 'Номинально',
      deltaNote: '',
      positive: integrations.telegram.configured,
      icon: Link2,
      trend: [activeAccountsCount, activeAccountsCount, activeAccountsCount],
    },
  ];

  const discoverySeries = useMemo(() => {
    const mult = discoveryRange === '7d' ? 0.35 : discoveryRange === '90d' ? 2.4 : 1;
    const slice = discoveryRange === '7d' ? DASHBOARD_TIME_SERIES.slice(-4) : DASHBOARD_TIME_SERIES;
    return slice.map((pt) => ({
      ...pt,
      discoveredScaled: Math.round(pt.discovered * mult * 100),
    }));
  }, [discoveryRange]);

  const campaignBreakdown = useMemo(() => {
    const mult = campaignRange === '7d' ? 0.92 : campaignRange === '90d' ? 1.04 : 1;
    const total = Math.max(1, campaigns.length);
    const completed = campaigns.filter((c) => c.status === 'Completed').length;
    const running = campaigns.filter((c) => c.status === 'Running' || c.status === 'Scheduled').length;
    const paused = campaigns.filter((c) => c.status === 'Paused' || c.status === 'Draft').length;
    const failed = campaigns.filter((c) => c.status === 'Failed').length;

    if (total <= 1) {
      return {
        successRate: '78.4',
        slices: [
          { name: 'Успешные', value: 78.4, color: '#F2F2F5' },
          { name: 'Активные', value: 12.6, color: '#E11D74' },
          { name: 'На паузе', value: 6.2, color: '#52525B' },
          { name: 'Ошибки', value: 2.8, color: '#27272A' },
        ],
      };
    }

    const completedPct = Number((((completed || 1) / total) * 100 * mult).toFixed(1));
    const runningPct = Number((((running || 1) / total) * 100).toFixed(1));
    const pausedPct = Number(((paused / total) * 100).toFixed(1));
    const failedPct = Number(Math.max(2.4, (failed / total) * 100).toFixed(1));
    const sum = completedPct + runningPct + pausedPct + failedPct;
    const norm = (val: number) => Number(((val / sum) * 100).toFixed(1));

    const sCompleted = norm(completedPct);
    const sRunning = norm(runningPct);
    const sPaused = norm(pausedPct);
    const sFailed = Number(Math.max(0, 100 - sCompleted - sRunning - sPaused).toFixed(1));

    return {
      successRate: (sCompleted + sRunning * 0.65).toFixed(1),
      slices: [
        { name: 'Успешные', value: sCompleted, color: '#F2F2F5' },
        { name: 'Активные', value: sRunning, color: '#E11D74' },
        { name: 'На паузе', value: sPaused, color: '#52525B' },
        { name: 'Ошибки', value: sFailed, color: '#27272A' },
      ],
    };
  }, [campaigns, campaignRange]);

  const topCategories = useMemo(() => {
    const counts = new Map<string, number>();
    communities.forEach((c) => {
      counts.set(c.category, (counts.get(c.category) || 0) + 1);
    });
    const total = Math.max(1, communities.length);
    const offset = categoryRange === '7d' ? 2 : categoryRange === '90d' ? -1 : 0;
    return Array.from(counts.entries())
      .map(([name, count], idx) => ({
        name,
        pct: Number(Math.max(4.5, (count / total) * 100 + (idx === 0 ? offset : 0)).toFixed(1)),
      }))
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 5);
  }, [communities, categoryRange]);

  const activityItems = useMemo(() => {
    const items: Array<{
      id: string;
      title: string;
      subtitle: string;
      time: string;
      tone: 'graphite' | 'crimson' | 'emerald';
      icon: React.ComponentType<{ className?: string }>;
      onClick: () => void;
    }> = [];

    if (communities[0]) {
      items.push({
        id: 'act-comm',
        title: 'Найдено новое сообщество',
        subtitle: communities[0].username,
        time: '2 мин. назад',
        tone: 'crimson',
        icon: Sparkles,
        onClick: () => {
          setSelectedCommunityId(communities[0].id);
          setActiveSection('group-finder');
        },
      });
    }

    if (campaigns[0]) {
      items.push({
        id: 'act-camp',
        title: `Кампания «${campaigns[0].name}»`,
        subtitle: `Цель: ${campaigns[0].targetCount} сообществ`,
        time: '15 мин. назад',
        tone: 'graphite',
        icon: Megaphone,
        onClick: () => setActiveSection('campaigns'),
      });
    }

    if (notifications[0]) {
      items.push({
        id: 'act-notif',
        title: notifications[0].title,
        subtitle: notifications[0].timestampLabel || 'Система',
        time: '1 ч. назад',
        tone: 'emerald',
        icon: Activity,
        onClick: () => setActiveSection('tasks'),
      });
    }

    if (executions[0]) {
      items.push({
        id: 'act-wf',
        title: 'Выполнен сценарий автоматизации',
        subtitle: executions[0].workflowName,
        time: '2 ч. назад',
        tone: 'graphite',
        icon: NodeConduitIcon,
        onClick: () => setActiveSection('workflows'),
      });
    }

    if (reports[0]) {
      items.push({
        id: 'act-rep',
        title: 'Сформирован новый отчёт',
        subtitle: reports[0].title,
        time: '3 ч. назад',
        tone: 'graphite',
        icon: FileText,
        onClick: () => setActiveSection('reports'),
      });
    }

    return items.slice(0, 5);
  }, [communities, campaigns, notifications, executions, reports, setActiveSection, setSelectedCommunityId]);

  const greetingName = user?.displayName?.split(' ')[0];

  return (
    <div ref={pageRootRef} className="space-y-8">
      {/* Full-Bleed Architectural 3D Radar Installation Stage */}
      <Surface variant="stage" corners className="overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[460px] lg:min-h-[500px]">
          <div className="lg:col-span-5 p-6 sm:p-8 lg:p-9 flex flex-col justify-between gap-8 border-b lg:border-b-0 lg:border-r border-white/[0.08]">
            <div className="space-y-4">
              <div
                data-gsap-hero
                className="flex items-center justify-between text-[11px] font-mono tracking-[0.16em] uppercase text-[#8A8A96]"
              >
                <span className="flex items-center gap-2">
                  <span aria-hidden="true" className="w-1.5 h-1.5 bg-[#E11D74]" />
                  <span>TgRadar Telemetry</span>
                </span>
                <span className="text-[#D4D4DC]">
                  {integrations.telegram.configured ? 'Live API' : 'Демо-индекс'}
                </span>
              </div>

              <h1
                data-gsap-hero
                className="text-[30px] sm:text-[38px] leading-[1.06] font-light tracking-tight text-[#F5F5F7]"
              >
                {greetingName ? (
                  <>
                    Командный центр,{' '}
                    <span className="font-editorial italic font-medium text-white">
                      {greetingName}
                    </span>
                  </>
                ) : (
                  <>
                    Аналитический радар{' '}
                    <span className="font-editorial italic font-medium text-white">
                      Telegram
                    </span>
                  </>
                )}
              </h1>

              <p
                data-gsap-hero
                className="text-[13px] text-[#8E8E98] leading-relaxed max-w-md"
              >
                Непрерывный мониторинг публичных сообществ, оценка динамики аудитории и координация согласованных кампаний в едином инструменте.
              </p>
            </div>

            <div className="space-y-6">
              <div className="grid grid-cols-3 gap-4 pt-5 border-t border-white/[0.08]">
                <div>
                  <p className="text-[11px] text-[#787884]">Узлы графа</p>
                  <p className="text-xl font-light font-mono text-white tabular-nums mt-1">
                    {formatNumber(communities.length)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#787884]">Кампании</p>
                  <p className="text-xl font-light font-mono text-white tabular-nums mt-1">
                    {activeCampaigns.length}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#787884]">Конверсия</p>
                  <p className="text-xl font-light font-mono text-[#E11D74] tabular-nums mt-1">
                    {campaignBreakdown.successRate}%
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <PrimaryButton onClick={() => setActiveSection('group-finder')}>
                  <Search className="w-3.5 h-3.5 stroke-[1.5]" />
                  Запустить поиск
                </PrimaryButton>
                <SecondaryButton onClick={() => setActiveSection('ai-assistant')}>
                  <ApertureCoreIcon className="w-3.5 h-3.5 text-[#A1A1AA]" />
                  Спросить ИИ
                </SecondaryButton>
                <SecondaryButton onClick={() => setRadarBoost((prev) => !prev)}>
                  <RadarReticleIcon className="w-3.5 h-3.5 text-[#D4D4DC]" />
                  {radarBoost ? 'Обычный скан' : 'Ускорить радар'}
                </SecondaryButton>
              </div>
            </div>
          </div>

          {/* Dedicated 3D CAD Radar Machine Viewport */}
          <div className="lg:col-span-7 relative min-h-[340px] lg:min-h-[500px] bg-[#040406]">
            <RadarViewport3D
              variant="radar"
              scanning={radarBoost}
              blips={radarBlips}
              enableScrollChoreography
              onAzimuthChange={setAzimuthDeg}
              onPing={() => setPingCount((c) => c + 1)}
              className="w-full h-full min-h-[340px] lg:min-h-[500px]"
            />

            <div className="pointer-events-none absolute top-4 left-5 right-5 flex items-center justify-between text-[10px] font-mono tracking-[0.14em] uppercase text-[#787884]">
              <span>Матрица локатора · {radarBlips.length} узлов</span>
              <span className="text-[#D4D4DC]">
                {radarBoost ? 'Ускорение 2.4x' : 'Синхронизация'}
              </span>
            </div>

            <div className="pointer-events-none absolute bottom-4 left-5 right-5 flex items-center justify-between text-[11px] font-mono text-[#686874]">
              <span>
                {pingCount > 0
                  ? `Импульс #${pingCount} · Параллакс по курсору`
                  : 'Клик по радару — импульс · Параллакс'}
              </span>
              <span className="tabular-nums text-[#F2F2F5]">
                AZM{' '}
                <span className="text-[#E11D74]">
                  {String(azimuthDeg).padStart(3, '0')}°
                </span>
              </span>
            </div>
          </div>
        </div>
      </Surface>

      {/* Open Architectural Hairline Metric Strip */}
      <section aria-label="Ключевые показатели" data-gsap-kpi-strip>
        <div className="grid grid-cols-2 sm:grid-cols-5 border-y border-white/[0.08] divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08]">
          {stats.map((stat, idx) => (
            <div
              key={stat.label}
              data-gsap-kpi
              className={`py-5 px-4 sm:px-5 flex flex-col justify-between gap-4 ${
                idx === 4 ? 'col-span-2 sm:col-span-1' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2 min-w-0">
                <p className="text-[11px] font-medium text-[#8E8E98] truncate">{stat.label}</p>
                <IconFrame icon={stat.icon} tone="graphite" size="sm" />
              </div>

              <p className="text-[30px] sm:text-[32px] leading-none font-light text-[#F5F5F7] font-mono tabular-nums tracking-tight">
                {stat.value}
              </p>

              <div className="flex items-end justify-between gap-2 pt-2 border-t border-white/[0.05]">
                <p className="text-[11px] font-mono truncate tabular-nums">
                  <span className={stat.positive ? 'text-emerald-400' : 'text-[#787884]'}>
                    {stat.delta}
                  </span>
                  {stat.deltaNote && <span className="text-[#5C5C66] ml-1.5">{stat.deltaNote}</span>}
                </p>
                <Sparkline
                  values={stat.trend}
                  stroke={idx === 0 ? '#E11D74' : '#A1A1AA'}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Row 2: 8 / 4 Asymmetric Analytical Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Surface corners className="lg:col-span-8 p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 className="text-[15px] font-medium text-[#F5F5F7]">Динамика поиска сообществ</h2>
              <span
                title="Отображаются демонстрационные агрегаты каталога до подключения боевого Telegram API"
                className="text-[#686874] hover:text-[#D4D4DC] transition-colors cursor-help"
              >
                <Info className="w-3.5 h-3.5 stroke-[1.5]" />
              </span>
            </div>
            <SelectField
              compact
              value={discoveryRange}
              onChange={(v) => setDiscoveryRange(v as TimeRange)}
              options={RANGE_OPTIONS}
              ariaLabel="Период динамики поиска"
              className="w-36"
            />
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={discoverySeries} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="platinumAreaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#E4E4EA" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#E4E4EA" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.045)" strokeDasharray="2 4" vertical={false} />
                <XAxis dataKey="date" stroke="#686874" fontSize={11} tickLine={false} axisLine={{ stroke: 'rgba(255,255,255,0.08)' }} />
                <YAxis stroke="#686874" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="discoveredScaled"
                  name="Сообщества"
                  stroke="#E4E4EA"
                  strokeWidth={1.75}
                  fill="url(#platinumAreaFill)"
                  dot={{ r: 2.5, fill: '#E4E4EA', stroke: '#0B0B0E', strokeWidth: 1.5 }}
                  activeDot={{ r: 5, fill: '#E11D74', stroke: '#F5F5F7', strokeWidth: 1.5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Surface>

        <Surface corners className="lg:col-span-4 p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[15px] font-medium text-[#F5F5F7]">Эффективность кампаний</h2>
            <SelectField
              compact
              value={campaignRange}
              onChange={(v) => setCampaignRange(v as TimeRange)}
              options={RANGE_OPTIONS}
              ariaLabel="Период эффективности кампаний"
              className="w-32"
            />
          </div>

          <div className="flex flex-col items-center gap-5 pt-1">
            <div className="relative w-full h-48 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip content={<ChartTooltip />} />
                  <Pie
                    data={campaignBreakdown.slices}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={78}
                    paddingAngle={2}
                    cornerRadius={1}
                    stroke="none"
                  >
                    {campaignBreakdown.slices.map((slice) => (
                      <Cell key={slice.name} fill={slice.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-light text-[#F5F5F7] font-mono tabular-nums">
                  {campaignBreakdown.successRate}%
                </span>
                <span className="text-[11px] text-[#787884] mt-0.5">Успешность</span>
              </div>
            </div>

            <div className="w-full grid grid-cols-2 gap-x-4 gap-y-2.5 pt-3 border-t border-white/[0.08]">
              {campaignBreakdown.slices.map((slice) => (
                <div key={slice.name} className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2 h-2 rounded-[1px] shrink-0"
                      style={{ backgroundColor: slice.color }}
                    />
                    <span className="text-[#A1A1AA] truncate">{slice.name}</span>
                  </div>
                  <span className="font-mono text-[#F2F2F5] tabular-nums shrink-0">{slice.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </Surface>
      </div>

      {/* Row 3: 5 / 3 / 4 Asymmetric Editorial Operational Ledger */}
      <Surface className="overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
          {/* Column 1 (5 cols): Activity Stream */}
          <div className="lg:col-span-5 p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-medium text-[#F5F5F7]">Последняя активность</h2>
                <span className="text-[11px] font-mono text-[#686874]">Журнал</span>
              </div>
              <div className="divide-y divide-white/[0.05]">
                {activityItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.onClick}
                    className="w-full text-left flex items-center justify-between gap-3 hover:bg-white/[0.03] py-2.5 px-2 -mx-2 rounded-[2px] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <IconFrame icon={item.icon} tone={item.tone} size="sm" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#F2F2F5] truncate">{item.title}</p>
                        <p className="text-[11px] text-[#787884] font-mono truncate">{item.subtitle}</p>
                      </div>
                    </div>
                    <span className="text-[11px] text-[#686874] font-mono whitespace-nowrap shrink-0">
                      {item.time}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <SecondaryButton onClick={() => setActiveSection('tasks')} className="w-full">
              <span>Вся активность</span>
              <ChevronRight className="w-3.5 h-3.5 stroke-[1.5]" />
            </SecondaryButton>
          </div>

          {/* Column 2 (3 cols): Top Categories */}
          <div className="lg:col-span-3 p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[15px] font-medium text-[#F5F5F7]">Категории</h2>
                <SelectField
                  compact
                  value={categoryRange}
                  onChange={(v) => setCategoryRange(v as TimeRange)}
                  options={RANGE_OPTIONS}
                  ariaLabel="Период категорий"
                  className="w-28"
                />
              </div>

              <div className="space-y-4 pt-1">
                {topCategories.map((cat, idx) => (
                  <div key={cat.name} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="font-medium text-[#E4E4EA] truncate">{cat.name}</span>
                      <span className="font-mono text-[#A1A1AA] tabular-nums shrink-0">
                        {cat.pct}%
                      </span>
                    </div>
                    <div className="h-1 bg-[#181820] rounded-[1px] overflow-hidden">
                      <div
                        className={`h-full rounded-[1px] ${
                          idx === 0 ? 'bg-[#E11D74]' : 'bg-[#D4D4DC]'
                        }`}
                        style={{ width: `${Math.min(100, cat.pct * 2.2)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <SecondaryButton onClick={() => setActiveSection('group-finder')} className="w-full">
              <span>Все категории</span>
              <ChevronRight className="w-3.5 h-3.5 stroke-[1.5]" />
            </SecondaryButton>
          </div>

          {/* Column 3 (4 cols): Active Campaigns */}
          <div className="lg:col-span-4 p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-medium text-[#F5F5F7]">Активные кампании</h2>
                <button
                  type="button"
                  onClick={() => setActiveSection('campaigns')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#A1A1AA] hover:text-white transition-colors"
                >
                  Все <ArrowUpRight className="w-3.5 h-3.5 stroke-[1.5]" />
                </button>
              </div>

              <div className="divide-y divide-white/[0.05]">
                {campaigns.slice(0, 4).map((camp) => (
                  <button
                    key={camp.id}
                    type="button"
                    onClick={() => setActiveSection('campaigns')}
                    className="w-full text-left py-3 px-2 -mx-2 rounded-[2px] hover:bg-white/[0.03] transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs font-medium text-[#F2F2F5] truncate">{camp.name}</p>
                      <p className="text-[11px] font-mono text-[#787884] tabular-nums">
                        {camp.targetCount} кан. · {camp.deliveryProgressPct}%
                      </p>
                    </div>
                    <StatusText status={camp.status} />
                  </button>
                ))}
              </div>
            </div>

            <SecondaryButton onClick={() => setActiveSection('campaigns')} className="w-full">
              <span>Все кампании</span>
              <ChevronRight className="w-3.5 h-3.5 stroke-[1.5]" />
            </SecondaryButton>
          </div>
        </div>
      </Surface>
    </div>
  );
}
