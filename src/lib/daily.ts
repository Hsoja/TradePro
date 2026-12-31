/** Reglas de fechas de la página diaria. Todo en hora de Toronto, sin pedir nada a internet. */
export const TORONTO = "America/Toronto";

export function torontoParts(now: Date): { day: string; time: string } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: TORONTO, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return { day: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

export function addDays(day: string, n: number): string {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + n);
  return date.toISOString().slice(0, 10);
}

/** El resumen de un día vale hasta el cierre (16:00) del siguiente día de lunes a viernes. */
export function summaryIsCurrent(summaryDay: string, now: Date): boolean {
  const { day, time } = torontoParts(now);
  let next = addDays(summaryDay, 1);
  while ([0, 6].includes(new Date(`${next}T12:00:00Z`).getUTCDay())) next = addDays(next, 1);
  return day >= summaryDay && (day < next || (day === next && time < "16:00"));
}

export type Range = "hoy" | "manana" | "semana";

export function inRange(eventDay: string, today: string, range: Range): boolean {
  if (range === "hoy") return eventDay === today;
  if (range === "manana") return eventDay === addDays(today, 1);
  return eventDay >= today && eventDay <= addDays(today, 6);
}

export type Upcoming = { date: string; time: string; importance: "alta" | "media" | "baja" };

const WEIGHT = { alta: 0, media: 1, baja: 2 } as const;

/** El evento más importante que falta: primero el día más cercano, luego la importancia y la hora. */
export function nextEvent<T extends Upcoming>(events: T[], now: Date): T | undefined {
  const { day, time } = torontoParts(now);
  return events
    .filter((e) => e.date > day || (e.date === day && e.time > time))
    .sort((a, b) => a.date.localeCompare(b.date) || WEIGHT[a.importance] - WEIGHT[b.importance] || a.time.localeCompare(b.time))[0];
}

export const isExpired = (expires: string, now: Date) => torontoParts(now).day > expires;

/**
 * Separa una lista en el bloque destacado (`hero`) y el resto a mostrar (`rest`),
 * sin repetir ningún elemento entre los dos. `totalCount` no es redundante con
 * `heroCount`: limita cuántos elementos en total se muestran entre ambos bloques
 * (hoy 10), aunque la lista de origen crezca más allá de eso.
 */
export function partitionNews<T>(items: T[], heroCount: number, totalCount: number): { hero: T[]; rest: T[] } {
  if (heroCount > totalCount) throw new Error(`heroCount (${heroCount}) no puede ser mayor que totalCount (${totalCount})`);
  return { hero: items.slice(0, heroCount), rest: items.slice(heroCount, totalCount) };
}

export const dayLabel = (day: string) =>
  new Intl.DateTimeFormat("es", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(new Date(`${day}T12:00:00Z`));

export const TICKER_RE = /^[A-Z0-9][A-Z0-9.\-]{0,9}$/;
