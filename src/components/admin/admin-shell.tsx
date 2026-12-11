'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { signOut } from 'next-auth/react'
import { useState } from 'react'
import {
  BarChart3,
  BedDouble,
  Building2,
  CalendarDays,
  ClipboardList,
  Coins,
  DoorOpen,
  FileText,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  Package,
  ReceiptText,
  ScrollText,
  Settings,
  Sparkles,
  Star,
  Tag,
  TrendingUp,
  TriangleAlert,
  UserPlus,
  Users,
  Wrench,
  X,
  ExternalLink,
  PenSquare,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { ROLE_LABELS, type Permission } from '@/lib/rbac'
import type { Role } from '@prisma/client'
import { Button } from '@/components/ui/button'
import { CommandMenu, type Jump } from './command-menu'
import { ACCENTS, MENU_TINT, accentFor } from './theme'
import { NotificationBell } from '@/components/admin/notification-bell'

type NavItem = {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  permission?: Permission
  exact?: boolean
}

const NAV: Array<{ group: string; items: NavItem[] }> = [
  {
    group: 'Today',
    items: [
      { href: '/admin', label: 'Overview', icon: LayoutDashboard, exact: true },
      { href: '/admin/rooms', label: 'Rooms', icon: DoorOpen, permission: 'units:read' },
      { href: '/admin/analytics', label: 'Analytics', icon: TrendingUp, permission: 'reports:read' },
      { href: '/admin/calendar', label: 'Calendar', icon: CalendarDays, permission: 'bookings:read' },
      { href: '/admin/bookings', label: 'Bookings', icon: BedDouble, permission: 'bookings:read' },
      {
        href: '/admin/housekeeping',
        label: 'Housekeeping',
        icon: Sparkles,
        permission: 'housekeeping:read',
      },
    ],
  },
  {
    group: 'Marketplace',
    items: [
      { href: '/admin/reviews', label: 'Reviews', icon: Star, permission: 'reviews:moderate' },
      { href: '/admin/promotions', label: 'Promotions', icon: Tag, permission: 'promotions:manage' },
    ],
  },
  {
    group: 'Tenancies',
    items: [
      { href: '/admin/applications', label: 'Applications', icon: UserPlus, permission: 'applications:read' },
      { href: '/admin/leases', label: 'Leases', icon: FileText, permission: 'leases:read' },
      { href: '/admin/arrears', label: 'Arrears', icon: TriangleAlert, permission: 'money:read' },
    ],
  },
  {
    group: 'Sales',
    items: [
      { href: '/admin/sales', label: 'Property sales', icon: KeyRound, permission: 'sales:read' },
    ],
  },
  {
    group: 'Money',
    items: [
      { href: '/admin/money', label: 'Payments', icon: Coins, permission: 'money:read' },
      { href: '/admin/expenses', label: 'Expenses', icon: ReceiptText, permission: 'money:record' },
      { href: '/admin/owners', label: 'Owner statements', icon: ClipboardList, permission: 'owners:read' },
      { href: '/admin/reports', label: 'Reports', icon: BarChart3, permission: 'reports:read' },
    ],
  },
  {
    group: 'Buildings',
    items: [
      { href: '/admin/maintenance', label: 'Maintenance', icon: Wrench, permission: 'maintenance:read' },
      { href: '/admin/assets', label: 'Assets & servicing', icon: Package, permission: 'maintenance:manage' },
      { href: '/admin/portfolio', label: 'Portfolio', icon: Building2, permission: 'units:read' },
      { href: '/admin/content', label: 'Website content', icon: PenSquare, permission: 'settings:write' },
      { href: '/admin/settings', label: 'Settings', icon: Settings, permission: 'settings:write' },
    ],
  },
  {
    group: 'Platform',
    items: [
      { href: '/admin/messages', label: 'Messages', icon: MessageSquare, permission: 'settings:write' },
      { href: '/admin/users', label: 'Users', icon: Users, permission: 'users:manage' },
      { href: '/admin/audit', label: 'Audit log', icon: ScrollText, permission: 'audit:read' },
    ],
  },
]

export function AdminShell({
  children,
  user,
  permissions,
}: {
  children: React.ReactNode
  user: { name: string; role: Role; scopeLabel: string }
  permissions: Permission[]
}) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()

  const allowed = (item: NavItem) => !item.permission || permissions.includes(item.permission)

  const groups = NAV.map((g) => ({ ...g, items: g.items.filter(allowed) })).filter(
    (g) => g.items.length > 0
  )

  const accent = ACCENTS[accentFor(pathname)]
  const can = (p: Permission) => permissions.includes(p)
  const jumps: Jump[] = [
    ...(can('bookings:write') ? [{ label: 'New booking', href: '/admin/bookings/new', group: 'Actions', icon: BedDouble }] : []),
    ...(can('units:write') ? [{ label: 'Add a room', href: '/admin/rooms/new', group: 'Actions', icon: DoorOpen }] : []),
    ...(can('users:manage') ? [{ label: 'Invite staff', href: '/admin/users/invite', group: 'Actions', icon: UserPlus }] : []),
    ...(can('settings:write') ? [{ label: 'Add website photos', href: '/admin/content?tab=media', group: 'Actions', icon: PenSquare }] : []),
    ...groups.flatMap((g) => g.items.map((i) => ({ label: i.label, href: i.href, group: g.group, icon: i.icon }))),
  ]

  return (
    <div
      className="min-h-dvh bg-[#f3f6fb] text-foreground"
      style={{ '--a': accent.a, '--b': accent.b } as React.CSSProperties}
    >
      {/* Mobile bar. Staff on site are on a phone, not a laptop. */}
      <div className="adm-banner sticky top-0 z-40 flex items-center justify-between px-4 py-3 text-white lg:hidden print:hidden">
        <Link href="/admin" className="flex items-center gap-2">
          <Image src="/images/logo/abn-badge.png" alt="" width={26} height={26} />
          <span className="font-serif text-sm">ABN Operations</span>
        </Link>
        <button
          onClick={() => setOpen((v) => !v)}
          className="rounded p-2 hover:bg-white/15"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      <div className="lg:grid lg:grid-cols-[248px_minmax(0,1fr)] print:block">
        <aside
          className={cn(
            'adm-menu bg-gradient-to-b from-[#0b1220] via-[#0f1a2e] to-[#0b1f1a] text-slate-200 lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto print:hidden',
            open ? 'block' : 'hidden lg:block'
          )}
        >
          <div className="hidden lg:flex items-center gap-2.5 px-5 py-5">
            <Image src="/images/logo/abn-badge.png" alt="" width={34} height={34} className="rounded-md" />
            <div className="leading-tight">
              <p className="font-serif text-sm tracking-tight text-white">ABN Homes</p>
              <p className="text-[11px] uppercase tracking-[0.14em] text-emerald-300">
                Operations
              </p>
            </div>
          </div>

          <nav className="px-3 pb-6 lg:pt-1 pt-3">
            {groups.map((group) => (
              <div key={group.group} className="mb-5">
                <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  {group.group}
                </p>
                <ul className="space-y-0.5">
                  {group.items.map((item) => {
                    const active = item.exact
                      ? pathname === item.href
                      : pathname.startsWith(item.href)
                    const Icon = item.icon

                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => setOpen(false)}
                          aria-current={active ? 'page' : undefined}
                          className={cn(
                            'group flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13px] transition',
                            active
                              ? 'bg-white font-semibold text-slate-900 shadow-md'
                              : 'text-slate-300 hover:translate-x-0.5 hover:bg-white/10 hover:text-white'
                          )}
                        >
                          <span
                            className="flex size-7 shrink-0 items-center justify-center rounded-md transition group-hover:scale-110"
                            style={
                              active
                                ? { background: `linear-gradient(135deg, ${ACCENTS[accentFor(item.href)].a}, ${ACCENTS[accentFor(item.href)].b})`, color: '#fff' }
                                : { background: 'rgba(255,255,255,0.07)', color: MENU_TINT[accentFor(item.href)] }
                            }
                          >
                            <Icon className="size-4" />
                          </span>
                          {item.label}
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </nav>

          <div className="mt-auto border-t border-white/10 px-5 py-4">
            <p className="text-[13px] font-medium leading-tight text-white">{user.name}</p>
            <p className="text-[11px] text-slate-400">{ROLE_LABELS[user.role]}</p>
            <p className="mt-0.5 text-[11px] text-slate-400">{user.scopeLabel}</p>
            <Link
              href="/admin/account"
              onClick={() => setOpen(false)}
              className="mt-2 inline-block text-[12px] text-slate-300 underline underline-offset-2 hover:text-white"
            >
              Change password
            </Link>
            <Button
              variant="ghost"
              size="sm"
              className="mt-3 h-8 w-full justify-start px-2 text-[13px] text-slate-300 hover:bg-white/10 hover:text-white"
              onClick={() => signOut({ callbackUrl: '/signin' })}
            >
              <LogOut className="mr-2 size-3.5" />
              Sign out
            </Button>

            <p className="mt-3 border-t border-white/10 pt-3 text-[10px] text-slate-500">
              Built by{' '}
              <a
                href="https://koombei.com"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium underline-offset-2 hover:text-white hover:underline"
              >
                KoomBei
              </a>
            </p>
          </div>
        </aside>

        <div className="min-w-0">
          <header className="sticky top-0 z-30 flex items-center justify-between border-b border-black/8 bg-white/80 px-4 py-2 backdrop-blur sm:px-8 print:hidden">
            <div className="flex items-center gap-4">
              <span className="hidden text-[11px] uppercase tracking-[0.14em] text-muted-foreground sm:block">
                Operations console
              </span>
              <a
                href="/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#06684c] hover:underline"
              >
                <ExternalLink className="size-3.5" />
                View site
              </a>
            </div>
            <div className="flex items-center gap-2">
              <CommandMenu items={jumps} />
              <NotificationBell />
            </div>
          </header>
          <main key={pathname} className="admin-area min-w-0 px-4 py-6 sm:px-8 sm:py-8">{children}</main>
        </div>
      </div>
    </div>
  )
}
