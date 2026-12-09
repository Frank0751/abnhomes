'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { saveSlidesAction } from './actions'
import type { Slide } from '@/lib/site-content'
import type { MediaItem } from './media-library'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from '@/hooks/use-toast'
import { ArrowDown, ArrowUp, Loader2, Plus, RotateCcw, Trash2 } from 'lucide-react'

/**
 * The photographs crossfading behind the landing page. Add from the media
 * library or the photos that shipped with the site, put them in order, write
 * a short description for each (read aloud to blind visitors and shown to
 * search engines), then save. The first photo is what loads first.
 */
export function SlidesEditor({
  initial,
  customised,
  library,
  shipped,
}: {
  initial: Slide[]
  /** True when the admin has saved their own list. */
  customised: boolean
  library: MediaItem[]
  shipped: Slide[]
}) {
  const router = useRouter()
  const [slides, setSlides] = useState<Slide[]>(initial)
  const [pending, start] = useTransition()

  const inUse = new Set(slides.map((s) => s.url))
  const candidates = [
    ...library.map((m) => ({ url: m.url, alt: '' })),
    ...shipped,
  ].filter((c) => !inUse.has(c.url))

  const move = (i: number, to: number) => {
    if (to < 0 || to >= slides.length) return
    const next = [...slides]
    const [item] = next.splice(i, 1)
    next.splice(to, 0, item)
    setSlides(next)
  }

  function save(list: Slide[] | null) {
    start(async () => {
      const result = await saveSlidesAction(list)
      toast(result.ok ? { title: result.message } : { title: 'Not saved', description: result.error, variant: 'destructive' })
      if (result.ok) {
        if (list === null) setSlides(shipped)
        router.refresh()
      }
    })
  }

  return (
    <div className="space-y-5 p-4 sm:p-5">
      <p className="text-center text-sm text-muted-foreground">
        {customised ? 'You have set your own slideshow.' : 'Showing the original photos that came with the site.'} Changes go live
        the moment you save.
      </p>

      <ol className="space-y-2">
        {slides.map((s, i) => (
          <li key={s.url} className="flex items-center gap-3 rounded-lg border border-border bg-white p-2">
            <span className="w-5 text-center text-xs tabular-nums text-muted-foreground">{i + 1}</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.url} alt="" className="h-14 w-20 shrink-0 rounded-md object-cover" />
            <Input
              value={s.alt}
              onChange={(e) => setSlides(slides.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))}
              placeholder="Describe the photo, e.g. “The penthouse living room”"
              maxLength={160}
              className="min-w-0 flex-1"
              aria-label={`Description of photo ${i + 1}`}
            />
            <div className="flex shrink-0">
              <button type="button" aria-label="Move earlier" disabled={i === 0} onClick={() => move(i, i - 1)} className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary disabled:opacity-30">
                <ArrowUp className="size-4" />
              </button>
              <button type="button" aria-label="Move later" disabled={i === slides.length - 1} onClick={() => move(i, i + 1)} className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary disabled:opacity-30">
                <ArrowDown className="size-4" />
              </button>
              <button
                type="button"
                aria-label="Remove from slideshow"
                disabled={slides.length === 1}
                onClick={() => setSlides(slides.filter((_, j) => j !== i))}
                className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          </li>
        ))}
      </ol>

      {candidates.length > 0 && (
        <div>
          <h3 className="mb-2 text-center text-sm font-semibold">Add a photo</h3>
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
            {candidates.map((c) => (
              <li key={c.url}>
                <button
                  type="button"
                  onClick={() => setSlides([...slides, { url: c.url, alt: c.alt }])}
                  disabled={slides.length >= 15}
                  className="group relative block w-full overflow-hidden rounded-md border border-border"
                  aria-label="Add this photo to the slideshow"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.url} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/0 text-white opacity-0 transition group-hover:bg-black/40 group-hover:opacity-100">
                    <Plus className="size-5" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-center text-xs text-muted-foreground">Need another? Add it in the Media library tab first.</p>
        </div>
      )}

      <div className="flex flex-wrap justify-center gap-2 border-t border-border pt-4">
        <Button type="button" onClick={() => save(slides)} disabled={pending}>
          {pending && <Loader2 className="mr-1.5 size-4 animate-spin" />}
          Save slideshow
        </Button>
        {customised && (
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => window.confirm('Go back to the original photos?') && save(null)}
          >
            <RotateCcw className="mr-1.5 size-4" />
            Reset to the original
          </Button>
        )}
      </div>
    </div>
  )
}
