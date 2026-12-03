import { computeRecordHash } from '../src/services/hashService';

const tree: any = {
  id: 'tree-1',
  publicCode: 'TREE-001',
  treeTypeId: 'type-1',
  displayName: 'Cây Bàng Đài Loan',
  address: 'Công viên 23/9, Q.1, TP.HCM',
  latitude: 10.7684,
  longitude: 106.6934,
  plantedAt: '2023-01-15',
  healthStatus: 'GOOD',
  updatedAt: '2026-11-05T04:30:00.000Z',
};

const a = computeRecordHash('TREE_PROFILE', tree);
console.log('canonical:', a.canonicalJson);
console.log('hash A     :', a.hash);

const t2: any = { ...tree };
delete t2.updatedAt;
const b = computeRecordHash('TREE_PROFILE', t2);
console.log('hash B (no updatedAt):', b.hash);
console.log('SAME?', a.hash === b.hash);

// canonicalize field-order sensitivity
const c1 = computeRecordHash('TREE_PROFILE', tree);
const reordered: any = { updatedAt: tree.updatedAt, healthStatus: tree.healthStatus, plantedAt: tree.plantedAt, longitude: tree.longitude, latitude: tree.latitude, address: tree.address, displayName: tree.displayName, treeTypeId: tree.treeTypeId, publicCode: tree.publicCode, id: tree.id };
const c2 = computeRecordHash('TREE_PROFILE', reordered);
console.log('SAME after key reorder?', c1.hash === c2.hash);
