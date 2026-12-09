import { describe, expect, it } from "vitest";
import { NOT_VERIFIED, filingChecks, priceCheck, redFlags, riskScore, totalDebt, type Figures } from "../src/lib/checks";
import { SIMULATED } from "../src/data/simulated";

const fig = (value: number, tag = "us-gaap:X") => ({ value, periodEnd: "2025-12-31", tag, phrase: "x" });
const pair = (current: number, prior: number) => ({ current: fig(current), prior: fig(prior) });

const healthy: Figures = {
  revenue: pair(120, 100), operatingIncome: pair(36, 30), netIncome: pair(28, 24),
  operatingCashFlow: pair(35, 30), capex: pair(5, 5), epsDiluted: pair(5, 4), receivables: pair(11, 10),
  debtLongTerm: pair(40, 40), debtShortTerm: pair(5, 5),
};

describe("company analyzer rules", () => {
  it("passes the four filing checks for a healthy company", () => {
    expect(filingChecks(healthy).map((c) => c.status)).toEqual(["pasa", "pasa", "pasa", "pasa"]);
    expect(riskScore(redFlags(healthy))).toMatchObject({ score: 0, level: "ok" });
  });

  it("never treats a missing figure as zero", () => {
    const missing: Figures = { ...healthy, debtShortTerm: { current: null, prior: null }, capex: { current: null, prior: null } };
    const byId = Object.fromEntries(filingChecks(missing).map((c) => [c.id, c]));
    expect(byId.debt).toMatchObject({ status: "no-verificado", detail: NOT_VERIFIED });
    expect(byId.cash.status).toBe("no-verificado");
    expect(totalDebt(missing, "current")).toBeNull();
    expect(riskScore(redFlags(missing))).toMatchObject({ score: null, level: "unknown" });
    expect(filingChecks({}).every((c) => c.status === "no-verificado")).toBe(true);
  });

  it("applies the price rule and rejects bad input", () => {
    expect(priceCheck(healthy, 100).status).toBe("pasa");
    expect(priceCheck(healthy, 150).status).toBe("no-pasa");
    for (const bad of [0, -1, NaN, Infinity]) expect(priceCheck(healthy, bad).status).toBe("no-verificado");
    expect(priceCheck({}, 100).status).toBe("no-verificado");
  });

  it("scores the simulated example from the same formula", () => {
    expect(riskScore(redFlags(SIMULATED))).toMatchObject({ score: 100, level: "alert" });
    expect(priceCheck(SIMULATED, 40).detail).toContain("pagas 20.0 veces");
  });
});
