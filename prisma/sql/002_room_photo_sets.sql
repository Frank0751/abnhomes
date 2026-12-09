-- 002_room_photo_sets.sql
--
-- Points the four one-bedroom rooms at Tantra Hill to the real photography
-- set that now ships in public/images/room-2..6. Room photos live in the
-- database, not in code, so a deploy alone cannot change them: run this once
-- against the production database after deploying the photography commit.
--
-- Scoped tightly: only rooms 2, 3, 5 and 6 of the Tantra Hill property are
-- touched — bookings, rates, calendars and every other property stay as they
-- are. Safe to re-run (it is a plain assignment, not an append).
--
-- Usage: psql "$DATABASE_URL" -f prisma/sql/002_room_photo_sets.sql

UPDATE "Unit"
SET images = ARRAY[
  '/images/room-2/room-2-bedroom.jpg',
  '/images/room-2/room-2-bedroom-2.jpg',
  '/images/room-2/room-2-living-room.jpg',
  '/images/room-2/room-2-tv-wall.jpg',
  '/images/room-2/room-2-kitchen-dining.jpg',
  '/images/room-2/room-2-kitchen.jpg',
  '/images/room-2/room-2-dining.jpg',
  '/images/room-2/room-2-bathroom.jpg'
]
WHERE "propertyId" = (SELECT id FROM "Property" WHERE slug = 'tantra-hill')
  AND code IN ('2', '3', '5', '6')
  AND type = 'ONE_BED';
