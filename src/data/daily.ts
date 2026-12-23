/**
 * Datos escritos y revisados a mano, cada uno con su fuente.
 * No hay APIs nuevas: para actualizar la página se edita este archivo.
 * Cada dato tiene fecha de vencimiento; al pasar, la página muestra "No verificado todavía".
 */
export type Source = { name: string; url: string };

export const VERIFIED_ON = "2026-12-22";
export const NOT_VERIFIED = "No verificado todavía";

const S = {
  apClose: { name: "Associated Press (en Yahoo Finance)", url: "https://finance.yahoo.com/markets/world-indices/articles/major-us-stock-indexes-fared-212427266.html" },
  fool: { name: "The Motley Fool", url: "https://www.fool.com/coverage/stock-market-today/2026/12/22/stock-market-today-dec-22-ai-stocks-tumble-as-congress-passes-sweeping-china-chip-restrictions/" },
  fed: { name: "Reserva Federal", url: "https://www.federalreserve.gov/newsevents/pressreleases/monetary20261209a.htm" },
  fomc: { name: "Calendario de la Reserva Federal", url: "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm" },
  boc: { name: "Banco de Canadá", url: "https://www.bankofcanada.ca/2026/12/fad-press-release-2026-12-09/" },
  banxico: { name: "Banco de México", url: "https://www.banxico.org.mx/publicaciones-y-prensa/anuncios-de-las-decisiones-de-politica-monetaria/anuncios-politica-monetaria-t.html" },
  h15: { name: "Reserva Federal, informe H.15", url: "https://www.federalreserve.gov/releases/h15/" },
  fedOdds: { name: "The Nation (Tailandia)", url: "https://www.nationthailand.com/business/trading-investment/40074902" },
  cpi: { name: "Oficina de Estadísticas Laborales de EE. UU.", url: "https://www.bls.gov/news.release/cpi.nr0.htm" },
  jobs: { name: "Oficina de Estadísticas Laborales de EE. UU.", url: "https://www.bls.gov/news.release/empsit.nr0.htm" },
  gdp: { name: "Oficina de Análisis Económico de EE. UU.", url: "https://www.bea.gov/news/2026/gdp-second-estimate-and-corporate-profits-3rd-quarter-2026" },
  pce: { name: "Oficina de Análisis Económico de EE. UU.", url: "https://www.bea.gov/news/2026/personal-income-and-outlays-october-2026" },
  durable: { name: "Oficina del Censo de EE. UU.", url: "https://www.census.gov/manufacturing/m3/adv/current/index.html" },
  statcanCal: { name: "Statistics Canada", url: "https://www150.statcan.gc.ca/n1/dai-quo/cal2-eng.htm" },
  statcanGdp: { name: "Statistics Canada", url: "https://www150.statcan.gc.ca/n1/daily-quotidien/261130/dq261130b-eng.htm" },
  inegi: { name: "INEGI", url: "https://www.inegi.org.mx/contenidos/saladeprensa/boletines/2026/inpc/inpc_1q2026_11.pdf" },
  inegiNov: { name: "INEGI", url: "https://www.inegi.org.mx/contenidos/saladeprensa/boletines/2026/inpc/inpc_2q2026_12.pdf" },
  oil: { name: "Investing.com (precios pasados del petróleo)", url: "https://www.investing.com/commodities/crude-oil-historical-data" },
} satisfies Record<string, Source>;

/** Pilar 1. `day` es el día de mercado que describe el resumen. */
export const TODAY = {
  day: "2026-12-22",
  dayLabel: "martes 22 de diciembre de 2026",
  what: {
    text: "Bajaron las bolsas de EE. UU.: S&P 500 −0.4% (7,318), Nasdaq Compuesto −1.1% (24,746) y Dow Jones casi igual.",
    source: S.apClose,
  },
  why: {
    text: "Cayeron las empresas de chips tras una ley de EE. UU. que limita vender a China los más avanzados.",
    source: S.apClose,
  },
  light: {
    color: "amarillo" as const,
    label: "Amarillo: precaución",
    reason: "Cayó sobre todo la tecnología y mañana salen datos importantes.",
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
  { date: "2026-12-23", time: "07:00", country: "México", importance: "media", topic: "inflacion",
    name: "Inflación, primera quincena de diciembre", previous: "3.88% anual (noviembre completo)", expected: NOT_VERIFIED,
    meaning: "Más alta: Banco de México tendría menos espacio para bajar su tasa. Más baja: más espacio para bajarla.", source: S.inegi },
  { date: "2026-12-23", time: "08:30", country: "Estados Unidos", importance: "alta", topic: "inflacion",
    name: "Inflación PCE de noviembre (la que más mira la Fed)", previous: "3.8% anual (octubre)", expected: NOT_VERIFIED,
    meaning: "Más alta de lo esperado: suele presionar a la bolsa porque las tasas pueden subir. Más baja: suele dar alivio.", source: S.pce },
  { date: "2026-12-23", time: "08:30", country: "Estados Unidos", importance: "alta", topic: "pib",
    name: "PIB del tercer trimestre (cálculo final)", previous: "4.3% a ritmo anual (cálculo anterior)", expected: NOT_VERIFIED,
    meaning: "Más alto: la economía creció más. Más bajo: creció menos de lo que se pensaba.", source: S.gdp },
  { date: "2026-12-23", time: "08:30", country: "Estados Unidos", importance: "media", topic: "pedidos",
    name: "Pedidos de bienes duraderos de noviembre (cosas que duran años)", previous: "+0.2% (octubre)", expected: NOT_VERIFIED,
    meaning: "Más altos: las empresas y familias están pidiendo más. Más bajos: están frenando.", source: S.durable },
  { date: "2026-12-23", time: "08:30", country: "Canadá", importance: "alta", topic: "pib",
    name: "PIB de octubre (todo lo que produce el país)", previous: NOT_VERIFIED, expected: "+0.2% (adelanto oficial)",
    meaning: "Más alto: la economía va más fuerte y las tasas podrían seguir altas. Más bajo: se está frenando.", source: S.statcanGdp },
  { date: "2026-12-23", time: "08:30", country: "Canadá", importance: "baja", topic: "empleo",
    name: "Empleos y sueldos en empresas, octubre", previous: NOT_VERIFIED, expected: NOT_VERIFIED,
    meaning: "Más empleos y sueldos: la gente puede gastar más. Menos: gasta menos.", source: S.statcanCal },
];

/** Último día que el calendario de arriba fue revisado. */
export const CALENDAR_COVERS_UNTIL = "2026-12-28";

export const BANKS = [
  { id: "fed", name: "Fed (EE. UU.)", rate: "4.00% a 4.25%", change: "Subió 0.25 puntos el 9 de diciembre", next: "26 y 27 de enero de 2027", expires: "2027-01-26",
    market: "Sube: el 21 de diciembre los operadores daban cerca de 85% de probabilidad a otra subida en enero. Es una apuesta del mercado, no un hecho.",
    source: S.fed, nextSource: S.fomc, marketSource: S.fedOdds },
  { id: "boc", name: "Banco de Canadá", rate: "2.75%", change: "Subió 0.25 puntos el 9 de diciembre", next: "27 de enero de 2027", expires: "2027-01-26",
    market: NOT_VERIFIED, source: S.boc, nextSource: S.boc, marketSource: null },
  { id: "banxico", name: "Banxico (México)", rate: "6.25%", change: "Se quedó igual el 17 de diciembre", next: NOT_VERIFIED, expires: "2027-02-04",
    market: NOT_VERIFIED, source: S.banxico, nextSource: null, marketSource: null },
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
  { item: "Crecimiento (PIB)", trend: "Sube", effect: "Ayuda", why: "La economía de EE. UU. creció 4.3% a ritmo anual, frente a 2.2% el trimestre anterior.", expires: "2026-12-23", source: S.gdp },
  { item: "Tasas de interés", trend: "Sube", effect: "Presiona", why: "La Fed y el Banco de Canadá subieron sus tasas: pedir prestado cuesta más.", expires: "2027-01-26", source: S.fed },
  { item: "Dólar de EE. UU.", trend: "Sube", effect: "Presiona", why: "Banxico reportó que el dólar se fortaleció; eso pesa en las ventas de EE. UU. al extranjero.", expires: "2027-01-07", source: S.banxico },
  { item: "Petróleo", trend: "Sube", effect: "Presiona", why: "Subió en la última semana: transportar y producir sale más caro.", expires: "2026-12-29", source: S.oil },
];

export type NewsItem = { date: string; headline: string; kind: "Hecho verificado" | "Opinión"; affects: string; source: Source };

export const NEWS: NewsItem[] = [
  { date: "2026-12-22", headline: "Las acciones de chips cayeron tras una ley que limita vender chips avanzados a China.", kind: "Hecho verificado", affects: "Empresas de tecnología, el Nasdaq y los fondos que siguen al S&P 500.", source: S.apClose },
  { date: "2026-12-22", headline: "El Nasdaq perdió 1.1% y el S&P 500 0.4%, cortando cuatro días seguidos de subidas.", kind: "Hecho verificado", affects: "Portafolios con acciones de EE. UU.", source: S.fool },
  { date: "2026-12-21", headline: "El bono de EE. UU. a 10 años volvió a pagar más de 5%.", kind: "Hecho verificado", affects: "Hipotecas, acciones de crecimiento, oro y fondos de bonos.", source: S.h15 },
  { date: "2026-12-17", headline: "Banco de México dejó su tasa en 6.25%.", kind: "Hecho verificado", affects: "El peso mexicano y los préstamos en México.", source: S.banxico },
];

export const sources = S;
