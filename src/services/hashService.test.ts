import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import {
  buildTreePayload,
  buildCareRecordPayload,
  canonicalize,
  computeRecordHash,
  sha256Hex,
} from './hashService';

const require = createRequire(import.meta.url);
const backendHashService = require('../../backend/src/services/hashService.js');

test('sha256Hex matches known test vectors', () => {
  // Empty string SHA-256
  assert.equal(
    sha256Hex(''),
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
  );

  // 'UrbanTree'
  assert.equal(
    sha256Hex('UrbanTree'),
    'd935554e4cb46c708c9a8f0f805ece10a241c44fa78c064f5b8bf9643f49749f'
  );
});

test('canonicalize produces deterministic compact single-line JSON', () => {
  const tree = {
    id: 'tree-001',
    publicCode: 'TREE-001',
    treeTypeId: 'type-bang',
    displayName: 'Cây Bàng Đài Loan',
    address: 'Công viên Tao Đàn, Quận 1',
    latitude: 10.773829,
    longitude: 106.691741,
    plantedAt: '2021-03-15',
    healthStatus: 'GOOD' as const,
    updatedAt: '2026-11-05T04:30:00.000Z',
  };

  const payload = buildTreePayload(tree);
  const json1 = canonicalize(payload);
  const json2 = canonicalize(payload);

  assert.equal(json1, json2);
  assert.ok(!json1.includes('\n'), 'JSON must not contain newlines');
  assert.ok(json1.includes('"schemaVersion":1'));
  assert.ok(json1.includes('"recordType":"TREE_PROFILE"'));
  assert.ok(json1.includes('"displayName":"Cây Bàng Đài Loan"'));
});

test('changing any critical field changes the canonical hash', () => {
  const care1 = {
    id: 'care-101',
    treeId: 'tree-001',
    actionType: 'PRUNING' as const,
    notes: 'Đã cắt tỉa cành khô',
    performedAt: '2026-11-05T04:30:00.000Z',
    staffUserId: 'staff-01',
  };

  const res1 = computeRecordHash('CARE_RECORD', care1);

  // Altering notes slightly
  const careTampered = {
    ...care1,
    notes: 'Đã cắt tỉa cành mục và lá sâu',
  };

  const res2 = computeRecordHash('CARE_RECORD', careTampered);

  assert.notEqual(res1.hash, res2.hash, 'Hashes must differ when data is modified');
  assert.equal(res1.hash.length, 64, 'SHA-256 hash must be 64 hex characters');
});

test('Vietnamese Unicode NFC and whitespace trimming work consistently', () => {
  const treeA = {
    id: 'tree-002',
    publicCode: 'TREE-002',
    displayName: '   Cây Giáng Hương   ',
    latitude: 10.77112233,
    longitude: 106.69998811,
    plantedAt: '2020-01-01',
    updatedAt: '2026-11-05T04:30:00.000Z',
  };

  const treeB = {
    id: 'tree-002',
    publicCode: 'TREE-002',
    displayName: 'Cây Giáng Hương',
    latitude: 10.771122,
    longitude: 106.699988,
    plantedAt: '2020-01-01',
    updatedAt: '2026-11-05T04:30:00.000Z',
  };

  const resA = computeRecordHash('TREE_PROFILE', treeA);
  const resB = computeRecordHash('TREE_PROFILE', treeB);

  // Both should normalize to trimmed string and 6-decimal coordinates
  assert.equal(resA.hash, resB.hash);
});

test('NFD decomposed Vietnamese Unicode matches NFC composed Unicode', () => {
  const nfcTree = {
    id: 'tree-003',
    publicCode: 'TREE-003',
    displayName: 'Cây Bàng Đài Loan',
    address: 'Đường Hòa Bình, Ninh Kiều, Cần Thơ',
    latitude: 10.0321,
    longitude: 105.7875,
    plantedAt: '2022-05-10',
    updatedAt: '2026-11-05T04:30:00.000Z',
  };
  const nfdTree = {
    ...nfcTree,
    displayName: nfcTree.displayName.normalize('NFD'),
    address: nfcTree.address.normalize('NFD'),
  };

  const resNfc = computeRecordHash('TREE_PROFILE', nfcTree);
  const resNfd = computeRecordHash('TREE_PROFILE', nfdTree);
  assert.equal(resNfc.canonicalJson, resNfd.canonicalJson);
  assert.equal(resNfc.hash, resNfd.hash);
});

test('Timezones normalize to the same UTC ISO-8601 hash', () => {
  const careUtc = {
    id: 'care-tz-1',
    treeId: 'tree-003',
    actionType: 'WATERING' as const,
    notes: 'Tưới nước định kỳ',
    performedAt: '2026-11-05T04:30:00.000Z',
    staffUserId: 'staff-02',
  };
  const careVn = {
    ...careUtc,
    performedAt: '2026-11-05T11:30:00+07:00',
  };
  assert.equal(
    computeRecordHash('CARE_RECORD', careUtc).hash,
    computeRecordHash('CARE_RECORD', careVn).hash
  );
});

test('null, undefined, and missing fields produce deterministic identical hashes', () => {
  const minimal1 = { id: 't1', publicCode: 'TREE-100', displayName: 'Sao đen' };
  const minimal2 = {
    id: 't1',
    publicCode: 'TREE-100',
    displayName: 'Sao đen',
    treeTypeId: undefined,
    address: undefined,
    latitude: null as any,
    longitude: undefined,
    updatedAt: '',
  };
  assert.equal(
    computeRecordHash('TREE_PROFILE', minimal1).hash,
    computeRecordHash('TREE_PROFILE', minimal2).hash
  );
});

test('canonicalize is independent of object property insertion order', () => {
  const objA = { b: 2, nested: { z: 'Z', a: 'A' }, a: 1 };
  const objB = { a: 1, nested: { a: 'A', z: 'Z' }, b: 2 };
  assert.equal(canonicalize(objA), canonicalize(objB));
});

test('PII fields are excluded from canonical payloads', () => {
  const careBase = {
    id: 'care-pii-1',
    treeId: 'tree-001',
    actionType: 'PRUNING' as const,
    notes: 'Cắt tỉa',
    performedAt: '2026-11-05T04:30:00.000Z',
    staffUserId: 'staff-01',
  };
  const careWithPii = {
    ...careBase,
    caretaker_name: 'Nguyễn Văn A',
    staffName: 'Nguyễn Văn A',
  };
  assert.equal(
    computeRecordHash('CARE_RECORD', careBase).hash,
    computeRecordHash('CARE_RECORD', careWithPii).hash
  );

  const incBase = {
    id: 'inc-1',
    publicCode: 'INC-01',
    treeId: 'tree-001',
    severity: 'HIGH' as const,
    description: 'Cành gãy',
    latitude: 10.0321,
    longitude: 105.7875,
    reportedAt: '2026-11-05T04:30:00.000Z',
  };
  const incWithPii = {
    ...incBase,
    reporter_name: 'Trần Thị B',
    reporter_phone: '0909123456',
    reporter_email: 'b@example.com',
  };
  assert.equal(
    computeRecordHash('INCIDENT_REPORT', incBase).hash,
    computeRecordHash('INCIDENT_REPORT', incWithPii).hash
  );
});

test('Cross-verification: Frontend and Backend produce 100% identical Canonical JSON and SHA-256 (Zero Mismatch)', () => {
  const feTree = {
    id: '15',
    publicCode: 'TREE-015',
    treeTypeId: 'type-sao-den',
    displayName: 'Cây Sao Đen'.normalize('NFD'),
    address: 'Đại lộ Hòa Bình, Cần Thơ',
    latitude: 10.03345678,
    longitude: 105.78765432,
    plantedAt: '2020-06-01',
    healthStatus: 'GOOD' as const,
    updatedAt: '2026-11-05T11:30:00+07:00',
  };
  const beTreeSame = {
    id: '15',
    tree_code: 'TREE-015',
    tree_type_id: 'type-sao-den',
    species: 'Cây Sao Đen',
    location_name: 'Đại lộ Hòa Bình, Cần Thơ',
    latitude: 10.033457,
    longitude: 105.787654,
    planted_date: '2020-06-01',
    health_status: 'GOOD',
    updated_at: '2026-11-05T04:30:00.000Z',
  };

  const feRes = computeRecordHash('TREE_PROFILE', feTree);
  const beRes = backendHashService.computeRecordHash('TREE_PROFILE', beTreeSame);
  assert.equal(feRes.canonicalJson, beRes.canonicalJson);
  assert.equal(feRes.hash, beRes.hash);
  assert.equal(backendHashService.hashTreeProfile(beTreeSame), feRes.hash);

  const care = {
    id: 'CARE-101',
    treeId: '15',
    actionType: 'PRUNING' as const,
    notes: 'Cắt tỉa định kỳ',
    performedAt: '2026-11-05T04:30:00.000Z',
    staffUserId: 'staff-03',
    caretaker_name: 'Lê Văn C',
  };
  const feCare = computeRecordHash('CARE_RECORD', care);
  const beCare = backendHashService.computeRecordHash('CARE_RECORD', care);
  assert.equal(feCare.canonicalJson, beCare.canonicalJson);
  assert.equal(feCare.hash, beCare.hash);
  assert.equal(backendHashService.hashCareLog(care), feCare.hash);

  const inc = {
    id: 'INC-88',
    publicCode: 'INC-88',
    treeId: '15',
    severity: 'HIGH' as const,
    description: 'Nghiêng 15 độ',
    latitude: 10.0334567,
    longitude: 105.7876541,
    reportedAt: '2026-11-05T04:30:00.000Z',
    reporter_phone: '0912345678',
  };
  const feInc = computeRecordHash('INCIDENT_REPORT', inc);
  const beInc = backendHashService.computeRecordHash('INCIDENT_REPORT', inc);
  assert.equal(feInc.canonicalJson, beInc.canonicalJson);
  assert.equal(feInc.hash, beInc.hash);
  assert.equal(backendHashService.hashIncidentReport(inc), feInc.hash);
});
