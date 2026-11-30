export function translateStatus(status: string): string {
  const map: Record<string, string> = {
    Completed: 'Завершено',
    Running: 'Выполняется',
    Active: 'Активна',
    active: 'Активна',
    Healthy: 'Стабильно',
    Connected: 'Подключено',
    High: 'Высокая',
    Scheduled: 'Запланирована',
    Queued: 'В очереди',
    Medium: 'Средняя',
    Demonstration: 'Демо-режим',
    demonstration: 'Демо-режим',
    test_mode: 'Тестовый режим',
    Degraded: 'Замедление',
    Paused: 'На паузе',
    Attention: 'Требует внимания',
    Failed: 'Ошибка',
    Offline: 'Не в сети',
    Disconnected: 'Отключено',
    Draft: 'Черновик',
    Never: 'Не запускался',
    Low: 'Низкая',
    past_due: 'Просрочен',
    canceled: 'Отменена',
  };
  return map[status] || status;
}

export function translateDataSource(source: string): string {
  const map: Record<string, string> = {
    'Demo Dataset': 'Демо-база',
    'Public Directory': 'Публичный каталог',
    'Gemini AI': 'Gemini AI',
  };
  return map[source] || source;
}

export function translateReportType(type: string): string {
  const map: Record<string, string> = {
    'Audience Analysis': 'Анализ аудитории',
    'Competitor Research': 'Анализ конкурентов',
    'Discovery Export': 'Экспорт поиска',
    'Workflow Summary': 'Отчёт сценария',
  };
  return map[type] || type;
}

export function translateParserSourceType(type: string): string {
  const map: Record<string, string> = {
    'Public Channel Metadata': 'Метаданные публичных каналов',
    'Public Post Velocity': 'Частота публичных постов',
    'Public Poll Aggregates': 'Агрегаты публичных опросов',
  };
  return map[type] || type;
}

export function translateNotificationCategory(category: string): string {
  const map: Record<string, string> = {
    Discovery: 'Поиск',
    Campaign: 'Кампании',
    Workflow: 'Сценарии',
    System: 'Система',
  };
  return map[category] || category;
}

export function translateStepKind(kind: string): string {
  const map: Record<string, string> = {
    Trigger: 'Триггер',
    'Data Collection': 'Сбор данных',
    Analysis: 'Аналитика',
    'AI Recommendation': 'ИИ-рекомендация',
    Report: 'Отчёт',
  };
  return map[kind] || kind;
}
