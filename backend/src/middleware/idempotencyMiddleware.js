const crypto = require('crypto');
const dbAdapter = require('../config/dbAdapter');

const LOCK_TTL_SECONDS = 30;

function computeRequestHash(req) {
  const bodyStr = JSON.stringify(req.body || {});
  return crypto.createHash('sha256').update(`${req.method}:${req.originalUrl}:${bodyStr}`).digest('hex');
}

/**
 * 🔒 G2.4 DUAL-DRIVER ATOMIC IDEMPOTENCY MIDDLEWARE
 * - Hỗ trợ song song SQLite (INSERT OR IGNORE) và PostgreSQL (ON CONFLICT DO NOTHING RETURNING).
 * - Lưu `request_hash` (SHA-256) để chặn tái sử dụng key cho payload khác (HTTP 422).
 * - Tự động giải phóng khóa IN_PROGRESS nếu lỗi (4xx/5xx), ngắt kết nối hoặc quá TTL (30s).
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
    // 1. Thu hồi khóa IN_PROGRESS bị kẹt quá TTL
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

    // 3. Chiếm khóa thành công -> Bắt sự kiện đóng kết nối và res.json
    let finalized = false;
    const releaseLockIfUnfinished = () => {
      if (!finalized) {
        finalized = true;
        void dbAdapter
          .run("DELETE FROM idempotency_keys WHERE key = ? AND status = 'IN_PROGRESS'", [trimmedKey])
          .catch(() => {});
      }
    };

    res.on('close', () => {
      if (!res.writableEnded) {
        releaseLockIfUnfinished();
      }
    });

    const originalJson = res.json.bind(res);
    res.json = (body) => {
      const statusCode = res.statusCode || 200;
      if (statusCode >= 200 && statusCode < 300) {
        finalized = true;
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

      releaseLockIfUnfinished();
      return originalJson(body);
    };

    next();
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

module.exports = { idempotencyMiddleware };
