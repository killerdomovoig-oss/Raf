import React, { useMemo, useState } from 'react';
import { HelpCircle } from 'lucide-react';
import { PageHeader, SearchField, Surface } from '../components/ui/Primitives';

const DOC_TOPICS = [
  {
    id: 'compliance',
    category: 'Комплаенс и приватность',
    title: 'Как NEXORA соблюдает правила Telegram API',
    body: 'Платформа NEXORA предназначена исключительно для поиска публичных каналов, агрегированной аналитики аудитории и согласованных партнёрских кампаний. Система никогда не запрашивает пароли Telegram, не хранит строковые сессии и блокирует доступ к закрытым чатам, личной переписке или персональным данным пользователей.',
  },
  {
    id: 'demo-vs-live',
    category: 'Источники данных',
    title: 'Различие между Демо-базой и боевыми интеграциями',
    body: 'Каждая таблица, график и отчёт явно помечают, получены ли данные из демонстрационной базы NEXORA или из настроенного боевого провайдера. Оценочная аудитория и показатели вовлечённости отражают расчётные модели до подключения реальных токенов.',
  },
  {
    id: 'ai-engine',
    category: 'ИИ-ассистент',
    title: 'Серверная интеграция Gemini AI',
    body: 'Диалоги с ИИ, структурированные рекомендации по аудитории и отчёты по конкурентам маршрутизируются через серверные API-маршруты NEXORA с использованием Gemini SDK, поэтому ключи никогда не попадают в браузер. При отсутствии ключа система переключается в явно обозначенный Демо-режим.',
  },
  {
    id: 'billing-mode',
    category: 'Биллинг',
    title: 'Тарифные планы и Тестовый режим',
    body: 'Тарифы Starter ($9/мес), Pro ($19/мес) и Business ($49/мес) регулируют ежемесячные квоты на поиск, аналитику, ИИ-запросы и количество рабочих пространств. Пока на сервере не заданы боевые ключи Stripe, смена тарифа работает в Тестовом режиме без списания средств.',
  },
];

export function HelpCenterPage() {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return DOC_TOPICS;
    return DOC_TOPICS.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.body.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Документация и архитектура"
        title="Центр помощи"
        subtitle="Документация платформы, принципы работы с данными и руководства по подключению интеграций."
      />

      <SearchField
        value={query}
        onChange={setQuery}
        placeholder="Поиск по документации..."
        ariaLabel="Поиск по документации"
        className="max-w-lg"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((topic, idx) => (
          <Surface
            key={topic.id}
            interactive
            variant={idx === 0 ? 'stage' : 'default'}
            corners={idx === 0}
            className="p-6 space-y-3"
          >
            <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.14em] text-[#A1A1AA]">
              <HelpCircle className="w-3.5 h-3.5 text-[#E11D74] stroke-[1.5]" />
              <span>{topic.category}</span>
            </div>
            <h2 className="text-sm font-medium text-[#F5F5F7]">{topic.title}</h2>
            <p className="text-xs text-[#8E8E98] leading-relaxed">{topic.body}</p>
          </Surface>
        ))}
      </div>
    </div>
  );
}
