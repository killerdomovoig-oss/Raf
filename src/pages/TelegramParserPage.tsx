import React, { useState } from 'react';
import { Database, Download, Play, ShieldCheck } from 'lucide-react';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { translateParserSourceType } from '../lib/i18n';
import { exportToCsv, formatNumber } from '../lib/utils';
import type { ParserTask } from '../types/nexora';
import {
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  SelectField,
  StatusText,
  Surface,
} from '../components/ui/Primitives';

const SOURCE_OPTIONS = [
  { value: 'Public Channel Metadata', label: 'Метаданные публичных каналов' },
  { value: 'Public Post Velocity', label: 'Частота публичных постов' },
  { value: 'Public Poll Aggregates', label: 'Агрегаты публичных опросов' },
];

export function TelegramParserPage() {
  const { parserTasks, parsedRecords, runParserTask } = useWorkspace();
  const [sourceRef, setSourceRef] = useState('@demo_ai_builders');
  const [sourceType, setSourceType] = useState<ParserTask['sourceType']>('Public Channel Metadata');
  const [sampleLimit, setSampleLimit] = useState(50);
  const [running, setRunning] = useState(false);

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceRef.trim()) return;
    setRunning(true);
    try {
      await runParserTask(sourceRef.trim(), sourceType, sampleLimit);
    } finally {
      setRunning(false);
    }
  };

  const handleExport = () => {
    exportToCsv(
      'nexora-parser-records.csv',
      parsedRecords.map((r) => ({
        ID: r.recordId,
        Канал: r.channel,
        ТипИсточника: translateParserSourceType(r.sourceType),
        ДатаПубликации: r.publishedDate,
        ПросмотрыОценка: r.viewsEstimate,
        РеакцииОценка: r.reactionsEstimate,
        ПересылкиОценка: r.forwardsEstimate,
        Тема: r.topicLabel,
        Классификация: r.dataClassification,
      }))
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Модуль сбора публичных агрегатов"
        title="Парсер Telegram"
        subtitle="Авторизованный сбор агрегированных метаданных публичных каналов, частоты публикаций и статистики открытых опросов."
        actions={
          <SecondaryButton onClick={handleExport} disabled={parsedRecords.length === 0}>
            <Download className="w-3.5 h-3.5 stroke-[1.5]" />
            Экспорт CSV ({parsedRecords.length})
          </SecondaryButton>
        }
      />

      <Surface className="px-5 py-3.5 flex items-start sm:items-center gap-3 text-xs text-[#8E8E98]">
        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5 sm:mt-0 stroke-[1.5]" />
        <span>
          Границы приватности: NEXORA обрабатывает исключительно агрегированную статистику публичных каналов. Приватные группы, личные сообщения и персональные данные пользователей (PII) полностью исключены.
        </span>
      </Surface>

      <Surface variant="stage" corners className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-medium text-[#F5F5F7]">Параметры задачи сбора</h2>
          <span className="text-[11px] font-mono text-[#D4D4DC] uppercase tracking-wider">
            Публичный индекс
          </span>
        </div>
        <form onSubmit={handleRun} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-[10px] font-mono uppercase tracking-[0.14em] text-[#787884] mb-1.5">
              Публичный канал
            </label>
            <input
              type="text"
              value={sourceRef}
              onChange={(e) => setSourceRef(e.target.value)}
              placeholder="@channel_username"
              required
              className="w-full h-[36px] px-3.5 text-xs nexora-field rounded-[2px] font-mono"
            />
          </div>

          <div>
            <label className="block text-[10px] font-mono uppercase tracking-[0.14em] text-[#787884] mb-1.5">
              Тип публичных данных
            </label>
            <SelectField
              value={sourceType}
              onChange={(v) => setSourceType(v as ParserTask['sourceType'])}
              options={SOURCE_OPTIONS}
              ariaLabel="Тип публичных данных"
            />
          </div>

          <div>
            <label className="block text-[10px] font-mono uppercase tracking-[0.14em] text-[#787884] mb-1.5">
              Лимит выборки
            </label>
            <input
              type="number"
              min={5}
              max={500}
              value={sampleLimit}
              onChange={(e) => setSampleLimit(Number(e.target.value) || 50)}
              className="w-full h-[36px] px-3.5 text-xs nexora-field rounded-[2px] font-mono tabular-nums"
            />
          </div>

          <PrimaryButton type="submit" disabled={running} className="h-[36px]">
            <Play className="w-3.5 h-3.5 stroke-[1.5]" />
            {running ? 'Сбор данных...' : 'Запустить задачу'}
          </PrimaryButton>
        </form>
      </Surface>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Surface className="xl:col-span-5 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
            <h2 className="text-sm font-medium text-[#F5F5F7]">Журнал задач</h2>
            <span className="text-xs font-mono text-[#787884] tabular-nums">
              {parserTasks.length} задач
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] bg-[#070709] text-[10px] font-mono uppercase tracking-[0.12em] text-[#787884]">
                  <th className="py-3 px-4">Источник</th>
                  <th className="py-3 px-4">Статус</th>
                  <th className="py-3 px-4 text-right">Собрано</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs">
                {parserTasks.map((t) => (
                  <tr key={t.id} className="hover:bg-white/[0.028] transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-mono text-[#F2F2F5]">{t.sourceReference}</p>
                      <p className="text-[11px] text-[#787884] mt-0.5">
                        {translateParserSourceType(t.sourceType)}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <StatusText status={t.status} />
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#D4D4DC] tabular-nums">
                      {t.collectedCount}/{t.sampleLimit}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Surface>

        <Surface className="xl:col-span-7 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-[#A1A1AA] stroke-[1.5]" />
              <h2 className="text-sm font-medium text-[#F5F5F7]">Собранные публичные записи</h2>
            </div>
            <span className="text-[11px] font-mono text-[#787884]">Демо-агрегаты · Без PII</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] bg-[#070709] text-[10px] font-mono uppercase tracking-[0.12em] text-[#787884]">
                  <th className="py-3 px-4">Канал</th>
                  <th className="py-3 px-4">Тема</th>
                  <th className="py-3 px-4">Дата</th>
                  <th className="py-3 px-4 text-right">Просмотры</th>
                  <th className="py-3 px-4 text-right">Реакции</th>
                  <th className="py-3 px-4 text-right">Репосты</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs">
                {parsedRecords.map((rec) => (
                  <tr key={rec.recordId} className="hover:bg-white/[0.028] transition-colors">
                    <td className="py-3 px-4 font-mono text-[#F2F2F5]">{rec.channel}</td>
                    <td className="py-3 px-4 text-[#D4D4DC]">{rec.topicLabel}</td>
                    <td className="py-3 px-4 font-mono text-[#686874] tabular-nums">
                      {rec.publishedDate}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#F2F2F5] tabular-nums">
                      {formatNumber(rec.viewsEstimate)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#D4D4DC] tabular-nums">
                      {formatNumber(rec.reactionsEstimate)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#E11D74] tabular-nums">
                      {formatNumber(rec.forwardsEstimate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Surface>
      </div>
    </div>
  );
}
