import React, { useState } from 'react';
import { Check, Copy, Plus, Send, Trash2, Eraser } from 'lucide-react';
import { useWorkspace } from '../contexts/WorkspaceContext';
import type { AIMessage } from '../types/nexora';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { RadarViewport3D } from '../components/three/RadarViewport3D';
import { PageHeader, PrimaryButton, SecondaryButton, StatusText, Surface } from '../components/ui/Primitives';
import { ApertureCoreIcon } from '../components/ui/Icons';

const SUGGESTED_PROMPTS = [
  'Порекомендуй 3 лучших сообщества из базы для запуска корпоративного SaaS-продукта.',
  'Составь корректный партнёрский бриф для размещения в @demo_ai_builders.',
  'Оцени прогресс текущих кампаний и предложи следующие шаги по оптимизации.',
  'Сравни @demo_saas_growth и @demo_data_stack для еженедельной контент-стратегии.',
];

export function AIAssistantPage() {
  const {
    workspace,
    communities,
    campaigns,
    conversations,
    integrations,
    createConversation,
    appendMessagesToConversation,
    clearConversation,
    deleteConversation,
    pushToast,
  } = useWorkspace();

  const [activeConvId, setActiveConvId] = useState(conversations[0]?.id || '');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeConv =
    conversations.find((c) => c.id === activeConvId) || conversations[0] || null;

  const handleNewChat = async () => {
    const id = await createConversation('Новый диалог');
    setActiveConvId(id);
  };

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleSend = async (promptText?: string) => {
    const text = (promptText ?? input).trim();
    if (!text || sending) return;

    let convId = activeConv?.id;
    if (!convId) {
      convId = await createConversation(text.slice(0, 48));
      setActiveConvId(convId);
    }

    const now = new Date().toTimeString().slice(0, 5);
    const userMsg: AIMessage = {
      id: `msg_${Date.now()}_u`,
      role: 'user',
      content: text,
      timestamp: now,
    };

    if (!promptText) setInput('');
    setSending(true);

    try {
      const historyForApi = [...(activeConv?.messages || []), userMsg].map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: historyForApi,
          context: {
            workspaceName: workspace.name,
            communitiesCount: communities.length,
            campaignsCount: campaigns.length,
            savedCommunities: communities.filter((c) => c.saved).map((c) => `${c.name} (${c.username})`),
          },
        }),
      });

      const data = await res.json();
      let assistantMsg: AIMessage;

      if (res.ok && data.reply) {
        assistantMsg = {
          id: `msg_${Date.now()}_a`,
          role: 'assistant',
          content: data.reply,
          timestamp: new Date().toTimeString().slice(0, 5),
          mode: 'live',
        };
      } else {
        const topSaved = communities.filter((c) => c.saved).slice(0, 3);
        assistantMsg = {
          id: `msg_${Date.now()}_a`,
          role: 'assistant',
          mode: 'demonstration',
          timestamp: new Date().toTimeString().slice(0, 5),
          content: `### Демонстрационный режим\n\n*Серверное примечание: ${
            data.message || 'GEMINI_API_KEY не задан.'
          }*\n\nПо вашему запросу **«${text}»** сформирована базовая рекомендация на основе рабочего пространства:\n\n- **Избранные каналы (${topSaved.length} приоритетных):** ${
            topSaved.map((c) => `\`${c.username}\``).join(', ') || 'пока не выбраны'
          }.\n- **Стратегия:** Делайте упор на согласованные экспертные размещения и технические разборы.\n- **Следующий шаг:** Перейдите в раздел «Кампании», чтобы запланировать интеграцию в выбранных сообществах.`,
        };
      }

      const nextTitle =
        (activeConv?.messages.length || 0) === 0 ? text.slice(0, 52) : activeConv?.title;
      await appendMessagesToConversation(convId, [userMsg, assistantMsg], nextTitle);
    } catch {
      pushToast({
        title: 'Ошибка отправки сообщения',
        description: 'Проверьте подключение к серверу.',
        variant: 'error',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Интеллектуальный советник Gemini"
        title="ИИ-ассистент"
        subtitle="Анализируйте сообщества, интерпретируйте метрики и создавайте контент-стратегии для Telegram."
        actions={
          <>
            <StatusText status={integrations.gemini.configured ? 'Connected' : 'Demonstration'} />
            <SecondaryButton onClick={() => void handleNewChat()}>
              <Plus className="w-3.5 h-3.5 stroke-[1.5]" />
              Новый диалог
            </SecondaryButton>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[580px]">
        <Surface className="lg:col-span-3 p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between pb-2.5 border-b border-white/[0.08]">
            <span className="text-xs font-medium text-[#F5F5F7]">История диалогов</span>
            <span className="text-[11px] font-mono text-[#787884] tabular-nums">
              {conversations.length}
            </span>
          </div>
          <div className="flex-1 space-y-1.5 overflow-y-auto">
            {conversations.map((conv) => {
              const isSelected = activeConv?.id === conv.id;
              return (
                <div
                  key={conv.id}
                  className={`relative group flex items-center justify-between gap-2 px-3 py-2.5 rounded-[2px] text-xs transition-colors ${
                    isSelected
                      ? 'bg-[#15151C] border border-white/[0.2] text-white'
                      : 'text-[#8E8E98] hover:text-white hover:bg-white/[0.03] border border-transparent'
                  }`}
                >
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1.5 bottom-1.5 w-[2px] bg-[#E11D74]"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveConvId(conv.id)}
                    className="flex-1 text-left truncate font-medium"
                  >
                    <span className="truncate">{conv.title}</span>
                  </button>
                  {conversations.length > 1 && (
                    <button
                      type="button"
                      onClick={() => void deleteConversation(conv.id)}
                      aria-label={`Удалить диалог ${conv.title}`}
                      className="opacity-0 group-hover:opacity-100 text-[#686874] hover:text-rose-400 transition-opacity"
                    >
                      <Trash2 className="w-3.5 h-3.5 stroke-[1.5]" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </Surface>

        <Surface variant="stage" corners className="lg:col-span-9 flex flex-col overflow-hidden">
          <div className="px-6 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <ApertureCoreIcon className="w-4 h-4 text-[#A1A1AA] shrink-0" />
              <span className="text-xs font-medium text-[#F5F5F7] truncate">
                {activeConv?.title || 'NEXORA Intelligence'}
              </span>
            </div>
            {activeConv && activeConv.messages.length > 0 && (
              <button
                type="button"
                onClick={() => void clearConversation(activeConv.id)}
                className="inline-flex items-center gap-1.5 text-xs text-[#8E8E98] hover:text-white transition-colors"
              >
                <Eraser className="w-3.5 h-3.5 stroke-[1.5]" />
                Очистить
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-5 max-h-[460px]">
            {!activeConv || activeConv.messages.length === 0 ? (
              <div className="space-y-6">
                <div className="relative grid grid-cols-1 md:grid-cols-12 items-center gap-4 rounded-[2px] bg-[#060608] border border-white/[0.09] p-5">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-white/30"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r border-white/30"
                  />
                  <div className="md:col-span-7 space-y-2">
                    <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8A8A96]">
                      NEXORA Intelligence Core
                    </p>
                    <h3 className="text-base font-medium text-[#F5F5F7]">
                      Быстрые аналитические сценарии
                    </h3>
                    <p className="text-xs text-[#8E8E98] leading-relaxed">
                      Выберите готовый запрос или сформулируйте собственную задачу по отбору каналов, медиаплану или стратегии роста.
                    </p>
                  </div>
                  <div className="md:col-span-5 h-40">
                    <RadarViewport3D variant="prism" scanning={sending} className="w-full h-40" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {SUGGESTED_PROMPTS.map((prompt, idx) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void handleSend(prompt)}
                      className="group relative text-left p-4 rounded-[2px] bg-[#09090D] border border-white/[0.08] hover:border-white/[0.24] hover:bg-[#111116] text-xs text-[#E4E4EA] leading-relaxed transition-colors"
                    >
                      <span className="block text-[10px] font-mono text-[#686874] mb-1.5">
                        0{idx + 1} · СЦЕНАРИЙ
                      </span>
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              activeConv.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col gap-1.5 ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div className="flex items-center gap-2 text-[11px] text-[#787884]">
                    <span>{msg.role === 'user' ? 'Вы' : 'NEXORA Intelligence'}</span>
                    <span>·</span>
                    <span className="font-mono tabular-nums">{msg.timestamp}</span>
                    {msg.mode && (
                      <>
                        <span>·</span>
                        <span className={msg.mode === 'live' ? 'text-[#E11D74]' : 'text-[#A1A1AA]'}>
                          {msg.mode === 'live' ? 'Gemini Live' : 'Демо-режим'}
                        </span>
                      </>
                    )}
                  </div>
                  <div
                    className={`max-w-2xl rounded-[2px] px-4.5 py-3.5 border ${
                      msg.role === 'user'
                        ? 'bg-[#15151C] border-white/[0.18] text-white text-sm'
                        : 'bg-[#09090D] border-white/[0.08] text-[#E4E4EA]'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <p className="leading-relaxed">{msg.content}</p>
                    ) : (
                      <div className="space-y-3">
                        <MarkdownRenderer content={msg.content} />
                        <div className="pt-2.5 border-t border-white/[0.06] flex justify-end">
                          <button
                            type="button"
                            onClick={() => void handleCopy(msg.id, msg.content)}
                            className="inline-flex items-center gap-1.5 text-[11px] text-[#8E8E98] hover:text-white transition-colors"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-400 stroke-[1.5]" />
                                Скопировано
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3 stroke-[1.5]" />
                                Копировать
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}

            {sending && (
              <div className="text-xs text-[#D4D4DC] font-mono">
                Формирование аналитического ответа...
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="p-4 border-t border-white/[0.08] flex items-center gap-3 bg-[#060608]"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Спросите о стратегии роста, подборе каналов или результатах кампаний..."
              aria-label="Сообщение ИИ-ассистенту"
              className="flex-1 min-h-[36px] px-3.5 py-2 text-xs nexora-field rounded-[2px] placeholder-[#686874]"
            />
            <PrimaryButton type="submit" disabled={sending || !input.trim()}>
              <Send className="w-3.5 h-3.5 stroke-[1.75]" />
              Отправить
            </PrimaryButton>
          </form>
        </Surface>
      </div>
    </div>
  );
}
