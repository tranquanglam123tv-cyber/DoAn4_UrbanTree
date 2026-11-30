/**
 * UrbanTree v6.0 — G2.4 Optional Redis Cache-Bypass Service
 * Nguyên tắc:
 * 1. Redis KHÔNG BAO GIỜ là điểm lỗi đơn (SPOF). Nếu REDIS_URL trống, thiếu module `redis`,
 *    hoặc Redis mất kết nối, toàn bộ hệ thống tự động bypass về Database chính.
 * 2. KHÔNG BAO GIỜ cache trạng thái Work Order, Idempotency hoặc Auth.
 */
class CacheService {
  constructor() {
    this.client = null;
    this.enabled = false;
    this.connecting = false;
    this.loggedUnavailable = false;
  }

  async ensureConnected() {
    const redisUrl = process.env.REDIS_URL;
    if (!redisUrl) return false;
    if (this.enabled && this.client) return true;
    if (this.connecting) return false;

    this.connecting = true;
    try {
      const { createClient } = require('redis');
      const client = createClient({
        url: redisUrl,
        socket: { connectTimeout: 1500, reconnectStrategy: false },
      });
      client.on('error', () => {
        this.enabled = false;
      });
      await client.connect();
      this.client = client;
      this.enabled = true;
      return true;
    } catch (err) {
      if (!this.loggedUnavailable) {
        this.loggedUnavailable = true;
        console.warn('[CacheService] Redis unavailable, operating in transparent cache-bypass mode:', err.message);
      }
      this.enabled = false;
      return false;
    } finally {
      this.connecting = false;
    }
  }

  async getJson(key) {
    try {
      if (!(await this.ensureConnected())) return null;
      const raw = await this.client.get(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  async setJson(key, value, ttlSeconds = 30) {
    try {
      if (!(await this.ensureConnected())) return false;
      await this.client.set(key, JSON.stringify(value), { EX: ttlSeconds });
      return true;
    } catch {
      return false;
    }
  }

  async invalidate(keys) {
    try {
      if (!(await this.ensureConnected())) return false;
      const list = Array.isArray(keys) ? keys : [keys];
      if (list.length > 0) {
        await this.client.del(list);
      }
      return true;
    } catch {
      return false;
    }
  }

  async close() {
    if (this.client) {
      try {
        await this.client.quit();
      } catch {
        // ignore
      }
      this.client = null;
      this.enabled = false;
    }
  }
}

module.exports = new CacheService();
