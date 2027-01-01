/** Keeps an unfinished listing in this browser while the customer is away paying.
 *  IndexedDB (not localStorage) because the draft also holds the selected photos and video. */
export interface DraftPin { lat: number; lng: number }
export interface DraftFile { file: File; kind: "image" | "video" }
export interface ListingDraft<F> { savedAt: number; fields: F; pin: DraftPin | null; files: DraftFile[]; filesLost?: boolean }

export const DRAFT_TTL_MS = 24 * 60 * 60 * 1000;
export const isFresh = (savedAt: number, now = Date.now()) => now >= savedAt && now - savedAt < DRAFT_TTL_MS;
/** An untouched form is not worth saving (and must not overwrite an earlier draft). */
export const hasContent = (f: { title: string; description: string; price: string; address: string; city: string }, pin: DraftPin | null, files: number) =>
  Boolean(f.title.trim() || f.description.trim() || f.price.trim() || f.address.trim() || f.city || pin || files);

/** The payment button is outside the form, so the form registers how to save itself. */
let saver: (() => Promise<void>) | null = null;
export function setDraftSaver(fn: () => Promise<void>): () => void { saver = fn; return () => { if (saver === fn) saver = null; }; }
/** Called right before leaving for payment. Never blocks the payment: errors are ignored and it gives up after 10 seconds. */
export const saveDraftNow = (): Promise<unknown> => Promise.race([Promise.resolve(saver?.()).catch(() => {}), new Promise((r) => setTimeout(r, 10000))]);

const STORE = "listing-drafts";
function run<T>(mode: IDBTransactionMode, op: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("vizoohome", 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result, tx = db.transaction(STORE, mode), req = op(tx.objectStore(STORE));
      tx.oncomplete = () => { db.close(); resolve(req.result); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}
/** Text first, then text with files: if the files do not fit in the browser's storage, the text is still kept. */
export async function writeDraft<F>(userId: string, draft: ListingDraft<F>): Promise<void> {
  await run("readwrite", (s) => s.put({ ...draft, files: [], filesLost: draft.files.length > 0 }, userId));
  if (draft.files.length) await run("readwrite", (s) => s.put(draft, userId));
}
export async function deleteDraft(userId: string): Promise<void> {
  try { await run("readwrite", (s) => s.delete(userId)); } catch { /* storage unavailable: nothing to delete */ }
}
export async function readDraft<F>(userId: string): Promise<ListingDraft<F> | null> {
  try {
    const d = (await run("readonly", (s) => s.get(userId))) as ListingDraft<F> | undefined;
    if (!d) return null;
    if (!isFresh(d.savedAt)) { await deleteDraft(userId); return null; }
    return d;
  } catch { return null; }
}
