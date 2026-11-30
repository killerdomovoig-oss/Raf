import React, { useEffect, useId, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  PauseCircle,
  FileEdit,
  XCircle,
  X,
  ChevronDown,
  Search,
  Check,
} from 'lucide-react';
import { translateStatus } from '../../lib/i18n';

export function Surface({
  children,
  className = '',
  interactive = false,
  variant = 'default',
  corners = false,
}: {
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
  variant?: 'default' | 'stage';
  corners?: boolean;
}) {
  const base =
    variant === 'stage'
      ? 'nexora-stage'
      : interactive
      ? 'nexora-surface-interactive'
      : 'nexora-surface';

  return (
    <div className={`relative ${base} rounded-[2px] ${className}`}>
      {corners && (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-white/35"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-0 w-2.5 h-2.5 border-t border-r border-white/35"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 w-2.5 h-2.5 border-b border-l border-white/35"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r border-white/35"
          />
        </>
      )}
      {children}
    </div>
  );
}

export function IconFrame({
  icon: Icon,
  tone = 'graphite',
  size = 'md',
}: {
  icon: React.ComponentType<{ className?: string }>;
  tone?: 'graphite' | 'crimson' | 'emerald' | 'violet' | 'amber';
  size?: 'sm' | 'md' | 'lg';
}) {
  const toneClasses = {
    graphite:
      'bg-[#0D0D12] border-white/[0.11] text-[#D4D4DC] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]',
    crimson:
      'bg-[#110D12] border-[#E11D74]/40 text-[#E11D74] shadow-[inset_0_1px_0_rgba(225,29,116,0.14)]',
    emerald:
      'bg-[#0B120F] border-emerald-500/30 text-emerald-400 shadow-[inset_0_1px_0_rgba(16,185,129,0.1)]',
    violet:
      'bg-[#100E16] border-violet-500/30 text-violet-300',
    amber:
      'bg-[#14100A] border-amber-500/30 text-amber-300',
  }[tone];

  const boxSize =
    size === 'sm'
      ? 'w-7 h-7 rounded-[2px]'
      : size === 'lg'
      ? 'w-11 h-11 rounded-[2px]'
      : 'w-9 h-9 rounded-[2px]';
  const iconSize =
    size === 'sm' ? 'w-3.5 h-3.5' : size === 'lg' ? 'w-5 h-5' : 'w-4 h-4';

  return (
    <span
      className={`${boxSize} border inline-flex items-center justify-center shrink-0 ${toneClasses}`}
    >
      <Icon className={iconSize} />
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  eyebrow,
  actions,
}: {
  title: string;
  subtitle: string;
  eyebrow?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="relative flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 pb-6 border-b border-white/[0.08]">
      <div className="space-y-2 min-w-0">
        {eyebrow && (
          <p className="text-[11px] font-mono tracking-[0.16em] uppercase text-[#8A8A96] flex items-center gap-2">
            <span aria-hidden="true" className="inline-block w-1.5 h-1.5 bg-[#E11D74] shrink-0" />
            <span>{eyebrow}</span>
          </p>
        )}
        <h1 className="text-[28px] sm:text-[34px] leading-[1.08] font-light tracking-tight text-[#F5F5F7]">
          {title}
        </h1>
        <p className="text-[13px] text-[#8E8E98] max-w-2xl leading-relaxed">{subtitle}</p>
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>
      )}
    </header>
  );
}

/**
 * Machined Brushed-Platinum Architectural Primary Button
 */
export function PrimaryButton({
  children,
  onClick,
  type = 'button',
  disabled = false,
  className = '',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`group nexora-btn-primary inline-flex items-center justify-center gap-2 min-h-[36px] px-4 py-2 text-[12px] font-display font-semibold tracking-[0.015em] rounded-[2px] disabled:opacity-45 disabled:pointer-events-none whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E11D74] ${className}`}
    >
      <span
        aria-hidden="true"
        className="w-[3px] h-3 bg-[#E11D74] shrink-0 transition-transform duration-150 group-hover:scale-y-125"
      />
      <span className="inline-flex items-center gap-1.5">{children}</span>
    </button>
  );
}

/**
 * Anodized Dark Titanium Architectural Secondary Button
 */
export function SecondaryButton({
  children,
  onClick,
  type = 'button',
  disabled = false,
  className = '',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`group nexora-btn-secondary inline-flex items-center justify-center gap-2 min-h-[36px] px-3.5 py-2 text-[12px] font-display font-medium tracking-[0.015em] rounded-[2px] disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E11D74] ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 w-1.5 h-1.5 border-t border-l border-white/0 group-hover:border-white/50 transition-colors"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 w-1.5 h-1.5 border-b border-r border-white/0 group-hover:border-white/50 transition-colors"
      />
      {children}
    </button>
  );
}

/**
 * Engineered Square Architectural Icon Control
 */
export function IconButton({
  children,
  onClick,
  ariaLabel,
  active = false,
  disabled = false,
  className = '',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  ariaLabel: string;
  active?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={`relative w-[34px] h-[34px] inline-flex items-center justify-center rounded-[2px] border transition-colors disabled:opacity-35 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E11D74] ${
        active
          ? 'bg-[#17171F] border-white/30 text-white'
          : 'bg-[#09090C] border-white/[0.1] hover:border-white/[0.26] text-[#8E8E98] hover:text-white'
      } ${className}`}
    >
      {children}
    </button>
  );
}

export interface SelectOption {
  value: string;
  label: string;
}

/**
 * Custom Engineered Dropdown Control (replaces generic native OS <select>)
 */
export function SelectField({
  value,
  onChange,
  options,
  ariaLabel,
  className = '',
  compact = false,
}: {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  ariaLabel?: string;
  className?: string;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const selected = options.find((o) => o.value === value) || options[0];

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-controls={listId}
        data-open={open ? 'true' : 'false'}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full nexora-field rounded-[2px] flex items-center justify-between text-left transition-colors ${
          compact ? 'min-h-[30px] text-[11px]' : 'min-h-[36px] text-xs'
        }`}
      >
        <span className={`truncate ${compact ? 'px-2.5 py-1' : 'px-3 py-1.5'} text-[#F2F2F5]`}>
          {selected?.label ?? ''}
        </span>
        <span
          className={`flex items-center justify-center border-l border-white/[0.08] shrink-0 text-[#787884] ${
            compact ? 'w-7 h-[28px]' : 'w-8 h-[34px]'
          }`}
        >
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-150 ${open ? 'rotate-180 text-white' : ''}`}
          />
        </span>
      </button>

      {open && (
        <div
          id={listId}
          role="listbox"
          className="absolute right-0 left-0 min-w-[170px] mt-1 z-50 bg-[#08080B] border border-white/[0.16] rounded-[2px] shadow-[0_24px_56px_rgba(0,0,0,0.96)] py-1 max-h-60 overflow-y-auto"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between gap-2 transition-colors ${
                  isSelected
                    ? 'bg-[#15151C] text-white font-medium'
                    : 'text-[#9A9AA6] hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    aria-hidden="true"
                    className={`w-1 h-3 shrink-0 ${
                      isSelected ? 'bg-[#E11D74]' : 'bg-transparent'
                    }`}
                  />
                  <span className="truncate">{opt.label}</span>
                </span>
                {isSelected && <Check className="w-3 h-3 text-[#E4E4EA] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Custom Recessed Search Input with Separated Optical Icon Gutter
 */
export const SearchField = React.forwardRef<
  HTMLInputElement,
  {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    ariaLabel?: string;
    shortcutHint?: string;
    onFocus?: () => void;
    onBlur?: () => void;
    className?: string;
    mono?: boolean;
  }
>(function SearchField(
  {
    value,
    onChange,
    placeholder,
    ariaLabel,
    shortcutHint,
    onFocus,
    onBlur,
    className = '',
    mono = false,
  },
  ref
) {
  return (
    <div
      className={`relative flex items-center nexora-field rounded-[2px] min-h-[36px] ${className}`}
    >
      <span className="w-9 h-[34px] flex items-center justify-center border-r border-white/[0.07] text-[#686874] shrink-0">
        <Search className="w-3.5 h-3.5" />
      </span>
      <input
        ref={ref}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={onFocus}
        onBlur={onBlur}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className={`w-full bg-transparent px-3 py-1.5 text-xs text-[#F2F2F5] placeholder-[#5E5E6A] focus:outline-none ${
          shortcutHint ? 'pr-12' : ''
        } ${mono ? 'font-mono' : ''}`}
      />
      {shortcutHint && (
        <kbd className="pointer-events-none absolute right-2 px-1.5 py-0.5 text-[10px] font-mono text-[#787884] bg-[#111116] border border-white/[0.09] rounded-[1px]">
          {shortcutHint}
        </kbd>
      )}
    </div>
  );
});

export function Sparkline({
  values,
  stroke = '#A1A1AA',
}: {
  values: number[];
  stroke?: string;
}) {
  const gradId = useId();
  if (values.length < 2) return null;
  const width = 82;
  const height = 26;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const coords = values.map((v, i) => {
    const x = (i / (values.length - 1)) * width;
    const y = height - 4 - ((v - min) / range) * (height - 8);
    return { x, y };
  });
  const linePoints = coords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath = `M 0,${height} L ${coords
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' L ')} L ${width},${height} Z`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="none"
      aria-hidden="true"
      className="shrink-0 overflow-visible"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.22" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="1.4"
        strokeLinecap="square"
        strokeLinejoin="miter"
        points={linePoints}
      />
    </svg>
  );
}

/**
 * Custom Precision Recharts Tooltip
 */
export function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number | string;
    color?: string;
  }>;
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="relative bg-[#08080B] border border-white/[0.18] rounded-[2px] px-3 py-2.5 shadow-[0_20px_50px_rgba(0,0,0,0.95)] min-w-[140px]">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 w-1.5 h-1.5 border-t border-l border-white/45"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 w-1.5 h-1.5 border-b border-r border-white/45"
      />
      {label && (
        <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#787884] pb-1.5 mb-1.5 border-b border-white/[0.08]">
          {label}
        </p>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4 text-xs">
            <span className="flex items-center gap-2 text-[#B8B8C4]">
              <span
                className="w-1.5 h-1.5 rounded-[1px] shrink-0"
                style={{ backgroundColor: entry.color || '#E4E4EA' }}
              />
              <span>{entry.name}</span>
            </span>
            <span className="font-mono font-medium text-white tabular-nums">
              {entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function StatusText({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  const label = translateStatus(status);

  if (
    normalized === 'completed' ||
    normalized === 'running' ||
    normalized === 'active' ||
    normalized === 'healthy' ||
    normalized === 'connected' ||
    normalized === 'high'
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-400 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 stroke-[1.6]" />
        {label}
      </span>
    );
  }
  if (
    normalized === 'scheduled' ||
    normalized === 'queued' ||
    normalized === 'medium' ||
    normalized === 'demonstration' ||
    normalized === 'test_mode' ||
    normalized === 'degraded'
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#D4D4DC] whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0 text-[#E11D74] stroke-[1.6]" />
        {label}
      </span>
    );
  }
  if (normalized === 'paused' || normalized === 'attention') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-amber-400 whitespace-nowrap">
        <PauseCircle className="w-3.5 h-3.5 shrink-0 stroke-[1.6]" />
        {label}
      </span>
    );
  }
  if (normalized === 'failed' || normalized === 'offline' || normalized === 'disconnected') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-rose-400 whitespace-nowrap">
        <XCircle className="w-3.5 h-3.5 shrink-0 stroke-[1.6]" />
        {label}
      </span>
    );
  }
  if (normalized === 'draft' || normalized === 'never' || normalized === 'low') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#787884] whitespace-nowrap">
        <FileEdit className="w-3.5 h-3.5 shrink-0 stroke-[1.6]" />
        {label}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#787884] whitespace-nowrap">
      <AlertCircle className="w-3.5 h-3.5 shrink-0 stroke-[1.6]" />
      {label}
    </span>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <Surface variant="stage" corners className="p-12 text-center flex flex-col items-center justify-center gap-4">
      <IconFrame icon={Icon} tone="graphite" size="lg" />
      <div className="space-y-1.5 max-w-md">
        <h3 className="text-base font-medium text-white">{title}</h3>
        <p className="text-xs text-[#8E8E98] leading-relaxed">{description}</p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </Surface>
  );
}

/**
 * Architectural Index Tabs with Bottom Optical Beam
 */
export function SegmentedTabs<T extends string>({
  items,
  value,
  onChange,
}: {
  items: Array<{ id: T; label: string; count?: number }>;
  value: T;
  onChange: (val: T) => void;
}) {
  return (
    <div className="inline-flex flex-wrap items-stretch bg-[#070709] border border-white/[0.09] rounded-[2px] divide-x divide-white/[0.07]">
      {items.map((item) => {
        const active = value === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={`relative px-3.5 py-2 text-xs font-display font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${
              active
                ? 'bg-[#14141A] text-white'
                : 'text-[#787884] hover:text-[#E4E4EA] hover:bg-white/[0.02]'
            }`}
          >
            {active && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-[2px] bg-[#E11D74]"
              />
            )}
            <span>{item.label}</span>
            {typeof item.count === 'number' && (
              <span
                className={`font-mono text-[10px] tabular-nums ${
                  active ? 'text-[#D4D4DC]' : 'text-[#52525C]'
                }`}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function ModalShell({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md nexora-stage rounded-[2px] overflow-hidden shadow-[0_32px_90px_rgba(0,0,0,0.95)]"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 w-3 h-3 border-t border-l border-white/40"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 w-3 h-3 border-t border-r border-white/40"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 w-3 h-3 border-b border-l border-white/40"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-0 w-3 h-3 border-b border-r border-white/40"
        />

        <div className="flex items-stretch justify-between border-b border-white/[0.08]">
          <div className="px-6 py-4">
            <h2 className="text-base font-medium text-white">{title}</h2>
            {subtitle && (
              <p className="text-xs text-[#8E8E98] mt-0.5 leading-relaxed">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно"
            className="w-12 flex items-center justify-center border-l border-white/[0.08] text-[#787884] hover:text-white hover:bg-white/[0.04] transition-colors shrink-0"
          >
            <X className="w-4 h-4 stroke-[1.5]" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function SkeletonBlock({ className = '' }: { className?: string }) {
  return <div className={`nexora-skeleton rounded-[2px] border border-white/[0.07] ${className}`} />;
}
