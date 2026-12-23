/** Portfolio rebalancer. Reads the inputs, writes results as text. Nothing is stored or sent. */
import { rebalance, usd, type Row } from "../lib/rebalance";

const sign = (n: number) => `${n >= 0 ? "+" : "-"}${Math.abs(n).toFixed(1)} pts`;
const verbs: Record<Row["action"], string> = { comprar: "Falta", vender: "Sobra", mantener: "En meta" };

export function setupPortfolio() {
  const root = document.querySelector<HTMLElement>("[data-portfolio]");
  if (!root) return;
  const tag = root.querySelector<HTMLElement>("[data-portfolio-tag]")!;
  const message = root.querySelector<HTMLElement>("[data-portfolio-message]")!;
  const alert = root.querySelector<HTMLElement>("[data-portfolio-alert]")!;
  const table = root.querySelector<HTMLElement>("[data-portfolio-table]")!;
  const total = root.querySelector<HTMLElement>("[data-portfolio-total]")!;
  const rows = Array.from(root.querySelectorAll<HTMLElement>("[data-asset]"));
  let edited = false;

  const update = () => {
    tag.textContent = edited ? "✍️ Tus cifras: las escribes tú, no están verificadas" : "🎲 Simulado · ejemplo inventado de US$ 248,630";
    const result = rebalance(rows.map((row) => ({
      symbol: row.dataset.asset ?? "",
      current: row.querySelector<HTMLInputElement>("[data-current]")!.value,
      targetPct: row.querySelector<HTMLInputElement>("[data-target]")!.value,
    })));
    if (!result.ok) {
      message.textContent = result.error;
      table.hidden = true;
      alert.hidden = true;
      total.textContent = "";
      return;
    }
    message.textContent = "";
    table.hidden = false;
    total.textContent = `Total: ${usd(result.totalCents)}`;
    alert.hidden = !result.alert;
    alert.textContent = `${edited ? "" : "Ejemplo simulado: "}Tu portafolio se movió ${result.totalDriftPct.toFixed(1)}% de tu meta, ¿quieres rebalancear?`;
    result.rows.forEach((r) => {
      const out = root.querySelector<HTMLElement>(`[data-out="${r.symbol}"]`);
      if (!out) return;
      out.dataset.action = r.action;
      const set = (key: string, text: string) => { out.querySelector(`[data-${key}]`)!.textContent = text; };
      set("pct", `${r.currentPct.toFixed(1)}%`);
      set("goal", `${r.targetPct.toFixed(1)}%`);
      set("drift", sign(r.driftPts));
      set("action", verbs[r.action]);
      set("amount", r.action === "mantener" ? "—" : usd(r.tradeCents));
    });
  };

  root.addEventListener("input", () => { edited = true; update(); });
  update();
}
