/**
 * Small building blocks shared across the admin screens, so every page shows
 * money, status and emptiness the same way. Consistency here is not cosmetic:
 * a figure that looks different on two screens gets read as two figures.
 */

import { cn } from '@/lib/utils'
import { formatMinor } from '@/lib/core/money'
import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  BedDouble,
  CalendarDays,
  Inbox,
  Percent,
  Sparkles,
  TriangleAlert,
  Users,
  Wallet,
} from 'lucide-react'
import { CountUp } from './count-up'
import type { Currency, SyncState } from '@prisma/client'

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string
  description?: string
  actions?: React.ReactNode
}) {
  return (
    <header className="mb-8 space-y-4 text-center">
      <div className="adm-banner overflow-hidden rounded-2xl px-5 py-7 text-white shadow-lg sm:py-9">
        <h1 className="font-serif text-2xl tracking-tight text-balance sm:text-3xl">{title}</h1>
        {description && (
          <p className="mx-auto mt-2 max-w-2xl text-sm text-white/90 text-balance">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center justify-center gap-2">{actions}</div>}
    </header>
  )
}

export function StatCard({
  label,
  value,
  sublabel,
  tone = 'default',
  delta,
}: {
  label: string
  value: string
  sublabel?: string
  tone?: 'default' | 'positive' | 'warning' | 'critical'
  delta?: React.ReactNode
}) {
  return (
    <div className="stat-card relative overflow-hidden rounded-xl border px-5 py-4 shadow-soft transition duration-200 hover:-translate-y-0.5 hover:shadow-lg">
      <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-[var(--c,#059669)]" />
      <div className="flex items-start justify-between gap-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
        <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--c,#059669)] text-white shadow-sm">
          <StatIcon label={label} />
        </span>
      </div>
      <p
        className={cn(
          'mt-1 font-serif text-2xl tracking-tight tabular-nums',
          tone === 'positive' && 'text-emerald-700',
          tone === 'warning' && 'text-amber-700',
          tone === 'critical' && 'text-red-700'
        )}
      >
        <CountUp value={value} />
      </p>
      <div className="mt-0.5 flex items-center gap-2">
        {delta}
        {sublabel && <p className="text-xs text-muted-foreground">{sublabel}</p>}
      </div>
    </div>
  )
}

/** A picture that matches what the figure is about. */
function StatIcon({ label }: { label: string }) {
  const l = label.toLowerCase()
  const Icon = /outstanding|over|arrears|overdue|failed|suspended/.test(l)
    ? TriangleAlert
    : /occupancy|collection|%/.test(l)
      ? Percent
      : /revenue|received|rate|due|paid|expense|net|income|spend/.test(l)
        ? Banknote
        : /house|night|room|unit|stay/.test(l)
          ? BedDouble
          : /arriv|booking|month|today/.test(l)
            ? CalendarDays
            : /account|staff|guest|tenant|user|owner/.test(l)
              ? Users
              : /balance|deposit/.test(l)
                ? Wallet
                : Sparkles
  return <Icon className="size-4" />
}

/**
 * Period-over-period movement. `good` decides the colour — an arrears rise is
 * red at +40%, a booking rise is green at the same number.
 */
export function Delta({
  current,
  previous,
  good = 'up',
  suffix = '',
  label,
}: {
  current: number
  previous: number
  good?: 'up' | 'down'
  suffix?: string
  label?: string
}) {
  if (previous === 0 && current === 0) return null
  let pct: number | null = null
  if (previous === 0) pct = 100 // appeared from nothing
  else if (current === 0) pct = -100
  else pct = ((current - previous) / previous) * 100

  const flat = pct === 0
  const up = pct > 0
  const isGood = flat ? null : good === 'up' ? up : !up
  const Icon = up ? ArrowUpRight : ArrowDownRight

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[11px] font-medium tabular-nums',
        isGood === null && 'bg-black/5 text-muted-foreground',
        isGood === true && 'bg-emerald-50 text-emerald-700',
        isGood === false && 'bg-red-50 text-red-700'
      )}
      title={label ?? 'Compared with the previous period of the same length'}
    >
      {!flat && <Icon className="size-3" />}
      {flat ? 'flat' : `${Math.abs(pct) >= 99.5 ? Math.round(pct) : pct.toFixed(0)}%${suffix}`}
      <span className="font-normal text-muted-foreground">{label}</span>
    </span>
  )
}

export function StatGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('stat-grid grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(180px,1fr))]', className)}>
      {children}
    </div>
  )
}

/** Money always renders through here, tabular and currency-tagged. */
export function Money({
  minor,
  currency,
  className,
  showCode,
}: {
  minor: number
  currency: Currency
  className?: string
  showCode?: boolean
}) {
  return (
    <span className={cn('tabular-nums', minor < 0 && 'text-emerald-700', className)}>
      {formatMinor(minor, currency, { showCurrencyCode: showCode })}
    </span>
  )
}

const PILL_TONES = {
  neutral: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
  positive: 'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-300',
  warning: 'bg-amber-100 text-amber-900 ring-1 ring-amber-300',
  critical: 'bg-rose-100 text-rose-800 ring-1 ring-rose-300',
  info: 'bg-sky-100 text-sky-800 ring-1 ring-sky-300',
} as const

export type PillTone = keyof typeof PILL_TONES

export function Pill({
  children,
  tone = 'neutral',
  className,
}: {
  children: React.ReactNode
  tone?: PillTone
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium',
        PILL_TONES[tone],
        className
      )}
    >
      {children}
    </span>
  )
}

const STATUS_TONES: Record<string, PillTone> = {
  // Reservations
  INQUIRY: 'neutral',
  PENDING: 'warning',
  CONFIRMED: 'info',
  CHECKED_IN: 'positive',
  CHECKED_OUT: 'neutral',
  CANCELLED: 'neutral',
  NO_SHOW: 'critical',
  // Leases
  DRAFT: 'neutral',
  ACTIVE: 'positive',
  ENDED: 'neutral',
  TERMINATED: 'critical',
  // Charges and payments
  OPEN: 'warning',
  PART_PAID: 'warning',
  SETTLED: 'positive',
  WAIVED: 'neutral',
  REVERSED: 'critical',
  FAILED: 'critical',
  // Tickets
  ASSIGNED: 'info',
  IN_PROGRESS: 'info',
  ON_HOLD: 'warning',
  RESOLVED: 'positive',
  CLOSED: 'neutral',
  // Units
  AVAILABLE: 'positive',
  OCCUPIED: 'info',
  RESERVED: 'warning',
  MAINTENANCE: 'warning',
  OFF_MARKET: 'neutral',
  // Priority
  EMERGENCY: 'critical',
  HIGH: 'warning',
  NORMAL: 'neutral',
  LOW: 'neutral',
  // Statements
  ISSUED: 'info',
  PAID: 'positive',
}

export function StatusPill({ status }: { status: string }) {
  return (
    <Pill tone={STATUS_TONES[status] ?? 'neutral'}>
      <span aria-hidden className="size-1.5 rounded-full bg-current opacity-70" />
      {humanise(status)}
    </Pill>
  )
}

export function humanise(value: string): string {
  return value
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/^./, (c) => c.toUpperCase())
}

/**
 * The sync badge. Never hidden: staff must always be able to tell whether the
 * office can see what they just recorded.
 */
export function SyncBadge({ state }: { state: SyncState }) {
  if (state === 'SYNCED') return null

  return (
    <Pill tone={state === 'CONFLICT' ? 'critical' : 'warning'}>
      {state === 'CONFLICT' ? 'Needs review' : 'Pending confirmation'}
    </Pill>
  )
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: React.ReactNode
}) {
  return (
    <div className="rounded-xl border border-dashed border-[color-mix(in_srgb,var(--a)_30%,white)] bg-white/60 px-6 py-12 text-center">
      <span className="adm-banner mx-auto mb-3 flex size-11 items-center justify-center rounded-full text-white">
        <Inbox className="size-5" strokeWidth={1.75} />
      </span>
      <p className="font-serif text-lg tracking-tight">{title}</p>
      {description && (
        <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground text-balance">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Panel({
  title,
  description,
  actions,
  children,
  className,
}: {
  title?: string
  description?: string
  actions?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={cn('overflow-hidden rounded-xl border border-black/[0.08] bg-white shadow-soft transition-shadow hover:shadow-md', className)}>
      {(title || actions) && (
        // Three columns so the title sits in the true centre of the panel
        // whether or not there are buttons on the right.
        <div className="adm-panel-head grid items-center gap-3 border-b border-black/[0.06] px-5 py-3.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,3fr)_minmax(0,1fr)]">
          <span className="hidden sm:block" aria-hidden />
          <div className="min-w-0 text-center">
            {title && <h2 className="font-serif text-[17px] tracking-tight text-[color-mix(in_srgb,var(--a)_80%,black)]">{title}</h2>}
            {description && (
              <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-end">{actions}</div>
        </div>
      )}
      {children}
    </section>
  )
}

/** Tables scroll inside their own container; the page never scrolls sideways. */
export function TableScroll({ children }: { children: React.ReactNode }) {
  return <div className="overflow-x-auto">{children}</div>
}
