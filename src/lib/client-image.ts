/**
 * Preparing a photo in the browser before it is uploaded.
 *
 * A phone photo is 3 to 8 MB and 4000+ pixels across; the website never shows
 * one wider than about 2000, and a serverless function will not accept a
 * request much over 4 MB. Re-drawing on a canvas also drops the EXIF block,
 * which on a phone photo includes the GPS position it was taken at.
 */

const MAX_EDGE = 2000
const QUALITY = 0.85

export async function shrinkPhoto(file: File): Promise<Blob> {
  // imageOrientation applies the phone's rotation flag before drawing, so a
  // portrait photo does not arrive on its side.
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  try {
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height))
    const width = Math.round(bitmap.width * scale)
    const height = Math.round(bitmap.height * scale)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('This browser cannot prepare photos.')
    ctx.drawImage(bitmap, 0, 0, width, height)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', QUALITY))
    if (!blob) throw new Error('Could not prepare that photo.')
    return blob
  } finally {
    bitmap.close()
  }
}
