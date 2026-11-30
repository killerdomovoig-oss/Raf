import React, { useState } from 'react';
import { Download, FileText, Plus } from 'lucide-react';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { exportToCsv } from '../lib/utils';
import { translateDataSource, translateReportType } from '../lib/i18n';
import type { AnalysisReport } from '../types/nexora';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import {
  ModalShell,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  SelectField,
  Surface,
} from '../components/ui/Primitives';

const REPORT_TYPE_OPTIONS = [
  { value: 'Audience Analysis', label: 'Анализ аудитории' },
  { value: 'Competitor Research', label: 'Анализ конкурентов' },
  { value: 'Discovery Export', label: 'Экспорт поиска' },
  { value: 'Workflow Summary', label: 'Отчёт сценария' },
];

export function ReportsPage() {
  const { reports, createReport } = useWorkspace();
  const [selectedReport, setSelectedReport] = useState<AnalysisReport | null>(reports[0] || null);
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [targetUsername, setTargetUsername] = useState('@demo_ai_builders');
  const [reportType, setReportType] = useState<AnalysisReport['reportType']>('Audience Analysis');
  const [summary, setSummary] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) return;
    await createReport({
      title: title.trim(),
      reportType,
      targetUsername: targetUsername.trim(),
      summary: summary.trim(),
      dataSource: 'Demo Dataset',
    });
    setTitle('');
    setSummary('');
    setModalOpen(false);
  };

  const handleExportAll = () => {
    exportToCsv(
      'nexora-analysis-reports.csv',
      reports.map((r) => ({
        Название: r.title,
        Тип: translateReportType(r.reportType),
        Канал: r.targetUsername,
        Источник: translateDataSource(r.dataSource),
        Сводка: r.summary,
      }))
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Библиотека аналитики"
        title="Отчёты"
        subtitle="Централизованный архив аналитических отчётов по аудитории, конкурентам и результатам сценариев."
        actions={
          <>
            <SecondaryButton onClick={handleExportAll} disabled={reports.length === 0}>
              <Download className="w-3.5 h-3.5 stroke-[1.5]" />
              Экспорт CSV
            </SecondaryButton>
            <PrimaryButton onClick={() => setModalOpen(true)}>
              <Plus className="w-3.5 h-3.5 stroke-[1.75]" />
              Создать отчёт
            </PrimaryButton>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Surface className="lg:col-span-4 divide-y divide-white/[0.06] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
            <span className="text-xs font-medium text-[#F5F5F7]">Библиотека отчётов</span>
            <span className="text-[11px] font-mono text-[#787884] tabular-nums">{reports.length}</span>
          </div>
          {reports.map((rep) => {
            const active = selectedReport?.id === rep.id;
            return (
              <button
                key={rep.id}
                type="button"
                onClick={() => setSelectedReport(rep)}
                className={`relative w-full text-left p-4 transition-colors space-y-1 ${
                  active ? 'bg-[#14141A]' : 'hover:bg-white/[0.028]'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-1.5 bottom-1.5 w-[2px] bg-[#E11D74]"
                  />
                )}
                <p className="text-xs font-medium text-[#F5F5F7] truncate">{rep.title}</p>
                <p className="text-[11px] font-mono text-[#787884] truncate">
                  {translateReportType(rep.reportType)} · {rep.targetUsername} ·{' '}
                  {translateDataSource(rep.dataSource)}
                </p>
              </button>
            );
          })}
        </Surface>

        <Surface variant="stage" corners className="lg:col-span-8 p-6 sm:p-7 space-y-5">
          {selectedReport ? (
            <>
              <div className="border-b border-white/[0.08] pb-4 space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA] font-mono">
                  <FileText className="w-4 h-4 text-[#E11D74] shrink-0 stroke-[1.5]" />
                  <span>{translateReportType(selectedReport.reportType)}</span>
                  <span className="text-[#52525C]">·</span>
                  <span>{selectedReport.targetUsername}</span>
                  <span className="text-[#52525C]">·</span>
                  <span>{translateDataSource(selectedReport.dataSource)}</span>
                </div>
                <h2 className="text-lg font-medium text-[#F5F5F7]">{selectedReport.title}</h2>
              </div>
              <MarkdownRenderer content={selectedReport.summary} />
            </>
          ) : (
            <p className="text-xs text-[#686874]">
              Выберите отчёт из списка слева, чтобы открыть полный разбор.
            </p>
          )}
        </Surface>
      </div>

      <ModalShell
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Новый аналитический отчёт"
        subtitle="Сохраните структурированную аналитическую записку в архив рабочего пространства."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-[10px] font-mono uppercase tracking-[0.12em] text-[#787884] mb-1.5">
              Заголовок отчёта
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Например: Аудит вовлечённости Q4"
              required
              className="w-full px-3 py-2 text-xs nexora-field rounded-[2px]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-[0.12em] text-[#787884] mb-1.5">
                Тип отчёта
              </label>
              <SelectField
                value={reportType}
                onChange={(val) => setReportType(val as AnalysisReport['reportType'])}
                options={REPORT_TYPE_OPTIONS}
                ariaLabel="Тип отчёта"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-[0.12em] text-[#787884] mb-1.5">
                Целевой канал
              </label>
              <input
                type="text"
                value={targetUsername}
                onChange={(e) => setTargetUsername(e.target.value)}
                required
                className="w-full px-3 py-2 text-xs nexora-field rounded-[2px] font-mono"
              />
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-mono uppercase tracking-[0.12em] text-[#787884] mb-1.5">
              Выводы отчёта (Markdown)
            </label>
            <textarea
              rows={5}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Ключевые метрики, сегментация и рекомендации..."
              required
              className="w-full px-3 py-2 text-xs nexora-field rounded-[2px]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton onClick={() => setModalOpen(false)}>Отмена</SecondaryButton>
            <PrimaryButton type="submit">Сохранить отчёт</PrimaryButton>
          </div>
        </form>
      </ModalShell>
    </div>
  );
}
