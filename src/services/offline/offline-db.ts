import { OfflineMutation } from './offline.types';

const DB_NAME = 'urbantree_offline_v6';
const DB_VERSION = 1;
const STORE_MUTATIONS = 'offline_mutations';

/**
 * Fallback in-memory store khi môi trường không có IndexedDB (Node test / private mode bị hạn chế)
 */
const memoryFallbackStore = new Map<string, OfflineMutation>();

function isIndexedDbAvailable(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openOfflineDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_MUTATIONS)) {
        const store = db.createObjectStore(STORE_MUTATIONS, { keyPath: 'id' });
        store.createIndex('status', 'status', { unique: false });
        store.createIndex('created_at', 'created_at', { unique: false });
        store.createIndex('idempotency_key', 'idempotency_key', { unique: true });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open Offline IndexedDB'));
  });
}

export const offlineDb = {
  async putMutation(mutation: OfflineMutation): Promise<void> {
    if (!isIndexedDbAvailable()) {
      memoryFallbackStore.set(mutation.id, { ...mutation });
      return;
    }

    const db = await openOfflineDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_MUTATIONS, 'readwrite');
      tx.objectStore(STORE_MUTATIONS).put(mutation);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  },

  async getAllMutations(): Promise<OfflineMutation[]> {
    if (!isIndexedDbAvailable()) {
      return Array.from(memoryFallbackStore.values()).sort((a, b) =>
        a.created_at.localeCompare(b.created_at)
      );
    }

    const db = await openOfflineDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_MUTATIONS, 'readonly');
      const req = tx.objectStore(STORE_MUTATIONS).getAll();
      req.onsuccess = () => {
        db.close();
        const rows = (req.result || []) as OfflineMutation[];
        rows.sort((a, b) => a.created_at.localeCompare(b.created_at));
        resolve(rows);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  },

  async getMutationById(id: string): Promise<OfflineMutation | undefined> {
    if (!isIndexedDbAvailable()) {
      return memoryFallbackStore.get(id);
    }

    const db = await openOfflineDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_MUTATIONS, 'readonly');
      const req = tx.objectStore(STORE_MUTATIONS).get(id);
      req.onsuccess = () => {
        db.close();
        resolve(req.result as OfflineMutation | undefined);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  },

  async deleteMutation(id: string): Promise<void> {
    if (!isIndexedDbAvailable()) {
      memoryFallbackStore.delete(id);
      return;
    }

    const db = await openOfflineDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_MUTATIONS, 'readwrite');
      tx.objectStore(STORE_MUTATIONS).delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  },
};
