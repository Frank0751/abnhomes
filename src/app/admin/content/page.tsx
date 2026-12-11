import Link from 'next/link'
import { requirePermission } from '@/lib/session'
import { PageHeader, Panel } from '@/components/admin/ui'
import { listMedia } from '@/lib/storage'
import { DEFAULT_SLIDES, getSiteContentFresh } from '@/lib/site-content'
import { dictionaries } from '@/components/site/dictionaries'
import { LANGUAGES } from '@/components/site/languages'
import { cn } from '@/lib/utils'
import { MediaLibrary } from './media-library'
import { SlidesEditor } from './slides-editor'
import { TextEditor, type TextRow } from './text-editor'

export const metadata = { title: 'Website content' }
export const dynamic = 'force-dynamic'

const TABS = [
  { id: 'media', label: 'Media library' },
  { id: 'slides', label: 'Landing slideshow' },
  { id: 'text', label: 'Wording' },
] as const

export default async function ContentPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; lang?: string }>
}) {
  await requirePermission('settings:write')
  const sp = await searchParams
  const tab = TABS.some((t) => t.id === sp.tab) ? (sp.tab as (typeof TABS)[number]['id']) : 'media'
  const lang = LANGUAGES.some((l) => l.code === sp.lang) ? sp.lang! : 'en'

  const [content, media] = await Promise.all([getSiteContentFresh(), tab === 'text' ? Promise.resolve([]) : listMedia()])

  let textRows: TextRow[] = []
  let changed = 0
  if (tab === 'text') {
    const dict = dictionaries[lang]
    textRows = Object.keys(dictionaries.en).map((key) => {
      const original = dict[key] ?? dictionaries.en[key]
      const override = content.text[`${lang}:${key}`]
      if (override) changed += 1
      return { key, original, value: override ?? original }
    })
  }

  return (
    <>
      <PageHeader
        title="Website content"
        description="Change the photos and wording on the public site, and add new photos whenever you like. Changes are live the moment you save."
      />

      <nav className="mb-6 flex flex-wrap justify-center gap-2" aria-label="Content sections">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={`/admin/content?tab=${t.id}`}
            className={cn(
              'rounded-full border px-4 py-1.5 text-sm font-medium transition',
              tab === t.id ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-white hover:bg-secondary'
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {tab === 'media' && (
        <Panel title="Media library" description="Every photo you have added. Use them in the slideshow or copy a picture's address.">
          <MediaLibrary items={media} />
        </Panel>
      )}

      {tab === 'slides' && (
        <Panel title="Landing slideshow" description="The photographs that crossfade behind the home page.">
          <SlidesEditor
            initial={content.slides ?? DEFAULT_SLIDES}
            customised={content.slides !== null}
            library={media}
            shipped={DEFAULT_SLIDES}
          />
        </Panel>
      )}

      {tab === 'text' && (
        <Panel title="Wording" description="The sentences the public pages are made of. Pick a language to edit its version.">
          <div className="flex flex-wrap justify-center gap-2 border-b border-border px-4 py-3">
            {LANGUAGES.map((l) => (
              <Link
                key={l.code}
                href={`/admin/content?tab=text&lang=${l.code}`}
                className={cn(
                  'rounded-md border px-3 py-1 text-xs font-medium transition',
                  lang === l.code ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-secondary'
                )}
              >
                {l.label}
              </Link>
            ))}
          </div>
          <TextEditor key={lang} lang={lang} rows={textRows} changedCount={changed} />
        </Panel>
      )}

      <p className="mt-6 text-center text-xs text-muted-foreground">
        Room details, prices and photos are edited under Rooms. Policy pages: Settings. Every change here is recorded in the audit
        log.
      </p>
    </>
  )
}
