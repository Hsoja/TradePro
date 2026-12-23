/**
 * Builds URLs for TradingView's public embed widgets.
 *
 * Widgets are embedded as cross-origin iframes instead of loading TradingView's
 * loader script into our page, so no third-party JavaScript ever runs on our origin.
 * Only allow-listed widget types and well-formed symbols are accepted.
 */

export const WIDGET_HOST = "https://www.tradingview-widget.com";

export const WIDGETS = [
  "advanced-chart",
  "crypto-coins-heatmap",
  "events",
  "forex-cross-rates",
  "hotlists",
  "market-overview",
  "market-quotes",
  "mini-symbol-overview",
  "stock-heatmap",
  "symbol-info",
  "symbol-profile",
  "financials",
  "technical-analysis",
  "ticker-tape",
  "timeline",
] as const;

const SYMBOL_IN_QUERY = new Set<string>(["symbol-info", "symbol-profile", "financials", "technical-analysis"]);

export type WidgetId = (typeof WIDGETS)[number];
export type WidgetConfig = Record<string, unknown>;

/** EXCHANGE:TICKER, e.g. NASDAQ:AAPL, CME_MINI:ES1!, BITSTAMP:BTCUSD */
export const SYMBOL_RE = /^[A-Z0-9_]{1,20}:[A-Z0-9._!]{1,20}$/;

/** Sandbox for widget iframes. They are cross-origin, so allow-same-origin only lets
 * TradingView use its own storage; it gives no access to our page. Popups let news
 * links open on tradingview.com. */
export const IFRAME_SANDBOX =
  "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox";

export const BRAND = {
  colorTheme: "dark",
  isTransparent: true,
} as const;

export function isSymbol(value: unknown): value is string {
  return typeof value === "string" && SYMBOL_RE.test(value);
}

function collectSymbols(value: unknown, found: string[] = []): string[] {
  if (Array.isArray(value)) value.forEach((v) => collectSymbols(v, found));
  else if (value && typeof value === "object") {
    for (const [key, v] of Object.entries(value)) {
      if ((key === "symbol" || key === "proName" || key === "s") && typeof v === "string") found.push(v);
      else collectSymbols(v, found);
    }
  }
  return found;
}

export function widgetUrl(widget: WidgetId, config: WidgetConfig, locale = "es"): string {
  if (!(WIDGETS as readonly string[]).includes(widget)) {
    throw new Error(`Unknown TradingView widget: ${widget}`);
  }
  if (!/^[a-z]{2}(_[A-Z]{2})?$/.test(locale)) {
    throw new Error(`Invalid locale: ${locale}`);
  }
  const bad = collectSymbols(config).filter((s) => !isSymbol(s));
  if (bad.length) {
    throw new Error(`Invalid symbol(s): ${bad.join(", ")}`);
  }
  const settings = { width: "100%", height: "100%", ...config };
  const hash = encodeURIComponent(JSON.stringify(settings));
  // Single-symbol widgets read the symbol from the query string; without it they show AAPL.
  const symbol = SYMBOL_IN_QUERY.has(widget) && typeof config.symbol === "string" ? `&symbol=${encodeURIComponent(config.symbol)}` : "";
  return `${WIDGET_HOST}/embed-widget/${widget}/?locale=${locale}${symbol}#${hash}`;
}

// ---------------------------------------------------------------- widget presets

export const tickerTape = (symbols: { symbol: string; title: string }[]) =>
  widgetUrl("ticker-tape", {
    ...BRAND,
    symbols: symbols.map((s) => ({ proName: s.symbol, title: s.title })),
    showSymbolLogo: true,
    displayMode: "adaptive",
  });

export const advancedChart = (symbol: string, interval = "D") =>
  widgetUrl("advanced-chart", {
    symbol,
    interval,
    timezone: "Etc/UTC",
    theme: "dark",
    style: "1",
    backgroundColor: "rgba(18, 11, 8, 1)",
    gridColor: "rgba(255, 170, 120, 0.06)",
    allow_symbol_change: true,
    hide_side_toolbar: false,
    save_image: false,
    calendar: false,
    support_host: "https://www.tradingview.com",
  });

/** TradingView's editorial top stories across all markets. (The iframe widget no longer
 * honours per-market filters; the newer filtered feed needs TradingView's script on our page.) */
export const newsTimeline = (displayMode: "regular" | "compact" = "regular") =>
  widgetUrl("timeline", {
    ...BRAND,
    feedMode: "all_symbols",
    displayMode,
  }, "en"); // TradingView's timeline shows an error page with locale "es"

export const economicCalendar = () =>
  widgetUrl("events", {
    ...BRAND,
    importanceFilter: "0,1",
    countryFilter: "us,ca,mx,eu,gb,cn,jp,de",
  });

export const marketQuotes = (groups: { name: string; symbols: { symbol: string; title: string }[] }[]) =>
  widgetUrl("market-quotes", {
    ...BRAND,
    showSymbolLogo: true,
    symbolsGroups: groups.map((g) => ({
      name: g.name,
      symbols: g.symbols.map((s) => ({ name: s.symbol, displayName: s.title })),
    })),
  });

export const marketOverview = (tabs: { title: string; symbols: { symbol: string; title: string }[] }[]) =>
  widgetUrl("market-overview", {
    ...BRAND,
    dateRange: "1D",
    showChart: true,
    showSymbolLogo: true,
    showFloatingTooltip: true,
    plotLineColorGrowing: "rgba(198, 224, 58, 1)",
    plotLineColorFalling: "rgba(255, 107, 107, 1)",
    gridLineColor: "rgba(255, 170, 120, 0)",
    scaleFontColor: "rgba(140, 147, 181, 1)",
    belowLineFillColorGrowing: "rgba(198, 224, 58, 0.12)",
    belowLineFillColorFalling: "rgba(255, 107, 107, 0.12)",
    belowLineFillColorGrowingBottom: "rgba(198, 224, 58, 0)",
    belowLineFillColorFallingBottom: "rgba(255, 107, 107, 0)",
    symbolActiveColor: "rgba(255, 106, 26, 0.12)",
    tabs: tabs.map((t) => ({
      title: t.title,
      symbols: t.symbols.map((s) => ({ s: s.symbol, d: s.title })),
    })),
  });

export const stockHeatmap = (dataSource = "SPX500") =>
  widgetUrl("stock-heatmap", {
    colorTheme: "dark",
    isTransparent: true,
    dataSource,
    blockSize: "market_cap_basic",
    blockColor: "change",
    grouping: "sector",
    hasTopBar: false,
    isDataSetEnabled: false,
    isZoomEnabled: true,
    hasSymbolTooltip: true,
    isMonoSize: false,
  });

export const cryptoHeatmap = () =>
  widgetUrl("crypto-coins-heatmap", {
    colorTheme: "dark",
    isTransparent: true,
    dataSource: "Crypto",
    blockSize: "market_cap_calc",
    blockColor: "24h_close_change|5",
    hasTopBar: false,
    isDataSetEnabled: false,
    isZoomEnabled: true,
    hasSymbolTooltip: true,
    isMonoSize: false,
  });

export const forexCrossRates = () =>
  widgetUrl("forex-cross-rates", {
    ...BRAND,
    currencies: ["EUR", "USD", "JPY", "GBP", "CHF", "AUD", "CAD", "CNY"],
  });

export const topMovers = (exchange = "US") =>
  widgetUrl("hotlists", {
    ...BRAND,
    exchange,
    dateRange: "1D",
    showChart: true,
    showSymbolLogo: true,
    showFloatingTooltip: false,
    plotLineColorGrowing: "rgba(198, 224, 58, 1)",
    plotLineColorFalling: "rgba(255, 107, 107, 1)",
    gridLineColor: "rgba(255, 170, 120, 0)",
    scaleFontColor: "rgba(140, 147, 181, 1)",
    symbolActiveColor: "rgba(255, 106, 26, 0.12)",
  });

// ---------------------------------------------------------------- company analysis

export const symbolInfo = (symbol: string) => widgetUrl("symbol-info", { ...BRAND, symbol });

export const companyProfile = (symbol: string) => widgetUrl("symbol-profile", { ...BRAND, symbol });

export const financials = (symbol: string) => widgetUrl("financials", { ...BRAND, symbol, displayMode: "regular" });

export const technicalAnalysis = (symbol: string) =>
  widgetUrl("technical-analysis", { ...BRAND, symbol, interval: "1D", showIntervalTabs: true });

/** Large orange area chart used on the home dashboard. */
export const areaChart = (symbol: string) =>
  widgetUrl("mini-symbol-overview", {
    ...BRAND,
    symbol,
    dateRange: "1D",
    chartOnly: false,
    trendLineColor: "rgba(255, 106, 26, 1)",
    underLineColor: "rgba(255, 106, 26, 0.45)",
    underLineBottomColor: "rgba(255, 106, 26, 0)",
  });
