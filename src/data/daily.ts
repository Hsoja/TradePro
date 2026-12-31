/**
 * Datos escritos y revisados a mano, cada uno con su fuente.
 * No hay APIs nuevas: para actualizar la página se edita este archivo.
 * Cada dato tiene fecha de vencimiento; al pasar, la página muestra "No verificado todavía".
 */
export type Source = { name: string; url: string };

export const VERIFIED_ON = "2026-12-31";
export const NOT_VERIFIED = "No verificado todavía";

const S = {
  live: { name: "Yahoo Finance, mercado del 29 de diciembre", url: "https://finance.yahoo.com/markets/live/stock-market-today-tuesday-december-29-dow-sp-500-nasdaq-123917494.html" },
  apClose: { name: "AP (en Yahoo Finance)", url: "https://finance.yahoo.com/news/major-us-stock-indexes-fared-220624000.html" },
  yearEnd: { name: "Yahoo Finance, mercado del 31 de diciembre", url: "https://finance.yahoo.com/markets/live/stock-market-today-dow-sp-500-nasdaq-notch-single-digit-gains-in-2026-despite-late-year-slump-210149147.html" },
  iran: { name: "Reuters (en Yahoo Finance), sobre el petróleo", url: "https://finance.yahoo.com/news/oil-prices-rise-more-2-015302131.html" },
  copper: { name: "Reuters (en Investing.com)", url: "https://www.investing.com/news/stock-market-news/copper-miners-rise-as-trump-announces-tariffs-on-refined-copper-imports-5108582" },
  yields: { name: "Yahoo Finance, sobre los bonos (Stocktwits)", url: "https://finance.yahoo.com/economy/policy/articles/us-weekly-treasury-wrap-iran-171900603.html" },
  fedOdds: { name: "Yahoo Finance, nota de Stocktwits con CME FedWatch", url: "https://finance.yahoo.com/economy/policy/articles/morgan-stanley-sees-3-rate-124934716.html" },
  claimsNew: { name: "Departamento de Trabajo de EE. UU.", url: "https://oui.doleta.gov/press/2026/123126.pdf" },
  minutes: { name: "Reserva Federal, actas de diciembre", url: "https://www.federalreserve.gov/monetarypolicy/fomcminutes20261209.htm" },
  construction: { name: "Oficina del Censo de EE. UU.", url: "https://www.census.gov/construction/c30/release.html" },
  ism: { name: "ISM (calendario oficial de publicación)", url: "https://www.ismworld.org/supply-management-news-and-reports/reports/rob-report-calendar/" },
  jolts: { name: "Oficina de Estadísticas Laborales de EE. UU.", url: "https://www.bls.gov/news.release/jolts.nr0.htm" },
  usTrade: { name: "Oficina de Análisis Económico de EE. UU.", url: "https://www.bea.gov/data/intl-trade-investment/international-trade-goods-and-services" },
  canTrade: { name: "Statistics Canada (calendario)", url: "https://www150.statcan.gc.ca/n1/dai-quo/cal2-eng.htm" },
  orders: { name: "Oficina del Censo de EE. UU.", url: "https://www.census.gov/manufacturing/m3/prel/pdf/s-i-o.pdf" },
  memory: { name: "Yahoo Finance, sobre chips de memoria", url: "https://finance.yahoo.com/markets/stocks/articles/trendforce-sees-memory-price-gains-203942757.html" },
  chips: { name: "Yahoo Finance, sobre la ley de chips", url: "https://finance.yahoo.com/markets/article/trump-wont-sign-chip-export-control-bill-saying-it-does-serious-damage-to-us-china-relations-221512574.html" },
  fed: { name: "Reserva Federal", url: "https://www.federalreserve.gov/newsevents/pressreleases/monetary20261209a.htm" },
  fomc: { name: "Calendario de la Reserva Federal", url: "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm" },
  boc: { name: "Banco de Canadá", url: "https://www.bankofcanada.ca/2026/12/fad-press-release-2026-12-09/" },
  banxico: { name: "Banco de México", url: "https://www.banxico.org.mx/publicaciones-y-prensa/anuncios-de-las-decisiones-de-politica-monetaria/%7B14AC4FB4-390E-3B0C-BA3D-C035E78959FF%7D.pdf" },
  banxicoCal: { name: "Calendario 2027 del Banco de México", url: "https://www.banxico.org.mx/politica-monetaria/d/%7B3B4BDA5B-E7E8-E414-2066-DA0CB3F7C36F%7D.pdf" },
  h15: { name: "Reserva Federal, informe H.15", url: "https://www.federalreserve.gov/releases/h15/" },
  cpi: { name: "Oficina de Estadísticas Laborales de EE. UU.", url: "https://www.bls.gov/news.release/cpi.nr0.htm" },
  jobs: { name: "Oficina de Estadísticas Laborales de EE. UU.", url: "https://www.bls.gov/news.release/empsit.nr0.htm" },
  gdp: { name: "Oficina de Análisis Económico de EE. UU.", url: "https://www.bea.gov/news/2026/gdp-third-estimate-industries-corporate-profits-state-gdp-and-state-personal-income-3rd" },
  pce: { name: "Oficina de Análisis Económico de EE. UU.", url: "https://www.bea.gov/news/2026/personal-income-and-outlays-november-2026" },
} satisfies Record<string, Source>;

/** Pilar 1. `day` es el día de mercado que describe el resumen. */
export const TODAY = {
  day: "2026-12-31",
  dayLabel: "jueves 31 de diciembre de 2026",
  what: {
    text: "Bajaron las bolsas de EE. UU. en el último día del año: S&P 500 −0.9% (7,265.61), Nasdaq Compuesto −1.0% (24,493.17) y Dow Jones −0.9% (49,520.78). En todo 2026, el S&P 500 subió 6.1%.",
    source: S.apClose,
  },
  why: {
    text: "El petróleo subió por reportes de que EE. UU. evalúa volver a atacar a Irán. Eso sumó dudas sobre la inflación y sobre qué hará la Reserva Federal con las tasas en 2027.",
    source: S.yearEnd,
  },
  light: {
    color: "rojo" as const,
    label: "Rojo: mucho cuidado",
    reason: "Fue la cuarta caída seguida, el petróleo subió fuerte y los rendimientos de los bonos siguen altos. Se operó poco por el feriado, y eso puede exagerar los movimientos.",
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
  { date: "2027-01-04", time: "10:00", country: "Estados Unidos", importance: "baja", topic: "pib",
    name: "Gasto en construcción de noviembre", previous: "+1.7% (octubre)", expected: NOT_VERIFIED,
    meaning: "Más alto: se está construyendo más. Más bajo: la construcción se frena.", source: S.construction },
  { date: "2027-01-05", time: "10:00", country: "Estados Unidos", importance: "media", topic: "pib",
    name: "ISM Manufacturero de diciembre", previous: "55.4 (noviembre)", expected: NOT_VERIFIED,
    meaning: "Arriba de 50: la manufactura crece. Abajo de 50: se contrae.", source: S.ism },
  { date: "2027-01-05", time: "10:00", country: "Estados Unidos", importance: "media", topic: "empleo",
    name: "Vacantes de empleo (JOLTS) de noviembre", previous: "7.7 millones (octubre)", expected: NOT_VERIFIED,
    meaning: "Más vacantes: las empresas siguen buscando gente. Menos: el empleo se enfría.", source: S.jolts },
  { date: "2027-01-07", time: "08:30", country: "Estados Unidos", importance: "baja", topic: "empleo",
    name: "Peticiones semanales de desempleo (semana que termina el 2 de ene)", previous: "188,000 (semana del 26 dic)", expected: NOT_VERIFIED,
    meaning: "Más peticiones: se está perdiendo más empleo. Menos peticiones: el mercado laboral aguanta.", source: S.claimsNew },
  { date: "2027-01-07", time: "08:30", country: "Estados Unidos", importance: "media", topic: "pib",
    name: "Comercio exterior de noviembre", previous: "Déficit de US$120,300 millones (octubre)", expected: NOT_VERIFIED,
    meaning: "Un déficit más grande significa que se compró afuera mucho más de lo que se vendió.", source: S.usTrade },
  { date: "2027-01-07", time: "08:30", country: "Canadá", importance: "media", topic: "pib",
    name: "Comercio de mercancías de noviembre", previous: "Superávit de C$4,500 millones (octubre)", expected: NOT_VERIFIED,
    meaning: "Superávit: Canadá vendió más de lo que compró. Menos superávit puede pesar en el crecimiento.", source: S.canTrade },
  { date: "2027-01-07", time: "10:00", country: "Estados Unidos", importance: "media", topic: "pib",
    name: "ISM de Servicios de diciembre", previous: "55.8 (noviembre)", expected: NOT_VERIFIED,
    meaning: "Arriba de 50: los servicios crecen. Abajo de 50: se contraen.", source: S.ism },
  { date: "2027-01-07", time: "10:00", country: "Estados Unidos", importance: "baja", topic: "pedidos",
    name: "Pedidos a las fábricas de noviembre", previous: "+1.0% (octubre)", expected: NOT_VERIFIED,
    meaning: "Más pedidos: las fábricas tendrán más trabajo. Menos: se frenan.", source: S.orders },
];

/** Último día que el calendario de arriba fue revisado. */
export const CALENDAR_COVERS_UNTIL = "2027-01-07";

export const BANKS = [
  { id: "fed", name: "Fed (EE. UU.)", rate: "4.00% a 4.25%", change: "Subió 0.25 puntos el 9 de diciembre", next: "26 y 27 de enero de 2027", expires: "2027-01-26",
    market: "Sube: el 31 de diciembre, según CME FedWatch, el mercado daba 87% de probabilidad a otra subida en enero. Es una apuesta del mercado, no un hecho.",
    source: S.fed, nextSource: S.fomc, marketSource: S.fedOdds },
  { id: "boc", name: "Banco de Canadá", rate: "2.75%", change: "Subió 0.25 puntos el 9 de diciembre", next: "27 de enero de 2027", expires: "2027-01-26",
    market: NOT_VERIFIED, source: S.boc, nextSource: S.boc, marketSource: null },
  { id: "banxico", name: "Banxico (México)", rate: "6.25%", change: "Se quedó igual el 17 de diciembre", next: "11 de febrero de 2027", expires: "2027-02-10",
    market: NOT_VERIFIED, source: S.banxico, nextSource: S.banxicoCal, marketSource: null },
];

export const BONDS_US = {
  date: "29 de diciembre de 2026",
  expires: "2027-01-05",
  two: "4.85%",
  ten: "5.07%",
  curve: "Normal: prestar a 10 años paga un poco más que a 2 años (0.22 puntos de diferencia).",
  source: S.h15,
};

export const MACRO = [
  { item: "Inflación (cuánto suben los precios)", trend: "Igual", effect: "Presiona", why: "En EE. UU. sigue en 3.7% anual, y eso empuja a la Fed a mantener tasas altas.", expires: "2027-01-12", source: S.cpi },
  { item: "Empleo", trend: "Se frena", effect: "Mixto", why: "En noviembre casi no hubo empleos nuevos (−6,000) y el desempleo fue de 4.0%.", expires: "2027-01-07", source: S.jobs },
  { item: "Crecimiento (PIB)", trend: "Sube", effect: "Ayuda", why: "La economía de EE. UU. creció 4.3% a ritmo anual, frente a 2.2% el trimestre anterior.", expires: "2027-01-27", source: S.gdp },
  { item: "Tasas de interés", trend: "Sube", effect: "Presiona", why: "La Fed y el Banco de Canadá subieron sus tasas: pedir prestado cuesta más.", expires: "2027-01-26", source: S.fed },
  { item: "Dólar de EE. UU.", trend: "Sube", effect: "Presiona", why: "Banxico reportó que el dólar se fortaleció; eso pesa en las ventas de EE. UU. al extranjero.", expires: "2027-01-07", source: S.banxico },
  { item: "Petróleo", trend: "Sube", effect: "Presiona", why: "El 31 de diciembre subió cerca de 6% por reportes de que EE. UU. evalúa atacar a Irán. El petróleo caro empuja la inflación.", expires: "2027-01-04", source: S.yearEnd },
];

export type NewsItem = { date: string; headline: string; kind: "Hecho verificado" | "Opinión"; affects: string; source: Source };

export const NEWS: NewsItem[] = [
  { date: "2026-12-31", headline: "El S&P 500 cerró el año con cuatro días seguidos de caídas. Aun así, ganó 6.1% en 2026.", kind: "Hecho verificado", affects: "Tus inversiones y fondos de retiro.", source: S.yearEnd },
  { date: "2026-12-31", headline: "El petróleo subió con fuerza: se dice que EE. UU. piensa atacar otra vez a Irán. Todavía no hay decisión.", kind: "Hecho verificado", affects: "La gasolina, los precios y las aerolíneas.", source: S.iran },
  { date: "2026-12-31", headline: "Desde el 1 de enero, traer cobre refinado a EE. UU. pagará un impuesto de 15%.", kind: "Hecho verificado", affects: "Autos, equipos eléctricos y empresas mineras.", source: S.copper },
  { date: "2026-12-31", headline: "En EE. UU., 188,000 personas pidieron por primera vez el pago por desempleo en una semana. Son 6,000 más que la anterior.", kind: "Hecho verificado", affects: "El empleo y las tasas de interés.", source: S.claimsNew },
  { date: "2026-12-31", headline: "El interés que paga el bono de EE. UU. a 10 años llegó a 5.18% durante el día.", kind: "Hecho verificado", affects: "Hipotecas, préstamos y acciones de crecimiento.", source: S.yields },
  { date: "2026-12-30", headline: "La Fed publicó las notas de su reunión: casi todos sus miembros creen que habrá que subir más las tasas.", kind: "Hecho verificado", affects: "Préstamos, tarjetas y la bolsa.", source: S.minutes },
  { date: "2026-12-29", headline: "Una consultora prevé que los chips de memoria subirán de precio más despacio. Las acciones de Micron cayeron.", kind: "Hecho verificado", affects: "Empresas de chips y de inteligencia artificial.", source: S.memory },
  { date: "2026-12-28", headline: "EE. UU. atacó una instalación militar y un astillero en La Habana, Cuba.", kind: "Hecho verificado", affects: "El ánimo de los inversionistas, los viajes y el petróleo.", source: S.live },
  { date: "2026-12-27", headline: "Trump no firmará la nueva ley que limita la venta de chips a China, pero dejará que entre en vigor.", kind: "Hecho verificado", affects: "Empresas de chips y de tecnología.", source: S.chips },
  { date: "2026-12-23", headline: "En EE. UU., los precios que más mira la Fed subieron 3.8% en un año.", kind: "Hecho verificado", affects: "Las tasas de interés, tus préstamos y la bolsa.", source: S.pce },
];

export const sources = S;
