import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  HelpCircle,
  Menu,
  LogIn,
  LogOut,
  CheckCheck,
  ChevronDown,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { PLAN_CATALOG } from '../../data/demoData';
import { translateNotificationCategory, translateStatus } from '../../lib/i18n';
import type { NavSectionId } from '../../types/nexora';
import { IconButton, PrimaryButton, SearchField } from '../ui/Primitives';

const SECTION_LABELS: Record<NavSectionId, string> = {
  dashboard: 'Дашборд',
  'group-finder': 'Поиск сообществ',
  'audience-analyzer': 'Анализ аудитории',
  'telegram-parser': 'Парсер Telegram',
  'competitor-research': 'Конкуренты',
  campaigns: 'Менеджер кампаний',
  workflows: 'Сценарии автоматизации',
  'ai-assistant': 'ИИ-ассистент',
  'connected-accounts': 'Подключённые аккаунты',
  tasks: 'Задачи',
  reports: 'Отчёты',
  billing: 'Тариф и биллинг',
  settings: 'Настройки',
  'help-center': 'Центр помощи',
};

export function TopNav({ onOpenMobileNav }: { onOpenMobileNav: () => void }) {
  const { user, openAuthModal, signOut } = useAuth();
  const {
    activeSection,
    setActiveSection,
    setSelectedCommunityId,
    globalSearch,
    setGlobalSearch,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    subscription,
    communities,
    campaigns,
    reports,
    isCloudSynced,
  } = useWorkspace();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const plan = PLAN_CATALOG[subscription.planId];

  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    const commHits = communities
      .filter((c) => c.name.toLowerCase().includes(q) || c.username.toLowerCase().includes(q))
      .slice(0, 3)
      .map((c) => ({
        id: c.id,
        label: c.name,
        meta: `${c.username} · Сообщество`,
        action: () => {
          setSelectedCommunityId(c.id);
          setActiveSection('group-finder');
        },
      }));
    const campHits = campaigns
      .filter((c) => c.name.toLowerCase().includes(q))
      .slice(0, 2)
      .map((c) => ({
        id: c.id,
        label: c.name,
        meta: `${translateStatus(c.status)} · Кампания`,
        action: () => setActiveSection('campaigns'),
      }));
    const repHits = reports
      .filter((r) => r.title.toLowerCase().includes(q))
      .slice(0, 2)
      .map((r) => ({
        id: r.id,
        label: r.title,
        meta: 'Отчёт',
        action: () => setActiveSection('reports'),
      }));
    return [...commHits, ...campHits, ...repHits];
  }, [globalSearch, communities, campaigns, reports, setActiveSection, setSelectedCommunityId]);

  return (
    <header className="h-[58px] bg-[#050507]/95 border-b border-white/[0.08] px-4 lg:px-8 flex items-center justify-between gap-4 shrink-0 sticky top-0 z-30">
      <div className="flex items-center gap-3 min-w-0">
        <IconButton
          ariaLabel="Открыть меню навигации"
          onClick={onOpenMobileNav}
          className="lg:hidden"
        >
          <Menu className="w-4 h-4 stroke-[1.5]" />
        </IconButton>
        <div className="hidden md:flex items-center gap-2.5 text-xs min-w-0">
          <span className="font-mono text-[10px] tracking-[0.18em] uppercase text-[#64646E]">
            TGRADAR
          </span>
          <span className="text-[#3A3A44]">/</span>
          <span className="font-display font-medium text-[#E4E4EA] truncate">
            {SECTION_LABELS[activeSection]}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-1 justify-end">
        <div className="relative flex-1 max-w-sm hidden md:block">
          <SearchField
            ref={searchInputRef}
            value={globalSearch}
            onChange={setGlobalSearch}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
            placeholder="Поиск сообществ, ключевых слов..."
            ariaLabel="Глобальный поиск по платформе"
            shortcutHint="⌘K"
          />

          {searchFocused && globalSearch.trim().length > 0 && (
            <div className="absolute left-0 right-0 mt-1.5 bg-[#08080B] border border-white/[0.16] rounded-[2px] shadow-[0_24px_60px_rgba(0,0,0,0.95)] overflow-hidden z-50">
              {searchResults.length === 0 ? (
                <div className="px-4 py-3 text-xs text-[#8E8E98]">
                  Ничего не найдено по запросу «{globalSearch}».
                </div>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {searchResults.map((hit) => (
                    <button
                      key={hit.id}
                      type="button"
                      onMouseDown={() => {
                        hit.action();
                        setGlobalSearch('');
                      }}
                      className="w-full text-left px-4 py-2.5 hover:bg-white/[0.04] transition-colors flex items-center justify-between gap-3"
                    >
                      <span className="text-xs font-medium text-white truncate">{hit.label}</span>
                      <span className="text-[11px] font-mono text-[#767682] whitespace-nowrap shrink-0">
                        {hit.meta}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="relative">
          <IconButton
            ariaLabel="Уведомления"
            active={notifOpen}
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
            }}
          >
            <Bell className="w-4 h-4 stroke-[1.5]" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[15px] h-[15px] px-1 rounded-[1px] bg-[#E11D74] text-[9px] font-mono font-semibold text-white flex items-center justify-center tabular-nums">
                {unreadCount}
              </span>
            )}
          </IconButton>

          {notifOpen && (
            <div className="absolute right-0 mt-1.5 w-80 bg-[#08080B] border border-white/[0.16] rounded-[2px] shadow-[0_24px_60px_rgba(0,0,0,0.95)] overflow-hidden z-50">
              <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#E4E4EA]">
                  Уведомления
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => void markAllNotificationsRead()}
                    className="inline-flex items-center gap-1 text-[11px] text-[#E11D74] hover:text-white transition-colors"
                  >
                    <CheckCheck className="w-3.5 h-3.5 stroke-[1.5]" />
                    Прочитать все
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-white/[0.06]">
                {notifications.length === 0 ? (
                  <p className="px-4 py-6 text-xs text-[#64646E] text-center">Уведомлений нет.</p>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => void markNotificationRead(n.id)}
                      className={`w-full text-left px-4 py-3 hover:bg-white/[0.04] transition-colors space-y-1 ${
                        n.read ? 'opacity-50' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono text-[#767682]">
                        <span>{translateNotificationCategory(n.category)}</span>
                        <span>{n.timestampLabel || 'Недавно'}</span>
                      </div>
                      <p className="text-xs text-[#E4E4EA] leading-snug">{n.title}</p>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <IconButton
          ariaLabel="Центр помощи"
          active={activeSection === 'help-center'}
          onClick={() => setActiveSection('help-center')}
        >
          <HelpCircle className="w-4 h-4 stroke-[1.5]" />
        </IconButton>

        {user ? (
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileOpen((prev) => !prev);
                setNotifOpen(false);
              }}
              className="h-[34px] flex items-center gap-2.5 pl-1.5 pr-3 bg-[#09090C] border border-white/[0.1] hover:border-white/[0.24] rounded-[2px] transition-colors"
            >
              {!avatarError ? (
                <img
                  src="/src/assets/images/avatar_executive_user_1796032306890.jpg"
                  alt={user.displayName || 'Аватар пользователя'}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarError(true)}
                  className="w-5 h-5 rounded-[1px] object-cover border border-white/15 grayscale"
                />
              ) : (
                <span className="w-5 h-5 rounded-[1px] bg-[#16161C] flex items-center justify-center text-[#D4D4DC]">
                  <UserIcon className="w-3 h-3 stroke-[1.5]" />
                </span>
              )}
              <div className="hidden sm:block text-left leading-tight">
                <p className="text-[11px] font-medium text-white max-w-[110px] truncate">
                  {user.displayName || user.email?.split('@')[0] || 'Аккаунт'}
                </p>
              </div>
              <span className="hidden md:inline font-mono text-[10px] text-[#686874] border-l border-white/[0.08] pl-2">
                {plan.name}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[#64646E] hidden sm:block stroke-[1.5]" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-1.5 w-60 bg-[#08080B] border border-white/[0.16] rounded-[2px] shadow-[0_24px_60px_rgba(0,0,0,0.95)] overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-white/[0.08]">
                  <p className="text-xs font-medium text-white truncate">
                    {user.displayName || 'Пользователь NEXORA'}
                  </p>
                  <p className="text-[11px] text-[#767682] truncate">{user.email}</p>
                  <p className="text-[10px] font-mono text-[#E11D74] mt-1">
                    {isCloudSynced ? 'Синхронизация Firestore активна' : 'Ожидается подтверждение email'}
                  </p>
                </div>
                <div className="p-1 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSection('settings');
                      setProfileOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 text-xs text-[#E4E4EA] hover:bg-white/[0.04] rounded-[2px] transition-colors"
                  >
                    Профиль и настройки
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSection('billing');
                      setProfileOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 text-xs text-[#E4E4EA] hover:bg-white/[0.04] rounded-[2px] transition-colors"
                  >
                    Тариф и лимиты
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      void signOut();
                    }}
                    className="w-full text-left px-3 py-2 text-xs text-rose-400 hover:bg-white/[0.04] rounded-[2px] transition-colors flex items-center gap-2"
                  >
                    <LogOut className="w-3.5 h-3.5 stroke-[1.5]" />
                    Выйти
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <PrimaryButton onClick={() => openAuthModal('login')}>
            <LogIn className="w-3.5 h-3.5 stroke-[1.5]" />
            Войти
          </PrimaryButton>
        )}
      </div>
    </header>
  );
}
