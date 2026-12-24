/** Pure helpers for exchange trading sessions: regular hours, holidays and half days. */

export type Session = {
  id: string;
  city: string;
  exchange: string;
  tz: string;
  open: string; // HH:MM local
  close: string; // HH:MM local
  closed?: readonly string[]; // YYYY-MM-DD holidays
  half?: Readonly<Record<string, string>>; // YYYY-MM-DD -> early close HH:MM
  coversUntil?: string; // last date the holiday list was checked for
};

export type SessionStatus = {
  open: boolean;
  localTime: string; // HH:MM in the exchange's time zone
  minutesToChange: number; // until it opens or closes
  holiday: boolean; // today is a listed holiday
  earlyClose: boolean; // today closes early
  holidaysChecked: boolean; // false once the list runs out
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function localParts(date: Date, tz: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const day = `${get("year")}-${get("month")}-${get("day")}`;
  return { date: day, weekday: WEEKDAYS.indexOf(get("weekday")), hour: Number(get("hour")), minute: Number(get("minute")) };
}

function shiftDate(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function isTradingDay(session: Session, date: string): boolean {
  const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
  return weekday >= 1 && weekday <= 5 && !session.closed?.includes(date);
}

export function sessionStatus(session: Session, now: Date = new Date()): SessionStatus {
  const { date, hour, minute } = localParts(now, session.tz);
  const current = hour * 60 + minute;
  const open = toMinutes(session.open);
  const early = session.half?.[date];
  const close = toMinutes(early ?? session.close);
  const trading = isTradingDay(session, date);
  const isOpen = trading && current >= open && current < close;

  let minutesToChange: number;
  if (isOpen) {
    minutesToChange = close - current;
  } else {
    // Days until the next opening.
    let days = 0;
    if (!(trading && current < open)) {
      do days += 1;
      while (!isTradingDay(session, shiftDate(date, days)));
    }
    minutesToChange = days * 1440 + open - current;
  }

  const localTime = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  return {
    open: isOpen,
    localTime,
    minutesToChange,
    holiday: session.closed?.includes(date) ?? false,
    earlyClose: trading && early !== undefined,
    holidaysChecked: session.coversUntil === undefined || date <= session.coversUntil,
  };
}

export function formatDuration(minutes: number): string {
  const d = Math.floor(minutes / 1440);
  const h = Math.floor((minutes % 1440) / 60);
  const m = minutes % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}
