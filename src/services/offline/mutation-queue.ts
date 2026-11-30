import { offlineDb } from './offline-db';
import {
  OfflineEntityType,
  OfflineMutation,
  OfflineOperation,
} from './offline.types';

function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `mut-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Loại bỏ tuyệt đối các trường nhạy cảm (token, secret, password) khỏi payload trước khi lưu IndexedDB
 */
function sanitizePayload(raw: Record<string, unknown>): Record<string, unknown> {
  const forbiddenKeys = new Set(['token', 'accessToken', 'refreshToken', 'password', 'secret']);
  const clean: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(raw)) {
    if (forbiddenKeys.has(key)) continue;
    clean[key] = val;
  }
  return clean;
}

export interface EnqueueMutationInput {
  entity_type: OfflineEntityType;
  entity_id: string;
  operation: OfflineOperation;
  endpoint: string;
  method: 'POST' | 'PUT' | 'PATCH';
  payload: Record<string, unknown>;
  base_version?: number;
  max_retries?: number;
}

export const mutationQueue = {
  async enqueue(input: EnqueueMutationInput): Promise<OfflineMutation> {
    const cleanPayload = sanitizePayload(input.payload);
    const id = generateUuid();
    const mutation: OfflineMutation = {
      id,
      entity_type: input.entity_type,
      entity_id: input.entity_id,
      operation: input.operation,
      endpoint: input.endpoint,
      method: input.method,
      payload: cleanPayload,
      base_version: input.base_version ?? 1,
      idempotency_key: `idem-${id}`,
      status: 'PENDING',
      retry_count: 0,
      max_retries: input.max_retries ?? 5,
      next_retry_at: null,
      created_at: new Date().toISOString(),
    };

    await offlineDb.putMutation(mutation);
    return mutation;
  },

  async getAll(): Promise<OfflineMutation[]> {
    return offlineDb.getAllMutations();
  },

  async getPendingOrDue(): Promise<OfflineMutation[]> {
    const all = await offlineDb.getAllMutations();
    const now = Date.now();
    return all.filter(
      (m) =>
        m.status === 'PENDING' ||
        (m.status === 'RETRY_WAIT' && (m.next_retry_at === null || m.next_retry_at <= now))
    );
  },

  async updateMutation(mutation: OfflineMutation): Promise<void> {
    await offlineDb.putMutation(mutation);
  },

  async removeSynced(id: string): Promise<void> {
    const existing = await offlineDb.getMutationById(id);
    if (!existing) return;
    // Chỉ cho phép xóa các bản ghi đã xác nhận SYNCED hoặc người dùng chủ động hủy CONFLICT/FAILED
    if (existing.status === 'SYNCED' || existing.status === 'CONFLICT' || existing.status === 'FAILED') {
      await offlineDb.deleteMutation(id);
    }
  },
};
