const db = require('../config/db');

const LOCK_TTL_SECONDS = 30;

/**
 * 🔒 G1.3/G1.4 RACE-FREE ATOMIC IDEMPOTENCY MIDDLEWARE
 * - Dùng INSERT OR IGNORE với trạng thái IN_PROGRESS để khóa nguyên tử cấp database.
 * - Hai request cùng X-Idempotency-Key đến đồng thời: chỉ 1 request được thực thi nghiệp vụ.
 * - Tự động giải phóng khóa IN_PROGRESS nếu request lỗi (4xx/5xx), ngắt kết nối giữa chừng,
 *   hoặc quá hạn LOCK_TTL_SECONDS (30s) để tránh kẹt khóa khi server crash.
 */
function idempotencyMiddleware(req, res, next) {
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

  // Dọn khóa IN_PROGRESS bị kẹt quá TTL (ví dụ server bị kill giữa chừng)
  db.run(
    `DELETE FROM idempotency_keys
     WHERE key = ? AND status = 'IN_PROGRESS' AND datetime(created_at, '+${LOCK_TTL_SECONDS} seconds') < datetime('now')`,
    [trimmedKey],
    () => {
      // Cố gắng chiếm khóa nguyên tử bằng INSERT OR IGNORE
      db.run(
        `INSERT OR IGNORE INTO idempotency_keys (key, method, path, user_id, status, status_code, response_json)
         VALUES (?, ?, ?, ?, 'IN_PROGRESS', 0, '')`,
        [trimmedKey, req.method, req.originalUrl, userId],
        function (insertErr) {
          if (insertErr) {
            return res.status(500).json({ success: false, error: insertErr.message });
          }

          // Nếu changes === 0 => Khóa đã tồn tại (đang chạy hoặc đã hoàn tất)
          if (this.changes === 0) {
            return db.get(
              'SELECT status, status_code, response_json FROM idempotency_keys WHERE key = ?',
              [trimmedKey],
              (getErr, existing) => {
                if (getErr) {
                  return res.status(500).json({ success: false, error: getErr.message });
                }
                if (!existing) {
                  return res.status(409).json({
                    success: false,
                    message: 'Yêu cầu đang được xử lý, vui lòng thử lại.',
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
            );
          }

          // Chiếm khóa thành công (changes === 1)
          let finalized = false;
          const releaseLockIfUnfinished = () => {
            if (!finalized) {
              finalized = true;
              db.run("DELETE FROM idempotency_keys WHERE key = ? AND status = 'IN_PROGRESS'", [trimmedKey]);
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
              db.run(
                `UPDATE idempotency_keys
                 SET status = 'COMPLETED', status_code = ?, response_json = ?
                 WHERE key = ?`,
                [statusCode, serialized, trimmedKey],
                () => {
                  originalJson(body);
                }
              );
              return res;
            }

            // 4xx / 5xx: Giải phóng khóa để client có thể sửa lỗi và gửi lại
            releaseLockIfUnfinished();
            return originalJson(body);
          };

          next();
        }
      );
    }
  );
}

module.exports = { idempotencyMiddleware };
