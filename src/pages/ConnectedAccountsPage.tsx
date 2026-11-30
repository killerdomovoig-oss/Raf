import React, { useState } from 'react';
import { Link2, Plus, ShieldCheck, Unplug } from 'lucide-react';
import { useWorkspace } from '../contexts/WorkspaceContext';
import type { ConnectedAccount } from '../types/nexora';
import {
  IconFrame,
  ModalShell,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  SelectField,
  StatusText,
  Surface,
} from '../components/ui/Primitives';

const PROVIDER_OPTIONS = [
  { value: 'telegram_bot_api', label: 'Telegram Bot API (аналитика только для чтения)' },
  { value: 'telegram_public_directory', label: 'Индекс публичного каталога' },
];

export function ConnectedAccountsPage() {
  const { connectedAccounts, connectTelegramAccount, disconnectAccount, integrations } =
    useWorkspace();
  const [modalOpen, setModalOpen] = useState(false);
  const [provider, setProvider] = useState<ConnectedAccount['provider']>('telegram_bot_api');
  const [accountIdentifier, setAccountIdentifier] = useState('@my_brand_bot');
  const [displayLabel, setDisplayLabel] = useState('Аналитический бот бренда');

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountIdentifier.trim() || !displayLabel.trim()) return;
    await connectTelegramAccount({ provider, accountIdentifier, displayLabel });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Шлюз без паролей · Read-Only API"
        title="Подключённые аккаунты"
        subtitle="Управление коннекторами Telegram Bot API (только чтение) и адаптерами публичных каталогов."
        actions={
          <PrimaryButton onClick={() => setModalOpen(true)}>
            <Plus className="w-3.5 h-3.5 stroke-[1.75]" />
            Добавить коннектор
          </PrimaryButton>
        }
      />

      <Surface className="px-5 py-3.5 flex items-start sm:items-center gap-3 text-xs text-[#8E8E98]">
        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5 sm:mt-0 stroke-[1.5]" />
        <span>
          Архитектура без паролей: NEXORA никогда не запрашивает пароли пользователей Telegram и не хранит строковые сессии. Боевые подключения используют токен Telegram Bot API из серверных секретов (
          {integrations.telegram.configured
            ? 'TELEGRAM_BOT_TOKEN обнаружен'
            : 'сейчас активен Демо-режим'}
          ).
        </span>
      </Surface>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {connectedAccounts.map((acc) => (
          <Surface key={acc.id} interactive corners className="p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <IconFrame icon={Link2} tone="graphite" size="md" />
                <div className="space-y-0.5 min-w-0">
                  <h2 className="text-sm font-medium text-[#F5F5F7] truncate">{acc.displayLabel}</h2>
                  <p className="text-xs font-mono text-[#8E8E98] truncate">
                    {acc.accountIdentifier}
                  </p>
                </div>
              </div>
              <StatusText status={acc.status} />
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs pt-3.5 border-t border-white/[0.08]">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#686874]">
                  Дата подключения
                </p>
                <p className="font-mono text-[#F2F2F5] tabular-nums mt-1">{acc.connectedAt}</p>
              </div>
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#686874]">
                  Канал связи
                </p>
                <div className="mt-1">
                  <StatusText status={acc.healthStatus} />
                </div>
              </div>
            </div>

            <div className="space-y-1.5 p-3.5 rounded-[2px] bg-[#08080B] border border-white/[0.07]">
              <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#686874]">
                Разрешённые области доступа
              </p>
              <p className="text-xs font-mono text-[#D4D4DC] leading-relaxed">
                {acc.permissions.join(' · ')}
              </p>
            </div>

            <div className="pt-1 flex justify-end">
              {acc.status !== 'Disconnected' && (
                <SecondaryButton onClick={() => void disconnectAccount(acc.id)}>
                  <Unplug className="w-3.5 h-3.5 text-rose-400 stroke-[1.5]" />
                  Отключить
                </SecondaryButton>
              )}
            </div>
          </Surface>
        ))}
      </div>

      <ModalShell
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Регистрация коннектора"
        subtitle="Зарегистрируйте идентификатор Telegram-бота или адаптер публичного каталога."
      >
        <form onSubmit={handleConnect} className="space-y-4">
          <p className="text-xs text-[#8E8E98] leading-relaxed">
            Для активации реальных запросов к Telegram укажите{' '}
            <code className="font-mono text-[#F2F2F5]">TELEGRAM_BOT_TOKEN</code> в секретах сервера.
          </p>
          <div>
            <label className="block text-[10px] font-mono uppercase tracking-[0.12em] text-[#787884] mb-1.5">
              Тип провайдера
            </label>
            <SelectField
              value={provider}
              onChange={(val) => setProvider(val as ConnectedAccount['provider'])}
              options={PROVIDER_OPTIONS}
              ariaLabel="Тип провайдера"
            />
          </div>
          <div>
            <label className="block text-[10px] font-mono uppercase tracking-[0.12em] text-[#787884] mb-1.5">
              Идентификатор бота или канала
            </label>
            <input
              type="text"
              value={accountIdentifier}
              onChange={(e) => setAccountIdentifier(e.target.value)}
              required
              className="w-full px-3 py-2 text-xs nexora-field rounded-[2px] font-mono"
            />
          </div>
          <div>
            <label className="block text-[10px] font-mono uppercase tracking-[0.12em] text-[#787884] mb-1.5">
              Отображаемое название
            </label>
            <input
              type="text"
              value={displayLabel}
              onChange={(e) => setDisplayLabel(e.target.value)}
              required
              className="w-full px-3 py-2 text-xs nexora-field rounded-[2px]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton onClick={() => setModalOpen(false)}>Отмена</SecondaryButton>
            <PrimaryButton type="submit">Подключить</PrimaryButton>
          </div>
        </form>
      </ModalShell>
    </div>
  );
}
