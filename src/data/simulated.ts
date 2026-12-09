/** Invented figures for a fictional company, to show what a high score looks like. Never mixed with filings. */
import type { Figures } from "../lib/checks";

const fig = (value: number) => ({ value: value * 1e9, periodEnd: "ejemplo", tag: "simulado", phrase: "" });
const pair = (current: number, prior: number) => ({ current: fig(current), prior: fig(prior) });

export const SIMULATED: Figures = {
  revenue: pair(9, 10),
  receivables: pair(3.5, 2),
  netIncome: pair(3, 2.8),
  operatingCashFlow: pair(0.4, 2),
  debtLongTerm: pair(7, 4),
  debtShortTerm: pair(1, 1),
  operatingIncome: pair(0.6, 2.5),
  capex: pair(0.5, 0.5),
  // Per share, so not in billions like the rest.
  epsDiluted: { current: { value: 2, periodEnd: "ejemplo", tag: "simulado", phrase: "" }, prior: null },
};

export const SIMULATED_TICKER = "EJEMPLO";
