/**
 * What the admin can change about the public site without a developer.
 *
 * Kept as one setting in the database (key `site_content`), so there is
 * nothing to migrate and a bad edit is one "Reset" away from the defaults
 * written in code.
 *
 *   slides  the photographs crossfading on the landing page. Absent means
 *           "use the ones that shipped with the site".
 *   text    wording overrides, keyed `<language>:<dictionary key>`. Anything
 *           not overridden shows the text written in code.
 *
 * Read through a one-hour cache that the admin's Save empties at once, so the
 * public pages stay static and fast yet change the moment an edit is saved.
 */

import { unstable_cache } from 'next/cache'
import { db } from '@/lib/db'

export const SITE_CONTENT_KEY = 'site_content'
export const SITE_CONTENT_TAG = 'site-content'

export type Slide = { url: string; alt: string }

export type SiteContent = {
  slides: Slide[] | null
  text: Record<string, string>
}

const EMPTY: SiteContent = { slides: null, text: {} }

/** Whatever was stored, made safe to use: wrong shapes become "not set". */
export function normaliseContent(raw: unknown): SiteContent {
  if (!raw || typeof raw !== 'object') return EMPTY
  const r = raw as Record<string, unknown>

  const slides = Array.isArray(r.slides)
    ? r.slides
        .filter((s): s is Slide => !!s && typeof (s as Slide).url === 'string' && (s as Slide).url.length > 0)
        .map((s) => ({ url: s.url, alt: typeof s.alt === 'string' ? s.alt : '' }))
    : null

  const text: Record<string, string> = {}
  if (r.text && typeof r.text === 'object') {
    for (const [k, v] of Object.entries(r.text as Record<string, unknown>)) {
      if (typeof v === 'string' && v.trim()) text[k] = v
    }
  }
  return { slides: slides && slides.length > 0 ? slides : null, text }
}

const read = unstable_cache(
  async (): Promise<SiteContent> => {
    const row = await db.setting.findUnique({ where: { key: SITE_CONTENT_KEY } })
    return normaliseContent(row?.value)
  },
  ['site-content-v1'],
  { revalidate: 3600, tags: [SITE_CONTENT_TAG] }
)

/** Never throws: a database hiccup must not take the public site down. */
export async function getSiteContent(): Promise<SiteContent> {
  // The build that proves the Cloudflare bundle runs with no database at all.
  if (!process.env.DATABASE_URL) return EMPTY
  try {
    return await read()
  } catch (error) {
    console.error('[site-content] could not read', error)
    return EMPTY
  }
}

/** For the admin editors: always the stored value, never the cache. */
export async function getSiteContentFresh(): Promise<SiteContent> {
  const row = await db.setting.findUnique({ where: { key: SITE_CONTENT_KEY } })
  return normaliseContent(row?.value)
}

/** The landing-page photos that shipped with the site: used until the admin sets their own. */
export const DEFAULT_SLIDES: Slide[] = [
  { url: '/images/slideshow/slide-1.jpg', alt: 'ABN Apartments at 8 Asiko Street, Tantra Hill, Accra' },
  ...[2, 3, 4, 5, 6, 7, 8].map((n) => ({
    url: `/images/slideshow/slide-${n}.jpg`,
    alt: 'Inside ABN Apartments, Tantra Hill, Accra',
  })),
]
