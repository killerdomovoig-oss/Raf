import React, { useState } from 'react';
import { CreditCard, Info } from 'lucide-react';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { PLAN_CATALOG } from '../data/demoData';
import type { PlanId } from '../types/nexora';
import { PageHeader, PrimaryButton, SecondaryButton, StatusText, Surface } from '../components/ui/Primitives';

const METRIC_LABELS: Record<string, string> = {
  discoveries: 'Задачи поиска сообществ',
  analyses: 'Анализы аудитории',
  aiQueries: 'Запросы к ИИ-ассистенту',
  campaigns: 'Активные и плановые кампании',
};

const BILLING_HISTORY = [
  { id: 'inv_2026_11', date: '2026-11-01', amount: '$19.00', plan: 'Pro', status: 'test_mode' },
  { id: 'inv_2026_10', date: '2026-10-01', amount: '$19.00', plan: 'Pro', status: 'test_mode' },
];

export function BillingPage() {
  const { subscription, usageRecords, changePlan, integrations } = useWorkspace();
  const [updatingPlan, setUpdatingPlan] = useState<PlanId | null>(null);
  const currentPlan = PLAN_CATALOG[subscription.planId];

  const handlePlanSwitch = async (planId: PlanId) => {
    setUpdatingPlan(planId);
    try {
      await changePlan(planId);
    } finally {
      setUpdatingPlan(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Управление квотами и тарифами"
        title="Оплата и подписка"
        subtitle="Управление тарифными лимитами рабочего пространства, квотами модулей и статусом биллинга."
      />

      <Surface className="px-5 py-3.5 flex items-start sm:items-center gap-3 text-xs text-[#8E8E98]">
        <Info className="w-4 h-4 text-[#A1A1AA] shrink-0 mt-0.5 sm:mt-0 stroke-[1.5]" />
        <span>
          {integrations.billing.configured
            ? 'Боевой биллинг Stripe настроен на сервере.'
            : 'Тестовый режим биллинга: переключение тарифов обновляет квоты рабочего пространства без реального списания средств. Для активации боевой оплаты задайте STRIPE_SECRET_KEY в секретах сервера.'}
        </span>
      </Surface>

      {/* Current Subscription + Usage */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Surface variant="stage" corners className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#A1A1AA] stroke-[1.5]" />
              <h2 className="text-sm font-medium text-[#F5F5F7]">Текущий тариф</h2>
            </div>
            <StatusText status={subscription.status} />
          </div>
          <div>
            <p className="text-3xl font-light text-[#F5F5F7]">
              {currentPlan.name}
              <span className="text-sm font-mono text-[#E11D74] ml-2.5 tabular-nums">
                ${currentPlan.priceUsd}/мес
              </span>
            </p>
            <p className="text-xs text-[#8E8E98] mt-1">{currentPlan.audience}</p>
          </div>
          <p className="text-xs text-[#787884] font-mono tabular-nums pt-3 border-t border-white/[0.08]">
            Расчётный период до: {subscription.currentPeriodEnd}
          </p>
        </Surface>

        <Surface className="lg:col-span-2 p-6 space-y-4">
          <h2 className="text-sm font-medium text-[#F5F5F7]">Месячное потребление квот</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {usageRecords.map((u) => {
              const pct = Math.min(100, Math.round((u.usedCount / Math.max(1, u.limitCount)) * 100));
              return (
                <div key={u.id} className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#D4D4DC]">{METRIC_LABELS[u.metricKey] || u.metricKey}</span>
                    <span className="font-mono text-[#F5F5F7] tabular-nums">
                      {u.usedCount} / {u.limitCount}
                    </span>
                  </div>
                  <div className="h-1.5 bg-[#121218] border border-white/[0.06] rounded-[1px] overflow-hidden">
                    <div
                      className={`h-full rounded-[1px] ${
                        pct > 85 ? 'bg-amber-400' : 'bg-[#E11D74]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Surface>
      </div>

      {/* Plan Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {(['starter', 'pro', 'business'] as PlanId[]).map((planId) => {
          const plan = PLAN_CATALOG[planId];
          const isCurrent = subscription.planId === planId;
          const isUpgrade = plan.priceUsd > currentPlan.priceUsd;
          return (
            <Surface
              key={plan.id}
              interactive={!isCurrent}
              variant={isCurrent ? 'stage' : 'default'}
              corners={isCurrent}
              className="p-6 flex flex-col justify-between gap-6"
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-medium text-[#F5F5F7]">{plan.name}</h3>
                  {isCurrent && (
                    <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#E11D74]">
                      Активный
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#8E8E98]">{plan.audience}</p>
                <p className="text-3xl font-light font-mono text-[#F5F5F7] tabular-nums">
                  ${plan.priceUsd}
                  <span className="text-xs font-sans font-normal text-[#686874]"> / мес</span>
                </p>
                <ul className="space-y-2 pt-3.5 border-t border-white/[0.08] text-xs text-[#D4D4DC]">
                  {plan.highlights.map((h) => (
                    <li key={h} className="leading-relaxed">
                      — {h}
                    </li>
                  ))}
                  <li className="font-mono text-[11px] text-[#787884] pt-1">
                    {plan.limits.workspaces} раб. простр. · {plan.limits.aiQueries} ИИ-запросов/мес
                  </li>
                </ul>
              </div>

              {isCurrent ? (
                <SecondaryButton disabled className="w-full">
                  Текущий тариф ({subscription.billingMode === 'stripe_live' ? 'Боевой' : 'Тестовый режим'})
                </SecondaryButton>
              ) : isUpgrade ? (
                <PrimaryButton
                  onClick={() => void handlePlanSwitch(plan.id)}
                  disabled={updatingPlan === plan.id}
                  className="w-full"
                >
                  {updatingPlan === plan.id ? 'Обновление…' : `Перейти на ${plan.name}`}
                </PrimaryButton>
              ) : (
                <SecondaryButton
                  onClick={() => void handlePlanSwitch(plan.id)}
                  disabled={updatingPlan === plan.id}
                  className="w-full"
                >
                  {updatingPlan === plan.id ? 'Обновление…' : `Снизить до ${plan.name}`}
                </SecondaryButton>
              )}
            </Surface>
          );
        })}
      </div>

      {/* Billing History */}
      <Surface className="overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/[0.08]">
          <h2 className="text-sm font-medium text-[#F5F5F7]">История счетов</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] bg-[#070709] text-[10px] font-mono uppercase tracking-[0.12em] text-[#787884]">
                <th className="py-3 px-4 font-medium">Идентификатор</th>
                <th className="py-3 px-4 font-medium">Дата</th>
                <th className="py-3 px-4 font-medium">Тариф</th>
                <th className="py-3 px-4 font-medium text-right">Сумма</th>
                <th className="py-3 px-4 font-medium">Статус оплаты</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-xs">
              {BILLING_HISTORY.map((inv) => (
                <tr key={inv.id} className="hover:bg-white/[0.028] transition-colors">
                  <td className="py-3 px-4 font-mono text-[#D4D4DC]">{inv.id}</td>
                  <td className="py-3 px-4 font-mono text-[#787884] tabular-nums">{inv.date}</td>
                  <td className="py-3 px-4 text-[#F2F2F5]">{inv.plan}</td>
                  <td className="py-3 px-4 text-right font-mono text-[#F5F5F7] tabular-nums">
                    {inv.amount}
                  </td>
                  <td className="py-3 px-4">
                    <StatusText status={inv.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Surface>
    </div>
  );
}
