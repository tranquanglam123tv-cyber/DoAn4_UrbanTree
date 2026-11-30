import { mutationQueue } from './mutation-queue';
import { OfflineMutation, OfflineSyncStats } from './offline.types';

type SyncListener = (stats: OfflineSyncStats, mutations: OfflineMutation[]) => void;

const API_BASE =
  typeof window !== 'undefined' && window.location.hostname !== 'localhost'
    ? ''
    : 'http://localhost:5001';

class OfflineSyncEngine {
  private isSyncing = false;
  private lastSyncedAt: string | null = null;
  private listeners = new Set<SyncListener>();
  private initialized = false;

  public init(): void {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;

    window.addEventListener('online', () => {
      void this.processQueue();
    });
    window.addEventListener('offline', () => {
      void this.notifyListeners();
    });

    // Kiểm tra và đồng bộ lại các thao tác còn tồn đọng sau khi mở lại trang
    if (navigator.onLine) {
      setTimeout(() => {
        void this.processQueue();
      }, 1500);
    }
  }

  public subscribe(listener: SyncListener): () => void {
    this.listeners.add(listener);
    void this.notifyListeners();
    return () => {
      this.listeners.delete(listener);
    };
  }

  public async getStats(): Promise<{ stats: OfflineSyncStats; mutations: OfflineMutation[] }> {
    const mutations = await mutationQueue.getAll();
    const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

    const stats: OfflineSyncStats = {
      isOnline,
      isSyncing: this.isSyncing,
      pendingCount: mutations.filter((m) => m.status === 'PENDING' || m.status === 'SYNCING').length,
      retryWaitCount: mutations.filter((m) => m.status === 'RETRY_WAIT').length,
      conflictCount: mutations.filter((m) => m.status === 'CONFLICT').length,
      failedCount: mutations.filter((m) => m.status === 'FAILED').length,
      syncedCount: mutations.filter((m) => m.status === 'SYNCED').length,
      lastSyncedAt: this.lastSyncedAt,
    };

    return { stats, mutations };
  }

  private async notifyListeners(): Promise<void> {
    if (this.listeners.size === 0) return;
    const { stats, mutations } = await this.getStats();
    for (const listener of this.listeners) {
      listener(stats, mutations);
    }
  }

  public async processQueue(): Promise<void> {
    if (this.isSyncing) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      await this.notifyListeners();
      return;
    }

    const queue = await mutationQueue.getPendingOrDue();
    if (queue.length === 0) {
      await this.notifyListeners();
      return;
    }

    this.isSyncing = true;
    await this.notifyListeners();

    try {
      for (const mutation of queue) {
        if (typeof navigator !== 'undefined' && !navigator.onLine) break;
        await this.syncSingleMutation(mutation);
      }
    } finally {
      this.isSyncing = false;
      await this.notifyListeners();
    }
  }

  private async syncSingleMutation(mutation: OfflineMutation): Promise<void> {
    const syncingState: OfflineMutation = { ...mutation, status: 'SYNCING' };
    await mutationQueue.updateMutation(syncingState);
    await this.notifyListeners();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Idempotency-Key': mutation.idempotency_key,
      'X-Base-Version': String(mutation.base_version),
    };

    // Đọc JWT token động tại thời điểm gửi (không lưu token trong IndexedDB)
    if (typeof localStorage !== 'undefined') {
      const token = localStorage.getItem('urbantree_jwt_token');
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }

    const targetUrl = mutation.endpoint.startsWith('http')
      ? mutation.endpoint
      : `${API_BASE}${mutation.endpoint}`;

    try {
      const response = await fetch(targetUrl, {
        method: mutation.method,
        headers,
        body: JSON.stringify({
          ...mutation.payload,
          base_version: mutation.base_version,
        }),
      });

      if (response.ok) {
        const nowIso = new Date().toISOString();
        this.lastSyncedAt = nowIso;
        await mutationQueue.updateMutation({
          ...syncingState,
          status: 'SYNCED',
          synced_at: nowIso,
          last_error: undefined,
        });
        return;
      }

      const errorBody = await response.json().catch(() => ({}));

      // 409 Conflict: Dữ liệu trên server đã có phiên bản mới hơn -> KHÔNG ghi đè âm thầm
      if (response.status === 409) {
        await mutationQueue.updateMutation({
          ...syncingState,
          status: 'CONFLICT',
          last_error: errorBody.message || 'Xung đột phiên bản dữ liệu với máy chủ',
          conflict_details: {
            currentVersion: errorBody.currentVersion,
            currentData: errorBody.currentData,
            message: errorBody.message,
          },
        });
        return;
      }

      // 400 / 401 / 403 / 404: Lỗi nghiệp vụ, State Machine hoặc hết quyền -> Không tự động retry
      if (response.status >= 400 && response.status < 500) {
        await mutationQueue.updateMutation({
          ...syncingState,
          status: 'FAILED',
          last_error: errorBody.message || `Máy chủ từ chối thao tác (HTTP ${response.status})`,
        });
        return;
      }

      // 5xx: Lỗi máy chủ tạm thời -> Retry với Exponential Backoff
      await this.scheduleRetry(syncingState, errorBody.message || `HTTP ${response.status}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi kết nối mạng';
      await this.scheduleRetry(syncingState, msg);
    }
  }

  private async scheduleRetry(mutation: OfflineMutation, errorMessage: string): Promise<void> {
    const nextRetryCount = mutation.retry_count + 1;
    if (nextRetryCount >= mutation.max_retries) {
      await mutationQueue.updateMutation({
        ...mutation,
        retry_count: nextRetryCount,
        status: 'FAILED',
        last_error: `Quá giới hạn ${mutation.max_retries} lần thử lại: ${errorMessage}`,
      });
      return;
    }

    const backoffMs = Math.min(60000, Math.pow(2, nextRetryCount) * 2000);
    await mutationQueue.updateMutation({
      ...mutation,
      retry_count: nextRetryCount,
      status: 'RETRY_WAIT',
      next_retry_at: Date.now() + backoffMs,
      last_error: errorMessage,
    });
  }
}

export const syncEngine = new OfflineSyncEngine();
