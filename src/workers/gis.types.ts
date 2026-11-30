import { TreeHealthStatus } from '../types';

/**
 * Dữ liệu cây tối giản có thể serialize truyền sang Web Worker (tránh gửi dư thừa ghi chú, ảnh, lịch sử)
 */
export interface GisTreeInput {
  id: string;
  latitude: number;
  longitude: number;
  healthStatus: TreeHealthStatus;
  tiltAngleDeg?: number;
  hollowRatioPercent?: number;
  dbhCm?: number;
}

export type GisRiskRating = 'LOW' | 'MODERATE' | 'HIGH' | 'EXTREME';

export interface GisTreeDistanceResult {
  id: string;
  distanceMeters: number;
}

export interface GisRadiusFilterResult {
  matchedIds: string[];
  distancesById: Record<string, number>;
  nearestId: string | null;
  nearestDistanceMeters: number | null;
}

export interface GisRiskSummaryItem {
  id: string;
  rating: GisRiskRating;
  score: number;
}

export interface GisRiskMatrixResult {
  counts: {
    LOW: number;
    MODERATE: number;
    HIGH: number;
    EXTREME: number;
  };
  extremeIds: string[];
  highIds: string[];
  items: GisRiskSummaryItem[];
}

export type GisWorkerRequestPayload =
  | {
      type: 'CALCULATE_DISTANCES';
      centerLat: number;
      centerLng: number;
      trees: GisTreeInput[];
    }
  | {
      type: 'FILTER_BY_RADIUS';
      centerLat: number;
      centerLng: number;
      radiusMeters: number;
      trees: GisTreeInput[];
    }
  | {
      type: 'ANALYZE_RISK_MATRIX';
      trees: GisTreeInput[];
    };

export type GisWorkerRequest = GisWorkerRequestPayload & {
  requestId: string;
};

export interface GisWorkerSuccessResponse<T = unknown> {
  requestId: string;
  ok: true;
  durationMs: number;
  data: T;
}

export interface GisWorkerErrorResponse {
  requestId: string;
  ok: false;
  durationMs: number;
  error: string;
}

export type GisWorkerResponse<T = unknown> =
  | GisWorkerSuccessResponse<T>
  | GisWorkerErrorResponse;
