/**
 * The photography shared by the four one-bedroom apartments (rooms 2, 3, 5
 * and 6 at Tantra Hill, which are the same layout). Bedroom first: it is the
 * cover.
 *
 * This list is only what the seed and prisma/sql/002_room_photo_sets.sql write
 * INTO the database. The site itself always reads each room's photos from its
 * database row, so a photo added, removed or reordered in the admin shows up
 * straight away. (An earlier version forced this list over the row at read
 * time, which made admin changes to these four rooms invisible.)
 */
export const ONE_BED_PHOTOS: string[] = [
  '/images/room-2/room-2-bedroom.jpg',
  '/images/room-2/room-2-bedroom-2.jpg',
  '/images/room-2/room-2-living-room.jpg',
  '/images/room-2/room-2-tv-wall.jpg',
  '/images/room-2/room-2-kitchen-dining.jpg',
  '/images/room-2/room-2-kitchen.jpg',
  '/images/room-2/room-2-dining.jpg',
  '/images/room-2/room-2-bathroom.jpg',
]
