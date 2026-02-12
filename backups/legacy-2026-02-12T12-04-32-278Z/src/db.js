const DB_NAME = 'lifehq-db';
const VERSION = 1;
const stores = ['preferences','moodLogs','microWins','incomeEntries','expenseEntries','habits','habitLogs','goals','addictionCheckIns','streakSnapshots'];

export function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      stores.forEach((s) => { if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' }); });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx(store, mode, op) {
  return openDb().then((db) => new Promise((resolve, reject) => {
    const tr = db.transaction(store, mode);
    const os = tr.objectStore(store);
    const req = op(os);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }));
}

export const repo = {
  list: (store) => tx(store, 'readonly', (os) => os.getAll()),
  upsert: (store, value) => tx(store, 'readwrite', (os) => os.put(value)),
  remove: (store, id) => tx(store, 'readwrite', (os) => os.delete(id)),
};

export const createId = () => crypto.randomUUID();
