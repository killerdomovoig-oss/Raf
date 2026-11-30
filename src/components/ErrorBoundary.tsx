import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { PrimaryButton } from './ui/Primitives';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Произошла непредвиденная ошибка приложения.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('NEXORA ErrorBoundary caught error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#050507] text-[#F2F2F5] flex items-center justify-center p-6">
          <div className="relative max-w-lg w-full nexora-stage rounded-[2px] p-6 space-y-4">
            <span aria-hidden="true" className="pointer-events-none absolute top-0 left-0 w-3 h-3 border-t border-l border-white/40" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 w-3 h-3 border-b border-r border-white/40" />
            <div className="flex items-center gap-3 text-rose-400">
              <AlertTriangle className="w-5 h-5 shrink-0 stroke-[1.5]" />
              <h1 className="text-base font-medium text-white">
                Ошибка синхронизации рабочего пространства
              </h1>
            </div>
            <p className="text-sm text-[#8E8E98] leading-relaxed">
              NEXORA столкнулась с ошибкой при обращении к данным. Проверьте соединение или права доступа и перезагрузите сессию.
            </p>
            <pre className="text-xs font-mono text-[#8E8E98] bg-[#070709] border border-white/[0.08] rounded-[2px] p-3 overflow-x-auto max-h-40">
              {this.state.message}
            </pre>
            <div className="flex justify-end">
              <PrimaryButton onClick={() => window.location.reload()}>
                <RotateCcw className="w-3.5 h-3.5 stroke-[1.5]" />
                Перезагрузить интерфейс
              </PrimaryButton>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
