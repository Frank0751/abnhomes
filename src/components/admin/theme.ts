/**
 * One colour pair per area of the console, so staff know where they are at a
 * glance: the same colour on the menu icon, the page banner and the panels.
 * All pairs are dark enough for white text.
 */
export const ACCENTS = {
  today: { a: '#047857', b: '#0e7490' },
  market: { a: '#6d28d9', b: '#a21caf' },
  tenancy: { a: '#0369a1', b: '#1d4ed8' },
  sales: { a: '#be123c', b: '#be185d' },
  money: { a: '#b45309', b: '#c2410c' },
  building: { a: '#4338ca', b: '#6d28d9' },
  platform: { a: '#334155', b: '#0369a1' },
} as const

export type AccentName = keyof typeof ACCENTS

/** The same names as bright tints, for icons on the dark menu. */
export const MENU_TINT: Record<AccentName, string> = {
  today: '#34d399',
  market: '#c084fc',
  tenancy: '#38bdf8',
  sales: '#fb7185',
  money: '#fbbf24',
  building: '#818cf8',
  platform: '#94a3b8',
}

const BY_PREFIX: Array<[string, AccentName]> = [
  ['/admin/reviews', 'market'],
  ['/admin/promotions', 'market'],
  ['/admin/applications', 'tenancy'],
  ['/admin/leases', 'tenancy'],
  ['/admin/arrears', 'tenancy'],
  ['/admin/sales', 'sales'],
  ['/admin/money', 'money'],
  ['/admin/expenses', 'money'],
  ['/admin/owners', 'money'],
  ['/admin/reports', 'money'],
  ['/admin/maintenance', 'building'],
  ['/admin/assets', 'building'],
  ['/admin/portfolio', 'building'],
  ['/admin/content', 'building'],
  ['/admin/settings', 'building'],
  ['/admin/messages', 'platform'],
  ['/admin/users', 'platform'],
  ['/admin/audit', 'platform'],
  ['/admin/account', 'platform'],
]

export function accentFor(pathname: string): AccentName {
  return BY_PREFIX.find(([p]) => pathname.startsWith(p))?.[1] ?? 'today'
}
