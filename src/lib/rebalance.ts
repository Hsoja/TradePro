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

// ------------------------------------------------------------- typed figures
// Shared by every field that takes a figure: rebalancer, positions and company analyzer.

/** Shown next to those fields. */
export const NUMBER_HINT = "Usa punto, no coma, para los decimales. Escribe solo dígitos y, si acaso, ese punto: «1500» o «1500.50», nunca «1,500» ni «1.500».";
/** Why a text was rejected. Goes after the name of the field. */
export const FORMAT_ERROR = "escribe solo dígitos y, si acaso, un punto decimal: «1500» para mil quinientos. Si es un decimal, «1.5», o añade un cero («1.1250»).";

/** Digits with at most one decimal point. Nothing is converted or removed, so commas, inner spaces and
 * "1e5" are rejected. So is "1.500" (or "01.500"), which reads as a thousands separator: a three-decimal
 * figure needs one more zero ("1.1250"). */
export function readDecimal(text: string): number | null {
  const typed = text.trim();
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(typed) || /^0*[1-9]\d{0,2}\.\d{3}$/.test(typed)) return null;
  return Number(typed);
}

/** True when something was typed and `readDecimal` can't read it. */
export const badFormat = (value: unknown) => typeof value === "string" && value.trim() !== "" && readDecimal(value) === null;

/** A figure the page writes into a field: `readDecimal` accepts it and reads the same number back. */
export function decimalText(n: number): string {
  // String() writes anything under 0.000001 as "1e-7".
  const text = String(n).replace(/^(\d)(?:\.(\d+))?e-(\d+)$/, (_, first, rest = "", zeros) => `0.${"0".repeat(Number(zeros) - 1)}${first}${rest}`);
  return readDecimal(text) === null ? `${text}0` : text;
}

// ------------------------------------------------------------- rebalance

const parse = (value: unknown): number | null => {
  const n = typeof value === "number" ? value : typeof value === "string" ? readDecimal(value) : null;
  return n !== null && Number.isFinite(n) && n >= 0 && n <= MAX_AMOUNT ? n : null;
};

/** What is wrong with one figure of one row. null: nothing. */
export function fieldError(item: Input, field: "current" | "targetPct"): string | null {
  const value = item[field];
  if (badFormat(value)) return `${item.symbol}, ${field === "current" ? "cuánto tienes" : "meta"}: ${FORMAT_ERROR}`;
  const n = parse(value);
  if (field === "current") return n === null ? `${item.symbol}: escribe cuánto tienes (0 si no tienes nada).` : null;
  return n === null || n > 100 ? `${item.symbol}: escribe una meta entre 0 y 100.` : null;
}

export function rebalance(inputs: Input[]): Result {
  const current: number[] = [];
  const target: number[] = [];
  for (const item of inputs) {
    const error = fieldError(item, "current") ?? fieldError(item, "targetPct");
    if (error) return { ok: false, error };
    current.push(Math.round(parse(item.current)! * 100));
    target.push(parse(item.targetPct)!);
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
