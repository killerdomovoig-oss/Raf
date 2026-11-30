import React, { useMemo, useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  Search,
  Bookmark,
  Download,
  ArrowLeft,
  ArrowUpDown,
  BarChart3,
  Info,
} from 'lucide-react';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { translateDataSource } from '../lib/i18n';
import { exportToCsv, formatNumber } from '../lib/utils';
import type { Community } from '../types/nexora';
import { RadarViewport3D } from '../components/three/RadarViewport3D';
import {
  ChartTooltip,
  EmptyState,
  IconButton,
  PageHeader,
  PrimaryButton,
  SearchField,
  SecondaryButton,
  SelectField,
  StatusText,
  Surface,
} from '../components/ui/Primitives';

type SortField = 'similarityScore' | 'estimatedAudienceSize' | 'discoveredAt' | 'name';

export function GroupFinderPage() {
  const {
    communities,
    selectedCommunityId,
    setSelectedCommunityId,
    runDiscovery,
    toggleSaveCommunity,
    setActiveSection,
    integrations,
  } = useWorkspace();

  const [seedInput, setSeedInput] = useState('@demo_ai_builders');
  const [discovering, setDiscovering] = useState(false);

  const [languageFilter, setLanguageFilter] = useState('Все');
  const [categoryFilter, setCategoryFilter] = useState('Все');
  const [activityFilter, setActivityFilter] = useState('Все');
  const [minAudience, setMinAudience] = useState('');
  const [maxAudience, setMaxAudience] = useState('');
  const [minSimilarity, setMinSimilarity] = useState('0');
  const [savedOnly, setSavedOnly] = useState(false);

  const [sortField, setSortField] = useState<SortField>('similarityScore');
  const [sortDesc, setSortDesc] = useState(true);
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const languages = useMemo(
    () => ['Все', ...Array.from(new Set(communities.map((c) => c.language)))],
    [communities]
  );
  const categories = useMemo(
    () => ['Все', ...Array.from(new Set(communities.map((c) => c.category)))],
    [communities]
  );

  const filtered = useMemo(() => {
    const minAud = Number(minAudience) || 0;
    const maxAud = Number(maxAudience) || Number.MAX_SAFE_INTEGER;
    const minSim = Number(minSimilarity) || 0;

    return communities
      .filter((c) => {
        if (languageFilter !== 'Все' && c.language !== languageFilter) return false;
        if (categoryFilter !== 'Все' && c.category !== categoryFilter) return false;
        if (activityFilter !== 'Все' && c.activityLevel !== activityFilter) return false;
        if (c.estimatedAudienceSize < minAud || c.estimatedAudienceSize > maxAud) return false;
        if (c.similarityScore < minSim) return false;
        if (savedOnly && !c.saved) return false;
        return true;
      })
      .sort((a, b) => {
        const dir = sortDesc ? -1 : 1;
        if (sortField === 'name') return a.name.localeCompare(b.name, 'ru') * (sortDesc ? -1 : 1);
        if (sortField === 'discoveredAt') return a.discoveredAt.localeCompare(b.discoveredAt) * dir;
        return (a[sortField] - b[sortField]) * dir;
      });
  }, [
    communities,
    languageFilter,
    categoryFilter,
    activityFilter,
    minAudience,
    maxAudience,
    minSimilarity,
    savedOnly,
    sortField,
    sortDesc,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const selectedCommunity: Community | null =
    communities.find((c) => c.id === selectedCommunityId) || null;

  const radarBlips = useMemo(
    () =>
      filtered.slice(0, 14).map((c) => ({
        id: c.id,
        score: c.similarityScore,
        active: c.saved,
      })),
    [filtered]
  );

  const handleDiscover = async (e: React.FormEvent) => {
    e.preventDefault();
    setDiscovering(true);
    try {
      await runDiscovery(seedInput);
      setPage(1);
    } finally {
      setDiscovering(false);
    }
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDesc((prev) => !prev);
    } else {
      setSortField(field);
      setSortDesc(true);
    }
  };

  const handleExport = () => {
    exportToCsv(
      'nexora-communities.csv',
      filtered.map((c) => ({
        Название: c.name,
        Username: c.username,
        Категория: c.category,
        Язык: c.language,
        ОценкаАудитории: c.estimatedAudienceSize,
        Активность: c.activityLevel,
        Сходство: c.similarityScore,
        Источник: translateDataSource(c.dataSource),
        Избранное: c.saved ? 'Да' : 'Нет',
        ДатаНаходки: c.discoveredAt,
      }))
    );
  };

  if (selectedCommunity) {
    const historySeries = [
      { month: 'Июн', estMembers: Math.round(selectedCommunity.estimatedAudienceSize * 0.78) },
      { month: 'Июл', estMembers: Math.round(selectedCommunity.estimatedAudienceSize * 0.82) },
      { month: 'Авг', estMembers: Math.round(selectedCommunity.estimatedAudienceSize * 0.86) },
      { month: 'Сен', estMembers: Math.round(selectedCommunity.estimatedAudienceSize * 0.91) },
      { month: 'Окт', estMembers: Math.round(selectedCommunity.estimatedAudienceSize * 0.96) },
      { month: 'Ноя', estMembers: selectedCommunity.estimatedAudienceSize },
    ];
    const similar = communities
      .filter((c) => c.id !== selectedCommunity.id)
      .sort((a, b) => b.similarityScore - a.similarityScore)
      .slice(0, 4);

    return (
      <div className="space-y-8">
        <PageHeader
          eyebrow={`Профиль сообщества · ${translateDataSource(selectedCommunity.dataSource)}`}
          title={selectedCommunity.name}
          subtitle={`${selectedCommunity.username} · ${selectedCommunity.category} · ${selectedCommunity.language}`}
          actions={
            <>
              <SecondaryButton onClick={() => setSelectedCommunityId(null)}>
                <ArrowLeft className="w-3.5 h-3.5 stroke-[1.5]" />
                К списку
              </SecondaryButton>
              <SecondaryButton onClick={() => void toggleSaveCommunity(selectedCommunity.id)}>
                <Bookmark
                  className={`w-3.5 h-3.5 stroke-[1.5] ${
                    selectedCommunity.saved ? 'text-[#E11D74] fill-[#E11D74]' : ''
                  }`}
                />
                {selectedCommunity.saved ? 'В избранном' : 'Сохранить'}
              </SecondaryButton>
              <PrimaryButton onClick={() => setActiveSection('audience-analyzer')}>
                <BarChart3 className="w-3.5 h-3.5 stroke-[1.5]" />
                Открыть в анализаторе
              </PrimaryButton>
            </>
          }
        />

        {/* Open Hairline Dossier Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border-y border-white/[0.08] divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08]">
          <div className="py-5 px-4 space-y-1.5">
            <p className="text-[11px] text-[#8E8E98]">Оценка аудитории</p>
            <p className="text-2xl font-light font-mono text-[#F5F5F7] tabular-nums">
              ~{formatNumber(selectedCommunity.estimatedAudienceSize)}
            </p>
            <p className="text-[11px] text-[#686874]">
              {translateDataSource(selectedCommunity.dataSource)}
            </p>
          </div>
          <div className="py-5 px-4 space-y-1.5">
            <p className="text-[11px] text-[#8E8E98]">Индекс сходства</p>
            <p className="text-2xl font-light font-mono text-[#E11D74] tabular-nums">
              {selectedCommunity.similarityScore}%
            </p>
            <p className="text-[11px] text-[#686874]">Тематическая релевантность</p>
          </div>
          <div className="py-5 px-4 space-y-1.5">
            <p className="text-[11px] text-[#8E8E98]">Активность</p>
            <div className="pt-1">
              <StatusText status={selectedCommunity.activityLevel} />
            </div>
            <p className="text-[11px] text-[#686874]">Частота публикаций</p>
          </div>
          <div className="py-5 px-4 space-y-1.5">
            <p className="text-[11px] text-[#8E8E98]">Дата обнаружения</p>
            <p className="text-2xl font-light font-mono text-[#F5F5F7] tabular-nums">
              {selectedCommunity.discoveredAt}
            </p>
            <p className="text-[11px] text-[#686874]">Индекс публичного каталога</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Surface corners className="p-6 lg:col-span-8 space-y-4">
            <div>
              <h2 className="text-sm font-medium text-[#F5F5F7]">
                Публичное описание и историческая динамика
              </h2>
              <p className="text-xs text-[#8E8E98] mt-1 leading-relaxed">
                {selectedCommunity.description}
              </p>
            </div>
            <div className="h-60 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={historySeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="histGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#E4E4EA" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#E4E4EA" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(255,255,255,0.045)" strokeDasharray="2 4" vertical={false} />
                  <XAxis dataKey="month" stroke="#686874" fontSize={11} tickLine={false} axisLine={{ stroke: 'rgba(255,255,255,0.08)' }} />
                  <YAxis stroke="#686874" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip content={<ChartTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="estMembers"
                    name="Оценка аудитории"
                    stroke="#E4E4EA"
                    strokeWidth={1.75}
                    fill="url(#histGrad)"
                    activeDot={{ r: 5, fill: '#E11D74', stroke: '#F5F5F7', strokeWidth: 1.5 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Surface>

          <Surface className="p-6 lg:col-span-4 space-y-4">
            <h2 className="text-sm font-medium text-[#F5F5F7]">Похожие сообщества</h2>
            <div className="divide-y divide-white/[0.06]">
              {similar.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedCommunityId(item.id)}
                  className="w-full py-3 text-left flex items-center justify-between gap-3 hover:bg-white/[0.03] px-2 -mx-2 rounded-[2px] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#F2F2F5] truncate">{item.name}</p>
                    <p className="text-[11px] font-mono text-[#787884] truncate">{item.username}</p>
                  </div>
                  <span className="text-xs font-mono text-[#E11D74] tabular-nums shrink-0">
                    {item.similarityScore}%
                  </span>
                </button>
              ))}
            </div>
          </Surface>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Поиск по публичному графу Telegram"
        title="Поиск сообществ"
        subtitle="Находите похожие публичные каналы и группы Telegram по эталонной ссылке с 3D-сканированием релевантности."
        actions={
          <SecondaryButton onClick={handleExport} disabled={filtered.length === 0}>
            <Download className="w-3.5 h-3.5 stroke-[1.5]" />
            Экспорт CSV ({filtered.length})
          </SecondaryButton>
        }
      />

      {/* Asymmetric 3D Radar Discovery Stage + Seed Console */}
      <Surface variant="stage" corners className="overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-8 p-6 space-y-5 flex flex-col justify-between">
            <div className="flex items-start gap-2.5 text-xs text-[#8E8E98]">
              <Info className="w-4 h-4 text-[#A1A1AA] shrink-0 mt-0.5 stroke-[1.5]" />
              <span>
                {integrations.telegram.configured
                  ? 'Адаптер публичного каталога Telegram активен.'
                  : 'Демонстрационный режим: результаты формируются из демо-каталога NEXORA. Запросы к живому каталогу активируются после подключения учётных данных в разделе «Аккаунты».'}
              </span>
            </div>

            <form onSubmit={handleDiscover} className="flex flex-col sm:flex-row gap-3">
              <SearchField
                value={seedInput}
                onChange={setSeedInput}
                placeholder="Введите @username или ссылку t.me/channel"
                ariaLabel="Эталонное сообщество Telegram"
                mono
                className="flex-1"
              />
              <PrimaryButton type="submit" disabled={discovering}>
                {discovering ? 'Сканирование...' : 'Запустить поиск'}
              </PrimaryButton>
            </form>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 pt-4 border-t border-white/[0.08]">
              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-[#787884] mb-1.5">
                  Язык
                </label>
                <SelectField
                  compact
                  value={languageFilter}
                  onChange={(v) => {
                    setLanguageFilter(v);
                    setPage(1);
                  }}
                  options={languages.map((lang) => ({ value: lang, label: lang }))}
                  ariaLabel="Фильтр по языку"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-[#787884] mb-1.5">
                  Категория
                </label>
                <SelectField
                  compact
                  value={categoryFilter}
                  onChange={(v) => {
                    setCategoryFilter(v);
                    setPage(1);
                  }}
                  options={categories.map((cat) => ({ value: cat, label: cat }))}
                  ariaLabel="Фильтр по категории"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-[#787884] mb-1.5">
                  Активность
                </label>
                <SelectField
                  compact
                  value={activityFilter}
                  onChange={(v) => {
                    setActivityFilter(v);
                    setPage(1);
                  }}
                  options={[
                    { value: 'Все', label: 'Все' },
                    { value: 'High', label: 'Высокая' },
                    { value: 'Medium', label: 'Средняя' },
                    { value: 'Low', label: 'Низкая' },
                  ]}
                  ariaLabel="Фильтр по активности"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-[#787884] mb-1.5">
                  Мин. аудит.
                </label>
                <input
                  type="number"
                  min="0"
                  value={minAudience}
                  onChange={(e) => {
                    setMinAudience(e.target.value);
                    setPage(1);
                  }}
                  placeholder="0"
                  className="w-full h-[30px] px-2.5 text-[11px] nexora-field rounded-[2px] font-mono tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-[#787884] mb-1.5">
                  Макс. аудит.
                </label>
                <input
                  type="number"
                  min="0"
                  value={maxAudience}
                  onChange={(e) => {
                    setMaxAudience(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Любая"
                  className="w-full h-[30px] px-2.5 text-[11px] nexora-field rounded-[2px] font-mono tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-[#787884] mb-1.5">
                  Сходство %
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={minSimilarity}
                  onChange={(e) => {
                    setMinSimilarity(e.target.value);
                    setPage(1);
                  }}
                  className="w-full h-[30px] px-2.5 text-[11px] nexora-field rounded-[2px] font-mono tabular-nums"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => {
                    setSavedOnly((prev) => !prev);
                    setPage(1);
                  }}
                  className={`w-full h-[30px] px-3 text-[11px] font-medium rounded-[2px] border transition-colors flex items-center justify-center gap-1.5 ${
                    savedOnly
                      ? 'bg-[#17171E] border-[#E11D74]/60 text-white'
                      : 'bg-[#070709] border-white/[0.1] text-[#8E8E98] hover:text-white hover:border-white/[0.22]'
                  }`}
                >
                  <Bookmark className={`w-3 h-3 stroke-[1.5] ${savedOnly ? 'text-[#E11D74]' : ''}`} />
                  <span>{savedOnly ? 'Избранные' : 'Все'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 relative min-h-[240px] border-t lg:border-t-0 lg:border-l border-white/[0.08] bg-[#040406]">
            <RadarViewport3D
              variant="radar"
              scanning={discovering}
              blips={radarBlips}
              className="w-full h-full min-h-[240px]"
            />
            <div className="pointer-events-none absolute top-3.5 left-4 right-4 flex items-center justify-between text-[10px] font-mono text-[#787884] uppercase tracking-[0.14em]">
              <span>Радар-фильтр</span>
              <span className="text-[#D4D4DC] tabular-nums">{filtered.length} совпад.</span>
            </div>
          </div>
        </div>
      </Surface>

      {/* Results Table */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="Сообщества не найдены"
          description="Измените фильтры по размеру аудитории, языку или порогу сходства, чтобы увидеть подходящие каналы."
          action={
            <SecondaryButton
              onClick={() => {
                setLanguageFilter('Все');
                setCategoryFilter('Все');
                setActivityFilter('Все');
                setMinAudience('');
                setMaxAudience('');
                setMinSimilarity('0');
                setSavedOnly(false);
              }}
            >
              Сбросить фильтры
            </SecondaryButton>
          }
        />
      ) : (
        <Surface className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] bg-[#070709] text-[10px] font-mono uppercase tracking-[0.12em] text-[#787884]">
                  <th className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => handleSort('name')}
                      className="inline-flex items-center gap-1 hover:text-white transition-colors"
                    >
                      Сообщество <ArrowUpDown className="w-3 h-3 stroke-[1.5]" />
                    </button>
                  </th>
                  <th className="py-3.5 px-4">Username</th>
                  <th className="py-3.5 px-4">Категория</th>
                  <th className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('estimatedAudienceSize')}
                      className="inline-flex items-center gap-1 hover:text-white transition-colors"
                    >
                      Аудитория <ArrowUpDown className="w-3 h-3 stroke-[1.5]" />
                    </button>
                  </th>
                  <th className="py-3.5 px-4">Активность</th>
                  <th className="py-3.5 px-4">Язык</th>
                  <th className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('similarityScore')}
                      className="inline-flex items-center gap-1 hover:text-white transition-colors"
                    >
                      Сходство <ArrowUpDown className="w-3 h-3 stroke-[1.5]" />
                    </button>
                  </th>
                  <th className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('discoveredAt')}
                      className="inline-flex items-center gap-1 hover:text-white transition-colors"
                    >
                      Дата <ArrowUpDown className="w-3 h-3 stroke-[1.5]" />
                    </button>
                  </th>
                  <th className="py-3.5 px-4 text-right">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs">
                {pageItems.map((c) => (
                  <tr key={c.id} className="hover:bg-white/[0.028] transition-colors">
                    <td className="py-3.5 px-4 font-medium text-[#F2F2F5]">
                      <button
                        type="button"
                        onClick={() => setSelectedCommunityId(c.id)}
                        className="text-left hover:text-white transition-colors"
                      >
                        {c.name}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[#8E8E98]">{c.username}</td>
                    <td className="py-3.5 px-4 text-[#D4D4DC]">{c.category}</td>
                    <td className="py-3.5 px-4 text-right font-mono text-[#F2F2F5] tabular-nums">
                      ~{formatNumber(c.estimatedAudienceSize)}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusText status={c.activityLevel} />
                    </td>
                    <td className="py-3.5 px-4 text-[#8E8E98]">{c.language}</td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2.5 justify-end">
                        <div className="w-14 h-1 bg-[#1B1B22] rounded-[1px] overflow-hidden hidden sm:block">
                          <div
                            className="h-full bg-[#E11D74]"
                            style={{ width: `${c.similarityScore}%` }}
                          />
                        </div>
                        <span className="font-mono text-[#F2F2F5] font-medium tabular-nums">
                          {c.similarityScore}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-[#686874] tabular-nums">
                      {c.discoveredAt}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <IconButton
                          ariaLabel={c.saved ? 'Убрать из избранного' : 'Сохранить сообщество'}
                          active={c.saved}
                          onClick={() => void toggleSaveCommunity(c.id)}
                          className="!w-7 !h-7"
                        >
                          <Bookmark
                            className={`w-3.5 h-3.5 stroke-[1.5] ${
                              c.saved ? 'text-[#E11D74] fill-[#E11D74]' : ''
                            }`}
                          />
                        </IconButton>
                        <button
                          type="button"
                          onClick={() => setSelectedCommunityId(c.id)}
                          className="text-xs text-[#D4D4DC] hover:text-white font-medium underline underline-offset-4 decoration-white/25 hover:decoration-white"
                        >
                          Профиль
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-5 py-3.5 border-t border-white/[0.08] bg-[#070709] flex items-center justify-between text-xs text-[#8E8E98]">
            <span className="font-mono tabular-nums">
              Показано {(currentPage - 1) * pageSize + 1}–
              {Math.min(currentPage * pageSize, filtered.length)} из {filtered.length} ·{' '}
              {translateDataSource(communities[0]?.dataSource || 'Demo Dataset')}
            </span>
            <div className="flex items-center gap-2">
              <SecondaryButton
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1}
              >
                Назад
              </SecondaryButton>
              <span className="font-mono text-white tabular-nums px-2">
                {currentPage} / {totalPages}
              </span>
              <SecondaryButton
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages}
              >
                Вперёд
              </SecondaryButton>
            </div>
          </div>
        </Surface>
      )}
    </div>
  );
}
