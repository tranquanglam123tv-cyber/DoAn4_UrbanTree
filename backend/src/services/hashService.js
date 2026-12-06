const crypto = require('crypto');

/**
 * Dịch vụ Băm Dữ liệu Chuẩn hóa (Canonical JSON v1 + SHA-256 Hashing Service)
 * Đồng bộ 100% quy tắc chuẩn hóa với Frontend `src/services/hashService.ts` (Zero Mismatch),
 * đồng thời giữ bộ hàm Legacy v0 để xác minh dữ liệu lịch sử mà không ghi đè hash cũ.
 */

const HASH_SPEC_VERSION = 'canonical-json-v1';

function normalizeString(val) {
  if (val === null || val === undefined) return null;
  return String(val).trim().normalize('NFC');
}

function normalizeCoordinate(val) {
  if (val === null || val === undefined || val === '') return 0;
  const num = typeof val === 'number' ? val : parseFloat(String(val));
  if (!Number.isFinite(num)) return 0;
  const rounded = Number(num.toFixed(6));
  return Object.is(rounded, -0) ? 0 : rounded;
}

function normalizeTimestamp(val) {
  if (val === null || val === undefined || String(val).trim() === '') return '';
  const raw = String(val).trim();
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw.normalize('NFC');
  return d.toISOString();
}

function canonicalizeJsonValue(value) {
  if (value === null) return null;
  if (typeof value === 'string') return value.normalize('NFC');
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return null;
    return Object.is(value, -0) ? 0 : value;
  }
  if (typeof value === 'boolean') return value;
  if (Array.isArray(value)) {
    return value.map((item) => (item === undefined ? null : canonicalizeJsonValue(item)));
  }
  if (typeof value === 'object') {
    const sorted = {};
    for (const key of Object.keys(value).sort()) {
      const v = value[key];
      if (v !== undefined) {
        sorted[key] = canonicalizeJsonValue(v);
      }
    }
    return sorted;
  }
  return value;
}

function canonicalize(payload) {
  return JSON.stringify(canonicalizeJsonValue(payload));
}

function sha256Hex(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex');
}

// ==========================================
// CANONICAL JSON V1 PAYLOAD BUILDERS (PII-FREE)
// ==========================================

function buildTreePayload(tree) {
  if (!tree) {
    throw new Error('hashService: Thông tin cây xanh không được để trống');
  }
  return {
    schemaVersion: 1,
    recordType: 'TREE_PROFILE',
    recordId: normalizeString(tree.id ?? tree.recordId) || '',
    publicCode: normalizeString(tree.publicCode ?? tree.tree_code) || '',
    treeTypeId: normalizeString(tree.treeTypeId ?? tree.tree_type_id),
    displayName: normalizeString(tree.displayName ?? tree.species ?? tree.name) || '',
    address: normalizeString(tree.address ?? tree.location_name) || '',
    latitude: normalizeCoordinate(tree.latitude),
    longitude: normalizeCoordinate(tree.longitude),
    plantedAt: normalizeString(tree.plantedAt ?? tree.planted_date) || '',
    healthStatus: normalizeString(tree.healthStatus ?? tree.health_status) || 'GOOD',
    updatedAt: normalizeTimestamp(tree.updatedAt ?? tree.updated_at ?? tree.createdAt ?? tree.created_at),
  };
}

function buildCareRecordPayload(care) {
  if (!care) {
    throw new Error('hashService: Thông tin chăm sóc không được để trống');
  }
  // Loại bỏ hoàn toàn PII (caretaker_name, staffName); chỉ giữ ID kỹ thuật nếu có
  return {
    schemaVersion: 1,
    recordType: 'CARE_RECORD',
    recordId: normalizeString(care.id ?? care.care_code ?? care.recordId) || '',
    treeId: normalizeString(care.treeId ?? care.tree_id) || '',
    actionType: normalizeString(care.actionType ?? care.action_type) || 'WATERING',
    notes: normalizeString(care.notes ?? care.description) || '',
    performedAt: normalizeTimestamp(care.performedAt ?? care.action_date ?? care.createdAt ?? care.created_at),
    performedByUserId: normalizeString(care.staffUserId ?? care.staff_id ?? care.performedByUserId) || '',
  };
}

function buildIncidentReportPayload(incident) {
  if (!incident) {
    throw new Error('hashService: Thông tin sự cố không được để trống');
  }
  // Loại bỏ hoàn toàn PII (reporter_name, reporter_phone, reporter_email)
  return {
    schemaVersion: 1,
    recordType: 'INCIDENT_REPORT',
    recordId: normalizeString(incident.id ?? incident.incident_id ?? incident.recordId) || '',
    publicCode: normalizeString(incident.publicCode ?? incident.incident_code) || '',
    treeId: normalizeString(incident.treeId ?? incident.tree_id),
    severity: normalizeString(incident.severity) || 'MEDIUM',
    description: normalizeString(incident.description) || '',
    latitude: normalizeCoordinate(incident.latitude),
    longitude: normalizeCoordinate(incident.longitude),
    reportedAt: normalizeTimestamp(incident.reportedAt ?? incident.reported_at ?? incident.createdAt ?? incident.created_at),
  };
}

function buildIncidentResolutionPayload(incident, resolvedByUserId = 'admin', note = '') {
  if (!incident) {
    throw new Error('hashService: Thông tin nghiệm thu sự cố không được để trống');
  }
  return {
    schemaVersion: 1,
    recordType: 'INCIDENT_RESOLUTION',
    recordId: normalizeString(incident.id ?? incident.incident_id ?? incident.recordId) || '',
    incidentId: normalizeString(incident.id ?? incident.incident_id ?? incident.incidentId) || '',
    finalStatus: normalizeString(incident.status ?? incident.finalStatus) || 'RESOLVED',
    resolutionNote: normalizeString(note ?? incident.resolution_note ?? incident.resolutionNote) || '',
    resolvedAt: normalizeTimestamp(incident.resolvedAt ?? incident.resolved_at),
    resolvedByUserId: normalizeString(resolvedByUserId ?? incident.resolvedByUserId ?? incident.assigned_staff_id) || '',
  };
}

function buildAiAssessmentPayload(assessment) {
  if (!assessment) {
    throw new Error('hashService: Thông tin đánh giá AI không được để trống');
  }
  const scoreNum = Number(assessment.score || 0);
  return {
    schemaVersion: 1,
    recordType: 'AI_ASSESSMENT',
    treeId: normalizeString(assessment.treeId ?? assessment.tree_id) || '',
    assessmentType: normalizeString(assessment.assessmentType ?? assessment.assessment_type) || 'RISK',
    riskLevel: normalizeString(assessment.riskLevel ?? assessment.risk_level) || '',
    score: Number.isFinite(scoreNum) ? Number(scoreNum.toFixed(1)) : 0,
    createdAt: normalizeTimestamp(assessment.createdAt ?? assessment.created_at),
  };
}

function computeRecordHash(recordType, recordData, options = {}) {
  let payload;
  switch (recordType) {
    case 'TREE_PROFILE':
      payload = buildTreePayload(recordData);
      break;
    case 'CARE_RECORD':
    case 'CARE_LOG':
      payload = buildCareRecordPayload(recordData);
      break;
    case 'INCIDENT_REPORT':
      payload = buildIncidentReportPayload(recordData);
      break;
    case 'INCIDENT_RESOLUTION':
      payload = buildIncidentResolutionPayload(
        recordData,
        options.resolvedBy || 'admin',
        options.note !== undefined ? options.note : 'Đã giải quyết sự cố'
      );
      break;
    case 'AI_ASSESSMENT':
      payload = buildAiAssessmentPayload(recordData);
      break;
    default:
      throw new Error(`Unsupported record type: ${recordType}`);
  }
  const canonicalJson = canonicalize(payload);
  const hash = sha256Hex(canonicalJson);
  return { canonicalJson, hash, payload, hashVersion: HASH_SPEC_VERSION };
}

// ==========================================
// PUBLIC HASHING API (CANONICAL JSON V1)
// ==========================================

function hashTreeProfile(tree) {
  const payload = buildTreePayload(tree);
  if (!payload.publicCode || !payload.displayName) {
    throw new Error('hashService: Cây xanh phải có tree_code và species để tính mã băm');
  }
  return sha256Hex(canonicalize(payload));
}

function hashCareLog(care) {
  const payload = buildCareRecordPayload(care);
  return sha256Hex(canonicalize(payload));
}

function hashIncidentReport(incident) {
  const payload = buildIncidentReportPayload(incident);
  return sha256Hex(canonicalize(payload));
}

function hashAiAssessment(assessment) {
  const payload = buildAiAssessmentPayload(assessment);
  return sha256Hex(canonicalize(payload));
}

function hashGenericString(text) {
  return sha256Hex(String(text));
}

// ==========================================
// LEGACY V0 HASH FUNCTIONS (HISTORICAL VERIFICATION ONLY)
// ==========================================

function hashTreeProfileLegacyV0(tree) {
  if (!tree) return null;
  const treeCode = (tree.tree_code || tree.publicCode || '').trim();
  const species = (tree.species || tree.displayName || '').trim();
  const locationName = (tree.location_name || tree.address || '').trim();
  const latitude = Number(tree.latitude !== undefined ? tree.latitude : 0);
  const longitude = Number(tree.longitude !== undefined ? tree.longitude : 0);
  const plantedDate = (tree.planted_date || tree.plantedAt || '').trim();
  return sha256Hex(`${treeCode}|${species}|${locationName}|${latitude}|${longitude}|${plantedDate}`);
}

function hashCareLogLegacyV0(care) {
  if (!care) return null;
  const treeId = care.tree_id ?? care.treeId ?? '';
  const caretakerName = (care.caretaker_name || '').trim();
  const actionType = (care.action_type || care.actionType || '').trim();
  const actionDate = (care.action_date || care.performedAt || '').trim();
  return sha256Hex(`${treeId}|${caretakerName}|${actionType}|${actionDate}`);
}

function hashIncidentReportLegacyV0(incident) {
  if (!incident) return null;
  const incidentId = incident.id || incident.incident_id || '';
  const treeId = incident.tree_id ?? incident.treeId ?? '';
  const severity = (incident.severity || '').trim();
  const status = (incident.status || '').trim();
  const resolvedAt = (incident.resolved_at || incident.resolvedAt || '').trim();
  return sha256Hex(`${incidentId}|${treeId}|${severity}|${status}|${resolvedAt}`);
}

function hashAiAssessmentLegacyV0(assessment) {
  if (!assessment) return null;
  const treeId = assessment.tree_id ?? assessment.treeId ?? '';
  const assessmentType = (assessment.assessment_type || assessment.assessmentType || 'RISK').trim();
  const riskLevel = (assessment.risk_level || assessment.riskLevel || '').trim();
  const score = Number(assessment.score || 0).toFixed(1);
  const createdAt = (assessment.created_at || assessment.createdAt || '').trim();
  return sha256Hex(`${treeId}|${assessmentType}|${riskLevel}|${score}|${createdAt}`);
}

/**
 * Xác minh tương thích ngược: ưu tiên Canonical JSON v1, fallback kiểm tra Legacy v0
 * để không đánh dấu sai lệch đối với dữ liệu lịch sử đã neo trước đây.
 */
function verifyRecordHashWithFallback(recordType, recordData, storedHash, options = {}) {
  const normalizedStored = String(storedHash || '').trim().toLowerCase();
  const { hash: v1Hash, canonicalJson, payload } = computeRecordHash(recordType, recordData, options);
  if (normalizedStored && v1Hash === normalizedStored) {
    return { matched: true, hashVersion: 'v1', v1Hash, legacyHash: null, canonicalJson, payload };
  }

  let legacyHash = null;
  if (recordType === 'TREE_PROFILE') legacyHash = hashTreeProfileLegacyV0(recordData);
  else if (recordType === 'CARE_RECORD' || recordType === 'CARE_LOG') legacyHash = hashCareLogLegacyV0(recordData);
  else if (recordType === 'INCIDENT_REPORT') legacyHash = hashIncidentReportLegacyV0(recordData);
  else if (recordType === 'AI_ASSESSMENT') legacyHash = hashAiAssessmentLegacyV0(recordData);

  if (normalizedStored && legacyHash && legacyHash === normalizedStored) {
    return { matched: true, hashVersion: 'v0-legacy', v1Hash, legacyHash, canonicalJson, payload };
  }

  return { matched: false, hashVersion: null, v1Hash, legacyHash, canonicalJson, payload };
}

module.exports = {
  HASH_SPEC_VERSION,
  normalizeString,
  normalizeCoordinate,
  normalizeTimestamp,
  canonicalize,
  sha256Hex,
  buildTreePayload,
  buildCareRecordPayload,
  buildIncidentReportPayload,
  buildIncidentResolutionPayload,
  buildAiAssessmentPayload,
  computeRecordHash,
  hashTreeProfile,
  hashCareLog,
  hashIncidentReport,
  hashAiAssessment,
  hashGenericString,
  hashTreeProfileLegacyV0,
  hashCareLogLegacyV0,
  hashIncidentReportLegacyV0,
  hashAiAssessmentLegacyV0,
  verifyRecordHashWithFallback,
};
