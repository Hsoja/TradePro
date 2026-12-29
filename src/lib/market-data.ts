/** The only file allowed to talk to the network (docs/SECURITY.md, "External data exception").
 * Fetches BTC and ETH daily prices from CoinGecko's public API, no key, no account, and turns them
 * into an annualized historical volatility. Always asks for both coins together, every call, never
 * only the one the visitor holds, so the request itself can't reveal which crypto is in their
 * portfolio. Anything unexpected — network failure, a non-OK response, a body that doesn't parse or
 * doesn't look like prices, or too few points to mean anything — becomes `null`, never a guessed
 * number or a silent 0. */

export type CryptoSymbol = "BITSTAMP:BTCUSD" | "BITSTAMP:ETHUSD";
export type CryptoStats = { volatilityPct: number } | null;

const MIN_PRICE_POINTS = 10;

/** `prices`: an array of at least MIN_PRICE_POINTS `[timestamp, price]` pairs, both finite numbers. */
function isPriceSeries(data: unknown): data is { prices: [number, number][] } {
  const prices = (data as { prices?: unknown } | null)?.prices;
  if (!Array.isArray(prices) || prices.length < MIN_PRICE_POINTS) return false;
  return prices.every((p) => Array.isArray(p) && p.length === 2 && p.every((n) => typeof n === "number" && Number.isFinite(n)));
}

/** Annualized historical volatility from daily closes:
 * - daily simple returns, r[i] = (price[i] - price[i-1]) / price[i-1];
 * - their population standard deviation (divided by n, not n-1);
 * - annualized by multiplying by sqrt(365);
 * - shown as a percentage.
 * `null` on anything that isn't a finite number (e.g. a division by zero if a price were 0). */
function volatilityPct(prices: [number, number][]): number | null {
  const closes = prices.map(([, price]) => price);
  const returns = closes.slice(1).map((p, i) => (p - closes[i]) / closes[i]);
  const mean = returns.reduce((sum, r) => sum + r, 0) / returns.length;
  const variance = returns.reduce((sum, r) => sum + (r - mean) ** 2, 0) / returns.length;
  const annualized = Math.sqrt(variance) * Math.sqrt(365) * 100;
  return Number.isFinite(annualized) ? Math.round(annualized * 10) / 10 : null;
}

async function fetchBitcoinStats(): Promise<CryptoStats> {
  try {
    const response = await fetch(`https://api.coingecko.com/api/v3/coins/bitcoin/market_chart?vs_currency=usd&days=30&interval=daily`);
    if (!response.ok) return null;
    const data: unknown = await response.json();
    if (!isPriceSeries(data)) return null;
    const pct = volatilityPct(data.prices);
    return pct === null ? null : { volatilityPct: pct };
  } catch {
    return null;
  }
}

async function fetchEthereumStats(): Promise<CryptoStats> {
  try {
    const response = await fetch(`https://api.coingecko.com/api/v3/coins/ethereum/market_chart?vs_currency=usd&days=30&interval=daily`);
    if (!response.ok) return null;
    const data: unknown = await response.json();
    if (!isPriceSeries(data)) return null;
    const pct = volatilityPct(data.prices);
    return pct === null ? null : { volatilityPct: pct };
  } catch {
    return null;
  }
}

/** Memoized for the life of the page: at most one round trip to CoinGecko per page load, no matter
 * how many times or from how many places `getCryptoStats` is called, success or failure alike (a
 * rate-limited or down CoinGecko is not retried in a loop). A page reload clears this, same as any
 * other module state; there is no cache across reloads, since this file may not use any of the
 * browser's persistent storage (docs/SECURITY.md, "External data exception"). */
let cached: Promise<Record<CryptoSymbol, CryptoStats>> | null = null;

/** Always queries BTC and ETH together, each one failing or succeeding on its own
 * (docs/SECURITY.md, "External data exception"): never built from which positions the visitor
 * actually has. */
export function getCryptoStats(): Promise<Record<CryptoSymbol, CryptoStats>> {
  if (!cached) {
    cached = Promise.all([fetchBitcoinStats(), fetchEthereumStats()])
      .then(([btc, eth]) => ({ "BITSTAMP:BTCUSD": btc, "BITSTAMP:ETHUSD": eth }) as const);
  }
  return cached;
}

/** Test-only: clears the memoized result so each test starts without state from the one before. */
export function __resetCryptoStatsCacheForTests(): void {
  cached = null;
}
