import express from 'express';
import type { Request, Response } from 'express';
import http from 'http';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const GEMINI_MODEL = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim() === '') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

interface DemoCommunitySeed {
  name: string;
  username: string;
  category: string;
  language: string;
  estimatedAudienceSize: number;
  activityLevel: 'High' | 'Medium' | 'Low';
  similarityScore: number;
  description: string;
}

const DEMO_DISCOVERY_CATALOG: DemoCommunitySeed[] = [
  {
    name: 'Основатели AI и Продукты',
    username: '@demo_ai_builders',
    category: 'ИИ и машинное обучение',
    language: 'Русский',
    estimatedAudienceSize: 48200,
    activityLevel: 'High',
    similarityScore: 95,
    description: 'Публичное сообщество основателей SaaS, ML-инженеров и продакт-директоров с кейсами и бенчмарками (Демо-данные).',
  },
  {
    name: 'B2B SaaS Growth и Маркетинг',
    username: '@demo_saas_growth',
    category: 'Маркетинг и рост',
    language: 'Русский',
    estimatedAudienceSize: 31450,
    activityLevel: 'High',
    similarityScore: 92,
    description: 'Публичный канал про лидогенерацию, удержание когорт и дистрибуцию B2B-продуктов (Демо-данные).',
  },
  {
    name: 'Финтех и Платежные Системы',
    username: '@demo_fintech_pulse',
    category: 'Финтех',
    language: 'Английский',
    estimatedAudienceSize: 64800,
    activityLevel: 'Medium',
    similarityScore: 87,
    description: 'Обзоры платежной инфраструктуры, embedded finance и казначейских API (Демо-данные).',
  },
  {
    name: 'DevTools и Облачная Инфраструктура',
    username: '@demo_devtools_hq',
    category: 'Разработка и DevOps',
    language: 'Русский',
    estimatedAudienceSize: 27900,
    activityLevel: 'High',
    similarityScore: 89,
    description: 'Инженерные дискуссии про Kubernetes, observability, TypeScript и высоконагруженные бэкенды (Демо-данные).',
  },
  {
    name: 'DACH Tech & Venture Dispatch',
    username: '@demo_dach_venture',
    category: 'Венчур и стартапы',
    language: 'Немецкий',
    estimatedAudienceSize: 19300,
    activityLevel: 'Medium',
    similarityScore: 80,
    description: 'Немецкоязычный дайджест посевных раундов и SaaS-бенчмарков региона DACH (Демо-данные).',
  },
  {
    name: 'Дизайн-системы и Интерфейсы',
    username: '@demo_design_systems',
    category: 'Дизайн и продукт',
    language: 'Русский',
    estimatedAudienceSize: 22400,
    activityLevel: 'High',
    similarityScore: 86,
    description: 'Публичный архив дизайн-токенов, доступных компонентов и разборов сложных B2B-дашбордов (Демо-данные).',
  },
  {
    name: 'Global Web3 Infrastructure',
    username: '@demo_infra_research',
    category: 'Инфраструктура',
    language: 'Английский',
    estimatedAudienceSize: 52100,
    activityLevel: 'Medium',
    similarityScore: 82,
    description: 'Технический дайджест по распределенным системам, консенсусу и инфраструктуре данных (Демо-данные).',
  },
  {
    name: 'LATAM Product & Growth',
    username: '@demo_latam_growth',
    category: 'Маркетинг и рост',
    language: 'Испанский',
    estimatedAudienceSize: 15800,
    activityLevel: 'Low',
    similarityScore: 75,
    description: 'Испаноязычное сообщество продакт-менеджеров и специалистов по привлечению трафика (Демо-данные).',
  },
];

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const geminiConfigured = getGeminiClient() !== null;
    const telegramConfigured = Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_BOT_TOKEN.trim() !== '');
    const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY.trim() !== '');

    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      integrations: {
        gemini: {
          configured: geminiConfigured,
          mode: geminiConfigured ? 'live' : 'demonstration',
          model: GEMINI_MODEL,
        },
        telegram: {
          configured: telegramConfigured,
          mode: telegramConfigured ? 'configured' : 'demonstration',
        },
        billing: {
          configured: stripeConfigured,
          mode: stripeConfigured ? 'stripe_live' : 'test_mode',
        },
      },
    });
  });

  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY_MISSING',
        message: 'API-ключ Gemini не настроен на сервере. На клиенте включён демонстрационный режим.',
      });
      return;
    }

    const body = req.body as {
      messages?: Array<{ role?: unknown; content?: unknown }>;
      context?: {
        workspaceName?: unknown;
        communitiesCount?: unknown;
        campaignsCount?: unknown;
        savedCommunities?: unknown;
      };
    };

    if (!Array.isArray(body?.messages) || body.messages.length === 0) {
      res.status(400).json({ error: 'INVALID_REQUEST', message: 'Требуется непустой список сообщений.' });
      return;
    }

    const sanitizedMessages = body.messages
      .slice(-16)
      .map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: sanitizeString(m.content, 4000) }],
      }))
      .filter((m) => m.parts[0].text.length > 0);

    if (sanitizedMessages.length === 0) {
      res.status(400).json({ error: 'EMPTY_MESSAGES', message: 'Введите непустое сообщение.' });
      return;
    }

    const workspaceName = sanitizeString(body.context?.workspaceName, 100) || 'Рабочее пространство NEXORA';
    const communitiesCount = typeof body.context?.communitiesCount === 'number' ? body.context.communitiesCount : 0;
    const campaignsCount = typeof body.context?.campaignsCount === 'number' ? body.context.campaignsCount : 0;
    const savedNames = Array.isArray(body.context?.savedCommunities)
      ? body.context.savedCommunities.slice(0, 10).map((s) => sanitizeString(s, 80)).filter(Boolean).join(', ')
      : 'Пока нет';

    const systemInstruction = [
      'Ты — NEXORA Intelligence, корпоративный ИИ-советник по росту в Telegram, аналитике аудитории и разрешённым маркетинговым кампаниям.',
      `Активное пространство: ${workspaceName}. Отслеживаемых сообществ: ${communitiesCount}. Кампаний: ${campaignsCount}. Избранные каналы: ${savedNames}.`,
      'Правила:',
      '- Отвечай на русском языке (структурированный, лаконичный Markdown).',
      '- Давай точные, практичные рекомендации по контенту, партнёрским интеграциям и выбору каналов.',
      '- Строго соблюдай правила платформы Telegram: никогда не предлагай несогласованные рассылки, спам, парсинг личных данных (PII) или накрутку.',
      '- Чётко разделяй оценочные демо-метрики и подтверждённые данные.',
    ].join('\n');

    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: sanitizedMessages,
        config: {
          systemInstruction,
        },
      });

      const reply = response.text ?? 'Не удалось сформировать ответ в данный момент.';
      res.json({
        reply,
        model: GEMINI_MODEL,
        mode: 'live',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Ошибка при обращении к Gemini API.';
      console.error('Gemini chat error:', message);
      res.status(502).json({
        error: 'GEMINI_UPSTREAM_ERROR',
        message,
      });
    }
  });

  app.post('/api/ai/analyze', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY_MISSING',
        message: 'API-ключ Gemini не настроен на сервере.',
      });
      return;
    }

    const body = req.body as {
      community?: {
        name?: unknown;
        username?: unknown;
        category?: unknown;
        language?: unknown;
        estimatedAudienceSize?: unknown;
        activityLevel?: unknown;
        dataSource?: unknown;
      };
    };

    const name = sanitizeString(body?.community?.name, 140);
    const username = sanitizeString(body?.community?.username, 80);
    if (!name || !username) {
      res.status(400).json({ error: 'INVALID_COMMUNITY', message: 'Требуются название и @username сообщества.' });
      return;
    }

    const category = sanitizeString(body?.community?.category, 60) || 'Общее';
    const language = sanitizeString(body?.community?.language, 40) || 'Русский';
    const audience = typeof body?.community?.estimatedAudienceSize === 'number' ? body.community.estimatedAudienceSize : 0;
    const activity = sanitizeString(body?.community?.activityLevel, 20) || 'Medium';
    const dataSource = sanitizeString(body?.community?.dataSource, 40) || 'Demo Dataset';

    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Проанализируй профиль Telegram-сообщества и верни структурированные рекомендации на русском языке:\nНазвание: ${name}\nUsername: ${username}\nКатегория: ${category}\nЯзык: ${language}\nОценка аудитории: ${audience}\nАктивность: ${activity}\nИсточник: ${dataSource}`,
        config: {
          systemInstruction: 'Ты корпоративный аналитик Telegram-аудитории. Отвечай строго на русском языке. Не выдумывай несуществующие факты — формулируй выводы как стратегические гипотезы на основе профиля.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              executiveSummary: { type: Type.STRING, description: 'Краткое резюме из 2 предложений на русском языке.' },
              contentAngles: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Три рекомендуемых формата контента или партнёрских размещений на русском языке.',
              },
              riskAndComplianceNotes: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Два замечания по достоверности данных и соблюдению правил на русском языке.',
              },
              recommendedCadence: { type: Type.STRING, description: 'Рекомендуемая частота публикаций или интеграций на русском языке.' },
            },
            required: ['executiveSummary', 'contentAngles', 'riskAndComplianceNotes', 'recommendedCadence'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        mode: 'live',
        model: GEMINI_MODEL,
        analysis: parsed,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Не удалось выполнить ИИ-анализ.';
      console.error('Gemini analyze error:', message);
      res.status(502).json({ error: 'GEMINI_UPSTREAM_ERROR', message });
    }
  });

  app.post('/api/ai/competitor-report', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY_MISSING',
        message: 'API-ключ Gemini не настроен на сервере.',
      });
      return;
    }

    const body = req.body as {
      competitors?: Array<{
        name?: unknown;
        username?: unknown;
        estimatedAudienceSize?: unknown;
        weeklyGrowthPct?: unknown;
        postsPerWeek?: unknown;
        engagementRatePct?: unknown;
      }>;
    };

    if (!Array.isArray(body?.competitors) || body.competitors.length === 0) {
      res.status(400).json({ error: 'INVALID_COMPETITORS', message: 'Добавьте хотя бы одного конкурента.' });
      return;
    }

    const summaryRows = body.competitors
      .slice(0, 10)
      .map(
        (c) =>
          `${sanitizeString(c.name, 80)} (${sanitizeString(c.username, 50)}): Аудитория=${Number(c.estimatedAudienceSize || 0)}, Рост/нед=${Number(c.weeklyGrowthPct || 0)}%, Постов/нед=${Number(c.postsPerWeek || 0)}, Вовлечённость=${Number(c.engagementRatePct || 0)}%`
      )
      .join('\n');

    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Сформируй лаконичный конкурентный отчёт на русском языке по этим Telegram-каналам:\n${summaryRows}`,
        config: {
          systemInstruction: 'Создай структурированный Markdown-отчёт на русском языке с тремя разделами: Свободные ниши и позиционирование, Выводы по частоте публикаций, Рекомендуемые действия. Опирайся только на переданные цифры.',
        },
      });

      res.json({
        mode: 'live',
        model: GEMINI_MODEL,
        reportMarkdown: response.text ?? '',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Ошибка генерации отчёта по конкурентам.';
      console.error('Gemini competitor report error:', message);
      res.status(502).json({ error: 'GEMINI_UPSTREAM_ERROR', message });
    }
  });

  app.post('/api/telegram/discover', (req: Request, res: Response) => {
    const body = req.body as { seedReference?: unknown };
    const seedReference = sanitizeString(body?.seedReference, 140);
    if (!seedReference || seedReference.length < 2) {
      res.status(400).json({ error: 'INVALID_SEED', message: 'Укажите корректный @username или ссылку t.me/.' });
      return;
    }

    const normalizedSeed = seedReference.toLowerCase();
    const matches = DEMO_DISCOVERY_CATALOG.map((item) => {
      const topicBoost =
        normalizedSeed.includes('ai') && item.category.includes('ИИ') ? 3 :
        normalizedSeed.includes('saas') && item.category.includes('Маркетинг') ? 3 :
        normalizedSeed.includes('dev') && item.category.includes('Разработка') ? 3 : 0;

      return {
        ...item,
        similarityScore: Math.min(98, item.similarityScore + topicBoost),
        dataSource: 'Demo Dataset' as const,
        discoveredAt: new Date().toISOString().split('T')[0],
      };
    }).sort((a, b) => b.similarityScore - a.similarityScore);

    res.json({
      providerMode: process.env.TELEGRAM_BOT_TOKEN ? 'configured' : 'demonstration',
      seedReference,
      notice: 'Результаты сформированы из демонстрационного каталога NEXORA. Подключите Telegram API в разделе «Подключённые аккаунты» для работы с живым каталогом.',
      results: matches,
    });
  });

  app.post('/api/telegram/parse', (req: Request, res: Response) => {
    const body = req.body as { sourceReference?: unknown; sourceType?: unknown; sampleLimit?: unknown };
    const sourceReference = sanitizeString(body?.sourceReference, 140);
    const sourceType = sanitizeString(body?.sourceType, 60) || 'Public Channel Metadata';
    const sampleLimit = Math.min(500, Math.max(5, Number(body?.sampleLimit) || 50));

    if (!sourceReference || sourceReference.length < 2) {
      res.status(400).json({ error: 'INVALID_SOURCE', message: 'Укажите публичный канал.' });
      return;
    }

    const topics = ['Релиз продукта', 'Отраслевой бенчмарк', 'Недельный дайджест', 'AMA-сессия с сообществом'];
    const records = Array.from({ length: Math.min(8, sampleLimit) }, (_, idx) => ({
      recordId: `pub_${Date.now().toString(36)}_${idx + 1}`,
      channel: sourceReference.startsWith('@') ? sourceReference : `@${sourceReference.replace(/^https?:\/\/t\.me\//, '')}`,
      sourceType,
      publishedDate: new Date(Date.now() - idx * 86400000).toISOString().split('T')[0],
      viewsEstimate: 2400 + idx * 380,
      reactionsEstimate: 84 + idx * 14,
      forwardsEstimate: 19 + idx * 3,
      topicLabel: topics[idx % topics.length],
      dataClassification: 'Демо: публичные агрегаты (без PII)',
    }));

    res.json({
      providerMode: process.env.TELEGRAM_BOT_TOKEN ? 'configured' : 'demonstration',
      sourceReference,
      sourceType,
      collectedCount: records.length,
      records,
    });
  });

  app.post('/api/billing/checkout-preview', (req: Request, res: Response) => {
    const body = req.body as { planId?: unknown };
    const planId = sanitizeString(body?.planId, 20);
    if (!['starter', 'pro', 'business'].includes(planId)) {
      res.status(400).json({ error: 'INVALID_PLAN', message: 'Некорректный тарифный план.' });
      return;
    }

    const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY.trim() !== '');
    res.json({
      billingMode: stripeConfigured ? 'stripe_live' : 'test_mode',
      stripeConfigured,
      planId,
      message: stripeConfigured
        ? 'Интеграция Stripe активна. Готово к переходу в Stripe Checkout.'
        : 'Тестовый режим: тариф обновлён локально для демонстрации без реального списания. Задайте STRIPE_SECRET_KEY для реальной оплаты.',
    });
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: disableHmr ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`NEXORA server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start NEXORA server:', err);
  process.exit(1);
});
