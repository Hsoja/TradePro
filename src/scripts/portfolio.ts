/** Portfolio section. Writes results as text and SVG, and sends nothing.
 * The rebalancer figures are never stored. Positions are saved only in this browser, through lib/portfolio-storage. */
import { FORMAT_ERROR, badFormat, decimalText, fieldError, rebalance, usd, type Row } from "../lib/rebalance";
import {
  MAX_POSITIONS, futureDated, futureWarning, instrumentName, isDay, localDay, lossWarning, metrics,
  money, parseAmount, price, signedMoney, signedPct, summarize, tone, validatePosition, valueBySymbol, withMark,
  type Draft, type Loss, type Position,
} from "../lib/positions";
import { deleteAllPositions, loadPositions, savePositions, watchPositions } from "../lib/portfolio-storage";
import { getCryptoStats, type CryptoStats, type CryptoSymbol } from "../lib/market-data";

/** Symbols CoinGecko covers; only these rows get a volatility cell. */
const CRYPTO_SYMBOLS: CryptoSymbol[] = ["BITSTAMP:BTCUSD", "BITSTAMP:ETHUSD"];
const isCrypto = (symbol: string): symbol is CryptoSymbol => (CRYPTO_SYMBOLS as string[]).includes(symbol);

const sign = (n: number) => `${n >= 0 ? "+" : "-"}${Math.abs(n).toFixed(1)} pts`;
const verbs: Record<Row["action"], string> = { comprar: "Falta", vender: "Sobra", mantener: "En meta" };

/** Marks a field as wrong and ties it to the message that says why; `null` removes both.
 * A field's fixed hint (`data-hint`) stays tied to it either way. */
function flag(input: HTMLInputElement, messageId: string | null) {
  if (messageId) input.setAttribute("aria-invalid", "true");
  else input.removeAttribute("aria-invalid");
  const described = [input.dataset.hint, messageId].filter(Boolean).join(" ");
  if (described) input.setAttribute("aria-describedby", described);
  else input.removeAttribute("aria-describedby");
}

function setupRebalancer() {
  const root = document.querySelector<HTMLElement>("[data-portfolio]");
  if (!root) return;
  const tag = root.querySelector<HTMLElement>("[data-portfolio-tag]")!;
  const message = root.querySelector<HTMLElement>("[data-portfolio-message]")!;
  const alert = root.querySelector<HTMLElement>("[data-portfolio-alert]")!;
  const table = root.querySelector<HTMLElement>("[data-portfolio-table]")!;
  const total = root.querySelector<HTMLElement>("[data-portfolio-total]")!;
  const rows = Array.from(root.querySelectorAll<HTMLElement>("[data-asset]"));
  let edited = false;

  const read = (row: HTMLElement) => ({
    symbol: row.dataset.asset ?? "",
    current: row.querySelector<HTMLInputElement>("[data-current]")!.value,
    targetPct: row.querySelector<HTMLInputElement>("[data-target]")!.value,
  });
  const fields = rows.flatMap((row) => [
    { row, key: "current" as const, input: row.querySelector<HTMLInputElement>("[data-current]")! },
    { row, key: "targetPct" as const, input: row.querySelector<HTMLInputElement>("[data-target]")! },
  ]);
  const errorOf = ({ row, key }: (typeof fields)[number]) => fieldError(read(row), key);
  /** The error of each marked field, as it read when the visitor left it. */
  const flaggedErrors = () => fields.filter((f) => f.input.hasAttribute("aria-invalid")).map((f) => f.input.dataset.error).join(" ");
  /** Unchanged text is not rewritten, so it isn't announced twice. */
  const say = (text: string) => {
    if (message.textContent !== text) message.textContent = text;
  };

  /** Figures only; with any wrong one there is no result. The message is written apart. */
  const update = () => {
    tag.textContent = edited ? "✍️ Tus cifras: las escribes tú, no están verificadas" : "🎲 Simulado · ejemplo inventado de US$ 248,630";
    const result = rebalance(rows.map(read));
    if (!result.ok) {
      table.hidden = true;
      alert.hidden = true;
      total.textContent = "";
      return result;
    }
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
    return result;
  };

  // While typing no new error is announced; corrected fields lose their mark.
  root.addEventListener("input", () => {
    edited = true;
    fields.forEach((f) => { if (!errorOf(f)) flag(f.input, null); });
    update();
    say(flaggedErrors());
  });
  // The error waits until the visitor finishes typing. "blur" also covers text typed back
  // to what it was, which fires no "change".
  fields.forEach((f) => {
    const check = () => {
      const error = errorOf(f);
      f.input.dataset.error = error ?? "";
      flag(f.input, error ? message.id : null);
      const result = update();
      say(flaggedErrors() || (result.ok ? "" : result.error));
    };
    f.input.addEventListener("change", check);
    f.input.addEventListener("blur", check);
  });
  update();
}

// ---------------------------------------------------------------- positions

const MISSING = "Falta precio";
const NO_SAVE = "No se pudo guardar en este navegador. Lo que ves se perderá al recargar.";
const NO_DELETE = "No se pudo borrar en este navegador. Tus posiciones guardadas siguen intactas y van a reaparecer al recargar.";

const day = (iso: string) => new Intl.DateTimeFormat("es", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));
const amount = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 8 });

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text = "") {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.textContent = text;
  return node;
}

function svg(tag: string, attrs: Record<string, string | number>, text = "") {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, String(value)));
  node.textContent = text;
  return node;
}

/** Chart text must fit a narrow screen: huge figures are abbreviated there (the table keeps them in full). */
const HUGE = 1e9;
const short = (n: number) =>
  n >= 1e15 ? n.toExponential(2) : n.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 2 });
const chartMoney = (n: number) => (n < HUGE ? money(n) : `US$ ${short(n)}`);
const chartPct = (n: number) => (Math.abs(n) < HUGE ? signedPct(n) : `${n > 0 ? "+" : "-"}${short(Math.abs(n))}%`);

/** One horizontal bar. `start` and `width` are percentages of the chart width.
 * `value` is read aloud in full; `shown` is what gets drawn. */
type Bar = { label: string; value: string; shown: string; start: number; width: number; tone: string };

const BAR_ROW = 60;

/** Name, figure and bar go on separate lines, so they can't run into each other. */
function drawBars(chart: SVGElement, title: string, bars: Bar[], zeroLine = false) {
  chart.setAttribute("height", String(bars.length * BAR_ROW));
  chart.setAttribute("aria-label", `${title}. ${bars.map((b) => `${b.label}: ${b.value}`).join("; ")}`);
  const nodes = bars.flatMap((bar, i) => {
    const top = i * BAR_ROW;
    const row = [
      svg("text", { x: 0, y: top + 14 }, bar.label),
      svg("text", { x: "100%", y: top + 32, "text-anchor": "end" }, bar.shown),
      svg("rect", { x: `${bar.start}%`, y: top + 40, width: `${bar.width}%`, height: 10, rx: 4, class: "pos-bar", "data-tone": bar.tone }),
    ];
    // The zero mark stays beside the bar, away from the text.
    if (zeroLine) row.push(svg("line", { x1: "50%", x2: "50%", y1: top + 36, y2: top + 54, class: "pos-zero" }));
    return row;
  });
  chart.replaceChildren(...nodes);
}

function setupPositions() {
  const root = document.querySelector<HTMLElement>("[data-positions]");
  if (!root) return;
  const find = <T extends Element = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const field = (name: keyof Draft) => find<HTMLInputElement>(`[data-pos-field="${name}"]`);
  const fields = ["entryPrice", "quantity", "entryDate", "markPrice"] as const;
  const message = find("[data-pos-message]");
  const markMessage = find("[data-pos-mark-message]");
  const storageNote = find("[data-pos-storage]");
  const lossNote = find("[data-pos-loss]");
  const futureNote = find("[data-pos-future]");
  const empty = find("[data-pos-empty]");
  const results = find("[data-pos-results]");
  const list = find("[data-pos-list]");
  const rows = find("[data-pos-rows]");
  const clear = find<HTMLButtonElement>("[data-pos-clear]");
  const valueChart = find<SVGElement>("[data-pos-value-chart]");
  const pnlChart = find<SVGElement>("[data-pos-pnl-chart]");

  let positions: Position[] = [];
  /** Saved data that could not be loaded and is still there until the next successful save or delete. */
  let loss: Loss | null = null;
  /** A write failed, so the screen and what is saved may differ. A refused delete that leaves the
   * screen as it was doesn't count. */
  let unsaved = false;
  /** Something is saved in this browser: positions, or data that could not be loaded. A failed write
   * leaves it as it was. */
  let stored = false;
  /** The current-price fields on screen, each with its button. */
  let editors: { holds: (node: Node) => boolean; discard: () => void }[] = [];
  /** BTC/ETH volatility, fetched once the portfolio holds a crypto position. null until it answers. */
  let cryptoStats: Record<CryptoSymbol, CryptoStats> | null = null;
  /** True once the CoinGecko request has been sent, so it is never repeated on later renders. */
  let cryptoRequested = false;

  /** Drops what was typed and not confirmed, except beside `target`; `null` drops it everywhere. */
  const leaveFor = (target: Node | null) => editors.forEach((editor) => {
    if (!target || !editor.holds(target)) editor.discard();
  });

  const showLoss = () => {
    lossNote.textContent = loss ? lossWarning(loss, positions.length) : "";
    lossNote.hidden = !loss;
  };

  /** Brings the notes up to date after writing `written` to storage. `failure` is what to say when it
   * didn't work. When it did, the message is cleared too, so an earlier failure doesn't stay on screen. */
  const settle = (done: boolean, written: Position[], failure: string) => {
    unsaved = !done;
    if (done) stored = written.length > 0;
    if (done && loss) {
      loss = null;
      showLoss();
    }
    if (done) message.textContent = "";
    storageNote.textContent = done ? "" : failure;
    return done;
  };
  const persist = () => settle(savePositions(positions), positions, NO_SAVE);

  /** One line for each current price still wrong. Unchanged text is not rewritten, so it isn't announced twice. */
  const showMarkErrors = () => {
    const wrong = Array.from(list.querySelectorAll<HTMLInputElement>('input[aria-invalid="true"]'));
    const text = wrong.map((input) => input.dataset.error).join(" ");
    if (markMessage.textContent !== text) markMessage.textContent = text;
  };

  const stat = (key: string, text: string, direction?: string) => {
    const node = find(`[data-pos-${key}]`);
    node.textContent = text;
    if (direction) node.dataset.tone = direction;
  };

  /** "Cargando…" until the CoinGecko answer is in; "no disponible" if it came back without this coin. */
  const volatilityText = (symbol: CryptoSymbol) => {
    if (cryptoStats === null) return "Cargando…";
    const stats = cryptoStats[symbol];
    return stats === null ? "no disponible" : `${stats.volatilityPct.toFixed(1)}%`;
  };

  /** Fetches BTC and ETH volatility once the portfolio holds a crypto position, never more than once,
   * and never only for the coin the visitor holds (docs/SECURITY.md, "External data exception"). */
  const requestCryptoStats = () => {
    if (cryptoRequested) return;
    cryptoRequested = true;
    getCryptoStats().then((stats) => {
      cryptoStats = stats;
      renderResults();
    });
  };

  /** Read-only views: totals, charts and table. */
  const renderResults = () => {
    const sum = summarize(positions);
    stat("value", sum.valueUsd === null ? MISSING : money(sum.valueUsd));
    stat("cost", sum.costUsd === null ? MISSING : money(sum.costUsd));
    stat("pnl", sum.pnlUsd === null ? MISSING : signedMoney(sum.pnlUsd), sum.pnlUsd === null ? "flat" : tone(sum.pnlUsd));
    stat("pct", sum.pnlPct === null ? MISSING : signedPct(sum.pnlPct), sum.pnlPct === null ? "flat" : tone(sum.pnlPct));
    stat("note", sum.missing ? `Sin precio actual: ${sum.missing} de ${positions.length}. No entran en los totales ni en el valor por activo.` : "Totales calculados con los precios que escribiste.");

    const future = futureWarning(futureDated(positions, localDay(new Date())));
    if (futureNote.textContent !== future) futureNote.textContent = future;
    futureNote.hidden = !future;

    const slices = valueBySymbol(positions);
    find("[data-pos-value-empty]").hidden = slices.length > 0;
    drawBars(valueChart, "Valor por activo", slices.map((s) => {
      const share = `${s.sharePct.toFixed(1)}%`;
      return {
        label: s.name, value: `${money(s.valueUsd)} · ${share}`, shown: `${chartMoney(s.valueUsd)} · ${share}`,
        start: 0, width: s.sharePct, tone: "value",
      };
    }));

    const all = positions.map(metrics);
    const largest = Math.max(0, ...all.map((m) => Math.abs(m.pnlPct ?? 0)));
    drawBars(pnlChart, "PNL por ciento de cada posición", positions.map((p, i) => {
      const pct = all[i].pnlPct;
      const width = pct === null || largest === 0 ? 0 : (Math.abs(pct) / largest) * 50;
      return {
        label: `${i + 1}. ${instrumentName(p.symbol)}`,
        value: pct === null ? MISSING : signedPct(pct),
        shown: pct === null ? MISSING : chartPct(pct),
        start: pct !== null && pct < 0 ? 50 - width : 50,
        width,
        tone: pct === null ? "flat" : tone(pct),
      };
    }), true);

    rows.replaceChildren(...positions.map((p, i) => {
      const m = all[i];
      const row = el("tr");
      const name = el("th");
      name.scope = "row";
      name.append(el("strong", "", `${i + 1}. ${instrumentName(p.symbol)}`), el("span", "pos-sub", `Desde ${day(p.entryDate)}`));
      const cell = (label: string, text: string, sub = "", direction = "") => {
        const td = el("td", "mono");
        td.dataset.label = label;
        const main = el("span", direction ? "pos-tone" : "", text);
        if (direction) main.dataset.tone = direction;
        td.append(main);
        if (sub) td.append(el("span", "pos-sub", sub));
        return td;
      };
      row.append(
        name,
        cell("Cantidad", amount(p.quantity)),
        cell("Precio de entrada", price(p.entryPrice)),
        cell("Precio actual (mark)", p.markPrice === null ? MISSING : price(p.markPrice), p.markPrice === null ? "" : p.markDate ? `Puesto por ti el ${day(p.markDate)}` : "Puesto por ti"),
        cell("PNL %", m.pnlPct === null ? MISSING : signedPct(m.pnlPct), m.pnlUsd === null ? "" : signedMoney(m.pnlUsd), m.pnlPct === null ? "" : tone(m.pnlPct)),
        cell("Valor de la posición", m.valueUsd === null ? MISSING : money(m.valueUsd)),
        cell("Volatilidad (30d)", isCrypto(p.symbol) ? volatilityText(p.symbol) : "—"),
      );
      return row;
    }));
  };

  /** The editable list is rebuilt only when positions are added or removed, so typing keeps its focus. */
  const render = () => {
    empty.hidden = positions.length > 0;
    results.hidden = positions.length === 0;
    clear.hidden = positions.length === 0 && !loss;
    editors = [];
    list.replaceChildren(...positions.map((p, i) => {
      const name = instrumentName(p.symbol);
      const item = el("li", "qa-inputs");

      const about = el("p");
      about.append(el("strong", "", `${i + 1}. ${name}`), el("span", "pos-sub", `${amount(p.quantity)} a ${price(p.entryPrice)} · ${day(p.entryDate)}`));

      const label = el("label", "", "Precio actual (US$)");
      const input = el("input");
      input.type = "text";
      input.inputMode = "decimal";
      input.autocomplete = "off";
      // The position as last confirmed. Only Enter or the button confirms: typing changes nothing before.
      let kept = p;
      let unconfirmed = false;
      const savedText = () => (kept.markPrice === null ? "" : decimalText(kept.markPrice));
      input.value = savedText();
      input.setAttribute("aria-label", `Precio actual (US$) de la posición ${i + 1}, ${name}`);
      input.dataset.hint = "pos-mark-hint pos-mark-confirm";
      flag(input, null);
      const wrong = (value: string) => value.trim() !== "" && parseAmount(value) === null;
      input.addEventListener("input", () => {
        unconfirmed = true;
        if (!wrong(input.value)) {
          flag(input, null);
          showMarkErrors();
        }
      });
      /** Confirms the typed price; empty text removes it. Text that can't be read is explained, not saved. */
      const save = () => {
        if (!unconfirmed) return;
        if (wrong(input.value)) {
          const why = badFormat(input.value) ? FORMAT_ERROR : "escribe un precio actual mayor que 0.";
          const left = kept.markPrice === null ? "Sigue sin precio actual." : "Se conserva el precio anterior.";
          input.dataset.error = `Posición ${i + 1}, ${name}: ${why} ${left}`;
          flag(input, markMessage.id);
          showMarkErrors();
          return;
        }
        unconfirmed = false;
        kept = positions[i] = withMark(positions[i], input.value, localDay(new Date()));
        persist();
        renderResults();
      };
      /** Puts the saved price back in place of what was typed, and drops its error. */
      const discard = () => {
        if (!unconfirmed) return;
        unconfirmed = false;
        input.value = savedText();
        flag(input, null);
        showMarkErrors();
      };
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter" && !event.isComposing) save();
      });
      label.append(input);

      const saveButton = el("button", "qa-btn", "Guardar precio");
      saveButton.type = "button";
      saveButton.setAttribute("aria-label", `Guardar precio de la posición ${i + 1}, ${name}`);
      saveButton.addEventListener("click", save);
      const mark = el("div", "pos-mark");
      mark.append(label, saveButton);
      editors.push({ holds: (node) => label.contains(node) || saveButton.contains(node), discard });

      const remove = el("button", "qa-btn qa-btn-ghost", "Borrar");
      remove.type = "button";
      remove.dataset.posRemove = "";
      remove.setAttribute("aria-label", `Borrar la posición ${i + 1}, ${name}`);
      remove.addEventListener("click", () => {
        if (!window.confirm(`¿Borrar la posición ${i + 1}, ${name}? No se puede deshacer.`)) return;
        const left = positions.filter((_, j) => j !== i);
        drop(left, () => savePositions(left), `Posición de ${name} borrada.`);
        const next = list.querySelectorAll<HTMLButtonElement>("[data-pos-remove]")[Math.min(i, positions.length - 1)];
        (next ?? field("entryPrice")).focus();
      });

      item.append(about, mark, remove);
      return item;
    }));
    // After the rebuild: the new fields carry no errors.
    showMarkErrors();
    renderResults();
  };

  /** Deletes by writing with `write`. `left` replaces the list only if that worked, or if nothing is
   * saved (`stored`), so nothing can come back on reload. */
  const drop = (left: Position[], write: () => boolean, success: string) => {
    // Read before writing: settle() overwrites it.
    const wasUnsaved = unsaved;
    const failure = stored ? NO_DELETE : NO_SAVE;
    const done = settle(write(), left, failure);
    message.textContent = done ? success : failure;
    if (!done && stored) {
      // The screen stays as it was, so whether it differs from what is saved doesn't change.
      unsaved = wasUnsaved;
      return;
    }
    positions = left;
    render();
  };

  const add = () => {
    if (positions.length >= MAX_POSITIONS) {
      message.textContent = `Puedes registrar hasta ${MAX_POSITIONS} posiciones.`;
      return;
    }
    fields.forEach((name) => flag(field(name), null));
    const checked = validatePosition({
      symbol: find<HTMLButtonElement>('[data-symbols] button[aria-pressed="true"]').dataset.symbol,
      entryPrice: field("entryPrice").value,
      quantity: field("quantity").value,
      entryDate: field("entryDate").value,
      markPrice: field("markPrice").value,
    }, localDay(new Date()));
    if (!checked.ok) {
      message.textContent = checked.error;
      if (checked.field !== "symbol") {
        flag(field(checked.field), message.id);
        field(checked.field).focus();
      }
      return;
    }
    positions.push(checked.position);
    fields.forEach((name) => { field(name).value = ""; });
    message.textContent = persist() ? `Posición de ${instrumentName(checked.position.symbol)} registrada.` : NO_SAVE;
    if (isCrypto(checked.position.symbol)) requestCryptoStats();
    render();
  };

  /** True when the value typed in an entry field would now be accepted. */
  const fixed = (name: (typeof fields)[number], value: string) => {
    if (name === "entryDate") return isDay(value) && value <= localDay(new Date());
    return (name === "markPrice" && value.trim() === "") || parseAmount(value) !== null;
  };

  const load = (restored = false) => {
    // Coming back with "back" must not throw away positions that were never saved.
    if (restored && unsaved) return;
    const saved = loadPositions();
    unsaved = false;
    // The list was just read again: a notice about an earlier failed write no longer applies.
    if (message.textContent === NO_SAVE || message.textContent === NO_DELETE) message.textContent = "";
    positions = saved.positions;
    loss = saved.loss;
    stored = positions.length > 0 || loss !== null;
    showLoss();
    storageNote.textContent = saved.available
      ? ""
      : "Este navegador no permite guardar datos. Puedes registrar posiciones, pero se borrarán al recargar.";
    if (positions.some((p) => isCrypto(p.symbol))) requestCryptoStats();
    render();
  };

  field("entryDate").max = localDay(new Date());
  find("[data-pos-add]").addEventListener("click", add);
  fields.forEach((name) => field(name).addEventListener("keydown", (event) => {
    if (event.key === "Enter") add();
  }));
  fields.forEach((name) => field(name).addEventListener("input", () => {
    const input = field(name);
    if (!input.hasAttribute("aria-invalid") || !fixed(name, input.value)) return;
    flag(input, null);
    message.textContent = "";
  }));
  clear.addEventListener("click", () => {
    if (!window.confirm("¿Borrar todas las posiciones guardadas en este navegador?")) return;
    drop([], deleteAllPositions, "Se borraron todas las posiciones.");
    field("entryPrice").focus();
  });
  // A typed price that wasn't confirmed is dropped when the visitor goes elsewhere: the focus lands
  // on something else, or a click or tap ends outside its field and button. "blur" alone can't tell:
  // it also fires when the iPhone keyboard is closed with "Listo", and when Safari gets a click on a
  // button: it doesn't focus the button but what contains it (<main> has a tabindex).
  let pressed: Node | null = null;
  document.addEventListener("pointerdown", (event) => { pressed = event.target as Node; }, true);
  // A swipe that scrolls ends in "pointercancel", so it drops nothing.
  document.addEventListener("pointerup", () => { if (pressed) leaveFor(pressed); }, true);
  // Focus on a container of the list isn't going elsewhere: a click there is judged by "pointerup".
  document.addEventListener("focusin", (event) => {
    const node = event.target as Node;
    if (!node.contains(list)) leaveFor(node);
  });
  // Clicks inside a chart (a third-party iframe) never reach the page, but the focus moves there.
  const checkFrame = () => window.setTimeout(() => {
    if (document.activeElement instanceof HTMLIFrameElement) leaveFor(null);
  }, 0);
  window.addEventListener("blur", checkFrame);
  list.addEventListener("focusout", checkFrame);
  watchPositions(load);
  load();
}

export function setupPortfolio() {
  setupRebalancer();
  setupPositions();
}
