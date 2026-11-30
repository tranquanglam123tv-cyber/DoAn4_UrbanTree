import {
  GisRadiusFilterResult,
  GisRiskMatrixResult,
  GisRiskRating,
  GisTreeDistanceResult,
  GisTreeInput,
  GisWorkerRequest,
  GisWorkerResponse,
} from './gis.types';

/**
 * Tính khoảng cách địa lý Haversine (đơn vị: mét, làm tròn 0.1m)
 * Đồng nhất 100% công thức với src/utils/treeUtils.ts
 */
export function haversineDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371e3;
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c * 10) / 10;
}

/**
 * Đánh giá rủi ro ISA TRAQ trong Worker (đồng nhất 100% logic với calculateISATraqRating)
 */
export function computeISATraqScore(tree: GisTreeInput): { rating: GisRiskRating; score: number } {
  const tilt = tree.tiltAngleDeg ?? 0;
  const hollow = tree.hollowRatioPercent ?? 0;
  const health = tree.healthStatus;
  const isDeadOrCritical = health === 'DEAD' || health === 'CRITICAL';

  let riskPoints = 0;

  if (tilt >= 25) riskPoints += 4;
  else if (tilt >= 15) riskPoints += 3;
  else if (tilt >= 8) riskPoints += 2;
  else riskPoints += 1;

  if (hollow >= 55) riskPoints += 4;
  else if (hollow >= 35) riskPoints += 3;
  else if (hollow >= 20) riskPoints += 2;
  else riskPoints += 1;

  if (isDeadOrCritical) riskPoints += 4;
  else if (health === 'POOR') riskPoints += 3;
  else if (health === 'FAIR') riskPoints += 2;
  else riskPoints += 1;

  if (isDeadOrCritical || riskPoints >= 10 || (tilt >= 20 && hollow >= 45)) {
    return { rating: 'EXTREME', score: Math.min(riskPoints, 12) };
  }
  if (riskPoints >= 8 || tilt >= 15 || hollow >= 40) {
    return { rating: 'HIGH', score: riskPoints };
  }
  if (riskPoints >= 6 || tilt >= 10 || hollow >= 20) {
    return { rating: 'MODERATE', score: riskPoints };
  }
  return { rating: 'LOW', score: riskPoints };
}

export function processGisRequest(req: GisWorkerRequest): unknown {
  switch (req.type) {
    case 'CALCULATE_DISTANCES': {
      const results: GisTreeDistanceResult[] = new Array(req.trees.length);
      for (let i = 0; i < req.trees.length; i++) {
        const t = req.trees[i];
        results[i] = {
          id: t.id,
          distanceMeters: haversineDistanceMeters(req.centerLat, req.centerLng, t.latitude, t.longitude),
        };
      }
      return results;
    }

    case 'FILTER_BY_RADIUS': {
      const matchedIds: string[] = [];
      const distancesById: Record<string, number> = {};
      let nearestId: string | null = null;
      let nearestDistanceMeters: number | null = null;

      for (let i = 0; i < req.trees.length; i++) {
        const t = req.trees[i];
        if (!Number.isFinite(t.latitude) || !Number.isFinite(t.longitude)) continue;
        const d = haversineDistanceMeters(req.centerLat, req.centerLng, t.latitude, t.longitude);
        if (nearestDistanceMeters === null || d < nearestDistanceMeters) {
          nearestDistanceMeters = d;
          nearestId = t.id;
        }
        if (d <= req.radiusMeters) {
          matchedIds.push(t.id);
          distancesById[t.id] = d;
        }
      }

      const result: GisRadiusFilterResult = {
        matchedIds,
        distancesById,
        nearestId,
        nearestDistanceMeters,
      };
      return result;
    }

    case 'ANALYZE_RISK_MATRIX': {
      const counts = { LOW: 0, MODERATE: 0, HIGH: 0, EXTREME: 0 };
      const extremeIds: string[] = [];
      const highIds: string[] = [];
      const items = new Array(req.trees.length);

      for (let i = 0; i < req.trees.length; i++) {
        const t = req.trees[i];
        const { rating, score } = computeISATraqScore(t);
        counts[rating]++;
        if (rating === 'EXTREME') extremeIds.push(t.id);
        else if (rating === 'HIGH') highIds.push(t.id);
        items[i] = { id: t.id, rating, score };
      }

      const result: GisRiskMatrixResult = { counts, extremeIds, highIds, items };
      return result;
    }
  }
}

// Chỉ gắn listener khi chạy trong ngữ cảnh Web Worker thực tế
const workerScope = typeof self !== 'undefined'
  ? (self as unknown as { postMessage?: (msg: unknown) => void; onmessage?: ((e: MessageEvent<GisWorkerRequest>) => void) | null })
  : null;

if (workerScope && typeof workerScope.postMessage === 'function') {
  workerScope.onmessage = (event: MessageEvent<GisWorkerRequest>) => {
    const req = event.data;
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    try {
      const data = processGisRequest(req);
      const durationMs = Math.round(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0) * 100) / 100;
      const response: GisWorkerResponse = {
        requestId: req.requestId,
        ok: true,
        durationMs,
        data,
      };
      workerScope.postMessage!(response);
    } catch (err: unknown) {
      const durationMs = Math.round(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0) * 100) / 100;
      const response: GisWorkerResponse = {
        requestId: req.requestId,
        ok: false,
        durationMs,
        error: err instanceof Error ? err.message : 'GIS Worker error',
      };
      workerScope.postMessage!(response);
    }
  };
}
