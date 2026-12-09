import { BookingHero } from "@/components/site/booking-hero";
import { StayRooms } from "@/components/site/stay-rooms";
import { DEFAULT_SLIDES, getSiteContent } from "@/lib/site-content";

/**
 * The homepage is a booking funnel and nothing else: search first, rooms
 * with photos second, a human on WhatsApp third. Everything longer — the
 * story, the amenities, the gallery — lives on its own page.
 */
// Built ahead and refreshed every five minutes, and at once when a room,
// rate or photo is changed in the admin. A visit never waits on the database.
export const revalidate = 300;

export default async function Home() {
  const content = await getSiteContent();
  return (
    <main className="relative min-h-screen bg-[#f5f7f5]">
      <BookingHero slides={content.slides ?? DEFAULT_SLIDES} />
      <StayRooms />
    </main>
  );
}
