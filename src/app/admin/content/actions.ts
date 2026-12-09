'use server'

/**
 * Changing what the public site shows: the media library, the landing-page
 * slideshow and the wording.
 *
 * Administrators only (`settings:write`). Every change is in the audit log
 * with what it was before, and the public pages pick it up the moment it is
 * saved. Nothing here can break the site: the editors only ever write the
 * photos and sentences themselves, never layout or code.
 */

import { randomUUID } from 'node:crypto'
import { revalidatePath, updateTag } from 'next/cache'
import { db } from '@/lib/db'
import { requirePermission } from '@/lib/session'
import { AccessError } from '@/lib/rbac'
import { logAudit } from '@/lib/audit'
import {
  deleteStoredPhoto,
  isStoredPhoto,
  readPhotoUpload,
  StorageNotConfiguredError,
  storePhoto,
} from '@/lib/storage'
import { dictionaries } from '@/components/site/dictionaries'
import {
  SITE_CONTENT_KEY,
  SITE_CONTENT_TAG,
  getSiteContentFresh,
  type Slide,
  type SiteContent,
} from '@/lib/site-content'

export type ContentResult = { ok: true; message: string } | { ok: false; error: string }
export type UploadResult = { ok: true; url: string } | { ok: false; error: string }

const MAX_SLIDES = 15
const MAX_TEXT = 2000

function fail(error: unknown, fallback: string): { ok: false; error: string } {
  const ours =
    error instanceof AccessError ||
    error instanceof StorageNotConfiguredError ||
    (error instanceof Error && error.constructor === Error)
  if (!ours) console.error('[content] failed', error)
  return { ok: false, error: ours ? (error as Error).message : fallback }
}

async function save(next: SiteContent) {
  const value = { slides: next.slides, text: next.text }
  await db.setting.upsert({
    where: { key: SITE_CONTENT_KEY },
    update: { value },
    create: { key: SITE_CONTENT_KEY, value },
  })
  // Empty the cache so the very next visitor sees the change, then rebuild
  // every page that shows content.
  updateTag(SITE_CONTENT_TAG)
  revalidatePath('/', 'layout')
}

// ------------------------------------------------------------------ media

/** One photo into the media library. The browser has already resized it. */
export async function uploadMediaAction(formData: FormData): Promise<UploadResult> {
  try {
    const actor = await requirePermission('settings:write')
    const { bytes, type, ext } = await readPhotoUpload(formData)
    const url = await storePhoto(`media/${randomUUID()}.${ext}`, bytes, type)
    await logAudit({ actor, action: 'content.media_added', entityType: 'Media', entityId: url.split('/').pop() ?? url, after: { url } })
    revalidatePath('/admin/content')
    return { ok: true, url }
  } catch (error) {
    return fail(error, 'Could not upload that photo.')
  }
}

/**
 * Remove a file from the library. Refused while the slideshow still uses it,
 * so a deletion can never leave a broken picture on the landing page.
 */
export async function deleteMediaAction(url: string): Promise<ContentResult> {
  try {
    const actor = await requirePermission('settings:write')
    if (!isStoredPhoto(url) || !url.includes('/media/')) throw new Error('That file is not in the media library.')

    const content = await getSiteContentFresh()
    if (content.slides?.some((s) => s.url === url)) {
      throw new Error('That photo is in the landing slideshow. Take it out of the slideshow first.')
    }

    await deleteStoredPhoto(url)
    await logAudit({ actor, action: 'content.media_removed', entityType: 'Media', entityId: url.split('/').pop() ?? url, before: { url } })
    revalidatePath('/admin/content')
    return { ok: true, message: 'Photo deleted.' }
  } catch (error) {
    return fail(error, 'Could not delete that photo.')
  }
}

// -------------------------------------------------------------- slideshow

export async function saveSlidesAction(slides: Slide[] | null): Promise<ContentResult> {
  try {
    const actor = await requirePermission('settings:write')
    const before = await getSiteContentFresh()

    let clean: Slide[] | null = null
    if (slides !== null) {
      if (!Array.isArray(slides)) throw new Error('That slideshow was not understood.')
      if (slides.length === 0) throw new Error('The slideshow needs at least one photo. Use “Reset to the original” to go back to the default.')
      if (slides.length > MAX_SLIDES) throw new Error(`Keep the slideshow to ${MAX_SLIDES} photos or fewer.`)
      clean = slides.map((s) => {
        const url = String(s?.url ?? '')
        // Only photos that ship with the site, or that are in our own library.
        if (!(url.startsWith('/images/') || (isStoredPhoto(url) && url.includes('/media/')))) {
          throw new Error('One of those photos is not from the site or the media library.')
        }
        return { url, alt: String(s?.alt ?? '').trim().slice(0, 160) }
      })
    }

    await save({ ...before, slides: clean })
    await logAudit({
      actor,
      action: 'content.slideshow_saved',
      entityType: 'Setting',
      entityId: SITE_CONTENT_KEY,
      before: { slides: before.slides },
      after: { slides: clean },
    })
    return { ok: true, message: clean ? 'Slideshow saved. It is live now.' : 'Slideshow reset to the original photos.' }
  } catch (error) {
    return fail(error, 'Could not save the slideshow.')
  }
}

// ----------------------------------------------------------------- wording

/**
 * Save the wording for one language. The form posts every field; only those
 * that differ from the text written in code are kept, so "Reset" for a
 * sentence is just putting it back (or clearing the box).
 */
export async function saveTextAction(lang: string, formData: FormData): Promise<ContentResult> {
  try {
    const actor = await requirePermission('settings:write')
    const dict = dictionaries[lang]
    if (!dict) throw new Error('Unknown language.')
    const original = dictionaries.en

    const before = await getSiteContentFresh()
    const text: Record<string, string> = {}
    // Other languages' overrides are untouched.
    for (const [k, v] of Object.entries(before.text)) if (!k.startsWith(`${lang}:`)) text[k] = v

    let changed = 0
    for (const key of Object.keys(original)) {
      const raw = formData.get(`t:${key}`)
      if (typeof raw !== 'string') continue
      const value = raw.replace(/\r\n/g, '\n').trim()
      if (value.length > MAX_TEXT) throw new Error(`“${key}” is too long: keep each piece of text under ${MAX_TEXT} characters.`)
      const built = (dict[key] ?? original[key]).trim()
      if (value && value !== built) {
        text[`${lang}:${key}`] = value
        changed += 1
      }
    }

    await save({ ...before, text })
    await logAudit({
      actor,
      action: 'content.text_saved',
      entityType: 'Setting',
      entityId: SITE_CONTENT_KEY,
      before: { language: lang, count: Object.keys(before.text).filter((k) => k.startsWith(`${lang}:`)).length },
      after: { language: lang, count: changed },
    })
    return { ok: true, message: changed === 0 ? 'Saved: every piece of text is back to the original.' : `Saved ${changed} change${changed === 1 ? '' : 's'}. They are live now.` }
  } catch (error) {
    return fail(error, 'Could not save the wording.')
  }
}
