const db = require('../config/db');
const blockchainClient = require('./blockchainClient');

/**
 * 🔗 DURABLE PERSISTENT BLOCKCHAIN ANCHOR QUEUE (P0 Durability Engine)
 * Lưu trữ hàng đợi trực tiếp vào bảng SQLite `blockchain_anchor_jobs`.
 * Tự động phục hồi các tác vụ đang PENDING/RETRYING khi server khởi động lại (Crash Recovery).
 */

let workerInterval = null;
let isProcessing = false;
let rerunRequested = false;

const blockchainQueueService = {
  /**
   * Đẩy một job neo Blockchain vào hàng đợi bền vững (Idempotent theo entity_type + entity_id + payload_hash)
   */
  enqueueJob: ({ entityType, entityId, payloadHash }) => {
    return new Promise((resolve, reject) => {
      const normalizedType = String(entityType || '').trim();
      const normalizedId = String(entityId || '').trim();
      const normalizedHash = String(payloadHash || '').trim().toLowerCase();

      db.get(
        `SELECT id, status, tx_hash FROM blockchain_anchor_jobs
         WHERE entity_type = ? AND entity_id = ? AND LOWER(payload_hash) = ?
           AND status IN ('PENDING', 'PROCESSING', 'RETRYING', 'CONFIRMED')
         ORDER BY id DESC LIMIT 1`,
        [normalizedType, normalizedId, normalizedHash],
        (findErr, existing) => {
          if (findErr) return reject(findErr);
          if (existing) {
            return resolve({
              jobId: existing.id,
              status: existing.status,
              txHash: existing.tx_hash || null,
              deduplicated: true,
              entityType: normalizedType,
              entityId: normalizedId,
              payloadHash: normalizedHash
            });
          }

          const query = `
            INSERT INTO blockchain_anchor_jobs (entity_type, entity_id, payload_hash, status, retry_count, next_retry_at)
            VALUES (?, ?, ?, 'PENDING', 0, CURRENT_TIMESTAMP)
          `;
          db.run(query, [normalizedType, normalizedId, normalizedHash], function (err) {
            if (err) return reject(err);
            const jobId = this.lastID;
            // Kích hoạt worker xử lý ngay
            setImmediate(() => blockchainQueueService.processQueue());
            resolve({
              jobId,
              status: 'PENDING',
              deduplicated: false,
              entityType: normalizedType,
              entityId: normalizedId,
              payloadHash: normalizedHash
            });
          });
        }
      );
    });
  },

  /**
   * Quét và xử lý các jobs trong hàng đợi SQLite
   */
  processQueue: async () => {
    if (isProcessing) {
      rerunRequested = true;
      return;
    }
    isProcessing = true;

    try {
      do {
        rerunRequested = false;
        const pendingJobs = await new Promise((resolve, reject) => {
          const query = `
            SELECT * FROM blockchain_anchor_jobs
            WHERE status IN ('PENDING', 'RETRYING')
              AND datetime(next_retry_at) <= datetime('now')
            ORDER BY id ASC
            LIMIT 5
          `;
          db.all(query, [], (err, rows) => {
            if (err) return reject(err);
            resolve(rows || []);
          });
        });

        for (const job of pendingJobs) {
          await blockchainQueueService.executeJob(job);
        }
      } while (rerunRequested);
    } catch (err) {
      console.error('[BlockchainQueue] Lỗi quét hàng đợi:', err.message);
    } finally {
      isProcessing = false;
    }
  },

  /**
   * Thực thi một job cụ thể
   */
  executeJob: async (job) => {
    const nowIso = new Date().toISOString();

    // 1. Cập nhật sang PROCESSING
    await new Promise((resolve) => {
      db.run(
        `UPDATE blockchain_anchor_jobs SET status = 'PROCESSING', started_at = CURRENT_TIMESTAMP WHERE id = ?`,
        [job.id],
        resolve
      );
    });

    try {
      let receipt = null;
      try {
        receipt = await blockchainClient.anchor(job.entity_id, job.entity_type, job.payload_hash);
      } catch (chainErr) {
        // Phục hồi idempotent nếu giao dịch đã được ghi trên EVM ở lần chạy trước nhưng chưa kịp lưu DB
        if (String(chainErr.message || '').includes('Record already anchored')) {
          const verified = await blockchainClient.verify(job.entity_id, job.payload_hash).catch(() => null);
          if (verified && verified.isValid) {
            receipt = {
              txHash: job.tx_hash || verified.txHash || `onchain:${job.entity_id}`,
              blockNumber: verified.blockNumber || 0,
              recorder: verified.recorder || 'onchain-verified'
            };
          } else {
            throw chainErr;
          }
        } else if (process.env.ALLOW_MOCK_BLOCKCHAIN === 'true') {
          // Chỉ cho phép mock khi cấu hình tường minh ALLOW_MOCK_BLOCKCHAIN=true
          const crypto = require('crypto');
          const mockTx = '0x' + crypto.createHash('sha256').update(`${job.entity_id}:${job.payload_hash}:${Date.now()}`).digest('hex');
          receipt = { txHash: mockTx, blockNumber: 101, recorder: '0xDevMockContractRecorder' };
        } else {
          throw chainErr;
        }
      }

      // 2. Thành công -> Chuyển sang CONFIRMED
      await new Promise((resolve, reject) => {
        db.run(
          `UPDATE blockchain_anchor_jobs
           SET status = 'CONFIRMED', tx_hash = ?, completed_at = CURRENT_TIMESTAMP, last_error = NULL
           WHERE id = ?`,
          [receipt.txHash, job.id],
          (err) => (err ? reject(err) : resolve())
        );
      });

      // Cập nhật bảng blockchain_audits tương ứng
      await new Promise((resolve) => {
        db.run(
          `UPDATE blockchain_audits
           SET status = 'CONFIRMED', tx_hash = ?, block_number = ?, recorder_address = ?, confirmed_at = CURRENT_TIMESTAMP, last_error = NULL
           WHERE record_type = ? AND record_id = ?`,
          [receipt.txHash, receipt.blockNumber || null, receipt.recorder || null, job.entity_type, job.entity_id],
          () => resolve()
        );
      });

      // 3. Đồng bộ trạng thái vào bảng nghiệp vụ tương ứng nếu có
      if (job.entity_type === 'CARE_LOG' || job.entity_type === 'CARE_RECORD') {
        await new Promise((resolve) => {
          db.run(
            `UPDATE care_records SET is_anchored = 1, anchor_status = 'CONFIRMED', tx_hash = ? WHERE id = ? OR care_code = ?`,
            [receipt.txHash, job.entity_id, job.entity_id],
            () => resolve()
          );
        });
      } else if (job.entity_type === 'TREE_PROFILE') {
        const baseTreeCode = String(job.entity_id).split(':v')[0];
        await new Promise((resolve) => {
          db.run(
            `UPDATE trees SET is_anchored = 1, tx_hash = ? WHERE id = ? OR tree_code = ?`,
            [receipt.txHash, baseTreeCode, baseTreeCode],
            () => resolve()
          );
        });
      }
    } catch (err) {
      const nextRetryCount = (job.retry_count || 0) + 1;
      const MAX_RETRIES = 3;

      if (nextRetryCount < MAX_RETRIES) {
        // Exponential backoff: 2s, 4s
        const backoffSeconds = Math.pow(2, nextRetryCount);
        await new Promise((resolve) => {
          db.run(
            `UPDATE blockchain_anchor_jobs
             SET status = 'RETRYING',
                 retry_count = ?,
                 last_error = ?,
                 next_retry_at = datetime('now', '+${backoffSeconds} seconds')
             WHERE id = ?`,
            [nextRetryCount, err.message, job.id],
            resolve
          );
        });
        db.run(
          `UPDATE blockchain_audits SET retry_count = ?, last_error = ? WHERE record_type = ? AND record_id = ?`,
          [nextRetryCount, err.message, job.entity_type, job.entity_id],
          () => {}
        );
      } else {
        // Quá số lần retry -> FAILED_FINAL
        await new Promise((resolve) => {
          db.run(
            `UPDATE blockchain_anchor_jobs
             SET status = 'FAILED_FINAL',
                 retry_count = ?,
                 last_error = ?,
                 completed_at = CURRENT_TIMESTAMP
             WHERE id = ?`,
            [nextRetryCount, err.message, job.id],
            resolve
          );
        });
        db.run(
          `UPDATE blockchain_audits SET status = 'FAILED', retry_count = ?, last_error = ? WHERE record_type = ? AND record_id = ?`,
          [nextRetryCount, err.message, job.entity_type, job.entity_id],
          () => {}
        );
        if (job.entity_type === 'CARE_LOG' || job.entity_type === 'CARE_RECORD') {
          db.run(
            `UPDATE care_records SET anchor_status = 'FAILED' WHERE id = ? OR care_code = ?`,
            [job.entity_id, job.entity_id],
            () => {}
          );
        }
      }
    }
  },

  /**
   * Khởi động Worker nền chạy tuần hoàn & tự phục hồi khi server khởi động
   */
  startWorker: (pollIntervalMs = 5000) => {
    if (workerInterval) return;
    console.log('⛓️ [BlockchainQueue] Khởi động Durable Persistent Worker (polling: ' + pollIntervalMs + 'ms)...');

    // Chạy phục hồi ngay khi boot
    blockchainQueueService.processQueue();

    workerInterval = setInterval(() => {
      blockchainQueueService.processQueue();
    }, pollIntervalMs);
  },

  /**
   * Dừng Worker nền
   */
  stopWorker: () => {
    if (workerInterval) {
      clearInterval(workerInterval);
      workerInterval = null;
    }
  },

  /**
   * Lấy thống kê hàng đợi từ CSDL SQLite
   */
  getStats: () => {
    return new Promise((resolve, reject) => {
      const query = `
        SELECT status, COUNT(*) as count
        FROM blockchain_anchor_jobs
        GROUP BY status
      `;
      db.all(query, [], (err, rows) => {
        if (err) return reject(err);
        const stats = {
          PENDING: 0,
          PROCESSING: 0,
          RETRYING: 0,
          CONFIRMED: 0,
          FAILED_FINAL: 0,
          TOTAL: 0
        };
        (rows || []).forEach((r) => {
          if (stats[r.status] !== undefined) {
            stats[r.status] = r.count;
          }
          stats.TOTAL += r.count;
        });
        resolve(stats);
      });
    });
  }
};

module.exports = blockchainQueueService;
