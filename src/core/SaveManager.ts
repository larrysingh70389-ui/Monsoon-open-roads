import { migrate, SaveData } from '../economy/EconomyManager';
import { sanitizeSettings, Settings } from './SettingsManager';

const DB = 'monsoon-open-roads', STORE = 'kv';
/** Key-value storage: IndexedDB first, then localStorage, then memory for this visit only. */
export class SaveManager {
  kind: 'IndexedDB' | 'localStorage' | 'memory' = 'memory'; private db: IDBDatabase | null = null; private mem = new Map<string, any>(); private chain: Promise<unknown> = Promise.resolve(); recovered = false;
  async open() {
    try { this.db = await new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open(DB, 1), t = setTimeout(() => no(new Error('timeout')), 3000); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => { clearTimeout(t); ok(r.result); }; r.onerror = () => { clearTimeout(t); no(r.error); }; r.onblocked = () => no(new Error('blocked')); }); this.db.onversionchange = () => this.db?.close(); this.kind = 'IndexedDB'; }
    catch { try { localStorage.setItem(DB + ':probe', '1'); localStorage.removeItem(DB + ':probe'); this.kind = 'localStorage'; } catch { this.kind = 'memory'; } } return this.kind;
  }
  async get(k: string): Promise<any> { try { if (this.db) return await new Promise((ok, no) => { const r = this.db!.transaction(STORE).objectStore(STORE).get(k); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); if (this.kind === 'localStorage') { const s = localStorage.getItem(DB + ':' + k); return s ? JSON.parse(s) : undefined; } } catch { return undefined; } return this.mem.get(k); }
  private async put(o: Record<string, any>) { if (this.db) await new Promise<void>((ok, no) => { const t = this.db!.transaction(STORE, 'readwrite'), s = t.objectStore(STORE); for (const k in o) s.put(o[k], k); t.oncomplete = () => ok(); t.onerror = () => no(t.error); t.onabort = () => no(t.error); }); else if (this.kind === 'localStorage') for (const k in o) localStorage.setItem(DB + ':' + k, JSON.stringify(o[k])); else for (const k in o) this.mem.set(k, structuredClone(o[k])); }
  /** Loads the main slot; falls back to the backup if it is missing or damaged. */
  async loadGame(): Promise<SaveData | null> { const a = await this.get('save'), m = migrate(a); if (m) return m; const b = migrate(await this.get('backup')); this.recovered = !!b; return b; }
  /** Writes are queued so two autosaves can never interleave. The previous save becomes the backup. */
  saveGame(d: SaveData): Promise<boolean> { const snap: SaveData = JSON.parse(JSON.stringify(d)); snap.t = Date.now(); const p = this.chain.then(async () => { try { const old = await this.get('save'); await this.put(migrate(old) ? { save: snap, backup: old } : { save: snap }); return true; } catch { return false; } }); this.chain = p; return p; }
  async clearGame() { await this.put({ save: null, backup: null }).catch(() => 0); }
  async loadSettings(): Promise<Settings> { return sanitizeSettings(await this.get('settings')); }
  saveSettings(s: Settings) { this.put({ settings: JSON.parse(JSON.stringify(s)) }).catch(() => 0); }
  static export(d: SaveData) { const s = JSON.stringify(d); let h = 7; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) >>> 0; return 'MOR1.' + h.toString(36) + '.' + btoa(unescape(encodeURIComponent(s))); }
  static import(t: string): SaveData | null { try { const [m, h, b] = t.trim().split('.'); if (m !== 'MOR1') return null; const s = decodeURIComponent(escape(atob(b))); let q = 7; for (let i = 0; i < s.length; i++) q = (Math.imul(q, 31) + s.charCodeAt(i)) >>> 0; return q.toString(36) === h ? migrate(JSON.parse(s)) : null; } catch { return null; } }
}
