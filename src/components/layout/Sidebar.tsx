import React, { useState } from 'react';
import {
  Search,
  Database,
  Swords,
  Megaphone,
  Link2,
  ListChecks,
  FileText,
  CreditCard,
  Settings,
  HelpCircle,
  ChevronDown,
  ChevronRight,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { PLAN_CATALOG } from '../../data/demoData';
import type { NavSectionId } from '../../types/nexora';
import {
  ApertureCoreIcon,
  MatrixGridIcon,
  NodeConduitIcon,
  RadarReticleIcon,
  TelemetryTraceIcon,
} from '../ui/Icons';

interface NavGroup {
  id: string;
  index: string;
  label: string;
  items: Array<{
    id: NavSectionId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    id: 'overview',
    index: '01',
    label: 'ОБЗОР',
    items: [{ id: 'dashboard', label: 'Дашборд', icon: MatrixGridIcon }],
  },
  {
    id: 'intelligence',
    index: '02',
    label: 'АНАЛИТИКА TELEGRAM',
    items: [
      { id: 'group-finder', label: 'Поиск сообществ', icon: Search },
      { id: 'audience-analyzer', label: 'Анализ аудитории', icon: TelemetryTraceIcon },
      { id: 'telegram-parser', label: 'Парсер Telegram', icon: Database },
      { id: 'competitor-research', label: 'Конкуренты', icon: Swords },
    ],
  },
  {
    id: 'automation',
    index: '03',
    label: 'АВТОМАТИЗАЦИЯ',
    items: [
      { id: 'campaigns', label: 'Кампании', icon: Megaphone },
      { id: 'workflows', label: 'Сценарии', icon: NodeConduitIcon },
      { id: 'ai-assistant', label: 'ИИ-ассистент', icon: ApertureCoreIcon },
    ],
  },
  {
    id: 'management',
    index: '04',
    label: 'УПРАВЛЕНИЕ',
    items: [
      { id: 'connected-accounts', label: 'Аккаунты', icon: Link2 },
      { id: 'tasks', label: 'Задачи', icon: ListChecks },
      { id: 'reports', label: 'Отчёты', icon: FileText },
    ],
  },
  {
    id: 'account',
    index: '05',
    label: 'АККАУНТ',
    items: [
      { id: 'billing', label: 'Тариф и биллинг', icon: CreditCard },
      { id: 'settings', label: 'Настройки', icon: Settings },
      { id: 'help-center', label: 'Справка', icon: HelpCircle },
    ],
  },
];

export function Sidebar({
  mobileOpen,
  onCloseMobile,
}: {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const { user, openAuthModal } = useAuth();
  const { activeSection, setActiveSection, subscription } = useWorkspace();
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [avatarError, setAvatarError] = useState(false);

  const plan = PLAN_CATALOG[subscription.planId];

  const toggleGroup = (groupId: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const handleNavigate = (id: NavSectionId) => {
    setActiveSection(id);
    onCloseMobile();
  };

  const sidebarBody = (
    <div className="flex flex-col h-full bg-[#060608] border-r border-white/[0.08] w-[248px] select-none">
      {/* Architectural Brand Header */}
      <div className="h-[58px] px-4 flex items-center justify-between shrink-0 border-b border-white/[0.08]">
        <button
          type="button"
          onClick={() => handleNavigate('dashboard')}
          className="flex items-center gap-3 text-left focus-visible:outline-none group"
        >
          <span className="relative flex items-center justify-center w-8 h-8 rounded-[2px] bg-[#0D0D12] border border-white/[0.15] group-hover:border-white/[0.34] transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
            <RadarReticleIcon className="w-[18px] h-[18px] text-[#E4E4EA]" />
          </span>
          <div className="leading-none">
            <span className="font-display text-[14px] font-bold tracking-[0.09em] text-white block">
              TGRADAR
            </span>
            <span className="text-[9px] font-mono tracking-[0.18em] uppercase text-[#686874] block mt-1">
              NEXORA · SYS
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Закрыть меню навигации"
          className="lg:hidden text-[#8E8E98] hover:text-white p-1.5 rounded-[2px] border border-white/[0.08] hover:bg-white/[0.05]"
        >
          <X className="w-4 h-4 stroke-[1.5]" />
        </button>
      </div>

      {/* Architectural Navigation Rail */}
      <nav aria-label="Основная навигация" className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
        {NAV_GROUPS.map((group) => {
          const isCollapsed = Boolean(collapsedGroups[group.id]);
          return (
            <div key={group.id} className="space-y-1">
              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                className="w-full flex items-center justify-between px-2 py-1 text-[10px] font-mono font-medium tracking-[0.14em] text-[#5C5C66] hover:text-[#B0B0BC] transition-colors"
              >
                <span className="flex items-center gap-1.5">
                  <span className="text-[#45454F]">{group.index}</span>
                  <span>{group.label}</span>
                </span>
                {isCollapsed ? (
                  <ChevronRight className="w-3 h-3 stroke-[1.5]" />
                ) : (
                  <ChevronDown className="w-3 h-3 opacity-60 stroke-[1.5]" />
                )}
              </button>

              {!isCollapsed && (
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = activeSection === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNavigate(item.id)}
                        className={`relative w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-[2px] text-[12.5px] transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#121218] text-white font-medium border border-white/[0.14] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]'
                            : 'text-[#84848F] hover:text-[#E4E4EA] hover:bg-white/[0.025] border border-transparent'
                        }`}
                      >
                        {active && (
                          <span
                            aria-hidden="true"
                            className="absolute left-0 top-1.5 bottom-1.5 w-[2px] bg-[#E11D74]"
                          />
                        )}
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={`w-4 h-4 shrink-0 stroke-[1.5] transition-colors ${
                              active ? 'text-[#F2F2F5]' : 'text-[#5A5A64]'
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Architectural Operator & Plan Footer */}
      <div className="p-3 space-y-2 border-t border-white/[0.08] bg-[#050507]">
        <button
          type="button"
          onClick={() => (user ? handleNavigate('settings') : openAuthModal('login'))}
          className="w-full flex items-center justify-between gap-2.5 p-2.5 rounded-[2px] bg-[#0A0A0E] hover:bg-[#121218] border border-white/[0.09] hover:border-white/[0.2] transition-colors text-left"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {user && !avatarError ? (
              <img
                src="/src/assets/images/avatar_executive_user_1796032306890.jpg"
                alt={user.displayName || 'Аватар'}
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="w-7 h-7 rounded-[2px] object-cover border border-white/20 shrink-0 grayscale"
              />
            ) : (
              <span className="w-7 h-7 rounded-[2px] bg-[#14141A] border border-white/[0.12] flex items-center justify-center text-[#D4D4DC] shrink-0">
                <UserIcon className="w-3.5 h-3.5 stroke-[1.5]" />
              </span>
            )}
            <div className="min-w-0">
              <p className="text-xs font-medium text-white truncate">
                {user ? user.displayName || user.email?.split('@')[0] : 'Гость · Войти'}
              </p>
              <p className="text-[10px] font-mono text-[#767682] truncate">
                {user ? user.email : 'Демо-сессия'}
              </p>
            </div>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-[#64646E] shrink-0 stroke-[1.5]" />
        </button>

        <button
          type="button"
          onClick={() => handleNavigate('billing')}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-[2px] bg-[#0A0A0E] hover:bg-[#121218] border border-white/[0.08] hover:border-white/[0.18] transition-colors text-left"
        >
          <span className="text-[11px] font-mono text-[#9A9AA6]">Тариф {plan.name}</span>
          <span className="text-[10px] font-mono text-[#E11D74] tracking-wider">
            {subscription.billingMode === 'stripe_live' ? 'LIVE' : '14Д'}
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen">{sidebarBody}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/82"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full">{sidebarBody}</aside>
        </div>
      )}
    </>
  );
}
