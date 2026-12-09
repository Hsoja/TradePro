/**
 * Pure rules for the company analyzer. A missing figure is `null` and stays "unverified":
 * nothing is calculated from it and it is never replaced with 0.
 */

export const NOT_VERIFIED = "no verificado - no se calcula, no se rellena con 0";

export type Figure = { value: number; periodEnd: string; tag: string; phrase: string };
export type Pair = { current: Figure | null; prior: Figure | null };
export type Figures = Record<string, Pair>;
export type Status = "pasa" | "no-pasa" | "no-verificado";
export type Check = { id: string; question: string; status: Status; detail: string; used: Figure[] };
export type Flag = { id: string; question: string; plain: string; raised: boolean | null; detail: string; used: Figure[] };

export const LIMITS = { margin: 0.1, debtYears: 3, cashVsProfit: 0.8, peLow: 20, peHigh: 30 };

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
export const money = (x: number) => `US$ ${(x / 1e9).toLocaleString("en-US", { maximumFractionDigits: 2 })} mil M`;
const growth = (now: number, before: number) => (before > 0 ? now / before - 1 : null);
const signed = (x: number) => `${x >= 0 ? "+" : ""}${pct(x)}`;

const get = (f: Figures, key: string, when: keyof Pair = "current") => f[key]?.[when] ?? null;
const all = (...items: (Figure | null)[]) => (items.every(Boolean) ? (items as Figure[]) : null);

/** Long term + current debt, plus commercial paper when the filing reports it apart. */
export function totalDebt(f: Figures, when: keyof Pair) {
  const parts = all(get(f, "debtLongTerm", when), get(f, "debtShortTerm", when));
  if (!parts) return null;
  const paper = get(f, "commercialPaper", when);
  if (paper && parts[1].tag !== "us-gaap:DebtCurrent") parts.push(paper);
  return { value: parts.reduce((sum, p) => sum + p.value, 0), used: parts };
}

const check = (id: string, question: string, result: { ok: boolean; detail: string; used: Figure[] } | null): Check =>
  result
    ? { id, question, status: result.ok ? "pasa" : "no-pasa", detail: result.detail, used: result.used }
    : { id, question, status: "no-verificado", detail: NOT_VERIFIED, used: [] };

/** The four checks that come only from the annual report. Price is handled by `priceCheck`. */
export function filingChecks(f: Figures): Check[] {
  const revenue = all(get(f, "revenue"), get(f, "revenue", "prior"));
  const margin = all(get(f, "operatingIncome"), get(f, "revenue"));
  const debt = totalDebt(f, "current");
  const operating = get(f, "operatingIncome");
  const cash = all(get(f, "operatingCashFlow"), get(f, "capex"));
  const g = revenue && growth(revenue[0].value, revenue[1].value);

  return [
    check("revenue", "¿Ingresos creciendo?", revenue && g !== null ? {
      ok: g > 0, used: revenue,
      detail: `${money(revenue[1].value)} → ${money(revenue[0].value)} (${signed(g)}). Pasa si crece.`,
    } : null),
    check("margin", "¿Margen sano?", margin && margin[1].value > 0 ? {
      ok: margin[0].value / margin[1].value >= LIMITS.margin, used: margin,
      detail: `Margen operativo ${pct(margin[0].value / margin[1].value)}. Pasa desde ${pct(LIMITS.margin)}, una referencia aproximada: el promedio de EE. UU. ronda 13% y cambia mucho por industria (las tiendas ganan poco por venta).`,
    } : null),
    check("debt", "¿Deuda controlada?", debt && operating ? {
      ok: operating.value > 0 ? debt.value / operating.value <= LIMITS.debtYears : debt.value === 0,
      used: [...debt.used, operating],
      detail: operating.value > 0
        ? `Deuda ${money(debt.value)} = ${(debt.value / operating.value).toFixed(1)} años de utilidad operativa. Pasa hasta ${LIMITS.debtYears} (regla simple, sin fuente oficial).`
        : `Deuda ${money(debt.value)} y la operación pierde dinero.`,
    } : null),
    check("cash", "¿Genera efectivo?", cash ? {
      ok: cash[0].value - cash[1].value > 0, used: cash,
      detail: `Efectivo de la operación menos inversión en equipo: ${money(cash[0].value - cash[1].value)}. Pasa si es positivo.`,
    } : null),
  ];
}

/** The user's price against the verified earnings per share: Quant-lab's simple P/E rule. */
export function priceCheck(f: Figures, price: number): Check {
  const eps = get(f, "epsDiluted");
  const question = "¿Precio vs valor razonable?";
  if (!eps || !(price > 0) || !Number.isFinite(price)) return check("price", question, null);
  if (eps.value <= 0) {
    return { id: "price", question, status: "no-pasa", used: [eps], detail: "La empresa no tiene ganancia por acción positiva: no hay P/E que comparar." };
  }
  const pe = price / eps.value;
  const reading = pe <= LIMITS.peLow ? "baja" : pe >= LIMITS.peHigh ? "alta" : "intermedia";
  return {
    id: "price", question, used: [eps],
    status: pe < LIMITS.peHigh ? "pasa" : "no-pasa",
    detail: `Con tu precio de US$ ${price.toFixed(2)} pagas ${pe.toFixed(1)} veces la ganancia anual por acción (lectura ${reading}). Pasa si es menor que ${LIMITS.peHigh}. Es una regla simple, no un valor razonable: no mira el crecimiento ni el sector.`,
  };
}

export function redFlags(f: Figures): Flag[] {
  const flag = (id: string, question: string, plain: string, result: { raised: boolean; detail: string; used: Figure[] } | null): Flag =>
    ({ id, question, plain, ...(result ?? { raised: null, detail: NOT_VERIFIED, used: [] }) });

  const ar = all(get(f, "receivables"), get(f, "receivables", "prior"), get(f, "revenue"), get(f, "revenue", "prior"));
  const arG = ar && growth(ar[0].value, ar[1].value);
  const revG = ar && growth(ar[2].value, ar[3].value);
  const paper = all(get(f, "netIncome"), get(f, "operatingCashFlow"));
  const revenue = all(get(f, "revenue"), get(f, "revenue", "prior"));
  const debtNow = totalDebt(f, "current");
  const debtBefore = totalDebt(f, "prior");

  return [
    flag("receivables", "¿Las cuentas por cobrar crecen más rápido que los ingresos?",
      "Es como anotar muchas ventas “fiadas” que todavía nadie pagó.",
      ar && arG !== null && revG !== null ? {
        raised: arG > revG, used: ar,
        detail: `Por cobrar ${signed(arG)} frente a ingresos ${signed(revG)}.`,
      } : null),
    flag("paper-profit", "¿Gana en papel pero no tiene efectivo?",
      "Dice que ganó dinero, pero la caja no se llenó igual.",
      paper ? {
        raised: paper[0].value > 0 && paper[1].value < LIMITS.cashVsProfit * paper[0].value, used: paper,
        detail: `Ganancia ${money(paper[0].value)}; efectivo de la operación ${money(paper[1].value)}. La señal salta si el efectivo es menos de 80% de la ganancia (umbral ilustrativo).`,
      } : null),
    flag("debt-up", "¿La deuda sube mientras los ingresos bajan?",
      "Pide más prestado justo cuando vende menos.",
      revenue && debtNow && debtBefore ? {
        raised: debtNow.value > debtBefore.value && revenue[0].value < revenue[1].value,
        used: [...debtNow.used, ...debtBefore.used, ...revenue],
        detail: `Deuda ${money(debtBefore.value)} → ${money(debtNow.value)}; ingresos ${money(revenue[1].value)} → ${money(revenue[0].value)}.`,
      } : null),
  ];
}

/** 0–100 only when all three signals could be checked. */
export function riskScore(flags: Flag[]) {
  if (flags.some((x) => x.raised === null)) return { score: null, level: "unknown" as const, label: NOT_VERIFIED };
  const score = Math.round((flags.filter((x) => x.raised).length / flags.length) * 100);
  if (score <= 30) return { score, level: "ok" as const, label: "Sin señales raras" };
  if (score < 70) return { score, level: "watch" as const, label: "Revisar" };
  return { score, level: "alert" as const, label: "Ojo, revisar a fondo" };
}
