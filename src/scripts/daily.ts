/** Ajusta la página al día de hoy. Solo lee lo que ya está en la página y cambia texto. */
import { TICKER_RE, dayLabel, inRange, isExpired, nextEvent, summaryIsCurrent, torontoParts, type Range, type Upcoming } from "../lib/daily";

const NOT_VERIFIED = "No verificado todavía";

function setupSummary(now: Date) {
  const box = document.querySelector<HTMLElement>("[data-summary-day]");
  if (!box) return;
  if (!summaryIsCurrent(box.dataset.summaryDay!, now)) box.classList.add("is-stale");
}

function setupExpiry(now: Date) {
  document.querySelectorAll<HTMLElement>("[data-expires]").forEach((el) => {
    if (isExpired(el.dataset.expires!, now)) el.classList.add("is-stale");
  });
}

type Row = Upcoming & { el: HTMLElement; name: string };

function setupCalendar(now: Date) {
  const rows: Row[] = Array.from(document.querySelectorAll<HTMLElement>("[data-event]")).map((el) => ({
    el,
    date: el.dataset.date!,
    time: el.dataset.time!,
    importance: el.dataset.importance as Upcoming["importance"],
    name: el.dataset.name!,
  }));
  if (!rows.length) return;
  const { day, time } = torontoParts(now);
  rows.forEach((r) => {
    const real = r.el.querySelector("[data-real]");
    const pending = r.date > day || (r.date === day && r.time > time);
    if (real) real.textContent = pending ? "Aún no sale" : NOT_VERIFIED;
  });

  const next = nextEvent(rows, now);
  const slot = document.querySelector("[data-next-event]");
  if (slot) {
    if (!next) slot.textContent = NOT_VERIFIED;
    else if (next.date === day) slot.textContent = `Hoy a las ${next.time} (Toronto): ${next.name}.`;
    else slot.textContent = `Hoy no quedan datos en nuestra lista. Lo siguiente: ${dayLabel(next.date)} a las ${next.time} (Toronto): ${next.name}.`;
  }

  const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-range]"));
  const empty = document.querySelector<HTMLElement>("[data-calendar-empty]");
  const table = document.querySelector<HTMLElement>("[data-calendar-table]");
  const covers = table?.dataset.coversUntil ?? "";
  const show = (range: Range) => {
    let visible = 0;
    rows.forEach((r) => {
      r.el.hidden = !inRange(r.date, day, range);
      if (!r.el.hidden) visible += 1;
    });
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.range === range)));
    if (table) table.hidden = visible === 0;
    if (empty) {
      empty.hidden = visible > 0;
      empty.textContent = day > covers ? `${NOT_VERIFIED}: nuestra lista no se ha actualizado para estas fechas.` : "No hay datos importantes en nuestra lista para este periodo.";
    }
  };
  buttons.forEach((b) => b.addEventListener("click", () => show(b.dataset.range as Range)));
  show("semana");
}

/** El concepto del día: el del primer dato importante de hoy; si no hay, rota por fecha. */
function setupConcept(now: Date) {
  const cards = Array.from(document.querySelectorAll<HTMLElement>("[data-concept]"));
  if (!cards.length) return;
  const { day } = torontoParts(now);
  const event = document.querySelector<HTMLElement>(`[data-event][data-date="${day}"][data-importance="alta"]`);
  const byEvent = cards.find((c) => c.dataset.concept === event?.dataset.topic);
  const chosen = byEvent ?? cards[Math.floor(Date.parse(`${day}T12:00:00Z`) / 86_400_000) % cards.length];
  cards.forEach((c) => (c.hidden = c !== chosen));
}

/** Lista para vigilar: vive en una variable, nunca se guarda ni se envía. */
function setupWatchlist() {
  const root = document.querySelector<HTMLElement>("[data-watchlist]");
  if (!root) return;
  const input = root.querySelector<HTMLInputElement>("[data-watch-input]")!;
  const message = root.querySelector<HTMLElement>("[data-watch-message]")!;
  const list = root.querySelector<HTMLElement>("[data-watch-list]")!;
  const tickers: string[] = [];

  const button = (label: string, action: () => void) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip";
    b.textContent = label;
    b.addEventListener("click", action);
    return b;
  };

  const render = () => {
    list.replaceChildren(
      ...tickers.map((t) => {
        const item = document.createElement("li");
        const name = document.createElement("strong");
        name.textContent = t;
        name.translate = false;
        item.append(
          name,
          button("Evaluar", () => {
            const field = document.querySelector<HTMLInputElement>("[data-ticker]");
            if (field) field.value = t;
            document.querySelector<HTMLButtonElement>("[data-run]")?.click();
            document.getElementById("analizar")?.scrollIntoView();
          }),
          button("Quitar", () => {
            tickers.splice(tickers.indexOf(t), 1);
            render();
          }),
        );
        return item;
      }),
    );
  };

  const add = () => {
    const value = input.value.trim().toUpperCase();
    if (!TICKER_RE.test(value)) {
      message.textContent = "Escribe un símbolo válido: letras o números, máximo 10. Ejemplo: AAPL.";
      return;
    }
    if (tickers.includes(value) || tickers.length >= 15) {
      message.textContent = tickers.includes(value) ? "Ese símbolo ya está en la lista." : "La lista admite hasta 15 símbolos.";
      return;
    }
    tickers.push(value);
    input.value = "";
    message.textContent = "";
    render();
  };

  root.querySelector("[data-watch-add]")!.addEventListener("click", add);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") add();
  });
}

export function setupDaily() {
  const now = new Date();
  setupSummary(now);
  setupExpiry(now);
  setupCalendar(now);
  setupConcept(now);
  setupWatchlist();
}
