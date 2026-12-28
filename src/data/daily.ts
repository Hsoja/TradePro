/**
 * Datos escritos y revisados a mano, cada uno con su fuente.
 * No hay APIs nuevas: para actualizar la página se edita este archivo.
 * Cada dato tiene fecha de vencimiento; al pasar, la página muestra "No verificado todavía".
 */
export type Source = { name: string; url: string };

export const VERIFIED_ON = "2026-12-28";
export const NOT_VERIFIED = "No verificado todavía";

const S = {
  close: { name: "Reuters (en Yahoo Finance)", url: "https://finance.yahoo.com/markets/stocks/articles/us-stock-futures-dip-china-120107192.html" },
  cuba: { name: "Yahoo Finance, sobre Cuba", url: "https://finance.yahoo.com/markets/article/us-launches-precision-strike-against-cuba-stock-futures-fall-121307193.html" },
  trade: { name: "Reuters (en Investing.com)", url: "https://www.investing.com/news/economic-indicators/us-goods-trade-deficit-hits-a-record-on-ailed-imports-surge-5104794" },
  chips: { name: "Yahoo Finance, sobre chips", url: "https://finance.yahoo.com/markets/article/trump-wont-sign-chip-export-control-bill-saying-it-does-serious-damage-to-us-china-relations-221512574.html" },
  odds: { name: "Reuters (en Yahoo Finance), sobre la Fed", url: "https://finance.yahoo.com/economy/policy/articles/traders-bet-further-fed-rate-134340104.html" },
  fed: { name: "Reserva Federal", url: "https://www.federalreserve.gov/newsevents/pressreleases/monetary20261209a.htm" },
  fomc: { name: "Calendario de la Reserva Federal", url: "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm" },
  fedDec: { name: "Calendario de diciembre de la Reserva Federal", url: "https://www.federalreserve.gov/newsevents/2026-december.htm" },
  boc: { name: "Banco de Canadá", url: "https://www.bankofcanada.ca/2026/12/fad-press-release-2026-12-09/" },
  banxico: { name: "Banco de México", url: "https://www.banxico.org.mx/publicaciones-y-prensa/anuncios-de-las-decisiones-de-politica-monetaria/%7B14AC4FB4-390E-3B0C-BA3D-C035E78959FF%7D.pdf" },
  banxicoCal: { name: "Calendario 2027 del Banco de México", url: "https://www.banxico.org.mx/politica-monetaria/d/%7B3B4BDA5B-E7E8-E414-2066-DA0CB3F7C36F%7D.pdf" },
  h15: { name: "Reserva Federal, informe H.15", url: "https://www.federalreserve.gov/releases/h15/" },
  cpi: { name: "Oficina de Estadísticas Laborales de EE. UU.", url: "https://www.bls.gov/news.release/cpi.nr0.htm" },
  jobs: { name: "Oficina de Estadísticas Laborales de EE. UU.", url: "https://www.bls.gov/news.release/empsit.nr0.htm" },
  gdp: { name: "Oficina de Análisis Económico de EE. UU.", url: "https://www.bea.gov/news/2026/gdp-third-estimate-industries-corporate-profits-state-gdp-and-state-personal-income-3rd" },
  pce: { name: "Oficina de Análisis Económico de EE. UU.", url: "https://www.bea.gov/news/2026/personal-income-and-outlays-november-2026" },
  census: { name: "Oficina del Censo de EE. UU.", url: "https://www.census.gov/economic-indicators/calendar-listview.html" },
  statcanGdp: { name: "Statistics Canada", url: "https://www150.statcan.gc.ca/n1/daily-quotidien/261223/dq261223a-eng.htm" },
  inegi: { name: "INEGI", url: "https://www.inegi.org.mx/contenidos/saladeprensa/boletines/2026/inpc/inpc_1q2026_12.pdf" },
  oil: { name: "AP (en Yahoo Finance)", url: "https://finance.yahoo.com/markets/commodities/articles/bc-oils-200019772.html" },
} satisfies Record<string, Source>;

/** Pilar 1. `day` es el día de mercado que describe el resumen. */
export const TODAY = {
  day: "2026-12-28",
  dayLabel: "lunes 28 de diciembre de 2026",
  what: {
    text: "Bajaron un poco las bolsas de EE. UU.: S&P 500 −0.16% (7,418.97), Nasdaq Compuesto −0.38% (25,090.63) y Dow Jones −0.11% (50,481.92).",
    source: S.close,
  },
  why: {
    text: "Pesaron el ataque de EE. UU. en Cuba y la noticia de que habrá más límites para vender chips de inteligencia artificial a China.",
    source: S.close,
  },
  light: {
    color: "amarillo" as const,
    label: "Amarillo: precaución",
    reason: "La bajada fue pequeña, pero hay riesgos nuevos (Cuba y la pelea con China) y el mercado apuesta por otra subida de tasas.",
  },
};

export type Importance = "alta" | "media" | "baja";
export type Topic = "inflacion" | "pib" | "pedidos" | "empleo" | "tasas";

export type CalendarEvent = {
  date: string;
  /** Hora de Toronto, HH:MM */
  time: string;
  country: "Estados Unidos" | "Canadá" | "México";
  importance: Importance;
  topic: Topic;
  name: string;
  previous: string;
  expected: string;
  meaning: string;
  source: Source;
};

export const CALENDAR: CalendarEvent[] = [
  { date: "2026-12-30", time: "14:00", country: "Estados Unidos", importance: "alta", topic: "tasas",
    name: "Actas de la Fed (notas de su reunión de diciembre)", previous: NOT_VERIFIED, expected: NOT_VERIFIED,
    meaning: "Si hablan de más subidas, la bolsa suele sufrir. Si hablan de esperar, suele dar alivio.", source: S.fedDec },
  { date: "2027-01-04", time: "10:00", country: "Estados Unidos", importance: "baja", topic: "pib",
    name: "Gasto en construcción de noviembre", previous: NOT_VERIFIED, expected: NOT_VERIFIED,
    meaning: "Más alto: se está construyendo más. Más bajo: la construcción se frena.", source: S.census },
];

/** Último día que el calendario de arriba fue revisado. */
export const CALENDAR_COVERS_UNTIL = "2027-01-04";

export const BANKS = [
  { id: "fed", name: "Fed (EE. UU.)", rate: "4.00% a 4.25%", change: "Subió 0.25 puntos el 9 de diciembre", next: "26 y 27 de enero de 2027", expires: "2027-01-26",
    market: "Sube: el 23 de diciembre los mercados daban cerca de 85% de probabilidad a otra subida en enero. Es una apuesta del mercado, no un hecho.",
    source: S.fed, nextSource: S.fomc, marketSource: S.odds },
  { id: "boc", name: "Banco de Canadá", rate: "2.75%", change: "Subió 0.25 puntos el 9 de diciembre", next: "27 de enero de 2027", expires: "2027-01-26",
    market: NOT_VERIFIED, source: S.boc, nextSource: S.boc, marketSource: null },
  { id: "banxico", name: "Banxico (México)", rate: "6.25%", change: "Se quedó igual el 17 de diciembre", next: "11 de febrero de 2027", expires: "2027-02-10",
    market: NOT_VERIFIED, source: S.banxico, nextSource: S.banxicoCal, marketSource: null },
];

export const BONDS_US = {
  date: "22 de diciembre de 2026",
  expires: "2026-12-30",
  two: "4.85%",
  ten: "5.02%",
  curve: "Normal: prestar a 10 años paga un poco más que a 2 años (0.17 puntos de diferencia).",
  source: S.h15,
};

export const MACRO = [
  { item: "Inflación (cuánto suben los precios)", trend: "Igual", effect: "Presiona", why: "En EE. UU. sigue en 3.7% anual, y eso empuja a la Fed a mantener tasas altas.", expires: "2027-01-12", source: S.cpi },
  { item: "Empleo", trend: "Se frena", effect: "Mixto", why: "En noviembre casi no hubo empleos nuevos (−6,000) y el desempleo fue de 4.0%.", expires: "2027-01-07", source: S.jobs },
  { item: "Crecimiento (PIB)", trend: "Sube", effect: "Ayuda", why: "La economía de EE. UU. creció 4.3% a ritmo anual, frente a 2.2% el trimestre anterior.", expires: "2027-01-27", source: S.gdp },
  { item: "Tasas de interés", trend: "Sube", effect: "Presiona", why: "La Fed y el Banco de Canadá subieron sus tasas: pedir prestado cuesta más.", expires: "2027-01-26", source: S.fed },
  { item: "Dólar de EE. UU.", trend: "Sube", effect: "Presiona", why: "Banxico reportó que el dólar se fortaleció; eso pesa en las ventas de EE. UU. al extranjero.", expires: "2027-01-07", source: S.banxico },
  { item: "Petróleo", trend: "Baja", effect: "Ayuda", why: "El 28 de diciembre el petróleo de EE. UU. (entrega en febrero) bajó US$1.04 y cerró en US$79.89, después de llegar a US$82.18.", expires: "2026-12-31", source: S.oil },
];

export type NewsItem = { date: string; headline: string; kind: "Hecho verificado" | "Opinión"; affects: string; source: Source };

export const NEWS: NewsItem[] = [
  { date: "2026-12-28", headline: "EE. UU. atacó un sitio militar y un astillero en La Habana, Cuba.", kind: "Hecho verificado", affects: "El ánimo de los inversionistas, los viajes y el petróleo.", source: S.cuba },
  { date: "2026-12-28", headline: "EE. UU. compró mucho más de lo que vendió: en noviembre la diferencia en mercancías llegó a un récord de US$162,700 millones.", kind: "Hecho verificado", affects: "El cálculo del crecimiento de EE. UU. y el dólar.", source: S.trade },
  { date: "2026-12-27", headline: "Trump no firmará la ley que limita los chips para China, pero dejará que entre en vigor. China dice que responderá.", kind: "Hecho verificado", affects: "Empresas de chips, de tecnología y de minerales escasos.", source: S.chips },
  { date: "2026-12-23", headline: "En EE. UU., los precios que más mira la Fed subieron 3.8% en un año.", kind: "Hecho verificado", affects: "Las tasas de interés, tus préstamos y la bolsa.", source: S.pce },
  { date: "2026-12-23", headline: "En México, la inflación saltó a 4.68% anual, con frutas y verduras mucho más caras.", kind: "Hecho verificado", affects: "El gasto de las familias y las tasas en México.", source: S.inegi },
  { date: "2026-12-23", headline: "La economía de Canadá creció 0.2% en octubre; el adelanto de noviembre marca una baja de 0.1%.", kind: "Hecho verificado", affects: "Empleos, tasas y el dólar canadiense.", source: S.statcanGdp },
];

export const sources = S;
