/** Shows the pre-rendered result for a ticker and fills in the price row. Text only, nothing stored. */
import { priceCheck, NOT_VERIFIED, type Figures } from "../lib/checks";

export function setupAnalyzer() {
  const root = document.querySelector<HTMLElement>("[data-analyzer]");
  if (!root) return;
  const ticker = root.querySelector<HTMLInputElement>("[data-ticker]")!;
  const price = root.querySelector<HTMLInputElement>("[data-price]")!;
  const years = root.querySelector<HTMLSelectElement>("[data-years]")!;
  const message = root.querySelector<HTMLElement>("[data-message]")!;

  const run = () => {
    const symbol = ticker.value.trim().toUpperCase();
    root.querySelectorAll<HTMLElement>("[data-result]").forEach((r) => (r.hidden = true));
    if (!/^[A-Z][A-Z.-]{0,9}$/.test(symbol)) {
      message.textContent = "Escribe un ticker, por ejemplo NVDA.";
      return;
    }
    const result = root.querySelector<HTMLElement>(`[data-result="${symbol}"]`);
    if (!result) {
      message.textContent = `${symbol}: ${NOT_VERIFIED}. Todavía no tenemos su 10-K (los fondos como VOO no presentan 10-K).`;
      return;
    }
    // Only the verified earnings per share travels to the browser; absent means unverified.
    const eps = result.dataset.eps ? { value: Number(result.dataset.eps), periodEnd: "", tag: "", phrase: "" } : null;
    const check = priceCheck({ epsDiluted: { current: eps, prior: null } }, Number(price.value));
    const row = result.querySelector<HTMLElement>("[data-price-row]")!;
    row.dataset.status = check.status;
    result.querySelector("[data-price-mark]")!.textContent = { pasa: "PASA", "no-pasa": "NO PASA", "no-verificado": "NO VERIFICADO" }[check.status];
    result.querySelector("[data-price-detail]")!.textContent = check.detail;
    result.querySelector("[data-horizon]")!.textContent =
      `Tu horizonte: ${years.selectedOptions[0].text}. No cambia las cifras: un informe anual cuenta el pasado, no el futuro.`;
    result.hidden = false;
    message.textContent = `Resultado de ${symbol} listo.`;
    result.focus({ preventScroll: true });
    result.scrollIntoView({ block: "start" });
  };

  root.querySelectorAll<HTMLElement>("[data-human]").forEach((box) => {
    const q1 = box.querySelector<HTMLInputElement>("[data-q1]")!;
    const q2 = box.querySelector<HTMLInputElement>("[data-q2]")!;
    const out = box.querySelector<HTMLElement>("[data-summary]")!;
    box.querySelector("[data-summarize]")!.addEventListener("click", () => {
      const seen = q1.value.trim();
      const decision = q2.value.trim();
      if (!seen) {
        out.hidden = false;
        out.querySelector("[data-line1]")!.textContent = "Escribe primero qué viste tú en la vida real.";
        out.querySelector("[data-line2]")!.textContent = "";
        return;
      }
      const label = box.dataset.simulated ? "Dato simulado" : "Dato verificado";
      out.querySelector("[data-line1]")!.textContent = `${label}: ${box.dataset.fact}. Contexto humano: “${seen}”.`;
      out.querySelector("[data-line2]")!.textContent = `Decisión a revisar: ${decision || "todavía no escribiste qué haría el gerente"}.`;
      out.hidden = false;
    });
    box.querySelector("[data-rag]")!.addEventListener("click", () => {
      box.querySelector("[data-rag-msg]")!.textContent = "Próximamente: sube tu 10-K y pregunta con cita exacta.";
    });
  });

  root.querySelector("[data-run]")!.addEventListener("click", run);
  root.querySelector<HTMLButtonElement>("[data-demo]")!.addEventListener("click", (event) => {
    ticker.value = (event.currentTarget as HTMLButtonElement).dataset.demo ?? "";
    price.value = "40";
    run();
  });
  [ticker, price].forEach((input) => input.addEventListener("keydown", (e) => e.key === "Enter" && run()));
}
