import { formatInTimeZone } from "date-fns-tz";
import { de, enUS } from "date-fns/locale";
import type { Locale } from "date-fns";

export function dateLocale(locale: string): Locale {
  return locale === "de" ? de : enUS;
}

export function fmtDateTime(iso: string, tz: string, locale: string): string {
  const pattern = locale === "de" ? "dd.MM.yyyy, HH:mm" : "MMM d, yyyy, HH:mm";
  return formatInTimeZone(new Date(iso), tz, pattern, { locale: dateLocale(locale) });
}

export function fmtDate(iso: string, tz: string, locale: string): string {
  const pattern = locale === "de" ? "dd.MM.yyyy" : "MMM d, yyyy";
  return formatInTimeZone(new Date(iso), tz, pattern, { locale: dateLocale(locale) });
}

export function fmtTime(iso: string, tz: string, locale: string): string {
  return formatInTimeZone(new Date(iso), tz, "HH:mm", { locale: dateLocale(locale) });
}

export function fmtWeekdayDateTime(iso: string, tz: string, locale: string): string {
  const pattern = locale === "de" ? "EEEE, dd.MM.yyyy, HH:mm zzz" : "EEEE, MMM d, yyyy, HH:mm zzz";
  return formatInTimeZone(new Date(iso), tz, pattern, { locale: dateLocale(locale) });
}

// Kalendertag eines Zeitpunkts in der Nutzer-Zeitzone (bestimmt, in welcher
// Kalenderzelle ein Start landet)
export function dayKey(iso: string, tz: string): string {
  return formatInTimeZone(new Date(iso), tz, "yyyy-MM-dd");
}

export function fmtMonthYear(iso: string, tz: string, locale: string): string {
  return formatInTimeZone(new Date(iso), tz, "MMMM yyyy", { locale: dateLocale(locale) });
}

// LL2-Platzhalter-Termine (z.B. "NET 31.07." = irgendwann im Juli) erkennen:
// alles ungenauer als tagesgenau gilt als unbestimmt
const PRECISE = new Set(["Second", "Minute", "Hour", "Day"]);
export function isVaguePrecision(precision: string | null): boolean {
  return precision !== null && !PRECISE.has(precision);
}

export function isValidTimeZone(tz: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}
