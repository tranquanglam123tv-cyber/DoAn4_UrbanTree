const crypto = require('crypto');
const dbAdapter = require('../config/dbAdapter');

const LOCK_TTL_SECONDS = 30;

/**
 * 🔒 R1 (AUD-006): Canonicalize JSON trước khi băm SHA-256
 * Bảo đảm { a: 1, b: 2 } và { b: 2, a: 1 } cho ra cùng một hash ổn định.
 */
function canonicalizeJson(value) {
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => (item === undefined ? null : canonicalizeJson(item)));
  }
  const sorted = {};
  const keys = Object.keys(value).sort();
  for (const key of keys) {
    const val = value[key];
    if (val !== undefined) {
      sorted[key] = canonicalizeJson(val);
    }
  }
  return sorted;
}

function computeRequestHash(req) {
  const canonicalBody = JSON.stringify(canonicalizeJson(req.body || {}));
  return crypto.createHash('sha256').update(`${req.method}:${req.originalUrl}:${canonicalBody}`).digest('hex');
}

/**
 * 🔒 R1 (AUD-001): Đánh dấu hoàn tất idempotency BÊN TRONG cùng transaction nghiệp vụ.
 * Giúp thao tác ghi nghiệp vụ và cập nhật khóa COMPLETED commit/rollback nguyên tử.
 */
async function markIdempotencyCompletedInTx(tx, idempotencyKey, statusCode, body) {
  if (!idempotencyKey) return;
  const serialized = JSON.stringify(body);
  await tx.run(
    `UPDATE idempotency_keys
     SET status = 'COMPLETED', status_code = ?, response_json = ?
     WHERE key = ?`,
    [statusCode, serialized, idempotencyKey]
  );
}

/**
 * 🔒 R1 ATOMIC IDEMPOTENCY MIDDLEWARE
 * - Dùng INSERT OR IGNORE (SQLite) / ON CONFLICT DO NOTHING RETURNING (PostgreSQL).
 * - Canonical JSON SHA-256 request_hash chống tái sử dụng key khác payload (HTTP 422).
 * - KHÔNG giải phóng khóa IN_PROGRESS khi client disconnect giữa chừng (tránh trùng ghi khi DB đã commit).
 * - Hỗ trợ `req.commitIdempotency(tx, statusCode, body)` để gộp chung transaction nghiệp vụ.
 */
async function idempotencyMiddleware(req, res, next) {
  const idempotencyKey = req.headers['x-idempotency-key'];
  if (!idempotencyKey || typeof idempotencyKey !== 'string') {
    return next();
  }

  const trimmedKey = idempotencyKey.trim();
  if (!trimmedKey || trimmedKey.length > 128) {
    return res.status(400).json({
      success: false,
      message: 'X-Idempotency-Key không hợp lệ',
    });
  }

  const userId = req.user && req.user.id ? String(req.user.id) : null;
  const requestHash = computeRequestHash(req);
  const isPg = dbAdapter.isPostgres();

  try {
    // 1. Thu hồi khóa IN_PROGRESS bị kẹt quá TTL (30s)
    const cleanupSql = isPg
      ? `DELETE FROM idempotency_keys WHERE key = ? AND status = 'IN_PROGRESS' AND created_at < NOW() - INTERVAL '${LOCK_TTL_SECONDS} seconds'`
      : `DELETE FROM idempotency_keys WHERE key = ? AND status = 'IN_PROGRESS' AND datetime(created_at, '+${LOCK_TTL_SECONDS} seconds') < datetime('now')`;

    await dbAdapter.run(cleanupSql, [trimmedKey]);

    // 2. Chiếm khóa nguyên tử
    let acquired = false;
    if (isPg) {
      const insertRes = await dbAdapter.run(
        `INSERT INTO idempotency_keys (key, method, path, user_id, request_hash, status, status_code, response_json)
         VALUES (?, ?, ?, ?, ?, 'IN_PROGRESS', 0, '')
         ON CONFLICT (key) DO NOTHING
         RETURNING key`,
        [trimmedKey, req.method, req.originalUrl, userId, requestHash]
      );
      acquired = insertRes.rows.length > 0;
    } else {
      const insertRes = await dbAdapter.run(
        `INSERT OR IGNORE INTO idempotency_keys (key, method, path, user_id, request_hash, status, status_code, response_json)
         VALUES (?, ?, ?, ?, ?, 'IN_PROGRESS', 0, '')`,
        [trimmedKey, req.method, req.originalUrl, userId, requestHash]
      );
      acquired = insertRes.changes > 0;
    }

    if (!acquired) {
      const existing = await dbAdapter.get(
        'SELECT status, status_code, response_json, request_hash FROM idempotency_keys WHERE key = ?',
        [trimmedKey]
      );
      if (!existing) {
        return res.status(409).json({
          success: false,
          message: 'Yêu cầu đang được xử lý, vui lòng thử lại.',
        });
      }
      if (existing.request_hash && existing.request_hash !== requestHash) {
        return res.status(422).json({
          success: false,
          idempotencyMismatch: true,
          message: 'X-Idempotency-Key đã được sử dụng cho một payload khác. Vui lòng tạo key mới.',
        });
      }
      if (existing.status === 'IN_PROGRESS') {
        return res.status(409).json({
          success: false,
          inProgress: true,
          message: 'Thao tác có cùng Idempotency-Key đang được xử lý đồng thời. Chặn thực thi trùng.',
        });
      }

      res.setHeader('X-Idempotency-Replay', 'true');
      try {
        return res.status(existing.status_code).json(JSON.parse(existing.response_json));
      } catch {
        return res.status(existing.status_code).send(existing.response_json);
      }
    }

    // 3. Gắn helper để controller có thể commit idempotency ngay trong cùng transaction nghiệp vụ
    let committedInTx = false;
    req.idempotencyKey = trimmedKey;
    req.commitIdempotency = async (tx, statusCode, body) => {
      await markIdempotencyCompletedInTx(tx, trimmedKey, statusCode, body);
      committedInTx = true;
    };

    const originalJson = res.json.bind(res);
    res.json = (body) => {
      const statusCode = res.statusCode || 200;
      if (statusCode >= 200 && statusCode < 300) {
        if (committedInTx) {
          return originalJson(body);
        }
        const serialized = JSON.stringify(body);
        dbAdapter
          .run(
            `UPDATE idempotency_keys
             SET status = 'COMPLETED', status_code = ?, response_json = ?
             WHERE key = ?`,
            [statusCode, serialized, trimmedKey]
          )
          .then(() => originalJson(body))
          .catch(() => originalJson(body));
        return res;
      }

      // Chỉ giải phóng khóa khi ứng dụng chủ động trả về lỗi 4xx/5xx (chưa commit)
      void dbAdapter
        .run("DELETE FROM idempotency_keys WHERE key = ? AND status = 'IN_PROGRESS'", [trimmedKey])
        .catch(() => {});
      return originalJson(body);
    };

    next();
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

module.exports = {
  idempotencyMiddleware,
  canonicalizeJson,
  computeRequestHash,
  markIdempotencyCompletedInTx,
};
