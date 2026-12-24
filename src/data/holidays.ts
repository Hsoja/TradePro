/**
 * Feriados y medias jornadas de las bolsas del tablero, escritos a mano (sin API).
 * Revisado el 2026-12-23. Cubre hasta HOLIDAYS_COVER_UNTIL; después hay que actualizarlo.
 * Solo días entre semana. En "half" va la hora local de cierre de ese día.
 *
 * Fuentes:
 * - NYSE: nyse.com/trade/hours-calendars
 * - TSX: tsx.com/trading/calendars-and-trading-hours/calendar
 * - LSE: londonstockexchange.com/equities-trading/business-days (el cierre empieza a las 12:30)
 * - Xetra: cashmarket.deutsche-boerse.com, calendario de negociación 2026 y 2027
 * - TSE: jpx.co.jp/english/corporate/about-jpx/calendar
 * - HKEX: circulares CT/075/25 y CT/077/26 y página de horarios (media jornada hasta las 12:00,
 *   más una subasta de cierre de unos minutos)
 */
export const HOLIDAYS_COVER_UNTIL = "2027-12-31";

export type Holidays = { closed: string[]; half: Record<string, string> };

export const HOLIDAYS: Record<string, Holidays> = {
  nyse: {
    closed: ["2026-12-25", "2027-01-01", "2027-01-18", "2027-02-15", "2027-03-26", "2027-05-31", "2027-06-18", "2027-07-05", "2027-09-06", "2027-11-25", "2027-12-24"],
    half: { "2026-12-24": "13:00", "2027-11-26": "13:00" },
  },
  tsx: {
    closed: ["2026-12-25", "2026-12-28", "2027-01-01", "2027-02-15", "2027-03-26", "2027-05-24", "2027-07-01", "2027-08-02", "2027-09-06", "2027-10-11", "2027-12-27", "2027-12-28"],
    half: { "2026-12-24": "13:00", "2027-12-24": "13:00" },
  },
  lse: {
    closed: ["2026-12-25", "2026-12-28", "2027-01-01", "2027-03-26", "2027-03-29", "2027-05-03", "2027-05-31", "2027-08-30", "2027-12-27", "2027-12-28"],
    half: { "2026-12-24": "12:30", "2026-12-31": "12:30", "2027-12-24": "12:30", "2027-12-31": "12:30" },
  },
  xetra: {
    closed: ["2026-12-24", "2026-12-25", "2026-12-31", "2027-01-01", "2027-03-26", "2027-03-29", "2027-12-24", "2027-12-31"],
    half: {},
  },
  tse: {
    closed: ["2026-12-31", "2027-01-01", "2027-01-11", "2027-02-11", "2027-02-23", "2027-03-22", "2027-04-29", "2027-05-03", "2027-05-04", "2027-05-05", "2027-07-19", "2027-08-11", "2027-09-20", "2027-09-23", "2027-10-11", "2027-11-03", "2027-11-23", "2027-12-31"],
    half: {},
  },
  hkex: {
    closed: ["2026-12-25", "2027-01-01", "2027-02-08", "2027-02-09", "2027-03-26", "2027-03-29", "2027-04-05", "2027-05-13", "2027-06-09", "2027-07-01", "2027-09-16", "2027-10-01", "2027-10-08", "2027-12-27"],
    half: { "2026-12-24": "12:00", "2026-12-31": "12:00", "2027-02-05": "12:00", "2027-12-24": "12:00", "2027-12-31": "12:00" },
  },
};
