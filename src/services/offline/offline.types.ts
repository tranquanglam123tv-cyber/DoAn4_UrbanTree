export type OfflineEntityType =
  | 'WORK_ORDER_ITEM'
  | 'WORK_ORDER_STATUS'
  | 'CARE_RECORD'
  | 'TREE'
  | 'INCIDENT';

export type OfflineOperation = 'CREATE' | 'UPDATE' | 'COMPLETE';

export type OfflineMutationStatus =
  | 'PENDING'
  | 'SYNCING'
  | 'RETRY_WAIT'
  | 'SYNCED'
  | 'CONFLICT'
  | 'FAILED';

export interface OfflineMutation {
  id: string;
  entity_type: OfflineEntityType;
  entity_id: string;
  operation: OfflineOperation;
  endpoint: string;
  method: 'POST' | 'PUT' | 'PATCH';
  /** Payload nghiệp vụ thuần (không chứa access token hay ảnh raw dung lượng lớn) */
  payload: Record<string, unknown>;
  /** Phiên bản dữ liệu tại thời điểm KTV bắt đầu thao tác để phát hiện xung đột */
  base_version: number;
  /** Khóa chống gửi trùng nguyên tử phía Server */
  idempotency_key: string;
  status: OfflineMutationStatus;
  retry_count: number;
  max_retries: number;
  next_retry_at: number | null;
  last_error?: string;
  conflict_details?: {
    currentVersion?: number;
    currentData?: unknown;
    message?: string;
  };
  created_at: string;
  synced_at?: string;
}

export interface OfflineSyncStats {
  isOnline: boolean;
  isSyncing: boolean;
  pendingCount: number;
  retryWaitCount: number;
  conflictCount: number;
  failedCount: number;
  syncedCount: number;
  lastSyncedAt: string | null;
}
