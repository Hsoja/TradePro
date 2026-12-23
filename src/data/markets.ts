export type Quote = { symbol: string; title: string };

export type Market = {
  slug: string;
  name: string;
  short: string;
  summary: string;
  watch: string;
  lead: Quote;
  symbols: Quote[];
  heatmap?: "stocks" | "crypto" | "forex";
  movers?: boolean;
};

export const MARKETS: Market[] = [
  {
    slug: "indices",
    name: "Índices del mundo",
    short: "Índices",
    summary: "Los termómetros principales de las bolsas de EE. UU., Europa y Asia.",
    watch: "Las decisiones de los bancos centrales, los resultados de empresas y la inflación mueven el índice entero.",
    lead: { symbol: "FOREXCOM:SPXUSD", title: "S&P 500" },
    symbols: [
      { symbol: "FOREXCOM:SPXUSD", title: "S&P 500" },
      { symbol: "FOREXCOM:NSXUSD", title: "Nasdaq 100" },
      { symbol: "FOREXCOM:DJI", title: "Dow Jones" },
      { symbol: "INDEX:DEU40", title: "DAX" },
      { symbol: "FOREXCOM:UKXGBP", title: "FTSE 100" },
      { symbol: "INDEX:NKY", title: "Nikkei 225" },
    ],
  },
  {
    slug: "stocks",
    name: "Acciones",
    short: "Acciones",
    summary: "Las empresas más grandes de EE. UU.: un solo reporte puede mover un sector.",
    watch: "Los resultados de cada trimestre y las noticias de inteligencia artificial mueven más cada acción.",
    lead: { symbol: "NASDAQ:NVDA", title: "NVIDIA" },
    symbols: [
      { symbol: "NASDAQ:NVDA", title: "NVIDIA" },
      { symbol: "NASDAQ:AAPL", title: "Apple" },
      { symbol: "NASDAQ:MSFT", title: "Microsoft" },
      { symbol: "NASDAQ:AMZN", title: "Amazon" },
      { symbol: "NASDAQ:GOOGL", title: "Alphabet" },
      { symbol: "NASDAQ:META", title: "Meta" },
      { symbol: "NASDAQ:TSLA", title: "Tesla" },
      { symbol: "NYSE:JPM", title: "JPMorgan" },
    ],
    heatmap: "stocks",
    movers: true,
  },
  {
    slug: "futures",
    name: "Futuros y mercados de 24 horas",
    short: "Futuros",
    summary: "Precios casi las 24 horas que dan una idea de cómo abrirá la bolsa.",
    watch: "De noche reaccionan primero a noticias de Asia y Europa. Los futuros oficiales de EE. UU. no se pueden mostrar gratis, así que ves precios de un intermediario que los siguen.",
    lead: { symbol: "OANDA:SPX500USD", title: "S&P 500 (24h)" },
    symbols: [
      { symbol: "OANDA:SPX500USD", title: "S&P 500 (24h)" },
      { symbol: "OANDA:NAS100USD", title: "Nasdaq 100 (24h)" },
      { symbol: "OANDA:US30USD", title: "Dow 30 (24h)" },
      { symbol: "EUREX:FDAX1!", title: "Futuro DAX" },
      { symbol: "OANDA:USB10YUSD", title: "Bono EE. UU. 10 años" },
      { symbol: "OANDA:WTICOUSD", title: "Petróleo WTI (24h)" },
    ],
  },
  {
    slug: "crypto",
    name: "Criptomonedas",
    short: "Cripto",
    summary: "Monedas digitales que se negocian todo el día, todos los días.",
    watch: "Las leyes, el dinero que entra o sale y los problemas de las plataformas suelen moverlas juntas.",
    lead: { symbol: "BITSTAMP:BTCUSD", title: "Bitcoin" },
    symbols: [
      { symbol: "BITSTAMP:BTCUSD", title: "Bitcoin" },
      { symbol: "BITSTAMP:ETHUSD", title: "Ethereum" },
      { symbol: "BINANCE:SOLUSDT", title: "Solana" },
      { symbol: "BINANCE:XRPUSDT", title: "XRP" },
      { symbol: "BINANCE:BNBUSDT", title: "BNB" },
      { symbol: "BINANCE:DOGEUSDT", title: "Dogecoin" },
    ],
    heatmap: "crypto",
  },
  {
    slug: "commodities",
    name: "Materias primas",
    short: "Materias primas",
    summary: "Energía, metales y cosechas: influyen en la inflación y en los costos de las empresas.",
    watch: "Los países productores de petróleo, el clima, las reservas y el dólar.",
    lead: { symbol: "OANDA:XAUUSD", title: "Gold" },
    symbols: [
      { symbol: "OANDA:XAUUSD", title: "Gold" },
      { symbol: "OANDA:XAGUSD", title: "Plata" },
      { symbol: "TVC:USOIL", title: "Petróleo WTI" },
      { symbol: "TVC:UKOIL", title: "Petróleo Brent" },
      { symbol: "OANDA:NATGASUSD", title: "Gas natural" },
      { symbol: "OANDA:XCUUSD", title: "Cobre" },
      { symbol: "OANDA:WHEATUSD", title: "Trigo" },
      { symbol: "OANDA:CORNUSD", title: "Maíz" },
    ],
  },
  {
    slug: "forex",
    name: "Divisas (monedas)",
    short: "Divisas",
    summary: "El mercado donde se cambian monedas; las tasas pesan mucho.",
    watch: "Las decisiones de tasas, el empleo y la inflación las mueven en segundos.",
    lead: { symbol: "FX:EURUSD", title: "EUR/USD" },
    symbols: [
      { symbol: "FX:EURUSD", title: "EUR/USD" },
      { symbol: "FX:GBPUSD", title: "GBP/USD" },
      { symbol: "FX:USDJPY", title: "USD/JPY" },
      { symbol: "FX:USDCAD", title: "USD/CAD" },
      { symbol: "FX:AUDUSD", title: "AUD/USD" },
      { symbol: "FX:USDCHF", title: "USD/CHF" },
    ],
    heatmap: "forex",
  },
];

/** Bond prices (not yields): when the price falls, the yield rises. */
export const BONDS: Quote[] = [
  { symbol: "OANDA:USB10YUSD", title: "Bono EE. UU. 10 años" },
  { symbol: "OANDA:USB02YUSD", title: "Bono EE. UU. 2 años" },
  { symbol: "OANDA:DE10YBEUR", title: "Bono Alemania 10 años" },
];

export const TAPE: Quote[] = [
  { symbol: "FOREXCOM:SPXUSD", title: "S&P 500" },
  { symbol: "FOREXCOM:NSXUSD", title: "Nasdaq 100" },
  { symbol: "FOREXCOM:DJI", title: "Dow" },
  { symbol: "EUREX:FDAX1!", title: "Futuro DAX" },
  { symbol: "OANDA:XAUUSD", title: "Gold" },
  { symbol: "TVC:USOIL", title: "WTI" },
  { symbol: "FX:EURUSD", title: "EUR/USD" },
  { symbol: "FX:USDCAD", title: "USD/CAD" },
  { symbol: "OANDA:USB10YUSD", title: "Bono EE. UU. 10a" },
  { symbol: "BITSTAMP:BTCUSD", title: "Bitcoin" },
  { symbol: "BITSTAMP:ETHUSD", title: "Ethereum" },
];

export function getMarket(slug: string): Market | undefined {
  return MARKETS.find((m) => m.slug === slug);
}

/** Regular trading hours of the main exchanges (local time, Mon to Fri, holidays not included). */
export const SESSIONS = [
  { id: "nyse", city: "Nueva York", exchange: "NYSE", tz: "America/New_York", open: "09:30", close: "16:00" },
  { id: "tsx", city: "Toronto", exchange: "TSX", tz: "America/Toronto", open: "09:30", close: "16:00" },
  { id: "lse", city: "Londres", exchange: "LSE", tz: "Europe/London", open: "08:00", close: "16:30" },
  { id: "xetra", city: "Frankfurt", exchange: "Xetra", tz: "Europe/Berlin", open: "09:00", close: "17:30" },
  { id: "tse", city: "Tokio", exchange: "TSE", tz: "Asia/Tokyo", open: "09:00", close: "15:30" },
  { id: "hkex", city: "Hong Kong", exchange: "HKEX", tz: "Asia/Hong_Kong", open: "09:30", close: "16:00" },
] as const;
