/** The only file allowed to use localStorage (docs/SECURITY.md, "Storage exception").
 * Saves the visitor's positions in their own browser; nothing is sent anywhere.
 * Every call survives a blocked or full storage. */
import { parseStored, serialize, type Loss, type Position } from "./positions";

export const STORAGE_KEY = "tradepro:positions:v1";
/** Exact copies of saved text, kept before a save that would have left part of it out.
 * Only deleteAllPositions removes them; nothing overwrites them, and the page does not restore them. */
export const BACKUP_KEYS = [1, 2, 3, 4, 5].map((n) => `${STORAGE_KEY}:backup:${n}`);

export type Loaded = { available: boolean; positions: Position[]; loss: Loss | null };

export function loadPositions(): Loaded {
  try {
    return { available: true, ...parseStored(localStorage.getItem(STORAGE_KEY)) };
  } catch {
    return { available: false, positions: [], loss: null };
  }
}

/** True once an exact copy of `raw` is stored. False when every backup key holds something else.
 * Throws when the browser refuses to write. */
function backUp(raw: string): boolean {
  if (BACKUP_KEYS.some((key) => localStorage.getItem(key) === raw)) return true;
  const free = BACKUP_KEYS.find((key) => localStorage.getItem(key) === null);
  if (free === undefined) return false;
  localStorage.setItem(free, raw);
  return true;
}

/** An empty list removes the saved entry and leaves the backup copies.
 * Returns false when the browser refused or the copy it needed could not be kept. The saved entry
 * is then left as it was. */
export function savePositions(positions: Position[]): boolean {
  try {
    // Read right before writing: another tab may have changed it. Saved text that would not be
    // written back exactly as it is holds something this code would lose.
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw !== null && raw !== serialize(parseStored(raw).positions) && !backUp(raw)) return false;
    if (positions.length) localStorage.setItem(STORAGE_KEY, serialize(positions));
    else localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

/** Removes every backup copy and then the saved entry, reading and copying nothing, so it works even
 * when every backup key is taken (docs/SECURITY.md, "Storage exception").
 * Returns false when the browser refused. The saved entry is then left as it was, though a removal
 * that failed part way may have taken some copies. */
export function deleteAllPositions(): boolean {
  try {
    // The saved entry goes last, so a failure part way still leaves it.
    [...BACKUP_KEYS, STORAGE_KEY].forEach((key) => localStorage.removeItem(key));
    return true;
  } catch {
    return false;
  }
}

/** Calls back when the saved positions may be newer than the ones on screen, so they aren't overwritten
 * by stale ones: another tab changed them, or the browser brought this page back from its
 * back/forward cache (`restored`). */
export function watchPositions(onChange: (restored: boolean) => void) {
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY || event.key === null) onChange(false);
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) onChange(true);
  });
}
