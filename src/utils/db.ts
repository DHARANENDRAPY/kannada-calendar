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

const REMOTE_CALENDAR_DB_URL =
  'https://dharanendrapy.github.io/kannada-calendar/data/calendar-db.json';

async function saveSnapshotCache(snapshot: CalendarDatabaseSnapshot): Promise<void> {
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
}

async function fetchRemoteCalendarSnapshot(): Promise<CalendarDatabaseSnapshot | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`${REMOTE_CALENDAR_DB_URL}?t=${Date.now()}`, {
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as CalendarDatabaseSnapshot;
    if (!data || !Array.isArray(data.holidays) || data.holidays.length === 0) return null;
    return data;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function loadCalendarSnapshot(): Promise<{
  snapshot: CalendarDatabaseSnapshot;
  fromCache: boolean;
}> {
  // 1) Try remote GitHub Pages JSON first so festival updates roll out without a Play Store release
  const remote = await fetchRemoteCalendarSnapshot();
  if (remote) {
    await saveSnapshotCache(remote);
    return { snapshot: remote, fromCache: false };
  }

  // 2) Fallback to IndexedDB cached snapshot (preserves latest downloaded remote copy offline)
  try {
    const db = await openLocalDb();
    const cached = await new Promise<CalendarDatabaseSnapshot | null>((resolve) => {
      const tx = db.transaction(STORE_CACHE, 'readonly');
      const req = tx.objectStore(STORE_CACHE).get('holiday_snapshot');
      req.onsuccess = () => {
        db.close();
        resolve((req.result?.snapshot as CalendarDatabaseSnapshot) || null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    });
    if (cached?.holidays?.length) {
      return { snapshot: cached, fromCache: true };
    }
  } catch {
    // Continue to bundled static DB
  }

  // 3) Final fallback: bundled static DB snapshot inside the APK
  const res = await fetch('./data/calendar-db.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const snapshot = (await res.json()) as CalendarDatabaseSnapshot;
  await saveSnapshotCache(snapshot);
  return { snapshot, fromCache: false };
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
