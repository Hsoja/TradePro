import { getMarket, type Quote } from "./markets";

export type Company = Quote & { slug: string };

const toCompany = (q: Quote): Company => ({ ...q, slug: q.symbol.split(":")[1].toLowerCase() });

/** Companies with an analysis page: the same list as the stocks market. */
export const COMPANIES: Company[] = getMarket("stocks")!.symbols.map(toCompany);
