"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { CalendarDays, MapPin, Search, ShieldCheck, Sparkles, Wallet } from "lucide-react";
import { COMPANY } from "@/lib/abn-data";
import { useI18n } from "./i18n";

/**
 * Booking-first hero.
 *
 * The cinematic film, the wordmark reveal and the ambient field stay — they
 * are the brand — but the first thing a visitor can act on is the search
 * card: dates in, live availability out. Everything else on the page sits
 * below what a guest came here to do.
 */

function iso(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function addDays(date: Date, days: number) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

/**
 * The landing slideshow: the front of the building first, then the spaces
 * a guest actually books. Crossfades every six seconds; the Ken Burns
 * drift lives on the frame so the whole stack moves as one photograph.
 */
const SLIDES = [
  {
    src: "/images/slideshow/slide-1.jpg",
    alt: "ABN Apartments at 8 Asiko Street, Tantra Hill, Accra",
  },
  ...[2, 3, 4, 5, 6, 7, 8].map((n) => ({
    src: `/images/slideshow/slide-${n}.jpg`,
    alt: "Inside ABN Apartments, Tantra Hill, Accra",
  })),
];

export function BookingHero() {
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { t } = useI18n();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });

  const bgScale = useTransform(scrollYProgress, [0, 1], [1, 1.12]);
  const bgOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.25]);

  // Rotate the slideshow; six seconds per photograph.
  const [slide, setSlide] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setSlide((s) => (s + 1) % SLIDES.length), 6000);
    return () => clearInterval(id);
  }, []);

  const now = new Date();
  const [checkIn, setCheckIn] = useState(iso(now));
  const [checkOut, setCheckOut] = useState(iso(addDays(now, 2)));
  const [guests, setGuests] = useState(2);
  const [error, setError] = useState<string | null>(null);

  function search(ci: string, co: string, g: number) {
    const a = new Date(ci);
    const b = new Date(co);
    if (!ci || !co || b <= a) {
      setError(t("booking.errorDates"));
      return;
    }
    setError(null);
    router.push(`/book?checkIn=${ci}&checkOut=${co}&guests=${g}`);
  }

  function onCheckIn(value: string) {
    setCheckIn(value);
    if (value && new Date(checkOut) <= new Date(value)) {
      // Standard rate plan asks for two nights; start there.
      setCheckOut(iso(addDays(new Date(value), 2)));
    }
  }

  const letters = "ABN HOMES".split("");

  return (
    <section
      id="home"
      ref={ref}
      // The fixed height is a DESKTOP affordance: it stops a tall monitor
      // leaving the hero floating in dead space. Keyed on height alone it also
      // matched a phone — a 375x812 handset is "tall" — which pinned the hero
      // to 812px while the stacked content needed more, so the last line ran
      // underneath the marquee strip anchored at bottom-0. Requiring width too
      // lets a phone keep min-h and grow, which is what it needed all along.
      className="relative flex min-h-[100svh] w-full flex-col overflow-hidden bg-[#0c1a16] [@media(min-height:760px)_and_(min-width:768px)]:h-[100svh]"
    >
      {/* The building and its rooms, crossfading, with a slow Ken Burns drift */}
      <motion.div style={{ scale: bgScale, opacity: bgOpacity }} className="absolute inset-0">
        {SLIDES.map((s, i) => (
          <motion.div
            key={s.src}
            initial={false}
            animate={{ opacity: i === slide ? 1 : 0 }}
            transition={{ duration: 1.4, ease: "easeInOut" }}
            className="absolute inset-0"
          >
            <Image
              src={s.src}
              alt={s.alt}
              fill
              priority={i === 0}
              quality={90}
              sizes="100vw"
              // Keeps the terraces and upper floors in frame when a wide screen
              // crops a tall photo to a band.
              className="object-cover object-[50%_32%]"
            />
          </motion.div>
        ))}
        {/* Lighter than the tint the old film needed: the building is the point,
            so it has to read. Dark enough still for white type to hold. */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#0c1a16]/70 via-[#0c1a16]/35 to-[#0c1a16]/90" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(12,26,22,0.4)_100%)]" />
      </motion.div>

      <ParticleField />

      {/* Main content: wordmark, then the search card front and centre */}
      <div className="relative z-30 flex flex-1 flex-col items-center justify-center px-5 sm:px-6 pt-24 pb-32 text-center">
        {/* Animated ABN HOMES wordmark (brand animation preserved, quickened) */}
        <h1
          className="relative font-serif text-white text-[13vw] md:text-[10vw] lg:text-[6.5rem] xl:text-[8rem] leading-[0.95] tracking-[-0.04em] font-bold whitespace-nowrap"
          style={{ perspective: "800px" }}
          dir="ltr"
          aria-label="ABN HOMES"
        >
          <span className="inline-flex flex-wrap justify-center">
            {letters.map((letter, i) => (
              <motion.span
                key={i}
                initial={{ opacity: 0, y: "60%", rotateX: -90 }}
                animate={{ opacity: 1, y: "0%", rotateX: 0 }}
                transition={{
                  delay: 0.45 + i * 0.075,
                  duration: 0.8,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="inline-block"
                style={{ transformOrigin: "bottom center" }}
              >
                {letter === " " ? "\u00A0" : letter}
              </motion.span>
            ))}
          </span>
          <motion.span
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.4, duration: 0.6 }}
            className="absolute inset-0 pointer-events-none"
          >
            <span className="inline-flex flex-wrap justify-center">
              {letters.map((letter, i) => (
                <span
                  key={i}
                  className="inline-block text-transparent animate-shimmer bg-clip-text"
                  style={{
                    backgroundSize: "200% 100%",
                    WebkitTextFillColor: "transparent",
                    backgroundImage:
                      "linear-gradient(90deg, transparent 0%, rgba(31, 211, 154,0.85) 50%, transparent 100%)",
                    backgroundClip: "text",
                    animation: `shimmer 3.5s ease-in-out ${1.5 + i * 0.1}s infinite`,
                  }}
                >
                  {letter === " " ? "\u00A0" : letter}
                </span>
              ))}
            </span>
          </motion.span>
        </h1>

        {/* One-line promise, then straight to business */}
        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.0, duration: 0.8 }}
          className="mt-4 font-display text-lg md:text-2xl text-white/90 tracking-wide"
        >
          {t("booking.promise")}
        </motion.p>

        {/* The booking card */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.15, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="mt-8 w-full max-w-3xl"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              search(checkIn, checkOut, guests);
            }}
            className="rounded-sm bg-[#f5f7f5] p-4 sm:p-5 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.7)] text-left"
          >
            <p className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#0c1a16]/70">
              <CalendarDays className="size-3.5 text-[#00a878]" />
              {t("booking.checkAvailability")}
            </p>

            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
              <div className="space-y-1">
                <label htmlFor="hero-check-in" className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0c1a16]/60">
                  {t("booking.arrive")}
                </label>
                <input
                  id="hero-check-in"
                  type="date"
                  value={checkIn}
                  min={iso(now)}
                  onChange={(e) => onCheckIn(e.target.value)}
                  className="w-full rounded-sm border border-black/15 bg-white px-3 py-2.5 text-sm text-[#0c1a16] outline-none focus:border-[#00a878] focus:ring-2 focus:ring-[#00a878]/25"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="hero-check-out" className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0c1a16]/60">
                  {t("booking.leave")}
                </label>
                <input
                  id="hero-check-out"
                  type="date"
                  value={checkOut}
                  min={iso(addDays(now, 1))}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="w-full rounded-sm border border-black/15 bg-white px-3 py-2.5 text-sm text-[#0c1a16] outline-none focus:border-[#00a878] focus:ring-2 focus:ring-[#00a878]/25"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="hero-guests" className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0c1a16]/60">
                  {t("booking.guests")}
                </label>
                <select
                  id="hero-guests"
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                  className="w-full sm:w-24 rounded-sm border border-black/15 bg-white px-3 py-2.5 text-sm text-[#0c1a16] outline-none focus:border-[#00a878] focus:ring-2 focus:ring-[#00a878]/25"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? t("booking.guestWord") : t("booking.guestsWord")}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="group relative h-[42px] w-full sm:w-auto overflow-hidden rounded-sm bg-[#00a878] px-6 text-[#f5f7f5] font-semibold tracking-wide text-sm uppercase transition-all duration-300 hover:shadow-[0_16px_40px_-12px_rgba(0,168,120,0.9)]"
              >
                <span className="relative z-10 inline-flex items-center gap-2">
                  <Search className="size-4" />
                  {t("cta.check")}
                </span>
                <span className="absolute inset-0 bg-[#1fd39a] translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
              </button>
            </div>

            {error && (
              <p className="mt-3 rounded-sm border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                {error}
              </p>
            )}

            {/* Quick stays — one tap fills the card */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-[#0c1a16]/50">
                <Sparkles className="size-3 text-[#00a878]" />
                {t("booking.quickStay")}
              </span>
              {[
                { key: "booking.chip2Nights", ci: now, co: addDays(now, 2) },
                { key: "booking.chipWeekend", ci: upcomingSaturday(now), co: upcomingMonday(now) },
                { key: "booking.chipWeek", ci: now, co: addDays(now, 7) },
              ].map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => {
                    setCheckIn(iso(chip.ci));
                    setCheckOut(iso(chip.co));
                    setError(null);
                  }}
                  className="rounded-full border border-black/12 bg-white px-3 py-1 text-xs text-[#0c1a16]/75 transition-colors hover:border-[#00a878] hover:text-[#00a878]"
                >
                  {t(chip.key)}
                </button>
              ))}
            </div>
          </form>

          {/* Reassurance strip */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11px] tracking-[0.14em] uppercase text-white/60">
            <span className="inline-flex items-center gap-1.5">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#1fd39a] opacity-75" />
                <span className="relative inline-flex size-1.5 rounded-full bg-[#1fd39a]" />
              </span>
              {t("booking.liveAvailability")}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Wallet className="size-3.5 text-[#00a878]" />
              {t("booking.noPlatformFee")}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-[#00a878]" />
              {t("booking.confirmedByTeam")}
            </span>
          </div>
        </motion.div>

        {/* Location line */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.6, duration: 0.8 }}
          className="mt-7 flex items-center gap-2 text-white/55 text-[11px] tracking-[0.2em]"
        >
          <MapPin className="h-3.5 w-3.5 text-[#00a878] shrink-0" />
          <span>8 Asiko Street, Tantra Hill, Accra, Ghana</span>
        </motion.div>

        {/* Secondary path: looking to rent long-term, or to buy */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.8, duration: 0.8 }}
          className="mt-3 text-xs text-white/45"
        >
          {t("booking.yearlyOrBuy")}{" "}
          <a
            href={`${COMPANY.whatsapp}?text=${encodeURIComponent(
              "Hello ABN Homes, I am interested in a yearly tenancy or buying a property.",
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 decoration-[#00a878]/60 hover:text-white/70 transition-colors"
          >
            {t("booking.whatsappUs")}
          </a>
        </motion.div>
      </div>

      {/* Bottom marquee strip */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 2.0, duration: 0.8 }}
        className="absolute bottom-0 left-0 right-0 z-20 border-t border-white/10 bg-[#0c1a16]/60 backdrop-blur-sm overflow-hidden"
      >
        <div className="flex whitespace-nowrap animate-marquee py-3">
          {Array.from({ length: 2 }).map((_, set) => (
            <div key={set} className="flex items-center gap-10 px-5 shrink-0">
              {[
                "marquee.furnished",
                "marquee.tantra",
                "marquee.wifi",
                "marquee.parking",
                "marquee.kitchens",
                "marquee.ac",
                "marquee.balcony",
                "marquee.tvs",
                "marquee.longStay",
                "marquee.rooftop",
                "marquee.security",
              ].map((item, i) => (
                <span key={`${set}-${i}`} className="flex items-center gap-3 text-xs tracking-[0.2em] text-white/55 uppercase">
                  <span className="w-1 h-1 rounded-full bg-[#00a878]" />
                  {t(item)}
                </span>
              ))}
            </div>
          ))}
        </div>
      </motion.div>
    </section>
  );
}

/** The Saturday of the current week (moves to next Saturday from Thursday). */
function upcomingSaturday(now: Date) {
  const d = addDays(now, 1);
  while (d.getDay() !== 6) d.setDate(d.getDate() + 1);
  return d;
}

/** The Monday after the upcoming Saturday. */
function upcomingMonday(now: Date) {
  const sat = upcomingSaturday(now);
  return addDays(sat, 2);
}

/** Floating teal particle field for ambient depth */
function ParticleField() {
  const particles = Array.from({ length: 28 }).map((_, i) => ({
    size: 1 + ((i * 7) % 3),
    left: (i * 37) % 100,
    top: (i * 53) % 100,
    delay: (i * 11) % 60 / 10,
    duration: 6 + ((i * 13) % 80) / 10,
    xShift: ((i * 17) % 20) - 10,
  }));

  return (
    <div className="absolute inset-0 z-10 pointer-events-none overflow-hidden">
      {particles.map((p, i) => (
        <motion.span
          key={i}
          initial={{ opacity: 0 }}
          animate={{
            opacity: [0, 0.5, 0],
            y: [0, -40, -80],
            x: [0, p.xShift],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute rounded-full bg-[#00a878]"
          style={{
            width: `${p.size}px`,
            height: `${p.size}px`,
            left: `${p.left}%`,
            top: `${p.top}%`,
            boxShadow: "0 0 6px rgba(0, 168, 120,0.6)",
          }}
        />
      ))}
    </div>
  );
}
