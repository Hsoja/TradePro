import type { Quote } from "./markets";

export type Company = Quote & { slug: string };

/**
 * The 25 most-held company stocks on Robinhood (ETFs and Alphabet's second share class
 * left out), from the 16 September 2026 list at robinhood100.netlify.app, plus JPMorgan.
 */
const LIST: [symbol: string, title: string][] = [
  ["NASDAQ:NVDA", "NVIDIA"], ["NASDAQ:AAPL", "Apple"], ["NASDAQ:TSLA", "Tesla"], ["NASDAQ:AMZN", "Amazon"],
  ["NASDAQ:MSFT", "Microsoft"], ["NASDAQ:SPCX", "SpaceX"], ["NASDAQ:META", "Meta"], ["NASDAQ:GOOGL", "Alphabet"],
  ["NYSE:AMC", "AMC Entertainment"], ["NYSE:F", "Ford"], ["NASDAQ:NFLX", "Netflix"], ["NASDAQ:AMD", "AMD"],
  ["NASDAQ:PLTR", "Palantir"], ["NYSE:DIS", "Disney"], ["NASDAQ:SNDL", "SNDL"], ["NASDAQ:AVGO", "Broadcom"],
  ["NASDAQ:MU", "Micron"], ["NASDAQ:LCID", "Lucid"], ["NYSE:NIO", "NIO"], ["NASDAQ:HOOD", "Robinhood"],
  ["NYSE:KO", "Coca-Cola"], ["NASDAQ:COST", "Costco"], ["NASDAQ:WMT", "Walmart"], ["NYSE:TSM", "TSMC"],
  ["NASDAQ:RIVN", "Rivian"], ["NYSE:JPM", "JPMorgan"],
];

export const COMPANIES: Company[] = LIST.map(([symbol, title]) => ({ symbol, title, slug: symbol.split(":")[1].toLowerCase() }));
