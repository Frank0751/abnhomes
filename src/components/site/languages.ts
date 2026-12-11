/**
 * The languages the public site offers.
 *
 * In its own file, with no "use client", because both sides need it: the
 * language switcher in the browser and the admin's wording editor on the
 * server. A server page that reads a value out of a "use client" file gets a
 * stand-in, not the value, and crashes.
 */

export type Language = "en" | "fr" | "es" | "ar" | "de" | "zh";

export const LANGUAGES: { code: Language; label: string; dir: "ltr" | "rtl" }[] = [
  { code: "en", label: "English", dir: "ltr" },
  { code: "fr", label: "Français", dir: "ltr" },
  { code: "es", label: "Español", dir: "ltr" },
  { code: "ar", label: "العربية", dir: "rtl" },
  { code: "de", label: "Deutsch", dir: "ltr" },
  { code: "zh", label: "中文", dir: "ltr" },
];
