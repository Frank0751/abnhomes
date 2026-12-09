'use client'

import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { saveTextAction } from './actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/hooks/use-toast'
import { Loader2, Search } from 'lucide-react'

export type TextRow = {
  key: string
  /** What the site says now: the admin's wording, or the original. */
  value: string
  /** The original, written in code. */
  original: string
}

const GROUP_NAMES: Record<string, string> = {
  nav: 'Menu',
  cta: 'Buttons',
  booking: 'Landing page search',
  hero: 'Landing page',
  about: 'About page',
  contact: 'Contact page',
  footer: 'Footer',
  form: 'Forms',
  process: 'How it works',
  amenities: 'Amenities',
  gallery: 'Gallery',
  locations: 'Location',
  pagehero: 'Page headers',
  services: 'Services',
  marquee: 'Moving strip',
}
const groupName = (key: string) => {
  const g = key.split('.')[0]
  return GROUP_NAMES[g] ?? g.charAt(0).toUpperCase() + g.slice(1)
}

/**
 * Every sentence the site's pages are built from, grouped by where it
 * appears. Change any, save, and it is live. Clear a box (or put the original
 * back) to return a sentence to how it came.
 */
export function TextEditor({ lang, rows, changedCount }: { lang: string; rows: TextRow[]; changedCount: number }) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [pending, start] = useTransition()

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase()
    const map = new Map<string, TextRow[]>()
    for (const r of rows) {
      if (q && !r.value.toLowerCase().includes(q) && !r.key.toLowerCase().includes(q)) continue
      const g = groupName(r.key)
      map.set(g, [...(map.get(g) ?? []), r])
    }
    return [...map.entries()]
  }, [rows, query])

  return (
    <form
      action={(formData) =>
        start(async () => {
          const result = await saveTextAction(lang, formData)
          toast(result.ok ? { title: result.message } : { title: 'Not saved', description: result.error, variant: 'destructive' })
          if (result.ok) router.refresh()
        })
      }
    >
      <div className="sticky top-0 z-10 flex flex-wrap items-center justify-center gap-3 border-b border-border bg-white/95 px-4 py-3 backdrop-blur sm:px-5">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search the wording…" className="pl-8" aria-label="Search the wording" />
        </div>
        <span className="text-xs text-muted-foreground">{changedCount} changed from the original</span>
        <Button type="submit" size="sm" disabled={pending}>
          {pending && <Loader2 className="mr-1.5 size-4 animate-spin" />}
          Save wording
        </Button>
      </div>

      {groups.length === 0 && <p className="px-4 py-8 text-center text-sm text-muted-foreground">Nothing matches that.</p>}

      {groups.map(([name, list]) => (
        <section key={name} className="space-y-3 border-b border-border px-4 py-5 last:border-b-0 sm:px-5">
          <h3 className="text-center font-serif text-base tracking-tight">{name}</h3>
          <div className="grid gap-3 md:grid-cols-2">
            {list.map((r) => {
              const long = r.original.length > 70 || r.value.length > 70 || r.value.includes('\n')
              const edited = r.value !== r.original
              return (
                <label key={r.key} className={long ? 'block md:col-span-2' : 'block'}>
                  <span className="mb-1 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                    <span className="font-mono">{r.key}</span>
                    {edited && <span className="rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-900">edited</span>}
                  </span>
                  {long ? (
                    <Textarea name={`t:${r.key}`} defaultValue={r.value} rows={Math.min(6, Math.max(2, Math.ceil(r.value.length / 90)))} maxLength={2000} />
                  ) : (
                    <Input name={`t:${r.key}`} defaultValue={r.value} maxLength={2000} />
                  )}
                </label>
              )
            })}
          </div>
        </section>
      ))}
    </form>
  )
}
