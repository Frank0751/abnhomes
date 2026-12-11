import Link from 'next/link'
import { BedDouble, CalendarDays, Coins, DoorOpen, PenSquare } from 'lucide-react'

const ACTIONS = [
  { href: '/admin/bookings/new', label: 'New booking', hint: 'Walk-in or phone', icon: BedDouble, from: '#047857', to: '#0e7490' },
  { href: '/admin/calendar', label: 'Calendar', hint: 'Who is in, and when', icon: CalendarDays, from: '#0369a1', to: '#1d4ed8' },
  { href: '/admin/rooms', label: 'Rooms', hint: 'Prices and photos', icon: DoorOpen, from: '#4338ca', to: '#6d28d9' },
  { href: '/admin/content', label: 'Website', hint: 'Edit what guests see', icon: PenSquare, from: '#a21caf', to: '#be185d' },
  { href: '/admin/money', label: 'Payments', hint: 'Record money received', icon: Coins, from: '#b45309', to: '#c2410c' },
]

/** The five things done most days, one click from the front page. */
export function QuickActions() {
  return (
    <nav aria-label="Quick actions" className="mb-8 grid gap-3 grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
      {ACTIONS.map((a) => (
        <Link
          key={a.href}
          href={a.href}
          className="group relative overflow-hidden rounded-2xl p-4 last:col-span-2 md:last:col-span-1 text-center text-white shadow-md transition duration-200 hover:-translate-y-1 hover:shadow-xl"
          style={{ background: `linear-gradient(135deg, ${a.from}, ${a.to})` }}
        >
          <a.icon className="mx-auto size-7 transition group-hover:scale-125" />
          <span className="mt-2 block text-sm font-semibold">{a.label}</span>
          <span className="block text-xs text-white/85">{a.hint}</span>
        </Link>
      ))}
    </nav>
  )
}

/** This month's occupancy at a glance. */
export function OccupancyDial({ rate, sold, available }: { rate: number; sold: number; available: number }) {
  const pct = Math.max(0, Math.min(100, Math.round(rate * 100)))
  return (
    <div className="mb-8 flex flex-wrap items-center justify-center gap-6 rounded-2xl border border-violet-200 bg-gradient-to-r from-violet-50 via-white to-emerald-50 px-6 py-5 shadow-sm">
      <div
        role="img"
        aria-label={`Occupancy this month: ${pct} percent`}
        className="grid size-28 place-items-center rounded-full"
        style={{ background: `conic-gradient(#7c3aed 0%, #059669 ${pct}%, #e2e8f0 ${pct}% 100%)` }}
      >
        <div className="grid size-20 place-items-center rounded-full bg-white font-serif text-2xl tabular-nums">{pct}%</div>
      </div>
      <div className="text-center sm:text-left">
        <p className="font-serif text-lg">Occupancy this month</p>
        <p className="text-sm text-muted-foreground">
          {sold} of {available} room-nights booked. {available - sold} still to sell.
        </p>
      </div>
    </div>
  )
}
