import React, { useState } from 'react';
import { X, Mail, Lock, User as UserIcon, ArrowRight, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { PrimaryButton, SegmentedTabs } from './ui/Primitives';

export function AuthModal() {
  const {
    authModalOpen,
    authModalMode,
    openAuthModal,
    closeAuthModal,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    requestPasswordReset,
  } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (!authModalOpen) return null;

  const handleGoogle = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Ошибка входа через Google.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!email.trim()) {
      setErrorMsg('Введите адрес электронной почты.');
      return;
    }

    setLoading(true);
    try {
      if (authModalMode === 'login') {
        await signInWithEmail(email.trim(), password);
      } else if (authModalMode === 'register') {
        if (password.length < 6) {
          setErrorMsg('Пароль должен содержать не менее 6 символов.');
          setLoading(false);
          return;
        }
        await registerWithEmail(name.trim(), email.trim(), password);
        setSuccessMsg('Аккаунт создан. Подтвердите email по ссылке, отправленной на вашу почту.');
      } else {
        await requestPasswordReset(email.trim());
        setSuccessMsg('Инструкция по сбросу пароля отправлена на указанный адрес.');
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      if (raw.includes('operation-not-allowed')) {
        setErrorMsg(
          'Вход по Email/паролю ещё не активирован в этом проекте Firebase. Используйте вход через Google ниже или включите провайдер Email/Password в консоли Firebase.'
        );
      } else {
        setErrorMsg(raw);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="relative w-full max-w-md nexora-stage rounded-[2px] overflow-hidden shadow-[0_32px_90px_rgba(0,0,0,0.95)]"
      >
        <span aria-hidden="true" className="pointer-events-none absolute top-0 left-0 w-3 h-3 border-t border-l border-white/40" />
        <span aria-hidden="true" className="pointer-events-none absolute top-0 right-0 w-3 h-3 border-t border-r border-white/40" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 w-3 h-3 border-b border-l border-white/40" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 w-3 h-3 border-b border-r border-white/40" />

        <div className="flex items-stretch justify-between border-b border-white/[0.08]">
          <div className="px-6 py-4">
            <h2 id="auth-modal-title" className="text-base font-medium text-white">
              {authModalMode === 'login'
                ? 'Вход в систему'
                : authModalMode === 'register'
                ? 'Регистрация в системе'
                : 'Восстановление пароля'}
            </h2>
            <p className="text-xs text-[#8E8E98] mt-0.5">
              Облачная синхронизация рабочих пространств, кампаний и отчётов.
            </p>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Закрыть окно входа"
            className="w-12 flex items-center justify-center border-l border-white/[0.08] text-[#787884] hover:text-white hover:bg-white/[0.04] transition-colors shrink-0"
          >
            <X className="w-4 h-4 stroke-[1.5]" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <button
            type="button"
            onClick={handleGoogle}
            disabled={loading}
            className="w-full nexora-btn-secondary min-h-[38px] flex items-center justify-center gap-2.5 px-4 py-2 text-xs font-medium rounded-[2px] disabled:opacity-50"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.37 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            Продолжить с Google
          </button>

          <div className="flex items-center gap-3 text-[11px] font-mono uppercase tracking-wider text-[#5C5C66]">
            <div className="flex-1 h-px bg-white/[0.08]" />
            <span>или по почте</span>
            <div className="flex-1 h-px bg-white/[0.08]" />
          </div>

          <div className="flex justify-center">
            <SegmentedTabs
              value={authModalMode}
              onChange={(tab) => {
                setErrorMsg('');
                setSuccessMsg('');
                openAuthModal(tab);
              }}
              items={[
                { id: 'login', label: 'Вход' },
                { id: 'register', label: 'Регистрация' },
                { id: 'reset', label: 'Сброс' },
              ]}
            />
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2.5 p-3 rounded-[2px] bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400 stroke-[1.5]" />
              <span className="leading-relaxed">{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-start gap-2.5 p-3 rounded-[2px] bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400 stroke-[1.5]" />
              <span className="leading-relaxed">{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {authModalMode === 'register' && (
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-[#787884] mb-1.5">
                  Имя
                </label>
                <div className="relative flex items-center nexora-field rounded-[2px]">
                  <span className="w-9 h-[34px] flex items-center justify-center border-r border-white/[0.07] text-[#64646E] shrink-0">
                    <UserIcon className="w-3.5 h-3.5 stroke-[1.5]" />
                  </span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Алексей Соколов"
                    required
                    className="w-full bg-transparent px-3 py-2 text-xs text-[#F2F2F5] placeholder-[#52525C] focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-[#787884] mb-1.5">
                Рабочий Email
              </label>
              <div className="relative flex items-center nexora-field rounded-[2px]">
                <span className="w-9 h-[34px] flex items-center justify-center border-r border-white/[0.07] text-[#64646E] shrink-0">
                  <Mail className="w-3.5 h-3.5 stroke-[1.5]" />
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  required
                  className="w-full bg-transparent px-3 py-2 text-xs text-[#F2F2F5] placeholder-[#52525C] focus:outline-none"
                />
              </div>
            </div>

            {authModalMode !== 'reset' && (
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-[#787884] mb-1.5">
                  Пароль
                </label>
                <div className="relative flex items-center nexora-field rounded-[2px]">
                  <span className="w-9 h-[34px] flex items-center justify-center border-r border-white/[0.07] text-[#64646E] shrink-0">
                    <Lock className="w-3.5 h-3.5 stroke-[1.5]" />
                  </span>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="w-full bg-transparent px-3 py-2 text-xs text-[#F2F2F5] placeholder-[#52525C] focus:outline-none"
                  />
                </div>
              </div>
            )}

            <PrimaryButton type="submit" disabled={loading} className="w-full">
              {loading
                ? 'Обработка...'
                : authModalMode === 'login'
                ? 'Войти в систему'
                : authModalMode === 'register'
                ? 'Создать аккаунт'
                : 'Отправить ссылку'}
              <ArrowRight className="w-3.5 h-3.5 stroke-[1.5]" />
            </PrimaryButton>
          </form>
        </div>
      </div>
    </div>
  );
}
