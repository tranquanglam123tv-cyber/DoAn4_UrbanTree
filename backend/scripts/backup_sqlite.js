/**
 * UrbanTree v6.0 — AUD-009 Atomic SQLite Hot Backup (VACUUM INTO)
 * Tạo bản sao lưu SQLite nhất quán ngay cả khi backend đang chạy (zero Copy-Item drift).
 * Cách dùng: node backend/scripts/backup_sqlite.js [output_path]
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const sqlite3 = require('sqlite3').verbose();

async function backupSqlite(outputPathArg) {
  const dbPath = path.resolve(__dirname, '../urbantree.db');
  if (!fs.existsSync(dbPath)) {
    throw new Error(`Không tìm thấy CSDL nguồn: ${dbPath}`);
  }

  const backupDir = path.resolve(__dirname, '../../backups');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const targetPath = outputPathArg
    ? path.resolve(outputPathArg)
    : path.join(backupDir, `urbantree_hot_backup_${stamp}.db`);

  if (fs.existsSync(targetPath)) {
    fs.unlinkSync(targetPath);
  }

  const sourceDb = new sqlite3.Database(dbPath);
  await new Promise((resolve, reject) => {
    sourceDb.run('VACUUM INTO ?', [targetPath], (err) => {
      sourceDb.close(() => {
        if (err) reject(err);
        else resolve();
      });
    });
  });

  // Kiểm tra toàn vẹn bản backup bằng PRAGMA integrity_check
  const verifyDb = new sqlite3.Database(targetPath, sqlite3.OPEN_READONLY);
  const integrity = await new Promise((resolve, reject) => {
    verifyDb.get('PRAGMA integrity_check', (err, row) => {
      verifyDb.close(() => {
        if (err) reject(err);
        else resolve(row ? row.integrity_check : null);
      });
    });
  });

  if (integrity !== 'ok') {
    throw new Error(`Backup integrity_check thất bại: ${integrity}`);
  }

  const buf = fs.readFileSync(targetPath);
  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');

  return {
    source: dbPath,
    backupPath: targetPath,
    sizeBytes: buf.length,
    integrity,
    sha256,
  };
}

if (require.main === module) {
  const customOut = process.argv[2];
  backupSqlite(customOut)
    .then((res) => {
      console.log('✅ [AUD-009] Hot backup SQLite (VACUUM INTO) thành công:');
      console.log(JSON.stringify(res, null, 2));
      process.exit(0);
    })
    .catch((err) => {
      console.error('❌ [AUD-009] Hot backup thất bại:', err.message);
      process.exit(1);
    });
}

module.exports = { backupSqlite };
