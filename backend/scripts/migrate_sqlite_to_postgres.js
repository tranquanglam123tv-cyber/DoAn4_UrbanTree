/**
 * UrbanTree v6.0 — G2.3 SQLite -> PostgreSQL 16 + PostGIS Migration & Deep Reconciliation Script
 * Yêu cầu cài `pg` khi chạy staging: npm install pg --prefix backend --no-save
 * Cách chạy: DATABASE_URL=postgres://... node backend/scripts/migrate_sqlite_to_postgres.js
 */
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const sqlite3 = require('sqlite3').verbose();

const TOPOLOGICAL_TABLE_ORDER = [
  'users',
  'tree_types',
  'departments',
  'operational_zones',
  'routes',
  'teams',
  'equipment',
  'campaigns',
  'maintenance_rules',
  'trees',
  'work_orders',
  'work_order_items',
  'work_order_history',
  'care_records',
  'incidents',
  'incident_updates',
  'incident_duplicate_reports',
  'ai_assessments',
  'integrity_anchors',
  'blockchain_audits',
  'blockchain_anchor_jobs',
  'blockchain_anchor_queue',
  'notifications',
  'otp_codes',
  'idempotency_keys',
];

function buildInsertSql(tableName, cols) {
  const colNamesSql = cols.map((c) => `"${c}"`).join(', ');
  const placeholders = cols.map((_, idx) => `$${idx + 1}`).join(', ');
  // AUD-004: Tuyệt đối không dùng ON CONFLICT DO NOTHING để tránh bỏ qua lỗi trùng khóa âm thầm
  return `INSERT INTO "${tableName}" (${colNamesSql}) VALUES (${placeholders})`;
}

async function ensureTargetCleanOrTruncate(pgClient, orderedTables, cleanFlag = false) {
  const nonEmpty = [];
  for (const name of orderedTables) {
    const res = await pgClient.query(`SELECT COUNT(*)::int AS c FROM "${name}"`);
    const count = res.rows[0] ? res.rows[0].c : 0;
    if (count > 0) {
      nonEmpty.push({ table: name, count });
    }
  }

  if (nonEmpty.length > 0 && !cleanFlag) {
    const summary = nonEmpty.map((t) => `${t.table}(${t.count})`).join(', ');
    throw new Error(
      `[AUD-004] Target PostgreSQL database is NOT empty (${summary}). Aborting migration to prevent silent data drift. Re-run with --clean to truncate target tables first.`
    );
  }

  if (nonEmpty.length > 0 && cleanFlag) {
    const tableList = [...orderedTables].reverse().map((t) => `"${t}"`).join(', ');
    await pgClient.query(`TRUNCATE TABLE ${tableList} RESTART IDENTITY CASCADE`);
    console.log(`🧹 [--clean] Đã xóa sạch ${nonEmpty.length} bảng đích trước khi migrate.`);
  }
}

async function runMigration(options = {}) {
  const cleanFlag = Boolean(options.clean ?? process.argv.includes('--clean'));
  let PgPool;
  try {
    ({ Pool: PgPool } = require('pg'));
  } catch {
    console.error('❌ Thiếu package "pg". Hãy chạy: npm install pg --prefix backend');
    process.exit(1);
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error('❌ Thiếu biến môi trường DATABASE_URL');
    process.exit(1);
  }

  const sqlitePath = path.resolve(__dirname, '../urbantree.db');
  const sqliteDb = new sqlite3.Database(sqlitePath);
  const pgPool = new PgPool({ connectionString: databaseUrl });

  const sqlAll = (sql) => new Promise((res, rej) => sqliteDb.all(sql, (e, r) => (e ? rej(e) : res(r))));

  try {
    const schemaSql = fs.readFileSync(path.resolve(__dirname, '../migrations/001_init_postgres_postgis.sql'), 'utf8');
    await pgPool.query(schemaSql);
    console.log('✅ Đã khởi tạo Schema PostgreSQL 16 + PostGIS.');

    const existingTables = (await sqlAll("SELECT name FROM sqlite_master WHERE type='table' AND name != 'sqlite_sequence'")).map((r) => r.name);
    const orderedTables = TOPOLOGICAL_TABLE_ORDER.filter((t) => existingTables.includes(t));
    for (const t of existingTables) {
      if (!orderedTables.includes(t)) orderedTables.push(t);
    }

    const report = [];
    const client = await pgPool.connect();
    try {
      await client.query('BEGIN');

      // AUD-004: Kiểm tra bảng đích phải trống (hoặc --clean được xác nhận)
      await ensureTargetCleanOrTruncate(client, orderedTables, cleanFlag);

      for (const name of orderedTables) {
        const rows = await sqlAll(`SELECT * FROM "${name}"`);
        if (rows.length === 0) {
          report.push({ table: name, sqliteCount: 0, pgCount: 0, match: true });
          continue;
        }

        const cols = Object.keys(rows[0]);
        const insertSql = buildInsertSql(name, cols);

        for (const row of rows) {
          const vals = cols.map((c) => row[c]);
          await client.query(insertSql, vals);
        }

        // Cập nhật PostGIS geom (X = longitude, Y = latitude)
        if (name === 'trees' || name === 'incidents') {
          await client.query(
            `UPDATE "${name}" SET "geom" = ST_SetSRID(ST_MakePoint("longitude", "latitude"), 4326)::geography
             WHERE "latitude" IS NOT NULL AND "longitude" IS NOT NULL`
          );
        }

        // Đồng bộ IDENTITY sequence
        if (cols.includes('id') && typeof rows[0].id === 'number') {
          await client.query(
            `SELECT setval(pg_get_serial_sequence('"${name}"', 'id'), COALESCE((SELECT MAX(id) FROM "${name}"), 1), true)`
          );
        }

        const pgCountRes = await client.query(`SELECT COUNT(*)::int AS c FROM "${name}"`);
        const pgCount = pgCountRes.rows[0].c;
        report.push({ table: name, sqliteCount: rows.length, pgCount, match: pgCount === rows.length });
      }

      // 1. Đối soát số lượng bản ghi 100%
      const mismatch = report.filter((r) => !r.match);
      assert.strictEqual(mismatch.length, 0, `Sai lệch số lượng bản ghi: ${JSON.stringify(mismatch)}`);

      // 2. Đối soát tọa độ PostGIS geom khớp với latitude, longitude
      const geomDriftRes = await client.query(
        `SELECT COUNT(*)::int AS c FROM "trees"
         WHERE "latitude" IS NOT NULL AND "longitude" IS NOT NULL
           AND (ABS(ST_X("geom"::geometry) - "longitude") > 1e-9 OR ABS(ST_Y("geom"::geometry) - "latitude") > 1e-9)`
      );
      assert.strictEqual(geomDriftRes.rows[0].c, 0, 'Phát hiện sai lệch tọa độ PostGIS geom trên bảng trees!');

      // 3. Đối soát phân bố trạng thái Work Orders (12 trạng thái)
      const sqliteWoDist = await sqlAll('SELECT status, COUNT(*) AS c FROM work_orders GROUP BY status ORDER BY status');
      const pgWoDist = (await client.query('SELECT status, COUNT(*)::int AS c FROM "work_orders" GROUP BY status ORDER BY status')).rows;
      assert.deepStrictEqual(pgWoDist, sqliteWoDist, 'Sai lệch phân bố trạng thái work_orders!');

      // 4. Đối soát phân bố anchor_status của care_records
      const sqliteCareDist = await sqlAll('SELECT anchor_status, COUNT(*) AS c FROM care_records GROUP BY anchor_status ORDER BY anchor_status');
      const pgCareDist = (await client.query('SELECT anchor_status, COUNT(*)::int AS c FROM "care_records" GROUP BY anchor_status ORDER BY anchor_status')).rows;
      assert.deepStrictEqual(pgCareDist, sqliteCareDist, 'Sai lệch phân bố anchor_status của care_records!');

      // 5. Đối soát khóa ngoại / bản ghi mồ côi
      const orphanItemsRes = await client.query(
        `SELECT COUNT(*)::int AS c FROM "work_order_items" woi
         LEFT JOIN "work_orders" wo ON woi."work_order_id" = wo."id"
         WHERE wo."id" IS NULL`
      );
      assert.strictEqual(orphanItemsRes.rows[0].c, 0, 'Phát hiện work_order_items mồ côi!');

      await client.query('COMMIT');
      console.log('🎉 MIGRATION & DEEP FORENSIC RECONCILIATION 100% PASS:');
      console.table(report);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } finally {
    sqliteDb.close();
    await pgPool.end();
  }
}

if (require.main === module) {
  runMigration().catch((err) => {
    console.error('💥 Migration failed:', err);
    process.exit(1);
  });
}

module.exports = {
  TOPOLOGICAL_TABLE_ORDER,
  buildInsertSql,
  ensureTargetCleanOrTruncate,
  runMigration,
};
