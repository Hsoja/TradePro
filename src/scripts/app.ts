/**
 * Page behaviour. Only DOM properties and attributes are changed: no innerHTML,
 * no eval, and iframe URLs are only ever taken from our own markup and re-checked.
 */
import { WIDGET_HOST } from "../lib/tradingview";
import { formatDuration, sessionStatus, type Session } from "../lib/sessions";
import { setupAnalyzer } from "./analyzer";
import { setupPortfolio } from "./portfolio";
import { setupDaily } from "./daily";
import { startTrendField } from "./trend-field";

const SAFE_PREFIX = `${WIDGET_HOST}/embed-widget/`;

function isSafeWidgetUrl(url: string | null | undefined): url is string {
  return typeof url === "string" && url.startsWith(SAFE_PREFIX);
}

function loadIframe(frame: HTMLIFrameElement) {
  const pending = frame.dataset.src;
  if (isSafeWidgetUrl(pending) && !frame.getAttribute("src")) {
    frame.src = pending;
    frame.removeAttribute("data-src");
  }
}

const WIDGET_FAIL = "No se pudo cargar el widget, pero tu análisis sigue aquí.";
const WIDGET_TIMEOUT_MS = 15_000;

/** Cross-origin frames give no error event, so a widget that is visible, has a URL and has not
 * finished within the limit is reported as failed. The rest of the page is never touched. */
function watchWidgetLoading() {
  const watch = (box: HTMLElement, frame: HTMLIFrameElement) => {
    box.classList.add("is-loading");
    let timer = 0;
    const done = () => { window.clearTimeout(timer); box.classList.remove("is-loading", "is-failed"); };
    frame.addEventListener("load", done, { once: true });
    const start = () => {
      if (timer || !frame.getAttribute("src")) return;
      timer = window.setTimeout(() => {
        if (!box.classList.contains("is-loading")) return;
        box.classList.add("is-failed");
        const note = box.querySelector(".tv-loading");
        if (note) note.textContent = WIDGET_FAIL;
      }, WIDGET_TIMEOUT_MS);
    };
    if (!("IntersectionObserver" in window)) return start();
    new IntersectionObserver((entries, observer) => {
      if (entries.some((e) => e.isIntersecting)) { start(); if (timer) observer.disconnect(); }
    }).observe(box);
  };
  document.querySelectorAll<HTMLElement>("[data-widget]").forEach((box) => {
    const frame = box.querySelector("iframe");
    if (frame) watch(box, frame);
  });
}

function setupNav() {
  const toggle = document.querySelector<HTMLButtonElement>("[data-nav-toggle]");
  const nav = document.getElementById("site-nav");
  if (!toggle || !nav) return;
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("is-open")) {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.focus();
    }
  });
}

/** Accessible tabs: [data-tabs] > [role=tablist] > [role=tab][aria-controls] + [role=tabpanel] */
function setupTabs() {
  document.querySelectorAll<HTMLElement>("[data-tabs]").forEach((group) => {
    const tabs = Array.from(group.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const select = (tab: HTMLButtonElement, focus = false) => {
      tabs.forEach((t) => {
        const active = t === tab;
        t.setAttribute("aria-selected", String(active));
        t.tabIndex = active ? 0 : -1;
        const panel = document.getElementById(t.getAttribute("aria-controls") ?? "");
        if (!panel) return;
        panel.hidden = !active;
        if (active) panel.querySelectorAll("iframe").forEach(loadIframe);
      });
      if (focus) tab.focus();
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => select(tab));
      tab.addEventListener("keydown", (event) => {
        const keys: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 };
        if (event.key in keys) {
          event.preventDefault();
          select(tabs[(index + keys[event.key] + tabs.length) % tabs.length], true);
        } else if (event.key === "Home") {
          event.preventDefault();
          select(tabs[0], true);
        } else if (event.key === "End") {
          event.preventDefault();
          select(tabs[tabs.length - 1], true);
        }
      });
    });
  });
}

/** Symbol chips that swap the chart in [data-chart-target]. */
function setupSymbolSwitcher() {
  document.querySelectorAll<HTMLElement>("[data-symbols]").forEach((group) => {
    const container = document.getElementById(group.dataset.symbols ?? "");
    const label = document.getElementById(group.dataset.label ?? "");
    if (!container) return;
    group.querySelectorAll<HTMLButtonElement>("button[data-url]").forEach((button) => {
      button.addEventListener("click", () => {
        const url = button.dataset.url;
        const current = container.querySelector("iframe");
        if (!isSafeWidgetUrl(url) || !current) return;
        group.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", "false"));
        button.setAttribute("aria-pressed", "true");
        // Only the URL hash differs between symbols, and a hash change doesn't reload an
        // iframe, so swap in a fresh element (same sandbox and attributes) instead.
        const next = current.cloneNode(false) as HTMLIFrameElement;
        next.removeAttribute("data-src");
        next.title = `Gráfico de ${button.dataset.name ?? "mercado"}`;
        const box = current.parentElement;
        box?.classList.add("is-loading");
        next.addEventListener("load", () => box?.classList.remove("is-loading"), { once: true });
        next.src = url;
        current.replaceWith(next);
        if (label) label.textContent = button.dataset.name ?? "";
      });
    });
  });
}

/** Exchange session board: open/closed status, local time and countdown. */
function setupSessions() {
  const rows = Array.from(document.querySelectorAll<HTMLElement>("[data-session]"));
  if (!rows.length) return;
  const update = () => {
    const now = new Date();
    let openCount = 0;
    rows.forEach((row) => {
      const session: Session = {
        id: row.dataset.session ?? "",
        city: "",
        exchange: "",
        tz: row.dataset.tz ?? "UTC",
        open: row.dataset.open ?? "09:30",
        close: row.dataset.close ?? "16:00",
        closed: (row.dataset.closed ?? "").split(" "),
        half: Object.fromEntries((row.dataset.half ?? "").split(" ").map((h) => h.split("@"))),
        coversUntil: row.dataset.coversUntil,
      };
      const status = sessionStatus(session, now);
      if (status.open) openCount += 1;
      row.dataset.state = status.open ? "open" : "closed";
      const state = row.querySelector("[data-state-label]");
      const time = row.querySelector("[data-time]");
      const change = row.querySelector("[data-change]");
      if (state) {
        const label = status.open ? (status.earlyClose ? "Abierta, cierra antes" : "Abierta") : status.holiday ? "Feriado" : "Cerrada";
        state.textContent = status.holidaysChecked ? label : `${label} (feriados sin revisar)`;
      }
      if (time) time.textContent = status.localTime;
      if (change) change.textContent = `${status.open ? "Cierra en" : "Abre en"} ${formatDuration(status.minutesToChange)}`;
    });
    const summary = document.querySelector("[data-sessions-summary]");
    if (summary) summary.textContent = openCount === 0 ? "Todas las bolsas principales están cerradas" : `${openCount} de ${rows.length} bolsas abiertas ahora`;
  };
  update();
  window.setInterval(update, 30_000);
}

function setupClock() {
  const clock = document.querySelector("[data-toronto-clock]");
  if (!clock) return;
  const tick = () => {
    clock.textContent = new Intl.DateTimeFormat("es", {
      timeZone: "America/Toronto",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(new Date());
  };
  tick();
  window.setInterval(tick, 1000);
}

/** Counts ticked boxes in each thesis checklist. Nothing is stored. */
function setupChecklist() {
  document.querySelectorAll<HTMLElement>("[data-checklist]").forEach((list) => {
    const score = list.querySelector("[data-score]");
    list.addEventListener("change", () => {
      if (score) score.textContent = String(list.querySelectorAll("input:checked").length);
    });
  });
}

function init() {
  const canvas = document.querySelector<HTMLCanvasElement>("[data-trend-field]");
  if (canvas) startTrendField(canvas);
  watchWidgetLoading();
  setupNav();
  setupTabs();
  setupSymbolSwitcher();
  setupSessions();
  setupClock();
  setupChecklist();
  setupAnalyzer();
  setupPortfolio();
  setupDaily();
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
