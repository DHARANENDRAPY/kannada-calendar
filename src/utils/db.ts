import type { CalendarDatabaseSnapshot, PersonalNote } from '../types';

const DB_NAME = 'kannada_calendar_local_db';
const DB_VERSION = 1;
const STORE_NOTES = 'notes';
const STORE_CACHE = 'cache';

function openLocalDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NOTES)) {
        const notesStore = db.createObjectStore(STORE_NOTES, { keyPath: 'id' });
        notesStore.createIndex('date', 'date', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_CACHE)) {
        db.createObjectStore(STORE_CACHE, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadCalendarSnapshot(): Promise<{
  snapshot: CalendarDatabaseSnapshot;
  fromCache: boolean;
}> {
  // Always load from our pre-synced local static DB snapshot (zero external API calls at runtime)
  try {
    const res = await fetch('./data/calendar-db.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const snapshot = (await res.json()) as CalendarDatabaseSnapshot;

    // Mirror into IndexedDB for instant offline access
    try {
      const db = await openLocalDb();
      const tx = db.transaction(STORE_CACHE, 'readwrite');
      tx.objectStore(STORE_CACHE).put({
        key: 'holiday_snapshot',
        snapshot,
        cachedAt: new Date().toISOString(),
      });
      db.close();
    } catch {
      // Non-fatal if IndexedDB is blocked
    }

    return { snapshot, fromCache: false };
  } catch {
    // Fallback to IndexedDB cached snapshot when offline
    const db = await openLocalDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_CACHE, 'readonly');
      const req = tx.objectStore(STORE_CACHE).get('holiday_snapshot');
      req.onsuccess = () => {
        db.close();
        if (req.result?.snapshot) {
          resolve({ snapshot: req.result.snapshot as CalendarDatabaseSnapshot, fromCache: true });
        } else {
          reject(new Error('Could not load local calendar database snapshot.'));
        }
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  }
}

export async function getAllNotes(): Promise<PersonalNote[]> {
  try {
    const db = await openLocalDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NOTES, 'readonly');
      const req = tx.objectStore(STORE_NOTES).getAll();
      req.onsuccess = () => {
        db.close();
        resolve((req.result || []) as PersonalNote[]);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    return [];
  }
}

export async function saveNote(note: PersonalNote): Promise<void> {
  const db = await openLocalDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NOTES, 'readwrite');
    tx.objectStore(STORE_NOTES).put(note);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function deleteNote(id: string): Promise<void> {
  const db = await openLocalDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NOTES, 'readwrite');
    tx.objectStore(STORE_NOTES).delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}
