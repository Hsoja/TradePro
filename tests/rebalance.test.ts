import { describe, expect, it } from "vitest";
import { rebalance } from "../src/lib/rebalance";
import { PORTFOLIO_ASSETS } from "../src/data/portfolio";

const example = PORTFOLIO_ASSETS.map((a) => ({ symbol: a.symbol, current: a.current, targetPct: a.target }));

describe("rebalance", () => {
  it("handles the preloaded example", () => {
    const r = rebalance(example);
    if (!r.ok) throw new Error(r.error);
    expect(r.totalCents).toBe(24863000);
    expect(r.alert).toBe(true);
    expect(r.totalDriftPct).toBeCloseTo(8.38, 1);
    expect(r.rows.reduce((s, x) => s + x.tradeCents, 0)).toBe(0);
    expect(r.rows[0]).toMatchObject({ symbol: "VOO", action: "vender" });
    expect(r.rows[1].action).toBe("comprar");
  });

  it("does not alert when the portfolio is on target", () => {
    const r = rebalance([{ symbol: "A", current: 50, targetPct: 50 }, { symbol: "B", current: 50, targetPct: 50 }]);
    expect(r).toMatchObject({ ok: true, alert: false, totalDriftPct: 0 });
  });

  it("keeps trades summing to zero with awkward rounding", () => {
    const r = rebalance([{ symbol: "A", current: 0.01, targetPct: 33.33 }, { symbol: "B", current: 0.02, targetPct: 33.33 }, { symbol: "C", current: 0.04, targetPct: 33.34 }]);
    if (!r.ok) throw new Error(r.error);
    expect(r.rows.reduce((s, x) => s + x.tradeCents, 0)).toBe(0);
  });

  it("rejects bad input instead of guessing", () => {
    const base = [{ symbol: "A", current: 10, targetPct: 50 }, { symbol: "B", current: 10, targetPct: 50 }];
    for (const bad of ["", "abc", -1, NaN, Infinity, 1e300]) {
      expect(rebalance([{ ...base[0], current: bad }, base[1]]).ok).toBe(false);
    }
    expect(rebalance([{ ...base[0], targetPct: 60 }, base[1]])).toMatchObject({ ok: false });
    expect(rebalance([{ ...base[0], current: 0 }, { ...base[1], current: 0 }])).toMatchObject({ ok: false });
  });
});
