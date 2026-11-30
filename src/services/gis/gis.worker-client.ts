import { Tree } from '../../types';
import {
  GisRadiusFilterResult,
  GisRiskMatrixResult,
  GisTreeDistanceResult,
  GisTreeInput,
  GisWorkerRequestPayload,
  GisWorkerResponse,
} from '../../workers/gis.types';
import { processGisRequest } from '../../workers/gis.worker';

interface PendingRequest {
  resolve: (value: unknown) => void;
  reject: (reason?: unknown) => void;
  timer: ReturnType<typeof setTimeout>;
}

/**
 * Trích xuất các trường tối thiểu từ đối tượng Tree để truyền sang Worker (Zero Data Bloat)
 */
export function toGisTreeInputs(trees: Tree[]): GisTreeInput[] {
  const inputs: GisTreeInput[] = new Array(trees.length);
  for (let i = 0; i < trees.length; i++) {
    const t = trees[i];
    inputs[i] = {
      id: t.id,
      latitude: t.latitude,
      longitude: t.longitude,
      healthStatus: t.healthStatus,
      tiltAngleDeg: t.tiltAngleDeg,
      hollowRatioPercent: t.hollowRatioPercent,
      dbhCm: t.diameterCm,
    };
  }
  return inputs;
}

class GisWorkerClient {
  private worker: Worker | null = null;
  private pending = new Map<string, PendingRequest>();
  private reqCounter = 0;
  private workerDisabled = false;
  private readonly defaultTimeoutMs = 8000;

  private ensureWorker(): Worker | null {
    if (this.workerDisabled || typeof Worker === 'undefined') {
      return null;
    }
    if (this.worker) {
      return this.worker;
    }
    try {
      const w = new Worker(new URL('../../workers/gis.worker.ts', import.meta.url), {
        type: 'module',
      });
      w.onmessage = (event: MessageEvent<GisWorkerResponse>) => {
        const res = event.data;
        if (!res || !res.requestId) return;
        const entry = this.pending.get(res.requestId);
        if (!entry) return;
        clearTimeout(entry.timer);
        this.pending.delete(res.requestId);
        if (res.ok) {
          entry.resolve(res.data);
        } else {
          entry.reject(new Error(res.error || 'GIS Worker computation failed'));
        }
      };
      w.onerror = () => {
        // Khi Worker gặp lỗi không phục hồi, hủy toàn bộ pending và chuyển về fallback
        this.rejectAllPending(new Error('GIS Worker encountered an error, falling back to main thread'));
        this.dispose();
        this.workerDisabled = true;
      };
      this.worker = w;
      return w;
    } catch {
      this.workerDisabled = true;
      return null;
    }
  }

  private rejectAllPending(err: Error) {
    for (const [id, entry] of this.pending.entries()) {
      clearTimeout(entry.timer);
      entry.reject(err);
      this.pending.delete(id);
    }
  }

  private runTask<T>(payload: GisWorkerRequestPayload): Promise<T> {
    const requestId = `gis-${++this.reqCounter}-${Date.now()}`;
    const worker = this.ensureWorker();

    if (!worker) {
      // Fallback đồng nhất kết quả trên main thread nếu môi trường không hỗ trợ Worker
      return Promise.resolve(processGisRequest({ ...payload, requestId }) as T);
    }

    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(requestId);
        // Fallback nếu timeout thay vì làm treo UI
        try {
          const fallbackData = processGisRequest({ ...payload, requestId }) as T;
          resolve(fallbackData);
        } catch (err) {
          reject(err);
        }
      }, this.defaultTimeoutMs);

      this.pending.set(requestId, {
        resolve: resolve as (v: unknown) => void,
        reject,
        timer,
      });

      try {
        worker.postMessage({ ...payload, requestId });
      } catch {
        clearTimeout(timer);
        this.pending.delete(requestId);
        resolve(processGisRequest({ ...payload, requestId }) as T);
      }
    });
  }

  public calculateDistances(
    centerLat: number,
    centerLng: number,
    trees: Tree[]
  ): Promise<GisTreeDistanceResult[]> {
    return this.runTask<GisTreeDistanceResult[]>({
      type: 'CALCULATE_DISTANCES',
      centerLat,
      centerLng,
      trees: toGisTreeInputs(trees),
    });
  }

  public filterByRadius(
    centerLat: number,
    centerLng: number,
    radiusMeters: number,
    trees: Tree[]
  ): Promise<GisRadiusFilterResult> {
    return this.runTask<GisRadiusFilterResult>({
      type: 'FILTER_BY_RADIUS',
      centerLat,
      centerLng,
      radiusMeters,
      trees: toGisTreeInputs(trees),
    });
  }

  public analyzeRiskMatrix(trees: Tree[]): Promise<GisRiskMatrixResult> {
    return this.runTask<GisRiskMatrixResult>({
      type: 'ANALYZE_RISK_MATRIX',
      trees: toGisTreeInputs(trees),
    });
  }

  public dispose(): void {
    this.rejectAllPending(new Error('GIS Worker disposed'));
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
  }
}

export const gisWorkerClient = new GisWorkerClient();
