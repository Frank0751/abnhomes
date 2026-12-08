/**
 * Photography that ships with the repo, keyed by room code at Tantra Hill.
 *
 * Room photos live in database rows, and rows drift: the production rows
 * still pointed at placeholder files that later commits replaced, which is
 * how a search card ended up serving a 404. This map is the source of truth
 * for what each room shows — the same list prisma/seed.ts plants. Units whose
 * code is not mapped keep whatever their row holds, which leaves the
 * admin-console upload path (Supabase Storage) working for future photos.
 */
export const ONE_BED_PHOTOS: string[] = [
  '/images/room-2/room-2-bedroom.jpg',
  '/images/room-2/room-2-bedroom-2.jpg',
  '/images/room-2/room-2-living-room.jpg',
  '/images/room-2/room-2-kitchen-dining.jpg',
  '/images/room-2/room-2-kitchen.jpg',
  '/images/room-2/room-2-dining.jpg',
  '/images/room-2/room-2-bathroom.jpg',
]

const PHOTO_SETS: Record<string, readonly string[]> = {
  '2': ONE_BED_PHOTOS,
  '3': ONE_BED_PHOTOS,
  '5': ONE_BED_PHOTOS,
  '6': ONE_BED_PHOTOS,
}

export function photosForUnit(code: string, dbImages: readonly string[]): string[] {
  return [...(PHOTO_SETS[code] ?? dbImages)]
}
