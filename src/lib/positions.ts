/** Positions log: validation and profit / loss math. Pure functions, no DOM and no storage.
 * The current price is typed by the visitor, so a missing one stays missing (never 0). */
import { MARKETS, type Quote } from "../data/markets";
import { FORMAT_ERROR, badFormat, readDecimal } from "./rebalance";

export const MAX_POSITIONS = 50;
export const MIN_NUMBER = 1e-8;
export const MAX_NUMBER = 1e12;
export const MIN_DATE = "1900-01-01";
const MAX_STORED_CHARS = 100_000;

/** Only instruments quoted in US dollars, taken from the market lists. */
const USD_SYMBOLS = new Set([
  "NASDAQ:NVDA", "NASDAQ:AAPL", "NASDAQ:MSFT", "NASDAQ:AMZN", "NASDAQ:GOOGL", "NASDAQ:META", "NASDAQ:TSLA", "NYSE:JPM",
  "BITSTAMP:BTCUSD", "BITSTAMP:ETHUSD",
  "OANDA:XAUUSD", "OANDA:XAGUSD",
]);
const NAMES: Record<string, string> = { "OANDA:XAUUSD": "Oro (onza)", "OANDA:XAGUSD": "Plata (onza)" };

export const INSTRUMENTS: Quote[] = MARKETS.flatMap((m) => m.symbols)
  .filter((q) => USD_SYMBOLS.has(q.symbol))
  .map((q) => ({ symbol: q.symbol, title: NAMES[q.symbol] ?? q.title }));

export const instrumentName = (symbol: string) => INSTRUMENTS.find((q) => q.symbol === symbol)?.title ?? symbol;

export type Position = {
  symbol: string;
  entryPrice: number;
  quantity: number;
  /** YYYY-MM-DD */
  entryDate: string;
  /** Current price typed by the visitor. null: missing. */
  markPrice: number | null;
  /** Day the current price was typed. */
  markDate: string | null;
};

export type Draft = { symbol: unknown; entryPrice: unknown; quantity: unknown; entryDate: unknown; markPrice: unknown };
export type Checked = { ok: true; position: Position } | { ok: false; field: keyof Draft; error: string };

const inRange = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= MIN_NUMBER && n <= MAX_NUMBER;

/** A number, or typed text that `readDecimal` accepts, between MIN_NUMBER and MAX_NUMBER. */
export function parseAmount(value: unknown): number | null {
  const n = typeof value === "string" ? readDecimal(value) : value;
  return inRange(n) ? n : null;
}

export function isDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < MIN_DATE) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** The visitor's own calendar day. */
export const localDay = (now: Date) =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

const isListed = (symbol: unknown): symbol is string => INSTRUMENTS.some((q) => q.symbol === symbol);

export function validatePosition(draft: Draft, today: string): Checked {
  const fail = (field: keyof Draft, error: string): Checked => ({ ok: false, field, error });
  const failAmount = (field: "entryPrice" | "quantity" | "markPrice", label: string, error: string) =>
    fail(field, badFormat(draft[field]) ? `${label}: ${FORMAT_ERROR}` : error);
  const { symbol, entryDate } = draft;
  if (!isListed(symbol)) return fail("symbol", "Elige un instrumento de la lista.");
  const entryPrice = parseAmount(draft.entryPrice);
  if (entryPrice === null) return failAmount("entryPrice", "Precio de entrada", "Escribe un precio de entrada mayor que 0.");
  const quantity = parseAmount(draft.quantity);
  if (quantity === null) return failAmount("quantity", "Cantidad", "Escribe una cantidad mayor que 0.");
  if (!isDay(entryDate)) return fail("entryDate", "Escribe la fecha de entrada.");
  if (entryDate > today) return fail("entryDate", "La fecha de entrada no puede ser futura.");
  const noMark = draft.markPrice == null || (typeof draft.markPrice === "string" && draft.markPrice.trim() === "");
  const markPrice = noMark ? null : parseAmount(draft.markPrice);
  if (!noMark && markPrice === null) return failAmount("markPrice", "Precio actual", "El precio actual debe ser mayor que 0, o déjalo vacío.");
  return { ok: true, position: { symbol, entryPrice, quantity, entryDate, markPrice, markDate: markPrice === null ? null : today } };
}

/** A new current price for a position. An empty or invalid value leaves it missing. */
export function withMark(position: Position, value: unknown, today: string): Position {
  const markPrice = parseAmount(value);
  return { ...position, markPrice, markDate: markPrice === null ? null : today };
}

export type Metrics = { costUsd: number; valueUsd: number | null; pnlUsd: number | null; pnlPct: number | null };

export function metrics({ entryPrice, quantity, markPrice }: Position): Metrics {
  const costUsd = entryPrice * quantity;
  if (markPrice === null) return { costUsd, valueUsd: null, pnlUsd: null, pnlPct: null };
  return {
    costUsd,
    valueUsd: markPrice * quantity,
    pnlUsd: (markPrice - entryPrice) * quantity,
    pnlPct: ((markPrice - entryPrice) / entryPrice) * 100,
  };
}

/** Totals cover only the positions that have a current price; `missing` counts the rest. */
export type Summary = {
  priced: number;
  missing: number;
  costUsd: number | null;
  valueUsd: number | null;
  pnlUsd: number | null;
  pnlPct: number | null;
};

export function summarize(positions: Position[]): Summary {
  const priced = positions.filter((p) => p.markPrice !== null);
  const missing = positions.length - priced.length;
  if (!priced.length) return { priced: 0, missing, costUsd: null, valueUsd: null, pnlUsd: null, pnlPct: null };
  const all = priced.map(metrics);
  const costUsd = all.reduce((sum, m) => sum + m.costUsd, 0);
  const valueUsd = all.reduce((sum, m) => sum + m.valueUsd!, 0);
  const pnlUsd = all.reduce((sum, m) => sum + m.pnlUsd!, 0);
  return { priced: priced.length, missing, costUsd, valueUsd, pnlUsd, pnlPct: (pnlUsd / costUsd) * 100 };
}

export type Slice = { symbol: string; name: string; valueUsd: number; sharePct: number };

/** Value per instrument, largest first. Positions without a current price are left out. */
export function valueBySymbol(positions: Position[]): Slice[] {
  const values = new Map<string, number>();
  for (const position of positions) {
    const { valueUsd } = metrics(position);
    if (valueUsd !== null) values.set(position.symbol, (values.get(position.symbol) ?? 0) + valueUsd);
  }
  const total = [...values.values()].reduce((sum, v) => sum + v, 0);
  return [...values]
    .map(([symbol, valueUsd]) => ({ symbol, name: instrumentName(symbol), valueUsd, sharePct: (valueUsd / total) * 100 }))
    .sort((a, b) => b.valueUsd - a.valueUsd);
}

// ------------------------------------------------------------- saved text

const clean = ({ symbol, entryPrice, quantity, entryDate, markPrice, markDate }: Position): Position =>
  ({ symbol, entryPrice, quantity, entryDate, markPrice, markDate });

export const serialize = (positions: Position[]) =>
  JSON.stringify({ v: 1, positions: positions.slice(0, MAX_POSITIONS).map(clean) });

/** What the next save will leave out of the saved positions: the whole saved text, or some positions,
 * current prices and current price dates in it. The storage module keeps an exact copy first. */
export type Loss = { unreadable: boolean; positions: number; prices: number; dates: number };

/** Saved text is untrusted: every field is checked again and unknown fields are discarded.
 * `loss` says what could not be loaded. null: nothing. */
export function parseStored(raw: string | null): { positions: Position[]; loss: Loss | null } {
  if (raw === null) return { positions: [], loss: null };
  const bad = { positions: [], loss: { unreadable: true, positions: 0, prices: 0, dates: 0 } };
  if (raw.length > MAX_STORED_CHARS) return bad;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return bad;
  }
  const saved = data as { v?: unknown; positions?: unknown } | null;
  if (saved?.v !== 1 || !Array.isArray(saved.positions)) return bad;

  const positions: Position[] = [];
  let lost = Math.max(0, saved.positions.length - MAX_POSITIONS);
  let prices = 0;
  let dates = 0;
  for (const item of saved.positions.slice(0, MAX_POSITIONS)) {
    const p = (item ?? {}) as Record<string, unknown>;
    const { symbol, entryPrice, quantity, entryDate } = p;
    if (!isListed(symbol) || !inRange(entryPrice) || !inRange(quantity) || !isDay(entryDate)) {
      lost++;
      continue;
    }
    const markPrice = inRange(p.markPrice) ? p.markPrice : null;
    if (markPrice === null && p.markPrice != null) prices++;
    const markDate = markPrice !== null && isDay(p.markDate) ? p.markDate : null;
    if (markPrice !== null && markDate === null && p.markDate != null) dates++;
    positions.push({ symbol, entryPrice, quantity, entryDate, markPrice, markDate });
  }
  return { positions, loss: lost || prices || dates ? { unreadable: false, positions: lost, prices, dates } : null };
}

/** Warning to show before the next save. `kept` is how many positions could be loaded. */
export function lossWarning({ unreadable, positions, prices, dates }: Loss, kept: number): string {
  const when = "con tu próximo cambio en las posiciones (guardar, borrar o cambiar un precio actual)";
  const copy = "Antes se guardará en este navegador una copia sin cambios de lo que había; la página no la restaura sola. Si la copia no se puede guardar, no se sobrescribe nada.";
  if (unreadable) return `Atención: no se puede leer lo guardado en este navegador. Se reemplazará ${when}. ${copy}`;
  if (!kept) return `Atención: no se puede cargar ninguna posición guardada (${positions}). Lo guardado se reemplazará ${when}. ${copy}`;
  const parts = [
    positions === 1 ? "1 posición guardada que no se puede cargar" : positions ? `${positions} posiciones guardadas que no se pueden cargar` : "",
    prices === 1 ? "1 precio actual guardado que no es válido" : prices ? `${prices} precios actuales guardados que no son válidos` : "",
    dates === 1 ? "1 fecha de precio actual que no es válida" : dates ? `${dates} fechas de precio actual que no son válidas` : "",
  ].filter(Boolean);
  const last = parts.pop();
  const what = parts.length ? `${parts.join(", ")} y ${last}` : last;
  const rest = prices && dates ? "Las posiciones de esos datos se conservan: de ellas solo se quita el dato que no es válido."
    : prices === 1 ? "La posición de ese precio se conserva: de ella solo se quita el precio."
    : prices ? "Las posiciones de esos precios se conservan: de ellas solo se quita el precio."
    : dates === 1 ? "La posición de esa fecha se conserva, con su precio actual: de ella solo se quita la fecha."
    : dates ? "Las posiciones de esas fechas se conservan, con su precio actual: de ellas solo se quita la fecha."
    : "Lo que ves en la lista se conserva.";
  return `Atención: ${positions + prices + dates === 1 ? "se quitará" : "se quitarán"} de lo guardado ${what}, ${when}. ${rest} ${copy}`;
}

/** List numbers (from 1) of the positions with a date after `today`. They are kept as saved. */
export const futureDated = (positions: Position[], today: string) =>
  positions.flatMap((p, i) => (p.entryDate > today || (p.markDate !== null && p.markDate > today) ? [i + 1] : []));

/** Notice for `futureDated`. Nothing is lost here, so it is not a loss warning. Empty: nothing to say. */
export function futureWarning(numbers: number[]): string {
  if (!numbers.length) return "";
  if (numbers.length === 1) {
    return `Aviso: la posición ${numbers[0]} tiene una fecha en el futuro (de entrada o del precio actual). Se conserva con sus datos; no se borra por eso. Revisa la fecha de tu equipo y la de la posición.`;
  }
  const which = `${numbers.slice(0, -1).join(", ")} y ${numbers[numbers.length - 1]}`;
  return `Aviso: las posiciones ${which} tienen fechas en el futuro (de entrada o del precio actual). Se conservan con sus datos; no se borran por eso. Revisa la fecha de tu equipo y las de esas posiciones.`;
}

// ------------------------------------------------------------- text

/** Absolute value with thousands separators; the sign is added by the signed helpers. */
const digits = (n: number, decimals: number) =>
  Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: decimals });

/** Direction after rounding to cents, so "-0.00" is never shown as a loss.
 * Rounds the size first: half a cent lost counts the same as half a cent gained. */
export const tone = (n: number): "up" | "down" | "flat" => {
  const rounded = Math.sign(n) * Math.round(Math.abs(n) * 100);
  return rounded > 0 ? "up" : rounded < 0 ? "down" : "flat";
};
const signs = { up: "+", down: "-", flat: "" };

/** Sign is dropped: use signedMoney for profit and loss. */
export const money = (n: number) => `US$ ${digits(n, 2)}`;
/** Prices keep up to 8 decimals. */
export const price = (n: number) => `US$ ${digits(n, 8)}`;
export const signedMoney = (n: number) => `${signs[tone(n)]}${money(n)}`;
export const signedPct = (n: number) => `${signs[tone(n)]}${digits(n, 2)}%`;
