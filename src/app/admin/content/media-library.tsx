'use client'

import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { deleteMediaAction, uploadMediaAction } from './actions'
import { shrinkPhoto } from '@/lib/client-image'
import { Button } from '@/components/ui/button'
import { toast } from '@/hooks/use-toast'
import { Check, Copy, ImagePlus, Loader2, Trash2 } from 'lucide-react'

export type MediaItem = { url: string; name: string; sizeBytes: number; addedAt: string | null }

const kb = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)

/**
 * Every photo the admin has added, ready to use anywhere. Upload as many as
 * you like at once; each is resized in the browser first so it loads fast.
 */
export function MediaLibrary({ items }: { items: MediaItem[] }) {
  const router = useRouter()
  const input = useRef<HTMLInputElement>(null)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const [pending, start] = useTransition()

  async function upload(files: FileList | null) {
    if (!files || files.length === 0) return
    const list = Array.from(files)
    setProgress({ done: 0, total: list.length })
    let added = 0
    for (const [i, file] of list.entries()) {
      try {
        if (!file.type.startsWith('image/')) throw new Error(`${file.name} is not a photo.`)
        const blob = await shrinkPhoto(file).catch(() => {
          throw new Error(`${file.name} could not be opened. If it is an iPhone HEIC photo, share it as JPEG (Most Compatible) and try again.`)
        })
        const form = new FormData()
        form.append('photo', blob, 'photo.jpg')
        const result = await uploadMediaAction(form)
        if (!result.ok) throw new Error(result.error)
        added += 1
      } catch (error) {
        toast({ title: 'A photo was not added', description: error instanceof Error ? error.message : String(error), variant: 'destructive' })
      }
      setProgress({ done: i + 1, total: list.length })
    }
    setProgress(null)
    if (input.current) input.current.value = ''
    if (added > 0) {
      toast({ title: `${added} photo${added === 1 ? '' : 's'} added` })
      router.refresh()
    }
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(url)
      setTimeout(() => setCopied(null), 1800)
    } catch {
      toast({ title: 'Could not copy', description: 'Select the address and copy it by hand.' })
    }
  }

  function remove(item: MediaItem) {
    if (!window.confirm('Delete this photo? This cannot be undone.')) return
    start(async () => {
      const result = await deleteMediaAction(item.url)
      toast(result.ok ? { title: result.message } : { title: 'Not deleted', description: result.error, variant: 'destructive' })
      if (result.ok) router.refresh()
    })
  }

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <div className="flex flex-col items-center gap-2 text-center">
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
          multiple
          className="sr-only"
          onChange={(e) => upload(e.target.files)}
          disabled={progress !== null}
        />
        <Button type="button" onClick={() => input.current?.click()} disabled={progress !== null}>
          {progress ? (
            <>
              <Loader2 className="mr-1.5 size-4 animate-spin" />
              Uploading {Math.min(progress.done + 1, progress.total)} of {progress.total}
            </>
          ) : (
            <>
              <ImagePlus className="mr-1.5 size-4" />
              Add photos
            </>
          )}
        </Button>
        <p className="text-xs text-muted-foreground">
          JPEG, PNG or WebP. Resized automatically. Added photos can go in the landing slideshow, and their address can be
          pasted anywhere a picture is asked for.
        </p>
      </div>

      {items.length === 0 ? (
        <p className="rounded-xl border-2 border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
          No photos added yet.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((item) => (
            <li key={item.url} className="overflow-hidden rounded-lg border border-border bg-secondary">
              {/* A plain img: previews in the console; the optimiser would add a round trip per thumbnail. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.url} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />
              <div className="flex items-center justify-between gap-1 border-t border-border bg-white px-2 py-1.5">
                <span className="text-[11px] text-muted-foreground">{kb(item.sizeBytes)}</span>
                <div className="flex gap-0.5">
                  <button
                    type="button"
                    title="Copy the picture's address"
                    aria-label="Copy the picture's address"
                    onClick={() => copy(item.url)}
                    className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition hover:bg-secondary hover:text-foreground"
                  >
                    {copied === item.url ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                  </button>
                  <button
                    type="button"
                    title="Delete"
                    aria-label="Delete photo"
                    disabled={pending}
                    onClick={() => remove(item)}
                    className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
