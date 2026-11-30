import React, { useState } from 'react';
import { KeyRound, MailCheck, Save, Shield } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { PageHeader, PrimaryButton, SecondaryButton, StatusText, Surface } from '../components/ui/Primitives';

export function SettingsPage() {
  const {
    user,
    openAuthModal,
    updateDisplayName,
    requestPasswordReset,
    resendVerificationEmail,
    signOut,
  } = useAuth();
  const { workspace, updateWorkspaceName, integrations, isCloudSynced, pushToast } = useWorkspace();

  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [wsName, setWsName] = useState(workspace.name);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('login');
      return;
    }
    if (displayName.trim()) {
      await updateDisplayName(displayName.trim());
      pushToast({ title: 'Профиль обновлён', variant: 'success' });
    }
  };

  const handleSaveWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateWorkspaceName(wsName);
  };

  const handlePasswordReset = async () => {
    if (!user?.email) {
      openAuthModal('reset');
      return;
    }
    await requestPasswordReset(user.email);
    pushToast({ title: 'Письмо для сброса пароля отправлено', description: user.email, variant: 'success' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Конфигурация системы"
        title="Настройки"
        subtitle="Управление профилем, параметрами рабочего пространства, авторизацией и готовностью интеграций."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Surface variant="stage" corners className="p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
            <h2 className="text-sm font-medium text-[#F5F5F7]">Профиль и авторизация</h2>
            <StatusText status={user ? (isCloudSynced ? 'Connected' : 'Attention') : 'Demonstration'} />
          </div>

          {!user ? (
            <div className="space-y-4">
              <p className="text-xs text-[#8E8E98] leading-relaxed">
                Вы работаете в NEXORA в гостевом демонстрационном режиме. Войдите через Google или Email, чтобы сохранять рабочие пространства в облаке и использовать защищённые маршруты.
              </p>
              <PrimaryButton onClick={() => openAuthModal('login')}>
                Войти или зарегистрироваться
              </PrimaryButton>
            </div>
          ) : (
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-[10px] font-mono uppercase tracking-[0.12em] text-[#787884] mb-1.5">
                  Email аккаунта
                </label>
                <input
                  type="text"
                  value={user.email || ''}
                  disabled
                  className="w-full h-[36px] px-3 py-2 text-xs nexora-field rounded-[2px] text-[#686874]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono uppercase tracking-[0.12em] text-[#787884] mb-1.5">
                  Отображаемое имя
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full h-[36px] px-3 py-2 text-xs nexora-field rounded-[2px]"
                />
              </div>

              {!user.emailVerified && (
                <div className="p-3.5 rounded-[2px] bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-3">
                  <span className="text-xs text-amber-200">
                    Подтвердите email для синхронизации с Firestore.
                  </span>
                  <SecondaryButton onClick={() => void resendVerificationEmail()}>
                    <MailCheck className="w-3.5 h-3.5 stroke-[1.5]" />
                    Отправить ещё раз
                  </SecondaryButton>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <PrimaryButton type="submit">
                  <Save className="w-3.5 h-3.5 stroke-[1.75]" />
                  Сохранить профиль
                </PrimaryButton>
                <SecondaryButton onClick={() => void handlePasswordReset()}>
                  <KeyRound className="w-3.5 h-3.5 stroke-[1.5]" />
                  Сбросить пароль
                </SecondaryButton>
                <SecondaryButton onClick={() => void signOut()}>Выйти</SecondaryButton>
              </div>
            </form>
          )}
        </Surface>

        <Surface className="p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
            <h2 className="text-sm font-medium text-[#F5F5F7]">Конфигурация рабочего пространства</h2>
            <span className="text-xs font-mono text-[#686874]">{workspace.slug}</span>
          </div>
          <form onSubmit={handleSaveWorkspace} className="space-y-4">
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-[0.12em] text-[#787884] mb-1.5">
                Название рабочего пространства
              </label>
              <input
                type="text"
                value={wsName}
                onChange={(e) => setWsName(e.target.value)}
                required
                className="w-full h-[36px] px-3 py-2 text-xs nexora-field rounded-[2px]"
              />
            </div>
            <PrimaryButton type="submit">
              <Save className="w-3.5 h-3.5 stroke-[1.75]" />
              Обновить название
            </PrimaryButton>
          </form>

          <div className="pt-4 border-t border-white/[0.08] space-y-3">
            <div className="flex items-center gap-2 text-xs font-medium text-[#F5F5F7]">
              <Shield className="w-4 h-4 text-emerald-400 stroke-[1.5]" />
              Готовность серверных интеграций
            </div>
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-[#8E8E98]">
                  Gemini AI (<code className="font-mono text-[#D4D4DC]">GEMINI_API_KEY</code>)
                </span>
                <StatusText status={integrations.gemini.configured ? 'Connected' : 'Demonstration'} />
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#8E8E98]">
                  Telegram-коннектор (<code className="font-mono text-[#D4D4DC]">TELEGRAM_BOT_TOKEN</code>)
                </span>
                <StatusText status={integrations.telegram.configured ? 'Connected' : 'Demonstration'} />
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#8E8E98]">
                  Биллинг Stripe (<code className="font-mono text-[#D4D4DC]">STRIPE_SECRET_KEY</code>)
                </span>
                <StatusText status={integrations.billing.configured ? 'Active' : 'test_mode'} />
              </div>
            </div>
          </div>
        </Surface>
      </div>
    </div>
  );
}
