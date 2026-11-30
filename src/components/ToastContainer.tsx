import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, AlertTriangle, Info, X, XCircle } from 'lucide-react';
import { useWorkspace } from '../contexts/WorkspaceContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useWorkspace();

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon =
            toast.variant === 'success'
              ? CheckCircle2
              : toast.variant === 'warning'
              ? AlertTriangle
              : toast.variant === 'error'
              ? XCircle
              : Info;
          const iconColor =
            toast.variant === 'success'
              ? 'text-emerald-400'
              : toast.variant === 'warning'
              ? 'text-amber-400'
              : toast.variant === 'error'
              ? 'text-rose-400'
              : 'text-[#E11D74]';

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-auto relative nexora-stage rounded-[2px] px-4 py-3 shadow-[0_20px_50px_rgba(0,0,0,0.92)] flex items-start gap-3"
            >
              <span aria-hidden="true" className="pointer-events-none absolute top-0 left-0 w-2 h-2 border-t border-l border-white/35" />
              <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 w-2 h-2 border-b border-r border-white/35" />
              <Icon className={`w-4 h-4 mt-0.5 shrink-0 stroke-[1.5] ${iconColor}`} />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-white">{toast.title}</p>
                {toast.description && (
                  <p className="text-xs text-[#8E8E98] mt-0.5 leading-relaxed">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Закрыть уведомление"
                className="text-[#64646E] hover:text-white transition-colors shrink-0 p-0.5"
              >
                <X className="w-3.5 h-3.5 stroke-[1.5]" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
