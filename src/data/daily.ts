/**
 * Datos escritos y revisados a mano, cada uno con su fuente.
 * No hay APIs nuevas: para actualizar la página se edita este archivo.
 * Cada dato tiene fecha de vencimiento; al pasar, la página muestra "No verificado todavía".
 */
export type Source = { name: string; url: string };

export const VERIFIED_ON = "2026-12-23";
export const NOT_VERIFIED = "No verificado todavía";

const S = {
  fool: { name: "The Motley Fool", url: "https://www.fool.com/coverage/stock-market-today/2026/12/23/stock-market-today-dec-23-dow-tops-50-000-nasdaq-surges-as-falling-oil-prices-fuel-a-holiday-market-rebound" },
  truce: { name: "Yahoo Finance", url: "https://finance.yahoo.com/economy/policy/article/us-china-agree-to-extend-trade-truce-for-another-6-months-treasury-sec-bessent-says-215039753.html" },
  chips: { name: "Reuters (en Yahoo Finance)", url: "https://finance.yahoo.com/news/explainer-nvidia-scandal-trump-must-174658135.html" },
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
  census: { name: "Oficina del Censo de EE. UU.", url: "https://www.census.gov/econ/indicators/release_schedule.html" },
  statcanCal: { name: "Statistics Canada", url: "https://www150.statcan.gc.ca/n1/dai-quo/upcoming-a_venir-eng.pdf" },
  statcanGdp: { name: "Statistics Canada", url: "https://www150.statcan.gc.ca/n1/daily-quotidien/261223/dq261223a-eng.htm" },
  inegi: { name: "INEGI", url: "https://www.inegi.org.mx/contenidos/saladeprensa/boletines/2026/inpc/inpc_1q2026_12.pdf" },
  inegiJobs: { name: "INEGI", url: "https://www.inegi.org.mx/contenidos/saladeprensa/boletines/2026/iooe/IOE2026_11.pdf" },
  oil: { name: "Investing.com (precios pasados del petróleo)", url: "https://www.investing.com/commodities/crude-oil-historical-data" },
} satisfies Record<string, Source>;

/** Pilar 1. `day` es el día de mercado que describe el resumen. */
export const TODAY = {
  day: "2026-12-23",
  dayLabel: "miércoles 23 de diciembre de 2026",
  what: {
    text: "Subieron las bolsas de EE. UU.: S&P 500 +0.8% (7,378), Nasdaq Compuesto +1.1% y Dow Jones +0.7% (50,106).",
    source: S.fool,
  },
  why: {
    text: "Las empresas de tecnología se recuperaron y el petróleo bajó.",
    source: S.fool,
  },
  light: {
    color: "amarillo" as const,
    label: "Amarillo: precaución",
    reason: "Hubo rebote, pero los precios siguen subiendo fuerte y las tasas podrían subir más.",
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
  { date: "2026-12-24", time: "07:00", country: "México", importance: "media", topic: "empleo",
    name: "Desempleo de noviembre", previous: "3.0% (octubre)", expected: NOT_VERIFIED,
    meaning: "Más alto: más gente busca trabajo y no lo encuentra. Más bajo: es más fácil encontrarlo.", source: S.inegiJobs },
  { date: "2026-12-24", time: "08:30", country: "Canadá", importance: "baja", topic: "pedidos",
    name: "Ventas al por mayor de noviembre (adelanto)", previous: NOT_VERIFIED, expected: NOT_VERIFIED,
    meaning: "Más altas: las tiendas están comprando más. Más bajas: están frenando.", source: S.statcanCal },
  { date: "2026-12-28", time: "08:30", country: "Estados Unidos", importance: "media", topic: "pib",
    name: "Adelanto de noviembre: comercio de bienes e inventarios", previous: NOT_VERIFIED, expected: NOT_VERIFIED,
    meaning: "Dice cuánto se compró y vendió fuera y cuánto hay guardado. Sirve para calcular el crecimiento.", source: S.census },
  { date: "2026-12-30", time: "14:00", country: "Estados Unidos", importance: "alta", topic: "tasas",
    name: "Actas de la Fed (notas de su reunión de diciembre)", previous: NOT_VERIFIED, expected: NOT_VERIFIED,
    meaning: "Si hablan de más subidas, la bolsa suele sufrir. Si hablan de esperar, suele dar alivio.", source: S.fedDec },
];

/** Último día que el calendario de arriba fue revisado. */
export const CALENDAR_COVERS_UNTIL = "2026-12-30";

export const BANKS = [
  { id: "fed", name: "Fed (EE. UU.)", rate: "4.00% a 4.25%", change: "Subió 0.25 puntos el 9 de diciembre", next: "26 y 27 de enero de 2027", expires: "2027-01-26",
    market: "Sube: el 23 de diciembre los mercados daban cerca de 85% de probabilidad a otra subida en enero. Es una apuesta del mercado, no un hecho.",
    source: S.fed, nextSource: S.fomc, marketSource: S.fool },
  { id: "boc", name: "Banco de Canadá", rate: "2.75%", change: "Subió 0.25 puntos el 9 de diciembre", next: "27 de enero de 2027", expires: "2027-01-26",
    market: NOT_VERIFIED, source: S.boc, nextSource: S.boc, marketSource: null },
  { id: "banxico", name: "Banxico (México)", rate: "6.25%", change: "Se quedó igual el 17 de diciembre", next: "11 de febrero de 2027", expires: "2027-02-10",
    market: NOT_VERIFIED, source: S.banxico, nextSource: S.banxicoCal, marketSource: null },
];

export const BONDS_US = {
  date: "21 de diciembre de 2026",
  expires: "2026-12-24",
  two: "4.86%",
  ten: "5.02%",
  curve: "Normal: prestar a 10 años paga un poco más que a 2 años (0.16 puntos de diferencia).",
  source: S.h15,
};

export const MACRO = [
  { item: "Inflación (cuánto suben los precios)", trend: "Igual", effect: "Presiona", why: "En EE. UU. sigue en 3.7% anual, y eso empuja a la Fed a mantener tasas altas.", expires: "2027-01-12", source: S.cpi },
  { item: "Empleo", trend: "Se frena", effect: "Mixto", why: "En noviembre casi no hubo empleos nuevos (−6,000) y el desempleo fue de 4.0%.", expires: "2027-01-07", source: S.jobs },
  { item: "Crecimiento (PIB)", trend: "Sube", effect: "Ayuda", why: "La economía de EE. UU. creció 4.3% a ritmo anual, frente a 2.2% el trimestre anterior.", expires: "2027-01-27", source: S.gdp },
  { item: "Tasas de interés", trend: "Sube", effect: "Presiona", why: "La Fed y el Banco de Canadá subieron sus tasas: pedir prestado cuesta más.", expires: "2027-01-26", source: S.fed },
  { item: "Dólar de EE. UU.", trend: "Sube", effect: "Presiona", why: "Banxico reportó que el dólar se fortaleció; eso pesa en las ventas de EE. UU. al extranjero.", expires: "2027-01-07", source: S.banxico },
  { item: "Petróleo", trend: "Sube", effect: "Presiona", why: "El 23 de diciembre bajó 3.75% (US$81.18), pero sigue un poco arriba del viernes 18 (US$80.69).", expires: "2026-12-29", source: S.oil },
];

export type NewsItem = { date: string; headline: string; kind: "Hecho verificado" | "Opinión"; affects: string; source: Source };

export const NEWS: NewsItem[] = [
  { date: "2026-12-23", headline: "EE. UU. y China alargaron seis meses su pausa en la pelea comercial, hasta julio de 2027.", kind: "Hecho verificado", affects: "Empresas que compran o venden en China.", source: S.truce },
  { date: "2026-12-23", headline: "Trump aún no decide si firma la ley que frena la venta de chips avanzados a China. Tiene hasta el 1 de enero.", kind: "Hecho verificado", affects: "Empresas de chips y de tecnología.", source: S.chips },
  { date: "2026-12-23", headline: "En EE. UU., los precios que más mira la Fed subieron 3.8% en un año.", kind: "Hecho verificado", affects: "Las tasas de interés, tus préstamos y la bolsa.", source: S.pce },
  { date: "2026-12-23", headline: "En México, la inflación saltó a 4.68% anual, con frutas y verduras mucho más caras.", kind: "Hecho verificado", affects: "El gasto de las familias y las tasas en México.", source: S.inegi },
  { date: "2026-12-23", headline: "La economía de Canadá creció 0.2% en octubre; el adelanto de noviembre marca una baja de 0.1%.", kind: "Hecho verificado", affects: "Empleos, tasas y el dólar canadiense.", source: S.statcanGdp },
  { date: "2026-12-21", headline: "El bono de EE. UU. a 10 años volvió a pagar más de 5%.", kind: "Hecho verificado", affects: "Hipotecas, acciones de crecimiento, oro y fondos de bonos.", source: S.h15 },
  { date: "2026-12-17", headline: "Banco de México dejó su tasa en 6.25%.", kind: "Hecho verificado", affects: "El peso mexicano y los préstamos en México.", source: S.banxico },
];

export const sources = S;
