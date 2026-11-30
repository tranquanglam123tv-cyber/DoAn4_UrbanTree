import { useEffect, useState, useCallback } from 'react';
import { mutationQueue } from '../services/offline/mutation-queue';
import { OfflineMutation, OfflineSyncStats } from '../services/offline/offline.types';
import { syncEngine } from '../services/offline/sync-engine';

const DEFAULT_STATS: OfflineSyncStats = {
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  isSyncing: false,
  pendingCount: 0,
  retryWaitCount: 0,
  conflictCount: 0,
  failedCount: 0,
  syncedCount: 0,
  lastSyncedAt: null,
};

export function useOfflineSync() {
  const [stats, setStats] = useState<OfflineSyncStats>(DEFAULT_STATS);
  const [mutations, setMutations] = useState<OfflineMutation[]>([]);

  useEffect(() => {
    syncEngine.init();
    const unsubscribe = syncEngine.subscribe((nextStats, nextMutations) => {
      setStats(nextStats);
      setMutations(nextMutations);
    });
    return unsubscribe;
  }, []);

  const triggerSync = useCallback(async () => {
    await syncEngine.processQueue();
  }, []);

  const discardMutation = useCallback(async (id: string) => {
    await mutationQueue.removeSynced(id);
    await syncEngine.processQueue();
  }, []);

  return {
    stats,
    mutations,
    triggerSync,
    discardMutation,
  };
}
