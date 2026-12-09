/** Portfolio drift and the buy / sell amounts that bring it back to the target. Works in cents. */

export const ALERT_DRIFT = 5;
export const MAX_AMOUNT = 1e12;

export type Input = { symbol: string; current: unknown; targetPct: unknown };
export type Row = {
  symbol: string;
  currentCents: number;
  targetCents: number;
  currentPct: number;
  targetPct: number;
  driftPts: number;
  /** Positive: buy. Negative: sell. */
  tradeCents: number;
  action: "comprar" | "vender" | "mantener";
};
export type Result =
  | { ok: true; totalCents: number; rows: Row[]; totalDriftPct: number; alert: boolean }
  | { ok: false; error: string };

const parse = (value: unknown): number | null => {
  if (typeof value === "string" && value.trim() === "") return null;
  const n = typeof value === "number" ? value : Number(String(value).replace(/,/g, ""));
  return Number.isFinite(n) && n >= 0 && n <= MAX_AMOUNT ? n : null;
};

export function rebalance(inputs: Input[]): Result {
  const current: number[] = [];
  const target: number[] = [];
  for (const item of inputs) {
    const c = parse(item.current);
    const t = parse(item.targetPct);
    if (c === null) return { ok: false, error: `${item.symbol}: escribe cuánto tienes (0 si no tienes nada).` };
    if (t === null || t > 100) return { ok: false, error: `${item.symbol}: escribe una meta entre 0 y 100.` };
    current.push(Math.round(c * 100));
    target.push(t);
  }
  const targetSum = target.reduce((a, b) => a + b, 0);
  if (Math.abs(targetSum - 100) > 0.01) return { ok: false, error: `Tu meta suma ${targetSum.toFixed(1)}%. Debe sumar 100%.` };
  const totalCents = current.reduce((a, b) => a + b, 0);
  if (totalCents <= 0) return { ok: false, error: "Escribe al menos un monto mayor que 0." };

  // The last row takes the rounding leftover so every target adds up to the total exactly.
  const targetCents = target.map((pct) => Math.round((totalCents * pct) / 100));
  targetCents[targetCents.length - 1] += totalCents - targetCents.reduce((a, b) => a + b, 0);

  const rows: Row[] = inputs.map((item, i) => {
    const tradeCents = targetCents[i] - current[i];
    const currentPct = (current[i] / totalCents) * 100;
    return {
      symbol: item.symbol,
      currentCents: current[i],
      targetCents: targetCents[i],
      currentPct,
      targetPct: target[i],
      driftPts: currentPct - target[i],
      tradeCents,
      action: Math.abs(tradeCents) < 100 ? "mantener" : tradeCents > 0 ? "comprar" : "vender",
    };
  });
  // Share of the portfolio that would have to change places.
  const totalDriftPct = rows.reduce((sum, r) => sum + Math.abs(r.driftPts), 0) / 2;
  return { ok: true, totalCents, rows, totalDriftPct, alert: totalDriftPct > ALERT_DRIFT };
}

export const usd = (cents: number) =>
  `US$ ${(Math.abs(cents) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
