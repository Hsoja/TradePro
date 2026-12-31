import { describe, expect, it } from "vitest";
import { BANKS, CALENDAR, MACRO, NEWS, TODAY } from "../src/data/daily";
import { CONCEPTS } from "../src/data/concepts";
import { TICKER_RE, inRange, isExpired, nextEvent, partitionNews, summaryIsCurrent, torontoParts } from "../src/lib/daily";

const at = (iso: string) => new Date(iso);

describe("fechas de la página diaria", () => {
  it("usa el día y la hora de Toronto", () => {
    expect(torontoParts(at("2026-12-23T02:00:00Z"))).toEqual({ day: "2026-12-22", time: "21:00" });
  });
  it("el resumen vence al cierre del siguiente día hábil", () => {
    expect(summaryIsCurrent("2026-12-22", at("2026-12-23T12:00:00-05:00"))).toBe(true);
    expect(summaryIsCurrent("2026-12-22", at("2026-12-23T16:01:00-05:00"))).toBe(false);
    expect(summaryIsCurrent("2026-12-18", at("2026-12-20T12:00:00-05:00"))).toBe(true);
    expect(summaryIsCurrent("2026-12-22", at("2026-12-21T12:00:00-05:00"))).toBe(false);
  });
  it("separa hoy, mañana y esta semana", () => {
    expect(inRange("2026-12-23", "2026-12-22", "hoy")).toBe(false);
    expect(inRange("2026-12-23", "2026-12-22", "manana")).toBe(true);
    expect(inRange("2026-12-28", "2026-12-22", "semana")).toBe(true);
    expect(inRange("2026-12-29", "2026-12-22", "semana")).toBe(false);
  });
  it("elige el evento importante que falta y ninguno cuando ya pasaron", () => {
    // Ejemplos fijos: la prueba no depende de los datos del día.
    const events = [
      { date: "2026-12-23", time: "07:00", importance: "media" as const },
      { date: "2026-12-23", time: "08:30", importance: "alta" as const },
    ];
    expect(nextEvent(events, at("2026-12-22T19:00:00-05:00"))?.importance).toBe("alta");
    expect(nextEvent(events, at("2027-01-05T12:00:00-05:00"))).toBeUndefined();
  });
  it("marca datos vencidos", () => {
    expect(isExpired("2026-12-24", at("2026-12-24T12:00:00-05:00"))).toBe(false);
    expect(isExpired("2026-12-24", at("2026-12-25T12:00:00-05:00"))).toBe(true);
  });
  it("partitionNews nunca repite un elemento entre hero y rest", () => {
    const items = Array.from({ length: 12 }, (_, i) => ({ id: i }));
    const { hero, rest } = partitionNews(items, 3, 10);
    expect(hero).toEqual([{ id: 0 }, { id: 1 }, { id: 2 }]);
    expect(rest).toEqual(items.slice(3, 10));
    const vistos = new Set([...hero, ...rest]);
    expect(vistos.size).toBe(hero.length + rest.length);
  });
  it("partitionNews rechaza un hero más grande que el total", () => {
    expect(() => partitionNews([1, 2, 3], 5, 3)).toThrow();
  });
});

describe("contenido", () => {
  it("cada dato tiene fuente https", () => {
    const urls = [TODAY.what.source, TODAY.why.source, ...CALENDAR.map((e) => e.source), ...BANKS.map((b) => b.source), ...MACRO.map((m) => m.source), ...NEWS.map((n) => n.source)];
    for (const s of urls) expect(s.url.startsWith("https://")).toBe(true);
  });
  it("máximo 10 noticias y conceptos de máximo 4 frases", () => {
    expect(NEWS.length).toBeLessThanOrEqual(10);
    for (const c of CONCEPTS) expect(c.text.split(/(?<=\.)\s+/).length).toBeLessThanOrEqual(4);
  });
  it("valida tickers de la lista local", () => {
    expect(TICKER_RE.test("BRK.B")).toBe(true);
    for (const bad of ["", "<IMG>", "A B", "ABCDEFGHIJK"]) expect(TICKER_RE.test(bad)).toBe(false);
  });
});

describe("portada", () => {
  it("mantiene el orden de los 11 pilares y no usa el medidor de señales", async () => {
    const fs = await import("node:fs");
    const page = fs.readFileSync("src/pages/index.astro", "utf8");
    const marks = ["<SessionBoard", ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<Pillar n={${n}}`), 'id="pilar-10"', "<Pillar n={11}"];
    const positions = marks.map((mark) => page.indexOf(mark));
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    expect(page).not.toContain("technicalAnalysis");
  });
  it("el hero y el Pilar 8 reparten las NEWS reales sin repetir ninguna", () => {
    const { hero, rest } = partitionNews(NEWS, 3, 10);
    const vistos = new Set([...hero, ...rest]);
    expect(vistos.size).toBe(hero.length + rest.length);
  });
  it("la portada arma hero y Pilar 8 con partitionNews, no con .slice directo", async () => {
    const fs = await import("node:fs");
    const page = fs.readFileSync("src/pages/index.astro", "utf8");
    expect(page).toContain("partitionNews");
    expect(page).not.toMatch(/NEWS\.slice\(/);
  });
});
