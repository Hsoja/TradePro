import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BACKUP_KEYS, STORAGE_KEY, deleteAllPositions, savePositions } from "../src/lib/portfolio-storage";
import { INSTRUMENTS, instrumentName, serialize, type Position } from "../src/lib/positions";
import { setupPortfolio } from "../src/scripts/portfolio";

const NO_SAVE = "No se pudo guardar en este navegador. Lo que ves se perderá al recargar.";
const NO_DELETE = "No se pudo borrar en este navegador. Tus posiciones guardadas siguen intactas y van a reaparecer al recargar.";
const ALL_DELETED = "Se borraron todas las posiciones.";
const both = (text: string) => [text, text];

const [A, B] = INSTRUMENTS.map((q) => q.symbol);
const nameA = instrumentName(A);
const nameB = instrumentName(B);

const position = (symbol: string): Position =>
  ({ symbol, entryPrice: 100, quantity: 2, entryDate: "2024-01-02", markPrice: null, markDate: null });
const saved = (...symbols: string[]) => ({ [STORAGE_KEY]: serialize(symbols.map(position)) });
const UNREADABLE = "{not json";
/** One position that loads and one that doesn't. */
const PARTIAL = JSON.stringify({ v: 1, positions: [position(A), { symbol: "NOT:LISTED" }] });
const FULL_BACKUPS = Object.fromEntries(BACKUP_KEYS.map((key, i) => [key, `copy ${i + 1}`]));

// ---------------------------------------------------------------- fake browser

type Op = "get" | "set" | "remove";
/** Which storage calls the browser refuses. */
type Refuses = (op: Op, key: string) => boolean;
const nothing: Refuses = () => false;
const writes: Refuses = (op) => op !== "get";
const everything: Refuses = () => true;

class FakeStorage {
  items: Map<string, string>;
  refuses: Refuses;
  constructor(initial: Record<string, string>, refuses: Refuses) {
    this.items = new Map(Object.entries(initial));
    this.refuses = refuses;
  }
  private guard(op: Op, key: string) {
    if (this.refuses(op, key)) throw new Error(`refused: ${op} ${key}`);
  }
  getItem(key: string) {
    this.guard("get", key);
    return this.items.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.guard("set", key);
    this.items.set(key, value);
  }
  removeItem(key: string) {
    this.guard("remove", key);
    this.items.delete(key);
  }
  snapshot() {
    return Object.fromEntries(this.items);
  }
}

function useStorage(initial: Record<string, string> = {}, refuses: Refuses = nothing) {
  const storage = new FakeStorage(initial, refuses);
  vi.stubGlobal("localStorage", storage);
  return storage;
}

type FakeEvent = { key?: string; persisted?: boolean };

class Emitter {
  private listeners = new Map<string, ((event: FakeEvent) => void)[]>();
  addEventListener(type: string, listener: (event: FakeEvent) => void) {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }
  fire(type: string, event: FakeEvent = {}) {
    this.listeners.get(type)?.forEach((listener) => listener(event));
  }
}

/** Only what src/scripts/portfolio.ts uses. */
class FakeElement extends Emitter {
  tag: string;
  textContent = "";
  value = "";
  hidden = false;
  id = "";
  className = "";
  dataset: Record<string, string> = {};
  children: FakeElement[] = [];
  /** Filled only for the section's root. */
  parts = new Map<string, FakeElement>();
  private attributes = new Map<string, string>();

  constructor(tag = "div") {
    super();
    this.tag = tag;
  }
  setAttribute(name: string, value: string) {
    this.attributes.set(name, value);
  }
  removeAttribute(name: string) {
    this.attributes.delete(name);
  }
  hasAttribute(name: string) {
    return this.attributes.has(name);
  }
  getAttribute(name: string) {
    return this.attributes.get(name) ?? null;
  }
  append(...nodes: FakeElement[]) {
    this.children.push(...nodes);
  }
  replaceChildren(...nodes: FakeElement[]) {
    this.children = nodes;
  }
  descendants(): FakeElement[] {
    return this.children.flatMap((child) => [child, ...child.descendants()]);
  }
  querySelector(selector: string) {
    const part = this.parts.get(selector);
    if (!part) throw new Error(`Selector not faked: ${selector}`);
    return part;
  }
  querySelectorAll(selector: string) {
    if (selector === "[data-pos-remove]") return this.descendants().filter((node) => "posRemove" in node.dataset);
    if (selector === 'input[aria-invalid="true"]') {
      return this.descendants().filter((node) => node.tag === "input" && node.getAttribute("aria-invalid") === "true");
    }
    throw new Error(`Selector not faked: ${selector}`);
  }
  focus() {}
}

const PARTS = [
  '[data-pos-field="entryPrice"]', '[data-pos-field="quantity"]', '[data-pos-field="entryDate"]', '[data-pos-field="markPrice"]',
  "[data-pos-message]", "[data-pos-mark-message]", "[data-pos-storage]", "[data-pos-loss]", "[data-pos-future]",
  "[data-pos-empty]", "[data-pos-results]", "[data-pos-list]", "[data-pos-rows]", "[data-pos-clear]",
  "[data-pos-value-chart]", "[data-pos-pnl-chart]", "[data-pos-value]", "[data-pos-cost]", "[data-pos-pnl]",
  "[data-pos-pct]", "[data-pos-note]", "[data-pos-value-empty]", "[data-pos-add]",
];
const PRESSED = '[data-symbols] button[aria-pressed="true"]';

/** Loads the positions section over a fake page and storage. */
function mount(initial: Record<string, string> = {}, refuses: Refuses = nothing) {
  const storage = useStorage(initial, refuses);
  const root = new FakeElement("section");
  const pressed = new FakeElement("button");
  root.parts = new Map([...PARTS.map((selector) => [selector, new FakeElement()] as const), [PRESSED, pressed]]);
  const part = (selector: string) => root.querySelector(selector);
  const page = Object.assign(new Emitter(), { confirm: () => true });
  vi.stubGlobal("window", page);
  vi.stubGlobal("document", {
    querySelector: (selector: string) => (selector === "[data-positions]" ? root : null),
    createElement: (tag: string) => new FakeElement(tag),
    createElementNS: (_: string, tag: string) => new FakeElement(tag),
    addEventListener: () => {},
  });
  setupPortfolio();

  const list = part("[data-pos-list]");
  const clear = part("[data-pos-clear]");
  return {
    storage,
    part,
    clear,
    /** Instrument names in the on-screen list. */
    listed: () => list.children.map((item) => item.children[0].children[0].textContent.replace(/^\d+\. /, "")),
    /** The message by the form and the note about storage. */
    notes: () => [part("[data-pos-message]").textContent, part("[data-pos-storage]").textContent],
    add(symbol: string) {
      pressed.dataset.symbol = symbol;
      const typed = { entryPrice: "100", quantity: "2", entryDate: "2024-01-02", markPrice: "" };
      Object.entries(typed).forEach(([name, value]) => { part(`[data-pos-field="${name}"]`).value = value; });
      part("[data-pos-add]").fire("click");
    },
    setPrice(index: number, text: string) {
      const nodes = list.children[index].descendants();
      const input = nodes.find((node) => node.tag === "input")!;
      input.value = text;
      input.fire("input");
      nodes.find((node) => node.tag === "button" && node.textContent === "Guardar precio")!.fire("click");
    },
    remove(index: number) {
      list.querySelectorAll("[data-pos-remove]")[index].fire("click");
    },
    removeAll() {
      if (clear.hidden) throw new Error("The delete-all button is hidden");
      clear.fire("click");
    },
    reload(how: "storage" | "pageshow") {
      page.fire(how, how === "storage" ? { key: STORAGE_KEY } : { persisted: true });
    },
  };
}

type App = ReturnType<typeof mount>;
const DELETES = [
  { what: "one position", run: (app: App) => app.remove(0) },
  { what: "all of them", run: (app: App) => app.removeAll() },
];
const RELOADS = ["storage", "pageshow"] as const;

afterEach(() => {
  vi.unstubAllGlobals();
});

// ---------------------------------------------------------------- tests

describe("fake page", () => {
  it("only offers attributes that Positions.astro has", () => {
    const markup = readFileSync(new URL("../src/components/Positions.astro", import.meta.url), "utf8");
    for (const selector of [...PARTS, "[data-positions]", "[data-symbols]"]) {
      expect(markup, selector).toMatch(new RegExp(`${selector.slice(1, -1)}(?![\\w-])`));
    }
  });
});

describe("saved entry and backup copies", () => {
  it("deleteAllPositions removes the entry and the five copies, nothing else, without reading", () => {
    const others = { [`${STORAGE_KEY}:backup:6`]: "not ours", "another:key": "not ours" };
    const storage = useStorage({ [STORAGE_KEY]: UNREADABLE, ...FULL_BACKUPS, ...others }, (op) => op !== "remove");
    expect(BACKUP_KEYS).toHaveLength(5);
    expect(deleteAllPositions()).toBe(true);
    expect(storage.snapshot()).toEqual(others);
  });

  it("deleteAllPositions returns false when removeItem throws", () => {
    const storage = useStorage(saved(A), (op) => op === "remove");
    expect(deleteAllPositions()).toBe(false);
    expect(storage.snapshot()).toEqual(saved(A));
  });

  it.each([
    { what: "partly invalid", raw: PARTIAL, left: [] as Position[] },
    { what: "partly invalid", raw: PARTIAL, left: [position(B)] },
    { what: "unreadable", raw: UNREADABLE, left: [] as Position[] },
    { what: "unreadable", raw: UNREADABLE, left: [position(B)] },
  ])("copies $what text before replacing it with $left.length positions", ({ raw, left }) => {
    const storage = useStorage({ [STORAGE_KEY]: raw });
    expect(savePositions(left)).toBe(true);
    expect(storage.snapshot()).toEqual({ [BACKUP_KEYS[0]]: raw, ...(left.length ? { [STORAGE_KEY]: serialize(left) } : {}) });
  });

  it.each([
    { why: "every copy is taken", copies: FULL_BACKUPS, refuses: nothing },
    { why: "the copy is refused", copies: {}, refuses: ((op, key) => op === "set" && key !== STORAGE_KEY) as Refuses },
  ])("touches nothing when $why", ({ copies, refuses }) => {
    const initial = { [STORAGE_KEY]: PARTIAL, ...copies };
    const storage = useStorage(initial, refuses);
    expect(savePositions([])).toBe(false);
    expect(savePositions([position(B)])).toBe(false);
    expect(storage.snapshot()).toEqual(initial);
  });

  it("keeps the copies when positions are deleted one by one, down to the last", () => {
    const app = mount({ ...saved(A, B), ...FULL_BACKUPS });
    app.remove(0);
    expect(app.storage.snapshot()).toEqual({ ...saved(B), ...FULL_BACKUPS });
    app.remove(0);
    expect(app.storage.snapshot()).toEqual(FULL_BACKUPS);
  });
});

describe("messages", () => {
  it("says a position was registered only when it was saved", () => {
    const app = mount();
    app.add(A);
    expect(app.notes()).toEqual([`Posición de ${nameA} registrada.`, ""]);
    app.storage.refuses = writes;
    app.add(B);
    expect(app.notes()).toEqual(both(NO_SAVE));
    expect(app.storage.snapshot()).toEqual(saved(A));
  });

  it("confirms both kinds of delete", () => {
    const app = mount(saved(A, B));
    app.remove(0);
    expect(app.notes()).toEqual([`Posición de ${nameA} borrada.`, ""]);
    expect(app.listed()).toEqual([nameB]);
    app.removeAll();
    expect(app.notes()).toEqual([ALL_DELETED, ""]);
    expect(app.listed()).toEqual([]);
    expect(app.clear.hidden).toBe(true);
    expect(app.storage.snapshot()).toEqual({});
  });
});

describe("what a refused delete leaves on screen", () => {
  it("shrinks the list when loading found nothing saved", () => {
    const app = mount({}, writes);
    app.add(A);
    app.remove(0);
    expect(app.listed()).toEqual([]);
    expect(app.notes()).toEqual(both(NO_SAVE));
  });

  it("keeps the list when loading found positions", () => {
    const app = mount(saved(A), writes);
    app.remove(0);
    expect(app.listed()).toEqual([nameA]);
    expect(app.notes()).toEqual(both(NO_DELETE));
  });

  it("counts unreadable text as something saved", () => {
    const app = mount({ [STORAGE_KEY]: UNREADABLE }, writes);
    app.removeAll();
    expect(app.clear.hidden).toBe(false);
    expect(app.part("[data-pos-loss]").hidden).toBe(false);
    expect(app.notes()).toEqual(both(NO_DELETE));
    expect(app.storage.snapshot()).toEqual({ [STORAGE_KEY]: UNREADABLE });
  });

  it("shrinks the list when storage is not available", () => {
    const app = mount({}, everything);
    expect(app.notes()[1]).toContain("Este navegador no permite guardar datos.");
    app.add(A);
    app.remove(0);
    expect(app.listed()).toEqual([]);
    expect(app.notes()).toEqual(both(NO_SAVE));
  });

  it.each(DELETES)("keeps saved positions and the button when deleting $what fails", ({ run }) => {
    const app = mount(saved(A, B), writes);
    run(app);
    expect(app.listed()).toEqual([nameA, nameB]);
    expect(app.clear.hidden).toBe(false);
    expect(app.notes()).toEqual(both(NO_DELETE));
    expect(app.storage.snapshot()).toEqual(saved(A, B));
  });

  it.each([
    { ...DELETES[0], left: [nameB] },
    { ...DELETES[1], left: [] as string[] },
  ])("shrinks a never-saved list when deleting $what fails", ({ run, left }) => {
    const app = mount({}, writes);
    app.add(A);
    app.add(B);
    run(app);
    expect(app.listed()).toEqual(left);
    expect(app.notes()).toEqual(both(NO_SAVE));
  });

  it.each([0, 1])("keeps a saved and an unsaved position when deleting number %i fails", (index) => {
    const app = mount(saved(A), writes);
    app.add(B);
    app.remove(index);
    expect(app.listed()).toEqual([nameA, nameB]);
    expect(app.notes()).toEqual(both(NO_DELETE));
  });

  it("still counts positions as saved after a price fails to save", () => {
    const app = mount(saved(A), writes);
    app.setPrice(0, "120");
    expect(app.notes()).toEqual(["", NO_SAVE]);
    expect(app.part("[data-pos-value]").textContent).toBe("US$ 240.00");
    app.remove(0);
    expect(app.listed()).toEqual([nameA]);
    expect(app.notes()).toEqual(both(NO_DELETE));
  });

  it("still counts nothing as saved after a price fails to save", () => {
    const app = mount({}, writes);
    app.add(A);
    app.setPrice(0, "120");
    expect(app.part("[data-pos-value]").textContent).toBe("US$ 240.00");
    app.remove(0);
    expect(app.listed()).toEqual([]);
    expect(app.notes()).toEqual(both(NO_SAVE));
  });

  it.each(DELETES.flatMap((first) => DELETES.map((later) => ({ first, later }))))(
    "counts nothing as saved after deleting $first.what worked, then deleting $later.what fails",
    ({ first, later }) => {
      const app = mount(saved(A));
      first.run(app);
      app.storage.refuses = writes;
      app.add(B);
      later.run(app);
      expect(app.listed()).toEqual([]);
      expect(app.notes()).toEqual(both(NO_SAVE));
    },
  );

  it("keeps the list when delete-all cannot remove one of the copies", () => {
    const app = mount({ ...saved(A, B), ...FULL_BACKUPS }, (op, key) => op === "remove" && key === BACKUP_KEYS[2]);
    app.removeAll();
    expect(app.listed()).toEqual([nameA, nameB]);
    expect(app.clear.hidden).toBe(false);
    expect(app.notes()).toEqual(both(NO_DELETE));
    expect(app.storage.getItem(STORAGE_KEY)).toBe(saved(A, B)[STORAGE_KEY]);
    expect(app.storage.getItem(BACKUP_KEYS[2])).toBe(FULL_BACKUPS[BACKUP_KEYS[2]]);
  });

  it("refuses to delete one when no copy fits, and delete-all still works", () => {
    const initial = { [STORAGE_KEY]: PARTIAL, ...FULL_BACKUPS };
    const app = mount(initial);
    app.remove(0);
    expect(app.listed()).toEqual([nameA]);
    expect(app.notes()).toEqual(both(NO_DELETE));
    expect(app.storage.snapshot()).toEqual(initial);
    app.removeAll();
    expect(app.listed()).toEqual([]);
    expect(app.notes()).toEqual([ALL_DELETED, ""]);
    expect(app.part("[data-pos-loss]").hidden).toBe(true);
    expect(app.clear.hidden).toBe(true);
    expect(app.storage.snapshot()).toEqual({});
  });
});

describe("reloading the saved positions", () => {
  it.each(RELOADS)("counts positions that appeared as saved (%s)", (how) => {
    const app = mount();
    app.storage.items.set(STORAGE_KEY, saved(A)[STORAGE_KEY]);
    app.reload(how);
    app.storage.refuses = writes;
    app.remove(0);
    expect(app.listed()).toEqual([nameA]);
    expect(app.notes()).toEqual(both(NO_DELETE));
  });

  it.each(RELOADS)("counts nothing as saved once the entry is gone (%s)", (how) => {
    const app = mount(saved(A));
    app.storage.items.delete(STORAGE_KEY);
    app.reload(how);
    expect(app.listed()).toEqual([]);
    app.storage.refuses = writes;
    app.add(B);
    app.remove(0);
    expect(app.listed()).toEqual([]);
    expect(app.notes()).toEqual(both(NO_SAVE));
  });

  it("reads again on pageshow after a refused delete when nothing was unsaved", () => {
    const app = mount(saved(A), writes);
    app.remove(0);
    app.storage.items.set(STORAGE_KEY, saved(A, B)[STORAGE_KEY]);
    app.reload("pageshow");
    expect(app.listed()).toEqual([nameA, nameB]);
    expect(app.notes()).toEqual(both(""));
  });

  it("does not read again on pageshow after a refused delete when something was unsaved", () => {
    const app = mount(saved(A), writes);
    app.add(B);
    app.remove(0);
    app.storage.items.delete(STORAGE_KEY);
    app.reload("pageshow");
    expect(app.listed()).toEqual([nameA, nameB]);
    expect(app.notes()).toEqual(both(NO_DELETE));
  });
});

describe("old failure notices", () => {
  it.each([
    { what: "add", fail: (app: App) => app.add(B), notice: NO_SAVE },
    { what: "delete", fail: (app: App) => app.remove(0), notice: NO_DELETE },
  ])("are removed by a successful save after a failed $what", ({ fail, notice }) => {
    const app = mount(saved(A), writes);
    fail(app);
    expect(app.notes()).toEqual(both(notice));
    app.storage.refuses = nothing;
    app.setPrice(0, "120");
    expect(app.notes()).toEqual(both(""));
  });

  it.each(RELOADS)("of a refused delete are removed by a reload (%s)", (how) => {
    const app = mount(saved(A), writes);
    app.remove(0);
    app.reload(how);
    expect(app.notes()).toEqual(both(""));
  });

  it("of a failed add are removed when another tab changes the positions", () => {
    const app = mount(saved(A), writes);
    app.add(B);
    app.reload("storage");
    expect(app.listed()).toEqual([nameA]);
    expect(app.notes()).toEqual(both(""));
  });
});

describe("more on stored, confirmation and which position is deleted", () => {
  it("counts a position saved in this visit as saved", () => {
    const app = mount();
    app.add(A);
    app.storage.refuses = writes;
    app.remove(0);
    expect(app.listed()).toEqual([nameA]);
    expect(app.notes()).toEqual(both(NO_DELETE));
  });

  it.each(DELETES)("deletes nothing when $what is not confirmed", ({ run }) => {
    const app = mount(saved(A, B));
    window.confirm = () => false;
    run(app);
    expect(app.listed()).toEqual([nameA, nameB]);
    expect(app.storage.snapshot()).toEqual(saved(A, B));
  });

  it("deletes the position whose button was pressed", () => {
    const app = mount(saved(A, B));
    app.remove(1);
    expect(app.listed()).toEqual([nameA]);
    expect(app.storage.snapshot()).toEqual(saved(A));
  });

  it("reads again on pageshow once a later save worked", () => {
    const app = mount(saved(A), writes);
    app.add(B);
    app.storage.refuses = nothing;
    app.setPrice(0, "120");
    app.storage.items.set(STORAGE_KEY, saved(A)[STORAGE_KEY]);
    app.reload("pageshow");
    expect(app.listed()).toEqual([nameA]);
  });

  it("writes the copy to a free key, once", () => {
    const storage = useStorage({ [STORAGE_KEY]: PARTIAL, [BACKUP_KEYS[0]]: "copy 1" },
      (op, key) => op === "set" && key === STORAGE_KEY);
    savePositions([position(B)]);
    savePositions([position(B)]);
    expect(storage.snapshot()).toEqual({ [STORAGE_KEY]: PARTIAL, [BACKUP_KEYS[0]]: "copy 1", [BACKUP_KEYS[1]]: PARTIAL });
  });
});
