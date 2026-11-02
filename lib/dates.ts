const PARIS = "Europe/Paris";

export function jourUtc(value: Date | string) {
  if (typeof value === "string") {
    const [y, m, d] = value.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d));
  }
  return new Date(Date.UTC(value.getFullYear(), value.getMonth(), value.getDate()));
}

export function ymdInZone(date: Date, timeZone = PARIS) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function tzOffsetMs(timeZone: string, date: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(date);
  const map = Object.fromEntries(parts.filter((p) => p.type !== "literal").map((p) => [p.type, p.value]));
  const asUtc = Date.UTC(
    Number(map.year),
    Number(map.month) - 1,
    Number(map.day),
    Number(map.hour),
    Number(map.minute),
    Number(map.second),
  );
  return asUtc - date.getTime();
}

export function zonedLocalToUtc(isoLocal: string, timeZone = PARIS) {
  const naive = new Date(`${isoLocal}Z`);
  const instant = new Date(naive.getTime() - tzOffsetMs(timeZone, naive));
  return new Date(naive.getTime() - tzOffsetMs(timeZone, instant));
}

export function jourParisUtc(date = new Date()) {
  const [y, m, d] = ymdInZone(date).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function startOfParisDay(date = new Date()) {
  return zonedLocalToUtc(`${ymdInZone(date)}T00:00:00`);
}

export function startOfParisMonth(date = new Date()) {
  const [y, m] = ymdInZone(date).split("-").map(Number);
  const month = String(m).padStart(2, "0");
  return zonedLocalToUtc(`${y}-${month}-01T00:00:00`);
}

export function addCalendarMonths(date: Date, amount: number) {
  const [y, m] = ymdInZone(date).split("-").map(Number);
  const index = y * 12 + (m - 1) + amount;
  const year = Math.floor(index / 12);
  const month = String((index % 12) + 1).padStart(2, "0");
  return zonedLocalToUtc(`${year}-${month}-01T00:00:00`);
}

export function heureParis(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: PARIS,
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  return Number(parts.find((p) => p.type === "hour")?.value ?? 0);
}

export function heureMinuteParis(date: Date) {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: PARIS,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

/**
 * Accepte une date locale Paris (`2026-11-03T08:00`) ou une date ISO complète
 * (avec Z / offset). Les dates locales sont converties en instant UTC en
 * appliquant le fuseau Europe/Paris, jamais celui du serveur.
 */
export function parseDateHeureParis(value: string) {
  if (/[zZ]$|[+-]\d{2}:\d{2}$/.test(value)) {
    return new Date(value);
  }
  const normalized = value.length === 16 ? `${value}:00` : value;
  return zonedLocalToUtc(normalized);
}

export function formatDateLongue(date: Date) {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: PARIS,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

export function formatDateCourte(date: Date) {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: PARIS,
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

export function formatHeure(date: Date) {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: PARIS,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

export function formatJour(date: Date) {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: PARIS,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);
}

export function formatJourNum(date: Date) {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: PARIS,
    day: "numeric",
  }).format(date);
}

export function formatMoisCourt(date: Date) {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: PARIS,
    month: "short",
  }).format(date);
}

export function formatJourMoisCourt(date: Date) {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: PARIS,
    day: "numeric",
    month: "short",
  }).format(date);
}
