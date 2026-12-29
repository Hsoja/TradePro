import { afterEach, describe, expect, it, vi } from "vitest";
import { __resetCryptoStatsCacheForTests, getCryptoStats } from "../src/lib/market-data";

/** Turns a plain price list into CoinGecko's `[timestamp, price]` pairs. */
function points(prices: number[]): [number, number][] {
  return prices.map((price, i) => [i * 86_400_000, price]);
}

/** Independent reference formula (not imported from the source module): daily simple returns,
 * population standard deviation, annualized by sqrt(365), shown as a percentage. */
function expectedVolatilityPct(prices: number[]): number {
  const returns = prices.slice(1).map((p, i) => (p - prices[i]) / prices[i]);
  const mean = returns.reduce((sum, r) => sum + r, 0) / returns.length;
  const variance = returns.reduce((sum, r) => sum + (r - mean) ** 2, 0) / returns.length;
  return Math.sqrt(variance) * Math.sqrt(365) * 100;
}

// 31 simple, mildly-varying daily closes — enough points for a real volatility calculation.
const BITCOIN_PRICES = [
  100, 102, 101, 105, 103, 108, 106, 110, 109, 113,
  111, 116, 114, 119, 117, 122, 120, 125, 123, 128,
  126, 131, 129, 134, 132, 137, 135, 140, 138, 143, 141,
];

const ETHEREUM_PRICES = [
  2000, 1980, 2010, 1990, 2020, 2000, 2030, 2010, 2040, 2020,
  2050, 2030, 2060, 2040, 2070, 2050, 2080, 2060, 2090, 2070,
  2100, 2080, 2110, 2090, 2120, 2100, 2130, 2110, 2140, 2120, 2150,
];

function mockResponse(ok: boolean, body: unknown): Response {
  return { ok, json: async () => body } as Response;
}

function stubFetch(impl: (url: string) => Promise<Response>) {
  vi.stubGlobal("fetch", vi.fn((url: string) => impl(url)));
}

afterEach(() => {
  vi.unstubAllGlobals();
  __resetCryptoStatsCacheForTests();
});

describe("getCryptoStats", () => {
  it("computes annualized historical volatility from a valid response", async () => {
    stubFetch(async (url) => {
      if (url.includes("coins/bitcoin/market_chart")) return mockResponse(true, { prices: points(BITCOIN_PRICES) });
      if (url.includes("coins/ethereum/market_chart")) return mockResponse(true, { prices: points(ETHEREUM_PRICES) });
      throw new Error(`unexpected url: ${url}`);
    });

    const stats = await getCryptoStats();

    expect(stats["BITSTAMP:BTCUSD"]).not.toBeNull();
    expect(stats["BITSTAMP:BTCUSD"]!.volatilityPct).toBeCloseTo(expectedVolatilityPct(BITCOIN_PRICES), 1);
    expect(stats["BITSTAMP:ETHUSD"]).not.toBeNull();
    expect(stats["BITSTAMP:ETHUSD"]!.volatilityPct).toBeCloseTo(expectedVolatilityPct(ETHEREUM_PRICES), 1);
  });

  it("returns null for a coin when the response is not ok (e.g. a 429)", async () => {
    stubFetch(async (url) => {
      if (url.includes("coins/bitcoin/market_chart")) return mockResponse(false, {});
      return mockResponse(true, { prices: points(ETHEREUM_PRICES) });
    });

    const stats = await getCryptoStats();

    expect(stats["BITSTAMP:BTCUSD"]).toBeNull();
    expect(stats["BITSTAMP:ETHUSD"]).not.toBeNull();
  });

  it.each([
    ["an empty object", {}],
    ["prices that isn't an array", { prices: "no es un array" }],
  ])("returns null when the body is %s", async (_label, body) => {
    stubFetch(async () => mockResponse(true, body));

    const stats = await getCryptoStats();

    expect(stats["BITSTAMP:BTCUSD"]).toBeNull();
    expect(stats["BITSTAMP:ETHUSD"]).toBeNull();
  });

  it("returns null when there are fewer than 10 price points", async () => {
    stubFetch(async () => mockResponse(true, { prices: points(BITCOIN_PRICES.slice(0, 5)) }));

    const stats = await getCryptoStats();

    expect(stats["BITSTAMP:BTCUSD"]).toBeNull();
    expect(stats["BITSTAMP:ETHUSD"]).toBeNull();
  });

  it("returns null when the body doesn't parse as JSON", async () => {
    stubFetch(async () => ({
      ok: true,
      json: async () => {
        throw new SyntaxError("Unexpected token < in JSON");
      },
    }) as unknown as Response);

    await expect(getCryptoStats()).resolves.toEqual({
      "BITSTAMP:BTCUSD": null,
      "BITSTAMP:ETHUSD": null,
    });
  });

  it("returns null instead of a division by zero when a price is 0", async () => {
    const withZero = [...BITCOIN_PRICES];
    withZero[5] = 0;
    stubFetch(async () => mockResponse(true, { prices: points(withZero) }));

    const stats = await getCryptoStats();

    expect(stats["BITSTAMP:BTCUSD"]).toBeNull();
  });

  it("returns null, and never throws, when fetch itself fails", async () => {
    stubFetch(async () => {
      throw new Error("network down");
    });

    await expect(getCryptoStats()).resolves.toEqual({
      "BITSTAMP:BTCUSD": null,
      "BITSTAMP:ETHUSD": null,
    });
  });

  it("always requests both coins together, never only one", async () => {
    const calls: string[] = [];
    stubFetch(async (url) => {
      calls.push(url);
      return mockResponse(true, { prices: points(BITCOIN_PRICES) });
    });

    await getCryptoStats();

    expect(calls.some((url) => url.includes("coins/bitcoin/market_chart"))).toBe(true);
    expect(calls.some((url) => url.includes("coins/ethereum/market_chart"))).toBe(true);
  });

  it("never asks CoinGecko twice in the same page load, success or failure alike", async () => {
    const fetchMock = vi.fn(async () => mockResponse(true, { prices: points(BITCOIN_PRICES) }));
    vi.stubGlobal("fetch", fetchMock);

    const first = await getCryptoStats();
    const second = await getCryptoStats();

    expect(second).toEqual(first);
    expect(fetchMock).toHaveBeenCalledTimes(2); // one for bitcoin, one for ethereum — never four

    fetchMock.mockClear();
    fetchMock.mockImplementation(async () => mockResponse(false, {}));
    const third = await getCryptoStats();

    expect(third).toEqual(first); // still the cached result, not a fresh (failed) request
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
