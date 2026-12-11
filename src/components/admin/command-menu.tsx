'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Search } from 'lucide-react'
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'

export type Jump = { label: string; href: string; group: string; icon: React.ComponentType<{ className?: string }> }

/** Ctrl+K (or ⌘K): type a few letters, press Enter, and you are there. */
export function CommandMenu({ items }: { items: Jump[] }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault()
        setOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const groups = [...new Set(items.map((i) => i.group))]

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-3 py-1.5 text-[13px] text-muted-foreground shadow-sm transition hover:border-black/20 hover:text-foreground"
      >
        <Search className="size-3.5" />
        <span className="hidden sm:inline">Jump to…</span>
        <kbd className="hidden rounded bg-black/5 px-1.5 text-[10px] font-semibold sm:inline">Ctrl K</kbd>
      </button>
      <CommandDialog open={open} onOpenChange={setOpen} title="Jump to" description="Find a page or an action">
        <CommandInput placeholder="Type a page or an action…" />
        <CommandList>
          <CommandEmpty>Nothing matches.</CommandEmpty>
          {groups.map((group) => (
            <CommandGroup key={group} heading={group}>
              {items
                .filter((i) => i.group === group)
                .map((i) => (
                  <CommandItem
                    key={`${group}:${i.href}`}
                    value={`${i.label} ${group}`}
                    onSelect={() => {
                      setOpen(false)
                      router.push(i.href)
                    }}
                  >
                    <i.icon className="mr-2 size-4" />
                    {i.label}
                  </CommandItem>
                ))}
            </CommandGroup>
          ))}
        </CommandList>
      </CommandDialog>
    </>
  )
}
