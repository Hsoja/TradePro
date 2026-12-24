import { describe, expect, it } from "vitest";
import { formatDuration, sessionStatus } from "../src/lib/sessions";
import { HOLIDAYS, HOLIDAYS_COVER_UNTIL } from "../src/data/holidays";
import { SESSIONS } from "../src/data/markets";

const nyse = { id: "nyse", city: "New York", exchange: "NYSE", tz: "America/New_York", open: "09:30", close: "16:00" };

describe("sessionStatus", () => {
  it("is open during regular hours on a weekday", () => {
    // Wednesday 2026-11-04 15:00 UTC = 10:00 in New York (EST)
    const s = sessionStatus(nyse, new Date("2026-11-04T15:00:00Z"));
    expect(s.open).toBe(true);
    expect(s.localTime).toBe("10:00");
    expect(s.minutesToChange).toBe(360);
  });

  it("is closed before the open and counts down to it", () => {
    const s = sessionStatus(nyse, new Date("2026-11-04T14:00:00Z")); // 09:00 NY
    expect(s.open).toBe(false);
    expect(s.minutesToChange).toBe(30);
  });

  it("skips the weekend", () => {
    const s = sessionStatus(nyse, new Date("2026-11-06T22:00:00Z")); // Friday 17:00 NY
    expect(s.open).toBe(false);
    // Monday 09:30 is 2 days + 16h30 away
    expect(s.minutesToChange).toBe(3 * 1440 + 570 - 1020);
  });

  it("closes exactly at the closing time", () => {
    expect(sessionStatus(nyse, new Date("2026-11-04T21:00:00Z")).open).toBe(false); // 16:00 NY
  });
});

describe("holidays and half days", () => {
  const withHolidays = { ...nyse, ...HOLIDAYS.nyse, coversUntil: HOLIDAYS_COVER_UNTIL };

  it("closes early on 24 December and then waits until Monday 28", () => {
    const open = sessionStatus(withHolidays, new Date("2026-12-24T17:00:00Z")); // 12:00 NY
    expect(open).toMatchObject({ open: true, earlyClose: true, minutesToChange: 60 });
    const shut = sessionStatus(withHolidays, new Date("2026-12-24T18:00:00Z")); // 13:00 NY
    expect(shut.open).toBe(false);
    expect(shut.minutesToChange).toBe(4 * 1440 + 570 - 780);
  });

  it("stays closed on Christmas Day", () => {
    const s = sessionStatus(withHolidays, new Date("2026-12-25T16:00:00Z"));
    expect(s).toMatchObject({ open: false, holiday: true, holidaysChecked: true });
  });

  it("warns once the list runs out", () => {
    expect(sessionStatus(withHolidays, new Date("2028-01-04T16:00:00Z")).holidaysChecked).toBe(false);
  });

  it("has a well-formed weekday list for every exchange on the board", () => {
    for (const { id } of SESSIONS) {
      const { closed, half } = HOLIDAYS[id];
      for (const day of [...closed, ...Object.keys(half)]) {
        const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
        expect(weekday >= 1 && weekday <= 5, `${id} ${day}`).toBe(true);
        expect(day <= HOLIDAYS_COVER_UNTIL).toBe(true);
      }
      expect(Object.keys(half).filter((d) => closed.includes(d))).toEqual([]);
    }
  });
});

describe("formatDuration", () => {
  it.each([
    [5, "5m"],
    [65, "1h 5m"],
    [1500, "1d 1h"],
  ])("%i minutes -> %s", (m, out) => expect(formatDuration(m)).toBe(out));
});
