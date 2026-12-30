/**
 * Datos escritos y revisados a mano, cada uno con su fuente.
 * No hay APIs nuevas: para actualizar la página se edita este archivo.
 * Cada dato tiene fecha de vencimiento; al pasar, la página muestra "No verificado todavía".
 */
export type Source = { name: string; url: string };

export const VERIFIED_ON = "2026-12-29";
export const NOT_VERIFIED = "No verificado todavía";

const S = {
  close: { name: "AP (en Yahoo Finance)", url: "https://finance.yahoo.com/markets/world-indices/articles/major-us-stock-indexes-fared-213323473.html" },
  live: { name: "Yahoo Finance, mercado del 29 de diciembre", url: "https://finance.yahoo.com/markets/live/stock-market-today-tuesday-december-29-dow-sp-500-nasdaq-123917494.html" },
  bond: { name: "Reuters (en Yahoo Finance), resumen del cierre", url: "https://finance.yahoo.com/markets/stocks/articles/wall-st-set-muted-open-133414180.html" },
  memory: { name: "Yahoo Finance, sobre chips de memoria", url: "https://finance.yahoo.com/markets/stocks/articles/trendforce-sees-memory-price-gains-203942757.html" },
  trade: { name: "Reuters (en Investing.com)", url: "https://www.investing.com/news/economic-indicators/us-goods-trade-deficit-hits-a-record-on-ailed-imports-surge-5104794" },
  chips: { name: "Yahoo Finance, sobre la ley de chips", url: "https://finance.yahoo.com/markets/article/trump-wont-sign-chip-export-control-bill-saying-it-does-serious-damage-to-us-china-relations-221512574.html" },
  confidence: { name: "Reuters (en Yahoo Finance), sobre los consumidores", url: "https://finance.yahoo.com/economy/articles/us-consumer-confidence-falls-december-151855587.html" },
  claims: { name: "Oficina de Empleo y Capacitación de EE. UU. (calendario de publicación)", url: "https://oui.doleta.gov/unemploy/claims_arch.asp" },
  ism: { name: "ISM (calendario oficial de publicación)", url: "https://www.ismworld.org/supply-management-news-and-reports/reports/rob-report-calendar/" },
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
  census: { name: "Oficina del Censo de EE. UU. (calendario de Gasto en Construcción)", url: "https://www.census.gov/construction/c30/release.html" },
  statcanGdp: { name: "Statistics Canada", url: "https://www150.statcan.gc.ca/n1/daily-quotidien/261223/dq261223a-eng.htm" },
  inegi: { name: "INEGI", url: "https://www.inegi.org.mx/contenidos/saladeprensa/boletines/2026/inpc/inpc_1q2026_12.pdf" },
  oil: { name: "Yahoo Finance (precios pasados del petróleo)", url: "https://finance.yahoo.com/quote/CL=F/history/" },
} satisfies Record<string, Source>;

/** Pilar 1. `day` es el día de mercado que describe el resumen. */
export const TODAY = {
  day: "2026-12-29",
  dayLabel: "martes 29 de diciembre de 2026",
  what: {
    text: "Bajaron las bolsas de EE. UU.: S&P 500 −0.3% (7,393.40), Nasdaq Compuesto −0.6% (24,936.33) y Dow Jones −0.1% (50,455.94).",
    source: S.close,
  },
  why: {
    text: "Pesaron más las dudas sobre la inversión en inteligencia artificial —un hackeo a los modelos Gemini de Google y la nueva ley de chips para China— y la subida del rendimiento de los bonos de EE. UU. El ataque en Cuba quedó más en segundo plano: al no haber represalia militar, el mercado lo vio como un riesgo contenido.",
    source: S.bond,
  },
  light: {
    color: "amarillo" as const,
    label: "Amarillo: precaución",
    reason: "La bajada fue pequeña, pero el rendimiento de los bonos llegó a su nivel más alto desde el 4 de diciembre y las dudas sobre la inversión en IA no se disipan; el riesgo de Cuba, por ahora, se ve contenido.",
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
  { date: "2026-12-31", time: "08:30", country: "Estados Unidos", importance: "baja", topic: "empleo",
    name: "Peticiones semanales de desempleo (semana que terminó el 26 de dic)", previous: "181,000 (semana del 19 dic)", expected: "189,000 (consenso, Investing.com)",
    meaning: "Más peticiones: se está perdiendo más empleo. Menos peticiones: el mercado laboral aguanta.", source: S.claims },
  { date: "2027-01-04", time: "10:00", country: "Estados Unidos", importance: "baja", topic: "pib",
    name: "Gasto en construcción de noviembre", previous: "+1.7% (octubre)", expected: NOT_VERIFIED,
    meaning: "Más alto: se está construyendo más. Más bajo: la construcción se frena.", source: S.census },
  { date: "2027-01-05", time: "10:00", country: "Estados Unidos", importance: "media", topic: "pib",
    name: "ISM Manufacturero de diciembre", previous: "55.4 (noviembre, dato de Investing.com)", expected: NOT_VERIFIED,
    meaning: "Arriba de 50: la manufactura crece. Abajo de 50: se contrae.", source: S.ism },
];

/** Último día que el calendario de arriba fue revisado. */
export const CALENDAR_COVERS_UNTIL = "2027-01-05";

export const BANKS = [
  { id: "fed", name: "Fed (EE. UU.)", rate: "4.00% a 4.25%", change: "Subió 0.25 puntos el 9 de diciembre", next: "26 y 27 de enero de 2027", expires: "2027-01-26",
    market: "Sube: el 29 de diciembre, según CME FedWatch, el mercado daba 82% de probabilidad a otra subida en enero. Es una apuesta del mercado, no un hecho.",
    source: S.fed, nextSource: S.fomc, marketSource: S.live },
  { id: "boc", name: "Banco de Canadá", rate: "2.75%", change: "Subió 0.25 puntos el 9 de diciembre", next: "27 de enero de 2027", expires: "2027-01-26",
    market: NOT_VERIFIED, source: S.boc, nextSource: S.boc, marketSource: null },
  { id: "banxico", name: "Banxico (México)", rate: "6.25%", change: "Se quedó igual el 17 de diciembre", next: "11 de febrero de 2027", expires: "2027-02-10",
    market: NOT_VERIFIED, source: S.banxico, nextSource: S.banxicoCal, marketSource: null },
];

export const BONDS_US = {
  date: "24 de diciembre de 2026",
  expires: "2026-12-31",
  two: "4.85%",
  ten: "5.04%",
  curve: "Normal: prestar a 10 años paga un poco más que a 2 años (0.19 puntos de diferencia).",
  source: S.h15,
};

export const MACRO = [
  { item: "Inflación (cuánto suben los precios)", trend: "Igual", effect: "Presiona", why: "En EE. UU. sigue en 3.7% anual, y eso empuja a la Fed a mantener tasas altas.", expires: "2027-01-12", source: S.cpi },
  { item: "Empleo", trend: "Se frena", effect: "Mixto", why: "En noviembre casi no hubo empleos nuevos (−6,000) y el desempleo fue de 4.0%.", expires: "2027-01-07", source: S.jobs },
  { item: "Crecimiento (PIB)", trend: "Sube", effect: "Ayuda", why: "La economía de EE. UU. creció 4.3% a ritmo anual, frente a 2.2% el trimestre anterior.", expires: "2027-01-27", source: S.gdp },
  { item: "Tasas de interés", trend: "Sube", effect: "Presiona", why: "La Fed y el Banco de Canadá subieron sus tasas: pedir prestado cuesta más.", expires: "2027-01-26", source: S.fed },
  { item: "Dólar de EE. UU.", trend: "Sube", effect: "Presiona", why: "Banxico reportó que el dólar se fortaleció; eso pesa en las ventas de EE. UU. al extranjero.", expires: "2027-01-07", source: S.banxico },
  { item: "Petróleo", trend: "Baja", effect: "Ayuda", why: "El 29 de diciembre el petróleo de EE. UU. (entrega en febrero) cerró en US$78.62, abajo de los US$79.89 del día anterior.", expires: "2026-12-31", source: S.oil },
];

export type NewsItem = { date: string; headline: string; kind: "Hecho verificado" | "Opinión"; affects: string; source: Source };

export const NEWS: NewsItem[] = [
  { date: "2026-12-29", headline: "El rendimiento del bono de EE. UU. a 10 años llegó a 5.105% durante la sesión, su nivel más alto desde el 4 de diciembre.", kind: "Hecho verificado", affects: "Hipotecas, préstamos y acciones de crecimiento.", source: S.bond },
  { date: "2026-12-29", headline: "Una consultora prevé que los chips de memoria subirán de precio más despacio. Las acciones de Micron cayeron.", kind: "Hecho verificado", affects: "Empresas de chips y de inteligencia artificial.", source: S.memory },
  { date: "2026-12-28", headline: "EE. UU. atacó una instalación militar y un astillero en La Habana, Cuba.", kind: "Hecho verificado", affects: "El ánimo de los inversionistas, los viajes y el petróleo.", source: S.live },
  { date: "2026-12-28", headline: "En noviembre, EE. UU. compró en mercancías US$162,700 millones más de lo que vendió. Es un récord.", kind: "Hecho verificado", affects: "El cálculo del crecimiento de EE. UU. y el dólar.", source: S.trade },
  { date: "2026-12-27", headline: "Trump no firmará la nueva ley que limita la venta de chips a China, pero dejará que entre en vigor.", kind: "Hecho verificado", affects: "Empresas de chips y de tecnología.", source: S.chips },
  { date: "2026-12-23", headline: "En EE. UU., los precios que más mira la Fed subieron 3.8% en un año.", kind: "Hecho verificado", affects: "Las tasas de interés, tus préstamos y la bolsa.", source: S.pce },
  { date: "2026-12-23", headline: "En México, la inflación saltó a 4.68% anual, con frutas y verduras mucho más caras.", kind: "Hecho verificado", affects: "El gasto de las familias y las tasas en México.", source: S.inegi },
  { date: "2026-12-23", headline: "La economía de Canadá creció 0.2% en octubre; el adelanto de noviembre marca una baja de 0.1%.", kind: "Hecho verificado", affects: "Empleos, tasas y el dólar canadiense.", source: S.statcanGdp },
  { date: "2026-12-22", headline: "Los consumidores de EE. UU. están menos confiados: su índice bajó de 102.4 a 92.2 en diciembre.", kind: "Hecho verificado", affects: "Las ventas de las tiendas y la economía.", source: S.confidence },
];

export const sources = S;
